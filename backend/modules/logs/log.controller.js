class LogController {
  constructor(validator, service) {
    this.validator = validator;
    this.service = service;
  }

  async saveBatch(body, rawByteLength) {
    const validated = this.validator.validateBatch(body, rawByteLength);
    const result = await this.service.saveBatch(validated);
    return { ok: true, ...result };
  }
}

module.exports = LogController;
