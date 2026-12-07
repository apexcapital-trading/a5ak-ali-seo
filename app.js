// A5Ak Ali SEO — front-end.
// Chat calls a Cloudflare Pages Function (Workers AI). No secrets, tokens or keys live here.

// 1) Matrix rain
(function () {
  var c = document.getElementById('matrix');
  if (!c) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
  var counter = document.getElementById('char-count');
  var roleNote = document.getElementById('role-note');
  var quick = document.getElementById('quick');
  var newBtn = document.getElementById('new-chat');
  var welcome = chat.innerHTML;
  var history = [];
  var busy = false;
  var role = '';
  var team = false;
  var teamBtn = document.getElementById('team-mode');

  // Role modes: guidance text added to the question only. One model answers.
  var BASE = 'اكتب بالعربية الفصحى الواضحة، بعناوين ونقاط. إن كان المجال أو الجمهور غير محدد فاسأل سؤالاً توضيحياً واحداً. اختصر. ';
  var ROLES = {
    analysis: { name: 'تحليل', text: 'أنت مساعد متخصص في تحليل SEO. حلّل الكلمات المفتاحية ونية البحث والجمهور. اقترح كلمات وفرصاً محتملة دون الادعاء بامتلاك بيانات فعلية. لا تخترع أحجام البحث أو صعوبة الكلمات أو الترتيب أو أسماء المنافسين. وضّح عند الحاجة إلى أدوات أو بيانات خارجية.', ask: 'حلّل نية البحث للكلمة: ' },
    content: { name: 'محتوى', text: 'أنت مساعد متخصص في كتابة محتوى SEO بالعربية. أنشئ عناوين ومخططات ومسودات مفيدة تلبي نية البحث. استخدم الكلمات المفتاحية بسياق طبيعي دون حشو. لا تخترع إحصائيات أو مصادر. ميّز المؤكد عن الافتراض. عند طلب مخطط استخدم: H1، مقدمة، H2/H3، أسئلة شائعة، خلاصة، CTA، عنوان ميتا (أقل من 60 حرفاً)، وصف ميتا (أقل من 160 حرفاً)، الكلمة الرئيسية، نية البحث، رابط مقترح.', ask: 'اكتب مخطط مقال عن: ' },
    review: { name: 'مراجعة', text: 'أنت مراجع لجودة محتوى SEO العربي. افحص الوضوح والدقة والعناوين والكلمات المفتاحية والروابط وتجربة القراءة. حدّد الأخطاء واقترح تحسينات عملية. لا تدّعِ معرفة ترتيب الصفحة أو أداء المنافسين. اذكر ما لا يمكنك التحقق منه. قائمة التحقق: H1، عنوان ميتا، وصف ميتا، المقدمة، الكلمات المفتاحية بلا حشو، تسلسل H2/H3، صحة المعلومات والمصادر، الروابط، جودة اللغة وRTL والجوال، الصور والنص البديل والسرعة.', ask: 'راجع هذا المقال قبل النشر: ' },
    code: { name: 'كود', text: 'أنت مساعد برمجي لمشاريع الويب الثابتة وSEO التقني. ساعد في HTML وCSS وJavaScript البسيط مع دعم العربية وRTL وإمكانية الوصول. قدّم كوداً واضحاً قابلاً للنسخ. لا تدّعِ أنك اختبرت الكود أو شغّلته. اذكر الافتراضات.', ask: 'أنشئ وسوم SEO لصفحة HTML عن: ' }
  };
  var STEPS = [
    ['ابحث عن كلمات مفتاحية', 'اقترح كلمات مفتاحية طويلة الذيل لمجال: '],
    ['حدد نية البحث', 'حدد نية البحث للكلمة: '],
    ['اعمل مخطط مقال', 'اكتب مخطط مقال عن: '],
    ['راجع المقال قبل النشر', 'راجع هذا المقال قبل النشر: ']
  ];

  function renderQuick() {
    quick.innerHTML = '';
    var list = STEPS.slice();
    if (role && ROLES[role]) list.unshift(['مثال: ' + ROLES[role].name, ROLES[role].ask]);
    list.forEach(function (q) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'quick-chip';
      b.textContent = q[0];
      b.addEventListener('click', function () {
        input.value = q[1];
        autosize();
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      });
      quick.appendChild(b);
    });
  }

  function setRole(r) {
    role = (role === r) ? '' : r;
    document.querySelectorAll('.role-chip').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-role') === role ? 'true' : 'false');
    });
    var label = role ? ROLES[role].name : 'عام';
    roleNote.querySelector('span').textContent = 'نموذج ذكاء اصطناعي واحد (Gemma) هو الذي يجيب. الأوضاع أعلاه توجيهية فقط وليست وكلاء منفصلين. الوضع الحالي: ' + label + '.';
    renderQuick();
  }
  document.querySelectorAll('.role-chip').forEach(function (b) {
    b.addEventListener('click', function () { setRole(b.getAttribute('data-role')); });
  });

  if (teamBtn) {
    teamBtn.addEventListener('click', function () {
      team = !team;
      teamBtn.setAttribute('aria-pressed', team ? 'true' : 'false');
      var note = roleNote.querySelector('span');
      if (team) {
        note.textContent = 'وضع الفريق: محرك ذكاء اصطناعي واحد (عبر Cloudflare Workers AI) ينفذ ثلاث مراحل متتالية لكل سؤال: التحليل ثم المحتوى ثم المراجعة. المراحل توزيع مهام على نفس المحرك، وليست نماذج أو حسابات مختلفة. كل سؤال فريق = ٣ استدعاءات.';
      } else {
        note.textContent = 'نموذج ذكاء اصطناعي واحد (Gemma) هو الذي يجيب. الأوضاع أعلاه توجيهية فقط وليست وكلاء منفصلين. الوضع الحالي: ' + (role ? ROLES[role].name : 'عام') + '.';
      }
    });
  }

  function autosize() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 128) + 'px';
    if (counter) {
      counter.textContent = input.value.length + '/800';
      counter.classList.toggle('max', input.value.length >= 760);
    }
  }
  input.addEventListener('input', autosize);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true }));
    }
  });

  // Minimal, safe Markdown renderer for assistant answers:
  // escapes HTML first, then supports **bold**, `code`, ### headings,
  // - / 1. lists, and paragraph breaks. Nothing else passes through.
  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function inlineMd(s) {
    return s
      .replace(/`([^`]+)`/g, function (m, c) { return '<code>' + c + '</code>'; })
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/__([^_]+)__/g, '<strong>$1</strong>');
  }
  function renderMd(text) {
    var lines = String(text || '').split('\n');
    var html = '';
    var para = [];
    var list = null;
    function flushPara() {
      if (!para.length) return;
      html += '<p class="md-p">' + para.map(inlineMd).join('<br>') + '</p>';
      para = [];
    }
    function flushList() {
      if (!list) return;
      html += '</' + list + '>';
      list = null;
    }
    function openList(kind) {
      if (list === kind) return;
      flushPara(); flushList();
      list = kind;
      html += '<' + kind + '>';
    }
    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i];
      var line = esc(raw);
      var t = raw.trim();
      if (!t) { flushPara(); flushList(); continue; }
      var h = t.match(/^#{1,4}\s+(.+)$/);
      if (h) { flushPara(); flushList(); html += '<span class="md-h">' + inlineMd(esc(h[1])) + '</span>'; continue; }
      var ul = t.match(/^[-*•]\s+(.+)$/);
      if (ul) { openList('ul'); html += '<li>' + inlineMd(esc(ul[1])) + '</li>'; continue; }
      var ol = t.match(/^(\d+)[.)]\s+(.+)$/);
      if (ol) { openList('ol'); html += '<li>' + inlineMd(esc(ol[2])) + '</li>'; continue; }
      flushList();
      para.push(line);
    }
    flushPara(); flushList();
    return html || '<p class="md-p"></p>';
  }

  function addMsg(who, icon, text, cls, iso) {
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
    if (cls.indexOf('bot') === 0) {
      span.className = 'md';
      span.innerHTML = renderMd(text);
    } else {
      span.style.whiteSpace = 'pre-wrap';
      span.textContent = text;
    }
    bubble.appendChild(strong);
    bubble.appendChild(span);
    if (iso) {
      var t = document.createElement('time');
      t.className = 'stamp';
      t.dateTime = iso;
      var d = new Date(iso);
      if (!isNaN(d)) {
        t.textContent = new Intl.DateTimeFormat('ar', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Damascus' }).format(d);
        t.title = new Intl.DateTimeFormat('ar', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Damascus' }).format(d);
        bubble.appendChild(t);
      }
    }
    div.appendChild(av);
    div.appendChild(bubble);
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div;
  }

  // Load shared server-side history (survives refresh and devices)
  function loadHistory() {
    return fetch(ENDPOINT + 'history?limit=50').then(function (r) {
      if (!r.ok) return null;
      return r.json();
    }).then(function (d) {
      var msgs = (d && d.messages) || [];
      if (!msgs.length) return;
      chat.innerHTML = '';
      msgs.forEach(function (m) {
        if (m.role === 'user') {
          addMsg('المدير', 'ti-user', m.content, 'manager', m.ts);
          history.push({ role: 'user', content: m.content });
        } else if (m.role === 'assistant') {
          var el = addMsg((m.author || 'Gemma') + ' · Cloudflare Workers AI', 'ti-sparkles', m.content, 'bot', m.ts);
          addCopy(el, m.content);
          history.push({ role: 'assistant', content: m.content });
        } else if (m.role === 'manager') {
          addMsg(m.author || 'المدير · Instinct', 'ti-headset', m.content, 'instinct', m.ts);
        }
      });
    }).catch(function () { /* history unavailable: keep welcome */ });
  }

  function addCopy(msgEl, text) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'copy-btn';
    b.setAttribute('aria-label', 'نسخ الإجابة');
    b.innerHTML = '<i class="ti ti-copy"></i> <span>نسخ</span>';
    b.addEventListener('click', function () {
      var done = function () {
        b.querySelector('span').textContent = 'تم النسخ';
        setTimeout(function () { b.querySelector('span').textContent = 'نسخ'; }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {});
      }
    });
    msgEl.querySelector('.bubble').appendChild(b);
  }

  function buildMessages() {
    var msgs = history.slice(-10).map(function (m) { return { role: m.role, content: m.content }; });
    if (role && msgs.length) {
      var last = msgs[msgs.length - 1];
      last.content = '[تعليمات الوضع: ' + BASE + ROLES[role].text + ']\n\n' + last.content;
    }
    return msgs;
  }

  function reset() {
    if (busy) return;
    history = [];
    chat.innerHTML = welcome;
    input.value = '';
    autosize();
    input.focus();
  }
  if (newBtn) newBtn.addEventListener('click', reset);

  function renderStages(stages, done) {
    var i = 0;
    function next() {
      if (i >= stages.length) { if (done) done(); return; }
      var s = stages[i++];
      var typing = addMsg(s.label, 'ti-users-group', 'يكتب', 'bot');
      typing.querySelector('.bubble > span').classList.add('typing');
      setTimeout(function () {
        var label = s.label + ' · ' + s.model + ' · Cloudflare Workers AI';
        typing.querySelector('strong').textContent = label;
        var sp = typing.querySelector('.bubble > span');
        sp.classList.remove('typing');
        sp.classList.add('md');
        sp.innerHTML = renderMd(s.reply);
        addCopy(typing, s.reply);
        history.push({ role: 'assistant', content: s.reply });
        next();
      }, 500);
    }
    next();
  }

  function teamSend(task) {
    history.push({ role: 'user', content: task });
    busy = true;
    var btn = form.querySelector('button[type=submit]');
    if (btn) btn.disabled = true;
    var wait = addMsg('الفريق', 'ti-users-group', 'الفريق يعمل: التحليل ثم المحتوى ثم المراجعة', 'bot');
    wait.querySelector('.bubble > span').classList.add('typing');
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, 180000);
    var payload = JSON.stringify({ messages: buildMessages() });
    function call(n) {
      return fetch(ENDPOINT + 'team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        signal: ctl.signal
      }).then(function (r) {
        return r.json().then(function (d) { return { ok: r.ok, d: d }; });
      }).catch(function (e) {
        if (n < 1 && !ctl.signal.aborted) return call(n + 1);
        throw e;
      });
    }
    call(0).then(function (res) {
      if (!res.d || !Array.isArray(res.d.stages) || !res.d.stages.length) throw new Error('bad');
      wait.remove();
      renderStages(res.d.stages, function () {
        if (res.d.partial) {
          var err = addMsg('الفريق', 'ti-alert-triangle', res.d.detail || 'بعض المراحل تعذّرت.', 'bot error');
          void err;
        }
      });
    }).catch(function () {
      history.pop();
      wait.classList.add('error');
      wait.querySelector('strong').textContent = 'خطأ';
      var sp = wait.querySelector('.bubble > span');
      sp.classList.remove('typing');
      sp.textContent = 'تعذّر تشغيل الفريق الآن (قد يكون الحد المجاني اليومي انتهى أو الخدمة متوقفة). حاول لاحقاً.';
    }).then(function () {
      clearTimeout(timer);
      busy = false;
      if (btn) btn.disabled = false;
      chat.scrollTop = chat.scrollHeight;
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var task = input.value.trim();
    if (!task) return;
    addMsg('المدير', 'ti-user', task, 'manager');
    input.value = '';
    autosize();
    if (team) { teamSend(task); return; }
    history.push({ role: 'user', content: task });
    busy = true;
    var btn = form.querySelector('button[type=submit]');
    if (btn) btn.disabled = true;
    var wait = addMsg('Gemma', 'ti-sparkles', 'يكتب الرد', 'bot');
    wait.querySelector('.bubble > span').classList.add('typing');

    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, 70000);
    var payload = JSON.stringify({ messages: buildMessages() });
    function call(n) {
      return fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        signal: ctl.signal
      }).then(function (r) {
        return r.json().then(function (d) { return { ok: r.ok, d: d }; });
      }).then(function (res) {
        if (!res.ok || !res.d || !res.d.reply) throw new Error('bad');
        return res;
      }).catch(function (e) {
        if (n < 1 && !ctl.signal.aborted) return call(n + 1);
        throw e;
      });
    }
    call(0).then(function (res) {
      if (!res.ok || !res.d || !res.d.reply) throw new Error('bad');
      history.push({ role: 'assistant', content: res.d.reply });
      var label = (res.d.model || 'Gemma') + ' · ' + (res.d.provider || 'Cloudflare Workers AI') + (role ? ' · وضع ' + ROLES[role].name : '');
      wait.querySelector('strong').textContent = label;
      var sp = wait.querySelector('.bubble > span');
      sp.classList.remove('typing');
      sp.classList.add('md');
      sp.innerHTML = renderMd(res.d.reply);
      addCopy(wait, res.d.reply);
    }).catch(function () {
      history.pop();
      wait.classList.add('error');
      wait.querySelector('strong').textContent = 'خطأ';
      var sp = wait.querySelector('.bubble > span');
      sp.classList.remove('typing');
      sp.textContent = 'تعذّر الاتصال بالخدمة الآن (قد يكون الحد المجاني اليومي انتهى أو الخدمة متوقفة). حاول لاحقاً.';
    }).then(function () {
      clearTimeout(timer);
      busy = false;
      if (btn) btn.disabled = false;
      chat.scrollTop = chat.scrollHeight;
    });
  });

  loadHistory();
  renderQuick();
  autosize();
})();
