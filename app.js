// A5Ak Ali SEO — front-end.
// Chat calls a Cloudflare Pages Function (Workers AI). No secrets, tokens or keys live here.

// 1) Matrix rain
(function () {
  var c = document.getElementById('matrix');
  if (!c) return;
  var x = c.getContext('2d');
  var drops = [];
  function resize() {
    c.width = window.innerWidth; c.height = window.innerHeight;
    drops = Array(Math.floor(c.width / 16)).fill(0);
  }
  resize();
  window.addEventListener('resize', resize);
  var chars = '01アイウエオ<>/\\$#@*SEO';
  setInterval(function () {
    x.fillStyle = 'rgba(0,0,0,0.08)';
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#00ff41';
    x.font = '16px monospace';
    drops.forEach(function (y, i) {
      x.fillText(chars[Math.floor(Math.random() * chars.length)], i * 16, y * 16);
      drops[i] = (y * 16 > c.height && Math.random() > 0.98) ? 0 : y + 1;
    });
  }, 50);
})();

// 2) Chat — real answers from Gemma via Cloudflare Workers AI
(function () {
  var ENDPOINT = 'https://a5ak-chat.pages.dev/';
  var form = document.getElementById('task-form');
  var input = document.getElementById('task-input');
  var chat = document.getElementById('chat');
  if (!form || !chat) return;
  var history = [];
  var busy = false;

  function addMsg(who, icon, text, cls) {
    var div = document.createElement('div');
    div.className = 'msg ' + cls;
    var av = document.createElement('span');
    av.className = 'avatar';
    var ic = document.createElement('i');
    ic.className = 'ti ' + icon;
    av.appendChild(ic);
    var bubble = document.createElement('div');
    bubble.className = 'bubble';
    var strong = document.createElement('strong');
    strong.textContent = who;
    var span = document.createElement('span');
    span.style.whiteSpace = 'pre-wrap';
    span.textContent = text;
    bubble.appendChild(strong);
    bubble.appendChild(span);
    div.appendChild(av);
    div.appendChild(bubble);
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var task = input.value.trim();
    if (!task) return;
    addMsg('المدير', 'ti-user', task, 'manager');
    input.value = '';
    history.push({ role: 'user', content: task });
    busy = true;
    var btn = form.querySelector('button[type=submit]');
    if (btn) btn.disabled = true;
    var wait = addMsg('Gemma', 'ti-sparkles', 'يكتب الرد…', 'bot');

    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, 45000);
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history.slice(-10) }),
      signal: ctl.signal
    }).then(function (r) {
      return r.json().then(function (d) { return { ok: r.ok, d: d }; });
    }).then(function (res) {
      if (!res.ok || !res.d || !res.d.reply) throw new Error('bad');
      history.push({ role: 'assistant', content: res.d.reply });
      wait.querySelector('strong').textContent = 'Gemma · ' + (res.d.provider || 'Cloudflare Workers AI');
      wait.querySelector('span:last-child').textContent = res.d.reply;
    }).catch(function () {
      history.pop();
      wait.classList.add('error');
      wait.querySelector('strong').textContent = 'خطأ';
      wait.querySelector('span:last-child').textContent = 'تعذّر الاتصال بالخدمة الآن (قد يكون الحد المجاني اليومي انتهى أو الخدمة متوقفة مؤقتاً). حاول لاحقاً.';
    }).then(function () {
      clearTimeout(timer);
      busy = false;
      if (btn) btn.disabled = false;
      chat.scrollTop = chat.scrollHeight;
    });
  });
})();
