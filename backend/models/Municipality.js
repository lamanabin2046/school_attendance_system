const mongoose = require('mongoose');

const municipalitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true },
    district: { type: String, required: true },
    province: { type: String, required: true },
    address: { type: String },
    contact: { type: String },
    email: { type: String },
    logo: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Municipality', municipalitySchema);