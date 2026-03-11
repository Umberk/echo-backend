const { success, error } = require('../utils/response');
const { pool } = require('../config/database');
const moment = require('moment');

/**
 * 获取区域列表（包含座位统计）
 */
async function getAreaList(req, res) {
  try {
    const { venueId } = req.query;

    if (!venueId) {
      return error(res, '缺少场馆ID');
    }

    const [areas] = await pool.query(
      `SELECT 
        a.*,
        (SELECT COUNT(*) FROM seats WHERE area_id = a.id) as total_seats,
        (SELECT COUNT(*) FROM seats WHERE area_id = a.id AND status = 'available') as available_seats
      FROM areas a 
      WHERE a.venue_id = ? AND a.status = 1
      ORDER BY a.sort ASC`,
      [venueId]
    );

    return success(res, areas);

  } catch (err) {
    console.error('Get area list error:', err);
    return error(res, err.message || '获取区域列表失败');
  }
}

/**
 * 获取座位列表（可按区域筛选）
 */
async function getSeatList(req, res) {
  try {
    const { venueId, areaId, startTime, endTime } = req.query;

    if (!venueId) {
      return error(res, '缺少场馆ID');
    }

    let sql = `
      SELECT s.*, a.name as area_name, a.price_per_hour
      FROM seats s
      LEFT JOIN areas a ON s.area_id = a.id
      WHERE s.venue_id = ?
    `;
    const params = [venueId];
    
    // 如果有时间参数，说明是用户预约，只显示可用座位
    // 如果没有时间参数，说明是管理后台，显示所有座位
    if (startTime && endTime) {
      sql += ' AND s.status = \'available\'';
    }

    if (areaId) {
      sql += ' AND s.area_id = ?';
      params.push(areaId);
    }

    sql += ' ORDER BY s.sort ASC, s.id ASC';

    const [seats] = await pool.query(sql, params);

    // 如果提供了时间段，检查座位是否被预订
    if (startTime && endTime) {
      const [bookedSeats] = await pool.query(
        `SELECT DISTINCT seat_id 
        FROM orders 
        WHERE venue_id = ? 
          AND seat_id IS NOT NULL
          AND status IN ('paid', 'using')
          AND (
            (start_time <= ? AND end_time > ?) OR
            (start_time < ? AND end_time >= ?) OR
            (start_time >= ? AND end_time <= ?)
          )`,
        [venueId, startTime, startTime, endTime, endTime, startTime, endTime]
      );

      const bookedSeatIds = new Set(bookedSeats.map(s => s.seat_id));

      // 标记座位是否可用
      seats.forEach(seat => {
        seat.facilities = seat.facilities ? JSON.parse(seat.facilities) : [];
        seat.isAvailable = !bookedSeatIds.has(seat.id);
        seat.isBooked = bookedSeatIds.has(seat.id);
      });
    } else {
      seats.forEach(seat => {
        seat.facilities = seat.facilities ? JSON.parse(seat.facilities) : [];
        seat.isAvailable = true;
        seat.isBooked = false;
      });
    }

    return success(res, seats);

  } catch (err) {
    console.error('Get seat list error:', err);
    return error(res, err.message || '获取座位列表失败');
  }
}

/**
 * 查询可用座位（实时检测冲突）
 */
async function getAvailableSeats(req, res) {
  try {
    const { venueId, areaId, startTime, endTime } = req.query;

    if (!venueId || !startTime || !endTime) {
      return error(res, '缺少必要参数');
    }

    // 查询该时间段已被预订的座位
    const [bookedSeats] = await pool.query(
      `SELECT DISTINCT seat_id 
      FROM orders 
      WHERE venue_id = ? 
        AND seat_id IS NOT NULL
        AND status IN ('paid', 'using')
        AND (
          (start_time <= ? AND end_time > ?) OR
          (start_time < ? AND end_time >= ?) OR
          (start_time >= ? AND end_time <= ?)
        )`,
      [venueId, startTime, startTime, endTime, endTime, startTime, endTime]
    );

    const bookedSeatIds = new Set(bookedSeats.map(s => s.seat_id));

    // 查询所有座位
    let sql = `
      SELECT s.*, a.name as area_name, a.price_per_hour 
      FROM seats s
      LEFT JOIN areas a ON s.area_id = a.id
      WHERE s.venue_id = ? AND s.status = 'available'
    `;
    const params = [venueId];

    if (areaId) {
      sql += ' AND s.area_id = ?';
      params.push(areaId);
    }

    sql += ' ORDER BY s.area_id ASC, s.sort ASC';

    const [seats] = await pool.query(sql, params);

    // 标记可用状态
    const availableSeats = seats.map(seat => ({
      ...seat,
      facilities: seat.facilities ? JSON.parse(seat.facilities) : [],
      isAvailable: !bookedSeatIds.has(seat.id),
      isBooked: bookedSeatIds.has(seat.id)
    }));

    // 统计信息
    const totalSeats = seats.length;
    const occupiedSeats = bookedSeatIds.size;
    const availableCount = totalSeats - occupiedSeats;

    return success(res, {
      seats: availableSeats,
      statistics: {
        totalSeats,
        occupiedSeats,
        availableSeats: availableCount
      }
    });

  } catch (err) {
    console.error('Get available seats error:', err);
    return error(res, err.message || '查询可用座位失败');
  }
}

/**
 * 检查座位可用性
 */
async function checkSeatAvailability(req, res) {
  try {
    const { seatId, startTime, endTime } = req.query;

    if (!seatId || !startTime || !endTime) {
      return error(res, '缺少必要参数');
    }

    // 查询座位信息
    const [seats] = await pool.query(
      'SELECT * FROM seats WHERE id = ?',
      [seatId]
    );

    if (seats.length === 0) {
      return error(res, '座位不存在');
    }

    const seat = seats[0];

    // 检查座位状态
    if (seat.status !== 'available') {
      return success(res, {
        available: false,
        reason: '座位维护中',
        seat: seat
      });
    }

    // 检查时间冲突
    const [conflicts] = await pool.query(
      `SELECT id, order_no, start_time, end_time 
      FROM orders 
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
      return success(res, {
        available: false,
        reason: '该时间段已被预订',
        seat: seat,
        conflicts: conflicts
      });
    }

    return success(res, {
      available: true,
      seat: seat
    });

  } catch (err) {
    console.error('Check seat availability error:', err);
    return error(res, err.message || '检查座位可用性失败');
  }
}

/**
 * 获取座位布局信息
 */
async function getSeatLayout(req, res) {
  try {
    const { venueId, areaId } = req.query;

    if (!venueId) {
      return error(res, '缺少场馆ID');
    }

    // 获取区域信息
    let areaSql = 'SELECT * FROM areas WHERE venue_id = ? AND status = 1';
    let areaParams = [venueId];

    if (areaId) {
      areaSql += ' AND id = ?';
      areaParams.push(areaId);
    }

    areaSql += ' ORDER BY sort ASC';

    const [areas] = await pool.query(areaSql, areaParams);

    // 为每个区域获取座位
    const layout = await Promise.all(
      areas.map(async (area) => {
        const [seats] = await pool.query(
          `SELECT id, seat_number, seat_type, position_x, position_y, 
                  position_desc, status
           FROM seats 
           WHERE venue_id = ? AND area_id = ?
           ORDER BY sort ASC`,
          [venueId, area.id]
        );

        return {
          ...area,
          seats: seats
        };
      })
    );

    return success(res, layout);

  } catch (err) {
    console.error('Get seat layout error:', err);
    return error(res, err.message || '获取座位布局失败');
  }
}

/**
 * 获取座位详情
 */
async function getSeatDetail(req, res) {
  try {
    const { seatId } = req.query;

    if (!seatId) {
      return error(res, '缺少座位ID');
    }

    const [seats] = await pool.query(
      `SELECT s.*, a.name as area_name, a.price_per_hour, v.name as venue_name
       FROM seats s
       LEFT JOIN areas a ON s.area_id = a.id
       LEFT JOIN venues v ON s.venue_id = v.id
       WHERE s.id = ?`,
      [seatId]
    );

    if (seats.length === 0) {
      return error(res, '座位不存在');
    }

    const seat = seats[0];
    seat.facilities = seat.facilities ? JSON.parse(seat.facilities) : [];

    return success(res, seat);

  } catch (err) {
    console.error('Get seat detail error:', err);
    return error(res, err.message || '获取座位详情失败');
  }
}

module.exports = {
  getAreaList,
  getSeatList,
  getAvailableSeats,
  checkSeatAvailability,
  getSeatLayout,
  getSeatDetail
};



















