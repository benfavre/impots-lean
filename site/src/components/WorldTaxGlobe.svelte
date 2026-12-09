<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { fmtEur, fmtNum, type Locale } from '../i18n/translations';
  import {
    COUNTRY_BY_ISO3,
    countryFlag,
    getCountryName,
    simulateCountrySalary,
    type WorldCountry,
  } from '../lib/worldCompare';
  import { countryPagePath } from '../lib/countrySlugs';
  import worldLeanProofs from '../data/world_lean_proofs.json';

  interface GlobeGeoCountry {
    id: string;
    c: [number, number]; // [lon*10, lat*10]
    r: number[][];       // array of flat rings [lon*10, lat*10, ...]
  }
  interface GlobeGeoFile {
    source: string;
    scale: number;
    count: number;
    countries: GlobeGeoCountry[];
  }
  interface WorldHistoryFile {
    years: number[];
    gdp: Record<string, (number | null)[]>;
    gini: Record<string, (number | null)[]>;
    tax: Record<string, (number | null)[]>;
  }

  interface Props {
    lang?: Locale;
    grossEur: number;
    selectedIso3: string[];
    onToggleCompare: (iso3: string) => void;
    onOpenProofs?: () => void;
  }

  let {
    lang = 'fr',
    grossEur,
    selectedIso3,
    onToggleCompare,
    onOpenProofs,
  }: Props = $props();

  const isEn = $derived(lang === 'en');
  const isDe = $derived(lang === 'de');
  const isEs = $derived(lang === 'es');
  const L = (fr: string, en: string, de?: string, es?: string) =>
    isEn ? en : isDe ? (de ?? en) : isEs ? (es ?? en) : fr;

  type MetricLens = 'net' | 'lean' | 'tax' | 'gini' | 'gdp';
  let lens = $state<MetricLens>('net');
  let activeIso = $state<string>('FRA');
  let hoveredIso = $state<string | null>(null);
  let tooltipPos = $state<{ x: number; y: number }>({ x: 0, y: 0 });
  let autoSpin = $state(false);
  let geoLoaded = $state(false);
  let geoCount = $state(0);

  // HistoGlobe-style 2000–2024 historical time slider
  let historyData = $state<WorldHistoryFile | null>(null);
  let yearIdx = $state(5); // default latest (2024)
  let playingYears = $state(false);
  let yearTimer: ReturnType<typeof setInterval> | null = null;
  const HISTORY_YEARS = [2000, 2005, 2010, 2015, 2020, 2024];
  const isHistoricalLens = $derived(lens === 'gdp' || lens === 'gini' || lens === 'tax');
  const activeYear = $derived(HISTORY_YEARS[yearIdx] ?? 2024);

  function togglePlayYears() {
    if (playingYears) {
      playingYears = false;
      if (yearTimer) { clearInterval(yearTimer); yearTimer = null; }
      return;
    }
    if (!isHistoricalLens) lens = 'gdp';
    playingYears = true;
    if (yearIdx >= HISTORY_YEARS.length - 1) yearIdx = 0;
    yearTimer = setInterval(() => {
      if (yearIdx >= HISTORY_YEARS.length - 1) {
        yearIdx = 0;
      } else {
        yearIdx = yearIdx + 1;
      }
      needsRedraw = true;
    }, 1100);
  }

  function getHistVal(metric: 'gdp' | 'gini' | 'tax', iso: string): number | undefined {
    if (historyData && yearIdx < HISTORY_YEARS.length - 1) {
      const arr = historyData[metric][iso];
      if (arr && arr[yearIdx] !== null && arr[yearIdx] !== undefined) {
        return arr[yearIdx] as number;
      }
    }
    const c = COUNTRY_BY_ISO3[iso];
    if (!c) return undefined;
    if (metric === 'gdp') return c.gdpPpp;
    if (metric === 'gini') return c.gini;
    return c.tax?.totalTaxGdp ?? c.wbTaxGdp;
  }

  let canvasEl: HTMLCanvasElement | undefined;
  let stageEl: HTMLDivElement | undefined;

  // Camera state (degrees)
  let yaw = 10;       // center longitude
  let pitch = 44;     // center latitude (opens focused on Europe!)
  let zoom = 1.18;
  let targetYaw: number | null = null;
  let targetPitch: number | null = null;
  let targetZoom: number | null = null;
  let velYaw = 0;
  let velPitch = 0;

  let dragging = false;
  let dragMoved = false;
  let lastX = 0;
  let lastY = 0;

  // Parsed geometry in radians for blazing-fast 60fps Canvas projection
  interface ParsedCountry {
    id: string;
    cLon: number;
    cLat: number;
    cLonDeg: number;
    cLatDeg: number;
    rings: { lons: Float32Array; lats: Float32Array; minLon: number; maxLon: number; minLat: number; maxLat: number }[];
    isPin: boolean;
  }

  let parsedCountries: ParsedCountry[] = [];
  let rafId = 0;
  let needsRedraw = true;

  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;

  const LEAN_MAP: Record<string, (typeof worldLeanProofs.countries)[number]> = Object.fromEntries(
    worldLeanProofs.countries.map((c) => [c.iso3, c]),
  );
  const TRAP_ISO3 = new Set(worldLeanProofs.featuredTraps.map((t) => t.iso3));
  const MICRO_PINS = new Set(['SGP', 'HKG', 'MCO', 'AND', 'LUX', 'MLT', 'CYP', 'QAT', 'ARE', 'BHR']);

  // Dynamic net salary map for all 60 detailed countries
  let netMap = $derived.by(() => {
    const m: Record<string, number> = {};
    for (const [iso, c] of Object.entries(COUNTRY_BY_ISO3)) {
      if (c.tax) {
        m[iso] = simulateCountrySalary(c, grossEur).netMonthlyEur;
      }
    }
    return m;
  });

  // Trigger redraw whenever reactive inputs change
  $effect(() => {
    void lens;
    void activeIso;
    void hoveredIso;
    void grossEur;
    void selectedIso3;
    void yearIdx;
    void historyData;
    needsRedraw = true;
  });

  function lerpColor(a: [number, number, number], b: [number, number, number], t: number): string {
    const k = Math.max(0, Math.min(1, t));
    const r = Math.round(a[0] + (b[0] - a[0]) * k);
    const g = Math.round(a[1] + (b[1] - a[1]) * k);
    const bl = Math.round(a[2] + (b[2] - a[2]) * k);
    return `rgb(${r},${g},${bl})`;
  }

  function getCountryFill(iso: string): string {
    const c: WorldCountry | undefined = COUNTRY_BY_ISO3[iso];
    if (!c) return '#1e293b';

    if (lens === 'net') {
      const netMo = netMap[iso];
      if (netMo === undefined) return '#1f2d42';
      const eff = grossEur > 0 ? (netMo * 12) / grossEur : 0.65;
      // eff typically ranges 0.45 (heavy wedge) to 1.00 (0% PIT)
      const t = (eff - 0.5) / 0.48;
      if (t < 0.5) return lerpColor([201, 55, 62], [59, 130, 246], t * 2);
      return lerpColor([59, 130, 246], [16, 185, 129], (t - 0.5) * 2);
    }

    if (lens === 'lean') {
      if (TRAP_ISO3.has(iso)) return '#eab308'; // Gold for proven statutory traps & treaties
      if (LEAN_MAP[iso]) {
        return c.eu27 ? '#10b981' : '#38bdf8'; // Emerald EU-27 / Sky Blue Global Lean 4
      }
      return '#223047';
    }

    if (lens === 'tax') {
      const val = getHistVal('tax', iso);
      if (val === undefined) return '#1c283b';
      const t = (val - 8) / 38;
      if (t < 0.5) return lerpColor([148, 197, 255], [37, 99, 235], t * 2);
      return lerpColor([37, 99, 235], [15, 23, 140], (t - 0.5) * 2);
    }

    if (lens === 'gini') {
      const gv = getHistVal('gini', iso);
      if (gv === undefined) return '#1c283b';
      const t = (gv - 24) / 32;
      if (t < 0.5) return lerpColor([16, 185, 129], [245, 158, 11], t * 2);
      return lerpColor([245, 158, 11], [220, 38, 38], (t - 0.5) * 2);
    }

    // gdp (PPP $)
    const gdp = getHistVal('gdp', iso);
    if (!gdp) return '#1c283b';
    const t = Math.log10(Math.max(1000, gdp) / 2000) / Math.log10(95000 / 2000);
    if (t < 0.5) return lerpColor([51, 65, 85], [14, 165, 233], t * 2);
    return lerpColor([14, 165, 233], [250, 204, 21], (t - 0.5) * 2);
  }

  function flyTo(lonDeg: number, latDeg: number, z: number) {
    autoSpin = false;
    targetYaw = lonDeg;
    targetPitch = Math.max(-72, Math.min(72, latDeg));
    targetZoom = Math.max(0.88, Math.min(2.8, z));
    needsRedraw = true;
  }

  function focusCountry(iso: string) {
    activeIso = iso;
    const pc = parsedCountries.find((p) => p.id === iso);
    if (pc) {
      flyTo(pc.cLonDeg, pc.cLatDeg, Math.max(zoom, 1.45));
    }
  }

  function projectPoint(lon: number, lat: number, yawRad: number, cosP: number, sinP: number) {
    const dLon = lon - yawRad;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const sinD = Math.sin(dLon);
    const cosD = Math.cos(dLon);
    const x = cosLat * sinD;
    const y = cosP * sinLat - sinP * cosLat * cosD;
    const z = sinP * sinLat + cosP * cosLat * cosD;
    return { x, y, z };
  }

  function inverseProject(nx: number, ny: number, yawRad: number, cosP: number, sinP: number): { lonDeg: number; latDeg: number } | null {
    const r2 = nx * nx + ny * ny;
    if (r2 > 1) return null;
    const rho = Math.sqrt(r2);
    if (rho < 1e-6) {
      return { lonDeg: ((yawRad * RAD + 540) % 360) - 180, latDeg: Math.asin(sinP) * RAD };
    }
    const c = Math.asin(Math.min(1, rho));
    const sinC = Math.sin(c);
    const cosC = Math.cos(c);
    const lat = Math.asin(Math.max(-1, Math.min(1, cosC * sinP + (ny * sinC * cosP) / rho)));
    const lon = yawRad + Math.atan2(nx * sinC, rho * cosP * cosC - ny * sinP * sinC);
    let lonDeg = ((lon * RAD + 540) % 360) - 180;
    return { lonDeg, latDeg: lat * RAD };
  }

  function pointInRing(lonDeg: number, latDeg: number, ring: ParsedCountry['rings'][number]): boolean {
    if (lonDeg < ring.minLon || lonDeg > ring.maxLon || latDeg < ring.minLat || latDeg > ring.maxLat) {
      return false;
    }
    const n = ring.lons.length;
    let inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = ring.lons[i] * RAD;
      const yi = ring.lats[i] * RAD;
      const xj = ring.lons[j] * RAD;
      const yj = ring.lats[j] * RAD;
      if ((yi > latDeg) !== (yj > latDeg)) {
        const xInt = ((xj - xi) * (latDeg - yi)) / (yj - yi) + xi;
        if (lonDeg < xInt) inside = !inside;
      }
    }
    return inside;
  }

  function hitTest(clientX: number, clientY: number): string | null {
    if (!canvasEl) return null;
    const rect = canvasEl.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const baseR = Math.min(rect.width, rect.height) * 0.44 * zoom;
    const px = clientX - rect.left;
    const py = clientY - rect.top;

    const yawRad = yaw * DEG;
    const pitchRad = pitch * DEG;
    const cosP = Math.cos(pitchRad);
    const sinP = Math.sin(pitchRad);

    // 1. Check microstate pins first (so Singapore, Hong Kong, Monaco, Luxembourg are easy to hit!)
    for (const pc of parsedCountries) {
      if (!pc.isPin && !MICRO_PINS.has(pc.id)) continue;
      const pr = projectPoint(pc.cLon, pc.cLat, yawRad, cosP, sinP);
      if (pr.z < 0.08) continue;
      const sx = cx + pr.x * baseR;
      const sy = cy - pr.y * baseR;
      if (Math.hypot(px - sx, py - sy) <= 10) {
        return pc.id;
      }
    }

    // 2. Inverse orthographic projection -> point-in-polygon
    const nx = (px - cx) / baseR;
    const ny = (cy - py) / baseR;
    const geo = inverseProject(nx, ny, yawRad, cosP, sinP);
    if (!geo) return null;

    for (const pc of parsedCountries) {
      for (const ring of pc.rings) {
        if (pointInRing(geo.lonDeg, geo.latDeg, ring)) {
          return pc.id;
        }
      }
    }
    return null;
  }

  function drawGlobe() {
    if (!canvasEl) return;
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;

    const rect = canvasEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(260, Math.round(rect.width));
    const h = Math.max(260, Math.round(rect.height));
    if (canvasEl.width !== Math.round(w * dpr) || canvasEl.height !== Math.round(h * dpr)) {
      canvasEl.width = Math.round(w * dpr);
      canvasEl.height = Math.round(h * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) * 0.44 * zoom;

    const yawRad = yaw * DEG;
    const pitchRad = pitch * DEG;
    const cosP = Math.cos(pitchRad);
    const sinP = Math.sin(pitchRad);

    // 1. Subtle deep-space atmospheric halo
    const halo = ctx.createRadialGradient(cx, cy, R * 0.86, cx, cy, R * 1.15);
    halo.addColorStop(0, 'rgba(37, 99, 235, 0.24)');
    halo.addColorStop(0.6, 'rgba(30, 58, 138, 0.08)');
    halo.addColorStop(1, 'rgba(5, 10, 22, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // 2. Ocean Sphere clipped region
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();

    const ocean = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.28, R * 0.08, cx, cy, R * 1.06);
    ocean.addColorStop(0, '#122645');
    ocean.addColorStop(0.55, '#0a162b');
    ocean.addColorStop(1, '#040a16');
    ctx.fillStyle = ocean;
    ctx.fillRect(cx - R - 2, cy - R - 2, R * 2 + 4, R * 2 + 4);

    // 3. Golden-tinted spherical graticule (HistoGlobe homage!)
    ctx.strokeStyle = 'rgba(255, 196, 92, 0.11)';
    ctx.lineWidth = 0.85;
    // Meridians every 30 deg
    for (let lonD = -180; lonD < 180; lonD += 30) {
      const lon = lonD * DEG;
      ctx.beginPath();
      let started = false;
      for (let latD = -85; latD <= 85; latD += 5) {
        const p = projectPoint(lon, latD * DEG, yawRad, cosP, sinP);
        if (p.z > 0) {
          const sx = cx + p.x * R;
          const sy = cy - p.y * R;
          if (!started) { ctx.moveTo(sx, sy); started = true; } else { ctx.lineTo(sx, sy); }
        } else {
          started = false;
        }
      }
      ctx.stroke();
    }
    // Parallels every 30 deg
    for (let latD = -60; latD <= 60; latD += 30) {
      const lat = latD * DEG;
      ctx.beginPath();
      let started = false;
      for (let lonD = -180; lonD <= 180; lonD += 4) {
        const p = projectPoint(lonD * DEG, lat, yawRad, cosP, sinP);
        if (p.z > 0) {
          const sx = cx + p.x * R;
          const sy = cy - p.y * R;
          if (!started) { ctx.moveTo(sx, sy); started = true; } else { ctx.lineTo(sx, sy); }
        } else {
          started = false;
        }
      }
      ctx.stroke();
    }

    // 4. Country polygons (183 countries from HistoGlobe 2024 borders)
    const selectedSet = new Set(selectedIso3);
    for (const pc of parsedCountries) {
      if (pc.rings.length === 0) continue;
      // Fast hemisphere cull on centroid (allow large countries like RUS/USA/CAN always)
      const isActive = pc.id === activeIso;
      const isHover = pc.id === hoveredIso;
      const isPicked = selectedSet.has(pc.id);

      const fill = getCountryFill(pc.id);
      ctx.fillStyle = fill;
      ctx.strokeStyle = isHover
        ? '#fbbf24'
        : isActive
          ? '#ffffff'
          : isPicked
            ? 'rgba(255, 196, 92, 0.85)'
            : 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = isHover ? 1.8 : isActive ? 1.55 : isPicked ? 1.15 : 0.55;

      for (const ring of pc.rings) {
        const n = ring.lons.length;
        let visibleCount = 0;
        const ptsX: number[] = [];
        const ptsY: number[] = [];
        for (let i = 0; i < n; i++) {
          const p = projectPoint(ring.lons[i], ring.lats[i], yawRad, cosP, sinP);
          if (p.z >= 0) {
            visibleCount++;
            ptsX.push(cx + p.x * R);
            ptsY.push(cy - p.y * R);
          } else {
            // Project horizon-side vertices cleanly onto the limb circle
            const len = Math.hypot(p.x, p.y) || 1;
            ptsX.push(cx + (p.x / len) * R);
            ptsY.push(cy - (p.y / len) * R);
          }
        }
        if (visibleCount === 0) continue;

        ctx.beginPath();
        ctx.moveTo(ptsX[0], ptsY[0]);
        for (let i = 1; i < ptsX.length; i++) {
          ctx.lineTo(ptsX[i], ptsY[i]);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // 5. Microstate / Financial Hub interactive pins (SGP, HKG, MCO, AND, LUX, MLT, CYP, QAT, ARE)
    for (const pc of parsedCountries) {
      if (!pc.isPin && !MICRO_PINS.has(pc.id)) continue;
      const p = projectPoint(pc.cLon, pc.cLat, yawRad, cosP, sinP);
      if (p.z < 0.08) continue;
      const sx = cx + p.x * R;
      const sy = cy - p.y * R;
      const isHover = pc.id === hoveredIso;
      const isActive = pc.id === activeIso;
      ctx.beginPath();
      ctx.arc(sx, sy, isHover || isActive ? 5.2 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = getCountryFill(pc.id);
      ctx.fill();
      ctx.lineWidth = isHover || isActive ? 1.8 : 1.1;
      ctx.strokeStyle = isHover ? '#fbbf24' : '#ffffff';
      ctx.stroke();
    }

    // 6. Subtle 3D limb darkening for spherical depth
    const limb = ctx.createRadialGradient(cx - R * 0.18, cy - R * 0.18, R * 0.55, cx, cy, R);
    limb.addColorStop(0, 'rgba(0,0,0,0)');
    limb.addColorStop(0.82, 'rgba(4,10,22,0.16)');
    limb.addColorStop(1, 'rgba(2,6,16,0.52)');
    ctx.fillStyle = limb;
    ctx.fillRect(cx - R - 2, cy - R - 2, R * 2 + 4, R * 2 + 4);

    ctx.restore();

    // 7. Crisp rim border
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 196, 92, 0.32)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  function tick() {
    let changed = false;

    if (targetYaw !== null && targetPitch !== null && targetZoom !== null) {
      const dYaw = ((targetYaw - yaw + 540) % 360) - 180;
      const dPitch = targetPitch - pitch;
      const dZoom = targetZoom - zoom;
      if (Math.abs(dYaw) < 0.08 && Math.abs(dPitch) < 0.08 && Math.abs(dZoom) < 0.004) {
        yaw = targetYaw;
        pitch = targetPitch;
        zoom = targetZoom;
        targetYaw = targetPitch = targetZoom = null;
      } else {
        yaw += dYaw * 0.12;
        pitch += dPitch * 0.12;
        zoom += dZoom * 0.12;
      }
      changed = true;
    } else if (!dragging) {
      if (Math.abs(velYaw) > 0.01 || Math.abs(velPitch) > 0.01) {
        yaw += velYaw;
        pitch = Math.max(-72, Math.min(72, pitch + velPitch));
        velYaw *= 0.92;
        velPitch *= 0.92;
        changed = true;
      } else if (autoSpin && !hoveredIso) {
        yaw = ((yaw + 0.14 + 180) % 360) - 180;
        changed = true;
      }
    }

    if (changed || needsRedraw) {
      needsRedraw = false;
      drawGlobe();
    }
    rafId = requestAnimationFrame(tick);
  }

  function onPointerDown(ev: PointerEvent) {
    if (!canvasEl) return;
    canvasEl.setPointerCapture(ev.pointerId);
    dragging = true;
    dragMoved = false;
    lastX = ev.clientX;
    lastY = ev.clientY;
    targetYaw = targetPitch = targetZoom = null;
    velYaw = velPitch = 0;
  }

  function onPointerMove(ev: PointerEvent) {
    if (!canvasEl) return;
    if (dragging) {
      const dx = ev.clientX - lastX;
      const dy = ev.clientY - lastY;
      if (Math.hypot(dx, dy) > 2) dragMoved = true;
      const sens = 0.32 / Math.max(0.75, zoom);
      yaw = ((yaw - dx * sens + 540) % 360) - 180;
      pitch = Math.max(-72, Math.min(72, pitch + dy * sens));
      velYaw = -dx * sens * 0.55;
      velPitch = dy * sens * 0.55;
      lastX = ev.clientX;
      lastY = ev.clientY;
      needsRedraw = true;
      return;
    }

    const hit = hitTest(ev.clientX, ev.clientY);
    if (hit !== hoveredIso) {
      hoveredIso = hit;
      needsRedraw = true;
    }
    if (hit && stageEl) {
      const sr = stageEl.getBoundingClientRect();
      tooltipPos = {
        x: Math.min(sr.width - 190, Math.max(12, ev.clientX - sr.left + 14)),
        y: Math.min(sr.height - 90, Math.max(12, ev.clientY - sr.top - 12)),
      };
    }
  }

  function onPointerUp(ev: PointerEvent) {
    if (!dragging) return;
    dragging = false;
    if (!dragMoved) {
      const hit = hitTest(ev.clientX, ev.clientY);
      if (hit) {
        activeIso = hit;
        needsRedraw = true;
      }
    }
  }

  function onWheel(ev: WheelEvent) {
    ev.preventDefault();
    const factor = ev.deltaY > 0 ? 0.92 : 1.09;
    zoom = Math.max(0.88, Math.min(2.8, zoom * factor));
    targetYaw = targetPitch = targetZoom = null;
    needsRedraw = true;
  }

  onMount(async () => {
    try {
      const [res, hRes] = await Promise.all([
        fetch('/data/world_globe_geo.json'),
        fetch('/data/world_history.json').catch(() => null),
      ]);
      if (hRes && hRes.ok) {
        historyData = await hRes.json();
      }
      if (res.ok) {
        const data: GlobeGeoFile = await res.json();
        const scale = data.scale || 10;
        parsedCountries = data.countries.map((c) => {
          const rings = c.r.map((flat) => {
            const n = Math.floor(flat.length / 2);
            const lons = new Float32Array(n);
            const lats = new Float32Array(n);
            let minLon = 180, maxLon = -180, minLat = 90, maxLat = -90;
            for (let i = 0; i < n; i++) {
              const lo = flat[i * 2] / scale;
              const la = flat[i * 2 + 1] / scale;
              if (lo < minLon) minLon = lo;
              if (lo > maxLon) maxLon = lo;
              if (la < minLat) minLat = la;
              if (la > maxLat) maxLat = la;
              lons[i] = lo * DEG;
              lats[i] = la * DEG;
            }
            return { lons, lats, minLon, maxLon, minLat, maxLat };
          });
          const cLonDeg = c.c[0] / scale;
          const cLatDeg = c.c[1] / scale;
          return {
            id: c.id,
            cLon: cLonDeg * DEG,
            cLat: cLatDeg * DEG,
            cLonDeg,
            cLatDeg,
            rings,
            isPin: rings.length === 0,
          };
        });
        geoCount = parsedCountries.length;
        geoLoaded = true;
        // Support embed/deep-link query params: ?country=CHE&lens=lean
        if (typeof window !== 'undefined') {
          const qs = new URLSearchParams(window.location.search);
          const qLens = qs.get('lens');
          if (qLens === 'net' || qLens === 'lean' || qLens === 'tax' || qLens === 'gini' || qLens === 'gdp') {
            lens = qLens;
          }
          const qCountry = qs.get('country')?.toUpperCase();
          if (qCountry && COUNTRY_BY_ISO3[qCountry]) {
            focusCountry(qCountry);
          }
        }
        needsRedraw = true;
      }
    } catch {
      // silent fallback
    }
    rafId = requestAnimationFrame(tick);
  });

  onDestroy(() => {
    if (rafId) cancelAnimationFrame(rafId);
    if (yearTimer) clearInterval(yearTimer);
  });

  let activeCountry = $derived(COUNTRY_BY_ISO3[activeIso] ?? COUNTRY_BY_ISO3.FRA);
  let activeSim = $derived(activeCountry?.tax ? simulateCountrySalary(activeCountry, grossEur) : null);
  let activeLean = $derived(LEAN_MAP[activeIso] ?? null);
  let hoveredCountry = $derived(hoveredIso ? COUNTRY_BY_ISO3[hoveredIso] : null);
</script>

<section class="wg-card" aria-label={L('Globe fiscal 3D interactif', 'Interactive 3D Tax Globe')}>
  <div class="wg-toolbar">
    <div class="wg-lenses" role="group" aria-label={L('Couche cartographique', 'Map metric')}>
      <button type="button" class="wg-pill {lens === 'net' ? 'is-active' : ''}" onclick={() => (lens = 'net')}>
        {L('Net en poche', 'Net take-home')}
      </button>
      <button type="button" class="wg-pill {lens === 'lean' ? 'is-active' : ''}" onclick={() => (lens = 'lean')}>
        {L(`Preuves Lean 4 (${worldLeanProofs.countryCount})`, `Lean 4 Proofs (${worldLeanProofs.countryCount})`)}
      </button>
      <button type="button" class="wg-pill {lens === 'tax' ? 'is-active' : ''}" onclick={() => (lens = 'tax')}>
        {L('Impôts (% PIB)', 'Tax (% GDP)')}
      </button>
      <button type="button" class="wg-pill {lens === 'gini' ? 'is-active' : ''}" onclick={() => (lens = 'gini')}>
        {L('Inégalités (Gini)', 'Inequality (Gini)')}
      </button>
      <button type="button" class="wg-pill {lens === 'gdp' ? 'is-active' : ''}" onclick={() => (lens = 'gdp')}>
        {L('PIB / hab. PPA', 'GDP / cap. PPP')}
      </button>
    </div>

    <div class="wg-views">
      <button type="button" class="wg-vbtn" onclick={() => flyTo(10, 47, 1.55)}>{L('Europe', 'Europe')}</button>
      <button type="button" class="wg-vbtn" onclick={() => flyTo(15, 22, 1.0)}>{L('Monde', 'World')}</button>
      <button type="button" class="wg-vbtn" onclick={() => flyTo(-82, 22, 1.08)}>{L('Amériques', 'Americas')}</button>
      <button type="button" class="wg-vbtn" onclick={() => flyTo(104, 22, 1.15)}>{L('Asie', 'Asia')}</button>
      <button type="button" class="wg-vbtn" onclick={() => flyTo(28, 8, 1.12)}>{L('Afrique & MO', 'Africa & ME')}</button>
    </div>
  </div>

  <div class="wg-grid">
    <!-- Left: Interactive 3D Orthographic Globe -->
    <div class="wg-stage" bind:this={stageEl}>
      <canvas
        bind:this={canvasEl}
        class="wg-canvas"
        onpointerdown={onPointerDown}
        onpointermove={onPointerMove}
        onpointerup={onPointerUp}
        onpointercancel={onPointerUp}
        onpointerleave={() => { hoveredIso = null; dragging = false; needsRedraw = true; }}
        onwheel={onWheel}
      ></canvas>

      {#if !geoLoaded}
        <div class="wg-loading">{L('Chargement du globe 3D (183 pays)…', 'Loading 3D globe (183 countries)…')}</div>
      {/if}

      <!-- Floating Zoom & Spin Controls -->
      <div class="wg-float-ctrl">
        <button type="button" class="wg-ic-btn" title={L('Zoomer', 'Zoom in')} onclick={() => { zoom = Math.min(2.8, zoom * 1.2); needsRedraw = true; }}>+</button>
        <button type="button" class="wg-ic-btn" title={L('Dézoomer', 'Zoom out')} onclick={() => { zoom = Math.max(0.88, zoom / 1.2); needsRedraw = true; }}>−</button>
        <button
          type="button"
          class="wg-ic-btn {autoSpin ? 'is-on' : ''}"
          title={L('Rotation automatique', 'Auto-rotate')}
          onclick={() => { autoSpin = !autoSpin; needsRedraw = true; }}
        >↻</button>
      </div>

      <!-- HistoGlobe-style 2000–2024 Time Slider Overlay -->
      {#if isHistoricalLens}
        <div class="wg-timeline">
          <button type="button" class="wg-play-btn" onclick={togglePlayYears} aria-label={playingYears ? 'Pause' : 'Play'}>
            {playingYears ? '⏸' : '▶'}
          </button>
          <span class="wg-yr-badge">{activeYear}</span>
          <input
            type="range"
            min="0"
            max={HISTORY_YEARS.length - 1}
            step="1"
            bind:value={yearIdx}
            aria-label={L('Année historique (2000–2024)', 'Historical year (2000–2024)')}
          />
          <span class="wg-yr-end">2000–2024</span>
        </div>
      {/if}

      <!-- Legend overlay -->
      <div class="wg-legend">
        {#if lens === 'net'}
          <span class="wg-leg-item"><i style="background:#ef4444;"></i>{L('Prélèvements élevés', 'High wedge')}</span>
          <span class="wg-leg-item"><i style="background:#3b82f6;"></i>{L('Médian', 'Mid')}</span>
          <span class="wg-leg-item"><i style="background:#10b981;"></i>{L('Net élevé', 'High net')}</span>
        {:else if lens === 'lean'}
          <span class="wg-leg-item"><i style="background:#10b981;"></i>{L('UE-27 Lean 4', 'EU-27 Lean 4')}</span>
          <span class="wg-leg-item"><i style="background:#38bdf8;"></i>{L('Monde Lean 4', 'Global Lean 4')}</span>
          <span class="wg-leg-item"><i style="background:#eab308;"></i>{L('Piège / Traité prouvé', 'Proven Trap/Treaty')}</span>
        {:else if lens === 'tax'}
          <span class="wg-leg-item"><i style="background:#93c5fd;"></i>{L('Faible (~10 %)', 'Low (~10%)')}</span>
          <span class="wg-leg-item"><i style="background:#2563eb;"></i>{L('Moyen (~28 %)', 'Mid (~28%)')}</span>
          <span class="wg-leg-item"><i style="background:#1e3a8a;"></i>{L('Élevé (> 40 %)', 'High (>40%)')}</span>
        {:else if lens === 'gini'}
          <span class="wg-leg-item"><i style="background:#10b981;"></i>{L('Égalitaire (< 28)', 'Equal (<28)')}</span>
          <span class="wg-leg-item"><i style="background:#f59e0b;"></i>{L('Intermédiaire (35)', 'Mid (35)')}</span>
          <span class="wg-leg-item"><i style="background:#dc2626;"></i>{L('Inégalitaire (> 48)', 'Unequal (>48)')}</span>
        {:else}
          <span class="wg-leg-item"><i style="background:#475569;"></i>{L('< $10k PPA', '< $10k PPP')}</span>
          <span class="wg-leg-item"><i style="background:#0ea5e9;"></i>{L('$35k PPA', '$35k PPP')}</span>
          <span class="wg-leg-item"><i style="background:#facc15;"></i>{L('> $75k PPA', '> $75k PPP')}</span>
        {/if}
      </div>

      <!-- Hover Tooltip -->
      {#if hoveredCountry}
        <div class="wg-tooltip" style={`left:${tooltipPos.x}px; top:${tooltipPos.y}px;`}>
          <strong>{countryFlag(hoveredCountry.iso2)} {getCountryName(hoveredCountry, lang)}</strong>
          {#if netMap[hoveredCountry.iso3] !== undefined}
            <span>{L('Net', 'Net')}: {fmtEur(netMap[hoveredCountry.iso3], lang, 0)}/m · {LEAN_MAP[hoveredCountry.iso3] ? 'Lean 4 ✓' : ''}</span>
          {:else}
            <span>{hoveredCountry.gdpPpp ? `$${fmtNum(hoveredCountry.gdpPpp, lang)} PPA` : 'World Bank'} {hoveredCountry.gini ? `· Gini ${hoveredCountry.gini.toFixed(1)}` : ''}</span>
          {/if}
        </div>
      {/if}
    </div>

    <!-- Right: Live Clicked-Country Inspector Panel -->
    <aside class="wg-side">
      <div class="wg-side-head">
        <span class="wg-side-flag" aria-hidden="true">{countryFlag(activeCountry.iso2)}</span>
        <div>
          <h3>{getCountryName(activeCountry, lang)}</h3>
          <div class="wg-side-badges">
            {#if activeCountry.eu27}<span class="wg-badge is-blue">{L('UE-27', 'EU-27')}</span>{/if}
            {#if activeCountry.oecd}<span class="wg-badge">{L('OCDE', 'OECD')}</span>{/if}
            {#if activeLean}
              <a href={activeLean.url} target="_blank" rel="noopener noreferrer" class="wg-badge is-green">
                Lean 4 ✓ ↗
              </a>
            {/if}
          </div>
        </div>
      </div>

      {#if activeSim}
        <div class="wg-kpi-box">
          <div class="wg-kpi-main">
            <span>{L(`Net estimé (${fmtEur(grossEur, lang, 0)} brut)`, `Est. net (${fmtEur(grossEur, lang, 0)} gross)`)}</span>
            <strong>{fmtEur(activeSim.netMonthlyEur, lang, 0)}<em>/m</em></strong>
          </div>
          <div class="wg-kpi-row">
            <span>{L('Pouvoir d’achat (PPA FR)', 'FR PPP purchasing power')}</span>
            <strong>{fmtEur(activeSim.netMonthlyPppFrEur, lang, 0)}/m</strong>
          </div>
          <div class="wg-kpi-row">
            <span>{L('Coin fiscal (sal. + pat.)', 'Total labor tax wedge')}</span>
            <strong>{activeSim.taxWedgePct.toFixed(1)}&#8239;%</strong>
          </div>
          <div class="wg-kpi-row">
            <span>{L('TVA · IS · Plus-value', 'VAT · CIT · CGT')}</span>
            <strong>{activeCountry.tax?.vat}&#8239;% · {activeCountry.tax?.cit}&#8239;% · {activeCountry.tax?.cgt}&#8239;%</strong>
          </div>
          <div class="wg-kpi-row">
            <span>{L('Salaire net médian local', 'Local median net wage')}</span>
            <strong>{fmtEur(activeCountry.tax?.medNetMo ?? 0, lang, 0)}/m</strong>
          </div>
        </div>
      {:else}
        <div class="wg-kpi-box">
          <div class="wg-kpi-row">
            <span>{L('PIB / habitant (PPA)', 'GDP / capita (PPP)')}</span>
            <strong>{activeCountry.gdpPpp ? `$${fmtNum(activeCountry.gdpPpp, lang)}` : '—'}</strong>
          </div>
          <div class="wg-kpi-row">
            <span>{L('Recettes fiscales (% PIB)', 'Tax revenue (% GDP)')}</span>
            <strong>{activeCountry.wbTaxGdp !== undefined ? `${activeCountry.wbTaxGdp.toFixed(1)}\u202f%` : '—'}</strong>
          </div>
          <div class="wg-kpi-row">
            <span>{L('Inégalités (Gini)', 'Inequality (Gini)')}</span>
            <strong>{activeCountry.gini !== undefined ? activeCountry.gini.toFixed(1) : '—'}</strong>
          </div>
          <div class="wg-kpi-row">
            <span>{L('Espérance de vie', 'Life expectancy')}</span>
            <strong>{activeCountry.lifeExp !== undefined ? `${activeCountry.lifeExp.toFixed(1)} ${L('ans', 'yrs')}` : '—'}</strong>
          </div>
        </div>
      {/if}

      {#if activeLean}
        <div class="wg-statute">
          <div class="wg-statute-head">
            <span>{L('Texte légal prouvé en Lean 4', 'Lean 4 Verified Statute')}</span>
            <a href={activeLean.officialUrl} target="_blank" rel="noopener noreferrer">{activeLean.officialLabel} ↗</a>
          </div>
          <p>{activeLean.statutorySource}</p>
        </div>
      {/if}

      <div class="wg-side-actions">
        {#if activeCountry.tax}
          {@const inComp = selectedIso3.includes(activeCountry.iso3)}
          <button
            type="button"
            class="btn {inComp ? 'btn-ghost' : 'btn-primary'} wg-act-btn"
            onclick={() => onToggleCompare(activeCountry.iso3)}
          >
            {inComp ? L('✓ Dans la comparaison', '✓ In comparison') : L('+ Ajouter à la comparaison', '+ Add to comparison')}
          </button>
          <a href={countryPagePath(activeCountry, lang)} class="btn btn-ghost wg-act-btn">
            {L(`Fiche complète ${getCountryName(activeCountry, lang)} →`, `Full ${getCountryName(activeCountry, lang)} dossier →`)}
          </a>
        {/if}
        {#if activeLean && onOpenProofs}
          <button type="button" class="btn btn-ghost wg-act-btn" onclick={onOpenProofs}>
            {L(`Voir les ${worldLeanProofs.theoremCount} théorèmes Lean 4 →`, `View all ${worldLeanProofs.theoremCount} Lean 4 theorems →`)}
          </button>
        {/if}
      </div>

      <div class="wg-quick-jump">
        <span>{L('Accès rapide :', 'Jump to:')}</span>
        {#each ['FRA', 'DEU', 'CHE', 'GBR', 'USA', 'SGP', 'HKG', 'MCO', 'ARE'] as code}
          <button
            type="button"
            class="wg-qbtn {activeIso === code ? 'is-cur' : ''}"
            onclick={() => focusCountry(code)}
          >
            {countryFlag(COUNTRY_BY_ISO3[code]?.iso2 ?? 'FR')} {code}
          </button>
        {/each}
      </div>

      <p class="wg-credit">
        {L(
          `Glissez pour tourner · Molette pour zoomer · Frontières 2024 (${geoCount || 183} pays) issues d’`,
          `Drag to rotate · Scroll to zoom · 2024 borders (${geoCount || 183} countries) from `,
        )}<a href="https://histoglobe.staging.inklura.fr/" target="_blank" rel="noopener noreferrer">Histoglobe</a>.
      </p>
    </aside>
  </div>
</section>

<style>
  .wg-card {
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    padding: 14px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    container-type: inline-size;
  }
  .wg-toolbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .wg-lenses, .wg-views {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .wg-pill {
    padding: 5px 10px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--text-soft);
    font-family: var(--sans);
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.12s ease;
  }
  .wg-pill:hover { border-color: var(--blue); color: var(--text); }
  .wg-pill.is-active {
    background: var(--blue);
    border-color: var(--blue);
    color: #fff;
  }
  .wg-vbtn {
    padding: 4px 8px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: transparent;
    color: var(--text-soft);
    font-family: var(--mono);
    font-size: 0.7rem;
    cursor: pointer;
  }
  .wg-vbtn:hover { border-color: var(--blue); color: var(--blue); }

  .wg-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(260px, 0.85fr);
    gap: 14px;
    align-items: stretch;
  }
  @container (max-width: 780px) {
    .wg-grid { grid-template-columns: 1fr; }
  }

  .wg-stage {
    position: relative;
    min-height: 440px;
    border-radius: 8px;
    overflow: hidden;
    background: radial-gradient(circle at 50% 48%, #0c172b 0%, #050a14 100%);
    border: 1px solid rgba(255, 196, 92, 0.18);
  }
  .wg-canvas {
    display: block;
    width: 100%;
    height: 100%;
    min-height: 440px;
    cursor: grab;
    touch-action: none;
  }
  .wg-canvas:active { cursor: grabbing; }
  .wg-loading {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #cbd5e1;
    font-family: var(--mono);
    font-size: 0.78rem;
    pointer-events: none;
  }

  .wg-float-ctrl {
    position: absolute;
    top: 10px;
    right: 10px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .wg-ic-btn {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    background: rgba(10, 20, 38, 0.82);
    color: #f1f5f9;
    font-family: var(--mono);
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .wg-ic-btn:hover { border-color: #fbbf24; color: #fbbf24; }
  .wg-ic-btn.is-on { background: #000091; border-color: #60a5fa; }

  .wg-legend {
    position: absolute;
    bottom: 10px;
    left: 10px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 5px 9px;
    border-radius: 6px;
    background: rgba(6, 12, 24, 0.8);
    border: 1px solid rgba(255, 255, 255, 0.12);
    font-size: 0.68rem;
    color: #e2e8f0;
    pointer-events: none;
  }
  .wg-timeline {
    position: absolute;
    top: 10px;
    left: 10px;
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 5px 10px;
    border-radius: 7px;
    background: rgba(6, 12, 24, 0.86);
    border: 1px solid rgba(255, 196, 92, 0.35);
    color: #f8fafc;
    font-family: var(--mono);
    font-size: 0.72rem;
  }
  .wg-play-btn {
    border: none;
    background: #ffc45c;
    color: #050a14;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    font-size: 10px;
    font-weight: 700;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .wg-yr-badge {
    font-weight: 700;
    color: #ffc45c;
    min-width: 34px;
  }
  .wg-timeline input[type='range'] {
    width: 96px;
    accent-color: #ffc45c;
    cursor: pointer;
  }
  .wg-yr-end {
    font-size: 0.64rem;
    color: #94a3b8;
  }
  .wg-leg-item { display: inline-flex; align-items: center; gap: 5px; }
  .wg-leg-item i { display: inline-block; width: 9px; height: 9px; border-radius: 2px; }

  .wg-tooltip {
    position: absolute;
    z-index: 5;
    padding: 7px 10px;
    border-radius: 6px;
    background: rgba(6, 12, 24, 0.94);
    border: 1px solid rgba(255, 196, 92, 0.45);
    color: #f8fafc;
    pointer-events: none;
    max-width: 210px;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.38);
  }
  .wg-tooltip strong { display: block; font-size: 0.78rem; line-height: 1.25; }
  .wg-tooltip span { display: block; font-family: var(--mono); font-size: 0.68rem; color: #cbd5e1; margin-top: 2px; }

  .wg-side {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--bg);
  }
  .wg-side-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .wg-side-flag { font-size: 1.8rem; line-height: 1; }
  .wg-side-head h3 { margin: 0 0 4px; font-size: 1.05rem; line-height: 1.2; }
  .wg-side-badges { display: flex; flex-wrap: wrap; gap: 4px; }
  .wg-badge {
    font-family: var(--mono);
    font-size: 0.66rem;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--surface-2);
    color: var(--text-soft);
    text-decoration: none;
  }
  .wg-badge.is-blue { background: rgba(0, 0, 145, 0.08); color: var(--blue); }
  .wg-badge.is-green { background: rgba(15, 107, 75, 0.12); color: var(--green); }
  .wg-badge.is-green:hover { background: rgba(15, 107, 75, 0.22); }

  .wg-kpi-box {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 11px;
    border-radius: 7px;
    background: var(--surface);
    border: 1px solid var(--border);
  }
  .wg-kpi-main {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--border);
  }
  .wg-kpi-main span { font-size: 0.74rem; color: var(--text-soft); }
  .wg-kpi-main strong { font-family: var(--serif); font-size: 1.35rem; color: var(--text); }
  .wg-kpi-main em { font-style: normal; font-size: 0.8rem; color: var(--muted); }
  .wg-kpi-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    font-size: 0.76rem;
  }
  .wg-kpi-row span { color: var(--muted); }
  .wg-kpi-row strong { font-family: var(--mono); color: var(--text); white-space: nowrap; }

  .wg-statute {
    padding: 8px 10px;
    border-radius: 6px;
    background: rgba(15, 107, 75, 0.05);
    border: 1px solid rgba(15, 107, 75, 0.18);
  }
  .wg-statute-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 4px 8px;
    margin-bottom: 3px;
  }
  .wg-statute-head span {
    font-family: var(--mono);
    font-size: 0.66rem;
    font-weight: 700;
    color: var(--green);
  }
  .wg-statute-head a {
    font-family: var(--mono);
    font-size: 0.66rem;
    font-weight: 600;
    color: var(--blue);
    text-decoration: none;
  }
  .wg-statute-head a:hover { text-decoration: underline; }
  .wg-statute p { margin: 0; font-size: 0.74rem; color: var(--text-soft); line-height: 1.38; }

  .wg-side-actions { display: flex; flex-direction: column; gap: 6px; }
  .wg-act-btn { width: 100%; justify-content: center; font-size: 0.79rem; padding: 7px 10px; }

  .wg-quick-jump {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    padding-top: 6px;
    border-top: 1px solid var(--border);
  }
  .wg-quick-jump span { font-size: 0.7rem; color: var(--muted); margin-right: 2px; }
  .wg-qbtn {
    padding: 2px 6px;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--surface);
    font-family: var(--mono);
    font-size: 0.67rem;
    color: var(--text-soft);
    cursor: pointer;
  }
  .wg-qbtn:hover, .wg-qbtn.is-cur { border-color: var(--blue); color: var(--blue); font-weight: 700; }

  .wg-credit {
    margin: auto 0 0;
    font-size: 0.69rem;
    color: var(--muted);
    line-height: 1.4;
  }
  .wg-credit a { color: var(--blue); text-decoration: none; }
  .wg-credit a:hover { text-decoration: underline; }

  @media (max-width: 640px) {
    .wg-stage, .wg-canvas { min-height: 310px; height: 310px; }
  }
</style>
