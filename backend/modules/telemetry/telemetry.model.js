const mongoose = require('mongoose');

const TelemetrySchema = new mongoose.Schema(
  {
    robotId: { type: String, required: true, index: true },
    batteryPercentage: { type: Number, required: true },
    wifiSignalStrength: { type: Number, required: true },
    isCharging: { type: Boolean, required: true },
    temperature: { type: Number, required: true },
    memoryUsage: { type: Number, required: true },
    timestamp: { type: Date, required: true },
  },
  {
    collection: 'telemetries',
  }
);

TelemetrySchema.index({ robotId: 1, timestamp: -1 });

const TelemetryModel = mongoose.model('Telemetry', TelemetrySchema);

module.exports = TelemetryModel;
