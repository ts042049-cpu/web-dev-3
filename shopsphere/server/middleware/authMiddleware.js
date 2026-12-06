const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const tokenIssuedBeforePasswordChange = (decoded, passwordChangedAt) => {
  if (!passwordChangedAt || !decoded?.iat) return false;
  return decoded.iat * 1000 < passwordChangedAt.getTime() - 1000;
};

const protect = asyncHandler(async (req, res, next) => {
  let token = null;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    res.status(401);
    throw new Error('Not authorized. Authentication token is missing.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    res.status(401);
    throw new Error('Not authorized. Token is invalid or expired.');
  }

  const user = await User.findById(decoded.id).select('-passwordHash +passwordChangedAt');
  if (!user) {
    res.status(401);
    throw new Error('User belonging to this token no longer exists.');
  }

  if (tokenIssuedBeforePasswordChange(decoded, user.passwordChangedAt)) {
    res.status(401);
    throw new Error('Password was recently changed. Please sign in again.');
  }

  if (!user.isActive) {
    res.status(403);
    throw new Error('Your account has been deactivated. Please contact support.');
  }

  req.user = user;
  next();
});

// Attaches req.user when a valid Bearer token is present, otherwise continues as guest
const optionalAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next();
  }

  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-passwordHash +passwordChangedAt');
    if (user && user.isActive && !tokenIssuedBeforePasswordChange(decoded, user.passwordChangedAt)) {
      req.user = user;
    }
  } catch {
    // Public routes proceed unauthenticated when optional token is invalid
  }
  return next();
});

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    res.status(403);
    throw new Error('Access denied. Insufficient permissions.');
  }
  next();
};

module.exports = {
  protect,
  optionalAuth,
  authorize,
};
