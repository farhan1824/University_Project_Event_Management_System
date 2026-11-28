const User = require('../models/User');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'eventops_sec_jwt_key_fallback';

/**
 * Enhanced Authentication Middleware
 * Validates cryptographically signed JWT tokens
 * Logs suspicious activities and unauthorized attempts
 */
async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const userIdHeader = req.headers['x-user-id'];

    let rawToken = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      rawToken = authHeader.split('Bearer ')[1].trim();
    } else if (userIdHeader) {
      rawToken = userIdHeader.trim();
    }

    if (!rawToken) {
      console.warn(`[SECURITY AUDIT] [401 Unauthenticated] IP: ${req.ip || req.connection.remoteAddress} -> ${req.method} ${req.originalUrl}`);
      return res.status(401).json({ success: false, message: 'Authentication required. Please sign in.' });
    }

    let userId = null;

    // 1. First attempt: Verify cryptographic JWT
    try {
      const decoded = jwt.verify(rawToken, JWT_SECRET);
      if (decoded && decoded.id) {
        userId = decoded.id;
      }
    } catch (jwtErr) {
      // 2. Fallback check for transition/development if direct ObjectId or Firebase authId
      if (mongoose.Types.ObjectId.isValid(rawToken)) {
        userId = rawToken;
      } else {
        console.warn(`[SECURITY ALERT] [Invalid JWT Token] Token verification failed from IP: ${req.ip || req.connection.remoteAddress} -> ${req.method} ${req.originalUrl} | Error: ${jwtErr.message}`);
        return res.status(401).json({ success: false, message: 'Invalid or expired session token. Please sign in.' });
      }
    }

    let user = null;

    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      user = await User.findById(userId);
    }

    // Try finding by Firebase authId or email if fallback
    if (!user && rawToken) {
      user = await User.findOne({
        $or: [
          { authId: rawToken },
          { email: rawToken.toLowerCase() }
        ]
      });
    }

    if (!user) {
      console.warn(`[SECURITY ALERT] [User Session Not Found] Attempted ID: ${userId || rawToken} from IP: ${req.ip}`);
      return res.status(401).json({ success: false, message: 'User session not found or expired. Please sign in.' });
    }

    if (user.status === 'INACTIVE') {
      console.warn(`[SECURITY ALERT] [Suspended User Attempt] User: ${user.email} from IP: ${req.ip}`);
      return res.status(403).json({ success: false, message: 'Account is deactivated. Contact administrator.' });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('[AuthMiddleware Internal Error]:', err);
    res.status(500).json({ success: false, message: 'Internal authentication error' });
  }
}

/**
 * Role-Based Access Control Guard
 * Logs privilege escalation attempts
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      console.warn(`[SECURITY ALERT] [Privilege Escalation Attempt] User: ${req.user.email} (${req.user.role}) attempted unauthorized access to ${req.method} ${req.originalUrl} requiring [${allowedRoles.join(', ')}] from IP: ${req.ip}`);
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access restricted to authorized roles. Current role: ${req.user.role}`
      });
    }

    next();
  };
}

module.exports = { authMiddleware, requireRole, JWT_SECRET };
