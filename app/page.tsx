import { ConnectButton } from "@rainbow-me/rainbowkit";
import SwapCard from "../components/SwapCard";
import SwapEthToUsdc from "../components/SwapEthToUsdc";

export default function Home() {
  return (
    // 背景：深黑底 + 粉色径向渐变
    <div className="min-h-screen bg-black text-white bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-pink-900/20 via-black to-black selection:bg-pink-500/30">
      {/* 导航栏 */}
      <nav className="p-6 flex justify-between items-center max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          {/* 模拟 Uniswap Logo */}
          <span className="text-3xl">🦄</span>
          <h1 className="text-xl font-bold tracking-tight text-white">
            Mini<span className="text-pink-500">Swap</span>
          </h1>
        </div>
        <ConnectButton showBalance={false} />
      </nav>

      {/* 主体内容：居中显示 Swap 卡片 */}
      <main className="flex flex-col items-center justify-center mt-12 px-4 gap-8">
        <SwapEthToUsdc />

        {/* 底部小字 */}
        {/* <div className="text-slate-600 text-sm text-center">
          <p>Designed for Sepolia Testnet</p>
          <p className="mt-1">x * y = k Automated Market Maker</p>
        </div> */}
      </main>
    </div>
  );
}
