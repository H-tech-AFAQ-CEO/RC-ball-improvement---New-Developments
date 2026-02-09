#include <Arduino.h>
#include <BLEDevice.h>
#include <MPU6050.h>
#include "motor_control.h"
#include "balance_controller.h"
#include "battery_manager.h"
#include "bluetooth_manager.h"

#define LOOP_FREQUENCY 1000  
#define LOOP_PERIOD_US 1000

enum SystemState {
    STATE_INIT,
    STATE_BALANCING,
    STATE_REMOTE_CONTROL,
    STATE_AUTONOMOUS,
    STATE_SAFE_MODE,
    STATE_SLEEP
};

MPU6050 imu;
MotorControl motors;
BalanceController balance;
BatteryManager battery;
BluetoothManager bluetooth;

SystemState current_state = STATE_INIT;
unsigned long last_loop_time = 0;

void setup() {
    Serial.begin(115200);
    Serial.println("ZippyChase Firmware Starting...");
    
    // Initialize hardware components
    imu.initialize();
    motors.initialize();
    battery.initialize();
    bluetooth.initialize();
    
    // Calibrate sensors
    imu.calibrate();
    balance.setPID(1.0, 0.1, 0.01);  // Initial PID values
    
    Serial.println("Initialization complete");
    current_state = STATE_BALANCING;
}

void loop() {
    unsigned long current_time = micros();
    
    // Maintain 1kHz control loop
    if (current_time - last_loop_time >= LOOP_PERIOD_US) {
        last_loop_time = current_time;
        
        // Read sensors
        SensorData sensors = imu.readSensorData();
        float battery_voltage = battery.getVoltage();
        
        // State machine
        switch (current_state) {
            case STATE_BALANCING:
                handleBalancingState(sensors);
                break;
                
            case STATE_REMOTE_CONTROL:
                handleRemoteControlState(sensors);
                break;
                
            case STATE_AUTONOMOUS:
                handleAutonomousState(sensors);
                break;
                
            case STATE_SAFE_MODE:
                handleSafeModeState(sensors);
                break;
                
            case STATE_SLEEP:
                handleSleepState();
                break;
                
            default:
                current_state = STATE_SAFE_MODE;
                break;
        }
        
        // Safety checks
        performSafetyChecks(sensors, battery_voltage);
        
        // Process Bluetooth commands
        bluetooth.processCommands();
    }
}

void handleBalancingState(const SensorData& sensors) {
    // Basic self-balancing control
    ControlOutput output = balance.computeControl(sensors);
    motors.applyOutput(output);
    
    // Check for stability
    if (balance.isStable()) {
        // Transition to remote control if connected
        if (bluetooth.isConnected()) {
            current_state = STATE_REMOTE_CONTROL;
        }
    }
}

void handleRemoteControlState(const SensorData& sensors) {
    // Get commands from mobile app
    RemoteCommand cmd = bluetooth.getCommand();
    
    if (cmd.isValid()) {
        // User-controlled movement
        ControlOutput output = balance.computeControlWithCommand(sensors, cmd);
        motors.applyOutput(output);
    } else {
        // Fall back to basic balancing
        handleBalancingState(sensors);
    }
    
    // Check for autonomous mode request
    if (cmd.getMode() == MODE_AUTONOMOUS) {
        current_state = STATE_AUTONOMOUS;
    }
}

void handleAutonomousState(const SensorData& sensors) {
    // AI-driven autonomous behavior
    AutonomousBehavior behavior = computeAutonomousBehavior(sensors);
    ControlOutput output = balance.computeControlWithBehavior(sensors, behavior);
    motors.applyOutput(output);
    
    // Battery-aware behavior adjustment
    if (battery.getLevel() < 20) {
        behavior.setSpeedLimit(0.3);  // Reduce speed for battery saving
    }
}

void handleSafeModeState(const SensorData& sensors) {
    // Safe mode - minimal movement
    motors.stop();
    
    // Only resume if conditions are safe
    if (sensors.isLevel() && battery.getLevel() > 10) {
        current_state = STATE_BALANCING;
    }
}

void handleSleepState() {
    // Low power sleep mode
    motors.stop();
    bluetooth.sleep();
    
    // Wake up on Bluetooth connection or button press
    if (bluetooth.isConnected() || isButtonPressed()) {
        current_state = STATE_BALANCING;
        bluetooth.wake();
    }
}

void performSafetyChecks(const SensorData& sensors, float battery_voltage) {
    // Emergency stop conditions
    if (battery_voltage < 3.0 ||          // Critical battery
        sensors.getTilt() > 45 ||         // Excessive tilt
        motors.getTemperature() > 70) {  // Overheating
        
        current_state = STATE_SAFE_MODE;
        motors.emergencyStop();
        bluetooth.sendEmergencyAlert();
    }
    
    // Battery management
    if (battery.getLevel() < 5) {
        current_state = STATE_SLEEP;
    }
}

AutonomousBehavior computeAutonomousBehavior(const SensorData& sensors) {
    AutonomousBehavior behavior;
    
    // Simple exploration algorithm
    static unsigned long last_direction_change = 0;
    static int current_direction = 0;
    
    if (millis() - last_direction_change > 3000) {  // Change direction every 3 seconds
        current_direction = random(-100, 100);
        last_direction_change = millis();
    }
    
    behavior.setDirection(current_direction);
    behavior.setSpeed(0.5);  // Moderate speed for autonomous mode
    
    // Obstacle avoidance (simplified)
    if (sensors.detectCollision()) {
        behavior.setDirection(-current_direction);  // Reverse direction
    }
    
    return behavior;
}
