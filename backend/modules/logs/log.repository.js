const LogBatchModel = require('./log.model');
const { PersistenceError } = require('../../shared/errors');

class LogRepository {
  async insertBatch({ sessionId, sentAt, events }) {
    try {
      const doc = await LogBatchModel.create({
        sessionId,
        sentAt,
        events,
        receivedAt: new Date(),
      });

      return {
        id: doc._id.toString(),
        receivedAt: doc.receivedAt,
      };
    } catch (error) {
      throw new PersistenceError('Failed to persist log batch', error);
    }
  }
}

module.exports = LogRepository;
