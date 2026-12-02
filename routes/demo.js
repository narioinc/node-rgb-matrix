var express = require('express');
var router = express.Router();
var demoController = require('../controllers/demo');

router.get('/:demoId', function (req, res) {
  var rgbmatrix = req.app.get('matrix');
  var stage = req.app.get('stage');
  var demoId = req.params.demoId;

  // Always stop any previously running demo before starting the next one
  demoController.stop(rgbmatrix, stage);

  var handler = demoController['d' + demoId];
  if (typeof handler !== 'function') {
    return res.status(404).json({
      error: 'Unknown demoId: ' + demoId,
      available: ['0', '1', '2', '3', '4', '5', '6'],
    });
  }

  console.log('demo ' + demoId + ' requested');
  handler(rgbmatrix, stage);

  res.json({ status: 'Demo running', demoId: demoId });
});

module.exports = router;
