const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 日志中间件
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// 测试数据库连接
const db = require('./config/database');
db.testConnection();

// 验证微信配置
const { validateConfig } = require('./config/wechat');
validateConfig();

// 路由
const userRoutes = require('./routes/user.routes');
const venueRoutes = require('./routes/venue.routes');
const seatRoutes = require('./routes/seat.routes');
const orderRoutes = require('./routes/order.routes');
const cardRoutes = require('./routes/card.routes');
const announcementRoutes = require('./routes/announcement.routes');
const reviewRoutes = require('./routes/review.routes');
const couponRoutes = require('./routes/coupon.routes');
const adminRoutes = require('./routes/admin.routes');

app.use('/api/user', userRoutes);
app.use('/api/venue', venueRoutes);
app.use('/api/seat', seatRoutes);
app.use('/api/order', orderRoutes);
app.use('/api/card', cardRoutes);
app.use('/api/announcement', announcementRoutes);
app.use('/api/review', reviewRoutes);
app.use('/api/coupon', couponRoutes);
app.use('/api/admin', adminRoutes);

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Echo后端服务运行正常' });
});

// 404处理
app.use((req, res) => {
  res.status(404).json({
    code: 404,
    message: '接口不存在'
  });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    code: 500,
    message: err.message || '服务器内部错误'
  });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════╗
║   Echo 自习室后端服务已启动                    ║
║   端口: ${PORT}                               ║
║   环境: ${process.env.NODE_ENV}              ║
║   时间: ${new Date().toLocaleString()}       ║
╚═══════════════════════════════════════════════╝
  `);
});

module.exports = app;

