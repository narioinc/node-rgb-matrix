---
slug: /
sidebar_position: 1
title: Introduction
---

import useBaseUrl from '@docusaurus/useBaseUrl';

<img
  src={useBaseUrl('/img/banner.svg')}
  alt="node-rgb-matrix — 60 FPS Canvas Engine for HUB75 RGB LED Matrices"
  className="matrix-banner"
/>

# node-rgb-matrix

**`node-rgb-matrix`** is a Node.js + Express server for controlling **HUB75 RGB LED matrix panels** on Raspberry Pi using standard HTML5 Canvas libraries (**node-canvas**, **Konva**, **GSAP**, and **Matter.js**) at up to **60 FPS**.

Instead of being limited to low-level pixel primitives and bitmap `.bdf` fonts, `node-rgb-matrix` renders scenes onto off-screen canvases and streams the resulting pixel buffer directly to [`rpi-led-matrix`](https://github.com/alexeden/rpi-led-matrix).

---

## Architecture Overview

```text
HTTP Client (curl / web UI / automation)
        │
        ▼
Express Server (app.js, routes/index.js, routes/demo.js)
        │
        ▼
Scene / Animation Layer (Konva / GSAP / Matter.js / node-canvas)
        │  listening: false, pixelRatio: 1
        ▼
utils/utils.js (publish / publishLayers)
   1. Composite visible layers onto reusable compositor canvas (if > 1 layer)
   2. Extract raw Cairo BGRA surface via canvas.toBuffer('raw')
   3. Copy RGB bytes into pre-allocated Buffer (strided i += 4, zero GC churn)
   4. rgbmatrix.drawBuffer(rgbBuf, w, h).sync() — once per frame
        │
        ▼
HUB75 LED Matrix Panel (via rpi-led-matrix C++ GPIO refresh thread)
```

---

## Why This Pipeline Hits 60 FPS

At **60 FPS**, each frame has a **16.67 ms** budget. On a 128×64 panel (`8,192` pixels, `24 KB` RGB buffer), the pipeline stays well inside that budget by:

- **Pre-allocating a single RGB `Buffer`** instead of allocating new `Uint8ClampedArray` + `Buffer` instances every frame.
- **Using `canvas.toBuffer('raw')`** to bypass `ctx.getImageData()`'s alpha un-premultiplication and extra copy.
- **Compositing layers once before `.sync()`** so multi-layer scenes never block on multiple hardware vsync waits per frame.
- **Disabling Konva's hit-detection canvas** (`listening: false`) and setting `Konva.pixelRatio = 1`.
- **Stopping previous animations** cleanly whenever a new demo is triggered, and pausing the Matter.js `requestAnimationFrame` timer when idle.
- **Providing board-specific hardware presets** (`DEVICE_PROFILE=zero2w|pi2|pi3|pi4|pi5`).

---

## Next Steps

- [Installation & Quick Start](./getting-started/installation) — set up system packages and launch the server.
- [Device-Specific Optimization Controls](./guides/device-optimization) — tune `node-rgb-matrix` and Raspberry Pi OS for your exact board.
- [REST API Reference](./guides/rest-api) — control demos, brightness, and FPS telemetry over HTTP.
- [Demos & Custom Animations](./guides/demos-and-animations) — explore built-in demos and build your own scenes.
