/**
 * Battery Manager Implementation
 * ESP-ROLL Battery Monitoring and Management
 */

#include "battery_manager.h"
#include <Arduino.h>

BatteryManager::BatteryManager() {
    currentStatus = {0.0, 0.0, 0.0, 25.0, BATTERY_DISCHARGING, 0, 0, false};
    voltageCalibrationOffset = 0.0;
    lastReadTime = 0;
    readInterval = 1000; // Read every 1 second
    
    powerSavingEnabled = false;
    lowPowerThreshold = 20.0; // 20%
    criticalPowerThreshold = 10.0; // 10%
    
    currentOffset = 0.0;
    lastCurrentTime = 0;
    totalChargeUsed = 0.0;
    
    temperatureThreshold = 60.0; // 60°C
    temperatureMonitoring = false;
}

void BatteryManager::initialize() {
    // Initialize ADC pin
    pinMode(BATTERY_ADC_PIN, INPUT);
    
    // Set ADC resolution
    analogReadResolution(12); // 12-bit resolution
    analogSetAttenuation(ADC_11db); // 11dB attenuation for 3.3V range
    
    // Initial reading
    updateBatteryStatus();
    
    Serial.println("Battery manager initialized");
}

void BatteryManager::calibrate() {
    Serial.println("Calibrating battery monitor...");
    
    // Read known voltage (should be around 3.7V when connected to USB)
    float measuredVoltage = readBatteryVoltage();
    float expectedVoltage = BATTERY_VOLTAGE_NOMINAL;
    
    voltageCalibrationOffset = expectedVoltage - measuredVoltage;
    
    Serial.printf("Battery calibration offset: %.3fV\n", voltageCalibrationOffset);
    
    // Enable temperature monitoring if available
    enableTemperatureMonitoring();
    
    Serial.println("Battery calibration complete");
}

void BatteryManager::reset() {
    totalChargeUsed = 0.0;
    lastCurrentTime = millis();
    currentStatus.lastUpdate = millis();
    
    Serial.println("Battery manager reset");
}

BatteryStatus BatteryManager::getStatus() {
    updateBatteryStatus();
    return currentStatus;
}

float BatteryManager::getVoltage() {
    return readBatteryVoltage();
}

float BatteryManager::getPercentage() {
    float voltage = getVoltage();
    return calculateBatteryPercentage(voltage);
}

float BatteryManager::getCurrent() {
    // This would require current sensing hardware
    // For now, return estimated current based on system load
    return 0.5; // 500mA average current
}

float BatteryManager::getTemperature() {
    if (temperatureMonitoring) {
        return readBatteryTemperature();
    }
    return 25.0; // Default temperature
}

BatteryState BatteryManager::getState() {
    float voltage = getVoltage();
    float current = getCurrent();
    return determineBatteryState(voltage, current);
}

void BatteryManager::enablePowerSaving(bool enable) {
    powerSavingEnabled = enable;
    Serial.printf("Power saving %s\n", enable ? "enabled" : "disabled");
}

void BatteryManager::setLowPowerThreshold(float percentage) {
    lowPowerThreshold = constrain(percentage, 5.0, 50.0);
    Serial.printf("Low power threshold set to %.1f%%\n", lowPowerThreshold);
}

void BatteryManager::setCriticalPowerThreshold(float percentage) {
    criticalPowerThreshold = constrain(percentage, 1.0, 20.0);
    Serial.printf("Critical power threshold set to %.1f%%\n", criticalPowerThreshold);
}

bool BatteryManager::shouldEnterLowPowerMode() {
    return powerSavingEnabled && currentStatus.percentage <= lowPowerThreshold;
}

bool BatteryManager::shouldShutdown() {
    return currentStatus.percentage <= criticalPowerThreshold;
}

void BatteryManager::updateCurrentUsage() {
    unsigned long currentTime = millis();
    if (lastCurrentTime > 0) {
        float dt = (currentTime - lastCurrentTime) / 3600000.0; // Convert to hours
        float current = getCurrent();
        totalChargeUsed += current * dt; // Total charge in Ah
    }
    lastCurrentTime = currentTime;
}

float BatteryManager::getPowerConsumption() {
    float voltage = getVoltage();
    float current = getCurrent();
    return voltage * current; // Power in watts
}

int BatteryManager::getEstimatedRuntime() {
    float percentage = getPercentage();
    float current = getCurrent();
    
    if (current <= 0) return -1;
    
    // Estimate runtime based on current percentage and current draw
    float remainingCapacity = (percentage / 100.0) * BATTERY_CAPACITY_MAH;
    float runtimeHours = remainingCapacity / current;
    
    return (int)(runtimeHours * 60); // Return minutes
}

int BatteryManager::getEstimatedMinutesRemaining() {
    return getEstimatedRuntime();
}

bool BatteryManager::isSafe() {
    return checkVoltageSafety() && checkTemperatureSafety() && checkCurrentSafety();
}

bool BatteryManager::isOverheated() {
    return getTemperature() > temperatureThreshold;
}

bool BatteryManager::isOvercharged() {
    return getVoltage() > BATTERY_VOLTAGE_MAX;
}

bool BatteryManager::isUndercharged() {
    return getVoltage() < BATTERY_VOLTAGE_MIN;
}

void BatteryManager::performSafetyCheck() {
    if (!isSafe()) {
        Serial.println("BATTERY SAFETY CHECK FAILED!");
        
        if (isOverheated()) {
            Serial.println("Battery overheated!");
        }
        
        if (isOvercharged()) {
            Serial.println("Battery overcharged!");
        }
        
        if (isUndercharged()) {
            Serial.println("Battery undercharged!");
        }
    }
}

void BatteryManager::simulateLoad(float current, int durationMs) {
    Serial.printf("Simulating %.1fA load for %dms\n", current, durationMs);
    
    unsigned long startTime = millis();
    
    while (millis() - startTime < durationMs) {
        updateCurrentUsage();
        updateBatteryStatus();
        delay(100);
    }
    
    Serial.println("Load simulation complete");
}

void BatteryManager::logBatteryData() {
    BatteryStatus status = getStatus();
    
    Serial.printf("Battery Status:\n");
    Serial.printf("  Voltage: %.2fV\n", status.voltage);
    Serial.printf("  Percentage: %.1f%%\n", status.percentage);
    Serial.printf("  Current: %.2fA\n", status.current);
    Serial.printf("  Temperature: %.1f°C\n", status.temperature);
    Serial.printf("  State: %d\n", status.state);
    Serial.printf("  Runtime remaining: %d min\n", status.estimatedMinutesRemaining);
}

void BatteryManager::printBatteryInfo() {
    logBatteryData();
    
    Serial.printf("Battery Specifications:\n");
    Serial.printf("  Capacity: %dmAh\n", BATTERY_CAPACITY_MAH);
    Serial.printf("  Voltage range: %.1fV - %.1fV\n", BATTERY_VOLTAGE_MIN, BATTERY_VOLTAGE_MAX);
    Serial.printf("  Low power threshold: %.1f%%\n", lowPowerThreshold);
    Serial.printf("  Critical threshold: %.1f%%\n", criticalPowerThreshold);
    Serial.printf("  Total charge used: %.2fAh\n", totalChargeUsed);
}

// Private helper functions
float BatteryManager::readBatteryVoltage() {
    int adcValue = analogRead(BATTERY_ADC_PIN);
    float adcVoltage = (adcValue / 4095.0) * 3.3; // Convert ADC to voltage
    float batteryVoltage = adcVoltage * VOLTAGE_DIVIDER_RATIO;
    
    // Apply calibration offset
    batteryVoltage += voltageCalibrationOffset;
    
    return batteryVoltage;
}

float BatteryManager::calculateBatteryPercentage(float voltage) {
    // Li-ion battery discharge curve approximation
    if (voltage >= 4.2) return 100.0;
    if (voltage <= 3.0) return 0.0;
    
    // Linear approximation between 3.0V and 4.2V
    float percentage = ((voltage - 3.0) / 1.2) * 100.0;
    
    return constrain(percentage, 0.0, 100.0);
}

BatteryState BatteryManager::determineBatteryState(float voltage, float current) {
    if (current < 0) {
        return BATTERY_CHARGING;
    } else if (voltage >= 4.15) {
        return BATTERY_FULL;
    } else if (voltage <= 3.2) {
        return BATTERY_CRITICAL;
    } else if (voltage <= 3.5) {
        return BATTERY_LOW;
    } else {
        return BATTERY_DISCHARGING;
    }
}

void BatteryManager::updateBatteryStatus() {
    unsigned long currentTime = millis();
    
    if (currentTime - lastReadTime >= readInterval) {
        currentStatus.voltage = getVoltage();
        currentStatus.percentage = getPercentage();
        currentStatus.current = getCurrent();
        currentStatus.temperature = getTemperature();
        currentStatus.state = getState();
        currentStatus.lastUpdate = currentTime;
        currentStatus.isCharging = (currentStatus.state == BATTERY_CHARGING);
        currentStatus.estimatedMinutesRemaining = getEstimatedMinutesRemaining();
        
        updateCurrentUsage();
        
        lastReadTime = currentTime;
    }
}

void BatteryManager::applyCalibration() {
    // Calibration is applied in readBatteryVoltage()
}

float BatteryManager::readBatteryTemperature() {
    // This would require a temperature sensor
    // For now, return ambient temperature estimate
    return 25.0 + (getCurrent() * 5.0); // Simple estimation
}

void BatteryManager::enableTemperatureMonitoring() {
    temperatureMonitoring = true;
    Serial.println("Temperature monitoring enabled");
}

float BatteryManager::calculatePowerConsumption() {
    return getPowerConsumption();
}

int BatteryManager::estimateRuntimeRemaining() {
    return getEstimatedMinutesRemaining();
}

bool BatteryManager::checkVoltageSafety() {
    return !isOvercharged() && !isUndercharged();
}

bool BatteryManager::checkTemperatureSafety() {
    return !isOverheated();
}

bool BatteryManager::checkCurrentSafety() {
    float current = getCurrent();
    return current < 3.0; // 3A maximum current
}

// StatusData helper function
String StatusData::toJSON() {
    return String("{\"batteryVoltage\":") + String(batteryVoltage, 2) +
           ",\"batteryPercentage\":" + String(batteryPercentage, 1) +
           ",\"currentAngle\":" + String(currentAngle, 2) +
           ",\"targetAngle\":" + String(targetAngle, 2) +
           ",\"isStable\":" + String(isStable ? "true" : "false") +
           ",\"currentMode\":" + String(currentMode) +
           ",\"motorSpeedLeft\":" + String(motorSpeedLeft, 2) +
           ",\"motorSpeedRight\":" + String(motorSpeedRight, 2) +
           ",\"timestamp\":" + String(timestamp) + "}";
}
