const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/review.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

// 创建评价（需要登录）
router.post('/create', authMiddleware, reviewController.createReview);

// 获取评价列表（公开）
router.get('/list', reviewController.getReviewList);

// 获取评价详情（公开）
router.get('/detail', reviewController.getReviewDetail);

// 获取我的评价列表（需要登录）
router.get('/my', authMiddleware, reviewController.getMyReviews);

// 检查订单是否已评价（需要登录）
router.get('/check', authMiddleware, reviewController.checkOrderReviewed);

module.exports = router;


