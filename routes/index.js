var express = require('express');
var router = express.Router();
var utils = require('../utils/utils');

/* GET server & matrix status */
router.get('/', function (req, res) {
  var rgbmatrix = req.app.get('matrix');
  var config = req.app.get('matrixConfig');
  res.json({
    status: 'ok',
    width: rgbmatrix.width(),
    height: rgbmatrix.height(),
    profile: config ? config.profileName : 'custom',
    fps: utils.getFpsStats(),
  });
});

/* POST mode */
router.post('/mode', function (req, res) {
  res.json({ status: 'mode set', mode: req.body.mode || null });
});

/* POST runtime settings (brightness, fpsLogging) */
router.post('/settings', function (req, res) {
  var rgbmatrix = req.app.get('matrix');
  var reqBody = req.body || {};

  if (typeof reqBody.brightness === 'number') {
    var clamped = Math.max(0, Math.min(100, reqBody.brightness));
    rgbmatrix.brightness(clamped).sync();
  }

  if (typeof reqBody.fpsLogging === 'boolean') {
    utils.setFpsLogging(reqBody.fpsLogging);
  }

  res.json({
    status: 'settings updated',
    fps: utils.getFpsStats(),
  });
});

module.exports = router;
