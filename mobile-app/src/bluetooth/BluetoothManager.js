/**
 * ZippyChase Bluetooth Manager
 * Handles Bluetooth LE communication with ESP-ROLL device
 */

import { BleManager } from 'react-native-ble-plx';
import { Platform, PermissionsAndroid, Alert } from 'react-native';

class BluetoothManager {
  constructor() {
    this.bleManager = new BleManager();
    this.device = null;
    this.isConnected = false;
    this.listeners = new Map();
    this.serviceUUID = '12345678-1234-1234-1234-123456789abc';
    this.characteristicUUIDs = {
      rx: '12345678-1234-1234-1234-123456789abd',
      tx: '12345678-1234-1234-1234-123456789abe',
      status: '12345678-1234-1234-1234-123456789abf',
    };
  }

  async initialize() {
    try {
      await this.requestPermissions();
      
      this.bleManager.start({ showAlert: false });
      
      // Set up state change listener
      this.bleManager.onStateChange((state) => {
        console.log('BLE State changed:', state);
        if (state === 'PoweredOn') {
          console.log('BLE is powered on and ready');
        }
      }, true);

      console.log('Bluetooth Manager initialized');
      return true;
    } catch (error) {
      console.error('Failed to initialize Bluetooth:', error);
      return false;
    }
  }

  async requestPermissions() {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      ]);

      const allGranted = Object.values(granted).every(
        permission => permission === PermissionsAndroid.RESULTS.GRANTED
      );

      if (!allGranted) {
        Alert.alert(
          'Permissions Required',
          'Bluetooth permissions are required to connect to ZippyChase devices.',
          [{ text: 'OK' }]
        );
        return false;
      }
    }
    return true;
  }

  async scanAndConnect() {
    try {
      console.log('Starting BLE scan...');
      
      // Start scanning
      this.bleManager.startScan([this.serviceUUID], true, { scanMode: 'LowLatency' });
      
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          this.bleManager.stopScan();
          reject(new Error('Scan timeout - no devices found'));
        }, 10000); // 10 second timeout

        this.bleManager.onStateChange(async (state) => {
          if (state === 'PoweredOn') {
            this.bleManager.startScan([this.serviceUUID], true);
          }
        });

        this.bleManager.startScan([this.serviceUUID], true);

        const discoverListener = this.bleManager.onDiscover((device) => {
          console.log('Discovered device:', device.name || 'Unknown', device.id);
          
          // Look for ZippyChase devices
          if (device.name && device.name.includes('ZippyChase')) {
            clearTimeout(timeout);
            this.bleManager.stopScan();
            discoverListener.remove();
            
            this.connectToDevice(device)
              .then(resolve)
              .catch(reject);
          }
        });
      });
    } catch (error) {
      console.error('Scan failed:', error);
      throw error;
    }
  }

  async connectToDevice(device) {
    try {
      console.log('Connecting to device:', device.name);
      
      // Connect to device
      await this.bleManager.connectToDevice(device.id);
      
      // Discover services
      await this.bleManager.discoverAllServicesAndCharacteristicsForDevice(device.id);
      
      // Get characteristics
      const characteristics = await this.bleManager.characteristicsForDevice(
        device.id,
        this.serviceUUID
      );

      // Store characteristic handles
      this.characteristics = {};
      characteristics.forEach(char => {
        if (char.uuid === this.characteristicUUIDs.rx) {
          this.characteristics.rx = char;
        } else if (char.uuid === this.characteristicUUIDs.tx) {
          this.characteristics.tx = char;
        } else if (char.uuid === this.characteristicUUIDs.status) {
          this.characteristics.status = char;
        }
      });

      // Set up notifications
      if (this.characteristics.tx) {
        await this.bleManager.startNotification(
          device.id,
          this.serviceUUID,
          this.characteristicUUIDs.tx
        );
      }

      if (this.characteristics.status) {
        await this.bleManager.startNotification(
          device.id,
          this.serviceUUID,
          this.characteristicUUIDs.status
        );
      }

      this.device = device;
      this.isConnected = true;
      
      console.log('Connected to ZippyChase device');
      
      // Set up notification listeners
      this.setupNotificationListeners();
      
      return device;
    } catch (error) {
      console.error('Connection failed:', error);
      throw error;
    }
  }

  setupNotificationListeners() {
    if (!this.device) return;

    // TX characteristic listener (commands)
    this.bleManager.monitorCharacteristicForDevice(
      this.device.id,
      this.serviceUUID,
      this.characteristicUUIDs.tx,
      (error, characteristic) => {
        if (error) {
          console.error('TX notification error:', error);
          return;
        }
        
        if (characteristic && characteristic.value) {
          const data = this.decodeBase64(characteristic.value);
          this.handleReceivedData(data);
        }
      }
    );

    // Status characteristic listener
    this.bleManager.monitorCharacteristicForDevice(
      this.device.id,
      this.serviceUUID,
      this.characteristicUUIDs.status,
      (error, characteristic) => {
        if (error) {
          console.error('Status notification error:', error);
          return;
        }
        
        if (characteristic && characteristic.value) {
          const data = this.decodeBase64(characteristic.value);
          this.handleStatusUpdate(data);
        }
      }
    );
  }

  async sendCommand(command) {
    if (!this.isConnected || !this.characteristics.rx) {
      throw new Error('Not connected to device');
    }

    try {
      const commandString = this.formatCommand(command);
      const encodedData = this.encodeBase64(commandString);
      
      await this.bleManager.writeCharacteristicWithResponseForDevice(
        this.device.id,
        this.serviceUUID,
        this.characteristicUUIDs.rx,
        encodedData
      );
      
      console.log('Command sent:', commandString);
    } catch (error) {
      console.error('Failed to send command:', error);
      throw error;
    }
  }

  formatCommand(command) {
    switch (command.type) {
      case 'MOVE':
        return `0:${command.forwardSpeed},${command.turnSpeed},0:${command.mode || 0}`;
      case 'STOP':
        return '1:0,0,0:0';
      case 'MODE':
        return `2:0,0,0:${command.mode}`;
      case 'EMERGENCY_STOP':
        return '4:0,0,0:0';
      case 'GET_STATUS':
        return '5:0,0,0:0';
      case 'SET_PID':
        return `6:${command.Kp},${command.Ki},${command.Kd}:0`;
      case 'BATTERY_INFO':
        return '7:0,0,0:0';
      default:
        return '1:0,0,0:0'; // Default to stop
    }
  }

  handleReceivedData(data) {
    try {
      // Parse received data and emit to listeners
      const parsedData = this.parseResponse(data);
      this.emit('dataReceived', parsedData);
    } catch (error) {
      console.error('Failed to parse received data:', error);
    }
  }

  handleStatusUpdate(data) {
    try {
      const status = this.parseStatusData(data);
      this.emit('statusUpdate', status);
    } catch (error) {
      console.error('Failed to parse status data:', error);
    }
  }

  parseResponse(data) {
    // Parse response from device
    const parts = data.split(':');
    if (parts.length >= 4) {
      return {
        type: parseInt(parts[0]),
        value1: parseFloat(parts[1]),
        value2: parseFloat(parts[2]),
        value3: parseFloat(parts[3]),
        intValue: parseInt(parts[4] || '0'),
      };
    }
    return null;
  }

  parseStatusData(data) {
    try {
      const status = JSON.parse(data);
      return {
        batteryVoltage: status.batteryVoltage || 0,
        batteryPercentage: status.batteryPercentage || 0,
        currentAngle: status.currentAngle || 0,
        targetAngle: status.targetAngle || 0,
        isStable: status.isStable || false,
        currentMode: status.currentMode || 0,
        motorSpeedLeft: status.motorSpeedLeft || 0,
        motorSpeedRight: status.motorSpeedRight || 0,
        timestamp: status.timestamp || Date.now(),
      };
    } catch (error) {
      console.error('Failed to parse status JSON:', error);
      return null;
    }
  }

  async disconnect() {
    if (this.device && this.isConnected) {
      try {
        await this.bleManager.cancelDeviceConnection(this.device.id);
        this.isConnected = false;
        this.device = null;
        console.log('Disconnected from device');
      } catch (error) {
        console.error('Disconnect error:', error);
      }
    }
  }

  // Event emitter methods
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event);
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('Event listener error:', error);
        }
      });
    }
  }

  // Utility methods
  encodeBase64(str) {
    return btoa(str);
  }

  decodeBase64(encodedStr) {
    return atob(encodedStr);
  }

  getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      deviceName: this.device ? this.device.name : null,
      deviceId: this.device ? this.device.id : null,
    };
  }

  async getDeviceList() {
    try {
      const devices = await this.bleManager.connectedDevices([this.serviceUUID]);
      return devices.map(device => ({
        id: device.id,
        name: device.name || 'Unknown Device',
        rssi: device.rssi,
      }));
    } catch (error) {
      console.error('Failed to get device list:', error);
      return [];
    }
  }

  cleanup() {
    this.disconnect();
    this.listeners.clear();
  }
}

export default BluetoothManager;
