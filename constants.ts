// 🔴 1. 填入你在 Remix 部署的真实地址
// 务必确认：TOKEN_A 是 Gold, TOKEN_B 是 Silver
export const TOKEN_A_ADDRESS = "0x16598A6DDCb0f0d9F3b939980c8a521B13a10EcD";
export const TOKEN_B_ADDRESS = "0x2Dc1c2B935c9f88c6685D3E370e615886D413ab6";
export const DEX_ADDRESS = "0x8ac3B351AC622b0E6804E0eaBFeEd9ed69d0719b";

// 🔵 2. Token ABI (标准的 ERC20 JSON 格式，防止报错)
export const TOKEN_ABI = [
  {
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    name: "approve",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    name: "allowance",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ name: "account", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

// 🔵 3. DEX ABI (SimpleDEX 的 JSON 格式)
export const DEX_ABI = [
  {
    inputs: [],
    name: "reserveA",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "reserveB",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "amountAIn", type: "uint256" }],
    name: "swapAforB",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "amountBIn", type: "uint256" }],
    name: "swapBforA",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
] as const;
