@echo off
setlocal
title PakTransparent phone connection
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0paktransparent_flutter\connect-phone.ps1" -Interactive
if errorlevel 1 echo Connection failed. Read the message above and retry.
pause
