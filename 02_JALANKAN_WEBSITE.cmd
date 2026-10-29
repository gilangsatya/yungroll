@echo off
setlocal
cd /d "%~dp0"
title YUNGROLL - Website Lokal

echo ===========================================
echo YUNGROLL v10.4 - WEBSITE LOKAL

echo Folder: %CD%
echo ===========================================
echo.
if not exist ".\node_modules\.bin\wrangler.cmd" (
  echo Belum setup. Jalankan 01_SETUP_LOKAL.cmd dulu.
  goto fail
)
call npm run config:check
if errorlevel 1 goto fail

echo.
echo Membuka Wrangler. Biarkan jendela ini tetap terbuka.
echo Akses alamat yang dicetak Wrangler, biasanya:
echo http://127.0.0.1:8787/admin-login.html
echo Setelah login: klik Uji Email pada header admin.
echo.
call npm run dev
if errorlevel 1 goto fail
pause
exit /b 0

:fail
echo.
echo Server tidak dimulai. Baca petunjuk/error di atas.
pause
exit /b 1
