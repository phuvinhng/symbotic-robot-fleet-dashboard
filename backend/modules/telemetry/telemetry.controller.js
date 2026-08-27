const { ValidationError, PersistenceError } = require('../../shared/errors');

class TelemetryController {
  constructor(validator, service) {
    this.validator = validator;
    this.service = service;
  }

  async handle(rawPayload, robotId) {
    const telemetry = this.validator.validate({ rawPayload, robotId });
    return this.service.process(telemetry);
  }

  async getRobotHistory(robotId, hours) {
    if (!robotId || typeof robotId !== 'string' || !robotId.trim()) {
      throw new ValidationError('Invalid robotId');
    }

    if (hours !== undefined && hours !== null && hours !== '') {
      const parsed = Number(hours);
      if (!Number.isFinite(parsed) || parsed < 1 || parsed > 24) {
        throw new ValidationError('Invalid hours parameter');
      }
    }

    try {
      return await this.service.getHistory(robotId.trim(), hours);
    } catch (error) {
      if (error instanceof PersistenceError) {
        throw error;
      }
      throw error;
    }
  }
}

module.exports = TelemetryController;
