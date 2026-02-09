/**
 * ZippyChase Status Panel Component
 * Displays real-time device status information
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Animated, ProgressBarAndroid } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LineChart, Grid, XAxis, YAxis } from 'react-native-svg-charts';
import Svg from 'react-native-svg';

const StatusPanel = ({ status = {}, isConnected = false }) => {
  const [batteryAnimation] = useState(new Animated.Value(0));
  const [angleHistory, setAngleHistory] = useState([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const [speedHistory, setSpeedHistory] = useState([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

  useEffect(() => {
    // Animate battery level changes
    Animated.timing(batteryAnimation, {
      toValue: status.batteryPercentage || 0,
      duration: 500,
      useNativeDriver: false,
    }).start();

    // Update history for charts
    if (status.currentAngle !== undefined) {
      setAngleHistory(prev => {
        const newHistory = [...prev.slice(1), status.currentAngle];
        return newHistory;
      });
    }

    if (status.motorSpeedLeft !== undefined && status.motorSpeedRight !== undefined) {
      const avgSpeed = Math.abs(status.motorSpeedLeft + status.motorSpeedRight) / 2;
      setSpeedHistory(prev => {
        const newHistory = [...prev.slice(1), avgSpeed];
        return newHistory;
      });
    }
  }, [status]);

  const getBatteryColor = (percentage) => {
    if (percentage > 60) return '#4CAF50';
    if (percentage > 30) return '#FF9800';
    return '#f44336';
  };

  const getBatteryIcon = (percentage) => {
    if (percentage > 80) return 'battery-full';
    if (percentage > 50) return 'battery-60';
    if (percentage > 30) return 'battery-30';
    if (percentage > 15) return 'battery-20';
    return 'battery-alert';
  };

  const getStabilityColor = (isStable) => {
    return isStable ? '#4CAF50' : '#f44336';
  };

  const getStabilityText = (isStable) => {
    return isStable ? 'Stable' : 'Unstable';
  };

  const getModeText = (mode) => {
    switch (mode) {
      case 0: return 'Manual';
      case 1: return 'Autonomous';
      case 2: return 'AI';
      default: return 'Unknown';
    }
  };

  const getModeColor = (mode) => {
    switch (mode) {
      case 0: return '#2196F3';
      case 1: return '#9C27B0';
      case 2: return '#FF9800';
      default: return '#666';
    }
  };

  const StatusCard = ({ title, children, icon, color = '#2196F3' }) => (
    <View style={styles.statusCard}>
      <View style={styles.cardHeader}>
        <Icon name={icon} size={20} color={color} />
        <Text style={[styles.cardTitle, { color }]}>{title}</Text>
      </View>
      {children}
    </View>
  );

  const BatteryBar = () => (
    <View style={styles.batteryContainer}>
      <View style={styles.batteryBar}>
        <Animated.View
          style={[
            styles.batteryFill,
            {
              width: batteryAnimation.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
                extrapolate: 'clamp',
              }),
              backgroundColor: getBatteryColor(status.batteryPercentage || 0),
            },
          ]}
        />
      </View>
      <Text style={styles.batteryText}>
        {Math.round(status.batteryPercentage || 0)}%
      </Text>
      <Icon 
        name={getBatteryIcon(status.batteryPercentage || 0)} 
        size={24} 
        color={getBatteryColor(status.batteryPercentage || 0)} 
      />
    </View>
  );

  const MotorSpeeds = () => (
    <View style={styles.motorContainer}>
      <View style={styles.motorItem}>
        <Icon name="arrow-left" size={16} color="#2196F3" />
        <Text style={styles.motorLabel}>Left</Text>
        <Text style={styles.motorValue}>
          {(status.motorSpeedLeft || 0).toFixed(1)}
        </Text>
      </View>
      <View style={styles.motorItem}>
        <Icon name="arrow-right" size={16} color="#2196F3" />
        <Text style={styles.motorLabel}>Right</Text>
        <Text style={styles.motorValue}>
          {(status.motorSpeedRight || 0).toFixed(1)}
        </Text>
      </View>
    </View>
  );

  const AngleDisplay = () => (
    <View style={styles.angleContainer}>
      <View style={styles.angleItem}>
        <Text style={styles.angleLabel}>Current</Text>
        <Text style={styles.angleValue}>
          {(status.currentAngle || 0).toFixed(1)}°
        </Text>
      </View>
      <View style={styles.angleItem}>
        <Text style={styles.angleLabel}>Target</Text>
        <Text style={styles.angleValue}>
          {(status.targetAngle || 0).toFixed(1)}°
        </Text>
      </View>
      <View style={styles.angleItem}>
        <Text style={styles.angleLabel}>Error</Text>
        <Text style={[
          styles.angleValue,
          { color: getStabilityColor(status.isStable) }
        ]}>
          {Math.abs((status.currentAngle || 0) - (status.targetAngle || 0)).toFixed(1)}°
        </Text>
      </View>
    </View>
  );

  const ConnectionStatus = () => (
    <View style={styles.connectionContainer}>
      <View style={[
        styles.connectionIndicator,
        { backgroundColor: isConnected ? '#4CAF50' : '#f44336' }
      ]} />
      <Text style={[
        styles.connectionText,
        { color: isConnected ? '#4CAF50' : '#f44336' }
      ]}>
        {isConnected ? 'Connected' : 'Disconnected'}
      </Text>
      {isConnected && (
        <Text style={styles.deviceName}>
          ZippyChase-ESP
        </Text>
      )}
    </View>
  );

  if (!isConnected) {
    return (
      <View style={styles.container}>
        <StatusCard title="Connection" icon="bluetooth-disabled" color="#f44336">
          <ConnectionStatus />
        </StatusCard>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Connection Status */}
      <StatusCard title="Connection" icon="bluetooth-connected" color="#4CAF50">
        <ConnectionStatus />
      </StatusCard>

      {/* Battery Status */}
      <StatusCard title="Battery" icon="battery-full" color={getBatteryColor(status.batteryPercentage || 0)}>
        <BatteryBar />
        <Text style={styles.voltageText}>
          {(status.batteryVoltage || 0).toFixed(2)}V
        </Text>
      </StatusCard>

      {/* Stability Status */}
      <StatusCard title="Stability" icon="balance" color={getStabilityColor(status.isStable)}>
        <View style={styles.stabilityContainer}>
          <Text style={[
            styles.stabilityText,
            { color: getStabilityColor(status.isStable) }
          ]}>
            {getStabilityText(status.isStable)}
          </Text>
          <Text style={styles.stabilityDetail}>
            Error: {Math.abs((status.currentAngle || 0) - (status.targetAngle || 0)).toFixed(1)}°
          </Text>
        </View>
      </StatusCard>

      {/* Control Mode */}
      <StatusCard title="Mode" icon="settings" color={getModeColor(status.currentMode)}>
        <Text style={[styles.modeText, { color: getModeColor(status.currentMode) }]}>
          {getModeText(status.currentMode)}
        </Text>
      </StatusCard>

      {/* Motor Speeds */}
      <StatusCard title="Motors" icon="speed" color="#2196F3">
        <MotorSpeeds />
      </StatusCard>

      {/* Angle Information */}
      <StatusCard title="Balance" icon="straighten" color="#2196F3">
        <AngleDisplay />
      </StatusCard>

      {/* Performance Charts */}
      <StatusCard title="Performance" icon="show-chart" color="#2196F3">
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Angle History</Text>
          <LineChart
            style={styles.chart}
            data={angleHistory}
            svg={{ stroke: '#2196F3', strokeWidth: 2 }}
            contentInset={{ top: 10, bottom: 10 }}
          >
            <Grid svg={{ stroke: '#e0e0e0' }} />
          </LineChart>
        </View>
      </StatusCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 10,
  },
  statusCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  batteryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  batteryBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginRight: 10,
    overflow: 'hidden',
  },
  batteryFill: {
    height: '100%',
    borderRadius: 4,
  },
  batteryText: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
    minWidth: 40,
  },
  voltageText: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  motorContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  motorItem: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  motorLabel: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
    marginRight: 8,
  },
  motorValue: {
    fontSize: 14,
    fontWeight: '600',
    minWidth: 40,
  },
  angleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  angleItem: {
    alignItems: 'center',
  },
  angleLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  angleValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  stabilityContainer: {
    alignItems: 'center',
  },
  stabilityText: {
    fontSize: 16,
    fontWeight: '600',
  },
  stabilityDetail: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  modeText: {
    fontSize: 16,
    fontWeight: '600',
  },
  connectionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  connectionIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  connectionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  deviceName: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  chartContainer: {
    marginTop: 10,
  },
  chartTitle: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  chart: {
    height: 60,
  },
});

export default StatusPanel;
