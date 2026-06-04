const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.goto("https://www.doubao.com", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(3000);
  
  // Upload image
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles("F:/TOOLS/GlassesBox/_doubao_ui.png");
  
  // Wait for upload to complete - "0%" text should disappear or change
  console.log("Waiting for upload to complete...");
  await page.waitForTimeout(2000);
  
  // Wait for the percentage to NOT be "0%" or to disappear
  try {
    // Wait for textarea to be ready
    await page.locator('textarea[placeholder="\u53d1\u6d88\u606f..."]').waitFor({ state: "visible", timeoutMs: 10000 });
    console.log("Textarea visible, sending...");
    
    // Type prompt
    const textarea = page.locator('textarea[placeholder="\u53d1\u6d88\u606f..."]');
    await textarea.fill("\u8bf7\u8be6\u7ec6\u63cf\u8ff0\u8fd9\u5f20\u56fe\u7247");
    await page.waitForTimeout(500);
    
    // Press Enter
    await textarea.press("Enter");
    
    // Wait for response
    console.log("Waiting for AI response...");
    await page.waitForTimeout(20000);
    
    // Get page content
    const fullText = await page.evaluate(() => document.body.innerText);
    console.log("\n=== FULL PAGE TEXT ===");
    console.log(fullText);
    
    await page.screenshot({ path: "F:/TOOLS/GlassesBox/_doubao_result.png" });
    
  } catch(e) {
    console.error("Error:", e.message);
  }
  
  await browser.close();
})();
