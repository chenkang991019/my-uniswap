import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers"; // 引入
// layout.tsx
import { Toaster } from "sonner"; // <--- 引入
import Header from "../components/Header"; // <--- 引入

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "DeFi Staking Dashboard",
  description: "Stake DEVT to earn rewards",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <div className="h-screen bg-black">
            <Header />
            {children}
            <Toaster position="top-right" theme="dark" />
          </div>
        </Providers>
      </body>
    </html>
  );
}
