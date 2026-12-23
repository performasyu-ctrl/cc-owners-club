(function(){
  // フォーム送信先(Formrun / Googleフォーム中継 / 自社API など)。空欄の間は「プレビュー動作」になります。
  var FORM_ENDPOINT = '';

  var hd = document.querySelector('.hd');
  function onScroll(){ if (hd) hd.classList.toggle('sc', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var b = document.querySelector('.burger'), n = document.querySelector('.nav');
  if (b && n) {
    b.addEventListener('click', function(){ b.classList.toggle('open'); n.classList.toggle('open'); });
    n.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ b.classList.remove('open'); n.classList.remove('open'); }); });
  }

  var els = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .1 });
    els.forEach(function(e){ io.observe(e); });
  } else { els.forEach(function(e){ e.classList.add('in'); }); }

  document.querySelectorAll('form.js-form').forEach(function(f){
    f.addEventListener('submit', function(ev){
      ev.preventDefault();
      var ok = f.querySelector('.alert');
      var btn = f.querySelector('button[type=submit]');
      function done(msg){ ok.textContent = msg; ok.classList.add('show'); ok.scrollIntoView({behavior:'smooth', block:'center'}); if (btn) btn.disabled = false; }
      if (btn) btn.disabled = true;
      if (!FORM_ENDPOINT) { done('【プレビュー】現在は送信先が未設定のため、送信されていません。公開時に送信先を設定します。'); return; }
      fetch(FORM_ENDPOINT, { method: 'POST', body: new FormData(f), headers: { 'Accept': 'application/json' } })
        .then(function(r){ if (!r.ok) throw 0; f.reset(); done('送信が完了しました。担当者より3営業日以内にご連絡いたします。'); })
        .catch(function(){ done('送信に失敗しました。お手数ですが時間をおいて再度お試しください。'); });
    });
  });
})();

(function(){
  var box = document.querySelector('.asl'); if (!box) return;
  var sl = box.querySelectorAll('.sl'), N = sl.length, i = 0, t;
  var tp = box.querySelector('.tp'), tn = box.querySelector('.tn');
  function bg(k){ return sl[(k + N) % N].style.backgroundImage; }
  function render(){
    var h = Math.floor(N/2);
    sl.forEach(function(e,k){
      var off = ((k - i + N + h) % N) - h;
      e.style.transition = Math.abs(off) > 1 ? 'none' : '';
      e.style.transform = 'translateX(' + (Math.max(-1, Math.min(1, off)) * 100) + '%)';
      e.classList.toggle('on', off === 0);
    });
    tp.style.backgroundImage = bg(i-1); tn.style.backgroundImage = bg(i+1);
  }
  function go(n){ i = (n + N) % N; render(); }
  function auto(){ clearInterval(t); t = setInterval(function(){ go(i+1); }, 7000); }
  tp.addEventListener('click', function(){ go(i-1); auto(); });
  tn.addEventListener('click', function(){ go(i+1); auto(); });
  render(); auto();
})();

/* opening sequence (top page, once per visit): a light streak passes, revealing the emblem */
(function(){
  if (!document.querySelector('.hero')) return;
  try { if (sessionStorage.getItem('ccIntro')) return; sessionStorage.setItem('ccIntro','1'); } catch(e){}
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var el = document.createElement('div');
  el.className = 'intro';
  el.innerHTML = '<div class="trw"><div class="tr"></div></div><img class="lg" src="assets/emblem-white.png" alt=""><div class="hd2"></div>';
  document.body.appendChild(el);
  document.documentElement.style.overflow = 'hidden';
  var tr = el.querySelector('.tr'), hd = el.querySelector('.hd2'), lg = el.querySelector('.lg');
  var W = innerWidth, T = 420, D = window.__introDur || 3300, t0 = null;
  function frame(ts){
    if (t0 === null) t0 = ts;
    var p = Math.min(1, (ts - t0) / D);
    var e = Math.pow(p, 1.9);
    var x = -T + (W + 2 * T) * e;
    hd.style.transform = 'translateX(' + x + 'px)';
    tr.style.width = Math.max(0, Math.min(W, x + T)) + 'px';
    var r = lg.getBoundingClientRect(), lw = r.width || 260, left = (W - lw) / 2;
    var rev = Math.max(0, Math.min(1, (x + T - left) / lw));
    lg.style.clipPath = lg.style.webkitClipPath = 'inset(-10% ' + ((1 - rev) * 100) + '% -10% 0)';
    if (p < 1) requestAnimationFrame(frame);
    else {
      lg.style.clipPath = lg.style.webkitClipPath = 'none';
      setTimeout(function(){ el.classList.add('out'); }, 450);
      setTimeout(function(){ el.remove(); document.documentElement.style.overflow = ''; }, 1600);
    }
  }
  requestAnimationFrame(frame);
})();

// メンバー紹介:自動で流しつつ、スワイプ・ドラッグで左右に動かせる
(function () {
  var box = document.querySelector('.mq');
  if (!box) return;
  var track = box.querySelector('.mq-track');
  var items = Array.prototype.slice.call(track.children);
  var n = items.length / 2; // HTMLには同じ並びが2回入っている
  if (!n || n % 1) return;
  items.slice(0, n).forEach(function (el) { // 左右どちらにも送れるよう3周分にする
    var c = el.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    c.tabIndex = -1;
    track.appendChild(c);
  });
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hover = false, touching = false, drag = null, moved = 0, wait = 0, pos = 0, last = 0;
  function loop() { return track.children[n].offsetLeft - track.children[0].offsetLeft; }
  function wrap() {
    var w = loop(), x = box.scrollLeft;
    if (x < w * 0.5) box.scrollLeft = x + w;
    else if (x >= w * 1.5) box.scrollLeft = x - w;
  }
  box.scrollLeft = pos = loop();
  requestAnimationFrame(function tick(t) {
    var dt = Math.min(50, t - (last || t));
    last = t;
    if (!still && !hover && !touching && !drag && t > wait) {
      if (Math.abs(box.scrollLeft - pos) > 2) pos = box.scrollLeft;
      var w = loop();
      pos += w / 70000 * dt;
      if (pos >= w * 1.5) pos -= w;
      else if (pos < w * 0.5) pos += w;
      box.scrollLeft = pos;
    }
    requestAnimationFrame(tick);
  });
  box.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
  box.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hover = false; });
  box.addEventListener('touchstart', function () { touching = true; wrap(); }, { passive: true });
  ['touchend', 'touchcancel'].forEach(function (name) {
    box.addEventListener(name, function () { touching = false; wait = performance.now() + 2000; }, { passive: true });
  });
  // 指を離したあとの慣性が止まってから、位置を中央の周へ戻す
  var timer;
  box.addEventListener('scroll', function () {
    clearTimeout(timer);
    timer = setTimeout(function () { if (!touching && !drag) wrap(); }, 150);
    if (performance.now() < wait) wait = performance.now() + 1500;
  }, { passive: true });
  box.addEventListener('pointerdown', function (e) {
    moved = 0;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    wrap();
    drag = { x: e.clientX };
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var d = e.clientX - drag.x;
    drag.x = e.clientX;
    moved += Math.abs(d);
    box.scrollLeft -= d;
    if (moved > 5) box.classList.add('drag');
  });
  window.addEventListener('pointerup', function () { drag = null; box.classList.remove('drag'); });
  box.addEventListener('dragstart', function (e) { e.preventDefault(); });
  // ドラッグした直後は、個人ページへ移動しない
  box.addEventListener('click', function (e) { if (moved > 5) e.preventDefault(); moved = 0; }, true);
})();
