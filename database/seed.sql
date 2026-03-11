-- 插入测试数据
USE echo_study_room;

-- 插入场馆数据
INSERT INTO `venues` (`name`, `address`, `latitude`, `longitude`, `phone`, `business_hours`, `images`, `facilities`, `total_seats`, `description`, `status`, `created_at`, `updated_at`) VALUES
('锂·Echo·24h自习室', '滑溜街与乔德路交叉口向东30米路北九号电动（红旗广场）5楼', 34.277800, 108.944700, '159-9107-1730', '00:00-24:00', 
'["/image/writing_room1.jpg", "/image/writing_room2.jpg", "/image/writing_room3.jpg", "/image/writing_room4.jpg"]',
'["WiFi", "空调", "饮水机", "打印机", "储物柜", "24小时营业"]',
120, 'Echo自习室是一家24小时营业的现代化自习空间，提供舒适安静的学习环境。', 1, NOW(), NOW());

-- 插入区域数据
INSERT INTO `areas` (`venue_id`, `name`, `description`, `price_per_hour`, `image`, `total_seats`, `sort`, `status`, `created_at`, `updated_at`) VALUES
(1, 'Light自修区', '开放式学习区域，明亮舒适', 6.00, '/image/writing_room1.jpg', 40, 1, 1, NOW(), NOW()),
(1, 'Peace自修区', '安静独立的学习空间', 7.00, '/image/writing_room2.jpg', 40, 2, 1, NOW(), NOW()),
(1, '独立间', '私密独立的学习包间', 18.00, '/image/writing_room3.jpg', 20, 3, 1, NOW(), NOW()),
(1, '会议室', '适合小组学习和讨论', 30.00, '/image/writing_room4.jpg', 20, 4, 1, NOW(), NOW());

-- 插入座位数据（Light自修区 - A区）
INSERT INTO `seats` (`venue_id`, `area_id`, `seat_number`, `seat_type`, `position_desc`, `facilities`, `status`, `sort`, `created_at`, `updated_at`) 
VALUES
(1, 1, 'A01', 'normal', '靠窗', '["插座", "台灯"]', 'available', 1, NOW(), NOW()),
(1, 1, 'A02', 'normal', '靠窗', '["插座", "台灯"]', 'available', 2, NOW(), NOW()),
(1, 1, 'A03', 'normal', '中间', '["插座", "台灯"]', 'available', 3, NOW(), NOW()),
(1, 1, 'A04', 'normal', '中间', '["插座", "台灯"]', 'available', 4, NOW(), NOW()),
(1, 1, 'A05', 'normal', '中间', '["插座", "台灯"]', 'available', 5, NOW(), NOW()),
(1, 1, 'A06', 'normal', '靠墙', '["插座", "台灯"]', 'available', 6, NOW(), NOW()),
(1, 1, 'A07', 'normal', '靠墙', '["插座", "台灯"]', 'available', 7, NOW(), NOW()),
(1, 1, 'A08', 'normal', '靠墙', '["插座", "台灯"]', 'available', 8, NOW(), NOW()),
(1, 1, 'A09', 'normal', '中间', '["插座", "台灯"]', 'available', 9, NOW(), NOW()),
(1, 1, 'A10', 'normal', '中间', '["插座", "台灯"]', 'available', 10, NOW(), NOW());

-- 插入座位数据（Peace自修区 - B区）
INSERT INTO `seats` (`venue_id`, `area_id`, `seat_number`, `seat_type`, `position_desc`, `facilities`, `status`, `sort`, `created_at`, `updated_at`) 
VALUES
(1, 2, 'B01', 'vip', '靠窗独立', '["插座", "台灯", "隔板"]', 'available', 1, NOW(), NOW()),
(1, 2, 'B02', 'vip', '靠窗独立', '["插座", "台灯", "隔板"]', 'available', 2, NOW(), NOW()),
(1, 2, 'B03', 'vip', '靠窗独立', '["插座", "台灯", "隔板"]', 'available', 3, NOW(), NOW()),
(1, 2, 'B04', 'vip', '中间独立', '["插座", "台灯", "隔板"]', 'available', 4, NOW(), NOW()),
(1, 2, 'B05', 'vip', '中间独立', '["插座", "台灯", "隔板"]', 'available', 5, NOW(), NOW()),
(1, 2, 'B06', 'vip', '靠墙独立', '["插座", "台灯", "隔板"]', 'available', 6, NOW(), NOW()),
(1, 2, 'B07', 'vip', '靠墙独立', '["插座", "台灯", "隔板"]', 'available', 7, NOW(), NOW()),
(1, 2, 'B08', 'vip', '靠墙独立', '["插座", "台灯", "隔板"]', 'available', 8, NOW(), NOW());

-- 插入座位数据（独立间 - C区）
INSERT INTO `seats` (`venue_id`, `area_id`, `seat_number`, `seat_type`, `position_desc`, `facilities`, `status`, `sort`, `created_at`, `updated_at`) 
VALUES
(1, 3, 'C01', 'independent', '独立包间', '["插座", "台灯", "空调", "隔音"]', 'available', 1, NOW(), NOW()),
(1, 3, 'C02', 'independent', '独立包间', '["插座", "台灯", "空调", "隔音"]', 'available', 2, NOW(), NOW()),
(1, 3, 'C03', 'independent', '独立包间', '["插座", "台灯", "空调", "隔音"]', 'available', 3, NOW(), NOW()),
(1, 3, 'C04', 'independent', '独立包间', '["插座", "台灯", "空调", "隔音"]', 'available', 4, NOW(), NOW()),
(1, 3, 'C05', 'independent', '独立包间', '["插座", "台灯", "空调", "隔音"]', 'available', 5, NOW(), NOW());

-- 插入会员卡数据
INSERT INTO `cards` (`name`, `card_type`, `area_type`, `price`, `original_price`, `times`, `hours`, `valid_days`, `description`, `is_active`, `is_special`, `sort`, `stock`, `created_at`, `updated_at`) VALUES
-- 次卡
('Light区10次卡', 'times', 'light', 50.00, 60.00, 10, NULL, 90, '适用于Light自修区，90天内使用完毕', 1, 0, 1, -1, NOW(), NOW()),
('Light区30次卡', 'times', 'light', 140.00, 180.00, 30, NULL, 180, '适用于Light自修区，180天内使用完毕', 1, 0, 2, -1, NOW(), NOW()),
('Peace区10次卡', 'times', 'peace', 60.00, 70.00, 10, NULL, 90, '适用于Peace自修区，90天内使用完毕', 1, 0, 3, -1, NOW(), NOW()),
('Peace区30次卡', 'times', 'peace', 180.00, 210.00, 30, NULL, 180, '适用于Peace自修区，180天内使用完毕', 1, 0, 4, -1, NOW(), NOW()),
('全区域20次卡', 'times', 'all', 150.00, 200.00, 20, NULL, 120, '全区域通用，120天内使用完毕', 1, 1, 5, -1, NOW(), NOW()),

-- 期限卡
('Light区30天畅学卡', 'period', 'light', 280.00, 360.00, NULL, NULL, 30, '30天内Light区不限次数使用', 1, 0, 6, -1, NOW(), NOW()),
('Light区90天畅学卡', 'period', 'light', 680.00, 900.00, NULL, NULL, 90, '90天内Light区不限次数使用', 1, 1, 7, -1, NOW(), NOW()),
('Peace区30天畅学卡', 'period', 'peace', 350.00, 420.00, NULL, NULL, 30, '30天内Peace区不限次数使用', 1, 0, 8, -1, NOW(), NOW()),
('Peace区90天畅学卡', 'period', 'peace', 850.00, 1050.00, NULL, NULL, 90, '90天内Peace区不限次数使用', 1, 1, 9, -1, NOW(), NOW()),
('全区域30天畅学卡', 'period', 'all', 600.00, 800.00, NULL, NULL, 30, '30天内全区域不限次数使用', 1, 1, 10, -1, NOW(), NOW()),

-- 小时卡
('Light区50小时卡', 'hours', 'light', 250.00, 300.00, NULL, 50.0, 180, '适用于Light自修区，180天内使用完毕', 1, 0, 11, -1, NOW(), NOW()),
('Light区100小时卡', 'hours', 'light', 450.00, 600.00, NULL, 100.0, 365, '适用于Light自修区，365天内使用完毕', 1, 0, 12, -1, NOW(), NOW()),
('Peace区50小时卡', 'hours', 'peace', 300.00, 350.00, NULL, 50.0, 180, '适用于Peace自修区，180天内使用完毕', 1, 0, 13, -1, NOW(), NOW()),
('全区域100小时卡', 'hours', 'all', 800.00, 1000.00, NULL, 100.0, 365, '全区域通用，365天内使用完毕', 1, 1, 14, -1, NOW(), NOW());

-- 插入公告数据
INSERT INTO `announcements` (`title`, `content`, `type`, `is_top`, `status`, `start_time`, `end_time`, `created_at`, `updated_at`) VALUES
('欢迎来到Echo自习室', 'Echo自习室为您提供24小时安静舒适的学习环境，祝您学习愉快！', 'notice', 1, 1, NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY), NOW(), NOW()),
('新用户优惠活动', '新用户首次购买会员卡享8折优惠，活动时间有限，快来参加吧！', 'activity', 1, 1, NOW(), DATE_ADD(NOW(), INTERVAL 15 DAY), NOW(), NOW()),
('场馆设施升级通知', '本月25日-27日将进行设施升级，部分区域暂停开放，敬请谅解。', 'maintenance', 0, 1, NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY), NOW(), NOW());

-- 插入优惠券数据
INSERT INTO `coupons` (`name`, `coupon_type`, `discount_amount`, `discount_percent`, `free_hours`, `min_amount`, `valid_days`, `total_count`, `received_count`, `used_count`, `description`, `start_time`, `end_time`, `is_active`, `created_at`, `updated_at`) VALUES
-- 立减券
('新用户专享券', 'discount', 10.00, NULL, NULL, 30.00, 30, 1000, 0, 0, '新用户首单立减10元，满30元可用', NOW(), DATE_ADD(NOW(), INTERVAL 90 DAY), 1, NOW(), NOW()),
('满50减15券', 'discount', 15.00, NULL, NULL, 50.00, 15, 500, 0, 0, '单笔订单满50元立减15元', NOW(), DATE_ADD(NOW(), INTERVAL 60 DAY), 1, NOW(), NOW()),
('满100减30券', 'discount', 30.00, NULL, NULL, 100.00, 30, 200, 0, 0, '单笔订单满100元立减30元，限量发放', NOW(), DATE_ADD(NOW(), INTERVAL 60 DAY), 1, NOW(), NOW()),
('满200减60券', 'discount', 60.00, NULL, NULL, 200.00, 30, 100, 0, 0, 'VIP专享，满200元立减60元', NOW(), DATE_ADD(NOW(), INTERVAL 90 DAY), 1, NOW(), NOW()),

-- 折扣券
('全场9折券', 'percent', NULL, 0.90, NULL, 0.00, 7, 2000, 0, 0, '全场通用9折优惠券，7天有效', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY), 1, NOW(), NOW()),
('全场8.5折券', 'percent', NULL, 0.85, NULL, 50.00, 15, 500, 0, 0, '满50元享8.5折优惠', NOW(), DATE_ADD(NOW(), INTERVAL 60 DAY), 1, NOW(), NOW()),
('全场8折券', 'percent', NULL, 0.80, NULL, 100.00, 30, 200, 0, 0, '满100元享8折优惠，限量发放', NOW(), DATE_ADD(NOW(), INTERVAL 90 DAY), 1, NOW(), NOW()),
('会员专属7.5折', 'percent', NULL, 0.75, NULL, 200.00, 60, 100, 0, 0, '会员专属，满200元享7.5折优惠', NOW(), DATE_ADD(NOW(), INTERVAL 120 DAY), 1, NOW(), NOW()),

-- 免费时长券（抵扣相应时长的费用）
('免费1小时券', 'free_time', NULL, NULL, 1.0, 0.00, 7, 3000, 0, 0, '抵扣1小时的费用（无门槛）', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY), 1, NOW(), NOW()),
('免费2小时券', 'free_time', NULL, NULL, 2.0, 0.00, 15, 1000, 0, 0, '抵扣2小时的费用（无门槛）', NOW(), DATE_ADD(NOW(), INTERVAL 60 DAY), 1, NOW(), NOW()),
('免费3小时券', 'free_time', NULL, NULL, 3.0, 10.00, 30, 500, 0, 0, '抵扣3小时的费用（满10元可用）', NOW(), DATE_ADD(NOW(), INTERVAL 90 DAY), 1, NOW(), NOW()),
('免费半天券', 'free_time', NULL, NULL, 4.0, 20.00, 30, 200, 0, 0, '抵扣4小时的费用（满20元可用）', NOW(), DATE_ADD(NOW(), INTERVAL 90 DAY), 1, NOW(), NOW());

-- 插入系统配置
INSERT INTO `configs` (`key`, `value`, `description`, `type`, `updated_at`) VALUES
('point_rules', '{"order": 10, "review": 5, "checkin": 2}', '积分规则配置', 'json', NOW()),
('refund_rules', '{"advance_hours": 2, "refund_rate": 0.8}', '退款规则配置', 'json', NOW()),
('booking_advance_days', '7', '可提前预约天数', 'number', NOW()),
('min_booking_hours', '1', '最小预约时长', 'number', NOW()),
('max_booking_hours', '12', '最大预约时长', 'number', NOW());

-- 更新场馆总座位数
UPDATE `venues` v SET v.total_seats = (
  SELECT COUNT(*) FROM `seats` WHERE venue_id = v.id
) WHERE v.id = 1;

-- 更新区域座位数
UPDATE `areas` a SET a.total_seats = (
  SELECT COUNT(*) FROM `seats` WHERE area_id = a.id
);

