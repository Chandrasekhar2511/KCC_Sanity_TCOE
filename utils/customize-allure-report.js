const fs = require('node:fs');
const path = require('node:path');

const workspaceRoot = process.cwd();
const reportDir = path.resolve(workspaceRoot, process.argv[2] || 'allure-report');
const stylesPath = path.join(reportDir, 'styles.css');
const indexPath = path.join(reportDir, 'index.html');
const appPath = path.join(reportDir, 'app.js');

const logoCandidates = [
  path.join(reportDir, 'company-logo.svg'),
  path.join(reportDir, 'company-logo.png'),
  path.join(reportDir, 'company-logo.jpg'),
  path.join(reportDir, 'company-logo.jpeg'),
  path.join(reportDir, 'TCoElogo.svg'),
  path.join(reportDir, 'TCoElogo.png'),
  path.join(reportDir, 'TCoElogo.jpg'),
  path.join(reportDir, 'TCoElogo.jpeg'),
  path.resolve(workspaceRoot, 'branding', 'company-logo.svg'),
  path.resolve(workspaceRoot, 'branding', 'company-logo.png'),
  path.resolve(workspaceRoot, 'branding', 'company-logo.jpg'),
  path.resolve(workspaceRoot, 'branding', 'company-logo.jpeg')
];

const faviconCandidate = path.resolve(workspaceRoot, 'branding', 'favicon.ico');

function applyLogoCustomization() {
  const logoPath = logoCandidates.find((candidate) => fs.existsSync(candidate));

  if (!logoPath) {
    return;
  }

  if (!fs.existsSync(stylesPath)) {
    throw new Error(`styles.css not found at ${stylesPath}. Generate the Allure report first.`);
  }

  const extension = path.extname(logoPath).toLowerCase();
  const targetLogoName = `company-logo${extension}`;
  const targetLogoPath = path.join(reportDir, targetLogoName);

  fs.copyFileSync(logoPath, targetLogoPath);

  const css = fs.readFileSync(stylesPath, 'utf8');
  const logoRulePattern = /\.side-nav__brand\{background:url\([^)]*\) no-repeat 0(?: 50%)?;background-size:[^}]*\}/;
  const replacementRule = `.side-nav__brand{background:url(${targetLogoName}) no-repeat 0 50%;background-size:46px 46px;line-height:48px;min-height:48px;padding-left:52px}`;

  if (!logoRulePattern.test(css)) {
    throw new Error('Unable to locate Allure logo CSS rule. Allure style format may have changed.');
  }

  const updatedCss = css.replace(logoRulePattern, replacementRule);
  fs.writeFileSync(stylesPath, updatedCss, 'utf8');
}

function applyFaviconCustomization() {
  if (!fs.existsSync(faviconCandidate)) {
    return;
  }

  if (!fs.existsSync(indexPath)) {
    throw new Error(`index.html not found at ${indexPath}. Generate the Allure report first.`);
  }

  const targetFaviconPath = path.join(reportDir, 'favicon.ico');
  fs.copyFileSync(faviconCandidate, targetFaviconPath);
}

function applyBrandHeadingCustomization() {
  if (!fs.existsSync(appPath)) {
    throw new Error(`app.js not found at ${appPath}. Generate the Allure report first.`);
  }

  const appJs = fs.readFileSync(appPath, 'utf8');

  // Allure renders the left sidebar label as: <span class="...brand-text...">Allure</span>
  const headingPattern = /(side-nav","brand-text"[^>]*">)(Allure|KONE)(<\/span>)/;

  if (!headingPattern.test(appJs)) {
    throw new Error('Unable to locate sidebar brand heading in app.js. Allure app format may have changed.');
  }

  const updatedAppJs = appJs.replace(headingPattern, '$1KONE$3');
  fs.writeFileSync(appPath, updatedAppJs, 'utf8');
}

function applyOverviewPageCustomization() {
  // Update index.html title
  if (!fs.existsSync(indexPath)) {
    return;
  }

  const indexHtml = fs.readFileSync(indexPath, 'utf8');
  const updatedIndexHtml = indexHtml.replace(/<title>.*?Allure Report.*?<\/title>/i, '<title>TEST REPORT</title>');
  fs.writeFileSync(indexPath, updatedIndexHtml, 'utf8');

  // Update widgets/summary.json reportName
  const summaryPath = path.join(reportDir, 'widgets', 'summary.json');
  if (fs.existsSync(summaryPath)) {
    const summaryJson = fs.readFileSync(summaryPath, 'utf8');
    const updatedSummaryJson = summaryJson.replace(/"reportName":"Allure Report"/i, '"reportName":"TEST REPORT"');
    fs.writeFileSync(summaryPath, updatedSummaryJson, 'utf8');
  }

  // Update app.js if it contains the title reference
  if (fs.existsSync(appPath)) {
    const appJs = fs.readFileSync(appPath, 'utf8');
    const reportTitlePattern = /ALLURE REPORT/g;
    
    if (reportTitlePattern.test(appJs)) {
      const updatedAppJs = appJs.replace(reportTitlePattern, 'TEST REPORT');
      fs.writeFileSync(appPath, updatedAppJs, 'utf8');
    }
  }
}

function main() {
  try {
    applyLogoCustomization();
    applyFaviconCustomization();
    applyBrandHeadingCustomization();
    applyOverviewPageCustomization();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Error: ${message}`);
    process.exit(1);
  }
}

main();
