const mongoose = require('mongoose');

const LogBatchSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, index: true },
    sentAt: { type: Date, required: true },
    receivedAt: { type: Date, required: true, default: Date.now },
    events: { type: [mongoose.Schema.Types.Mixed], required: true },
  },
  {
    collection: 'log_batches',
  }
);

LogBatchSchema.index({ receivedAt: -1 });

const LogBatchModel = mongoose.model('LogBatch', LogBatchSchema);

module.exports = LogBatchModel;
