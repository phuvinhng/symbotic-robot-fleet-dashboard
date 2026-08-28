const { ValidationError } = require('../../shared/errors');

const HARD_LIMIT_BYTES = 64 * 1024;

class LogValidator {
  validateBatch(body, rawByteLength) {
    if (rawByteLength !== undefined && rawByteLength > HARD_LIMIT_BYTES) {
      throw new ValidationError('Payload too large', [
        { field: 'body', message: `must not exceed ${HARD_LIMIT_BYTES} bytes` },
      ]);
    }

    const details = [];

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new ValidationError('Invalid log batch', [
        { field: 'body', message: 'must be a JSON object' },
      ]);
    }

    if (typeof body.sessionId !== 'string' || !body.sessionId.trim()) {
      details.push({ field: 'sessionId', message: 'must be a non-empty string' });
    }

    const sentAt = body.sentAt;
    if (typeof sentAt !== 'string' || Number.isNaN(Date.parse(sentAt))) {
      details.push({ field: 'sentAt', message: 'must be a valid ISO date string' });
    }

    if (!Array.isArray(body.events) || body.events.length === 0) {
      details.push({ field: 'events', message: 'must be a non-empty array' });
    } else {
      body.events.forEach((event, index) => {
        if (!event || typeof event !== 'object' || Array.isArray(event)) {
          details.push({ field: `events[${index}]`, message: 'must be an object' });
          return;
        }
        if (typeof event.event !== 'string' || !event.event.trim()) {
          details.push({ field: `events[${index}].event`, message: 'must be a non-empty string' });
        }
        if (!Number.isInteger(event.count) || event.count < 1) {
          details.push({
            field: `events[${index}].count`,
            message: 'must be a positive integer',
          });
        }
        if (typeof event.timestamp !== 'string' || Number.isNaN(Date.parse(event.timestamp))) {
          details.push({
            field: `events[${index}].timestamp`,
            message: 'must be a valid ISO date string',
          });
        }
        if (event.robotId !== undefined && typeof event.robotId !== 'string') {
          details.push({ field: `events[${index}].robotId`, message: 'must be a string' });
        }
        if (
          event.metadata !== undefined &&
          (typeof event.metadata !== 'object' || event.metadata === null || Array.isArray(event.metadata))
        ) {
          details.push({ field: `events[${index}].metadata`, message: 'must be an object' });
        }
      });
    }

    if (details.length > 0) {
      throw new ValidationError('Invalid log batch', details);
    }

    return {
      sessionId: body.sessionId.trim(),
      sentAt: new Date(sentAt),
      events: body.events,
    };
  }
}

module.exports = LogValidator;
