const axios = require('axios');
const { success, error } = require('../utils/response');
const { generateToken } = require('../utils/jwt');
const { pool } = require('../config/database');
const { wechatConfig } = require('../config/wechat');

/**
 * 调用微信code2Session接口获取openid
 */
async function getWechatOpenId(code) {
  try {
    const response = await axios.get(wechatConfig.apiUrls.code2Session, {
      params: {
        appid: wechatConfig.appId,
        secret: wechatConfig.appSecret,
        js_code: code,
        grant_type: 'authorization_code'
      },
      timeout: 10000
    });

    const data = response.data;

    // 检查微信接口返回的错误
    if (data.errcode) {
      console.error('微信登录失败:', data.errcode, data.errmsg);
      throw new Error(`微信登录失败: ${data.errmsg}`);
    }

    return {
      openid: data.openid,
      session_key: data.session_key,
      unionid: data.unionid
    };

  } catch (err) {
    if (err.response) {
      console.error('微信API请求失败:', err.response.status, err.response.data);
    } else {
      console.error('微信API请求错误:', err.message);
    }
    throw err;
  }
}

/**
 * 用户登录（微信小程序登录）
 */
async function login(req, res) {
  try {
    const { code } = req.body;

    if (!code) {
      return error(res, '缺少登录凭证code');
    }

    let openid;
    let isTestMode = false;

    // 测试模式：如果启用测试登录且code以test_开头
    if (wechatConfig.enableTestLogin && code.startsWith('test_')) {
      openid = 'test_user_fixed'; // 固定的测试openid
      isTestMode = true;
      console.log('🧪 测试登录模式，使用固定测试用户');
    } else {
      // 生产模式：调用微信接口获取真实openid
      if (!wechatConfig.appId || !wechatConfig.appSecret) {
        return error(res, '服务器未配置微信小程序信息，请联系管理员');
      }

      try {
        const wxData = await getWechatOpenId(code);
        openid = wxData.openid;
        console.log('✅ 微信登录成功，openid:', openid.substring(0, 8) + '***');
      } catch (err) {
        console.error('微信登录失败:', err.message);
        return error(res, '微信登录失败，请重试');
      }
    }

    // 查询或创建用户
    const [users] = await pool.query(
      'SELECT * FROM users WHERE openid = ?',
      [openid]
    );

    let user;
    if (users.length > 0) {
      user = users[0];
      // 更新最后登录时间
      await pool.query(
        'UPDATE users SET updated_at = NOW() WHERE id = ?',
        [user.id]
      );
      console.log(`用户登录: ${user.nickname} (ID: ${user.id})`);
    } else {
      // 创建新用户
      const nickname = isTestMode ? '测试用户' : '新用户';
      const [result] = await pool.query(
        'INSERT INTO users (openid, nickname, avatar_url, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW())',
        [openid, nickname, '']
      );
      
      const [newUsers] = await pool.query(
        'SELECT * FROM users WHERE id = ?',
        [result.insertId]
      );
      user = newUsers[0];
      console.log(`新用户注册: ${user.nickname} (ID: ${user.id})`);
    }

    // 生成token
    const token = generateToken({
      userId: user.id,
      openid: user.openid
    });

    return success(res, {
      token: token,
      userInfo: {
        id: user.id,
        openid: user.openid,
        nickname: user.nickname,
        avatar_url: user.avatar_url,
        phone: user.phone,
        points: user.points,
        member_level: user.member_level
      }
    }, '登录成功');

  } catch (err) {
    console.error('Login error:', err);
    return error(res, err.message || '登录失败');
  }
}

/**
 * 获取用户信息
 */
async function getUserInfo(req, res) {
  try {
    const userId = req.user.userId;

    const [users] = await pool.query(
      'SELECT id, openid, nickname, avatar_url, gender, phone, points, member_level, status, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return error(res, '用户不存在');
    }

    return success(res, users[0]);

  } catch (err) {
    console.error('Get user info error:', err);
    return error(res, err.message || '获取用户信息失败');
  }
}

/**
 * 更新用户信息
 */
async function updateUserInfo(req, res) {
  try {
    const userId = req.user.userId;
    const { nickname, avatar_url, gender } = req.body;

    const updates = [];
    const values = [];

    if (nickname !== undefined) {
      updates.push('nickname = ?');
      values.push(nickname);
    }
    if (avatar_url !== undefined) {
      updates.push('avatar_url = ?');
      values.push(avatar_url);
    }
    if (gender !== undefined) {
      updates.push('gender = ?');
      values.push(gender);
    }

    if (updates.length === 0) {
      return error(res, '没有需要更新的信息');
    }

    updates.push('updated_at = NOW()');
    values.push(userId);

    await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    return success(res, null, '更新成功');

  } catch (err) {
    console.error('Update user info error:', err);
    return error(res, err.message || '更新用户信息失败');
  }
}

/**
 * 绑定手机号
 */
async function bindPhone(req, res) {
  try {
    const userId = req.user.userId;
    const { phone } = req.body;

    if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
      return error(res, '手机号格式不正确');
    }

    // 检查手机号是否已被其他用户绑定
    const [existingUsers] = await pool.query(
      'SELECT id FROM users WHERE phone = ? AND id != ?',
      [phone, userId]
    );

    if (existingUsers.length > 0) {
      return error(res, '该手机号已被其他用户绑定');
    }

    await pool.query(
      'UPDATE users SET phone = ?, updated_at = NOW() WHERE id = ?',
      [phone, userId]
    );

    return success(res, null, '绑定成功');

  } catch (err) {
    console.error('Bind phone error:', err);
    return error(res, err.message || '绑定手机号失败');
  }
}

module.exports = {
  login,
  getUserInfo,
  updateUserInfo,
  bindPhone
};

