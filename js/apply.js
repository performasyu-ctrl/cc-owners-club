(function () {
  // Google Apps Script のウェブアプリURL(…/exec)。
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbxq0Fj0FCgby3-r_sRv45Gdagr7D8oNf64J7W61X5CMLfJyjmeJ2-r8Z8hR7r73ooJeFw/exec';
  var KEY = 'ccApplyDraft';
  var form = document.getElementById('apply');
  if (!form) return;
  var err = form.querySelector('.err');
  var btn = form.querySelector('[type=submit]');
  var files = {};
  var pending = 0;

  // 入力中の文字は端末に一時保存(写真は保存しない)
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    Object.keys(saved).forEach(function (k) { if (form.elements[k]) form.elements[k].value = saved[k]; });
  } catch (e) {}
  // ホームページがない方だけ事業内容を書いてもらう
  var url = form.elements.url;
  var biz = document.getElementById('biz');
  function toggleBiz() {
    var has = url.value.trim() !== '';
    biz.hidden = has;
    form.elements.business.required = !has;
  }
  url.addEventListener('input', toggleBiz);
  url.addEventListener('change', function () {
    var v = url.value.trim();
    if (v && !/^https?:\/\//i.test(v)) url.value = 'https://' + v;
  });
  toggleBiz();

  form.addEventListener('input', function () {
    var d = {};
    ['name', 'roman', 'company', 'title', 'car', 'years', 'story', 'url', 'business', 'instagram', 'email'].forEach(function (k) { d[k] = form.elements[k].value; });
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
  });

  form.querySelectorAll('.chips button').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = form.elements.story;
      t.value += (t.value && !/\n$/.test(t.value) ? '\n' : '') + '【' + b.dataset.q + '】';
      t.focus();
      t.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });

  // 写真は枠の中で位置と大きさを調整し、その見た目のまま縮小して送る
  var SIZE = { car: [1600, 1000], face: [800, 800], logo: [1200, 600] };
  form.querySelectorAll('.up').forEach(function (u) {
    var key = u.dataset.key;
    var input = u.querySelector('input[type=file]');
    var pv = u.querySelector('.pv');
    var cv = document.createElement('canvas');
    cv.width = SIZE[key][0];
    cv.height = SIZE[key][1];
    var tools = document.createElement('span');
    tools.className = 'tools';
    tools.innerHTML = '<small>ドラッグで位置を調整</small><input type="range" step="0.01" aria-label="拡大・縮小"><button type="button">写真を変える</button>';
    var range = tools.querySelector('input');
    range.min = key === 'logo' ? 0.5 : 1;
    range.max = 4;
    var st = null;
    var drag = null;

    function draw() {
      var w = cv.width, h = cv.height;
      var base = (key === 'logo' ? Math.min : Math.max)(w / st.img.width, h / st.img.height);
      var iw = st.img.width * base * st.z, ih = st.img.height * base * st.z;
      // 写真は枠からはみ出した分だけ動かせる(ロゴは自由に)
      var mx = key === 'logo' ? w / 2 : (iw - w) / 2, my = key === 'logo' ? h / 2 : (ih - h) / 2;
      st.x = Math.max(-mx, Math.min(mx, st.x));
      st.y = Math.max(-my, Math.min(my, st.y));
      var g = cv.getContext('2d');
      g.clearRect(0, 0, w, h);
      g.drawImage(st.img, (w - iw) / 2 + st.x, (h - ih) / 2 + st.y, iw, ih);
    }

    input.addEventListener('change', function () {
      var f = this.files[0];
      if (!f) return;
      var src = URL.createObjectURL(f);
      var img = new Image();
      pending++;
      img.onload = function () {
        pending--;
        URL.revokeObjectURL(src);
        st = { img: img, z: 1, x: 0, y: 0 };
        range.value = 1;
        draw();
        pv.appendChild(cv);
        u.appendChild(tools);
        u.classList.add('set');
        u.classList.remove('bad');
        err.textContent = '';
        files[key] = function () {
          var type = key === 'logo' ? 'image/png' : 'image/jpeg';
          return { type: type, data: cv.toDataURL(type, 0.86).split(',')[1] };
        };
      };
      img.onerror = function () {
        pending--;
        URL.revokeObjectURL(src);
        err.textContent = 'この写真は読み込めませんでした。JPEGかPNGの写真をお選びください。';
      };
      img.src = src;
    });

    range.addEventListener('input', function () {
      var z = Number(range.value);
      st.x *= z / st.z;
      st.y *= z / st.z;
      st.z = z;
      draw();
    });
    tools.querySelector('button').addEventListener('click', function () { input.value = ''; input.click(); });
    // 調整中は枠を押しても写真の選び直しにならないようにする
    u.addEventListener('click', function (e) {
      if (st && e.target !== input && !e.target.closest('button') && e.target !== range) e.preventDefault();
    });
    cv.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY };
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var k = cv.width / cv.getBoundingClientRect().width;
      st.x += (e.clientX - drag.x) * k;
      st.y += (e.clientY - drag.y) * k;
      drag = { x: e.clientX, y: e.clientY };
      draw();
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { drag = null; }); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    err.textContent = '';
    if (pending) { err.textContent = '写真を読み込んでいます。少しお待ちください。'; return; }
    var miss = [];
    form.querySelectorAll('.up[data-req]').forEach(function (u) {
      if (!files[u.dataset.key]) { u.classList.add('bad'); miss.push(u.querySelector('.nm').firstChild.textContent); }
    });
    if (miss.length) { err.textContent = miss.join('と') + 'をお選びください。'; return; }
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (!ENDPOINT) { err.textContent = '現在は受付の準備中のため、まだ送信できません。'; return; }
    var data = { files: {} };
    Object.keys(files).forEach(function (k) { data.files[k] = files[k](); });
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    btn.disabled = true;
    btn.textContent = '送信しています…';
    fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r.ok) throw new Error();
        try { localStorage.removeItem(KEY); } catch (x) {}
        form.hidden = true;
        document.querySelector('.thanks').hidden = false;
        window.scrollTo(0, 0);
      })
      .catch(function () {
        err.textContent = '送信できませんでした。通信環境をご確認のうえ、もう一度お試しください。';
        btn.disabled = false;
        btn.textContent = 'この内容で送る';
      });
  });
})();
