using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Threading.Tasks;
using Windows.Graphics.Imaging;
using Windows.Media.Ocr;
using Windows.Storage;
using Windows.Storage.Streams;
using Windows.Globalization;

// 极简版 OCR：仅支持图片文件识别，入门参考用。
// 完整功能见 DoubaoOCR/Program.cs（支持窗口/桌面/区域/隔离/哈希六种模式）
class DoubaoOCR {
    [STAThread]
    static async Task<int> Main(string[] args) {
        if (args.Length < 1) { Console.WriteLine("用法: DoubaoOCR.exe <图片路径>"); return 1; }
        string path = args[0];
        if (!File.Exists(path)) { Console.WriteLine("文件不存在: " + path); return 1; }

        try {
            // 加载图片
            var file = await StorageFile.GetFileFromPathAsync(path);
            var stream = await file.OpenAsync(FileAccessMode.Read);
            var decoder = await BitmapDecoder.CreateAsync(stream);
            var bitmap = await decoder.GetSoftwareBitmapAsync();

            // Windows 系统 OCR（简体中文）
            var engine = OcrEngine.TryCreateFromLanguage(new Language("zh-Hans-CN"));
            if (engine == null) { Console.WriteLine("OCR 引擎不可用，请确保系统已安装中文语言包"); return 1; }

            var result = await engine.RecognizeAsync(bitmap);
            foreach (var line in result.Lines) {
                Console.WriteLine(line.Text);
            }
            return 0;
        } catch (Exception e) {
            Console.Error.WriteLine("识别出错: " + e.Message);
            return 1;
        }
    }
}