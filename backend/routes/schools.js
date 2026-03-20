const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const School = require('../models/School');
const Class = require('../models/Class');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');

// ─── Get all schools ──────────────────────────────────────────────────────────
router.get('/', protect, authorize('municipality_admin', 'ward_chairperson'), async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (req.user.role === 'ward_chairperson') filter.ward = req.user.ward._id;
    const schools = await School.find(filter)
      .populate('ward', 'wardNumber name')
      .sort('name');
    res.json({ success: true, count: schools.length, data: schools });
  } catch (err) { next(err); }
});

// ─── Get single school ────────────────────────────────────────────────────────
router.get('/:id', protect, async (req, res, next) => {
  try {
    const school = await School.findById(req.params.id)
      .populate('ward', 'wardNumber name')
      .populate('municipality', 'name');
    if (!school) return res.status(404).json({ success: false, message: 'School not found.' });
    res.json({ success: true, data: school });
  } catch (err) { next(err); }
});

// ─── Create school ────────────────────────────────────────────────────────────
router.post('/', protect, authorize('municipality_admin'), async (req, res, next) => {
  try {
    const school = await School.create({
      ...req.body,
      municipality: req.user.municipality._id,
    });
    res.status(201).json({ success: true, data: school });
  } catch (err) { next(err); }
});

// ─── Update school ────────────────────────────────────────────────────────────
router.put('/:id', protect, authorize('municipality_admin', 'school_admin'), async (req, res, next) => {
  try {
    const school = await School.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!school) return res.status(404).json({ success: false, message: 'School not found.' });
    res.json({ success: true, data: school });
  } catch (err) { next(err); }
});

// ─── Get classes in a school ──────────────────────────────────────────────────
router.get('/:id/classes', protect, async (req, res, next) => {
  try {
    const classes = await Class.find({ school: req.params.id, isActive: true })
      .populate('classTeacher', 'name')
      .sort({ grade: 1, section: 1 });
    res.json({ success: true, data: classes });
  } catch (err) { next(err); }
});

// ─── Get teachers in a school ─────────────────────────────────────────────────
router.get('/:id/teachers', protect, authorize('school_admin', 'municipality_admin'), async (req, res, next) => {
  try {
    const teachers = await Teacher.find({ school: req.params.id, isActive: true })
      .populate('user', 'email lastLogin')
      .populate('assignedClasses', 'grade section')
      .sort('name');
    res.json({ success: true, data: teachers });
  } catch (err) { next(err); }
});

// ─── Get students in a school ─────────────────────────────────────────────────
router.get('/:id/students', protect, authorize('school_admin', 'municipality_admin', 'smc_member'), async (req, res, next) => {
  try {
    const filter = { school: req.params.id, isActive: true };
    if (req.query.classId) filter.class = req.query.classId;
    const students = await Student.find(filter)
      .populate('class', 'grade section')
      .sort({ rollNumber: 1 });
    res.json({ success: true, count: students.length, data: students });
  } catch (err) { next(err); }
});

module.exports = router;