; ============================================================
;  LibrairiePro Installer — Clean & Professional
;  Uses Inno Setup's built-in Windows 11 modern wizard
;  No custom [Code] UI — reliable and beautiful by default
; ============================================================

#define MyAppName "LibrairiePro"
#define MyAppVersion "1.0.1"
#define MyAppPublisher "EL GOLEA DEV"
#define MyAppPhone "00213542562194"
#define MyAppURL "https://elgoleadev.com"
#define MyAppExeName "LibrairiePro.exe"
#define MyAppServiceExe "LibrairieProService.exe"

[Setup]
AppId={{8B1A5F3C-9E2D-4A7B-B6C1-D4E5F6A7B8C9}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppVerName={#MyAppName} {#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportPhone={#MyAppPhone}
DefaultDirName={autopf}\{#MyAppName}
DefaultGroupName={#MyAppName}
AllowNoIcons=yes
OutputDir=..\release
OutputBaseFilename=LibrairiePro-Setup-Full-{#MyAppVersion}
Compression=lzma2/ultra64
SolidCompression=yes
PrivilegesRequired=admin
ArchitecturesInstallIn64BitMode=x64compatible
ArchitecturesAllowed=x64compatible
MinVersion=10.0
SetupIconFile=payload\desktop\app.ico
UninstallDisplayIcon={app}\desktop\app.ico
UninstallDisplayName={#MyAppName} {#MyAppVersion}
DisableProgramGroupPage=yes
DisableWelcomePage=no
DisableDirPage=no
DiskSpanning=no
ExtraDiskSpaceRequired=2147483648
CloseApplications=yes
RestartApplications=no
SetupLogging=yes
UsedUserAreasWarning=no

; ── Windows 11 modern wizard (built-in, no customization) ──
WizardStyle=modern
WizardSizePercent=120

VersionInfoVersion={#MyAppVersion}
VersionInfoCompany={#MyAppPublisher}
VersionInfoDescription=LibrairiePro Setup
VersionInfoCopyright=2026 {#MyAppPublisher}

[Languages]
Name: "arabic"; MessagesFile: "compiler:Languages\Arabic.isl"

[Types]
Name: "full"; Description: "Full installation (recommended)"; Flags: iscustom
Name: "custom"; Description: "Custom installation"

[Components]
Name: "server"; Description: "LibrairiePro Server - Windows Service and database"; Types: full custom; Flags: fixed
Name: "desktop"; Description: "LibrairiePro Desktop - WebView2 client"; Types: full custom; Flags: fixed
Name: "jre"; Description: "Portable Java 21 JRE (embedded)"; Types: full custom; Flags: fixed
Name: "postgres"; Description: "PostgreSQL 18 database server"; Types: full custom
Name: "webview2"; Description: "Microsoft WebView2 Runtime"; Types: full custom

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Shortcuts:"; Flags: checkedonce
Name: "startmenuicon"; Description: "Create a Start Menu shortcut"; GroupDescription: "Shortcuts:"; Flags: checkedonce
Name: "firewall"; Description: "Open port 9090 for network access"; GroupDescription: "Network:"; Flags: checkedonce
Name: "autostart"; Description: "Launch with Windows"; GroupDescription: "Startup:"; Flags: unchecked

[Registry]
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "LibrairiePro"; ValueData: """{app}\desktop\{#MyAppExeName}"""; Tasks: autostart; Flags: uninsdeletevalue

[Files]
Source: "prerequisites\postgresql-18.6-5-windows-x64.exe"; DestDir: "{tmp}"; DestName: "postgresql-18.exe"; Check: ShouldInstallPostgres; Flags: deleteafterinstall
Source: "prerequisites\webview2.exe"; DestDir: "{tmp}"; Check: ShouldInstallWebView2; Flags: deleteafterinstall
Source: "prerequisites\jre21.zip"; DestDir: "{tmp}"; Check: ShouldExtractJre; Flags: deleteafterinstall

Source: "helpers\setup-db.bat"; DestDir: "{tmp}"; Flags: deleteafterinstall
Source: "helpers\extract-java.bat"; DestDir: "{tmp}"; Flags: deleteafterinstall
Source: "helpers\remove-java.bat"; DestDir: "{tmp}"; Flags: deleteafterinstall
Source: "helpers\configure-backend.ps1"; DestDir: "{tmp}"; Flags: deleteafterinstall
Source: "helpers\configure-services.ps1"; DestDir: "{tmp}"; Flags: deleteafterinstall

Source: "payload\server\LibrairieProService.xml.template"; DestDir: "{app}\server"; Flags: ignoreversion
Source: "payload\desktop\*"; DestDir: "{app}\desktop"; Flags: ignoreversion recursesubdirs createallsubdirs; Components: desktop
Source: "payload\server\*"; DestDir: "{app}\server"; Excludes: "LibrairieProService.xml.template"; Flags: ignoreversion recursesubdirs createallsubdirs; Components: server

[Dirs]
Name: "{app}\logs"; Permissions: users-modify
Name: "{app}\backups"; Permissions: users-modify
Name: "{app}\jre"

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\desktop\{#MyAppExeName}"; IconFilename: "{app}\desktop\app.ico"; Tasks: startmenuicon
Name: "{group}\Uninstall {#MyAppName}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\desktop\{#MyAppExeName}"; IconFilename: "{app}\desktop\app.ico"; Tasks: desktopicon

[Run]
Filename: "{tmp}\postgresql-18.exe"; Parameters: "--mode unattended --unattendedmodeui none --superpassword ""{code:GetDbPassword}"" --serverport 5432 --servicename postgresql-x64-18 --disable-components stackbuilder"; StatusMsg: "Installing PostgreSQL 18..."; Check: ShouldInstallPostgres; Flags: runhidden waituntilterminated
Filename: "{tmp}\setup-db.bat"; Parameters: """{code:GetDbPassword}"""; StatusMsg: "Configuring database..."; Flags: runhidden waituntilterminated
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{tmp}\configure-backend.ps1"" -InstallDir ""{app}"" -PostgresPassword ""{code:GetDbPassword}"""; StatusMsg: "Generating security keys..."; Flags: runhidden waituntilterminated
Filename: "{tmp}\webview2.exe"; Parameters: "/silent /install"; StatusMsg: "Installing WebView2..."; Check: ShouldInstallWebView2; Flags: runhidden waituntilterminated
Filename: "{tmp}\extract-java.bat"; Parameters: """{app}"" ""{tmp}"""; StatusMsg: "Extracting Java 21 JRE..."; Check: ShouldExtractJre; Flags: runhidden waituntilterminated
Filename: "{app}\server\{#MyAppServiceExe}"; Parameters: "stop"; StatusMsg: "Stopping previous service..."; Check: IsServiceInstalled; Flags: runhidden waituntilterminated
Filename: "{app}\server\{#MyAppServiceExe}"; Parameters: "install"; StatusMsg: "Registering Windows service..."; Flags: runhidden waituntilterminated
Filename: "{app}\server\{#MyAppServiceExe}"; Parameters: "start"; StatusMsg: "Starting service..."; Flags: runhidden waituntilterminated
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{tmp}\configure-services.ps1"""; StatusMsg: "Configuring services for auto-start..."; Flags: runhidden waituntilterminated
Filename: "netsh"; Parameters: "advfirewall firewall add rule name=""LibrairiePro Server"" dir=in action=allow protocol=TCP localport=9090"; StatusMsg: "Configuring firewall..."; Tasks: firewall; Flags: runhidden waituntilterminated
Filename: "{app}\desktop\{#MyAppExeName}"; Description: "Launch LibrairiePro now"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "{app}\server\{#MyAppServiceExe}"; Parameters: "stop"; Flags: runhidden waituntilterminated; RunOnceId: "StopService"
Filename: "{app}\server\{#MyAppServiceExe}"; Parameters: "uninstall"; Flags: runhidden waituntilterminated; RunOnceId: "RemoveService"
Filename: "netsh"; Parameters: "advfirewall firewall delete rule name=""LibrairiePro Server"""; Flags: runhidden waituntilterminated; RunOnceId: "RemoveFirewall"

[UninstallDelete]
Type: filesandordirs; Name: "{app}\desktop"
Type: filesandordirs; Name: "{app}\server"
Type: filesandordirs; Name: "{app}\jre"
Type: filesandordirs; Name: "{app}\logs"
Type: files; Name: "{app}\server\.env"

[Code]
var
  DbPasswordPage: TInputQueryWizardPage;

function IsPostgresInstalled(): Boolean;
begin
  Result := FileExists('C:\Program Files\PostgreSQL\18\bin\psql.exe') or
            FileExists('C:\Program Files\PostgreSQL\17\bin\psql.exe') or
            FileExists('C:\Program Files\PostgreSQL\16\bin\psql.exe');
end;

function ShouldInstallPostgres(): Boolean;
begin
  Result := (not IsPostgresInstalled) and WizardIsComponentSelected('postgres');
end;

function IsWebView2Installed(): Boolean;
var v: String;
begin
  Result :=
    RegQueryStringValue(HKLM, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', v) or
    RegQueryStringValue(HKLM, 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', v) or
    RegQueryStringValue(HKCU, 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', v);
end;

function ShouldInstallWebView2(): Boolean;
begin
  Result := (not IsWebView2Installed) and WizardIsComponentSelected('webview2');
end;

function ShouldExtractJre(): Boolean;
begin
  Result := not FileExists(ExpandConstant('{app}\jre\bin\java.exe'));
end;

function IsServiceInstalled(): Boolean;
begin
  Result := FileExists(ExpandConstant('{app}\server\LibrairieProService.exe'));
end;

function GetDbPassword(Param: String): String;
begin
  Result := DbPasswordPage.Values[0];
end;

procedure InitializeWizard;
begin
  DbPasswordPage := CreateInputQueryPage(wpSelectTasks,
    'PostgreSQL Database Password',
    'Set the postgres administrator password',
    'Enter the password for the PostgreSQL "postgres" superuser.' + #13#10 +
    'If PostgreSQL is already installed, enter its current password.' + #13#10#13#10 +
    'Keep this password in a safe place.');
  DbPasswordPage.Add('Password:', True);
  DbPasswordPage.Values[0] := 'postgres';
end;

function NextButtonClick(CurPageID: Integer): Boolean;
begin
  Result := True;
  if CurPageID = DbPasswordPage.ID then
  begin
    if Trim(DbPasswordPage.Values[0]) = '' then
    begin
      MsgBox('Please enter a password to continue.', mbError, MB_OK);
      Result := False;
    end;
  end;
end;
