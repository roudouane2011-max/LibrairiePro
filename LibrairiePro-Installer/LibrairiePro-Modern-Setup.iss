; ============================================================
; LibrairiePro - Modern Windows Installer
; Built with Inno Setup 7
; Publisher: EL GOLEA DEV (El Meniaa, Algeria)
; ============================================================

#define MyAppName "LibrairiePro"
#define MyAppVersion "1.0.1"
#define MyAppPublisher "EL GOLEA DEV"
#define MyAppExeName "LibrairiePro.exe"
#define MyAppServiceExe "LibrairieProService.exe"
#define SourceDir "package"

[Setup]
; Keep this AppId unchanged for upgrades of the same application.
AppId={{8B1A5F3C-9E2D-4A7B-B6C1-D4E5F6A7B8C9}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppVerName={#MyAppName} {#MyAppVersion}
AppPublisher={#MyAppPublisher}

DefaultDirName={autopf}\{#MyAppName}
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes

; 64-bit installation under C:\Program Files\LibrairiePro
ArchitecturesInstallIn64BitMode=x64compatible
ArchitecturesAllowed=x64compatible

; Modern-looking wizard
WizardStyle=modern
WizardSizePercent=120,120

; Install for all users under Program Files (requests administrator approval).
PrivilegesRequired=admin

; Installer output
OutputDir=Output
OutputBaseFilename=LibrairiePro-Setup-1.0.1
Compression=lzma2/normal
SolidCompression=yes

Uninstallable=yes
UninstallDisplayIcon={app}\app.ico
CloseApplications=yes
RestartApplications=no

SetupLogging=yes
SetupIconFile=assets\LibrairiePro.ico
ShowLanguageDialog=yes
UsedUserAreasWarning=no

[Languages]
Name: "arabic"; MessagesFile: "compiler:Languages\Arabic.isl"
Name: "french"; MessagesFile: "compiler:Languages\French.isl"

[CustomMessages]
arabic.TypeFull=التثبيت الكامل (الخادم المركزي وتطبيق الواجهة المكتبية) - موصى به
french.TypeFull=Installation complète (Serveur central et Client de bureau) - Recommandé

arabic.TypeClient=محطة نقطة بيع فقط (واجهة سطح المكتب - بدون خادم محلي)
french.TypeClient=Poste Caisse uniquement (Client de bureau - Sans serveur local)

arabic.TypeServer=خادم رئيسي فقط (خدمة النظام الخلفية وقواعد البيانات)
french.TypeServer=Serveur principal uniquement (Service d'arrière-plan et API)

arabic.TypeCustom=تثبيت مخصص (تحديد المكونات والملفات يدوياً)
french.TypeCustom=Installation personnalisée (Sélection manuelle des composants)

arabic.CompDesktop=واجهة LibrairiePro المكتبية — تطبيق سطح المكتب ونقطة البيع (Desktop Client)
french.CompDesktop=Application LibrairiePro — Interface de caisse et de gestion (Client Desktop)

arabic.CompServer=خادم LibrairiePro والخدمة الخلفية — (Spring Boot API + Windows Service)
french.CompServer=Serveur LibrairiePro & Service Windows — (Spring Boot API + Service d'arrière-plan)

arabic.CompJre=بيئة تشغيل Java 21 JRE المحمولة (مضمنة لتشغيل الخادم)
french.CompJre=Environnement d'exécution Java 21 JRE portable (Inclus pour le serveur)

arabic.CompData=مجلدات النظام وسجلات التشغيل والنسخ الاحتياطي (Logs & Backups)
french.CompData=Dossiers système, journaux et sauvegardes (Logs & Backups)

arabic.TaskDesktopIcon=إنشاء اختصار على سطح المكتب
french.TaskDesktopIcon=Créer un raccourci sur le Bureau

arabic.TaskAutoStart=تشغيل البرنامج تلقائياً مع بدء تشغيل الحاسوب (Windows Startup)
french.TaskAutoStart=Lancer le programme automatiquement au démarrage de l'ordinateur (Windows)

arabic.GroupShortcuts=اختصارات النظام الإضافية:
french.GroupShortcuts=Raccourcis supplémentaires :

arabic.GroupStartup=خيارات بدء التشغيل التلقائي:
french.GroupStartup=Options de démarrage automatique :

arabic.LaunchApp=تشغيل {#MyAppName} الآن
french.LaunchApp=Lancer {#MyAppName} maintenant

arabic.ConfiguringService=جاري إعداد وتسجيل خدمة النظام...
french.ConfiguringService=Configuration et enregistrement du service Windows...

arabic.StartingService=جاري تشغيل خدمة LibrairiePro في الخلفية...
french.StartingService=Démarrage du service LibrairiePro en arrière-plan...

[Types]
Name: "full"; Description: "{cm:TypeFull}"; Flags: iscustom
Name: "client"; Description: "{cm:TypeClient}"
Name: "server"; Description: "{cm:TypeServer}"
Name: "custom"; Description: "{cm:TypeCustom}"

[Components]
Name: "desktop"; Description: "{cm:CompDesktop}"; Types: full client custom
Name: "server"; Description: "{cm:CompServer}"; Types: full server custom
Name: "jre"; Description: "{cm:CompJre}"; Types: full server custom
Name: "data"; Description: "{cm:CompData}"; Types: full server client custom

[Tasks]
Name: "desktopicon"; Description: "{cm:TaskDesktopIcon}"; GroupDescription: "{cm:GroupShortcuts}"; Components: desktop
Name: "autostart"; Description: "{cm:TaskAutoStart}"; GroupDescription: "{cm:GroupStartup}"; Components: desktop; Flags: unchecked

[Dirs]
Name: "{app}\logs"; Permissions: users-modify; Components: data
Name: "{app}\backups"; Permissions: users-modify; Components: data

[Files]
; --- Shared Resources ---
Source: "{#SourceDir}\app.ico"; DestDir: "{app}"; Flags: ignoreversion

; --- Desktop Application Binaries & Libraries ---
Source: "{#SourceDir}\LibrairiePro.exe"; DestDir: "{app}"; Components: desktop; Flags: ignoreversion
Source: "{#SourceDir}\LibrairiePro.dll"; DestDir: "{app}"; Components: desktop; Flags: ignoreversion
Source: "{#SourceDir}\LibrairiePro.deps.json"; DestDir: "{app}"; Components: desktop; Flags: ignoreversion
Source: "{#SourceDir}\LibrairiePro.runtimeconfig.json"; DestDir: "{app}"; Components: desktop; Flags: ignoreversion
Source: "{#SourceDir}\Microsoft.Web.WebView2.*"; DestDir: "{app}"; Components: desktop; Flags: ignoreversion
Source: "{#SourceDir}\WebView2Loader.dll"; DestDir: "{app}"; Components: desktop; Flags: ignoreversion
Source: "{#SourceDir}\desktop\*"; DestDir: "{app}\desktop"; Components: desktop; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{#SourceDir}\runtimes\*"; DestDir: "{app}\runtimes"; Components: desktop; Flags: ignoreversion recursesubdirs createallsubdirs

; --- Server & Windows Service Engine ---
Source: "{#SourceDir}\server\*"; DestDir: "{app}\server"; Components: server; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{#SourceDir}\librairiepro-backend.jar"; DestDir: "{app}"; Components: server; Flags: ignoreversion

; --- Embedded Java 21 JRE Runtime ---
Source: "{#SourceDir}\jre\*"; DestDir: "{app}\jre"; Components: jre; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; WorkingDir: "{app}"; IconFilename: "{app}\app.ico"; Components: desktop
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; WorkingDir: "{app}"; IconFilename: "{app}\app.ico"; Components: desktop; Tasks: desktopicon

[Registry]
; Auto-start with Windows startup (Machine-wide Run key)
Root: HKLM; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "{#MyAppName}"; ValueData: """{app}\{#MyAppExeName}"""; Components: desktop; Tasks: autostart; Flags: uninsdeletevalue

[Run]
Filename: "{app}\server\{#MyAppServiceExe}"; Parameters: "install"; StatusMsg: "{cm:ConfiguringService}"; Components: server; Flags: runhidden waituntilterminated
Filename: "{app}\server\{#MyAppServiceExe}"; Parameters: "start"; StatusMsg: "{cm:StartingService}"; Components: server; Flags: runhidden waituntilterminated
Filename: "net.exe"; Parameters: "start LibrairieProBackend"; StatusMsg: "{cm:StartingService}"; Components: server; Flags: runhidden waituntilterminated
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchApp}"; WorkingDir: "{app}"; Components: desktop; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "{app}\server\{#MyAppServiceExe}"; Parameters: "stop"; Flags: runhidden waituntilterminated; RunOnceId: "StopService"
Filename: "{app}\server\{#MyAppServiceExe}"; Parameters: "uninstall"; Flags: runhidden waituntilterminated; RunOnceId: "UninstallService"
Filename: "net.exe"; Parameters: "stop LibrairieProBackend"; Flags: runhidden waituntilterminated; RunOnceId: "StopNetService"

[UninstallDelete]
Type: filesandordirs; Name: "{app}\logs"
Type: filesandordirs; Name: "{app}\desktop"
Type: filesandordirs; Name: "{app}\server"
Type: filesandordirs; Name: "{app}\jre"

[Code]
// Stop existing background service and processes before installation
procedure StopServicesAndProcesses();
var
  ResultCode: Integer;
begin
  Exec('net.exe', 'stop LibrairieProBackend', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('taskkill.exe', '/F /IM LibrairiePro.exe /T', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('taskkill.exe', '/F /IM LibrairieProService.exe /T', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Sleep(1500);
end;

function InitializeSetup(): Boolean;
begin
  StopServicesAndProcesses();
  Result := True;
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  CacheDir: String;
  DupDir: String;
begin
  if CurStep = ssInstall then
  begin
    StopServicesAndProcesses();

    // Clear WebView2 cache so updated frontend files load immediately without browser cache retention
    CacheDir := ExpandConstant('{localappdata}\LibrairiePro\WebView2\EBWebView');
    if DirExists(CacheDir) then
    begin
      DelTree(CacheDir, True, True, True);
    end;
  end;

  if CurStep = ssPostInstall then
  begin
    // Clean up duplicate 32-bit directory if it was created
    DupDir := ExpandConstant('{commonpf32}\{#MyAppName}');
    if DirExists(DupDir) and (Uppercase(ExpandConstant('{app}')) <> Uppercase(DupDir)) then
    begin
      DelTree(DupDir, True, True, True);
      RegDeleteKeyIncludingSubkeys(HKLM, 'Software\Wow6432Node\Microsoft\Windows\CurrentVersion\Uninstall\{B53E6C58-63CB-4B19-8F91-4F5C0A7D2E41}_is1');
    end;
  end;
end;
