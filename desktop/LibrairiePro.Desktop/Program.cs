using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

namespace LibrairiePro.Desktop;

static class Program
{
    private static Mutex? _mutex;

    [DllImport("user32.dll")]
    private static extern bool SetForegroundWindow(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);

    private const int SW_RESTORE = 9;

    [STAThread]
    static void Main(string[] args)
    {
        const string appGuid = "LibrairiePro_Desktop_SingleInstance_Mutex_8B1A5F3C";
        _mutex = new Mutex(true, appGuid, out bool isOnlyInstance);

        if (!isOnlyInstance)
        {
            try
            {
                Process current = Process.GetCurrentProcess();
                foreach (Process process in Process.GetProcessesByName(current.ProcessName))
                {
                    if (process.Id != current.Id && process.MainWindowHandle != IntPtr.Zero)
                    {
                        ShowWindowAsync(process.MainWindowHandle, SW_RESTORE);
                        SetForegroundWindow(process.MainWindowHandle);
                        break;
                    }
                }
            }
            catch { }
            return;
        }

        ApplicationConfiguration.Initialize();

        string? url = null;
        for (int i = 0; i < args.Length; i++)
        {
            if (args[i] == "--url" && i + 1 < args.Length) { url = args[i + 1]; break; }
        }

        if (string.IsNullOrEmpty(url))
            url = ConfigLoader.GetServerUrl() ?? "http://localhost:9090";

        Application.Run(new MainForm(url));
        GC.KeepAlive(_mutex);
    }
}
