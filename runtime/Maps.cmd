@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
where.exe /Q pwsh.exe
if errorlevel 1 goto desktop
pwsh.exe -NoLogo -NoProfile -STA -File "%~dp0Maps.ps1"
goto result
:desktop
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -STA -File "%~dp0Maps.ps1"
:result
set "RESULT=%ERRORLEVEL%"
popd
if "%RESULT%"=="0" exit /b 0
echo The map picker needs a PowerShell host that allows local scripts.
echo Play.cmd starts Relay Plain directly.
pause
exit /b %RESULT%
