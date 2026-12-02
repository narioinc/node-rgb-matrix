/**
 * Device-specific optimization presets for Raspberry Pi boards.
 * Select via DEVICE_PROFILE=zero2w|pi2|pi3|pi4|pi5 and override any value
 * with environment variables (see README / Docusaurus docs).
 */

const DEVICE_PROFILES = {
  zero2w: {
    description: "Raspberry Pi Zero 2 W (balanced for 60 FPS on quad-core Cortex-A53)",
    gpioSlowdown: 2,
    pwmBits: 8,
    pwmDitherBits: 1,
    pwmLsbNanoseconds: 130,
    limitRefreshRateHz: 120,
    brightness: 50,
  },
  pi2: {
    description: "Raspberry Pi 2 (reduced PWM depth for stable 60 FPS)",
    gpioSlowdown: 1,
    pwmBits: 8,
    pwmDitherBits: 1,
    pwmLsbNanoseconds: 130,
    limitRefreshRateHz: 120,
    brightness: 50,
  },
  pi3: {
    description: "Raspberry Pi 3 / 3B+ (9-bit PWM + dithering for smooth 60 FPS)",
    gpioSlowdown: 2,
    pwmBits: 9,
    pwmDitherBits: 1,
    pwmLsbNanoseconds: 130,
    limitRefreshRateHz: 120,
    brightness: 50,
  },
  pi4: {
    description: "Raspberry Pi 4 (full 11-bit PWM, gpioSlowdown 4)",
    gpioSlowdown: 4,
    pwmBits: 11,
    pwmDitherBits: 0,
    pwmLsbNanoseconds: 130,
    limitRefreshRateHz: 0,
    brightness: 50,
  },
  pi5: {
    description: "Raspberry Pi 5 (full 11-bit PWM, gpioSlowdown 4)",
    gpioSlowdown: 4,
    pwmBits: 11,
    pwmDitherBits: 0,
    pwmLsbNanoseconds: 130,
    limitRefreshRateHz: 0,
    brightness: 50,
  },
};

function parseIntEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const parsed = parseInt(raw, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function resolveHardwareMapping(matrix, mappingName) {
  if (!mappingName || !matrix.GpioMapping) {
    return matrix.GpioMapping ? matrix.GpioMapping.Regular : "regular";
  }
  return matrix.GpioMapping[mappingName] || mappingName;
}

function buildMatrixConfig(matrix) {
  const profileName = (process.env.DEVICE_PROFILE || "pi4").toLowerCase();
  const profile = DEVICE_PROFILES[profileName] || DEVICE_PROFILES.pi4;

  const matrixOptions = {
    ...matrix.LedMatrix.defaultMatrixOptions(),
    rows: parseIntEnv("MATRIX_ROWS", 64),
    cols: parseIntEnv("MATRIX_COLS", 64),
    chainLength: parseIntEnv("MATRIX_CHAIN", 2),
    parallel: parseIntEnv("MATRIX_PARALLEL", 1),
    hardwareMapping: resolveHardwareMapping(matrix, process.env.HARDWARE_MAPPING),
    pwmBits: parseIntEnv("PWM_BITS", profile.pwmBits),
    pwmDitherBits: parseIntEnv("PWM_DITHER_BITS", profile.pwmDitherBits),
    pwmLsbNanoseconds: parseIntEnv("PWM_LSB_NS", profile.pwmLsbNanoseconds),
    limitRefreshRateHz: parseIntEnv("LIMIT_REFRESH_HZ", profile.limitRefreshRateHz),
  };

  const runtimeOptions = {
    ...matrix.LedMatrix.defaultRuntimeOptions(),
    gpioSlowdown: parseIntEnv("GPIO_SLOWDOWN", profile.gpioSlowdown),
    dropPrivileges: matrix.RuntimeFlag.Off,
  };

  const brightness = Math.max(
    1,
    Math.min(100, parseIntEnv("BRIGHTNESS", profile.brightness))
  );

  return {
    profileName,
    profileDescription: profile.description,
    matrixOptions,
    runtimeOptions,
    brightness,
  };
}

module.exports = {
  DEVICE_PROFILES,
  buildMatrixConfig,
};
