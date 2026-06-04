param([string]$OutPath)

Add-Type -TypeDef @"
using System;using System.Runtime.InteropServices;using System.Drawing;using System.Drawing.Imaging;
public class WCap{
[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);
public struct RECT{public int L,T,R,B;}
public static void Capture(IntPtr hw,string p,int cropBottom){RECT r;GetWindowRect(hw,out r);
int w=r.R-r.L;int fullH=r.B-r.T;
int hh=fullH-cropBottom;
using(var b=new Bitmap(w,hh)){using(var g=Graphics.FromImage(b)){
g.CopyFromScreen(r.L,r.T+cropBottom,0,0,new Size(w,hh));}
b.Save(p,ImageFormat.Png);}}
}
"@ -Ref System.Drawing

$proc = Get-Process -Name Doubao -EA 0 | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
if (-not $proc) { Write-Output "NO_WINDOW"; exit 1 }

# Capture bottom 15% (where "stop generating" button lives)
$rect = New-Object WCap+RECT
[WCap]::GetWindowRect($proc.MainWindowHandle, [ref]$rect)
$fullH = $rect.B - $rect.T
$cropFrom = [int]($fullH * 0.85)
[WCap]::Capture($proc.MainWindowHandle, $OutPath, $cropFrom)
Write-Output "OK"
