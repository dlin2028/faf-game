@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "ROOT=%~dp0"
for /f "tokens=1 delims==" %%V in ('set SCFA_ 2^>nul') do set "%%V="
set "TOKEN=%RANDOM%-%RANDOM%-%RANDOM%-%RANDOM%"
set "SESSION=%LOCALAPPDATA%\faf-game\runs\%TOKEN%"
if not exist "%ROOT%bin\main_x64.exe" goto incomplete
if not exist "%ROOT%init.lua" goto incomplete
if not exist "%ROOT%content\maps\relay_plain.v0001\relay_plain_scenario.lua" goto incomplete
mkdir "%SESSION%" || exit /b 1
mkdir "%SESSION%\local" "%SESSION%\vault" "%SESSION%\cache" || exit /b 1
set "LOCALAPPDATA=%SESSION%\local"
set "SCFA_ONLINE_VAULT=%SESSION%\vault"
pushd "%SESSION%" || exit /b 1
echo faf-game ^| Independent development build ^| FAF 3840
echo Starting Relay Plain for local play.
echo Game files for this session are in "%SESSION%"
"%ROOT%bin\main_x64.exe" /init "%ROOT%init.lua" /profile West /prefs "faf-game-%TOKEN%.prefs" /map /maps/relay_plain.v0001/relay_plain_scenario.lua /windowed 1280 800 /d3d12 /nosound /nomovie /notelemetry /nobugreport /nosteam /cachedir "%SESSION%\cache" /log "%SESSION%\game.log" /savereplay "%SESSION%\game.scfareplay"
set "RESULT=%ERRORLEVEL%"
popd
exit /b %RESULT%
:incomplete
echo Incomplete installation. Keep Play.cmd next to the assembled init.lua and bin folder.
exit /b 1
