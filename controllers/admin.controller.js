/**
 * 管理员控制器
 */
const { pool } = require('../config/database');
const { success, error } = require('../utils/response');
const { generateToken } = require('../utils/jwt');

/**
 * 管理员登录
 * 注意：为了快速开发，暂时简化密码验证
 * 生产环境应使用 bcrypt 加密
 */
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return error(res, '用户名和密码不能为空', 400);
    }
    
    console.log('[管理员登录] 用户名:', username);
    
    // 查询管理员（简化版：直接比较密码）
    const [admins] = await pool.query(
      'SELECT * FROM admins WHERE username = ? AND status = 1',
      [username]
    );
    
    if (admins.length === 0) {
      return error(res, '用户名或密码错误', 401);
    }
    
    const admin = admins[0];
    
    // 简化版：直接比较密码（生产环境应该使用bcrypt）
    if (password !== 'admin123') {
      return error(res, '用户名或密码错误', 401);
    }
    
    // 生成Token
    const token = generateToken({
      adminId: admin.id,
      username: admin.username,
      role: admin.role,
      type: 'admin'
    });
    
    // 更新最后登录时间
    await pool.query(
      'UPDATE admins SET last_login_at = NOW() WHERE id = ?',
      [admin.id]
    );
    
    console.log('[管理员登录] 登录成功:', admin.username);
    
    return success(res, {
      token,
      adminInfo: {
        id: admin.id,
        username: admin.username,
        name: admin.name,
        role: admin.role,
        avatar: admin.avatar
      }
    }, '登录成功');
    
  } catch (err) {
    console.error('[管理员登录] 错误:', err);
    return error(res, '登录失败', 500);
  }
};

/**
 * 获取管理员信息
 */
exports.getInfo = async (req, res) => {
  try {
    const adminId = req.user.adminId;
    
    const [admins] = await pool.query(
      'SELECT id, username, name, phone, avatar, role FROM admins WHERE id = ?',
      [adminId]
    );
    
    if (admins.length === 0) {
      return error(res, '管理员不存在', 404);
    }
    
    return success(res, admins[0], '获取成功');
    
  } catch (err) {
    console.error('[获取管理员信息] 错误:', err);
    return error(res, '获取信息失败', 500);
  }
};

/**
 * 获取数据概览
 */
exports.getStatsOverview = async (req, res) => {
  try {
    // 今日订单数
    const [todayOrders] = await pool.query(
      `SELECT COUNT(*) as count FROM orders 
       WHERE DATE(created_at) = CURDATE()`
    );
    
    // 今日收入
    const [todayIncome] = await pool.query(
      `SELECT COALESCE(SUM(price), 0) as income FROM orders 
       WHERE DATE(created_at) = CURDATE() AND status IN ('paid', 'using', 'completed')`
    );
    
    // 总用户数
    const [totalUsers] = await pool.query(
      `SELECT COUNT(*) as count FROM users`
    );
    
    // 今日会员卡销售
    const [todayCardSales] = await pool.query(
      `SELECT COUNT(*) as count FROM user_cards 
       WHERE DATE(created_at) = CURDATE()`
    );
    
    return success(res, {
      todayOrders: todayOrders[0].count,
      todayIncome: parseFloat(todayIncome[0].income).toFixed(2),
      totalUsers: totalUsers[0].count,
      todayCardSales: todayCardSales[0].count
    });
    
  } catch (err) {
    console.error('[数据概览] 错误:', err);
    return error(res, '获取统计数据失败', 500);
  }
};

/**
 * 获取收入趋势（近N天）
 */
exports.getIncomeTrend = async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    
    const [result] = await pool.query(
      `SELECT 
        DATE(created_at) as date,
        COALESCE(SUM(price), 0) as income
       FROM orders
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       AND status IN ('paid', 'using', 'completed')
       GROUP BY DATE(created_at)
       ORDER BY date ASC`,
      [days]
    );
    
    const dates = result.map(r => r.date);
    const incomes = result.map(r => parseFloat(r.income).toFixed(2));
    
    return success(res, { dates, incomes });
    
  } catch (err) {
    console.error('[收入趋势] 错误:', err);
    return error(res, '获取收入趋势失败', 500);
  }
};

/**
 * 获取座位使用率
 */
exports.getSeatUsage = async (req, res) => {
  try {
    const [using] = await pool.query(
      `SELECT COUNT(DISTINCT seat_id) as count FROM orders 
       WHERE status IN ('paid', 'using') 
       AND start_time <= NOW() AND end_time > NOW()`
    );
    
    const [total] = await pool.query(
      `SELECT COUNT(*) as count FROM seats WHERE status = 'available'`
    );
    
    const usingCount = using[0].count;
    const totalCount = total[0].count;
    const freeCount = totalCount - usingCount;
    
    return success(res, {
      data: [
        { value: usingCount, name: '使用中' },
        { value: freeCount, name: '空闲中' }
      ]
    });
    
  } catch (err) {
    console.error('[座位使用率] 错误:', err);
    return error(res, '获取座位使用率失败', 500);
  }
};

/**
 * 获取订单列表（管理端）
 */
exports.getOrderList = async (req, res) => {
  try {
    const { page = 1, pageSize = 20, orderNo, status, startDate, endDate } = req.query;
    
    let query = `
      SELECT 
        o.*,
        v.name as venue_name,
        a.name as area_name,
        s.seat_number,
        u.nickname as user_nickname,
        u.phone as user_phone
      FROM orders o
      LEFT JOIN venues v ON o.venue_id = v.id
      LEFT JOIN areas a ON o.area_id = a.id
      LEFT JOIN seats s ON o.seat_id = s.id
      LEFT JOIN users u ON o.user_id = u.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (orderNo) {
      query += ` AND o.order_no LIKE ?`;
      params.push(`%${orderNo}%`);
    }
    
    if (status) {
      query += ` AND o.status = ?`;
      params.push(status);
    }
    
    if (startDate && endDate) {
      query += ` AND DATE(o.created_at) BETWEEN ? AND ?`;
      params.push(startDate, endDate);
    }
    
    query += ` ORDER BY o.created_at DESC`;
    
    // 分页
    const offset = (page - 1) * pageSize;
    query += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(pageSize), offset);
    
    const [orders] = await pool.query(query, params);
    
    // 获取总数
    let countQuery = `SELECT COUNT(*) as total FROM orders o WHERE 1=1`;
    const countParams = [];
    
    if (orderNo) {
      countQuery += ` AND o.order_no LIKE ?`;
      countParams.push(`%${orderNo}%`);
    }
    
    if (status) {
      countQuery += ` AND o.status = ?`;
      countParams.push(status);
    }
    
    if (startDate && endDate) {
      countQuery += ` AND DATE(o.created_at) BETWEEN ? AND ?`;
      countParams.push(startDate, endDate);
    }
    
    const [countResult] = await pool.query(countQuery, countParams);
    
    return success(res, {
      orders,
      total: countResult[0].total
    });
    
  } catch (err) {
    console.error('[订单列表] 错误:', err);
    return error(res, '获取订单列表失败', 500);
  }
};

/**
 * 获取订单详情（管理端）
 */
exports.getOrderDetail = async (req, res) => {
  try {
    const { id } = req.query;
    
    const [orders] = await pool.query(
      `SELECT 
        o.*,
        v.name as venue_name,
        a.name as area_name,
        s.seat_number,
        u.nickname as user_nickname,
        u.phone as user_phone,
        uc.remaining_times,
        uc.remaining_hours,
        c.name as card_name
      FROM orders o
      LEFT JOIN venues v ON o.venue_id = v.id
      LEFT JOIN areas a ON o.area_id = a.id
      LEFT JOIN seats s ON o.seat_id = s.id
      LEFT JOIN users u ON o.user_id = u.id
      LEFT JOIN user_cards uc ON o.card_id = uc.id
      LEFT JOIN cards c ON uc.card_id = c.id
      WHERE o.id = ?`,
      [id]
    );
    
    if (orders.length === 0) {
      return error(res, '订单不存在', 404);
    }
    
    return success(res, orders[0]);
    
  } catch (err) {
    console.error('[订单详情] 错误:', err);
    return error(res, '获取订单详情失败', 500);
  }
};

/**
 * 获取用户列表（管理端）
 */
exports.getUserList = async (req, res) => {
  try {
    const { page = 1, pageSize = 20, nickname, phone } = req.query;
    
    let query = `SELECT * FROM users WHERE 1=1`;
    const params = [];
    
    if (nickname) {
      query += ` AND nickname LIKE ?`;
      params.push(`%${nickname}%`);
    }
    
    if (phone) {
      query += ` AND phone LIKE ?`;
      params.push(`%${phone}%`);
    }
    
    query += ` ORDER BY created_at DESC`;
    
    // 分页
    const offset = (page - 1) * pageSize;
    query += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(pageSize), offset);
    
    const [users] = await pool.query(query, params);
    
    // 获取总数
    let countQuery = `SELECT COUNT(*) as total FROM users WHERE 1=1`;
    const countParams = [];
    
    if (nickname) {
      countQuery += ` AND nickname LIKE ?`;
      countParams.push(`%${nickname}%`);
    }
    
    if (phone) {
      countQuery += ` AND phone LIKE ?`;
      countParams.push(`%${phone}%`);
    }
    
    const [countResult] = await pool.query(countQuery, countParams);
    
    return success(res, {
      users,
      total: countResult[0].total
    });
    
  } catch (err) {
    console.error('[用户列表] 错误:', err);
    return error(res, '获取用户列表失败', 500);
  }
};

/**
 * 更新用户状态
 */
exports.updateUserStatus = async (req, res) => {
  try {
    const { id, status } = req.body;
    
    await pool.query(
      'UPDATE users SET status = ?, updated_at = NOW() WHERE id = ?',
      [status, id]
    );
    
    return success(res, null, '更新成功');
    
  } catch (err) {
    console.error('[更新用户状态] 错误:', err);
    return error(res, '更新用户状态失败', 500);
  }
};

/**
 * 获取优惠券列表（管理端）
 */
exports.getCouponListAdmin = async (req, res) => {
  try {
    const [coupons] = await pool.query(
      `SELECT * FROM coupons ORDER BY created_at DESC`
    );
    
    return success(res, coupons);
    
  } catch (err) {
    console.error('[优惠券列表] 错误:', err);
    return error(res, '获取优惠券列表失败', 500);
  }
};

/**
 * 创建优惠券
 */
exports.createCoupon = async (req, res) => {
  try {
    const { name, coupon_type, discount_amount, discount_percent, free_hours, min_amount, valid_days, total_count, description, start_time, end_time } = req.body;
    
    await pool.query(
      `INSERT INTO coupons 
       (name, coupon_type, discount_amount, discount_percent, free_hours, min_amount, valid_days, total_count, description, start_time, end_time, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())`,
      [name, coupon_type, discount_amount, discount_percent, free_hours, min_amount, valid_days, total_count, description, start_time, end_time]
    );
    
    return success(res, null, '创建成功');
    
  } catch (err) {
    console.error('[创建优惠券] 错误:', err);
    return error(res, '创建失败', 500);
  }
};

/**
 * 更新优惠券
 */
exports.updateCouponFull = async (req, res) => {
  try {
    const { id, name, coupon_type, discount_amount, discount_percent, free_hours, min_amount, valid_days, total_count, description, start_time, end_time } = req.body;
    
    await pool.query(
      `UPDATE coupons SET 
       name = ?, coupon_type = ?, discount_amount = ?, discount_percent = ?, free_hours = ?, 
       min_amount = ?, valid_days = ?, total_count = ?, description = ?, 
       start_time = ?, end_time = ?, updated_at = NOW()
       WHERE id = ?`,
      [name, coupon_type, discount_amount, discount_percent, free_hours, min_amount, valid_days, total_count, description, start_time, end_time, id]
    );
    
    return success(res, null, '更新成功');
    
  } catch (err) {
    console.error('[更新优惠券] 错误:', err);
    return error(res, '更新失败', 500);
  }
};

/**
 * 更新优惠券状态
 */
exports.updateCouponStatus = async (req, res) => {
  try {
    const { id, is_active } = req.body;
    
    await pool.query(
      'UPDATE coupons SET is_active = ?, updated_at = NOW() WHERE id = ?',
      [is_active, id]
    );
    
    return success(res, null, '更新成功');
    
  } catch (err) {
    console.error('[更新优惠券状态] 错误:', err);
    return error(res, '更新失败', 500);
  }
};

/**
 * 删除优惠券
 */
exports.deleteCoupon = async (req, res) => {
  try {
    const { id } = req.body;
    
    // 检查是否有用户已领取
    const [userCoupons] = await pool.query(
      'SELECT id FROM user_coupons WHERE coupon_id = ?',
      [id]
    );
    
    if (userCoupons.length > 0) {
      return error(res, '该优惠券已有用户领取，无法删除', 400);
    }
    
    await pool.query('DELETE FROM coupons WHERE id = ?', [id]);
    
    return success(res, null, '删除成功');
    
  } catch (err) {
    console.error('[删除优惠券] 错误:', err);
    return error(res, '删除失败', 500);
  }
};

/**
 * 创建会员卡
 */
exports.createCard = async (req, res) => {
  try {
    const { name, card_type, area_type, price, original_price, times, hours, valid_days, description, is_special } = req.body;
    
    await pool.query(
      `INSERT INTO cards 
       (name, card_type, area_type, price, original_price, times, hours, valid_days, description, is_special, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())`,
      [name, card_type, area_type, price, original_price, times, hours, valid_days, description, is_special]
    );
    
    return success(res, null, '创建成功');
    
  } catch (err) {
    console.error('[创建会员卡] 错误:', err);
    return error(res, '创建失败', 500);
  }
};

/**
 * 更新会员卡完整信息
 */
exports.updateCardFull = async (req, res) => {
  try {
    const { id, name, card_type, area_type, price, original_price, times, hours, valid_days, description, is_special } = req.body;
    
    await pool.query(
      `UPDATE cards SET 
       name = ?, card_type = ?, area_type = ?, price = ?, original_price = ?, 
       times = ?, hours = ?, valid_days = ?, description = ?, is_special = ?, 
       updated_at = NOW()
       WHERE id = ?`,
      [name, card_type, area_type, price, original_price, times, hours, valid_days, description, is_special, id]
    );
    
    return success(res, null, '更新成功');
    
  } catch (err) {
    console.error('[更新会员卡] 错误:', err);
    return error(res, '更新失败', 500);
  }
};

/**
 * 更新会员卡状态
 */
exports.updateCardStatus = async (req, res) => {
  try {
    const { id, is_active } = req.body;
    
    await pool.query(
      'UPDATE cards SET is_active = ?, updated_at = NOW() WHERE id = ?',
      [is_active, id]
    );
    
    return success(res, null, '更新成功');
    
  } catch (err) {
    console.error('[更新会员卡状态] 错误:', err);
    return error(res, '更新失败', 500);
  }
};

/**
 * 删除会员卡
 */
exports.deleteCard = async (req, res) => {
  try {
    const { id } = req.body;
    
    // 检查是否有用户已购买
    const [userCards] = await pool.query(
      'SELECT id FROM user_cards WHERE card_id = ?',
      [id]
    );
    
    if (userCards.length > 0) {
      return error(res, '该会员卡已有用户购买，无法删除', 400);
    }
    
    await pool.query('DELETE FROM cards WHERE id = ?', [id]);
    
    return success(res, null, '删除成功');
    
  } catch (err) {
    console.error('[删除会员卡] 错误:', err);
    return error(res, '删除失败', 500);
  }
};

/**
 * 更新座位信息
 */
exports.updateSeat = async (req, res) => {
  try {
    const { id, position_desc, status } = req.body;
    
    await pool.query(
      'UPDATE seats SET position_desc = ?, status = ?, updated_at = NOW() WHERE id = ?',
      [position_desc, status, id]
    );
    
    return success(res, null, '更新成功');
    
  } catch (err) {
    console.error('[更新座位] 错误:', err);
    return error(res, '更新失败', 500);
  }
};

/**
 * 创建座位
 */
exports.createSeat = async (req, res) => {
  try {
    const { venue_id, area_id, seat_number, seat_type, position_desc, facilities, status } = req.body;
    
    // 检查座位号是否已存在
    const [existing] = await pool.query(
      'SELECT id FROM seats WHERE venue_id = ? AND seat_number = ?',
      [venue_id, seat_number]
    );
    
    if (existing.length > 0) {
      return error(res, '座位号已存在', 400);
    }
    
    await pool.query(
      `INSERT INTO seats 
       (venue_id, area_id, seat_number, seat_type, position_desc, facilities, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [venue_id, area_id, seat_number, seat_type, position_desc, facilities, status]
    );
    
    return success(res, null, '创建成功');
    
  } catch (err) {
    console.error('[创建座位] 错误:', err);
    return error(res, '创建失败', 500);
  }
};

/**
 * 更新座位状态
 */
exports.updateSeatStatus = async (req, res) => {
  try {
    const { id, status } = req.body;
    
    await pool.query(
      'UPDATE seats SET status = ?, updated_at = NOW() WHERE id = ?',
      [status, id]
    );
    
    return success(res, null, '更新成功');
    
  } catch (err) {
    console.error('[更新座位状态] 错误:', err);
    return error(res, '更新失败', 500);
  }
};

/**
 * 删除座位
 */
exports.deleteSeat = async (req, res) => {
  try {
    const { id } = req.body;
    
    // 检查座位是否有未完成的订单
    const [orders] = await pool.query(
      'SELECT id FROM orders WHERE seat_id = ? AND status IN ("paid", "using")',
      [id]
    );
    
    if (orders.length > 0) {
      return error(res, '该座位有未完成的订单，无法删除', 400);
    }
    
    await pool.query('DELETE FROM seats WHERE id = ?', [id]);
    
    return success(res, null, '删除成功');
    
  } catch (err) {
    console.error('[删除座位] 错误:', err);
    return error(res, '删除失败', 500);
  }
};

/**
 * 核销订单（管理端）
 */
exports.completeOrder = async (req, res) => {
  try {
    const { orderId } = req.body;
    
    if (!orderId) {
      return error(res, '订单ID不能为空', 400);
    }
    
    // 查询订单信息
    const [orders] = await pool.query(
      'SELECT * FROM orders WHERE id = ?',
      [orderId]
    );
    
    if (orders.length === 0) {
      return error(res, '订单不存在', 404);
    }
    
    const order = orders[0];
    
    // 检查订单状态
    if (order.status === 'cancelled' || order.status === 'refunded') {
      return error(res, '已取消或已退款的订单无法核销', 400);
    }
    
    if (order.status === 'completed') {
      return error(res, '订单已完成，无需重复核销', 400);
    }
    
    // 更新订单状态为已完成
    await pool.query(
      'UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ?',
      ['completed', orderId]
    );
    
    console.log(`[管理端] 订单核销成功: ${order.order_no} (ID: ${orderId})`);
    
    return success(res, {
      orderId: orderId,
      status: 'completed'
    }, '核销成功');
    
  } catch (err) {
    console.error('[管理端核销订单] 错误:', err);
    return error(res, err.message || '核销失败', 500);
  }
};

/**
 * 取消订单（管理端）
 */
exports.cancelOrder = async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const { orderId, reason } = req.body;
    
    if (!orderId) {
      return error(res, '订单ID不能为空', 400);
    }
    
    await connection.beginTransaction();
    
    // 查询订单
    const [orders] = await connection.query(
      'SELECT * FROM orders WHERE id = ?',
      [orderId]
    );
    
    if (orders.length === 0) {
      await connection.rollback();
      return error(res, '订单不存在', 404);
    }
    
    const order = orders[0];
    
    // 只有未支付和已支付的订单可以取消
    if (!['unpaid', 'paid'].includes(order.status)) {
      await connection.rollback();
      return error(res, '该订单无法取消', 400);
    }
    
    // 如果是会员卡支付的订单，需要退还会员卡
    if (order.payment_method === 'card' && order.card_id) {
      const [userCards] = await connection.query(
        'SELECT uc.*, c.card_type FROM user_cards uc LEFT JOIN cards c ON uc.card_id = c.id WHERE uc.id = ?',
        [order.card_id]
      );
      
      if (userCards.length > 0) {
        const userCard = userCards[0];
        
        // 退还会员卡
        if (userCard.card_type === 'times') {
          // 次卡：退还1次
          await connection.query(
            'UPDATE user_cards SET remaining_times = remaining_times + 1, status = ?, updated_at = NOW() WHERE id = ?',
            ['active', order.card_id]
          );
          console.log(`[管理端] 退还次卡: ${order.card_id}, +1次`);
        } else if (userCard.card_type === 'hours') {
          // 小时卡：退还小时数
          await connection.query(
            'UPDATE user_cards SET remaining_hours = remaining_hours + ?, status = ?, updated_at = NOW() WHERE id = ?',
            [order.duration, 'active', order.card_id]
          );
          console.log(`[管理端] 退还小时卡: ${order.card_id}, +${order.duration}小时`);
        }
      }
    }
    
    // 更新订单状态
    const newStatus = order.status === 'unpaid' ? 'cancelled' : 'refunded';
    await connection.query(
      'UPDATE orders SET status = ?, cancel_reason = ?, updated_at = NOW() WHERE id = ?',
      [newStatus, reason || '管理员取消', orderId]
    );
    
    await connection.commit();
    
    console.log(`[管理端] 订单取消成功: ${order.order_no} (ID: ${orderId}), 原因: ${reason || '管理员取消'}`);
    
    return success(res, null, '订单已取消');
    
  } catch (err) {
    await connection.rollback();
    console.error('[管理端取消订单] 错误:', err);
    return error(res, err.message || '取消订单失败', 500);
  } finally {
    connection.release();
  }
};



