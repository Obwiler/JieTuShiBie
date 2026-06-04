const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.goto("https://www.doubao.com", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(3000);
  
  // Get the ENTIRE DOM of the input area for analysis
  const dom = await page.evaluate(() => {
    // Find the textarea and walk up to find the full chat input container
    const ta = document.querySelector('textarea[placeholder*="\u53d1\u6d88\u606f"]');
    if (!ta) return "no textarea";
    
    // Walk up to find the main container
    let el = ta;
    let depth = 0;
    while (el && depth < 6) {
      el = el.parentElement;
      depth++;
    }
    
    // Get all interactive elements within
    const container = el || document.body;
    const result = [];
    container.querySelectorAll("button, [role=button], label, [class*=upload], [class*=attach], [class*=file]").forEach(e => {
      const children = [];
      e.querySelectorAll("*").forEach(c => {
        const t = c.tagName?.toLowerCase() || "";
        if (["svg", "path", "img", "i", "span"].includes(t)) {
          children.push(t + (c.className?.toString()?.substring(0, 30) || ""));
        }
      });
      result.push({
        tag: e.tagName,
        class: e.className?.toString()?.substring(0, 100),
        aria: e.getAttribute("aria-label") || "",
        title: e.getAttribute("title") || "",
        text: (e.innerText || "").trim().substring(0, 40),
        visible: e.offsetParent !== null,
        children: children.slice(0, 5),
      });
    });
    return result;
  });
  
  console.log(JSON.stringify(dom, null, 2));
  
  await browser.close();
})();
