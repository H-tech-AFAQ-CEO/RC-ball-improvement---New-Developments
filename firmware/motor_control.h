/**
 * Motor Control Header File
 * ESP-ROLL Dual Motor Control System
 */

#ifndef MOTOR_CONTROL_H
#define MOTOR_CONTROL_H

#include <Arduino.h>
#include <DRV8833.h>

// Motor pin definitions for XIAO ESP32S3
#define MOTOR_A_IN1  D0
#define MOTOR_A_IN2  D1
#define MOTOR_B_IN1  D2
#define MOTOR_B_IN2  D3
#define MOTOR_ENABLE D4

// Motor control parameters
#define MAX_PWM 255
#define MIN_PWM 0
#define MOTOR_DEADZONE 10

// Motor directions
enum MotorDirection {
    FORWARD = 1,
    BACKWARD = -1,
    STOP = 0
};

// Motor control structure
struct MotorCommand {
    int leftSpeed;
    int rightSpeed;
    MotorDirection leftDirection;
    MotorDirection rightDirection;
};

class MotorControl {
private:
    DRV8833 motorDriver;
    MotorCommand currentCommand;
    bool isEnabled;
    
    // Motor calibration values
    int leftMotorOffset;
    int rightMotorOffset;
    
    // Current limiting
    float maxCurrent;
    float currentLimit;
    
public:
    MotorControl();
    
    // Initialization
    void initialize();
    void calibrate();
    void enable();
    void disable();
    
    // Motor control
    void setMotorSpeed(int motor, int speed, MotorDirection direction);
    void setMotors(int leftSpeed, int rightSpeed);
    void stop();
    void emergencyStop();
    
    // Movement commands
    void moveForward(int speed);
    void moveBackward(int speed);
    void turnLeft(int speed);
    void turnRight(int speed);
    void spinLeft(int speed);
    void spinRight(int speed);
    
    // Status and monitoring
    bool isMoving();
    MotorCommand getCurrentCommand();
    float getMotorCurrent(int motor);
    float getMotorTemperature(int motor);
    
    // Advanced control
    void setSpeedLimit(int limit);
    void setCurrentLimit(float limit);
    void applyMotorOffsets();
    
    // Safety
    bool checkMotorSafety();
    void performSafetyCheck();
};

#endif // MOTOR_CONTROL_H
