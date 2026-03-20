const mongoose = require('mongoose');

const classSchema = new mongoose.Schema(
  {
    school: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
    },
    grade: {
      type: String,
      required: true,
      enum: ['ECD', 'LKG', 'UKG', '1','2','3','4','5','6','7','8','9','10','11','12'],
    },
    section: {
      type: String,
      default: 'A',
      uppercase: true,
      trim: true,
    },
    classTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      default: null,
    },
    academicYear: {
      type: String,
      required: true,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

classSchema.index(
  { school: 1, grade: 1, section: 1, academicYear: 1 },
  { unique: true }
);

module.exports = mongoose.model('Class', classSchema);