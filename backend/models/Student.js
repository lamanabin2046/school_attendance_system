const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    school: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
    },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
    },
    rollNumber: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    gender: { type: String, enum: ['male', 'female', 'other'] },
    dateOfBirth: { type: Date },
    admissionNumber: { type: String, unique: true, trim: true },
    admissionDate: { type: Date },
    photo: { type: String },
    address: { type: String },

    // Parents / guardians linked to this student
    parents: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        relation: {
          type: String,
          enum: ['father', 'mother', 'guardian'],
          default: 'guardian',
        },
        isPrimary: { type: Boolean, default: false },
      },
    ],

    academicYear: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Roll number must be unique within a class
studentSchema.index({ class: 1, rollNumber: 1 }, { unique: true });

module.exports = mongoose.model('Student', studentSchema);