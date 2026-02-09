/**
 * ZippyChase Mobile App - Main Application
 * React Native app for controlling ZippyChase robotic ball
 */

import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import BluetoothManager from './src/bluetooth/BluetoothManager';
import ControlPad from './src/components/ControlPad';
import StatusPanel from './src/components/StatusPanel';
import AISettings from './src/components/AISettings';
import SafetyPanel from './src/components/SafetyPanel';

const App = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [deviceStatus, setDeviceStatus] = useState({
    battery: 0,
    speed: 0,
    mode: 'IDLE',
    temperature: 0,
  });
  const [controlMode, setControlMode] = useState('MANUAL'); // MANUAL, AUTONOMOUS, AI
  const [safetyLimits, setSafetyLimits] = useState({
    maxSpeed: 2.0,
    childMode: false,
    petMode: true,
  });

  const bluetoothManager = new BluetoothManager();

  useEffect(() => {
    initializeApp();
    
    return () => {
      cleanupApp();
    };
  }, []);

  const initializeApp = async () => {
    try {
      await bluetoothManager.initialize();
      setupBluetoothListeners();
    } catch (error) {
      console.error('App initialization failed:', error);
      Alert.alert('Error', 'Failed to initialize Bluetooth');
    }
  };

  const setupBluetoothListeners = () => {
    bluetoothManager.onConnectionChange((connected) => {
      setIsConnected(connected);
      if (!connected) {
        setDeviceStatus({
          battery: 0,
          speed: 0,
          mode: 'IDLE',
          temperature: 0,
        });
      }
    });

    bluetoothManager.onStatusUpdate((status) => {
      setDeviceStatus(status);
    });

    bluetoothManager.onEmergencyAlert(() => {
      Alert.alert(
        'Emergency Alert',
        'ZippyChase has entered safe mode. Please check the device.',
        [{ text: 'OK', style: 'default' }]
      );
    });
  };

  const cleanupApp = async () => {
    await bluetoothManager.disconnect();
  };

  const handleConnect = async () => {
    try {
      const device = await bluetoothManager.scanAndConnect();
      if (device) {
        Alert.alert('Connected', `Successfully connected to ${device.name}`);
      }
    } catch (error) {
      Alert.alert('Connection Failed', error.message);
    }
  };

  const handleDisconnect = async () => {
    await bluetoothManager.disconnect();
  };

  const handleControlCommand = async (command) => {
    if (!isConnected) return;

    try {
      await bluetoothManager.sendCommand(command);
    } catch (error) {
      console.error('Command failed:', error);
    }
  };

  const handleModeChange = (mode) => {
    setControlMode(mode);
    handleControlCommand({
      type: 'MODE_CHANGE',
      mode: mode,
    });
  };

  const handleSafetyUpdate = (limits) => {
    setSafetyLimits(limits);
    handleControlCommand({
      type: 'SAFETY_LIMITS',
      limits: limits,
    });
  };

  const renderConnectionSection = () => (
    <View style={styles.connectionSection}>
      <Text style={styles.sectionTitle}>Connection</Text>
      <TouchableOpacity
        style={[
          styles.connectButton,
          isConnected ? styles.connectedButton : styles.disconnectedButton,
        ]}
        onPress={isConnected ? handleDisconnect : handleConnect}>
        <Text style={styles.connectButtonText}>
          {isConnected ? 'Disconnect' : 'Connect'}
        </Text>
      </TouchableOpacity>
      <Text style={styles.connectionStatus}>
        Status: {isConnected ? 'Connected' : 'Disconnected'}
      </Text>
    </View>
  );

  const renderModeSection = () => (
    <View style={styles.modeSection}>
      <Text style={styles.sectionTitle}>Control Mode</Text>
      <View style={styles.modeButtons}>
        {['MANUAL', 'AUTONOMOUS', 'AI'].map((mode) => (
          <TouchableOpacity
            key={mode}
            style={[
              styles.modeButton,
              controlMode === mode && styles.activeModeButton,
            ]}
            onPress={() => handleModeChange(mode)}>
            <Text
              style={[
                styles.modeButtonText,
                controlMode === mode && styles.activeModeButtonText,
              ]}>
              {mode}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <Text style={styles.appTitle}>ZippyChase Control</Text>
        
        {renderConnectionSection()}
        {renderModeSection()}
        
        <StatusPanel status={deviceStatus} isConnected={isConnected} />
        
        {isConnected && (
          <>
            <ControlPad
              onCommand={handleControlCommand}
              disabled={controlMode !== 'MANUAL'}
              safetyLimits={safetyLimits}
            />
            
            {controlMode === 'AI' && (
              <AISettings
                onSettingsChange={handleControlCommand}
                initialSettings={{
                  playfulness: 0.7,
                  energy: 0.5,
                  responsiveness: 0.8,
                }}
              />
            )}
            
            <SafetyPanel
              limits={safetyLimits}
              onLimitsChange={handleSafetyUpdate}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
    padding: 20,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
    color: '#333',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
    color: '#333',
  },
  connectionSection: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  connectButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  connectedButton: {
    backgroundColor: '#4CAF50',
  },
  disconnectedButton: {
    backgroundColor: '#2196F3',
  },
  connectButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  connectionStatus: {
    textAlign: 'center',
    color: '#666',
  },
  modeSection: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  modeButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modeButton: {
    flex: 1,
    padding: 12,
    marginHorizontal: 5,
    borderRadius: 8,
    backgroundColor: '#e0e0e0',
    alignItems: 'center',
  },
  activeModeButton: {
    backgroundColor: '#2196F3',
  },
  modeButtonText: {
    color: '#333',
    fontSize: 12,
    fontWeight: '600',
  },
  activeModeButtonText: {
    color: 'white',
  },
});

export default App;
