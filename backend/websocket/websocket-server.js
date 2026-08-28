const { App } = require('uWebSockets.js');
const logger = require('../shared/logger');
const { createRobotSocketHandlers } = require('./robot-socket');
const { registerHistoryRoute } = require('../http/history-handler');
const { registerLogsRoute } = require('../http/logs-handler');

/**
 * Create and configure the uWebSockets.js App with telemetry pipeline.
 *
 * @param {object} [options]
 * @param {object} [options.telemetryController]
 * @param {object} [options.dashboardSocket]
 * @param {object} [options.logController]
 */
function createApp(options = {}) {
  const {
    telemetryController,
    dashboardSocket,
    logController,
    logger: injectedLogger = logger,
  } = options;

  const robotHandlers =
    telemetryController && dashboardSocket
      ? createRobotSocketHandlers({
          telemetryController,
          dashboardSocket,
          logger: injectedLogger,
        })
      : createRobotSocketHandlers({
          telemetryController: {
            handle: async () => {
              injectedLogger.warn('Telemetry controller not wired');
            },
          },
          dashboardSocket: {
            broadcastConnected() {},
            broadcastDisconnected() {},
          },
          logger: injectedLogger,
        });

  const dashboardHandlers = {
    message: (ws, message) => {
      try {
        const data = JSON.parse(Buffer.from(message).toString());
        injectedLogger.info('Dashboard message:', data);
      } catch (error) {
        injectedLogger.error('Error processing dashboard message:', error);
      }
    },

    open: (ws) => {
      injectedLogger.info('Dashboard client connected');
      if (dashboardSocket) {
        dashboardSocket.addClient(ws);
      }
    },

    close: (ws) => {
      injectedLogger.info('Dashboard client disconnected');
      if (dashboardSocket) {
        dashboardSocket.removeClient(ws);
      }
    },
  };

  const app = App({
    maxCompressedSize: 64 * 1024,
    maxBackpressure: 64 * 1024,
  })
    .ws('/robots', robotHandlers)
    .ws('/dashboard', dashboardHandlers);

  const withHistory = registerHistoryRoute(app, telemetryController, injectedLogger);
  return registerLogsRoute(withHistory, logController, injectedLogger);
}

module.exports = { createApp };
