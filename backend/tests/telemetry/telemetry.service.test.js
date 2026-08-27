const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const TelemetryService = require('../../modules/telemetry/telemetry.service');

describe('TelemetryService', () => {
  const sampleTelemetry = {
    robotId: '00001',
    batteryPercentage: 80,
    wifiSignalStrength: -50,
    isCharging: false,
    temperature: 40,
    memoryUsage: 55,
    timestamp: new Date('2024-01-15T10:30:00.000Z'),
  };

  let saveCalled;
  let broadcastCalled;
  let mockRepo;
  let mockDashboard;

  beforeEach(() => {
    saveCalled = false;
    broadcastCalled = false;
    mockRepo = {
      save: async (data) => {
        saveCalled = true;
        return { ...data, _id: 'mock-id' };
      },
    };
    mockDashboard = {
      broadcastUpdate: () => {
        broadcastCalled = true;
      },
    };
  });

  it('saves then broadcasts on success', async () => {
    const service = new TelemetryService(mockRepo, mockDashboard);
    const saved = await service.process(sampleTelemetry);

    assert.equal(saveCalled, true);
    assert.equal(broadcastCalled, true);
    assert.equal(saved._id, 'mock-id');
  });

  it('does not broadcast when repository throws', async () => {
    mockRepo.save = async () => {
      saveCalled = true;
      throw new Error('db down');
    };

    const service = new TelemetryService(mockRepo, mockDashboard);

    await assert.rejects(() => service.process(sampleTelemetry), /db down/);
    assert.equal(saveCalled, true);
    assert.equal(broadcastCalled, false);
  });
});
