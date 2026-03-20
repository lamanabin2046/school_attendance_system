const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Teacher = require('../models/Teacher');

router.post('/', protect, authorize('school_admin', 'municipality_admin'),
  async (req, res, next) => {
    try {
      const teacher = await Teacher.create(req.body);
      res.status(201).json({ success: true, data: teacher });
    } catch (err) { next(err); }
  }
);

router.get('/:id', protect, async (req, res, next) => {
  try {
    const teacher = await Teacher.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('assignedClasses', 'grade section');
    if (!teacher) return res.status(404).json({ success: false, message: 'Teacher not found.' });
    res.json({ success: true, data: teacher });
  } catch (err) { next(err); }
});

router.put('/:id', protect, authorize('school_admin', 'municipality_admin'),
  async (req, res, next) => {
    try {
      const teacher = await Teacher.findByIdAndUpdate(req.params.id, req.body, {
        new: true, runValidators: true,
      });
      if (!teacher) return res.status(404).json({ success: false, message: 'Teacher not found.' });
      res.json({ success: true, data: teacher });
    } catch (err) { next(err); }
  }
);

module.exports = router;