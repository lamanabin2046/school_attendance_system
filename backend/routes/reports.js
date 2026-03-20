const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Attendance = require('../models/Attendance');
const School = require('../models/School');
const mongoose = require('mongoose');
const Student = require('../models/Student');

// ─── Monthly report for a class ───────────────────────────────────────────────
router.get('/class/:classId/monthly', protect,
  authorize('class_teacher', 'school_admin', 'smc_member', 'municipality_admin'),
  async (req, res, next) => {
    try {
      const { classId } = req.params;
      const { month, year } = req.query;

      const from = new Date(year, month - 1, 1);
      const to = new Date(year, month, 0);

      const records = await Attendance.find({
        class: classId,
        date: { $gte: from, $lte: to },
      }).populate('records.student', 'name rollNumber');

      const studentMap = {};
      for (const att of records) {
        for (const rec of att.records) {
          const id = rec.student?._id?.toString();
          if (!id) continue;
          if (!studentMap[id]) {
            studentMap[id] = {
              student: rec.student,
              total: 0, present: 0, absent: 0, late: 0, excused: 0,
              dailyRecords: [],
            };
          }
          studentMap[id].total++;
          studentMap[id][rec.status] = (studentMap[id][rec.status] || 0) + 1;
          studentMap[id].dailyRecords.push({ date: att.date, status: rec.status });
        }
      }

      const result = Object.values(studentMap).sort(
        (a, b) => a.student.rollNumber - b.student.rollNumber
      );

      res.json({ success: true, data: result, workingDays: records.length });
    } catch (err) { next(err); }
  }
);

// ─── School monthly summary ───────────────────────────────────────────────────
router.get('/school/:schoolId/monthly', protect,
  authorize('school_admin', 'smc_member', 'ward_chairperson', 'municipality_admin'),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;
      const { month, year } = req.query;

      const from = new Date(year, month - 1, 1);
      const to = new Date(year, month, 0);

      const result = await Attendance.aggregate([
        {
          $match: {
            school: new mongoose.Types.ObjectId(schoolId),
            date: { $gte: from, $lte: to },
          },
        },
        {
          $group: {
            _id: '$class',
            workingDays: { $sum: 1 },
            totalPresent: { $sum: '$summary.present' },
            totalAbsent: { $sum: '$summary.absent' },
            totalStudents: { $sum: '$summary.total' },
          },
        },
        {
          $lookup: {
            from: 'classes',
            localField: '_id',
            foreignField: '_id',
            as: 'classInfo',
          },
        },
        { $unwind: '$classInfo' },
        { $sort: { 'classInfo.grade': 1 } },
      ]);

      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }
);

// ─── Ward monthly report ──────────────────────────────────────────────────────
router.get('/ward/:wardId/monthly', protect,
  authorize('ward_chairperson', 'municipality_admin'),
  async (req, res, next) => {
    try {
      const { wardId } = req.params;
      const { month, year } = req.query;

      const from = new Date(year, month - 1, 1);
      const to = new Date(year, month, 0);

      const schools = await School.find({ ward: wardId, isActive: true });
      const schoolIds = schools.map((s) => s._id);

      const result = await Attendance.aggregate([
        { $match: { school: { $in: schoolIds }, date: { $gte: from, $lte: to } } },
        {
          $group: {
            _id: '$school',
            totalPresent: { $sum: '$summary.present' },
            totalAbsent: { $sum: '$summary.absent' },
            totalStudents: { $sum: '$summary.total' },
            workingDays: { $addToSet: '$date' },
          },
        },
      ]);

      const schoolMap = Object.fromEntries(schools.map((s) => [s._id.toString(), s]));
      const data = result.map((r) => ({
        school: schoolMap[r._id.toString()],
        totalPresent: r.totalPresent,
        totalAbsent: r.totalAbsent,
        totalStudents: r.totalStudents,
        workingDays: r.workingDays.length,
        attendanceRate: r.totalStudents > 0
          ? ((r.totalPresent / r.totalStudents) * 100).toFixed(1)
          : 0,
      }));

      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// ─── Municipality monthly report ──────────────────────────────────────────────
router.get('/municipality/monthly', protect,
  authorize('municipality_admin'),
  async (req, res, next) => {
    try {
      const { month, year } = req.query;
      const from = new Date(year, month - 1, 1);
      const to = new Date(year, month, 0);
      const municipalityId = req.user.municipality._id;

      const schools = await School.find({ municipality: municipalityId, isActive: true })
        .populate('ward', 'wardNumber name');
      const schoolIds = schools.map((s) => s._id);

      const result = await Attendance.aggregate([
        { $match: { school: { $in: schoolIds }, date: { $gte: from, $lte: to } } },
        {
          $group: {
            _id: '$school',
            totalPresent: { $sum: '$summary.present' },
            totalAbsent: { $sum: '$summary.absent' },
            totalStudents: { $sum: '$summary.total' },
          },
        },
      ]);

      const schoolMap = Object.fromEntries(schools.map((s) => [s._id.toString(), s]));
      const data = result.map((r) => ({
        school: schoolMap[r._id.toString()],
        totalPresent: r.totalPresent,
        totalAbsent: r.totalAbsent,
        totalStudents: r.totalStudents,
        attendanceRate: r.totalStudents > 0
          ? ((r.totalPresent / r.totalStudents) * 100).toFixed(1)
          : 0,
      }));

      const grand = data.reduce(
        (acc, r) => {
          acc.present += r.totalPresent;
          acc.absent += r.totalAbsent;
          acc.total += r.totalStudents;
          return acc;
        },
        { present: 0, absent: 0, total: 0 }
      );

      res.json({ success: true, data, grandTotal: grand });
    } catch (err) { next(err); }
  }
);

// ─── Municipality daily attendance ────────────────────────────────────────────
router.get('/municipality/:municipalityId/daily', protect,
  authorize('municipality_admin', 'ward_chairperson'),
  async (req, res, next) => {
    try {
      const { municipalityId } = req.params;
      const { date } = req.query;

      if (!date) {
        return res.status(400).json({
          success: false,
          message: 'Date parameter is required',
        });
      }

      const dateObj = new Date(date);
      const from = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
      const to = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 23, 59, 59);

      const schools = await School.find({ municipality: municipalityId, isActive: true });
      const schoolIds = schools.map((s) => s._id);

      const records = await Attendance.find({
        school: { $in: schoolIds },
        date: { $gte: from, $lte: to },
      }).populate('school', 'name code');

      const totals = {
        present: 0,
        absent: 0,
        total: 0,
      };

      for (const att of records) {
        totals.present += att.summary?.present || 0;
        totals.absent += att.summary?.absent || 0;
        totals.total += att.summary?.total || 0;
      }

      res.json({
        success: true,
        data: {
          date,
          totals,
          records: records.slice(0, 100),
        },
      });
    } catch (err) { next(err); }
  }
);

// ─── Ward daily attendance ────────────────────────────────────────────────
router.get('/ward/:wardId/daily', protect,
  authorize('ward_chairperson', 'municipality_admin'),
  async (req, res, next) => {
    try {
      const { wardId } = req.params;
      const { date } = req.query;

      if (!date) {
        return res.status(400).json({
          success: false,
          message: 'Date parameter is required',
        });
      }

      const dateObj = new Date(date);
      const from = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
      const to = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 23, 59, 59);

      const schools = await School.find({ ward: wardId, isActive: true });
      const schoolIds = schools.map((s) => s._id);

      const records = await Attendance.find({
        school: { $in: schoolIds },
        date: { $gte: from, $lte: to },
      }).populate('school', 'name code');

      const totals = {
        present: 0,
        absent: 0,
        total: 0,
      };

      for (const att of records) {
        totals.present += att.summary?.present || 0;
        totals.absent += att.summary?.absent || 0;
        totals.total += att.summary?.total || 0;
      }

      res.json({
        success: true,
        data: {
          date,
          totals,
          records: records.slice(0, 100),
        },
      });
    } catch (err) { next(err); }
  }
);

// ─── Municipality gender-wise attendance ──────────────────────────────────────
router.get('/municipality/:municipalityId/gender', protect,
  authorize('municipality_admin'),
  async (req, res, next) => {
    try {
      const { municipalityId } = req.params;
      const { month, year } = req.query;

      const from = new Date(year, month - 1, 1);
      const to = new Date(year, month, 0);

      const schools = await School.find({ municipality: municipalityId });
      const schoolIds = schools.map(s => s._id);

      const result = await Attendance.aggregate([
        { $match: { school: { $in: schoolIds }, date: { $gte: from, $lte: to } } },
        {
          $lookup: {
            from: 'students',
            localField: 'studentId',
            foreignField: '_id',
            as: 'student',
          },
        },
        { $unwind: '$student' },
        {
          $group: {
            _id: '$student.gender',
            totalPresent: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
            totalAbsent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
            totalStudents: { $sum: 1 },
          },
        },
      ]);

      const data = result.map(r => ({
        gender: r._id || 'Unknown',
        totalPresent: r.totalPresent,
        totalAbsent: r.totalAbsent,
        totalStudents: r.totalStudents,
        attendanceRate: r.totalStudents > 0
          ? ((r.totalPresent / r.totalStudents) * 100).toFixed(1)
          : 0,
      }));

      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// ─── Municipality ward-wise attendance ────────────────────────────────────────
router.get('/municipality/:municipalityId/ward', protect,
  authorize('municipality_admin'),
  async (req, res, next) => {
    try {
      const { municipalityId } = req.params;
      const { month, year } = req.query;

      const from = new Date(year, month - 1, 1);
      const to = new Date(year, month, 0);

      const schools = await School.find({ municipality: municipalityId })
        .populate('ward');

      const wards = {};
      schools.forEach(s => {
        const wardId = s.ward?._id?.toString();
        if (!wards[wardId]) {
          wards[wardId] = {
            _id: wardId,
            wardNumber: s.ward?.wardNumber,
            schoolCount: 0,
            totalPresent: 0,
            totalAbsent: 0,
            totalStudents: 0,
          };
        }
        wards[wardId].schoolCount++;
      });

      const schoolIds = schools.map(s => s._id);

      const result = await Attendance.aggregate([
        { $match: { school: { $in: schoolIds }, date: { $gte: from, $lte: to } } },
        {
          $lookup: {
            from: 'schools',
            localField: 'schoolId',
            foreignField: '_id',
            as: 'school',
          },
        },
        { $unwind: '$school' },
        {
          $group: {
            _id: '$school.ward',
            totalPresent: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
            totalAbsent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
            totalStudents: { $sum: 1 },
          },
        },
      ]);

      result.forEach(r => {
        const wardId = r._id?.toString();
        if (wards[wardId]) {
          wards[wardId].totalPresent = r.totalPresent;
          wards[wardId].totalAbsent = r.totalAbsent;
          wards[wardId].totalStudents = r.totalStudents;
        }
      });

      const data = Object.values(wards).map(w => ({
        ...w,
        attendanceRate: w.totalStudents > 0
          ? ((w.totalPresent / w.totalStudents) * 100).toFixed(1)
          : 0,
      })).sort((a, b) => b.attendanceRate - a.attendanceRate);

      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// ─── Municipality class-wise attendance ───────────────────────────────────────
router.get('/municipality/:municipalityId/class', protect,
  authorize('municipality_admin'),
  async (req, res, next) => {
    try {
      const { municipalityId } = req.params;
      const { month, year } = req.query;

      const from = new Date(year, month - 1, 1);
      const to = new Date(year, month, 0);

      const schools = await School.find({ municipality: municipalityId });
      const schoolIds = schools.map(s => s._id);

      const result = await Attendance.aggregate([
        { $match: { school: { $in: schoolIds }, date: { $gte: from, $lte: to } } },
        {
          $lookup: {
            from: 'classes',
            localField: 'classId',
            foreignField: '_id',
            as: 'class',
          },
        },
        { $unwind: '$class' },
        {
          $group: {
            _id: '$class.grade',
            schoolCount: { $addToSet: '$schoolId' },
            totalPresent: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
            totalAbsent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
            totalStudents: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]);

      const data = result.map(r => ({
        _id: r._id,
        grade: r._id,
        schoolCount: r.schoolCount.length,
        totalPresent: r.totalPresent,
        totalAbsent: r.totalAbsent,
        totalStudents: r.totalStudents,
        attendanceRate: r.totalStudents > 0
          ? ((r.totalPresent / r.totalStudents) * 100).toFixed(1)
          : 0,
      }));

      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// ─── School class-wise details ────────────────────────────────────────────────
router.get('/school/:schoolId/class-details', protect,
  authorize('school_admin', 'smc_member'),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;
      const { month, year } = req.query;

      const from = new Date(year, month - 1, 1);
      const to = new Date(year, month, 0);

      const result = await Attendance.aggregate([
        {
          $match: {
            school: new mongoose.Types.ObjectId(schoolId),
            date: { $gte: from, $lte: to },
          },
        },
        {
          $group: {
            _id: '$class',
            totalPresent: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
            totalAbsent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
            totalStudents: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: 'classes',
            localField: '_id',
            foreignField: '_id',
            as: 'class',
          },
        },
        { $unwind: '$class' },
        { $sort: { 'class.grade': 1 } },
      ]);

      const data = result.map(r => ({
        _id: r._id,
        name: r.class.name,
        totalPresent: r.totalPresent,
        totalAbsent: r.totalAbsent,
        totalStudents: r.totalStudents,
        attendanceRate: r.totalStudents > 0
          ? ((r.totalPresent / r.totalStudents) * 100).toFixed(1)
          : 0,
      }));

      const totals = data.reduce(
        (acc, r) => {
          acc.present += r.totalPresent;
          acc.absent += r.totalAbsent;
          acc.total += r.totalStudents;
          return acc;
        },
        { present: 0, absent: 0, total: 0 }
      );

      res.json({ success: true, data, totals });
    } catch (err) { next(err); }
  }
);

// ─── School gender-wise attendance ────────────────────────────────────────────
router.get('/school/:schoolId/gender', protect,
  authorize('school_admin', 'smc_member'),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;
      const { month, year } = req.query;

      const from = new Date(year, month - 1, 1);
      const to = new Date(year, month, 0);

      const result = await Attendance.aggregate([
        {
          $match: {
            school: new mongoose.Types.ObjectId(schoolId),
            date: { $gte: from, $lte: to },
          },
        },
        {
          $lookup: {
            from: 'students',
            localField: 'studentId',
            foreignField: '_id',
            as: 'student',
          },
        },
        { $unwind: '$student' },
        {
          $group: {
            _id: '$student.gender',
            totalPresent: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
            totalAbsent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
            totalStudents: { $sum: 1 },
          },
        },
      ]);

      const data = result.map(r => ({
        gender: r._id || 'Unknown',
        totalPresent: r.totalPresent,
        totalAbsent: r.totalAbsent,
        totalStudents: r.totalStudents,
        attendanceRate: r.totalStudents > 0
          ? ((r.totalPresent / r.totalStudents) * 100).toFixed(1)
          : 0,
      }));

      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// ─── School grade-wise attendance ─────────────────────────────────────────────
router.get('/school/:schoolId/grade', protect,
  authorize('school_admin', 'smc_member'),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;
      const { month, year } = req.query;

      const from = new Date(year, month - 1, 1);
      const to = new Date(year, month, 0);

      const result = await Attendance.aggregate([
        {
          $match: {
            school: new mongoose.Types.ObjectId(schoolId),
            date: { $gte: from, $lte: to },
          },
        },
        {
          $lookup: {
            from: 'classes',
            localField: 'classId',
            foreignField: '_id',
            as: 'class',
          },
        },
        { $unwind: '$class' },
        {
          $group: {
            _id: '$class.grade',
            totalPresent: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
            totalAbsent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
            totalStudents: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]);

      const data = result.map(r => ({
        _id: r._id,
        grade: r._id,
        totalPresent: r.totalPresent,
        totalAbsent: r.totalAbsent,
        totalStudents: r.totalStudents,
        attendanceRate: r.totalStudents > 0
          ? ((r.totalPresent / r.totalStudents) * 100).toFixed(1)
          : 0,
      }));

      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// ─── School monthly report ───────────────────────────────────────────────────
router.get('/school/:schoolId/monthly', protect,
  authorize('school_admin', 'smc_member'),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;
      const { month, year } = req.query;

      const from = new Date(year, month - 1, 1);
      const to = new Date(year, month, 0);

      const result = await Attendance.aggregate([
        {
          $match: {
            school: new mongoose.Types.ObjectId(schoolId),
            date: { $gte: from, $lte: to },
          },
        },
        {
          $group: {
            _id: null,
            totalPresent: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
            totalAbsent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
            totalStudents: { $sum: 1 },
            workingDays: { $addToSet: '$date' },
          },
        },
      ]);

      const totals = result[0] || { totalPresent: 0, totalAbsent: 0, totalStudents: 0, workingDays: [] };

      res.json({
        success: true,
        data: null,
        totals: {
          present: totals.totalPresent,
          absent: totals.totalAbsent,
          total: totals.totalStudents,
        },
      });
    } catch (err) { next(err); }
  }
);

module.exports = router;