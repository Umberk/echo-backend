const express = require('express');
const router = express.Router();
const venueController = require('../controllers/venue.controller');
const { optionalAuthMiddleware } = require('../middlewares/auth.middleware');

// 获取场馆列表
router.get('/list', optionalAuthMiddleware, venueController.getVenueList);

// 获取场馆详情
router.get('/detail', optionalAuthMiddleware, venueController.getVenueDetail);

// 获取可用座位
router.get('/seats', optionalAuthMiddleware, venueController.getAvailableSeats);

// 获取区域列表
router.get('/areas', optionalAuthMiddleware, venueController.getAreas);

module.exports = router;

