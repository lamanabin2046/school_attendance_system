const mongoose = require('mongoose');

const schoolSchema = new mongoose.Schema(
  {
    municipality: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Municipality',
      required: true,
    },
    ward: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ward',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true },
    type: {
      type: String,
      enum: ['basic_lower', 'basic_upper', 'secondary', 'higher_secondary'],
      required: true,
    },
    gradeFrom: {
      type: String,
      enum: ['ECD', 'LKG', 'UKG', '1'],
      required: true,
    },
    gradeTo: {
      type: String,
      enum: ['5', '8', '10', '12'],
      required: true,
    },
    address: { type: String },
    contact: { type: String },
    email: { type: String },
    principalName: { type: String },
    registrationNumber: { type: String },
    establishedYear: { type: Number },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('School', schoolSchema);