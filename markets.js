/* A5Ak Markets: access gate + widget loading + PWA */
(function () {
  'use strict';

  var ENDPOINT = 'https://a5ak-chat.pages.dev/';
  var KEY_STORAGE = 'a5ak_gate';

  var gate = document.getElementById('gate');
  var gateInput = document.getElementById('gate-input');
  var gateBtn = document.getElementById('gate-btn');
  var gateErr = document.getElementById('gate-err');
  var app = document.getElementById('mk-app');

  var GATE = { key: '' };
  try { GATE.key = localStorage.getItem(KEY_STORAGE) || ''; } catch (e) {}

  function setLocked(on) {
    if (gate) gate.hidden = !on;
    if (app) app.hidden = on;
    document.body.classList.toggle('mk-locked', on);
  }

  function forceRelock() {
    GATE.key = '';
    try { localStorage.removeItem(KEY_STORAGE); } catch (e) {}
    setLocked(true);
  }

  /* 'ok' | 'unauthorized' | 'error' — a network error is not a wrong password */
  function validateKey(k) {
    return fetch(ENDPOINT + 'history?limit=1', { headers: { 'X-Access-Key': k } })
      .then(function (r) { return r.status === 401 ? 'unauthorized' : (r.ok ? 'ok' : 'error'); })
      .catch(function () { return 'error'; });
  }

  function tryUnlock() {
    if (!gateInput) return;
    var k = gateInput.value.trim();
    if (!k) return;
    gateErr.hidden = true;
    gateBtn.disabled = true;
    validateKey(k).then(function (res) {
      gateBtn.disabled = false;
      if (res !== 'ok') { gateErr.hidden = false; return; }
      GATE.key = k;
      try { localStorage.setItem(KEY_STORAGE, k); } catch (e) {}
      setLocked(false);
      loadWidgets();
    });
  }

  if (gateBtn) gateBtn.addEventListener('click', tryUnlock);
  if (gateInput) gateInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); tryUnlock(); }
  });

  /* TradingView official embeds, injected only after unlock */
  var widgetsLoaded = false;

  function injectWidget(host, src, config) {
    var wrap = document.createElement('div');
    wrap.className = 'tradingview-widget-container mk-fill';
    var inner = document.createElement('div');
    inner.className = 'tradingview-widget-container__widget mk-fill';
    wrap.appendChild(inner);
    var s = document.createElement('script');
    s.type = 'text/javascript';
    s.src = src;
    s.async = true;
    s.textContent = JSON.stringify(config);
    wrap.appendChild(s);
    host.appendChild(wrap);
  }

  function loadWidgets() {
    if (widgetsLoaded) return;
    widgetsLoaded = true;

    injectWidget(document.getElementById('mk-tape'),
      'https://s3.tradingview.com/external-embedding/embed-widget-ticker-tape.js', {
        symbols: [
          { proName: 'FX:EURUSD', title: 'يورو / دولار' },
          { proName: 'FX:GBPUSD', title: 'جنيه / دولار' },
          { proName: 'FX:USDJPY', title: 'دولار / ين' },
          { proName: 'OANDA:XAUUSD', title: 'الذهب' },
          { proName: 'TVC:USOIL', title: 'النفط الأمريكي' },
          { proName: 'BITSTAMP:BTCUSD', title: 'بيتكوين' },
          { proName: 'BITSTAMP:ETHUSD', title: 'إيثيريوم' },
          { proName: 'SP:SPX', title: 'S&P 500' },
          { proName: 'NASDAQ:NDX', title: 'ناسداك 100' }
        ],
        showSymbolLogo: true,
        isTransparent: true,
        displayMode: 'adaptive',
        colorTheme: 'dark',
        locale: 'ar'
      });

    injectWidget(document.getElementById('mk-chart'),
      'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js', {
        autosize: true,
        symbol: 'FX:EURUSD',
        interval: '60',
        timezone: 'Asia/Damascus',
        theme: 'dark',
        style: '1',
        locale: 'ar',
        backgroundColor: 'rgba(5, 8, 7, 1)',
        gridColor: 'rgba(53, 224, 138, 0.06)',
        withdateranges: true,
        hide_side_toolbar: false,
        allow_symbol_change: true,
        details: true,
        calendar: true,
        support_host: 'https://www.tradingview.com'
      });

    injectWidget(document.getElementById('mk-overview'),
      'https://s3.tradingview.com/external-embedding/embed-widget-market-overview.js', {
        colorTheme: 'dark',
        dateRange: '1D',
        showChart: true,
        locale: 'ar',
        largeChartUrl: '',
        isTransparent: true,
        showSymbolLogo: true,
        showFloatingTooltip: false,
        width: '100%',
        height: '100%',
        plotLineColorGrowing: 'rgba(53, 224, 138, 1)',
        plotLineColorFalling: 'rgba(240, 90, 90, 1)',
        gridLineColor: 'rgba(53, 224, 138, 0.06)',
        scaleFontColor: 'rgba(151, 179, 163, 1)',
        belowLineFillColorGrowing: 'rgba(53, 224, 138, 0.12)',
        belowLineFillColorFalling: 'rgba(240, 90, 90, 0.12)',
        symbolActiveColor: 'rgba(53, 224, 138, 0.12)',
        tabs: [
          { title: 'مؤشرات عالمية', symbols: [
            { s: 'SP:SPX', d: 'S&P 500' },
            { s: 'NASDAQ:NDX', d: 'ناسداك 100' },
            { s: 'TVC:DJI', d: 'داو جونز' },
            { s: 'FOREXCOM:UK100', d: 'فوتسي 100' },
            { s: 'FOREXCOM:DEU40', d: 'داكس 40' }
          ] },
          { title: 'عملات', symbols: [
            { s: 'FX:EURUSD', d: 'يورو / دولار' },
            { s: 'FX:GBPUSD', d: 'جنيه / دولار' },
            { s: 'FX:USDJPY', d: 'دولار / ين' },
            { s: 'FX:AUDUSD', d: 'دولار أسترالي / دولار' },
            { s: 'FX:USDCAD', d: 'دولار / دولار كندي' },
            { s: 'FX:USDCHF', d: 'دولار / فرنك' }
          ] },
          { title: 'كريبتو', symbols: [
            { s: 'BITSTAMP:BTCUSD', d: 'بيتكوين' },
            { s: 'BITSTAMP:ETHUSD', d: 'إيثيريوم' },
            { s: 'BINANCE:SOLUSDT', d: 'سولانا' },
            { s: 'BINANCE:XRPUSDT', d: 'ريبل' },
            { s: 'BINANCE:BNBUSDT', d: 'بينانس كوين' },
            { s: 'BINANCE:ADAUSDT', d: 'كاردانو' }
          ] },
          { title: 'سلع', symbols: [
            { s: 'OANDA:XAUUSD', d: 'الذهب' },
            { s: 'OANDA:XAGUSD', d: 'الفضة' },
            { s: 'TVC:USOIL', d: 'النفط الأمريكي' },
            { s: 'TVC:UKOIL', d: 'برنت' }
          ] }
        ]
      });

    injectWidget(document.getElementById('mk-screener'),
      'https://s3.tradingview.com/external-embedding/embed-widget-screener.js', {
        width: '100%',
        height: '100%',
        defaultColumn: 'overview',
        defaultScreen: 'general',
        market: 'forex',
        showToolbar: true,
        colorTheme: 'dark',
        locale: 'ar',
        isTransparent: true
      });

    function bootICT(){ if (window.ICT) window.ICT.boot(); }
    bootICT();
    if (!window.ICT) { var tries = 0; var iv = setInterval(function(){ tries++; if (window.ICT) { window.ICT.boot(); clearInterval(iv); } else if (tries > 40) clearInterval(iv); }, 250); }
  }

  /* Install prompt (PWA) */
  var installBtn = document.getElementById('install-btn');
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstall = e;
    if (installBtn) installBtn.hidden = false;
  });
  if (installBtn) installBtn.addEventListener('click', function () {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    deferredInstall.userChoice.finally(function () {
      deferredInstall = null;
      installBtn.hidden = true;
    });
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  /* Boot: stored key opens directly (same origin as the SEO tool gate),
     revalidated in the background so a revoked password relocks. */
  if (GATE.key) {
    setLocked(false);
    loadWidgets();
    validateKey(GATE.key).then(function (res) { if (res === 'unauthorized') forceRelock(); });
  } else {
    setLocked(true);
  }
})();
