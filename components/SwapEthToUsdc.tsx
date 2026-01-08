"use client";

import { useState, useMemo, useEffect } from "react";
import {
    useAccount,
    useReadContract,
    useWriteContract,
    useWaitForTransactionReceipt,
    useBalance
} from "wagmi";
import { parseUnits, formatUnits, type Address } from "viem";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { ERC20_ABI, ROUTER_ABI } from "../abis"; // 引入刚才的文件
import { TOKEN_LIST, type Token, WETH_ADDRESS, ROUTER_ADDRESS } from "../tokens";

// 🛑 配置区域：请务必替换为你自己的地址
// const ROUTER_ADDRESS = "0xC532a74256D3Db42D0Bf7a0400fEFDbad7694008";
// const WETH_ADDRESS = "0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9";
// 下面这个地址必须是你之前在 Etherscan 上复制的 Token 地址，别填池子地址！
const USDC_ADDRESS = "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238";

export default function Swap() {
    // 1. 获取钱包账户信息
    const { address } = useAccount();

    // 2. 状态管理
    const [amountIn, setAmountIn] = useState(""); // 用户输入的数量
    const [isEthIn, setIsEthIn] = useState(true); // true = 用 ETH 买 USDC; false = 卖 USDC 换 ETH

    // -------------------------------------------------------------
    // 3. 动态计算：根据买卖方向，决定 TokenIn 和 TokenOut 是谁
    // -------------------------------------------------------------
    const tokenIn = isEthIn ? WETH_ADDRESS : USDC_ADDRESS;
    const tokenOut = isEthIn ? USDC_ADDRESS : WETH_ADDRESS;

    // -------------------------------------------------------------
    // 4. 读取链上数据 (Read Hooks)
    // -------------------------------------------------------------

    // A. 获取 TokenIn 的精度 (Decimals)
    // 如果是 ETH (WETH)，精度是 18；如果是 USDC，要查合约
    const { data: decimalsIn } = useReadContract({
        address: tokenIn as Address,
        abi: ERC20_ABI,
        functionName: "decimals",
    });

    // B. 获取 TokenOut 的精度 (为了正确显示输出)
    const { data: decimalsOut } = useReadContract({
        address: tokenOut as Address,
        abi: ERC20_ABI,
        functionName: "decimals",
    });

    // C. 获取用户余额
    // 如果是 ETH，用 useBalance；如果是 Token，用 useReadContract
    const { data: ethBalance, refetch: refetchEthBalance } = useBalance({ address });
    const { data: tokenBalance, refetch: refetchEokenBalance } = useReadContract({
        address: USDC_ADDRESS as Address,
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [address as Address],
    });

    // D. 检查授权 (Allowance) - 只有卖 USDC 时才需要检查
    const { data: allowance, refetch: refetchAllowance } = useReadContract({
        address: USDC_ADDRESS as Address,
        abi: ERC20_ABI,
        functionName: "allowance",
        args: [address as Address, ROUTER_ADDRESS],
        query: { enabled: !isEthIn }, // 只有卖币时才查询
    });

    // -------------------------------------------------------------
    // 5. 计算逻辑
    // -------------------------------------------------------------

    // 把用户输入的字符串 (例如 "1.5") 转换成 BigInt (例如 1500000...)
    const amountInBigInt = useMemo(() => {
        if (!amountIn || !decimalsIn) return BigInt(0);
        try {
            return parseUnits(amountIn, decimalsIn);
        } catch {
            return BigInt(0);
        }
    }, [amountIn, decimalsIn]);

    // E. 询价 (getAmountsOut) - 问 Router 能换多少钱
    const { data: amountsOut, isLoading: isQuoting } = useReadContract({
        address: ROUTER_ADDRESS,
        abi: ROUTER_ABI,
        functionName: "getAmountsOut",
        args: amountInBigInt > 0
            ? [amountInBigInt, [tokenIn as Address, tokenOut as Address]]
            : undefined,
    });

    // -------------------------------------------------------------
    // 6. 写入合约 (Write Hooks)
    // -------------------------------------------------------------
    const { writeContract, data: txHash, isPending: isTxStarting } = useWriteContract();

    // 监听交易回执 (Loading -> Success)
    const { isLoading: isTxConfirming, isSuccess: isTxSuccess } = useWaitForTransactionReceipt({
        hash: txHash
    });

    // -------------------------------------------------------------
    // 7. 核心操作函数
    // -------------------------------------------------------------

    // A. 授权 (Approve) - 只有卖 USDC 时用
    const handleApprove = () => {
        writeContract({
            address: USDC_ADDRESS as Address,
            abi: ERC20_ABI,
            functionName: "approve",
            args: [ROUTER_ADDRESS, amountInBigInt],
        });
    };

    // B. 交换 (Swap) - 根据方向调用不同函数
    const handleSwap = () => {
        if (!amountsOut) return;

        // 计算滑点 (0.5%)
        const amountOutMin = amountsOut[1] * BigInt(995) / BigInt(1000);
        const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 20); // 20分钟

        if (isEthIn) {
            // 🟢 买入: ETH -> USDC
            // 调用 swapExactETHForTokens
            writeContract({
                address: ROUTER_ADDRESS,
                abi: ROUTER_ABI,
                functionName: "swapExactETHForTokens",
                args: [
                    amountOutMin,
                    [WETH_ADDRESS as Address, USDC_ADDRESS as Address],
                    address as Address,
                    deadline
                ],
                value: amountInBigInt, // ETH 必须放在这里发送！
            });
        } else {
            // 🔴 卖出: USDC -> ETH
            // 调用 swapExactTokensForETH
            writeContract({
                address: ROUTER_ADDRESS,
                abi: ROUTER_ABI,
                functionName: "swapExactTokensForETH",
                args: [
                    amountInBigInt,
                    amountOutMin,
                    [USDC_ADDRESS as Address, WETH_ADDRESS as Address],
                    address as Address,
                    deadline
                ],
                // ERC20 不需要 value
            });
        }
    };

    // -------------------------------------------------------------
    // 8. 界面逻辑判断
    // -------------------------------------------------------------

    // 交易成功后刷新授权额度
    useEffect(() => {
        if (isTxSuccess) {
            refetchAllowance();
            refetchEthBalance();
            refetchEokenBalance()
        };
    }, [isTxSuccess, refetchAllowance, refetchEthBalance, refetchEokenBalance]);

    // 判断是否需要显示 Approve 按钮
    // 条件：当前是卖出模式(false) 且 (没读到授权 或 授权额度 < 输入金额)
    const needsApproval = !isEthIn && (allowance !== undefined && allowance < amountInBigInt);

    // 正在加载中...
    const isTransacting = isTxStarting || isTxConfirming;

    // 格式化显示的输出金额
    const formattedOut = amountsOut && decimalsOut
        ? formatUnits(amountsOut[1], decimalsOut)
        : "0.0";

    return (
        <div className="max-w-md mx-auto mt-10 p-6 bg-slate-900 rounded-3xl text-white shadow-2xl border border-slate-800">

            {/* 头部 */}
            {/* <div className="flex justify-between items-center mb-6">
                <h1 className="text-xl font-bold">Swap</h1>
                <ConnectButton showBalance={false} chainStatus="icon" />
            </div> */}

            {/* 🟢 输入框 (Input) */}
            <div className="bg-slate-800 p-4 rounded-2xl mb-2 border border-slate-700">
                <div className="flex justify-between mb-2 text-sm text-slate-400">
                    <span>You Pay</span>
                    <span>
                        Balance: {
                            isEthIn
                                ? (ethBalance ? parseFloat(ethBalance.formatted).toFixed(4) : "0")
                                : (tokenBalance && decimalsIn ? formatUnits(tokenBalance, decimalsIn) : "0")
                        }
                    </span>
                </div>
                <div className="flex gap-4 items-center">
                    <input
                        type="number"
                        value={amountIn}
                        onChange={(e) => setAmountIn(e.target.value)}
                        placeholder="0.0"
                        className="w-full bg-transparent text-3xl font-bold outline-none"
                        disabled={isTransacting}
                    />
                    <div className="bg-slate-700 px-3 py-1 rounded-full font-bold">
                        {isEthIn ? "ETH" : "USDC"}
                    </div>
                </div>
            </div>

            {/* 🔄 切换箭头 (点击可切换方向) */}
            <div className="flex justify-center -my-3 relative z-10">
                <button
                    onClick={() => {
                        setIsEthIn(!isEthIn); // 切换状态
                        setAmountIn("");      // 清空输入
                    }}
                    className="bg-slate-900 p-2 rounded-xl border border-slate-700 hover:border-blue-500 transition cursor-pointer"
                >
                    ⬇️
                </button>
            </div>

            {/* 🔴 输出框 (Output) */}
            <div className="bg-slate-800 p-4 rounded-2xl mb-6 border border-slate-700 mt-2">
                <div className="flex justify-between mb-2 text-sm text-slate-400">
                    <span>You Receive</span>
                    <span> Balance: {
                        isEthIn
                            ? (tokenBalance && decimalsOut ? formatUnits(tokenBalance, decimalsOut) : "0")
                            : (ethBalance ? parseFloat(ethBalance.formatted).toFixed(4) : "0")
                    }</span>
                </div>
                <div className="flex gap-4 items-center">
                    <div className={`w-full text-3xl font-bold ${isQuoting ? "opacity-50" : ""}`}>
                        {formattedOut.slice(0, 8)}
                    </div>
                    <div className="bg-slate-700 px-3 py-1 rounded-full font-bold">
                        {isEthIn ? "USDC" : "ETH"}
                    </div>
                </div>
            </div>

            {/* 🔘 按钮区域 */}
            {!address ? (
                <div className="w-full bg-slate-700 py-4 rounded-xl text-center font-bold text-slate-400">
                    Connect Wallet First
                </div>
            ) : isTransacting ? (
                <button disabled className="w-full bg-slate-600 py-4 rounded-xl font-bold animate-pulse">
                    Processing...
                </button>
            ) : needsApproval ? (
                // 只有卖币且额度不够时，显示 Approve
                <button
                    onClick={handleApprove}
                    className="w-full bg-pink-600 hover:bg-pink-700 transition py-4 rounded-xl font-bold text-lg"
                >
                    Approve USDC
                </button>
            ) : (
                // 其他情况显示 Swap
                <button
                    onClick={handleSwap}
                    disabled={!amountsOut || amountsOut[1] === BigInt(0)}
                    className="w-full bg-blue-600 hover:bg-blue-700 transition py-4 rounded-xl font-bold text-lg disabled:opacity-50"
                >
                    {isEthIn ? "Swap ETH to USDC" : "Swap USDC to ETH"}
                </button>
            )}

            {/* 成功提示 */}
            {isTxSuccess && (
                <div className="mt-4 text-center text-green-400 text-sm">
                    ✅ Transaction Successful!
                </div>
            )}
        </div>
    );
}