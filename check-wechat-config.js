#!/usr/bin/env node

/**
 * 微信小程序配置检查脚本
 * 用于检查微信小程序对接是否配置正确
 */

require('dotenv').config();
const { wechatConfig } = require('./config/wechat');

console.log('\n🔍 正在检查微信小程序配置...\n');

let hasError = false;
const checks = [];

// 检查1: AppID配置
if (!wechatConfig.appId) {
  checks.push({
    name: 'AppID配置',
    status: '❌ 失败',
    message: '未配置WX_APPID环境变量',
    fix: '请在.env文件中添加: WX_APPID=your_appid'
  });
  hasError = true;
} else if (wechatConfig.appId === 'your_wechat_appid_here') {
  checks.push({
    name: 'AppID配置',
    status: '⚠️  警告',
    message: '使用的是默认AppID，请替换为真实AppID',
    fix: '在.env文件中修改WX_APPID为真实值'
  });
  hasError = true;
} else if (!wechatConfig.appId.startsWith('wx')) {
  checks.push({
    name: 'AppID配置',
    status: '⚠️  警告',
    message: 'AppID格式可能不正确（通常以wx开头）',
    fix: '请检查AppID是否正确'
  });
} else {
  checks.push({
    name: 'AppID配置',
    status: '✅ 通过',
    message: `AppID: ${wechatConfig.appId}`
  });
}

// 检查2: AppSecret配置
if (!wechatConfig.appSecret) {
  checks.push({
    name: 'AppSecret配置',
    status: '❌ 失败',
    message: '未配置WX_APPSECRET环境变量',
    fix: '请在.env文件中添加: WX_APPSECRET=your_appsecret'
  });
  hasError = true;
} else if (wechatConfig.appSecret === 'your_wechat_appsecret_here') {
  checks.push({
    name: 'AppSecret配置',
    status: '⚠️  警告',
    message: '使用的是默认AppSecret，请替换为真实AppSecret',
    fix: '在.env文件中修改WX_APPSECRET为真实值'
  });
  hasError = true;
} else if (wechatConfig.appSecret.length < 20) {
  checks.push({
    name: 'AppSecret配置',
    status: '⚠️  警告',
    message: 'AppSecret长度似乎不正确',
    fix: '请检查AppSecret是否完整'
  });
} else {
  checks.push({
    name: 'AppSecret配置',
    status: '✅ 通过',
    message: `AppSecret: ${wechatConfig.appSecret.substring(0, 8)}... (已隐藏)`
  });
}

// 检查3: 测试模式配置
if (wechatConfig.enableTestLogin) {
  checks.push({
    name: '测试模式',
    status: '⚠️  提醒',
    message: '当前启用测试登录模式（ENABLE_TEST_LOGIN=true）',
    fix: '生产环境请设置为false'
  });
} else {
  checks.push({
    name: '测试模式',
    status: '✅ 通过',
    message: '测试登录已禁用（生产模式）'
  });
}

// 检查4: 环境变量
const requiredEnvVars = ['DB_HOST', 'DB_NAME', 'JWT_SECRET'];
const missingEnvVars = [];

requiredEnvVars.forEach(envVar => {
  if (!process.env[envVar]) {
    missingEnvVars.push(envVar);
  }
});

if (missingEnvVars.length > 0) {
  checks.push({
    name: '环境变量检查',
    status: '⚠️  警告',
    message: `缺少以下环境变量: ${missingEnvVars.join(', ')}`,
    fix: '请在.env文件中配置这些变量'
  });
} else {
  checks.push({
    name: '环境变量检查',
    status: '✅ 通过',
    message: '所有必需的环境变量已配置'
  });
}

// 检查5: Node环境
checks.push({
  name: 'Node.js版本',
  status: '✅ 通过',
  message: `Node.js ${process.version}`
});

// 检查6: 运行环境
const nodeEnv = process.env.NODE_ENV || 'development';
checks.push({
  name: '运行环境',
  status: '✅ 通过',
  message: `当前环境: ${nodeEnv}`
});

// 打印检查结果
console.log('╔═══════════════════════════════════════════════════════════╗');
console.log('║              微信小程序配置检查结果                         ║');
console.log('╚═══════════════════════════════════════════════════════════╝\n');

checks.forEach((check, index) => {
  console.log(`${index + 1}. ${check.name}`);
  console.log(`   状态: ${check.status}`);
  console.log(`   ${check.message}`);
  if (check.fix) {
    console.log(`   💡 解决方案: ${check.fix}`);
  }
  console.log('');
});

// 总结
console.log('═══════════════════════════════════════════════════════════\n');

if (hasError) {
  console.log('❌ 配置检查失败，请修复上述问题后重试\n');
  console.log('📚 参考文档: echo_backend/微信小程序对接指南.md\n');
  process.exit(1);
} else {
  console.log('✅ 配置检查通过！\n');
  console.log('📝 下一步：');
  console.log('   1. 启动后端服务: npm run dev');
  console.log('   2. 在微信开发者工具中打开小程序');
  console.log('   3. 测试登录功能\n');
  console.log('📚 完整对接指南: echo_backend/微信小程序对接指南.md\n');
}





















