param([string]$OutPath)

Add-Type -TypeDef @"
using System;using System.Runtime.InteropServices;using System.Drawing;using System.Drawing.Imaging;
public class WCap{
[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);
public struct RECT{public int L,T,R,B;}
public static void Capture(IntPtr hw,string p){RECT r;GetWindowRect(hw,out r);
int w=r.R-r.L;int hh=r.B-r.T;
using(var b=new Bitmap(w,hh)){using(var g=Graphics.FromImage(b)){
g.CopyFromScreen(r.L,r.T,0,0,new Size(w,hh));}
b.Save(p,ImageFormat.Png);}}
}
"@ -Ref System.Drawing

$proc = Get-Process -Name Doubao -EA 0 | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
if (-not $proc) { Write-Output "NO_WINDOW"; exit 1 }

# Capture WITHOUT bringing to foreground
[WCap]::Capture($proc.MainWindowHandle, $OutPath)
Write-Output "OK"
