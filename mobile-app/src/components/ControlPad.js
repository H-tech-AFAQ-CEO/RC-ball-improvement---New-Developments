/**
 * ZippyChase Control Pad Component
 * Virtual joystick and controls for robot movement
 */

import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, PanResponder, Animated, TouchableOpacity, Text } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import * as Haptics from 'react-native-haptic-feedback';

const ControlPad = ({ onCommand, disabled = false, safetyLimits = {} }) => {
  const [joystickPosition, setJoystickPosition] = useState({ x: 0, y: 0 });
  const [isPressed, setIsPressed] = useState(false);
  const joystickAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const lastCommandTime = useRef(0);
  const commandInterval = useRef(null);

  const maxSpeed = safetyLimits.maxSpeed || 2.0;
  const joystickRadius = 60;
  const deadZone = 10;

  useEffect(() => {
    return () => {
      if (commandInterval.current) {
        clearInterval(commandInterval.current);
      }
    };
  }, []);

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => !disabled,
    onMoveShouldSetPanResponder: () => !disabled,
    onPanResponderGrant: (evt, gestureState) => {
      setIsPressed(true);
      Haptics.trigger('impactLight');
      
      // Start sending commands continuously
      commandInterval.current = setInterval(() => {
        sendJoystickCommand(gestureState);
      }, 100);
    },
    onPanResponderMove: (evt, gestureState) => {
      const { dx, dy } = gestureState;
      
      // Calculate distance from center
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      // Limit to joystick radius
      const limitedDistance = Math.min(distance, joystickRadius);
      const angle = Math.atan2(dy, dx);
      
      const limitedX = Math.cos(angle) * limitedDistance;
      const limitedY = Math.sin(angle) * limitedDistance;
      
      // Update joystick position
      joystickAnim.setValue({ x: limitedX, y: limitedY });
      setJoystickPosition({ x: limitedX, y: limitedY });
    },
    onPanResponderRelease: (evt, gestureState) => {
      setIsPressed(false);
      Haptics.trigger('impactLight');
      
      // Reset joystick position
      Animated.spring(joystickAnim, {
        toValue: { x: 0, y: 0 },
        useNativeDriver: true,
      }).start();
      
      setJoystickPosition({ x: 0, y: 0 });
      
      // Stop continuous commands and send stop command
      if (commandInterval.current) {
        clearInterval(commandInterval.current);
        commandInterval.current = null;
      }
      
      sendStopCommand();
    },
    onPanResponderTerminate: () => {
      setIsPressed(false);
      
      // Reset joystick position
      Animated.spring(joystickAnim, {
        toValue: { x: 0, y: 0 },
        useNativeDriver: true,
      }).start();
      
      setJoystickPosition({ x: 0, y: 0 });
      
      if (commandInterval.current) {
        clearInterval(commandInterval.current);
        commandInterval.current = null;
      }
      
      sendStopCommand();
    },
  });

  const sendJoystickCommand = (gestureState) => {
    const { dx, dy } = gestureState;
    
    // Calculate normalized values (-1 to 1)
    let forwardSpeed = -dy / joystickRadius; // Negative because y increases downward
    let turnSpeed = dx / joystickRadius;
    
    // Apply dead zone
    if (Math.abs(forwardSpeed) < deadZone / joystickRadius) {
      forwardSpeed = 0;
    }
    if (Math.abs(turnSpeed) < deadZone / joystickRadius) {
      turnSpeed = 0;
    }
    
    // Apply speed limits
    forwardSpeed = Math.max(-maxSpeed, Math.min(maxSpeed, forwardSpeed * maxSpeed));
    turnSpeed = Math.max(-maxSpeed, Math.min(maxSpeed, turnSpeed * maxSpeed));
    
    // Send command
    if (onCommand && (Math.abs(forwardSpeed) > 0.01 || Math.abs(turnSpeed) > 0.01)) {
      onCommand({
        type: 'MOVE',
        forwardSpeed,
        turnSpeed,
        mode: 0, // Manual mode
      });
    }
  };

  const sendStopCommand = () => {
    if (onCommand) {
      onCommand({
        type: 'STOP',
      });
    }
  };

  const sendEmergencyStop = () => {
    Haptics.trigger('notificationError');
    if (onCommand) {
      onCommand({
        type: 'EMERGENCY_STOP',
      });
    }
  };

  const QuickButton = ({ icon, onPress, color = '#2196F3', disabled = false }) => (
    <TouchableOpacity
      style={[
        styles.quickButton,
        { backgroundColor: disabled ? '#ccc' : color },
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Icon name={icon} size={24} color="white" />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.joystickContainer}>
        <View style={styles.joystickBase}>
          <Animated.View
            style={[
              styles.joystickKnob,
              {
                transform: joystickAnim.getTranslateTransform(),
                backgroundColor: isPressed ? '#ff6b6b' : '#4CAF50',
              },
            ]}
            {...panResponder.panHandlers}
          />
        </View>
        
        {/* Direction indicators */}
        <View style={styles.directionIndicator}>
          <Icon name="arrow_upward" size={20} color="#666" />
        </View>
        <View style={[styles.directionIndicator, styles.bottom]}>
          <Icon name="arrow_downward" size={20} color="#666" />
        </View>
        <View style={[styles.directionIndicator, styles.left]}>
          <Icon name="arrow_back" size={20} color="#666" />
        </View>
        <View style={[styles.directionIndicator, styles.right]}>
          <Icon name="arrow_forward" size={20} color="#666" />
        </View>
      </View>

      {/* Quick control buttons */}
      <View style={styles.quickControls}>
        <View style={styles.quickControlsRow}>
          <QuickButton
            icon="play-arrow"
            onPress={() => onCommand && onCommand({ type: 'MOVE', forwardSpeed: 0.5, turnSpeed: 0 })}
            disabled={disabled}
          />
          <QuickButton
            icon="stop"
            onPress={sendStopCommand}
            color="#f44336"
            disabled={disabled}
          />
          <QuickButton
            icon="refresh"
            onPress={() => onCommand && onCommand({ type: 'MOVE', forwardSpeed: -0.5, turnSpeed: 0 })}
            disabled={disabled}
          />
        </View>
        
        <View style={styles.quickControlsRow}>
          <QuickButton
            icon="rotate-left"
            onPress={() => onCommand && onCommand({ type: 'MOVE', forwardSpeed: 0, turnSpeed: -0.5 })}
            disabled={disabled}
          />
          <QuickButton
            icon="rotate-right"
            onPress={() => onCommand && onCommand({ type: 'MOVE', forwardSpeed: 0, turnSpeed: 0.5 })}
            disabled={disabled}
          />
          <QuickButton
            icon="warning"
            onPress={sendEmergencyStop}
            color="#ff9800"
            disabled={disabled}
          />
        </View>
      </View>

      {/* Speed indicator */}
      <View style={styles.speedIndicator}>
        <Text style={styles.speedText}>
          Speed: {Math.round(Math.sqrt(joystickPosition.x ** 2 + joystickPosition.y ** 2) / joystickRadius * 100)}%
        </Text>
        <Text style={styles.limitText}>
          Max: {maxSpeed.toFixed(1)} m/s
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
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
  joystickContainer: {
    position: 'relative',
    width: 200,
    height: 200,
    marginBottom: 20,
  },
  joystickBase: {
    position: 'absolute',
    top: 40,
    left: 40,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#e0e0e0',
    borderWidth: 2,
    borderColor: '#ccc',
  },
  joystickKnob: {
    position: 'absolute',
    top: 40,
    left: 40,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4CAF50',
    borderWidth: 2,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  directionIndicator: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottom: {
    bottom: 0,
    left: 90,
  },
  left: {
    left: 0,
    top: 90,
  },
  right: {
    right: 0,
    top: 90,
  },
  quickControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  quickControlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 10,
  },
  quickButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  speedIndicator: {
    alignItems: 'center',
    marginTop: 10,
  },
  speedText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  limitText: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
});

export default ControlPad;
