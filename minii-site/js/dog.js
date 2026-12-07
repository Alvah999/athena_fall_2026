/* =========================================================
   АЛТАН РЕТРИВЕР
   Бүх бие эллипсоид сегментээс бүрдэнэ:
   root → pelvis → spine → chest → neck → head → muzzle/jaw,
   чих 2 сегмент, сүүл 4 сегмент, 4 хөл тус бүр 4 сегмент.
   Поз нь ясны өнцгийн зураглал; нэмэлт давхаргаар
   амьсгал, анивчих, сүүл, алхаа нэмэгдэнэ.
   ========================================================= */
window.DOG = window.DOG || {};
(function () {
  'use strict';

  const M = window.DOG.math;
  const R = window.DOG.rig;

  /* ---------- Өнгө ---------- */
  const C = {
    gold: [0.847, 0.631, 0.361],       // үндсэн алтлаг
    goldDark: [0.722, 0.494, 0.243],   // чих, сүүдэр хэсэг
    cream: [0.953, 0.890, 0.784],      // хошуу, энгэр
    creamLight: [0.980, 0.941, 0.867], // сарвуу, сүүлний үзэг
    nose: [0.231, 0.169, 0.133],       // хамар
    eye: [0.180, 0.105, 0.060],        // нүд
    shine: [1.0, 0.98, 0.94]           // нүдний гялбаа
  };

  /* ---------- Ясны тодорхойлолт ---------- */
  function bone(name, parent, offset) {
    return { name: name, parent: parent, offset: offset };
  }

  const BONES = [
    bone('root', null, [0, 0, 0]),
    bone('pelvis', 'root', [0, 0.52, -0.30]),
    bone('spine', 'pelvis', [0, 0.02, 0.26]),
    bone('chest', 'spine', [0, 0.02, 0.26]),
    bone('neck', 'chest', [0, 0.10, 0.18]),
    bone('head', 'neck', [0, 0.16, 0.10]),
    bone('muzzle', 'head', [0, -0.025, 0.115]),
    bone('jaw', 'head', [0, -0.055, 0.09]),
    bone('earL', 'head', [0.10, 0.085, -0.02]),
    bone('earL2', 'earL', [0, -0.10, 0.005]),
    bone('earR', 'head', [-0.10, 0.085, -0.02]),
    bone('earR2', 'earR', [0, -0.10, 0.005]),
    bone('tail1', 'pelvis', [0, 0.09, -0.17]),
    bone('tail2', 'tail1', [0, 0.02, -0.14]),
    bone('tail3', 'tail2', [0, 0.0, -0.12]),
    bone('tail4', 'tail3', [0, 0.0, -0.10]),
    // Урд хөл (зүүн)
    bone('fLegL', 'chest', [0.15, -0.06, 0.10]),
    bone('fElbowL', 'fLegL', [0, -0.20, 0]),
    bone('fWristL', 'fElbowL', [0, -0.16, 0]),
    bone('fPawL', 'fWristL', [0, -0.08, 0.02]),
    // Урд хөл (баруун)
    bone('fLegR', 'chest', [-0.15, -0.06, 0.10]),
    bone('fElbowR', 'fLegR', [0, -0.20, 0]),
    bone('fWristR', 'fElbowR', [0, -0.16, 0]),
    bone('fPawR', 'fWristR', [0, -0.08, 0.02]),
    // Хойд хөл (зүүн)
    bone('hHipL', 'pelvis', [0.14, -0.05, -0.08]),
    bone('hKneeL', 'hHipL', [0, -0.18, 0]),
    bone('hHockL', 'hKneeL', [0, -0.16, 0]),
    bone('hPawL', 'hHockL', [0, -0.07, 0.02]),
    // Хойд хөл (баруун)
    bone('hHipR', 'pelvis', [-0.14, -0.05, -0.08]),
    bone('hKneeR', 'hHipR', [0, -0.18, 0]),
    bone('hHockR', 'hKneeR', [0, -0.16, 0]),
    bone('hPawR', 'hHockR', [0, -0.07, 0.02])
  ];

  /* ---------- Биеийн хэсгүүд ---------- */
  const PARTS = [
    // Бие
    { bone: 'pelvis', offset: [0, 0, 0], scale: [0.18, 0.16, 0.20], color: C.gold },
    { bone: 'spine', offset: [0, 0.01, 0.0], scale: [0.185, 0.17, 0.20], color: C.gold },
    { bone: 'chest', offset: [0, -0.01, 0.02], scale: [0.21, 0.22, 0.25], color: C.gold },
    { bone: 'chest', offset: [0, -0.09, 0.13], scale: [0.14, 0.11, 0.10], color: C.cream },
    { bone: 'neck', offset: [0, 0.05, 0.03], scale: [0.12, 0.15, 0.15], color: C.gold },
    // Толгой
    { bone: 'head', offset: [0, 0.02, -0.01], scale: [0.145, 0.14, 0.15], color: C.gold },
    { bone: 'head', offset: [0, 0.10, 0.02], scale: [0.10, 0.06, 0.10], color: C.gold },
    { bone: 'muzzle', offset: [0, 0, 0.045], scale: [0.07, 0.062, 0.12], color: C.cream },
    { bone: 'muzzle', offset: [0, 0.015, 0.145], scale: [0.032, 0.027, 0.026], color: C.nose },
    { bone: 'jaw', offset: [0, -0.005, 0.04], scale: [0.055, 0.028, 0.10], color: C.cream },
    // Нүд
    { bone: 'head', offset: [0.062, 0.03, 0.085], scale: [0.026, 0.030, 0.022], color: C.eye },
    { bone: 'head', offset: [-0.062, 0.03, 0.085], scale: [0.026, 0.030, 0.022], color: C.eye },
    { bone: 'head', offset: [0.069, 0.039, 0.099], scale: [0.007, 0.007, 0.006], color: C.shine },
    { bone: 'head', offset: [-0.069, 0.039, 0.099], scale: [0.007, 0.007, 0.006], color: C.shine },
    // Чих
    { bone: 'earL', offset: [0, -0.055, 0], scale: [0.048, 0.095, 0.065], color: C.goldDark },
    { bone: 'earL2', offset: [0, -0.09, 0], scale: [0.038, 0.08, 0.05], color: C.goldDark },
    { bone: 'earR', offset: [0, -0.055, 0], scale: [0.048, 0.095, 0.065], color: C.goldDark },
    { bone: 'earR2', offset: [0, -0.09, 0], scale: [0.038, 0.08, 0.05], color: C.goldDark },
    // Сүүл
    { bone: 'tail1', offset: [0, 0, -0.05], scale: [0.055, 0.06, 0.13], color: C.gold },
    { bone: 'tail2', offset: [0, 0, -0.04], scale: [0.045, 0.05, 0.11], color: C.gold },
    { bone: 'tail3', offset: [0, 0, -0.04], scale: [0.042, 0.048, 0.10], color: C.gold },
    { bone: 'tail4', offset: [0, 0, -0.03], scale: [0.046, 0.052, 0.10], color: C.creamLight },
    // Урд хөл (зүүн)
    { bone: 'fLegL', offset: [0, -0.10, -0.01], scale: [0.065, 0.12, 0.075], color: C.gold },
    { bone: 'fElbowL', offset: [0, -0.08, 0], scale: [0.048, 0.10, 0.055], color: C.gold },
    { bone: 'fPawL', offset: [0, -0.045, 0.025], scale: [0.06, 0.045, 0.075], color: C.creamLight },
    // Урд хөл (баруун)
    { bone: 'fLegR', offset: [0, -0.10, -0.01], scale: [0.065, 0.12, 0.075], color: C.gold },
    { bone: 'fElbowR', offset: [0, -0.08, 0], scale: [0.048, 0.10, 0.055], color: C.gold },
    { bone: 'fPawR', offset: [0, -0.045, 0.025], scale: [0.06, 0.045, 0.075], color: C.creamLight },
    // Хойд хөл (зүүн)
    { bone: 'hHipL', offset: [0, -0.09, 0], scale: [0.09, 0.11, 0.11], color: C.gold },
    { bone: 'hKneeL', offset: [0, -0.08, 0], scale: [0.05, 0.09, 0.055], color: C.gold },
    { bone: 'hPawL', offset: [0, -0.04, 0.025], scale: [0.06, 0.045, 0.075], color: C.creamLight },
    // Хойд хөл (баруун)
    { bone: 'hHipR', offset: [0, -0.09, 0], scale: [0.09, 0.11, 0.11], color: C.gold },
    { bone: 'hKneeR', offset: [0, -0.08, 0], scale: [0.05, 0.09, 0.055], color: C.gold },
    { bone: 'hPawR', offset: [0, -0.04, 0.025], scale: [0.06, 0.045, 0.075], color: C.creamLight }
  ];

  /* ---------- Үндсэн поз (босоо, тайван) ---------- */
  const BASE = {
    neck: [-0.12, 0, 0],
    head: [0.12, 0, 0],
    earL: [0.18, 0, -0.30],
    earR: [0.18, 0, 0.30],
    earL2: [0.28, 0, -0.12],
    earR2: [0.28, 0, 0.12],
    tail1: [0.40, 0, 0],
    tail2: [0.22, 0, 0],
    tail3: [0.12, 0, 0],
    tail4: [0.05, 0, 0]
  };

  /* ---------- Нэмэлт позууд ---------- */
  const POSES = {
    stand: {},

    sit: {
      __y: -0.07,
      pelvis: [-0.10, 0, 0],
      hHipL: [0.95, 0, 0], hKneeL: [-1.55, 0, 0], hHockL: [0.72, 0, 0], hPawL: [-0.12, 0, 0],
      hHipR: [0.95, 0, 0], hKneeR: [-1.55, 0, 0], hHockR: [0.72, 0, 0], hPawR: [-0.12, 0, 0],
      neck: [-0.22, 0, 0], head: [0.16, 0, 0],
      tail1: [-0.20, 0, 0], tail2: [0.05, 0, 0]
    },

    lie: {
      __y: -0.24,
      neck: [-0.28, 0, 0], head: [0.34, 0, 0],
      fLegL: [-1.12, 0, 0.04], fElbowL: [-0.32, 0, 0], fWristL: [0.22, 0, 0], fPawL: [0.12, 0, 0],
      fLegR: [-1.12, 0, -0.04], fElbowR: [-0.32, 0, 0], fWristR: [0.22, 0, 0], fPawR: [0.12, 0, 0],
      hHipL: [1.05, 0, 0.10], hKneeL: [-1.85, 0, 0], hHockL: [0.80, 0, 0], hPawL: [-0.15, 0, 0],
      hHipR: [1.05, 0, -0.10], hKneeR: [-1.85, 0, 0], hHockR: [0.80, 0, 0], hPawR: [-0.15, 0, 0],
      tail1: [-0.10, 0.15, 0], tail2: [0.0, 0.12, 0], tail3: [0.0, 0.10, 0]
    },

    chew: {
      __y: -0.24,
      neck: [-0.10, 0, 0], head: [0.52, 0, 0],
      fLegL: [-1.12, 0, 0.04], fElbowL: [-0.32, 0, 0], fWristL: [0.22, 0, 0], fPawL: [0.12, 0, 0],
      fLegR: [-1.12, 0, -0.04], fElbowR: [-0.32, 0, 0], fWristR: [0.22, 0, 0], fPawR: [0.12, 0, 0],
      hHipL: [1.05, 0, 0.10], hKneeL: [-1.85, 0, 0], hHockL: [0.80, 0, 0], hPawL: [-0.15, 0, 0],
      hHipR: [1.05, 0, -0.10], hKneeR: [-1.85, 0, 0], hHockR: [0.80, 0, 0], hPawR: [-0.15, 0, 0],
      tail1: [-0.05, 0.15, 0], tail2: [0.02, 0.12, 0], tail3: [0.02, 0.10, 0]
    },

    roll: {
      __y: 0.0,
      __roll: -1.35,
      neck: [-0.35, 0.25, 0], head: [0.15, 0, 0.22],
      fLegL: [-0.55, 0, 0.35], fElbowL: [-1.10, 0, 0], fWristL: [0.3, 0, 0], fPawL: [0, 0, 0],
      fLegR: [-0.75, 0, -0.25], fElbowR: [-0.95, 0, 0], fWristR: [0.3, 0, 0], fPawR: [0, 0, 0],
      hHipL: [0.75, 0, 0.30], hKneeL: [-1.50, 0, 0], hHockL: [0.60, 0, 0], hPawL: [-0.1, 0, 0],
      hHipR: [0.85, 0, 0.1], hKneeR: [-1.40, 0, 0], hHockR: [0.55, 0, 0], hPawR: [-0.1, 0, 0],
      tail1: [-0.15, 0.4, 0], tail2: [0.0, 0.3, 0], tail3: [0.0, 0.2, 0]
    },

    sad: {
      neck: [0.52, 0, 0], head: [0.28, 0, 0],
      earL: [0.55, 0, -0.34], earR: [0.55, 0, 0.34],
      earL2: [0.34, 0, -0.10], earR2: [0.34, 0, 0.10],
      tail1: [-0.35, 0, 0], tail2: [-0.18, 0, 0], tail3: [-0.10, 0, 0], tail4: [-0.05, 0, 0]
    },

    happy: {
      neck: [-0.32, 0, 0], head: [-0.02, 0, 0],
      earL: [0.02, 0, -0.16], earR: [0.02, 0, 0.16],
      earL2: [0.10, 0, -0.08], earR2: [0.10, 0, 0.08],
      tail1: [0.75, 0, 0], tail2: [0.38, 0, 0], tail3: [0.18, 0, 0]
    }
  };

  const ZERO = [0, 0, 0];
  const NAMES = BONES.map(function (b) { return b.name; });
  const GAIT = [
    { leg: 'fLegL', knee: 'fElbowL', paw: 'fPawL', off: 0.0 },
    { leg: 'fLegR', knee: 'fElbowR', paw: 'fPawR', off: Math.PI },
    { leg: 'hHipL', knee: 'hKneeL', paw: 'hPawL', off: Math.PI },
    { leg: 'hHipR', knee: 'hKneeR', paw: 'hPawR', off: 0.0 }
  ];

  function copy3(a, b) { a[0] = b[0]; a[1] = b[1]; a[2] = b[2]; }

  // Позыг BASE дээр дарж бүтээнэ.
  // Массивыг хуулж бичнэ — blendPose mutate хийдэг тул
  // BASE/ZERO-ийн эх массивууд хэзээ ч өөрчлөгдөхгүй байх ёстой.
  function expandPose(name) {
    const p = POSES[name] || {};
    const out = {};
    for (let i = 0; i < NAMES.length; i++) {
      const n = NAMES[i];
      const v = p[n] || BASE[n] || ZERO;
      out[n] = [v[0], v[1], v[2]];
    }
    return out;
  }

  /* ---------- Нохой үүсгэх ---------- */
  function create(renderer, meshes) {
    const rig = R.create({ bones: BONES, parts: PARTS });

    // Нүдний хэсгүүд (анивчихад). Анхны scale ба offset-ыг хадгална.
    const eyes = [];
    for (let i = 0; i < rig.parts.length; i++) {
      const p = rig.parts[i];
      if (p.mesh === 'sphere' && p.color === C.eye) {
        eyes.push({
          part: p,
          base: p.scale.slice(),
          baseOffset: p.offset.slice()
        });
      }
    }

    const dog = {
      rig: rig,
      x: 0, z: 0, yaw: 0,
      rootY: 0,
      poseName: 'stand',
      pose: expandPose('stand'),
      target: expandPose('stand'),
      poseRate: 7,
      poseRootY: 0,
      poseRoll: 0,
      rootYTarget: 0,
      rollTarget: 0,
      phase: 0,
      moveAmt: 0,
      speed: 0,
      t: 0,
      blink: 0,
      blinkTimer: 2.5,
      chew: 0,
      wag: 0.15,
      shadowRadius: 0.52,
      prevX: 0, prevZ: 0,
      wagTarget: 0.2,
      _eyeParts: eyes,
      _scratch: [0, 0, 0],
      _mesh: meshes,
      _renderer: renderer
    };

    // Эхний байрлал
    rig.root.x = dog.x;
    rig.root.z = dog.z;
    rig.root.y = 0;
    applyBones(dog, 0);
    R.update(rig);

    return dog;
  }

  // Позыг солих
  function setPose(dog, name) {
    if (!POSES[name] || dog.poseName === name) return;
    dog.poseName = name;
    dog.target = expandPose(name);
    dog.rootYTarget = POSES[name].__y || 0;
    dog.rollTarget = POSES[name].__roll || 0;
    dog.poseRate = name === 'roll' ? 4.5 : 7;
  }

  // Одоогийн позыг зорилтот руу гөлгөр шилжүүлнэ
  function blendPose(dog, dt) {
    const k = 1 - Math.exp(-dog.poseRate * dt);
    const names = NAMES;
    for (let i = 0; i < names.length; i++) {
      const n = names[i];
      const a = dog.pose[n];
      const b = dog.target[n];
      if (a === b) continue;
      a[0] = M.lerp(a[0], b[0], k);
      a[1] = M.lerp(a[1], b[1], k);
      a[2] = M.lerp(a[2], b[2], k);
    }
    dog.rootY = M.lerp(dog.rootY, dog.rootYTarget, k);
    dog.poseRoll = M.lerp(dog.poseRoll, dog.rollTarget, k * 0.8);
  }

  /* ---------- Давхаргын тооцоо ---------- */
  function applyBones(dog, dt) {
    const bones = dog.rig.byName;
    const t = dog.t;
    const walk = dog.moveAmt;

    // Позоос үндсэн өнцгийг бичнэ
    for (let i = 0; i < NAMES.length; i++) {
      const n = NAMES[i];
      const a = dog.pose[n];
      const b = bones[n];
      b.pose[0] = a[0];
      b.pose[1] = a[1];
      b.pose[2] = a[2];
    }

    // Амьсгал: цээж, нуруу бага зэрэг хөдөлнө
    const breath = Math.sin(t * 1.7);
    bones.spine.pose[0] += breath * 0.012;
    bones.chest.pose[0] += Math.sin(t * 1.7 + 0.5) * 0.008;
    bones.pelvis.pose[0] += breath * 0.006;

    // Тайван үед толгой зөөлөн эргэлдэнэ
    if (dog.poseName === 'stand' || dog.poseName === 'sit' || dog.poseName === 'happy') {
      bones.neck.pose[1] += Math.sin(t * 0.63) * 0.05;
      bones.head.pose[1] += Math.sin(t * 0.51 + 1.2) * 0.05;
      bones.head.pose[2] += Math.sin(t * 0.37 + 0.4) * 0.03;
    }

    // Сүүлний долгион: сегмент бүр бага зэрэг хоцорно
    const wag = dog.wag;
    if (wag > 0.001) {
      const w = 7.5;
      bones.tail1.pose[1] += Math.sin(t * w) * 0.16 * wag;
      bones.tail2.pose[1] += Math.sin(t * w - 0.5) * 0.22 * wag;
      bones.tail3.pose[1] += Math.sin(t * w - 1.0) * 0.26 * wag;
      bones.tail4.pose[1] += Math.sin(t * w - 1.5) * 0.30 * wag;
    }

    // Зажлах: доод эрүү хөдөлнө
    if (dog.chew > 0.001) {
      bones.jaw.pose[0] += (0.06 + 0.10 * Math.sin(t * 15)) * dog.chew;
      bones.head.pose[0] += Math.sin(t * 15) * 0.012 * dog.chew;
    }

    // Алхаа: хөл бүр өөрийн фазаар савлагдана
    if (walk > 0.01) {
      for (let i = 0; i < GAIT.length; i++) {
        const g = GAIT[i];
        const ph = dog.phase + g.off;
        const swing = Math.sin(ph);
        bones[g.leg].pose[0] += swing * 0.50 * walk;
        bones[g.knee].pose[0] += Math.max(0, swing) * 0.65 * walk;
        bones[g.paw].pose[0] -= Math.max(0, swing) * 0.25 * walk;
      }
      // Биеийн бага зэргийн гулсалт
      bones.pelvis.pose[0] += Math.sin(dog.phase * 2) * 0.02 * walk;
      bones.chest.pose[0] -= Math.sin(dog.phase * 2) * 0.015 * walk;
    }

    // Root байрлал
    const root = dog.rig.root;
    root.x = dog.x;
    root.z = dog.z;
    root.y = dog.rootY;
    root.yaw = dog.yaw;
    root.roll = dog.poseRoll;
  }

  // Нүдний босоо хэмжээг анивчилтаар шахна.
  // Төвийг хадгалахын тулд offset-ыг мөн зэрэг тохируулна.
  function applyBlink(dog) {
    const b = dog.blink;
    const parts = dog._eyeParts;
    if (!parts) return;
    for (let i = 0; i < parts.length; i++) {
      const e = parts[i];
      e.part.scale[1] = e.base[1] * (1 - b * 0.92);
      e.part.offset[1] = e.baseOffset[1] - (e.base[1] - e.part.scale[1]) * 0.5;
    }
  }

  /* ---------- Кадр тутмын шинэчлэл ---------- */
  function update(dog, dt) {
    dt = Math.min(dt || 0.016, 0.05);
    dog.t += dt;

    // Хөдөлсөн зайгаар алхмын фазыг удирдана
    const dx = dog.x - dog.prevX;
    const dz = dog.z - dog.prevZ;
    const dist = Math.hypot(dx, dz);
    dog.speed = dt > 0 ? dist / dt : 0;
    dog.prevX = dog.x;
    dog.prevZ = dog.z;

    // Алхмын хэмжээ: ойролцоогоор 0.6 нэгж тутамд нэг бүтэн мөчлөг
    if (dist > 1e-5) dog.phase += (dist / 0.6) * M.TAU * 2;

    const walking = dog.speed > 0.08 &&
      (dog.poseName === 'stand' || dog.poseName === 'happy');
    const wantMove = walking ? Math.min(1, dog.speed / 1.4) : 0;
    dog.moveAmt = M.damp(dog.moveAmt, wantMove, 10, dt);

    blendPose(dog, dt);

    // Анивчих таймер
    dog.blinkTimer -= dt;
    if (dog.blinkTimer <= 0) {
      dog.blink = 1;
      dog.blinkTimer = 2.4 + Math.random() * 3.4;
    }
    dog.blink = Math.max(0, dog.blink - dt * 7.5);

    // Сүүл: үйлдэл хурдан болгох үед wag ихэснэ
    dog.wag = M.damp(dog.wag, dog.wagTarget == null ? 0.2 : dog.wagTarget, 5, dt);

    applyBones(dog, dt);
    applyBlink(dog);
    R.update(dog.rig);

    // Сүүдрийн радиусыг позоор тохируулна
    const lying = dog.poseName === 'lie' || dog.poseName === 'chew' ||
      dog.poseName === 'roll';
    dog.shadowRadius = lying ? 0.68 : 0.52;
  }

  // Сүүл хөдөлгөөний эрчмийг тогтоох
  function setWag(dog, v) { dog.wagTarget = v; }

  // Anchor цэгүүд
  function headPoint(dog, out) {
    return R.pointAt(dog.rig, 'head', [0, 0.32, 0.0], out || [0, 0, 0]);
  }
  function mouthPoint(dog, out) {
    return R.pointAt(dog.rig, 'head', [0, -0.05, 0.24], out || [0, 0, 0]);
  }
  function neckPoint(dog, out) {
    return R.pointAt(dog.rig, 'neck', [0, 0.0, 0.10], out || [0, 0, 0]);
  }
  function bellyPoint(dog, out) {
    return R.pointAt(dog.rig, 'pelvis', [0, -0.10, 0.10], out || [0, 0, 0]);
  }
  function backPoint(dog, out) {
    return R.pointAt(dog.rig, 'chest', [0, 0.18, -0.02], out || [0, 0, 0]);
  }
  function pawPoint(dog, out) {
    return R.pointAt(dog.rig, 'fPawL', [0, -0.02, 0.03], out || [0, 0, 0]);
  }

  function draw(dog, renderer, meshes) {
    R.draw(dog.rig, renderer, meshes || dog._mesh);
  }

  function reset(dog) {
    dog.x = 0; dog.z = 0; dog.yaw = 0;
    dog.rootY = 0; dog.poseRoll = 0; dog.rootYTarget = 0; dog.rollTarget = 0;
    dog.poseName = 'stand';
    dog.pose = expandPose('stand');
    dog.target = expandPose('stand');
    dog.phase = 0; dog.moveAmt = 0; dog.speed = 0;
    dog.chew = 0; dog.wag = 0.2; dog.wagTarget = 0.2;
    applyBones(dog, 0);
    applyBlink(dog);
    R.update(dog.rig);
  }

  window.DOG.dog = {
    create: create,
    update: update,
    draw: draw,
    reset: reset,
    setPose: setPose,
    setWag: setWag,
    headPoint: headPoint,
    mouthPoint: mouthPoint,
    neckPoint: neckPoint,
    bellyPoint: bellyPoint,
    backPoint: backPoint,
    pawPoint: pawPoint,
    colors: C
  };
})();
