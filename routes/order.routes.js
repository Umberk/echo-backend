const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

// 创建订单
router.post('/create', authMiddleware, orderController.createOrder);

// 获取订单列表
router.get('/list', authMiddleware, orderController.getOrderList);

// 获取订单详情
router.get('/detail', authMiddleware, orderController.getOrderDetail);

// 取消订单
router.post('/cancel', authMiddleware, orderController.cancelOrder);

// 支付订单
router.post('/pay', authMiddleware, orderController.payOrder);

// 核销订单（完成订单）
router.post('/complete', authMiddleware, orderController.completeOrder);

module.exports = router;

