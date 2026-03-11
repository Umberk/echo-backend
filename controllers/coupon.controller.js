/**
 * 优惠券控制器
 */
const { pool } = require('../config/database');
const { success, error } = require('../utils/response');

/**
 * 获取优惠券列表（可领取的优惠券）
 */
exports.getCouponList = async (req, res) => {
  try {
    const userId = req.user.userId;
    
    console.log('[获取优惠券列表] 用户ID:', userId);
    
    // 查询有效的优惠券
    const query = `
      SELECT 
        c.*,
        CASE 
          WHEN c.total_count = -1 THEN '无限'
          ELSE CONCAT(c.total_count - c.received_count, '张')
        END AS remaining_stock,
        EXISTS(
          SELECT 1 FROM user_coupons uc 
          WHERE uc.coupon_id = c.id 
          AND uc.user_id = ?
          AND uc.status = 'unused'
        ) AS has_received
      FROM coupons c
      WHERE c.is_active = 1
      AND (c.start_time IS NULL OR c.start_time <= NOW())
      AND (c.end_time IS NULL OR c.end_time >= NOW())
      AND (c.total_count = -1 OR c.received_count < c.total_count)
      ORDER BY 
        CASE c.coupon_type
          WHEN 'discount' THEN 1
          WHEN 'percent' THEN 2
          WHEN 'free_time' THEN 3
        END,
        c.discount_amount DESC,
        c.discount_percent ASC,
        c.free_hours DESC
    `;
    
    const [coupons] = await pool.query(query, [userId]);
    
    console.log(`[获取优惠券列表] 找到 ${coupons.length} 张优惠券`);
    
    return success(res, {
      coupons,
      total: coupons.length
    }, '获取成功');
    
  } catch (err) {
    console.error('[获取优惠券列表] 错误:', err);
    return error(res, '获取优惠券列表失败', 500);
  }
};

/**
 * 领取优惠券
 */
exports.receiveCoupon = async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const userId = req.user.userId;
    const { couponId } = req.body;
    
    if (!couponId) {
      return error(res, '优惠券ID不能为空', 400);
    }
    
    console.log('[领取优惠券] 用户ID:', userId, '优惠券ID:', couponId);
    
    await connection.beginTransaction();
    
    // 查询优惠券信息
    const [coupons] = await connection.query(
      `SELECT * FROM coupons WHERE id = ? AND is_active = 1`,
      [couponId]
    );
    
    if (coupons.length === 0) {
      await connection.rollback();
      return error(res, '优惠券不存在或已下架', 404);
    }
    
    const coupon = coupons[0];
    
    // 检查活动时间
    const now = new Date();
    if (coupon.start_time && new Date(coupon.start_time) > now) {
      await connection.rollback();
      return error(res, '活动还未开始', 400);
    }
    
    if (coupon.end_time && new Date(coupon.end_time) < now) {
      await connection.rollback();
      return error(res, '活动已结束', 400);
    }
    
    // 检查库存
    if (coupon.total_count !== -1 && coupon.received_count >= coupon.total_count) {
      await connection.rollback();
      return error(res, '优惠券已被领完', 400);
    }
    
    // 检查是否已领取过（未使用的）
    const [existingCoupons] = await connection.query(
      `SELECT id FROM user_coupons 
       WHERE user_id = ? AND coupon_id = ? AND status = 'unused'`,
      [userId, couponId]
    );
    
    if (existingCoupons.length > 0) {
      await connection.rollback();
      return error(res, '您已领取过该优惠券', 400);
    }
    
    // 计算过期时间
    const expireAt = new Date();
    expireAt.setDate(expireAt.getDate() + coupon.valid_days);
    
    // 领取优惠券
    const [result] = await connection.query(
      `INSERT INTO user_coupons (user_id, coupon_id, status, received_at, expire_at)
       VALUES (?, ?, 'unused', NOW(), ?)`,
      [userId, couponId, expireAt]
    );
    
    // 更新优惠券领取数量
    await connection.query(
      `UPDATE coupons SET received_count = received_count + 1 WHERE id = ?`,
      [couponId]
    );
    
    await connection.commit();
    
    console.log('[领取优惠券] 成功, 用户优惠券ID:', result.insertId);
    
    return success(res, {
      userCouponId: result.insertId,
      expireAt
    }, '领取成功');
    
  } catch (err) {
    await connection.rollback();
    console.error('[领取优惠券] 错误:', err);
    return error(res, '领取优惠券失败', 500);
  } finally {
    connection.release();
  }
};

/**
 * 获取我的优惠券
 */
exports.getMyCoupons = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { status } = req.query; // unused, used, expired
    
    console.log('[我的优惠券] 用户ID:', userId, '状态:', status);
    
    let query = `
      SELECT 
        uc.*,
        c.name,
        c.coupon_type,
        c.discount_amount,
        c.discount_percent,
        c.free_hours,
        c.min_amount,
        c.description,
        o.order_no,
        o.created_at AS used_order_time
      FROM user_coupons uc
      LEFT JOIN coupons c ON uc.coupon_id = c.id
      LEFT JOIN orders o ON uc.order_id = o.id
      WHERE uc.user_id = ?
    `;
    
    const params = [userId];
    
    // 按状态筛选
    if (status && ['unused', 'used', 'expired'].includes(status)) {
      query += ` AND uc.status = ?`;
      params.push(status);
    }
    
    query += `
      ORDER BY 
        CASE uc.status
          WHEN 'unused' THEN 1
          WHEN 'used' THEN 2
          WHEN 'expired' THEN 3
        END,
        uc.expire_at ASC,
        uc.received_at DESC
    `;
    
    const [coupons] = await pool.query(query, params);
    
    // 自动更新过期优惠券状态
    const expiredIds = coupons
      .filter(c => c.status === 'unused' && new Date(c.expire_at) < new Date())
      .map(c => c.id);
    
    if (expiredIds.length > 0) {
      await pool.query(
        `UPDATE user_coupons SET status = 'expired' WHERE id IN (?)`,
        [expiredIds]
      );
      
      // 重新查询更新后的数据
      const [updatedCoupons] = await pool.query(query, params);
      
      console.log(`[我的优惠券] 自动更新了 ${expiredIds.length} 张过期优惠券`);
      
      return success(res, {
        coupons: updatedCoupons,
        total: updatedCoupons.length
      }, '获取成功');
    }
    
    console.log(`[我的优惠券] 找到 ${coupons.length} 张优惠券`);
    
    return success(res, {
      coupons,
      total: coupons.length
    }, '获取成功');
    
  } catch (err) {
    console.error('[我的优惠券] 错误:', err);
    return error(res, '获取我的优惠券失败', 500);
  }
};

/**
 * 获取可用优惠券（下单时使用）
 */
exports.getAvailableCoupons = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { amount } = req.query; // 订单金额
    
    if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
      return error(res, '订单金额无效', 400);
    }
    
    const orderAmount = parseFloat(amount);
    
    console.log('[可用优惠券] 用户ID:', userId, '订单金额:', orderAmount);
    
    // 查询用户的未使用优惠券
    const query = `
      SELECT 
        uc.*,
        c.name,
        c.coupon_type,
        c.discount_amount,
        c.discount_percent,
        c.free_hours,
        c.min_amount,
        c.description
      FROM user_coupons uc
      LEFT JOIN coupons c ON uc.coupon_id = c.id
      WHERE uc.user_id = ?
      AND uc.status = 'unused'
      AND uc.expire_at > NOW()
      AND c.min_amount <= ?
      ORDER BY 
        CASE c.coupon_type
          WHEN 'discount' THEN c.discount_amount
          WHEN 'percent' THEN (? * (1 - c.discount_percent))
          WHEN 'free_time' THEN c.free_hours * 6
        END DESC
    `;
    
    const [coupons] = await pool.query(query, [userId, orderAmount, orderAmount]);
    
    console.log(`[可用优惠券] 找到 ${coupons.length} 张可用优惠券`);
    
    return success(res, {
      coupons,
      total: coupons.length
    }, '获取成功');
    
  } catch (err) {
    console.error('[可用优惠券] 错误:', err);
    return error(res, '获取可用优惠券失败', 500);
  }
};

/**
 * 获取优惠券详情
 */
exports.getCouponDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    
    if (!id) {
      return error(res, '优惠券ID不能为空', 400);
    }
    
    console.log('[优惠券详情] ID:', id);
    
    // 查询优惠券信息
    const query = `
      SELECT 
        c.*,
        CASE 
          WHEN c.total_count = -1 THEN '无限'
          ELSE CONCAT(c.total_count - c.received_count, '张')
        END AS remaining_stock,
        EXISTS(
          SELECT 1 FROM user_coupons uc 
          WHERE uc.coupon_id = c.id 
          AND uc.user_id = ?
          AND uc.status = 'unused'
        ) AS has_received
      FROM coupons c
      WHERE c.id = ?
    `;
    
    const [coupons] = await pool.query(query, [userId, id]);
    
    if (coupons.length === 0) {
      return error(res, '优惠券不存在', 404);
    }
    
    return success(res, coupons[0], '获取成功');
    
  } catch (err) {
    console.error('[优惠券详情] 错误:', err);
    return error(res, '获取优惠券详情失败', 500);
  }
};

/**
 * 使用优惠券（由订单创建接口调用）
 */
exports.useCoupon = async (connection, userId, userCouponId, orderId) => {
  try {
    console.log('[使用优惠券] 用户ID:', userId, '用户优惠券ID:', userCouponId, '订单ID:', orderId);
    
    // 查询优惠券信息
    const [userCoupons] = await connection.query(
      `SELECT uc.*, c.* 
       FROM user_coupons uc
       LEFT JOIN coupons c ON uc.coupon_id = c.id
       WHERE uc.id = ? AND uc.user_id = ?`,
      [userCouponId, userId]
    );
    
    if (userCoupons.length === 0) {
      throw new Error('优惠券不存在');
    }
    
    const userCoupon = userCoupons[0];
    
    // 检查优惠券状态
    if (userCoupon.status !== 'unused') {
      throw new Error('优惠券已使用或已过期');
    }
    
    // 检查过期时间
    if (new Date(userCoupon.expire_at) < new Date()) {
      throw new Error('优惠券已过期');
    }
    
    // 标记优惠券为已使用
    await connection.query(
      `UPDATE user_coupons 
       SET status = 'used', order_id = ?, used_at = NOW()
       WHERE id = ?`,
      [orderId, userCouponId]
    );
    
    // 更新优惠券使用计数
    await connection.query(
      `UPDATE coupons SET used_count = used_count + 1 WHERE id = ?`,
      [userCoupon.coupon_id]
    );
    
    console.log('[使用优惠券] 成功');
    
    return {
      couponType: userCoupon.coupon_type,
      discountAmount: userCoupon.discount_amount,
      discountPercent: userCoupon.discount_percent,
      freeHours: userCoupon.free_hours,
      minAmount: userCoupon.min_amount
    };
    
  } catch (err) {
    console.error('[使用优惠券] 错误:', err);
    throw err;
  }
};

/**
 * 计算优惠券折扣
 */
exports.calculateCouponDiscount = (couponData, originalAmount, duration) => {
  try {
    let discount = 0;
    let newAmount = originalAmount;
    let newDuration = duration;
    
    switch (couponData.couponType) {
      case 'discount':
        // 立减券：直接减少金额
        discount = parseFloat(couponData.discountAmount);
        newAmount = Math.max(0, originalAmount - discount);
        break;
        
      case 'percent':
        // 折扣券：按比例折扣
        const percent = parseFloat(couponData.discountPercent);
        newAmount = originalAmount * percent;
        discount = originalAmount - newAmount;
        break;
        
      case 'free_time':
        // 免费时长券：抵扣相应时长的费用，时长不变
        const freeHours = parseFloat(couponData.freeHours);
        // 计算每小时的单价
        const pricePerHour = originalAmount / duration;
        // 计算免费时长的价值（最多不超过订单总额）
        const freeAmount = Math.min(pricePerHour * freeHours, originalAmount);
        // 从订单金额中减去免费时长的价值
        newAmount = Math.max(0, originalAmount - freeAmount);
        discount = freeAmount;
        // 时长不变，用户预约多久就是多久
        newDuration = duration;
        break;
    }
    
    return {
      originalAmount,
      discount,
      finalAmount: newAmount,
      originalDuration: duration,
      finalDuration: newDuration
    };
    
  } catch (err) {
    console.error('[计算优惠券折扣] 错误:', err);
    return {
      originalAmount,
      discount: 0,
      finalAmount: originalAmount,
      originalDuration: duration,
      finalDuration: duration
    };
  }
};


