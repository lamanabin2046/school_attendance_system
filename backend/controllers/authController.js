const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const { sendTokenResponse, generateAccessToken } = require('../utils/jwt');

// ─── @route   POST /api/auth/login ──────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email })
      .populate('municipality', 'name code')
      .populate('school', 'name code type ward')
      .populate('ward', 'wardNumber name');

    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    user.lastLogin = new Date();
    const refreshToken = sendTokenResponse(user, 200, res);
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
  } catch (err) {
    next(err);
  }
};

// ─── @route   POST /api/auth/refresh ────────────────────────────────────────
const refresh = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken;

    if (!token) {
      return res.status(401).json({ success: false, message: 'No refresh token.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id)
      .populate('municipality', 'name code')
      .populate('school', 'name code type')
      .populate('ward', 'wardNumber name');

    if (!user || user.refreshToken !== token || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token.' });
    }

    const accessToken = generateAccessToken(user._id, user.role);
    res.json({ success: true, accessToken });
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
    }
    next(err);
  }
};

// ─── @route   POST /api/auth/logout ─────────────────────────────────────────
const logout = async (req, res, next) => {
  try {
    req.user.refreshToken = null;
    await req.user.save({ validateBeforeSave: false });
    res.clearCookie('refreshToken').json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
};

// ─── @route   GET /api/auth/me ───────────────────────────────────────────────
const getMe = async (req, res, next) => {
  try {
    const user = req.user;
    let extra = {};

    if (user.role === 'class_teacher') {
      extra.teacher = await Teacher.findOne({ user: user._id }).populate('assignedClasses');
    }

    if (user.role === 'parent') {
      extra.children = await Student.find({ 'parents.user': user._id })
        .populate('class', 'grade section')
        .populate('school', 'name code');
    }

    res.json({ success: true, user: { ...user.toJSON(), ...extra } });
  } catch (err) {
    next(err);
  }
};

// ─── @route   PUT /api/auth/change-password ─────────────────────────────────
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);

    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { login, refresh, logout, getMe, changePassword };