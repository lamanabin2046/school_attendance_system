const cron = require('node-cron');
const Notification = require('../models/Notification');
const Attendance = require('../models/Attendance');
const Class = require('../models/Class');
const User = require('../models/User');

// ─── Daily reminder: runs every morning at 9:00 AM ───────────────────────────
// Notifies class teachers who haven't marked attendance yet
const scheduleAttendanceReminder = () => {
  cron.schedule('0 9 * * 1-5', async () => {
    console.log('[CRON] Running attendance reminder check...');
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const classes = await Class.find({ isActive: true }).populate('classTeacher');

      for (const cls of classes) {
        if (!cls.classTeacher) continue;

        const exists = await Attendance.findOne({ class: cls._id, date: today });
        if (exists) continue;

        const teacherUser = await User.findOne({ _id: cls.classTeacher.user });
        if (!teacherUser || !teacherUser.isActive) continue;

        await Notification.create({
          recipient: teacherUser._id,
          type: 'attendance_reminder',
          title: 'Attendance Not Marked',
          message: `You have not marked attendance for Grade ${cls.grade}-${cls.section} today. Please mark it as soon as possible.`,
        });
      }

      console.log('[CRON] Attendance reminders sent.');
    } catch (err) {
      console.error('[CRON] Error in attendance reminder:', err.message);
    }
  });
};

// ─── End-of-day report: runs at 4:00 PM ──────────────────────────────────────
// Notifies school admins about classes with missing attendance
const scheduleEODReport = () => {
  cron.schedule('0 16 * * 1-5', async () => {
    console.log('[CRON] Running EOD missing attendance check...');
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const School = require('../models/School');
      const schools = await School.find({ isActive: true });

      for (const school of schools) {
        const classes = await Class.find({ school: school._id, isActive: true });
        const missingClasses = [];

        for (const cls of classes) {
          const exists = await Attendance.findOne({ class: cls._id, date: today });
          if (!exists) missingClasses.push(`Grade ${cls.grade}-${cls.section}`);
        }

        if (missingClasses.length === 0) continue;

        const schoolAdmin = await User.findOne({
          role: 'school_admin',
          school: school._id,
          isActive: true,
        });
        if (!schoolAdmin) continue;

        await Notification.create({
          recipient: schoolAdmin._id,
          type: 'attendance_reminder',
          title: 'Missing Attendance Reports',
          message: `The following classes have not submitted attendance today: ${missingClasses.join(', ')}.`,
        });
      }

      console.log('[CRON] EOD report completed.');
    } catch (err) {
      console.error('[CRON] EOD report error:', err.message);
    }
  });
};

module.exports = { scheduleAttendanceReminder, scheduleEODReport };