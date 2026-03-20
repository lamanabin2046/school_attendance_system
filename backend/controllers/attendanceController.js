const Attendance = require('../models/Attendance');
const Class = require('../models/Class');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const Notification = require('../models/Notification');

// Helper: strip time from date for comparison
const toDateOnly = (d) => {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  return date;
};

// ─── Mark Attendance ─────────────────────────────────────────────────────────
const markAttendance = async (req, res, next) => {
  try {
    const { classId, date, records } = req.body;

    const classDoc = await Class.findById(classId).populate('school');
    if (!classDoc) {
      return res.status(404).json({ success: false, message: 'Class not found.' });
    }

    if (req.user.role === 'class_teacher') {
      const teacher = await Teacher.findOne({ user: req.user._id });
      if (!teacher) {
        return res.status(403).json({ success: false, message: 'Teacher profile not found.' });
      }
      const isAssigned = teacher.assignedClasses.some(
        (c) => c.toString() === classId
      );
      if (!isAssigned) {
        return res.status(403).json({
          success: false,
          message: 'You are not the class teacher for this class.',
        });
      }
    }

    const attendanceDate = toDateOnly(date || new Date());

    const existing = await Attendance.findOne({ class: classId, date: attendanceDate });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Attendance already marked for this class today. Use the edit endpoint.',
        attendanceId: existing._id,
      });
    }

    const teacher = await Teacher.findOne({ user: req.user._id });

    const attendanceRecords = records.map((r) => ({
      student: r.studentId,
      status: r.status,
      note: r.note || '',
    }));

    const attendance = await Attendance.create({
      school: classDoc.school._id,
      class: classId,
      date: attendanceDate,
      academicYear: classDoc.academicYear,
      markedBy: teacher?._id,
      records: attendanceRecords,
    });

    await sendAbsenceNotifications(attendance, classDoc);

    const populated = await Attendance.findById(attendance._id)
      .populate('class', 'grade section')
      .populate('records.student', 'name rollNumber');

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
};

// ─── Edit Attendance ─────────────────────────────────────────────────────────
const editAttendance = async (req, res, next) => {
  try {
    const { records } = req.body;
    const attendance = await Attendance.findById(req.params.id);

    if (!attendance) {
      return res.status(404).json({ success: false, message: 'Attendance record not found.' });
    }

    const teacher = await Teacher.findOne({ user: req.user._id });

    attendance.records = records.map((r) => ({
      student: r.studentId,
      status: r.status,
      note: r.note || '',
    }));
    attendance.isEdited = true;
    attendance.editedBy = teacher?._id;
    attendance.editedAt = new Date();

    await attendance.save();
    res.json({ success: true, data: attendance });
  } catch (err) {
    next(err);
  }
};

// ─── Get attendance for a class on a date ────────────────────────────────────
const getClassAttendance = async (req, res, next) => {
  try {
    const { classId } = req.params;
    const date = req.query.date ? toDateOnly(req.query.date) : toDateOnly(new Date());

    const attendance = await Attendance.findOne({ class: classId, date })
      .populate('class', 'grade section')
      .populate('records.student', 'name rollNumber photo')
      .populate('markedBy', 'name');

    if (!attendance) {
      const students = await Student.find({ class: classId, isActive: true }).sort('rollNumber');
      return res.json({ success: true, data: null, students });
    }

    res.json({ success: true, data: attendance });
  } catch (err) {
    next(err);
  }
};

// ─── Get school-level attendance summary for a date ──────────────────────────
const getSchoolAttendance = async (req, res, next) => {
  try {
    const { schoolId } = req.params;
    const date = req.query.date ? toDateOnly(req.query.date) : toDateOnly(new Date());

    const records = await Attendance.find({ school: schoolId, date })
      .populate('class', 'grade section')
      .select('class summary date isHoliday');

    const totals = records.reduce(
      (acc, r) => {
        acc.total += r.summary.total;
        acc.present += r.summary.present;
        acc.absent += r.summary.absent;
        acc.late += r.summary.late;
        return acc;
      },
      { total: 0, present: 0, absent: 0, late: 0 }
    );

    res.json({ success: true, data: { date, classes: records, totals } });
  } catch (err) {
    next(err);
  }
};

// ─── Get municipality-level summary ──────────────────────────────────────────
const getMunicipalityAttendance = async (req, res, next) => {
  try {
    const { municipalityId } = req.params;
    const date = req.query.date ? toDateOnly(req.query.date) : toDateOnly(new Date());

    const School = require('../models/School');
    const schools = await School.find({ municipality: municipalityId, isActive: true });
    const schoolIds = schools.map((s) => s._id);

    const records = await Attendance.aggregate([
      { $match: { school: { $in: schoolIds }, date } },
      {
        $group: {
          _id: '$school',
          total: { $sum: '$summary.total' },
          present: { $sum: '$summary.present' },
          absent: { $sum: '$summary.absent' },
          late: { $sum: '$summary.late' },
          classCount: { $sum: 1 },
        },
      },
    ]);

    const schoolMap = Object.fromEntries(schools.map((s) => [s._id.toString(), s]));
    const result = records.map((r) => ({
      school: schoolMap[r._id.toString()],
      summary: { total: r.total, present: r.present, absent: r.absent, late: r.late },
      classesReported: r.classCount,
    }));

    const grandTotal = result.reduce(
      (acc, r) => {
        acc.total += r.summary.total;
        acc.present += r.summary.present;
        acc.absent += r.summary.absent;
        acc.late += r.summary.late;
        return acc;
      },
      { total: 0, present: 0, absent: 0, late: 0 }
    );

    res.json({ success: true, data: { date, schools: result, grandTotal } });
  } catch (err) {
    next(err);
  }
};

// ─── Parent: get their child's attendance ────────────────────────────────────
const getStudentAttendance = async (req, res, next) => {
  try {
    const { studentId } = req.params;

    if (req.user.role === 'parent') {
      const student = await Student.findById(studentId);
      const isParent = student?.parents.some(
        (p) => p.user.toString() === req.user._id.toString()
      );
      if (!isParent) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }
    }

    const from = req.query.from
      ? toDateOnly(req.query.from)
      : toDateOnly(new Date(new Date().setDate(1)));
    const to = req.query.to ? toDateOnly(req.query.to) : toDateOnly(new Date());

    const records = await Attendance.find({
      date: { $gte: from, $lte: to },
      'records.student': studentId,
    })
      .populate('class', 'grade section')
      .select('date class records.$')
      .sort('date');

    const studentRecords = records.map((a) => ({
      date: a.date,
      class: a.class,
      status: a.records[0]?.status,
      note: a.records[0]?.note,
    }));

    const summary = studentRecords.reduce(
      (acc, r) => {
        acc.total++;
        if (acc[r.status] !== undefined) acc[r.status]++;
        return acc;
      },
      { total: 0, present: 0, absent: 0, late: 0, excused: 0 }
    );

    res.json({ success: true, data: { records: studentRecords, summary } });
  } catch (err) {
    next(err);
  }
};

// ─── Internal helper: send absence notifications ──────────────────────────────
const sendAbsenceNotifications = async (attendance, classDoc) => {
  try {
    const absentRecords = attendance.records.filter((r) => r.status === 'absent');
    if (!absentRecords.length) return;

    const Student = require('../models/Student');

    for (const record of absentRecords) {
      const student = await Student.findById(record.student).populate('parents.user');
      if (!student) continue;

      const parents = student.parents.filter((p) => p.user && p.isPrimary);
      const allParents = parents.length ? parents : student.parents;

      for (const parentEntry of allParents) {
        if (!parentEntry.user) continue;

        await Notification.create({
          recipient: parentEntry.user._id,
          type: 'absence_alert',
          title: 'Absence Alert',
          message: `${student.name} was marked absent on ${attendance.date.toDateString()} in Grade ${classDoc.grade}-${classDoc.section}.`,
          student: student._id,
          attendance: attendance._id,
        });
      }

      record.notificationSent = true;
      record.notifiedAt = new Date();
    }

    await attendance.save({ validateBeforeSave: false });
  } catch (err) {
    console.error('Notification error:', err.message);
  }
};

module.exports = {
  markAttendance,
  editAttendance,
  getClassAttendance,
  getSchoolAttendance,
  getMunicipalityAttendance,
  getStudentAttendance,
};