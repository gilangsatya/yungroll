@echo off
setlocal
cd /d "%~dp0"
title YUNGROLL - Uji Otomatis
if not exist "package.json" goto fail
where node >nul 2>nul
if errorlevel 1 goto fail
echo [1/2] Memeriksa syntax JavaScript...
call npm run check
if errorlevel 1 goto fail
echo.
echo [2/2] Menjalankan pengujian otomatis (mock, bukan mengirim email nyata)...
call npm test
if errorlevel 1 goto fail
echo.
echo SELESAI: seluruh pemeriksaan lokal yang dijalankan di atas lulus.
echo EMAIL NYATA/INBOX TIDAK DIUJI OLEH PERINTAH INI.
pause
exit /b 0
:fail
echo PENGUJIAN GAGAL. Periksa output dan folder tempat file dijalankan.
pause
exit /b 1
