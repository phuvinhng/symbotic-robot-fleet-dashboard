class ValidationError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = 'ValidationError';
    this.details = details;
  }
}

class PersistenceError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = 'PersistenceError';
    this.cause = cause;
  }
}

module.exports = {
  ValidationError,
  PersistenceError,
};
