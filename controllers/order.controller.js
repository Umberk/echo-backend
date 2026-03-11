const { success, error } = require('../utils/response');
const { pool } = require('../config/database');
const moment = require('moment');
const couponController = require('./coupon.controller');

/**
 * 生成订单号
 */
function generateOrderNo() {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `ORD${timestamp}${random}`;
}

/**
 * 创建订单
 */
async function createOrder(req, res) {
  const connection = await pool.getConnection();
  
  try {
    const userId = req.user.userId;
    const {
      venueId,
      areaId,
      seatId,
      bookingType,
      startTime,
      endTime,
      paymentMethod,
      userCardId,  // 用户会员卡ID
      userCouponId // 用户优惠券ID
    } = req.body;

    // 验证必要参数
    if (!venueId || !areaId || !startTime || !endTime) {
      return error(res, '缺少必要参数');
    }

    await connection.beginTransaction();

    // 计算时长（小时）
    const start = moment(startTime);
    const end = moment(endTime);
    const duration = end.diff(start, 'hours', true);

    if (duration <= 0) {
      await connection.rollback();
      return error(res, '结束时间必须大于开始时间');
    }

    // 获取区域信息和价格
    const [areas] = await connection.query(
      'SELECT * FROM areas WHERE id = ? AND venue_id = ?',
      [areaId, venueId]
    );

    if (areas.length === 0) {
      await connection.rollback();
      return error(res, '区域不存在');
    }

    const area = areas[0];
    const price = (area.price_per_hour * duration).toFixed(2);

    // 如果指定了座位，检查座位是否可用
    if (seatId) {
      // 检查座位是否存在且可用
      const [seats] = await connection.query(
        'SELECT * FROM seats WHERE id = ? AND venue_id = ? AND area_id = ? AND status = "available"',
        [seatId, venueId, areaId]
      );

      if (seats.length === 0) {
        await connection.rollback();
        return error(res, '座位不可用');
      }

      // 检查该座位在该时间段是否已被预订
      const [conflicts] = await connection.query(
        `SELECT id FROM orders 
        WHERE seat_id = ? 
          AND status IN ('paid', 'using')
          AND (
            (start_time <= ? AND end_time > ?) OR
            (start_time < ? AND end_time >= ?) OR
            (start_time >= ? AND end_time <= ?)
          )`,
        [seatId, startTime, startTime, endTime, endTime, startTime, endTime]
      );

      if (conflicts.length > 0) {
        await connection.rollback();
        return error(res, '该座位在该时间段已被预订');
      }
    }

    // 处理会员卡支付
    let orderStatus = 'unpaid';
    let actualPrice = parseFloat(price);
    let finalDuration = duration;
    let couponDiscount = 0;
    let usedCoupon = null;

    if (paymentMethod === 'card' && userCardId) {
      // 查询用户会员卡
      const [userCards] = await connection.query(
        `SELECT uc.*, c.card_type, c.area_type 
        FROM user_cards uc
        LEFT JOIN cards c ON uc.card_id = c.id
        WHERE uc.id = ? AND uc.user_id = ?`,
        [userCardId, userId]
      );

      if (userCards.length === 0) {
        await connection.rollback();
        return error(res, '会员卡不存在');
      }

      const userCard = userCards[0];

      // 检查会员卡状态
      if (userCard.status === 'expired') {
        await connection.rollback();
        return error(res, '会员卡已过期');
      }

      if (userCard.status === 'exhausted') {
        await connection.rollback();
        return error(res, '会员卡已用完');
      }

      // 检查适用区域
      if (userCard.area_type !== 'all') {
        // 查询区域类型
        const [areas] = await connection.query(
          'SELECT * FROM areas WHERE id = ?',
          [areaId]
        );

        if (areas.length > 0) {
          const areaName = areas[0].name.toLowerCase();
          if (userCard.area_type === 'light' && !areaName.includes('light')) {
            await connection.rollback();
            return error(res, '此会员卡不适用于该区域');
          }
          if (userCard.area_type === 'peace' && !areaName.includes('peace')) {
            await connection.rollback();
            return error(res, '此会员卡不适用于该区域');
          }
          if (userCard.area_type === 'independent' && !areaName.includes('独立')) {
            await connection.rollback();
            return error(res, '此会员卡不适用于该区域');
          }
        }
      }

      // 如果是未激活状态，激活卡片
      if (userCard.status === 'inactive') {
        await connection.query(
          'UPDATE user_cards SET status = ?, activated_at = NOW(), updated_at = NOW() WHERE id = ?',
          ['active', userCardId]
        );
      }

      // 根据卡片类型扣除
      if (userCard.card_type === 'times') {
        // 次卡：扣除1次
        if (userCard.remaining_times <= 0) {
          await connection.rollback();
          return error(res, '会员卡次数不足');
        }
        
        // 扣除次数
        await connection.query(
          'UPDATE user_cards SET remaining_times = remaining_times - 1, updated_at = NOW() WHERE id = ?',
          [userCardId]
        );
        
        // 检查是否用完，如果用完则更新状态为exhausted
        if (userCard.remaining_times - 1 <= 0) {
          await connection.query(
            'UPDATE user_cards SET status = ?, updated_at = NOW() WHERE id = ?',
            ['exhausted', userCardId]
          );
        }
        
        actualPrice = 0; // 次卡支付，订单金额为0
        orderStatus = 'paid'; // 直接标记为已支付
      } else if (userCard.card_type === 'hours') {
        // 小时卡：扣除使用小时数
        if (userCard.remaining_hours < duration) {
          await connection.rollback();
          return error(res, '会员卡小时数不足');
        }
        
        // 扣除小时数
        await connection.query(
          'UPDATE user_cards SET remaining_hours = remaining_hours - ?, updated_at = NOW() WHERE id = ?',
          [duration, userCardId]
        );
        
        // 检查是否用完，如果用完则更新状态为exhausted
        if (userCard.remaining_hours - duration <= 0) {
          await connection.query(
            'UPDATE user_cards SET status = ?, updated_at = NOW() WHERE id = ?',
            ['exhausted', userCardId]
          );
        }
        
        actualPrice = 0;
        orderStatus = 'paid';
      } else if (userCard.card_type === 'period') {
        // 期限卡：不扣除，直接使用
        actualPrice = 0;
        orderStatus = 'paid';
      }
    }

    // 处理优惠券（在会员卡处理之后或微信支付时）
    if (userCouponId && actualPrice > 0) {
      try {
        // 使用优惠券
        usedCoupon = await couponController.useCoupon(connection, userId, userCouponId, null);
        
        // 检查优惠券最低消费
        if (actualPrice < usedCoupon.minAmount) {
          await connection.rollback();
          return error(res, `订单金额未达到优惠券最低消费${usedCoupon.minAmount}元`);
        }
        
        // 计算优惠券折扣
        const discountResult = couponController.calculateCouponDiscount(
          usedCoupon, 
          actualPrice, 
          finalDuration
        );
        
        actualPrice = discountResult.finalAmount;
        finalDuration = discountResult.finalDuration;
        couponDiscount = discountResult.discount;
        
        console.log('[订单创建] 使用优惠券:', {
          originalAmount: discountResult.originalAmount,
          discount: couponDiscount,
          finalAmount: actualPrice,
          originalDuration: duration,
          finalDuration: finalDuration
        });
        
      } catch (err) {
        await connection.rollback();
        return error(res, err.message || '优惠券使用失败');
      }
    }

    // 生成订单号
    const orderNo = generateOrderNo();

    // 创建订单
    const [result] = await connection.query(
      `INSERT INTO orders 
      (order_no, user_id, venue_id, area_id, seat_id, booking_type, 
       start_time, end_time, duration, price, payment_method, card_id, 
       status, created_at, updated_at) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        orderNo, userId, venueId, areaId, seatId || null, 
        bookingType || 'online', startTime, endTime, duration, actualPrice,
        paymentMethod || 'wechat', userCardId || null, orderStatus
      ]
    );

    // 如果使用了优惠券，更新优惠券的订单ID
    if (userCouponId && usedCoupon) {
      await connection.query(
        `UPDATE user_coupons SET order_id = ? WHERE id = ?`,
        [result.insertId, userCouponId]
      );
    }

    await connection.commit();

    // 获取订单详情
    const [orders] = await pool.query(
      `SELECT o.*, v.name as venue_name, a.name as area_name, s.seat_number,
              uc.remaining_times, uc.remaining_hours, c.name as card_name, c.card_type
      FROM orders o
      LEFT JOIN venues v ON o.venue_id = v.id
      LEFT JOIN areas a ON o.area_id = a.id
      LEFT JOIN seats s ON o.seat_id = s.id
      LEFT JOIN user_cards uc ON o.card_id = uc.id
      LEFT JOIN cards c ON uc.card_id = c.id
      WHERE o.id = ?`,
      [result.insertId]
    );

    const orderData = orders[0];
    let message = '订单创建成功';
    
    if (paymentMethod === 'card' && userCardId) {
      message = orderData.card_type === 'times' 
        ? `订单创建成功，已使用会员卡支付（剩余${orderData.remaining_times}次）`
        : orderData.card_type === 'hours'
        ? `订单创建成功，已使用会员卡支付（剩余${orderData.remaining_hours}小时）`
        : '订单创建成功，已使用会员卡支付';
    }

    return success(res, orderData, message);

  } catch (err) {
    await connection.rollback();
    console.error('Create order error:', err);
    return error(res, err.message || '创建订单失败');
  } finally {
    connection.release();
  }
}

/**
 * 获取订单列表
 */
async function getOrderList(req, res) {
  try {
    const userId = req.user.userId;
    const { status } = req.query;

    let sql = `
      SELECT o.*, 
             v.name as venue_name, 
             a.name as area_name, 
             s.seat_number,
             s.position_desc,
             uc.remaining_times,
             uc.remaining_hours,
             c.name as card_name,
             c.card_type
      FROM orders o
      LEFT JOIN venues v ON o.venue_id = v.id
      LEFT JOIN areas a ON o.area_id = a.id
      LEFT JOIN seats s ON o.seat_id = s.id
      LEFT JOIN user_cards uc ON o.card_id = uc.id
      LEFT JOIN cards c ON uc.card_id = c.id
      WHERE o.user_id = ?
    `;
    
    const params = [userId];

    if (status) {
      sql += ' AND o.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY o.created_at DESC';

    const [orders] = await pool.query(sql, params);

    return success(res, orders);

  } catch (err) {
    console.error('Get order list error:', err);
    return error(res, err.message || '获取订单列表失败');
  }
}

/**
 * 获取订单详情
 */
async function getOrderDetail(req, res) {
  try {
    const userId = req.user.userId;
    const { orderId } = req.query;

    if (!orderId) {
      return error(res, '缺少订单ID');
    }

    const [orders] = await pool.query(
      `SELECT o.*, 
             v.name as venue_name, 
             v.address as venue_address,
             v.phone as venue_phone,
             a.name as area_name,
             a.price_per_hour,
             s.seat_number,
             s.position_desc,
             s.facilities,
             uc.remaining_times,
             uc.remaining_hours,
             c.name as card_name,
             c.card_type
      FROM orders o
      LEFT JOIN venues v ON o.venue_id = v.id
      LEFT JOIN areas a ON o.area_id = a.id
      LEFT JOIN seats s ON o.seat_id = s.id
      LEFT JOIN user_cards uc ON o.card_id = uc.id
      LEFT JOIN cards c ON uc.card_id = c.id
      WHERE o.id = ? AND o.user_id = ?`,
      [orderId, userId]
    );

    if (orders.length === 0) {
      return error(res, '订单不存在');
    }

    const order = orders[0];
    
    // 解析设施JSON
    if (order.facilities) {
      order.facilities = JSON.parse(order.facilities);
    }

    return success(res, order);

  } catch (err) {
    console.error('Get order detail error:', err);
    return error(res, err.message || '获取订单详情失败');
  }
}

/**
 * 取消订单
 */
async function cancelOrder(req, res) {
  try {
    const userId = req.user.userId;
    const { orderId } = req.body;

    if (!orderId) {
      return error(res, '缺少订单ID');
    }

    // 查询订单
    const [orders] = await pool.query(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [orderId, userId]
    );

    if (orders.length === 0) {
      return error(res, '订单不存在');
    }

    const order = orders[0];

    // 只有未支付和已支付的订单可以取消
    if (!['unpaid', 'paid'].includes(order.status)) {
      return error(res, '该订单无法取消');
    }

    // 更新订单状态
    const newStatus = order.status === 'unpaid' ? 'cancelled' : 'refunded';
    await pool.query(
      'UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ?',
      [newStatus, orderId]
    );

    return success(res, null, '订单已取消');

  } catch (err) {
    console.error('Cancel order error:', err);
    return error(res, err.message || '取消订单失败');
  }
}

/**
 * 支付订单
 */
async function payOrder(req, res) {
  try {
    const userId = req.user.userId;
    const { orderId } = req.body;

    if (!orderId) {
      return error(res, '缺少订单ID');
    }

    // 查询订单
    const [orders] = await pool.query(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [orderId, userId]
    );

    if (orders.length === 0) {
      return error(res, '订单不存在');
    }

    const order = orders[0];

    if (order.status !== 'unpaid') {
      return error(res, '订单状态不正确');
    }

    // 实际应该调用微信支付接口
    // 这里模拟支付成功
    await pool.query(
      'UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ?',
      ['paid', orderId]
    );

    return success(res, {
      orderId: orderId,
      status: 'paid'
    }, '支付成功');

  } catch (err) {
    console.error('Pay order error:', err);
    return error(res, err.message || '支付失败');
  }
}

/**
 * 核销订单（完成订单）
 */
async function completeOrder(req, res) {
  try {
    const userId = req.user.userId;
    const { orderId } = req.body;

    if (!orderId) {
      return error(res, '订单ID不能为空');
    }

    // 查询订单信息
    const [orders] = await pool.query(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [orderId, userId]
    );

    if (orders.length === 0) {
      return error(res, '订单不存在');
    }

    const order = orders[0];

    // 检查订单状态
    if (order.status === 'cancelled' || order.status === 'refunded') {
      return error(res, '已取消或已退款的订单无法核销');
    }

    if (order.status === 'completed') {
      return error(res, '订单已完成，无需重复核销');
    }

    // 更新订单状态为已完成
    await pool.query(
      'UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ?',
      ['completed', orderId]
    );

    console.log(`订单核销成功: ${order.order_no} (ID: ${orderId})`);

    return success(res, {
      orderId: orderId,
      status: 'completed'
    }, '核销成功');

  } catch (err) {
    console.error('Complete order error:', err);
    return error(res, err.message || '核销失败');
  }
}

module.exports = {
  createOrder,
  getOrderList,
  getOrderDetail,
  cancelOrder,
  payOrder,
  completeOrder
};

