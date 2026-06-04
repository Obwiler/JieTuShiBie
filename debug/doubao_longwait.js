const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.goto("https://www.doubao.com", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(3000);
  
  // Use file chooser
  const fileChooserPromise = page.waitForEvent("filechooser");
  const attachBtn = page.locator('button').first();
  await attachBtn.click();
  const fileChooser = await fileChooserPromise;
  await fileChooser.setFiles("F:/TOOLS/GlassesBox/_doubao_ui.png");
  
  // Wait MUCH longer for upload to complete
  console.log("Uploading, waiting for completion...");
  
  // Poll for the "0%" to change
  for (let i = 0; i < 15; i++) {
    await page.waitForTimeout(2000);
    const hasPercent = await page.evaluate(() => document.body.innerText.includes("0%") || document.body.innerText.includes("%"));
    const hasExplain = await page.evaluate(() => {
      const btns = document.querySelectorAll("button");
      for (const btn of btns) {
        if (btn.offsetParent !== null && btn.innerText.trim() === "\u89e3\u91ca\u56fe\u7247") return true;
      }
      return false;
    });
    console.log(`Check ${i}: hasPercent=${hasPercent}, hasExplain=${hasPercent}`);
    
    if (!hasPercent && hasExplain) {
      console.log("Upload complete!");
      break;
    }
  }
  
  // Now try clicking explain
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
  
  await page.screenshot({ path: "F:/TOOLS/GlassesBox/_doubao_longwait.png" });
  await browser.close();
})();
