const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const User = require('../models/User');
const Student = require('../models/Student');

// ─── Get all users ────────────────────────────────────────────────────────────
router.get('/', protect, authorize('municipality_admin', 'school_admin'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.user.role === 'school_admin') filter.school = req.user.school._id;
    const users = await User.find(filter)
      .populate('school', 'name')
      .populate('ward', 'wardNumber')
      .sort('name');
    res.json({ success: true, count: users.length, data: users });
  } catch (err) { next(err); }
});

// ─── Create user ──────────────────────────────────────────────────────────────
router.post('/', protect, authorize('municipality_admin', 'school_admin'), async (req, res, next) => {
  try {
    const { name, email, phone, password, role, school, ward, municipality } = req.body;

    if (req.user.role === 'school_admin') {
      const allowed = ['class_teacher', 'smc_member', 'parent'];
      if (!allowed.includes(role)) {
        return res.status(403).json({
          success: false,
          message: `School admin cannot create role: ${role}`,
        });
      }
    }

    const user = await User.create({
      name, email, phone, password, role,
      school: school || req.user.school?._id,
      ward: ward || null,
      municipality: municipality || req.user.municipality?._id,
    });

    res.status(201).json({ success: true, data: user });
  } catch (err) { next(err); }
});

// ─── Get single user ──────────────────────────────────────────────────────────
router.get('/:id', protect, authorize('municipality_admin', 'school_admin'), async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('school', 'name')
      .populate('ward', 'wardNumber name')
      .populate('municipality', 'name');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
});

// ─── Update user ──────────────────────────────────────────────────────────────
router.put('/:id', protect, authorize('municipality_admin', 'school_admin'), async (req, res, next) => {
  try {
    delete req.body.password;
    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
});

// ─── Toggle user active/inactive ─────────────────────────────────────────────
router.patch('/:id/toggle-active', protect, authorize('municipality_admin', 'school_admin'), async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });
    res.json({ success: true, isActive: user.isActive });
  } catch (err) { next(err); }
});

// ─── Create parent and link to student ───────────────────────────────────────
router.post('/parent', protect, authorize('school_admin', 'municipality_admin'), async (req, res, next) => {
  try {
    const { name, email, phone, password, studentId, relation } = req.body;

    const student = await Student.findById(studentId);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });

    const user = await User.create({
      name, email, phone,
      password: password || `Parent@${Date.now()}`,
      role: 'parent',
      school: student.school,
      municipality: req.user.municipality?._id,
    });

    const isPrimary = student.parents.length === 0;
    student.parents.push({ user: user._id, relation: relation || 'guardian', isPrimary });
    await student.save();

    res.status(201).json({ success: true, data: user, student });
  } catch (err) { next(err); }
});

module.exports = router;