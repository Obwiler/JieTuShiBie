Add-Type -AssemblyName System.Windows.Forms

$proc = Get-Process -Name Doubao -EA 0 | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
if (-not $proc) { Write-Output "NO_WINDOW"; exit 1 }

Add-Type -TypeDef @"
using System;using System.Runtime.InteropServices;
public class WA{ [DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);}
"@
[WA]::SetForegroundWindow($proc.MainWindowHandle)
Start-Sleep -Milliseconds 200

# Scroll down in the conversation area (PageDown)
[System.Windows.Forms.SendKeys]::SendWait("{PGDN}")
Start-Sleep -Milliseconds 300
[System.Windows.Forms.SendKeys]::SendWait("{PGDN}")
Write-Output "SCROLLED"
