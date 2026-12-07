/* =========================================================
   ХҮН — тоглоомын найз
   Хажуу талаас харагдах энгийн хүний дүрс. Нохой шиг
   эллипсоид сегментээр бүтнэ. Гар нь 2-ясны IK-ээр
   нохойн толгой/хүзүү рүү чиглэнэ.
   ========================================================= */
window.DOG = window.DOG || {};
(function () {
  'use strict';

  const M = window.DOG.math;
  const R = window.DOG.rig;

  /* ---------- Өнгө ---------- */
  const C = {
    shirt: [0.200, 0.255, 0.360],      // хөх-саарал цамц
    shirtDark: [0.165, 0.212, 0.302],  // мөр, сүүдэр
    pants: [0.145, 0.185, 0.265],      // бараан өмд
    skin: [0.941, 0.812, 0.682],       // арьс
    skinDark: [0.870, 0.730, 0.600],   // хамар
    hair: [0.270, 0.190, 0.140],       // үс
    shoe: [0.788, 0.482, 0.353]        // терракота гутал
  };

  /* ---------- Ясны тодорхойлолт ---------- */
  const BONES = [
    { name: 'root', parent: null, offset: [0, 0, 0] },
    { name: 'pelvis', parent: 'root', offset: [0, 1.02, 0] },
    { name: 'spine', parent: 'pelvis', offset: [0, 0.16, 0] },
    { name: 'chest', parent: 'spine', offset: [0, 0.18, 0] },
    { name: 'neck', parent: 'chest', offset: [0, 0.14, 0.01] },
    { name: 'head', parent: 'neck', offset: [0, 0.13, 0.02] },
    // Гар (зүүн)
    { name: 'shoulderL', parent: 'chest', offset: [0.19, 0.07, 0] },
    { name: 'upperArmL', parent: 'shoulderL', offset: [0, -0.04, 0] },
    { name: 'forearmL', parent: 'upperArmL', offset: [0, -0.28, 0] },
    { name: 'handL', parent: 'forearmL', offset: [0, -0.26, 0] },
    // Гар (баруун)
    { name: 'shoulderR', parent: 'chest', offset: [-0.19, 0.07, 0] },
    { name: 'upperArmR', parent: 'shoulderR', offset: [0, -0.04, 0] },
    { name: 'forearmR', parent: 'upperArmR', offset: [0, -0.28, 0] },
    { name: 'handR', parent: 'forearmR', offset: [0, -0.26, 0] },
    // Хөл (зүүн)
    { name: 'thighL', parent: 'pelvis', offset: [0.10, -0.02, 0] },
    { name: 'shinL', parent: 'thighL', offset: [0, -0.44, 0] },
    { name: 'footL', parent: 'shinL', offset: [0, -0.42, 0] },
    // Хөл (баруун)
    { name: 'thighR', parent: 'pelvis', offset: [-0.10, -0.02, 0] },
    { name: 'shinR', parent: 'thighR', offset: [0, -0.44, 0] },
    { name: 'footR', parent: 'shinR', offset: [0, -0.42, 0] }
  ];

  const ARM_L1 = 0.28;  // мөр → тохой
  const ARM_L2 = 0.26;  // тохой → алга

  /* ---------- Биеийн хэсгүүд ---------- */
  const PARTS = [
    // Их бие
    { bone: 'pelvis', offset: [0, 0.02, 0], scale: [0.155, 0.120, 0.105], color: C.pants },
    { bone: 'spine', offset: [0, 0.07, 0.005], scale: [0.160, 0.150, 0.115], color: C.shirt },
    { bone: 'chest', offset: [0, 0.06, 0.005], scale: [0.185, 0.160, 0.125], color: C.shirt },
    { bone: 'chest', offset: [0, 0.10, 0.01], scale: [0.190, 0.070, 0.120], color: C.shirtDark },
    { bone: 'shoulderL', offset: [0, 0, 0], scale: [0.070, 0.075, 0.075], color: C.shirtDark },
    { bone: 'shoulderR', offset: [0, 0, 0], scale: [0.070, 0.075, 0.075], color: C.shirtDark },
    // Толгой
    { bone: 'neck', offset: [0, 0.03, 0], scale: [0.052, 0.075, 0.052], color: C.skin },
    { bone: 'head', offset: [0, 0.07, 0.015], scale: [0.105, 0.120, 0.110], color: C.skin },
    { bone: 'head', offset: [0, 0.105, -0.005], scale: [0.108, 0.075, 0.108], color: C.hair },
    { bone: 'head', offset: [0, 0.030, -0.075], scale: [0.092, 0.105, 0.055], color: C.hair },
    { bone: 'head', offset: [0, 0.055, 0.100], scale: [0.020, 0.024, 0.020], color: C.skinDark },
    // Гар
    { bone: 'upperArmL', offset: [0, -0.14, 0], scale: [0.052, 0.150, 0.056], color: C.shirt },
    { bone: 'forearmL', offset: [0, -0.13, 0], scale: [0.044, 0.135, 0.046], color: C.skin },
    { bone: 'handL', offset: [0, -0.05, 0.005], scale: [0.045, 0.060, 0.030], color: C.skin },
    { bone: 'upperArmR', offset: [0, -0.14, 0], scale: [0.052, 0.150, 0.056], color: C.shirt },
    { bone: 'forearmR', offset: [0, -0.13, 0], scale: [0.044, 0.135, 0.046], color: C.skin },
    { bone: 'handR', offset: [0, -0.05, 0.005], scale: [0.045, 0.060, 0.030], color: C.skin },
    // Хөл
    { bone: 'thighL', offset: [0, -0.21, 0], scale: [0.078, 0.225, 0.082], color: C.pants },
    { bone: 'shinL', offset: [0, -0.20, 0], scale: [0.060, 0.200, 0.064], color: C.pants },
    { bone: 'footL', offset: [0, -0.04, 0.050], scale: [0.060, 0.035, 0.105], color: C.shoe },
    { bone: 'thighR', offset: [0, -0.21, 0], scale: [0.078, 0.225, 0.082], color: C.pants },
    { bone: 'shinR', offset: [0, -0.20, 0], scale: [0.060, 0.200, 0.064], color: C.pants },
    { bone: 'footR', offset: [0, -0.04, 0.050], scale: [0.060, 0.035, 0.105], color: C.shoe }
  ];

  /* ---------- Поз ---------- */
  const BASE = {
    upperArmL: [0, 0, 0.10],
    upperArmR: [0, 0, -0.10],
    forearmL: [-0.16, 0, 0],
    forearmR: [-0.16, 0, 0],
    handL: [-0.04, 0, 0],
    handR: [-0.04, 0, 0],
    thighL: [0, 0, 0.02],
    thighR: [0, 0, -0.02]
  };

  const POSES = {
    stand: {},

    // Өвдөг сөхрөх (хөлийн хуруун дээр түшиж, богинохон суух)
    crouch: {
      __y: -0.42,
      spine: [0.22, 0, 0], chest: [0.12, 0, 0],
      neck: [-0.14, 0, 0], head: [-0.06, 0, 0],
      thighL: [-1.15, 0, 0.04], shinL: [2.05, 0, 0], footL: [-0.88, 0, 0],
      thighR: [-1.15, 0, -0.04], shinR: [2.05, 0, 0], footR: [-0.88, 0, 0],
      upperArmL: [-0.35, 0, 0.14], forearmL: [-0.55, 0, 0],
      upperArmR: [-0.35, 0, -0.14], forearmR: [-0.55, 0, 0]
    },

    // Утас руу доош харж байгаа
    lookPhone: {
      spine: [0.06, 0, 0], chest: [0.04, 0, 0],
      neck: [0.20, 0, 0], head: [0.28, 0, 0],
      upperArmL: [-0.62, 0, 0.10], forearmL: [-1.10, 0, 0], handL: [0.10, 0, 0],
      upperArmR: [-0.10, 0, -0.10], forearmR: [-0.55, 0, 0]
    }
  };

  const ZERO = [0, 0, 0];
  const NAMES = BONES.map(function (b) { return b.name; });

  // Позыг BASE дээр дарж бүтээнэ (массивыг хуулна)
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

  // Гэрийн байрлал: нохойн хажууд, нохой руу харсан
  const HOME_X = 0.95;
  const HOME_Z = 0.30;
  const HOME_YAW = M.heading(-HOME_X, -HOME_Z);

  /* ---------- Үүсгэх ---------- */
  function create(renderer, meshes) {
    const rig = R.create({ bones: BONES, parts: PARTS });

    const h = {
      rig: rig,
      x: HOME_X, z: HOME_Z, yaw: HOME_YAW, yawTarget: HOME_YAW,
      rootY: 0,
      poseName: 'stand',
      pose: expandPose('stand'),
      target: expandPose('stand'),
      poseRate: 6,
      poseRootY: 0,
      rootYTarget: 0,
      phase: 0,
      speed: 0,
      moveAmt: 0,
      t: 0,
      shadowRadius: 0.30,
      prevX: HOME_X, prevZ: HOME_Z,
      // Гарны IK
      reachSide: 'L',
      reachWeight: 0,
      reachTarget: [HOME_X, 0.8, HOME_Z],
      reachPos: [HOME_X, 0.8, HOME_Z],
      reachOn: false,
      _sh: [0, 0, 0],
      _upperM: new Float32Array(16),
      _lowerM: new Float32Array(16),
      _pole: [0, -1, -0.35],
      _mesh: meshes,
      _renderer: renderer
    };

    rig.root.x = h.x;
    rig.root.z = h.z;
    rig.root.y = 0;
    rig.root.yaw = h.yaw;
    applyBones(h, 0);
    R.update(rig);
    return h;
  }

  /* ---------- Поз солих ---------- */
  function setPose(h, name) {
    if (!POSES[name] || h.poseName === name) return;
    h.poseName = name;
    h.target = expandPose(name);
    h.rootYTarget = POSES[name].__y || 0;
    h.poseRate = name === 'crouch' ? 5 : 7;
  }

  function blendPose(h, dt) {
    const k = 1 - Math.exp(-h.poseRate * dt);
    for (let i = 0; i < NAMES.length; i++) {
      const n = NAMES[i];
      const a = h.pose[n];
      const b = h.target[n];
      if (a === b) continue;
      a[0] = M.lerp(a[0], b[0], k);
      a[1] = M.lerp(a[1], b[1], k);
      a[2] = M.lerp(a[2], b[2], k);
    }
    h.rootY = M.lerp(h.rootY, h.rootYTarget, k);
  }

  /* ---------- Ясанд бичих ---------- */
  function applyBones(h, dt) {
    const bones = h.rig.byName;
    const walk = h.moveAmt;

    for (let i = 0; i < NAMES.length; i++) {
      const n = NAMES[i];
      const a = h.pose[n];
      const b = bones[n];
      b.pose[0] = a[0];
      b.pose[1] = a[1];
      b.pose[2] = a[2];
    }

    // Амьсгал: цээж бага зэрэг өргөгдөнө
    bones.chest.pose[0] += Math.sin(h.t * 1.5) * 0.010;
    bones.spine.pose[0] += Math.sin(h.t * 1.5 + 0.4) * 0.006;

    // Алхаа: хөл ээлжлэн, гар эсрэг талдаа савлана
    if (walk > 0.01) {
      const ph = h.phase;
      bones.thighL.pose[0] += Math.sin(ph) * 0.52 * walk;
      bones.thighR.pose[0] += Math.sin(ph + Math.PI) * 0.52 * walk;
      bones.shinL.pose[0] += Math.max(0, -Math.sin(ph)) * 0.70 * walk;
      bones.shinR.pose[0] += Math.max(0, -Math.sin(ph + Math.PI)) * 0.70 * walk;
      bones.footL.pose[0] -= Math.sin(ph) * 0.18 * walk;
      bones.footR.pose[0] -= Math.sin(ph + Math.PI) * 0.18 * walk;
      bones.upperArmL.pose[0] -= Math.sin(ph) * 0.34 * walk;
      bones.upperArmR.pose[0] += Math.sin(ph) * 0.34 * walk;
      bones.chest.pose[1] += Math.sin(ph) * 0.05 * walk;
    }

    // Root
    const root = h.rig.root;
    root.x = h.x;
    root.y = h.rootY;
    root.z = h.z;
    root.yaw = h.yaw;
  }

  /* ---------- Гарны IK ---------- */
  function clearArm(h, side) {
    const u = h.rig.byName['upperArm' + side];
    const f = h.rig.byName['forearm' + side];
    if (u) u.override = null;
    if (f) f.override = null;
  }

  function solveReach(h, dt) {
    const side = h.reachSide;
    const upper = h.rig.byName['upperArm' + side];
    const fore = h.rig.byName['forearm' + side];
    if (!upper || !fore) return;

    if (h.reachWeight <= 0.0001) {
      if (h.reachOn || upper.override) {
        clearArm(h, side);
        h.reachOn = false;
        R.update(h.rig);
      }
      return;
    }

    // Эхлэхдээ одоогийн гарын байрлалаас авна — үсрэлтгүй
    if (!h.reachOn) {
      h.reachOn = true;
      handPoint(h, side, h.reachPos);
    }

    const tgt = h.reachTarget;
    const k = 1 - Math.exp(-12 * dt);
    h.reachPos[0] = M.lerp(h.reachPos[0], tgt[0], k);
    h.reachPos[1] = M.lerp(h.reachPos[1], tgt[1], k);
    h.reachPos[2] = M.lerp(h.reachPos[2], tgt[2], k);

    const root = R.origin(h.rig, 'upperArm' + side, h._sh);
    M.ik2(h._upperM, h._lowerM, root, h.reachPos, ARM_L1, ARM_L2, h._pole);
    R.setOverride(h.rig, 'upperArm' + side, h._upperM);
    R.setOverride(h.rig, 'forearm' + side, h._lowerM);
    R.update(h.rig);
  }

  // Гараар зорилтот цэг өгөх. weight: 0..1
  function setReach(h, side, target, weight) {
    if (side !== h.reachSide) {
      clearArm(h, h.reachSide);
      h.reachOn = false;
      h.reachSide = side;
    }
    if (target) {
      h.reachTarget[0] = target[0];
      h.reachTarget[1] = target[1];
      h.reachTarget[2] = target[2];
    }
    h.reachWeight = weight == null ? 1 : M.clamp01(weight);
  }

  /* ---------- Кадр тутмын шинэчлэл ---------- */
  function update(h, dt) {
    dt = Math.min(dt || 0.016, 0.05);
    h.t += dt;

    // Хөдөлсөн зайгаар алхмын фаз
    const dx = h.x - h.prevX;
    const dz = h.z - h.prevZ;
    const dist = Math.hypot(dx, dz);
    h.speed = dt > 0 ? dist / dt : 0;
    h.prevX = h.x;
    h.prevZ = h.z;
    if (dist > 1e-5) h.phase += (dist / 0.7) * M.TAU * 2;

    const want = h.speed > 0.1 ? Math.min(1, h.speed / 1.2) : 0;
    h.moveAmt = M.damp(h.moveAmt, want, 10, dt);

    // Эргэх: зөөлөн
    h.yaw = M.angleLerp(h.yaw, h.yawTarget, 1 - Math.exp(-9 * dt));

    blendPose(h, dt);
    applyBones(h, dt);

    // Эхний дамжуулалт: их биеийн дэлхийн матрицууд
    R.update(h.rig);

    // Гарны IK (шаардлагатай бол дахин update)
    solveReach(h, dt);

    h.shadowRadius = h.poseName === 'crouch' ? 0.34 : 0.30;
  }

  /* ---------- Anchor цэгүүд ---------- */
  function handPoint(h, side, out) {
    return R.pointAt(h.rig, 'hand' + (side || 'L'), [0, -0.045, 0.005], out || [0, 0, 0]);
  }

  function headPoint(h, out) {
    return R.pointAt(h.rig, 'head', [0, 0.28, 0], out || [0, 0, 0]);
  }

  function shoulderPoint(h, side, out) {
    return R.origin(h.rig, 'upperArm' + (side || 'L'), out || [0, 0, 0]);
  }

  // Гараа эргүүлэхгүй, шууд зогсоох
  function setHome(h) {
    h.x = HOME_X; h.z = HOME_Z;
    h.yaw = HOME_YAW; h.yawTarget = HOME_YAW;
    h.prevX = HOME_X; h.prevZ = HOME_Z;
  }

  function reset(h) {
    setHome(h);
    h.poseName = 'stand';
    h.pose = expandPose('stand');
    h.target = expandPose('stand');
    h.rootY = 0; h.rootYTarget = 0;
    h.phase = 0; h.moveAmt = 0; h.speed = 0;
    h.reachWeight = 0;
    clearArm(h, 'L');
    clearArm(h, 'R');
    h.reachOn = false;
    applyBones(h, 0);
    R.update(h.rig);
  }

  function draw(h, renderer, meshes) {
    R.draw(h.rig, renderer, meshes || h._mesh);
  }

  window.DOG.human = {
    create: create,
    update: update,
    draw: draw,
    reset: reset,
    setPose: setPose,
    setReach: setReach,
    handPoint: handPoint,
    headPoint: headPoint,
    shoulderPoint: shoulderPoint,
    setHome: setHome,
    colors: C,
    home: { x: HOME_X, z: HOME_Z, yaw: HOME_YAW },
    arm: { l1: ARM_L1, l2: ARM_L2 }
  };
})();
