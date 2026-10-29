@echo off
setlocal
cd /d "%~dp0"
title YUNGROLL - Setup Lokal

echo ===========================================
echo YUNGROLL v10.4 - SETUP LOKAL

echo Folder: %CD%
echo ===========================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js belum terpasang atau tidak ada di PATH.
  goto fail
)
where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: npm tidak ditemukan.
  goto fail
)
call npm run config:init
if errorlevel 1 goto fail

echo.
echo [1/3] Memasang dependensi...
call npm install --include=optional
if errorlevel 1 goto fail

echo.
echo [2/3] Memeriksa Cloudflare workerd...
call ".\node_modules\.bin\workerd.cmd" --version >nul 2>nul
if errorlevel 1 (
  echo workerd tidak bisa dijalankan. Mencoba memasang ulang binary Windows...
  if exist ".\node_modules\@cloudflare\workerd-windows-64" rmdir /s /q ".\node_modules\@cloudflare\workerd-windows-64"
  call npm install --include=optional
  if errorlevel 1 goto fail
  call ".\node_modules\.bin\workerd.cmd" --version >nul 2>nul
  if errorlevel 1 (
    echo ERROR: workerd masih gagal. Jangan nonaktifkan antivirus; lihat README untuk diagnosis.
    goto fail
  )
)
echo.
echo [3/3] Membuat database Cloudflare D1 lokal...
echo Jika ditanya apply migration, ketik Y kemudian Enter.
call npm run db:local
if errorlevel 1 goto fail

echo.
echo BERHASIL: setup dan migrasi lokal selesai.
echo Buka file .dev.vars, isi ADMIN_PASSWORD (minimal 10 karakter, tes lokal), simpan.
echo Kemudian klik dua kali 02_JALANKAN_WEBSITE.cmd
pause
exit /b 0

:fail
echo.
echo GAGAL: baca pesan error di atas. Jangan kirim .dev.vars ke chat.
pause
exit /b 1
