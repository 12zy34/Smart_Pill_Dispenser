@echo off
echo ===================================
echo   智能分药盒系统 - 启动脚本
echo ===================================
echo.

echo [1/3] 正在启动后端服务...
start "后端服务" cmd /k "python manage.py runserver"

echo [2/3] 正在启动前端服务...
start "前端服务" cmd /k "cd frontend && npm run dev"

echo [3/3] 等待服务启动...
timeout /t 5 /nobreak >nul

echo.
echo ===================================
echo   服务已启动！
echo ===================================
echo  后端API: http://localhost:8000/
echo  前端页面: http://localhost:5175/
echo.
echo 正在打开浏览器...
start http://localhost:5175

echo.
echo 提示: 关闭窗口即可停止服务
echo ===================================
pause