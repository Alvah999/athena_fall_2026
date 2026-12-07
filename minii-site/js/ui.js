/* =========================================================
   UI — ТОВЧ, ТӨЛӨВ, EMOJI УРВАЛ
   - Зургаан item товчийг actions-той холбоно.
   - Үйлдэл үргэлжид бусад товчийг aria-disabled болгож,
     pointer-events-ээр дарагдахгүй болгоно (focus хэвээр).
   - Зүрх/үүл нь нохойн толгойн дэлхийн цэгийг дэлгэц рүү
     проекцолж DOM span болгож нэмнэ.
   - prefers-reduced-motion үед камер тогтворж, чимэглэл цөөлнө.
   ========================================================= */
window.DOG = window.DOG || {};
(function () {
  'use strict';

  const SC = window.DOG.scene;
  const ACT = window.DOG.actions;

  const HEART = '❤️';   // Улаан зүрх
  const CLOUD = '\u{1F327}️'; // Бороотой үүл

  /* ---------- Товчны төлөв ---------- */

  // Бүх товчийг идэвхтэй/идэвхгүй болгоно
  function setBusy(U, name, busy) {
    U.busy = !!busy;

    if (U.box) U.box.classList.toggle('is-busy', !!busy);
    if (U.hint) U.hint.classList.toggle('is-busy', !!busy);

    for (let i = 0; i < U.buttons.length; i++) {
      const b = U.buttons[i];
      if (busy) {
        b.setAttribute('aria-disabled', 'true');
      } else {
        b.removeAttribute('aria-disabled');
      }
      b.classList.toggle(
        'is-active',
        !!busy && b.getAttribute('data-action') === name
      );
    }
  }

  /* ---------- Статус (дэлгэц уншигчид) ---------- */

  function status(U, text) {
    if (!U.statusEl || !text) return;
    U.statusEl.textContent = text;
  }

  /* ---------- Emoji урвал ---------- */

  function sparkle(U, type) {
    if (!U.reactions || !U.scene || !U.dog) return;

    // Reduced motion үед зүрхийг ховор гаргана
    const now = Date.now();
    if (U.reduced) {
      if (type === 'heart' && now - U.lastHeart < 480) return;
      if (type === 'heart') U.lastHeart = now;
    }

    // Толгойн дэлхийн цэг + дээш өргөлт
    const p = U._point;
    window.DOG.dog.headPoint(U.dog, p);
    p[1] += type === 'cloud' ? 0.55 : 0.36;

    // Дэлгэц рүү проекцлох
    const out = U._screen;
    const onScreen = SC.project(U.scene, p, out);
    if (!onScreen) return;

    const w = U.reactions.clientWidth || window.innerWidth;
    const h = U.reactions.clientHeight || window.innerHeight;
    if (out[0] < -20 || out[0] > w + 20) return;

    const el = document.createElement('span');
    el.className = type === 'cloud' ? 'reaction cloud' : 'reaction';
    el.textContent = type === 'cloud' ? CLOUD : HEART;

    // Бага зэрэг хажуу тийш шилжинэ — давхардахаас сэргийлнэ
    const spread = type === 'cloud' ? 10 : 22;
    const dx = (Math.random() * 2 - 1) * spread;
    el.style.left = out[0] + 'px';
    el.style.top = Math.max(24, out[1]) + 'px';
    el.style.setProperty('--dx', dx.toFixed(1) + 'px');

    U.reactions.appendChild(el);

    // Анимац дуусахад DOM-оос устгана (нөөц таймертай)
    let gone = false;
    function remove() {
      if (gone) return;
      gone = true;
      if (el.parentNode) el.parentNode.removeChild(el);
    }
    el.addEventListener('animationend', remove, { once: true });
    setTimeout(remove, 2600);
  }

  /* ---------- Үйлдэл эхлүүлэх ---------- */

  function start(U, name) {
    if (U.busy || U.blocked || !U.actions) return false;

    const ok = ACT.start(U.actions, name);
    if (!ok) return false;

    // actions.start дотор ctx.status(def.status) дуудагдсан — энд UI л солино
    setBusy(U, name, true);
    return true;
  }

  // actions дуусахад (actions.js onFinish) товчнуудыг сэргээнэ
  function onFinish(U) {
    setBusy(U, null, false);
  }

  /* ---------- Reduced motion ---------- */

  function applyReduced(U, on) {
    U.reduced = !!on;
    if (U.scene) SC.setReducedMotion(U.scene, !!on);
  }

  /* ---------- WebGL боломжгүй үед ---------- */

  function fallback(U) {
    // UI үүсээгүй эрт алдаанд ч ажиллана
    const buttons = (U && U.buttons) ||
      Array.prototype.slice.call(document.querySelectorAll('.item[data-action]'));
    const hint = (U && U.hint) || document.getElementById('hint');
    const box = (U && U.fallbackEl) || document.getElementById('fallback');

    if (U) U.blocked = true;
    if (box) box.hidden = false;
    for (let i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute('aria-disabled', 'true');
    }
    if (hint) hint.classList.add('is-busy');
  }

  /* ---------- Үүсгэх ---------- */

  function init(opts) {
    opts = opts || {};

    const U = {
      scene: opts.scene || null,
      dog: opts.dog || null,
      actions: null,
      busy: false,
      blocked: false,
      reduced: false,
      lastHeart: 0,

      hint: document.getElementById('hint'),
      box: document.querySelector('.item-box'),
      statusEl: document.getElementById('status'),
      reactions: document.getElementById('reactions'),
      fallbackEl: document.getElementById('fallback'),
      buttons: Array.prototype.slice.call(
        document.querySelectorAll('.item[data-action]')
      ),

      _point: [0, 0, 0],
      _screen: [0, 0]
    };

    // Товч бүр дээр нэг click listener — native keyboard ч ажиллана
    for (let i = 0; i < U.buttons.length; i++) {
      U.buttons[i].addEventListener('click', function () {
        start(U, this.getAttribute('data-action'));
      });
    }

    // Reduced motion: эхний утга + өөрчлөлтийг дагана
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      applyReduced(U, mq.matches);
      const onChange = function (e) { applyReduced(U, e.matches); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }

    // Гаднаас дуудах функцууд (this-гүй)
    U.react = function (type) { sparkle(U, type); };
    U.status = function (text) { status(U, text); };
    U.start = function (name) { return start(U, name); };

    return U;
  }

  // actions-той холбох (main.js bootstrap-ийн төгсгөлд)
  function bind(U, actions) {
    U.actions = actions;
    if (actions) {
      actions.onFinish = function () { onFinish(U); };
    }
  }

  window.DOG.ui = {
    init: init,
    bind: bind,
    fallback: fallback
  };
})();
