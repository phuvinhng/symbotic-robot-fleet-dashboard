const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const LogService = require('../../modules/logs/log.service');
const { PersistenceError } = require('../../shared/errors');

describe('LogService', () => {
  it('delegates saveBatch to repository', async () => {
    const calls = [];
    const repository = {
      async insertBatch(payload) {
        calls.push(payload);
        return { id: 'batch-1', receivedAt: new Date('2026-08-27T13:31:00.000Z') };
      },
    };

    const service = new LogService(repository);
    const validated = {
      sessionId: 'session-abc',
      sentAt: new Date('2026-08-27T13:30:00.000Z'),
      events: [{ event: 'robot_row_click', count: 1, timestamp: '2026-08-27T13:00:00.000Z' }],
    };

    const result = await service.saveBatch(validated);

    assert.equal(calls.length, 1);
    assert.equal(calls[0].sessionId, 'session-abc');
    assert.equal(result.id, 'batch-1');
  });

  it('wraps repository errors as PersistenceError', async () => {
    const repository = {
      async insertBatch() {
        throw new PersistenceError('db down');
      },
    };

    const service = new LogService(repository);

    await assert.rejects(
      () =>
        service.saveBatch({
          sessionId: 'session-abc',
          sentAt: new Date(),
          events: [{ event: 'robot_row_click', count: 1, timestamp: '2026-08-27T13:00:00.000Z' }],
        }),
      PersistenceError
    );
  });
});
