const { verifyToken } = require('../utils/jwt');
const { error } = require('../utils/response');

/**
 * 身份验证中间件
 */
function authMiddleware(req, res, next) {
  try {
    // 从请求头获取token
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return error(res, '未提供认证令牌', 401);
    }

    // 提取token（格式：Bearer token）
    const token = authHeader.startsWith('Bearer ') 
      ? authHeader.slice(7) 
      : authHeader;

    if (!token) {
      return error(res, '认证令牌格式错误', 401);
    }

    // 验证token
    const decoded = verifyToken(token);
    
    // 将用户信息附加到请求对象
    req.user = decoded;
    
    next();
  } catch (err) {
    return error(res, err.message || '认证失败', 401);
  }
}

/**
 * 可选的身份验证中间件（即使没有token也继续）
 */
function optionalAuthMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader) {
      const token = authHeader.startsWith('Bearer ') 
        ? authHeader.slice(7) 
        : authHeader;
      
      if (token) {
        const decoded = verifyToken(token);
        req.user = decoded;
      }
    }
    
    next();
  } catch (err) {
    // 即使验证失败也继续
    next();
  }
}

module.exports = {
  authMiddleware,
  optionalAuthMiddleware
};

