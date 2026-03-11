require('dotenv').config();

// 微信小程序配置
const wechatConfig = {
  appId: process.env.WX_APPID || '',
  appSecret: process.env.WX_APPSECRET || '',
  enableTestLogin: process.env.ENABLE_TEST_LOGIN === 'true',
  
  // 微信API地址
  apiUrls: {
    code2Session: 'https://api.weixin.qq.com/sns/jscode2session'
  }
};

// 验证配置
function validateConfig() {
  if (!wechatConfig.appId || !wechatConfig.appSecret) {
    console.warn('⚠️  警告：未配置微信小程序AppID和AppSecret');
    console.warn('请在.env文件中配置 WX_APPID 和 WX_APPSECRET');
    
    if (!wechatConfig.enableTestLogin) {
      console.error('❌ 错误：生产环境必须配置微信AppID和AppSecret');
      return false;
    } else {
      console.log('ℹ️  当前启用测试登录模式');
    }
  } else {
    console.log('✅ 微信小程序配置加载成功');
    console.log(`   AppID: ${wechatConfig.appId}`);
    console.log(`   测试模式: ${wechatConfig.enableTestLogin ? '启用' : '禁用'}`);
  }
  return true;
}

module.exports = {
  wechatConfig,
  validateConfig
};





















