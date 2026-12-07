/* A5Ak "Ali Alhag" ICT chart: Lightweight Charts + Binance public klines.
   ICT-style overlays: FVG zones, order blocks, killzones, liquidity lines.
   Visualization aid for analysis only. */
(function () {
  'use strict';

  var PAL = {
    bg: '#050807',
    grid: 'rgba(53,224,138,0.06)',
    text: '#97b3a3',
    up: '#35e08a',
    down: '#f05a5a',
    fvgUp: 'rgba(53,224,138,0.13)',
    fvgUpLine: 'rgba(53,224,138,0.45)',
    fvgDown: 'rgba(240,90,90,0.12)',
    fvgDownLine: 'rgba(240,90,90,0.45)',
    obUp: 'rgba(53,190,224,0.14)',
    obUpLine: 'rgba(53,190,224,0.5)',
    obDown: 'rgba(190,120,240,0.14)',
    obDownLine: 'rgba(190,120,240,0.5)',
    kz: 'rgba(53,224,138,0.045)',
    liq: 'rgba(245,196,81,0.85)'
  };

  var host = document.getElementById('ict-chart');
  if (!host) return;

  var chart = null, candleSeries = null, overlay = null, octx = null;
  var candles = [];       // {time(sec), open, high, low, close}
  var layers = { fvg: true, ob: true, kz: true, liq: true };
  var zones = { fvg: [], ob: [], liq: [], kz: [] };
  var curSymbol = 'BTCUSDT', curInterval = '1h';
  var lwcLoaded = false, booted = false;

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  function ensureLib() {
    if (lwcLoaded) return Promise.resolve();
    return loadScript('https://unpkg.com/lightweight-charts@4.2.3/dist/lightweight-charts.standalone.production.js')
      .then(function () { lwcLoaded = true; });
  }

  function fetchKlines(symbol, interval) {
    var url = 'https://api.binance.com/api/v3/klines?symbol=' + symbol + '&interval=' + interval + '&limit=500';
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('klines ' + r.status);
      return r.json();
    }).then(function (rows) {
      return rows.map(function (k) {
        return { time: Math.floor(k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4] };
      });
    });
  }

  /* ---------- ICT computations ---------- */

  function computeFVG(cs) {
    var out = [];
    for (var i = 2; i < cs.length; i++) {
      var a = cs[i - 2], c = cs[i];
      if (c.low > a.high) {
        out.push({ t1: cs[i - 1].time, t2: null, top: c.low, bot: a.high, dir: 'up' });
      } else if (c.high < a.low) {
        out.push({ t1: cs[i - 1].time, t2: null, top: a.low, bot: c.high, dir: 'down' });
      }
    }
    // trim: keep zones not yet fully revisited, cap at 40 most recent
    return out.filter(function (z) {
      for (var j = cs.findIndex(function (c) { return c.time === z.t1; }) + 2; j < cs.length; j++) {
        if (z.dir === 'up' && cs[j].low <= z.bot) return false;
        if (z.dir === 'down' && cs[j].high >= z.top) return false;
      }
      return true;
    }).slice(-40);
  }

  function computeOB(cs, fvgs) {
    // heuristic: the last opposite candle before a displacement that created an FVG
    var out = [];
    fvgs.forEach(function (z) {
      var idx = -1;
      for (var i = 0; i < cs.length; i++) if (cs[i].time === z.t1) { idx = i; break; }
      if (idx < 1) return;
      for (var j = idx; j >= Math.max(0, idx - 3); j--) {
        var c = cs[j];
        if (z.dir === 'up' && c.close < c.open) {
          out.push({ t1: c.time, top: c.high, bot: c.low, dir: 'up' });
          return;
        }
        if (z.dir === 'down' && c.close > c.open) {
          out.push({ t1: c.time, top: c.high, bot: c.low, dir: 'down' });
          return;
        }
      }
    });
    return out.slice(-25);
  }

  function computeLiquidity(cs) {
    var out = [];
    var n = 3;
    for (var i = n; i < cs.length - n; i++) {
      var isHigh = true, isLow = true;
      for (var j = i - n; j <= i + n; j++) {
        if (cs[j].high > cs[i].high) isHigh = false;
        if (cs[j].low < cs[i].low) isLow = false;
      }
      if (isHigh) out.push({ t: cs[i].time, price: cs[i].high, kind: 'BSL' });
      if (isLow) out.push({ t: cs[i].time, price: cs[i].low, kind: 'SSL' });
    }
    // keep only the most recent few levels
    return out.slice(-8);
  }

  function computeKillzones(cs) {
    // Damascus-time sessions: London 10:00-13:00, New York 15:30-18:30
    var out = [];
    if (!cs.length) return out;
    var seen = {};
    cs.forEach(function (c) {
      var d = new Date(c.time * 1000);
      var mins = d.getHours() * 60 + d.getMinutes();
      var day = d.toDateString();
      function inKZ(start, end) { return mins >= start && mins < end; }
      var mark = null;
      if (inKZ(600, 780)) mark = 'LDN';
      else if (inKZ(930, 1110)) mark = 'NY';
      if (mark && !seen[day + mark]) {
        seen[day + mark] = true;
        out.push({ t: c.time, label: mark });
      }
    });
    return out.slice(-12);
  }

  /* ---------- rendering ---------- */

  function buildChart() {
    chart = LightweightCharts.createChart(host, {
      autoSize: true,
      layout: {
        background: { type: 'solid', color: PAL.bg },
        textColor: PAL.text,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 11
      },
      grid: {
        vertLines: { color: PAL.grid },
        horzLines: { color: PAL.grid }
      },
      rightPriceScale: { borderColor: 'rgba(53,224,138,0.2)' },
      timeScale: { borderColor: 'rgba(53,224,138,0.2)', timeVisible: true, secondsVisible: false },
      crosshair: {
        vertLine: { color: 'rgba(53,224,138,0.35)', labelBackgroundColor: '#0f2a1c' },
        horzLine: { color: 'rgba(53,224,138,0.35)', labelBackgroundColor: '#0f2a1c' }
      }
    });
    candleSeries = chart.addCandlestickSeries({
      upColor: PAL.up, downColor: PAL.down,
      wickUpColor: PAL.up, wickDownColor: PAL.down,
      borderVisible: false
    });
    overlay = document.createElement('canvas');
    overlay.className = 'ict-overlay';
    host.appendChild(overlay);
    octx = overlay.getContext('2d');
    chart.timeScale().subscribeVisibleLogicalRangeChange(drawOverlay);
    chart.subscribeCrosshairMove(drawOverlay);
    window.addEventListener('resize', drawOverlay);
  }

  function sizeOverlay() {
    if (!overlay || !host) return;
    var r = host.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    overlay.width = r.width * dpr;
    overlay.height = r.height * dpr;
    overlay.style.width = r.width + 'px';
    overlay.style.height = r.height + 'px';
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawOverlay() {
    if (!chart || !candleSeries || !overlay || !candles.length) return;
    sizeOverlay();
    var r = host.getBoundingClientRect();
    octx.clearRect(0, 0, r.width, r.height);
    var ts = chart.timeScale();
    var lastTime = candles[candles.length - 1].time;
    var xEnd = r.width + 40;

    function xOf(t) {
      var x = ts.timeToCoordinate(t);
      return x === null ? null : x;
    }
    function yOf(p) {
      var y = candleSeries.priceToCoordinate(p);
      return y === null ? null : y;
    }

    // killzones: shade from session start to ~session end (approx 3h bars)
    if (layers.kz) {
      zones.kz.forEach(function (z) {
        var x1 = xOf(z.t);
        var x2 = xOf(z.t + 3 * 3600);
        if (x1 === null || x2 === null) return;
        octx.fillStyle = PAL.kz;
        octx.fillRect(x1, 0, Math.max(2, x2 - x1), r.height);
        octx.fillStyle = 'rgba(151,179,163,0.55)';
        octx.font = '9px "JetBrains Mono", monospace';
        octx.fillText(z.label, x1 + 3, 12);
      });
    }

    function rect(z, fill, line) {
      var x1 = xOf(z.t1);
      if (x1 === null) return;
      var yT = yOf(z.top), yB = yOf(z.bot);
      if (yT === null || yB === null) return;
      octx.fillStyle = fill;
      octx.fillRect(x1, yT, xEnd - x1, yB - yT);
      octx.strokeStyle = line;
      octx.lineWidth = 1;
      octx.strokeRect(x1, yT, xEnd - x1, yB - yT);
    }

    if (layers.fvg) zones.fvg.forEach(function (z) {
      rect(z, z.dir === 'up' ? PAL.fvgUp : PAL.fvgDown, z.dir === 'up' ? PAL.fvgUpLine : PAL.fvgDownLine);
      var x1 = xOf(z.t1);
      if (x1 !== null) {
        octx.fillStyle = 'rgba(151,179,163,0.6)';
        octx.font = '9px "JetBrains Mono", monospace';
        octx.fillText('FVG', x1 + 3, yOf(z.top) - 3 || 10);
      }
    });

    if (layers.ob) zones.ob.forEach(function (z) {
      rect(z, z.dir === 'up' ? PAL.obUp : PAL.obDown, z.dir === 'up' ? PAL.obUpLine : PAL.obDownLine);
      var x1 = xOf(z.t1);
      var yT = yOf(z.top);
      if (x1 !== null && yT !== null) {
        octx.fillStyle = 'rgba(151,179,163,0.6)';
        octx.font = '9px "JetBrains Mono", monospace';
        octx.fillText('OB', x1 + 3, yT - 3);
      }
    });

    if (layers.liq) zones.liq.forEach(function (z) {
      var y = yOf(z.price);
      var x = xOf(z.t);
      if (y === null) return;
      octx.strokeStyle = PAL.liq;
      octx.setLineDash([5, 4]);
      octx.lineWidth = 1;
      octx.beginPath();
      octx.moveTo(x === null ? 0 : x, y);
      octx.lineTo(r.width, y);
      octx.stroke();
      octx.setLineDash([]);
      octx.fillStyle = PAL.liq;
      octx.font = '9px "JetBrains Mono", monospace';
      octx.fillText(z.kind, r.width - 30, y - 3);
    });
  }

  function recompute() {
    zones.fvg = computeFVG(candles);
    zones.ob = computeOB(candles, zones.fvg);
    zones.liq = computeLiquidity(candles);
    zones.kz = computeKillzones(candles);
  }

  function setStatus(msg) {
    var el = document.getElementById('ict-status');
    if (el) el.textContent = msg;
  }

  function load(symbol, interval) {
    curSymbol = symbol; curInterval = interval;
    setStatus('جارٍ تحميل البيانات…');
    fetchKlines(symbol, interval).then(function (cs) {
      candles = cs;
      candleSeries.setData(cs.map(function (c) {
        return { time: c.time, open: c.open, high: c.high, low: c.low, close: c.close };
      }));
      recompute();
      chart.timeScale().fitContent();
      setStatus(symbol.replace('USDT', ' / USDT') + ' · ' + interval + ' · بيانات Binance العامة');
      setTimeout(drawOverlay, 50);
    }).catch(function () {
      setStatus('تعذّر تحميل البيانات من Binance. أعد المحاولة.');
    });
  }

  function boot() {
    if (booted) return;
    booted = true;
    ensureLib().then(function () {
      buildChart();
      load(curSymbol, curInterval);
      document.querySelectorAll('[data-ict-symbol]').forEach(function (b) {
        b.addEventListener('click', function () {
          document.querySelectorAll('[data-ict-symbol]').forEach(function (x) { x.classList.remove('ict-active'); });
          b.classList.add('ict-active');
          load(b.getAttribute('data-ict-symbol'), curInterval);
        });
      });
      document.querySelectorAll('[data-ict-interval]').forEach(function (b) {
        b.addEventListener('click', function () {
          document.querySelectorAll('[data-ict-interval]').forEach(function (x) { x.classList.remove('ict-active'); });
          b.classList.add('ict-active');
          load(curSymbol, b.getAttribute('data-ict-interval'));
        });
      });
      document.querySelectorAll('[data-ict-layer]').forEach(function (b) {
        b.addEventListener('click', function () {
          var k = b.getAttribute('data-ict-layer');
          layers[k] = !layers[k];
          b.classList.toggle('ict-active', layers[k]);
          drawOverlay();
        });
      });
    }).catch(function () {
      setStatus('تعذّر تحميل مكتبة الرسم.');
    });
  }

  window.ICT = { boot: boot };
})();
