const { success, error } = require('../utils/response');
const { pool } = require('../config/database');
const moment = require('moment');

/**
 * 获取卡片列表
 */
async function getCardList(req, res) {
  try {
    const { type, category } = req.query;

    let sql = 'SELECT * FROM cards WHERE is_active = 1';
    const params = [];

    if (type && type !== '') {
      sql += ' AND card_type = ?';
      params.push(type);
    }

    if (category && parseInt(category) !== 0) {
      sql += ' AND area_type = ?';
      const areaTypes = ['', 'light', 'peace', 'independent', 'meeting'];
      params.push(areaTypes[parseInt(category)]);
    }

    sql += ' ORDER BY sort ASC, id DESC';

    const [cards] = await pool.query(sql, params);

    return success(res, cards);

  } catch (err) {
    console.error('Get card list error:', err);
    return error(res, err.message || '获取卡片列表失败');
  }
}

/**
 * 购买卡片
 */
async function buyCard(req, res) {
  const connection = await pool.getConnection();
  
  try {
    const userId = req.user.userId;
    const { cardId } = req.body;

    if (!cardId) {
      return error(res, '缺少卡片ID');
    }

    await connection.beginTransaction();

    // 查询卡片信息
    const [cards] = await connection.query(
      'SELECT * FROM cards WHERE id = ? AND is_active = 1',
      [cardId]
    );

    if (cards.length === 0) {
      await connection.rollback();
      return error(res, '卡片不存在或已下架');
    }

    const card = cards[0];

    // 检查库存
    if (card.stock !== -1 && card.stock <= 0) {
      await connection.rollback();
      return error(res, '卡片库存不足');
    }

    // 生成订单号
    const orderNo = `CARD${Date.now()}${Math.floor(Math.random() * 1000)}`;

    // 计算有效期
    let expireAt = null;
    if (card.valid_days > 0) {
      expireAt = moment().add(card.valid_days, 'days').format('YYYY-MM-DD HH:mm:ss');
    }

    // 创建用户会员卡记录
    const [result] = await connection.query(
      `INSERT INTO user_cards 
      (user_id, card_id, order_no, remaining_times, remaining_hours, 
       expire_at, status, created_at, updated_at) 
      VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        userId, cardId, orderNo,
        card.times || 0,  // 次卡的初始次数
        card.hours || 0,  // 小时卡的初始小时数
        expireAt,
        'inactive'
      ]
    );

    // 更新卡片库存和销量
    await connection.query(
      `UPDATE cards 
      SET sold_count = sold_count + 1,
          stock = IF(stock = -1, -1, stock - 1),
          updated_at = NOW()
      WHERE id = ?`,
      [cardId]
    );

    await connection.commit();

    return success(res, {
      userCardId: result.insertId,
      orderNo: orderNo
    }, '购买成功');

  } catch (err) {
    await connection.rollback();
    console.error('Buy card error:', err);
    return error(res, err.message || '购买失败');
  } finally {
    connection.release();
  }
}

/**
 * 获取我的会员卡
 */
async function getMyCards(req, res) {
  try {
    const userId = req.user.userId;

    const [userCards] = await pool.query(
      `SELECT uc.*, 
              c.name, 
              c.card_type, 
              c.area_type, 
              c.description,
              c.times as original_times,
              c.hours as original_hours
      FROM user_cards uc
      LEFT JOIN cards c ON uc.card_id = c.id
      WHERE uc.user_id = ?
      ORDER BY uc.status ASC, uc.created_at DESC`,
      [userId]
    );

    // 更新过期状态
    const now = moment();
    for (const card of userCards) {
      if (card.status === 'active' || card.status === 'inactive') {
        // 检查是否过期
        if (card.expire_at && moment(card.expire_at).isBefore(now)) {
          await pool.query(
            'UPDATE user_cards SET status = ?, updated_at = NOW() WHERE id = ?',
            ['expired', card.id]
          );
          card.status = 'expired';
        }
        // 检查是否用完
        else if (card.remaining_times === 0 && card.remaining_hours === 0) {
          await pool.query(
            'UPDATE user_cards SET status = ?, updated_at = NOW() WHERE id = ?',
            ['exhausted', card.id]
          );
          card.status = 'exhausted';
        }
      }
    }

    return success(res, userCards);

  } catch (err) {
    console.error('Get my cards error:', err);
    return error(res, err.message || '获取会员卡失败');
  }
}

/**
 * 使用会员卡
 */
async function useCard(req, res) {
  const connection = await pool.getConnection();
  
  try {
    const userId = req.user.userId;
    const { cardId, hours } = req.body;

    if (!cardId) {
      return error(res, '缺少卡片ID');
    }

    await connection.beginTransaction();

    // 查询用户会员卡
    const [userCards] = await connection.query(
      `SELECT uc.*, c.card_type 
      FROM user_cards uc
      LEFT JOIN cards c ON uc.card_id = c.id
      WHERE uc.id = ? AND uc.user_id = ?`,
      [cardId, userId]
    );

    if (userCards.length === 0) {
      await connection.rollback();
      return error(res, '会员卡不存在');
    }

    const userCard = userCards[0];

    // 检查卡片状态
    if (userCard.status === 'expired') {
      await connection.rollback();
      return error(res, '会员卡已过期');
    }

    if (userCard.status === 'exhausted') {
      await connection.rollback();
      return error(res, '会员卡已用完');
    }

    // 如果是未激活状态，激活卡片
    if (userCard.status === 'inactive') {
      await connection.query(
        'UPDATE user_cards SET status = ?, activated_at = NOW(), updated_at = NOW() WHERE id = ?',
        ['active', cardId]
      );
    }

    // 根据卡片类型扣除
    if (userCard.card_type === 'times') {
      // 次卡：扣除1次
      if (userCard.remaining_times <= 0) {
        await connection.rollback();
        return error(res, '会员卡次数不足');
      }
      
      await connection.query(
        'UPDATE user_cards SET remaining_times = remaining_times - 1, updated_at = NOW() WHERE id = ?',
        [cardId]
      );
    } else if (userCard.card_type === 'hours') {
      // 小时卡：扣除指定小时数
      if (!hours || hours <= 0) {
        await connection.rollback();
        return error(res, '请指定使用小时数');
      }
      
      if (userCard.remaining_hours < hours) {
        await connection.rollback();
        return error(res, '会员卡小时数不足');
      }
      
      await connection.query(
        'UPDATE user_cards SET remaining_hours = remaining_hours - ?, updated_at = NOW() WHERE id = ?',
        [hours, cardId]
      );
    }
    // 期限卡不需要扣除，只要在有效期内即可使用

    await connection.commit();

    return success(res, null, '使用成功');

  } catch (err) {
    await connection.rollback();
    console.error('Use card error:', err);
    return error(res, err.message || '使用会员卡失败');
  } finally {
    connection.release();
  }
}

module.exports = {
  getCardList,
  buyCard,
  getMyCards,
  useCard
};

