/* =========================================================
   ҮЙЛДЭЛ — ЗУРГААН TIMELINE
   - Нэг л идэвхтэй үйлдэл байна; start() давхардалд хаалттай.
   - Үйлдэл бүр эхлэхэд prop-уудыг цэвэрлэж, дараа нь timeline-аар
     show/attach хийнэ — ингэснээр prop давхардахгүй.
   - Prop зөвхөн гарнаас гарах / нохой хүрэх / идэгдэх мөчид
     шилжинэ.
   - Үйлдэл бүр эцэстээ нохойг (0,0) руу, хүнийг гэрт нь буцааж,
     stand поз руу оруулна.
   ========================================================= */
window.DOG = window.DOG || {};
(function () {
  'use strict';

  const M = window.DOG.math;
  const D = window.DOG.dog;
  const H = window.DOG.human;
  const PR = window.DOG.props;
  const SC = window.DOG.scene;

  // Хүний гэрийн байрлал (human.js-ээс)
  const HOME = H.home;

  /* ---------- Байршлын тогтмолууд ---------- */

  // Яс, бөмбөг газардах цэг ба нохойн зогсох цэг
  const BONE_LAND = [-1.45, 0.05, -0.55];
  const BONE_STOP = [-1.26, -0.40];
  const BALL_LAND = [-1.90, 0.09, -0.95];
  const BALL_STOP = [-1.72, -0.78];

  // Бөмбөгний хальтирлын завсрын цэгүүд
  const BALL_P1 = [-0.55, 0.09, 0.10];
  const BALL_P2 = [-1.10, 0.09, -0.35];
  const BALL_P3 = [-1.50, 0.09, -0.62];

  // Алхалтын зам
  const WALK_DOG_OUT = [-2.00, -1.00];
  const WALK_HUMAN_OUT = [-1.10, -0.45];
  const WALK_DOG_END = [0.35, 0.12];

  // Гар тэмтрэхэд нохойн ойртох цэг
  const HAND_DOG = [0.30, 0.12];

  /* ---------- Жижиг туслахууд ---------- */

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  // t-г [a,b] мужаас 0..1 болгоно
  function u(t, a, b) { return clamp01((t - a) / (b - a)); }

  // Гөлгөр 0..1 (smoothstep)
  function ss(t, a, b) {
    const x = u(t, a, b);
    return x * x * (3 - 2 * x);
  }

  // Үйлдэл бүрт нэг л удаа ажиллана
  function once(A, key, fn) {
    if (A.fired[key]) return;
    A.fired[key] = true;
    fn();
  }

  /* Хүний биеийн харьцангуй цэг → дэлхийн цэг.
     fwd — урагш, side — баруун тийш, up — өндөр. */
  function bodyPoint(h, fwd, side, up, out) {
    out = out || [0, 0, 0];
    const s = Math.sin(h.yaw), c = Math.cos(h.yaw);
    out[0] = h.x + s * fwd + c * side;
    out[1] = up;
    out[2] = h.z + c * fwd - s * side;
    return out;
  }

  // Нохойг шулуун замаар зөөж, хөдөлгөөний зүг рүү эргүүлнэ
  function dogAt(C, sx, sz, tx, tz, k, dt, rate) {
    const d = C.dog;
    d.x = M.lerp(sx, tx, k);
    d.z = M.lerp(sz, tz, k);
    const dx = tx - sx, dz = tz - sz;
    if (dx * dx + dz * dz > 1e-6 && k > 0.005 && k < 0.995) {
      d.yaw = M.angleLerp(d.yaw, M.heading(dx, dz),
        1 - Math.exp(-(rate || 7) * dt));
    }
  }

  // Нохойг зөвхөн эргүүлнэ
  function dogTurn(C, yaw, dt, rate) {
    C.dog.yaw = M.angleLerp(C.dog.yaw, yaw, 1 - Math.exp(-(rate || 6) * dt));
  }

  // Хүнийг шулуун замаар зөөж, алхах зүгээ харна
  function humanAt(C, sx, sz, tx, tz, k, dt) {
    const h = C.human;
    h.x = M.lerp(sx, tx, k);
    h.z = M.lerp(sz, tz, k);
    const dx = tx - sx, dz = tz - sz;
    if (dx * dx + dz * dz > 1e-6 && k > 0.01 && k < 0.99) {
      h.yawTarget = M.heading(dx, dz);
    }
  }

  // Камерт дагах цэг өгнө
  function follow(C, x, z, w) {
    SC.setFollow(C.scene, x, z, w);
  }

  // Параболын нум: p0 → p1, lift — оргилын нэмэлт өндөр
  function arcPoint(p0, p1, k, lift, out) {
    out = out || [0, 0, 0];
    out[0] = M.lerp(p0[0], p1[0], k);
    out[1] = M.lerp(p0[1], p1[1], k) + lift * 4 * k * (1 - k);
    out[2] = M.lerp(p0[2], p1[2], k);
    return out;
  }

  /* ---------- Нийтлэг эхлэл ба төгсгөл ---------- */

  function beginCommon(A, C) {
    const dog = C.dog, h = C.human;

    // Өмнөх үйлдлийн бүх prop-ыг (бөмбөг гэх мэт) нууна
    PR.clear(C.props);

    // Тодорхой эхлэл: нохой төвд, хүн гэртээ
    dog.x = 0; dog.z = 0; dog.yaw = 0;
    dog.chew = 0;
    D.setPose(dog, 'stand');
    D.setWag(dog, 0.25);

    H.setReach(h, 'L', null, 0);
    H.setPose(h, 'stand');
    H.setHome(h);

    SC.clearFollow(C.scene);
  }

  function finish(A) {
    const C = A.ctx;
    const dog = C.dog, h = C.human;
    const name = A.active;
    const def = A.def;

    // Ready байдал: нохой төвд, хүн гэртээ
    dog.x = 0; dog.z = 0; dog.yaw = 0;
    dog.chew = 0;
    D.setPose(dog, 'stand');
    D.setWag(dog, 0.22);

    H.setReach(h, 'L', null, 0);
    H.setPose(h, 'stand');
    H.setHome(h);

    PR.hideDrool(C.props);
    PR.hideLeash(C.props);
    SC.clearFollow(C.scene);

    A.active = null;
    A.def = null;

    if (def && def.done && C.status) C.status(def.done);
    if (A.onFinish) A.onFinish(name);
  }

  /* ---------- API ---------- */

  function create(ctx) {
    return {
      ctx: ctx,
      active: null,      // идэвхтэй үйлдлийн нэр эсвэл null
      def: null,
      t: 0,              // үйлдлийн цаг
      dur: 0,
      fired: {},         // нэг удаагийн үйл явдлын тэмдэг
      mem: {},           // үйлдлийн дундын утгууд
      onFinish: null     // дуусахад дуудагдах callback (ui.js өгнө)
    };
  }

  function start(A, name) {
    if (A.active) return false;          // давхардал хориглоно
    const def = DEFS[name];
    if (!def) return false;

    A.active = name;
    A.def = def;
    A.t = 0;
    A.dur = def.dur;
    A.fired = {};
    A.mem = {};

    beginCommon(A, A.ctx);
    if (def.begin) def.begin(A, A.ctx);
    if (A.ctx.status) A.ctx.status(def.status);
    return true;
  }

  function update(A, dt) {
    if (!A.active) return;
    dt = Math.min(dt || 0.016, 0.05);
    A.t += dt;

    const C = A.ctx;
    const t = Math.min(A.t, A.dur);
    if (A.def && A.def.run) A.def.run(A, C, t, dt);

    if (A.t >= A.dur) finish(A);
  }

  function isBusy(A) { return A.active != null; }
  function current(A) { return A.active; }

  function reset(A) {
    A.active = null;
    A.def = null;
    A.t = 0;
    beginCommon(A, A.ctx);
  }

  /* =========================================================
     ҮЙЛДЛИЙН TIMELINE-УУД
     ========================================================= */

  const DEFS = {

    /* ---------- ЯС (≈10.5 сек) ---------- */
    bone: {
      dur: 10.5,
      status: 'Tossing the bone…',
      done: 'Good dog — bone chewed!',

      begin(A, C) {
        // Яс хүний гарт
        PR.setBone(C.props, 'bone', C.human.rig, 'handL',
          [0, -0.07, 0.03], [0, 0, 0], 1);
      },

      run(A, C, t, dt) {
        const dog = C.dog, h = C.human, P = C.props;

        // 0–0.55: шидэх бэлтгэл — гар арын дээгүүр, дараа нь урагш
        if (t < 0.55) {
          const tgt = A.mem.tgt || (A.mem.tgt = [0, 0, 0]);
          if (t < 0.32) bodyPoint(h, -0.28, 0.14, 1.50, tgt);
          else bodyPoint(h, 0.55, 0.14, 1.52, tgt);
          H.setReach(h, 'L', tgt, ss(t, 0.02, 0.20));
        } else {
          H.setReach(h, 'L', null, 0);
        }

        // 0.55: гарнаас гарах мөч — нислэгийн эхлэл
        if (t >= 0.55) once(A, 'release', function () {
          A.mem.release = H.handPoint(h, 'L');
        });

        // 0.55–1.45: параболын нислэг
        if (t >= 0.55 && t < 1.45) {
          const k = u(t, 0.55, 1.45);
          const p = arcPoint(A.mem.release, BONE_LAND, k, 0.9,
            A.mem.p || (A.mem.p = [0, 0, 0]));
          PR.setWorld(P, 'bone', p[0], p[1], p[2],
            t * 5.0, t * 2.6, t * 1.5, 1);
        }

        // 1.45–3.75: газарт хэвтэх
        if (t >= 1.45 && t < 3.75) {
          PR.setWorld(P, 'bone', BONE_LAND[0], 0.055, BONE_LAND[2],
            0, 0.25, 0, 1);
        }

        // 1.3–3.0: нохой яс руу гүйнэ
        if (t >= 1.3 && t < 3.0) {
          dogAt(C, 0, 0, BONE_STOP[0], BONE_STOP[1], ss(t, 1.3, 3.0), dt, 8);
        } else if (t >= 3.0 && t < 3.75) {
          dogTurn(C, M.heading(BONE_LAND[0] - dog.x, BONE_LAND[2] - dog.z),
            dt, 5);
        }

        // 3.75: хүрсний дараа л амнаасаа авна
        if (t >= 3.75) once(A, 'carry', function () {
          PR.setBone(P, 'bone', dog.rig, 'head',
            [0, -0.075, 0.27], [0, 0, 0], 0.85);
          D.setWag(dog, 0.8);
        });

        // 3.95–7.7: хэвтэж зажлах
        if (t >= 3.95 && t < 7.7) D.setPose(dog, 'chew');
        if (t >= 7.7) D.setPose(dog, 'stand');

        // 3.95–5.2: амнаасаа зажилна, 5.2–7.2: сарвууны хооронд
        dog.chew = t >= 3.95 && t < 7.2 ? (t < 5.2 ? 0.35 : 1) : 0;

        // 5.2–7.45: ясыг сарвууны хооронд тавина
        // (7.45-аас хойш дуудахгүй — эс бөгөөс PR.hide-ийг дарах байсан)
        if (t >= 5.2 && t < 7.45) {
          once(A, 'boneDrop', function () {
            const m = A.mem.boneAt = [0, 0, 0];
            D.mouthPoint(dog, m);
            A.mem.boneY0 = Math.max(0.16, m[1]);
          });
          const m = A.mem.boneAt;
          if (m) {
            const y = M.lerp(A.mem.boneY0, 0.05, ss(t, 5.2, 5.55));
            PR.setWorld(P, 'bone', m[0], y, m[2], 0, 0.25, 0, 0.9);
          }
        }

        // 6.9–7.45: жижигрэн алга болно
        if (t >= 6.9) {
          const k = ss(t, 6.9, 7.45);
          PR.setScale(P, 'bone', M.lerp(0.9, 0.001, k));
          PR.setAlpha(P, 'bone', 1 - k);
        }
        if (t >= 7.45) once(A, 'gone', function () {
          PR.hide(P, 'bone');
        });

        // 7.9–9.9: төв рүү буцаж ирнэ
        if (t >= 7.9 && t < 9.9) {
          dogAt(C, BONE_STOP[0], BONE_STOP[1], 0, 0,
            ss(t, 7.9, 9.9), dt, 8);
        } else if (t >= 9.9) {
          dogTurn(C, 0, dt, 4);
        }

        // Сүүл ба зүрх
        if (t >= 3.6) D.setWag(dog, t < 7.4 ? 0.95 : 0.5);
        if (t >= 5.5) once(A, 'h1', function () { C.react('heart'); });
        if (t >= 6.0) once(A, 'h2', function () { C.react('heart'); });
        if (t >= 6.5) once(A, 'h3', function () { C.react('heart'); });
        if (t >= 7.9) once(A, 'h4', function () { C.react('heart'); });

        // Камер нохойг зөөлөн дагана
        const w = t < 1.3 ? 0 : t < 7.6
          ? 0.8 : M.lerp(0.8, 0, ss(t, 7.6, 9.8));
        follow(C, dog.x, dog.z, w);
      }
    },

    /* ---------- БӨМБӨГ (≈11 сек) ---------- */
    ball: {
      dur: 11,
      status: 'Fetching the ball…',
      done: 'Good dog — ball returned!',

      begin(A, C) {
        PR.setBone(C.props, 'ball', C.human.rig, 'handL',
          [0, -0.075, 0.02], [0, 0, 0], 1);
      },

      run(A, C, t, dt) {
        const dog = C.dog, h = C.human, P = C.props;

        // Шидэх бэлтгэл
        if (t < 0.55) {
          const tgt = A.mem.tgt || (A.mem.tgt = [0, 0, 0]);
          if (t < 0.32) bodyPoint(h, -0.25, 0.14, 1.48, tgt);
          else bodyPoint(h, 0.52, 0.14, 1.50, tgt);
          H.setReach(h, 'L', tgt, ss(t, 0.02, 0.20));
        } else {
          H.setReach(h, 'L', null, 0);
        }

        // Гарнаас гарах мөч
        if (t >= 0.55) once(A, 'release', function () {
          A.mem.release = H.handPoint(h, 'L');
        });

        // 0.55–2.15: нислэг + гурван хальтиралт + гулсалт
        if (t >= 0.55 && t < 2.15) {
          const p = A.mem.bp || (A.mem.bp = [0, 0, 0]);
          if (t < 1.05) {
            arcPoint(A.mem.release, BALL_P1, u(t, 0.55, 1.05), 0.75, p);
          } else if (t < 1.30) {
            arcPoint(BALL_P1, BALL_P2, u(t, 1.05, 1.30), 0.34, p);
          } else if (t < 1.55) {
            arcPoint(BALL_P2, BALL_P3, u(t, 1.30, 1.55), 0.15, p);
          } else {
            const k = u(t, 1.55, 2.15);
            p[0] = M.lerp(BALL_P3[0], BALL_LAND[0], k);
            p[1] = 0.09;
            p[2] = M.lerp(BALL_P3[2], BALL_LAND[2], k);
          }
          PR.setWorld(P, 'ball', p[0], p[1], p[2], t * 7, t * 3, 0, 1);
        }

        // Бөмбөг зогссон байрлалдаа хэвтэнэ
        if (t >= 2.15 && t < 3.65) {
          PR.setWorld(P, 'ball', BALL_LAND[0], 0.09, BALL_LAND[2],
            0.4, 0.3, 0, 1);
        }

        // 1.4–3.4: нохой гүйнэ
        if (t >= 1.4 && t < 3.4) {
          dogAt(C, 0, 0, BALL_STOP[0], BALL_STOP[1], ss(t, 1.4, 3.4), dt, 8);
        } else if (t >= 3.4 && t < 3.65) {
          dogTurn(C, M.heading(BALL_LAND[0] - dog.x, BALL_LAND[2] - dog.z),
            dt, 5);
        }

        // Хүрсний дараа л амнаасаа авна
        if (t >= 3.65) once(A, 'carry', function () {
          PR.setBone(P, 'ball', dog.rig, 'head',
            [0, -0.075, 0.27], [0, 0, 0], 1);
          D.setWag(dog, 0.85);
        });

        // 3.85–6.2: бөмбөгтэй буцаж ирнэ
        if (t >= 3.85 && t < 6.2) {
          dogAt(C, BALL_STOP[0], BALL_STOP[1], 0, 0,
            ss(t, 3.85, 6.2), dt, 8);
        }

        // 6.3: хүний хөлийн өмнө унагана — дараагийн үйлдэл хүртэл хэвээр
        if (t >= 6.3) {
          once(A, 'drop', function () {
            const m = A.mem.dropAt = [0, 0, 0];
            D.mouthPoint(dog, m);
            m[1] = 0.55;
          });
          const m = A.mem.dropAt;
          if (m) {
            const y = M.lerp(0.55, 0.09, ss(t, 6.3, 6.62));
            PR.setWorld(P, 'ball', m[0], y, m[2], 0, 0.25, 0, 1);
          }
          D.setWag(dog, 0.7);
        }

        // 6.8–9.0: баяртай; 9.0-ээс ready
        if (t >= 6.8 && t < 9.0) D.setPose(dog, 'happy');
        if (t >= 9.0) {
          D.setPose(dog, 'stand');
          dogTurn(C, 0, dt, 3.5);
        }

        if (t >= 7.4) once(A, 'h1', function () { C.react('heart'); });
        if (t >= 8.0) once(A, 'h2', function () { C.react('heart'); });
        if (t >= 8.6) once(A, 'h3', function () { C.react('heart'); });

        const w = t < 1.4 ? 0 : t < 7.2
          ? 0.8 : M.lerp(0.8, 0, ss(t, 7.2, 9.4));
        follow(C, dog.x, dog.z, w);
      }
    },

    /* ---------- АМТТАН (≈6.4 сек) ---------- */
    snack: {
      dur: 6.4,
      status: 'Offering a treat…',
      done: 'Treat shared!',

      begin(A, C) {
        // Амттан хүний алган дээр
        PR.setBone(C.props, 'treat', C.human.rig, 'handL',
          [0, -0.065, 0.02], [0, 0, 0], 1);
        D.setWag(C.dog, 0.6);
      },

      run(A, C, t, dt) {
        const dog = C.dog, h = C.human, P = C.props;

        // Хүн өвдөг сөхрөнө
        if (t >= 0.05 && t < 3.8) H.setPose(h, 'crouch');
        else H.setPose(h, 'stand');

        // Нохой хүн рүү харна, дараа нь сууна
        if (t < 1.1) dogTurn(C, M.heading(h.x - dog.x, h.z - dog.z), dt, 6);
        if (t >= 1.2 && t < 4.2) D.setPose(dog, 'sit');
        else if (t >= 4.2) D.setPose(dog, 'stand');

        // Гар нь нохойн амны өндөр рүү сунана
        const m = A.mem.mouth || (A.mem.mouth = [0, 0, 0]);
        D.mouthPoint(dog, m);
        if (t < 3.4) {
          H.setReach(h, 'L', [m[0], m[1] + 0.02, m[2]],
            ss(t, 0.7, 1.6));
        } else {
          H.setReach(h, 'L', null, 0);
        }

        // Шүлсний утас ургана
        if (t >= 1.8 && t < 3.1) {
          const len = M.lerp(0.02, 0.17, ss(t, 1.8, 3.0));
          PR.setDrool(P, [m[0], m[1] - 0.02, m[2]], len, 0.5);
        }

        // 3.05: зөвхөн ам хүрсний дараа амттан алга болно
        if (t >= 3.05) once(A, 'eaten', function () {
          PR.hide(P, 'treat');
          PR.hideDrool(P);
          D.setWag(dog, 0.95);
          C.react('heart');
        });

        dog.chew = t >= 3.05 && t < 4.2 ? 1 : 0;

        if (t >= 3.6) once(A, 'h2', function () { C.react('heart'); });
        if (t >= 4.0) once(A, 'h3', function () { C.react('heart'); });

        if (t >= 4.6) D.setWag(dog, 0.5);
        if (t >= 4.6) dogTurn(C, 0, dt, 4);
      }
    },

    /* ---------- ХҮЗҮҮВЧ + ООСОР (≈11.5 сек) ---------- */
    collar: {
      dur: 11.5,
      status: 'Going for a walk…',
      done: 'Back home — leash off!',

      begin(A, C) {
        // Хүзүүвч анх хүний гарт
        PR.setBone(C.props, 'collar', C.human.rig, 'handL',
          [0, -0.055, 0.02], [0.4, 0, 0], 1);
        D.setWag(C.dog, 0.5);
      },

      run(A, C, t, dt) {
        const dog = C.dog, h = C.human, P = C.props;
        const nk = A.mem.nk || (A.mem.nk = [0, 0, 0]);
        const hp = A.mem.hp || (A.mem.hp = [0, 0, 0]);

        // Хүн өвдөг сөхөрч өмсгөнө, төгсгөлд нь мөн сөхрөнө
        if (t >= 0.05 && t < 2.0) H.setPose(h, 'crouch');
        else if (t < 9.2) H.setPose(h, 'stand');
        else if (t < 9.9) H.setPose(h, 'crouch');
        else H.setPose(h, 'stand');

        // Нохой хүн рүү харж, сууна
        if (t < 1.1) dogTurn(C, M.heading(h.x - dog.x, h.z - dog.z), dt, 6);
        if (t >= 0.4 && t < 2.3) D.setPose(dog, 'sit');
        else D.setPose(dog, 'stand');

        // Хүзүүний цэг ба гарын зорилт
        D.neckPoint(dog, nk);
        let rw = 0;
        if (t < 9.25) {
          rw = t < 1.6 ? ss(t, 0.45, 1.1) : 0.55;
        } else if (t < 9.9) {
          rw = 0.9 * ss(t, 9.25, 9.55);
        }
        if (rw > 0.001) H.setReach(h, 'L', nk, rw);
        else H.setReach(h, 'L', null, 0);

        // 1.35: хүзүүвчийг нохойд өмсгөнө
        if (t >= 1.35) once(A, 'on', function () {
          PR.setBone(P, 'collar', dog.rig, 'neck',
            [0, 0.02, 0.03], [0, 0, 0], 1);
          C.react('heart');
        });

        // 1.7–9.3: оосор гар ба хүзүүг холбоно
        if (t >= 1.7 && t < 9.3) {
          H.handPoint(h, 'L', hp);
          D.neckPoint(dog, nk);
          PR.setLeash(P, hp, nk, 0.14, 1);
        }
        if (t >= 9.3) PR.hideLeash(P);

        // 2.6–5.4: гадагш алхаа
        if (t >= 2.6 && t < 5.4) {
          dogAt(C, 0, 0, WALK_DOG_OUT[0], WALK_DOG_OUT[1],
            ss(t, 2.6, 5.4), dt, 7);
          humanAt(C, HOME.x, HOME.z, WALK_HUMAN_OUT[0], WALK_HUMAN_OUT[1],
            ss(t, 2.6, 5.4), dt);
        } else if (t >= 5.4 && t < 6.0) {
          // Завсарлага — хоёр бие биеэ харна
          dogTurn(C, M.heading(h.x - dog.x, h.z - dog.z), dt, 4);
          h.yawTarget = M.heading(dog.x - h.x, dog.z - h.z);
        } else if (t >= 6.0 && t < 8.2) {
          // Буцах алхаа
          dogAt(C, WALK_DOG_OUT[0], WALK_DOG_OUT[1],
            WALK_DOG_END[0], WALK_DOG_END[1], ss(t, 6.0, 8.2), dt, 7);
          humanAt(C, WALK_HUMAN_OUT[0], WALK_HUMAN_OUT[1],
            HOME.x, HOME.z, ss(t, 6.0, 8.2), dt);
        } else if (t >= 8.2 && t < 9.2) {
          // Зогсоно, бие биеэ харна
          dogTurn(C, M.heading(h.x - dog.x, h.z - dog.z), dt, 5);
          h.yawTarget = HOME.yaw;
        } else if (t >= 9.2 && t < 10.2) {
          // Хүзүүвч тайлна
          dogTurn(C, M.heading(h.x - dog.x, h.z - dog.z), dt, 3);
          h.yawTarget = HOME.yaw;
        } else if (t >= 10.2) {
          // Төв рүү буцаж, ready болно
          dogAt(C, WALK_DOG_END[0], WALK_DOG_END[1], 0, 0,
            ss(t, 10.2, 10.95), dt, 7);
          h.yawTarget = HOME.yaw;
          if (t >= 10.95) dogTurn(C, 0, dt, 4);
        }

        // 9.7: хүзүүвч бүрэн алга болно
        if (t >= 9.7) once(A, 'off', function () {
          PR.hide(P, 'collar');
        });

        // 9.9-ээс гар буцаж суларна
        if (t >= 9.9) H.setReach(h, 'L', null, 0);

        // Камер хоёрын дунд цэгийг дагана
        const w = t < 2.6 ? 0 : t < 8.4
          ? 0.9 : M.lerp(0.9, 0, ss(t, 8.4, 9.4));
        follow(C, (dog.x + h.x) * 0.5, (dog.z + h.z) * 0.5, w);
      }
    },

    /* ---------- УТАС (≈6.2 сек) ---------- */
    phone: {
      dur: 6.2,
      status: 'Checking the phone…',
      done: 'The dog has your attention again.',

      run(A, C, t, dt) {
        const dog = C.dog, h = C.human, P = C.props;

        // Хүн утсаа харна
        if (t >= 0.05 && t < 3.3) H.setPose(h, 'lookPhone');
        else H.setPose(h, 'stand');

        // Утас гарт гарч ирнэ
        if (t >= 0.5) once(A, 'phone', function () {
          PR.setBone(P, 'phone', h.rig, 'handL',
            [0, -0.075, 0.02], [-0.3, 0, 0], 1);
        });

        // Нохой эхлээд хүлээж, дараа нь гуниглана
        if (t >= 0.4 && t < 1.7) D.setPose(dog, 'happy');
        if (t >= 1.7) D.setPose(dog, 'sad');

        if (t >= 2.4) once(A, 'cloud', function () { C.react('cloud'); });

        // Утсаа халаасанд хийнэ
        if (t >= 3.4) once(A, 'putAway', function () {
          PR.hide(P, 'phone');
        });

        // Нохой сэргэнэ
        if (t >= 3.9 && t < 5.1) D.setPose(dog, 'happy');
        else if (t >= 5.1) D.setPose(dog, 'stand');
        if (t >= 4.3) once(A, 'h1', function () { C.react('heart'); });

        // Сүүлний хөдөлгөөн
        if (t < 1.7) D.setWag(dog, 0.45);
        else if (t < 3.9) D.setWag(dog, 0.05);
        else if (t < 5.1) D.setWag(dog, 0.75);
        else D.setWag(dog, 0.3);
      }
    },

    /* ---------- ГАР (≈7.2 сек) ---------- */
    hand: {
      dur: 7.2,
      status: 'Petting the dog…',
      done: 'Belly rubs complete!',

      begin(A, C) {
        D.setWag(C.dog, 0.5);
      },

      run(A, C, t, dt) {
        const dog = C.dog, h = C.human;

        // Хүн өвдөг сөхөрнө
        if (t >= 0.05 && t < 5.5) H.setPose(h, 'crouch');
        else H.setPose(h, 'stand');

        // Нохой хүний гар дор ирнэ
        if (t >= 0.6 && t < 1.6) {
          dogAt(C, 0, 0, HAND_DOG[0], HAND_DOG[1],
            ss(t, 0.6, 1.6), dt, 8);
        } else if (t < 3.0) {
          dogTurn(C, M.heading(h.x - dog.x, h.z - dog.z), dt, 5);
        }

        // 1.4–3.0 суугаа, 3.0–5.4 хөл дээшээ эргэнэ
        if (t >= 1.4 && t < 3.0) D.setPose(dog, 'sit');
        else if (t >= 3.0 && t < 5.4) D.setPose(dog, 'roll');
        else if (t >= 5.4) D.setPose(dog, 'stand');

        // Гар: эхлээд толгойг илнэ, дараа нь гэдсийг
        const p = A.mem.p || (A.mem.p = [0, 0, 0]);
        let rw = 0;
        if (t >= 1.0 && t < 3.0) {
          D.headPoint(dog, p);
          const ph = t * 5.2;
          p[0] += Math.sin(ph) * 0.07;
          p[2] += Math.cos(ph * 0.8) * 0.05;
          rw = ss(t, 1.0, 1.7);
        } else if (t >= 3.0 && t < 5.3) {
          D.bellyPoint(dog, p);
          const ph = t * 4.2;
          p[0] += Math.sin(ph) * 0.05;
          p[2] += Math.cos(ph * 0.7) * 0.04;
          p[1] += 0.03;
          rw = 1;
        }
        if (rw > 0.001) H.setReach(h, 'L', p, rw);
        else H.setReach(h, 'L', null, 0);

        // Сүүл ба зүрх
        if (t < 3.0) D.setWag(dog, 0.6);
        else if (t < 5.4) D.setWag(dog, 0.95);
        else D.setWag(dog, 0.5);

        if (t >= 2.1) once(A, 'h1', function () { C.react('heart'); });
        if (t >= 3.8) once(A, 'h2', function () { C.react('heart'); });
        if (t >= 4.4) once(A, 'h3', function () { C.react('heart'); });
        if (t >= 5.0) once(A, 'h4', function () { C.react('heart'); });

        // 5.6–6.7: төв рүү буцаж ирнэ
        if (t >= 5.6 && t < 6.7) {
          dogAt(C, HAND_DOG[0], HAND_DOG[1], 0, 0,
            ss(t, 5.6, 6.7), dt, 8);
        } else if (t >= 6.7) {
          dogTurn(C, 0, dt, 4);
        }
      }
    }
  };

  window.DOG.actions = {
    create: create,
    start: start,
    update: update,
    isBusy: isBusy,
    current: current,
    reset: reset
  };
})();
