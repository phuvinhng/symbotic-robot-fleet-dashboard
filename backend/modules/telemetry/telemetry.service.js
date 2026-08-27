const logger = require('../../shared/logger');

function serializeTelemetryPoint(point) {
  return {
    _id: point._id ? String(point._id) : undefined,
    robotId: point.robotId,
    batteryPercentage: point.batteryPercentage,
    wifiSignalStrength: point.wifiSignalStrength,
    isCharging: point.isCharging,
    temperature: point.temperature,
    memoryUsage: point.memoryUsage,
    timestamp:
      point.timestamp instanceof Date
        ? point.timestamp.toISOString()
        : point.timestamp,
  };
}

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

  async getHistory(robotId, hours = 6) {
    const parsed = Number(hours);
    const clampedHours = Math.min(
      24,
      Math.max(1, Number.isFinite(parsed) ? Math.floor(parsed) : 6)
    );
    const to = new Date();
    const from = new Date(to.getTime() - clampedHours * 60 * 60 * 1000);
    const rows = await this.repository.findHistory(robotId, from, to);

    return {
      robotId,
      hours: clampedHours,
      from: from.toISOString(),
      to: to.toISOString(),
      points: rows.map(serializeTelemetryPoint),
    };
  }
}

module.exports = TelemetryService;
