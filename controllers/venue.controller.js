const { success, error } = require('../utils/response');
const { pool } = require('../config/database');

/**
 * 获取场馆列表
 */
async function getVenueList(req, res) {
  try {
    const [venues] = await pool.query(
      `SELECT 
        v.id, v.name, v.address, v.latitude, v.longitude, 
        v.phone, v.business_hours, v.images, v.facilities, 
        v.total_seats, v.description, v.status,
        (SELECT COUNT(*) FROM seats WHERE venue_id = v.id AND status = 'available') as available_seats
      FROM venues v 
      WHERE v.status = 1
      ORDER BY v.id ASC`
    );

    // 解析JSON字段
    const venuesData = venues.map(venue => ({
      ...venue,
      images: venue.images ? JSON.parse(venue.images) : [],
      facilities: venue.facilities ? JSON.parse(venue.facilities) : []
    }));

    return success(res, venuesData);

  } catch (err) {
    console.error('Get venue list error:', err);
    return error(res, err.message || '获取场馆列表失败');
  }
}

/**
 * 获取场馆详情
 */
async function getVenueDetail(req, res) {
  try {
    const { id } = req.query;

    if (!id) {
      return error(res, '缺少场馆ID');
    }

    const [venues] = await pool.query(
      `SELECT 
        v.*,
        (SELECT COUNT(*) FROM seats WHERE venue_id = v.id AND status = 'available') as available_seats
      FROM venues v 
      WHERE v.id = ? AND v.status = 1`,
      [id]
    );

    if (venues.length === 0) {
      return error(res, '场馆不存在');
    }

    const venue = venues[0];
    
    // 获取场馆的区域信息
    const [areas] = await pool.query(
      `SELECT 
        a.*,
        (SELECT COUNT(*) FROM seats WHERE area_id = a.id AND status = 'available') as available_seats
      FROM areas a 
      WHERE a.venue_id = ? AND a.status = 1
      ORDER BY a.sort ASC`,
      [id]
    );

    // 解析JSON字段
    const venueData = {
      ...venue,
      images: venue.images ? JSON.parse(venue.images) : [],
      facilities: venue.facilities ? JSON.parse(venue.facilities) : [],
      areas: areas
    };

    return success(res, venueData);

  } catch (err) {
    console.error('Get venue detail error:', err);
    return error(res, err.message || '获取场馆详情失败');
  }
}

/**
 * 获取可用座位
 */
async function getAvailableSeats(req, res) {
  try {
    const { venueId, startTime, endTime } = req.query;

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

    const bookedSeatIds = bookedSeats.map(seat => seat.seat_id);

    // 查询所有座位
    const [seats] = await pool.query(
      `SELECT s.*, a.name as area_name, a.price_per_hour 
      FROM seats s
      LEFT JOIN areas a ON s.area_id = a.id
      WHERE s.venue_id = ? AND s.status = 'available'
      ORDER BY s.sort ASC`,
      [venueId]
    );

    // 标记座位是否可用
    const seatsData = seats.map(seat => ({
      ...seat,
      facilities: seat.facilities ? JSON.parse(seat.facilities) : [],
      isAvailable: !bookedSeatIds.includes(seat.id)
    }));

    return success(res, seatsData);

  } catch (err) {
    console.error('Get available seats error:', err);
    return error(res, err.message || '获取可用座位失败');
  }
}

/**
 * 获取区域列表
 */
async function getAreas(req, res) {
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
    console.error('Get areas error:', err);
    return error(res, err.message || '获取区域列表失败');
  }
}

module.exports = {
  getVenueList,
  getVenueDetail,
  getAvailableSeats,
  getAreas
};

