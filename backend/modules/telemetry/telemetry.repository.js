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

  // Stub for Q3 — do not implement query logic yet
  // async findHistory(robotId, from, to) { ... }
}

module.exports = TelemetryRepository;
