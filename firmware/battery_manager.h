/**
 * Battery Manager Header File
 * ESP-ROLL Battery Monitoring and Management
 */

#ifndef BATTERY_MANAGER_H
#define BATTERY_MANAGER_H

#include <Arduino.h>

// Battery specifications for 3.7V LiPo
#define BATTERY_VOLTAGE_MIN 3.0   // Minimum safe voltage
#define BATTERY_VOLTAGE_MAX 4.2   // Fully charged voltage
#define BATTERY_VOLTAGE_NOMINAL 3.7 // Nominal voltage
#define BATTERY_CAPACITY_MAH 450   // Battery capacity in mAh

// ADC pin for battery monitoring
#define BATTERY_ADC_PIN A0
#define VOLTAGE_DIVIDER_RATIO 2.0  // Voltage divider for ADC

// Battery states
enum BatteryState {
    BATTERY_CHARGING,
    BATTERY_DISCHARGING,
    BATTERY_FULL,
    BATTERY_LOW,
    BATTERY_CRITICAL,
    BATTERY_ERROR
};

// Battery status structure
struct BatteryStatus {
    float voltage;
    float percentage;
    float current;
    float temperature;
    BatteryState state;
    unsigned long lastUpdate;
    int estimatedMinutesRemaining;
    bool isCharging;
    
    // Helper functions
    bool isLow() const { return percentage < 20.0; }
    bool isCritical() const { return percentage < 10.0; }
    float getLevel() const { return percentage; }
};

class BatteryManager {
private:
    BatteryStatus currentStatus;
    float voltageCalibrationOffset;
    unsigned long lastReadTime;
    unsigned long readInterval;
    
    // Power management
    bool powerSavingEnabled;
    float lowPowerThreshold;
    float criticalPowerThreshold;
    
    // Current monitoring
    float currentOffset;
    unsigned long lastCurrentTime;
    float totalChargeUsed;
    
    // Temperature monitoring
    float temperatureThreshold;
    bool temperatureMonitoring;
    
public:
    BatteryManager();
    
    // Initialization
    void initialize();
    void calibrate();
    void reset();
    
    // Monitoring functions
    BatteryStatus getStatus();
    float getVoltage();
    float getPercentage();
    float getCurrent();
    float getTemperature();
    BatteryState getState();
    
    // Power management
    void enablePowerSaving(bool enable);
    void setLowPowerThreshold(float percentage);
    void setCriticalPowerThreshold(float percentage);
    bool shouldEnterLowPowerMode();
    bool shouldShutdown();
    
    // Current monitoring
    void updateCurrentUsage();
    float getPowerConsumption();
    int getEstimatedRuntime();
    int getEstimatedMinutesRemaining();
    
    // Safety functions
    bool isSafe();
    bool isOverheated();
    bool isOvercharged();
    bool isUndercharged();
    void performSafetyCheck();
    
    // Advanced features
    void simulateLoad(float current, int durationMs);
    void logBatteryData();
    void printBatteryInfo();
    
private:
    // Internal helper functions
    float readBatteryVoltage();
    float calculateBatteryPercentage(float voltage);
    BatteryState determineBatteryState(float voltage, float current);
    void updateBatteryStatus();
    void applyCalibration();
    
    // Temperature monitoring
    float readBatteryTemperature();
    void enableTemperatureMonitoring();
    
    // Power calculations
    float calculatePowerConsumption();
    int estimateRuntimeRemaining();
    
    // Safety checks
    bool checkVoltageSafety();
    bool checkTemperatureSafety();
    bool checkCurrentSafety();
};

#endif // BATTERY_MANAGER_H
