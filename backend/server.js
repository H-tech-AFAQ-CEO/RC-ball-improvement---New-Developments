/**
 * ZippyChase Backend Server
 * Node.js server for device management, user accounts, and AI services
 */

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const WebSocket = require('ws');
const http = require('http');
const mqtt = require('mqtt');

// Import models and routes
const User = require('./models/User');
const Device = require('./models/Device');
const BehaviorLog = require('./models/BehaviorLog');
const authRoutes = require('./routes/auth');
const deviceRoutes = require('./routes/devices');
const aiRoutes = require('./routes/ai');

// Configuration
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/zippychase';
const JWT_SECRET = process.env.JWT_SECRET || 'zippychase-secret-key';
const MQTT_BROKER = process.env.MQTT_BROKER || 'mqtt://localhost:1883';

// Initialize Express app
const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// WebSocket for real-time communication
const wss = new WebSocket.Server({ server });

// MQTT for IoT device communication
const mqttClient = mqtt.connect(MQTT_BROKER);

// Connected devices and users
const connectedDevices = new Map();
const connectedUsers = new Map();

// Database connection
mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err));

// MQTT setup
mqttClient.on('connect', () => {
    console.log('Connected to MQTT broker');
    
    // Subscribe to device topics
    mqttClient.subscribe('zippychase/+/status');
    mqttClient.subscribe('zippychase/+/data');
    mqttClient.subscribe('zippychase/+/emergency');
});

mqttClient.on('message', (topic, message) => {
    const topicParts = topic.split('/');
    const deviceId = topicParts[1];
    const messageType = topicParts[2];
    
    try {
        const data = JSON.parse(message.toString());
        handleDeviceMessage(deviceId, messageType, data);
    } catch (error) {
        console.error('Error parsing MQTT message:', error);
    }
});

// WebSocket handling
wss.on('connection', (ws, req) => {
    console.log('New WebSocket connection');
    
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            handleWebSocketMessage(ws, data);
        } catch (error) {
            console.error('WebSocket message error:', error);
        }
    });
    
    ws.on('close', () => {
        console.log('WebSocket connection closed');
        removeConnectedUser(ws);
    });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/ai', aiRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        connectedDevices: connectedDevices.size,
        connectedUsers: connectedUsers.size
    });
});

// Device message handler
async function handleDeviceMessage(deviceId, messageType, data) {
    const device = connectedDevices.get(deviceId);
    
    if (!device) {
        console.log(`Message from unknown device: ${deviceId}`);
        return;
    }
    
    switch (messageType) {
        case 'status':
            await handleStatusUpdate(deviceId, data);
            break;
        case 'data':
            await handleDataUpdate(deviceId, data);
            break;
        case 'emergency':
            await handleEmergencyAlert(deviceId, data);
            break;
    }
    
    // Forward data to connected users
    broadcastToUsers(deviceId, messageType, data);
}

async function handleStatusUpdate(deviceId, statusData) {
    try {
        // Update device in database
        await Device.findOneAndUpdate(
            { deviceId: deviceId },
            {
                lastSeen: new Date(),
                battery: statusData.battery,
                mode: statusData.mode,
                temperature: statusData.temperature,
                isOnline: true
            }
        );
        
        // Update connected device info
        const device = connectedDevices.get(deviceId);
        if (device) {
            device.status = statusData;
            device.lastSeen = new Date();
        }
        
        console.log(`Status update from ${deviceId}:`, statusData);
    } catch (error) {
        console.error('Error handling status update:', error);
    }
}

async function handleDataUpdate(deviceId, data) {
    try {
        // Store behavior data
        const behaviorLog = new BehaviorLog({
            deviceId: deviceId,
            timestamp: new Date(),
            sensorData: data.sensorData,
            behavior: data.behavior,
            battery: data.battery
        });
        
        await behaviorLog.save();
        
        // Update AI learning data
        if (data.behavior && data.userFeedback) {
            // Send to AI service for learning
            sendToAIService(deviceId, 'learning', {
                behavior: data.behavior,
                feedback: data.userFeedback,
                context: data.context
            });
        }
        
        console.log(`Data update from ${deviceId}:`, data);
    } catch (error) {
        console.error('Error handling data update:', error);
    }
}

async function handleEmergencyAlert(deviceId, emergencyData) {
    try {
        console.error(`EMERGENCY from ${deviceId}:`, emergencyData);
        
        // Update device status
        await Device.findOneAndUpdate(
            { deviceId: deviceId },
            {
                lastSeen: new Date(),
                emergencyMode: true,
                emergencyReason: emergencyData.reason
            }
        );
        
        // Send emergency notification to all connected users
        broadcastToUsers(deviceId, 'emergency', {
            deviceId: deviceId,
            reason: emergencyData.reason,
            timestamp: new Date().toISOString()
        });
        
        // Send push notifications (in production)
        // await sendPushNotification(deviceId, emergencyData);
        
    } catch (error) {
        console.error('Error handling emergency alert:', error);
    }
}

// WebSocket message handler
function handleWebSocketMessage(ws, data) {
    switch (data.type) {
        case 'auth':
            handleUserAuth(ws, data);
            break;
        case 'command':
            handleDeviceCommand(ws, data);
            break;
        case 'subscribe':
            handleDeviceSubscribe(ws, data);
            break;
    }
}

async function handleUserAuth(ws, data) {
    try {
        const user = await User.findById(data.userId);
        if (user) {
            ws.userId = user._id;
            connectedUsers.set(ws, user);
            ws.send(JSON.stringify({
                type: 'auth_success',
                user: {
                    id: user._id,
                    username: user.username
                }
            }));
        } else {
            ws.send(JSON.stringify({
                type: 'auth_error',
                message: 'Invalid user'
            }));
        }
    } catch (error) {
        ws.send(JSON.stringify({
            type: 'auth_error',
            message: 'Authentication failed'
        }));
    }
}

function handleDeviceCommand(ws, data) {
    const user = connectedUsers.get(ws);
    if (!user) {
        ws.send(JSON.stringify({
            type: 'error',
            message: 'Not authenticated'
        }));
        return;
    }
    
    // Send command to device via MQTT
    const topic = `zippychase/${data.deviceId}/command`;
    const command = {
        userId: user._id,
        command: data.command,
        timestamp: new Date().toISOString()
    };
    
    mqttClient.publish(topic, JSON.stringify(command));
    console.log(`Command sent to ${data.deviceId}:`, command);
}

function handleDeviceSubscribe(ws, data) {
    const user = connectedUsers.get(ws);
    if (!user) return;
    
    // Subscribe user to device updates
    ws.subscribedDevices = ws.subscribedDevices || new Set();
    ws.subscribedDevices.add(data.deviceId);
    
    ws.send(JSON.stringify({
        type: 'subscribed',
        deviceId: data.deviceId
    }));
}

// Utility functions
function broadcastToUsers(deviceId, messageType, data) {
    wss.clients.forEach(ws => {
        const user = connectedUsers.get(ws);
        if (user && ws.subscribedDevices && ws.subscribedDevices.has(deviceId)) {
            ws.send(JSON.stringify({
                type: 'device_update',
                deviceId: deviceId,
                messageType: messageType,
                data: data,
                timestamp: new Date().toISOString()
            }));
        }
    });
}

function removeConnectedUser(ws) {
    const user = connectedUsers.get(ws);
    if (user) {
        connectedUsers.delete(ws);
        console.log(`User ${user.username} disconnected`);
    }
}

function sendToAIService(deviceId, messageType, data) {
    // Send data to AI service for processing
    // In production, this would be a separate microservice
    console.log(`AI data for ${deviceId}:`, data);
}

// Device registration
async function registerDevice(deviceInfo) {
    try {
        const device = new Device({
            deviceId: deviceInfo.deviceId,
            name: deviceInfo.name,
            model: deviceInfo.model,
            firmware: deviceInfo.firmware,
            owner: deviceInfo.owner,
            registeredAt: new Date()
        });
        
        await device.save();
        
        // Add to connected devices
        connectedDevices.set(deviceInfo.deviceId, {
            device: device,
            status: {},
            lastSeen: new Date()
        });
        
        console.log(`Device registered: ${deviceInfo.deviceId}`);
        return device;
    } catch (error) {
        console.error('Error registering device:', error);
        throw error;
    }
}

// Start server
server.listen(PORT, () => {
    console.log(`ZippyChase backend server running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    server.close(() => {
        mongoose.connection.close();
        mqttClient.end();
        process.exit(0);
    });
});

module.exports = app;
