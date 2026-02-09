/**
 * Balance Controller Header File
 * ESP-ROLL Self-Balancing Control System
 */

#ifndef BALANCE_CONTROLLER_H
#define BALANCE_CONTROLLER_H

#include <Arduino.h>
#include <MPU6050.h>
#include "motor_control.h"

// Control loop frequency
#define CONTROL_LOOP_FREQ 1000  // 1kHz
#define CONTROL_PERIOD_MS 1

// PID controller parameters
struct PIDParameters {
    float Kp;  // Proportional gain
    float Ki;  // Integral gain
    float Kd;  // Derivative gain
    float outputLimit;
    float integralLimit;
};

// Sensor data structure
struct SensorData {
    float angleX;        // Roll angle in degrees
    float angleY;        // Pitch angle in degrees
    float angleZ;        // Yaw angle in degrees
    float gyroX;         // Angular velocity X (deg/s)
    float gyroY;         // Angular velocity Y (deg/s)
    float gyroZ;         // Angular velocity Z (deg/s)
    float accelX;        // Acceleration X (g)
    float accelY;        // Acceleration Y (g)
    float accelZ;        // Acceleration Z (g)
    unsigned long timestamp;
    
    // Helper functions
    float getTilt() const;
    bool isLevel() const;
    bool detectCollision() const;
};

// Control output structure
struct ControlOutput {
    float leftMotorOutput;
    float rightMotorOutput;
    float stabilityFactor;
    bool isStable;
    unsigned long timestamp;
};

// Remote command structure
struct RemoteCommand {
    float forwardSpeed;
    float turnSpeed;
    int mode;  // 0=manual, 1=autonomous, 2=AI
    bool isValid;
    
    bool getMode() const { return mode; }
};

// Autonomous behavior structure
struct AutonomousBehavior {
    float direction;
    float speed;
    int actionType;
    
    void setDirection(float dir) { direction = dir; }
    void setSpeed(float spd) { speed = spd; }
    void setSpeedLimit(float limit) { speed = min(speed, limit); }
};

class BalanceController {
private:
    MPU6050 imu;
    MotorControl* motors;
    
    // PID controllers
    PIDParameters anglePID;
    PIDParameters speedPID;
    PIDParameters turnPID;
    
    // Control state
    float targetAngle;
    float currentAngle;
    float angleError;
    float angleIntegral;
    float angleDerivative;
    float lastAngleError;
    
    // Speed control
    float targetSpeed;
    float currentSpeed;
    float speedError;
    float speedIntegral;
    float lastSpeedError;
    
    // Turning control
    float targetTurnRate;
    float currentTurnRate;
    float turnError;
    float turnIntegral;
    float lastTurnError;
    
    // Sensor fusion
    float complementaryAlpha;
    float kalmanAngleX;
    float kalmanAngleY;
    
    // Stability monitoring
    float stabilityThreshold;
    bool isStabilized;
    unsigned long stableStartTime;
    
    // Calibration data
    float accelOffsetX, accelOffsetY, accelOffsetZ;
    float gyroOffsetX, gyroOffsetY, gyroOffsetZ;
    
public:
    BalanceController(MotorControl* motorControl);
    
    // Initialization
    void initialize();
    void calibrate();
    void reset();
    
    // PID tuning
    void setPID(float Kp, float Ki, float Kd);
    void setAnglePID(float Kp, float Ki, float Kd);
    void setSpeedPID(float Kp, float Ki, float Kd);
    void setTurnPID(float Kp, float Ki, float Kd);
    
    // Main control functions
    ControlOutput computeControl(const SensorData& sensors);
    ControlOutput computeControlWithCommand(const SensorData& sensors, const RemoteCommand& command);
    ControlOutput computeControlWithBehavior(const SensorData& sensors, const AutonomousBehavior& behavior);
    
    // Sensor processing
    SensorData readSensorData();
    void processSensorData(SensorData& data);
    void fuseSensorData(SensorData& data);
    
    // Stability and safety
    bool isStable();
    bool isSafe(const SensorData& sensors);
    bool checkTiltSafety(const SensorData& sensors);
    
    // Advanced control
    void setTargetAngle(float angle);
    void setTargetSpeed(float speed);
    void setTargetTurnRate(float rate);
    
    // Monitoring and debugging
    float getCurrentAngle();
    float getStabilityFactor();
    PIDParameters getPIDParameters();
    void printDebugInfo();
    
private:
    // Internal helper functions
    float computePID(float error, float& integral, float& lastError, const PIDParameters& pid);
    void updateControlState(const SensorData& sensors);
    void applySafetyLimits(ControlOutput& output, const SensorData& sensors);
    void updateStabilityMonitoring(const SensorData& sensors);
    
    // Sensor fusion algorithms
    float complementaryFilter(float angle, float gyroRate, float accelAngle, float dt);
    float kalmanFilter(float angle, float gyroRate, float dt);
    
    // Calibration functions
    void calibrateAccelerometer();
    void calibrateGyroscope();
    void applyCalibrationOffsets(SensorData& data);
};

#endif // BALANCE_CONTROLLER_H
