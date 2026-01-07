<script>
  import { onMount } from "svelte";


  const PLACE_BY_DEVICE = {
    "esp32-01": "Lieu 1",
    "esp32-02": "Lieu 2",
    "esp32-03": "Lieu 3",
    "esp32-04": "Lieu 4",
    "esp32-05": "Lieu 5",
    "esp32-06": "Lieu 6",
    "esp32-07": "Lieu 7"
  };

  const OFFLINE_AFTER_MS = 10_000;

  let wsState = "connecting";
  let stations = new Map();
  let selected = "all";

  function isOnline(s) {
    return s?.lastTs && Date.now() - s.lastTs < OFFLINE_AFTER_MS;
  }

  function fmt(n, digits = 1) {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return "–";
    return Number(n).toFixed(digits);
  }

  function time(ts) {
    if (!ts) return "–";
    return new Date(ts).toLocaleTimeString();
  }

  function upsert(deviceId, p, ts) {
    const prev = stations.get(deviceId) || {};
    const next = {
      ...prev,
      deviceId,
      name: PLACE_BY_DEVICE[deviceId] || deviceId,
      lastTs: ts,
      tempC: p.tempC ?? prev.tempC,
      humPct: p.humPct ?? prev.humPct,
      batteryPct: p.batteryPct ?? prev.batteryPct,
      tempUnit: p.tempUnit ?? prev.tempUnit,
      tempValue: p.tempValue ?? prev.tempValue,
      seq: p.seq ?? prev.seq
    };
    stations.set(deviceId, next);
    stations = new Map(stations);
  }

  $: list = Array.from(stations.values())
    .filter((s) => (selected === "all" ? true : s.deviceId === selected))
    .sort((a, b) => (a.deviceId > b.deviceId ? 1 : -1));

  $: online = Array.from(stations.values()).filter(isOnline);
  $: avgTemp = online.length ? online.reduce((a, s) => a + (Number(s.tempC) || 0), 0) / online.length : null;
  $: avgHum = online.length ? online.reduce((a, s) => a + (Number(s.humPct) || 0), 0) / online.length : null;

  onMount(() => {
    const ws = new WebSocket("ws://localhost:8080");

    ws.onopen = () => (wsState = "connected");
    ws.onclose = () => (wsState = "disconnected");
    ws.onerror = () => (wsState = "error");

    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.type !== "mqtt") return;

      const deviceId = msg.deviceId || msg.payload?.deviceId || "unknown";
      upsert(deviceId, msg.payload || {}, msg.ts || Date.now());
    };

    return () => ws.close();
  });
</script>

<div class="page">
  <header class="top">
    <div>
      <h1>IoT Météo</h1>
      <p class="sub">
        Bridge WS: <span class="pill {wsState}">{wsState}</span>
        • Online: {online.length}/{stations.size}
      </p>
    </div>

    <div class="right">
      <label>
        Filtre
        <select bind:value={selected}>
          <option value="all">Tous</option>
          {#each Array.from(stations.keys()).sort() as id}
            <option value={id}>{PLACE_BY_DEVICE[id] || id}</option>
          {/each}
        </select>
      </label>

      <div class="kpis">
        <div class="kpi">
          <div class="kLabel">Moy. Temp</div>
          <div class="kValue">{fmt(avgTemp)}°C</div>
        </div>
        <div class="kpi">
          <div class="kLabel">Moy. Hum</div>
          <div class="kValue">{fmt(avgHum)}%</div>
        </div>
      </div>
    </div>
  </header>

  <main class="grid">
    {#if list.length === 0}
      <div class="empty">
        <div class="t">Aucune donnée</div>
        <div class="d">
          Vérifie que <code>node bridge/server.js</code> tourne et que tu reçois des <code>classroom/+/telemetry</code>.
        </div>
      </div>
    {:else}
      {#each list as s (s.deviceId)}
        <article class="card {isOnline(s) ? 'online' : 'offline'}">
          <div class="head">
            <div>
              <div class="name">{s.name}</div>
              <div class="meta">
                <span class="dot"></span>
                {isOnline(s) ? "Online" : "Offline"} • maj {time(s.lastTs)}
              </div>
            </div>
            <div class="id">{s.deviceId}</div>
          </div>

          <div class="metrics">
            <div class="m">
              <div class="l">Temp (C)</div>
              <div class="v">{fmt(s.tempC)}°</div>
            </div>
            <div class="m">
              <div class="l">Humidité</div>
              <div class="v">{fmt(s.humPct)}%</div>
            </div>
            <div class="m">
              <div class="l">Batterie</div>
              <div class="v">{fmt(s.batteryPct, 0)}%</div>
            </div>
          </div>

          <div class="foot">
            <span>seq: {s.seq ?? "–"}</span>
            <span>unit: {s.tempUnit ?? "–"} ({fmt(s.tempValue)} )</span>
          </div>
        </article>
      {/each}
    {/if}
  </main>
</div>

<style>
  .page{min-height:100vh;padding:26px;background:#0b1020;color:#e8ecff;font-family:system-ui,Segoe UI,Roboto,Arial}
  .top{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;margin-bottom:16px;flex-wrap:wrap}
  h1{margin:0;font-size:28px}
  .sub{margin:6px 0 0;color:rgba(232,236,255,.72);font-size:13px}
  .pill{display:inline-flex;padding:2px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);font-weight:700;font-size:12px}
  .pill.connected{color:#9fffbf}
  .pill.connecting{color:#ffe6a6}
  .pill.disconnected{color:rgba(232,236,255,.7)}
  .pill.error{color:#ff9f9f}
  .right{display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap}
  label{display:grid;gap:6px;font-size:12px;color:rgba(232,236,255,.72)}
  select{padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#e8ecff}
  .kpis{display:flex;gap:10px}
  .kpi{min-width:140px;padding:10px 12px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06)}
  .kLabel{font-size:11px;color:rgba(232,236,255,.7)}
  .kValue{font-size:18px;font-weight:800;margin-top:2px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
  .card{padding:14px;border-radius:18px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);box-shadow:0 10px 30px rgba(0,0,0,.25)}
  .card.online{outline:2px solid rgba(120,255,190,.18)}
  .card.offline{opacity:.75}
  .head{display:flex;justify-content:space-between;gap:10px;margin-bottom:12px}
  .name{font-size:16px;font-weight:850}
  .meta{margin-top:4px;font-size:12px;color:rgba(232,236,255,.7);display:flex;gap:8px;align-items:center}
  .dot{width:8px;height:8px;border-radius:99px;background:rgba(255,255,255,.35)}
  .online .dot{background:rgba(120,255,190,.95)}
  .offline .dot{background:rgba(255,180,120,.95)}
  .id{font-size:12px;color:rgba(232,236,255,.6);padding:6px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);white-space:nowrap}
  .metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
  .m{padding:10px;border-radius:14px;border:1px solid rgba(255,255,255,.10);background:rgba(0,0,0,.18)}
  .l{font-size:11px;color:rgba(232,236,255,.65)}
  .v{font-size:18px;font-weight:900;margin-top:4px}
  .foot{margin-top:10px;font-size:12px;color:rgba(232,236,255,.65);display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
  .empty{grid-column:1/-1;border:1px dashed rgba(255,255,255,.18);border-radius:18px;padding:18px;background:rgba(255,255,255,.04)}
  .t{font-weight:900}
  .d{margin-top:6px;color:rgba(232,236,255,.75);font-size:13px}
  code{background:rgba(255,255,255,.06);padding:2px 6px;border-radius:8px;border:1px solid rgba(255,255,255,.10)}
  select {color:#e8ecff;background-color:#0b1020;border: 1px solid rgba(255,255,255,.2);}

</style>
