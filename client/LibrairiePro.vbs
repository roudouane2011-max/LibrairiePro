' LibrairiePro - Hidden client launcher
' Runs LibrairiePro-Client.bat without showing the console window
Set WshShell = CreateObject("WScript.Shell")
scriptDir = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
WshShell.CurrentDirectory = scriptDir
WshShell.Run """" & scriptDir & "\LibrairiePro-Client.bat""", 0, False
