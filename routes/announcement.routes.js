const express = require('express');
const router = express.Router();
const announcementController = require('../controllers/announcement.controller');

// 获取公告列表
router.get('/list', announcementController.getAnnouncementList);

// 获取公告详情
router.get('/detail', announcementController.getAnnouncementDetail);

module.exports = router;

