---
sidebar_position: 3
title: Device-Specific Optimization Controls
---

# Device-Specific Optimization Controls

Achieving a locked **60 FPS** on an RGB LED matrix depends on balancing two workloads on your Raspberry Pi:
1. **`rpi-led-matrix`'s C++ GPIO refresh thread**, which continuously bit-bangs the HUB75 panel.
2. **Node.js + Cairo rendering**, which draws each frame and pushes the RGB buffer to the matrix.

`node-rgb-matrix` ships with built-in board profiles (`utils/deviceProfiles.js`) and fine-grained environment variable controls so you can tune performance for your exact Raspberry Pi without modifying code.

---

## 1. Built-in Device Profiles (`DEVICE_PROFILE`)

Select your board preset at startup:

```bash
DEVICE_PROFILE=zero2w DEBUG_FPS=1 sudo -E npm start
```

| Profile | Target Board | `gpioSlowdown` | `pwmBits` | `pwmDitherBits` | `pwmLsbNanoseconds` | `limitRefreshRateHz` |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `zero2w` | Raspberry Pi Zero 2 W | `2` | `8` | `1` | `130` | `120` |
| `pi2` | Raspberry Pi 2 | `1` | `8` | `1` | `130` | `120` |
| `pi3` | Raspberry Pi 3 / 3B+ | `2` | `9` | `1` | `130` | `120` |
| `pi4` | Raspberry Pi 4 *(default)* | `4` | `11` | `0` | `130` | `0` (uncapped) |
| `pi5` | Raspberry Pi 5 | `4` | `11` | `0` | `130` | `0` (uncapped) |

---

## 2. Environment Variable Controls

Every preset value and panel dimension can be overridden individually via environment variables:

### Panel Geometry & Wiring

| Variable | Default | Description |
| :--- | :--- | :--- |
| `MATRIX_ROWS` | `64` | Height (in pixels) of a single HUB75 panel (e.g., `32` or `64`). |
| `MATRIX_COLS` | `64` | Width (in pixels) of a single HUB75 panel (e.g., `32` or `64`). |
| `MATRIX_CHAIN` | `2` | Number of daisy-chained panels (`64 × 2 = 128` pixels wide). |
| `MATRIX_PARALLEL` | `1` | Number of parallel chains (`1`–`3`, depending on your HAT/bonnet). |
| `HARDWARE_MAPPING` | `Regular` | GPIO pinout (`Regular`, `AdafruitHat`, `AdafruitHatPwm`, `ComputeModule`, etc.). |

### Hardware Timing & PWM Controls

| Variable | Default | Impact on FPS & Visual Quality |
| :--- | :--- | :--- |
| `GPIO_SLOWDOWN` | *profile* | Inserts NOP cycles between GPIO writes (`0`–`4`). Too low causes ghosting/glitches; too high reduces max refresh rate. |
| `PWM_BITS` | *profile* | Color bit depth (`1`–`11`). Dropping from `11` to `8` or `9` dramatically boosts hardware refresh rate and lowers CPU usage on Pi 2/3/Zero 2W. |
| `PWM_DITHER_BITS` | *profile* | Temporal dithering (`0`–`2`). Set to `1` when using `PWM_BITS=8` or `9` to preserve smooth gradients. |
| `PWM_LSB_NS` | `130` | Duration of the least-significant PWM bit in nanoseconds. Lowering (e.g., `100`) increases refresh rate at a slight brightness cost. |
| `LIMIT_REFRESH_HZ` | *profile* | Caps the panel's hardware refresh rate (`0` = uncapped). Setting `120` prevents the GPIO thread from burning extra CPU cycles beyond what 60 FPS needs. |
| `BRIGHTNESS` | `50` | Initial brightness (`1`–`100`). Can also be changed live via `POST /settings`. |

### Software Pipeline & Telemetry Controls

| Variable | Default | Description |
| :--- | :--- | :--- |
| `USE_RAW_BUFFER` | `1` | Uses `canvas.toBuffer('raw')` (zero `getImageData` overhead). Set to `0` if you need to fall back to `ctx.getImageData()` (e.g., unusual channel order). |
| `DEBUG_FPS` | `0` | Set to `1` to print measured FPS and publish latency (`ms`) every second. Can also be toggled live via `POST /settings`. |
| `PORT` | `3000` | HTTP server listen port. |

---

## 3. Per-Board Tuning Recommendations

### Raspberry Pi Zero 2 W
- **Start with:** `DEVICE_PROFILE=zero2w DEBUG_FPS=1 sudo -E npm start`
- Keep `PWM_BITS=8` and `PWM_DITHER_BITS=1` to keep hardware refresh ≥ 120 Hz while leaving CPU headroom for Cairo.
- Keep active Konva layers to **1–2** for heavy 60 FPS animations; use raw `node-canvas` for physics/procedural scenes.
- Pin `"rpi-led-matrix": "1.11.1"` if compilation stalls on newer versions.

### Raspberry Pi 2
- **Start with:** `DEVICE_PROFILE=pi2 DEBUG_FPS=1 sudo -E npm start`
- `GPIO_SLOWDOWN=1` is usually sufficient on Pi 2; bump to `2` only if you see pixel flickering or ghosting.
- Prefer single-layer `node-canvas` drawing over multi-layer Konva scenes for complex 60 FPS animations.

### Raspberry Pi 3 / 3B+
- **Start with:** `DEVICE_PROFILE=pi3 DEBUG_FPS=1 sudo -E npm start`
- Handles `PWM_BITS=9` + `PWM_DITHER_BITS=1` comfortably at 60 FPS with 2–3 layers.
- If you see slight ghosting on long chains (`MATRIX_CHAIN >= 3`), raise `GPIO_SLOWDOWN=3`.

### Raspberry Pi 4 & Pi 5
- **Start with:** `DEVICE_PROFILE=pi4` (or `pi5`)
- Enough CPU headroom for full `PWM_BITS=11`, multiple composited layers, and complex Matter.js/GSAP scenes at 60+ FPS.
- `GPIO_SLOWDOWN=4` is recommended to match fast GPIO output slew rates on Pi 4/5.

---

## 4. Raspberry Pi OS-Level Optimizations

For jitter-free 60 FPS rendering, apply these standard `rpi-rgb-led-matrix` OS tweaks:

### Isolate a CPU Core for the GPIO Thread (4-Core Pis)
Edit `/boot/cmdline.txt` (or `/boot/firmware/cmdline.txt` on Raspberry Pi OS Bookworm) and append `isolcpus=3` to the single boot line, then reboot:

```text
... rootwait isolcpus=3
```

This keeps Linux tasks and Node.js off CPU core 3 so the hardware refresh thread runs without preemption stutters.

### Disable Conflicting Onboard Peripherals
In `/boot/config.txt` (or `/boot/firmware/config.txt`):

```ini
# Disable onboard audio (conflicts with hardware PWM used by rpi-led-matrix)
dtparam=audio=off
```

Also disable 1-Wire (`w1-gpio`) via `sudo raspi-config` if not used, as 1-Wire polling causes periodic kernel latency spikes.

---

## 5. Verifying 60 FPS Performance

Enable live telemetry either at startup (`DEBUG_FPS=1`) or at runtime:

```bash
curl -X POST http://<pi-ip>:3000/settings \
  -H "Content-Type: application/json" \
  -d '{"fpsLogging": true}'
```

Watch the console output:
```text
[node-rgb-matrix] 60 FPS (last publish: 0.85 ms)
```

Or query `GET /` to inspect `{ fps, frameTimeMs }` programmatically.
