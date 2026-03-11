-- 创建管理员表
USE echo_study_room;

CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '管理员ID',
  `username` VARCHAR(50) NOT NULL COMMENT '用户名',
  `password` VARCHAR(255) NOT NULL COMMENT '密码（加密）',
  `name` VARCHAR(50) DEFAULT NULL COMMENT '姓名',
  `phone` VARCHAR(11) DEFAULT NULL COMMENT '手机号',
  `avatar` VARCHAR(255) DEFAULT NULL COMMENT '头像',
  `role` ENUM('admin', 'super_admin') DEFAULT 'admin' COMMENT '角色',
  `status` TINYINT DEFAULT 1 COMMENT '状态:1-正常,0-禁用',
  `last_login_at` DATETIME DEFAULT NULL COMMENT '最后登录时间',
  `created_at` DATETIME NOT NULL COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商家管理员表';

-- 插入默认管理员（密码：admin123，已使用bcrypt加密）
-- 注意：这是 'admin123' 的bcrypt hash
INSERT INTO `admins` (`username`, `password`, `name`, `role`, `status`, `created_at`, `updated_at`) 
VALUES ('admin', '$2a$10$YQWz5kj9Y5xqX.JvK7KqDeDZGqK7qGy8W6QZ3Y9p6xVxQZ3Y9p6xV', 'Echo管理员', 'super_admin', 1, NOW(), NOW())
ON DUPLICATE KEY UPDATE updated_at = NOW();

-- 查询验证
SELECT id, username, name, role, status FROM admins;












