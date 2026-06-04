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

class DoubaoOCR {
    [STAThread]
    static async Task<int> Main(string[] args) {
        if (args.Length < 1) { Console.WriteLine("Usage: DoubaoOCR.exe <image_path>"); return 1; }
        string path = args[0];
        if (!File.Exists(path)) { Console.WriteLine("File not found: " + path); return 1; }

        try {
            // Load image
            var file = await StorageFile.GetFileFromPathAsync(path);
            var stream = await file.OpenAsync(FileAccessMode.Read);
            var decoder = await BitmapDecoder.CreateAsync(stream);
            var bitmap = await decoder.GetSoftwareBitmapAsync();

            // OCR
            var engine = OcrEngine.TryCreateFromLanguage(new Language("zh-Hans-CN"));
            if (engine == null) { Console.WriteLine("OCR engine not available"); return 1; }

            var result = await engine.RecognizeAsync(bitmap);
            foreach (var line in result.Lines) {
                Console.WriteLine(line.Text);
            }
            return 0;
        } catch (Exception e) {
            Console.Error.WriteLine("Error: " + e.Message);
            return 1;
        }
    }
}
