"use client";
// import Link from "next/link";
// import { usePathname } from "next/navigation";

import { ConnectButton } from "@rainbow-me/rainbowkit";

export default function Header() {
  //   const pathname = usePathname();
  //   // 判断链接是否激活的辅助函数
  //   const isActive = (path: string) => pathname === path;
  return (
    /* 导航栏 */
    <div className="sticky top-0 z-50 bg-black text-white bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-pink-900/20 via-black to-black selection:bg-pink-500/30">
      <nav className="p-6 flex justify-between items-center max-w-7xl mx-auto ">
        <div className="flex items-center gap-2">
          {/* 模拟 Uniswap Logo */}
          <span className="text-3xl">🦄</span>
          <h1 className="text-xl font-bold tracking-tight text-white">
            Mini<span className="text-pink-500">Swap</span>
          </h1>

          {/* 左侧：导航链接 */}
          {/* <div className="flex bg-slate-900/50 p-1 rounded-xl border border-slate-800 backdrop-blur-sm ml-12">
            <Link
              href="/"
              className={`px-6 py-2 rounded-lg font-bold transition-all duration-300 ${
                isActive("/")
                  ? "bg-slate-800 text-white shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Swap
            </Link>
            <Link
              href="/Pool"
              className={`px-6 py-2 rounded-lg font-bold transition-all duration-300 ${
                isActive("/Pool")
                  ? "bg-slate-800 text-white shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Pool
            </Link> 
          </div> */}
        </div>

        <ConnectButton showBalance={false} />
      </nav>
    </div>
  );
}
