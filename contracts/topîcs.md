# MQTT Contracts – IoT Classroom

## Broker
- Host: captain.dev0.pandor.cloud
- Port: 1884
- Protocol: MQTT

---

## Topic Prefix

classroom/<deviceId>

`deviceId` correspond à l’identifiant unique de chaque ESP32  
(ex: esp32-01, esp32-02, etc.)

---

## Topics

### 1. Telemetry

classroom/<deviceId>/telemetry


**Description**  
Mesures météo envoyées périodiquement par les ESP32.

**Producer**  
ESP32

**Consumers**
- Bridge Node.js
- Dashboard Svelte (via WebSocket)

---

### 2. Events

classroom/<deviceId>/events


**Description**  
Événements ponctuels (bouton, capteur, etc.)

**Producer**  
ESP32

**Consumers**
- Bridge
- Frontend (optionnel)

---

### 3. Status

classroom/<deviceId>/status


**Description**  
État du device (online/offline, uptime, version firmware).

**Producer**  
ESP32

**Consumers**
- Bridge
- Monitoring frontend

---

### 4. Commands

classroom/<deviceId>/cmd


**Description**  
Commandes envoyées vers un device (ex: reset, led, config).

**Producer**
- Backend / outils

**Consumer**
- ESP32
