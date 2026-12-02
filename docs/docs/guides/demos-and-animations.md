---
sidebar_position: 2
title: Demos & Custom Animations
---

# Demos & Custom Animations

All built-in demos live in `controllers/demo.js` and use the optimized rendering helpers in `utils/utils.js`.

---

## Rendering Helpers (`utils/utils.js`)

| Helper | Purpose |
| :--- | :--- |
| `utils.getLayers(stage)` | Returns the Konva stage's layers, creating a single `listening: false` layer if none exist. |
| `utils.publish(ctxOrCanvas, rgbmatrix, { sync })` | Converts a `node-canvas` or 2D context to RGB using a reusable `Buffer` and pushes it to the matrix. |
| `utils.publishLayer(layer, rgbmatrix, opts)` | Publishes a single Konva layer. |
| `utils.publishLayers(layers, rgbmatrix, opts)` | Fast-paths single layers; composites multiple visible layers onto a reusable off-screen canvas and calls `.sync()` **once**. |
| `utils.clearLayers(layers, rgbmatrix)` | Destroys layer children, clears each canvas, and calls `rgbmatrix.clear().sync()` once. |
| `utils.startSyncLoop(rgbmatrix, onFrame, { targetFps })` | Drives an animation loop via `rgbmatrix.afterSync()` in lockstep with hardware refresh. Returns a `stop()` function. |
| `utils.exportCanvas(canvas, filePath)` | Asynchronously saves a canvas frame as a PNG for offline inspection. |
| `utils.setFpsLogging(bool)` / `utils.getFpsStats()` | Controls and reads live FPS and publish duration telemetry. |

---

## Writing a 60 FPS Animation

### Pattern A: Hardware-Synced Loop (`utils.startSyncLoop`)

For custom procedural animations or direct `node-canvas` drawing, `startSyncLoop` uses `rpi-led-matrix`'s `afterSync()` callback so your frame updates never drift out of phase with the panel's vertical refresh:

```js
const { createCanvas } = require('canvas');
const utils = require('../utils/utils');

function startPlasma(rgbmatrix) {
  const w = rgbmatrix.width();
  const h = rgbmatrix.height();
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  let x = 0;

  const stop = utils.startSyncLoop(
    rgbmatrix,
    (mat, dt, t) => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#00ff88';
      ctx.fillRect(x % w, h / 2 - 4, 8, 8);
      x += 2;

      // sync: false because startSyncLoop handles mat.sync() automatically
      utils.publish(canvas, mat, { sync: false });
    },
    { targetFps: 60 }
  );

  return stop;
}
```

### Pattern B: GSAP Single-Ticker Flush

When running multiple GSAP tweens simultaneously, attach a **single** `gsap.ticker` callback instead of publishing inside each tween's `onUpdate`. That guarantees at most one matrix flush per frame:

```js
const onTick = () => {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = style.color;
  ctx.fillRect(position.x, position.y, 10, 10);
  utils.publishLayers(layers, rgbmatrix);
};

gsap.gsap.ticker.fps(60);
gsap.gsap.ticker.add(onTick);
```

### Pattern C: Multi-Layer Konva Scenes

When using multiple Konva layers (e.g., a static background layer + an animated foreground layer):

1. Create every layer with `{ listening: false }` to disable the unused hit-detection canvas.
2. Only call `layer.draw()` on the layer that actually changed.
3. Call `utils.publishLayers(layers, rgbmatrix)`—it composites all visible layers in memory and calls `.sync()` **once**.
