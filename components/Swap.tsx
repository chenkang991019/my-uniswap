"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useBalance,
} from "wagmi";
import { parseUnits, formatUnits, type Address } from "viem";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { ERC20_ABI, ROUTER_ABI } from "../abis";
import {
  TOKEN_LIST,
  type Token,
  WETH_ADDRESS,
  ROUTER_ADDRESS,
} from "../tokens";
import { toast } from "sonner";

// 🎨 Shadcn UI 组件
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

// 🎬 GSAP 动效
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowDown, Settings, Loader2 } from "lucide-react"; // 修复了图标名字
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export default function Swap() {
  const { address } = useAccount();

  // --- 1. 状态管理 ---
  const [amountIn, setAmountIn] = useState("");
  const [isEthIn, setIsEthIn] = useState(true);
  const [selectedToken, setSelectedToken] = useState<Token>(TOKEN_LIST[0]);

  // --- 2. GSAP Refs ---
  const containerRef = useRef(null);
  const arrowRef = useRef(null);
  const topInputRef = useRef(null);
  const bottomInputRef = useRef(null);

  // --- 3. Web3 核心逻辑 ---

  // A. 动态决定谁是输入币，谁是输出币
  const tokenIn = isEthIn ? WETH_ADDRESS : selectedToken.address;
  const tokenOut = isEthIn ? selectedToken.address : WETH_ADDRESS;

  // B. 读取余额
  // ETH 余额
  const { data: ethBalance } = useBalance({ address });
  // Token 余额
  const { data: tokenBalance } = useReadContract({
    address: selectedToken.address,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [address as Address],
  });
  // Token 精度
  const { data: decimalsToken } = useReadContract({
    address: selectedToken.address,
    abi: ERC20_ABI,
    functionName: "decimals",
  });

  // C. 授权检查 (只在卖 Token 时需要)
  const amountInBigInt = useMemo(() => {
    if (!amountIn) return BigInt(0);
    // 如果是 ETH 输入，用 18 位；如果是 Token 输入，用 Token 精度
    const decimals = isEthIn ? 18 : decimalsToken || 18;
    try {
      return parseUnits(amountIn, decimals);
    } catch {
      return BigInt(0);
    }
  }, [amountIn, isEthIn, decimalsToken]);

  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: selectedToken.address,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: [address as Address, ROUTER_ADDRESS],
    query: { enabled: !isEthIn }, // 只有卖币时才查
  });

  // D. 实时询价 (Quote)
  const { data: amountsOut, isLoading: isQuoting } = useReadContract({
    address: ROUTER_ADDRESS,
    abi: ROUTER_ABI,
    functionName: "getAmountsOut",
    args:
      amountInBigInt > 0
        ? [amountInBigInt, [tokenIn as Address, tokenOut as Address]]
        : undefined,
  });

  // E. 写入交易 (Write)
  const {
    writeContract,
    data: txHash,
    isPending: isTxStarting,
  } = useWriteContract();
  const { isLoading: isTxConfirming, isSuccess: isTxSuccess } =
    useWaitForTransactionReceipt({
      hash: txHash,
    });

  // --- 4. 业务处理函数 ---

  // 动画：切换方向
  const { contextSafe } = useGSAP({ scope: containerRef });
  const animateSwitch = contextSafe(() => {
    gsap.to(arrowRef.current, {
      rotation: "+=180",
      duration: 0.5,
      ease: "back.out(1.7)",
    });
    gsap.fromTo(
      [topInputRef.current, bottomInputRef.current],
      { y: 0 },
      { y: (i) => (i === 0 ? 10 : -10), yoyo: true, repeat: 1, duration: 0.15 }
    );
  });

  // 进场动画
  useGSAP(
    () => {
      gsap.from(containerRef.current, {
        y: 30,
        opacity: 0,
        duration: 1,
        ease: "power3.out",
      });
    },
    { scope: containerRef }
  );

  const handleSwitch = () => {
    animateSwitch();
    setIsEthIn(!isEthIn);
    setAmountIn(""); // 切换时清空输入，防止计算错误
  };

  const handleApprove = () => {
    writeContract({
      address: selectedToken.address,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [ROUTER_ADDRESS, amountInBigInt],
    });
  };

  const [slippage, setSlippage] = useState("0.5"); // 默认 0.5%

  const handleSwap = () => {
    if (!amountsOut) return;

    const slippageNum = parseFloat(slippage);
    const factor = BigInt(10000 - slippageNum * 100);
    const amountOutMin = (amountsOut[1] * factor) / BigInt(10000);
    // const amountOutMin = (amountsOut[1] * BigInt(995)) / BigInt(1000); // 0.5% 滑点
    // const slippagePercent = parseFloat(slippage);
    // const amountOutMin =
    //   (amountsOut[1] * BigInt(Math.floor((100 - slippagePercent) * 100))) /
    //   BigInt(10000);
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 20);

    if (isEthIn) {
      // ETH -> Token
      writeContract({
        address: ROUTER_ADDRESS,
        abi: ROUTER_ABI,
        functionName: "swapExactETHForTokens",
        args: [
          amountOutMin,
          [WETH_ADDRESS, selectedToken.address],
          address as Address,
          deadline,
        ],
        value: amountInBigInt,
      });
    } else {
      // Token -> ETH
      writeContract({
        address: ROUTER_ADDRESS,
        abi: ROUTER_ABI,
        functionName: "swapExactTokensForETH",
        args: [
          amountInBigInt,
          amountOutMin,
          [selectedToken.address, WETH_ADDRESS],
          address as Address,
          deadline,
        ],
      });
    }
  };

  // --- 5. 状态反馈与监听 ---

  // 交易成功刷新授权
  useEffect(() => {
    if (isTxSuccess) {
      refetchAllowance();
      setAmountIn(""); // 清空输入框

      toast.success("Transaction Successful!", {
        description: (
          <a
            href={`https://sepolia.etherscan.io/tx/${txHash}`}
            target="_blank"
            className="underline text-blue-400"
          >
            View on Etherscan
          </a>
        ),
        duration: 5000,
      });
    }
  }, [isTxSuccess, refetchAllowance, txHash]);

  // 交易提交中
  // useEffect(() => {
  //   if (isTxStarting) {
  //     toast.loading("Transaction submitted...", { id: "tx-toast" });
  //   }
  // }, [isTxStarting]);

  // 计算显示数值
  const formattedOut = amountsOut
    ? formatUnits(amountsOut[1], isEthIn ? decimalsToken || 18 : 18)
    : "0.0";

  const isTransacting = isTxStarting || isTxConfirming;
  const needsApproval =
    !isEthIn && allowance !== undefined && allowance < amountInBigInt;

  // 计算汇率
  const exchangeRate = useMemo(() => {
    if (!amountIn || !amountsOut || amountsOut[1] === BigInt(0)) return null;
    const numIn = parseFloat(amountIn);
    const numOut = parseFloat(formattedOut);
    if (numIn === 0) return null;
    return (numOut / numIn).toFixed(4);
  }, [amountIn, amountsOut, formattedOut]);

  // 获取当前余额用于显示
  const displayBalance = isEthIn
    ? ethBalance
      ? parseFloat(ethBalance.formatted).toFixed(4)
      : "0"
    : tokenBalance && decimalsToken
    ? formatUnits(tokenBalance, decimalsToken)
    : "0";

  // 1. 定义 Max 处理函数
  const handleMax = () => {
    if (isEthIn) {
      if (!ethBalance) return;
      const val = parseFloat(ethBalance.formatted);
      // 留 0.01 ETH 做 Gas，防止归零
      const maxVal = val > 0.01 ? (val - 0.01).toFixed(4) : "0";
      setAmountIn(maxVal);
    } else {
      if (!tokenBalance || !decimalsToken) return;
      // Token 直接梭哈
      setAmountIn(formatUnits(tokenBalance, decimalsToken));
    }
  };

  return (
    <div ref={containerRef} className="w-full max-w-[480px] mx-auto mt-20">
      {/* 头部 */}
      <div className="flex justify-between items-center mb-4 px-2">
        <div className="flex gap-4 text-slate-400 font-medium">
          <button className="text-white">Swap</button>
          {/* <button className="hover:text-white transition">Pool</button> */}
        </div>
        <div className="flex gap-2">
          {/* <ConnectButton showBalance={false} chainStatus="icon" /> */}

          {/* 👇 替换原来的 Button */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-slate-400 hover:bg-slate-800"
              >
                <Settings className="w-5 h-5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56 bg-slate-900 border-slate-800 text-white p-4">
              <div className="space-y-3">
                <h4 className="font-medium leading-none">Settings</h4>
                <div className="space-y-2">
                  <label className="text-xs text-slate-400">
                    Slippage tolerance
                  </label>
                  <div className="flex gap-2">
                    {["0.5", "1.0", "Auto"].map((val) => (
                      <button
                        key={val}
                        onClick={() =>
                          setSlippage(val === "Auto" ? "0.5" : val)
                        }
                        className={`
                     flex-1 px-2 py-1 rounded text-sm font-bold border transition
                     ${
                       val === slippage ||
                       (val === "Auto" && slippage === "0.5")
                         ? "bg-blue-600 border-blue-600 text-white"
                         : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600"
                     }
                   `}
                      >
                        {val === "Auto" ? "Auto" : `${val}%`}
                      </button>
                    ))}
                  </div>
                  {/* 自定义滑点输入框 */}
                  <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded px-2">
                    <input
                      value={slippage}
                      onChange={(e) => setSlippage(e.target.value)}
                      className="w-full bg-transparent outline-none text-right py-1 text-sm font-bold"
                      placeholder="0.5"
                    />
                    <span className="text-slate-500 text-sm">%</span>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <Card className="bg-slate-950 border-slate-800 shadow-2xl">
        <CardContent className="p-4 space-y-1">
          {/* 🟢 上方输入区域 */}
          <div
            ref={topInputRef}
            className="bg-slate-900 p-4 rounded-2xl border border-slate-800 hover:border-slate-700 transition-colors"
          >
            <div className="flex justify-between mb-3">
              <span className="text-slate-400 text-sm">
                You pay
                {/* 2. 添加 Max 按钮 */}
                <button
                  onClick={handleMax}
                  className="text-xs bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 px-2 py-0.5 rounded uppercase font-bold transition"
                >
                  Max
                </button>
              </span>

              <span className="text-slate-400 text-sm">
                Balance: {displayBalance}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <input
                type="number"
                value={amountIn}
                onChange={(e) => setAmountIn(e.target.value)}
                placeholder="0"
                className="w-2/3 bg-transparent text-4xl font-medium outline-none text-white placeholder-slate-600"
                disabled={isTransacting}
              ></input>

              {isEthIn ? (
                <Button
                  variant="secondary"
                  className="rounded-full px-4 font-bold gap-2 cursor-default bg-slate-800 hover:bg-slate-800 text-slate-300"
                >
                  <span className="text-lg">💎</span> ETH
                </Button>
              ) : (
                <TokenSelectorDialog
                  selectedToken={selectedToken}
                  onSelect={setSelectedToken}
                />
              )}
            </div>
          </div>

          {/* 🔄 切换按钮 */}
          <div className="relative h-2 z-10">
            <div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2">
              <Button
                ref={arrowRef}
                size="icon"
                variant="outline"
                className="rounded-xl border-4 border-slate-950 bg-slate-900 hover:bg-slate-800 text-slate-400 w-10 h-10"
                onClick={handleSwitch}
                disabled={isTransacting}
              >
                <ArrowDown className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* 🔴 下方输出区域 */}
          <div
            ref={bottomInputRef}
            className="bg-slate-900 p-4 rounded-2xl border border-slate-800 hover:border-slate-700 transition-colors"
          >
            <div className="flex justify-between mb-3">
              <span className="text-slate-400 text-sm">You receive</span>
            </div>
            <div className="flex justify-between items-center">
              <div
                className={`text-4xl font-medium w-2/3 overflow-hidden ${
                  isQuoting ? "opacity-50 animate-pulse" : "text-slate-400"
                }`}
              >
                {formattedOut.slice(0, 10)}
              </div>

              {!isEthIn ? (
                <Button
                  variant="secondary"
                  className="rounded-full px-4 font-bold gap-2 cursor-default bg-slate-800 hover:bg-slate-800 text-slate-300"
                >
                  <span className="text-lg">💎</span> ETH
                </Button>
              ) : (
                <TokenSelectorDialog
                  selectedToken={selectedToken}
                  onSelect={setSelectedToken}
                />
              )}
            </div>
          </div>

          {/* 价格信息 */}
          {exchangeRate && (
            <div className="flex justify-between px-2 pt-2 text-sm text-slate-500 animate-in fade-in slide-in-from-top-2">
              <span>Price</span>
              <span>
                1 {isEthIn ? "ETH" : selectedToken.symbol} = {exchangeRate}{" "}
                {isEthIn ? selectedToken.symbol : "ETH"}
              </span>
            </div>
          )}
          <div className="flex justify-between px-2 text-sm text-slate-500">
            <span>Slippage Tolerance</span>
            <span
              className={`font-bold ${
                parseFloat(slippage) > 1 ? "text-orange-500" : "text-blue-400"
              }`}
            >
              {slippage}%
            </span>
          </div>
        </CardContent>

        <CardFooter className="p-4 pt-0">
          {!address ? (
            <Button
              className="w-full h-14 text-xl font-bold rounded-xl bg-slate-800 text-slate-400"
              disabled
            >
              Connect Wallet
            </Button>
          ) : isTransacting ? (
            <Button
              disabled
              className="w-full h-14 text-xl font-bold rounded-xl bg-blue-600/50"
            >
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Processing...
            </Button>
          ) : needsApproval ? (
            <Button
              onClick={handleApprove}
              className="w-full h-14 text-xl font-bold rounded-xl bg-pink-600 hover:bg-pink-500 text-white"
            >
              Approve {selectedToken.symbol}
            </Button>
          ) : (
            <Button
              onClick={handleSwap}
              disabled={!amountIn || amountsOut?.[1] === BigInt(0)}
              className="w-full h-14 text-xl font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white disabled:bg-slate-800 disabled:text-slate-500"
            >
              Swap
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}

// ----------------------------------------------------
// 🧩 子组件：Token 选择器
// ----------------------------------------------------
function TokenSelectorDialog({
  selectedToken,
  onSelect,
}: {
  selectedToken: Token;
  onSelect: (t: Token) => void;
}) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(""); // 1. 新增搜索状态
  // 2. 过滤逻辑：匹配 Symbol, Name 或 Address
  const filteredTokens = TOKEN_LIST.filter((token) => {
    const q = searchQuery.toLowerCase();
    return (
      token.symbol.toLowerCase().includes(q) ||
      token.name.toLowerCase().includes(q) ||
      token.address.toLowerCase().includes(q)
    );
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        setOpen(val);
        if (!val) setSearchQuery(""); // 关闭时清空搜索
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="secondary"
          className="rounded-full px-3 font-bold gap-2 bg-slate-700 hover:bg-slate-600 text-white shadow-sm border border-slate-600"
        >
          <span className="text-lg">{selectedToken.logo}</span>
          {selectedToken.symbol}
          <span className="text-[10px] opacity-50">▼</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="bg-slate-900 border-slate-800 text-white sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Select a token</DialogTitle>
        </DialogHeader>

        <div className="py-2">
          <Input
            placeholder="Search name or paste address"
            className="bg-slate-950 border-slate-800 focus-visible:ring-blue-600 text-white"
            // 3. 绑定输入框
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="grid gap-2 mt-2 max-h-[300px] overflow-y-auto">
          {/* 4. 渲染 filteredTokens 而不是 TOKEN_LIST */}
          {filteredTokens.length === 0 ? (
            <div className="text-center text-slate-500 py-4">
              No tokens found
            </div>
          ) : (
            filteredTokens.map((token) => (
              <div
                key={token.address}
                onClick={() => {
                  onSelect(token);
                  setOpen(false);
                }}
                className={`flex items-center gap-4 p-3 rounded-xl cursor-pointer transition ${
                  selectedToken.address === token.address
                    ? "bg-blue-900/30 opacity-100"
                    : "hover:bg-slate-800 opacity-70 hover:opacity-100"
                }`}
              >
                {/* ... 内容不变 ... */}
                <div className="text-3xl">{token.logo}</div>
                <div className="flex flex-col">
                  <span className="font-bold">{token.symbol}</span>
                  <span className="text-xs text-slate-400">{token.name}</span>
                </div>
                {selectedToken.address === token.address && (
                  <div className="ml-auto text-blue-500">✔</div>
                )}
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
