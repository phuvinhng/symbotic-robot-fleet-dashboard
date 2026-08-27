const { ValidationError, PersistenceError } = require('../shared/errors');

function sendJson(res, statusCode, body) {
  const statusText =
    statusCode === 200
      ? '200 OK'
      : statusCode === 400
        ? '400 Bad Request'
        : '500 Internal Server Error';

  res.cork(() => {
    res
      .writeStatus(statusText)
      .writeHeader('Content-Type', 'application/json')
      .writeHeader('Access-Control-Allow-Origin', '*')
      .end(JSON.stringify(body));
  });
}

function registerHistoryRoute(app, telemetryController, logger) {
  if (!telemetryController) {
    return app;
  }

  return app.get('/api/robots/:robotId/history', (res, req) => {
    let aborted = false;
    res.onAborted(() => {
      aborted = true;
    });

    const robotId = req.getParameter(0);
    const query = req.getQuery();
    const hours = query ? new URLSearchParams(query).get('hours') : undefined;

    (async () => {
      try {
        const result = await telemetryController.getRobotHistory(robotId, hours);
        if (!aborted) {
          sendJson(res, 200, result);
        }
      } catch (error) {
        if (aborted) return;

        if (error instanceof ValidationError) {
          sendJson(res, 400, { error: error.message, details: error.details });
          return;
        }

        if (error instanceof PersistenceError) {
          logger.error('History query failed:', error.message);
          sendJson(res, 500, { error: 'Failed to load telemetry history' });
          return;
        }

        logger.error('Unexpected history handler error:', error.message);
        sendJson(res, 500, { error: 'Internal server error' });
      }
    })();
  });
}

module.exports = { registerHistoryRoute, sendJson };
