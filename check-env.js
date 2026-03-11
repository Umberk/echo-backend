#!/usr/bin/env node

/**
 * 环境检查脚本
 * 用于检查开发环境是否配置正确
 */

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

console.log('\n========================================');
console.log('   Echo 后端环境检查工具');
console.log('========================================\n');

let errors = 0;
let warnings = 0;

// 检查 Node.js 版本
console.log('📦 检查 Node.js...');
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
if (majorVersion >= 14) {
  console.log(`✅ Node.js ${nodeVersion} (符合要求)`);
} else {
  console.log(`❌ Node.js ${nodeVersion} (需要 >= 14.0)`);
  errors++;
}
console.log();

// 检查 npm
console.log('📦 检查 npm...');
exec('npm --version', (error, stdout) => {
  if (error) {
    console.log('❌ npm 未安装');
    errors++;
  } else {
    console.log(`✅ npm ${stdout.trim()}`);
  }
  console.log();
  
  // 检查 .env 文件
  console.log('📝 检查配置文件...');
  if (fs.existsSync('.env')) {
    console.log('✅ .env 文件存在');
    
    // 读取配置
    const envContent = fs.readFileSync('.env', 'utf-8');
    const requiredKeys = ['PORT', 'DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET'];
    const missingKeys = [];
    
    requiredKeys.forEach(key => {
      if (!envContent.includes(key + '=')) {
        missingKeys.push(key);
      }
    });
    
    if (missingKeys.length > 0) {
      console.log(`⚠️  缺少配置项: ${missingKeys.join(', ')}`);
      warnings++;
    }
  } else {
    console.log('❌ .env 文件不存在');
    console.log('   请参考 env-template.txt 创建 .env 文件');
    errors++;
  }
  console.log();
  
  // 检查 node_modules
  console.log('📦 检查依赖...');
  if (fs.existsSync('node_modules')) {
    console.log('✅ 依赖已安装');
    
    // 检查关键依赖
    const requiredPackages = ['express', 'mysql2', 'jsonwebtoken'];
    const missingPackages = [];
    
    requiredPackages.forEach(pkg => {
      if (!fs.existsSync(path.join('node_modules', pkg))) {
        missingPackages.push(pkg);
      }
    });
    
    if (missingPackages.length > 0) {
      console.log(`⚠️  缺少依赖包: ${missingPackages.join(', ')}`);
      console.log('   请运行: npm install');
      warnings++;
    }
  } else {
    console.log('❌ 依赖未安装');
    console.log('   请运行: npm install');
    errors++;
  }
  console.log();
  
  // 检查数据库脚本
  console.log('📁 检查数据库脚本...');
  if (fs.existsSync('database/init.sql')) {
    console.log('✅ init.sql 存在');
  } else {
    console.log('❌ init.sql 不存在');
    errors++;
  }
  
  if (fs.existsSync('database/seed.sql')) {
    console.log('✅ seed.sql 存在');
  } else {
    console.log('❌ seed.sql 不存在');
    errors++;
  }
  console.log();
  
  // 检查MySQL连接（如果配置了.env）
  if (fs.existsSync('.env')) {
    console.log('🔌 检查数据库连接...');
    require('dotenv').config();
    
    try {
      const mysql = require('mysql2/promise');
      
      mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
      }).then(connection => {
        console.log('✅ 数据库连接成功');
        connection.end();
        printSummary();
      }).catch(err => {
        console.log('❌ 数据库连接失败:', err.message);
        console.log('   请检查:');
        console.log('   1. MySQL 服务是否启动');
        console.log('   2. .env 中的数据库配置是否正确');
        console.log('   3. 数据库是否已创建 (执行 init.sql)');
        errors++;
        printSummary();
      });
    } catch (err) {
      console.log('⚠️  无法检查数据库连接:', err.message);
      warnings++;
      printSummary();
    }
  } else {
    printSummary();
  }
});

function printSummary() {
  console.log();
  console.log('========================================');
  console.log('   检查结果');
  console.log('========================================');
  
  if (errors === 0 && warnings === 0) {
    console.log('🎉 所有检查通过！可以运行 npm run dev 启动服务');
  } else {
    if (errors > 0) {
      console.log(`❌ 发现 ${errors} 个错误`);
    }
    if (warnings > 0) {
      console.log(`⚠️  发现 ${warnings} 个警告`);
    }
    console.log('\n请解决上述问题后再启动服务');
  }
  
  console.log('\n========================================\n');
}

