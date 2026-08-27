const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const TelemetryService = require('../../modules/telemetry/telemetry.service');
const TelemetryController = require('../../modules/telemetry/telemetry.controller');
const { ValidationError } = require('../../shared/errors');

describe('TelemetryService.getHistory', () => {
  let findHistoryArgs;

  beforeEach(() => {
    findHistoryArgs = null;
  });

  it('queries repository with clamped hours window', async () => {
    const mockRepo = {
      findHistory: async (robotId, from, to) => {
        findHistoryArgs = { robotId, from, to };
        return [
          {
            _id: 'abc',
            robotId: '00001',
            batteryPercentage: 80,
            wifiSignalStrength: -50,
            isCharging: false,
            temperature: 40,
            memoryUsage: 55,
            timestamp: new Date('2026-08-27T11:00:00.000Z'),
          },
        ];
      },
    };

    const service = new TelemetryService(mockRepo, { broadcastUpdate() {} });
    const result = await service.getHistory('00001', 6);

    assert.equal(findHistoryArgs.robotId, '00001');
    assert.equal(result.robotId, '00001');
    assert.equal(result.hours, 6);
    assert.equal(result.points.length, 1);
    assert.equal(result.points[0]._id, 'abc');
    assert.equal(result.points[0].timestamp, '2026-08-27T11:00:00.000Z');

    const spanMs = findHistoryArgs.to.getTime() - findHistoryArgs.from.getTime();
    assert.equal(spanMs, 6 * 60 * 60 * 1000);
  });

  it('clamps hours to 1-24', async () => {
    const mockRepo = {
      findHistory: async () => [],
    };
    const service = new TelemetryService(mockRepo, { broadcastUpdate() {} });

    const low = await service.getHistory('00001', 0);
    assert.equal(low.hours, 1);

    const high = await service.getHistory('00001', 99);
    assert.equal(high.hours, 24);
  });
});

describe('TelemetryController.getRobotHistory', () => {
  it('rejects invalid robotId', async () => {
    const controller = new TelemetryController(
      {},
      { getHistory: async () => ({}) }
    );

    await assert.rejects(
      () => controller.getRobotHistory('', 6),
      (error) => error instanceof ValidationError
    );
  });

  it('rejects invalid hours', async () => {
    const controller = new TelemetryController(
      {},
      { getHistory: async () => ({}) }
    );

    await assert.rejects(
      () => controller.getRobotHistory('00001', 0),
      (error) => error instanceof ValidationError
    );
  });

  it('delegates to service for valid input', async () => {
    let called = false;
    const controller = new TelemetryController(
      {},
      {
        getHistory: async (robotId, hours) => {
          called = true;
          assert.equal(robotId, '00001');
          assert.equal(hours, '6');
          return { robotId, hours, from: '', to: '', points: [] };
        },
      }
    );

    const result = await controller.getRobotHistory('00001', '6');
    assert.equal(called, true);
    assert.deepEqual(result.points, []);
  });
});
