@echo off
chcp 65001 >nul
echo ========================================
echo   Echo 后端项目一键安装脚本
echo ========================================
echo.

echo [1/4] 检查 Node.js 环境...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到 Node.js，请先安装 Node.js
    echo 下载地址：https://nodejs.org/
    pause
    exit /b 1
)
echo ✅ Node.js 已安装
echo.

echo [2/4] 安装项目依赖...
call npm install
if %errorlevel% neq 0 (
    echo ❌ 依赖安装失败
    echo 尝试使用淘宝镜像...
    call npm install --registry=https://registry.npmmirror.com
    if %errorlevel% neq 0 (
        echo ❌ 依赖安装失败，请手动执行: npm install
        pause
        exit /b 1
    )
)
echo ✅ 依赖安装成功
echo.

echo [3/4] 检查配置文件...
if not exist .env (
    echo ⚠ 未找到 .env 文件
    echo.
    echo 请手动创建 .env 文件，内容如下：
    echo.
    echo PORT=3000
    echo NODE_ENV=development
    echo DB_HOST=localhost
    echo DB_PORT=3306
    echo DB_USER=root
    echo DB_PASSWORD=你的MySQL密码
    echo DB_NAME=echo_study_room
    echo JWT_SECRET=echo_secret_key_2025
    echo JWT_EXPIRES_IN=7d
    echo.
    pause
)
echo.

echo [4/4] 初始化数据库...
echo.
echo ⚠ 请确保已经安装 MySQL 并记住 root 密码
echo.
echo 数据库初始化方式：
echo 1. 打开 MySQL 命令行
echo 2. 执行：source database/init.sql
echo 3. 执行：source database/seed.sql
echo.
echo 或使用 Navicat 等工具导入 init.sql 和 seed.sql
echo.

echo ========================================
echo   安装完成！
echo ========================================
echo.
echo 后续步骤：
echo 1. 创建 .env 文件（如果还没创建）
echo 2. 初始化数据库（执行 init.sql 和 seed.sql）
echo 3. 运行 npm run dev 启动服务
echo 4. 访问 http://localhost:3000/health 测试
echo.
pause

