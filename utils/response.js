/**
 * 统一响应格式工具
 */

/**
 * 成功响应
 * @param {Object} res - Express响应对象
 * @param {*} data - 响应数据
 * @param {String} message - 响应消息
 */
function success(res, data = null, message = '操作成功') {
  res.json({
    code: 0,
    message: message,
    data: data
  });
}

/**
 * 失败响应
 * @param {Object} res - Express响应对象
 * @param {String} message - 错误消息
 * @param {Number} code - 错误代码
 */
function error(res, message = '操作失败', code = 1) {
  res.json({
    code: code,
    message: message,
    data: null
  });
}

/**
 * 分页响应
 * @param {Object} res - Express响应对象
 * @param {Array} list - 数据列表
 * @param {Number} total - 总数
 * @param {Number} page - 当前页
 * @param {Number} pageSize - 每页大小
 */
function pagination(res, list, total, page, pageSize) {
  res.json({
    code: 0,
    message: '获取成功',
    data: {
      list: list,
      total: total,
      page: page,
      pageSize: pageSize,
      totalPages: Math.ceil(total / pageSize)
    }
  });
}

module.exports = {
  success,
  error,
  pagination
};

