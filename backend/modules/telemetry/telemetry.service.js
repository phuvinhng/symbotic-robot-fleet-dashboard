const logger = require('../../shared/logger');

class TelemetryService {
  constructor(repository, dashboardSocket) {
    this.repository = repository;
    this.dashboardSocket = dashboardSocket;
  }

  async process(telemetry) {
    let saved;
    try {
      saved = await this.repository.save(telemetry);
    } catch (error) {
      logger.error('Failed to persist telemetry:', error.message);
      throw error;
    }

    try {
      this.dashboardSocket.broadcastUpdate(saved);
    } catch (error) {
      // Persist succeeded — keep the record; only log broadcast failure
      logger.error('Failed to broadcast telemetry update:', error.message);
    }

    return saved;
  }
}

module.exports = TelemetryService;
