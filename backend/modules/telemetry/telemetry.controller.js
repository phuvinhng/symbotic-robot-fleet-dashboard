class TelemetryController {
  constructor(validator, service) {
    this.validator = validator;
    this.service = service;
  }

  async handle(rawPayload, robotId) {
    const telemetry = this.validator.validate({ rawPayload, robotId });
    return this.service.process(telemetry);
  }
}

module.exports = TelemetryController;
