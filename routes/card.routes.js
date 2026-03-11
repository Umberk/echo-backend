const express = require('express');
const router = express.Router();
const cardController = require('../controllers/card.controller');
const { authMiddleware, optionalAuthMiddleware } = require('../middlewares/auth.middleware');

// 获取卡片列表
router.get('/list', optionalAuthMiddleware, cardController.getCardList);

// 购买卡片
router.post('/buy', authMiddleware, cardController.buyCard);

// 获取我的会员卡
router.get('/my', authMiddleware, cardController.getMyCards);

// 使用会员卡
router.post('/use', authMiddleware, cardController.useCard);

module.exports = router;

