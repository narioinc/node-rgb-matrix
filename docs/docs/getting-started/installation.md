---
sidebar_position: 1
title: Installation & Quick Start
---

# Installation & Quick Start

## 1. Install System Dependencies

`node-canvas` requires native Cairo and Pango development headers. On Debian / Raspberry Pi OS, run:

```bash
sudo apt-get update
sudo apt-get install -y \
  build-essential \
  libcairo2-dev \
  libpango1.0-dev \
  libjpeg-dev \
  libgif-dev \
  librsvg2-dev
```

## 2. Clone & Install Node Packages

```bash
git clone https://github.com/narioinc/node-rgb-matrix.git
cd node-rgb-matrix
npm install --build-from-source
```

:::tip Non-x86 Architectures (ARM / Raspberry Pi)
Always pass `--build-from-source` on ARM boards so `node-canvas` and `rpi-led-matrix` compile native binaries matching your Raspberry Pi's architecture and installed Cairo libraries.
:::

### Special Notes for Raspberry Pi Zero 2 W

- If `rpi-led-matrix` v1.12–v1.14 stalls during compilation on a Zero 2 W, pin `"rpi-led-matrix": "1.11.1"` in `package.json`.
- Run installation with foreground script logging so `node-gyp` does not hang silently:
  ```bash
  npm install --foreground-scripts --loglevel verbose
  ```
- Native compilation on a Pi Zero 2 W can take **20+ minutes**. Pi 3, 4, and 5 compile significantly faster.

## 3. Configure Your Panel & Start the Server

`rpi-led-matrix` requires root privileges for direct GPIO access. Use `sudo -E` so your environment variables (`DEVICE_PROFILE`, panel dimensions, etc.) are preserved:

```bash
DEVICE_PROFILE=pi3 \
MATRIX_ROWS=64 \
MATRIX_COLS=64 \
MATRIX_CHAIN=2 \
DEBUG_FPS=1 \
sudo -E npm start
```

The Express server listens on `0.0.0.0:3000` (override with `PORT=<port>`).

## 4. Verify It Works

```bash
# Check status, dimensions, active profile, and FPS stats
curl http://<pi-ip>:3000/

# Run the GSAP 60 FPS animation demo
curl http://<pi-ip>:3000/demo/3

# Run the Matter.js physics demo
curl http://<pi-ip>:3000/demo/6

# Clear the matrix
curl http://<pi-ip>:3000/demo/0
```
