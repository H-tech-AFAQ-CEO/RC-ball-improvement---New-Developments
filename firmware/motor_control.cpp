/**
 * Motor Control Implementation
 * ESP-ROLL Dual Motor Control System
 */

#include "motor_control.h"
#include <Arduino.h>
#include <DRV8833.h>

MotorControl::MotorControl() {
    currentCommand = {0, 0, STOP, STOP};
    isEnabled = false;
    leftMotorOffset = 0;
    rightMotorOffset = 0;
    maxCurrent = 1.5; // 1.5A max per motor
    currentLimit = 1.2; // 1.2A continuous limit
}

void MotorControl::initialize() {
    // Initialize motor driver pins
    pinMode(MOTOR_A_IN1, OUTPUT);
    pinMode(MOTOR_A_IN2, OUTPUT);
    pinMode(MOTOR_B_IN1, OUTPUT);
    pinMode(MOTOR_B_IN2, OUTPUT);
    pinMode(MOTOR_ENABLE, OUTPUT);
    
    // Initialize DRV8833 driver
    motorDriver.begin();
    
    // Start with motors disabled
    digitalWrite(MOTOR_ENABLE, LOW);
    isEnabled = false;
    
    // Stop all motors initially
    stop();
    
    Serial.println("Motor control initialized");
}

void MotorControl::calibrate() {
    Serial.println("Starting motor calibration...");
    
    // Test each motor individually
    Serial.println("Testing left motor...");
    setMotorSpeed(0, 128, FORWARD);
    delay(1000);
    stop();
    delay(500);
    
    Serial.println("Testing right motor...");
    setMotorSpeed(1, 128, FORWARD);
    delay(1000);
    stop();
    delay(500);
    
    // Calculate motor offsets (if needed)
    leftMotorOffset = 0;
    rightMotorOffset = 0;
    
    Serial.println("Motor calibration complete");
}

void MotorControl::enable() {
    digitalWrite(MOTOR_ENABLE, HIGH);
    isEnabled = true;
    Serial.println("Motors enabled");
}

void MotorControl::disable() {
    digitalWrite(MOTOR_ENABLE, LOW);
    isEnabled = false;
    stop();
    Serial.println("Motors disabled");
}

void MotorControl::setMotorSpeed(int motor, int speed, MotorDirection direction) {
    if (!isEnabled) return;
    
    // Apply speed limits
    speed = constrain(speed, MIN_PWM, MAX_PWM);
    
    // Apply deadzone
    if (speed < MOTOR_DEADZONE) {
        speed = 0;
        direction = STOP;
    }
    
    // Apply motor offsets
    if (motor == 0) { // Left motor
        speed += leftMotorOffset;
    } else { // Right motor
        speed += rightMotorOffset;
    }
    
    // Constrain final speed
    speed = constrain(speed, MIN_PWM, MAX_PWM);
    
    // Control motor based on direction
    if (motor == 0) { // Left motor
        switch (direction) {
            case FORWARD:
                motorDriver.motorAForward(speed);
                break;
            case BACKWARD:
                motorDriver.motorABackward(speed);
                break;
            case STOP:
                motorDriver.motorAStop();
                break;
        }
    } else { // Right motor
        switch (direction) {
            case FORWARD:
                motorDriver.motorBForward(speed);
                break;
            case BACKWARD:
                motorDriver.motorBBackward(speed);
                break;
            case STOP:
                motorDriver.motorBStop();
                break;
        }
    }
    
    // Update current command
    if (motor == 0) {
        currentCommand.leftSpeed = speed;
        currentCommand.leftDirection = direction;
    } else {
        currentCommand.rightSpeed = speed;
        currentCommand.rightDirection = direction;
    }
}

void MotorControl::setMotors(int leftSpeed, int rightSpeed) {
    // Determine directions based on speed signs
    MotorDirection leftDir = (leftSpeed >= 0) ? FORWARD : BACKWARD;
    MotorDirection rightDir = (rightSpeed >= 0) ? FORWARD : BACKWARD;
    
    // Use absolute values for speeds
    leftSpeed = abs(leftSpeed);
    rightSpeed = abs(rightSpeed);
    
    // Set motor speeds
    setMotorSpeed(0, leftSpeed, leftDir);
    setMotorSpeed(1, rightSpeed, rightDir);
}

void MotorControl::stop() {
    motorDriver.motorAStop();
    motorDriver.motorBStop();
    currentCommand = {0, 0, STOP, STOP};
}

void MotorControl::emergencyStop() {
    // Immediately disable motor driver
    digitalWrite(MOTOR_ENABLE, LOW);
    motorDriver.motorAStop();
    motorDriver.motorBStop();
    isEnabled = false;
    currentCommand = {0, 0, STOP, STOP};
    
    Serial.println("EMERGENCY STOP ACTIVATED");
}

void MotorControl::moveForward(int speed) {
    setMotors(speed, speed);
}

void MotorControl::moveBackward(int speed) {
    setMotors(-speed, -speed);
}

void MotorControl::turnLeft(int speed) {
    setMotors(speed/2, speed);
}

void MotorControl::turnRight(int speed) {
    setMotors(speed, speed/2);
}

void MotorControl::spinLeft(int speed) {
    setMotors(-speed, speed);
}

void MotorControl::spinRight(int speed) {
    setMotors(speed, -speed);
}

bool MotorControl::isMoving() {
    return (currentCommand.leftSpeed > MOTOR_DEADZONE || 
            currentCommand.rightSpeed > MOTOR_DEADZONE);
}

MotorCommand MotorControl::getCurrentCommand() {
    return currentCommand;
}

float MotorControl::getMotorCurrent(int motor) {
    // This would require current sensing hardware
    // For now, return estimated current based on speed
    float speed = (motor == 0) ? currentCommand.leftSpeed : currentCommand.rightSpeed;
    return (speed / MAX_PWM) * maxCurrent;
}

float MotorControl::getMotorTemperature(int motor) {
    // This would require temperature sensors
    // For now, return estimated temperature
    float current = getMotorCurrent(motor);
    return 25.0 + (current * 10.0); // Simple estimation
}

void MotorControl::setSpeedLimit(int limit) {
    // This would be used to limit maximum speed
    // Implementation depends on requirements
}

void MotorControl::setCurrentLimit(float limit) {
    currentLimit = limit;
}

void MotorControl::applyMotorOffsets() {
    // Apply calibration offsets to current motor speeds
    if (currentCommand.leftSpeed > 0) {
        currentCommand.leftSpeed += leftMotorOffset;
    }
    if (currentCommand.rightSpeed > 0) {
        currentCommand.rightSpeed += rightMotorOffset;
    }
}

bool MotorControl::checkMotorSafety() {
    // Check current limits
    float leftCurrent = getMotorCurrent(0);
    float rightCurrent = getMotorCurrent(1);
    
    if (leftCurrent > currentLimit || rightCurrent > currentLimit) {
        return false;
    }
    
    // Check temperature limits
    float leftTemp = getMotorTemperature(0);
    float rightTemp = getMotorTemperature(1);
    
    if (leftTemp > 70.0 || rightTemp > 70.0) {
        return false;
    }
    
    return true;
}

void MotorControl::performSafetyCheck() {
    if (!checkMotorSafety()) {
        Serial.println("Motor safety check failed - stopping motors");
        emergencyStop();
    }
}
