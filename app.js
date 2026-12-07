// A5Ak Ali SEO — front-end demo only.
// No API calls, no secrets, no tokens, no .env.
// The real agents are linked later, by the user himself.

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

// 2) Demo chat — manager sends a task, agents reply in turn proposing their role
(function () {
  var form = document.getElementById('task-form');
  var input = document.getElementById('task-input');
  var chat = document.getElementById('chat');
  var dist = document.getElementById('distribution');
  var distList = document.getElementById('distribution-list');
  var approveBtn = document.getElementById('approve-btn');
  var approvedMsg = document.getElementById('approved-msg');
  if (!form || !chat) return;

  var replies = [
    ['Muse 1', 'ti-code', 'أنا آخذ البرمجة: بناء الصفحة / الكود.'],
    ['DeepSeek', 'ti-chart-dots-3', 'أنا آخذ التحليل: الكلمات والمنافسين.'],
    ['ChatGPT', 'ti-pencil-star', 'أنا آخذ المحتوى: العناوين والنص.'],
    ['Muse 2', 'ti-eye-check', 'أنا أراجع الكود والمحتوى قبل النشر.'],
    ['@instinct', 'ti-brand-telegram', 'وأنا أدير الموقع وأنشر بعد موافقة المدير.']
  ];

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
    span.textContent = text;
    bubble.appendChild(strong);
    bubble.appendChild(span);
    div.appendChild(av);
    div.appendChild(bubble);
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var task = input.value.trim();
    if (!task) return;
    addMsg('المدير', 'ti-user', task, 'manager');
    input.value = '';
    approvedMsg.hidden = true;

    replies.forEach(function (r, i) {
      setTimeout(function () { addMsg(r[0], r[1], r[2], 'bot'); }, 600 * (i + 1));
    });

    setTimeout(function () {
      distList.innerHTML = '';
      replies.forEach(function (r) {
        var li = document.createElement('li');
        li.textContent = r[0] + ' — ' + r[2];
        distList.appendChild(li);
      });
      dist.hidden = false;
    }, 600 * (replies.length + 1));
  });

  if (approveBtn) {
    approveBtn.addEventListener('click', function () {
      approvedMsg.hidden = false;
      var save = document.getElementById('save-status');
      if (save) save.textContent = 'الحالة: وافق المدير — التوزيع جاهز للحفظ عبر GitHub الخاص بعد الربط.';
    });
  }
})();
