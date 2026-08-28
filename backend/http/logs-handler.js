const { ValidationError, PersistenceError } = require('../shared/errors');
const { sendJson } = require('./json-response');

const HARD_LIMIT_BYTES = 64 * 1024;

function registerLogsRoute(app, logController, logger) {
  if (!logController) {
    return app;
  }

  app.options('/api/logs', (res) => {
    res.cork(() => {
      res
        .writeStatus('204 No Content')
        .writeHeader('Access-Control-Allow-Origin', '*')
        .writeHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        .writeHeader('Access-Control-Allow-Headers', 'Content-Type')
        .end();
    });
  });

  return app.post('/api/logs', (res) => {
    let buffer = Buffer.alloc(0);
    let aborted = false;
    let responded = false;

    res.onAborted(() => {
      aborted = true;
    });

    res.onData((chunk, isLast) => {
      if (responded || aborted) {
        return;
      }

      buffer = Buffer.concat([buffer, Buffer.from(chunk)]);

      if (buffer.length > HARD_LIMIT_BYTES) {
        responded = true;
        sendJson(res, 413, { error: 'Payload too large', maxBytes: HARD_LIMIT_BYTES });
        return;
      }

      if (!isLast) {
        return;
      }

      (async () => {
        try {
          const rawByteLength = buffer.length;
          const body = JSON.parse(buffer.toString('utf8'));

          if (!aborted && !responded) {
            const result = await logController.saveBatch(body, rawByteLength);
            responded = true;
            sendJson(res, 201, result);
          }
        } catch (error) {
          if (aborted || responded) {
            return;
          }

          responded = true;

          if (error instanceof ValidationError) {
            const isOversized = error.details?.some((d) => d.message?.includes('exceed'));
            sendJson(res, isOversized ? 413 : 400, {
              error: error.message,
              details: error.details,
            });
            return;
          }

          if (error instanceof PersistenceError) {
            logger.error('Log persistence failed:', error.message);
            sendJson(res, 500, { error: 'Failed to persist log batch' });
            return;
          }

          if (error instanceof SyntaxError) {
            sendJson(res, 400, { error: 'Invalid JSON body' });
            return;
          }

          logger.error('Unexpected logs handler error:', error.message);
          sendJson(res, 500, { error: 'Internal server error' });
        }
      })();
    });
  });
}

module.exports = { registerLogsRoute };
