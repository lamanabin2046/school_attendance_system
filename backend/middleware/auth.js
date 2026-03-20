const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ─── Protect: verify access token ────────────────────────────────────────────
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized. No token.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id)
      .populate('municipality', 'name code')
      .populate('school', 'name code type')
      .populate('ward', 'wardNumber name');

    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'User not found or deactivated.' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired.', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token.' });
  }
};

// ─── Authorize: restrict to specific roles ───────────────────────────────────
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not allowed to access this resource.`,
      });
    }
    next();
  };
};

// ─── School scope guard ──────────────────────────────────────────────────────
const schoolScope = async (req, res, next) => {
  const schoolId = req.params.schoolId || req.body.schoolId || req.query.schoolId;

  if (req.user.role === 'municipality_admin') return next();
  if (req.user.role === 'ward_chairperson') return next();

  if (!schoolId) return next();

  const userSchoolId = req.user.school?._id?.toString();
  if (userSchoolId !== schoolId) {
    return res.status(403).json({
      success: false,
      message: 'You do not have access to this school.',
    });
  }
  next();
};

module.exports = { protect, authorize, schoolScope };