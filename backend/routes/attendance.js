
const express = require('express');
const router = express.Router();
const {
  markAttendance,
  editAttendance,
  getClassAttendance,
  getSchoolAttendance,
  getMunicipalityAttendance,
  getStudentAttendance,
} = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');

// ─── Mark attendance ──────────────────────────────────────────────────────────
router.post(
  '/',
  protect,
  authorize('class_teacher', 'school_admin'),
  markAttendance
);

// ─── Edit attendance ──────────────────────────────────────────────────────────
router.put(
  '/:id',
  protect,
  authorize('class_teacher', 'school_admin'),
  editAttendance
);

// ─── Get class attendance for a date ─────────────────────────────────────────
router.get(
  '/class/:classId',
  protect,
  authorize('class_teacher', 'school_admin', 'smc_member'),
  getClassAttendance
);

// ─── Get school attendance summary ───────────────────────────────────────────
router.get(
  '/school/:schoolId',
  protect,
  authorize('school_admin', 'smc_member', 'ward_chairperson', 'municipality_admin'),
  getSchoolAttendance
);

// ─── Get municipality attendance summary ─────────────────────────────────────
router.get(
  '/municipality/:municipalityId',
  protect,
  authorize('municipality_admin'),
  getMunicipalityAttendance
);

// ─── Get student attendance (parent + admins) ─────────────────────────────────
router.get(
  '/student/:studentId',
  protect,
  authorize('parent', 'school_admin', 'municipality_admin', 'class_teacher'),
  getStudentAttendance
);

module.exports = router;