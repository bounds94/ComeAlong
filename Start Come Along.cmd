@echo off
rem Starts the app and opens it in your browser. Close this window to stop it.
cd /d "%~dp0"
start "" /min cmd /c "timeout /t 6 >nul & start http://localhost:5210"
dotnet run -c Release --urls http://localhost:5210
pause
