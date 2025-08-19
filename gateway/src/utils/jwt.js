const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRY = process.env.JWT_EXPIRY || '15m';
const REFRESH_TOKEN_EXPIRY = process.env.REFRESH_TOKEN_EXPIRY || '7d';

const generateAccessToken = (user) => {
  const payload = {
    userId: user.id,
    email: user.email,
    tenantId: user.tenantId,
    role: user.role
  };
  
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY });
};

const generateRefreshToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

const verifyToken = (token) => {
  return jwt.verify(token, JWT_SECRET);
};

const getRefreshTokenExpiry = () => {
  const ms = require('ms');
  return new Date(Date.now() + ms(REFRESH_TOKEN_EXPIRY));
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  getRefreshTokenExpiry
};