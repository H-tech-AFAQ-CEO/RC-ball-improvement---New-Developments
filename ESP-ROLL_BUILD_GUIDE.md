# ESP-ROLL Build Guide - ZippyChase Prototype 

## Project Overview
Building the ESP-ROLL self-balancing robot as the foundation for ZippyChase. This tutorial-based build provides hands-on experience with spherical robotics before developing our industrial-grade version.

## Complete Parts List & Sourcing

### Electronics (Total: ~$45-55)
| Component | Quantity | Cost | Source | Notes |
|-----------|----------|------|--------|-------|
| XIAO ESP32S3 Sense w/ antenna | 1 | $13-24 | Amazon/Seeed Studio | Main controller with camera |
| 400RPM Micro metal geared motor | 2 | $14 | Amazon | Core drive motors |
| DRV8833 Dual motor driver | 1 | $0.8 | Amazon | Motor control |
| SI2300 N MOSFET | 1 | $0.1 | Amazon | Power management |
| 3.7V 200-450mAh LiPo battery | 1 | $3 | Amazon | Power source |
| 5V Active Buzzer | 1 | $0.7 | Amazon | Audio feedback |
| SS12F17 Micro Slide switch | 1 | $0.9 | Amazon | Power control |
| JST Battery connector | 1 | $0.12 | Amazon | Battery connection |
| 28AWG Wire | 15-20mm | $0.1 | Amazon | Connections |
| 60+ gram weight | 1 | $2 | Amazon | Ballast |
| 100mm Ornament Ball | 1 | $1.6 | Amazon | Clear sphere |
| M3 Threaded Insert | 5 | $0.25 | Amazon | Mounting |
| M3 Screw (6mm) | 5 | $0.1 | Amazon | Fasteners |
| M1.6 Screw (5mm) | 4 | $0.2 | Amazon | PCB mounting |
| 1.5mm Steel Wire | 2 pieces | $0.1 | Amazon | Axles |
| Small Zip Ties | Pack | $0.05 | Amazon | Cable management |
| PLA Filament (Grey) | ~23g | $0.4 | Amazon | Main structure |
| TPU Filament (Black) | ~7g | $0.2 | Amazon | Flexible parts |
| PCBs and Stencil | $13.1 | JLCPCB | JLCPCB order |

### LEDs & Indicators
| Component | Quantity | Cost | Notes |
|-----------|----------|------|-------|
| Red 0805 SMD LED | 1 | $0.05 | Status indicator |
| 3mm White LEDs | 14 | $0.3 | Lighting effects |
| 3mm Red LEDs | 2 | - | Additional indicators |

### Passive Components
| Component | Quantity | Cost | Notes |
|-----------|----------|------|-------|
| Capacitors SMD 0805 | 3 | $0.03 | 10uF, 2.2uF, 0.01uF |
| Resistors SMD 0805 | 21 | $0.15 | Various values |

### Mechanical Parts
| Component | Quantity | Cost | Notes |
|-----------|----------|------|-------|
| 100mm Ornament Ball | 1 | $1.6 | Clear sphere |
| 60+ gram weight | 1 | $2 | Ballast |
| M3 Threaded Insert | 5 | $0.25 | Mounting |
| M3 Screw (6mm) | 5 | $0.1 | Fasteners |
| M1.6 Screw (5mm) | 4 | $0.2 | PCB mounting |
| 1.5mm Steel Wire | 2 pieces | $0.1 | Axles |
| Small Zip Ties | Pack | $0.05 | Cable management |

### 3D Printing Materials
| Material | Weight | Cost | Notes |
|----------|--------|------|-------|
| PLA Filament (Grey) | ~23g | $0.4 | Main structure |
| TPU Filament (Black) | ~7g | $0.2 | Flexible parts |

### Professional Fabrication
| Service | Cost | Notes |
|---------|------|-------|
| PCBs and Stencil | $13.1 | JLCPCB order |

## Assembly Steps

### Phase 1: PCB Preparation (Days 1-2)
1. **Order PCBs** from JLCPCB with provided Gerber files
2. **Gather all components** and verify quantities
3. **Setup soldering station** with fine tip for SMD work
4. **Solder SMD components**:
   - Start with resistors and capacitors
   - Add MOSFET and motor driver
   - Install LEDs and buzzer
   - Finally solder the XIAO ESP32S3

### Phase 2: Mechanical Assembly (Days 3-4)
1. **3D print parts**:
   - Main frame (PLA grey)
   - Wheel hubs (TPU black for grip)
   - Motor mounts
2. **Prepare the sphere**:
   - Clean ornament ball thoroughly
   - Add threaded inserts for mounting
3. **Install motors** in 3D printed mounts
4. **Attach weight** at bottom for stability
5. **Assemble drive unit** with motors and PCB

### Phase 3: Wiring Integration (Day 5)
1. **Connect motors** to DRV8833 driver
2. **Wire battery** connector and power switch
3. **Connect LEDs** around perimeter for effects
4. **Attach buzzer** for audio feedback
5. **Secure all wiring** with zip ties
6. **Test all connections** with multimeter

### Phase 4: Programming & Testing (Days 6-7)
1. **Install Arduino IDE** with ESP32 support
2. **Load ESP-ROLL firmware** from tutorial
3. **Calibrate IMU** (critical for balance)
4. **Test motor response** and direction
5. **Tune PID parameters** for stability
6. **Test Bluetooth connectivity** with phone app

## Technical Specifications (ESP-ROLL)
- **Microcontroller**: XIAO ESP32S3 Sense (dual-core, 240MHz)
- **Motors**: 2x 400RPM micro metal geared
- **Sensors**: 6-axis IMU, camera
- **Power**: 3.7V 200-450mAh LiPo (2-4 hours runtime)
- **Communication**: Bluetooth/Wi-Fi
- **Weight**: ~120g total
- **Diameter**: 100mm sphere

## Validation Metrics to Measure
1. **Speed**: 0.3-1.0 m/s (measured with phone camera)
2. **Battery Runtime**: Continuous operation time
3. **Balance Stability**: Time maintained upright without correction
4. **Torque**: Ability to climb small inclines (degrees)
5. **Response Latency**: Command to movement time

## Custom Plush Skin Addition
After completing the basic ESP-ROLL:
1. **Design skin pattern** for 100mm sphere
2. **Select materials**: Soft plush, Velcro attachments
3. **Create character designs**: Bandit ball, Pikachu, etc.
4. **Test fit and mobility** with skin attached
5. **Ensure ventilation** for heat dissipation

## Safety Considerations
- **Battery safety**: Use LiPo protection circuit
- **Motor stopping**: Implement emergency stop functionality
- **Heat management**: Monitor component temperatures
- **Impact resistance**: Test drop resistance from reasonable heights

## Next Steps Toward Industrial Zippy Ball
The ESP-ROLL provides the foundation. Key improvements needed:
- Higher torque motors for speed
- Better battery capacity for extended runtime
- Enhanced AI capabilities
- Improved durability and safety features
- Mobile app integration
- Cloud connectivity

## Timeline Target
**February 19, 2026 Completion Date**
- Week 1: Parts ordering and PCB assembly
- Week 2: Mechanical assembly and wiring
- Week 3: Programming, testing, and validation
- Week 4: Plush skin creation and final integration

## Documentation Requirements
- Photos of each assembly step
- Video of final operation
- Measured performance metrics
- Lessons learned for industrial version
- Component cost analysis
