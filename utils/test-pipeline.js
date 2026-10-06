const { exec, execSync } = require('child_process');
const fs = require('node:fs');
const path = require('node:path');

const workspaceRoot = process.cwd();
const allureResultsDir = path.join(workspaceRoot, 'allure-results');
const allureReportDir = path.join(workspaceRoot, 'allure-report');

const historyBackupDir = path.join(workspaceRoot, '.allure-history-backup');

function cleanAllureArtifacts() {
  // Save history BEFORE cleaning so trends accumulate
  const historyDir = path.join(allureReportDir, 'history');
  fs.rmSync(historyBackupDir, { recursive: true, force: true });
  if (fs.existsSync(historyDir)) {
    fs.cpSync(historyDir, historyBackupDir, { recursive: true });
  }

  fs.rmSync(allureResultsDir, { recursive: true, force: true });
  fs.rmSync(allureReportDir, { recursive: true, force: true });
}

function restoreHistoryToResults() {
  if (fs.existsSync(historyBackupDir)) {
    const historyInResults = path.join(allureResultsDir, 'history');
    fs.mkdirSync(historyInResults, { recursive: true });
    fs.cpSync(historyBackupDir, historyInResults, { recursive: true, force: true });
    fs.rmSync(historyBackupDir, { recursive: true, force: true });
  }
}

function startLoader(text) {
  const frames = ['|', '/', '-', '\\'];
  let index = 0;
  process.stdout.write(`${text} ${frames[index]}`);

  return setInterval(() => {
    index = (index + 1) % frames.length;
    process.stdout.write(`\r${text} ${frames[index]}`);
  }, 120);
}

function stopLoader(loader, message) {
  clearInterval(loader);
  process.stdout.write(`\r${message}\n`);
}

function runCommand(command) {
  return new Promise((resolve, reject) => {
    exec(command, {
      cwd: process.cwd(),
      windowsHide: true
    }, (error) => {
      if (!error) {
        resolve();
        return;
      }
      reject(error);
    });
  });
}

async function main() {
  cleanAllureArtifacts();

  try {
    execSync('npx playwright test', { stdio: 'inherit' });
  } catch (error) {
    // Tests may have failed, continue to report generation
  }

  // Restore saved history into allure-results so Allure picks it up during generation
  restoreHistoryToResults();

  const reportLoader = startLoader('Reports are being generated...');

  try {
    await runCommand('node ./utils/generate-allure-report.js');
    stopLoader(reportLoader, 'Reports are being generated... Done');
  } catch (error) {
    stopLoader(reportLoader, 'Reports are being generated... Failed');
    console.error('Failed to generate report:', error.message);
    process.exit(1);
  }

  try {
    execSync('node ./utils/open-allure-hidden.js', { stdio: 'inherit' });
  } catch (error) {
    console.error('Failed to open report:', error.message);
    process.exit(1);
  }
}

main();
