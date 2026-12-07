/* =========================================================
   МАТЕМАТИК — матриц, вектор, интерполяци, IK
   Бүх 4×4 матриц нь багана-мөр (column-major) хэлбэртэй —
   энэ нь WebGL-ийн стандарт бөгөөд шейдерт шууд дамжуулна.
   ========================================================= */
window.DOG = window.DOG || {};
(function () {
  'use strict';

  const M = {};

  M.PI = Math.PI;
  M.TAU = Math.PI * 2;
  M.DEG = Math.PI / 180;

  /* ---------- Энгийн тоо, интерполяци ---------- */

  // Утгыг [a, b] завсарт хавчих
  M.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  M.clamp01 = function (v) { return v < 0 ? 0 : (v > 1 ? 1 : v); };

  // Шугаман интерполяци
  M.lerp = function (a, b, t) { return a + (b - a) * t; };

  // Хэрэгтэй үед 0..1-д хөрвүүлэх
  M.invLerp = function (a, b, v) { return a === b ? 0 : (v - a) / (b - a); };

  // Гөлгөр шилжилт (smoothstep)
  M.smoothstep = function (a, b, v) {
    const t = M.clamp01((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  // t0..t1 хооронд 0→1 болж гөлгөр өсөх туслах функц
  M.ramp = function (t, t0, t1) {
    if (t1 === t0) return t >= t1 ? 1 : 0;
    return M.smoothstep(0, 1, M.clamp01((t - t0) / (t1 - t0)));
  };

  /* ---------- Easing ---------- */
  M.easeInOut = function (t) {
    t = M.clamp01(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };
  M.easeOut = function (t) {
    t = M.clamp01(t);
    return 1 - Math.pow(1 - t, 3);
  };
  M.easeIn = function (t) {
    t = M.clamp01(t);
    return t * t * t;
  };
  M.easeInOutSine = function (t) {
    return -(Math.cos(M.PI * M.clamp01(t)) - 1) / 2;
  };

  // Экспоненциал шүүлтүүр: камер, булангуудыг зөөлрүүлэхэд
  M.damp = function (cur, target, lambda, dt) {
    return M.lerp(cur, target, 1 - Math.exp(-lambda * dt));
  };

  /* ---------- Өнцөг ---------- */

  // Хамгийн богино өнцгийн зөрүү (−π..π)
  M.angleDelta = function (a, b) {
    let d = (b - a) % M.TAU;
    if (d > M.PI) d -= M.TAU;
    if (d < -M.PI) d += M.TAU;
    return d;
  };

  // Хамгийн богино замаар өнцөг интерполяци
  M.angleLerp = function (a, b, t) {
    return a + M.angleDelta(a, b) * t;
  };

  // XZ хавтгай дээрх чиглэлийн өнцөг (yaw)
  M.heading = function (dx, dz) { return Math.atan2(dx, dz); };

  M.rand = function (a, b) { return a + Math.random() * (b - a); };

  /* ---------- Матриц ---------- */

  M.identity = function (out) {
    out = out || new Float32Array(16);
    out[0] = 1; out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = 1; out[6] = 0; out[7] = 0;
    out[8] = 0; out[9] = 0; out[10] = 1; out[11] = 0;
    out[12] = 0; out[13] = 0; out[14] = 0; out[15] = 1;
    return out;
  };

  M.copy = function (out, a) {
    for (let i = 0; i < 16; i++) out[i] = a[i];
    return out;
  };

  // out = a × b (багана-мөр)
  M.multiply = function (a, b, out) {
    out = out || new Float32Array(16);
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

    let b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3];
    out[0] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

    b0 = b[4]; b1 = b[5]; b2 = b[6]; b3 = b[7];
    out[4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[5] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[6] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[7] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

    b0 = b[8]; b1 = b[9]; b2 = b[10]; b3 = b[11];
    out[8] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[9] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[10] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[11] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

    b0 = b[12]; b1 = b[13]; b2 = b[14]; b3 = b[15];
    out[12] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[13] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[14] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[15] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    return out;
  };

  /* T·Ry(yaw)·Rx(pitch)·Rz(roll)·S матриц үүсгэнэ.
     // Ясны байрлал/эргэлт/хэмжээг нэг дор тооцоолох үндсэн функц. */
  M.compose = function (x, y, z, rx, ry, rz, sx, sy, sz, out) {
    out = out || new Float32Array(16);
    const cx = Math.cos(rx), snx = Math.sin(rx);
    const cy = Math.cos(ry), sny = Math.sin(ry);
    const cz = Math.cos(rz), snz = Math.sin(rz);

    // Ry × Rx × Rz-ийн мөрүүд
    const r00 = cy * cz + sny * snx * snz;
    const r01 = -cy * snz + sny * snx * cz;
    const r02 = sny * cx;
    const r10 = cx * snz;
    const r11 = cx * cz;
    const r12 = -snx;
    const r20 = -sny * cz + cy * snx * snz;
    const r21 = sny * snz + cy * snx * cz;
    const r22 = cy * cx;

    out[0] = r00 * sx; out[1] = r10 * sx; out[2] = r20 * sx; out[3] = 0;
    out[4] = r01 * sy; out[5] = r11 * sy; out[6] = r21 * sy; out[7] = 0;
    out[8] = r02 * sz; out[9] = r12 * sz; out[10] = r22 * sz; out[11] = 0;
    out[12] = x; out[13] = y; out[14] = z; out[15] = 1;
    return out;
  };

  M.translation = function (x, y, z, out) {
    out = out || new Float32Array(16);
    M.identity(out);
    out[12] = x; out[13] = y; out[14] = z;
    return out;
  };

  // Перспектив проекц
  M.perspective = function (fovy, aspect, near, far, out) {
    out = out || new Float32Array(16);
    const f = 1 / Math.tan(fovy / 2);
    const nf = 1 / (near - far);
    out[0] = f / aspect; out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
    out[8] = 0; out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
    out[12] = 0; out[13] = 0; out[14] = 2 * far * near * nf; out[15] = 0;
    return out;
  };

  // Камерын харц матриц
  M.lookAt = function (eye, center, up, out) {
    out = out || new Float32Array(16);
    let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[15] = 1;
    return out;
  };

  // Матрицын урвуу (gl-matrix арга)
  M.invert = function (out, a) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

    const b00 = a00 * a11 - a01 * a10;
    const b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11;
    const b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30;
    const b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31;
    const b11 = a22 * a33 - a23 * a32;

    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return null;
    det = 1 / det;

    out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
    out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
    out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
    out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
    out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
    out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
    out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
    out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
    out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return out;
  };

  // m × [x,y,z,1] — дэлхийн цэг рүү
  M.transformPoint = function (out, m, p) {
    const x = p[0], y = p[1], z = p[2];
    out[0] = m[0] * x + m[4] * y + m[8] * z + m[12];
    out[1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    out[2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    return out;
  };

  // Нормалийн матриц: дээд 3×3-ийн урвууны транспоз
  M.normalMatrix3 = function (out, m) {
    const inv = M._nm3 || (M._nm3 = new Float32Array(9));
    const a00 = m[0], a01 = m[1], a02 = m[2];
    const a10 = m[4], a11 = m[5], a12 = m[6];
    const a20 = m[8], a21 = m[9], a22 = m[10];

    const b01 = a22 * a11 - a12 * a21;
    const b11 = -a22 * a10 + a12 * a20;
    const b21 = a21 * a10 - a11 * a20;
    let det = a00 * b01 + a01 * b11 + a02 * b21;
    if (!det) {
      inv[0] = 1; inv[1] = 0; inv[2] = 0;
      inv[3] = 0; inv[4] = 1; inv[5] = 0;
      inv[6] = 0; inv[7] = 0; inv[8] = 1;
    } else {
      det = 1 / det;
      inv[0] = b01 * det;
      inv[1] = (-a22 * a01 + a02 * a21) * det;
      inv[2] = (a12 * a01 - a02 * a11) * det;
      inv[3] = b11 * det;
      inv[4] = (a22 * a00 - a02 * a20) * det;
      inv[5] = (-a12 * a00 + a02 * a10) * det;
      inv[6] = b21 * det;
      inv[7] = (-a21 * a00 + a01 * a20) * det;
      inv[8] = (a11 * a00 - a01 * a10) * det;
    }
    // Транспоз
    out[0] = inv[0]; out[1] = inv[3]; out[2] = inv[6];
    out[3] = inv[1]; out[4] = inv[4]; out[5] = inv[7];
    out[6] = inv[2]; out[7] = inv[5]; out[8] = inv[8];
    return out;
  };

  /* Локал −Y тэнхлэг нь dir чиглэлд харсан, өгөгдсөн цэг дээр
     байрлах баруун гартай ортонормаль матриц. Мөчний сегментийг
     хоёр цэгийн хооронд чиглүүлэхэд ашиглана. */
  M.orientTo = function (out, px, py, pz, dx, dy, dz) {
    let len = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / len, uy = dy / len, uz = dz / len;

    // y тэнхлэг = −dir
    const yx = -ux, yy = -uy, yz = -uz;

    // Туслах вектор: дээш, хэрэв параллель бол урд
    let hx = 0, hy = 1, hz = 0;
    if (Math.abs(yy) > 0.98) { hx = 0; hy = 0; hz = 1; }

    // x = normalize(h × y)
    let xx = hy * yz - hz * yy;
    let xy = hz * yx - hx * yz;
    let xz = hx * yy - hy * yx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;

    // z = x × y
    const zx = xy * yz - xz * yy;
    const zy = xz * yx - xx * yz;
    const zz = xx * yy - xy * yx;

    out[0] = xx; out[1] = xy; out[2] = xz; out[3] = 0;
    out[4] = yx; out[5] = yy; out[6] = yz; out[7] = 0;
    out[8] = zx; out[9] = zy; out[10] = zz; out[11] = 0;
    out[12] = px; out[13] = py; out[14] = pz; out[15] = 1;
    return out;
  };

  /* Хоёр сегментийн IK. outUpper/outLower — дэлхийн матрицууд.
     root, target, pole — [x,y,z] дэлхийн цэгүүд.
     // Мөр/тохойн байрлалыг косинусын теоремоор олно. */
  M.ik2 = function (outUpper, outLower, root, target, l1, l2, pole) {
    let dx = target[0] - root[0];
    let dy = target[1] - root[1];
    let dz = target[2] - root[2];
    let d = Math.hypot(dx, dy, dz);
    if (d < 1e-5) { dx = 0; dy = -1; dz = 0; d = 1e-5; }
    dx /= d; dy /= d; dz /= d;

    // Хүрэх зайг хязгаарлана
    d = M.clamp(d, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);

    const cosA = M.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const sinA = Math.sqrt(1 - cosA * cosA);

    // Пол вектороос хавтгайн перпендикулярыг гаргана
    const pd = pole[0] * dx + pole[1] * dy + pole[2] * dz;
    let px = pole[0] - dx * pd;
    let py = pole[1] - dy * pd;
    let pz = pole[2] - dz * pd;
    let pl = Math.hypot(px, py, pz);
    if (pl < 1e-4) { px = 0; py = -1; pz = 0; pl = 1; }
    px /= pl; py /= pl; pz /= pl;

    // Тохойн цэг
    const ex = root[0] + dx * l1 * cosA + px * l1 * sinA;
    const ey = root[1] + dy * l1 * cosA + py * l1 * sinA;
    const ez = root[2] + dz * l1 * cosA + pz * l1 * sinA;

    // Дээд сегмент: root → тохой
    M.orientTo(outUpper, root[0], root[1], root[2], ex - root[0], ey - root[1], ez - root[2]);
    // Доод сегмент: тохой → target (урьд хязгаарласан d-ээр)
    const tx = root[0] + dx * d, ty = root[1] + dy * d, tz = root[2] + dz * d;
    M.orientTo(outLower, ex, ey, ez, tx - ex, ty - ey, tz - ez);
  };

  // IK-ийн тохойн цэгийг тусад нь буцаана
  M.ik2.elbow = function (root, target, l1, l2, pole) {
    let dx = target[0] - root[0];
    let dy = target[1] - root[1];
    let dz = target[2] - root[2];
    let d = Math.hypot(dx, dy, dz) || 1e-5;
    dx /= d; dy /= d; dz /= d;
    d = M.clamp(d, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
    const cosA = M.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const sinA = Math.sqrt(1 - cosA * cosA);
    const pd = pole[0] * dx + pole[1] * dy + pole[2] * dz;
    let px = pole[0] - dx * pd, py = pole[1] - dy * pd, pz = pole[2] - dz * pd;
    const pl = Math.hypot(px, py, pz) || 1;
    px /= pl; py /= pl; pz /= pl;
    return [
      root[0] + dx * l1 * cosA + px * l1 * sinA,
      root[1] + dy * l1 * cosA + py * l1 * sinA,
      root[2] + dz * l1 * cosA + pz * l1 * sinA
    ];
  };

  window.DOG.math = M;
})();
