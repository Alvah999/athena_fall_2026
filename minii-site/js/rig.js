/* =========================================================
   ЯСНЫ ШАТЛАЛ БА ПОЗ
   Өөр өөр хэсэг бүр өөрийн ясны дэлхийн матрицаар зурагдана.
   Поз нь яс бүрийн Эйлер өнцөг (rx, ry, rz) байна.
   IK-ийн үед ясны дэлхийн матрицыг шууд дарж бичиж болно.
   ========================================================= */
window.DOG = window.DOG || {};
(function () {
  'use strict';

  const M = window.DOG.math;

  /* def: {
       bones: [{name, parent, offset:[x,y,z]}],
       parts: [{bone, mesh, offset, scale, rot, color, alpha}],
       root: {x,y,z,yaw,roll}
     } */
  function createRig(def) {
    const bones = [];
    const byName = {};

    for (let i = 0; i < def.bones.length; i++) {
      const b = def.bones[i];
      const parent = b.parent == null ? -1 : (byName[b.parent] ? byName[b.parent].index : -1);
      const bone = {
        name: b.name,
        index: i,
        parent: parent,
        offset: b.offset || [0, 0, 0],
        world: new Float32Array(16),
        local: new Float32Array(16),
        pose: new Float32Array(3),      // одоогийн Эйлер өнцөг
        base: new Float32Array(3),      // үндсэн (тогтмол) поз
        override: null                  // IK-ийн дэлхийн матриц
      };
      if (b.pose) { bone.base[0] = b.pose[0]; bone.base[1] = b.pose[1]; bone.base[2] = b.pose[2]; }
      if (b.base) { bone.base[0] = b.base[0]; bone.base[1] = b.base[1]; bone.base[2] = b.base[2]; }
      bones.push(bone);
      byName[b.name] = bone;
    }

    // Яснууд эцэг нь өмнө нь жагсаагдсан байх ёстой
    if (def.bones.length < 1) throw new Error('Rig needs at least one bone');

    const parts = [];
    for (let i = 0; i < (def.parts || []).length; i++) {
      const p = def.parts[i];
      const bone = byName[p.bone];
      if (!bone) throw new Error('Unknown bone in part: ' + p.bone);
      parts.push({
        bone: bone,
        mesh: p.mesh || 'sphere',
        offset: p.offset || [0, 0, 0],
        scale: p.scale || [1, 1, 1],
        rot: p.rot || [0, 0, 0],
        color: p.color || [1, 1, 1],
        alpha: p.alpha == null ? 1 : p.alpha,
        noShadow: !!p.noShadow,
        unlit: !!p.unlit,
        model: new Float32Array(16)
      });
    }

    const rig = {
      bones: bones,
      byName: byName,
      parts: parts,
      root: {
        x: (def.root && def.root.x) || 0,
        y: (def.root && def.root.y) || 0,
        z: (def.root && def.root.z) || 0,
        yaw: (def.root && def.root.yaw) || 0,
        roll: (def.root && def.root.roll) || 0
      },
      rootMat: new Float32Array(16),
      meshes: null,
      _tmp: new Float32Array(16)
    };

    // Ясны одоогийн өнцгийг үндсэн позоор дүүргэнэ
    reset(rig);
    update(rig);
    return rig;
  }

  // Бүх ясыг үндсэн поз руу буцаана
  function reset(rig) {
    for (let i = 0; i < rig.bones.length; i++) {
      const b = rig.bones[i];
      b.pose[0] = b.base[0];
      b.pose[1] = b.base[1];
      b.pose[2] = b.base[2];
      b.override = null;
    }
  }

  // Нэг ясны өнцгийг тогтоох (нэмэлт биш, шууд)
  function setPose(rig, name, rx, ry, rz) {
    const b = rig.byName[name];
    if (!b) return;
    b.pose[0] = rx;
    b.pose[1] = ry;
    b.pose[2] = rz;
  }

  // Объект хэлбэрийн позыг бүхэлд нь хэрэглэх
  function applyPose(rig, map) {
    if (!map) return;
    for (const name in map) {
      const e = map[name];
      if (e) setPose(rig, name, e[0] || 0, e[1] || 0, e[2] || 0);
    }
  }

  // Идэвхтэй ясны дэлхийн матрицыг дарж бичих (IK)
  function setOverride(rig, name, mat) {
    const b = rig.byName[name];
    if (b) b.override = mat;
  }

  // Бүх override-ийг цэвэрлэх
  function clearOverrides(rig) {
    for (let i = 0; i < rig.bones.length; i++) rig.bones[i].override = null;
  }

  /* Ясны дэлхийн матрицуудыг дахин бодно.
     root: {x,y,z,yaw,roll} — сонголтоор. */
  function update(rig, root) {
    if (root) {
      if (root.x != null) rig.root.x = root.x;
      if (root.y != null) rig.root.y = root.y;
      if (root.z != null) rig.root.z = root.z;
      if (root.yaw != null) rig.root.yaw = root.yaw;
      if (root.roll != null) rig.root.roll = root.roll;
    }

    const r = rig.root;
    M.compose(r.x, r.y, r.z, 0, r.yaw, r.roll, 1, 1, 1, rig.rootMat);

    const bones = rig.bones;
    for (let i = 0; i < bones.length; i++) {
      const b = bones[i];
      // local = T(offset) × R(pose)
      M.compose(
        b.offset[0], b.offset[1], b.offset[2],
        b.pose[0], b.pose[1], b.pose[2],
        1, 1, 1, b.local
      );

      if (b.override) {
        M.copy(b.world, b.override);
      } else if (b.parent >= 0) {
        M.multiply(bones[b.parent].world, b.local, b.world);
      } else {
        M.multiply(rig.rootMat, b.local, b.world);
      }
    }
  }

  // Ясны дэлхийн матриц
  function world(rig, name) {
    const b = rig.byName[name];
    return b ? b.world : null;
  }

  // Ясны локал цэгийг дэлхийн цэг рүү
  function pointAt(rig, name, p, out) {
    const b = rig.byName[name];
    out = out || [0, 0, 0];
    if (!b) { out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; return out; }
    return M.transformPoint(out, b.world, p);
  }

  // Ясны гарал үүсэл (дэлхийн байрлал) — [x,y,z]
  function origin(rig, name, out) {
    const b = rig.byName[name];
    out = out || [0, 0, 0];
    if (!b) return out;
    out[0] = b.world[12]; out[1] = b.world[13]; out[2] = b.world[14];
    return out;
  }

  // Хоёр цэгийн дэлхийн зай (оосор, тэнцвэрт хэрэгтэй)
  function dist(a, b) {
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  }

  /* Бүх хэсгийг зурна. meshes: {sphere, box, torus, cylinder}.
     globalAlpha — бүхэл rig-ийг бүдгэрүүлэх (0..1). */
  function draw(rig, renderer, meshes, globalAlpha) {
    const ga = globalAlpha == null ? 1 : globalAlpha;
    const parts = rig.parts;

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.alpha <= 0 || ga <= 0) continue;
      const mesh = meshes[p.mesh];
      if (!mesh) continue;

      // model = bone.world × T(offset)×R(rot)×S(scale)
      M.compose(
        p.offset[0], p.offset[1], p.offset[2],
        p.rot[0], p.rot[1], p.rot[2],
        p.scale[0], p.scale[1], p.scale[2],
        rig._tmp
      );
      M.multiply(p.bone.world, rig._tmp, p.model);

      window.DOG.gl.draw(renderer, mesh, p.model, {
        tint: p.color,
        alpha: p.alpha * ga,
        unlit: p.unlit
      });
    }
  }

  // Бүх хэсгийн дэлхийн төвийг цуглуулна (сүүдрийн тооцоонд)
  function centerOf(rig, name, offset) {
    return pointAt(rig, name, offset || [0, 0, 0], [0, 0, 0]);
  }

  window.DOG.rig = {
    create: createRig,
    reset: reset,
    setPose: setPose,
    applyPose: applyPose,
    setOverride: setOverride,
    clearOverrides: clearOverrides,
    update: update,
    world: world,
    pointAt: pointAt,
    origin: origin,
    dist: dist,
    draw: draw,
    centerOf: centerOf
  };
})();
