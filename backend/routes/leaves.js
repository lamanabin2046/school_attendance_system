const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');

let Leave, Student;

// Lazy load models
function getLeaveModel() {
  if (!Leave) {
    Leave = require('../models/Leave');
  }
  return Leave;
}

function getStudentModel() {
  if (!Student) {
    Student = require('../models/Student');
  }
  return Student;
}

// REQUEST LEAVE
router.post('/', protect, authorize('class_teacher', 'school_admin', 'parent'), async (req, res, next) => {
  try {
    const Leave = getLeaveModel();
    const Student = getStudentModel();
    const { studentId, startDate, endDate, reason } = req.body;

    if (!studentId || !startDate || !endDate || !reason) {
      return res.status(400).json({
        success: false,
        message: 'Student ID, start date, end date, and reason are required',
      });
    }

    if (new Date(startDate) >= new Date(endDate)) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date',
      });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
      });
    }

    const leave = new Leave({
      school: student.school,
      student: studentId,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      reason,
      createdBy: req.user._id,
    });

    await leave.save();
    await leave.populate('student', 'firstName lastName rollNumber class');

    res.status(201).json({
      success: true,
      message: 'Leave request submitted',
      data: leave,
    });
  } catch (err) {
    next(err);
  }
});

// GET PENDING LEAVES
router.get('/pending/:schoolId', protect, authorize('school_admin', 'class_teacher'), async (req, res, next) => {
  try {
    const Leave = getLeaveModel();
    const { schoolId } = req.params;

    const leaves = await Leave.find({
      school: schoolId,
      status: 'pending',
    })
      .populate('student', 'firstName lastName rollNumber')
      .populate('createdBy', 'firstName lastName email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: leaves,
    });
  } catch (err) {
    next(err);
  }
});

// GET STUDENT LEAVES
router.get('/student/:studentId', protect, async (req, res, next) => {
  try {
    const Leave = getLeaveModel();
    const { studentId } = req.params;
    const { status } = req.query;

    const query = { student: studentId };
    if (status) query.status = status;

    const leaves = await Leave.find(query)
      .populate('student', 'firstName lastName')
      .sort({ startDate: -1 });

    res.json({
      success: true,
      data: leaves,
    });
  } catch (err) {
    next(err);
  }
});

// APPROVE LEAVE
router.put('/:id/approve', protect, authorize('school_admin', 'class_teacher'), async (req, res, next) => {
  try {
    const Leave = getLeaveModel();
    const leave = await Leave.findByIdAndUpdate(
      req.params.id,
      {
        status: 'approved',
        approvedBy: req.user._id,
        approvalDate: new Date(),
      },
      { new: true }
    ).populate('student', 'firstName lastName');

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found',
      });
    }

    res.json({
      success: true,
      message: 'Leave approved successfully',
      data: leave,
    });
  } catch (err) {
    next(err);
  }
});

// REJECT LEAVE
router.put('/:id/reject', protect, authorize('school_admin', 'class_teacher'), async (req, res, next) => {
  try {
    const Leave = getLeaveModel();
    const { rejectionReason } = req.body;

    if (!rejectionReason) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required',
      });
    }

    const leave = await Leave.findByIdAndUpdate(
      req.params.id,
      {
        status: 'rejected',
        approvedBy: req.user._id,
        approvalDate: new Date(),
        rejectionReason,
      },
      { new: true }
    ).populate('student', 'firstName lastName');

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found',
      });
    }

    res.json({
      success: true,
      message: 'Leave rejected',
      data: leave,
    });
  } catch (err) {
    next(err);
  }
});

// GET ALL LEAVES FOR SCHOOL
router.get('/school/:schoolId/all', protect, async (req, res, next) => {
  try {
    const Leave = getLeaveModel();
    const { schoolId } = req.params;
    const { status } = req.query;

    let query = { school: schoolId };
    if (status) query.status = status;

    const leaves = await Leave.find(query)
      .populate('student', 'firstName lastName rollNumber')
      .populate('approvedBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: leaves,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;