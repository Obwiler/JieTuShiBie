const { chromium } = require("playwright");
const fs = require("fs");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.goto("https://www.doubao.com", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(3000);
  
  // Read image as base64 for clipboard
  const imageBytes = fs.readFileSync("F:/TOOLS/GlassesBox/_doubao_ui.png");
  const base64 = imageBytes.toString("base64");
  
  // Inject image into clipboard via JavaScript
  await page.evaluate(async (b64) => {
    // Create a blob from base64
    const byteChars = atob(b64);
    const byteNums = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) {
      byteNums[i] = byteChars.charCodeAt(i);
    }
    const byteArr = new Uint8Array(byteNums);
    const blob = new Blob([byteArr], { type: "image/png" });
    
    // Create clipboard item
    const item = new ClipboardItem({ "image/png": blob });
    await navigator.clipboard.write([item]);
  }, base64);
  
  console.log("Image copied to clipboard");
  
  // Click on the textarea to focus
  const textarea = page.locator('textarea[placeholder="\u53d1\u6d88\u606f..."]');
  await textarea.click();
  await page.waitForTimeout(500);
  
  // Paste
  await page.keyboard.press("Control+v");
  await page.waitForTimeout(5000);
  
  console.log("Pasted, waiting...");
  
  // Check if image appeared
  const state = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll("img")).filter(i => i.offsetParent !== null && i.clientWidth > 30);
    return {
      visibleImages: imgs.length,
      text: document.body.innerText.substring(0, 500),
    };
  });
  console.log(JSON.stringify(state));
  
  await page.screenshot({ path: "F:/TOOLS/GlassesBox/_doubao_paste.png" });
  
  // If image appeared, send the message
  if (state.visibleImages > 2) { // There are always some icons
    console.log("Image pasted successfully, sending...");
    const textarea2 = page.locator('textarea[placeholder="\u53d1\u6d88\u606f..."]');
    await textarea2.fill("\u8bf7\u8be6\u7ec6\u63cf\u8ff0\u8fd9\u5f20\u56fe\u7247");
    await page.waitForTimeout(300);
    await textarea2.press("Enter");
    await page.waitForTimeout(15000);
    
    const result = await page.evaluate(() => document.body.innerText);
    console.log("\n=== RESULT ===");
    console.log(result);
  }
  
  await browser.close();
})();
