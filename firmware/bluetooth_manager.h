/**
 * Bluetooth Manager Header File
 * ESP-ROLL Bluetooth Communication
 */

#ifndef BLUETOOTH_MANAGER_H
#define BLUETOOTH_MANAGER_H

#include <Arduino.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

// Bluetooth service and characteristic UUIDs
#define SERVICE_UUID           "12345678-1234-1234-1234-123456789abc"
#define CHARACTERISTIC_UUID_RX "12345678-1234-1234-1234-123456789abd"
#define CHARACTERISTIC_UUID_TX "12345678-1234-1234-1234-123456789abe"
#define CHARACTERISTIC_UUID_STATUS "12345678-1234-1234-1234-123456789abf"

// Command types
enum CommandType {
    CMD_MOVE = 0,
    CMD_STOP = 1,
    CMD_MODE = 2,
    CMD_CALIBRATE = 3,
    CMD_EMERGENCY_STOP = 4,
    CMD_GET_STATUS = 5,
    CMD_SET_PID = 6,
    CMD_BATTERY_INFO = 7
};

// Message structure for Bluetooth communication
struct BluetoothMessage {
    CommandType type;
    float value1;
    float value2;
    float value3;
    int intValue;
    bool isValid;
    
    BluetoothMessage() : type(CMD_STOP), value1(0), value2(0), value3(0), intValue(0), isValid(false) {}
};

// Remote command structure (from phone)
struct RemoteCommand {
    float forwardSpeed;
    float turnSpeed;
    int mode;
    bool emergencyStop;
    bool isValid;
    
    RemoteCommand() : forwardSpeed(0), turnSpeed(0), mode(0), emergencyStop(false), isValid(false) {}
    
    int getMode() const { return mode; }
};

// Status data structure (to phone)
struct StatusData {
    float batteryVoltage;
    float batteryPercentage;
    float currentAngle;
    float targetAngle;
    bool isStable;
    int currentMode;
    float motorSpeedLeft;
    float motorSpeedRight;
    unsigned long timestamp;
    
    String toJSON();
};

class BluetoothManager : public BLEServerCallbacks {
private:
    BLEServer* pServer;
    BLECharacteristic* pTxCharacteristic;
    BLECharacteristic* pRxCharacteristic;
    BLECharacteristic* pStatusCharacteristic;
    
    bool deviceConnected;
    bool oldDeviceConnected;
    unsigned long lastConnectionTime;
    
    // Message handling
    BluetoothMessage lastReceivedMessage;
    RemoteCommand lastCommand;
    StatusData currentStatus;
    
    // Communication settings
    unsigned long statusUpdateInterval;
    unsigned long lastStatusUpdate;
    bool statusUpdatesEnabled;
    
    // Device info
    String deviceName;
    String firmwareVersion;
    String hardwareVersion;
    
public:
    BluetoothManager();
    
    // Initialization
    void initialize();
    void setupBluetooth();
    void startAdvertising();
    void stopAdvertising();
    
    // Connection management
    bool isConnected();
    void onConnect(BLEServer* pServer);
    void onDisconnect(BLEServer* pServer);
    
    // Message handling
    void processCommands();
    bool hasNewCommand();
    RemoteCommand getCommand();
    void sendCommand(const BluetoothMessage& message);
    
    // Status reporting
    void updateStatus(const StatusData& status);
    void sendStatus();
    void enableStatusUpdates(bool enable);
    void setStatusUpdateInterval(unsigned long interval);
    
    // Command processing
    void handleReceivedMessage(const String& message);
    RemoteCommand parseCommand(const BluetoothMessage& message);
    void sendResponse(const String& response);
    
    // Emergency functions
    void sendEmergencyAlert();
    void sendLowBatteryWarning();
    void sendConnectionStatus();
    
    // Configuration
    void setDeviceName(const String& name);
    void setFirmwareVersion(const String& version);
    void setHardwareVersion(const String& version);
    
    // Utility functions
    void printBluetoothInfo();
    String getConnectedDeviceAddress();
    int getRSSI();
    
private:
    // BLE callbacks
    class MyServerCallbacks : public BLEServerCallbacks {
    private:
        BluetoothManager* parent;
    public:
        MyServerCallbacks(BluetoothManager* p) : parent(p) {}
        void onConnect(BLEServer* pServer);
        void onDisconnect(BLEServer* pServer);
    };
    
    class MyCallbacks : public BLECharacteristicCallbacks {
    private:
        BluetoothManager* parent;
    public:
        MyCallbacks(BluetoothManager* p) : parent(p) {}
        void onWrite(BLECharacteristic *pCharacteristic);
    };
    
    // Internal helper functions
    void setupBLEService();
    void setupCharacteristics();
    void processMessage(const String& message);
    String createStatusJSON();
    void sendNotification(const String& message);
    
    // Message parsing
    BluetoothMessage parseMessage(const String& message);
    String messageToString(const BluetoothMessage& message);
    
    // Connection monitoring
    void monitorConnection();
    void handleConnectionChange();
};

#endif // BLUETOOTH_MANAGER_H
