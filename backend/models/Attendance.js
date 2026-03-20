const mongoose = require('mongoose');

// One attendance document = one class's attendance for one day
// This makes querying by class+date very fast

const attendanceSchema = new mongoose.Schema(
  {
    school: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    academicYear: { type: String, required: true },

    // The teacher who submitted this attendance
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: true,
    },
    markedAt: { type: Date, default: Date.now },

    // Was attendance edited after initial submission?
    isEdited: { type: Boolean, default: false },
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', default: null },
    editedAt: { type: Date, default: null },

    // Per-student attendance records for this day
    records: [
      {
        student: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Student',
          required: true,
        },
        status: {
          type: String,
          enum: ['present', 'absent', 'late', 'excused', 'holiday'],
          required: true,
          default: 'present',
        },
        note: { type: String, default: '' }, // optional note (e.g. "sick leave")
        // Was parent notified about absence?
        notificationSent: { type: Boolean, default: false },
        notifiedAt: { type: Date, default: null },
      },
    ],

    // Computed summary (updated whenever records change)
    summary: {
      total: { type: Number, default: 0 },
      present: { type: Number, default: 0 },
      absent: { type: Number, default: 0 },
      late: { type: Number, default: 0 },
      excused: { type: Number, default: 0 },
    },

    // Is this a school holiday? (no attendance needed)
    isHoliday: { type: Boolean, default: false },
    holidayReason: { type: String, default: '' },
  },
  { timestamps: true }
);

// One attendance record per class per date
attendanceSchema.index({ class: 1, date: 1 }, { unique: true });
attendanceSchema.index({ school: 1, date: 1 }); // for school-level queries
attendanceSchema.index({ school: 1, academicYear: 1 }); // for yearly reports

// Auto-compute summary before saving
attendanceSchema.pre('save', function (next) {
  const summary = { total: 0, present: 0, absent: 0, late: 0, excused: 0 };
  this.records.forEach((r) => {
    summary.total++;
    if (summary[r.status] !== undefined) summary[r.status]++;
  });
  this.summary = summary;
  next();
});

module.exports = mongoose.model('Attendance', attendanceSchema);
