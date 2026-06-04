using System;
using System.Runtime.InteropServices;
using System.Text;
using System.Collections.Generic;

public class AllWindows {
    [DllImport("user32.dll")]
    public static extern bool EnumWindows(EnumWinProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll")]
    public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
    [DllImport("user32.dll")]
    public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")]
    public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
    
    public struct RECT { public int Left, Top, Right, Bottom; }
    public delegate bool EnumWinProc(IntPtr hWnd, IntPtr lParam);
    
    public static List<string> GetBigWindows() {
        var results = new List<string>();
        EnumWindows((hwnd, lParam) => {
            if (!IsWindowVisible(hwnd)) return true;
            RECT rect;
            GetWindowRect(hwnd, out rect);
            int w = rect.Right - rect.Left;
            int h = rect.Bottom - rect.Top;
            if (w < 300 || h < 300) return true;
            uint procId;
            GetWindowThreadProcessId(hwnd, out procId);
            StringBuilder sb = new StringBuilder(512);
            GetWindowText(hwnd, sb, 512);
            string title = sb.ToString();
            if (string.IsNullOrEmpty(title)) return true;
            results.Add(string.Format("hwnd={0} pid={1} title=[{2}] size={3}x{4}", hwnd, procId, title, w, h));
            return true;
        }, IntPtr.Zero);
        return results;
    }
    
    public static void Main() {
        foreach (var w in GetBigWindows()) Console.WriteLine(w);
    }
}
