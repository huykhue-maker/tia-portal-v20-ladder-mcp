@echo off
setlocal
node.exe "%~dp0lab.js" %*
exit /b %ERRORLEVEL%
