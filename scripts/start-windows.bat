@echo off
rem Stronghold Protocol - nhap dup de khoi dong (Windows). Huong dan: docs\DEPLOY.md
rem Kiem tra Node.js, cai dat thu vien khi chay lan dau, chuan bi tai nguyen, khoi dong may chu,
rem hien dia chi mang va mo trinh duyet. Tham so them duoc chuyen cho scripts\launch.mjs.
chcp 65001 >nul
setlocal EnableExtensions
title Stronghold Protocol: Liên Minh - Khởi động
cd /d "%~dp0.."

where node >nul 2>nul
if errorlevel 1 goto :nonode
node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)"
if errorlevel 1 goto :oldnode

if not exist "node_modules\ws\package.json" (
  echo [Lần chạy đầu] Đang cài đặt thư viện npm ci...
  call npm ci --no-audit --no-fund || call npm install --no-audit --no-fund
  if errorlevel 1 goto :fail
)

node scripts\launch.mjs %*
if errorlevel 1 goto :fail
exit /b 0

:nonode
echo.
echo Không tìm thấy Node.js. Cần phiên bản 22 trở lên (khuyến nghị Node.js 22 hoặc 24 LTS).
echo.
echo   Cách 1: Mở PowerShell hoặc Command Prompt và chạy
echo       winget install OpenJS.NodeJS.LTS
echo   Cách 2: Tải bộ cài từ trang chủ https://nodejs.org/
echo.
echo Sau khi cài đặt xong, hãy đóng cửa sổ này rồi nhấp đúp start-windows.bat lần nữa.
echo.
pause
exit /b 1

:oldnode
echo.
for /f "delims=" %%v in ('node -v') do echo Phiên bản Node.js hiện tại %%v quá cũ. Cần phiên bản 22 trở lên.
echo   Cập nhật bằng: winget upgrade OpenJS.NodeJS.LTS   hoặc   https://nodejs.org/
echo.
pause
exit /b 1

:fail
echo.
echo Khởi động thất bại. Hãy xem thông báo lỗi phía trên.
echo Chạy node tools\doctor.mjs để kiểm tra và chẩn đoán.
echo.
pause
exit /b 1
