<div align="center">
  <img src="/Users/mdaponahmed/.gemini/antigravity/brain/075d8871-c345-4760-8447-b0ea56b71d2f/cinemascii_header_banner_1775186590697.png" alt="CinemASCII - Real-time ASCII Video Player Header" width="100%" />

  # CinemASCII 🎞️
  ### The Professional High-Performance Real-time ASCII Video Renderer
  
  [![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
  [![React](https://img.shields.io/badge/React-19-blue.svg)](https://react.dev/)
  [![Vite](https://img.shields.io/badge/Vite-8-purple.svg)](https://vitejs.dev/)

  **CinemASCII** is not just an ASCII converter; it's a high-performance **real-time video-to-text rendering engine**. Powered by `@chenglou/pretext`, it transforms any video file into fluid, cinematic ASCII art directly in your browser with **zero DOM reflow** and professional-grade export capabilities.

  [**View Repo on GitHub**](https://github.com/apon133/PretextPlayer) | [**Report Bug**](https://github.com/apon133/PretextPlayer/issues)

  ## 🎥 Demo Video

  Check out the real-time rendering engine in action:

  <video src="assets/demo.mp4" width="100%" controls autoplay muted loop title="CinemASCII Demo Video"></video>

</div>

---

## 🌟 Key Features

CinemASCII leverages cutting-edge web technologies to deliver an unparalleled ASCII experience.

- **🚀 Real-Time 60FPS Rendering:** Experience fluid, lag-free ASCII transformation of any video file (MP4, WebM, MOV).
- **⚡ High-Performance Typography:** Uses the Pretext's Canvas font engine for pure arithmetic layout—achieving speeds unreachable by traditional DOM-based tools.
- **🎬 Ultra-HD Export Support:** Record and download your ASCII creations in **720p, 1080p, 1440p (2K), or 2160p (4K)** WebM format.
- **🎨 Dynamic Visual Styles:** Choose from multiple themes: *Matrix (Green), Classic Color, Amber Terminal, Cyan Glow, and White Monochrome*.
- **⌨️ Custom Character Mapping:** Use presets like *Standard, Blocks, Binary, or Matrix* characters, or define your own custom character density map.
- **📸 High-Res Snapshots:** Capture beautiful PNG frames of your ASCII art with a single click.
- **📺 Retro CRT Aesthetic:** Toggle scanlines and flicker effects for that authentic vintage terminal look.

## 🛠️ The Tech Stack

CinemASCII is built for performance and modern browser compatibility.

*   **React 19:** Utilizing the latest React features for efficient UI management.
*   **Vite 8:** Lightning-fast HMR and build optimizations.
*   **@chenglou/pretext:** The powerhouse typography engine that makes 60fps ASCII possible.
*   **Web Audio API:** Ensures perfectly synchronized audio capture during video recordings.
*   **MediaStream Recording API:** For high-fidelity, lossless video exports directly from the canvas.

## 🚀 Getting Started

### Prerequisites
- Node.js (Latest stable version)
- `pnpm` (recommended) or `npm`

### Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/apon133/PretextPlayer.git
    cd PretextPlayer
    ```

2.  **Install dependencies:**
    ```bash
    pnpm install
    ```

3.  **Launch Development Server:**
    ```bash
    pnpm dev
    ```

## 🎥 How to Use CinemASCII

1.  **Upload:** Drag & drop any video or click "Browse files."
2.  **Customize:** Use the sidebar to adjust font size (character density) and select your color palette.
3.  **Render:** Press "Play" to watch the real-time conversion.
4.  **Export:** Select your resolution (up to 4K), click "Record," and save your ASCII masterpiece.

## ❓ Why CinemASCII? (SEO FAQ)

### Is this a video-to-ASCII converter?
Yes, but unlike traditional converters that generate static text files, CinemASCII is a **real-time player** that renders video at 60fps using a specialized font engine.

### Can I export the results?
Yes. CinemASCII supports high-resolution recording (up to 4K WebM) with synchronized audio, making it perfect for creative video editing and social media.

### What is Pretext?
[Pretext](https://github.com/chenglou/pretext) is a high-performance typography engine that bypasses the browser's slow DOM layout in favor of fast canvas arithmetic.

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](./LICENSE) file for more details.

---

<p align="center">
  Built with ❤️ for the ASCII Art Community by <a href="https://github.com/apon133">apon133</a>
</p>
