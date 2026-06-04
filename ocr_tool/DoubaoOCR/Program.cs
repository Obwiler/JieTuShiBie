using System.Runtime.InteropServices;
using System.Drawing;
using System.Drawing.Imaging;
using System.Text;
using Windows.Graphics.Imaging;
using Windows.Media.Ocr;
using Windows.Storage;
using Windows.Storage.Streams;
using Windows.Globalization;

class Program {
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumWinProc f, IntPtr p);
    [DllImport("user32.dll")] static extern int GetWindowText(IntPtr h, StringBuilder t, int c);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int nCmd);
    [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, uint uCmd);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern IntPtr GetDesktopWindow();
    delegate bool EnumWinProc(IntPtr h, IntPtr p);

    [StructLayout(LayoutKind.Sequential)]
    struct RECT { public int L,T,R,B; }

    const int SW_MINIMIZE = 6, SW_RESTORE = 9;
    const uint GW_OWNER = 4;

    static async Task<int> Main(string[] args) {
        if (args.Length < 1) { Usage(); return 1; }
        if (args[0] == "--hash") return HashMode();

        // --desktop: 最小化全部窗口 → 截图 → 恢复
        if (args[0] == "--desktop")
            return await IsolateAndCapture(IntPtr.Zero, captureScreen: true);

        // --win <标题> [--isolate]
        if (args[0] == "--win" && args.Length >= 2) {
            bool isolate = args.Length >= 3 && args[2] == "--isolate";
            var hwnd = FindWindowByTitle(args[1]);
            if (hwnd == IntPtr.Zero) { Console.Error.WriteLine($"WIN_NOT_FOUND:{args[1]}"); return 1; }
            if (isolate)
                return await IsolateAndCapture(hwnd, captureScreen: false);
            else
                return await CaptureWindowRect(hwnd);
        }

        if (args[0] == "--rect" && args.Length >= 2) return await CaptureRect(args[1]);
        return await OcrFile(args[0]);
    }

    static void Usage() {
        Console.WriteLine("截图识别 使用说明：");
        Console.WriteLine("  DoubaoOCR <图片>                  — 识别图片文件");
        Console.WriteLine("  DoubaoOCR --win <标题>             — 识别指定窗口");
        Console.WriteLine("  DoubaoOCR --win <标题> --isolate   — 隔离模式（最小化其他→截图→恢复）");
        Console.WriteLine("  DoubaoOCR --desktop                — 桌面模式（清场→截图→恢复）");
        Console.WriteLine("  DoubaoOCR --rect <x,y,w,h>         — 识别屏幕区域");
        Console.WriteLine("  DoubaoOCR --hash                   — 豆包响应完成检测");
    }

    // ---- 核心：隔离窗口 → 截图 → 恢复 ----

    static async Task<int> IsolateAndCapture(IntPtr keepHwnd, bool captureScreen) {
        var desktop = GetDesktopWindow();
        var minimized = new List<IntPtr>();

        // 枚举所有可见窗口，最小化除目标以外的
        EnumWindows((h, _) => {
            if (h == desktop) return true;
            if (h == keepHwnd) return true;
            if (!IsWindowVisible(h)) return true;
            if (IsIconic(h)) return true;
            if (GetWindow(h, GW_OWNER) != IntPtr.Zero) return true;
            GetWindowRect(h, out RECT rr);
            if (rr.R - rr.L < 100 || rr.B - rr.T < 100) return true;
            ShowWindow(h, SW_MINIMIZE);
            minimized.Add(h);
            return true;
        }, IntPtr.Zero);

        await Task.Delay(400);

        // 截图：全屏或指定窗口
        Bitmap bmp;
        if (captureScreen) {
            var bounds = System.Windows.Forms.Screen.PrimaryScreen.Bounds;
            bmp = new Bitmap(bounds.Width, bounds.Height);
            using var g = Graphics.FromImage(bmp);
            g.CopyFromScreen(0, 0, 0, 0, bounds.Size);
        } else {
            GetWindowRect(keepHwnd, out RECT r);
            int w = r.R - r.L, h = r.B - r.T;
            bmp = new Bitmap(w, h);
            using var g = Graphics.FromImage(bmp);
            g.CopyFromScreen(r.L, r.T, 0, 0, new Size(w, h));
        }

        // 后台异步恢复所有被最小化的窗口
        _ = Task.Run(() => {
            Thread.Sleep(300);
            foreach (var h in minimized) ShowWindow(h, SW_RESTORE);
        });

        await OcrBitmap(bmp);
        bmp.Dispose();
        return 0;
    }

    // ---- 直接窗口/区域截图（不隔离） ----

    static async Task<int> CaptureWindowRect(IntPtr hwnd) {
        GetWindowRect(hwnd, out RECT r);
        int w = r.R - r.L, h = r.B - r.T;
        using var b = new Bitmap(w, h);
        using var g = Graphics.FromImage(b);
        g.CopyFromScreen(r.L, r.T, 0, 0, new Size(w, h));
        await OcrBitmap(b);
        return 0;
    }

    // 按标题模糊查找窗口（含英文忽略大小写）
    static IntPtr FindWindowByTitle(string search) {
        IntPtr found = IntPtr.Zero;
        EnumWindows((h, _) => {
            if (found != IntPtr.Zero) return true;
            if (!IsWindowVisible(h)) return true;
            var sb = new StringBuilder(512); GetWindowText(h, sb, 512);
            if (sb.ToString().Contains(search, StringComparison.OrdinalIgnoreCase)) {
                GetWindowRect(h, out RECT rr);
                if (rr.R - rr.L >= 200 && rr.B - rr.T >= 100) found = h;
            }
            return true;
        }, IntPtr.Zero);
        return found;
    }

    // ---- 哈希、区域、文件、OCR 引擎 ----

    // 豆包底部区域像素哈希（用于检测回复是否完成）
    static int HashMode() {
        var p = System.Diagnostics.Process.GetProcessesByName("Doubao")
            .FirstOrDefault(x => x.MainWindowHandle != IntPtr.Zero);
        if (p == null) { Console.WriteLine("HASH:NO_WINDOW"); return 1; }
        GetWindowRect(p.MainWindowHandle, out RECT r);
        int w=r.R-r.L, h=r.B-r.T, xo=(int)(w*0.22), yo=h-80, cw=w-xo, ch=80;
        if (cw<=0||ch<=0) { Console.WriteLine("HASH:0"); return 0; }
        using var b=new Bitmap(cw,ch);
        using var g=Graphics.FromImage(b);
        g.CopyFromScreen(r.L+xo,r.T+yo,0,0,new Size(cw,ch));
        long hash=0;
        for (int y=0;y<ch;y+=8) for (int x=0;x<cw;x+=8) {
            var c=b.GetPixel(x,y); hash=hash*31+c.R+c.G+c.B;
        }
        Console.WriteLine($"HASH:{hash}");
        return 0;
    }

    // 屏幕区域识别
    static async Task<int> CaptureRect(string spec) {
        var parts=spec.Split(','); if(parts.Length!=4){Console.Error.WriteLine("RECT_FORMAT:x,y,w,h");return 1;}
        int x=int.Parse(parts[0]),y=int.Parse(parts[1]),w=int.Parse(parts[2]),h=int.Parse(parts[3]);
        if(w<=0||h<=0){Console.Error.WriteLine("RECT_ZERO");return 1;}
        using var b=new Bitmap(w,h);
        using var g=Graphics.FromImage(b);
        g.CopyFromScreen(x,y,0,0,new Size(w,h));
        await OcrBitmap(b); return 0;
    }

    // 文件 OCR
    static async Task<int> OcrFile(string path) {
        if (!File.Exists(path)) { Console.Error.WriteLine("FILE_NOT_FOUND"); return 1; }
        var f=await StorageFile.GetFileFromPathAsync(path);
        using var s=await f.OpenAsync(FileAccessMode.Read);
        await OcrStream(s); return 0;
    }

    // Bitmap → 内存流 → OCR（零磁盘 IO）
    static async Task OcrBitmap(Bitmap bmp) {
        using var ms = new MemoryStream();
        bmp.Save(ms, ImageFormat.Png);
        ms.Position = 0;
        await OcrStream(ms.AsRandomAccessStream());
    }

    // Windows 系统 OCR 引擎（中文）
    static async Task OcrStream(IRandomAccessStream stream) {
        try {
            var d=await BitmapDecoder.CreateAsync(stream);
            var bm=await d.GetSoftwareBitmapAsync();
            var e=OcrEngine.TryCreateFromLanguage(new Language("zh-Hans-CN"));
            if(e==null){Console.Error.WriteLine("NO_OCR_ENGINE");return;}
            var r=await e.RecognizeAsync(bm);
            if(r?.Lines!=null) foreach(var l in r.Lines)
                if(!string.IsNullOrWhiteSpace(l.Text)) Console.WriteLine(l.Text);
        } catch(Exception ex){Console.Error.WriteLine("OCR_ERROR:"+ex.Message);}
    }
}