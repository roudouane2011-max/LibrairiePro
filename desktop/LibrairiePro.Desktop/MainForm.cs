using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Reflection;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace LibrairiePro.Desktop;

public class ModernProgressBar : Control
{
    private int _value = 0;

    public int Value
    {
        get => _value;
        set
        {
            int clamped = Math.Clamp(value, 0, 100);
            if (_value != clamped)
            {
                _value = clamped;
                Invalidate();
            }
        }
    }

    public Color TrackColor { get; set; } = Color.FromArgb(30, 41, 59); // slate-800
    public Color ProgressColorStart { get; set; } = Color.FromArgb(14, 165, 233); // sky-500
    public Color ProgressColorEnd { get; set; } = Color.FromArgb(56, 189, 248); // sky-400
    public int CornerRadius { get; set; } = 4;

    public ModernProgressBar()
    {
        SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true);
        Height = 8;
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        base.OnPaint(e);
        var g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;

        var rect = ClientRectangle;
        if (rect.Width <= 0 || rect.Height <= 0) return;

        // Background track
        using (var bgBrush = new SolidBrush(TrackColor))
        using (var bgPath = GetRoundedRect(rect, CornerRadius))
        {
            g.FillPath(bgBrush, bgPath);
        }

        // Progress fill
        if (_value > 0)
        {
            int fillWidth = Math.Max(CornerRadius * 2, (int)(rect.Width * (_value / 100.0)));
            fillWidth = Math.Min(rect.Width, fillWidth);
            var fillRect = new Rectangle(0, 0, fillWidth, rect.Height);

            using var gradBrush = new LinearGradientBrush(
                fillRect, ProgressColorStart, ProgressColorEnd, LinearGradientMode.Horizontal);
            using var fillPath = GetRoundedRect(fillRect, CornerRadius);
            g.FillPath(gradBrush, fillPath);
        }
    }

    private static GraphicsPath GetRoundedRect(Rectangle r, int radius)
    {
        var path = new GraphicsPath();
        int d = radius * 2;
        if (r.Width < d || r.Height < d)
        {
            path.AddRectangle(r);
            return path;
        }
        path.AddArc(r.X, r.Y, d, d, 180, 90);
        path.AddArc(r.Right - d, r.Y, d, d, 270, 90);
        path.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
        path.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
        path.CloseFigure();
        return path;
    }
}

public class MainForm : Form
{
    private readonly WebView2 _webView;
    private readonly string _startUrl;
    private readonly string _appDataPath;

    private readonly Panel _splashPanel;
    private readonly ModernProgressBar _progressBar;
    private readonly Label _percentageLabel;
    private readonly Label _statusLabel;
    private readonly Label _errorLabel;
    private readonly Button _retryButton;

    // Progress animation state
    private int _currentDisplayProgress = 0;
    private int _targetProgress = 0;
    private readonly object _progressLock = new object();
    private System.Windows.Forms.Timer? _animTimer;

    /// <summary>
    /// Tracks a backend process that WE started ourselves.
    /// If non-null on FormClosing, it gets killed so we don't leave orphan Java processes.
    /// The installed Windows service is NOT tracked here — we never start or stop it directly.
    /// </summary>
    private Process? _launchedBackendProcess;

    public MainForm(string url)
    {
        // Force IPv4 — fixes IPv6/localhost issues on some Windows configs
        _startUrl = url.Replace("localhost", "127.0.0.1");

        _appDataPath = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "LibrairiePro", "WebView2");

        Text = "LibrairiePro";
        Width = 1400;
        Height = 900;
        MinimumSize = new Size(1024, 700);
        StartPosition = FormStartPosition.CenterScreen;
        WindowState = FormWindowState.Maximized;
        BackColor = Color.FromArgb(15, 23, 42); // slate-900

        try
        {
            var ico = Path.Combine(AppContext.BaseDirectory, "app.ico");
            if (File.Exists(ico)) Icon = new Icon(ico);
        }
        catch { }

        // ─── Splash Screen Layout ───
        _splashPanel = new Panel
        {
            Dock = DockStyle.Fill,
            BackColor = Color.FromArgb(15, 23, 42)
        };

        var centerContainer = new Panel
        {
            Size = new Size(480, 530),
            BackColor = Color.Transparent
        };

        // 1. Developer Logo (EL GOLEA DEV)
        var devLogoBox = new PictureBox
        {
            Size = new Size(88, 88),
            Location = new Point((centerContainer.Width - 88) / 2, 4),
            SizeMode = PictureBoxSizeMode.Zoom,
            BackColor = Color.Transparent,
            Image = LoadLogo("elgolea-dev-logo.png")
        };

        var devTitleLabel = new Label
        {
            Location = new Point(0, 96),
            Size = new Size(centerContainer.Width, 20),
            Text = "EL GOLEA DEV",
            Font = new Font("Segoe UI", 10f, FontStyle.Bold),
            ForeColor = Color.FromArgb(226, 232, 240), // slate-200
            TextAlign = ContentAlignment.MiddleCenter
        };

        var devSubLabel = new Label
        {
            Location = new Point(0, 116),
            Size = new Size(centerContainer.Width, 16),
            Text = "تطوير الحلول البرمجية والأنظمة الذكية",
            Font = new Font("Segoe UI", 8.5f, FontStyle.Regular),
            ForeColor = Color.FromArgb(148, 163, 184), // slate-400
            TextAlign = ContentAlignment.MiddleCenter
        };

        // Subtle divider between developer and bookstore logos
        var divider = new Panel
        {
            Location = new Point((centerContainer.Width - 220) / 2, 138),
            Size = new Size(220, 1),
            BackColor = Color.FromArgb(51, 65, 85) // slate-700
        };

        // 2. Bookstore Logo (مكتبة جبريط / LibrairiePro)
        var storeLogoBox = new PictureBox
        {
            Size = new Size(96, 96),
            Location = new Point((centerContainer.Width - 96) / 2, 148),
            SizeMode = PictureBoxSizeMode.Zoom,
            BackColor = Color.Transparent,
            Image = LoadLogo("librairiepro_book_logo_transparent.png") ?? LoadLogo("logo-transparent.png")
        };

        var storeTitleLabel = new Label
        {
            Location = new Point(0, 248),
            Size = new Size(centerContainer.Width, 34),
            Text = "مكتبة جبريط",
            Font = new Font("Segoe UI", 17f, FontStyle.Bold),
            ForeColor = Color.FromArgb(255, 255, 255),
            TextAlign = ContentAlignment.MiddleCenter
        };

        var storeSubLabel = new Label
        {
            Location = new Point(0, 282),
            Size = new Size(centerContainer.Width, 22),
            Text = "LibrairiePro — نظام إدارة المكتبات ونقاط البيع",
            Font = new Font("Segoe UI", 10f, FontStyle.Regular),
            ForeColor = Color.FromArgb(56, 189, 248), // sky-400
            TextAlign = ContentAlignment.MiddleCenter
        };

        // 3. Status Message
        _statusLabel = new Label
        {
            Location = new Point(0, 318),
            Size = new Size(centerContainer.Width, 22),
            Text = "جاري تهيئة النظام والاتصال...",
            Font = new Font("Segoe UI", 9.5f, FontStyle.Regular),
            ForeColor = Color.FromArgb(148, 163, 184),
            TextAlign = ContentAlignment.MiddleCenter
        };

        // 4. Percentage Display
        _percentageLabel = new Label
        {
            Location = new Point(0, 342),
            Size = new Size(centerContainer.Width, 34),
            Text = "0%",
            Font = new Font("Segoe UI", 16f, FontStyle.Bold),
            ForeColor = Color.FromArgb(241, 245, 249),
            TextAlign = ContentAlignment.MiddleCenter
        };

        // 5. Modern Smooth Progress Bar
        _progressBar = new ModernProgressBar
        {
            Location = new Point(45, 382),
            Size = new Size(390, 8),
            Value = 0
        };

        // 6. Error & Retry Controls (hidden by default)
        _errorLabel = new Label
        {
            Location = new Point(20, 314),
            Size = new Size(440, 95),
            Text = "",
            Font = new Font("Segoe UI", 9.5f, FontStyle.Regular),
            ForeColor = Color.FromArgb(248, 113, 113),
            TextAlign = ContentAlignment.MiddleCenter,
            Visible = false
        };

        _retryButton = new Button
        {
            Text = "إعادة المحاولة 🔄",
            Font = new Font("Segoe UI", 10, FontStyle.Bold),
            ForeColor = Color.White,
            BackColor = Color.FromArgb(37, 99, 235),
            FlatStyle = FlatStyle.Flat,
            Size = new Size(170, 42),
            Location = new Point((centerContainer.Width - 170) / 2, 420),
            Visible = false,
            Cursor = Cursors.Hand
        };
        _retryButton.FlatAppearance.BorderSize = 0;
        _retryButton.Click += async (s, e) =>
        {
            ResetProgressForRetry();
            await StartConnectionLoopAsync();
        };

        centerContainer.Controls.Add(devLogoBox);
        centerContainer.Controls.Add(devTitleLabel);
        centerContainer.Controls.Add(devSubLabel);
        centerContainer.Controls.Add(divider);
        centerContainer.Controls.Add(storeLogoBox);
        centerContainer.Controls.Add(storeTitleLabel);
        centerContainer.Controls.Add(storeSubLabel);
        centerContainer.Controls.Add(_statusLabel);
        centerContainer.Controls.Add(_percentageLabel);
        centerContainer.Controls.Add(_progressBar);
        centerContainer.Controls.Add(_errorLabel);
        centerContainer.Controls.Add(_retryButton);

        _splashPanel.Resize += (s, e) =>
        {
            centerContainer.Location = new Point(
                Math.Max(0, (_splashPanel.ClientSize.Width - centerContainer.Width) / 2),
                Math.Max(0, (_splashPanel.ClientSize.Height - centerContainer.Height) / 2)
            );
        };

        _splashPanel.Controls.Add(centerContainer);

        _webView = new WebView2
        {
            Dock = DockStyle.Fill,
            Visible = false
        };

        Controls.Add(_splashPanel);
        Controls.Add(_webView);

        SetupProgressAnimation();

        Load += async (s, e) => await InitializeAsync();
        FormClosing += OnFormClosing;
    }

    public static Image? LoadLogo(string filename)
    {
        // 1. Try embedded resource
        try
        {
            var asm = Assembly.GetExecutingAssembly();
            var resourceName = asm.GetManifestResourceNames()
                .FirstOrDefault(n => n.EndsWith(filename, StringComparison.OrdinalIgnoreCase));
            if (resourceName != null)
            {
                using var stream = asm.GetManifestResourceStream(resourceName);
                if (stream != null)
                {
                    using var mem = new MemoryStream();
                    stream.CopyTo(mem);
                    mem.Position = 0;
                    return Image.FromStream(mem);
                }
            }
        }
        catch { }

        // 2. Try application base directory / assets
        try
        {
            string p1 = Path.Combine(AppContext.BaseDirectory, "assets", filename);
            if (File.Exists(p1)) return Image.FromFile(p1);

            string p2 = Path.Combine(AppContext.BaseDirectory, filename);
            if (File.Exists(p2)) return Image.FromFile(p2);
        }
        catch { }

        // 3. Try standard installation path
        try
        {
            string progFiles = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string p3 = Path.Combine(progFiles, "LibrairiePro", "desktop", "assets", filename);
            if (File.Exists(p3)) return Image.FromFile(p3);
        }
        catch { }

        // 4. Try development source assets path
        try
        {
            string devPath = Path.Combine("D:\\App\\DevAdminPanel\\LibrairiePro\\backend\\src\\main\\resources\\static\\assets\\img", filename);
            if (File.Exists(devPath)) return Image.FromFile(devPath);
        }
        catch { }

        return null;
    }

    private void SetupProgressAnimation()
    {
        _animTimer = new System.Windows.Forms.Timer { Interval = 16 }; // ~60 FPS
        _animTimer.Tick += (s, e) =>
        {
            if (_currentDisplayProgress < _targetProgress)
            {
                int diff = _targetProgress - _currentDisplayProgress;
                int step = Math.Max(1, (int)Math.Ceiling(diff / 5.0));
                _currentDisplayProgress = Math.Min(_targetProgress, _currentDisplayProgress + step);
                _progressBar.Value = _currentDisplayProgress;
                _percentageLabel.Text = $"{_currentDisplayProgress}%";
            }
        };
        _animTimer.Start();
    }

    private void SetProgress(int percent, string? status = null)
    {
        if (InvokeRequired)
        {
            try { BeginInvoke(() => SetProgress(percent, status)); } catch { }
            return;
        }

        int clamped = Math.Clamp(percent, 0, 100);

        lock (_progressLock)
        {
            // STRICT MONOTONIC: progress never decreases during loading
            if (clamped <= _targetProgress)
            {
                if (!string.IsNullOrEmpty(status))
                    _statusLabel.Text = status;
                return;
            }
            _targetProgress = clamped;
        }

        if (!string.IsNullOrEmpty(status))
        {
            _statusLabel.Text = status;
        }
    }

    private void ResetProgressForRetry()
    {
        lock (_progressLock)
        {
            _currentDisplayProgress = 0;
            _targetProgress = 0;
        }
        _progressBar.Value = 0;
        _percentageLabel.Text = "0%";
    }

    private async Task WaitForVisualProgressAsync(int minProgress, int timeoutMs = 2500)
    {
        var sw = Stopwatch.StartNew();
        while (_currentDisplayProgress < minProgress && sw.ElapsedMilliseconds < timeoutMs)
        {
            await Task.Delay(20);
        }
    }

    // ─────────────────────────────────────────────────────────────
    //  CLEANUP: kill any backend process we started ourselves
    // ─────────────────────────────────────────────────────────────
    private void OnFormClosing(object? sender, FormClosingEventArgs e)
    {
        try
        {
            _animTimer?.Stop();
            _animTimer?.Dispose();

            if (_launchedBackendProcess != null && !_launchedBackendProcess.HasExited)
            {
                _launchedBackendProcess.Kill(entireProcessTree: true);
                _launchedBackendProcess.WaitForExit(3000);
            }
        }
        catch { /* ignore — best-effort cleanup */ }
    }

    private async Task InitializeAsync()
    {
        try
        {
            SetProgress(15, "جاري تهيئة محرك العرض...");

            var options = new CoreWebView2EnvironmentOptions
            {
                AdditionalBrowserArguments = "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --no-proxy-server"
            };

            var env = await CoreWebView2Environment.CreateAsync(
                browserExecutableFolder: null,
                userDataFolder: _appDataPath,
                options: options);

            SetProgress(30, "جاري إعداد بيئة التشغيل...");
            await _webView.EnsureCoreWebView2Async(env);
            SetProgress(45, "جاري التحقق من خدمات النظام...");

            var st = _webView.CoreWebView2.Settings;
            st.AreDefaultContextMenusEnabled = false;
            st.IsStatusBarEnabled = false;
            st.IsZoomControlEnabled = true;
            st.AreHostObjectsAllowed = false;
            st.IsWebMessageEnabled = false;

#if DEBUG
            st.AreDevToolsEnabled = true;
#else
            st.AreDevToolsEnabled = false;
#endif

            // Handle new window requests safely
            _webView.CoreWebView2.NewWindowRequested += (s, args) =>
            {
                if (string.IsNullOrWhiteSpace(args.Uri) ||
                    args.Uri.StartsWith("about:blank", StringComparison.OrdinalIgnoreCase))
                {
                    return;
                }

                if ((args.Uri.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
                     args.Uri.StartsWith("https://", StringComparison.OrdinalIgnoreCase)) &&
                    !args.Uri.Contains("127.0.0.1") && !args.Uri.Contains("localhost"))
                {
                    args.Handled = true;
                    try
                    {
                        Process.Start(new ProcessStartInfo
                        {
                            FileName = args.Uri,
                            UseShellExecute = true
                        });
                    }
                    catch { }
                    return;
                }

                args.Handled = true;
                _webView.CoreWebView2.Navigate(args.Uri);
            };

            _webView.CoreWebView2.NavigationCompleted += (s, args) =>
            {
                if (!args.IsSuccess)
                {
                    MessageBox.Show(
                        "Navigation failed:\n\n" +
                        "Error: " + args.WebErrorStatus + "\n" +
                        "URL: " + _startUrl,
                        "LibrairiePro - Connection Error",
                        MessageBoxButtons.OK, MessageBoxIcon.Warning);
                }
            };

            _webView.CoreWebView2.DocumentTitleChanged += (s, args) =>
            {
                Text = _webView.CoreWebView2.DocumentTitle + " | LibrairiePro";
            };

            await StartConnectionLoopAsync();
        }
        catch (Exception)
        {
            // Graceful fallback if WebView2 runtime is missing
            _progressBar.Visible = false;
            _percentageLabel.Visible = false;
            _statusLabel.Visible = false;
            _errorLabel.Text = "بيئة WebView2 غير متوفرة أو يحتاج النظام إلى تحديث.\n" +
                               "جاري تشغيل محرك النظام المحلي وفتح LibrairiePro في المتصفح...";
            _errorLabel.ForeColor = Color.FromArgb(251, 191, 36);
            _errorLabel.Visible = true;

            _ = Task.Run(async () =>
            {
                bool isReady = await WaitForServerReadyAsync();
                try
                {
                    Invoke((Action)(() =>
                    {
                        if (isReady)
                        {
                            try
                            {
                                Process.Start(new ProcessStartInfo(_startUrl) { UseShellExecute = true });
                            }
                            catch { }

                            _errorLabel.Text = $"تم تشغيل محرك LibrairiePro بنجاح!\nالرابط المحلي: {_startUrl}";
                            _errorLabel.ForeColor = Color.FromArgb(74, 222, 128);
                            _retryButton.Text = "فتح في المتصفح 🌐";
                            _retryButton.Visible = true;
                            _retryButton.Click += (s, e) =>
                            {
                                try { Process.Start(new ProcessStartInfo(_startUrl) { UseShellExecute = true }); } catch { }
                            };
                        }
                        else
                        {
                            _errorLabel.ForeColor = Color.FromArgb(248, 113, 113);
                            _errorLabel.Text = "تعذر الاتصال بمحرك النظام المحلي على المنفذ 9090.\n" +
                                               "يرجى التأكد من تشغيل البرنامج كمسؤول.";
                            _retryButton.Visible = true;
                        }
                    }));
                }
                catch { }
            });
        }
    }

    // ─────────────────────────────────────────────────────────────
    //  Start the Windows service (best-effort, requires admin)
    // ─────────────────────────────────────────────────────────────
    private static void TryStartWindowsService()
    {
        try
        {
            var psi = new ProcessStartInfo("net", "start LibrairieProBackend")
            {
                CreateNoWindow = true,
                UseShellExecute = false,
                WindowStyle = ProcessWindowStyle.Hidden
            };
            using var p = Process.Start(psi);
            p?.WaitForExit(3000);
        }
        catch { }
    }

    // ─────────────────────────────────────────────────────────────
    //  DEV-ONLY fallback: launch the backend JAR directly.
    // ─────────────────────────────────────────────────────────────
    private void TryLaunchLocalJar()
    {
        try
        {
            if (_launchedBackendProcess != null && !_launchedBackendProcess.HasExited)
                return;

            string baseDir = AppContext.BaseDirectory;
            string progFiles = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);

            string[] possibleJavas =
            {
                Path.Combine(baseDir, "..", "jre", "bin", "java.exe"),
                Path.Combine(progFiles, "LibrairiePro", "jre", "bin", "java.exe")
            };

            string[] possibleJars =
            {
                Path.Combine(baseDir, "..", "server", "librairiepro-backend.jar"),
                Path.Combine(progFiles, "LibrairiePro", "server", "librairiepro-backend.jar")
            };

            string? javaExe = null;
            foreach (var j in possibleJavas)
                if (File.Exists(j)) { javaExe = j; break; }

            string? jarFile = null;
            foreach (var j in possibleJars)
                if (File.Exists(j)) { jarFile = j; break; }

            if (javaExe == null || jarFile == null) return;

            string workDir = Path.GetDirectoryName(jarFile) ?? baseDir;
            var psi = new ProcessStartInfo(javaExe, $"-Xmx512m -jar \"{jarFile}\"")
            {
                WorkingDirectory = workDir,
                CreateNoWindow = true,
                UseShellExecute = false,
                WindowStyle = ProcessWindowStyle.Hidden
            };

            // Only pass the port; everything else comes from .env / WinSW XML.
            psi.EnvironmentVariables["BACKEND_PORT"] = "9090";

            _launchedBackendProcess = Process.Start(psi);
        }
        catch { }
    }

    private async Task<bool> WaitForServerReadyAsync()
    {
        using var client = new HttpClient { Timeout = TimeSpan.FromSeconds(2) };
        Uri baseUri = new Uri(_startUrl);
        string healthUrl = $"{baseUri.Scheme}://{baseUri.Authority}/api/health";

        // Quick probe: is the service already up?
        try
        {
            var initialResp = await client.GetAsync(healthUrl);
            if (initialResp.IsSuccessStatusCode)
            {
                SetProgress(100, "تم الاتصال بنجاح! جاري فتح البرنامج...");
                await WaitForVisualProgressAsync(100);
                return true;
            }
        }
        catch { }

        // Try to start the service or fall back to launching the JAR
        TryStartWindowsService();
        TryLaunchLocalJar();

        const int maxAttempts = 35;
        for (int i = 1; i <= maxAttempts; i++)
        {
            // Monotonically climbs from 50% up to 95%
            int p = 50 + (int)((i / (double)maxAttempts) * 45);
            SetProgress(p, $"جاري تشغيل محرك LibrairiePro... ({i}/{maxAttempts})");

            try
            {
                var resp = await client.GetAsync(healthUrl);
                if (resp.IsSuccessStatusCode)
                {
                    SetProgress(100, "تم الاتصال بنجاح! جاري فتح البرنامج...");
                    await WaitForVisualProgressAsync(100);
                    return true;
                }
            }
            catch { }

            if (i == 8 || i == 18)
            {
                TryStartWindowsService();
                TryLaunchLocalJar();
            }

            await Task.Delay(1200);
        }
        return false;
    }

    private async Task StartConnectionLoopAsync()
    {
        _retryButton.Visible = false;
        _errorLabel.Visible = false;
        _progressBar.Visible = true;
        _percentageLabel.Visible = true;
        _statusLabel.Visible = true;

        SetProgress(50, "جاري فحص الاتصال بالخادم...");

        bool isReady = await WaitForServerReadyAsync();
        if (isReady)
        {
            SetProgress(100, "اكتمل التحميل بنجاح!");
            await WaitForVisualProgressAsync(100);
            await Task.Delay(300);

            _splashPanel.Visible = false;
            _webView.Visible = true;
            _webView.BringToFront();
            _webView.CoreWebView2.Navigate(_startUrl);
        }
        else
        {
            _progressBar.Visible = false;
            _percentageLabel.Visible = false;
            _statusLabel.Visible = false;
            _errorLabel.Text = "تعذر الاتصال بمحرك النظام المحلي على المنفذ 9090.\n" +
                               "(البرنامج يعمل محلياً دون إنترنت ولكن محرك قاعدة البيانات متوقف)\n" +
                               "يرجى تشغيل البرنامج كمسؤول أو التحقق من خدمة النظام.";
            _errorLabel.Visible = true;
            _retryButton.Visible = true;
        }
    }

    protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
    {
        if (keyData == Keys.F5)
        {
            _webView.CoreWebView2?.Reload();
            return true;
        }
        if (keyData == Keys.F11)
        {
            if (WindowState == FormWindowState.Maximized)
            {
                WindowState = FormWindowState.Normal;
                FormBorderStyle = FormBorderStyle.Sizable;
            }
            else
            {
                FormBorderStyle = FormBorderStyle.None;
                WindowState = FormWindowState.Maximized;
            }
            return true;
        }
#if DEBUG
        if (keyData == Keys.F12)
        {
            _webView.CoreWebView2?.OpenDevToolsWindow();
            return true;
        }
#endif
        return base.ProcessCmdKey(ref msg, keyData);
    }
}
