/**
 * Behavior Log Model
 * MongoDB schema for storing AI behavior data and learning
 */

const mongoose = require('mongoose');

const behaviorLogSchema = new mongoose.Schema({
  deviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Device',
    required: true,
    index: true,
  },
  sessionId: {
    type: String,
    required: true,
    index: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
  environment: {
    location: {
      type: {
        type: String,
        enum: ['indoor', 'outdoor', 'unknown'],
        default: 'unknown',
      },
      coordinates: {
        latitude: Number,
        longitude: Number,
        accuracy: Number,
      },
      surface: {
        type: String,
        enum: ['hard', 'carpet', 'grass', 'concrete', 'wood', 'tile', 'unknown'],
        default: 'unknown',
      },
      lighting: {
        type: String,
        enum: ['bright', 'dim', 'dark', 'unknown'],
        default: 'unknown',
      },
      temperature: {
        type: Number,
      },
      humidity: {
        type: Number,
      },
    },
    obstacles: [{
      type: {
        type: String,
        enum: ['wall', 'furniture', 'person', 'pet', 'toy', 'unknown'],
      },
      distance: Number, // cm
      angle: Number, // degrees
      detected: Date,
    }],
    noise: {
      level: {
        type: Number,
        min: 0,
        max: 100,
      },
      type: {
        type: String,
        enum: ['quiet', 'normal', 'loud', 'very_loud'],
      },
    },
  },
  behavior: {
    type: {
      type: String,
      enum: [
        'idle', 'explore', 'play', 'chase', 'follow', 'avoid', 
        'interact', 'rest', 'sleep', 'emergency_stop', 'manual_control'
      ],
      required: true,
    },
    duration: {
      type: Number, // milliseconds
      required: true,
    },
    parameters: {
      speed: {
        current: Number,
        target: Number,
        max: Number,
      },
      direction: {
        current: Number, // degrees
        target: Number,
      },
      movement: {
        pattern: {
          type: String,
          enum: ['straight', 'circular', 'random', 'zigzag', 'figure8'],
        },
        smoothness: {
          type: Number,
          min: 0,
          max: 1,
        },
      },
      energy: {
        level: {
          type: Number,
          min: 0,
          max: 1,
        },
        consumption: Number, // watts
      },
    },
    ai: {
      confidence: {
        type: Number,
        min: 0,
        max: 1,
      },
      reasoning: {
        type: String,
        maxlength: 500,
      },
      alternatives: [{
        type: String,
        score: Number,
      }],
    },
  },
  sensors: {
    imu: {
      acceleration: {
        x: Number,
        y: Number,
        z: Number,
      },
      gyroscope: {
        x: Number,
        y: Number,
        z: Number,
      },
      magnetometer: {
        x: Number,
        y: Number,
        z: Number,
      },
      orientation: {
        roll: Number,
        pitch: Number,
        yaw: Number,
      },
      stability: {
        isStable: Boolean,
        tiltAngle: Number,
        oscillation: Number,
      },
    },
    motors: {
      left: {
        speed: Number,
        torque: Number,
        current: Number,
        temperature: Number,
        rpm: Number,
      },
      right: {
        speed: Number,
        torque: Number,
        current: Number,
        temperature: Number,
        rpm: Number,
      },
      differential: {
        speed: Number,
        torque: Number,
      },
    },
    battery: {
      voltage: Number,
      current: Number,
      percentage: Number,
      temperature: Number,
      cycleCount: Number,
    },
    proximity: [{
      sensor: String,
      distance: Number,
      angle: Number,
      confidence: Number,
    }],
    camera: {
      detected: [{
        type: {
          type: String,
          enum: ['person', 'pet', 'toy', 'obstacle', 'face'],
        },
        confidence: Number,
        bbox: {
          x: Number,
          y: Number,
          width: Number,
          height: Number,
        },
        distance: Number,
      }],
      lighting: {
        brightness: Number,
        contrast: Number,
      },
    },
  },
  interaction: {
    type: {
      type: String,
      enum: ['none', 'touch', 'voice', 'gesture', 'remote', 'app'],
      default: 'none',
    },
    user: {
      id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      type: {
        type: String,
        enum: ['adult', 'child', 'unknown'],
      },
      engagement: {
        type: Number,
        min: 0,
        max: 1,
      },
    },
    feedback: {
      positive: {
        type: Number,
        min: 0,
        max: 1,
        default: 0,
      },
      negative: {
        type: Number,
        min: 0,
        max: 1,
        default: 0,
      },
      neutral: {
        type: Number,
        min: 0,
        max: 1,
        default: 0,
      },
    },
    response: {
      latency: Number, // milliseconds
      appropriateness: {
        type: Number,
        min: 0,
        max: 1,
      },
      effectiveness: {
        type: Number,
        min: 0,
        max: 1,
      },
    },
  },
  performance: {
    metrics: {
      stability: {
        average: Number,
        variance: Number,
        minimum: Number,
        maximum: Number,
      },
      efficiency: {
        energy: Number, // energy per distance
        time: Number, // time to complete behavior
      },
      accuracy: {
        navigation: Number,
        obstacleAvoidance: Number,
        targetTracking: Number,
      },
    },
    issues: [{
      type: {
        type: String,
        enum: ['instability', 'collision', 'stuck', 'battery_drain', 'sensor_error', 'motor_error'],
      },
      severity: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
      },
      description: String,
      timestamp: {
        type: Date,
        default: Date.now,
      },
      resolved: {
        type: Boolean,
        default: false,
      },
    }],
  },
  learning: {
    modelVersion: {
      type: String,
      required: true,
    },
    features: [{
      name: String,
      value: Number,
      importance: Number,
    }],
    predictions: [{
      behavior: String,
      probability: Number,
      actual: String,
      correct: Boolean,
    }],
    reinforcement: {
      reward: Number,
      value: Number,
      policy: String,
    },
    adaptation: {
      parameter: String,
      oldValue: Number,
      newValue: Number,
      reason: String,
    },
  },
  metadata: {
    version: {
      type: String,
      default: '1.0',
    },
    source: {
      type: String,
      enum: ['device', 'cloud', 'simulation'],
      default: 'device',
    },
    quality: {
      completeness: {
        type: Number,
        min: 0,
        max: 1,
      },
      accuracy: {
        type: Number,
        min: 0,
        max: 1,
      },
      reliability: {
        type: Number,
        min: 0,
        max: 1,
      },
    },
    tags: [{
      type: String,
      trim: true,
    }],
    notes: {
      type: String,
      maxlength: 1000,
    },
  },
}, {
  timestamps: true,
});

// Indexes for performance
behaviorLogSchema.index({ deviceId: 1, timestamp: -1 });
behaviorLogSchema.index({ sessionId: 1, timestamp: 1 });
behaviorLogSchema.index({ 'behavior.type': 1, timestamp: -1 });
behaviorLogSchema.index({ 'interaction.type': 1, timestamp: -1 });
behaviorLogSchema.index({ 'learning.modelVersion': 1, timestamp: -1 });
behaviorLogSchema.index({ 'performance.issues.type': 1, timestamp: -1 });

// TTL index for old data (keep for 1 year)
behaviorLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60 });

// Static methods
behaviorLogSchema.statics.findByDevice = function(deviceId, options = {}) {
  const query = { deviceId };
  
  if (options.startDate && options.endDate) {
    query.timestamp = {
      $gte: options.startDate,
      $lte: options.endDate,
    };
  }
  
  return this.find(query)
    .sort({ timestamp: options.sort || -1 })
    .limit(options.limit || 1000);
};

behaviorLogSchema.statics.findByBehaviorType = function(behaviorType, options = {}) {
  const query = { 'behavior.type': behaviorType };
  
  if (options.deviceId) {
    query.deviceId = options.deviceId;
  }
  
  return this.find(query)
    .sort({ timestamp: -1 })
    .limit(options.limit || 100);
};

behaviorLogSchema.statics.findSessions = function(deviceId, options = {}) {
  return this.aggregate([
    { $match: { deviceId } },
    { $group: {
      _id: '$sessionId',
      startTime: { $first: '$timestamp' },
      endTime: { $last: '$timestamp' },
      duration: { $sum: '$behavior.duration' },
      behaviors: { $addToSet: '$behavior.type' },
      interactions: { $addToSet: '$interaction.type' },
      eventCount: { $sum: 1 },
    }},
    { $sort: { startTime: -1 } },
    { $limit: options.limit || 50 },
  ]);
};

behaviorLogSchema.statics.getBehaviorStatistics = function(deviceId, timeRange) {
  const matchStage = { deviceId };
  
  if (timeRange) {
    matchStage.timestamp = {
      $gte: timeRange.start,
      $lte: timeRange.end,
    };
  }
  
  return this.aggregate([
    { $match: matchStage },
    { $group: {
      _id: '$behavior.type',
      count: { $sum: 1 },
      totalDuration: { $sum: '$behavior.duration' },
      avgDuration: { $avg: '$behavior.duration' },
      avgConfidence: { $avg: '$behavior.ai.confidence' },
      avgSpeed: { $avg: '$behavior.parameters.speed.current' },
      lastSeen: { $max: '$timestamp' },
    }},
    { $sort: { count: -1 } },
  ]);
};

behaviorLogSchema.statics.getPerformanceMetrics = function(deviceId, timeRange) {
  const matchStage = { deviceId };
  
  if (timeRange) {
    matchStage.timestamp = {
      $gte: timeRange.start,
      $lte: timeRange.end,
    };
  }
  
  return this.aggregate([
    { $match: matchStage },
    { $group: {
      _id: null,
      avgStability: { $avg: '$performance.metrics.stability.average' },
      avgEfficiency: { $avg: '$performance.metrics.efficiency.energy' },
      avgAccuracy: { $avg: '$performance.metrics.accuracy.navigation' },
      totalIssues: { $sum: { $size: '$performance.issues' } },
      criticalIssues: {
        $sum: {
          $size: {
            $filter: {
              input: '$performance.issues',
              cond: { $eq: ['$$this.severity', 'critical'] },
            },
          },
        },
      },
      totalInteractions: {
        $sum: {
          $cond: [{ $ne: ['$interaction.type', 'none'] }, 1, 0],
        },
      },
      positiveFeedback: { $avg: '$interaction.feedback.positive' },
      totalDuration: { $sum: '$behavior.duration' },
    }},
  ]);
};

behaviorLogSchema.statics.getLearningProgress = function(deviceId, modelVersion) {
  const matchStage = { deviceId };
  
  if (modelVersion) {
    matchStage['learning.modelVersion'] = modelVersion;
  }
  
  return this.aggregate([
    { $match: matchStage },
    { $group: {
      _id: '$learning.modelVersion',
      totalPredictions: { $sum: { $size: '$learning.predictions' } },
      correctPredictions: {
        $sum: {
          $size: {
            $filter: {
              input: '$learning.predictions',
              cond: { $eq: ['$$this.correct', true] },
            },
          },
        },
      },
      avgReward: { $avg: '$learning.reinforcement.reward' },
      adaptations: { $sum: { $size: '$learning.adaptation' } },
      lastUpdated: { $max: '$timestamp' },
    }},
    { $project: {
      modelVersion: '$_id',
      accuracy: { $divide: ['$correctPredictions', '$totalPredictions'] },
      totalPredictions: 1,
      avgReward: 1,
      adaptations: 1,
      lastUpdated: 1,
      _id: 0,
    }},
    { $sort: { lastUpdated: -1 } },
  ]);
};

// Instance methods
behaviorLogSchema.methods.calculatePerformanceScore = function() {
  let score = 100;
  
  // Stability impact
  if (this.performance.metrics.stability) {
    const stability = this.performance.metrics.stability.average || 0;
    score -= (1 - stability) * 30;
  }
  
  // Efficiency impact
  if (this.performance.metrics.efficiency) {
    const efficiency = this.performance.metrics.efficiency.energy || 1;
    score -= Math.min((efficiency - 0.5) * 20, 20);
  }
  
  // Issues impact
  if (this.performance.issues) {
    const criticalIssues = this.performance.issues.filter(issue => issue.severity === 'critical').length;
    const highIssues = this.performance.issues.filter(issue => issue.severity === 'high').length;
    score -= criticalIssues * 25;
    score -= highIssues * 10;
  }
  
  // Interaction feedback
  if (this.interaction.feedback) {
    const positive = this.interaction.feedback.positive || 0;
    const negative = this.interaction.feedback.negative || 0;
    score += (positive - negative) * 10;
  }
  
  return Math.max(0, Math.min(100, score));
};

behaviorLogSchema.methods.isHighQuality = function() {
  const quality = this.metadata.quality;
  return quality.completeness > 0.8 && 
         quality.accuracy > 0.8 && 
         quality.reliability > 0.8;
};

behaviorLogSchema.methods.anonymize = function() {
  // Remove user identification for privacy
  this.interaction.user.id = undefined;
  this.environment.location.coordinates = undefined;
  return this;
};

module.exports = mongoose.model('BehaviorLog', behaviorLogSchema);
