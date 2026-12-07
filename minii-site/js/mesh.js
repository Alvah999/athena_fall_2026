/* =========================================================
   ПРОЦЕДУР ГЕОМЕТР
   Бүх меш [pos3, normal3, color3] интерлейвтэй.
   Бөмбөрцөг нь нохой/хүний биеийн гол хэрэгсэл —
   нэг мешийг хуваалцаж, ясны матрицаар шахаж/сунгана.
   ========================================================= */
window.DOG = window.DOG || {};
(function () {
  'use strict';

  const M = window.DOG.math;

  // Ерөнхий геометр байгуулагч
  function builder() {
    return { vertices: [], indices: [] };
  }

  // Нэг орой нэмнэ (өнгө нь 0..1)
  function vtx(b, x, y, z, nx, ny, nz, r, g, bl) {
    b.vertices.push(x, y, z, nx, ny, nz, r, g, bl);
  }

  // Гурвалжин нэмнэ
  function tri(b, a, c, d) {
    b.indices.push(a, c, d);
  }

  /* ---------- Бөмбөрцөг ----------
     Радиус 1, төв (0,0,0). lat ба lon — хуваалтын тоо. */
  function sphere(latSeg, lonSeg) {
    latSeg = latSeg || 16;
    lonSeg = lonSeg || 24;
    const b = builder();

    for (let i = 0; i <= latSeg; i++) {
      const v = i / latSeg;              // 0..1 (дээрээс доош)
      const theta = v * Math.PI;
      const st = Math.sin(theta), ct = Math.cos(theta);

      for (let j = 0; j <= lonSeg; j++) {
        const u = j / lonSeg;
        const phi = u * M.TAU;
        const sp = Math.sin(phi), cp = Math.cos(phi);

        // y = cos(theta) дээшээ
        const x = st * cp;
        const y = ct;
        const z = st * sp;
        vtx(b, x, y, z, x, y, z, 1, 1, 1);
      }
    }

    const row = lonSeg + 1;
    for (let i = 0; i < latSeg; i++) {
      for (let j = 0; j < lonSeg; j++) {
        const a = i * row + j;
        const c = a + row;
        tri(b, a, c, a + 1);
        tri(b, a + 1, c, c + 1);
      }
    }
    return b;
  }

  /* ---------- Хайрцаг ----------
     −0.5..0.5 хэмжээтэй, нүүр тус бүр өөрийн нормальтай. */
  function box() {
    const b = builder();
    const faces = [
      { n: [0, 0, 1], u: [1, 0, 0], w: [0, 1, 0] },   // урд (+z)
      { n: [0, 0, -1], u: [-1, 0, 0], w: [0, 1, 0] }, // ар (+z-)
      { n: [1, 0, 0], u: [0, 0, -1], w: [0, 1, 0] },  // баруун
      { n: [-1, 0, 0], u: [0, 0, 1], w: [0, 1, 0] },  // зүүн
      { n: [0, 1, 0], u: [1, 0, 0], w: [0, 0, -1] },  // дээд
      { n: [0, -1, 0], u: [1, 0, 0], w: [0, 0, 1] }   // доод
    ];

    for (let f = 0; f < faces.length; f++) {
      const fc = faces[f];
      const base = b.vertices.length / 9;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let k = 0; k < 4; k++) {
        const cu = corners[k][0] * 0.5;
        const cw = corners[k][1] * 0.5;
        const x = fc.n[0] * 0.5 + fc.u[0] * cu + fc.w[0] * cw;
        const y = fc.n[1] * 0.5 + fc.u[1] * cu + fc.w[1] * cw;
        const z = fc.n[2] * 0.5 + fc.u[2] * cu + fc.w[2] * cw;
        vtx(b, x, y, z, fc.n[0], fc.n[1], fc.n[2], 1, 1, 1);
      }
      tri(b, base, base + 1, base + 2);
      tri(b, base, base + 2, base + 3);
    }
    return b;
  }

  /* ---------- Торус ----------
     Гол радиус 1, хоолойн радиус 0.16. */
  function torus(majorSeg, minorSeg) {
    majorSeg = majorSeg || 20;
    minorSeg = minorSeg || 10;
    const R = 1.0, r = 0.16;
    const b = builder();

    for (let i = 0; i <= majorSeg; i++) {
      const u = i / majorSeg * M.TAU;
      const cu = Math.cos(u), su = Math.sin(u);
      for (let j = 0; j <= minorSeg; j++) {
        const v = j / minorSeg * M.TAU;
        const cv = Math.cos(v), sv = Math.sin(v);

        const nx = cu * cv, ny = sv, nz = su * cv;
        const x = cu * (R + r * cv);
        const y = r * sv;
        const z = su * (R + r * cv);
        vtx(b, x, y, z, nx, ny, nz, 1, 1, 1);
      }
    }

    const row = minorSeg + 1;
    for (let i = 0; i < majorSeg; i++) {
      for (let j = 0; j < minorSeg; j++) {
        const a = i * row + j;
        const c = a + row;
        tri(b, a, c, a + 1);
        tri(b, a + 1, c, c + 1);
      }
    }
    return b;
  }

  /* ---------- Цилиндр ----------
     Y тэнхлэгийн дагуу −0.5..0.5, радиус 1. */
  function cylinder(seg) {
    seg = seg || 14;
    const b = builder();

    // Хажуугийн гадаргуу
    for (let i = 0; i <= seg; i++) {
      const u = i / seg * M.TAU;
      const cx = Math.cos(u), sz = Math.sin(u);
      vtx(b, cx, -0.5, sz, cx, 0, sz, 1, 1, 1);
      vtx(b, cx, 0.5, sz, cx, 0, sz, 1, 1, 1);
    }
    for (let i = 0; i < seg; i++) {
      const a = i * 2;
      tri(b, a, a + 1, a + 2);
      tri(b, a + 2, a + 1, a + 3);
    }

    // Дээд таг
    const top = b.vertices.length / 9;
    vtx(b, 0, 0.5, 0, 0, 1, 0, 1, 1, 1);
    for (let i = 0; i <= seg; i++) {
      const u = i / seg * M.TAU;
      vtx(b, Math.cos(u), 0.5, Math.sin(u), 0, 1, 0, 1, 1, 1);
    }
    for (let i = 0; i < seg; i++) tri(b, top, top + 1 + i, top + 2 + i);

    // Доод таг
    const bot = b.vertices.length / 9;
    vtx(b, 0, -0.5, 0, 0, -1, 0, 1, 1, 1);
    for (let i = 0; i <= seg; i++) {
      const u = i / seg * M.TAU;
      vtx(b, Math.cos(u), -0.5, Math.sin(u), 0, -1, 0, 1, 1, 1);
    }
    for (let i = 0; i < seg; i++) tri(b, bot, bot + 2 + i, bot + 1 + i);

    return b;
  }

  /* ---------- Шал ----------
     −1..1 дөрвөлжин, y=0, дээш харсан нормаль.
     Сүүдрийн шейдер ч мөн үүнийг ашиглана. */
  function ground() {
    const b = builder();
    vtx(b, -1, 0, -1, 0, 1, 0, 1, 1, 1);
    vtx(b, 1, 0, -1, 0, 1, 0, 1, 1, 1);
    vtx(b, 1, 0, 1, 0, 1, 0, 1, 1, 1);
    vtx(b, -1, 0, 1, 0, 1, 0, 1, 1, 1);
    tri(b, 0, 2, 1);
    tri(b, 0, 3, 2);
    return b;
  }

  /* ---------- Бөмбөг ----------
     Улаан-бор бөмбөг дээр цайвар оёдол.
     Өнгийг орой бүрд шууд бичнэ. */
  function ball(latSeg, lonSeg) {
    latSeg = latSeg || 14;
    lonSeg = lonSeg || 20;
    const b = sphere(latSeg, lonSeg);
    const base = [0.84, 0.36, 0.28];
    const seam = [0.98, 0.91, 0.76];

    for (let i = 0; i < b.vertices.length; i += 9) {
      const x = b.vertices[i];
      const z = b.vertices[i + 2];
      const phi = Math.atan2(z, x);
      // Хоёр муруй оёдол
      const s1 = Math.abs(Math.sin(phi * 1.5));
      const isSeam = s1 < 0.16;
      const c = isSeam ? seam : base;
      b.vertices[i + 6] = c[0];
      b.vertices[i + 7] = c[1];
      b.vertices[i + 8] = c[2];
    }
    return b;
  }

  /* ---------- Динамик тууз ----------
     Оосор, дэлгэцийн гэрэл зэрэгт. n — хөндлөн огтлолын тоо.
     update(points, camPos, width, colorArray) гэж дуудна. */
  function ribbon(n, color) {
    n = n || 17;
    const c = color || [0.78, 0.31, 0.24];
    const data = {
      vertices: new Array(n * 2 * 9).fill(0),
      indices: [],
      dynamic: true
    };
    for (let i = 0; i < n - 1; i++) {
      const a = i * 2;
      data.indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
    const state = {
      data: data,
      n: n,
      color: c
    };
    return state;
  }

  /* Туузыг цэгүүдээр шинэчилнэ. Камер руу харсан тул
     хурц ирмэггүй, оосор мэт харагдана. */
  function updateRibbon(state, points, camPos, width) {
    const n = state.n;
    const verts = state.data.vertices;
    const col = state.color;
    const half = (width || 0.03) * 0.5;

    for (let i = 0; i < n; i++) {
      // Цэгийг тэгш хуваарилна (points цөөн байж болно)
      const t = i / (n - 1) * (points.length - 1);
      const i0 = Math.floor(t);
      const i1 = Math.min(points.length - 1, i0 + 1);
      const f = t - i0;
      const p = points[i0];
      const q = points[i1];
      const cx = M.lerp(p[0], q[0], f);
      const cy = M.lerp(p[1], q[1], f);
      const cz = M.lerp(p[2], q[2], f);

      // Тангенс
      const pi = Math.max(0, i0 - 1);
      const pn = Math.min(points.length - 1, i1 + 1);
      let tx = points[pn][0] - points[pi][0];
      let ty = points[pn][1] - points[pi][1];
      let tz = points[pn][2] - points[pi][2];
      let tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;

      // Камер руу чиглэсэн вектор
      let vx = camPos[0] - cx;
      let vy = camPos[1] - cy;
      let vz = camPos[2] - cz;
      const vl = Math.hypot(vx, vy, vz) || 1;
      vx /= vl; vy /= vl; vz /= vl;

      // Хажуугийн вектор = тангенс × харц
      let sx = ty * vz - tz * vy;
      let sy = tz * vx - tx * vz;
      let sz = tx * vy - ty * vx;
      let sl = Math.hypot(sx, sy, sz);
      if (sl < 1e-4) { sx = 0; sy = 1; sz = 0; sl = 1; }
      sx /= sl; sy /= sl; sz /= sl;

      // Нормаль = хажуу × тангенс
      let nx = sy * tz - sz * ty;
      let ny = sz * tx - sx * tz;
      let nz = sx * ty - sy * tx;

      const o = i * 18;
      verts[o] = cx - sx * half; verts[o + 1] = cy - sy * half; verts[o + 2] = cz - sz * half;
      verts[o + 3] = nx; verts[o + 4] = ny; verts[o + 5] = nz;
      verts[o + 6] = col[0]; verts[o + 7] = col[1]; verts[o + 8] = col[2];

      verts[o + 9] = cx + sx * half; verts[o + 10] = cy + sy * half; verts[o + 11] = cz + sz * half;
      verts[o + 12] = nx; verts[o + 13] = ny; verts[o + 14] = nz;
      verts[o + 15] = col[0]; verts[o + 16] = col[1]; verts[o + 17] = col[2];
    }
    return state.data;
  }

  window.DOG.mesh = {
    sphere: sphere,
    box: box,
    torus: torus,
    cylinder: cylinder,
    ground: ground,
    ball: ball,
    ribbon: ribbon,
    updateRibbon: updateRibbon
  };
})();
