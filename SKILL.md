# JieTuShiBie — 截图识别

## 用法

```powershell
dotnet DoubaoOCR.dll <image>                 # OCR 图片文件
dotnet DoubaoOCR.dll --win <title>            # OCR 窗口（快速，不操作其他窗口）
dotnet DoubaoOCR.dll --win <title> --isolate  # OCR 窗口（隔离：最小化其他→截图→恢复）
dotnet DoubaoOCR.dll --desktop                # OCR 桌面（= --isolate 全屏）
dotnet DoubaoOCR.dll --rect <x,y,w,h>         # OCR 屏幕区域
dotnet DoubaoOCR.dll --hash                   # 豆包响应完成检测

# PowerShell 封装
run_ocr.ps1 -WindowName "Codex"
run_ocr.ps1 -WindowName "Codex" -Isolate
run_ocr.ps1 -Desktop
run_ocr.ps1 -Rect "0,0,400,200"
run_ocr.ps1 -ImagePath "shot.png"

# 完整豆包管道
node doubao_recognize.js <image_path> [project_name]
```

## 模式矩阵

| 模式 | 命令 | 耗时 | 说明 |
|------|------|------|------|
| 文件 | `<path>` | 0.5s | OCR 图片文件 |
| 窗口 | `--win X` | 0.7s | 直接截图，不操作窗口 |
| 隔离窗口 | `--win X --isolate` | 1.1s | 最小化其他→截图→恢复 |
| 桌面 | `--desktop` | 1.4s | 隔离 + 全屏截图 |
| 区域 | `--rect x,y,w,h` | 0.4s | 屏幕坐标矩形 |
| 哈希 | `--hash` | 0.4s | 豆包底部像素哈希 |

## 架构

`IsolateAndCapture(keepHwnd, captureScreen)` 是核心泛化方法：
- 保留 `keepHwnd`（或桌面），其余窗口全部最小化
- 截图（全屏或指定窗口）
- 后台异步恢复所有窗口

`--desktop` = `IsolateAndCapture(IntPtr.Zero, true)`
`--win X --isolate` = `IsolateAndCapture(hwnd, false)`

OCR 引擎：Windows.Media.Ocr (zh-Hans-CN)，内存流直送，零临时文件。
