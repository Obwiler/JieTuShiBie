# JieTuShiBie 「截图识别」

> *"你的屏幕上有字，我的 OCR 里有答案。"*  
> —— 一个拒绝手动复制粘贴的 Windows OCR 命令行工具

---

## 这是什么

**截图识别**是一个极其轻量的 Windows OCR CLI 工具。它用 Windows 内置的 OCR 引擎（Windows.Media.Ocr），支持中英文混合识别，能从**屏幕任意窗口、区域、文件**中直接提取文字，**不需要联网、不需要 API Key、不需要截图存盘**。

核心卖点：**零临时文件、内存流直出、0.4 秒出结果。**

## 五分钟上手

```powershell
# 识别 Codex 聊天窗口
dotnet DoubaoOCR.dll --win "Codex"

# 只看桌面图标（自动最小化其他窗口→截图→恢复）
dotnet DoubaoOCR.dll --desktop

# 识别屏幕左上角
dotnet DoubaoOCR.dll --rect "0,0,400,200"

# 识别一张截图文件
dotnet DoubaoOCR.dll screenshot.png

# 完整豆包 AI 管道（截图→发豆包→AI 分析→OCR 响应文本）
node doubao_recognize.js image.png
```

## 六种模式

| 命令 | 耗时 | 干什么 |
|------|------|--------|
| `--win "标题"` | 0.7s | 找窗口→截图→OCR |
| `--win "标题" --isolate` | 1.1s | 最小化其他窗口→截目标→恢复 |
| `--desktop` | 1.4s | 最小化全部→截全屏桌面→恢复 |
| `--rect "x,y,w,h"` | 0.4s | 截屏幕像素区域 |
| `<图片路径>` | 0.5s | OCR 图片文件 |
| `--hash` | 0.4s | 豆包响应完成检测（像素哈希） |

## 为什么这么快

1. **Windows.Media.Ocr** — 系统级 OCR 引擎，C++ 底层实现，比 Tesseract 快 3-5 倍
2. **内存流** — `Bitmap → MemoryStream → AsRandomAccessStream → BitmapDecoder`，全程不落地
3. **预编译 DLL** — 发布时 AOT/JIT 已完成，直接 `dotnet DoubaoOCR.dll` 零编译开销

## 怎么装

```powershell
# 1. 装 .NET 9 SDK
winget install Microsoft.DotNet.SDK.9

# 2. 编译 OCR 引擎
cd ocr_tool\DoubaoOCR
dotnet publish -c Release -r win-x64 --self-contained false

# 3. (可选) NPM 调试工具
npm install
```

## 目录结构

```
JieTuShiBie/
├── doubao_recognize.js     # 豆包 AI 管道（发图→等回复→OCR）
├── SKILL.md                # Codex Skill 定义
├── README.md               # 你正在读的这个
├── scripts/                # PowerShell 胶水脚本 x9
├── ocr_tool/DoubaoOCR/     # .NET 9 OCR 引擎（核心）
├── debug/                  # 开发调试工具（不需要看）
└── screenshots/            # 缓存（gitignore 了）
```

## 常见翻车与抢救

| 症状 | 诊断 | 处方 |
|------|------|------|
| `WIN_NOT_FOUND:xxx` | 窗口标题没匹配到 | 用 `--rect` 手动标区域 |
| `NO_OCR_ENGINE` | 系统没有中文 OCR 包 | Windows 设置→语言→添加中文语言包 |
| `FILE_NOT_FOUND` | 图片路径写错了 | 检查绝对路径，别用相对 |
| 桌面图标被其他窗口挡住 | `--win` 不隔离窗口 | 改用 `--desktop` 自动最小化 |
| 识别出来全是空格 | 图片太糊 / 字体太小 | 放大窗口 / 提高截图分辨率 |

## License

WTFPL — 想怎么用怎么用，出了问题别找我。

---

*Made with ❤️ and an unhealthy amount of `CopyFromScreen` calls.*
