const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.goto("https://www.doubao.com", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(3000);
  
  // Set up file chooser listener BEFORE clicking
  const fileChooserPromise = page.waitForEvent("filechooser");
  
  // Click the first SVG-only button (the attachment button)
  // It's the first button with no text, just an SVG
  const attachBtn = page.locator('button').first();
  await attachBtn.click();
  
  // Wait for file chooser and select file
  console.log("Waiting for file chooser...");
  const fileChooser = await fileChooserPromise;
  await fileChooser.setFiles("F:/TOOLS/GlassesBox/_doubao_ui.png");
  console.log("File selected via chooser");
  
  // Wait for upload and preview
  await page.waitForTimeout(8000);
  
  // Check state
  const state = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll("img")).filter(i => i.offsetParent !== null && i.clientWidth > 30);
    return {
      visibleImages: imgs.length,
      text: document.body.innerText.substring(0, 500),
    };
  });
  console.log("State after upload:", JSON.stringify(state, null, 2));
  
  await page.screenshot({ path: "F:/TOOLS/GlassesBox/_doubao_chooser.png" });
  
  if (state.text.includes("\u89e3\u91ca\u56fe\u7247")) {
    // Click 解释图片 via JS
    await page.evaluate(() => {
      const btns = document.querySelectorAll("button");
      for (const btn of btns) {
        if (btn.offsetParent !== null && btn.innerText.trim() === "\u89e3\u91ca\u56fe\u7247") {
          btn.click();
          return;
        }
      }
    });
    
    console.log("Clicked explain, waiting for response...");
    await page.waitForTimeout(20000);
    
    const result = await page.evaluate(() => document.body.innerText);
    console.log("\n=== RESULT ===");
    console.log(result);
    
    await page.screenshot({ path: "F:/TOOLS/GlassesBox/_doubao_final2.png" });
  }
  
  await browser.close();
})();
