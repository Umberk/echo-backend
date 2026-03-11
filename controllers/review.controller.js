const { success, error } = require('../utils/response');
const { pool } = require('../config/database');

/**
 * 创建评价
 */
async function createReview(req, res) {
  try {
    const userId = req.user.userId;
    const { order_id, rating, content, images, tags } = req.body;

    // 验证必填字段
    if (!order_id || !rating) {
      return error(res, '订单ID和评分不能为空');
    }

    if (rating < 1 || rating > 5) {
      return error(res, '评分必须在1-5之间');
    }

    // 检查订单是否存在且属于该用户
    const [orders] = await pool.query(
      `SELECT o.*, v.id as venue_id 
       FROM orders o 
       LEFT JOIN seats s ON o.seat_id = s.id 
       LEFT JOIN venues v ON s.venue_id = v.id 
       WHERE o.id = ? AND o.user_id = ?`,
      [order_id, userId]
    );

    if (orders.length === 0) {
      return error(res, '订单不存在或无权评价');
    }

    const order = orders[0];

    // 检查订单状态（只有已完成的订单才能评价）
    if (order.status !== 'completed') {
      return error(res, '只有已完成的订单才能评价');
    }

    // 检查是否已经评价过
    const [existingReviews] = await pool.query(
      'SELECT id FROM reviews WHERE order_id = ? AND user_id = ?',
      [order_id, userId]
    );

    if (existingReviews.length > 0) {
      return error(res, '该订单已评价过');
    }

    // 创建评价
    const imagesJson = images ? JSON.stringify(images) : null;
    const tagsStr = tags ? (Array.isArray(tags) ? tags.join(',') : tags) : null;

    const [result] = await pool.query(
      `INSERT INTO reviews 
       (user_id, order_id, venue_id, rating, content, images, tags, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [userId, order_id, order.venue_id, rating, content || '', imagesJson, tagsStr]
    );

    // 更新订单的评价状态（如果orders表有is_reviewed字段的话）
    await pool.query(
      'UPDATE orders SET updated_at = NOW() WHERE id = ?',
      [order_id]
    );

    console.log(`用户 ${userId} 评价了订单 ${order_id}，评分 ${rating}星`);

    return success(res, {
      review_id: result.insertId
    }, '评价成功');

  } catch (err) {
    console.error('Create review error:', err);
    return error(res, err.message || '创建评价失败');
  }
}

/**
 * 获取评价列表
 */
async function getReviewList(req, res) {
  try {
    const { venue_id, rating, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let whereConditions = ['r.status = 1'];
    let params = [];

    if (venue_id) {
      whereConditions.push('r.venue_id = ?');
      params.push(venue_id);
    }

    if (rating) {
      whereConditions.push('r.rating = ?');
      params.push(rating);
    }

    const whereClause = whereConditions.join(' AND ');

    // 查询评价列表
    const [reviews] = await pool.query(
      `SELECT 
        r.id,
        r.rating,
        r.content,
        r.images,
        r.tags,
        r.likes_count,
        r.reply,
        r.reply_time,
        r.created_at,
        u.nickname,
        u.avatar_url,
        v.name as venue_name,
        s.seat_number
      FROM reviews r
      LEFT JOIN users u ON r.user_id = u.id
      LEFT JOIN venues v ON r.venue_id = v.id
      LEFT JOIN orders o ON r.order_id = o.id
      LEFT JOIN seats s ON o.seat_id = s.id
      WHERE ${whereClause}
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    // 处理图片JSON
    reviews.forEach(review => {
      if (review.images) {
        try {
          review.images = JSON.parse(review.images);
        } catch (e) {
          review.images = [];
        }
      } else {
        review.images = [];
      }
      
      // 处理标签
      if (review.tags) {
        review.tags = review.tags.split(',');
      } else {
        review.tags = [];
      }
    });

    // 查询总数
    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM reviews r WHERE ${whereClause}`,
      params
    );

    return success(res, {
      list: reviews,
      total: countResult[0].total,
      page: parseInt(page),
      limit: parseInt(limit)
    });

  } catch (err) {
    console.error('Get review list error:', err);
    return error(res, err.message || '获取评价列表失败');
  }
}

/**
 * 获取评价详情
 */
async function getReviewDetail(req, res) {
  try {
    const { id } = req.query;

    if (!id) {
      return error(res, '评价ID不能为空');
    }

    const [reviews] = await pool.query(
      `SELECT 
        r.*,
        u.nickname,
        u.avatar_url,
        v.name as venue_name,
        s.seat_number,
        o.start_time,
        o.end_time
      FROM reviews r
      LEFT JOIN users u ON r.user_id = u.id
      LEFT JOIN venues v ON r.venue_id = v.id
      LEFT JOIN orders o ON r.order_id = o.id
      LEFT JOIN seats s ON o.seat_id = s.id
      WHERE r.id = ? AND r.status = 1`,
      [id]
    );

    if (reviews.length === 0) {
      return error(res, '评价不存在');
    }

    const review = reviews[0];

    // 处理图片JSON
    if (review.images) {
      try {
        review.images = JSON.parse(review.images);
      } catch (e) {
        review.images = [];
      }
    } else {
      review.images = [];
    }

    // 处理标签
    if (review.tags) {
      review.tags = review.tags.split(',');
    } else {
      review.tags = [];
    }

    return success(res, review);

  } catch (err) {
    console.error('Get review detail error:', err);
    return error(res, err.message || '获取评价详情失败');
  }
}

/**
 * 获取我的评价列表
 */
async function getMyReviews(req, res) {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const [reviews] = await pool.query(
      `SELECT 
        r.id,
        r.rating,
        r.content,
        r.images,
        r.tags,
        r.likes_count,
        r.reply,
        r.reply_time,
        r.created_at,
        v.name as venue_name,
        s.seat_number,
        o.start_time,
        o.end_time
      FROM reviews r
      LEFT JOIN venues v ON r.venue_id = v.id
      LEFT JOIN orders o ON r.order_id = o.id
      LEFT JOIN seats s ON o.seat_id = s.id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?`,
      [userId, parseInt(limit), offset]
    );

    // 处理图片和标签
    reviews.forEach(review => {
      if (review.images) {
        try {
          review.images = JSON.parse(review.images);
        } catch (e) {
          review.images = [];
        }
      } else {
        review.images = [];
      }
      
      if (review.tags) {
        review.tags = review.tags.split(',');
      } else {
        review.tags = [];
      }
    });

    // 查询总数
    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM reviews WHERE user_id = ?',
      [userId]
    );

    return success(res, {
      list: reviews,
      total: countResult[0].total,
      page: parseInt(page),
      limit: parseInt(limit)
    });

  } catch (err) {
    console.error('Get my reviews error:', err);
    return error(res, err.message || '获取我的评价失败');
  }
}

/**
 * 检查订单是否已评价
 */
async function checkOrderReviewed(req, res) {
  try {
    const userId = req.user.userId;
    const { order_id } = req.query;

    if (!order_id) {
      return error(res, '订单ID不能为空');
    }

    const [reviews] = await pool.query(
      'SELECT id FROM reviews WHERE order_id = ? AND user_id = ?',
      [order_id, userId]
    );

    return success(res, {
      is_reviewed: reviews.length > 0,
      review_id: reviews.length > 0 ? reviews[0].id : null
    });

  } catch (err) {
    console.error('Check order reviewed error:', err);
    return error(res, err.message || '检查评价状态失败');
  }
}

module.exports = {
  createReview,
  getReviewList,
  getReviewDetail,
  getMyReviews,
  checkOrderReviewed
};


