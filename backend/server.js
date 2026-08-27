const { connectDB } = require('./database/index.js');
const { createApp } = require('./websocket/websocket-server');
const logger = require('./shared/logger');
const TelemetryRepository = require('./modules/telemetry/telemetry.repository');
const TelemetryValidator = require('./modules/telemetry/telemetry.validator');
const TelemetryService = require('./modules/telemetry/telemetry.service');
const TelemetryController = require('./modules/telemetry/telemetry.controller');
const DashboardSocket = require('./websocket/dashboard-socket');

const PORT = process.env.PORT || 8080;

function createTelemetryDeps() {
  const repository = new TelemetryRepository();
  const dashboardSocket = new DashboardSocket();
  const service = new TelemetryService(repository, dashboardSocket);
  const validator = new TelemetryValidator();
  const telemetryController = new TelemetryController(validator, service);

  return { telemetryController, dashboardSocket };
}

async function start() {
  await connectDB();

  // Controller + dashboardSocket wired into websocket handlers in Phase 4
  const { telemetryController, dashboardSocket } = createTelemetryDeps();

  const app = createApp({ telemetryController, dashboardSocket });

  app.listen(PORT, (token) => {
    if (token) {
      logger.info(`🚀 Robot Fleet Server listening on port ${PORT}`);
    } else {
      logger.error('❌ Failed to listen on port', PORT);
      process.exit(1);
    }
  });

  process.on('SIGINT', () => {
    logger.info('\n📛 Shutting down server...');
    process.exit(0);
  });

  return app;
}

module.exports = { start, createTelemetryDeps };
