class LogService {
  constructor(repository) {
    this.repository = repository;
  }

  async saveBatch(validated) {
    return this.repository.insertBatch(validated);
  }
}

module.exports = LogService;
