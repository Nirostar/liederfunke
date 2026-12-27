@echo off
rem Runs docker commands with nerdctl from Rancher Desktop, for Windows PCs without a Docker daemon.
rem nerdctl translates Windows paths in volumes and build contexts itself.
setlocal
set "NERDCTL=%ProgramFiles%\Rancher Desktop\resources\resources\win32\bin\nerdctl.exe"
if not exist "%NERDCTL%" set "NERDCTL=%LOCALAPPDATA%\Programs\Rancher Desktop\resources\resources\win32\bin\nerdctl.exe"
if not exist "%NERDCTL%" (
  echo Rancher Desktop was not found. Install it or use docker directly. 1>&2
  exit /b 1
)
"%NERDCTL%" info >nul 2>&1
if errorlevel 1 (
  echo Rancher Desktop is not running, or its container engine is not containerd. 1>&2
  exit /b 1
)
"%NERDCTL%" %*
