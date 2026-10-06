const { exec, spawn } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');

const reportDir = path.resolve(process.cwd(), 'allure-report');
const reportIndex = path.join(reportDir, 'index.html');
const serverScript = path.join(__dirname, 'allure-server.js');
const port = Number(process.env.ALLURE_REPORT_PORT || 5050);
const reportUrl = `http://127.0.0.1:${port}`;

if (!fs.existsSync(reportIndex)) {
  console.error('Allure report index.html not found. Generate report first.');
  process.exit(1);
}

function waitForServerReady(url, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();

    function probe() {
      const request = http.get(url, (response) => {
        response.resume();
        if (response.statusCode && response.statusCode >= 200 && response.statusCode < 500) {
          resolve();
          return;
        }
        retry();
      });

      request.on('error', retry);
      request.setTimeout(1000, () => {
        request.destroy();
        retry();
      });
    }

    function retry() {
      if (Date.now() - start >= timeoutMs) {
        reject(new Error('Timed out while starting Allure report server.'));
        return;
      }
      setTimeout(probe, 300);
    }

    probe();
  });
}

function execAsync(command, options = {}) {
  return new Promise((resolve, reject) => {
    exec(command, options, (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

async function openBrowser(url) {
  if (process.platform === 'win32') {
    const escapedUrl = url.replace(/'/g, "''");

    try {
      await execAsync(`powershell -NoProfile -Command "Start-Process '${escapedUrl}'"`, { windowsHide: true });
      return;
    } catch (error) {
      // Fall through to secondary launcher.
    }

    try {
      await execAsync(`rundll32 url.dll,FileProtocolHandler "${url}"`, { windowsHide: true });
      return;
    } catch (error) {
      // Fall through to final launcher.
    }

    await execAsync(`cmd /c start "" "${url}"`);
    return;
  }

  if (process.platform === 'darwin') {
    await execAsync(`open \"${url}\"`);
    return;
  }

  await execAsync(`xdg-open \"${url}\"`);
}

const serverProcess = spawn(process.execPath, [serverScript], {
  detached: true,
  stdio: 'ignore',
  windowsHide: true,
  cwd: process.cwd(),
  env: { ...process.env, ALLURE_REPORT_PORT: String(port) }
});

serverProcess.unref();
console.log('Opening Automated Test Report...');

waitForServerReady(reportUrl)
  .then(async () => {
    await openBrowser(reportUrl);
    console.log(`Automated Test Report opened at ${reportUrl}`);
    process.exit(0);
  })
  .catch((error) => {
    console.error(`Failed to open Allure report: ${error.message}`);
    process.exit(1);
  });
