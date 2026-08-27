const TelemetryModel = require('./telemetry.model');
const { PersistenceError } = require('../../shared/errors');

class TelemetryRepository {
  async save(telemetry) {
    try {
      return await TelemetryModel.create(telemetry);
    } catch (error) {
      throw new PersistenceError('Failed to persist telemetry', error);
    }
  }

  async findHistory(robotId, from, to) {
    try {
      return await TelemetryModel.find({
        robotId,
        timestamp: { $gte: from, $lte: to },
      })
        .sort({ timestamp: 1 })
        .lean();
    } catch (error) {
      throw new PersistenceError('Failed to query telemetry history', error);
    }
  }
}

module.exports = TelemetryRepository;
