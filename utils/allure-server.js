const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const reportDir = path.resolve(process.cwd(), 'allure-report');
const port = Number(process.env.ALLURE_REPORT_PORT || 5050);

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8'
};

function sendFile(filePath, response) {
  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Internal server error');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
    response.end(data);
  });
}

const server = http.createServer((request, response) => {
  const requestUrl = request.url || '/';
  const safePath = decodeURIComponent(requestUrl.split('?')[0]);
  const relativePath = safePath === '/' ? '/index.html' : safePath;

  const normalized = path.normalize(relativePath).replace(/^([.][.][/\\])+/, '');
  const candidatePath = path.join(reportDir, normalized);

  fs.stat(candidatePath, (statError, stats) => {
    if (!statError && stats.isFile()) {
      sendFile(candidatePath, response);
      return;
    }

    if (!statError && stats.isDirectory()) {
      const dirIndex = path.join(candidatePath, 'index.html');
      fs.stat(dirIndex, (indexError, indexStats) => {
        if (!indexError && indexStats.isFile()) {
          sendFile(dirIndex, response);
          return;
        }
        sendFile(path.join(reportDir, 'index.html'), response);
      });
      return;
    }

    sendFile(path.join(reportDir, 'index.html'), response);
  });
});

server.listen(port, '127.0.0.1', () => {
  // Keep process quiet; opener script handles user-facing logs.
});

server.on('error', (error) => {
  if (error && error.code === 'EADDRINUSE') {
    process.exit(0);
    return;
  }
  process.exit(1);
});
