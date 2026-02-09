/**
 * ZippyChase AI Settings Component
 * Configuration for AI behavior and autonomy
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, Slider, Switch, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import * as Haptics from 'react-native-haptic-feedback';

const AISettings = ({ onSettingsChange, initialSettings = {} }) => {
  const [settings, setSettings] = useState({
    playfulness: 0.7,
    energy: 0.5,
    responsiveness: 0.8,
    exploration: 0.6,
    socialInteraction: 0.8,
    quietMode: false,
    sleepSchedule: true,
    learningEnabled: true,
    ...initialSettings,
  });

  const [advancedMode, setAdvancedMode] = useState(false);

  const updateSetting = (key, value) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    
    if (onSettingsChange) {
      onSettingsChange({
        type: 'AI_SETTINGS',
        settings: newSettings,
      });
    }
    
    Haptics.trigger('selection');
  };

  const resetToDefaults = () => {
    const defaultSettings = {
      playfulness: 0.7,
      energy: 0.5,
      responsiveness: 0.8,
      exploration: 0.6,
      socialInteraction: 0.8,
      quietMode: false,
      sleepSchedule: true,
      learningEnabled: true,
    };
    
    setSettings(defaultSettings);
    
    if (onSettingsChange) {
      onSettingsChange({
        type: 'AI_SETTINGS',
        settings: defaultSettings,
      });
    }
    
    Haptics.trigger('notificationSuccess');
  };

  const SettingSlider = ({ 
    title, 
    value, 
    onValueChange, 
    icon, 
    min = 0, 
    max = 1, 
    description,
    color = '#2196F3' 
  }) => (
    <View style={styles.settingContainer}>
      <View style={styles.settingHeader}>
        <Icon name={icon} size={20} color={color} />
        <View style={styles.settingTitleContainer}>
          <Text style={styles.settingTitle}>{title}</Text>
          {description && (
            <Text style={styles.settingDescription}>{description}</Text>
          )}
        </View>
        <Text style={[styles.settingValue, { color }]}>
          {Math.round(value * 100)}%
        </Text>
      </View>
      <Slider
        style={styles.slider}
        minimumValue={min}
        maximumValue={max}
        value={value}
        onValueChange={onValueChange}
        minimumTrackTintColor={color}
        maximumTrackTintColor="#e0e0e0"
        thumbStyle={{ backgroundColor: color, width: 20, height: 20 }}
      />
    </View>
  );

  const SettingSwitch = ({ 
    title, 
    value, 
    onValueChange, 
    icon, 
    description,
    color = '#2196F3' 
  }) => (
    <View style={styles.settingContainer}>
      <View style={styles.settingHeader}>
        <Icon name={icon} size={20} color={color} />
        <View style={styles.settingTitleContainer}>
          <Text style={styles.settingTitle}>{title}</Text>
          {description && (
            <Text style={styles.settingDescription}>{description}</Text>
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

  const BehaviorProfile = ({ title, settings, icon, color }) => (
    <TouchableOpacity 
      style={[styles.profileContainer, { borderColor: color }]}
      onPress={() => {
        setSettings({ ...settings, ...initialSettings });
        Haptics.trigger('selection');
      }}
    >
      <Icon name={icon} size={24} color={color} />
      <Text style={[styles.profileTitle, { color }]}>{title}</Text>
      <Text style={styles.profileDescription}>
        Pre-configured behavior for {title.toLowerCase()}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>AI Settings</Text>
        <TouchableOpacity
          style={styles.advancedButton}
          onPress={() => {
            setAdvancedMode(!advancedMode);
            Haptics.trigger('selection');
          }}
        >
          <Icon 
            name={advancedMode ? 'settings' : 'settings-applications'} 
            size={20} 
            color="#2196F3" 
          />
          <Text style={styles.advancedText}>
            {advancedMode ? 'Simple' : 'Advanced'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Quick Profiles */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Profiles</Text>
        <BehaviorProfile
          title="Playful"
          settings={{ playfulness: 0.9, energy: 0.8, responsiveness: 0.9 }}
          icon="pets"
          color="#4CAF50"
        />
        <BehaviorProfile
          title="Gentle"
          settings={{ playfulness: 0.4, energy: 0.3, responsiveness: 0.6 }}
          icon="favorite"
          color="#E91E63"
        />
        <BehaviorProfile
          title="Explorer"
          settings={{ exploration: 0.9, energy: 0.7, playfulness: 0.6 }}
          icon="explore"
          color="#FF9800"
        />
      </View>

      {/* Basic Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Behavior Settings</Text>
        
        <SettingSlider
          title="Playfulness"
          value={settings.playfulness}
          onValueChange={(value) => updateSetting('playfulness', value)}
          icon="toys"
          description="How often the ball initiates play"
          color="#4CAF50"
        />

        <SettingSlider
          title="Energy Level"
          value={settings.energy}
          onValueChange={(value) => updateSetting('energy', value)}
          icon="bolt"
          description="Movement intensity and speed"
          color="#FF9800"
        />

        <SettingSlider
          title="Responsiveness"
          value={settings.responsiveness}
          onValueChange={(value) => updateSetting('responsiveness', value)}
          icon="touch-app"
          description="Reaction time to interactions"
          color="#2196F3"
        />

        {advancedMode && (
          <>
            <SettingSlider
              title="Exploration"
              value={settings.exploration}
              onValueChange={(value) => updateSetting('exploration', value)}
              icon="terrain"
              description="Tendency to explore new areas"
              color="#9C27B0"
            />

            <SettingSlider
              title="Social Interaction"
              value={settings.socialInteraction}
              onValueChange={(value) => updateSetting('socialInteraction', value)}
              icon="groups"
              description="Interest in interacting with users"
              color="#E91E63"
            />
          </>
        )}
      </View>

      {/* Mode Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Modes & Features</Text>
        
        <SettingSwitch
          title="Quiet Mode"
          value={settings.quietMode}
          onValueChange={(value) => updateSetting('quietMode', value)}
          icon="volume-off"
          description="Reduced noise and movement"
          color="#607D8B"
        />

        <SettingSwitch
          title="Sleep Schedule"
          value={settings.sleepSchedule}
          onValueChange={(value) => updateSetting('sleepSchedule', value)}
          icon="bedtime"
          description="Automatic quiet periods"
          color="#3F51B5"
        />

        {advancedMode && (
          <SettingSwitch
            title="Learning Enabled"
            value={settings.learningEnabled}
            onValueChange={(value) => updateSetting('learningEnabled', value)}
            icon="school"
            description="AI learns from interactions"
            color="#795548"
          />
        )}
      </View>

      {/* Reset Button */}
      <View style={styles.section}>
        <TouchableOpacity
          style={styles.resetButton}
          onPress={resetToDefaults}
        >
          <Icon name="refresh" size={20} color="#f44336" />
          <Text style={styles.resetText}>Reset to Defaults</Text>
        </TouchableOpacity>
      </View>

      {/* AI Status */}
      <View style={styles.statusContainer}>
        <Text style={styles.statusText}>AI Status: Active</Text>
        <Text style={styles.statusDetail}>
          Learning from {Math.round(settings.socialInteraction * 100)}% of interactions
        </Text>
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
  advancedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
  },
  advancedText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#2196F3',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  settingContainer: {
    marginBottom: 20,
  },
  settingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  settingTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  settingDescription: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  settingValue: {
    fontSize: 14,
    fontWeight: '600',
    minWidth: 40,
    textAlign: 'right',
  },
  slider: {
    height: 40,
    marginLeft: 32,
  },
  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderWidth: 2,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: '#fafafa',
  },
  profileTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
    flex: 1,
  },
  profileDescription: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    backgroundColor: '#ffebee',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#f44336',
  },
  resetText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
    color: '#f44336',
  },
  statusContainer: {
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#e8f5e8',
    borderRadius: 10,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4CAF50',
  },
  statusDetail: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
});

export default AISettings;
