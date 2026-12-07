// A5Ak Ali SEO — front-end demo only.
// No API calls, no secrets, no tokens, no .env.
// The real agents are linked later, by the user himself.

// 1) Matrix rain
(function () {
  var c = document.getElementById('matrix');
  if (!c) return;
  var x = c.getContext('2d');
  function resize() { c.width = window.innerWidth; c.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize);
  var chars = '01アイウエオ<>/\\$#@*SEO';
  var drops = Array(Math.floor(c.width / 16)).fill(0);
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
    ['Muse 1', 'أنا آخذ البرمجة — بناء الصفحة / الكود.'],
    ['DeepSeek', 'أنا آخذ التحليل — الكلمات والمنافسين.'],
    ['ChatGPT', 'أنا آخذ المحتوى — العناوين والنص.'],
    ['Muse 2', 'أنا أراجع الكود والمحتوى قبل النشر.'],
    ['@instinct', 'وأنا أدير الموقع وأنشر بعد موافقة المدير.']
  ];

  function addMsg(who, text, cls) {
    var div = document.createElement('div');
    div.className = 'msg ' + cls;
    var strong = document.createElement('strong');
    strong.textContent = who + ': ';
    div.appendChild(strong);
    div.appendChild(document.createTextNode(text));
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var task = input.value.trim();
    if (!task) return;
    addMsg('المدير', task, 'manager');
    input.value = '';
    approvedMsg.hidden = true;

    // Agents reply one by one (demo, local only)
    replies.forEach(function (r, i) {
      setTimeout(function () { addMsg(r[0], r[1], 'agent'); }, 600 * (i + 1));
    });

    // Show the distribution list after the replies
    setTimeout(function () {
      distList.innerHTML = '';
      replies.forEach(function (r) {
        var li = document.createElement('li');
        li.textContent = r[0] + ' — ' + r[1];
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
