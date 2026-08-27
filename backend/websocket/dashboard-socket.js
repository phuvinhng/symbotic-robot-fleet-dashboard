const logger = require('../shared/logger');

class DashboardSocket {
  constructor() {
    this.clients = new Set();
  }

  addClient(ws) {
    this.clients.add(ws);
  }

  removeClient(ws) {
    this.clients.delete(ws);
  }

  broadcast(message) {
    const payload = typeof message === 'string' ? message : JSON.stringify(message);
    for (const client of this.clients) {
      try {
        client.send(payload);
      } catch (error) {
        logger.warn('Failed to send to dashboard client:', error.message);
        this.clients.delete(client);
      }
    }
  }

  broadcastUpdate(telemetry) {
    const timestamp =
      telemetry.timestamp instanceof Date
        ? telemetry.timestamp.toISOString()
        : telemetry.timestamp;

    const message = {
      type: 'robot_update',
      robotId: telemetry.robotId,
      data: {
        robotId: telemetry.robotId,
        batteryPercentage: telemetry.batteryPercentage,
        wifiSignalStrength: telemetry.wifiSignalStrength,
        isCharging: telemetry.isCharging,
        temperature: telemetry.temperature,
        memoryUsage: telemetry.memoryUsage,
        timestamp,
        status: 'online',
      },
    };

    if (this.clients.size === 0) {
      logger.debug('Would broadcast:', JSON.stringify(message));
      return;
    }

    this.broadcast(message);
  }

  broadcastConnected(robotId) {
    this.broadcast({ type: 'robot_connected', robotId });
  }

  broadcastDisconnected(robotId) {
    this.broadcast({ type: 'robot_disconnected', robotId });
  }
}

module.exports = DashboardSocket;
