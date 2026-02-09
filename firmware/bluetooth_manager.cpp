/**
 * Bluetooth Manager Implementation
 * ESP-ROLL Bluetooth Communication
 */

#include "bluetooth_manager.h"
#include <Arduino.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

BluetoothManager::BluetoothManager() {
    pServer = nullptr;
    pTxCharacteristic = nullptr;
    pRxCharacteristic = nullptr;
    pStatusCharacteristic = nullptr;
    
    deviceConnected = false;
    oldDeviceConnected = false;
    lastConnectionTime = 0;
    
    lastReceivedMessage = BluetoothMessage();
    lastCommand = RemoteCommand();
    currentStatus = StatusData();
    
    statusUpdateInterval = 1000; // 1 second
    lastStatusUpdate = 0;
    statusUpdatesEnabled = true;
    
    deviceName = "ZippyChase-ESP";
    firmwareVersion = "1.0.0";
    hardwareVersion = "ESP-ROLL-v1";
}

void BluetoothManager::initialize() {
    Serial.println("Initializing Bluetooth manager...");
    
    setupBluetooth();
    
    Serial.println("Bluetooth manager initialized");
}

void BluetoothManager::setupBluetooth() {
    // Create BLE device
    BLEDevice::init(deviceName.c_str());
    
    // Create BLE server
    pServer = BLEDevice::createServer();
    pServer->setCallbacks(new MyServerCallbacks(this));
    
    // Setup BLE service and characteristics
    setupBLEService();
    
    // Start advertising
    startAdvertising();
    
    Serial.println("BLE setup complete");
}

void BluetoothManager::setupBLEService() {
    // Create BLE service
    BLEService *pService = pServer->createService(SERVICE_UUID);
    
    // Create TX characteristic (for sending data to phone)
    pTxCharacteristic = pService->createCharacteristic(
        CHARACTERISTIC_UUID_TX,
        BLECharacteristic::PROPERTY_NOTIFY
    );
    pTxCharacteristic->addDescriptor(new BLE2902());
    
    // Create RX characteristic (for receiving data from phone)
    pRxCharacteristic = pService->createCharacteristic(
        CHARACTERISTIC_UUID_RX,
        BLECharacteristic::PROPERTY_WRITE
    );
    pRxCharacteristic->setCallbacks(new MyCallbacks(this));
    
    // Create Status characteristic (for status updates)
    pStatusCharacteristic = pService->createCharacteristic(
        CHARACTERISTIC_UUID_STATUS,
        BLECharacteristic::PROPERTY_NOTIFY
    );
    pStatusCharacteristic->addDescriptor(new BLE2902());
    
    // Start the service
    pService->start();
}

void BluetoothManager::startAdvertising() {
    BLEAdvertising *pAdvertising = BLEDevice::getAdvertising();
    pAdvertising->addServiceUUID(SERVICE_UUID);
    pAdvertising->setScanResponse(false);
    pAdvertising->setMinPreferred(0x0);  // set value to 0x00 to not advertise this parameter
    pAdvertising->setMaxPreferred(0x0);  // set value to 0x00 to not advertise this parameter
    
    BLEDevice::startAdvertising();
    Serial.println("BLE advertising started");
}

void BluetoothManager::stopAdvertising() {
    BLEDevice::getAdvertising()->stop();
    Serial.println("BLE advertising stopped");
}

bool BluetoothManager::isConnected() {
    return deviceConnected;
}

void BluetoothManager::onConnect(BLEServer* pServer) {
    deviceConnected = true;
    lastConnectionTime = millis();
    Serial.println("BLE device connected");
    
    // Send connection status
    sendConnectionStatus();
}

void BluetoothManager::onDisconnect(BLEServer* pServer) {
    deviceConnected = false;
    Serial.println("BLE device disconnected");
    
    // Restart advertising
    delay(500); // Give the bluetooth stack the chance to get things ready
    pServer->startAdvertising();
}

void BluetoothManager::processCommands() {
    // Process any pending commands
    if (hasNewCommand()) {
        RemoteCommand command = getCommand();
        
        // Handle emergency stop immediately
        if (command.emergencyStop) {
            Serial.println("Emergency stop command received");
            // Emergency stop would be handled by main controller
        }
        
        // Print command info
        Serial.printf("Command: Fwd=%.2f, Turn=%.2f, Mode=%d\n", 
                     command.forwardSpeed, command.turnSpeed, command.mode);
    }
    
    // Send status updates if enabled
    if (statusUpdatesEnabled && deviceConnected) {
        unsigned long currentTime = millis();
        if (currentTime - lastStatusUpdate >= statusUpdateInterval) {
            sendStatus();
            lastStatusUpdate = currentTime;
        }
    }
    
    // Monitor connection
    monitorConnection();
}

bool BluetoothManager::hasNewCommand() {
    return lastReceivedMessage.isValid;
}

RemoteCommand BluetoothManager::getCommand() {
    RemoteCommand command = lastCommand;
    lastCommand.isValid = false;
    lastReceivedMessage.isValid = false;
    return command;
}

void BluetoothManager::sendCommand(const BluetoothMessage& message) {
    if (!deviceConnected) return;
    
    String messageStr = messageToString(message);
    pTxCharacteristic->setValue(messageStr.c_str());
    pTxCharacteristic->notify();
    
    Serial.printf("Sent command: %s\n", messageStr.c_str());
}

void BluetoothManager::updateStatus(const StatusData& status) {
    currentStatus = status;
}

void BluetoothManager::sendStatus() {
    if (!deviceConnected) return;
    
    String statusJSON = createStatusJSON();
    pStatusCharacteristic->setValue(statusJSON.c_str());
    pStatusCharacteristic->notify();
}

void BluetoothManager::enableStatusUpdates(bool enable) {
    statusUpdatesEnabled = enable;
    Serial.printf("Status updates %s\n", enable ? "enabled" : "disabled");
}

void BluetoothManager::setStatusUpdateInterval(unsigned long interval) {
    statusUpdateInterval = interval;
    Serial.printf("Status update interval set to %dms\n", interval);
}

void BluetoothManager::handleReceivedMessage(const String& message) {
    Serial.printf("Received message: %s\n", message.c_str());
    
    BluetoothMessage msg = parseMessage(message);
    lastReceivedMessage = msg;
    
    if (msg.isValid) {
        lastCommand = parseCommand(msg);
        lastCommand.isValid = true;
    }
}

RemoteCommand BluetoothManager::parseCommand(const BluetoothMessage& message) {
    RemoteCommand command;
    
    switch (message.type) {
        case CMD_MOVE:
            command.forwardSpeed = message.value1;
            command.turnSpeed = message.value2;
            command.mode = message.intValue;
            command.emergencyStop = false;
            command.isValid = true;
            break;
            
        case CMD_STOP:
            command.forwardSpeed = 0;
            command.turnSpeed = 0;
            command.emergencyStop = false;
            command.isValid = true;
            break;
            
        case CMD_MODE:
            command.forwardSpeed = 0;
            command.turnSpeed = 0;
            command.mode = message.intValue;
            command.emergencyStop = false;
            command.isValid = true;
            break;
            
        case CMD_EMERGENCY_STOP:
            command.forwardSpeed = 0;
            command.turnSpeed = 0;
            command.emergencyStop = true;
            command.isValid = true;
            break;
            
        default:
            command.isValid = false;
            break;
    }
    
    return command;
}

void BluetoothManager::sendResponse(const String& response) {
    if (!deviceConnected) return;
    
    BluetoothMessage msg;
    msg.type = CMD_GET_STATUS; // Use as response type
    msg.isValid = true;
    
    String responseStr = messageToString(msg) + ":" + response;
    pTxCharacteristic->setValue(responseStr.c_str());
    pTxCharacteristic->notify();
}

void BluetoothManager::sendEmergencyAlert() {
    if (!deviceConnected) return;
    
    String alert = "{\"type\":\"emergency\",\"timestamp\":" + String(millis()) + "}";
    pTxCharacteristic->setValue(alert.c_str());
    pTxCharacteristic->notify();
    
    Serial.println("Emergency alert sent");
}

void BluetoothManager::sendLowBatteryWarning() {
    if (!deviceConnected) return;
    
    String warning = "{\"type\":\"low_battery\",\"percentage\":" + String(currentStatus.batteryPercentage, 1) + "}";
    pTxCharacteristic->setValue(warning.c_str());
    pTxCharacteristic->notify();
    
    Serial.println("Low battery warning sent");
}

void BluetoothManager::sendConnectionStatus() {
    if (!deviceConnected) return;
    
    String status = "{\"type\":\"connection\",\"status\":\"connected\",\"timestamp\":" + String(millis()) + "}";
    pTxCharacteristic->setValue(status.c_str());
    pTxCharacteristic->notify();
}

void BluetoothManager::setDeviceName(const String& name) {
    deviceName = name;
    Serial.printf("Device name set to: %s\n", name.c_str());
}

void BluetoothManager::setFirmwareVersion(const String& version) {
    firmwareVersion = version;
    Serial.printf("Firmware version set to: %s\n", version.c_str());
}

void BluetoothManager::setHardwareVersion(const String& version) {
    hardwareVersion = version;
    Serial.printf("Hardware version set to: %s\n", version.c_str());
}

void BluetoothManager::printBluetoothInfo() {
    Serial.println("=== Bluetooth Information ===");
    Serial.printf("Device Name: %s\n", deviceName.c_str());
    Serial.printf("Firmware Version: %s\n", firmwareVersion.c_str());
    Serial.printf("Hardware Version: %s\n", hardwareVersion.c_str());
    Serial.printf("Connected: %s\n", deviceConnected ? "Yes" : "No");
    Serial.printf("Status Updates: %s\n", statusUpdatesEnabled ? "Enabled" : "Disabled");
    Serial.printf("Update Interval: %dms\n", statusUpdateInterval);
    
    if (deviceConnected) {
        Serial.printf("Connected Device: %s\n", getConnectedDeviceAddress().c_str());
        Serial.printf("RSSI: %d dBm\n", getRSSI());
    }
    
    Serial.println("============================");
}

String BluetoothManager::getConnectedDeviceAddress() {
    if (!deviceConnected) return "None";
    
    // This would require getting the connected peer address
    // For now, return placeholder
    return "Unknown";
}

int BluetoothManager::getRSSI() {
    if (!deviceConnected) return -127;
    
    // This would require getting the RSSI from the connection
    // For now, return placeholder
    return -50;
}

// Callback implementations
void BluetoothManager::MyServerCallbacks::onConnect(BLEServer* pServer) {
    parent->onConnect(pServer);
}

void BluetoothManager::MyServerCallbacks::onDisconnect(BLEServer* pServer) {
    parent->onDisconnect(pServer);
}

void BluetoothManager::MyCallbacks::onWrite(BLECharacteristic *pCharacteristic) {
    std::string rxValue = pCharacteristic->getValue();
    
    if (rxValue.length() > 0) {
        String message = String(rxValue.c_str());
        parent->handleReceivedMessage(message);
    }
}

// Private helper functions
String BluetoothManager::createStatusJSON() {
    return currentStatus.toJSON();
}

void BluetoothManager::sendNotification(const String& message) {
    if (!deviceConnected) return;
    
    pTxCharacteristic->setValue(message.c_str());
    pTxCharacteristic->notify();
}

BluetoothMessage BluetoothManager::parseMessage(const String& message) {
    BluetoothMessage msg;
    msg.isValid = false;
    
    // Parse message format: "type:value1,value2,value3:intValue"
    int firstColon = message.indexOf(':');
    if (firstColon == -1) return msg;
    
    String typeStr = message.substring(0, firstColon);
    msg.type = (CommandType)typeStr.toInt();
    
    int secondColon = message.indexOf(':', firstColon + 1);
    if (secondColon == -1) return msg;
    
    String valuesStr = message.substring(firstColon + 1, secondColon);
    int firstComma = valuesStr.indexOf(',');
    int secondComma = valuesStr.indexOf(',', firstComma + 1);
    
    if (firstComma != -1) {
        msg.value1 = valuesStr.substring(0, firstComma).toFloat();
        
        if (secondComma != -1) {
            msg.value2 = valuesStr.substring(firstComma + 1, secondComma).toFloat();
            msg.value3 = valuesStr.substring(secondComma + 1).toFloat();
        } else {
            msg.value2 = valuesStr.substring(firstComma + 1).toFloat();
            msg.value3 = 0;
        }
    }
    
    msg.intValue = message.substring(secondColon + 1).toInt();
    msg.isValid = true;
    
    return msg;
}

String BluetoothManager::messageToString(const BluetoothMessage& message) {
    return String(message.type) + ":" + 
           String(message.value1) + "," + 
           String(message.value2) + "," + 
           String(message.value3) + ":" + 
           String(message.intValue);
}

void BluetoothManager::monitorConnection() {
    // Monitor connection health
    if (deviceConnected) {
        unsigned long connectionDuration = millis() - lastConnectionTime;
        
        // Check for connection timeout (5 minutes)
        if (connectionDuration > 300000) {
            Serial.println("Connection timeout, forcing disconnect");
            pServer->disconnect(pServer->getConnId());
        }
    }
}

void BluetoothManager::handleConnectionChange() {
    // Handle connection state changes
    if (deviceConnected != oldDeviceConnected) {
        oldDeviceConnected = deviceConnected;
        
        if (deviceConnected) {
            Serial.println("Device connected");
        } else {
            Serial.println("Device disconnected");
        }
    }
}
