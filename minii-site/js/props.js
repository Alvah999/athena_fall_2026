/* =========================================================
   PROP — ЯС, БӨМБӨГ, АМТТАН, ХҮЗҮҮВЧ, ООСОР, УТАС
   - Prop бүрийг нэг "instance" болгож, дэлхийн эсвэл ясны
     локал матрицад холбоно.
   - Бүх prop нэг сангаас (Pool) удирдагдана: үйлдэл эхлэхэд
     clear() дуудаж, дараа нь timeline-аар show/attach хийнэ.
   - Оосор, шүлс нь динамик ribbon — цэгүүдийг кадр бүр шинэчилнэ.
   ========================================================= */
window.DOG = window.DOG || {};
(function () {
  'use strict';

  const M = window.DOG.math;
  const GL = window.DOG.gl;

  /* ---------- Өнгө ---------- */
  const CREAM = [0.972, 0.949, 0.879];       // Яс
  const BISCUIT = [0.824, 0.592, 0.341];     // Амттан
  const BISCUIT_LIGHT = [0.898, 0.702, 0.443];
  const COLLAR_RED = [0.780, 0.310, 0.240];  // Хүзүүвч/оосор
  const TAG_GOLD = [0.930, 0.760, 0.380];    // Тэмдэг
  const PHONE_BODY = [0.128, 0.140, 0.172];
  const PHONE_SCREEN = [0.560, 0.790, 0.940];
  const DROOL_COLOR = [0.840, 0.890, 0.900];

  const HALF_PI = M.PI * 0.5;
  const ZERO3 = [0, 0, 0];

  // Нэг хэсгийн тодорхойлолт
  function part(mesh, offset, rot, scale, color, unlit) {
    return {
      mesh: mesh,
      offset: offset || ZERO3,
      rot: rot || ZERO3,
      scale: scale,
      color: color,
      unlit: !!unlit
    };
  }

  /* ---------- Prop бүрийн хэсгүүд ----------
     Бүх хэмжээ нь пропын өөрийн локал нэгжээр. */
  const DEFS = {
    // Яс: гол цилиндр + 4 бөмбөлөг үзүүр
    bone: [
      part('cylinder', [0, 0, 0], [0, 0, HALF_PI], [0.030, 0.190, 0.030], CREAM),
      part('sphere', [0.186, 0.033, 0], null, [0.047, 0.047, 0.047], CREAM),
      part('sphere', [0.186, -0.033, 0], null, [0.043, 0.043, 0.043], CREAM),
      part('sphere', [-0.186, 0.033, 0], null, [0.047, 0.047, 0.047], CREAM),
      part('sphere', [-0.186, -0.033, 0], null, [0.043, 0.043, 0.043], CREAM)
    ],
    // Амттан: хавтгай жигнэмэг
    treat: [
      part('sphere', [0, 0, 0], null, [0.042, 0.017, 0.042], BISCUIT),
      part('sphere', [0.010, 0.009, -0.006], null, [0.022, 0.011, 0.022], BISCUIT_LIGHT)
    ],
    // Бөмбөг: өнгийг мешээс авна (tint = цагаан)
    ball: [
      part('ball', [0, 0, 0], null, [0.090, 0.090, 0.090], [1, 1, 1])
    ],
    // Хүзүүвч: цагираг + тэмдэг (хүзүүний ясны локал хэмжээ)
    collar: [
      part('torus', [0, 0.030, 0.020], [HALF_PI, 0, 0], [0.135, 0.135, 0.135], COLLAR_RED),
      part('box', [0, -0.118, 0.020], null, [0.030, 0.034, 0.010], TAG_GOLD)
    ],
    // Утас: бие + гэрэлтэй дэлгэц
    phone: [
      part('box', [0, 0, 0], null, [0.048, 0.088, 0.010], PHONE_BODY),
      part('box', [0, 0.004, 0.006], null, [0.040, 0.072, 0.002], PHONE_SCREEN, true)
    ]
  };

  // Шалны сүүдрийн суурь радиус (prop бүрд)
  const SHADOW_R = { bone: 0.20, ball: 0.11, collar: 0.16, treat: 0.05 };

  /* ---------- Instance ---------- */

  function makeInstance(name, parts) {
    return {
      name: name,
      parts: parts,
      visible: false,
      alpha: 1,
      scale: 1,
      mode: 'world',                 // 'world' | 'bone'
      pos: [0, 0, 0],
      rot: [0, 0, 0],
      rig: null,
      bone: null,
      localOffset: [0, 0, 0],
      localRot: [0, 0, 0],
      model: new Float32Array(16),
      partMat: new Float32Array(16),
      partModel: new Float32Array(16),
      shadowBase: SHADOW_R[name] || 0,
      shadowA: 0,
      shadowR: 0.1
    };
  }

  /* ---------- Үүсгэх ---------- */

  function create(renderer, meshes) {
    const P = {
      renderer: renderer,
      meshes: meshes,
      items: {},
      cam: [0, 0, 0],
      t: 0,
      _ident: M.identity(new Float32Array(16)),
      _local: new Float32Array(16),
      _part: new Float32Array(16),
      // Оосор
      _leashState: window.DOG.mesh.ribbon(17, COLLAR_RED),
      _leashMesh: null,
      _leashPts: [],
      leashVisible: false,
      leashAlpha: 1,
      leashSlack: 0.16,
      leashWidth: 0.024,
      leashA: [0, 0, 0],
      leashB: [0, 0, 0],
      // Шүлсний утас
      _droolState: window.DOG.mesh.ribbon(5, DROOL_COLOR),
      _droolMesh: null,
      _droolPts: [],
      droolVisible: false,
      droolAlpha: 0.55,
      droolLen: 0.10,
      droolA: [0, 0, 0],
      _shadows: []
    };

    // Instance-үүд
    for (const name in DEFS) {
      P.items[name] = makeInstance(name, DEFS[name]);
    }

    // Туузны цэгүүдийн санах ой
    let i;
    for (i = 0; i < P._leashState.n; i++) P._leashPts.push([0, 0, 0]);
    for (i = 0; i < P._droolState.n; i++) P._droolPts.push([0, 0, 0]);

    // Динамик мешүүдийг GPU-д байршуулна
    P._leashMesh = GL.createMesh(renderer, P._leashState.data);
    P._droolMesh = GL.createMesh(renderer, P._droolState.data);

    return P;
  }

  /* ---------- Харагдац удирдах ---------- */

  function show(P, name) {
    const it = P.items[name];
    if (it) it.visible = true;
  }

  function hide(P, name) {
    const it = P.items[name];
    if (it) {
      it.visible = false;
      it.shadowA = 0;
    }
  }

  function isVisible(P, name) {
    const it = P.items[name];
    return !!(it && it.visible);
  }

  // Дэлхийн байрлалд тавих (шидэлт, газарт унах)
  function setWorld(P, name, x, y, z, rx, ry, rz, s) {
    const it = P.items[name];
    if (!it) return;
    it.mode = 'world';
    it.rig = null;
    it.bone = null;
    it.pos[0] = x; it.pos[1] = y; it.pos[2] = z;
    it.rot[0] = rx || 0; it.rot[1] = ry || 0; it.rot[2] = rz || 0;
    if (s != null) it.scale = s;
    it.visible = true;
  }

  /* Ясны локал цэгт холбох. offset/rot нь ясны локал
     координатад; s нь нэмэлт тогтмол масштаб. */
  function setBone(P, name, rig, boneName, offset, rot, s) {
    const it = P.items[name];
    if (!it) return;
    it.mode = 'bone';
    it.rig = rig;
    it.bone = boneName;

    const o = offset || ZERO3;
    it.localOffset[0] = o[0]; it.localOffset[1] = o[1]; it.localOffset[2] = o[2];
    const r = rot || ZERO3;
    it.localRot[0] = r[0]; it.localRot[1] = r[1]; it.localRot[2] = r[2];

    if (s != null) it.scale = s;
    it.visible = true;
  }

  function setAlpha(P, name, a) {
    const it = P.items[name];
    if (it) it.alpha = M.clamp01(a);
  }

  function setScale(P, name, s) {
    const it = P.items[name];
    if (it) it.scale = s;
  }

  // Бүх пропыг нуух — үйлдэл бүрийн эхэнд
  function clear(P) {
    for (const name in P.items) {
      const it = P.items[name];
      it.visible = false;
      it.alpha = 1;
      it.scale = 1;
      it.mode = 'world';
      it.rig = null;
      it.bone = null;
      it.shadowA = 0;
    }
    P.leashVisible = false;
    P.droolVisible = false;
  }

  /* ---------- Оосор ---------- */

  function showLeash(P) { P.leashVisible = true; }
  function hideLeash(P) { P.leashVisible = false; }

  // a — гар, b — хүзүүвч; slack — уналтын гүн
  function setLeash(P, a, b, slack, alpha) {
    P.leashA[0] = a[0]; P.leashA[1] = a[1]; P.leashA[2] = a[2];
    P.leashB[0] = b[0]; P.leashB[1] = b[1]; P.leashB[2] = b[2];
    if (slack != null) P.leashSlack = slack;
    if (alpha != null) P.leashAlpha = alpha;
    P.leashVisible = true;
  }

  // Оосрын цэгүүд: шулуун шугам + синус уналт
  function buildLeashPoints(P) {
    const n = P._leashState.n;
    const pts = P._leashPts;
    const a = P.leashA, b = P.leashB;
    const slack = P.leashSlack;
    // Алхаж байхад бага зэрэг найгана
    const sway = Math.sin(P.t * 2.1) * slack * 0.08;

    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const k = Math.sin(Math.PI * t);
      const p = pts[i];
      p[0] = M.lerp(a[0], b[0], t) + sway * k;
      p[1] = M.lerp(a[1], b[1], t) - slack * k;
      // Шал руу орохгүй
      if (p[1] < 0.03) p[1] = 0.03;
      p[2] = M.lerp(a[2], b[2], t);
    }
    return pts;
  }

  /* ---------- Шүлсний утас ---------- */

  function showDrool(P) { P.droolVisible = true; }
  function hideDrool(P) { P.droolVisible = false; }

  function setDrool(P, at, len, alpha) {
    P.droolA[0] = at[0]; P.droolA[1] = at[1]; P.droolA[2] = at[2];
    if (len != null) P.droolLen = len;
    if (alpha != null) P.droolAlpha = alpha;
    P.droolVisible = true;
  }

  function buildDroolPoints(P) {
    const n = P._droolState.n;
    const pts = P._droolPts;
    const a = P.droolA;
    const len = P.droolLen;

    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const p = pts[i];
      p[0] = a[0] + t * 0.012;
      p[1] = a[1] - len * t;
      p[2] = a[2] + t * 0.010;
    }
    return pts;
  }

  /* ---------- Кадр бүрийн шинэчлэл ---------- */

  function update(P, dt, camera) {
    P.t += dt || 0;
    if (camera) {
      P.cam[0] = camera[0];
      P.cam[1] = camera[1];
      P.cam[2] = camera[2];
    }

    // Шалны сүүдрийн хэмжээ/бүдэг байдал
    for (const name in P.items) {
      const it = P.items[name];
      if (!it.visible || it.mode !== 'world' || it.shadowBase <= 0) {
        it.shadowA = 0;
        continue;
      }
      const h = Math.max(0, it.pos[1] - 0.02);
      it.shadowR = it.shadowBase * it.scale * (1 + h * 0.6);
      it.shadowA = 0.26 * it.alpha * M.clamp01(1 - h / 0.9);
    }

    // Динамик туузууд
    if (P.leashVisible) {
      const pts = buildLeashPoints(P);
      const data = window.DOG.mesh.updateRibbon(
        P._leashState, pts, P.cam, P.leashWidth
      );
      GL.updateMesh(P.renderer, P._leashMesh, data);
    }
    if (P.droolVisible) {
      const pts = buildDroolPoints(P);
      const data = window.DOG.mesh.updateRibbon(
        P._droolState, pts, P.cam, 0.012
      );
      GL.updateMesh(P.renderer, P._droolMesh, data);
    }
  }

  /* ---------- Зурах ---------- */

  function drawInstance(P, inst) {
    if (!inst.visible || inst.alpha < 0.004) return;

    const model = inst.model;

    if (inst.mode === 'bone') {
      const rig = inst.rig;
      const b = rig && rig.byName ? rig.byName[inst.bone] : null;
      if (!b) return;
      const o = inst.localOffset, r = inst.localRot, s = inst.scale;
      M.compose(o[0], o[1], o[2], r[0], r[1], r[2], s, s, s, P._local);
      M.multiply(b.world, P._local, model);
    } else {
      const p = inst.pos, r = inst.rot, s = inst.scale;
      M.compose(p[0], p[1], p[2], r[0], r[1], r[2], s, s, s, model);
    }

    const parts = inst.parts;
    for (let i = 0; i < parts.length; i++) {
      const pt = parts[i];
      const mesh = P.meshes[pt.mesh];
      if (!mesh) continue;

      const off = pt.offset, rot = pt.rot, sc = pt.scale;
      M.compose(
        off[0], off[1], off[2],
        rot[0], rot[1], rot[2],
        sc[0], sc[1], sc[2],
        P._part
      );
      M.multiply(model, P._part, inst.partModel);

      GL.draw(P.renderer, mesh, inst.partModel, {
        tint: pt.color,
        alpha: inst.alpha,
        unlit: pt.unlit
      });
    }
  }

  function draw(P) {
    for (const name in P.items) {
      drawInstance(P, P.items[name]);
    }

    // Туузууд эцэст нь — тунгалаг давхарга
    if (P.leashVisible) {
      GL.draw(P.renderer, P._leashMesh, P._ident, { alpha: P.leashAlpha });
    }
    if (P.droolVisible) {
      GL.draw(P.renderer, P._droolMesh, P._ident, { alpha: P.droolAlpha });
    }
  }

  // Шалны сүүдрийн жагсаалт (scene.js зурна)
  function shadows(P) {
    const out = P._shadows;
    out.length = 0;
    for (const name in P.items) {
      const it = P.items[name];
      if (!it.visible || it.shadowA < 0.01) continue;
      out.push({
        x: it.pos[0],
        z: it.pos[2],
        r: it.shadowR,
        a: it.shadowA
      });
    }
    return out;
  }

  window.DOG.props = {
    names: Object.keys(DEFS),
    create: create,
    update: update,
    draw: draw,
    shadows: shadows,
    clear: clear,
    reset: clear,
    show: show,
    hide: hide,
    isVisible: isVisible,
    setWorld: setWorld,
    setBone: setBone,
    setAlpha: setAlpha,
    setScale: setScale,
    showLeash: showLeash,
    hideLeash: hideLeash,
    setLeash: setLeash,
    showDrool: showDrool,
    hideDrool: hideDrool,
    setDrool: setDrool
  };
})();
