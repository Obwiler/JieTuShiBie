param([string]$ImagePath, [string]$OutPath)

Add-Type -AssemblyName System.Windows.Forms,System.Drawing

# 把图片加载到剪贴板
$img = [System.Drawing.Image]::FromFile($ImagePath)
[System.Windows.Forms.Clipboard]::SetImage($img)
$img.Dispose()

# Win32 辅助函数（只定义一次）
Add-Type -TypeDef @"
using System;using System.Runtime.InteropServices;
public class WC{
[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);
[DllImport("user32.dll")]public static extern bool ShowWindow(IntPtr h,int c);
[DllImport("user32.dll")]public static extern bool IsIconic(IntPtr h);
[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")]public static extern bool AllowSetForegroundWindow(int dwProcessId);
}
"@

$proc = Get-Process -Name Doubao -EA 0 | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
if (-not $proc) { Write-Output "NO_WINDOW"; exit 1 }
$hwnd = $proc.MainWindowHandle

# 最大化豆包窗口
[WC]::ShowWindow($hwnd, 3)
Start-Sleep -Milliseconds 400

# 记住当前前台窗口
$prevFg = [WC]::GetForegroundWindow()

# 短暂聚焦豆包，只为了粘贴
[WC]::AllowSetForegroundWindow($proc.Id)
[WC]::SetForegroundWindow($hwnd)
Start-Sleep -Milliseconds 200

# 新建对话 + 粘贴 + 发送
[System.Windows.Forms.SendKeys]::SendWait("^k")
Start-Sleep -Milliseconds 500
[System.Windows.Forms.SendKeys]::SendWait("^v")
Start-Sleep -Milliseconds 200
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Write-Output "PASTED"

# 立即恢复之前的前台窗口
Start-Sleep -Milliseconds 300
if ($prevFg -ne [IntPtr]::Zero) {
    [WC]::AllowSetForegroundWindow(-1)
    [WC]::SetForegroundWindow($prevFg)
}
Write-Output "RESTORED"