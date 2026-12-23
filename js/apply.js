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

  // 写真は端末側で縮小して送る(位置情報などの付帯データも消える)
  form.querySelectorAll('.up').forEach(function (u) {
    var key = u.dataset.key;
    u.querySelector('input').addEventListener('change', function () {
      var f = this.files[0];
      if (!f) return;
      var url = URL.createObjectURL(f);
      var img = new Image();
      pending++;
      img.onload = function () {
        var max = key === 'logo' ? 1200 : 1800;
        var s = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * s));
        c.height = Math.max(1, Math.round(img.height * s));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        var type = key === 'logo' ? 'image/png' : 'image/jpeg';
        var data = c.toDataURL(type, 0.86);
        files[key] = { type: type, data: data.split(',')[1] };
        u.querySelector('.pv').style.backgroundImage = 'url(' + data + ')';
        u.classList.add('set');
        u.classList.remove('bad');
        URL.revokeObjectURL(url);
        pending--;
      };
      img.onerror = function () {
        pending--;
        delete files[key];
        u.classList.remove('set');
        u.querySelector('.pv').style.backgroundImage = '';
        err.textContent = 'この写真は読み込めませんでした。JPEGかPNGの写真をお選びください。';
      };
      img.src = url;
    });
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
    var data = { files: files };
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
