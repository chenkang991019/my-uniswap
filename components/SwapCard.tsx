"use client";

import { useState, useEffect } from "react";
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { parseEther, formatEther } from "viem";
import { ArrowDownUp, Loader2, Settings } from "lucide-react"; // 图标
import {
  DEX_ADDRESS,
  DEX_ABI,
  TOKEN_A_ADDRESS,
  TOKEN_B_ADDRESS,
  TOKEN_ABI,
} from "../constants";

export default function SwapCard() {
  const { address } = useAccount();

  // 核心状态
  const [amountIn, setAmountIn] = useState(""); // 用户输入的金额
  const [isAtoB, setIsAtoB] = useState(true); // 交易方向：True = Gold->Silver, False = Silver->Gold
  const [estimatedOut, setEstimatedOut] = useState("0"); // 前端算出来的预估结果

  // 动态判断当前是在卖哪个币
  const inputToken = isAtoB ? TOKEN_A_ADDRESS : TOKEN_B_ADDRESS;
  const inputSymbol = isAtoB ? "GLD" : "SLV";
  const outputSymbol = isAtoB ? "SLV" : "GLD";

  // 1. 读取池子里的储备量 (Reserve)
  // 必须知道池子里有多少钱，才能算出价格
  const { data: reserveA } = useReadContract({
    address: DEX_ADDRESS,
    abi: DEX_ABI,
    functionName: "reserveA",
    query: { refetchInterval: 5000 },
  });
  const { data: reserveB } = useReadContract({
    address: DEX_ADDRESS,
    abi: DEX_ABI,
    functionName: "reserveB",
    query: { refetchInterval: 5000 },
  });

  // 2. 检查授权额度 (Allowance)
  // 看用户是否批准 DEX 动用他的 Input Token
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: inputToken,
    abi: TOKEN_ABI,
    functionName: "allowance",
    args: address ? [address, DEX_ADDRESS] : undefined,
  });

  // 3. 写入合约 Hook
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  // 新增：读取当前 goldBalance 的余额
  const { data: goldBalance, refetch: refetchGoldBalance } = useReadContract({
    address: TOKEN_A_ADDRESS,
    abi: TOKEN_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    // 每次交易成功后，余额也会变，所以需要监听刷新
    query: { refetchInterval: 2000 },
  });
  // 新增：读取当前 silverBalance 的余额
  const { data: silverBalance, refetch: refetchSilverBalance } =
    useReadContract({
      address: TOKEN_B_ADDRESS,
      abi: TOKEN_ABI,
      functionName: "balanceOf",
      args: address ? [address] : undefined,
      // 每次交易成功后，余额也会变，所以需要监听刷新
      query: { refetchInterval: 2000 },
    });

  // 交易成功后，刷新一下数据
  useEffect(() => {
    if (isSuccess) {
      setAmountIn(""); // 清空输入框
      refetchAllowance(); // 刷新授权状态
      refetchGoldBalance(); // 刷新 goldBalance 状态
      refetchSilverBalance(); // 刷新 silverBalance 状态
    }
  }, [isSuccess]);

  // 🔥 核心算法：前端实时预估输出 (x * y = k)
  // 每次输入金额变化，或者池子储备变化，都重新算一遍
  useEffect(() => {
    if (!amountIn || amountIn === "0" || !reserveA || !reserveB) {
      setEstimatedOut("0");
      return;
    }

    // 确定谁是 ReserveIn (输入池), 谁是 ReserveOut (输出池)
    const rIn = isAtoB ? reserveA : reserveB;
    const rOut = isAtoB ? reserveB : reserveA;
    const amtIn = parseEther(amountIn);

    // Uniswap V2 公式: dy = (y * dx) / (x + dx)
    // 注意：这里要做 BigInt 运算，不能用普通 math
    const numerator = (rOut as bigint) * amtIn;
    const denominator = (rIn as bigint) + amtIn;
    const amtOut = numerator / denominator;

    setEstimatedOut(formatEther(amtOut));
  }, [amountIn, isAtoB, reserveA, reserveB]);

  // 交互逻辑：点击按钮
  const handleAction = () => {
    if (!amountIn) return;
    const val = parseEther(amountIn);
    const approved = (allowance as bigint) || 0n;

    if (approved < val) {
      // 场景 A: 额度不够 -> 授权 (Approve)
      writeContract({
        address: inputToken,
        abi: TOKEN_ABI,
        functionName: "approve",
        args: [DEX_ADDRESS, val],
      });
    } else {
      // 场景 B: 额度够了 -> 交易 (Swap)
      writeContract({
        address: DEX_ADDRESS,
        abi: DEX_ABI,
        functionName: isAtoB ? "swapAforB" : "swapBforA", // 根据方向调用不同函数
        args: [val],
      });
    }
  };

  // 判断当前按钮状态：是显示 "Approve" 还是 "Swap"
  const isApproving =
    ((allowance as bigint) || 0n) < (amountIn ? parseEther(amountIn) : 0n);

  return (
    <div className="w-full max-w-md bg-black/60 backdrop-blur-xl border border-white/10 rounded-3xl p-4 shadow-2xl">
      {/* 头部 */}
      <div className="flex justify-between items-center mb-4 px-2">
        <span className="text-white font-bold text-lg">Swap</span>
        <Settings className="text-slate-400 w-5 h-5 cursor-pointer hover:text-white transition-colors" />
      </div>

      {/* 卖出卡片 (Input) */}
      <div className="bg-slate-900/50 rounded-2xl p-4 mb-2 hover:bg-slate-900/80 transition-colors border border-transparent hover:border-slate-700/50">
        <div className="flex justify-between mb-2">
          <span className="text-slate-400 text-sm">You pay</span>
        </div>

        <div className="flex justify-between items-center gap-4">
          <input
            type="text"
            value={amountIn}
            onChange={(e) =>
              /^\d*\.?\d*$/.test(e.target.value) && setAmountIn(e.target.value)
            }
            placeholder="0"
            className="bg-transparent text-4xl text-white outline-none w-full font-medium placeholder-slate-600"
          />
          <span className="bg-slate-800 text-white px-3 py-1.5 rounded-full font-bold shadow-sm flex items-center gap-2 border border-slate-700">
            {/* 这里其实可以放 Token 图标 */}
            <div
              className={`w-5 h-5 rounded-full ${
                isAtoB ? "bg-yellow-500" : "bg-slate-400"
              }`}
            ></div>
            {inputSymbol}
          </span>
        </div>
        {/* 👇 新增：显示余额 */}
        <span className="text-slate-400 text-sm font-medium flex justify-end mt-2.5">
          Balance:{" "}
          {goldBalance
            ? Number(
                formatEther(
                  isAtoB ? (goldBalance as bigint) : (silverBalance as bigint)
                )
              ).toFixed(2)
            : "0"}
        </span>
      </div>

      {/* 切换按钮 (箭头) */}
      <div className="flex justify-center -my-5 relative z-10">
        <button
          onClick={() => setIsAtoB(!isAtoB)}
          className="bg-slate-900 border-4 border-black rounded-xl p-2 text-slate-400 hover:text-pink-500 hover:scale-110 transition-all"
        >
          <ArrowDownUp size={20} />
        </button>
      </div>

      {/* 买入卡片 (Output) */}
      <div className="bg-slate-900/50 rounded-2xl p-4 mt-2 mb-4 border border-transparent">
        <div className="flex justify-between mb-2">
          <span className="text-slate-400 text-sm">You receive</span>
        </div>

        <div className="flex justify-between items-center gap-4">
          <input
            type="text"
            value={estimatedOut}
            readOnly
            placeholder="0"
            className="bg-transparent text-4xl text-pink-500/80 outline-none w-full font-medium cursor-default"
          />
          <span className="bg-slate-800 text-white px-3 py-1.5 rounded-full font-bold shadow-sm flex items-center gap-2 border border-slate-700">
            <div
              className={`w-5 h-5 rounded-full ${
                !isAtoB ? "bg-yellow-500" : "bg-slate-400"
              }`}
            ></div>
            {outputSymbol}
          </span>
        </div>
        <span className="text-slate-400 text-sm font-medium flex justify-end mt-2.5">
          Balance:{" "}
          {silverBalance
            ? Number(
                formatEther(
                  isAtoB ? (silverBalance as bigint) : (goldBalance as bigint)
                )
              ).toFixed(2)
            : "0"}
        </span>
      </div>

      {/* 核心操作按钮 */}
      <button
        onClick={handleAction}
        disabled={!amountIn || isPending || isConfirming}
        className={`
          w-full py-4 rounded-2xl font-bold text-xl transition-all shadow-lg
          ${
            !amountIn
              ? "bg-slate-800 text-slate-500 cursor-not-allowed"
              : "bg-pink-600 hover:bg-pink-500 text-white hover:shadow-pink-500/25 active:scale-98"
          }
        `}
      >
        {isPending || isConfirming ? (
          <div className="flex items-center justify-center gap-2">
            <Loader2 className="animate-spin" />
            <span>Processing...</span>
          </div>
        ) : isApproving ? (
          `Approve ${inputSymbol}`
        ) : (
          "Swap"
        )}
      </button>

      {/* 底部价格显示 */}
      {reserveA && reserveB && amountIn && (
        <div className="mt-4 px-2 text-xs text-slate-500 flex justify-between font-mono">
          <span>Price Impact</span>
          <span>~0.3%</span> {/* 模拟数据 */}
        </div>
      )}
    </div>
  );
}
