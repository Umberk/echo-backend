const { success, error } = require('../utils/response');
const { pool } = require('../config/database');

/**
 * 获取公告列表
 */
async function getAnnouncementList(req, res) {
  try {
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

    const [announcements] = await pool.query(
      `SELECT id, title, content, type, is_top, start_time, end_time, created_at
      FROM announcements
      WHERE status = 1
        AND (start_time IS NULL OR start_time <= ?)
        AND (end_time IS NULL OR end_time >= ?)
      ORDER BY is_top DESC, created_at DESC`,
      [now, now]
    );

    return success(res, announcements);

  } catch (err) {
    console.error('Get announcement list error:', err);
    return error(res, err.message || '获取公告列表失败');
  }
}

/**
 * 获取公告详情
 */
async function getAnnouncementDetail(req, res) {
  try {
    const { id } = req.query;

    if (!id) {
      return error(res, '缺少公告ID');
    }

    const [announcements] = await pool.query(
      'SELECT * FROM announcements WHERE id = ? AND status = 1',
      [id]
    );

    if (announcements.length === 0) {
      return error(res, '公告不存在');
    }

    return success(res, announcements[0]);

  } catch (err) {
    console.error('Get announcement detail error:', err);
    return error(res, err.message || '获取公告详情失败');
  }
}

module.exports = {
  getAnnouncementList,
  getAnnouncementDetail
};

