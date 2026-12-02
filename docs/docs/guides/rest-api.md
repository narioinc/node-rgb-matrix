---
sidebar_position: 1
title: REST API Reference
---

# REST API Reference

By default, the server listens on `http://<pi-ip>:3000`. All endpoints return JSON.

---

## `GET /`

Returns server status, matrix dimensions, active device profile, and the latest FPS telemetry.

```bash
curl http://<pi-ip>:3000/
```

**Example Response:**
```json
{
  "status": "ok",
  "width": 128,
  "height": 64,
  "profile": "pi3",
  "fps": {
    "fps": 60,
    "frameTimeMs": 1.42,
    "logging": true
  }
}
```

---

## `GET /demo/:demoId`

Stops any currently active demo (clearing layers and cancelling active GSAP, Konva, or Matter.js loops) and starts the requested demo.

| `demoId` | Description |
| :---: | :--- |
| `0` | Clear the LED matrix display. |
| `1` | Native `rpi-led-matrix` circle and rectangle primitives. |
| `2` | System-font text rendered with `Konva.Text`. |
| `3` | 60 FPS **GSAP** position & color tween on a 2D canvas. |
| `4` | Multi-shape **Konva** scene (`Rect` + `Ellipse`). |
| `5` | **Konva.Tween** bounce/rotation/opacity/scale animation. |
| `6` | **Matter.js** 2D physics simulation (falling boxes colliding with a static ground). |

```bash
curl http://<pi-ip>:3000/demo/6
```

**Response (`200 OK`):**
```json
{
  "status": "Demo running",
  "demoId": "6"
}
```

Invalid IDs return `404 Not Found` with the list of available demos.

---

## `POST /settings`

Updates runtime matrix and telemetry settings without restarting the server.

**Request Body:**
- `brightness` (`number`, optional): Clamped to `0`–`100`. Updates matrix brightness immediately.
- `fpsLogging` (`boolean`, optional): Enables or disables 1-second FPS logging in the server console.

```bash
curl -X POST http://<pi-ip>:3000/settings \
  -H "Content-Type: application/json" \
  -d '{"brightness": 60, "fpsLogging": true}'
```

**Response:**
```json
{
  "status": "settings updated",
  "fps": {
    "fps": 60,
    "frameTimeMs": 1.38,
    "logging": true
  }
}
```

---

## `POST /mode`

Endpoint reserved for switching high-level display modes.

```bash
curl -X POST http://<pi-ip>:3000/mode \
  -H "Content-Type: application/json" \
  -d '{"mode": "clock"}'
```
