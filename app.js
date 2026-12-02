var createError = require('http-errors');
var express = require('express');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
const matrix = require('rpi-led-matrix');
const Konva = require('konva');
const { buildMatrixConfig } = require('./utils/deviceProfiles');

var indexRouter = require('./routes/index');
var demoRouter = require('./routes/demo');

var app = express();

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

app.use('/', indexRouter);
app.use('/demo', demoRouter);

// catch 404 and forward to error handler
app.use(function (req, res, next) {
  next(createError(404));
});

// error handler
app.use(function (err, req, res, next) {
  res.status(err.status || 500).json({
    error: err.message,
    ...(req.app.get('env') === 'development' ? { stack: err.stack } : {}),
  });
});

//*************************** */
// Create RGBMATRIX object and configure it (supports DEVICE_PROFILE + env overrides)
//**************************** */
const config = buildMatrixConfig(matrix);
console.log(`Active device profile: ${config.profileName} (${config.profileDescription})`);
console.log("matrix options:", JSON.stringify(config.matrixOptions, null, 2));
console.log("runtime options:", JSON.stringify(config.runtimeOptions, null, 2));

const rgbmatrix = new matrix.LedMatrix(config.matrixOptions, config.runtimeOptions);
rgbmatrix.brightness(config.brightness).sync();
app.set("matrix", rgbmatrix);
app.set("matrixConfig", config);

/************************************
 *  Initiate Konva Objects
 ************************************/
Konva.pixelRatio = 1;
var stage = new Konva.Stage({
  width: rgbmatrix.width(),
  height: rgbmatrix.height(),
});

app.set("stage", stage);

module.exports = app;
