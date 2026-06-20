const jwt = require('jsonwebtoken');
require('dotenv').config();

const ADMIN_ROLE_ID = 1;
const USER_ROLE_ID = 2;
const UPLOADER_ROLE_ID = 3;

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Không có token' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ message: 'Token không hợp lệ' });
    }

    req.user = decoded;
    next();
  });
};

const optionalVerifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return next();

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (!err) req.user = decoded;
    next();
  });
};

const isAdmin = (req, res, next) => {
  if (Number(req.user?.role_id) !== ADMIN_ROLE_ID) {
    return res.status(403).json({ message: 'Không có quyền admin' });
  }
  next();
};

const isAdminOrUploader = (req, res, next) => {
  const roleId = Number(req.user?.role_id);
  if (![ADMIN_ROLE_ID, UPLOADER_ROLE_ID].includes(roleId)) {
    return res.status(403).json({ message: 'Không có quyền quản lý nội dung' });
  }
  next();
};

module.exports = {
  ADMIN_ROLE_ID,
  USER_ROLE_ID,
  UPLOADER_ROLE_ID,
  verifyToken,
  optionalVerifyToken,
  isAdmin,
  isAdminOrUploader,
};
