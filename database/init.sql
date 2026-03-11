-- 创建数据库
CREATE DATABASE IF NOT EXISTS echo_study_room DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE echo_study_room;

-- 用户表
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  `openid` VARCHAR(64) NOT NULL COMMENT '微信OpenID',
  `unionid` VARCHAR(64) DEFAULT NULL COMMENT '微信UnionID',
  `nickname` VARCHAR(50) DEFAULT '新用户' COMMENT '用户昵称',
  `avatar_url` VARCHAR(255) DEFAULT '' COMMENT '头像URL',
  `gender` TINYINT DEFAULT 0 COMMENT '性别:0-未知,1-男,2-女',
  `phone` VARCHAR(11) DEFAULT NULL COMMENT '手机号',
  `points` INT DEFAULT 0 COMMENT '积分余额',
  `member_level` TINYINT DEFAULT 0 COMMENT '会员等级:0-普通,1-银卡,2-金卡,3-钻石卡',
  `status` TINYINT DEFAULT 1 COMMENT '账号状态:1-正常,0-禁用',
  `created_at` DATETIME NOT NULL COMMENT '注册时间',
  `updated_at` DATETIME NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_openid` (`openid`),
  KEY `idx_phone` (`phone`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- 场馆表
CREATE TABLE IF NOT EXISTS `venues` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '场馆ID',
  `name` VARCHAR(100) NOT NULL COMMENT '场馆名称',
  `address` VARCHAR(255) NOT NULL COMMENT '详细地址',
  `latitude` DECIMAL(10,7) DEFAULT NULL COMMENT '纬度',
  `longitude` DECIMAL(10,7) DEFAULT NULL COMMENT '经度',
  `phone` VARCHAR(20) DEFAULT NULL COMMENT '联系电话',
  `business_hours` VARCHAR(50) DEFAULT '00:00-24:00' COMMENT '营业时间',
  `images` TEXT COMMENT '场馆图片(JSON数组)',
  `facilities` TEXT COMMENT '场馆设施(JSON数组)',
  `total_seats` INT DEFAULT 0 COMMENT '总座位数',
  `description` TEXT COMMENT '场馆介绍',
  `status` TINYINT DEFAULT 1 COMMENT '营业状态:1-营业中,0-停业',
  `created_at` DATETIME NOT NULL COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='场馆表';

-- 区域表
CREATE TABLE IF NOT EXISTS `areas` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '区域ID',
  `venue_id` INT NOT NULL COMMENT '所属场馆ID',
  `name` VARCHAR(50) NOT NULL COMMENT '区域名称',
  `description` VARCHAR(255) DEFAULT NULL COMMENT '区域描述',
  `price_per_hour` DECIMAL(10,2) NOT NULL COMMENT '小时价格',
  `image` VARCHAR(255) DEFAULT NULL COMMENT '区域图片',
  `total_seats` INT DEFAULT 0 COMMENT '区域座位数',
  `sort` INT DEFAULT 0 COMMENT '排序',
  `status` TINYINT DEFAULT 1 COMMENT '状态:1-开放,0-关闭',
  `created_at` DATETIME NOT NULL COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_venue_id` (`venue_id`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='区域表';

-- 座位表
CREATE TABLE IF NOT EXISTS `seats` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '座位ID',
  `venue_id` INT NOT NULL COMMENT '所属场馆ID',
  `area_id` INT NOT NULL COMMENT '所属区域ID',
  `seat_number` VARCHAR(20) NOT NULL COMMENT '座位编号',
  `seat_type` ENUM('normal', 'vip', 'independent') DEFAULT 'normal' COMMENT '座位类型',
  `position_x` INT DEFAULT 0 COMMENT 'X坐标',
  `position_y` INT DEFAULT 0 COMMENT 'Y坐标',
  `position_desc` VARCHAR(100) DEFAULT NULL COMMENT '位置描述',
  `facilities` TEXT COMMENT '座位设施(JSON数组)',
  `image` VARCHAR(255) DEFAULT NULL COMMENT '座位图片',
  `status` ENUM('available', 'occupied', 'maintenance') DEFAULT 'available' COMMENT '座位状态',
  `sort` INT DEFAULT 0 COMMENT '排序',
  `created_at` DATETIME NOT NULL COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_venue_id` (`venue_id`),
  KEY `idx_area_id` (`area_id`),
  KEY `idx_status` (`status`),
  KEY `idx_venue_seat` (`venue_id`, `seat_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='座位表';

-- 订单表
CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '订单ID',
  `order_no` VARCHAR(32) NOT NULL COMMENT '订单号',
  `user_id` INT NOT NULL COMMENT '用户ID',
  `venue_id` INT NOT NULL COMMENT '场馆ID',
  `area_id` INT NOT NULL COMMENT '区域ID',
  `seat_id` INT DEFAULT NULL COMMENT '座位ID',
  `booking_type` ENUM('online', 'direct') DEFAULT 'online' COMMENT '预约类型',
  `start_time` DATETIME NOT NULL COMMENT '开始时间',
  `end_time` DATETIME NOT NULL COMMENT '结束时间',
  `duration` DECIMAL(5,1) NOT NULL COMMENT '时长(小时)',
  `price` DECIMAL(10,2) NOT NULL COMMENT '订单金额',
  `payment_method` ENUM('wechat', 'card') DEFAULT 'wechat' COMMENT '支付方式',
  `card_id` INT DEFAULT NULL COMMENT '会员卡ID',
  `status` ENUM('unpaid', 'paid', 'using', 'completed', 'cancelled', 'refunded') DEFAULT 'unpaid' COMMENT '订单状态',
  `checkin_time` DATETIME DEFAULT NULL COMMENT '入座时间',
  `checkout_time` DATETIME DEFAULT NULL COMMENT '离座时间',
  `cancel_reason` VARCHAR(255) DEFAULT NULL COMMENT '取消原因',
  `refund_amount` DECIMAL(10,2) DEFAULT NULL COMMENT '退款金额',
  `remark` TEXT COMMENT '备注',
  `created_at` DATETIME NOT NULL COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_order_no` (`order_no`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_venue_id` (`venue_id`),
  KEY `idx_status` (`status`),
  KEY `idx_start_time` (`start_time`),
  KEY `idx_user_status` (`user_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='订单表';

-- 会员卡表
CREATE TABLE IF NOT EXISTS `cards` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '卡片ID',
  `name` VARCHAR(100) NOT NULL COMMENT '卡片名称',
  `card_type` ENUM('times', 'period', 'hours') NOT NULL COMMENT '卡片类型',
  `area_type` ENUM('all', 'light', 'peace', 'independent', 'meeting') DEFAULT 'all' COMMENT '适用区域',
  `price` DECIMAL(10,2) NOT NULL COMMENT '售价',
  `original_price` DECIMAL(10,2) DEFAULT NULL COMMENT '原价',
  `times` INT DEFAULT NULL COMMENT '包含次数(次卡)',
  `hours` DECIMAL(10,1) DEFAULT NULL COMMENT '包含小时数(小时卡)',
  `valid_days` INT DEFAULT NULL COMMENT '有效天数(期限卡)',
  `description` TEXT COMMENT '使用说明',
  `is_active` TINYINT DEFAULT 1 COMMENT '是否上架:1-上架,0-下架',
  `is_special` TINYINT DEFAULT 0 COMMENT '特殊活动卡:1-是,0-否',
  `sort` INT DEFAULT 0 COMMENT '排序',
  `stock` INT DEFAULT -1 COMMENT '库存:-1表示无限',
  `sold_count` INT DEFAULT 0 COMMENT '已售数量',
  `created_at` DATETIME NOT NULL COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_card_type` (`card_type`),
  KEY `idx_area_type` (`area_type`),
  KEY `idx_is_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='会员卡表';

-- 用户会员卡表
CREATE TABLE IF NOT EXISTS `user_cards` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '用户卡ID',
  `user_id` INT NOT NULL COMMENT '用户ID',
  `card_id` INT NOT NULL COMMENT '卡片ID',
  `order_no` VARCHAR(32) NOT NULL COMMENT '购买订单号',
  `remaining_times` INT DEFAULT 0 COMMENT '剩余次数',
  `remaining_hours` DECIMAL(10,1) DEFAULT 0 COMMENT '剩余小时数',
  `activated_at` DATETIME DEFAULT NULL COMMENT '激活时间',
  `expire_at` DATETIME DEFAULT NULL COMMENT '过期时间',
  `status` ENUM('inactive', 'active', 'expired', 'exhausted') DEFAULT 'inactive' COMMENT '卡片状态',
  `created_at` DATETIME NOT NULL COMMENT '购买时间',
  `updated_at` DATETIME NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_card_id` (`card_id`),
  KEY `idx_status` (`status`),
  KEY `idx_user_status` (`user_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户会员卡表';

-- 优惠券表
CREATE TABLE IF NOT EXISTS `coupons` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '优惠券ID',
  `name` VARCHAR(100) NOT NULL COMMENT '优惠券名称',
  `coupon_type` ENUM('discount', 'percent', 'free_time') NOT NULL COMMENT '优惠类型',
  `discount_amount` DECIMAL(10,2) DEFAULT NULL COMMENT '优惠金额',
  `discount_percent` DECIMAL(5,2) DEFAULT NULL COMMENT '折扣比例',
  `free_hours` DECIMAL(5,1) DEFAULT NULL COMMENT '免费时长',
  `min_amount` DECIMAL(10,2) DEFAULT 0 COMMENT '最低消费',
  `valid_days` INT NOT NULL COMMENT '有效天数',
  `total_count` INT DEFAULT -1 COMMENT '发放总数:-1表示无限',
  `received_count` INT DEFAULT 0 COMMENT '已领取数量',
  `used_count` INT DEFAULT 0 COMMENT '已使用数量',
  `description` TEXT COMMENT '使用说明',
  `start_time` DATETIME DEFAULT NULL COMMENT '活动开始时间',
  `end_time` DATETIME DEFAULT NULL COMMENT '活动结束时间',
  `is_active` TINYINT DEFAULT 1 COMMENT '是否有效:1-有效,0-失效',
  `created_at` DATETIME NOT NULL COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_coupon_type` (`coupon_type`),
  KEY `idx_is_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='优惠券表';

-- 用户优惠券表
CREATE TABLE IF NOT EXISTS `user_coupons` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '记录ID',
  `user_id` INT NOT NULL COMMENT '用户ID',
  `coupon_id` INT NOT NULL COMMENT '优惠券ID',
  `order_id` INT DEFAULT NULL COMMENT '使用订单ID',
  `status` ENUM('unused', 'used', 'expired') DEFAULT 'unused' COMMENT '状态',
  `received_at` DATETIME NOT NULL COMMENT '领取时间',
  `used_at` DATETIME DEFAULT NULL COMMENT '使用时间',
  `expire_at` DATETIME NOT NULL COMMENT '过期时间',
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_coupon_id` (`coupon_id`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户优惠券表';

-- 公告表
CREATE TABLE IF NOT EXISTS `announcements` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '公告ID',
  `title` VARCHAR(200) NOT NULL COMMENT '公告标题',
  `content` TEXT NOT NULL COMMENT '公告内容',
  `type` ENUM('notice', 'activity', 'maintenance') DEFAULT 'notice' COMMENT '公告类型',
  `is_top` TINYINT DEFAULT 0 COMMENT '是否置顶:1-置顶,0-不置顶',
  `status` TINYINT DEFAULT 1 COMMENT '状态:1-发布,0-草稿',
  `start_time` DATETIME DEFAULT NULL COMMENT '开始时间',
  `end_time` DATETIME DEFAULT NULL COMMENT '结束时间',
  `created_at` DATETIME NOT NULL COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_type` (`type`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='公告表';

-- 评价表
CREATE TABLE IF NOT EXISTS `reviews` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '评价ID',
  `user_id` INT NOT NULL COMMENT '用户ID',
  `order_id` INT NOT NULL COMMENT '订单ID',
  `venue_id` INT NOT NULL COMMENT '场馆ID',
  `rating` TINYINT NOT NULL COMMENT '评分:1-5星',
  `content` TEXT COMMENT '评价内容',
  `images` TEXT COMMENT '评价图片(JSON数组)',
  `tags` VARCHAR(255) DEFAULT NULL COMMENT '评价标签',
  `likes_count` INT DEFAULT 0 COMMENT '点赞数',
  `reply` TEXT COMMENT '商家回复',
  `reply_time` DATETIME DEFAULT NULL COMMENT '回复时间',
  `status` TINYINT DEFAULT 1 COMMENT '状态:1-显示,0-隐藏',
  `created_at` DATETIME NOT NULL COMMENT '评价时间',
  `updated_at` DATETIME NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_order_id` (`order_id`),
  KEY `idx_venue_id` (`venue_id`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评价表';

-- 积分记录表
CREATE TABLE IF NOT EXISTS `point_logs` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '记录ID',
  `user_id` INT NOT NULL COMMENT '用户ID',
  `points` INT NOT NULL COMMENT '积分变动',
  `type` ENUM('earn', 'spend') NOT NULL COMMENT '类型',
  `source` VARCHAR(50) NOT NULL COMMENT '来源',
  `related_id` INT DEFAULT NULL COMMENT '关联ID',
  `description` VARCHAR(255) DEFAULT NULL COMMENT '描述',
  `balance` INT NOT NULL COMMENT '余额',
  `created_at` DATETIME NOT NULL COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_type` (`type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='积分记录表';

-- 系统配置表
CREATE TABLE IF NOT EXISTS `configs` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '配置ID',
  `key` VARCHAR(100) NOT NULL COMMENT '配置键',
  `value` TEXT NOT NULL COMMENT '配置值',
  `description` VARCHAR(255) DEFAULT NULL COMMENT '描述',
  `type` VARCHAR(20) DEFAULT 'string' COMMENT '数据类型',
  `updated_at` DATETIME NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_key` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='系统配置表';

