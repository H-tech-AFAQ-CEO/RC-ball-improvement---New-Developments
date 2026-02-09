/**
 * Device Model
 * MongoDB schema for ZippyChase devices
 */

const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50,
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  hardware: {
    model: {
      type: String,
      required: true,
      enum: ['ESP-ROLL-v1', 'ESP-ROLL-v2', 'ZIPPY-v1', 'ZIPPY-v2'],
    },
    firmware: {
      type: String,
      required: true,
    },
    serialNumber: {
      type: String,
      unique: true,
      sparse: true,
    },
    macAddress: {
      type: String,
      unique: true,
      sparse: true,
    },
    manufactureDate: {
      type: Date,
    },
  },
  status: {
    isOnline: {
      type: Boolean,
      default: false,
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
    battery: {
      voltage: {
        type: Number,
        min: 0,
        max: 5,
      },
      percentage: {
        type: Number,
        min: 0,
        max: 100,
      },
      temperature: {
        type: Number,
      },
      charging: {
        type: Boolean,
        default: false,
      },
    },
    sensors: {
      imu: {
        angleX: { type: Number, default: 0 },
        angleY: { type: Number, default: 0 },
        angleZ: { type: Number, default: 0 },
        isCalibrated: { type: Boolean, default: false },
      },
      motors: {
        leftSpeed: { type: Number, default: 0 },
        rightSpeed: { type: Number, default: 0 },
        temperature: { type: Number, default: 25 },
        currentDraw: { type: Number, default: 0 },
      },
    },
    mode: {
      type: String,
      enum: ['idle', 'manual', 'autonomous', 'ai', 'sleep', 'emergency'],
      default: 'idle',
    },
    isStable: {
      type: Boolean,
      default: false,
    },
  },
  configuration: {
    safety: {
      maxSpeed: {
        type: Number,
        default: 2.0,
        min: 0.5,
        max: 5.0,
      },
      childMode: {
        type: Boolean,
        default: false,
      },
      petMode: {
        type: Boolean,
        default: true,
      },
      tiltProtection: {
        type: Boolean,
        default: true,
      },
      temperatureProtection: {
        type: Boolean,
        default: true,
      },
      batteryProtection: {
        type: Boolean,
        default: true,
      },
      nightMode: {
        type: Boolean,
        default: false,
      },
    },
    ai: {
      playfulness: {
        type: Number,
        default: 0.7,
        min: 0,
        max: 1,
      },
      energy: {
        type: Number,
        default: 0.5,
        min: 0,
        max: 1,
      },
      responsiveness: {
        type: Number,
        default: 0.8,
        min: 0,
        max: 1,
      },
      exploration: {
        type: Number,
        default: 0.6,
        min: 0,
        max: 1,
      },
      socialInteraction: {
        type: Number,
        default: 0.8,
        min: 0,
        max: 1,
      },
      quietMode: {
        type: Boolean,
        default: false,
      },
      sleepSchedule: {
        type: Boolean,
        default: true,
      },
      learningEnabled: {
        type: Boolean,
        default: true,
      },
    },
    control: {
      pid: {
        angle: {
          Kp: { type: Number, default: 1.0 },
          Ki: { type: Number, default: 0.1 },
          Kd: { type: Number, default: 0.01 },
        },
        speed: {
          Kp: { type: Number, default: 0.5 },
          Ki: { type: Number, default: 0.05 },
          Kd: { type: Number, default: 0.005 },
        },
        turn: {
          Kp: { type: Number, default: 0.8 },
          Ki: { type: Number, default: 0.08 },
          Kd: { type: Number, default: 0.008 },
        },
      },
      calibration: {
        accelerometer: {
          offsetX: { type: Number, default: 0 },
          offsetY: { type: Number, default: 0 },
          offsetZ: { type: Number, default: 0 },
        },
        gyroscope: {
          offsetX: { type: Number, default: 0 },
          offsetY: { type: Number, default: 0 },
          offsetZ: { type: Number, default: 0 },
        },
      },
    },
  },
  statistics: {
    totalRuntime: {
      type: Number,
      default: 0, // minutes
    },
    totalDistance: {
      type: Number,
      default: 0, // meters
    },
    maxSpeed: {
      type: Number,
      default: 0, // m/s
    },
    averageSpeed: {
      type: Number,
      default: 0, // m/s
    },
    sessionsCount: {
      type: Number,
      default: 0,
    },
    crashes: {
      type: Number,
      default: 0,
    },
    emergencyStops: {
      type: Number,
      default: 0,
    },
    batteryCycles: {
      type: Number,
      default: 0,
    },
    lastMaintenance: {
      type: Date,
    },
  },
  firmware: {
    currentVersion: {
      type: String,
      required: true,
    },
    availableVersion: {
      type: String,
    },
    updateAvailable: {
      type: Boolean,
      default: false,
    },
    lastUpdate: {
      type: Date,
    },
    updateHistory: [{
      version: String,
      updateDate: Date,
      updateType: {
        type: String,
        enum: ['manual', 'ota', 'factory'],
      },
      success: Boolean,
    }],
  },
  location: {
    lastKnown: {
      latitude: Number,
      longitude: Number,
      accuracy: Number,
      timestamp: Date,
    },
    geofence: {
      enabled: {
        type: Boolean,
        default: false,
      },
      center: {
        latitude: Number,
        longitude: Number,
      },
      radius: {
        type: Number,
        default: 50, // meters
      },
    },
  },
  maintenance: {
    lastCheck: {
      type: Date,
    },
    nextCheck: {
      type: Date,
    },
    issues: [{
      type: {
        type: String,
        enum: ['battery', 'motor', 'sensor', 'firmware', 'physical'],
      },
      severity: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
      },
      description: String,
      detectedAt: {
        type: Date,
        default: Date.now,
      },
      resolved: {
        type: Boolean,
        default: false,
      },
      resolvedAt: Date,
    }],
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
  tags: [{
    type: String,
    trim: true,
  }],
});

// Indexes for performance
deviceSchema.index({ deviceId: 1 });
deviceSchema.index({ owner: 1 });
deviceSchema.index({ 'status.isOnline': 1 });
deviceSchema.index({ 'status.lastSeen': 1 });
deviceSchema.index({ 'hardware.macAddress': 1 });
deviceSchema.index({ createdAt: 1 });

// Update timestamps
deviceSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Instance methods
deviceSchema.methods.updateStatus = function(statusData) {
  Object.assign(this.status, statusData);
  this.status.lastSeen = new Date();
  return this.save();
};

deviceSchema.methods.updateBatteryStatus = function(batteryData) {
  this.status.battery = { ...this.status.battery, ...batteryData };
  
  // Check for low battery
  if (batteryData.percentage < 20) {
    this.maintenance.issues.push({
      type: 'battery',
      severity: batteryData.percentage < 10 ? 'critical' : 'medium',
      description: `Low battery: ${batteryData.percentage}%`,
    });
  }
  
  return this.save();
};

deviceSchema.methods.updateSensorData = function(sensorData) {
  this.status.sensors = { ...this.status.sensors, ...sensorData };
  return this.save();
};

deviceSchema.methods.updateConfiguration = function(configData) {
  this.configuration = { ...this.configuration, ...configData };
  return this.save();
};

deviceSchema.methods.updateStatistics = function(sessionData) {
  this.statistics.totalRuntime += sessionData.runtime || 0;
  this.statistics.totalDistance += sessionData.distance || 0;
  this.statistics.sessionsCount += 1;
  
  if (sessionData.maxSpeed && sessionData.maxSpeed > this.statistics.maxSpeed) {
    this.statistics.maxSpeed = sessionData.maxSpeed;
  }
  
  // Update average speed
  this.statistics.averageSpeed = this.statistics.totalDistance / (this.statistics.totalRuntime * 60); // m/s
  
  return this.save();
};

deviceSchema.methods.recordCrash = function(crashData) {
  this.statistics.crashes += 1;
  
  this.maintenance.issues.push({
    type: 'physical',
    severity: crashData.severity || 'medium',
    description: crashData.description || 'Crash detected',
    detectedAt: new Date(),
  });
  
  return this.save();
};

deviceSchema.methods.recordEmergencyStop = function(stopData) {
  this.statistics.emergencyStops += 1;
  
  this.maintenance.issues.push({
    type: 'firmware',
    severity: stopData.severity || 'medium',
    description: stopData.reason || 'Emergency stop triggered',
    detectedAt: new Date(),
  });
  
  return this.save();
};

deviceSchema.methods.checkFirmwareUpdate = function(latestVersion) {
  if (latestVersion !== this.firmware.currentVersion) {
    this.firmware.availableVersion = latestVersion;
    this.firmware.updateAvailable = true;
    return this.save();
  }
  return Promise.resolve(this);
};

deviceSchema.methods.recordFirmwareUpdate = function(updateData) {
  this.firmware.currentVersion = updateData.version;
  this.firmware.lastUpdate = new Date();
  this.firmware.updateAvailable = false;
  this.firmware.updateHistory.push({
    version: updateData.version,
    updateDate: new Date(),
    updateType: updateData.type || 'ota',
    success: updateData.success !== false,
  });
  
  return this.save();
};

deviceSchema.methods.isOnline = function() {
  // Consider device online if seen in last 5 minutes
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  return this.status.isOnline && this.status.lastSeen > fiveMinutesAgo;
};

deviceSchema.methods.needsMaintenance = function() {
  // Check if maintenance is needed
  if (this.maintenance.nextCheck && this.maintenance.nextCheck < new Date()) {
    return true;
  }
  
  // Check for unresolved issues
  const unresolvedIssues = this.maintenance.issues.filter(issue => !issue.resolved);
  if (unresolvedIssues.some(issue => issue.severity === 'high' || issue.severity === 'critical')) {
    return true;
  }
  
  return false;
};

deviceSchema.methods.getHealthScore = function() {
  let score = 100;
  
  // Battery health
  if (this.status.battery.percentage < 20) score -= 20;
  if (this.status.battery.temperature > 60) score -= 15;
  
  // Sensor health
  if (!this.status.sensors.imu.isCalibrated) score -= 10;
  
  // Motor health
  if (this.status.sensors.motors.temperature > 70) score -= 20;
  if (this.status.sensors.motors.currentDraw > 2.0) score -= 15;
  
  // Stability
  if (!this.status.isStable) score -= 10;
  
  // Maintenance issues
  const unresolvedIssues = this.maintenance.issues.filter(issue => !issue.resolved);
  score -= unresolvedIssues.length * 5;
  
  return Math.max(0, score);
};

// Static methods
deviceSchema.statics.findByOwner = function(ownerId) {
  return this.find({ owner: ownerId });
};

deviceSchema.statics.findOnline = function() {
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  return this.find({
    'status.isOnline': true,
    'status.lastSeen': { $gt: fiveMinutesAgo },
  });
};

deviceSchema.statics.findByModel = function(model) {
  return this.find({ 'hardware.model': model });
};

deviceSchema.statics.findNeedingMaintenance = function() {
  return this.find({
    $or: [
      { 'maintenance.nextCheck': { $lt: new Date() } },
      { 'maintenance.issues': { $elemMatch: { resolved: false, severity: { $in: ['high', 'critical'] } } } },
    ],
  });
};

// Virtual fields
deviceSchema.virtual('age').get(function() {
  return Date.now() - this.createdAt.getTime();
});

deviceSchema.virtual('uptime').get(function() {
  return this.statistics.totalRuntime * 60 * 1000; // Convert minutes to milliseconds
});

module.exports = mongoose.model('Device', deviceSchema);
