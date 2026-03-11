-- 修复会员卡用户ID不匹配的问题
-- 将所有会员卡统一绑定到固定的测试用户

USE echo_study_room;

-- 1. 查看当前用户和会员卡情况
SELECT '====== 当前用户列表 ======' as info;
SELECT id, openid, nickname, created_at FROM users ORDER BY id;

SELECT '====== 当前会员卡列表 ======' as info;
SELECT id, user_id, card_id, order_no, remaining_times, remaining_hours, status FROM user_cards ORDER BY id;

-- 2. 查找或创建测试用户
-- 如果不存在openid='test_user_fixed'的用户，先创建
INSERT INTO users (openid, nickname, avatar_url, created_at, updated_at)
SELECT 'test_user_fixed', '测试用户', '', NOW(), NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE openid = 'test_user_fixed'
);

-- 3. 获取测试用户的ID
SET @test_user_id = (SELECT id FROM users WHERE openid = 'test_user_fixed' LIMIT 1);

SELECT CONCAT('测试用户ID: ', @test_user_id) as info;

-- 4. 将所有TEST开头的会员卡绑定到测试用户
UPDATE user_cards 
SET user_id = @test_user_id,
    updated_at = NOW()
WHERE order_no LIKE 'TEST%';

-- 5. 可选：将所有会员卡都绑定到测试用户（如果需要）
-- 取消下面的注释来执行
-- UPDATE user_cards 
-- SET user_id = @test_user_id,
--     updated_at = NOW();

-- 6. 验证更新结果
SELECT '====== 更新后的会员卡列表 ======' as info;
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
    uc.status
FROM user_cards uc
LEFT JOIN users u ON uc.user_id = u.id
LEFT JOIN cards c ON uc.card_id = c.id
ORDER BY uc.id;

