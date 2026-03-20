const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Student = require('../models/Student');

// ─── Create student ───────────────────────────────────────────────────────────
router.post('/', protect, authorize('school_admin', 'municipality_admin'), async (req, res, next) => {
  try {
    const student = await Student.create(req.body);
    res.status(201).json({ success: true, data: student });
  } catch (err) { next(err); }
});

// ─── Get single student ───────────────────────────────────────────────────────
router.get('/:id', protect, async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('class', 'grade section academicYear')
      .populate('school', 'name code')
      .populate('parents.user', 'name email phone');

    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });

    // Parent can only view their own child
    if (req.user.role === 'parent') {
      const isParent = student.parents.some(
        (p) => p.user?._id?.toString() === req.user._id.toString()
      );
      if (!isParent) return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.json({ success: true, data: student });
  } catch (err) { next(err); }
});

// ─── Update student ───────────────────────────────────────────────────────────
router.put('/:id', protect, authorize('school_admin', 'municipality_admin'), async (req, res, next) => {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });
    res.json({ success: true, data: student });
  } catch (err) { next(err); }
});

// ─── Promote students to next grade ──────────────────────────────────────────
router.post('/promote', protect, authorize('school_admin', 'municipality_admin'), async (req, res, next) => {
  try {
    const { studentIds, newClassId, newAcademicYear } = req.body;
    await Student.updateMany(
      { _id: { $in: studentIds } },
      { class: newClassId, academicYear: newAcademicYear }
    );
    res.json({ success: true, message: `${studentIds.length} students promoted.` });
  } catch (err) { next(err); }
});

// ─── Deactivate student ───────────────────────────────────────────────────────
router.delete('/:id', protect, authorize('school_admin', 'municipality_admin'), async (req, res, next) => {
  try {
    await Student.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'Student deactivated.' });
  } catch (err) { next(err); }
});

module.exports = router;