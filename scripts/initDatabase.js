/**
 * 数据库初始化脚本
 * 自动创建数据库、创建表、插入测试数据
 */

const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// 数据库配置
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || ''
};

const dbName = process.env.DB_NAME || 'echo_study_room';

console.log('\n========================================');
console.log('   Echo 数据库初始化工具');
console.log('========================================\n');

async function initDatabase() {
  let connection;
  
  try {
    // 1. 连接MySQL（不指定数据库）
    console.log('📡 连接MySQL服务器...');
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ MySQL连接成功\n');

    // 2. 创建数据库
    console.log(`📦 创建数据库 ${dbName}...`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log('✅ 数据库创建成功\n');

    // 3. 选择数据库
    await connection.query(`USE \`${dbName}\``);

    // 4. 读取并执行init.sql
    console.log('📋 执行数据库结构初始化...');
    const initSqlPath = path.join(__dirname, '../database/init.sql');
    const initSql = fs.readFileSync(initSqlPath, 'utf8');
    
    // 分割SQL语句（按;分割）
    const statements = initSql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--') && !s.startsWith('CREATE DATABASE') && !s.startsWith('USE'));

    for (const statement of statements) {
      if (statement) {
        try {
          await connection.query(statement);
        } catch (err) {
          // 忽略表已存在的错误
          if (!err.message.includes('already exists')) {
            console.warn('⚠️  执行SQL警告:', err.message);
          }
        }
      }
    }
    console.log('✅ 数据表创建成功\n');

    // 5. 读取并执行seed.sql
    console.log('🌱 插入测试数据...');
    const seedSqlPath = path.join(__dirname, '../database/seed.sql');
    const seedSql = fs.readFileSync(seedSqlPath, 'utf8');
    
    const seedStatements = seedSql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--') && !s.startsWith('USE'));

    for (const statement of seedStatements) {
      if (statement) {
        try {
          await connection.query(statement);
        } catch (err) {
          console.warn('⚠️  插入数据警告:', err.message);
        }
      }
    }
    console.log('✅ 测试数据插入成功\n');

    // 6. 验证数据
    console.log('🔍 验证数据...');
    
    const [venues] = await connection.query('SELECT COUNT(*) as count FROM venues');
    console.log(`   场馆数量: ${venues[0].count}`);
    
    const [areas] = await connection.query('SELECT COUNT(*) as count FROM areas');
    console.log(`   区域数量: ${areas[0].count}`);
    
    const [seats] = await connection.query('SELECT COUNT(*) as count FROM seats');
    console.log(`   座位数量: ${seats[0].count}`);
    
    const [cards] = await connection.query('SELECT COUNT(*) as count FROM cards');
    console.log(`   会员卡数量: ${cards[0].count}`);
    
    const [announcements] = await connection.query('SELECT COUNT(*) as count FROM announcements');
    console.log(`   公告数量: ${announcements[0].count}`);

    console.log('\n========================================');
    console.log('   🎉 数据库初始化完成！');
    console.log('========================================\n');
    
    console.log('下一步：');
    console.log('1. 运行 npm run dev 启动服务');
    console.log('2. 访问 http://localhost:3000/health 测试');
    console.log('3. 打开微信开发者工具，导入前端项目\n');

  } catch (error) {
    console.error('\n❌ 初始化失败:', error.message);
    console.error('\n请检查：');
    console.error('1. MySQL服务是否启动');
    console.error('2. .env文件中的数据库配置是否正确');
    console.error('3. 数据库用户是否有创建数据库的权限\n');
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// 执行初始化
initDatabase();


































