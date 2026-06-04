param([string]$ImagePath, [string]$OutPath)

Add-Type -AssemblyName System.Windows.Forms,System.Drawing

# Load image to clipboard
$img = [System.Drawing.Image]::FromFile($ImagePath)
[System.Windows.Forms.Clipboard]::SetImage($img)
$img.Dispose()

# Win32 helpers (define once, no capture)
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

# Maximize
[WC]::ShowWindow($hwnd, 3)
Start-Sleep -Milliseconds 400

# Remember current foreground window
$prevFg = [WC]::GetForegroundWindow()

# Brief focus for paste only
[WC]::AllowSetForegroundWindow($proc.Id)
[WC]::SetForegroundWindow($hwnd)
Start-Sleep -Milliseconds 200

# New conversation + paste + send
[System.Windows.Forms.SendKeys]::SendWait("^k")
Start-Sleep -Milliseconds 500
[System.Windows.Forms.SendKeys]::SendWait("^v")
Start-Sleep -Milliseconds 200
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Write-Output "PASTED"

# Restore previous foreground window immediately
Start-Sleep -Milliseconds 300
if ($prevFg -ne [IntPtr]::Zero) {
    [WC]::AllowSetForegroundWindow(-1)
    [WC]::SetForegroundWindow($prevFg)
}
Write-Output "RESTORED"
