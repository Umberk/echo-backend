/**
 * 管理员路由
 */
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

/**
 * @route   POST /api/admin/login
 * @desc    管理员登录
 * @access  Public
 */
router.post('/login', adminController.login);

/**
 * @route   GET /api/admin/info
 * @desc    获取管理员信息
 * @access  Private
 */
router.get('/info', authMiddleware, adminController.getInfo);

/**
 * @route   GET /api/admin/stats/overview
 * @desc    获取数据概览
 * @access  Private
 */
router.get('/stats/overview', authMiddleware, adminController.getStatsOverview);

/**
 * @route   GET /api/admin/stats/income-trend
 * @desc    获取收入趋势
 * @access  Private
 */
router.get('/stats/income-trend', authMiddleware, adminController.getIncomeTrend);

/**
 * @route   GET /api/admin/stats/seat-usage
 * @desc    获取座位使用率
 * @access  Private
 */
router.get('/stats/seat-usage', authMiddleware, adminController.getSeatUsage);

/**
 * @route   GET /api/admin/order/list
 * @desc    获取订单列表（管理端）
 * @access  Private
 */
router.get('/order/list', authMiddleware, adminController.getOrderList);

/**
 * @route   GET /api/admin/order/detail
 * @desc    获取订单详情（管理端）
 * @access  Private
 */
router.get('/order/detail', authMiddleware, adminController.getOrderDetail);

/**
 * @route   POST /api/admin/order/complete
 * @desc    核销订单（管理端）
 * @access  Private
 */
router.post('/order/complete', authMiddleware, adminController.completeOrder);

/**
 * @route   POST /api/admin/order/cancel
 * @desc    取消订单（管理端）
 * @access  Private
 */
router.post('/order/cancel', authMiddleware, adminController.cancelOrder);

/**
 * @route   GET /api/admin/user/list
 * @desc    获取用户列表
 * @access  Private
 */
router.get('/user/list', authMiddleware, adminController.getUserList);

/**
 * @route   PUT /api/admin/user/status
 * @desc    更新用户状态
 * @access  Private
 */
router.put('/user/status', authMiddleware, adminController.updateUserStatus);

/**
 * @route   GET /api/admin/coupon/list
 * @desc    获取优惠券列表（管理端）
 * @access  Private
 */
router.get('/coupon/list', authMiddleware, adminController.getCouponListAdmin);

/**
 * @route   PUT /api/admin/coupon/update
 * @desc    更新优惠券
 * @access  Private
 */
router.put('/coupon/update', authMiddleware, adminController.updateCouponStatus);

/**
 * @route   PUT /api/admin/card/update
 * @desc    更新会员卡状态
 * @access  Private
 */
router.put('/card/update', authMiddleware, adminController.updateCardStatus);

/**
 * @route   PUT /api/admin/card/update-full
 * @desc    更新会员卡完整信息
 * @access  Private
 */
router.put('/card/update-full', authMiddleware, adminController.updateCardFull);

/**
 * @route   PUT /api/admin/seat/update
 * @desc    更新座位信息
 * @access  Private
 */
router.put('/seat/update', authMiddleware, adminController.updateSeat);

/**
 * @route   POST /api/admin/seat/create
 * @desc    创建座位
 * @access  Private
 */
router.post('/seat/create', authMiddleware, adminController.createSeat);

/**
 * @route   PUT /api/admin/seat/status
 * @desc    更新座位状态
 * @access  Private
 */
router.put('/seat/status', authMiddleware, adminController.updateSeatStatus);

/**
 * @route   DELETE /api/admin/seat/delete
 * @desc    删除座位
 * @access  Private
 */
router.delete('/seat/delete', authMiddleware, adminController.deleteSeat);

/**
 * @route   POST /api/admin/card/create
 * @desc    创建会员卡
 * @access  Private
 */
router.post('/card/create', authMiddleware, adminController.createCard);

/**
 * @route   DELETE /api/admin/card/delete
 * @desc    删除会员卡
 * @access  Private
 */
router.delete('/card/delete', authMiddleware, adminController.deleteCard);

/**
 * @route   POST /api/admin/coupon/create
 * @desc    创建优惠券
 * @access  Private
 */
router.post('/coupon/create', authMiddleware, adminController.createCoupon);

/**
 * @route   PUT /api/admin/coupon/update-full
 * @desc    更新优惠券完整信息
 * @access  Private
 */
router.put('/coupon/update-full', authMiddleware, adminController.updateCouponFull);

/**
 * @route   DELETE /api/admin/coupon/delete
 * @desc    删除优惠券
 * @access  Private
 */
router.delete('/coupon/delete', authMiddleware, adminController.deleteCoupon);

module.exports = router;



