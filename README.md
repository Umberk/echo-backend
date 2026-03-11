# Echo 自习室后端服务

基于 Node.js + Express + MySQL 开发的自习室预约管理系统后端服务。

## 项目结构

```
echo_backend/
├── config/              # 配置文件
│   ├── database.js     # 数据库配置
│   └── wechat.js       # 微信小程序配置 ⭐新增
├── controllers/         # 控制器
│   ├── user.controller.js
│   ├── venue.controller.js
│   ├── order.controller.js
│   ├── card.controller.js
│   └── announcement.controller.js
├── routes/             # 路由
│   ├── user.routes.js
│   ├── venue.routes.js
│   ├── order.routes.js
│   ├── card.routes.js
│   └── announcement.routes.js
├── middlewares/        # 中间件
│   └── auth.middleware.js
├── utils/              # 工具函数
│   ├── response.js     # 统一响应格式
│   └── jwt.js          # JWT工具
├── database/           # 数据库脚本
│   ├── init.sql       # 数据库初始化
│   └── seed.sql       # 测试数据
├── .env.template       # 环境变量模板 ⭐新增
├── .gitignore         # Git忽略文件
├── package.json       # 项目依赖
├── server.js          # 入口文件
├── check-wechat-config.js  # 微信配置检查脚本 ⭐新增
├── 微信小程序对接指南.md   # 微信对接完整指南 ⭐新增
├── 快速测试微信登录.md     # 快速测试指南 ⭐新增
└── README.md          # 项目文档
```

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.template` 为 `.env`，并修改相关配置：

```bash
cp .env.template .env
```

编辑 `.env` 文件：

```env
# 服务器配置
PORT=3000
NODE_ENV=development

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=echo_study_room

# JWT配置
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d

# 微信小程序配置 ⭐新增
WX_APPID=your_wechat_appid_here
WX_APPSECRET=your_wechat_appsecret_here
ENABLE_TEST_LOGIN=true    # 开发环境true，生产环境false
```

**关于微信小程序配置**：
- 开发环境可以先不配置，使用测试登录
- 正式上线前必须配置真实的微信AppID和AppSecret
- 详细配置步骤请查看：[微信小程序对接指南.md](./微信小程序对接指南.md)

### 3. 初始化数据库

执行数据库初始化脚本：

```bash
# 使用MySQL客户端执行
mysql -u root -p < database/init.sql
mysql -u root -p < database/seed.sql
```

或者使用数据库管理工具（如Navicat、phpMyAdmin等）导入SQL文件。

### 4. 启动服务

```bash
# 开发模式（自动重启）
npm run dev

# 生产模式
npm start
```

服务启动后访问：http://localhost:3000

## API 接口文档

### 基础信息

- **Base URL**: `http://localhost:3000`
- **认证方式**: Bearer Token (JWT)
- **响应格式**: JSON

### 统一响应格式

成功响应：
```json
{
  "code": 0,
  "message": "操作成功",
  "data": { ... }
}
```

失败响应：
```json
{
  "code": 1,
  "message": "错误信息",
  "data": null
}
```

### 用户相关接口

#### 1. 用户登录
- **接口**: `POST /api/user/login`
- **说明**: 微信小程序登录（支持测试模式）
- **参数**:
  ```json
  {
    "code": "微信登录凭证code"
  }
  ```
- **登录方式**:
  - **测试登录**：code = "test_" + 任意字符（如 "test_123"）
    - 使用固定测试用户（openid: test_user_fixed）
    - 适用于开发调试
    - 需要设置 ENABLE_TEST_LOGIN=true
  - **微信登录**：使用 wx.login() 获取的真实code
    - 调用微信code2Session接口获取openid
    - 用于正式环境
    - 需要配置WX_APPID和WX_APPSECRET
- **响应**:
  ```json
  {
    "token": "JWT Token",
    "userInfo": {
      "id": 1,
      "nickname": "用户昵称",
      "avatar_url": "头像URL",
      "phone": "手机号",
      "points": 100
    }
  }
  ```

#### 2. 获取用户信息
- **接口**: `GET /api/user/info`
- **认证**: 需要
- **响应**: 用户详细信息

#### 3. 更新用户信息
- **接口**: `PUT /api/user/info`
- **认证**: 需要
- **参数**:
  ```json
  {
    "nickname": "新昵称",
    "avatar_url": "新头像URL",
    "gender": 1
  }
  ```

#### 4. 绑定手机号
- **接口**: `POST /api/user/bind-phone`
- **认证**: 需要
- **参数**:
  ```json
  {
    "phone": "13800138000"
  }
  ```

### 场馆相关接口

#### 1. 获取场馆列表
- **接口**: `GET /api/venue/list`
- **响应**: 场馆列表（包含可用座位数）

#### 2. 获取场馆详情
- **接口**: `GET /api/venue/detail?id=1`
- **参数**: `id` - 场馆ID
- **响应**: 场馆详细信息（包含区域列表）

#### 3. 获取可用座位
- **接口**: `GET /api/venue/seats?venueId=1&startTime=2025-11-01 10:00:00&endTime=2025-11-01 12:00:00`
- **参数**:
  - `venueId` - 场馆ID
  - `startTime` - 开始时间
  - `endTime` - 结束时间
- **响应**: 座位列表（标注是否可用）

#### 4. 获取区域列表
- **接口**: `GET /api/venue/areas?venueId=1`
- **参数**: `venueId` - 场馆ID
- **响应**: 区域列表（包含座位统计）

### 订单相关接口

#### 1. 创建订单
- **接口**: `POST /api/order/create`
- **认证**: 需要
- **参数**:
  ```json
  {
    "venueId": 1,
    "areaId": 1,
    "seatId": 1,
    "bookingType": "online",
    "startTime": "2025-11-01 10:00:00",
    "endTime": "2025-11-01 12:00:00",
    "paymentMethod": "wechat"
  }
  ```

#### 2. 获取订单列表
- **接口**: `GET /api/order/list?status=paid`
- **认证**: 需要
- **参数**: `status` - 订单状态（可选）
- **响应**: 订单列表

#### 3. 获取订单详情
- **接口**: `GET /api/order/detail?orderId=1`
- **认证**: 需要
- **参数**: `orderId` - 订单ID
- **响应**: 订单详细信息

#### 4. 取消订单
- **接口**: `POST /api/order/cancel`
- **认证**: 需要
- **参数**:
  ```json
  {
    "orderId": 1
  }
  ```

#### 5. 支付订单
- **接口**: `POST /api/order/pay`
- **认证**: 需要
- **参数**:
  ```json
  {
    "orderId": 1
  }
  ```

### 会员卡相关接口

#### 1. 获取卡片列表
- **接口**: `GET /api/card/list?type=times&category=1`
- **参数**:
  - `type` - 卡片类型（times/period/hours）
  - `category` - 区域类型（0-全部，1-Light，2-Peace，3-独立间，4-会议室）

#### 2. 购买卡片
- **接口**: `POST /api/card/buy`
- **认证**: 需要
- **参数**:
  ```json
  {
    "cardId": 1
  }
  ```

#### 3. 获取我的会员卡
- **接口**: `GET /api/card/my`
- **认证**: 需要
- **响应**: 用户持有的会员卡列表

#### 4. 使用会员卡
- **接口**: `POST /api/card/use`
- **认证**: 需要
- **参数**:
  ```json
  {
    "cardId": 1,
    "hours": 2
  }
  ```

### 公告相关接口

#### 1. 获取公告列表
- **接口**: `GET /api/announcement/list`
- **响应**: 公告列表

#### 2. 获取公告详情
- **接口**: `GET /api/announcement/detail?id=1`
- **参数**: `id` - 公告ID
- **响应**: 公告详细信息

## 数据库说明

### 主要数据表

1. **users** - 用户表
2. **venues** - 场馆表
3. **areas** - 区域表
4. **seats** - 座位表
5. **orders** - 订单表
6. **cards** - 会员卡表
7. **user_cards** - 用户会员卡表
8. **announcements** - 公告表
9. **reviews** - 评价表
10. **point_logs** - 积分记录表

详细的数据库结构请参考 `database/init.sql`。

## 技术栈

- **Node.js** - JavaScript运行环境
- **Express** - Web框架
- **MySQL** - 数据库
- **mysql2** - MySQL客户端（支持Promise）
- **JWT** - 身份认证
- **bcrypt** - 密码加密
- **moment** - 时间处理
- **cors** - 跨域支持

## 开发规范

### 代码规范

- 使用 ES6+ 语法
- 异步操作使用 async/await
- 统一使用响应工具函数（success/error）
- 错误处理要完整

### 目录规范

- 路由文件放在 `routes/` 目录
- 业务逻辑放在 `controllers/` 目录
- 中间件放在 `middlewares/` 目录
- 工具函数放在 `utils/` 目录

### 提交规范

- feat: 新功能
- fix: 修复bug
- docs: 文档更新
- style: 代码格式调整
- refactor: 代码重构
- test: 测试相关
- chore: 构建/工具相关

## 部署说明

### 生产环境配置

1. 修改 `.env` 中的配置：
   - 设置 `NODE_ENV=production`
   - 修改数据库密码为强密码
   - 修改JWT密钥为复杂密钥

2. 使用PM2部署：
   ```bash
   npm install -g pm2
   pm2 start server.js --name echo-backend
   pm2 save
   pm2 startup
   ```

3. 配置Nginx反向代理（可选）

## 常见问题

### 1. 数据库连接失败
- 检查MySQL服务是否启动
- 检查 `.env` 中的数据库配置是否正确
- 检查数据库是否已创建

### 2. 端口被占用
- 修改 `.env` 中的 `PORT` 配置
- 或者关闭占用端口的程序

### 3. Token验证失败
- 检查请求头中是否包含 `Authorization`
- Token格式：`Bearer <token>`
- 检查JWT密钥是否正确

## 联系方式

如有问题，请联系开发者。

## 许可证

ISC

