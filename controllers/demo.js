const Konva = require('konva');
const utils = require('../utils/utils');
const gsap = require('gsap');
const CRender = require('../utils/render');
const Matter = require('matter-js');

// Cleanup callback for whichever demo is currently active
let activeCleanup = null;

const demo = {
  /**
   * Stop any currently running demo (tweens, physics engines, sync loops)
   * and clear the stage layers so demos never compete for the matrix.
   */
  stop: function (rgbmatrix, stage) {
    if (typeof activeCleanup === 'function') {
      try {
        activeCleanup();
      } catch (err) {
        console.error('[node-rgb-matrix] Demo cleanup error:', err);
      }
      activeCleanup = null;
    }
    if (stage && rgbmatrix) {
      const layers = stage.getLayers();
      if (layers.length > 0) {
        utils.clearLayers(layers, rgbmatrix);
      }
    }
  },

  /**
   * Demo 0: Clear the matrix display
   */
  d0: function (rgbmatrix) {
    rgbmatrix.clear().sync();
  },

  /**
   * Demo 1: Circle and rectangle using native rpi-led-matrix drawing APIs
   */
  d1: function (rgbmatrix) {
    rgbmatrix
      .clear()
      .brightness(50)
      .fgColor(0xffff00)
      .drawCircle(
        rgbmatrix.width() / 2,
        rgbmatrix.height() / 2,
        rgbmatrix.width() / 2 - 1
      )
      .drawRect(
        rgbmatrix.width() / 4,
        rgbmatrix.height() / 4,
        rgbmatrix.width() / 2,
        rgbmatrix.height() / 2
      )
      .sync();
  },

  /**
   * Demo 2: Vector/system-font text rendered via Konva
   */
  d2: function (rgbmatrix, stage) {
    const layers = utils.getLayers(stage);
    const simpleText = new Konva.Text({
      x: stage.width() / 4,
      y: 15,
      text: 'Simple Text',
      fontSize: 10,
      strokeWidth: 0.5,
      fontFamily: 'Calibri',
      fill: 'green',
    });

    layers[0].add(simpleText);
    layers[0].draw();

    utils.publishLayers(layers, rgbmatrix);
  },

  /**
   * Demo 3: 60 FPS GSAP animation using a single ticker flush per frame
   */
  d3: function (rgbmatrix, stage) {
    const layers = utils.getLayers(stage);
    const ctx = layers[0].getContext();
    const w = rgbmatrix.width();
    const h = rgbmatrix.height();

    const position = { x: 0, y: 0 };
    const style = { color: 'red' };

    const posTween = gsap.gsap.to(position, {
      x: 40,
      y: 40,
      duration: 10,
      repeat: 2,
      ease: 'elastic.out(1,0.3)',
    });

    const colorTween = gsap.gsap.to(style, {
      color: 'blue',
      duration: 10,
      repeat: 2,
      ease: 'elastic.out(1,0.3)',
    });

    // Publish once per GSAP tick instead of once per tween
    const onTick = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = style.color;
      ctx.fillRect(position.x, position.y, 10, 10);
      utils.publishLayers(layers, rgbmatrix);
    };

    gsap.gsap.ticker.fps(60);
    gsap.gsap.ticker.add(onTick);

    activeCleanup = () => {
      gsap.gsap.ticker.remove(onTick);
      posTween.kill();
      colorTween.kill();
    };
  },

  /**
   * Demo 4: Konva shapes rendered via publishLayers
   */
  d4: function (rgbmatrix, stage) {
    const layers = utils.getLayers(stage);
    const rect1 = new Konva.Rect({
      x: 0,
      y: 0,
      width: 30,
      height: 10,
      fill: 'green',
      stroke: 'blue',
      strokeWidth: 1,
    });

    const oval = new Konva.Ellipse({
      x: stage.width() / 2,
      y: stage.height() / 2,
      radiusX: 20,
      radiusY: 10,
      fill: 'yellow',
      stroke: 'red',
      strokeWidth: 0.5,
    });

    layers[0].add(oval);
    layers[0].add(rect1);
    layers[0].draw();
    utils.publishLayers(layers, rgbmatrix);
  },

  /**
   * Demo 5: Konva Tween animation with proper cleanup
   */
  d5: function (rgbmatrix, stage) {
    rgbmatrix.clear().sync();
    const layers = utils.getLayers(stage);
    const rect = new Konva.Rect({
      x: 5,
      y: 2,
      width: 30,
      height: 15,
      fill: 'green',
      stroke: 'black',
      strokeWidth: 2,
      opacity: 0.2,
    });

    layers[0].add(rect);
    const tween = new Konva.Tween({
      node: rect,
      duration: 5,
      x: 40,
      y: 30,
      fill: 'red',
      easing: Konva.Easings.BounceEaseOut,
      rotation: 180,
      opacity: 1,
      stroke: 'green',
      strokeWidth: 1,
      scaleX: 1.4,
      onUpdate: () => {
        utils.publishLayers(layers, rgbmatrix);
      },
    });

    tween.play();

    activeCleanup = () => {
      tween.destroy();
    };
  },

  /**
   * Demo 6: Matter.js 2D physics simulation using headless node-canvas renderer
   */
  d6: function (rgbmatrix, stage) {
    const layers = utils.getLayers(stage);
    const Engine = Matter.Engine;
    const Render = CRender;
    const Runner = Matter.Runner;
    const Bodies = Matter.Bodies;
    const Composite = Matter.Composite;

    const engine = Engine.create();
    Engine.clear(engine);

    const render = Render.create({
      canvas: layers[0].getNativeCanvasElement(),
      engine: engine,
      options: {
        width: rgbmatrix.width(),
        height: rgbmatrix.height(),
        wireframes: false,
      },
    });

    const wbodies = [];
    for (let i = 0; i < 10; i++) {
      wbodies.push(
        Bodies.rectangle(40 + (i % 3) * 4, i * -8, 8, 8, {
          render: {
            fillStyle: 'red',
            strokeStyle: 'blue',
            lineWidth: 0.5,
          },
        })
      );
    }

    const boxB = Bodies.rectangle(45, 30, 10, 10);
    const ground = Bodies.rectangle(
      rgbmatrix.width() / 2,
      rgbmatrix.height() - 4,
      rgbmatrix.width(),
      10,
      { isStatic: true }
    );

    wbodies.push(boxB, ground);
    Composite.clear(engine.world, false);
    Composite.add(engine.world, wbodies);

    const onAfterRender = () => {
      utils.publishLayers(layers, rgbmatrix);
    };

    Matter.Events.on(render, 'afterRender', onAfterRender);
    Render.run(render);

    const runner = Runner.create();
    Runner.run(runner, engine);

    activeCleanup = () => {
      Matter.Events.off(render, 'afterRender', onAfterRender);
      Render.stop(render);
      Runner.stop(runner);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
    };
  },
};

module.exports = demo;
