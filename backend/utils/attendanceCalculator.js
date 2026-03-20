const Holiday = require('../models/Holiday');
const Leave = require('../models/Leave');

// Check if a date is a holiday
async function isHoliday(schoolId, date) {
  const holiday = await Holiday.findOne({
    school: schoolId,
    isActive: true,
    startDate: { $lte: date },
    endDate: { $gte: date },
  });
  return !!holiday;
}

// Check if a student has approved leave for a date
async function hasApprovedLeave(studentId, date) {
  const leave = await Leave.findOne({
    student: studentId,
    status: 'approved',
    startDate: { $lte: date },
    endDate: { $gte: date },
  });
  return !!leave;
}

// Calculate working days in a month (excluding holidays)
async function getWorkingDays(schoolId, month, year) {
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  
  let workingDays = 0;
  let holidayDays = 0;

  const holidays = await Holiday.find({
    school: schoolId,
    isActive: true,
    startDate: { $lte: lastDay },
    endDate: { $gte: firstDay },
  });

  for (let d = new Date(firstDay); d <= lastDay; d.setDate(d.getDate() + 1)) {
    const dayOfWeek = d.getDay();
    
    // Skip weekends (Saturday = 6, Sunday = 0)
    if (dayOfWeek === 0 || dayOfWeek === 6) continue;

    // Check if it's a holiday
    let isHolidayDay = false;
    for (const holiday of holidays) {
      if (d >= new Date(holiday.startDate) && d <= new Date(holiday.endDate)) {
        isHolidayDay = true;
        holidayDays++;
        break;
      }
    }

    if (!isHolidayDay) {
      workingDays++;
    }
  }

  return { workingDays, holidayDays, totalDays: workingDays + holidayDays };
}

// Calculate actual attendance rate excluding holidays and leaves
async function calculateAdjustedAttendanceRate(
  studentId,
  presentDays,
  absentDays,
  schoolId,
  month,
  year
) {
  const { workingDays } = await getWorkingDays(schoolId, month, year);
  
  if (workingDays === 0) return 0;

  const rate = (presentDays / workingDays) * 100;
  return parseFloat(rate.toFixed(1));
}

module.exports = {
  isHoliday,
  hasApprovedLeave,
  getWorkingDays,
  calculateAdjustedAttendanceRate,
};