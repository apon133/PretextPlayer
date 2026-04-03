# CinemASCII 🎞️

A professional-grade, real-time ASCII video player powered by `@chenglou/pretext`. Move beyond simple text-conversion tools—this is a high-performance rendering engine that turns video into fluid, cinematic ASCII art with zero DOM reflow.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-19-blue.svg)
![Vite](https://img.shields.io/badge/Vite-8-purple.svg)

## ✨ Features

- **Real-Time ASCII Transformation:** Fluid 60fps rendering of any video file directly in the browser.
- **Zero DOM Reflow:** Uses Pretext's Canvas font engine for pure arithmetic layout and maximum performance.
- **High-Resolution Recording:** Export your ASCII creations at **720p, 1080p, 1440p, or 4K** WebM.
- **Dynamic Color Modes:** Matrix (Green), Classic Color, Amber, Cyan, White, and Hue-shifting.
- **Custom Character Sets:** Multiple presets (Standard, Blocks, Binary, Matrix) plus the ability to define your own density mappings.
- **Snapshots:** One-click PNG capture of your current ASCII frame.
- **CRT Aethestic:** Optional scanline overlays for that perfect vintage terminal feel.

## 🚀 Tech Stack

- **React 19**
- **Vite 8**
- **@chenglou/pretext** - High-performance typography engine.
- **Web Audio API** - For synchronized audio capture during recording.
- **MediaStream Recording API** - For high-fidelity video exports.

## 🛠️ Getting Started

### Prerequisites

- Node.js (Latest stable version recommended)
- `pnpm` (recommended) or `npm`

### Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/mdaponahmed/pretext-porcess.git
    cd pretext-porcess
    ```

2.  **Install dependencies:**
    ```bash
    pnpm install
    # or
    npm install
    ```

3.  **Start the development server:**
    ```bash
    pnpm dev
    # or
    npm run dev
    ```

## 🎥 How to Use

1.  **Upload:** Drag and drop any video file into the player or click "Browse files."
2.  **Adjust:** Use the sidebar to tweak font size (density), choose looks (Matrix, Amber, etc.), and pick your preferred character set.
3.  **Play:** Hits "Play" to see the real-time conversion.
4.  **Export:** Select your target resolution (e.g., 4K), click "Record," and play the segment you want to save.

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](./LICENSE) file for the full text.

---

Created with ❤️ by [mdaponahmed](https://github.com/mdaponahmed)
