import { test, expect } from '@playwright/test';
import { loadCredentials } from '../../config/credentials';

test('test', async ({ page }) => {
  // Increase timeout for this test due to Salesforce authentication
  test.setTimeout(120000);
  const { username, password } = loadCredentials();
  if (!username || !password) {
    throw new Error('QA username and password are required.');
  }
  
  await page.goto('https://kone--full.sandbox.my.salesforce.com/?startURL=%2Fsetup%2Fsecur%2FRemoteAccessAuthorizationPage.apexp%3Fsource%3DCAAAAZ8nXVGPMDAwMDAwMDAwMDAwMDAwAAABBhOoBO6OJ7J1tRpP_qTA1cz28a6dnKRwEVJZMVQD6Ynu6XvodsweQ4pqFQ548Njibhds8Cx8ikXRrbAm51jS7bZL-FvCUhirqsicJ8rqDB_zcCvFyLooqVSVakIiPdh0E7vDMZoDv9DSgMzw7dB98bJVA7bl_wP5LhhcJ7NB2VrNVhQsLshW7-5pt4mxOobMFhviNm0BwmWKuLkuampG8UXlxjpaFGqCvJel_pWdRi0oGzVvOUi0Y5CE2ZrFQ47Mo8LYoPuzXvYRD2k3j44fHDiO8NeDlnJ3N6B78qYUddUOjqen4PJOQpg62-cq9T-CWbNIcbqbm5sGJYZHLYoedemPDjnFZGyJqzXInBBr9vBYRUs4aa7jMusH_a3RMqGacotxtIQhjX8R8o15oHPxDedrMOo7VzRSxtkp3PK7kWhAweHRLja2bXV1X8G9JvH8YWjg8w0dksedENfuxekJF8D_jUPTyHq4XO9AEBWI4_eIzMRpLX6NR01qIFd9qmoJImiKLRRQBcgMelnZY7Yz0y9rjrHTGDgWN2ufopFRvSwlkQAeu_QSLXikZ4craw_ds0Cw_DQTfNZuWKI9naSEi0hjOY1y-lynegrgB9xv1A0K-jqGWcRlGIgdNOJAO6ouZJJ7RvTqBSZDAaDu2XD9fdAzFByah8x1g6YoBpdKjlGwi0kPoHrH5XKlukSbVrS1NXG7qMYXtrt3JwMSPkOdBRdm20pQZDI9jLq01aJa5iBqlxmO_1MnN_bf4qsGDVQZB3GvbEifrUUczx-OQRMdB6JIvW-ryiJyfRPAC5f7tTwf_fHRrlJ5jshlhRuVZ_H6Pp2rAsV6gv12r_Yj8n-Q3qXUNaVbC2-2JkAH09Qt7tJe7ZBrOqLmBrFL_ocjss9_55-eKkxrLnftgPSkIc2dzRcDl7p8qAEGgg-0tWNCVRu3d7qtW_V-OpNhUgYvlhWN0MAa2MlUBVwGldJsh_eHj5DZRF98ZlndLqFvFCw6n1IIKex3glI1H3NZe75-qLAwXejaMFPIyOo4vf59RY8aCF14i_gFVrBY2H6D_P3YdU2PYN5L90tcwwduV9p1ECD2p3RyZbG4YrnADNLK6eM6YaeGg2CLfyz_nEhfXTYaZzZgnU8Nao5Gc34XG6cBCJDSvNtyK5BZy2el76Fa-OKQm0agQIN-Oshq6li8AuO5sknXDyQXrexSiDSzEieJOEaWLPAvfeJWxEvUUVG-uINNR8OcW_oMBYMVo9zd2tDknHbEfsqPngtUU__c_jangHIEgo4lP56nB77lzk8WXLBti-SrqQ2YC1lKe0CaLr7MNEPWzxZl2b-50UxIsKjTJt3aPJjVbaXvWv0P5-d-b3Ri5y6RSceB1j0QXhye4a6x9XhSQwawJ_2f9qf2WPAjYpmyUYS6v2UROow2jnJ55c4fyCqbsN8eBsnPSzJMz5edJKF4d-W5_qPHlUeRLJeRW4fDx7OQr1z3msdn7oGBo5gfDn0Re5G3hA1aQbfNsrHIrLaZCxU29hqZDLEXwsq-zKwYaQ%253D%253D&sdtd=1&dch=HjT0Cw8esWKVUJSiSP0A3Fl.GiqPSCRBBTyau8Ib07G_mgIlIJpkkoW8UdKPWlncrsbfPE1YjQpnio94tmqDTAEEqkJbcA%3D%3D');
  await page.getByRole('textbox', { name: 'Username' }).click();
  await page.getByRole('textbox', { name: 'Username' }).fill(username);
  await page.getByRole('button', { name: 'Log In to Sandbox' }).click();
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Log In to Sandbox' }).click();
  
  // Wait for verification code page to appear
  await page.waitForURL(/.*verification|.*mfa|.*code/i, { timeout: 30000 }).catch(() => {
    console.log('Note: URL pattern may not match, but verification page might still be loaded');
  });
  
  // Pause execution to allow user to manually enter verification code
  console.log('\n\n🔐 VERIFICATION CODE REQUIRED\n');
  console.log('   ┌─────────────────────────────────────────┐');
  console.log('   │  1. Check the browser window             │');
  console.log('   │  2. Enter your 2FA verification code     │');
  console.log('   │  3. Click the "Verify" button            │');
  console.log('   │  4. Test will continue automatically     │');
  console.log('   └─────────────────────────────────────────┘\n');
  
  // Use Playwright's pause feature for user intervention
  await page.pause();
  
  console.log('✓ Verification code entered. Test continuing...\n');
  
  // Navigate to KONE CareContract with increased timeout
  await page.goto('https://pre-konecarecontract2.kone.com/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  
  console.log('✓ Successfully navigated to KONE CareContract ENV1\n');
  
  // Verify page loaded
  expect(page.url()).toContain('kone');
});