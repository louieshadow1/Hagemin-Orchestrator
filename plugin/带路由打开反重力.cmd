@echo off
setlocal
"%~dp0runtime\node.exe" "%~dp0app\desktop.mjs"
if errorlevel 1 pause
