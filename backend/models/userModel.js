const mongoose = require('mongoose');
const validator = require('validator');
const crypto = require('crypto');
const bcrypt = require('bcrypt');

const roleHistorySchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'trainee', 'guide', 'admin'],
      required: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    changedBy: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      default: null,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: true }
);

const userSchemma = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'A user must have a name'],
  },
  email: {
    type: String,
    required: [true, 'A user must have an email id'],
    unique: true,
    lowercase: true,
    validate: [validator.isEmail, 'Please fill a valid email address'],
  },
  photo: { type: String },
  role: {
    type: String,
    enum: ['user', 'trainee', 'guide', 'admin'],
    default: 'user',
  },
  roleHistory: {
    type: [roleHistorySchema],
    default: [],
  },
  guideApplication: {
    status: {
      type: String,
      enum: ['none', 'pending', 'approved', 'rejected'],
      default: 'none',
    },
    bio: { type: String, trim: true, default: '' },
    experience: { type: String, trim: true, default: '' },
    appliedAt: { type: Date, default: null },
    reviewedBy: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, trim: true, default: '' },
  },
  password: { type: String, required: true, minLength: 8, select: false },
  passwordConfirm: {
    type: String,
    required: true,
    validate: {
      validator: function (el) {
        return this.password == el;
      },
      message: 'pass and passCnfm dont match',
    },
  },

  resetPasswordToken: String,
  resetPasswordExpires: Date,

  active: {
    type: Boolean,
    default: true,
    select: false,
  },
});

userSchemma.pre('save', async function (next) {
  if (this.isNew && (!this.roleHistory || this.roleHistory.length === 0)) {
    this.roleHistory = [
      {
        role: this.role,
        startedAt: new Date(),
        endedAt: null,
        changedBy: null,
        reason: 'Account created',
      },
    ];
  }

  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  this.passwordConfirm = undefined;
  next();
});

userSchemma.pre(/^find/, async function (next) {
  this.find({ active: { $ne: false } });
  next();
});

userSchemma.methods.changeRole = function (newRole, changedBy = null, reason = '') {
  const now = new Date();
  if (!Array.isArray(this.roleHistory)) {
    this.roleHistory = [];
  }
  if (this.roleHistory.length === 0) {
    this.roleHistory.push({
      role: this.role,
      startedAt: now,
      endedAt: now,
      changedBy: null,
      reason: 'Initial role',
    });
  } else {
    const activeEntry = this.roleHistory.find((entry) => !entry.endedAt);
    if (activeEntry) {
      activeEntry.endedAt = now;
    }
  }

  this.role = newRole;
  this.roleHistory.push({
    role: newRole,
    startedAt: now,
    endedAt: null,
    changedBy,
    reason,
  });
};

userSchemma.methods.matchPassword = async (entered, actual) => {
  const correct = await bcrypt.compare(entered, actual);
  return correct;
};

userSchemma.methods.createResetToken = function () {
  const resetToken = crypto.randomBytes(32).toString('hex');

  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  this.resetPasswordExpires = Date.now() + 10 * 60 * 1000;
  return resetToken;
};

const User = mongoose.model('User', userSchemma);
module.exports = User;
