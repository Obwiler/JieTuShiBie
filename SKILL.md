# JieTuShiBie — 截图识别

## 用法

### OCR 引擎（6 模式）

```powershell
dotnet DoubaoOCR.dll <image>                 # OCR 图片文件
dotnet DoubaoOCR.dll --win <title>            # OCR 窗口（快速模式）
dotnet DoubaoOCR.dll --win <title> --isolate  # OCR 窗口（隔离：最小化其他→截图→恢复）
dotnet DoubaoOCR.dll --desktop                # OCR 桌面（全屏清场→截图→恢复）
dotnet DoubaoOCR.dll --rect <x,y,w,h>         # OCR 屏幕区域
dotnet DoubaoOCR.dll --hash                   # 豆包响应完成检测

# PowerShell 封装
.\scripts\run_ocr.ps1 -WindowName "Codex"
.\scripts\run_ocr.ps1 -WindowName "Codex" -Isolate
.\scripts\run_ocr.ps1 -Desktop
.\scripts\run_ocr.ps1 -Rect "0,0,400,200"
.\scripts\run_ocr.ps1 -ImagePath "shot.png"
```

### 豆包 AI 管道

```powershell
node doubao_recognize.js <image_path> [project_name]
```

流水线：粘贴→哈希轮询→智能滚动（自适应页数+中途哈希检测）→截图→OCR→噪声过滤。

### 辅助脚本

```powershell
.\scripts\capture.ps1 <out_path>             # 截豆包窗口
.\scripts\paste_maximize.ps1 <img> <out>     # 粘贴图片到豆包
.\scripts\hash_bottom.ps1                     # 豆包底部像素哈希
.\scripts\scroll_down.ps1                     # 向下滚动
.\scripts\scroll_top.ps1                      # 回到顶部
.\scripts\capture_bottom.ps1 <out>            # 截窗口底部
```

## 编译与测试

```powershell
cd ocr_tool\DoubaoOCR
dotnet publish -c Release -r win-x64 --self-contained false
```

## 架构

`IsolateAndCapture(keepHwnd, captureScreen)` 是核心泛化方法：
- 保留目标窗口（或桌面），其余可见窗口全部最小化
- 截图（全屏或指定窗口）
- 后台异步恢复所有窗口

OCR 引擎：Windows.Media.Ocr (zh-Hans-CN)，全程内存流，零临时文件。
