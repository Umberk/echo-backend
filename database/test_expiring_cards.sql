-- 测试会员卡到期提醒功能的SQL脚本
-- 用于创建7天内即将过期的测试会员卡

USE echo_study_room;

-- 1. 确保存在测试用户
INSERT INTO users (openid, nickname, avatar_url, created_at, updated_at)
SELECT 'test_user_fixed', '测试用户', '', NOW(), NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE openid = 'test_user_fixed'
);

-- 2. 获取测试用户的ID
SET @test_user_id = (SELECT id FROM users WHERE openid = 'test_user_fixed' LIMIT 1);

SELECT CONCAT('将使用测试用户ID: ', @test_user_id) as info;

-- 3. 清理旧的测试数据（可选）
DELETE FROM user_cards WHERE order_no LIKE 'TEST%';

-- 4. 插入测试会员卡数据

-- 4.1 插入一张明天过期的次卡（最紧急）
INSERT INTO user_cards 
(user_id, card_id, order_no, remaining_times, remaining_hours, expire_at, status, activated_at, created_at, updated_at)
VALUES 
(@test_user_id, 1, CONCAT('TEST', UNIX_TIMESTAMP()), 5, 0, DATE_ADD(NOW(), INTERVAL 1 DAY), 'active', NOW(), NOW(), NOW());

-- 4.2 插入一张3天后过期的小时卡
INSERT INTO user_cards 
(user_id, card_id, order_no, remaining_times, remaining_hours, expire_at, status, activated_at, created_at, updated_at)
VALUES 
(@test_user_id, 7, CONCAT('TEST', UNIX_TIMESTAMP() + 1), 0, 20, DATE_ADD(NOW(), INTERVAL 3 DAY), 'active', NOW(), NOW(), NOW());

-- 4.3 插入一张5天后过期的期限卡
INSERT INTO user_cards 
(user_id, card_id, order_no, remaining_times, remaining_hours, expire_at, status, activated_at, created_at, updated_at)
VALUES 
(@test_user_id, 8, CONCAT('TEST', UNIX_TIMESTAMP() + 2), 0, 0, DATE_ADD(NOW(), INTERVAL 5 DAY), 'active', NOW(), NOW(), NOW());

-- 4.4 插入一张7天后过期的次卡（临界值）
INSERT INTO user_cards 
(user_id, card_id, order_no, remaining_times, remaining_hours, expire_at, status, activated_at, created_at, updated_at)
VALUES 
(@test_user_id, 2, CONCAT('TEST', UNIX_TIMESTAMP() + 3), 3, 0, DATE_ADD(NOW(), INTERVAL 7 DAY), 'active', NOW(), NOW(), NOW());

-- 4.5 插入一张8天后过期的卡（不应该触发提醒，用于验证逻辑）
INSERT INTO user_cards 
(user_id, card_id, order_no, remaining_times, remaining_hours, expire_at, status, activated_at, created_at, updated_at)
VALUES 
(@test_user_id, 3, CONCAT('TEST', UNIX_TIMESTAMP() + 4), 10, 0, DATE_ADD(NOW(), INTERVAL 8 DAY), 'active', NOW(), NOW(), NOW());

-- 5. 查询验证
SELECT '====== 插入的测试会员卡 ======' as info;
SELECT 
    uc.id,
    uc.user_id,
    u.openid,
    u.nickname,
    c.name as card_name,
    uc.order_no,
    uc.remaining_times,
    uc.remaining_hours,
    uc.expire_at,
    DATEDIFF(uc.expire_at, NOW()) as days_left,
    CASE 
        WHEN DATEDIFF(uc.expire_at, NOW()) <= 7 AND DATEDIFF(uc.expire_at, NOW()) > 0 THEN '✅ 会触发提醒'
        ELSE '❌ 不会触发提醒'
    END as will_alert,
    uc.status
FROM user_cards uc
LEFT JOIN users u ON uc.user_id = u.id
LEFT JOIN cards c ON uc.card_id = c.id
WHERE uc.order_no LIKE 'TEST%'
ORDER BY uc.expire_at;

-- 6. 汇总信息
SELECT '====== 测试数据汇总 ======' as info;
SELECT 
    COUNT(*) as total_cards,
    SUM(CASE WHEN DATEDIFF(expire_at, NOW()) <= 7 AND DATEDIFF(expire_at, NOW()) > 0 THEN 1 ELSE 0 END) as expiring_soon_count
FROM user_cards 
WHERE order_no LIKE 'TEST%' AND user_id = @test_user_id;

-- 清理测试数据的SQL（测试完成后使用）
-- DELETE FROM user_cards WHERE order_no LIKE 'TEST%';
