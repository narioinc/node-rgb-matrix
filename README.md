<p align="center">
  <a href="https://narioinc.github.io/node-rgb-matrix/">
    <img src="./assets/banner.svg" alt="node-rgb-matrix — 60 FPS Canvas Engine for HUB75 RGB LED Matrices" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://narioinc.github.io/node-rgb-matrix/">
    <img src="https://img.shields.io/badge/Docs-narioinc.github.io%2Fnode--rgb--matrix-00E5FF?style=for-the-badge&logo=docusaurus&logoColor=070B14&labelColor=0D1426" alt="Documentation" />
  </a>
  <a href="https://narioinc.github.io/node-rgb-matrix/guides/device-optimization">
    <img src="https://img.shields.io/badge/Device_Optimization-60_FPS_Guide-FF2E93?style=for-the-badge&logo=raspberrypi&logoColor=white&labelColor=0D1426" alt="Device Optimization Guide" />
  </a>
</p>

> **Full Documentation:** **[https://narioinc.github.io/node-rgb-matrix/](https://narioinc.github.io/node-rgb-matrix/)**

# node-rgb-matrix

A Node.js + Express server for driving **HUB75 RGB LED matrix panels** on Raspberry Pi with the full power of HTML5 Canvas, **Konva**, **GSAP**, and **Matter.js**—targeting a smooth **60 FPS**.

Built on top of [`rpi-led-matrix`](https://github.com/alexeden/rpi-led-matrix), this project renders scenes onto off-screen [`node-canvas`](https://github.com/Automattic/node-canvas) / [`Konva`](https://github.com/konvajs/konva) layers, converts the raw Cairo pixel buffer to RGB using a zero-allocation reusable buffer, composites layers in memory, and dispatches a single frame per hardware refresh.

---

## Key Features

- **60 FPS Canvas-to-Matrix Pipeline**: Pre-allocated RGB `Buffer`, strided pixel copy (no modulo/branching), Cairo raw-buffer fast path (`canvas.toBuffer('raw')`), and single `.sync()` per frame even with multiple layers.
- **Konva Scene Graph & Layers**: Non-listening Konva layers (`listening: false`, `pixelRatio = 1`) eliminate unused hit-canvas overhead.
- **Animations & Physics**: Built-in demos using **GSAP** tweens, **Konva.Tween**, and **Matter.js** physics with a headless Node renderer.
- **Device-Specific Optimization Profiles**: Ready-to-use presets (`zero2w`, `pi2`, `pi3`, `pi4`, `pi5`) plus fine-grained environment variable controls.
- **REST API + Live Telemetry**: Control demos, adjust brightness, and toggle FPS logging over HTTP.

---

## Prerequisites

Install the native Cairo/Pango dependencies required by `node-canvas` on Debian / Raspberry Pi OS:

```bash
sudo apt-get update
sudo apt-get install -y build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev
```

---

## Installation & Quick Start

```bash
git clone https://github.com/narioinc/node-rgb-matrix.git
cd node-rgb-matrix
npm install --build-from-source
```

Start the server on port `3000` (root privileges are required by `rpi-led-matrix` for GPIO/hardware access; use `sudo -E` so environment variables are preserved):

```bash
# Pick the profile matching your Raspberry Pi: zero2w | pi2 | pi3 | pi4 | pi5
DEVICE_PROFILE=pi3 DEBUG_FPS=1 sudo -E npm start
```

Test it from another machine or locally:

```bash
# Check server status, dimensions, active profile, and FPS stats
curl http://<pi-ip>:3000/

# Run demos 0–6 (e.g., demo 3 = GSAP animation, demo 6 = Matter.js physics)
curl http://<pi-ip>:3000/demo/3

# Adjust brightness (0–100) and toggle FPS console logging at runtime
curl -X POST http://<pi-ip>:3000/settings \
  -H "Content-Type: application/json" \
  -d '{"brightness": 65, "fpsLogging": true}'
```

---

## REST API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Returns matrix dimensions, active device profile, and current FPS/frame-time telemetry. |
| `GET` | `/demo/:demoId` | Stops any active demo and launches demo `0`–`6` (`0`: clear, `1`: native shapes, `2`: Konva text, `3`: GSAP animation, `4`: Konva shapes, `5`: Konva tween, `6`: Matter.js physics). |
| `POST` | `/settings` | Updates runtime settings: `{ "brightness": 0..100, "fpsLogging": true|false }`. |
| `POST` | `/mode` | Mode switching endpoint (`{ "mode": "..." }`). |

---

## Device-Specific Optimization Controls

Use `DEVICE_PROFILE` to apply tuned defaults for your Raspberry Pi model, and override any parameter individually with environment variables.

### Built-in Device Profiles

| Profile (`DEVICE_PROFILE`) | Target Board | `gpioSlowdown` | `pwmBits` | `pwmDitherBits` | `limitRefreshRateHz` | Notes |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `zero2w` | Raspberry Pi Zero 2 W | `2` | `8` | `1` | `120` | Balanced for 60 FPS on quad-core Cortex-A53 |
| `pi2` | Raspberry Pi 2 | `1` | `8` | `1` | `120` | Reduced PWM depth frees CPU for Cairo rendering |
| `pi3` | Raspberry Pi 3 / 3B+ | `2` | `9` | `1` | `120` | 9-bit PWM + dithering for smooth 60 FPS |
| `pi4` | Raspberry Pi 4 *(default)* | `4` | `11` | `0` | `0` (unlimited) | Full 11-bit color depth; `gpioSlowdown=4` prevents ghosting |
| `pi5` | Raspberry Pi 5 | `4` | `11` | `0` | `0` (unlimited) | Full 11-bit color depth |

### Environment Variable Overrides

| Variable | Default | Description |
| :--- | :--- | :--- |
| `DEVICE_PROFILE` | `pi4` | Selects a board preset (`zero2w`, `pi2`, `pi3`, `pi4`, `pi5`). |
| `MATRIX_ROWS` | `64` | Pixel height of a single HUB75 panel. |
| `MATRIX_COLS` | `64` | Pixel width of a single HUB75 panel. |
| `MATRIX_CHAIN` | `2` | Number of panels daisy-chained horizontally (`64 * 2 = 128` wide). |
| `MATRIX_PARALLEL` | `1` | Number of parallel chains (1–3 depending on bonnet/HAT). |
| `HARDWARE_MAPPING` | `Regular` | `rpi-led-matrix` GPIO mapping (`Regular`, `AdafruitHat`, `AdafruitHatPwm`, etc.). |
| `GPIO_SLOWDOWN` | *profile* | Slows GPIO timing (`0`–`4`) to prevent visual artifacts on faster Pis. |
| `PWM_BITS` | *profile* | Color bit depth (`1`–`11`). Lowering to `8`–`9` boosts refresh rate and cuts CPU load. |
| `PWM_DITHER_BITS` | *profile* | Temporal dithering bits (`0`–`2`) to recover perceived color depth at lower `PWM_BITS`. |
| `PWM_LSB_NS` | `130` | Base PWM pulse duration in nanoseconds (higher = brighter/slower refresh). |
| `LIMIT_REFRESH_HZ` | *profile* | Caps hardware refresh rate (`0` = uncapped). Setting `120` leaves CPU headroom for Node.js. |
| `BRIGHTNESS` | `50` | Initial panel brightness (`1`–`100`). |
| `USE_RAW_BUFFER` | `1` | Set to `0` to fall back from `canvas.toBuffer('raw')` to `ctx.getImageData()`. |
| `DEBUG_FPS` | `0` | Set to `1` to log measured FPS and publish latency every second. |
| `PORT` | `3000` | HTTP server port. |

### Raspberry Pi Zero 2 W Build Notes

- If `rpi-led-matrix` v1.12–v1.14 stalls during native compilation on a Zero 2 W, pin `"rpi-led-matrix": "1.11.1"` in `package.json`.
- Run `npm install --foreground-scripts --loglevel verbose` so `node-gyp` does not appear hung.
- Native C++ compilation on a Zero 2 W can take **20+ minutes**; Pi 3/4/5 compile much faster.

### Recommended Raspberry Pi OS Tweaks for Locked 60 FPS

1. **Isolate a CPU core** for the `rpi-led-matrix` GPIO refresh thread by adding `isolcpus=3` to `/boot/cmdline.txt` (or `/boot/firmware/cmdline.txt` on Bookworm) on 4-core Pis, then reboot.
2. **Disable onboard audio** (`dtparam=audio=off` in `/boot/config.txt`) if using hardware PWM (`AdafruitHatPwm` / `Regular`), as the PWM peripheral conflicts with audio.
3. **Disable unused interfaces** (1-Wire, SPI/I2C if not needed) via `raspi-config` to reduce kernel interrupt jitter.

---

## Full Documentation (Docusaurus)

A full Docusaurus documentation site is included in [`docs/`](./docs), covering architecture, installation, REST API, custom animations, and deep-dive device optimization guides.

```bash
cd docs
npm install
npm start
```

To build a static site for deployment:

```bash
cd docs
npm run build
```

---

## License

See [LICENSE](./LICENSE).
