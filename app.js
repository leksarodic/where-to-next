/* Where to Next — a static, shareable flight-following page. */
(() => {
  'use strict';

  const RAD = Math.PI / 180;
  const EARTH_KM = 6371.0088;
  const PLANE_PATH =
    'M21 16v-2l-8-5V3.5C13 2.67 12.33 2 11.5 2S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z';

  const API = {
    route: 'https://api.adsbdb.com/v0/callsign/',
    liveBase: 'https://api.adsb.lol/v2/',
    airlabs: 'https://airlabs.co/api/v9/flight',
    proxy: 'https://proxy.cors.dev/',
  };

  const DATA = {
    tz: './data/airport-tz.json',
    airlines: './data/airlines.json',
    land: './data/land.json',
    borders: './data/borders.json',
  };

  const LS = {
    key: 'wheretonext.airlabs.key',
  };

  const TYPE_NAMES = {
    A19N: 'Airbus A319neo',
    A20N: 'Airbus A320neo',
    A21N: 'Airbus A321neo',
    A318: 'Airbus A318',
    A319: 'Airbus A319',
    A320: 'Airbus A320',
    A321: 'Airbus A321',
    A332: 'Airbus A330-200',
    A333: 'Airbus A330-300',
    A339: 'Airbus A330-900',
    A343: 'Airbus A340-300',
    A346: 'Airbus A340-600',
    A359: 'Airbus A350-900',
    A35K: 'Airbus A350-1000',
    B37M: 'Boeing 737 MAX 7',
    B38M: 'Boeing 737 MAX 8',
    B39M: 'Boeing 737 MAX 9',
    B734: 'Boeing 737-400',
    B735: 'Boeing 737-500',
    B736: 'Boeing 737-600',
    B737: 'Boeing 737-700',
    B738: 'Boeing 737-800',
    B739: 'Boeing 737-900',
    B741: 'Boeing 747-100',
    B742: 'Boeing 747-200',
    B743: 'Boeing 747-300',
    B744: 'Boeing 747-400',
    B748: 'Boeing 747-8',
    B752: 'Boeing 757-200',
    B753: 'Boeing 757-300',
    B762: 'Boeing 767-200',
    B763: 'Boeing 767-300',
    B764: 'Boeing 767-400',
    B772: 'Boeing 777-200',
    B773: 'Boeing 777-300',
    B77L: 'Boeing 777-200LR',
    B77W: 'Boeing 777-300ER',
    B788: 'Boeing 787-8',
    B789: 'Boeing 787-9',
    B78X: 'Boeing 787-10',
    BCS1: 'Airbus A220-100',
    BCS3: 'Airbus A220-300',
    CRJ2: 'Bombardier CRJ-200',
    CRJ7: 'Bombardier CRJ-700',
    CRJ9: 'Bombardier CRJ-900',
    CRJX: 'Bombardier CRJ-1000',
    E170: 'Embraer E170',
    E175: 'Embraer E175',
    E190: 'Embraer E190',
    E195: 'Embraer E195',
    E290: 'Embraer E190-E2',
    E295: 'Embraer E195-E2',
    AT72: 'ATR 72',
    AT75: 'ATR 72-500',
    AT76: 'ATR 72-600',
    DH8D: 'Dash 8 Q400',
    C172: 'Cessna 172',
    C208: 'Cessna Caravan',
    PC12: 'Pilatus PC-12',
  };

  /* A tiny correction table for airline codes whose old ICAO code is still
     in some public route databases. Keys are IATA codes. */
  const AIRLINE_FIXES = {
    JU: { icao: 'ASL', name: 'Air Serbia' },
    PC: { icao: 'PGT', name: 'Pegasus Airlines' },
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const el = {
    body: document.body,
    searchView: $('#search-view'),
    how: $('#how'),
    result: $('#result'),
    form: $('#search-form'),
    flight: $('#flight'),
    date: $('#date'),
    formError: $('#form-error'),
    sheet: $('#sheet'),
    resultTitle: $('#result-title'),
    rFlight: $('#r-flight'),
    rAirline: $('#r-airline'),
    rDate: $('#r-date'),
    rStatus: $('#r-status'),
    rStatusText: $('#r-status-text'),
    rStatusSub: $('#r-status-sub'),
    rAnnounce: $('#r-announce'),
    rOrigin: $('#r-origin'),
    rDest: $('#r-dest'),
    rOriginCity: $('#r-origin-city'),
    rDestCity: $('#r-dest-city'),
    rDepTime: $('#r-dep-time'),
    rArrTime: $('#r-arr-time'),
    rProgress: $('#r-progress'),
    rTrackPlane: $('#r-track-plane'),
    rTrackLabel: $('#r-track-label'),
    map: $('#map'),
    mapSvg: $('#map-svg'),
    mapMarkers: $('#map-markers'),
    mapEmpty: $('#map-empty'),
    rHudMain: $('#r-hud-main'),
    rUpdated: $('#r-updated'),
    rScale: $('#r-scale'),
    dDep: $('#d-dep'),
    dDepSub: $('#d-dep-sub'),
    dArr: $('#d-arr'),
    dArrSub: $('#d-arr-sub'),
    dAircraft: $('#d-aircraft'),
    dAircraftSub: $('#d-aircraft-sub'),
    dDistance: $('#d-distance'),
    dDistanceSub: $('#d-distance-sub'),
    details: $('.details'),
    nudge: $('#times-nudge'),
    signalNudge: $('#signal-nudge'),
    lookupLinks: $$('[data-lookup]'),
    rSource: $('#r-source'),
    errorPanel: $('#error-panel'),
    errorTitle: $('#error-title'),
    errorBody: $('#error-body'),
    errorRetry: $('#error-retry'),
    errorNew: $('#error-new'),
    newSearch: $('#new-search'),
    copy: $('#copy-link'),
    share: $('#share-link'),
    editTimes: $('#edit-times'),
    aboutDialog: $('#about-dialog'),
    detailsDialog: $('#details-dialog'),
    detailsForm: $('#details-form'),
    lblDep: $('#lbl-dep'),
    lblArr: $('#lbl-arr'),
    inDep: $('#in-dep'),
    inArr: $('#in-arr'),
    inDepTerminal: $('#in-dep-terminal'),
    inDepGate: $('#in-dep-gate'),
    inArrTerminal: $('#in-arr-terminal'),
    inArrGate: $('#in-arr-gate'),
    inCallsign: $('#in-callsign'),
    callsignDetails: $('#callsign-details'),
    detailsError: $('#details-error'),
    keyForm: $('#key-form'),
    inKey: $('#in-key'),
    keyStatus: $('#key-status'),
    clearKey: $('#clear-key'),
    toast: $('#toast'),
  };

  const state = {
    view: 'search',
    flight: null,
    date: null,
    route: null,
    routeMissing: false,
    callsign: null,
    pinnedCallsign: null,
    depUtc: null,
    arrUtc: null,
    depTerminal: '',
    depGate: '',
    arrTerminal: '',
    arrGate: '',
    timesSource: null,
    live: null,
    airlabsLive: null,
    airlabsHex: '',
    airlabsReg: '',
    aircraftModel: '',
    aircraftReg: '',
    keyBad: false,
    loading: false,
    liveLoading: false,
    liveError: false,
    error: null,
    lastLiveAt: 0,
    mapSig: '',
  };

  const cache = {
    tz: null,
    airlines: null,
    land: null,
    borders: null,
    landRings: null,
    borderLines: null,
    promises: {},
  };

  let runId = 0;
  let tickTimer = null;
  let toastTimer = null;
  let lastAnnounced = '';

  /* ------------------------------------------------------------------ */
  /* Small helpers                                                       */
  /* ------------------------------------------------------------------ */

  const numFmt = new Intl.NumberFormat('en-US');

  function fmtNum(n) {
    return numFmt.format(Math.round(n));
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function num(v) {
    const n = typeof v === 'number' ? v : parseFloat(v);
    return Number.isFinite(n) ? n : null;
  }

  function clamp(n, lo, hi) {
    return Math.min(hi, Math.max(lo, n));
  }

  function clean(v, max = 40) {
    return String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  }

  function storageGet(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* private mode or a full quota: the page still works */
    }
  }

  function storageRemove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }

  function cacheGet(key, ttl) {
    const raw = storageGet('wtn.' + key);
    if (!raw) return undefined;
    try {
      const box = JSON.parse(raw);
      if (box && typeof box.t === 'number' && Date.now() - box.t < ttl) return box.v;
    } catch {
      /* ignore a broken cache entry */
    }
    return undefined;
  }

  function cacheSet(key, value) {
    storageSet('wtn.' + key, JSON.stringify({ t: Date.now(), v: value }));
  }

  async function requestJson(url, { timeout = 12000 } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (res.status === 404) return null;
      if (!res.ok) {
        const problem = res.headers.get('X-Cors-Error');
        const error = new Error(problem || 'HTTP ' + res.status);
        error.status = res.status;
        throw error;
      }
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function getJson(url, { timeout = 12000, viaProxy = false, proxyFallback = false } = {}) {
    if (viaProxy) {
      try {
        return await requestJson(API.proxy + url, { timeout });
      } catch {
        return requestJson(url, { timeout });
      }
    }
    try {
      return await requestJson(url, { timeout });
    } catch (error) {
      if (!proxyFallback) throw error;
      return requestJson(API.proxy + url, { timeout });
    }
  }

  function todayYmd() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function isYmd(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
    return !Number.isNaN(new Date(value + 'T12:00:00Z').getTime());
  }

  function ymdInTz(date, tz) {
    const p = partsInTz(date, tz);
    return `${p.y}-${pad2(p.m)}-${pad2(p.d)}`;
  }

  function dayLabelFromYmd(ymd, withYear = false) {
    const d = new Date(ymd + 'T12:00:00Z');
    const label = formatDay(d, 'UTC');
    return withYear ? `${label} ${ymd.slice(0, 4)}` : label;
  }

  function yearOfYmd(ymd) {
    return Number(String(ymd).slice(0, 4));
  }

  function displayFlight(flight) {
    return `${flight.code} ${flight.num}`;
  }

  function parseFlight(raw) {
    const s = String(raw || '')
      .toUpperCase()
      .replace(/[\s\-–—]/g, '');
    // ICAO airline codes are three letters; IATA codes are two characters.
    // Prefer the three-letter form only when all three are letters, so LH400
    // does not become code "LH4" and number "00".
    const m =
      s.match(/^([A-Z]{3})(\d{1,4}[A-Z]{0,2})$/) ||
      s.match(/^([A-Z0-9]{2})(\d{1,4}[A-Z]{0,2})$/);
    if (!m || !/[A-Z]/.test(m[1])) return null;
    const number = m[2].replace(/^0+(?=\d)/, '');
    return { input: m[1] + number, code: m[1], num: number };
  }

  /* ------------------------------------------------------------------ */
  /* Time zones                                                          */
  /* ------------------------------------------------------------------ */

  function partsInTz(date, tz) {
    const opts = {
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    };
    if (tz) opts.timeZone = tz;
    let fmt;
    try {
      fmt = new Intl.DateTimeFormat('en-GB', opts);
    } catch {
      fmt = new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: undefined });
    }
    const out = {};
    for (const part of fmt.formatToParts(date)) {
      if (part.type !== 'literal') out[part.type] = part.value;
    }
    return {
      y: Number(out.year),
      m: Number(out.month),
      d: Number(out.day),
      h: Number(out.hour),
      mi: Number(out.minute),
      s: Number(out.second),
    };
  }

  function tzOffsetMs(date, tz) {
    const p = partsInTz(date, tz);
    const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s);
    return asUtc - Math.floor(date.getTime() / 1000) * 1000;
  }

  function localToUtc(ymd, hm, tz) {
    const [y, m, d] = ymd.split('-').map(Number);
    const [h, mi] = hm.split(':').map(Number);
    const base = Date.UTC(y, m - 1, d, h, mi);
    if (!tz) return new Date(y, m - 1, d, h, mi);
    let stamp = base;
    for (let i = 0; i < 3; i += 1) {
      const offset = tzOffsetMs(new Date(stamp), tz);
      stamp = base - offset;
    }
    return new Date(stamp);
  }

  function formatTime(date, tz) {
    if (!date) return '—';
    const opts = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    if (tz) opts.timeZone = tz;
    try {
      return new Intl.DateTimeFormat('en-GB', opts).format(date);
    } catch {
      return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
    }
  }

  function formatDay(date, tz) {
    if (!date) return '';
    const opts = { weekday: 'short', day: 'numeric', month: 'short' };
    if (tz) opts.timeZone = tz;
    let formatter;
    try {
      formatter = new Intl.DateTimeFormat('en-GB', opts);
    } catch {
      formatter = new Intl.DateTimeFormat('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });
    }
    const parts = formatter.formatToParts(date);
    const read = (type) => (parts.find((part) => part.type === type) || {}).value || '';
    return `${read('weekday')} ${read('day')} ${read('month')}`;
  }

  function timeWithDay(date, tz, depDate, depTz) {
    if (!date) return '—';
    const day = formatTime(date, tz);
    if (depDate && ymdInTz(date, tz) !== ymdInTz(depDate, depTz)) {
      const opts = { weekday: 'short' };
      if (tz) opts.timeZone = tz;
      const weekday = new Intl.DateTimeFormat('en-GB', opts).format(date);
      return `${weekday} ${day}`;
    }
    return day;
  }

  function toLocalInput(date, tz) {
    if (!date) return '';
    const p = partsInTz(date, tz);
    return `${p.y}-${pad2(p.m)}-${pad2(p.d)}T${pad2(p.h)}:${pad2(p.mi)}`;
  }

  function parseLocalInput(value, tz) {
    const m = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
    if (!m) return null;
    return localToUtc(`${m[1]}-${m[2]}-${m[3]}`, `${m[4]}:${m[5]}`, tz);
  }

  function durationText(ms) {
    const totalMinutes = Math.max(0, Math.round(Math.abs(ms) / 60000));
    if (totalMinutes < 1) return 'less than a minute';
    if (totalMinutes < 60) return `${totalMinutes} min`;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours < 24) return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
    const days = Math.floor(hours / 24);
    const rest = hours % 24;
    return rest ? `${days}d ${rest}h` : `${days}d`;
  }

  function agoText(seconds) {
    if (!Number.isFinite(seconds)) return '';
    if (seconds < 12) return 'just now';
    if (seconds < 60) return `${Math.round(seconds)}s ago`;
    if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.round(seconds / 3600)}h ago`;
    return `${Math.round(seconds / 86400)}d ago`;
  }

  function dateDistanceDays(a, b) {
    const da = new Date(a + 'T12:00:00Z').getTime();
    const db = new Date(b + 'T12:00:00Z').getTime();
    return Math.abs(da - db) / 86400000;
  }

  /* ------------------------------------------------------------------ */
  /* Data loading                                                        */
  /* ------------------------------------------------------------------ */

  async function loadTz() {
    if (cache.tz) return cache.tz;
    if (!cache.promises.tz) {
      cache.promises.tz = getJson(DATA.tz)
        .then((data) => {
          cache.tz = data && typeof data === 'object' ? data : {};
          return cache.tz;
        })
        .catch(() => {
          cache.tz = {};
          return cache.tz;
        });
    }
    return cache.promises.tz;
  }

  async function loadAirlines() {
    if (cache.airlines) return cache.airlines;
    if (!cache.promises.airlines) {
      cache.promises.airlines = getJson(DATA.airlines)
        .then((data) => {
          cache.airlines = data && typeof data === 'object' ? data : {};
          return cache.airlines;
        })
        .catch(() => {
          cache.airlines = {};
          return cache.airlines;
        });
    }
    return cache.promises.airlines;
  }

  function tzFor(...codes) {
    if (!cache.tz) return null;
    for (const code of codes) {
      if (code && cache.tz[code]) return cache.tz[code];
    }
    return null;
  }

  function prepRing(points) {
    if (!Array.isArray(points) || points.length < 3) return null;
    let minLon = 180;
    let maxLon = -180;
    let minLat = 90;
    let maxLat = -90;
    const cleanPoints = [];
    for (const point of points) {
      if (!Array.isArray(point) || point.length < 2) continue;
      const lon = num(point[0]);
      const lat = num(point[1]);
      if (lon == null || lat == null) continue;
      cleanPoints.push([lon, lat]);
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
    if (cleanPoints.length < 3) return null;
    return { points: cleanPoints, minLon, maxLon, minLat, maxLat };
  }

  function prepLine(points) {
    if (!Array.isArray(points) || points.length < 2) return null;
    let minLon = 180;
    let maxLon = -180;
    let minLat = 90;
    let maxLat = -90;
    const cleanPoints = [];
    for (const point of points) {
      if (!Array.isArray(point) || point.length < 2) continue;
      const lon = num(point[0]);
      const lat = num(point[1]);
      if (lon == null || lat == null) continue;
      cleanPoints.push([lon, lat]);
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
    if (cleanPoints.length < 2) return null;
    return { points: cleanPoints, minLon, maxLon, minLat, maxLat };
  }

  function ensureMapData() {
    if (cache.landRings) return Promise.resolve();
    if (!cache.promises.map) {
      cache.promises.map = Promise.all([
        getJson(DATA.land).catch(() => []),
        getJson(DATA.borders).catch(() => []),
      ]).then(([land, borders]) => {
        cache.land = Array.isArray(land) ? land : [];
        cache.borders = Array.isArray(borders) ? borders : [];
        cache.landRings = cache.land.map(prepRing).filter(Boolean);
        cache.borderLines = cache.borders.map(prepLine).filter(Boolean);
      });
    }
    return cache.promises.map;
  }

  /* ------------------------------------------------------------------ */
  /* Route lookup                                                        */
  /* ------------------------------------------------------------------ */

  function normAirport(airport) {
    if (!airport) return null;
    return {
      iata: clean(airport.iata_code, 3) || '',
      icao: clean(airport.icao_code, 4) || '',
      name: clean(airport.name, 80) || '',
      city: clean(airport.municipality, 48) || '',
      country: clean(airport.country_name, 40) || '',
      lat: num(airport.latitude),
      lon: num(airport.longitude),
    };
  }

  function normalizeRoute(route, flight) {
    if (!route) return null;
    const fix = flight && flight.code.length === 2 ? AIRLINE_FIXES[flight.code] : null;
    const airline = route.airline
      ? {
          name: fix ? fix.name : clean(route.airline.name, 48),
          icao: fix ? fix.icao : clean(route.airline.icao, 3),
          iata: clean(route.airline.iata, 2),
        }
      : null;
    return {
      airline,
      callsignIcao: clean(route.callsign_icao, 10) || null,
      origin: normAirport(route.origin),
      destination: normAirport(route.destination),
      source: 'adsbdb',
    };
  }

  async function fetchRoute(flight) {
    const cacheKey = 'route.' + flight.input;
    const cached = cacheGet(cacheKey, 7 * 86400000);
    if (cached) return cached;

    const fix = flight.code.length === 2 ? AIRLINE_FIXES[flight.code] : null;
    const lookups = [];
    if (fix) lookups.push(fix.icao + flight.num);
    lookups.push(flight.input);

    for (const lookup of lookups) {
      const data = await getJson(API.route + encodeURIComponent(lookup), { proxyFallback: true });
      const route = data && data.response && data.response.flightroute;
      if (route) {
        const normalized = normalizeRoute(route, flight);
        cacheSet(cacheKey, normalized);
        return normalized;
      }
    }

    return null;
  }

  function airlineFromMap(code) {
    if (!code) return null;
    const fix = AIRLINE_FIXES[code];
    if (fix) return { icao: fix.icao, name: fix.name };
    if (!cache.airlines) return null;
    const entry = cache.airlines[code];
    if (!Array.isArray(entry)) return null;
    return { icao: entry[0], name: entry[1] };
  }

  function pickCallsign(flight, route, airlabs) {
    if (state.pinnedCallsign) return state.pinnedCallsign;
    if (
      airlabs &&
      airlabsFlightMatches(airlabs) &&
      airlabsDateMatches(airlabs, route && route.origin)
    ) {
      // An airborne AirLabs result includes the aircraft's ICAO24 address.
      // Tracking by hex avoids airlines that broadcast a different callsign.
      if (airlabs.status === 'en-route') {
        const hex = clean(airlabs.hex, 8);
        if (hex) return hex.toUpperCase();
        const reg = clean(airlabs.reg_number, 12);
        if (reg) return reg.toUpperCase();
      }
      if (airlabs.flight_icao) return clean(airlabs.flight_icao, 10).toUpperCase();
    }
    if (route && route.callsignIcao) return route.callsignIcao.toUpperCase();
    const fix = flight.code.length === 2 ? AIRLINE_FIXES[flight.code] : null;
    if (fix) return (fix.icao + flight.num).toUpperCase();
    if (flight.code.length === 3) return flight.input;
    const airline = airlineFromMap(flight.code);
    if (airline) return (airline.icao + flight.num).toUpperCase();
    return null;
  }

  /* ------------------------------------------------------------------ */
  /* AirLabs (optional, needs a free key from the traveller)              */
  /* ------------------------------------------------------------------ */

  function parseAirlabsInstant(utcString, timestamp) {
    const stamp = num(timestamp);
    if (stamp && stamp > 0) return new Date(stamp * 1000);
    if (!utcString) return null;
    let value = String(utcString).trim().replace(' ', 'T');
    if (!/[zZ]$|[+-]\d{2}:?\d{2}$/.test(value)) value += 'Z';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  async function fetchAirlabs(flight) {
    const key = storageGet(LS.key);
    if (!key) return null;
    const cacheKey = `airlabs.${flight.input}.${state.date}`;
    const cached = cacheGet(cacheKey, 10 * 60000);
    if (cached !== undefined) return cached;

    const param = flight.code.length === 3 ? 'flight_icao' : 'flight_iata';
    const url = `${API.airlabs}?${param}=${encodeURIComponent(flight.input)}&api_key=${encodeURIComponent(key)}`;
    const data = await getJson(url, { timeout: 14000 });
    if (!data) return null;
    if (data.error) {
      const error = new Error(data.error.message || 'AirLabs error');
      const code = String(data.error.code || '');
      error.status = ['wrong_params', 'unknown_api_key', 'invalid_api_key'].includes(code)
        ? 401
        : 400;
      throw error;
    }
    const response = Array.isArray(data.response) ? data.response[0] : data.response;
    if (!response) return null;
    cacheSet(cacheKey, response);
    return response;
  }

  function airlabsDateMatches(airlabs, origin) {
    const dep = parseAirlabsInstant(
      airlabs.dep_estimated_utc || airlabs.dep_time_utc,
      airlabs.dep_estimated_ts || airlabs.dep_time_ts,
    );
    if (!dep) return false;
    const tz = tzFor(airlabs.dep_iata, origin && origin.iata, origin && origin.icao);
    return ymdInTz(dep, tz) === state.date;
  }

  function airlabsFlightMatches(airlabs) {
    if (!airlabs || !state.flight) return false;
    const wanted = state.flight.input.toUpperCase();
    const codes = [airlabs.flight_iata, airlabs.flight_icao]
      .map((value) => clean(value, 10).toUpperCase())
      .filter(Boolean);
    if (codes.includes(wanted)) return true;

    const number = clean(airlabs.flight_number, 6).toUpperCase();
    const airline = [airlabs.airline_iata, airlabs.airline_icao]
      .map((value) => clean(value, 3).toUpperCase())
      .filter(Boolean);
    return number === state.flight.num && airline.includes(state.flight.code);
  }

  function applyAirlabs(airlabs, origin) {
    if (!airlabs || !airlabsFlightMatches(airlabs) || !airlabsDateMatches(airlabs, origin)) {
      return false;
    }

    const schedDep = parseAirlabsInstant(airlabs.dep_time_utc, airlabs.dep_time_ts);
    const schedArr = parseAirlabsInstant(airlabs.arr_time_utc, airlabs.arr_time_ts);
    const estDep = parseAirlabsInstant(airlabs.dep_estimated_utc, airlabs.dep_estimated_ts);
    const estArr = parseAirlabsInstant(airlabs.arr_estimated_utc, airlabs.arr_estimated_ts);

    state.depUtc = estDep || schedDep || state.depUtc;
    state.arrUtc = estArr || schedArr || state.arrUtc;
    state.depTerminal = clean(airlabs.dep_terminal, 8);
    state.depGate = clean(airlabs.dep_gate, 8);
    state.arrTerminal = clean(airlabs.arr_terminal, 8);
    state.arrGate = clean(airlabs.arr_gate, 8);
    state.aircraftModel = clean(airlabs.model || airlabs.aircraft_icao, 40);
    state.aircraftReg = clean(airlabs.reg_number, 12);
    state.airlabsHex = airlabs.status === 'en-route' ? clean(airlabs.hex, 8) : '';
    state.airlabsReg = airlabs.status === 'en-route' ? clean(airlabs.reg_number, 12) : '';
    state.timesSource = 'airlabs';
    state.keyBad = false;

    if (
      airlabs.status === 'en-route' &&
      num(airlabs.lat) != null &&
      num(airlabs.lng) != null
    ) {
      state.airlabsLive = {
        lat: num(airlabs.lat),
        lon: num(airlabs.lng),
        altFt: num(airlabs.alt) != null ? num(airlabs.alt) * 3.28084 : null,
        onGround: false,
        speedKt: num(airlabs.speed) != null ? num(airlabs.speed) / 1.852 : null,
        track: num(airlabs.dir),
        vsFpm: null,
        type: clean(airlabs.aircraft_icao, 8),
        reg: clean(airlabs.reg_number, 12),
        seen: 0,
        receivedAt: Date.now(),
        source: 'airlabs',
      };
    }
    return true;
  }

  async function fetchAirlabsSafe() {
    try {
      return await fetchAirlabs(state.flight);
    } catch (error) {
      if (error.status === 401 || error.status === 403) state.keyBad = true;
      return null;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Live positions                                                      */
  /* ------------------------------------------------------------------ */

  let liveRequestFailed = false;

  function lookupKind(value) {
    const v = String(value || '').trim().toUpperCase();
    if (/^[A-Z]{2,3}\d{1,4}[A-Z]{0,2}$/.test(v)) return 'callsign';
    if (/^[0-9A-F]{6}$/.test(v)) return 'hex';
    if (
      /^[A-Z0-9]{1,2}-[A-Z0-9]{2,5}$/.test(v) ||
      /^N[0-9][A-Z0-9]{1,5}$/.test(v)
    ) {
      return 'reg';
    }
    return 'callsign';
  }

  async function fetchLive(query) {
    if (!query) return null;
    const kind = lookupKind(query);
    const value = String(query).trim();
    const endpoint =
      kind === 'hex'
        ? `hex/${value.toLowerCase()}`
        : kind === 'reg'
          ? `reg/${encodeURIComponent(value.toUpperCase())}`
          : `callsign/${encodeURIComponent(value.toUpperCase())}`;
    const key = `live.${kind}.${value.toUpperCase()}`;
    let data = null;
    liveRequestFailed = false;
    try {
      data = await getJson(API.liveBase + endpoint, {
        timeout: 14000,
        viaProxy: true,
      });
    } catch {
      liveRequestFailed = true;
      data = null;
    }

    const list = data && Array.isArray(data.ac) ? data.ac : [];
    const candidates = list.filter(
      (aircraft) =>
        aircraft &&
        Number.isFinite(Number(aircraft.lat)) &&
        Number.isFinite(Number(aircraft.lon)),
    );

    if (candidates.length) {
      candidates.sort((a, b) => Number(a.seen_pos ?? a.seen ?? 99) - Number(b.seen_pos ?? b.seen ?? 99));
      const ac = candidates[0];
      const onGround = ac.alt_baro === 'ground';
      const live = {
        lat: Number(ac.lat),
        lon: Number(ac.lon),
        altFt: onGround ? null : num(ac.alt_baro ?? ac.alt_geom),
        onGround,
        speedKt: num(ac.gs),
        track: num(ac.track),
        vsFpm: num(ac.baro_rate),
        type: clean(ac.t, 8),
        reg: clean(ac.r, 12),
        flight: clean(ac.flight, 10),
        hex: clean(ac.hex, 6),
        queryKind: kind,
        seen: num(ac.seen_pos ?? ac.seen) || 0,
        receivedAt: Date.now(),
        source: 'adsb.lol',
      };
      cacheSet(key, live);
      return live;
    }

    const cached = cacheGet(key, 6 * 3600000);
    if (cached) return { ...cached, cached: true };
    return null;
  }

  function adoptLiveCallsign(live) {
    if (!live || live.queryKind === 'callsign' || !live.flight) return false;
    const actual = clean(live.flight, 10).toUpperCase();
    if (!actual || actual === state.callsign) return false;
    state.callsign = actual;
    return true;
  }

  function liveAge(live = state.live) {
    if (!live) return Infinity;
    return (Date.now() - live.receivedAt) / 1000 + (live.seen || 0);
  }

  function haversineKm(a, b) {
    if (!a || !b) return null;
    const lat1 = (a.lat ?? a.latitude) * RAD;
    const lat2 = (b.lat ?? b.latitude) * RAD;
    const dLat = lat2 - lat1;
    const dLon = ((b.lon ?? b.longitude) - (a.lon ?? a.longitude)) * RAD;
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function computeEta(live, dest) {
    if (!live || live.onGround || !dest || dest.lat == null) return null;
    const remaining = haversineKm(live, dest);
    if (remaining == null || remaining < 4) return null;
    const kmh = (live.speedKt || 0) * 1.852;
    if (kmh < 120) return null;
    const hours = (remaining * 1.03) / kmh;
    if (hours > 18) return null;
    return {
      remaining,
      minutes: hours * 60,
      at: new Date(Date.now() + hours * 3600000),
    };
  }

  function computeDepartureEstimate(live, origin, age) {
    if (!live || live.onGround || !origin || origin.lat == null || age > 300) return null;
    const flown = haversineKm(origin, live);
    if (flown == null || flown < 80) return null;
    const kmh = (live.speedKt || 0) * 1.852;
    if (kmh < 200) return null;
    const hours = (flown * 1.1) / kmh;
    if (hours < 0.2 || hours > 16) return null;
    return new Date(Date.now() - hours * 3600000);
  }

  /* ------------------------------------------------------------------ */
  /* URL and state                                                       */
  /* ------------------------------------------------------------------ */

  function readParams() {
    const params = new URLSearchParams(location.search);
    const flight = parseFlight(params.get('f'));
    if (!flight) return null;
    const date = params.get('d') || todayYmd();
    if (!isYmd(date)) return null;

    const result = {
      flight,
      date,
      callsign: clean(params.get('c'), 10).toUpperCase(),
      dep: parseIsoParam(params.get('dp')),
      arr: parseIsoParam(params.get('ap')),
      depTerminal: clean(params.get('dt'), 8),
      depGate: clean(params.get('dg'), 8),
      arrTerminal: clean(params.get('at'), 8),
      arrGate: clean(params.get('ag'), 8),
      source: params.get('ts'),
      originCode: clean(params.get('o'), 3).toUpperCase(),
      destCode: clean(params.get('a'), 3).toUpperCase(),
      ox: num(params.get('ox')),
      oy: num(params.get('oy')),
      ax: num(params.get('ax')),
      ay: num(params.get('ay')),
    };
    return result;
  }

  function parseIsoParam(value) {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function isoMinute(date) {
    return date.toISOString().slice(0, 16) + 'Z';
  }

  function buildShareUrl() {
    const url = new URL(location.href);
    url.hash = '';
    const params = new URLSearchParams();
    if (!state.flight) return url.href;
    params.set('f', state.flight.input);
    params.set('d', state.date);

    const route = state.route;
    const origin = route && route.origin;
    const dest = route && route.destination;
    if (origin && origin.iata) params.set('o', origin.iata);
    if (dest && dest.iata) params.set('a', dest.iata);
    if (origin && Number.isFinite(origin.lat) && Number.isFinite(origin.lon)) {
      params.set('ox', origin.lat.toFixed(4));
      params.set('oy', origin.lon.toFixed(4));
    }
    if (dest && Number.isFinite(dest.lat) && Number.isFinite(dest.lon)) {
      params.set('ax', dest.lat.toFixed(4));
      params.set('ay', dest.lon.toFixed(4));
    }
    if (state.callsign) params.set('c', state.callsign);
    if (state.depUtc) params.set('dp', isoMinute(state.depUtc));
    if (state.arrUtc) params.set('ap', isoMinute(state.arrUtc));
    if (state.depTerminal) params.set('dt', state.depTerminal);
    if (state.depGate) params.set('dg', state.depGate);
    if (state.arrTerminal) params.set('at', state.arrTerminal);
    if (state.arrGate) params.set('ag', state.arrGate);
    if (state.timesSource === 'airlabs') params.set('ts', 'a');
    else if (state.timesSource === 'manual') params.set('ts', 'y');
    url.search = params.toString();
    return url.href;
  }

  function syncUrl({ replace = true } = {}) {
    const next = buildShareUrl();
    if (next === location.href) return;
    const method = replace ? 'replaceState' : 'pushState';
    try {
      history[method](null, '', next);
    } catch {
      /* a browser that blocks history changes: the page still works */
    }
  }

  function resetState() {
    state.route = null;
    state.routeMissing = false;
    state.callsign = null;
    state.pinnedCallsign = null;
    state.depUtc = null;
    state.arrUtc = null;
    state.depTerminal = '';
    state.depGate = '';
    state.arrTerminal = '';
    state.arrGate = '';
    state.timesSource = null;
    state.live = null;
    state.airlabsLive = null;
    state.airlabsHex = '';
    state.airlabsReg = '';
    state.aircraftModel = '';
    state.aircraftReg = '';
    state.keyBad = false;
    state.loading = false;
    state.liveLoading = false;
    state.liveError = false;
    state.error = null;
    state.lastLiveAt = 0;
    state.mapSig = '';
    lastAnnounced = '';
  }

  /* ------------------------------------------------------------------ */
  /* Views                                                               */
  /* ------------------------------------------------------------------ */

  function setView(view) {
    state.view = view;
    el.body.dataset.view = view;
    const isResult = view === 'result';
    el.searchView.hidden = isResult;
    el.how.hidden = isResult;
    el.result.hidden = !isResult;
    if (!isResult) {
      document.title = 'Where to Next — live flight tracker to share with family';
    }
  }

  function showSearch({ keep = true, focus = true } = {}) {
    ++runId;
    clearInterval(tickTimer);
    tickTimer = null;
    setView('search');
    history.replaceState(null, '', location.pathname);
    if (!keep) {
      el.flight.value = '';
      el.date.value = todayYmd();
    } else {
      if (state.flight) el.flight.value = state.flight.input;
      if (state.date) el.date.value = state.date;
    }
    el.formError.hidden = true;
    el.flight.removeAttribute('aria-invalid');
    state.flight = null;
    resetState();
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (focus) el.flight.focus({ preventScroll: true });
  }

  function startFlight(flight, date, { push = true } = {}) {
    const run = ++runId;
    state.flight = flight;
    state.date = date;
    resetState();
    setView('result');
    window.scrollTo({ top: 0, behavior: 'auto' });
    const params = new URLSearchParams({ f: flight.input, d: date });
    history[push ? 'pushState' : 'replaceState'](null, '', `${location.pathname}?${params}`);
    loadFlight(run);
  }

  /* ------------------------------------------------------------------ */
  /* Main load                                                           */
  /* ------------------------------------------------------------------ */

  async function loadFlight(run = ++runId) {
    if (!state.flight) return;
    const flight = state.flight;

    state.loading = true;
    state.error = null;
    state.routeMissing = false;
    render();

    await Promise.all([loadTz(), loadAirlines()]);
    if (run !== runId) return;

    let route = state.route && state.route.provisional ? state.route : null;
    let routeFailed = false;
    let airlabs = null;

    const routeTask = fetchRoute(flight).catch(() => {
      routeFailed = true;
      return null;
    });
    const wantsAirlabs =
      state.timesSource !== 'manual' &&
      state.timesSource !== 'url' &&
      dateDistanceDays(state.date, todayYmd()) <= 14;
    const airlabsTask = wantsAirlabs ? fetchAirlabsSafe() : Promise.resolve(null);
    const [routeResult, airlabsResult] = await Promise.all([routeTask, airlabsTask]);
    if (run !== runId) return;

    if (routeResult) route = routeResult;
    airlabs = airlabsResult;
    state.route = route;

    if (airlabs && state.timesSource !== 'manual' && state.timesSource !== 'url') {
      applyAirlabs(airlabs, route && route.origin);
    }

    state.callsign = pickCallsign(flight, route, airlabs);

    if (
      !route &&
      airlabs &&
      airlabsFlightMatches(airlabs) &&
      airlabsDateMatches(airlabs, null) &&
      (airlabs.dep_iata || airlabs.arr_iata)
    ) {
      const airline = airlineFromMap(clean(airlabs.airline_iata, 2));
      state.route = {
        airline: airline ? { name: airline.name, icao: airline.icao, iata: clean(airlabs.airline_iata, 2) } : null,
        callsignIcao: clean(airlabs.flight_icao, 10),
        origin: {
          iata: clean(airlabs.dep_iata, 3),
          icao: clean(airlabs.dep_icao, 4),
          name: '',
          city: '',
          country: '',
          lat: null,
          lon: null,
        },
        destination: {
          iata: clean(airlabs.arr_iata, 3),
          icao: clean(airlabs.arr_icao, 4),
          name: '',
          city: '',
          country: '',
          lat: null,
          lon: null,
        },
        source: 'airlabs',
      };
    }

    if (!state.route) state.routeMissing = true;

    if (!state.route && !state.callsign) {
      state.loading = false;
      setError(
        routeFailed ? 'network' : 'notfound',
        routeFailed
          ? 'The route service didn’t answer. Check your connection and try again.'
          : `No flight called ${displayFlight(flight)} was found. Check the letters and number on your ticket, or try the airline’s three-letter code if you know it.`,
      );
      render();
      return;
    }

    const shouldLive = shouldCheckLive();
    if (shouldLive && state.callsign) {
      state.liveLoading = true;
      render();
      let live = await fetchLive(state.callsign);
      if (!live) {
        const alternate = state.airlabsHex || state.airlabsReg;
        if (alternate && alternate !== state.callsign) live = await fetchLive(alternate);
      }
      if (run !== runId) return;
      state.liveLoading = false;
      if (live) {
        state.live = live;
        adoptLiveCallsign(live);
      }
      state.liveError = liveRequestFailed;
      state.lastLiveAt = Date.now();
    }

    if (!state.live && state.airlabsLive) state.live = state.airlabsLive;

    if (!state.route && !state.live) {
      state.loading = false;
      setError(
        routeFailed ? 'network' : 'notfound',
        routeFailed
          ? 'The live feed and the route service both failed to answer. Check your connection and try again.'
          : `No flight called ${displayFlight(flight)} was found, and there is no live aircraft with that callsign right now. Check the number on your ticket.`,
      );
      render();
      return;
    }

    state.loading = false;
    state.error = null;
    render();
    syncUrl();
    startTicker();
    ensureMapData().then(() => {
      if (run === runId) renderMap(true);
    });
  }

  function setError(kind, body) {
    state.error = {
      kind,
      title: kind === 'network' ? 'The flight data didn’t answer.' : 'We couldn’t find that flight.',
      body,
    };
  }

  function shouldCheckLive() {
    const route = state.route;
    const origin = route && route.origin;
    const dest = route && route.destination;
    if (!state.callsign) return false;
    const now = Date.now();
    const originTz = tzFor(origin && origin.iata, origin && origin.icao);
    const today = ymdInTz(new Date(now), originTz);

    if (state.depUtc && state.arrUtc) {
      return (
        now >= state.depUtc.getTime() - 4 * 3600000 &&
        now <= state.arrUtc.getTime() + 4 * 3600000
      );
    }
    if (state.depUtc) {
      return (
        now >= state.depUtc.getTime() - 6 * 3600000 &&
        now <= state.depUtc.getTime() + 30 * 3600000
      );
    }
    if (dest && dest.lat != null && state.date < today) return false;
    return state.date === today;
  }

  /* ------------------------------------------------------------------ */
  /* Rendering                                                           */
  /* ------------------------------------------------------------------ */

  function render() {
    if (!state.flight) return;
    const flight = state.flight;
    const route = state.route;
    const origin = route && route.origin;
    const dest = route && route.destination;
    const depTz = tzFor(origin && origin.iata, origin && origin.icao);
    const arrTz = tzFor(dest && dest.iata, dest && dest.icao);
    const now = Date.now();
    const live = state.live;
    const age = liveAge(live);
    const eta = computeEta(live, dest);
    const depEstimate = computeDepartureEstimate(live, origin, age);
    const totalKm =
      origin && dest && origin.lat != null && dest.lat != null
        ? haversineKm(origin, dest)
        : null;
    const remainingKm = live && dest && dest.lat != null ? haversineKm(live, dest) : null;
    const progress =
      totalKm && remainingKm != null ? clamp((1 - remainingKm / totalKm) * 100, 0, 100) : 0;
    const fresh = live && age < 120;

    el.sheet.setAttribute('aria-busy', state.loading || state.liveLoading ? 'true' : 'false');
    el.rFlight.textContent = displayFlight(flight);
    el.rAirline.textContent = (route && route.airline && route.airline.name) || '';
    const ymdYear = yearOfYmd(state.date);
    el.rDate.textContent = dayLabelFromYmd(
      state.date,
      ymdYear !== new Date().getFullYear(),
    );

    el.rOrigin.textContent = (origin && (origin.iata || origin.icao)) || '———';
    el.rDest.textContent = (dest && (dest.iata || dest.icao)) || '———';
    el.rOriginCity.textContent = (origin && (origin.city || origin.name)) || '';
    el.rDestCity.textContent = (dest && (dest.city || dest.name)) || '';

    const depInstant = state.depUtc || depEstimate;
    const depDisplay = depInstant ? formatTime(depInstant, depTz) : '—';
    const arrInstant = eta && fresh ? eta.at : state.arrUtc;
    const arrDisplay = arrInstant
      ? timeWithDay(arrInstant, arrTz, state.depUtc, depTz)
      : '—';
    el.rDepTime.textContent = depDisplay;
    el.rArrTime.textContent = arrDisplay;

    el.rProgress.style.width = `${progress.toFixed(1)}%`;
    if (live && live.lat != null && !live.onGround && age < 21600) {
      el.rTrackPlane.hidden = false;
      el.rTrackPlane.style.left = `${progress.toFixed(1)}%`;
    } else {
      el.rTrackPlane.hidden = true;
    }
    el.rTrackLabel.textContent = trackLabel({ live, age, eta, now, depTz, arrTz, totalKm });

    const status = computeStatus({ live, age, eta, origin, dest, depTz, arrTz });
    el.rStatus.dataset.tone = status.tone;
    el.rStatusText.textContent = status.text;
    el.rStatusSub.textContent = status.sub || '';
    announceStatus(status);

    el.rHudMain.textContent = hudMain(live, age);
    el.rUpdated.textContent = live
      ? age < 90
        ? `Updated ${agoText(age)}`
        : `Last seen ${agoText(age)}`
      : '';
    el.editTimes.textContent = state.depUtc || state.arrUtc ? 'Edit times' : 'Add times';

    renderDetails({
      live,
      age,
      eta,
      origin,
      dest,
      depTz,
      arrTz,
      totalKm,
      remainingKm,
      depEstimate,
    });
    renderNudge();
    renderSource();

    const errorMode = Boolean(state.error);
    el.sheet.classList.toggle('has-error', errorMode);
    el.errorPanel.hidden = !errorMode;
    if (errorMode) {
      el.errorTitle.textContent = state.error.title;
      el.errorBody.textContent = state.error.body;
      el.errorRetry.hidden = state.error.kind !== 'network';
      el.copy.disabled = true;
      el.editTimes.disabled = true;
      el.share.hidden = true;
    } else {
      el.copy.disabled = false;
      el.editTimes.disabled = false;
      el.share.hidden = !navigator.share;
    }

    if (!state.route && !state.error) {
      el.errorPanel.hidden = true;
    }

    const titleRoute =
      origin && dest && origin.city && dest.city
        ? `${origin.city} to ${dest.city}`
        : dest && dest.city
          ? dest.city
          : '';
    document.title = `${displayFlight(flight)}${titleRoute ? ', ' + titleRoute : ''} — Where to Next`;
    el.resultTitle.textContent = `${displayFlight(flight)}${titleRoute ? ', ' + titleRoute : ''}`;

    queueMap();
  }

  function announceStatus(status) {
    // Do not announce a fresh countdown every minute. Announce the state.
    let text = status.text
      .replace(/^Departs in .*/, 'Departure scheduled')
      .replace(/^Last seen .*/, 'Live signal lost');
    if (state.error) text = state.error.title;
    else if (state.loading) text = 'Looking up the flight.';
    const key = status.tone + '|' + text;
    if (key === lastAnnounced) return;
    lastAnnounced = key;
    el.rAnnounce.textContent = text;
  }

  function computeStatus({ live, age, eta, origin, dest, depTz, arrTz }) {
    const now = Date.now();
    const dep = state.depUtc;
    const arr = state.arrUtc;
    const route = state.route;
    const destCode = (dest && (dest.iata || dest.icao)) || 'the destination';
    const originTz = tzFor(origin && origin.iata, origin && origin.icao);
    const today = ymdInTz(new Date(now), originTz);

    if (state.error) {
      return { tone: 'error', text: 'No flight data', sub: '' };
    }
    if (state.loading) {
      return { tone: 'wait', text: 'Looking up the flight', sub: 'Route and live position' };
    }
    if (state.liveLoading && !live) {
      return { tone: 'wait', text: 'Looking for a live signal', sub: 'Community ADS-B receivers' };
    }

    if (live && age < 1800) {
      if (live.onGround) {
        const distDest = dest && dest.lat != null ? haversineKm(live, dest) : null;
        if (distDest != null && distDest < 5) {
          return { tone: 'idle', text: 'Landed', sub: `On the ground at ${destCode}` };
        }
        return { tone: 'wait', text: 'On the ground', sub: 'Waiting for the flight to move' };
      }
      if (age < 120) {
        let sub = 'Receiving position updates.';
        if (eta && eta.remaining < 120) {
          sub = `On approach to ${destCode}.`;
        } else if (eta) {
          sub = `${fmtNum(eta.remaining)} km to go.`;
        }
        return { tone: 'live', text: 'In the air', sub };
      }
      return {
        tone: 'wait',
        text: `Last seen ${agoText(age)}`,
        sub: 'The aircraft may be out of receiver range.',
      };
    }

    if (state.routeMissing && !route) {
      return { tone: 'wait', text: 'Live aircraft only', sub: 'The route is not in the database.' };
    }

    if (dep && now < dep.getTime() - 10 * 60000) {
      const close = dep.getTime() - now < 6 * 3600000;
      return {
        tone: close ? 'wait' : 'idle',
        text: `Departs in ${durationText(dep.getTime() - now)}`,
        sub:
          state.date === today
            ? 'Live tracking starts when the aircraft appears.'
            : `Live tracking starts on ${dayLabelFromYmd(state.date)}.`,
      };
    }

    if (state.date > today) {
      return {
        tone: 'idle',
        text: 'Not flying yet',
        sub: `Live tracking starts on ${dayLabelFromYmd(state.date)}.`,
      };
    }

    if (state.date < today) {
      return {
        tone: 'past',
        text: 'Flight date has passed',
        sub: 'Live tracking only works on the day of the flight.',
      };
    }

    if (arr && now > arr.getTime() + 45 * 60000) {
      return {
        tone: 'idle',
        text: 'No live signal',
        sub: 'The flight should have landed. Check the airline for the latest.',
      };
    }

    return {
      tone: 'wait',
      text: 'Waiting for a live signal',
      sub: state.liveError
        ? 'The live feed didn’t answer. Retrying.'
        : state.depUtc
          ? 'Coverage can drop over an ocean or a remote area.'
          : 'Add the scheduled times, or the callsign if it is already flying.',
    };
  }

  function trackLabel({ live, age, eta, now, depTz, arrTz }) {
    if (state.loading) return 'Contacting the flight data services.';
    if (live && age < 1800) {
      if (live.onGround) return 'On the ground.';
      if (age >= 120) return `Last position received ${agoText(age)}.`;
      if (eta) {
        return `${durationText(eta.at - now)} to go, landing ${timeWithDay(
          eta.at,
          arrTz,
          state.depUtc,
          depTz,
        )}`;
      }
      return 'Live position from the aircraft.';
    }
    if (state.date < ymdInTz(new Date(), null)) return 'This flight date has passed.';
    if (state.depUtc && state.arrUtc) return 'Times are local to each airport.';
    if (state.depUtc && now < state.depUtc.getTime()) {
      return `Departs in ${durationText(state.depUtc.getTime() - now)}.`;
    }
    return 'No scheduled times added yet.';
  }

  function hudMain(live, age) {
    if (!live || age > 21600) {
      if (state.depUtc && Date.now() < state.depUtc.getTime() - 15 * 60000) {
        return 'Not airborne yet';
      }
      return 'No live position';
    }
    if (live.onGround) return 'On the ground';
    const parts = [];
    if (live.altFt) parts.push(`${fmtNum(live.altFt * 0.3048)} m`);
    if (live.speedKt) parts.push(`${fmtNum(live.speedKt * 1.852)} km/h`);
    return parts.join(', ') || 'In the air';
  }

  function gateText(terminal, gate) {
    const parts = [];
    if (terminal) {
      parts.push(/^t(erminal)?/i.test(terminal) ? terminal : `Terminal ${terminal}`);
    }
    if (gate) {
      parts.push(/^gate/i.test(gate) ? gate : `Gate ${gate}`);
    }
    return parts.join(', ');
  }

  function renderDetails({
    live,
    age,
    eta,
    origin,
    dest,
    depTz,
    arrTz,
    totalKm,
    remainingKm,
    depEstimate,
  }) {
    const dep = state.depUtc;
    const depShown = dep || depEstimate;
    const arr = eta && age < 300 ? eta.at : state.arrUtc;
    const depCode = (origin && (origin.iata || origin.icao)) || '';

    if (depShown) {
      const depDay = formatDay(depShown, depTz);
      const gate = gateText(state.depTerminal, state.depGate);
      el.dDep.textContent = formatTime(depShown, depTz);
      el.dDepSub.textContent = [
        [depCode, depDay, depTz ? 'local' : 'your time'].filter(Boolean).join(', '),
        gate,
        !dep && depEstimate ? 'Estimated from live position' : '',
      ]
        .filter(Boolean)
        .join('\n');
    } else {
      el.dDep.textContent = '—';
      el.dDepSub.textContent = 'Not added';
    }

    if (arr) {
      const destCode = (dest && (dest.iata || dest.icao)) || '';
      const arrDay = formatDay(arr, arrTz);
      const gate = gateText(state.arrTerminal, state.arrGate);
      const viewerTime =
        arrTz && formatTime(arr, arrTz) !== formatTime(arr, null)
          ? `Your time ${formatTime(arr, null)}`
          : '';
      const liveEstimate = eta && age < 300;
      const scheduled =
        liveEstimate &&
        state.arrUtc &&
        Math.abs(state.arrUtc.getTime() - arr.getTime()) > 5 * 60000
          ? `Scheduled ${formatTime(state.arrUtc, arrTz)}`
          : '';
      el.dArr.textContent = formatTime(arr, arrTz);
      el.dArrSub.textContent = [
        [destCode, arrDay, arrTz ? 'local' : 'your time'].filter(Boolean).join(', '),
        gate,
        viewerTime,
        scheduled,
        liveEstimate ? 'Estimated from live speed' : '',
      ]
        .filter(Boolean)
        .join('\n');
    } else {
      el.dArr.textContent = '—';
      el.dArrSub.textContent = 'Not added';
    }

    const typeCode = (live && live.type) || '';
    const model = state.aircraftModel || TYPE_NAMES[typeCode] || typeCode;
    const reg = state.aircraftReg || (live && live.reg) || '';
    el.dAircraft.textContent = model || '—';
    el.dAircraftSub.textContent = [reg, model && model !== typeCode ? typeCode : '']
      .filter(Boolean)
      .join(', ');

    if (totalKm != null) {
      el.dDistance.textContent = `${fmtNum(totalKm)} km`;
      el.dDistanceSub.textContent =
        remainingKm != null && age < 1800
          ? `${fmtNum(remainingKm)} km to go`
          : 'Direct distance';
    } else {
      el.dDistance.textContent = '—';
      el.dDistanceSub.textContent = '';
    }

    const depCell = el.dDep.closest('.detail');
    const arrCell = el.dArr.closest('.detail');
    const aircraftCell = el.dAircraft.closest('.detail');
    const distanceCell = el.dDistance.closest('.detail');
    if (depCell) depCell.hidden = !depShown;
    if (arrCell) arrCell.hidden = !arr;
    if (aircraftCell) aircraftCell.hidden = !model;
    if (distanceCell) distanceCell.hidden = totalKm == null;
    if (el.details) el.details.hidden = !(depShown || arr || model || totalKm != null);
  }

  function lookupUrl(flight) {
    if (!flight) return 'https://www.flightradar24.com/';
    if (flight.code.length === 3) {
      return `https://www.flightaware.com/live/flight/${encodeURIComponent(flight.input)}`;
    }
    return `https://www.flightradar24.com/data/flights/${encodeURIComponent(
      flight.input.toLowerCase(),
    )}`;
  }

  function isLikelyActive() {
    const now = Date.now();
    if (state.arrUtc && now > state.arrUtc.getTime() + 2 * 3600000) return false;
    if (state.depUtc && now < state.depUtc.getTime() - 30 * 60000) return false;
    return shouldCheckLive();
  }

  function renderNudge() {
    const hasTimes = Boolean(state.depUtc || state.arrUtc);
    const showSignal =
      Boolean(state.flight) &&
      hasTimes &&
      !state.live &&
      !state.liveLoading &&
      !state.loading &&
      !state.liveError &&
      !state.error &&
      isLikelyActive();

    const liveFresh = Boolean(state.live) && liveAge(state.live) < 300;
    if (el.signalNudge) el.signalNudge.hidden = !showSignal;
    if (el.nudge) {
      el.nudge.hidden =
        hasTimes || Boolean(state.error) || !state.route || showSignal || liveFresh;
    }
    if (state.flight) {
      const url = lookupUrl(state.flight);
      el.lookupLinks.forEach((link) => {
        link.href = url;
      });
    }
  }

  function renderSource() {
    const estimated =
      !state.timesSource &&
      state.live &&
      !state.live.onGround &&
      liveAge(state.live) < 300;
    const times =
      state.timesSource === 'airlabs'
        ? 'Times: AirLabs.'
        : state.timesSource === 'manual'
          ? 'Times: saved with this link.'
          : state.timesSource === 'url'
            ? 'Times: from the shared link.'
            : estimated
              ? 'Times: estimated from live position.'
              : 'Times: not added.';
    const positions =
      state.live && state.live.source === 'airlabs'
        ? 'Positions: AirLabs.'
        : 'Positions: adsb.lol via cors.dev.';
    el.rSource.textContent = `${times} Route: adsbdb. ${positions}`;
  }

  /* ------------------------------------------------------------------ */
  /* Map                                                                 */
  /* ------------------------------------------------------------------ */

  function merc(lat) {
    const clamped = clamp(lat, -84.5, 84.5) * RAD;
    return Math.log(Math.tan(Math.PI / 4 + clamped / 2));
  }

  function invMerc(y) {
    return (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / RAD;
  }

  function unwrapLons(lons) {
    const out = [lons[0]];
    for (let i = 1; i < lons.length; i += 1) {
      let lon = lons[i];
      while (lon - out[i - 1] > 180) lon -= 360;
      while (lon - out[i - 1] < -180) lon += 360;
      out.push(lon);
    }
    return out;
  }

  function greatCircle(a, b, steps = 96) {
    const [lat1, lon1] = [a[0] * RAD, a[1] * RAD];
    const [lat2, lon2] = [b[0] * RAD, b[1] * RAD];
    const d = 2 * Math.asin(
      Math.sqrt(
        Math.sin((lat2 - lat1) / 2) ** 2 +
          Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2,
      ),
    );
    if (!Number.isFinite(d) || d < 1e-7) return [a, b];
    const points = [];
    for (let i = 0; i <= steps; i += 1) {
      const f = i / steps;
      const A = Math.sin((1 - f) * d) / Math.sin(d);
      const B = Math.sin(f * d) / Math.sin(d);
      const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
      const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
      const z = A * Math.sin(lat1) + B * Math.sin(lat2);
      points.push([
        Math.atan2(z, Math.sqrt(x * x + y * y)) / RAD,
        Math.atan2(y, x) / RAD,
      ]);
    }
    return points;
  }

  function queueMap() {
    if (state.view !== 'result') return;
    requestAnimationFrame(() => renderMap());
  }

  function renderMap(force = false) {
    if (state.view !== 'result' || state.error) return;
    const route = state.route;
    const origin = route && route.origin;
    const dest = route && route.destination;
    const live = state.live;
    const hasOrigin = origin && Number.isFinite(origin.lat) && Number.isFinite(origin.lon);
    const hasDest = dest && Number.isFinite(dest.lat) && Number.isFinite(dest.lon);
    const hasLive = live && Number.isFinite(live.lat) && Number.isFinite(live.lon);

    if (!hasOrigin && !hasDest && !hasLive) {
      el.mapSvg.innerHTML = '';
      el.mapMarkers.innerHTML = '';
      el.mapEmpty.hidden = false;
      el.mapEmpty.querySelector('p').textContent = state.loading
        ? 'Looking up the route and airports…'
        : 'The route is not in the database yet, so there is no map for this flight.';
      return;
    }
    el.mapEmpty.hidden = true;

    const rect = el.map.getBoundingClientRect();
    const W = 1000;
    const H = Math.max(220, Math.round((W * (rect.height || 320)) / Math.max(rect.width || 1000, 1)));

    const sig = [
      hasOrigin ? origin.iata : '',
      hasOrigin ? origin.lat.toFixed(3) : '',
      hasOrigin ? origin.lon.toFixed(3) : '',
      hasDest ? dest.iata : '',
      hasDest ? dest.lat.toFixed(3) : '',
      hasDest ? dest.lon.toFixed(3) : '',
      hasLive ? live.lat.toFixed(3) : '',
      hasLive ? live.lon.toFixed(3) : '',
      hasLive ? Math.round(live.track || 0) : '',
      hasLive ? (liveAge() < 180 ? 'fresh' : 'stale') : '',
      W,
      H,
      state.date,
    ].join('|');
    if (!force && sig === state.mapSig) return;
    state.mapSig = sig;

    const gc = hasOrigin && hasDest ? greatCircle([origin.lat, origin.lon], [dest.lat, dest.lon], 96) : [];
    const gcLons = unwrapLons(gc.map((p) => p[1]));
    const points = [];
    if (gc.length) {
      // Use the unwrapped great-circle path for the bounding box. Mixing raw
      // airport longitudes with unwrapped ones turns a Pacific route into a
      // world map.
      gc.forEach((p, i) => points.push([gcLons[i] * RAD, merc(p[0])]));
    } else {
      if (hasOrigin) points.push([origin.lon * RAD, merc(origin.lat)]);
      if (hasDest) points.push([dest.lon * RAD, merc(dest.lat)]);
    }
    if (!points.length && hasLive) points.push([live.lon * RAD, merc(live.lat)]);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [x, y] of points) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const pad = 0.16;
    const spanX = Math.max(maxX - minX, 0.26);
    const spanY = Math.max(maxY - minY, 0.14);
    const scale = Math.max(spanX / (W * (1 - 2 * pad)), spanY / (H * (1 - 2 * pad)));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    const toPx = (lonRad, lat) => [
      (lonRad - cx) / scale + W / 2,
      (cy - merc(lat)) / scale + H / 2,
    ];

    const lonMin = (cx - (W * scale) / 2) / RAD;
    const lonMax = (cx + (W * scale) / 2) / RAD;
    const latTop = invMerc(cy + (H * scale) / 2);
    const latBottom = invMerc(cy - (H * scale) / 2);

    const svg = [];

    if (cache.landRings && cache.landRings.length) {
      for (const offset of [-360, 0, 360]) {
        let d = '';
        for (const ring of cache.landRings) {
          if (ring.maxLon + offset < lonMin - 2 || ring.minLon + offset > lonMax + 2) continue;
          if (ring.maxLat < latBottom - 2 || ring.minLat > latTop + 2) continue;
          let ringPath = '';
          for (const [lon, lat] of ring.points) {
            const [x, y] = toPx((lon + offset) * RAD, lat);
            ringPath += `${ringPath ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
          }
          if (ringPath) d += ringPath + 'Z';
        }
        if (d) svg.push(`<path class="land" fill-rule="evenodd" d="${d}"/>`);
      }
    }

    if (cache.borderLines && cache.borderLines.length) {
      for (const offset of [-360, 0, 360]) {
        let d = '';
        for (const line of cache.borderLines) {
          if (line.maxLon + offset < lonMin - 2 || line.minLon + offset > lonMax + 2) continue;
          if (line.maxLat < latBottom - 2 || line.minLat > latTop + 2) continue;
          for (let i = 0; i < line.points.length; i += 1) {
            const [lon, lat] = line.points[i];
            const [x, y] = toPx((lon + offset) * RAD, lat);
            d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
          }
        }
        if (d) svg.push(`<path class="border" d="${d}"/>`);
      }
    }

    const degPerPx = scale / RAD;
    const gridStep =
      [0.25, 0.5, 1, 2, 5, 10, 20, 30].find((step) => step / degPerPx >= 70) || 30;
    let gridPath = '';
    for (let lon = Math.ceil(lonMin / gridStep) * gridStep; lon <= lonMax; lon += gridStep) {
      const x = (lon * RAD - cx) / scale + W / 2;
      gridPath += `M${x.toFixed(1)} 0V${H}`;
    }
    for (let lat = -80; lat <= 80; lat += gridStep) {
      const y = toPx(0, lat)[1];
      if (y >= 0 && y <= H) gridPath += `M0 ${y.toFixed(1)}H${W}`;
    }
    if (gridPath) svg.push(`<path class="grid" d="${gridPath}"/>`);

    let routePx = [];
    if (gc.length) {
      routePx = gc.map((p, i) => toPx(gcLons[i] * RAD, p[0]));
      const d = routePx.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
      svg.push(`<path class="halo" d="${d}"/>`);
      svg.push(`<path class="route" d="${d}"/>`);
    }

    let livePx = null;
    if (hasLive) {
      let liveLon = live.lon;
      while (liveLon * RAD - cx > Math.PI) liveLon -= 360;
      while (liveLon * RAD - cx < -Math.PI) liveLon += 360;
      livePx = toPx(liveLon * RAD, live.lat);

      const rem = hasDest ? haversineKm(live, dest) : null;
      const total = hasOrigin && hasDest ? haversineKm(origin, dest) : null;
      const progress = rem != null && total ? clamp(1 - rem / total, 0, 1) : 0;
      if (routePx.length && progress > 0.008) {
        const upto = Math.max(2, Math.round(progress * (routePx.length - 1)) + 1);
        const flown = routePx.slice(0, upto);
        flown.push(livePx);
        const d = flown
          .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`)
          .join('');
        svg.push(`<path class="flown" d="${d}"/>`);
      }
    }

    el.mapSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    el.mapSvg.innerHTML = svg.join('');
    el.mapMarkers.innerHTML = '';

    const compact = routePx.length
      ? Math.hypot(routePx[0][0] - routePx[routePx.length - 1][0], routePx[0][1] - routePx[routePx.length - 1][1]) < 90
      : false;

    if (hasOrigin) {
      const [x, y] = routePx.length ? routePx[0] : toPx(gcLons.length ? gcLons[0] * RAD : origin.lon * RAD, origin.lat);
      addMapMarker(x, y, origin.iata || origin.icao || '?', origin.city || origin.name || '', false, W, H, compact);
    }
    if (hasDest) {
      const [x, y] = routePx.length
        ? routePx[routePx.length - 1]
        : toPx(gcLons.length ? gcLons[gcLons.length - 1] * RAD : dest.lon * RAD, dest.lat);
      addMapMarker(x, y, dest.iata || dest.icao || '?', dest.city || dest.name || '', true, W, H, compact);
    }

    if (livePx && livePx[0] > -20 && livePx[0] < W + 20 && livePx[1] > -20 && livePx[1] < H + 20) {
      const plane = document.createElement('div');
      plane.className = 'map-plane' + (liveAge() > 180 ? ' is-stale' : '');
      plane.style.left = `${(livePx[0] / W) * 100}%`;
      plane.style.top = `${(livePx[1] / H) * 100}%`;
      plane.style.setProperty('--track', `${Number.isFinite(live.track) ? live.track : 0}deg`);
      plane.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PLANE_PATH}"/></svg>`;
      el.mapMarkers.appendChild(plane);
    }

    const midLat = hasOrigin && hasDest ? (origin.lat + dest.lat) / 2 : hasLive ? live.lat : 0;
    const mPerPx = 6371000 * Math.cos(clamp(midLat, -80, 80) * RAD) * scale;
    const idealKm = (110 * mPerPx) / 1000;
    const choices = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 4000, 8000];
    let best = choices[0];
    let bestScore = Infinity;
    for (const km of choices) {
      const score = Math.abs(Math.log(km / Math.max(idealKm, 0.0001)));
      if (score < bestScore) {
        bestScore = score;
        best = km;
      }
    }
    const barPx = clamp((best * 1000) / mPerPx, 40, 150);
    el.rScale.style.setProperty('--scale-width', `${barPx.toFixed(0)}px`);
    el.rScale.textContent = `${fmtNum(best)} km`;

    const nameOrigin = (origin && (origin.name || origin.city || origin.iata)) || 'departure';
    const nameDest = (dest && (dest.name || dest.city || dest.iata)) || 'destination';
    const description = [];
    if (hasOrigin && hasDest) description.push(`Route from ${nameOrigin} to ${nameDest}.`);
    if (live) {
      const rem = dest ? haversineKm(live, dest) : null;
      description.push(
        rem != null
          ? `Aircraft is ${fmtNum(rem)} km from ${nameDest}.`
          : 'Live aircraft position.',
      );
    } else {
      description.push('No live position.');
    }
    el.map.setAttribute('aria-label', 'Map. ' + description.join(' '));
  }

  function addMapMarker(x, y, code, city, isDest, W, H, compact) {
    const marker = document.createElement('div');
    marker.className = 'map-mark' + (isDest ? ' dest' : '');
    if (y > H * 0.62) marker.classList.add('lift');
    if (x < W * 0.12) marker.classList.add('align-left');
    if (x > W * 0.88) marker.classList.add('align-right');
    marker.style.left = `${(x / W) * 100}%`;
    marker.style.top = `${(y / H) * 100}%`;

    const dot = document.createElement('span');
    dot.className = 'map-dot';
    const label = document.createElement('span');
    label.className = 'map-mark-label';
    label.textContent = code;
    if (city && !compact) {
      const small = document.createElement('small');
      small.textContent = city;
      label.appendChild(small);
    }
    marker.append(dot, label);
    el.mapMarkers.appendChild(marker);
  }

  /* ------------------------------------------------------------------ */
  /* Ticker                                                              */
  /* ------------------------------------------------------------------ */

  function startTicker() {
    clearInterval(tickTimer);
    tickTimer = setInterval(tick, 12000);
  }

  function tick() {
    if (state.view !== 'result' || document.hidden || state.error || state.loading) return;
    if (
      shouldCheckLive() &&
      !state.liveLoading &&
      Date.now() - state.lastLiveAt > 20000
    ) {
      refreshLive();
    } else {
      render();
    }
  }

  async function refreshLive() {
    if (!state.callsign || state.liveLoading) return;
    const run = runId;
    state.liveLoading = true;
    let live = await fetchLive(state.callsign);
    if (!live) {
      const alternate = state.airlabsHex || state.airlabsReg;
      if (alternate && alternate !== state.callsign) live = await fetchLive(alternate);
    }
    if (run !== runId) return;
    state.liveLoading = false;
    state.lastLiveAt = Date.now();
    let changed = false;
    if (live) {
      state.live = live;
      changed = adoptLiveCallsign(live);
    } else if (!state.live && state.airlabsLive) {
      state.live = state.airlabsLive;
    }
    state.liveError = liveRequestFailed;
    render();
    if (changed) syncUrl();
  }

  /* ------------------------------------------------------------------ */
  /* Details dialog                                                      */
  /* ------------------------------------------------------------------ */

  function openDetails({ expandCallsign = false } = {}) {
    if (!state.flight) return;
    const origin = state.route && state.route.origin;
    const dest = state.route && state.route.destination;
    const depTz = tzFor(origin && origin.iata, origin && origin.icao);
    const arrTz = tzFor(dest && dest.iata, dest && dest.icao);

    el.lblDep.textContent = origin && origin.iata ? `Departs from ${origin.iata}` : 'Departs';
    el.lblArr.textContent = dest && dest.iata ? `Arrives at ${dest.iata}` : 'Arrives';
    el.inDep.value = state.depUtc ? toLocalInput(state.depUtc, depTz) : '';
    el.inArr.value = state.arrUtc ? toLocalInput(state.arrUtc, arrTz) : '';
    el.inDepTerminal.value = state.depTerminal;
    el.inDepGate.value = state.depGate;
    el.inArrTerminal.value = state.arrTerminal;
    el.inArrGate.value = state.arrGate;
    el.inCallsign.value = state.callsign || '';
    el.detailsError.hidden = true;

    const hasKey = Boolean(storageGet(LS.key));
    el.inKey.value = '';
    el.inKey.placeholder = hasKey ? 'Key saved — paste a new one to replace' : 'Paste key';
    el.keyStatus.textContent = hasKey
      ? state.keyBad
        ? 'The saved key was not accepted. Replace or remove it.'
        : 'A key is saved in this browser. It is not in the link.'
      : state.keyBad
        ? 'The saved key was not accepted.'
        : '';

    if (!el.detailsDialog.open) el.detailsDialog.showModal();
    if (expandCallsign && el.callsignDetails) {
      el.callsignDetails.open = true;
      el.inCallsign.focus();
    }
  }

  function saveDetails(event) {
    event.preventDefault();
    if (!state.flight) return;
    const origin = state.route && state.route.origin;
    const dest = state.route && state.route.destination;
    const depTz = tzFor(origin && origin.iata, origin && origin.icao);
    const arrTz = tzFor(dest && dest.iata, dest && dest.icao);

    const dep = el.inDep.value ? parseLocalInput(el.inDep.value, depTz) : null;
    const arr = el.inArr.value ? parseLocalInput(el.inArr.value, arrTz) : null;

    if (el.inDep.value && !dep) {
      el.detailsError.textContent = 'The departure time is not valid.';
      el.detailsError.hidden = false;
      return;
    }
    if (el.inArr.value && !arr) {
      el.detailsError.textContent = 'The arrival time is not valid.';
      el.detailsError.hidden = false;
      return;
    }
    if (dep && arr && arr.getTime() <= dep.getTime()) {
      el.detailsError.textContent = 'The arrival time must be after the departure time.';
      el.detailsError.hidden = false;
      return;
    }

    state.depUtc = dep;
    state.arrUtc = arr;
    state.depTerminal = clean(el.inDepTerminal.value, 8);
    state.depGate = clean(el.inDepGate.value, 8);
    state.arrTerminal = clean(el.inArrTerminal.value, 8);
    state.arrGate = clean(el.inArrGate.value, 8);
    if (dep) state.date = ymdInTz(dep, depTz);
    if (dep || arr) state.timesSource = 'manual';

    const callsign = clean(el.inCallsign.value, 10).toUpperCase();
    if (callsign && callsign !== state.callsign) {
      state.pinnedCallsign = callsign;
      state.callsign = callsign;
      state.live = null;
      state.lastLiveAt = 0;
    } else if (!callsign && state.pinnedCallsign) {
      state.pinnedCallsign = null;
      state.callsign = pickCallsign(state.flight, state.route, null);
      state.live = null;
      state.lastLiveAt = 0;
    }

    if (!dep && !arr) state.timesSource = null;

    el.detailsDialog.close();
    el.detailsError.hidden = true;
    syncUrl();
    render();
    toast('Details saved. The link now shows them.');

    if (shouldCheckLive() && !state.live) {
      refreshLive();
    }
  }

  function saveKey(event) {
    event.preventDefault();
    const key = el.inKey.value.trim();
    if (!key) {
      el.keyStatus.textContent = 'Paste a key first.';
      return;
    }
    storageSet(LS.key, key);
    el.inKey.value = '';
    el.inKey.placeholder = 'Key saved — paste a new one to replace';
    el.keyStatus.textContent = 'Key saved in this browser. It is never put in the link.';
    state.keyBad = false;

    if (state.view === 'result' && state.flight && state.timesSource !== 'manual' && state.timesSource !== 'url') {
      useKeyForCurrentFlight();
    }
  }

  async function useKeyForCurrentFlight() {
    if (!state.flight) return;
    const run = runId;
    el.keyStatus.textContent = 'Loading the schedule…';
    const airlabs = await fetchAirlabsSafe();
    if (run !== runId) return;
    if (airlabs && applyAirlabs(airlabs, state.route && state.route.origin)) {
      if (airlabs.flight_icao && !state.callsign) state.callsign = clean(airlabs.flight_icao, 10).toUpperCase();
      state.callsign = pickCallsign(state.flight, state.route, airlabs);
      state.lastLiveAt = 0;
      syncUrl();
      render();
      el.keyStatus.textContent = 'Times loaded from AirLabs and saved into the link.';
      if (shouldCheckLive() && !state.live) refreshLive();
    } else {
      el.keyStatus.textContent = state.keyBad
        ? 'The key was not accepted. Check it and try again.'
        : 'Key saved, but there is no matching schedule for this date.';
    }
  }

  /* ------------------------------------------------------------------ */
  /* Sharing                                                             */
  /* ------------------------------------------------------------------ */

  async function copyLink() {
    syncUrl();
    const url = buildShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied. Send it to your parents.');
    } catch {
      fallbackCopy(url);
    }
  }

  function fallbackCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      toast('Link copied. Send it to your parents.');
    } catch {
      toast('Couldn’t copy automatically. Select the address bar and copy the link.');
    }
    area.remove();
  }

  async function shareLink() {
    if (!navigator.share) return;
    syncUrl();
    try {
      const origin = state.route && state.route.origin;
      const dest = state.route && state.route.destination;
      const routeText =
        origin && dest && origin.city && dest.city
          ? `, ${origin.city} to ${dest.city}`
          : '';
      await navigator.share({
        title: state.flight ? `Follow ${displayFlight(state.flight)}` : 'Where to Next',
        text: state.flight
          ? `Follow this flight: ${displayFlight(state.flight)}${routeText}.`
          : 'Follow this flight on Where to Next.',
        url: buildShareUrl(),
      });
    } catch (error) {
      if (error.name !== 'AbortError') copyLink();
    }
  }

  function toast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('is-on'), 3600);
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */

  function wireEvents() {
    el.form.addEventListener('submit', (event) => {
      event.preventDefault();
      const flight = parseFlight(el.flight.value);
      const date = el.date.value;
      if (!flight) {
        el.formError.textContent =
          'That doesn’t look like a flight number. Use the letters and number on your ticket, like LH400.';
        el.formError.hidden = false;
        el.flight.setAttribute('aria-invalid', 'true');
        el.flight.focus();
        return;
      }
      if (!isYmd(date)) {
        el.formError.textContent = 'Pick the date you fly.';
        el.formError.hidden = false;
        el.date.setAttribute('aria-invalid', 'true');
        el.date.focus();
        return;
      }
      el.formError.hidden = true;
      el.flight.removeAttribute('aria-invalid');
      el.date.removeAttribute('aria-invalid');
      startFlight(flight, date, { push: true });
    });

    el.flight.addEventListener('input', () => {
      el.formError.hidden = true;
      el.flight.removeAttribute('aria-invalid');
    });
    el.date.addEventListener('input', () => {
      el.formError.hidden = true;
      el.date.removeAttribute('aria-invalid');
    });

    $$('[data-example]').forEach((button) => {
      button.addEventListener('click', () => {
        const flight = parseFlight(button.dataset.example);
        if (!flight) return;
        el.flight.value = flight.input;
        el.date.value = todayYmd();
        startFlight(flight, todayYmd(), { push: true });
      });
    });

    el.newSearch.addEventListener('click', () => showSearch({ keep: true }));
    el.copy.addEventListener('click', copyLink);
    el.share.addEventListener('click', shareLink);

    el.errorRetry.addEventListener('click', () => {
      if (!state.flight) return;
      ++runId;
      state.error = null;
      loadFlight();
    });
    el.errorNew.addEventListener('click', () => showSearch({ keep: true }));

    $$('[data-open]').forEach((button) => {
      button.addEventListener('click', () => {
        const target = button.dataset.open;
        if (target === 'about') {
          if (!el.aboutDialog.open) el.aboutDialog.showModal();
        } else if (target === 'details') {
          openDetails({ expandCallsign: button.dataset.focusCallsign === 'true' });
        }
      });
    });

    $$('[data-close]').forEach((button) => {
      button.addEventListener('click', () => {
        const dialog = button.closest('dialog');
        if (dialog) dialog.close();
      });
    });

    $$('dialog').forEach((dialog) => {
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
      });
    });

    el.detailsForm.addEventListener('submit', saveDetails);
    el.keyForm.addEventListener('submit', saveKey);
    el.clearKey.addEventListener('click', () => {
      storageRemove(LS.key);
      el.inKey.value = '';
      el.inKey.placeholder = 'Paste key';
      el.keyStatus.textContent = 'Key removed.';
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.view === 'result' && !state.error) {
        if (shouldCheckLive() && Date.now() - state.lastLiveAt > 20000) refreshLive();
        else render();
      }
    });

    window.addEventListener('popstate', () => {
      const params = readParams();
      if (params) {
        applyParams(params);
        loadFlight();
      } else {
        showSearch({ keep: true });
      }
    });

    if (window.ResizeObserver) {
      const observer = new ResizeObserver(() => {
        if (state.view === 'result' && !state.error) {
          requestAnimationFrame(() => renderMap(true));
        }
      });
      observer.observe(el.map);
    }
  }

  function applyParams(params) {
    ++runId;
    state.flight = params.flight;
    state.date = params.date;
    resetState();
    state.depUtc = params.dep;
    state.arrUtc = params.arr;
    state.depTerminal = params.depTerminal;
    state.depGate = params.depGate;
    state.arrTerminal = params.arrTerminal;
    state.arrGate = params.arrGate;
    state.pinnedCallsign = params.callsign || null;
    state.callsign = params.callsign || null;
    state.timesSource = params.dep || params.arr
      ? params.source === 'a'
        ? 'airlabs'
        : params.source === 'y'
          ? 'manual'
          : 'url'
      : null;

    if (
      params.originCode &&
      params.destCode &&
      params.ox != null &&
      params.oy != null &&
      params.ax != null &&
      params.ay != null
    ) {
      state.route = {
        airline: null,
        callsignIcao: null,
        origin: {
          iata: params.originCode,
          icao: '',
          name: '',
          city: '',
          country: '',
          lat: params.ox,
          lon: params.oy,
        },
        destination: {
          iata: params.destCode,
          icao: '',
          name: '',
          city: '',
          country: '',
          lat: params.ax,
          lon: params.ay,
        },
        source: 'link',
        provisional: true,
      };
    }
  }

  async function init() {
    el.date.value = todayYmd();
    wireEvents();
    if (navigator.share) el.share.hidden = false;

    const params = readParams();
    if (params) {
      applyParams(params);
      setView('result');
      window.scrollTo({ top: 0, behavior: 'auto' });
      await loadFlight();
      return;
    }

    setView('search');
    const fromUrl = new URLSearchParams(location.search);
    if (fromUrl.get('f')) {
      el.flight.value = clean(fromUrl.get('f'), 8);
      el.formError.textContent =
        'That link is missing a valid flight number or date. Enter them again below.';
      el.formError.hidden = false;
    }
  }

  init();
})();
