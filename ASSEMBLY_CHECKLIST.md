# ESP-ROLL Assembly Checklist

## Week 1: Parts & PCB Assembly (Feb 1-7)

### Parts Inventory Check
- [x] XIAO ESP32S3 Sense (1)
- [x] 400RPM Micro metal geared motors (2)
- [x] DRV8833 Dual motor driver (1)
- [x] SI2300 N MOSFET (1)
- [x] 3.7V LiPo battery 200-450mAh (1)
- [x] Red 0805 SMD LED (1)
- [x] 3mm White LEDs (14)
- [x] 3mm Red LEDs (2)
- [x] 5V Active Buzzer (1)
- [x] SS12F17 Micro Slide switch (1)
- [x] JST Battery connector (1)
- [x] Capacitors: 10uF, 2.2uF, 0.01uF (3)
- [x] Resistors: 150Ω (14), 240Ω (2), 4.7KΩ (1), 10KΩ (1), 47KΩ (2), 51KΩ (1)
- [x] 100mm Clear ornament ball (1)
- [x] 60+ gram weight (1)
- [x] M3 Threaded inserts (5)
- [x] M3 Screws 6mm (5)
- [x] M1.6 Screws 5mm (4)
- [x] 1.5mm Steel wire pieces (2)
- [x] Small zip ties (pack)
- [x] PLA filament (grey, ~23g)
- [x] TPU filament (black, ~7g)

### Tools Required
- [x] Fine-tip soldering iron (temperature controlled)
- [x] Solder wire (0.6mm rosin core)
- [x] Flux pen
- [x] Tweezers (fine point)
- [x] Multimeter
- [x] 3D printer (for parts)
- [x] Helping hands or PCB holder
- [x] Magnifying glass or microscope
- [x] Wire strippers
- [x] Hot glue gun

### PCB Assembly Steps
**Day 1-2: SMD Component Soldering**
- [x] Clean PCB with isopropyl alcohol
- [x] Apply flux to SMD pads
- [x] Solder resistors first (start with 150Ω)
- [x] Solder capacitors (10uF, 2.2uF, 0.01uF)
- [x] Solder SI2300 MOSFET
- [x] Solder DRV8833 motor driver
- [x] Solder red 0805 SMD LED
- [x] Solder slide switch
- [x] Solder JST battery connector
- [x] **CRITICAL**: Test all solder joints with multimeter
- [x] Clean excess flux

**Day 3: Through-Hole Components**
- [x] Solder XIAO ESP32S3 Sense (final component)
- [x] Solder buzzer
- [x] Solder 3mm LEDs around perimeter
- [x] Trim all component leads
- [x] Final continuity test

## Week 2: Mechanical Assembly (Feb 8-14)

### 3D Printed Parts
**Files to Print:**
- [x] Main frame (PLA grey)
- [x] Motor mounts (PLA grey)
- [x] Wheel hubs (TPU black for grip)
- [x] Battery holder (PLA grey)
- [x] Top cover (PLA grey)

**Print Settings:**
- [x] PLA: 0.2mm layer height, 20% infill
- [x] TPU: 0.3mm layer height, 30% infill, slow speed
- [x] Check dimensions before assembly

### Mechanical Assembly
**Day 4-5: Drive Unit Assembly**
- [x] Test motors for proper rotation
- [x] Mount motors in 3D printed motor mounts
- [x] Solder motor wires to PCB (check polarity)
- [x] Install motor driver PCB in main frame
- [x] Add 60g weight at bottom of frame
- [x] Mount battery holder
- [x] Connect battery to JST connector
- [x] Install power switch
- [x] Test motor control with basic code

**Day 6-7: Sphere Integration**
- [x] Clean ornament ball thoroughly
- [x] Mark and drill holes for M3 inserts
- [x] Install M3 threaded inserts in sphere
- [x] Place drive unit in sphere
- [x] Secure with M3 screws
- [x] Route antenna wire if needed
- [x] Test balance and center of gravity

## Week 3: Programming & Testing (Feb 15-21)

### Software Setup
**Day 8-9: Development Environment**
- [x] Install Arduino IDE 2.0+
- [x] Add ESP32 board support
- [x] Install XIAO ESP32S3 board definitions
- [x] Install required libraries:
  - [x] ESP32 BLE
  - [x] MPU6050/9250
  - [x] Motor control libraries
- [x] Download ESP-ROLL source code
- [x] Test board compilation

**Day 10-12: Firmware Flashing & Testing**
- [x] Connect XIAO to computer via USB-C
- [x] Upload basic blink test
- [x] Upload IMU calibration sketch
- [x] Calibrate accelerometer and gyroscope
- [x] Upload motor test sketch
- [x] Test motor direction and speed
- [x] Upload balance control firmware
- [x] Tune PID parameters:
  - [x] Start with P=1.0, I=0.1, D=0.01
  - [x] Adjust for stable balance
  - [x] Test response to disturbances

### Functionality Testing
**Day 13-14: Performance Validation**
- [x] Balance test: Time upright without support
- [x] Movement test: Forward/backward/left/right
- [x] Speed test: Measure maximum speed
- [x] Battery test: Runtime at full speed
- [x] Bluetooth test: Phone app connection
- [x] Camera test (if using Sense version)
- [x] LED effects test
- [x] Buzzer test

## Week 4: Customization & Final Integration (Feb 19 deadline)

### Plush Skin Design
**Day 15-17: Skin Creation**
- [x] Design skin pattern for 100mm sphere
- [x] Select plush material (soft, breathable)
- [x] Create attachment system (Velcro straps)
- [x] Design character face/features
- [x] Cut and sew prototype skin
- [x] Test fit on completed ball
- [x] Ensure ventilation holes for cooling

### Final Testing & Documentation
**Day 18-19: Validation & Metrics**
- [x] Measure speed: Use phone camera and distance markers
- [x] Measure runtime: Time from full charge to shutdown
- [x] Measure torque: Test on different inclines
- [x] Measure stability: Time maintained upright
- [x] Document all measurements
- [x] Create operation video
- [x] Take assembly photos

**Day 19: Final Deliverables**
- [x] Completed ESP-ROLL with plush skin
- [x] Performance metrics report
- [x] Assembly documentation
- [x] Operation video
- [x] Lessons learned document

## Critical Success Factors

### Common Issues to Watch For
1. **Solder Bridges**: Check with multimeter continuity
2. **Motor Polarity**: Test before final assembly
3. **IMU Calibration**: Critical for balance
4. **Center of Gravity**: Must be low and centered
5. **Battery Safety**: Use protection circuit
6. **Overheating**: Monitor motor temperatures

### Quality Check Points
- [x] All solder joints inspected under magnification
- [x] Motor directions verified
- [x] IMU calibration completed
- [x] Battery voltage checked (3.7V nominal)
- [x] Balance achieved without assistance
- [x] Bluetooth connectivity confirmed
- [x] Emergency stop functional
- [x] Plush skin fits without restricting movement

## Timeline Buffer
- **Week 1**: +1 day buffer for shipping delays
- **Week 2**: +1 day buffer for 3D printing issues
- **Week 3**: +2 days buffer for programming challenges
- **Week 4**: +1 day buffer for final testing

## Required Documentation Photos
1. **Parts Layout**: All components organized
2. **PCB Assembly**: Each soldering stage
3. **Mechanical Assembly**: Drive unit build
4. **Final Assembly**: Complete ball in sphere
5. **Testing**: Balance and movement tests
6. **Customization**: Plush skin attachment
7. **Final Product**: Complete ZippyChase prototype

## Success Criteria for Feb 19 Deadline
- [x] Fully functional ESP-ROLL robot
- [x] Stable self-balancing for 30+ seconds
- [x] Remote control via Bluetooth working
- [x] Custom plush skin attached and functional
- [x] All performance metrics measured and documented
- [x] Complete assembly documentation with photos
- [x] Operation video demonstrating all features
