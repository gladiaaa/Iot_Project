const mqtt = require("mqtt");
const WebSocket = require("ws");

const MQTT_URL = "mqtt://captain.dev0.pandor.cloud:1884";
const TOPIC = "classroom/+/telemetry";
const WS_PORT = 8080;

// WebSocket server
const wss = new WebSocket.Server({ port: WS_PORT });
console.log(`[ws] listening on ws://localhost:${WS_PORT}`);

function broadcast(obj) {
  const data = JSON.stringify(obj);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) client.send(data);
  }
}

wss.on("connection", (ws) => {
  ws.send(JSON.stringify({ type: "hello", ts: Date.now() }));
});

// MQTT client
const client = mqtt.connect(MQTT_URL);

client.on("connect", () => {
  console.log(`[mqtt] connected to ${MQTT_URL}`);
  client.subscribe(TOPIC, (err) => {
    if (err) console.error("[mqtt] subscribe error:", err);
    else console.log(`[mqtt] subscribed to ${TOPIC}`);
  });
});

client.on("error", (err) => console.error("[mqtt] error:", err));

client.on("message", (topic, message) => {
  const raw = message.toString("utf-8");
  const deviceId = topic.split("/")[1] ?? "unknown";

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    payload = { raw };
  }

  console.log("[mqtt] recv", topic, raw);

  broadcast({
    type: "mqtt",
    topic,
    deviceId,
    ts: Date.now(),
    payload,
  });
});
