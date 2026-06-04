/**
 * 截图识别 v4 —— 哈希完成检测 + 智能滚动 + 噪声过滤
 *
 * 流水线：
 *   粘贴图片到豆包 → 哈希轮询等待回复 → 智能滚动翻页 → 截图保存 → OCR 提取 → 去噪输出
 */
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const PROJECT_DIR = __dirname;
const SCRIPTS = path.join(PROJECT_DIR, "scripts");
const SCREENSHOT_DIR = "D:/Screenshots/CodexUse";
const COUNTER_FILE = path.join(SCREENSHOT_DIR, ".counter.json");

// 各阶段对应的 PS 脚本
const PS_PASTE   = path.join(SCRIPTS, "paste_maximize.ps1");  // 粘贴图片
const PS_HASH    = path.join(SCRIPTS, "hash_bottom.ps1");     // 像素哈希检测
const PS_CAPTURE = path.join(SCRIPTS, "capture.ps1");         // 截图
const PS_OCR     = path.join(SCRIPTS, "run_ocr.ps1");         // OCR 识别
const PS_SCRL_DN = path.join(SCRIPTS, "scroll_down.ps1");     // 向下翻页

const IMAGE_PATH = process.argv[2];
const PROJECT    = process.argv[3] || "general";

if (!IMAGE_PATH || !fs.existsSync(IMAGE_PATH)) {
  console.log("用法: node doubao_recognize.js <图片路径> [项目名称]");
  process.exit(1);
}
if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

// ---- 工具函数 ----

// 获取项目自增编号
function getNextNumber(project) {
  let c = {};
  if (fs.existsSync(COUNTER_FILE)) try { c = JSON.parse(fs.readFileSync(COUNTER_FILE,"utf-8")); } catch {}
  c[project] = (c[project]||0)+1;
  fs.writeFileSync(COUNTER_FILE, JSON.stringify(c,null,2));
  return String(c[project]).padStart(3,"0");
}

// 生成带时间戳的输出文件名
const now = new Date();
const ts = [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"),
  String(now.getDate()).padStart(2,"0"), "-",
  String(now.getHours()).padStart(2,"0"), String(now.getMinutes()).padStart(2,"0"),
  String(now.getSeconds()).padStart(2,"0")].join("");
const OUT = path.join(SCREENSHOT_DIR, `${PROJECT}_${getNextNumber(PROJECT)}_${ts}.png`);

// 运行 PowerShell 脚本
function runPS(script, args, timeout) {
  return new Promise(r => {
    const ps = spawn("powershell",["-NoProfile","-File",script,...args],{timeout});
    let o="", e=""; ps.stdout.on("data",d=>o+=d.toString()); ps.stderr.on("data",d=>e+=d.toString());
    ps.on("close",c=>r({code:c, out:o.trim(), err:e.trim()}));
    ps.on("error",e=>r({code:-1, out:"", err:e.message}));
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- 智能滚动 ----

// 根据轮询次数估算需要翻多少页，中途用哈希检测内容是否已稳定
async function scrollAndCapture(screenPath, pollCount) {
  // 响应越快，页数越少
  const estimatedPages = Math.max(4, Math.min(12, Math.ceil(pollCount * 0.8)));
  let lastHash = "", stableCount = 0, pagesScrolled = 0;

  for (let pg = 0; pg < estimatedPages; pg++) {
    await runPS(PS_SCRL_DN, [], 2500);
    await sleep(250);
    pagesScrolled++;

    // 每翻两页检测一次哈希，内容不变就提前停
    if (pg % 2 === 1 || pg === estimatedPages - 1) {
      const hr = await runPS(PS_HASH, [], 3000);
      const hash = hr.out.replace("HASH:","").trim();
      if (hash && hash === lastHash) {
        stableCount++;
        if (stableCount >= 2) break; // 内容稳定，停止滚动
      } else { stableCount = 0; lastHash = hash; }
    }
  }

  await runPS(PS_CAPTURE, [screenPath], 5000);
  return pagesScrolled;
}

// ---- 文本提取与去噪 ----

// 过滤豆包 UI 控件文字，去重近重复行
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
  // 去重：相邻行内容高度相似则只保留一行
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

// ---- 主流水线 ----

(async () => {
  const t0 = Date.now();
  let pollCount = 0, pagesScrolled = 0;

  // 第一步：粘贴图片到豆包
  process.stdout.write("\n[截图识别] 发送中... ");
  let r1 = await runPS(PS_PASTE, [IMAGE_PATH, OUT], 20000);
  if (r1.out.includes("NO_WINDOW")) {
    // 豆包没开，尝试启动
    const { execSync } = require("child_process");
    execSync('start "" "F:\\LenovoSoftstore\\Install\\doubao\\app\\Doubao.exe"');
    await sleep(5000);
    r1 = await runPS(PS_PASTE, [IMAGE_PATH, OUT], 20000);
    if (r1.out.includes("NO_WINDOW")) { console.log("失败：豆包未启动"); process.exit(1); }
  }

  // 第二步：哈希轮询，等待豆包回复完成
  console.log("轮询中...");
  let lastHash = "", stableCount = 0;
  const MAX_POLLS = 60;

  for (let i = 0; i < MAX_POLLS; i++) {
    await sleep(600); pollCount++;
    const hr = await runPS(PS_HASH, [], 3000);
    const hash = hr.out.replace("HASH:","").trim();

    if (hash && hash === lastHash) {
      stableCount++;
      if (stableCount >= 3) {
        process.stdout.write(`  完成 [${Math.round((Date.now()-t0)/1000)}秒 ${pollCount}次轮询]\n`);
        break;
      }
    } else { stableCount = 0; lastHash = hash; }
    if (i % 5 === 4) process.stdout.write(`  [${Math.round((Date.now()-t0)/1000)}秒] 轮询中 (稳定次数 ${stableCount})\n`);
  }

  // 第三步：智能滚动并截图
  process.stdout.write("  滚动中... ");
  pagesScrolled = await scrollAndCapture(OUT, pollCount);
  console.log(`${pagesScrolled}页`);

  // 第四步：OCR 识别
  process.stdout.write("  识别中... ");
  const raw = await runPS(PS_OCR, [OUT], 12000);
  const text = extractCoreText(raw.out);

  const total = Math.round((Date.now() - t0) / 1000);
  console.log(`\n${"=".repeat(55)}`);
  console.log("  " + OUT);
  console.log(`  总耗时 ${total}秒  |  轮询 ${pollCount}次  |  滚动 ${pagesScrolled}页`);
  console.log("=".repeat(55));
  console.log(text || "(未识别到文字)");
  console.log("=".repeat(55) + "\n");
})();