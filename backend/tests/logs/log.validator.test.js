const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const LogValidator = require('../../modules/logs/log.validator');
const { ValidationError } = require('../../shared/errors');

const validBatch = {
  sessionId: 'session-abc',
  sentAt: '2026-08-27T13:30:00.000Z',
  events: [
    {
      event: 'robot_row_click',
      count: 1,
      timestamp: '2026-08-27T13:00:00.000Z',
      robotId: 'robot-001',
    },
  ],
};

describe('LogValidator', () => {
  const validator = new LogValidator();

  it('returns normalized batch for valid payload', () => {
    const result = validator.validateBatch(validBatch, 200);
    assert.equal(result.sessionId, 'session-abc');
    assert.ok(result.sentAt instanceof Date);
    assert.equal(result.events.length, 1);
  });

  it('throws when raw body exceeds 64 KB', () => {
    assert.throws(
      () => validator.validateBatch(validBatch, 65 * 1024),
      (err) => err instanceof ValidationError
    );
  });

  it('throws when sessionId is missing', () => {
    assert.throws(
      () => validator.validateBatch({ ...validBatch, sessionId: '' }, 200),
      ValidationError
    );
  });

  it('throws when events array is empty', () => {
    assert.throws(
      () => validator.validateBatch({ ...validBatch, events: [] }, 200),
      ValidationError
    );
  });

  it('throws when event count is invalid', () => {
    assert.throws(
      () =>
        validator.validateBatch(
          {
            ...validBatch,
            events: [{ ...validBatch.events[0], count: 0 }],
          },
          200
        ),
      ValidationError
    );
  });
});
