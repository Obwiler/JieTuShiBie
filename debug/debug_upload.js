const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.goto("https://www.doubao.com", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(3000);
  
  // Upload image
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles("F:/TOOLS/GlassesBox/_doubao_ui.png");
  
  // Wait and check page state at various intervals
  for (const delay of [1000, 2000, 3000, 5000]) {
    await page.waitForTimeout(delay);
    const state = await page.evaluate(() => {
      // Look for image preview elements
      const imgs = Array.from(document.querySelectorAll("img")).map(i => ({
        src: i.src.substring(0, 100),
        visible: i.offsetParent !== null,
        width: i.clientWidth,
      })).filter(i => i.visible && i.width > 20);
      
      // Check for any "preview" or "upload" related elements
      const fileNames = document.body.innerText.match(/\.(png|jpg|jpeg|webp)/gi) || [];
      
      return {
        time: new Date().toISOString(),
        visibleImages: imgs.length,
        fileReferences: fileNames,
        textExcerpt: document.body.innerText.substring(0, 300),
      };
    });
    console.log(`After ${delay}ms:`, JSON.stringify(state, null, 2).substring(0, 500));
  }
  
  await page.screenshot({ path: "F:/TOOLS/GlassesBox/_doubao_upload_check.png" });
  
  await browser.close();
})();
