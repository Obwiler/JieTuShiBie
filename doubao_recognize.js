/**
 * JieTuShiBie v4 — 哈希完成检测 + 智能滚动 + 更优过滤
 */
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const PROJECT_DIR = __dirname;
const SCRIPTS = path.join(PROJECT_DIR, "scripts");
const SCREENSHOT_DIR = "D:/Screenshots/CodexUse";
const COUNTER_FILE = path.join(SCREENSHOT_DIR, ".counter.json");

const PS_PASTE   = path.join(SCRIPTS, "paste_maximize.ps1");
const PS_HASH    = path.join(SCRIPTS, "hash_bottom.ps1");
const PS_CAPTURE = path.join(SCRIPTS, "capture.ps1");
const PS_OCR     = path.join(SCRIPTS, "run_ocr.ps1");
const PS_SCRL_DN = path.join(SCRIPTS, "scroll_down.ps1");

const IMAGE_PATH = process.argv[2];
const PROJECT    = process.argv[3] || "general";

if (!IMAGE_PATH || !fs.existsSync(IMAGE_PATH)) {
  console.log("Usage: node doubao_recognize.js <image_path> [project_name]");
  process.exit(1);
}
if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

// ---- helpers ----

function getNextNumber(project) {
  let c = {};
  if (fs.existsSync(COUNTER_FILE)) try { c = JSON.parse(fs.readFileSync(COUNTER_FILE,"utf-8")); } catch {}
  c[project] = (c[project]||0)+1;
  fs.writeFileSync(COUNTER_FILE, JSON.stringify(c,null,2));
  return String(c[project]).padStart(3,"0");
}

const now = new Date();
const ts = [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"),
  String(now.getDate()).padStart(2,"0"), "-",
  String(now.getHours()).padStart(2,"0"), String(now.getMinutes()).padStart(2,"0"),
  String(now.getSeconds()).padStart(2,"0")].join("");
const OUT = path.join(SCREENSHOT_DIR, `${PROJECT}_${getNextNumber(PROJECT)}_${ts}.png`);

function runPS(script, args, timeout) {
  return new Promise(r => {
    const ps = spawn("powershell",["-NoProfile","-File",script,...args],{timeout});
    let o="", e=""; ps.stdout.on("data",d=>o+=d.toString()); ps.stderr.on("data",d=>e+=d.toString());
    ps.on("close",c=>r({code:c, out:o.trim(), err:e.trim()}));
    ps.on("error",e=>r({code:-1, out:"", err:e.message}));
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- smart scroll ----

async function scrollAndCapture(screenPath, pollCount) {
  // Quick estimate: if pollCount is low (fast response), few pages needed
  const estimatedPages = Math.max(4, Math.min(12, Math.ceil(pollCount * 0.8)));
  let lastHash = "", stableCount = 0, pagesScrolled = 0;

  for (let pg = 0; pg < estimatedPages; pg++) {
    await runPS(PS_SCRL_DN, [], 2500);
    await sleep(250);
    pagesScrolled++;

    // Hash check every 2 pages to see if content stopped changing
    if (pg % 2 === 1 || pg === estimatedPages - 1) {
      const hr = await runPS(PS_HASH, [], 3000);
      const hash = hr.out.replace("HASH:","").trim();
      if (hash && hash === lastHash) {
        stableCount++;
        if (stableCount >= 2) break; // content stable, done scrolling
      } else { stableCount = 0; lastHash = hash; }
    }
  }

  await runPS(PS_CAPTURE, [screenPath], 5000);
  return pagesScrolled;
}

// ---- text extraction ----

function extractCoreText(raw) {
  const lines = raw.split("\n").map(l => l.trim());
  const noise = [
    /^@/, /^囗$/, /^\d{1,3}$/, /^Ctrl/, /^AI\s*创/, /^AI\s*浏/, /^云\s*盘/, /^历\s*史/,
    /^下\s*载/, /^登\s*录/, /^你\s*好/, /^内\s*容\s*由/, /^关\s*于/, /^快\s*速/, /^PPT/,
    /^图\s*像/, /^翻\s*译/, /^编\s*程/, /^深\s*入/, /^更\s*多/, /^快\s*捷/, /^桌\s*面/,
    /doesn.t/, /-omni/, /OCR_ERROR/, /UNABLE/, /^[A-Z]:[\\/]/, /Remote/, /退\s*出/,
    /\.png/, /^(Get-|dotnet|npm|node|pip|Add)/, /停\s*止/,
    /^\s*搜\s*索/, /^\s*发\s*送/, /^\s*输\s*入/, /^\s*回\s*答/, /^\s*提\s*问/,
    /^\s*复\s*制/, /^\s*分\s*享/, /^\s*重\s*新\s*生\s*成/,
    /^\s*上\s*一\s*页/, /^\s*下\s*一\s*页/,
  ];
  let f = lines.filter(l => {
    if (l.length < 4) return false;
    for (const p of noise) if (p.test(l)) return false;
    return true;
  });
  const d = [];
  for (const l of f) {
    const p = d[d.length - 1];
    if (p && p.length > 0 && l.length > 0) {
      const shorter = l.length < p.length ? l : p;
      const longer  = l.length < p.length ? p : l;
      if (longer.includes(shorter) && longer.length - shorter.length < 6) continue;
    }
    d.push(l);
  }
  return d.join("\n").trim();
}

// ---- main ----

(async () => {
  const t0 = Date.now();
  let pollCount = 0, pagesScrolled = 0;

  // Step 1: Paste
  process.stdout.write("\n[jietsb] send... ");
  let r1 = await runPS(PS_PASTE, [IMAGE_PATH, OUT], 20000);
  if (r1.out.includes("NO_WINDOW")) {
    const { execSync } = require("child_process");
    execSync('start "" "F:\\LenovoSoftstore\\Install\\doubao\\app\\Doubao.exe"');
    await sleep(5000);
    r1 = await runPS(PS_PASTE, [IMAGE_PATH, OUT], 20000);
    if (r1.out.includes("NO_WINDOW")) { console.log("FAIL: doubao not running"); process.exit(1); }
  }

  // Step 2: Hash polling
  console.log("polling...");
  let lastHash = "", stableCount = 0;
  const MAX_POLLS = 60;

  for (let i = 0; i < MAX_POLLS; i++) {
    await sleep(600); pollCount++;
    const hr = await runPS(PS_HASH, [], 3000);
    const hash = hr.out.replace("HASH:","").trim();

    if (hash && hash === lastHash) {
      stableCount++;
      if (stableCount >= 3) {
        process.stdout.write(`  done [${Math.round((Date.now()-t0)/1000)}s ${pollCount}p]\\n`);
        break;
      }
    } else { stableCount = 0; lastHash = hash; }
    if (i % 5 === 4) process.stdout.write(`  [${Math.round((Date.now()-t0)/1000)}s] polling (stable x${stableCount})\\n`);
  }

  // Step 3: Smart scroll & capture
  process.stdout.write("  scroll... ");
  pagesScrolled = await scrollAndCapture(OUT, pollCount);
  console.log(`${pagesScrolled}pg`);

  // Step 4: OCR
  process.stdout.write("  ocr... ");
  const raw = await runPS(PS_OCR, [OUT], 12000);
  const text = extractCoreText(raw.out);

  const total = Math.round((Date.now() - t0) / 1000);
  console.log(`\\n$\\{"=".repeat(55)}`);
  console.log("  " + OUT);
  console.log(`  ${total}s  |  ${pollCount} polls  |  ${pagesScrolled} scroll pages`);
  console.log("=".repeat(55));
  console.log(text || "(no text)");
  console.log("=".repeat(55) + "\\n");
})();
