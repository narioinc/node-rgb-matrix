---
sidebar_position: 4
title: Troubleshooting
---

# Troubleshooting

## Permission Denied / Hardware Init Fails

`rpi-led-matrix` requires root access to map Raspberry Pi GPIO memory. Always start the server with `sudo -E`:

```bash
DEVICE_PROFILE=pi3 sudo -E npm start
```

Using `-E` ensures environment variables like `DEVICE_PROFILE`, `MATRIX_CHAIN`, and `DEBUG_FPS` are passed through to Node.js.

---

## Ghosting, Flickering, or Garbled Pixels

1. **Increase `GPIO_SLOWDOWN`** one step at a time (`1` → `2` → `3` → `4`):
   ```bash
   GPIO_SLOWDOWN=4 sudo -E npm start
   ```
2. **Disable onboard audio** (`dtparam=audio=off` in `/boot/config.txt` or `/boot/firmware/config.txt`) and reboot.
3. **Check your `HARDWARE_MAPPING`** (e.g., `HARDWARE_MAPPING=AdafruitHatPwm` if using an Adafruit RGB Matrix Bonnet/HAT with the PWM solder bridge).

---

## Swapped Red & Blue Colors

`USE_RAW_BUFFER=1` reads Cairo's native `BGRA` surface directly on little-endian systems for maximum speed. If colors appear channel-swapped on an uncommon platform or Cairo build, switch back to standard `ImageData`:

```bash
USE_RAW_BUFFER=0 sudo -E npm start
```

---

## FPS Stuck Around 30 FPS

- Verify your hardware refresh rate is well above 60 Hz by lowering `PWM_BITS` (`8` or `9`) and setting `PWM_DITHER_BITS=1`.
- Enable `DEBUG_FPS=1` to check `last publish: X.XX ms`. If publish time is `< 2 ms` but FPS is still `~30`, the bottleneck is either the panel's hardware refresh rate or heavy Cairo drawing (such as shadows/blurs or re-drawing unchanged layers every frame).
- On 4-core Raspberry Pis, add `isolcpus=3` to `/boot/cmdline.txt` (or `/boot/firmware/cmdline.txt`).

---

## `npm install` Hangs on Raspberry Pi Zero 2 W

- Set `"rpi-led-matrix": "1.11.1"` in `package.json`.
- Run `npm install --foreground-scripts --loglevel verbose`.
- Allow 20+ minutes for native C++ bindings to finish compiling.
