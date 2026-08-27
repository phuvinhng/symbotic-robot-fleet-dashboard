const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const TelemetryValidator = require('../../modules/telemetry/telemetry.validator');
const { ValidationError } = require('../../shared/errors');

const validPayload = {
  batteryPercentage: 85.5,
  wifiSignalStrength: -45,
  isCharging: false,
  temperature: 42.3,
  memoryUsage: 67,
  timestamp: '2024-01-15T10:30:00.000Z',
};

describe('TelemetryValidator', () => {
  const validator = new TelemetryValidator();

  it('returns normalized object for valid payload + robotId', () => {
    const result = validator.validate({
      rawPayload: validPayload,
      robotId: '00001',
    });

    assert.equal(result.robotId, '00001');
    assert.equal(result.batteryPercentage, 85.5);
    assert.equal(result.wifiSignalStrength, -45);
    assert.equal(result.isCharging, false);
    assert.equal(result.temperature, 42.3);
    assert.equal(result.memoryUsage, 67);
    assert.ok(result.timestamp instanceof Date);
    assert.equal(result.timestamp.toISOString(), '2024-01-15T10:30:00.000Z');
  });

  it('throws when batteryPercentage is missing', () => {
    const { batteryPercentage, ...rest } = validPayload;
    assert.throws(
      () => validator.validate({ rawPayload: rest, robotId: '00001' }),
      (err) => err instanceof ValidationError
    );
  });

  it('throws when batteryPercentage is a string', () => {
    assert.throws(
      () =>
        validator.validate({
          rawPayload: { ...validPayload, batteryPercentage: '85' },
          robotId: '00001',
        }),
      ValidationError
    );
  });

  it('throws when batteryPercentage is out of range', () => {
    assert.throws(
      () =>
        validator.validate({
          rawPayload: { ...validPayload, batteryPercentage: 150 },
          robotId: '00001',
        }),
      ValidationError
    );
  });

  it('throws when isCharging is a string', () => {
    assert.throws(
      () =>
        validator.validate({
          rawPayload: { ...validPayload, isCharging: 'true' },
          robotId: '00001',
        }),
      ValidationError
    );
  });

  it('throws when timestamp is invalid', () => {
    assert.throws(
      () =>
        validator.validate({
          rawPayload: { ...validPayload, timestamp: 'not-a-date' },
          robotId: '00001',
        }),
      ValidationError
    );
  });

  it('throws when robotId is missing', () => {
    assert.throws(
      () => validator.validate({ rawPayload: validPayload, robotId: '' }),
      ValidationError
    );
  });

  it('throws when wifiSignalStrength is above 0', () => {
    assert.throws(
      () =>
        validator.validate({
          rawPayload: { ...validPayload, wifiSignalStrength: 10 },
          robotId: '00001',
        }),
      ValidationError
    );
  });
});
