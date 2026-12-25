using System;
using System.IO;
using System.Text.Json;

namespace LibrairiePro.Desktop;

static class ConfigLoader
{
    public class ClientConfig
    {
        public string? serverUrl { get; set; }
        public string? shopName { get; set; }
    }

    /// <summary>
    /// Resolves the server URL from client-config.json, searched in this order:
    ///   1. Next to the executable (portable install)
    ///   2. %APPDATA%\LibrairiePro\client-config.json (per-user override)
    ///   3. %ProgramFiles%\LibrairiePro\client-config.json (standard install)
    ///   4. Current working directory
    /// Returns null if no config is found; caller should default to localhost:9090.
    /// </summary>
    public static string? GetServerUrl()
    {
        var progFiles = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        var appData = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);

        var paths = new[]
        {
            Path.Combine(AppContext.BaseDirectory, "client-config.json"),
            Path.Combine(appData, "LibrairiePro", "client-config.json"),
            Path.Combine(progFiles, "LibrairiePro", "client-config.json"),
            Path.Combine(Directory.GetCurrentDirectory(), "client-config.json")
        };

        foreach (var p in paths)
        {
            if (!File.Exists(p)) continue;
            try
            {
                var cfg = JsonSerializer.Deserialize<ClientConfig>(File.ReadAllText(p));
                if (!string.IsNullOrEmpty(cfg?.serverUrl))
                    return cfg.serverUrl;
            }
            catch
            {
                // Malformed JSON — try the next location
            }
        }

        return null;
    }
}
