const { chromium } = require("playwright");
(async () => {
  const context = await chromium.launchPersistentContext(
    process.env.LOCALAPPDATA + "/GlassesBox/doubao_web_profile",
    { headless: false, viewport: { width: 1280, height: 800 } }
  );
  const page = context.pages()[0] || await context.newPage();
  
  await page.goto("https://www.doubao.com", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(3000);
  
  // Check if need login
  const needLogin = await page.evaluate(() => {
    const btns = document.querySelectorAll("button");
    for (const btn of btns) {
      if (btn.offsetParent !== null && btn.innerText.trim() === "\u767b\u5f55") return true;
    }
    return false;
  });
  
  if (needLogin) {
    console.log("Please login in the browser window, then press Enter in console...");
    // Wait for user to login
    await page.waitForFunction(() => {
      const btns = document.querySelectorAll("button");
      for (const btn of btns) {
        if (btn.offsetParent !== null && btn.innerText.trim() === "\u767b\u5f55") return false;
      }
      return true;
    }, { timeout: 120000 });
    console.log("Login detected!");
    await page.waitForTimeout(2000);
  }
  
  // Now upload and test
  const fcPromise = page.waitForEvent("filechooser");
  // Click the attach button (first button with SVG, no text)
  const attachBtn = page.locator("button").first();
  await attachBtn.click();
  const fc = await fcPromise;
  await fc.setFiles("F:/TOOLS/GlassesBox/_doubao_ui.png");
  console.log("File selected");
  
  // Wait for upload to complete - poll for percentage
  console.log("Waiting for upload...");
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(1000);
    const pctText = await page.evaluate(() => {
      const match = document.body.innerText.match(/(\d+)%/);
      return match ? match[0] : null;
    });
    const hasExplain = await page.evaluate(() => {
      const btns = document.querySelectorAll("button");
      for (const btn of btns) {
        if (btn.offsetParent !== null && btn.innerText.trim() === "\u89e3\u91ca\u56fe\u7247") return true;
      }
      return false;
    });
    console.log(`  ${i}s: pct=${pctText || "none"}, explainBtn=${hasExplain}`);
    
    if (hasExplain && pctText === null) {
      console.log("Upload complete!");
      // Click explain
      await page.evaluate(() => {
        const btns = document.querySelectorAll("button");
        for (const btn of btns) {
          if (btn.offsetParent !== null && btn.innerText.trim() === "\u89e3\u91ca\u56fe\u7247") {
            btn.click();
            return;
          }
        }
      });
      break;
    }
  }
  
  console.log("Waiting for AI response...");
  await page.waitForTimeout(20000);
  
  const result = await page.evaluate(() => document.body.innerText);
  console.log("\n=== RESULT ===");
  console.log(result);
  
  // Keep browser open
  console.log("\nBrowser will stay open. Close it manually when done.");
})();
