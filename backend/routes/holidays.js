const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Holiday = require('../models/Holiday');

// ─── CREATE HOLIDAY ─────────────────────────────────────────────────────────
router.post('/', protect, authorize('school_admin', 'municipality_admin'), async (req, res, next) => {
  try {
    const { name, description, startDate, endDate, type } = req.body;
    const schoolId = req.body.schoolId || req.user.schoolId;

    // Validation
    if (!name || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Name, start date, and end date are required',
      });
    }

    if (new Date(startDate) >= new Date(endDate)) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date',
      });
    }

    const holiday = new Holiday({
      school: schoolId,
      name,
      description: description || '',
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      type: type || 'holiday',
      createdBy: req.user._id,
    });

    await holiday.save();
    await holiday.populate('createdBy', 'firstName lastName email');

    res.status(201).json({
      success: true,
      message: 'Holiday created successfully',
      data: holiday,
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET HOLIDAYS FOR SCHOOL ──────────────────────────────────────────────
router.get('/school/:schoolId', protect, async (req, res, next) => {
  try {
    const { schoolId } = req.params;
    const { year } = req.query;

    const query = {
      school: schoolId,
      isActive: true,
    };

    if (year) {
      const startYear = new Date(year, 0, 1);
      const endYear = new Date(year, 11, 31);
      query.startDate = { $lte: endYear };
      query.endDate = { $gte: startYear };
    }

    const holidays = await Holiday.find(query)
      .populate('createdBy', 'firstName lastName email')
      .sort({ startDate: 1 });

    res.json({
      success: true,
      data: holidays,
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET SINGLE HOLIDAY ────────────────────────────────────────────────────
router.get('/:id', protect, async (req, res, next) => {
  try {
    const holiday = await Holiday.findById(req.params.id)
      .populate('createdBy', 'firstName lastName email');

    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: 'Holiday not found',
      });
    }

    res.json({
      success: true,
      data: holiday,
    });
  } catch (err) {
    next(err);
  }
});

// ─── UPDATE HOLIDAY ────────────────────────────────────────────────────────
router.put('/:id', protect, authorize('school_admin', 'municipality_admin'), async (req, res, next) => {
  try {
    const { name, description, startDate, endDate, type, isActive } = req.body;

    if (startDate && endDate && new Date(startDate) >= new Date(endDate)) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date',
      });
    }

    const updateData = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (startDate) updateData.startDate = new Date(startDate);
    if (endDate) updateData.endDate = new Date(endDate);
    if (type) updateData.type = type;
    if (isActive !== undefined) updateData.isActive = isActive;

    const holiday = await Holiday.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('createdBy', 'firstName lastName email');

    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: 'Holiday not found',
      });
    }

    res.json({
      success: true,
      message: 'Holiday updated successfully',
      data: holiday,
    });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE HOLIDAY ────────────────────────────────────────────────────────
router.delete('/:id', protect, authorize('school_admin', 'municipality_admin'), async (req, res, next) => {
  try {
    const holiday = await Holiday.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: 'Holiday not found',
      });
    }

    res.json({
      success: true,
      message: 'Holiday deleted successfully',
      data: holiday,
    });
  } catch (err) {
    next(err);
  }
});

// ─── CHECK IF DATE IS HOLIDAY ──────────────────────────────────────────────
router.get('/check/:schoolId/:date', protect, async (req, res, next) => {
  try {
    const { schoolId, date } = req.params;
    const checkDate = new Date(date);

    const holiday = await Holiday.findOne({
      school: schoolId,
      isActive: true,
      startDate: { $lte: checkDate },
      endDate: { $gte: checkDate },
    });

    res.json({
      success: true,
      isHoliday: !!holiday,
      holiday: holiday || null,
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET HOLIDAYS WITH WORKING DAYS ────────────────────────────────────────
router.get('/school/:schoolId/active', protect, async (req, res, next) => {
  try {
    const { schoolId } = req.params;
    const { month, year } = req.query;

    let query = {
      school: schoolId,
      isActive: true,
    };

    if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      query.startDate = { $lte: endDate };
      query.endDate = { $gte: startDate };
    }

    const holidays = await Holiday.find(query).sort({ startDate: 1 });

    // Calculate total holiday days
    let totalHolidayDays = 0;
    holidays.forEach(h => {
      const days = (new Date(h.endDate) - new Date(h.startDate)) / (1000 * 60 * 60 * 24) + 1;
      totalHolidayDays += days;
    });

    res.json({
      success: true,
      data: holidays,
      totalHolidayDays,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;