const fs = require("fs");
const os = require("os");
const Konva = require("konva");
const { createCanvas } = require("canvas");

// Avoid HiDPI scaling overhead on LED matrices
Konva.pixelRatio = 1;

const IS_LITTLE_ENDIAN = os.endianness() === "LE";
const USE_RAW_BUFFER = process.env.USE_RAW_BUFFER !== "0";

// Reusable buffers/canvases keyed by "WxH" to avoid per-frame GC allocations
let cachedKey = "";
let cachedRgbBuf = null;
let cachedCompCanvas = null;
let cachedCompCtx = null;

// Optional FPS telemetry (enable with DEBUG_FPS=1 or utils.setFpsLogging(true))
let fpsLoggingEnabled = process.env.DEBUG_FPS === "1";
let fpsFrameCount = 0;
let fpsWindowStart = Date.now();
let lastFps = 0;
let lastFrameTimeMs = 0;

function getRgbBuffer(w, h) {
  const key = `${w}x${h}`;
  if (cachedKey !== key || !cachedRgbBuf) {
    cachedKey = key;
    cachedRgbBuf = Buffer.allocUnsafe(w * h * 3);
    cachedCompCanvas = null;
    cachedCompCtx = null;
  }
  return cachedRgbBuf;
}

function getCompositor(w, h) {
  getRgbBuffer(w, h);
  if (!cachedCompCanvas) {
    cachedCompCanvas = createCanvas(w, h);
    cachedCompCtx = cachedCompCanvas.getContext("2d");
  }
  return { canvas: cachedCompCanvas, ctx: cachedCompCtx };
}

/**
 * Convert Cairo raw 32-bit surface buffer (BGRA on LE, ARGB on BE) into RGB.
 */
function copyRawToRgb(raw, rgbBuf) {
  const len = raw.length;
  if (IS_LITTLE_ENDIAN) {
    for (let i = 0, j = 0; i < len; i += 4, j += 3) {
      rgbBuf[j] = raw[i + 2];     // R
      rgbBuf[j + 1] = raw[i + 1]; // G
      rgbBuf[j + 2] = raw[i];     // B
    }
  } else {
    for (let i = 0, j = 0; i < len; i += 4, j += 3) {
      rgbBuf[j] = raw[i + 1];     // R
      rgbBuf[j + 1] = raw[i + 2]; // G
      rgbBuf[j + 2] = raw[i + 3]; // B
    }
  }
}

/**
 * Convert Canvas 2D ImageData RGBA buffer into RGB (no modulo/branching).
 */
function copyRgbaToRgb(rgba, rgbBuf) {
  const len = rgba.length;
  for (let i = 0, j = 0; i < len; i += 4, j += 3) {
    rgbBuf[j] = rgba[i];
    rgbBuf[j + 1] = rgba[i + 1];
    rgbBuf[j + 2] = rgba[i + 2];
  }
}

function recordFrame(startHr) {
  const elapsedNs = Number(process.hrtime.bigint() - startHr);
  lastFrameTimeMs = elapsedNs / 1e6;
  fpsFrameCount++;
  const now = Date.now();
  const delta = now - fpsWindowStart;
  if (delta >= 1000) {
    lastFps = Math.round((fpsFrameCount * 1000) / delta);
    if (fpsLoggingEnabled) {
      console.log(
        `[node-rgb-matrix] ${lastFps} FPS (last publish: ${lastFrameTimeMs.toFixed(2)} ms)`
      );
    }
    fpsFrameCount = 0;
    fpsWindowStart = now;
  }
}

function extractNativeCanvas(target) {
  if (!target) return null;
  if (typeof target.toBuffer === "function") return target;
  if (target.canvas && typeof target.canvas.toBuffer === "function") {
    return target.canvas;
  }
  if (typeof target.getNativeCanvasElement === "function") {
    return target.getNativeCanvasElement();
  }
  return null;
}

const utils = {
  /**
   * Wait for `t` milliseconds.
   */
  wait: function (t) {
    return new Promise((ok) => setTimeout(ok, t));
  },

  /**
   * Toggle periodic FPS console logging at runtime.
   */
  setFpsLogging: function (enabled) {
    fpsLoggingEnabled = Boolean(enabled);
    fpsFrameCount = 0;
    fpsWindowStart = Date.now();
  },

  /**
   * Return the latest measured FPS and publish duration.
   */
  getFpsStats: function () {
    return {
      fps: lastFps,
      frameTimeMs: Number(lastFrameTimeMs.toFixed(2)),
      logging: fpsLoggingEnabled,
    };
  },

  /**
   * Publish a Canvas 2D context or node-canvas element to the RGB matrix.
   * Uses pre-allocated RGB buffer + Cairo raw buffer fast path when available.
   *
   * @param {CanvasRenderingContext2D|Canvas} ctxOrCanvas
   * @param {*} rgbmatrix
   * @param {{ sync?: boolean }} [options]
   */
  publish: function (ctxOrCanvas, rgbmatrix, options = {}) {
    const startHr = process.hrtime.bigint();
    const w = rgbmatrix.width();
    const h = rgbmatrix.height();
    const rgbBuf = getRgbBuffer(w, h);
    const shouldSync = options.sync !== false;

    const nativeCanvas = USE_RAW_BUFFER ? extractNativeCanvas(ctxOrCanvas) : null;
    if (nativeCanvas) {
      const raw = nativeCanvas.toBuffer("raw");
      copyRawToRgb(raw, rgbBuf);
    } else {
      const ctx =
        typeof ctxOrCanvas.getImageData === "function"
          ? ctxOrCanvas
          : ctxOrCanvas.getContext("2d");
      const rgba = ctx.getImageData(0, 0, w, h).data;
      copyRgbaToRgb(rgba, rgbBuf);
    }

    rgbmatrix.drawBuffer(rgbBuf, w, h);
    if (shouldSync) {
      rgbmatrix.sync();
    }
    recordFrame(startHr);
  },

  /**
   * Publish a single Konva Layer to the RGB matrix.
   */
  publishLayer: function (layer, rgbmatrix, options) {
    const target =
      typeof layer.getNativeCanvasElement === "function"
        ? layer.getNativeCanvasElement()
        : layer.getContext();
    utils.publish(target, rgbmatrix, options);
  },

  /**
   * Composite one or more Konva Layers and publish them to the RGB matrix
   * with a single buffer conversion and a single .sync() call per frame.
   */
  publishLayers: function (layers, rgbmatrix, options) {
    if (!layers || layers.length === 0) return;

    // Fast path for single layer: avoid extra compositor drawImage copy
    if (layers.length === 1) {
      utils.publishLayer(layers[0], rgbmatrix, options);
      return;
    }

    const w = rgbmatrix.width();
    const h = rgbmatrix.height();
    const { canvas: compCanvas, ctx: compCtx } = getCompositor(w, h);
    compCtx.clearRect(0, 0, w, h);

    for (const layer of layers) {
      if (typeof layer.isVisible === "function" && !layer.isVisible()) continue;
      const layerCanvas =
        typeof layer.getNativeCanvasElement === "function"
          ? layer.getNativeCanvasElement()
          : layer.getCanvas()._canvas;
      compCtx.drawImage(layerCanvas, 0, 0);
    }

    utils.publish(compCanvas, rgbmatrix, options);
  },

  /**
   * Clear all Konva layers and clear the RGB matrix once.
   */
  clearLayers: function (layers, rgbmatrix) {
    const w = rgbmatrix.width();
    const h = rgbmatrix.height();

    if (layers && layers.length > 0) {
      for (const layer of layers) {
        if (typeof layer.destroyChildren === "function") {
          layer.destroyChildren();
        }
        const context = layer.getContext();
        context.clearRect(0, 0, w, h);
      }
    }
    rgbmatrix.clear().sync();
  },

  /**
   * Export a canvas frame to a timestamped PNG file (async to avoid stalling renders).
   */
  exportCanvas: function (canvas, filePath) {
    const targetPath = filePath || `./${Date.now()}.png`;
    const buffer = canvas.toBuffer("image/png");
    fs.writeFile(targetPath, buffer, (err) => {
      if (err) console.error("[node-rgb-matrix] exportCanvas error:", err);
    });
  },

  /**
   * Return existing layers of a Konva Stage, or create a single non-listening
   * layer (disabling Konva's unused hit-detection canvas for ~2x faster draws).
   */
  getLayers: function (stage) {
    let layers = stage.getLayers();
    if (layers.length <= 0) {
      const layer = new Konva.Layer({ listening: false });
      stage.add(layer);
      layers = stage.getLayers();
    }
    return layers;
  },

  /**
   * Drive a render loop in lockstep with rpi-led-matrix's hardware refresh
   * using afterSync(), throttled to targetFps. Returns a stop() function.
   */
  startSyncLoop: function (rgbmatrix, onFrame, options = {}) {
    const targetFps = options.targetFps || 60;
    const minFrameMs = 1000 / targetFps;
    let active = true;
    let lastDrawTime = 0;

    if (typeof rgbmatrix.afterSync === "function") {
      rgbmatrix.afterSync((mat, dt, t) => {
        if (!active) return;
        const now = Date.now();
        if (now - lastDrawTime >= minFrameMs) {
          lastDrawTime = now;
          onFrame(mat, dt, t);
        }
        setImmediate(() => {
          if (active) mat.sync();
        });
      });
      rgbmatrix.sync();
    } else {
      const timer = setInterval(() => {
        if (!active) return;
        const now = Date.now();
        onFrame(rgbmatrix, now - lastDrawTime, now);
        lastDrawTime = now;
      }, minFrameMs);
      return () => {
        active = false;
        clearInterval(timer);
      };
    }

    return () => {
      active = false;
    };
  },
};

module.exports = utils;
