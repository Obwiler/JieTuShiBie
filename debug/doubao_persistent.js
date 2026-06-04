const { chromium } = require("playwright");
const path = require("path");

// Use a persistent context to save login state
const USER_DATA = path.join(process.env.LOCALAPPDATA || process.env.USERPROFILE, "GlassesBox", "doubao_profile");

(async () => {
  const context = await chromium.launchPersistentContext(USER_DATA, {
    headless: true,
    viewport: { width: 1280, height: 800 },
    // Grant clipboard permissions
    permissions: ["clipboard-read", "clipboard-write"],
  });
  
  const page = context.pages()[0] || await context.newPage();
  
  await page.goto("https://www.doubao.com", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(3000);
  
  // Check if logged in (no "登录" button visible)
  const hasLogin = await page.evaluate(() => {
    const btns = document.querySelectorAll("button");
    for (const btn of btns) {
      if (btn.offsetParent !== null && btn.innerText.trim() === "\u767b\u5f55") return true;
    }
    return false;
  });
  
  if (hasLogin) {
    console.log("NOT LOGGED IN. Please run with headless:false first to log in.");
    console.log("User data dir:", USER_DATA);
    await context.close();
    process.exit(1);
  }
  
  console.log("Logged in! Testing upload...");
  
  // Upload image
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles("F:/TOOLS/GlassesBox/_doubao_ui.png");
  await page.waitForTimeout(6000);
  
  // Look for explain button
  const hasExplain = await page.evaluate(() => {
    const btns = document.querySelectorAll("button");
    for (const btn of btns) {
      if (btn.offsetParent !== null && btn.innerText.trim() === "\u89e3\u91ca\u56fe\u7247") return true;
    }
    return false;
  });
  
  console.log("Has explain button:", hasExplain);
  
  if (hasExplain) {
    // Click it via JS
    await page.evaluate(() => {
      const btns = document.querySelectorAll("button");
      for (const btn of btns) {
        if (btn.offsetParent !== null && btn.innerText.trim() === "\u89e3\u91ca\u56fe\u7247") {
          btn.click();
          return;
        }
      }
    });
    
    await page.waitForTimeout(20000);
    const result = await page.evaluate(() => document.body.innerText);
    console.log("\n=== RESULT ===");
    console.log(result);
  }
  
  await context.close();
})();
