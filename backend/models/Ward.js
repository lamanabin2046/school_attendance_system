const mongoose = require('mongoose');

const wardSchema = new mongoose.Schema(
  {
    municipality: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Municipality',
      required: true,
    },
    wardNumber: { type: Number, required: true },
    name: { type: String, trim: true },
    chairperson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    contact: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

wardSchema.index({ municipality: 1, wardNumber: 1 }, { unique: true });

module.exports = mongoose.model('Ward', wardSchema);