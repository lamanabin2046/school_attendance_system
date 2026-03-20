const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Class = require('../models/Class');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');

// ─── Create class ─────────────────────────────────────────────────────────────
router.post('/', protect, authorize('school_admin', 'municipality_admin'), async (req, res, next) => {
  try {
    const classDoc = await Class.create(req.body);
    res.status(201).json({ success: true, data: classDoc });
  } catch (err) { next(err); }
});

// ─── Get single class ─────────────────────────────────────────────────────────
router.get('/:id', protect, async (req, res, next) => {
  try {
    const classDoc = await Class.findById(req.params.id)
      .populate('classTeacher', 'name phone')
      .populate('school', 'name code');
    if (!classDoc) return res.status(404).json({ success: false, message: 'Class not found.' });
    res.json({ success: true, data: classDoc });
  } catch (err) { next(err); }
});

// ─── Update class ─────────────────────────────────────────────────────────────
router.put('/:id', protect, authorize('school_admin', 'municipality_admin'), async (req, res, next) => {
  try {
    const classDoc = await Class.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('classTeacher', 'name');

    if (!classDoc) return res.status(404).json({ success: false, message: 'Class not found.' });

    // If classTeacher was assigned, update the Teacher document too
    if (req.body.classTeacher) {
      await Teacher.findByIdAndUpdate(req.body.classTeacher, {
        $addToSet: { assignedClasses: classDoc._id },
      });
    }

    res.json({ success: true, data: classDoc });
  } catch (err) { next(err); }
});

// ─── Get students of a class ──────────────────────────────────────────────────
router.get('/:id/students', protect, async (req, res, next) => {
  try {
    const students = await Student.find({ class: req.params.id, isActive: true })
      .sort('rollNumber');
    res.json({ success: true, data: students });
  } catch (err) { next(err); }
});

// ─── Delete / deactivate class ────────────────────────────────────────────────
router.delete('/:id', protect, authorize('school_admin', 'municipality_admin'), async (req, res, next) => {
  try {
    await Class.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'Class deactivated.' });
  } catch (err) { next(err); }
});

module.exports = router;