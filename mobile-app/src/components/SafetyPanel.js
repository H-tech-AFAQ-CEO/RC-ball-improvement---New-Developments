/**
 * ZippyChase Safety Panel Component
 * Safety settings and emergency controls
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, Switch, Slider, TouchableOpacity, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import * as Haptics from 'react-native-haptic-feedback';

const SafetyPanel = ({ limits = {}, onLimitsChange }) => {
  const [safetyLimits, setSafetyLimits] = useState({
    maxSpeed: 2.0,
    childMode: false,
    petMode: true,
    emergencyStopEnabled: true,
    tiltProtection: true,
    temperatureProtection: true,
    batteryProtection: true,
    nightMode: false,
    geofenceEnabled: false,
    ...limits,
  });

  const [emergencyMode, setEmergencyMode] = useState(false);

  const updateLimit = (key, value) => {
    const newLimits = { ...safetyLimits, [key]: value };
    setSafetyLimits(newLimits);
    
    if (onLimitsChange) {
      onLimitsChange(newLimits);
    }
    
    Haptics.trigger('selection');
  };

  const triggerEmergencyStop = () => {
    setEmergencyMode(true);
    Haptics.trigger('notificationError');
    
    Alert.alert(
      'Emergency Stop Activated',
      'The robot has been stopped for safety. You can reset when ready.',
      [
        {
          text: 'Reset Emergency',
          onPress: () => {
            setEmergencyMode(false);
            Haptics.trigger('notificationSuccess');
          },
        },
        {
          text: 'Keep Stopped',
          style: 'cancel',
        },
      ]
    );
  };

  const SafetyLevel = ({ level, title, description, color, icon }) => (
    <View style={[styles.levelContainer, { borderColor: color }]}>
      <Icon name={icon} size={24} color={color} />
      <View style={styles.levelContent}>
        <Text style={[styles.levelTitle, { color }]}>{title}</Text>
        <Text style={styles.levelDescription}>{description}</Text>
      </View>
    </View>
  );

  const SafetyToggle = ({ 
    title, 
    value, 
    onValueChange, 
    icon, 
    description,
    warning = false,
    color = '#2196F3' 
  }) => (
    <View style={styles.safetyContainer}>
      <View style={styles.safetyHeader}>
        <Icon name={icon} size={20} color={warning ? '#f44336' : color} />
        <View style={styles.safetyTitleContainer}>
          <Text style={[styles.safetyTitle, warning && { color: '#f44336' }]}>
            {title}
          </Text>
          {description && (
            <Text style={styles.safetyDescription}>{description}</Text>
          )}
        </View>
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: '#e0e0e0', true: color }}
          thumbColor={value ? color : '#fff'}
        />
      </View>
    </View>
  );

  const SpeedLimitSlider = () => (
    <View style={styles.speedContainer}>
      <View style={styles.speedHeader}>
        <Icon name="speed" size={20} color="#FF9800" />
        <View style={styles.speedTitleContainer}>
          <Text style={styles.speedTitle}>Maximum Speed</Text>
          <Text style={styles.speedDescription}>
            Limit top speed for safety
          </Text>
        </View>
        <Text style={styles.speedValue}>
          {safetyLimits.maxSpeed.toFixed(1)} m/s
        </Text>
      </View>
      <Slider
        style={styles.slider}
        minimumValue={0.5}
        maximumValue={5.0}
        value={safetyLimits.maxSpeed}
        onValueChange={(value) => updateLimit('maxSpeed', value)}
        minimumTrackTintColor="#FF9800"
        maximumTrackTintColor="#e0e0e0"
        thumbStyle={{ backgroundColor: '#FF9800', width: 20, height: 20 }}
      />
      <View style={styles.speedMarkers}>
        <Text style={styles.speedMarker}>0.5</Text>
        <Text style={styles.speedMarker}>2.0</Text>
        <Text style={styles.speedMarker}>5.0</Text>
      </View>
    </View>
  );

  const EmergencyButton = () => (
    <TouchableOpacity
      style={[styles.emergencyButton, emergencyMode && styles.emergencyActive]}
      onPress={triggerEmergencyStop}
    >
      <Icon name="emergency" size={32} color="white" />
      <Text style={styles.emergencyText}>
        {emergencyMode ? 'EMERGENCY ACTIVE' : 'EMERGENCY STOP'}
      </Text>
    </TouchableOpacity>
  );

  const SafetyStatus = () => {
    const activeProtections = [
      safetyLimits.tiltProtection && 'Tilt',
      safetyLimits.temperatureProtection && 'Temperature',
      safetyLimits.batteryProtection && 'Battery',
      safetyLimits.childMode && 'Child Mode',
      safetyLimits.petMode && 'Pet Mode',
    ].filter(Boolean);

    return (
      <View style={styles.statusContainer}>
        <Text style={styles.statusTitle}>Active Protections</Text>
        <View style={styles.protectionList}>
          {activeProtections.length > 0 ? (
            activeProtections.map((protection, index) => (
              <View key={index} style={styles.protectionItem}>
                <Icon name="shield" size={16} color="#4CAF50" />
                <Text style={styles.protectionText}>{protection}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.noProtections}>No protections enabled</Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Safety Controls</Text>
        <View style={[styles.statusIndicator, emergencyMode && styles.emergencyIndicator]} />
      </View>

      {/* Emergency Stop */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Emergency Controls</Text>
        <EmergencyButton />
      </View>

      {/* Safety Levels */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Safety Profiles</Text>
        <SafetyLevel
          level="child"
          title="Child Mode"
          description="Maximum safety for young children"
          icon="child-care"
          color="#4CAF50"
        />
        <SafetyLevel
          level="pet"
          title="Pet Mode"
          description="Safe interaction with animals"
          icon="pets"
          color="#9C27B0"
        />
        <SafetyLevel
          level="normal"
          title="Normal Mode"
          description="Standard safety features"
          icon="person"
          color="#2196F3"
        />
      </View>

      {/* Speed Limit */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Speed Limits</Text>
        <SpeedLimitSlider />
      </View>

      {/* Safety Features */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Protection Features</Text>
        
        <SafetyToggle
          title="Child Mode"
          value={safetyLimits.childMode}
          onValueChange={(value) => updateLimit('childMode', value)}
          icon="child-care"
          description="Extra safety for children"
          color="#4CAF50"
        />

        <SafetyToggle
          title="Pet Mode"
          value={safetyLimits.petMode}
          onValueChange={(value) => updateLimit('petMode', value)}
          icon="pets"
          description="Safe for pet interaction"
          color="#9C27B0"
        />

        <SafetyToggle
          title="Tilt Protection"
          value={safetyLimits.tiltProtection}
          onValueChange={(value) => updateLimit('tiltProtection', value)}
          icon="screen-rotation"
          description="Stop if tilted too far"
          color="#FF9800"
        />

        <SafetyToggle
          title="Temperature Protection"
          value={safetyLimits.temperatureProtection}
          onValueChange={(value) => updateLimit('temperatureProtection', value)}
          icon="thermostat"
          description="Stop if overheating"
          color="#f44336"
          warning
        />

        <SafetyToggle
          title="Battery Protection"
          value={safetyLimits.batteryProtection}
          onValueChange={(value) => updateLimit('batteryProtection', value)}
          icon="battery-alert"
          description="Stop at low battery"
          color="#f44336"
          warning
        />

        <SafetyToggle
          title="Night Mode"
          value={safetyLimits.nightMode}
          onValueChange={(value) => updateLimit('nightMode', value)}
          icon="bedtime"
          description="Reduced activity at night"
          color="#3F51B5"
        />
      </View>

      {/* Safety Status */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Safety Status</Text>
        <SafetyStatus />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 10,
    margin: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4CAF50',
  },
  emergencyIndicator: {
    backgroundColor: '#f44336',
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  emergencyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#f44336',
    borderRadius: 10,
    marginBottom: 10,
  },
  emergencyActive: {
    backgroundColor: '#d32f2f',
  },
  emergencyText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  levelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderWidth: 2,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: '#fafafa',
  },
  levelContent: {
    flex: 1,
    marginLeft: 12,
  },
  levelTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  levelDescription: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  speedContainer: {
    marginBottom: 20,
  },
  speedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  speedTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },
  speedTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  speedDescription: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  speedValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF9800',
    minWidth: 50,
    textAlign: 'right',
  },
  slider: {
    height: 40,
    marginLeft: 32,
  },
  speedMarkers: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginLeft: 32,
    marginRight: 20,
  },
  speedMarker: {
    fontSize: 10,
    color: '#666',
  },
  safetyContainer: {
    marginBottom: 15,
  },
  safetyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  safetyTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },
  safetyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  safetyDescription: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  statusContainer: {
    padding: 15,
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  protectionList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  protectionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 8,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
  },
  protectionText: {
    fontSize: 12,
    color: '#4CAF50',
    marginLeft: 4,
    fontWeight: '600',
  },
  noProtections: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
});

export default SafetyPanel;
