const STATUS_TEXT = {
  200: '200 OK',
  201: '201 Created',
  400: '400 Bad Request',
  413: '413 Payload Too Large',
  500: '500 Internal Server Error',
};

function sendJson(res, statusCode, body) {
  const statusText = STATUS_TEXT[statusCode] || `${statusCode}`;

  res.cork(() => {
    res
      .writeStatus(statusText)
      .writeHeader('Content-Type', 'application/json')
      .writeHeader('Access-Control-Allow-Origin', '*')
      .writeHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
      .writeHeader('Access-Control-Allow-Headers', 'Content-Type')
      .end(JSON.stringify(body));
  });
}

module.exports = { sendJson };
