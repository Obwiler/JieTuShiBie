const { chromium } = require("playwright");
(async () => {
  // Use persistent context to keep login
  const context = await chromium.launchPersistentContext(
    process.env.LOCALAPPDATA + "/GlassesBox/doubao_web_profile",
    { headless: true, viewport: { width: 1280, height: 800 } }
  );
  const page = context.pages()[0] || await context.newPage();
  
  await page.goto("https://www.doubao.com", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(3000);
  
  const hasLogin = await page.evaluate(() => {
    const btns = document.querySelectorAll("button");
    for (const btn of btns) {
      if (btn.offsetParent !== null && btn.innerText.trim() === "\u767b\u5f55") return true;
    }
    return false;
  });
  
  if (hasLogin) {
    console.log("NOT_LOGGED_IN");
  } else {
    console.log("LOGGED_IN");
    // Check for existing conversations
    const text = await page.evaluate(() => document.body.innerText.substring(0, 500));
    console.log("PAGE:", text);
  }
  
  await context.close();
})();
