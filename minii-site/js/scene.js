/* =========================================================
   ДҮР ЗУРАГ — камер, шал, сүүдэр, зурах дараалал
   - Камер нохойн нүдний түвшинд ойрхон, бага зэрэг дээрээс.
   - Шал нь дэвсгэртэй ижил өнгөтэй тул horizon мэдрэгдэхгүй.
   - Контактын сүүдэр нь шал дээр радиаль толбо.
   - Үйлдлийн үед камер зөөлөн дагана (reduced-motion үед хөдлөхгүй).
   ========================================================= */
window.DOG = window.DOG || {};
(function () {
  'use strict';

  const M = window.DOG.math;
  const GL = window.DOG.gl;
  const MSH = window.DOG.mesh;

  const DEG = M.DEG;

  // Камерын үндсэн байрлал — дэлгэцийн харьцаагаар сонгоно
  const DESK_EYE = [0.35, 1.05, 4.15];
  const DESK_TGT = [0.12, 0.56, 0.05];
  const TALL_EYE = [0.30, 1.22, 5.25];
  const TALL_TGT = [0.10, 0.70, 0.05];

  // Шалны өнгө — дэвсгэрийн fog өнгөтэй бараг ижил
  const GROUND_TINT = [0.962, 0.917, 0.842];

  /* ---------- Үүсгэх ---------- */

  function create(renderer, meshes) {
    // Шалны дөрвөлжин меш (−1..1) — сүүдэр ч үүгээр зурна
    const groundMesh = GL.createMesh(renderer, MSH.ground());
    renderer.groundMesh = groundMesh;

    const S = {
      renderer: renderer,
      meshes: meshes,
      groundMesh: groundMesh,

      // Одоогийн ба зорилтот камерын байрлал
      eye: [DESK_EYE[0], DESK_EYE[1], DESK_EYE[2]],
      target: [DESK_TGT[0], DESK_TGT[1], DESK_TGT[2]],
      baseEye: [DESK_EYE[0], DESK_EYE[1], DESK_EYE[2]],
      baseTarget: [DESK_TGT[0], DESK_TGT[1], DESK_TGT[2]],

      // Дагах цэг (нохой гүйх үед)
      followX: 0,
      followZ: 0,
      followW: 0,
      followTX: 0,
      followTZ: 0,
      followTW: 0,

      fov: 38 * DEG,
      near: 0.1,
      far: 60,

      view: new Float32Array(16),
      proj: new Float32Array(16),
      viewProj: new Float32Array(16),
      invViewProj: new Float32Array(16),
      _clip: [0, 0, 0, 0],
      _model: new Float32Array(16),

      reducedMotion: false,
      aspect: renderer.aspect || 1,
      t: 0
    };

    applyBase(S);
    // Эхний кадр дээр шууд зөв байрлалд тавина
    S.eye[0] = S.baseEye[0]; S.eye[1] = S.baseEye[1]; S.eye[2] = S.baseEye[2];
    S.target[0] = S.baseTarget[0]; S.target[1] = S.baseTarget[1]; S.target[2] = S.baseTarget[2];

    return S;
  }

  // Дэлгэцийн харьцаанд тохируулан камерын суурийг шинэчилнэ
  function applyBase(S) {
    const a = S.aspect;
    const tall = a < 0.9;
    const e = tall ? TALL_EYE : DESK_EYE;
    const t = tall ? TALL_TGT : DESK_TGT;
    S.baseEye[0] = e[0]; S.baseEye[1] = e[1]; S.baseEye[2] = e[2];
    S.baseTarget[0] = t[0]; S.baseTarget[1] = t[1]; S.baseTarget[2] = t[2];
  }

  // Resize үед дуудна
  function resize(S) {
    S.aspect = S.renderer.aspect || 1;
    applyBase(S);
  }

  /* ---------- Дагах ---------- */

  /* x,z — дагах цэг (нохой), w — 0..1 хүч.
     w=0 үед камер суурь байрлалдаа буцна. */
  function setFollow(S, x, z, w) {
    S.followTX = x || 0;
    S.followTZ = z || 0;
    S.followTW = w == null ? 1 : M.clamp01(w);
  }

  function clearFollow(S) {
    S.followTX = 0;
    S.followTZ = 0;
    S.followTW = 0;
  }

  /* ---------- Кадр тутмын шинэчлэл ---------- */

  function update(S, dt) {
    S.t += dt || 0;

    // Reduced motion үед камер бүрэн тогтвортой
    const wantW = S.reducedMotion ? 0 : S.followTW;
    const wantX = S.reducedMotion ? 0 : S.followTX;
    const wantZ = S.reducedMotion ? 0 : S.followTZ;

    // Дагах цэгийг хэт холдуулахгүй — нохой кадрт үлдэнэ
    const fx = M.clamp(wantX, -1.4, 1.4);
    const fz = M.clamp(wantZ, -1.4, 1.4);
    const k = 1 - Math.exp(-(S.reducedMotion ? 3 : 2.6) * dt);
    S.followW = M.lerp(S.followW, wantW, k);
    S.followX = M.lerp(S.followX, fx, k);
    S.followZ = M.lerp(S.followZ, fz, k);

    // Нүд нь дагах цэгээс бага зэрэг л шилжинэ, target илүү
    const ex = S.baseEye[0] + S.followX * 0.45 * S.followW;
    const ey = S.baseEye[1];
    const ez = S.baseEye[2] + S.followZ * 0.30 * S.followW;
    const tx = S.baseTarget[0] + S.followX * 1.0 * S.followW;
    const ty = S.baseTarget[1];
    const tz = S.baseTarget[2] + S.followZ * 0.65 * S.followW;

    const ck = 1 - Math.exp(-4.2 * dt);
    S.eye[0] = M.lerp(S.eye[0], ex, ck);
    S.eye[1] = M.lerp(S.eye[1], ey, ck);
    S.eye[2] = M.lerp(S.eye[2], ez, ck);
    S.target[0] = M.lerp(S.target[0], tx, ck);
    S.target[1] = M.lerp(S.target[1], ty, ck);
    S.target[2] = M.lerp(S.target[2], tz, ck);
  }

  // Red motion тохиргоог асаах/унтраах
  function setReducedMotion(S, on) {
    S.reducedMotion = !!on;
  }

  /* ---------- Зурах ---------- */

  // Камерын матрицуудыг бодож, кадрыг эхлүүлнэ
  function begin(S) {
    M.perspective(S.fov, S.aspect, S.near, S.far, S.proj);
    M.lookAt(S.eye, S.target, [0, 1, 0], S.view);
    M.multiply(S.proj, S.view, S.viewProj);
    M.invert(S.invViewProj, S.viewProj);
    GL.beginFrame(S.renderer, S.viewProj, S.eye);
  }

  // Шалны контактын сүүдрүүд
  function drawShadows(S, dog, human, props) {
    const r = S.renderer;

    // Нохой
    GL.drawShadow(r, S.groundMesh, dog.x, dog.z,
      dog.shadowRadius * 1.45, 0.30);

    // Хүн
    GL.drawShadow(r, S.groundMesh, human.x, human.z,
      human.shadowRadius * 1.35, 0.24);

    // Prop-ууд (газарт байгаа үед)
    const list = props ? window.DOG.props.shadows(props) : null;
    if (list) {
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        GL.drawShadow(r, S.groundMesh, s.x, s.z, s.r, s.a);
      }
    }
  }

  // Шал зурна — гэрэлтүүлэггүй, fog-той нийлнэ
  function drawGround(S) {
    const m = S._model;
    M.compose(0, 0, 0, 0, 0, 0, 30, 1, 30, m);
    GL.draw(S.renderer, S.groundMesh, m, {
      tint: GROUND_TINT,
      unlit: true
    });
  }

  /* Бүтэн дүр зургийг зурна.
     Дараалал: шал → сүүдэр → нохой → хүн → prop. */
  function draw(S, dog, human, props) {
    drawGround(S);
    drawShadows(S, dog, human, props);

    window.DOG.dog.draw(dog, S.renderer, S.meshes);
    window.DOG.human.draw(human, S.renderer, S.meshes);
    if (props) window.DOG.props.draw(props);
  }

  /* Дэлхийн цэгийг CSS пиксел рүү проекцлох.
     out — [x, y]. Буцаах утга: дэлгэц дээр харагдаж байгаа эсэх. */
  function project(S, p, out) {
    const m = S.viewProj;
    const x = p[0], y = p[1], z = p[2];
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
    const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
    const cz = m[2] * x + m[6] * y + m[10] * z + m[14];
    const cw = m[3] * x + m[7] * y + m[11] * z + m[15];

    out = out || [0, 0];
    if (cw <= 1e-4) {
      out[0] = 0; out[1] = 0;
      return false;
    }

    const nx = cx / cw;
    const ny = cy / cw;
    const nz = cz / cw;
    const canvas = S.renderer.canvas;
    out[0] = (nx * 0.5 + 0.5) * canvas.clientWidth;
    out[1] = (1 - (ny * 0.5 + 0.5)) * canvas.clientHeight;

    return nz > -1 && nz < 1 && cw > 0;
  }

  // Нүдний байрлал (props.update-д өгнө)
  function eye(S) { return S.eye; }

  window.DOG.scene = {
    create: create,
    resize: resize,
    update: update,
    begin: begin,
    draw: draw,
    project: project,
    setFollow: setFollow,
    clearFollow: clearFollow,
    setReducedMotion: setReducedMotion,
    eye: eye
  };
})();
