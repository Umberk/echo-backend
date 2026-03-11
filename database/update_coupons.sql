-- 更新优惠券描述（修复免费时长券的说明）
USE echo_study_room;

UPDATE coupons SET description = '抵扣1小时的费用（无门槛）' WHERE name = '免费1小时券';
UPDATE coupons SET description = '抵扣2小时的费用（无门槛）' WHERE name = '免费2小时券';
UPDATE coupons SET description = '抵扣3小时的费用（满10元可用）' WHERE name = '免费3小时券';
UPDATE coupons SET description = '抵扣4小时的费用（满20元可用）' WHERE name = '免费半天券';

-- 验证更新结果
SELECT id, name, coupon_type, free_hours, min_amount, description FROM coupons WHERE coupon_type = 'free_time';
















