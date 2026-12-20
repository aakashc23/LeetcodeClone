import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/**
 * Like authenticateToken, but never rejects: when a valid Bearer token is present,
 * req.user is set to the user (without password); otherwise req.user stays undefined.
 * Use it for public endpoints that show extra, viewer-specific data to signed-in users.
 */
export const optionalAuth = async (req, _res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (token && process.env.JWT_SECRET) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded?.userId) {
        const user = await User.findById(decoded.userId).select('-password');
        if (user && !user.get('isDeleted')) req.user = user;
      }
    }
  } catch {
    // Invalid or expired token: treat as anonymous.
  }
  next();
};

export default optionalAuth;
