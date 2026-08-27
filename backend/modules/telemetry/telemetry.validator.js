const { ValidationError } = require('../../shared/errors');

class TelemetryValidator {
  validate({ rawPayload, robotId }) {
    const details = [];
    const payload = rawPayload && typeof rawPayload === 'object' ? rawPayload : {};

    if (typeof robotId !== 'string' || robotId.trim() === '') {
      details.push({ field: 'robotId', message: 'robotId is required as a non-empty string' });
    }

    const batteryPercentage = payload.batteryPercentage;
    if (typeof batteryPercentage !== 'number' || Number.isNaN(batteryPercentage)) {
      details.push({ field: 'batteryPercentage', message: 'must be a number' });
    } else if (batteryPercentage < 0 || batteryPercentage > 100) {
      details.push({ field: 'batteryPercentage', message: 'must be between 0 and 100' });
    }

    // WiFi dBm: INSTRUCTIONS.md says -100 to 0; simulator uses -100 to -40
    const wifiSignalStrength = payload.wifiSignalStrength;
    if (typeof wifiSignalStrength !== 'number' || Number.isNaN(wifiSignalStrength)) {
      details.push({ field: 'wifiSignalStrength', message: 'must be a number' });
    } else if (wifiSignalStrength < -100 || wifiSignalStrength > 0) {
      details.push({ field: 'wifiSignalStrength', message: 'must be between -100 and 0 dBm' });
    }

    if (typeof payload.isCharging !== 'boolean') {
      details.push({ field: 'isCharging', message: 'must be a boolean' });
    }

    const temperature = payload.temperature;
    if (typeof temperature !== 'number' || Number.isNaN(temperature)) {
      details.push({ field: 'temperature', message: 'must be a number' });
    } else if (temperature < 0 || temperature > 100) {
      details.push({ field: 'temperature', message: 'must be between 0 and 100°C' });
    }

    const memoryUsage = payload.memoryUsage;
    if (typeof memoryUsage !== 'number' || Number.isNaN(memoryUsage)) {
      details.push({ field: 'memoryUsage', message: 'must be a number' });
    } else if (memoryUsage < 0 || memoryUsage > 100) {
      details.push({ field: 'memoryUsage', message: 'must be between 0 and 100' });
    }

    let timestamp;
    if (typeof payload.timestamp !== 'string' || payload.timestamp.trim() === '') {
      details.push({ field: 'timestamp', message: 'must be an ISO 8601 date string' });
    } else {
      timestamp = new Date(payload.timestamp);
      if (Number.isNaN(timestamp.getTime())) {
        details.push({ field: 'timestamp', message: 'must be a valid ISO 8601 date string' });
      }
    }

    if (details.length > 0) {
      throw new ValidationError('Invalid telemetry payload', details);
    }

    return {
      robotId: robotId.trim(),
      batteryPercentage,
      wifiSignalStrength,
      isCharging: payload.isCharging,
      temperature,
      memoryUsage,
      timestamp,
    };
  }
}

module.exports = TelemetryValidator;
