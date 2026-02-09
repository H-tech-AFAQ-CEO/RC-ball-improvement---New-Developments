"""
ZippyChase Data Collection Script
Collects and processes training data from ZippyChase devices
"""

import os
import json
import time
import sqlite3
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
import logging
import argparse
from dataclasses import dataclass, asdict
import threading
import queue
import requests
from paho.mqtt.client import MQTTClient
import signal
import sys

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@dataclass
class SensorReading:
    """Data structure for sensor readings"""
    timestamp: float
    device_id: str
    session_id: str
    
    # IMU data
    angle_x: float
    angle_y: float
    angle_z: float
    accel_x: float
    accel_y: float
    accel_z: float
    gyro_x: float
    gyro_y: float
    gyro_z: float
    
    # Motor data
    left_speed: float
    right_speed: float
    left_current: float
    right_current: float
    left_temp: float
    right_temp: float
    
    # Battery data
    battery_voltage: float
    battery_percentage: float
    battery_temp: float
    
    # Environment data
    temperature: float
    humidity: float
    
    # Behavior data
    behavior_type: str
    behavior_confidence: float
    user_interaction: bool
    pet_presence: bool
    
    # Control data
    target_speed: float
    target_direction: float
    control_mode: str
    
    # Performance data
    stability: float
    energy_efficiency: float

class DataCollector:
    """Collects data from ZippyChase devices"""
    
    def __init__(self, config: Dict = None):
        self.config = config or self.get_default_config()
        self.running = False
        self.data_queue = queue.Queue()
        self.db_connection = None
        self.mqtt_client = None
        
        # Setup database
        self.setup_database()
        
        # Setup signal handlers
        signal.signal(signal.SIGINT, self.signal_handler)
        signal.signal(signal.SIGTERM, self.signal_handler)
        
    def get_default_config(self) -> Dict:
        """Default configuration"""
        return {
            'database_path': 'data/zippychase_data.db',
            'mqtt_broker': 'localhost',
            'mqtt_port': 1883,
            'mqtt_topics': [
                'zippychase/+/sensor_data',
                'zippychase/+/behavior',
                'zippychase/+/status',
                'zippychase/+/performance'
            ],
            'collection_interval': 100,  # milliseconds
            'batch_size': 100,
            'backup_interval': 300,  # seconds
            'max_records_per_file': 10000,
            'data_dir': 'data',
            'backup_dir': 'backups',
        }
    
    def setup_database(self):
        """Setup SQLite database for data storage"""
        os.makedirs(os.path.dirname(self.config['database_path']), exist_ok=True)
        
        self.db_connection = sqlite3.connect(self.config['database_path'])
        cursor = self.db_connection.cursor()
        
        # Create tables
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS sensor_readings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp REAL,
                device_id TEXT,
                session_id TEXT,
                angle_x REAL,
                angle_y REAL,
                angle_z REAL,
                accel_x REAL,
                accel_y REAL,
                accel_z REAL,
                gyro_x REAL,
                gyro_y REAL,
                gyro_z REAL,
                left_speed REAL,
                right_speed REAL,
                left_current REAL,
                right_current REAL,
                left_temp REAL,
                right_temp REAL,
                battery_voltage REAL,
                battery_percentage REAL,
                battery_temp REAL,
                temperature REAL,
                humidity REAL,
                behavior_type TEXT,
                behavior_confidence REAL,
                user_interaction BOOLEAN,
                pet_presence BOOLEAN,
                target_speed REAL,
                target_direction REAL,
                control_mode TEXT,
                stability REAL,
                energy_efficiency REAL
            )
        ''')
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                device_id TEXT,
                start_time REAL,
                end_time REAL,
                duration REAL,
                total_distance REAL,
                max_speed REAL,
                avg_speed REAL,
                behaviors TEXT,
                interactions_count INTEGER,
                crashes_count INTEGER,
                emergency_stops_count INTEGER
            )
        ''')
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS devices (
                device_id TEXT PRIMARY KEY,
                name TEXT,
                model TEXT,
                firmware_version TEXT,
                last_seen REAL,
                total_runtime REAL,
                total_distance REAL,
                battery_cycles INTEGER,
                last_maintenance REAL
            )
        ''')
        
        # Create indexes
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_timestamp ON sensor_readings(timestamp)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_device_id ON sensor_readings(device_id)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_session_id ON sensor_readings(session_id)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_behavior_type ON sensor_readings(behavior_type)')
        
        self.db_connection.commit()
        logger.info("Database setup completed")
    
    def setup_mqtt(self):
        """Setup MQTT client for real-time data collection"""
        self.mqtt_client = MQTTClient()
        self.mqtt_client.on_connect = self.on_mqtt_connect
        self.mqtt_client.on_message = self.on_mqtt_message
        
        try:
            self.mqtt_client.connect(
                self.config['mqtt_broker'], 
                self.config['mqtt_port'], 
                60
            )
            self.mqtt_client.loop_start()
            logger.info(f"Connected to MQTT broker: {self.config['mqtt_broker']}")
        except Exception as e:
            logger.error(f"Failed to connect to MQTT broker: {e}")
    
    def on_mqtt_connect(self, client, userdata, flags, rc):
        """MQTT connection callback"""
        if rc == 0:
            logger.info("MQTT client connected")
            for topic in self.config['mqtt_topics']:
                client.subscribe(topic)
                logger.info(f"Subscribed to topic: {topic}")
        else:
            logger.error(f"MQTT connection failed with code: {rc}")
    
    def on_mqtt_message(self, client, userdata, msg):
        """MQTT message callback"""
        try:
            topic_parts = msg.topic.split('/')
            device_id = topic_parts[1] if len(topic_parts) > 1 else 'unknown'
            
            payload = json.loads(msg.payload.decode())
            
            # Process different message types
            if 'sensor_data' in msg.topic:
                self.process_sensor_data(device_id, payload)
            elif 'behavior' in msg.topic:
                self.process_behavior_data(device_id, payload)
            elif 'status' in msg.topic:
                self.process_status_data(device_id, payload)
            elif 'performance' in msg.topic:
                self.process_performance_data(device_id, payload)
                
        except Exception as e:
            logger.error(f"Error processing MQTT message: {e}")
    
    def process_sensor_data(self, device_id: str, data: Dict):
        """Process sensor data from MQTT"""
        try:
            reading = SensorReading(
                timestamp=time.time(),
                device_id=device_id,
                session_id=data.get('session_id', 'unknown'),
                angle_x=data.get('angleX', 0),
                angle_y=data.get('angleY', 0),
                angle_z=data.get('angleZ', 0),
                accel_x=data.get('accelX', 0),
                accel_y=data.get('accelY', 0),
                accel_z=data.get('accelZ', 0),
                gyro_x=data.get('gyroX', 0),
                gyro_y=data.get('gyroY', 0),
                gyro_z=data.get('gyroZ', 0),
                left_speed=data.get('leftSpeed', 0),
                right_speed=data.get('rightSpeed', 0),
                left_current=data.get('leftCurrent', 0),
                right_current=data.get('rightCurrent', 0),
                left_temp=data.get('leftTemp', 25),
                right_temp=data.get('rightTemp', 25),
                battery_voltage=data.get('batteryVoltage', 3.7),
                battery_percentage=data.get('batteryPercentage', 100),
                battery_temp=data.get('batteryTemp', 25),
                temperature=data.get('temperature', 25),
                humidity=data.get('humidity', 50),
                behavior_type=data.get('behaviorType', 'idle'),
                behavior_confidence=data.get('behaviorConfidence', 0),
                user_interaction=data.get('userInteraction', False),
                pet_presence=data.get('petPresence', False),
                target_speed=data.get('targetSpeed', 0),
                target_direction=data.get('targetDirection', 0),
                control_mode=data.get('controlMode', 'manual'),
                stability=data.get('stability', 1.0),
                energy_efficiency=data.get('energyEfficiency', 1.0)
            )
            
            self.data_queue.put(reading)
            
        except Exception as e:
            logger.error(f"Error processing sensor data: {e}")
    
    def process_behavior_data(self, device_id: str, data: Dict):
        """Process behavior data from MQTT"""
        # Add behavior-specific processing
        logger.debug(f"Behavior data from {device_id}: {data}")
    
    def process_status_data(self, device_id: str, data: Dict):
        """Process status data from MQTT"""
        # Update device status in database
        cursor = self.db_connection.cursor()
        
        cursor.execute('''
            INSERT OR REPLACE INTO devices 
            (device_id, name, model, firmware_version, last_seen)
            VALUES (?, ?, ?, ?, ?)
        ''', (
            device_id,
            data.get('name', device_id),
            data.get('model', 'unknown'),
            data.get('firmwareVersion', 'unknown'),
            time.time()
        ))
        
        self.db_connection.commit()
    
    def process_performance_data(self, device_id: str, data: Dict):
        """Process performance data from MQTT"""
        # Add performance-specific processing
        logger.debug(f"Performance data from {device_id}: {data}")
    
    def start_collection(self):
        """Start data collection"""
        logger.info("Starting data collection...")
        self.running = True
        
        # Start MQTT client
        self.setup_mqtt()
        
        # Start data processing thread
        processing_thread = threading.Thread(target=self.process_data_queue)
        processing_thread.daemon = True
        processing_thread.start()
        
        # Start backup thread
        backup_thread = threading.Thread(target=self.backup_data)
        backup_thread.daemon = True
        backup_thread.start()
        
        logger.info("Data collection started")
        
        try:
            while self.running:
                time.sleep(1)
        except KeyboardInterrupt:
            logger.info("Data collection stopped by user")
        finally:
            self.stop_collection()
    
    def process_data_queue(self):
        """Process data from queue"""
        batch = []
        
        while self.running:
            try:
                # Get data from queue
                reading = self.data_queue.get(timeout=1)
                batch.append(reading)
                
                # Process batch when full
                if len(batch) >= self.config['batch_size']:
                    self.save_batch(batch)
                    batch = []
                    
            except queue.Empty:
                # Save remaining batch
                if batch:
                    self.save_batch(batch)
                    batch = []
            except Exception as e:
                logger.error(f"Error processing data queue: {e}")
    
    def save_batch(self, batch: List[SensorReading]):
        """Save batch of sensor readings to database"""
        try:
            cursor = self.db_connection.cursor()
            
            for reading in batch:
                cursor.execute('''
                    INSERT INTO sensor_readings VALUES (
                        NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
                    )
                ''', (
                    reading.timestamp,
                    reading.device_id,
                    reading.session_id,
                    reading.angle_x,
                    reading.angle_y,
                    reading.angle_z,
                    reading.accel_x,
                    reading.accel_y,
                    reading.accel_z,
                    reading.gyro_x,
                    reading.gyro_y,
                    reading.gyro_z,
                    reading.left_speed,
                    reading.right_speed,
                    reading.left_current,
                    reading.right_current,
                    reading.left_temp,
                    reading.right_temp,
                    reading.battery_voltage,
                    reading.battery_percentage,
                    reading.battery_temp,
                    reading.temperature,
                    reading.humidity,
                    reading.behavior_type,
                    reading.behavior_confidence,
                    reading.user_interaction,
                    reading.pet_presence,
                    reading.target_speed,
                    reading.target_direction,
                    reading.control_mode,
                    reading.stability,
                    reading.energy_efficiency
                ))
            
            self.db_connection.commit()
            logger.debug(f"Saved batch of {len(batch)} readings")
            
        except Exception as e:
            logger.error(f"Error saving batch: {e}")
    
    def backup_data(self):
        """Periodically backup data to files"""
        while self.running:
            try:
                time.sleep(self.config['backup_interval'])
                
                if self.running:
                    self.export_data_to_csv()
                    
            except Exception as e:
                logger.error(f"Error during backup: {e}")
    
    def export_data_to_csv(self):
        """Export database data to CSV files"""
        try:
            os.makedirs(self.config['backup_dir'], exist_ok=True)
            
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            
            # Export sensor readings
            query = "SELECT * FROM sensor_readings WHERE timestamp > ?"
            last_backup_time = time.time() - self.config['backup_interval']
            
            df = pd.read_sql_query(query, self.db_connection, params=(last_backup_time,))
            
            if not df.empty:
                filename = f"sensor_readings_{timestamp}.csv"
                filepath = os.path.join(self.config['backup_dir'], filename)
                df.to_csv(filepath, index=False)
                logger.info(f"Exported {len(df)} records to {filepath}")
                
        except Exception as e:
            logger.error(f"Error exporting data: {e}")
    
    def collect_from_api(self, api_url: str, device_id: str, duration: int = 300):
        """Collect data from REST API"""
        logger.info(f"Collecting data from API for device {device_id}")
        
        end_time = time.time() + duration
        
        while time.time() < end_time and self.running:
            try:
                response = requests.get(f"{api_url}/devices/{device_id}/status", timeout=10)
                
                if response.status_code == 200:
                    data = response.json()
                    self.process_sensor_data(device_id, data)
                
                time.sleep(self.config['collection_interval'] / 1000)
                
            except Exception as e:
                logger.error(f"Error collecting from API: {e}")
                time.sleep(5)
    
    def generate_synthetic_data(self, num_samples: int = 1000, output_file: str = None):
        """Generate synthetic training data"""
        logger.info(f"Generating {num_samples} synthetic samples")
        
        data = []
        behaviors = ['idle', 'explore', 'play', 'chase', 'follow', 'avoid', 'interact', 'rest']
        modes = ['manual', 'autonomous', 'ai']
        
        for i in range(num_samples):
            # Generate realistic sensor data
            behavior = np.random.choice(behaviors)
            mode = np.random.choice(modes)
            
            reading = SensorReading(
                timestamp=time.time() - (num_samples - i) * 0.1,
                device_id=f"synthetic_device_{np.random.randint(1, 10)}",
                session_id=f"session_{np.random.randint(1, 100)}",
                angle_x=np.random.normal(0, 5),
                angle_y=np.random.normal(0, 5),
                angle_z=np.random.normal(0, 10),
                accel_x=np.random.normal(0, 0.1),
                accel_y=np.random.normal(0, 0.1),
                accel_z=np.random.normal(1, 0.1),
                gyro_x=np.random.normal(0, 1),
                gyro_y=np.random.normal(0, 1),
                gyro_z=np.random.normal(0, 1),
                left_speed=np.random.exponential(0.5),
                right_speed=np.random.exponential(0.5),
                left_current=np.random.exponential(0.5),
                right_current=np.random.exponential(0.5),
                left_temp=np.random.normal(35, 5),
                right_temp=np.random.normal(35, 5),
                battery_voltage=np.random.normal(3.7, 0.2),
                battery_percentage=np.random.uniform(20, 100),
                battery_temp=np.random.normal(30, 5),
                temperature=np.random.normal(25, 5),
                humidity=np.random.uniform(30, 70),
                behavior_type=behavior,
                behavior_confidence=np.random.uniform(0.7, 1.0),
                user_interaction=np.random.choice([True, False], p=[0.3, 0.7]),
                pet_presence=np.random.choice([True, False], p=[0.4, 0.6]),
                target_speed=np.random.exponential(0.5),
                target_direction=np.random.uniform(-180, 180),
                control_mode=mode,
                stability=np.random.uniform(0.8, 1.0),
                energy_efficiency=np.random.uniform(0.7, 1.0)
            )
            
            # Add correlations
            if behavior == 'play':
                reading.left_speed = np.random.exponential(1.0)
                reading.right_speed = np.random.exponential(1.0)
                reading.pet_presence = True
            elif behavior == 'rest':
                reading.left_speed = np.random.exponential(0.1)
                reading.right_speed = np.random.exponential(0.1)
                reading.energy_efficiency = np.random.uniform(0.9, 1.0)
            
            data.append(asdict(reading))
        
        # Save to file
        if output_file:
            df = pd.DataFrame(data)
            df.to_csv(output_file, index=False)
            logger.info(f"Synthetic data saved to {output_file}")
        else:
            # Save to database
            self.save_batch([SensorReading(**item) for item in data])
        
        return data
    
    def get_statistics(self) -> Dict:
        """Get collection statistics"""
        cursor = self.db_connection.cursor()
        
        # Total records
        cursor.execute("SELECT COUNT(*) FROM sensor_readings")
        total_records = cursor.fetchone()[0]
        
        # Devices
        cursor.execute("SELECT COUNT(*) FROM devices")
        total_devices = cursor.fetchone()[0]
        
        # Recent activity
        cursor.execute("SELECT COUNT(*) FROM sensor_readings WHERE timestamp > ?", (time.time() - 3600,))
        recent_records = cursor.fetchone()[0]
        
        # Behavior distribution
        cursor.execute("""
            SELECT behavior_type, COUNT(*) as count 
            FROM sensor_readings 
            GROUP BY behavior_type
        """)
        behavior_dist = dict(cursor.fetchall())
        
        return {
            'total_records': total_records,
            'total_devices': total_devices,
            'recent_records': recent_records,
            'behavior_distribution': behavior_dist,
            'collection_running': self.running
        }
    
    def stop_collection(self):
        """Stop data collection"""
        logger.info("Stopping data collection...")
        self.running = False
        
        if self.mqtt_client:
            self.mqtt_client.loop_stop()
            self.mqtt_client.disconnect()
        
        if self.db_connection:
            self.db_connection.close()
        
        logger.info("Data collection stopped")
    
    def signal_handler(self, signum, frame):
        """Handle shutdown signals"""
        logger.info(f"Received signal {signum}, shutting down...")
        self.stop_collection()
        sys.exit(0)

def main():
    """Main function"""
    parser = argparse.ArgumentParser(description='Collect ZippyChase training data')
    parser.add_argument('--synthetic', action='store_true', help='Generate synthetic data')
    parser.add_argument('--samples', type=int, default=1000, help='Number of synthetic samples')
    parser.add_argument('--output', type=str, help='Output file for synthetic data')
    parser.add_argument('--api', type=str, help='API URL for data collection')
    parser.add_argument('--device', type=str, help='Device ID for API collection')
    parser.add_argument('--duration', type=int, default=300, help='Collection duration in seconds')
    parser.add_argument('--stats', action='store_true', help='Show collection statistics')
    
    args = parser.parse_args()
    
    collector = DataCollector()
    
    try:
        if args.synthetic:
            collector.generate_synthetic_data(args.samples, args.output)
        elif args.api and args.device:
            collector.collect_from_api(args.api, args.device, args.duration)
        elif args.stats:
            stats = collector.get_statistics()
            print(json.dumps(stats, indent=2))
        else:
            # Start real-time collection
            collector.start_collection()
            
    except KeyboardInterrupt:
        logger.info("Collection interrupted by user")
    except Exception as e:
        logger.error(f"Error: {e}")
    finally:
        collector.stop_collection()

if __name__ == "__main__":
    main()
