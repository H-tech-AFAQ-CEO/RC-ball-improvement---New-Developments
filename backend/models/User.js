/**
 * User Model
 * MongoDB schema for ZippyChase users
 */

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
  },
  profile: {
    firstName: {
      type: String,
      trim: true,
    },
    lastName: {
      type: String,
      trim: true,
    },
    avatar: {
      type: String,
      default: null,
    },
    dateOfBirth: {
      type: Date,
    },
    location: {
      type: String,
      trim: true,
    },
  },
  subscription: {
    type: {
      type: String,
      enum: ['free', 'basic', 'premium', 'pro'],
      default: 'free',
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
    },
    autoRenew: {
      type: Boolean,
      default: false,
    },
    features: {
      maxSpeed: {
        type: Number,
        default: 1.0, // m/s
      },
      aiEnabled: {
        type: Boolean,
        default: false,
      },
      cloudStorage: {
        type: Boolean,
        default: false,
      },
      leaderboards: {
        type: Boolean,
        default: false,
      },
      socialFeatures: {
        type: Boolean,
        default: false,
      },
    },
  },
  devices: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Device',
  }],
  preferences: {
    notifications: {
      push: {
        type: Boolean,
        default: true,
      },
      email: {
        type: Boolean,
        default: true,
      },
      lowBattery: {
        type: Boolean,
        default: true,
      },
      emergency: {
        type: Boolean,
        default: true,
      },
    },
    privacy: {
      shareData: {
        type: Boolean,
        default: false,
      },
      analytics: {
        type: Boolean,
        default: true,
      },
    },
    units: {
      speed: {
        type: String,
        enum: ['m/s', 'km/h', 'mph'],
        default: 'm/s',
      },
      distance: {
        type: String,
        enum: ['m', 'km', 'ft', 'mi'],
        default: 'm',
      },
    },
  },
  statistics: {
    totalPlayTime: {
      type: Number,
      default: 0, // minutes
    },
    totalDistance: {
      type: Number,
      default: 0, // meters
    },
    sessionsCount: {
      type: Number,
      default: 0,
    },
    lastActive: {
      type: Date,
      default: Date.now,
    },
    achievements: [{
      type: {
        type: String,
        enum: ['first_connection', 'speed_demon', 'explorer', 'ai_master', 'social_butterfly'],
      },
      unlockedAt: {
        type: Date,
        default: Date.now,
      },
    }],
  },
  security: {
    lastLogin: {
      type: Date,
    },
    loginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
    },
    passwordResetToken: {
      type: String,
    },
    passwordResetExpires: {
      type: Date,
    },
    twoFactorEnabled: {
      type: Boolean,
      default: false,
    },
    twoFactorSecret: {
      type: String,
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  verificationToken: {
    type: String,
  },
});

// Indexes for performance
userSchema.index({ email: 1 });
userSchema.index({ username: 1 });
userSchema.index({ 'subscription.type': 1 });
userSchema.index({ createdAt: 1 });

// Password hashing middleware
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Update timestamps
userSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Instance methods
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.generateAuthToken = function() {
  const token = jwt.sign(
    { 
      userId: this._id, 
      email: this.email,
      subscription: this.subscription.type 
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
  return token;
};

userSchema.methods.toSafeObject = function() {
  const user = this.toObject();
  delete user.password;
  delete user.security.passwordResetToken;
  delete user.security.passwordResetExpires;
  delete user.security.twoFactorSecret;
  delete user.verificationToken;
  return user;
};

userSchema.methods.isLocked = function() {
  return !!(this.security.lockUntil && this.security.lockUntil > Date.now());
};

userSchema.methods.incrementLoginAttempts = function() {
  // If we have a previous lock that has expired, restart at 1
  if (this.security.lockUntil && this.security.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { 'security.lockUntil': 1 },
      $set: { 'security.loginAttempts': 1 },
    });
  }
  
  const updates = { $inc: { 'security.loginAttempts': 1 } };
  
  // Lock account after 5 failed attempts for 2 hours
  if (this.security.loginAttempts + 1 >= 5 && !this.isLocked()) {
    updates.$set = { 'security.lockUntil': Date.now() + 2 * 60 * 60 * 1000 }; // 2 hours
  }
  
  return this.updateOne(updates);
};

userSchema.methods.updateStatistics = function(sessionData) {
  const updates = {
    $inc: {
      'statistics.totalPlayTime': sessionData.playTime || 0,
      'statistics.totalDistance': sessionData.distance || 0,
      'statistics.sessionsCount': 1,
    },
    $set: {
      'statistics.lastActive': new Date(),
    },
  };
  
  return this.updateOne(updates);
};

userSchema.methods.unlockAccount = function() {
  return this.updateOne({
    $unset: { 'security.lockUntil': 1 },
    $set: { 'security.loginAttempts': 0 },
  });
};

userSchema.methods.addDevice = function(deviceId) {
  if (!this.devices.includes(deviceId)) {
    this.devices.push(deviceId);
    return this.save();
  }
  return Promise.resolve(this);
};

userSchema.methods.removeDevice = function(deviceId) {
  this.devices = this.devices.filter(id => id.toString() !== deviceId.toString());
  return this.save();
};

// Static methods
userSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: email.toLowerCase() });
};

userSchema.statics.findByUsername = function(username) {
  return this.findOne({ username: username });
};

userSchema.statics.findByVerificationToken = function(token) {
  return this.findOne({ 
    verificationToken: token,
    verificationTokenExpires: { $gt: Date.now() },
  });
};

userSchema.statics.findByPasswordResetToken = function(token) {
  return this.findOne({
    'security.passwordResetToken': token,
    'security.passwordResetExpires': { $gt: Date.now() },
  });
};

// Virtual fields
userSchema.virtual('fullName').get(function() {
  if (this.profile.firstName && this.profile.lastName) {
    return `${this.profile.firstName} ${this.profile.lastName}`;
  }
  return this.username;
});

userSchema.virtual('isPremium').get(function() {
  return ['premium', 'pro'].includes(this.subscription.type);
});

userSchema.virtual('hasAI').get(function() {
  return this.subscription.features.aiEnabled;
});

// Validation methods
userSchema.methods.validateSubscription = function() {
  if (this.subscription.endDate && this.subscription.endDate < Date.now()) {
    this.subscription.type = 'free';
    this.subscription.features = {
      maxSpeed: 1.0,
      aiEnabled: false,
      cloudStorage: false,
      leaderboards: false,
      socialFeatures: false,
    };
    return this.save();
  }
  return Promise.resolve(this);
};

// Achievement unlocking
userSchema.methods.unlockAchievement = function(achievementType) {
  if (!this.statistics.achievements.find(a => a.type === achievementType)) {
    this.statistics.achievements.push({
      type: achievementType,
      unlockedAt: new Date(),
    });
    return this.save();
  }
  return Promise.resolve(this);
};

module.exports = mongoose.model('User', userSchema);
