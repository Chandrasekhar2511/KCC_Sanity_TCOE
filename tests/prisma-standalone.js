const { chromium } = require('@playwright/test');
const path = require('path');

(async () => {
  const prismaPath = 'C:\\Program Files\\Palo Alto Networks\\PrismaAccessBrowser\\Application\\PrismaAccessBrowser.exe';
  const userDataDir = path.join(process.env.LOCALAPPDATA || '', 'prisma-playwright-test');

  console.log('🚀 Launching Prisma Access Browser (standalone script)...');
  
  try {
    const context = await chromium.launchPersistentContext(userDataDir, {
      executablePath: prismaPath,
      headless: false,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    });

    console.log('✅ Browser launched successfully');
    
    const page = await context.newPage();
    console.log('✅ Page created');
    
    console.log('🌐 Navigating to Google...');
    await page.goto('https://www.google.com', { waitUntil: 'domcontentloaded', timeout: 90000 });
    
    const title = await page.title();
    console.log(`✅ Success! Page title: "${title}"`);
    
    await page.waitForTimeout(5000);
    console.log('⏱️  Waited 5 seconds');
    
    await context.close();
    console.log('✅ Browser closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
})();
