@echo off
rem Runs docker commands with the container engine that is running: docker if its daemon answers, otherwise nerdctl from Rancher Desktop.
rem nerdctl translates Windows paths in volumes and build contexts itself.
setlocal
rem Without .exe, this script would call itself.
docker.exe version >nul 2>&1
if not errorlevel 1 (
  docker.exe %*
  goto end
)
set "NERDCTL=%ProgramFiles%\Rancher Desktop\resources\resources\win32\bin\nerdctl.exe"
if not exist "%NERDCTL%" set "NERDCTL=%LOCALAPPDATA%\Programs\Rancher Desktop\resources\resources\win32\bin\nerdctl.exe"
if exist "%NERDCTL%" "%NERDCTL%" info >nul 2>&1 && goto nerdctl
echo No container engine is running. Start Docker or Rancher Desktop. 1>&2
exit /b 1
:nerdctl
"%NERDCTL%" %*
:end
exit /b %errorlevel%
