const mongoose = require('mongoose');
const TelemetryModel = require('../modules/telemetry/telemetry.model');
const LogBatchModel = require('../modules/logs/log.model');

const connectDB = async () => {
  try {
    await mongoose.connect('mongodb://localhost:27017/robot-fleet', {});
    await TelemetryModel.syncIndexes();
    await LogBatchModel.syncIndexes();
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

module.exports = {
  connectDB,
  models: {
    Telemetry: TelemetryModel,
    LogBatch: LogBatchModel,
  },
};
