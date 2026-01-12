# 🦄 Modern Uniswap V2 Interface

A polished, responsive, and fully functional decentralized exchange (DEX) interface inspired by Uniswap V2. Built with the latest modern web stack to ensure high performance and top-tier user experience.

![App Screenshot](./public/screenshot.png)

🚀 **Live Demo**: [Click here to visit](https://my-uniswap.vercel.app/)

## ✨ Key Features

This isn't just a UI copy; it includes full Web3 integration logic on the **Sepolia Testnet**.

- **⚡️ Instant Swaps**: Seamless ETH <-> ERC20 token swapping mechanism.
- **🎨 Modern UI/UX**: Built with **shadcn/ui** for accessibility and **GSAP** for smooth, professional animations.
- **🔌 Wallet Integration**: Full support for MetaMask, Rainbow, and other wallets via **RainbowKit**.
- **⚙️ Advanced Settings**: Adjustable **Slippage Tolerance** for transaction safety.
- **🔍 Token Discovery**: Real-time token searching and filtering.
- **📱 Fully Responsive**: Optimized for mobile and desktop experiences.
- **💡 Smart Logic**: Automatic balance checking, "Max" input functionality, and real-time exchange rate calculation.

## 🛠️ Tech Stack

This project uses the most current and robust tools in the React/Web3 ecosystem:

- **Framework**: [Next.js 16]
- **Language**: [TypeScript]
- **Styling**: [Tailwind CSS]
- **Components**: [shadcn/ui]
- **Animations**: [GSAP]
- **Web3 Hooks**: [Wagmi v2]
- **Blockchain Utils**: [Viem]
- **Wallet UI**: [RainbowKit]
- **Notifications**: [Sonner]

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/chenkang991019/my-uniswap.git
    cd my-uniswap
    ```
2.  **Install dependencies**
    ```bash
    npm install
    # or
    yarn install
    ```
3.  **Configure Environment Variables**
    Create a `.env.local` file in the root directory and add your WalletConnect Project ID:

    ```bash
    NEXT_PUBLIC_PROJECT_ID=your_project_id_here
    ```

    _(You can get a free ID from [WalletConnect Cloud](https://cloud.walletconnect.com/))_

4.  **Run the development server**
    ```bash
    npm run dev
    ```

## 🧪 Testing

This application runs on the **Sepolia Testnet**.

1.  Connect your wallet (switch to Sepolia).
2.  Obtain some Sepolia ETH from a faucet.
3.  Try swapping ETH for USDC (Demo Token) or vice versa.
