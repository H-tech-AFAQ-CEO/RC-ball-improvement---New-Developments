/**
 * Balance Controller Implementation
 * ESP-ROLL Self-Balancing Control System
 */

#include "balance_controller.h"
#include <Arduino.h>
#include <math.h>

BalanceController::BalanceController(MotorControl* motorControl) {
    motors = motorControl;
    
    // Initialize PID parameters
    anglePID = {1.0, 0.1, 0.01, 255.0, 100.0};
    speedPID = {0.5, 0.05, 0.005, 255.0, 50.0};
    turnPID = {0.8, 0.08, 0.008, 255.0, 75.0};
    
    // Initialize control state
    targetAngle = 0.0;
    currentAngle = 0.0;
    angleError = 0.0;
    angleIntegral = 0.0;
    angleDerivative = 0.0;
    lastAngleError = 0.0;
    
    targetSpeed = 0.0;
    currentSpeed = 0.0;
    speedError = 0.0;
    speedIntegral = 0.0;
    lastSpeedError = 0.0;
    
    targetTurnRate = 0.0;
    currentTurnRate = 0.0;
    turnError = 0.0;
    turnIntegral = 0.0;
    lastTurnError = 0.0;
    
    // Sensor fusion parameters
    complementaryAlpha = 0.98;
    kalmanAngleX = 0.0;
    kalmanAngleY = 0.0;
    
    // Stability monitoring
    stabilityThreshold = 5.0; // 5 degrees
    isStabilized = false;
    stableStartTime = 0;
    
    // Calibration offsets
    accelOffsetX = 0.0;
    accelOffsetY = 0.0;
    accelOffsetZ = 0.0;
    gyroOffsetX = 0.0;
    gyroOffsetY = 0.0;
    gyroOffsetZ = 0.0;
}

void BalanceController::initialize() {
    Serial.println("Initializing balance controller...");
    
    // Initialize IMU
    imu.initialize();
    
    // Wait for sensor to stabilize
    delay(100);
    
    // Calibrate sensors
    calibrate();
    
    // Reset control state
    reset();
    
    Serial.println("Balance controller initialized");
}

void BalanceController::calibrate() {
    Serial.println("Calibrating sensors...");
    
    calibrateAccelerometer();
    calibrateGyroscope();
    
    Serial.println("Sensor calibration complete");
}

void BalanceController::calibrateAccelerometer() {
    const int samples = 1000;
    float sumX = 0, sumY = 0, sumZ = 0;
    
    Serial.println("Calibrating accelerometer...");
    
    for (int i = 0; i < samples; i++) {
        int16_t ax, ay, az;
        imu.getAcceleration(&ax, &ay, &az);
        
        sumX += ax;
        sumY += ay;
        sumZ += az;
        
        delay(1);
    }
    
    accelOffsetX = sumX / samples;
    accelOffsetY = sumY / samples;
    accelOffsetZ = (sumZ / samples) - 16384; // Subtract 1g
    
    Serial.printf("Accel offsets: X=%.2f, Y=%.2f, Z=%.2f\n", accelOffsetX, accelOffsetY, accelOffsetZ);
}

void BalanceController::calibrateGyroscope() {
    const int samples = 1000;
    float sumX = 0, sumY = 0, sumZ = 0;
    
    Serial.println("Calibrating gyroscope...");
    
    for (int i = 0; i < samples; i++) {
        int16_t gx, gy, gz;
        imu.getRotation(&gx, &gy, &gz);
        
        sumX += gx;
        sumY += gy;
        sumZ += gz;
        
        delay(1);
    }
    
    gyroOffsetX = sumX / samples;
    gyroOffsetY = sumY / samples;
    gyroOffsetZ = sumZ / samples;
    
    Serial.printf("Gyro offsets: X=%.2f, Y=%.2f, Z=%.2f\n", gyroOffsetX, gyroOffsetY, gyroOffsetZ);
}

void BalanceController::reset() {
    // Reset control state
    angleIntegral = 0.0;
    speedIntegral = 0.0;
    turnIntegral = 0.0;
    
    lastAngleError = 0.0;
    lastSpeedError = 0.0;
    lastTurnError = 0.0;
    
    isStabilized = false;
    stableStartTime = millis();
    
    Serial.println("Balance controller reset");
}

void BalanceController::setPID(float Kp, float Ki, float Kd) {
    setAnglePID(Kp, Ki, Kd);
}

void BalanceController::setAnglePID(float Kp, float Ki, float Kd) {
    anglePID.Kp = Kp;
    anglePID.Ki = Ki;
    anglePID.Kd = Kd;
    
    Serial.printf("Angle PID: Kp=%.3f, Ki=%.3f, Kd=%.3f\n", Kp, Ki, Kd);
}

void BalanceController::setSpeedPID(float Kp, float Ki, float Kd) {
    speedPID.Kp = Kp;
    speedPID.Ki = Ki;
    speedPID.Kd = Kd;
    
    Serial.printf("Speed PID: Kp=%.3f, Ki=%.3f, Kd=%.3f\n", Kp, Ki, Kd);
}

void BalanceController::setTurnPID(float Kp, float Ki, float Kd) {
    turnPID.Kp = Kp;
    turnPID.Ki = Ki;
    turnPID.Kd = Kd;
    
    Serial.printf("Turn PID: Kp=%.3f, Ki=%.3f, Kd=%.3f\n", Kp, Ki, Kd);
}

ControlOutput BalanceController::computeControl(const SensorData& sensors) {
    ControlOutput output;
    
    // Update current angle
    currentAngle = sensors.angleY; // Use pitch for balance
    
    // Compute angle error
    angleError = targetAngle - currentAngle;
    
    // Compute angle PID
    float angleOutput = computePID(angleError, angleIntegral, lastAngleError, anglePID);
    
    // Apply control to motors
    output.leftMotorOutput = angleOutput;
    output.rightMotorOutput = angleOutput;
    
    // Update stability monitoring
    updateStabilityMonitoring(sensors);
    
    // Apply safety limits
    applySafetyLimits(output, sensors);
    
    output.timestamp = millis();
    output.isStable = isStable();
    output.stabilityFactor = getStabilityFactor();
    
    return output;
}

ControlOutput BalanceController::computeControlWithCommand(const SensorData& sensors, const RemoteCommand& command) {
    ControlOutput output;
    
    // Base balance control
    ControlOutput balanceOutput = computeControl(sensors);
    
    // Add forward/backward control
    float speedControl = computePID(command.forwardSpeed - currentSpeed, speedIntegral, lastSpeedError, speedPID);
    
    // Add turning control
    float turnControl = computePID(command.turnSpeed - currentTurnRate, turnIntegral, lastTurnError, turnPID);
    
    // Combine controls
    output.leftMotorOutput = balanceOutput.leftMotorOutput + speedControl - turnControl;
    output.rightMotorOutput = balanceOutput.rightMotorOutput + speedControl + turnControl;
    
    // Apply safety limits
    applySafetyLimits(output, sensors);
    
    output.timestamp = millis();
    output.isStable = isStable();
    output.stabilityFactor = getStabilityFactor();
    
    return output;
}

ControlOutput BalanceController::computeControlWithBehavior(const SensorData& sensors, const AutonomousBehavior& behavior) {
    ControlOutput output;
    
    // Base balance control
    ControlOutput balanceOutput = computeControl(sensors);
    
    // Convert behavior to motor commands
    float speedControl = behavior.speed * 100.0; // Scale to motor range
    float turnControl = behavior.direction * 50.0; // Scale turn control
    
    // Combine controls
    output.leftMotorOutput = balanceOutput.leftMotorOutput + speedControl - turnControl;
    output.rightMotorOutput = balanceOutput.rightMotorOutput + speedControl + turnControl;
    
    // Apply safety limits
    applySafetyLimits(output, sensors);
    
    output.timestamp = millis();
    output.isStable = isStable();
    output.stabilityFactor = getStabilityFactor();
    
    return output;
}

SensorData BalanceController::readSensorData() {
    SensorData data;
    
    // Read raw sensor data
    int16_t ax, ay, az;
    int16_t gx, gy, gz;
    
    imu.getAcceleration(&ax, &ay, &az);
    imu.getRotation(&gx, &gy, &gz);
    
    // Apply calibration offsets
    data.accelX = (ax - accelOffsetX) / 16384.0; // Convert to g
    data.accelY = (ay - accelOffsetY) / 16384.0;
    data.accelZ = (az - accelOffsetZ) / 16384.0;
    
    data.gyroX = (gx - gyroOffsetX) / 131.0; // Convert to deg/s
    data.gyroY = (gy - gyroOffsetY) / 131.0;
    data.gyroZ = (gz - gyroOffsetZ) / 131.0;
    
    data.timestamp = millis();
    
    // Process sensor data
    processSensorData(data);
    
    return data;
}

void BalanceController::processSensorData(SensorData& data) {
    // Fuse sensor data to get angles
    fuseSensorData(data);
    
    // Apply low-pass filter to reduce noise
    static float lastAngleX = 0, lastAngleY = 0, lastAngleZ = 0;
    float alpha = 0.9;
    
    data.angleX = alpha * data.angleX + (1 - alpha) * lastAngleX;
    data.angleY = alpha * data.angleY + (1 - alpha) * lastAngleY;
    data.angleZ = alpha * data.angleZ + (1 - alpha) * lastAngleZ;
    
    lastAngleX = data.angleX;
    lastAngleY = data.angleY;
    lastAngleZ = data.angleZ;
}

void BalanceController::fuseSensorData(SensorData& data) {
    static unsigned long lastTime = 0;
    float dt = (data.timestamp - lastTime) / 1000.0; // Convert to seconds
    
    if (lastTime == 0) {
        dt = 0.01; // Initialize with 10ms
    }
    
    lastTime = data.timestamp;
    
    // Calculate angles from accelerometer
    float accelAngleX = atan2(data.accelY, data.accelZ) * 180.0 / M_PI;
    float accelAngleY = atan2(-data.accelX, sqrt(data.accelY * data.accelY + data.accelZ * data.accelZ)) * 180.0 / M_PI;
    
    // Complementary filter
    data.angleX = complementaryFilter(data.angleX, data.gyroX, accelAngleX, dt);
    data.angleY = complementaryFilter(data.angleY, data.gyroY, accelAngleY, dt);
    
    // Yaw from gyroscope (no accelerometer reference for yaw)
    data.angleZ += data.gyroZ * dt;
}

float BalanceController::complementaryFilter(float angle, float gyroRate, float accelAngle, float dt) {
    static float filteredAngle = 0.0;
    
    filteredAngle = complementaryAlpha * (filteredAngle + gyroRate * dt) + (1 - complementaryAlpha) * accelAngle;
    
    return filteredAngle;
}

float BalanceController::kalmanFilter(float angle, float gyroRate, float dt) {
    // Simplified Kalman filter implementation
    static float kalmanAngle = 0.0;
    static float bias = 0.0;
    static float P[2][2] = {{0, 0}, {0, 0}};
    static float Q_angle = 0.001;
    static float Q_bias = 0.003;
    static float R_measure = 0.03;
    
    // Prediction
    kalmanAngle += dt * (gyroRate - bias);
    P[0][0] += dt * (dt * P[1][1] - P[0][1] - P[1][0] + Q_angle);
    P[0][1] -= dt * P[1][1];
    P[1][0] -= dt * P[1][1];
    P[1][1] += Q_bias * dt;
    
    // Update
    float y = angle - kalmanAngle;
    float S = P[0][0] + R_measure;
    float K[2];
    K[0] = P[0][0] / S;
    K[1] = P[1][0] / S;
    
    kalmanAngle += K[0] * y;
    bias += K[1] * y;
    
    float P00_temp = P[0][0];
    float P01_temp = P[0][1];
    
    P[0][0] -= K[0] * P00_temp;
    P[0][1] -= K[0] * P01_temp;
    P[1][0] -= K[1] * P00_temp;
    P[1][1] -= K[1] * P01_temp;
    
    return kalmanAngle;
}

float BalanceController::computePID(float error, float& integral, float& lastError, const PIDParameters& pid) {
    // Proportional term
    float P = pid.Kp * error;
    
    // Integral term
    integral += error * 0.001; // Assuming 1ms loop time
    integral = constrain(integral, -pid.integralLimit, pid.integralLimit);
    float I = pid.Ki * integral;
    
    // Derivative term
    float derivative = (error - lastError) * 1000.0; // Assuming 1ms loop time
    float D = pid.Kd * derivative;
    
    // Update last error
    lastError = error;
    
    // Calculate output
    float output = P + I + D;
    
    // Limit output
    output = constrain(output, -pid.outputLimit, pid.outputLimit);
    
    return output;
}

void BalanceController::applySafetyLimits(ControlOutput& output, const SensorData& sensors) {
    // Check tilt safety
    if (!checkTiltSafety(sensors)) {
        output.leftMotorOutput = 0;
        output.rightMotorOutput = 0;
        return;
    }
    
    // Limit motor outputs
    output.leftMotorOutput = constrain(output.leftMotorOutput, -255, 255);
    output.rightMotorOutput = constrain(output.rightMotorOutput, -255, 255);
}

bool BalanceController::checkTiltSafety(const SensorData& sensors) {
    float tilt = sqrt(sensors.angleX * sensors.angleX + sensors.angleY * sensors.angleY);
    return tilt < 45.0; // 45 degree tilt limit
}

void BalanceController::updateStabilityMonitoring(const SensorData& sensors) {
    float angleDeviation = abs(currentAngle - targetAngle);
    
    if (angleDeviation < stabilityThreshold) {
        if (!isStabilized) {
            if (millis() - stableStartTime > 1000) { // Stable for 1 second
                isStabilized = true;
                Serial.println("System stabilized");
            }
        }
    } else {
        isStabilized = false;
        stableStartTime = millis();
    }
}

bool BalanceController::isStable() {
    return isStabilized;
}

float BalanceController::getStabilityFactor() {
    float angleDeviation = abs(currentAngle - targetAngle);
    return max(0.0, 1.0 - (angleDeviation / stabilityThreshold));
}

bool BalanceController::isSafe(const SensorData& sensors) {
    return checkTiltSafety(sensors);
}

void BalanceController::setTargetAngle(float angle) {
    targetAngle = constrain(angle, -30.0, 30.0); // Limit to ±30 degrees
}

void BalanceController::setTargetSpeed(float speed) {
    targetSpeed = constrain(speed, -2.0, 2.0); // Limit to ±2 m/s
}

void BalanceController::setTargetTurnRate(float rate) {
    targetTurnRate = constrain(rate, -180.0, 180.0); // Limit to ±180 deg/s
}

float BalanceController::getCurrentAngle() {
    return currentAngle;
}

PIDParameters BalanceController::getPIDParameters() {
    return anglePID;
}

void BalanceController::printDebugInfo() {
    Serial.printf("Angle: %.2f°, Target: %.2f°, Error: %.2f°\n", 
                  currentAngle, targetAngle, angleError);
    Serial.printf("Stable: %s, Factor: %.2f\n", 
                  isStabilized ? "Yes" : "No", getStabilityFactor());
}

// SensorData helper functions
float SensorData::getTilt() const {
    return sqrt(angleX * angleX + angleY * angleY);
}

bool SensorData::isLevel() const {
    return getTilt() < 5.0; // 5 degree threshold
}

bool SensorData::detectCollision() const {
    // Simple collision detection based on acceleration spikes
    float totalAccel = sqrt(accelX * accelX + accelY * accelY + accelZ * accelZ);
    return totalAccel > 2.0; // 2g threshold for collision
}
