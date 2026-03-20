const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Single User model handles all roles.
// Role determines what they can see and do.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    password: { type: String, required: true },
    role: {
      type: String,
      required: true,
      enum: [
        'municipality_admin', // Full access to all schools in the municipality
        'school_admin',       // Full access to their school only
        'ward_chairperson',   // View access to schools in their ward
        'smc_member',         // School Management Committee - view access to their school
        'class_teacher',      // Can mark attendance for their assigned class(es)
        'parent',             // Can view only their children's attendance
      ],
    },

    // Role-specific references (only the relevant one will be set)
    municipality: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Municipality',
      default: null,
    },
    school: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      default: null,
    },
    ward: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ward',
      default: null,
    },

    avatar: { type: String, default: null },
    isActive: { type: Boolean, default: true },

    // Refresh token stored for session management
    refreshToken: { type: String, default: null },

    // Password reset
    resetPasswordToken: { type: String },
    resetPasswordExpire: { type: Date },

    lastLogin: { type: Date },
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare entered password with hashed password
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Don't return password in responses
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpire;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
