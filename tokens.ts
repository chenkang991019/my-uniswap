// src/constants.ts
import { type Address } from "viem";

// 定义代币的数据结构
export interface Token {
  symbol: string;
  name: string;
  address: Address;
  decimals: number;
  logo: string; // 可以放图片URL，或者简单的emoji
}

// Sepolia 测试网常用代币清单
export const TOKEN_LIST: Token[] = [
  {
    symbol: "USDC",
    name: "USDC",
    address: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238", // <--- 填你的
    decimals: 6, // 注意 USDC 通常是 6 位，去 Etherscan 确认一下
    logo: "💵",
  },
  {
    symbol: "USDT",
    name: "USDT",
    address: "0xaa8e23fb1079ea71e0a56f48a2aa51851d8433d0",
    decimals: 6,
    logo: "💴",
  },
  // {
  //   symbol: "UNI",
  //   name: "Uniswap",
  //   address: "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984", // Sepolia UNI
  //   decimals: 18,
  //   logo: "🦄",
  // },
  {
    symbol: "LINK",
    name: "Chainlink",
    address: "0x779877A7B0D9E8603169DdbD7836e478b4624789", // Sepolia LINK
    decimals: 18,
    logo: "🔗",
  },
  // 你可以自己去 Etherscan 找更多币加进来
];

// WETH 地址单独存，因为它是路由的锚点
export const WETH_ADDRESS: Address =
  "0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9";
export const ROUTER_ADDRESS: Address =
  "0xC532a74256D3Db42D0Bf7a0400fEFDbad7694008";
