@echo off
chcp 65001 >nul
echo.
echo ╔══════════════════════════════════════════╗
echo ║        AutoCare — تشغيل المشروع         ║
echo ╚══════════════════════════════════════════╝
echo.

:: Check Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js غير مثبت!
    echo    حمّله من: https://nodejs.org
    echo    اختر LTS ثم ثبّته
    pause
    exit /b
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VER=%%i
echo ✅ Node.js موجود: %NODE_VER%

:: Check .env
if not exist ".env" (
    echo.
    echo ⚠️  ملف .env غير موجود!
    echo    سيتم إنشاؤه الآن...
    copy ".env.example" ".env" >nul
    echo ✅ تم إنشاء .env من .env.example
    echo.
    echo ════════════════════════════════════════
    echo  ⚠️  مهم: افتح ملف .env وعدّل هذه القيم:
    echo.
    echo  BREVO_API_KEY=xkeysib-YOUR-KEY-HERE
    echo  FROM_EMAIL=بريدك@gmail.com
    echo ════════════════════════════════════════
    echo.
    notepad .env
    pause
)

echo ✅ ملف .env موجود

:: Install packages if needed
if not exist "node_modules" (
    echo.
    echo 📦 تثبيت الحزم...
    npm install
    echo ✅ تم تثبيت الحزم
)

echo.
echo 🚀 تشغيل الخادم...
echo.
echo    الموقع:        http://localhost:3000
echo    اختبار Email:  http://localhost:3000/pages/test-email.html
echo.
echo ════════════════════════════════════════
echo  اضغط Ctrl+C لإيقاف الخادم
echo ════════════════════════════════════════
echo.

npm start
