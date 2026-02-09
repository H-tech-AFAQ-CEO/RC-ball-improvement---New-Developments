"""
ZippyChase AI Behavior Model
TensorFlow Lite model for on-device AI autonomy
"""

import tensorflow as tf
import numpy as np
from typing import Dict, List, Tuple
import json

class ZippyChaseBehaviorModel:
    """
    AI model for autonomous ZippyChase behavior
    Optimized for edge deployment with TensorFlow Lite
    """
    
    def __init__(self, model_path: str = None):
        self.model = None
        self.interpreter = None
        self.input_details = None
        self.output_details = None
        self.behavior_history = []
        self.energy_state = 1.0  # 1.0 = full energy, 0.0 = depleted
        
        if model_path:
            self.load_model(model_path)
        else:
            self.create_default_model()
    
    def create_default_model(self):
        """Create a simple behavior model for initial deployment"""
        # Simple neural network for behavior prediction
        model = tf.keras.Sequential([
            tf.keras.layers.Dense(32, activation='relu', input_shape=(10,)),
            tf.keras.layers.Dropout(0.2),
            tf.keras.layers.Dense(16, activation='relu'),
            tf.keras.layers.Dropout(0.2),
            tf.keras.layers.Dense(8, activation='relu'),
            tf.keras.layers.Dense(3, activation='tanh')  # [speed, direction, action]
        ])
        
        model.compile(
            optimizer='adam',
            loss='mse',
            metrics=['mae']
        )
        
        self.model = model
        self.convert_to_tflite()
    
    def convert_to_tflite(self):
        """Convert TensorFlow model to TensorFlow Lite for edge deployment"""
        converter = tf.lite.TFLiteConverter.from_keras_model(self.model)
        converter.optimizations = [tf.lite.Optimize.DEFAULT]
        converter.target_spec.supported_types = [tf.float16]
        
        tflite_model = converter.convert()
        
        # Save TFLite model
        with open('zippychase_behavior.tflite', 'wb') as f:
            f.write(tflite_model)
        
        # Load TFLite model for inference
        self.load_tflite_model('zippychase_behavior.tflite')
    
    def load_tflite_model(self, model_path: str):
        """Load TensorFlow Lite model for edge inference"""
        self.interpreter = tf.lite.Interpreter(model_path=model_path)
        self.interpreter.allocate_tensors()
        self.input_details = self.interpreter.get_input_details()
        self.output_details = self.interpreter.get_output_details()
    
    def predict_behavior(self, sensor_data: Dict, context: Dict) -> Dict:
        """
        Predict next behavior based on sensor data and context
        
        Args:
            sensor_data: Dictionary containing IMU, battery, and other sensor readings
            context: Dictionary containing environment context (time, user presence, etc.)
        
        Returns:
            Dictionary with behavior parameters
        """
        # Prepare input features
        features = self.prepare_input_features(sensor_data, context)
        
        # Run inference
        input_tensor = np.array([features], dtype=np.float32)
        self.interpreter.set_tensor(self.input_details[0]['index'], input_tensor)
        self.interpreter.invoke()
        
        # Get output
        output = self.interpreter.get_tensor(self.output_details[0]['index'])
        behavior_params = output[0]
        
        # Apply energy-aware scaling
        behavior_params = self.apply_energy_scaling(behavior_params)
        
        # Apply safety constraints
        behavior_params = self.apply_safety_constraints(behavior_params, sensor_data)
        
        # Convert to behavior dictionary
        behavior = {
            'speed': float(np.clip(behavior_params[0], -1.0, 1.0)),
            'direction': float(np.clip(behavior_params[1], -1.0, 1.0)),
            'action': self.decode_action(behavior_params[2]),
            'confidence': self.calculate_confidence(behavior_params),
            'energy_efficient': self.energy_state < 0.3
        }
        
        # Update behavior history
        self.behavior_history.append(behavior)
        if len(self.behavior_history) > 100:
            self.behavior_history.pop(0)
        
        return behavior
    
    def prepare_input_features(self, sensor_data: Dict, context: Dict) -> List[float]:
        """Prepare input features for the neural network"""
        features = [
            # Sensor features
            sensor_data.get('tilt_x', 0.0) / 45.0,  # Normalize tilt
            sensor_data.get('tilt_y', 0.0) / 45.0,
            sensor_data.get('velocity', 0.0) / 2.0,  # Normalize velocity (max 2 m/s)
            sensor_data.get('battery_level', 1.0),
            sensor_data.get('temperature', 25.0) / 70.0,  # Normalize temperature
            
            # Context features
            context.get('time_of_day', 0.5),  # 0-1 normalized
            context.get('user_presence', 0.0),  # 0 or 1
            context.get('pet_activity', 0.0),  # 0-1 activity level
            context.get('last_interaction_time', 0.0),  # Normalized time since last interaction
            self.energy_state  # Current energy state
        ]
        
        return features
    
    def apply_energy_scaling(self, behavior_params: np.ndarray) -> np.ndarray:
        """Apply energy-aware scaling to behavior parameters"""
        if self.energy_state < 0.3:
            # Low energy mode: reduce speed and activity
            behavior_params[0] *= 0.5  # Reduce speed
            behavior_params[2] *= 0.7  # Reduce action intensity
        
        return behavior_params
    
    def apply_safety_constraints(self, behavior_params: np.ndarray, sensor_data: Dict) -> np.ndarray:
        """Apply safety constraints based on sensor data"""
        # Speed limiting based on tilt
        tilt_magnitude = np.sqrt(sensor_data.get('tilt_x', 0)**2 + sensor_data.get('tilt_y', 0)**2)
        if tilt_magnitude > 30:
            behavior_params[0] *= 0.3  # Heavily limit speed if tilted
        
        # Temperature limiting
        temperature = sensor_data.get('temperature', 25)
        if temperature > 60:
            behavior_params[0] *= 0.5  # Reduce speed if hot
            behavior_params[2] *= 0.5  # Reduce action intensity
        
        return behavior_params
    
    def decode_action(self, action_param: float) -> str:
        """Decode action parameter into meaningful action"""
        if action_param < -0.5:
            return 'RETREAT'
        elif action_param < 0:
            return 'EXPLORE'
        elif action_param < 0.5:
            return 'INTERACT'
        else:
            return 'PLAY'
    
    def calculate_confidence(self, behavior_params: np.ndarray) -> float:
        """Calculate confidence in the behavior prediction"""
        # Simple confidence based on parameter magnitudes
        confidence = 1.0 - np.std(behavior_params) * 0.5
        return float(np.clip(confidence, 0.0, 1.0))
    
    def update_energy_state(self, battery_level: float):
        """Update internal energy state based on battery level"""
        self.energy_state = battery_level / 100.0
    
    def learn_from_interaction(self, interaction_data: Dict):
        """Learn from user interactions (for future model updates)"""
        # Store interaction data for future training
        # This would be used to periodically retrain the model
        
        learning_sample = {
            'sensor_data': interaction_data.get('sensor_data', {}),
            'context': interaction_data.get('context', {}),
            'user_feedback': interaction_data.get('user_feedback', 0),
            'timestamp': interaction_data.get('timestamp', 0)
        }
        
        # In a production system, this would be sent to the cloud for model training
        print(f"Learning sample: {learning_sample}")
    
    def get_behavior_statistics(self) -> Dict:
        """Get statistics about recent behavior patterns"""
        if not self.behavior_history:
            return {}
        
        recent_behaviors = self.behavior_history[-20:]  # Last 20 behaviors
        
        stats = {
            'average_speed': np.mean([b['speed'] for b in recent_behaviors]),
            'average_confidence': np.mean([b['confidence'] for b in recent_behaviors]),
            'action_distribution': {},
            'energy_efficient_ratio': sum([1 for b in recent_behaviors if b['energy_efficient']]) / len(recent_behaviors)
        }
        
        # Calculate action distribution
        for behavior in recent_behaviors:
            action = behavior['action']
            stats['action_distribution'][action] = stats['action_distribution'].get(action, 0) + 1
        
        return stats

# Example usage
if __name__ == "__main__":
    # Create behavior model
    model = ZippyChaseBehaviorModel()
    
    # Example sensor data
    sensor_data = {
        'tilt_x': 5.0,
        'tilt_y': 2.0,
        'velocity': 0.5,
        'battery_level': 80.0,
        'temperature': 35.0
    }
    
    # Example context
    context = {
        'time_of_day': 0.7,  # Evening
        'user_presence': 1.0,  # User present
        'pet_activity': 0.8,  # High pet activity
        'last_interaction_time': 0.1  # Recent interaction
    }
    
    # Predict behavior
    behavior = model.predict_behavior(sensor_data, context)
    print(f"Predicted behavior: {behavior}")
    
    # Get statistics
    stats = model.get_behavior_statistics()
    print(f"Behavior statistics: {stats}")
