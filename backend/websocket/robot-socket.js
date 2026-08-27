const qs = require('node:querystring');
const defaultLogger = require('../shared/logger');

function createRobotUpgradeHandler() {
  return (res, req, context) => {
    const upgradeAborted = { aborted: false };
    const secWebSocketKey = req.getHeader('sec-websocket-key');
    const secWebSocketProtocol = req.getHeader('sec-websocket-protocol');
    const secWebSocketExtensions = req.getHeader('sec-websocket-extensions');
    const query = qs.parse(req.getQuery()) || {};

    setTimeout(async () => {
      if (upgradeAborted.aborted) return;
      res.cork(async () => {
        res.upgrade(
          {
            robotId: query.robotId,
          },
          secWebSocketKey,
          secWebSocketProtocol,
          secWebSocketExtensions,
          context
        );
      });
    }, 300);

    res.onAborted(() => {
      upgradeAborted.aborted = true;
    });
  };
}

function createRobotSocketHandlers({ telemetryController, dashboardSocket, logger = defaultLogger }) {
  return {
    message: async (ws, message) => {
      try {
        if (!ws.robotId) {
          logger.warn('Message from robot without robotId');
          return;
        }
        const rawPayload = JSON.parse(Buffer.from(message).toString());
        await telemetryController.handle(rawPayload, ws.robotId);
      } catch (error) {
        if (error.name === 'ValidationError') {
          logger.warn(`Validation failed for ${ws.robotId}:`, error.details);
        } else {
          logger.error(
            `Error processing robot message from ${ws.robotId}:`,
            error.message
          );
        }
      }
    },

    open: (ws) => {
      logger.info(`Robot ${ws.robotId} connected`);
      if (ws.robotId) {
        dashboardSocket.broadcastConnected(ws.robotId);
      }
    },

    close: (ws) => {
      logger.info(`Robot ${ws.robotId} disconnected`);
      if (ws.robotId) {
        dashboardSocket.broadcastDisconnected(ws.robotId);
      }
    },

    upgrade: createRobotUpgradeHandler(),
  };
}

module.exports = {
  createRobotSocketHandlers,
  createRobotUpgradeHandler,
};
