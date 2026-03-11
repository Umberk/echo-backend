/**
 * 优惠券路由
 */
const express = require('express');
const router = express.Router();
const couponController = require('../controllers/coupon.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

// 所有路由都需要认证
router.use(authMiddleware);

/**
 * @route   GET /api/coupon/list
 * @desc    获取优惠券列表（可领取的优惠券）
 * @access  Private
 */
router.get('/list', couponController.getCouponList);

/**
 * @route   POST /api/coupon/receive
 * @desc    领取优惠券
 * @access  Private
 * @body    { couponId: number }
 */
router.post('/receive', couponController.receiveCoupon);

/**
 * @route   GET /api/coupon/my
 * @desc    获取我的优惠券
 * @access  Private
 * @query   status: unused | used | expired (可选)
 */
router.get('/my', couponController.getMyCoupons);

/**
 * @route   GET /api/coupon/available
 * @desc    获取可用优惠券（下单时使用）
 * @access  Private
 * @query   amount: number (订单金额)
 */
router.get('/available', couponController.getAvailableCoupons);

/**
 * @route   GET /api/coupon/detail/:id
 * @desc    获取优惠券详情
 * @access  Private
 */
router.get('/detail/:id', couponController.getCouponDetail);

module.exports = router;


