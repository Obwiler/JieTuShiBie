param([string]$ImagePath, [string]$OutPath)

Add-Type -AssemblyName System.Windows.Forms,System.Drawing

# Load image to clipboard
$img = [System.Drawing.Image]::FromFile($ImagePath)
[System.Windows.Forms.Clipboard]::SetImage($img)
$img.Dispose()

# Win32 helpers
Add-Type -TypeDef @"
using System;using System.Runtime.InteropServices;using System.Drawing;using System.Drawing.Imaging;
public class WC{
[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);
[DllImport("user32.dll")]public static extern bool ShowWindow(IntPtr h,int c);
[DllImport("user32.dll")]public static extern bool IsIconic(IntPtr h);
[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);
public struct RECT{public int L,T,R,B;}
public static void Capture(IntPtr hw,string p){RECT r;GetWindowRect(hw,out r);
int w=r.R-r.L;int hh=r.B-r.T;
using(var b=new Bitmap(w,hh)){using(var g=Graphics.FromImage(b)){
g.CopyFromScreen(r.L,r.T,0,0,new Size(w,hh));}
b.Save(p,ImageFormat.Png);}}
}
"@ -Ref System.Drawing

# Find doubao window
$proc = Get-Process -Name Doubao -EA 0 | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
if (-not $proc) { Write-Output "NO_WINDOW"; exit 1 }
$hwnd = $proc.MainWindowHandle

# Activate window
if ([WC]::IsIconic($hwnd)) { [WC]::ShowWindow($hwnd, 9) }
Start-Sleep -Milliseconds 100
[WC]::SetForegroundWindow($hwnd)
Start-Sleep -Milliseconds 300

# Step 1: Open new conversation (Ctrl+K)
[System.Windows.Forms.SendKeys]::SendWait("^k")
Start-Sleep -Milliseconds 500

# Step 2: Paste image
[System.Windows.Forms.SendKeys]::SendWait("^v")
Start-Sleep -Milliseconds 200

# Step 3: Send
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Write-Output "PASTED"

# Step 4: Wait for response (15 seconds)
for ($i = 0; $i -lt 15; $i++) { Start-Sleep 1 }

# Step 5: Capture screenshot
[WC]::Capture($hwnd, $OutPath)
Write-Output "CAPTURED:$OutPath"
