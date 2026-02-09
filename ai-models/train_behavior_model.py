"""
ZippyChase AI Behavior Model Training Script
Trains TensorFlow Lite models for autonomous robot behavior
"""

import os
import json
import numpy as np
import pandas as pd
import tensorflow as tf
from tensorflow import keras
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.metrics import classification_report, confusion_matrix
import matplotlib.pyplot as plt
import seaborn as sns
from datetime import datetime
import argparse
import logging
from typing import Dict, List, Tuple, Optional

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class BehaviorModelTrainer:
    """
    Trains AI models for ZippyChase autonomous behavior
    """
    
    def __init__(self, config: Dict = None):
        self.config = config or self.get_default_config()
        self.model = None
        self.scaler = StandardScaler()
        self.label_encoder = LabelEncoder()
        self.history = None
        self.training_data = None
        self.validation_data = None
        
        # Create directories
        os.makedirs(self.config['model_dir'], exist_ok=True)
        os.makedirs(self.config['data_dir'], exist_ok=True)
        os.makedirs(self.config['plots_dir'], exist_ok=True)
        
    def get_default_config(self) -> Dict:
        """Default training configuration"""
        return {
            'model_dir': 'models',
            'data_dir': 'data',
            'plots_dir': 'plots',
            'batch_size': 32,
            'epochs': 100,
            'learning_rate': 0.001,
            'validation_split': 0.2,
            'test_split': 0.1,
            'early_stopping_patience': 10,
            'reduce_lr_patience': 5,
            'model_complexity': 'medium',  # 'simple', 'medium', 'complex'
            'target_size': (10,),  # Input feature size
            'num_classes': 8,  # Number of behavior types
            'sequence_length': 10,  # For time series models
        }
    
    def load_data(self, data_path: str) -> pd.DataFrame:
        """Load training data from CSV or JSON file"""
        try:
            if data_path.endswith('.csv'):
                df = pd.read_csv(data_path)
            elif data_path.endswith('.json'):
                df = pd.read_json(data_path)
            else:
                raise ValueError("Unsupported file format. Use CSV or JSON.")
            
            logger.info(f"Loaded {len(df)} records from {data_path}")
            return df
        except Exception as e:
            logger.error(f"Error loading data: {e}")
            raise
    
    def preprocess_data(self, df: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray]:
        """Preprocess raw data for training"""
        logger.info("Preprocessing data...")
        
        # Feature engineering
        features = self.extract_features(df)
        labels = self.extract_labels(df)
        
        # Handle missing values
        features = self.handle_missing_values(features)
        
        # Normalize features
        features_scaled = self.scaler.fit_transform(features)
        
        # Encode labels
        labels_encoded = self.label_encoder.fit_transform(labels)
        
        # Convert to categorical for classification
        labels_categorical = keras.utils.to_categorical(labels_encoded, num_classes=self.config['num_classes'])
        
        logger.info(f"Features shape: {features_scaled.shape}")
        logger.info(f"Labels shape: {labels_categorical.shape}")
        
        return features_scaled, labels_categorical
    
    def extract_features(self, df: pd.DataFrame) -> np.ndarray:
        """Extract features from raw data"""
        features = []
        
        for _, row in df.iterrows():
            feature_vector = []
            
            # Sensor features
            if 'angleX' in row:
                feature_vector.extend([
                    row.get('angleX', 0) / 45.0,  # Normalize tilt
                    row.get('angleY', 0) / 45.0,
                    row.get('angleZ', 0) / 180.0,
                ])
            
            if 'velocity' in row:
                feature_vector.append(row.get('velocity', 0) / 2.0)  # Normalize velocity
            
            # Battery features
            if 'battery_level' in row:
                feature_vector.append(row.get('battery_level', 1.0) / 100.0)
            
            if 'temperature' in row:
                feature_vector.append(row.get('temperature', 25) / 70.0)
            
            # Environment features
            if 'time_of_day' in row:
                feature_vector.append(row.get('time_of_day', 0.5))
            
            if 'user_presence' in row:
                feature_vector.append(row.get('user_presence', 0))
            
            if 'pet_activity' in row:
                feature_vector.append(row.get('pet_activity', 0))
            
            if 'last_interaction_time' in row:
                feature_vector.append(row.get('last_interaction_time', 0))
            
            # Energy state
            if 'energy_state' in row:
                feature_vector.append(row.get('energy_state', 1.0))
            
            # Pad or truncate to target size
            if len(feature_vector) < self.config['target_size'][0]:
                feature_vector.extend([0.0] * (self.config['target_size'][0] - len(feature_vector)))
            else:
                feature_vector = feature_vector[:self.config['target_size'][0]]
            
            features.append(feature_vector)
        
        return np.array(features)
    
    def extract_labels(self, df: pd.DataFrame) -> np.ndarray:
        """Extract behavior labels from data"""
        if 'behavior_type' in df.columns:
            return df['behavior_type'].values
        elif 'action' in df.columns:
            return df['action'].values
        else:
            # Generate synthetic labels for demo
            behaviors = ['idle', 'explore', 'play', 'chase', 'follow', 'avoid', 'interact', 'rest']
            return np.random.choice(behaviors, size=len(df))
    
    def handle_missing_values(self, features: np.ndarray) -> np.ndarray:
        """Handle missing values in features"""
        # Simple imputation with mean
        from sklearn.impute import SimpleImputer
        imputer = SimpleImputer(strategy='mean')
        return imputer.fit_transform(features)
    
    def create_model(self) -> keras.Model:
        """Create neural network model based on complexity setting"""
        input_shape = self.config['target_size']
        num_classes = self.config['num_classes']
        
        if self.config['model_complexity'] == 'simple':
            return self.create_simple_model(input_shape, num_classes)
        elif self.config['model_complexity'] == 'medium':
            return self.create_medium_model(input_shape, num_classes)
        else:
            return self.create_complex_model(input_shape, num_classes)
    
    def create_simple_model(self, input_shape: Tuple[int, ...], num_classes: int) -> keras.Model:
        """Create simple neural network"""
        model = keras.Sequential([
            keras.layers.Dense(32, activation='relu', input_shape=input_shape),
            keras.layers.Dropout(0.2),
            keras.layers.Dense(16, activation='relu'),
            keras.layers.Dropout(0.2),
            keras.layers.Dense(num_classes, activation='softmax')
        ])
        
        return model
    
    def create_medium_model(self, input_shape: Tuple[int, ...], num_classes: int) -> keras.Model:
        """Create medium complexity neural network"""
        model = keras.Sequential([
            keras.layers.Dense(64, activation='relu', input_shape=input_shape),
            keras.layers.BatchNormalization(),
            keras.layers.Dropout(0.3),
            keras.layers.Dense(32, activation='relu'),
            keras.layers.BatchNormalization(),
            keras.layers.Dropout(0.3),
            keras.layers.Dense(16, activation='relu'),
            keras.layers.Dropout(0.2),
            keras.layers.Dense(num_classes, activation='softmax')
        ])
        
        return model
    
    def create_complex_model(self, input_shape: Tuple[int, ...], num_classes: int) -> keras.Model:
        """Create complex neural network with attention"""
        inputs = keras.layers.Input(shape=input_shape)
        
        # Feature extraction
        x = keras.layers.Dense(128, activation='relu')(inputs)
        x = keras.layers.BatchNormalization()(x)
        x = keras.layers.Dropout(0.4)(x)
        
        # Attention mechanism
        attention = keras.layers.Dense(1, activation='tanh')(x)
        attention = keras.layers.Flatten()(attention)
        attention = keras.layers.Activation('softmax')(attention)
        attention = keras.layers.RepeatVector(128)(attention)
        attention = keras.layers.Permute([2, 1])(attention)
        
        # Apply attention
        x = keras.layers.Multiply()([x, attention])
        x = keras.layers.Lambda(lambda x: tf.reduce_sum(x, axis=1))(x)
        
        # Classification layers
        x = keras.layers.Dense(64, activation='relu')(x)
        x = keras.layers.BatchNormalization()(x)
        x = keras.layers.Dropout(0.3)(x)
        x = keras.layers.Dense(32, activation='relu')(x)
        x = keras.layers.Dropout(0.2)(x)
        outputs = keras.layers.Dense(num_classes, activation='softmax')(x)
        
        model = keras.Model(inputs=inputs, outputs=outputs)
        return model
    
    def compile_model(self, model: keras.Model) -> None:
        """Compile the model with appropriate loss and metrics"""
        optimizer = keras.optimizers.Adam(learning_rate=self.config['learning_rate'])
        
        model.compile(
            optimizer=optimizer,
            loss='categorical_crossentropy',
            metrics=['accuracy', 'precision', 'recall']
        )
        
        model.summary()
        logger.info("Model compiled successfully")
    
    def setup_callbacks(self) -> List[keras.callbacks.Callback]:
        """Setup training callbacks"""
        callbacks = [
            keras.callbacks.EarlyStopping(
                monitor='val_loss',
                patience=self.config['early_stopping_patience'],
                restore_best_weights=True,
                verbose=1
            ),
            keras.callbacks.ReduceLROnPlateau(
                monitor='val_loss',
                factor=0.5,
                patience=self.config['reduce_lr_patience'],
                min_lr=1e-7,
                verbose=1
            ),
            keras.callbacks.ModelCheckpoint(
                filepath=os.path.join(self.config['model_dir'], 'best_model.h5'),
                monitor='val_accuracy',
                save_best_only=True,
                verbose=1
            )
        ]
        
        return callbacks
    
    def train_model(self, X: np.ndarray, y: np.ndarray) -> Dict:
        """Train the behavior model"""
        logger.info("Starting model training...")
        
        # Split data
        X_train, X_temp, y_train, y_temp = train_test_split(
            X, y, 
            test_size=self.config['validation_split'] + self.config['test_split'],
            random_state=42,
            stratify=np.argmax(y, axis=1)
        )
        
        X_val, X_test, y_val, y_test = train_test_split(
            X_temp, y_temp,
            test_size=self.config['test_split'] / (self.config['validation_split'] + self.config['test_split']),
            random_state=42,
            stratify=np.argmax(y_temp, axis=1)
        )
        
        logger.info(f"Training set: {X_train.shape}")
        logger.info(f"Validation set: {X_val.shape}")
        logger.info(f"Test set: {X_test.shape}")
        
        # Create and compile model
        self.model = self.create_model()
        self.compile_model(self.model)
        
        # Setup callbacks
        callbacks = self.setup_callbacks()
        
        # Train model
        self.history = self.model.fit(
            X_train, y_train,
            batch_size=self.config['batch_size'],
            epochs=self.config['epochs'],
            validation_data=(X_val, y_val),
            callbacks=callbacks,
            verbose=1
        )
        
        # Evaluate on test set
        test_results = self.model.evaluate(X_test, y_test, verbose=0)
        
        results = {
            'test_loss': test_results[0],
            'test_accuracy': test_results[1],
            'test_precision': test_results[2],
            'test_recall': test_results[3],
            'history': self.history.history
        }
        
        logger.info(f"Test accuracy: {results['test_accuracy']:.4f}")
        
        return results
    
    def save_model(self, model_name: str = None) -> str:
        """Save trained model in multiple formats"""
        if not model_name:
            model_name = f"behavior_model_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        
        # Save Keras model
        keras_path = os.path.join(self.config['model_dir'], f"{model_name}.h5")
        self.model.save(keras_path)
        
        # Convert to TensorFlow Lite
        converter = tf.lite.TFLiteConverter.from_keras_model(self.model)
        converter.optimizations = [tf.lite.Optimize.DEFAULT]
        
        # Quantize model for edge deployment
        def representative_dataset():
            for _ in range(100):
                data = np.random.random((1,) + self.config['target_size']).astype(np.float32)
                yield [data]
        
        converter.representative_dataset = representative_dataset
        converter.target_spec.supported_ops = [tf.lite.OpsSet.TFLITE_BUILTINS_INT8]
        converter.inference_input_type = tf.int8
        converter.inference_output_type = tf.int8
        
        tflite_model = converter.convert()
        
        tflite_path = os.path.join(self.config['model_dir'], f"{model_name}.tflite")
        with open(tflite_path, 'wb') as f:
            f.write(tflite_model)
        
        # Save preprocessing objects
        import joblib
        scaler_path = os.path.join(self.config['model_dir'], f"{model_name}_scaler.pkl")
        encoder_path = os.path.join(self.config['model_dir'], f"{model_name}_encoder.pkl")
        
        joblib.dump(self.scaler, scaler_path)
        joblib.dump(self.label_encoder, encoder_path)
        
        # Save model metadata
        metadata = {
            'model_name': model_name,
            'input_shape': self.config['target_size'],
            'num_classes': self.config['num_classes'],
            'feature_names': list(self.label_encoder.classes_),
            'training_date': datetime.now().isoformat(),
            'config': self.config,
            'performance': self.history.history if self.history else {}
        }
        
        metadata_path = os.path.join(self.config['model_dir'], f"{model_name}_metadata.json")
        with open(metadata_path, 'w') as f:
            json.dump(metadata, f, indent=2)
        
        logger.info(f"Model saved as: {model_name}")
        return model_name
    
    def plot_training_history(self, model_name: str) -> None:
        """Plot training history"""
        if not self.history:
            logger.warning("No training history available")
            return
        
        plt.figure(figsize=(12, 4))
        
        # Plot training & validation accuracy
        plt.subplot(1, 2, 1)
        plt.plot(self.history.history['accuracy'], label='Training Accuracy')
        plt.plot(self.history.history['val_accuracy'], label='Validation Accuracy')
        plt.title('Model Accuracy')
        plt.xlabel('Epoch')
        plt.ylabel('Accuracy')
        plt.legend()
        plt.grid(True)
        
        # Plot training & validation loss
        plt.subplot(1, 2, 2)
        plt.plot(self.history.history['loss'], label='Training Loss')
        plt.plot(self.history.history['val_loss'], label='Validation Loss')
        plt.title('Model Loss')
        plt.xlabel('Epoch')
        plt.ylabel('Loss')
        plt.legend()
        plt.grid(True)
        
        plt.tight_layout()
        
        plot_path = os.path.join(self.config['plots_dir'], f"{model_name}_training_history.png")
        plt.savefig(plot_path, dpi=300, bbox_inches='tight')
        plt.close()
        
        logger.info(f"Training history plot saved: {plot_path}")
    
    def evaluate_model(self, X_test: np.ndarray, y_test: np.ndarray, model_name: str) -> Dict:
        """Comprehensive model evaluation"""
        logger.info("Evaluating model...")
        
        # Predictions
        y_pred_proba = self.model.predict(X_test)
        y_pred = np.argmax(y_pred_proba, axis=1)
        y_true = np.argmax(y_test, axis=1)
        
        # Classification report
        report = classification_report(
            y_true, y_pred,
            target_names=self.label_encoder.classes_,
            output_dict=True
        )
        
        # Confusion matrix
        cm = confusion_matrix(y_true, y_pred)
        
        # Plot confusion matrix
        plt.figure(figsize=(10, 8))
        sns.heatmap(
            cm, 
            annot=True, 
            fmt='d', 
            cmap='Blues',
            xticklabels=self.label_encoder.classes_,
            yticklabels=self.label_encoder.classes_
        )
        plt.title('Confusion Matrix')
        plt.xlabel('Predicted')
        plt.ylabel('Actual')
        
        cm_path = os.path.join(self.config['plots_dir'], f"{model_name}_confusion_matrix.png")
        plt.savefig(cm_path, dpi=300, bbox_inches='tight')
        plt.close()
        
        evaluation_results = {
            'classification_report': report,
            'confusion_matrix': cm.tolist(),
            'accuracy': np.mean(y_pred == y_true),
            'macro_avg_precision': report['macro avg']['precision'],
            'macro_avg_recall': report['macro avg']['recall'],
            'macro_avg_f1': report['macro avg']['f1-score']
        }
        
        logger.info(f"Model accuracy: {evaluation_results['accuracy']:.4f}")
        logger.info(f"Macro F1-score: {evaluation_results['macro_avg_f1']:.4f}")
        
        return evaluation_results
    
    def generate_synthetic_data(self, num_samples: int = 10000) -> pd.DataFrame:
        """Generate synthetic training data for demonstration"""
        logger.info(f"Generating {num_samples} synthetic samples...")
        
        np.random.seed(42)
        
        # Generate realistic sensor data
        data = []
        behaviors = ['idle', 'explore', 'play', 'chase', 'follow', 'avoid', 'interact', 'rest']
        
        for i in range(num_samples):
            sample = {
                'angleX': np.random.normal(0, 5),
                'angleY': np.random.normal(0, 5),
                'angleZ': np.random.normal(0, 10),
                'velocity': np.random.exponential(0.5),
                'battery_level': np.random.uniform(20, 100),
                'temperature': np.random.normal(35, 5),
                'time_of_day': np.random.uniform(0, 1),
                'user_presence': np.random.choice([0, 1], p=[0.3, 0.7]),
                'pet_activity': np.random.uniform(0, 1),
                'last_interaction_time': np.random.exponential(0.1),
                'energy_state': np.random.uniform(0.2, 1.0),
                'behavior_type': np.random.choice(behaviors)
            }
            
            # Add correlations between features and behavior
            if sample['behavior_type'] == 'play':
                sample['velocity'] = np.random.exponential(1.0)
                sample['pet_activity'] = np.random.uniform(0.7, 1.0)
            elif sample['behavior_type'] == 'rest':
                sample['velocity'] = np.random.exponential(0.1)
                sample['energy_state'] = np.random.uniform(0.1, 0.5)
            
            data.append(sample)
        
        return pd.DataFrame(data)

def main():
    """Main training function"""
    parser = argparse.ArgumentParser(description='Train ZippyChase behavior model')
    parser.add_argument('--data', type=str, help='Path to training data file')
    parser.add_argument('--synthetic', action='store_true', help='Use synthetic data')
    parser.add_argument('--samples', type=int, default=10000, help='Number of synthetic samples')
    parser.add_argument('--complexity', type=str, default='medium', 
                       choices=['simple', 'medium', 'complex'], help='Model complexity')
    parser.add_argument('--epochs', type=int, default=100, help='Number of training epochs')
    parser.add_argument('--batch-size', type=int, default=32, help='Batch size')
    parser.add_argument('--learning-rate', type=float, default=0.001, help='Learning rate')
    
    args = parser.parse_args()
    
    # Setup trainer
    config = {
        'model_complexity': args.complexity,
        'epochs': args.epochs,
        'batch_size': args.batch_size,
        'learning_rate': args.learning_rate,
    }
    
    trainer = BehaviorModelTrainer(config)
    
    # Load or generate data
    if args.data:
        df = trainer.load_data(args.data)
    elif args.synthetic:
        df = trainer.generate_synthetic_data(args.samples)
    else:
        logger.error("Either --data or --synthetic must be specified")
        return
    
    # Preprocess data
    X, y = trainer.preprocess_data(df)
    
    # Train model
    results = trainer.train_model(X, y)
    
    # Save model
    model_name = trainer.save_model()
    
    # Plot results
    trainer.plot_training_history(model_name)
    
    # Evaluate model
    X_train, X_temp, y_train, y_temp = train_test_split(
        X, y, test_size=0.3, random_state=42, stratify=np.argmax(y, axis=1)
    )
    X_val, X_test, y_val, y_test = train_test_split(
        X_temp, y_temp, test_size=0.5, random_state=42, stratify=np.argmax(y_temp, axis=1)
    )
    
    evaluation = trainer.evaluate_model(X_test, y_test, model_name)
    
    # Save results
    results_path = os.path.join(trainer.config['model_dir'], f"{model_name}_results.json")
    with open(results_path, 'w') as f:
        json.dump({
            'training_results': results,
            'evaluation_results': evaluation,
            'config': trainer.config
        }, f, indent=2)
    
    logger.info(f"Training completed successfully!")
    logger.info(f"Model saved as: {model_name}")
    logger.info(f"Results saved to: {results_path}")

if __name__ == "__main__":
    main()
