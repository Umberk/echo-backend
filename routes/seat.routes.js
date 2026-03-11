const express = require('express');
const router = express.Router();
const seatController = require('../controllers/seat.controller');
const { optionalAuthMiddleware } = require('../middlewares/auth.middleware');

// 获取区域列表
router.get('/area/list', optionalAuthMiddleware, seatController.getAreaList);

// 获取座位列表
router.get('/list', optionalAuthMiddleware, seatController.getSeatList);

// 查询可用座位
router.get('/available', optionalAuthMiddleware, seatController.getAvailableSeats);

// 检查座位可用性
router.get('/check', optionalAuthMiddleware, seatController.checkSeatAvailability);

// 获取座位布局
router.get('/layout', optionalAuthMiddleware, seatController.getSeatLayout);

// 获取座位详情
router.get('/detail', optionalAuthMiddleware, seatController.getSeatDetail);

module.exports = router;


































