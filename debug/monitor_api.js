const { chromium } = require("playwright");
(async () => {
  const context = await chromium.launchPersistentContext(
    process.env.LOCALAPPDATA + "/GlassesBox/doubao_web_profile",
    { headless: false, viewport: { width: 1280, height: 800 } }
  );
  const page = context.pages()[0] || await context.newPage();
  
  // Log all API calls
  page.on("request", req => {
    if (req.url().includes("api") || req.url().includes("chat") || req.url().includes("conversation") || req.url().includes("message")) {
      console.log("REQ:", req.method(), req.url().substring(0, 120));
    }
  });
  page.on("response", resp => {
    if (resp.url().includes("api") || resp.url().includes("chat") || resp.url().includes("conversation") || resp.url().includes("message")) {
      console.log("RESP:", resp.status(), resp.url().substring(0, 120));
    }
  });
  
  await page.goto("https://www.doubao.com", { waitUntil: "domcontentloaded", timeout: 30000 });
  console.log("Page loaded. Please login if needed, then type a message and press Enter.");
  console.log("Monitoring API calls... (close browser when done)");
  
  // Keep alive
  await new Promise(() => {});
})();
