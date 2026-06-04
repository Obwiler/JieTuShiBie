const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.goto("https://www.doubao.com", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(3000);
  
  // Find ALL elements near the textarea
  const result = await page.evaluate(() => {
    const textarea = document.querySelector('textarea[placeholder="\u53d1\u6d88\u606f..."]');
    if (!textarea) return { error: "textarea not found" };
    
    // Get the parent container
    let container = textarea;
    for (let i = 0; i < 5; i++) {
      container = container.parentElement;
      if (!container) break;
    }
    
    // Find all buttons and clickable elements in the container
    const allBtns = container ? Array.from(container.querySelectorAll("button, [role=button], svg, label")) : [];
    
    return {
      containerTag: container?.tagName || "N/A",
      buttons: allBtns.map(b => ({
        tag: b.tagName,
        ariaLabel: b.getAttribute("aria-label") || "",
        title: b.getAttribute("title") || "",
        className: b.className?.toString().substring(0, 80) || "",
        text: (b.innerText || "").trim().substring(0, 30),
        hasSvg: b.querySelector("svg") !== null,
        onclick: b.getAttribute("onclick") ? "yes" : "",
      })),
    };
  });
  
  console.log(JSON.stringify(result, null, 2));
  
  await browser.close();
})();
