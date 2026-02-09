"""
ZippyChase AI Model Evaluation Script
Comprehensive evaluation and analysis of trained behavior models
"""

import os
import json
import numpy as np
import pandas as pd
import tensorflow as tf
from sklearn.metrics import (
    classification_report, confusion_matrix, roc_auc_score,
    precision_recall_curve, average_precision_score
)
from sklearn.model_selection import cross_val_score
import matplotlib.pyplot as plt
import seaborn as sns
import joblib
from typing import Dict, List, Tuple, Optional
import argparse
import logging
from datetime import datetime
import time

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class ModelEvaluator:
    """Comprehensive model evaluation for ZippyChase AI models"""
    
    def __init__(self, model_path: str, data_path: str = None):
        self.model_path = model_path
        self.data_path = data_path
        self.model = None
        self.scaler = None
        self.label_encoder = None
        self.metadata = None
        self.evaluation_results = {}
        
        # Load model and preprocessing objects
        self.load_model()
        
        # Create output directory
        self.output_dir = f"evaluation_results_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        os.makedirs(self.output_dir, exist_ok=True)
    
    def load_model(self):
        """Load trained model and preprocessing objects"""
        try:
            # Load TensorFlow Lite model
            if self.model_path.endswith('.tflite'):
                self.interpreter = tf.lite.Interpreter(model_path=self.model_path)
                self.interpreter.allocate_tensors()
                self.input_details = self.interpreter.get_input_details()
                self.output_details = self.interpreter.get_output_details()
                logger.info("Loaded TensorFlow Lite model")
            else:
                # Load Keras model
                self.model = tf.keras.models.load_model(self.model_path)
                logger.info("Loaded Keras model")
            
            # Load preprocessing objects
            base_path = os.path.splitext(self.model_path)[0]
            self.scaler = joblib.load(f"{base_path}_scaler.pkl")
            self.label_encoder = joblib.load(f"{base_path}_encoder.pkl")
            
            # Load metadata
            metadata_path = f"{base_path}_metadata.json"
            if os.path.exists(metadata_path):
                with open(metadata_path, 'r') as f:
                    self.metadata = json.load(f)
                logger.info("Loaded model metadata")
            
        except Exception as e:
            logger.error(f"Error loading model: {e}")
            raise
    
    def load_test_data(self) -> Tuple[np.ndarray, np.ndarray]:
        """Load test data for evaluation"""
        if self.data_path:
            if self.data_path.endswith('.csv'):
                df = pd.read_csv(self.data_path)
            elif self.data_path.endswith('.json'):
                df = pd.read_json(self.data_path)
            else:
                raise ValueError("Unsupported data format")
        else:
            # Generate synthetic test data
            df = self.generate_synthetic_test_data(1000)
        
        # Preprocess data
        X = self.extract_features(df)
        y = self.extract_labels(df)
        
        # Apply preprocessing
        X_scaled = self.scaler.transform(X)
        y_encoded = self.label_encoder.transform(y)
        y_categorical = tf.keras.utils.to_categorical(y_encoded, num_classes=len(self.label_encoder.classes_))
        
        return X_scaled, y_categorical
    
    def generate_synthetic_test_data(self, num_samples: int) -> pd.DataFrame:
        """Generate synthetic test data"""
        logger.info(f"Generating {num_samples} synthetic test samples")
        
        np.random.seed(42)
        behaviors = self.label_encoder.classes_.tolist()
        
        data = []
        for i in range(num_samples):
            behavior = np.random.choice(behaviors)
            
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
                'behavior_type': behavior
            }
            
            # Add behavior-specific correlations
            if behavior == 'play':
                sample['velocity'] = np.random.exponential(1.0)
                sample['pet_activity'] = np.random.uniform(0.7, 1.0)
            elif behavior == 'rest':
                sample['velocity'] = np.random.exponential(0.1)
                sample['energy_state'] = np.random.uniform(0.1, 0.5)
            
            data.append(sample)
        
        return pd.DataFrame(data)
    
    def extract_features(self, df: pd.DataFrame) -> np.ndarray:
        """Extract features from dataframe"""
        features = []
        target_size = (10,)  # Default target size
        
        if self.metadata and 'input_shape' in self.metadata:
            target_size = tuple(self.metadata['input_shape'])
        
        for _, row in df.iterrows():
            feature_vector = []
            
            # Sensor features
            if 'angleX' in row:
                feature_vector.extend([
                    row.get('angleX', 0) / 45.0,
                    row.get('angleY', 0) / 45.0,
                    row.get('angleZ', 0) / 180.0,
                ])
            
            if 'velocity' in row:
                feature_vector.append(row.get('velocity', 0) / 2.0)
            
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
            if len(feature_vector) < target_size[0]:
                feature_vector.extend([0.0] * (target_size[0] - len(feature_vector)))
            else:
                feature_vector = feature_vector[:target_size[0]]
            
            features.append(feature_vector)
        
        return np.array(features)
    
    def extract_labels(self, df: pd.DataFrame) -> np.ndarray:
        """Extract labels from dataframe"""
        if 'behavior_type' in df.columns:
            return df['behavior_type'].values
        elif 'action' in df.columns:
            return df['action'].values
        else:
            raise ValueError("No label column found in data")
    
    def predict(self, X: np.ndarray) -> np.ndarray:
        """Make predictions using the loaded model"""
        if hasattr(self, 'interpreter'):
            # TensorFlow Lite inference
            predictions = []
            for sample in X:
                input_data = np.array([sample], dtype=np.float32)
                self.interpreter.set_tensor(self.input_details[0]['index'], input_data)
                self.interpreter.invoke()
                output_data = self.interpreter.get_tensor(self.output_details[0]['index'])
                predictions.append(output_data[0])
            return np.array(predictions)
        else:
            # Keras model inference
            return self.model.predict(X)
    
    def evaluate_basic_metrics(self, X: np.ndarray, y: np.ndarray) -> Dict:
        """Evaluate basic classification metrics"""
        logger.info("Evaluating basic metrics...")
        
        # Make predictions
        y_pred_proba = self.predict(X)
        y_pred = np.argmax(y_pred_proba, axis=1)
        y_true = np.argmax(y, axis=1)
        
        # Classification report
        report = classification_report(
            y_true, y_pred,
            target_names=self.label_encoder.classes_,
            output_dict=True
        )
        
        # Confusion matrix
        cm = confusion_matrix(y_true, y_pred)
        
        # Overall metrics
        accuracy = np.mean(y_pred == y_true)
        macro_precision = report['macro avg']['precision']
        macro_recall = report['macro avg']['recall']
        macro_f1 = report['macro avg']['f1-score']
        weighted_precision = report['weighted avg']['precision']
        weighted_recall = report['weighted avg']['recall']
        weighted_f1 = report['weighted avg']['f1-score']
        
        results = {
            'accuracy': accuracy,
            'macro_precision': macro_precision,
            'macro_recall': macro_recall,
            'macro_f1': macro_f1,
            'weighted_precision': weighted_precision,
            'weighted_recall': weighted_recall,
            'weighted_f1': weighted_f1,
            'classification_report': report,
            'confusion_matrix': cm.tolist(),
            'per_class_metrics': {}
        }
        
        # Per-class metrics
        for i, class_name in enumerate(self.label_encoder.classes_):
            if str(i) in report:
                results['per_class_metrics'][class_name] = report[str(i)]
        
        logger.info(f"Accuracy: {accuracy:.4f}")
        logger.info(f"Macro F1: {macro_f1:.4f}")
        
        return results
    
    def evaluate_roc_auc(self, X: np.ndarray, y: np.ndarray) -> Dict:
        """Evaluate ROC AUC scores"""
        logger.info("Evaluating ROC AUC...")
        
        y_pred_proba = self.predict(X)
        y_true = np.argmax(y, axis=1)
        
        # Calculate ROC AUC for each class (one-vs-rest)
        roc_auc_scores = {}
        for i, class_name in enumerate(self.label_encoder.classes_):
            y_true_binary = (y_true == i).astype(int)
            y_score = y_pred_proba[:, i]
            
            try:
                roc_auc = roc_auc_score(y_true_binary, y_score)
                roc_auc_scores[class_name] = roc_auc
            except ValueError:
                roc_auc_scores[class_name] = 0.0
        
        # Macro and micro averages
        macro_roc_auc = np.mean(list(roc_auc_scores.values()))
        
        # Micro average (treat all instances as a single binary problem)
        y_true_binary = tf.keras.utils.to_categorical(y_true)
        micro_roc_auc = roc_auc_score(y_true_binary.ravel(), y_pred_proba.ravel(), average='micro')
        
        results = {
            'per_class_roc_auc': roc_auc_scores,
            'macro_roc_auc': macro_roc_auc,
            'micro_roc_auc': micro_roc_auc
        }
        
        logger.info(f"Macro ROC AUC: {macro_roc_auc:.4f}")
        logger.info(f"Micro ROC AUC: {micro_roc_auc:.4f}")
        
        return results
    
    def evaluate_precision_recall(self, X: np.ndarray, y: np.ndarray) -> Dict:
        """Evaluate precision-recall curves and AUC"""
        logger.info("Evaluating precision-recall...")
        
        y_pred_proba = self.predict(X)
        y_true = np.argmax(y, axis=1)
        
        pr_auc_scores = {}
        precision_curves = {}
        recall_curves = {}
        
        for i, class_name in enumerate(self.label_encoder.classes_):
            y_true_binary = (y_true == i).astype(int)
            y_score = y_pred_proba[:, i]
            
            precision, recall, _ = precision_recall_curve(y_true_binary, y_score)
            pr_auc = average_precision_score(y_true_binary, y_score)
            
            pr_auc_scores[class_name] = pr_auc
            precision_curves[class_name] = precision
            recall_curves[class_name] = recall
        
        # Macro average
        macro_pr_auc = np.mean(list(pr_auc_scores.values()))
        
        results = {
            'per_class_pr_auc': pr_auc_scores,
            'macro_pr_auc': macro_pr_auc,
            'precision_curves': precision_curves,
            'recall_curves': recall_curves
        }
        
        logger.info(f"Macro PR AUC: {macro_pr_auc:.4f}")
        
        return results
    
    def evaluate_inference_speed(self, X: np.ndarray, num_runs: int = 100) -> Dict:
        """Evaluate model inference speed"""
        logger.info("Evaluating inference speed...")
        
        # Warm up
        for _ in range(10):
            self.predict(X[:1])
        
        # Measure inference time
        times = []
        for _ in range(num_runs):
            start_time = time.time()
            self.predict(X[:1])
            end_time = time.time()
            times.append(end_time - start_time)
        
        avg_time = np.mean(times)
        std_time = np.std(times)
        min_time = np.min(times)
        max_time = np.max(times)
        
        # Calculate throughput
        throughput = 1.0 / avg_time  # predictions per second
        
        results = {
            'avg_inference_time_ms': avg_time * 1000,
            'std_inference_time_ms': std_time * 1000,
            'min_inference_time_ms': min_time * 1000,
            'max_inference_time_ms': max_time * 1000,
            'throughput_predictions_per_sec': throughput
        }
        
        logger.info(f"Avg inference time: {avg_time*1000:.2f} ms")
        logger.info(f"Throughput: {throughput:.2f} predictions/sec")
        
        return results
    
    def evaluate_model_size(self) -> Dict:
        """Evaluate model size and complexity"""
        logger.info("Evaluating model size...")
        
        # Get file sizes
        model_size_bytes = os.path.getsize(self.model_path)
        model_size_mb = model_size_bytes / (1024 * 1024)
        
        # Count parameters (for Keras models)
        total_params = 0
        trainable_params = 0
        
        if self.model:
            total_params = self.model.count_params()
            trainable_params = sum([tf.keras.backend.count_params(w) for w in self.model.trainable_weights])
        
        results = {
            'model_size_bytes': model_size_bytes,
            'model_size_mb': model_size_mb,
            'total_parameters': total_params,
            'trainable_parameters': trainable_params,
            'model_format': 'tflite' if self.model_path.endswith('.tflite') else 'keras'
        }
        
        logger.info(f"Model size: {model_size_mb:.2f} MB")
        if total_params > 0:
            logger.info(f"Total parameters: {total_params:,}")
        
        return results
    
    def evaluate_robustness(self, X: np.ndarray, y: np.ndarray) -> Dict:
        """Evaluate model robustness to noise and perturbations"""
        logger.info("Evaluating model robustness...")
        
        # Original predictions
        y_pred_original = self.predict(X)
        y_true = np.argmax(y, axis=1)
        original_accuracy = np.mean(np.argmax(y_pred_original, axis=1) == y_true)
        
        # Test with Gaussian noise
        noise_levels = [0.01, 0.05, 0.1, 0.2]
        noise_results = {}
        
        for noise_level in noise_levels:
            X_noisy = X + np.random.normal(0, noise_level, X.shape)
            y_pred_noisy = self.predict(X_noisy)
            noisy_accuracy = np.mean(np.argmax(y_pred_noisy, axis=1) == y_true)
            
            noise_results[f'noise_{noise_level}'] = {
                'accuracy': noisy_accuracy,
                'accuracy_drop': original_accuracy - noisy_accuracy
            }
        
        # Test with missing features
        missing_feature_results = {}
        for feature_idx in range(min(5, X.shape[1])):  # Test first 5 features
            X_missing = X.copy()
            X_missing[:, feature_idx] = 0  # Set feature to zero
            
            y_pred_missing = self.predict(X_missing)
            missing_accuracy = np.mean(np.argmax(y_pred_missing, axis=1) == y_true)
            
            missing_feature_results[f'feature_{feature_idx}'] = {
                'accuracy': missing_accuracy,
                'accuracy_drop': original_accuracy - missing_accuracy
            }
        
        results = {
            'original_accuracy': original_accuracy,
            'noise_robustness': noise_results,
            'missing_feature_robustness': missing_feature_results
        }
        
        logger.info(f"Original accuracy: {original_accuracy:.4f}")
        
        return results
    
    def plot_confusion_matrix(self, cm: np.ndarray, title: str = "Confusion Matrix"):
        """Plot confusion matrix"""
        plt.figure(figsize=(10, 8))
        sns.heatmap(
            cm, 
            annot=True, 
            fmt='d', 
            cmap='Blues',
            xticklabels=self.label_encoder.classes_,
            yticklabels=self.label_encoder.classes_
        )
        plt.title(title)
        plt.xlabel('Predicted')
        plt.ylabel('Actual')
        
        plot_path = os.path.join(self.output_dir, 'confusion_matrix.png')
        plt.savefig(plot_path, dpi=300, bbox_inches='tight')
        plt.close()
        
        logger.info(f"Confusion matrix saved: {plot_path}")
    
    def plot_roc_curves(self, X: np.ndarray, y: np.ndarray):
        """Plot ROC curves for each class"""
        from sklearn.metrics import roc_curve
        
        y_pred_proba = self.predict(X)
        y_true = np.argmax(y, axis=1)
        
        plt.figure(figsize=(12, 8))
        
        for i, class_name in enumerate(self.label_encoder.classes_):
            y_true_binary = (y_true == i).astype(int)
            y_score = y_pred_proba[:, i]
            
            fpr, tpr, _ = roc_curve(y_true_binary, y_score)
            roc_auc = roc_auc_score(y_true_binary, y_score)
            
            plt.plot(fpr, tpr, label=f'{class_name} (AUC = {roc_auc:.3f})')
        
        plt.plot([0, 1], [0, 1], 'k--', label='Random')
        plt.xlabel('False Positive Rate')
        plt.ylabel('True Positive Rate')
        plt.title('ROC Curves')
        plt.legend()
        plt.grid(True)
        
        plot_path = os.path.join(self.output_dir, 'roc_curves.png')
        plt.savefig(plot_path, dpi=300, bbox_inches='tight')
        plt.close()
        
        logger.info(f"ROC curves saved: {plot_path}")
    
    def plot_precision_recall_curves(self, X: np.ndarray, y: np.ndarray):
        """Plot precision-recall curves"""
        y_pred_proba = self.predict(X)
        y_true = np.argmax(y, axis=1)
        
        plt.figure(figsize=(12, 8))
        
        for i, class_name in enumerate(self.label_encoder.classes_):
            y_true_binary = (y_true == i).astype(int)
            y_score = y_pred_proba[:, i]
            
            precision, recall, _ = precision_recall_curve(y_true_binary, y_score)
            pr_auc = average_precision_score(y_true_binary, y_score)
            
            plt.plot(recall, precision, label=f'{class_name} (AUC = {pr_auc:.3f})')
        
        plt.xlabel('Recall')
        plt.ylabel('Precision')
        plt.title('Precision-Recall Curves')
        plt.legend()
        plt.grid(True)
        
        plot_path = os.path.join(self.output_dir, 'pr_curves.png')
        plt.savefig(plot_path, dpi=300, bbox_inches='tight')
        plt.close()
        
        logger.info(f"PR curves saved: {plot_path}")
    
    def generate_evaluation_report(self, X: np.ndarray, y: np.ndarray) -> str:
        """Generate comprehensive evaluation report"""
        logger.info("Generating evaluation report...")
        
        # Run all evaluations
        basic_metrics = self.evaluate_basic_metrics(X, y)
        roc_auc = self.evaluate_roc_auc(X, y)
        pr_auc = self.evaluate_precision_recall(X, y)
        inference_speed = self.evaluate_inference_speed(X)
        model_size = self.evaluate_model_size()
        robustness = self.evaluate_robustness(X, y)
        
        # Store results
        self.evaluation_results = {
            'basic_metrics': basic_metrics,
            'roc_auc': roc_auc,
            'pr_auc': pr_auc,
            'inference_speed': inference_speed,
            'model_size': model_size,
            'robustness': robustness,
            'metadata': self.metadata,
            'evaluation_timestamp': datetime.now().isoformat()
        }
        
        # Generate plots
        self.plot_confusion_matrix(np.array(basic_metrics['confusion_matrix']))
        self.plot_roc_curves(X, y)
        self.plot_precision_recall_curves(X, y)
        
        # Create text report
        report = self.create_text_report()
        
        # Save results
        results_path = os.path.join(self.output_dir, 'evaluation_results.json')
        with open(results_path, 'w') as f:
            json.dump(self.evaluation_results, f, indent=2)
        
        report_path = os.path.join(self.output_dir, 'evaluation_report.txt')
        with open(report_path, 'w') as f:
            f.write(report)
        
        logger.info(f"Evaluation complete. Results saved to {self.output_dir}")
        return report
    
    def create_text_report(self) -> str:
        """Create formatted text evaluation report"""
        results = self.evaluation_results
        
        report = f"""
ZippyChase AI Model Evaluation Report
=====================================
Generated: {results['evaluation_timestamp']}
Model: {os.path.basename(self.model_path)}

MODEL OVERVIEW
--------------
Model Format: {results['model_size']['model_format']}
Model Size: {results['model_size']['model_size_mb']:.2f} MB
Total Parameters: {results['model_size']['total_parameters']:,}
Trainable Parameters: {results['model_size']['trainable_parameters']:,}

PERFORMANCE METRICS
------------------
Accuracy: {results['basic_metrics']['accuracy']:.4f}
Macro Precision: {results['basic_metrics']['macro_precision']:.4f}
Macro Recall: {results['basic_metrics']['macro_recall']:.4f}
Macro F1-Score: {results['basic_metrics']['macro_f1']:.4f}
Weighted Precision: {results['basic_metrics']['weighted_precision']:.4f}
Weighted Recall: {results['basic_metrics']['weighted_recall']:.4f}
Weighted F1-Score: {results['basic_metrics']['weighted_f1']:.4f}

ROC AUC SCORES
--------------
Macro ROC AUC: {results['roc_auc']['macro_roc_auc']:.4f}
Micro ROC AUC: {results['roc_auc']['micro_roc_auc']:.4f}

Per-Class ROC AUC:
"""
        
        for class_name, auc_score in results['roc_auc']['per_class_roc_auc'].items():
            report += f"  {class_name}: {auc_score:.4f}\n"
        
        report += f"""
PRECISION-RECALL AUC
---------------------
Macro PR AUC: {results['pr_auc']['macro_pr_auc']:.4f}

Per-Class PR AUC:
"""
        
        for class_name, pr_score in results['pr_auc']['per_class_pr_auc'].items():
            report += f"  {class_name}: {pr_score:.4f}\n"
        
        report += f"""
INFERENCE PERFORMANCE
--------------------
Average Inference Time: {results['inference_speed']['avg_inference_time_ms']:.2f} ms
Standard Deviation: {results['inference_speed']['std_inference_time_ms']:.2f} ms
Min Inference Time: {results['inference_speed']['min_inference_time_ms']:.2f} ms
Max Inference Time: {results['inference_speed']['max_inference_time_ms']:.2f} ms
Throughput: {results['inference_speed']['throughput_predictions_per_sec']:.2f} predictions/sec

ROBUSTNESS TESTS
----------------
Original Accuracy: {results['robustness']['original_accuracy']:.4f}

Noise Robustness:
"""
        
        for noise_test, metrics in results['robustness']['noise_robustness'].items():
            report += f"  {noise_test}: {metrics['accuracy']:.4f} (drop: {metrics['accuracy_drop']:.4f})\n"
        
        report += "\nMissing Feature Robustness:\n"
        for feature_test, metrics in results['robustness']['missing_feature_robustness'].items():
            report += f"  {feature_test}: {metrics['accuracy']:.4f} (drop: {metrics['accuracy_drop']:.4f})\n"
        
        report += f"""
PER-CLASS PERFORMANCE
--------------------
"""
        
        for class_name, metrics in results['basic_metrics']['per_class_metrics'].items():
            report += f"""
{class_name}:
  Precision: {metrics['precision']:.4f}
  Recall: {metrics['recall']:.4f}
  F1-Score: {metrics['f1-score']:.4f}
  Support: {metrics['support']}
"""
        
        report += """
RECOMMENDATIONS
---------------
"""
        
        # Add recommendations based on results
        if results['basic_metrics']['accuracy'] < 0.8:
            report += "- Consider retraining with more data or different architecture\n"
        
        if results['inference_speed']['avg_inference_time_ms'] > 50:
            report += "- Model may be too slow for real-time applications\n"
        
        if results['model_size']['model_size_mb'] > 10:
            report += "- Consider model compression or quantization\n"
        
        if results['robustness']['original_accuracy'] - results['robustness']['noise_robustness']['noise_0.1']['accuracy'] > 0.1:
            report += "- Model is sensitive to noise, consider data augmentation\n"
        
        return report
    
    def compare_models(self, other_model_paths: List[str], X: np.ndarray, y: np.ndarray) -> Dict:
        """Compare this model with other models"""
        logger.info("Comparing models...")
        
        comparison_results = {
            'current_model': self.evaluation_results,
            'other_models': {}
        }
        
        for other_path in other_model_paths:
            try:
                other_evaluator = ModelEvaluator(other_path, self.data_path)
                other_results = other_evaluator.generate_evaluation_report(X, y)
                comparison_results['other_models'][os.path.basename(other_path)] = other_evaluator.evaluation_results
            except Exception as e:
                logger.error(f"Error evaluating model {other_path}: {e}")
        
        # Create comparison table
        comparison_table = self.create_comparison_table(comparison_results)
        
        # Save comparison results
        comparison_path = os.path.join(self.output_dir, 'model_comparison.json')
        with open(comparison_path, 'w') as f:
            json.dump(comparison_results, f, indent=2)
        
        comparison_table_path = os.path.join(self.output_dir, 'comparison_table.txt')
        with open(comparison_table_path, 'w') as f:
            f.write(comparison_table)
        
        logger.info(f"Model comparison saved to {self.output_dir}")
        return comparison_results
    
    def create_comparison_table(self, comparison_results: Dict) -> str:
        """Create comparison table for multiple models"""
        table = "Model Comparison Table\n"
        table += "=" * 80 + "\n"
        table += f"{'Model':<20} {'Accuracy':<10} {'F1-Score':<10} {'Inference (ms)':<15} {'Size (MB)':<10}\n"
        table += "-" * 80 + "\n"
        
        # Add current model
        current = comparison_results['current_model']
        table += f"{'Current':<20} {current['basic_metrics']['accuracy']:<10.4f} "
        table += f"{current['basic_metrics']['macro_f1']:<10.4f} "
        table += f"{current['inference_speed']['avg_inference_time_ms']:<15.2f} "
        table += f"{current['model_size']['model_size_mb']:<10.2f}\n"
        
        # Add other models
        for model_name, results in comparison_results['other_models'].items():
            table += f"{model_name:<20} {results['basic_metrics']['accuracy']:<10.4f} "
            table += f"{results['basic_metrics']['macro_f1']:<10.4f} "
            table += f"{results['inference_speed']['avg_inference_time_ms']:<15.2f} "
            table += f"{results['model_size']['model_size_mb']:<10.2f}\n"
        
        return table

def main():
    """Main evaluation function"""
    parser = argparse.ArgumentParser(description='Evaluate ZippyChase AI models')
    parser.add_argument('model_path', type=str, help='Path to trained model')
    parser.add_argument('--data', type=str, help='Path to test data')
    parser.add_argument('--compare', type=str, nargs='+', help='Other models to compare with')
    parser.add_argument('--output', type=str, help='Output directory for results')
    
    args = parser.parse_args()
    
    try:
        # Create evaluator
        evaluator = ModelEvaluator(args.model_path, args.data)
        
        # Override output directory if specified
        if args.output:
            evaluator.output_dir = args.output
            os.makedirs(evaluator.output_dir, exist_ok=True)
        
        # Load test data
        X, y = evaluator.load_test_data()
        
        # Generate evaluation report
        report = evaluator.generate_evaluation_report(X, y)
        print(report)
        
        # Compare models if specified
        if args.compare:
            evaluator.compare_models(args.compare, X, y)
        
        logger.info("Evaluation completed successfully!")
        
    except Exception as e:
        logger.error(f"Evaluation failed: {e}")
        raise

if __name__ == "__main__":
    main()
