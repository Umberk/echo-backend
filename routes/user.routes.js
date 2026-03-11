const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

// 用户登录（微信登录）
router.post('/login', userController.login);

// 获取用户信息（需要认证）
router.get('/info', authMiddleware, userController.getUserInfo);

// 更新用户信息（需要认证）
router.put('/info', authMiddleware, userController.updateUserInfo);

// 绑定手机号（需要认证）
router.post('/bind-phone', authMiddleware, userController.bindPhone);

module.exports = router;

