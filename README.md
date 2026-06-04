# 截图识别 · JieTuShiBie

> *"你盯着屏幕看什么？让它告诉你。"*
>
> 一个拒绝手动打字的 Windows OCR 命令行小工具。
> 零依赖、零联网、零临时文件，0.4 秒出字。

---

## 这玩意儿干嘛的

你有过这种时刻吗——

- 桌面上弹了个报错弹窗，想复制错误信息发给同事，发现弹窗文字根本选不中？
- 浏览器里豆包给了你一段代码，想复制但页面做了反选？
- 电脑截图想提取文字，打开 QQ 发给"我的电脑"再长按识别？
- 纯粹就是不想把手从键盘上拿开去摸鼠标？

**截图识别** 一个 `dotnet` 命令全搞定。用 Windows 自带的 OCR 引擎（Windows.Media.Ocr），走内存流直出，**不存临时文件、不联网、不要 API Key**。中文识别 OK，英文也没问题。

```powershell
# 识别 Codex 窗口里写了啥
dotnet DoubaoOCR.dll --win "Codex"

# 看看桌面上有哪些图标（自动最小化其他窗口→截图→恢复）
dotnet DoubaoOCR.dll --desktop

# 就看左上角一小块
dotnet DoubaoOCR.dll --rect "0,0,400,200"

# 识别一张截图
dotnet DoubaoOCR.dll screenshot.png

# 豆包全自动管道：发图→等回复→智能滚动→OCR 提取
node doubao_recognize.js image.png
```

## 六种姿势

| 命令 | 耗时 | 干啥用的 |
|---|---|---|
| `--win "标题"` | 0.7s | 找到窗口→截图→出字 |
| `--win "标题" --isolate` | 1.1s | 先最小化别的→干净截图→恢复 |
| `--desktop` | 1.4s | 全屏清场→截桌面→恢复 |
| `--rect "x,y,w,h"` | 0.4s | 屏幕坐标像素级抠图 |
| `<图片路径>` | 0.5s | 直接 OCR 一个图片文件 |
| `--hash` | 0.4s | 像素哈希检测豆包是否回复完了 |

PowerShell 封装版（在 `scripts/` 里）：

```powershell
.\scripts\run_ocr.ps1 -Desktop
.\scripts\run_ocr.ps1 -WindowName "EchoBird"
.\scripts\run_ocr.ps1 -WindowName "Codex" -Isolate
.\scripts\run_ocr.ps1 -Rect "0,0,500,300"
.\scripts\run_ocr.ps1 -ImagePath "D:\shot.png"
```

## 为什么 0.4 秒

三个原因：

1. **Windows.Media.Ocr** — 微软的 C++ 底层 OCR，比 Tesseract 快 3-5 倍，中文英文都行
2. **零磁盘 IO** — `Bitmap → MemoryStream → AsRandomAccessStream`，全程内存流，不落地
3. **AOT/JIT 已就绪** — 发布版 DLL 直接 `dotnet DoubaoOCR.dll`，零编译开销

用 Tesseract 的兄弟也别慌，不是什么信仰问题，纯粹是"系统自带不用白不用"。

## 怎么装

前提：Windows 10/11，.NET 9，中文语言包（OCR 引擎需要）。

```powershell
# 1. 装 .NET 9（如果还没有）
winget install Microsoft.DotNet.SDK.9

# 2. 编译
cd ocr_tool\DoubaoOCR
dotnet publish -c Release -r win-x64 --self-contained false

# 3. (可选) 豆包管道的 npm 依赖
npm install
```

## 目录长这样

```
JieTuShiBie/
├── doubao_recognize.js       # 豆包 AI 管道（发图→等回复→智能滚动→OCR）
├── SKILL.md                  # Codex Skill 定义
├── README.md                 # 就你正在看的这个
├── package.json
├── scripts/                  # PowerShell 胶水脚本
│   ├── run_ocr.ps1           #   主入口（支持全部 6 种模式）
│   ├── paste_maximize.ps1    #   粘贴图片到豆包
│   ├── hash_bottom.ps1       #   豆包底部像素哈希
│   ├── capture.ps1           #   窗口截图
│   ├── scroll_down.ps1       #   向下滚动
│   ├── scroll_top.ps1        #   回到顶部
│   ├── scroll.ps1            #   滚动指定距离
│   └── capture_bottom.ps1    #   截取窗口底部
├── ocr_tool/
│   ├── DoubaoOCR/
│   │   ├── Program.cs        # 核心引擎（6 种模式，全功能）
│   │   └── DoubaoOCR.csproj  # .NET 9 项目文件
│   └── DoubaoOCR_standalone.cs  # 极简版（仅文件 OCR，入门参考）
└── screenshots/              # 缓存目录（gitignore 了）
```

## 常见翻车现场

| 症状 | 诊断 | 抢救方案 |
|---|---|---|
| `WIN_NOT_FOUND:xxx` | 窗口标题没匹配上 | 试试部分标题，或用 `--rect` 手动标区域 |
| `NO_OCR_ENGINE` | 系统没装中文 OCR 包 | Windows 设置→语言→添加中文 |
| `FILE_NOT_FOUND` | 路径写错了 | 用绝对路径，别偷懒 |
| 桌面被其他窗口挡住 | `--win` 不隔离 | 换 `--desktop` 自动清场 |
| 识别出来的全是空格 | 太糊 / 字太小 | 放大窗口再截 |
| 豆包管道卡住不动 | 豆包没启动 | 脚本会自动尝试拉起，再不行手动开 |

## 豆包智能管道

`doubao_recognize.js` 是个全自动流水线：

```
截图 → 粘贴到豆包 → 哈希轮询等待回复 → 智能滚动翻页 → 截图保存 → OCR 提取
```

中途每翻两页检测一次哈希值，内容不再变化就自动停——不会无脑滚到底。最后输出干净文本，过滤掉豆包的 UI 控件文字。

```powershell
# 基础用法
node doubao_recognize.js D:\shot.png

# 带项目标签（输出文件会分类编号）
node doubao_recognize.js D:\shot.png bugreport
```

## 开发

```powershell
# 调试 OCR 引擎
cd ocr_tool\DoubaoOCR
dotnet run -- --desktop
dotnet run -- --win "Codex"

# 重新发布
dotnet publish -c Release -r win-x64 --self-contained false
```

## License

WTFPL — 想怎么用怎么用，炸了别找我。

---

*用 `CopyFromScreen` 和 `ShowWindow(SW_MINIMIZE)` 的野蛮组合写成。*
*被最小化的窗口们：对不起。*
