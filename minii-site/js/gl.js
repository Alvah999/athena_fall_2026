/* =========================================================
   WebGL1 МИНИ РЕНДЕР
   - Шейдер эмхэтгэх, програм холбох
   - Меш (VBO) байршуулах
   - Гэрэлтэй үндсэн шейдер + контактын сүүдрийн шейдер
   - Кадр бүрийн эхлэл болон объект зурах
   ========================================================= */
window.DOG = window.DOG || {};
(function () {
  'use strict';

  const M = window.DOG.math;

  /* ---------- Шейдер эх код ---------- */

  // Үндсэн шейдер: дулаан wrapped diffuse + hemisphere + rim + fog
  const VS_MAIN = [
    'attribute vec3 aPos;',
    'attribute vec3 aNormal;',
    'attribute vec3 aColor;',
    'uniform mat4 uViewProj;',
    'uniform mat4 uModel;',
    'uniform mat3 uNormalMat;',
    // Varying-үүдийг хоёр шатанд ижил mediump-ээр зарлана
    'varying mediump vec3 vNormal;',
    'varying mediump vec3 vWorld;',
    'varying mediump vec3 vColor;',
    'void main(){',
    '  vec4 wp = uModel * vec4(aPos, 1.0);',
    '  vWorld = wp.xyz;',
    '  vNormal = normalize(uNormalMat * aNormal);',
    '  vColor = aColor;',
    '  gl_Position = uViewProj * wp;',
    '}'
  ].join('\n');

  const FS_MAIN = [
    'precision mediump float;',
    'varying mediump vec3 vNormal;',
    'varying mediump vec3 vWorld;',
    'varying mediump vec3 vColor;',
    'uniform vec3 uLightDir;',
    'uniform vec3 uLightColor;',
    'uniform vec3 uSky;',
    'uniform vec3 uGround;',
    'uniform vec3 uFogColor;',
    'uniform float uFogNear;',
    'uniform float uFogFar;',
    'uniform vec3 uTint;',
    'uniform float uAlpha;',
    'uniform float uUnlit;',
    // uCamera зөвхөн fragment шатанд байх тул precision зөрүү гарахгүй
    'uniform vec3 uCamera;',
    'void main(){',
    '  vec3 n = normalize(vNormal);',
    // Камерын чиглэлийг энд тооцно (vertex varying шаардлагагүй)
    '  vec3 vd = normalize(uCamera - vWorld);',
    // Хоёр талт гэрэл: ар тал ч гэсэн харанхуй болохгүй
    '  if (!gl_FrontFacing) n = -n;',
    // Урд талын тэнхлэг рүү зөөлрүүлсэн diffuse
    '  float ndl = dot(n, uLightDir);',
    '  float diff = clamp(ndl * 0.5 + 0.5, 0.0, 1.0);',
    // Тэнгэр/газрын hemisphere
    '  float hemi = n.y * 0.5 + 0.5;',
    '  vec3 ambient = mix(uGround, uSky, hemi);',
    '  vec3 lit = vColor * uTint * (ambient + uLightColor * diff * 0.55);',
    // Хүрээний гэрэл (rim)
    '  float rim = pow(1.0 - clamp(dot(n, vd), 0.0, 1.0), 2.5);',
    '  lit += uLightColor * rim * 0.12;',
    // Бүрэн гэрэлтэй (unlit) горим: утасны дэлгэц зэрэг
    '  lit = mix(lit, vColor * uTint, uUnlit);',
    // Алсын манан: дэвсгэртэй нийлнэ
    '  float depth = distance(uCamera, vWorld);',
    '  float fog = smoothstep(uFogNear, uFogFar, depth);',
    '  lit = mix(lit, uFogColor, fog);',
    '  gl_FragColor = vec4(lit, uAlpha);',
    '}'
  ].join('\n');

  // Сүүдрийн шейдер: радиаль тунгалаг дөрвөлжин
  const VS_SHADOW = [
    'attribute vec3 aPos;',
    'uniform mat4 uViewProj;',
    'uniform mat4 uModel;',
    'varying mediump vec2 vUv;',
    'void main(){',
    '  vUv = aPos.xz;',
    '  gl_Position = uViewProj * uModel * vec4(aPos, 1.0);',
    '}'
  ].join('\n');

  const FS_SHADOW = [
    'precision mediump float;',
    'varying mediump vec2 vUv;',
    'uniform vec3 uColor;',
    'uniform float uAlpha;',
    'void main(){',
    '  float r = length(vUv);',
    '  float a = pow(1.0 - clamp(r, 0.0, 1.0), 1.8) * uAlpha;',
    '  gl_FragColor = vec4(uColor, a);',
    '}'
  ].join('\n');

  /* ---------- Туслах функцууд ---------- */

  function compile(gl, type, source) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error('Shader compile error: ' + log);
    }
    return sh;
  }

  function program(gl, vsSrc, fsSrc) {
    const vs = compile(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc);
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(p);
      gl.deleteProgram(p);
      throw new Error('Program link error: ' + log);
    }
    return p;
  }

  // Бүх uniform-ийн байрлалыг нэрээр кэшлэх
  function uniforms(gl, p, names) {
    const u = {};
    for (let i = 0; i < names.length; i++) {
      u[names[i]] = gl.getUniformLocation(p, names[i]);
    }
    return u;
  }

  /* ---------- Меш ---------- */

  /* Мешийг ({vertices, indices}) GPU-д байршуулна.
     data-г шууд өгнө; эсвэл r.data-аас авна.
     Интерлейв: [pos3, normal3, color3] = 9 float. */
  function createMesh(r, data) {
    const gl = r.gl;
    const d = data || r.data;
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d.vertices), gl.STATIC_DRAW);

    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(d.indices), gl.STATIC_DRAW);

    return {
      vbo: vbo,
      ibo: ibo,
      count: d.indices.length,
      stride: 9 * 4,
      // Динамик меш (тууз) дахин байршуулахад
      dynamic: !!d.dynamic
    };
  }

  // Динамик мешийн өгөгдлийг шинэчилнэ
  function updateMesh(r, mesh, data) {
    const gl = r.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.vertices), gl.DYNAMIC_DRAW);
    if (data.indices) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(data.indices), gl.DYNAMIC_DRAW);
      mesh.count = data.indices.length;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
  }

  /* ---------- Рендерер ---------- */

  // canvas-аас WebGL контекст авч, шейдерүүдийг бэлдэнэ
  function create(canvas, opts) {
    opts = opts || {};
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      depth: true,
      stencil: false,
      preserveDrawingBuffer: !!opts.preserve
    }) || canvas.getContext('experimental-webgl', {
      alpha: false,
      antialias: true,
      depth: true
    });

    if (!gl) return null;

    const main = program(gl, VS_MAIN, FS_MAIN);
    const shadow = program(gl, VS_SHADOW, FS_SHADOW);

    const r = {
      gl: gl,
      canvas: canvas,
      main: main,
      shadowProg: shadow,
      uniforms: uniforms(gl, main, [
        'uViewProj', 'uModel', 'uNormalMat', 'uLightDir', 'uLightColor',
        'uSky', 'uGround', 'uFogColor', 'uFogNear', 'uFogFar',
        'uTint', 'uAlpha', 'uUnlit', 'uCamera'
      ]),
      shadowUniforms: uniforms(gl, shadow, ['uViewProj', 'uModel', 'uColor', 'uAlpha']),
      attribs: {
        aPos: gl.getAttribLocation(main, 'aPos'),
        aNormal: gl.getAttribLocation(main, 'aNormal'),
        aColor: gl.getAttribLocation(main, 'aColor')
      },
      shadowPos: gl.getAttribLocation(shadow, 'aPos'),
      viewProj: new Float32Array(16),
      normalMat: new Float32Array(9),
      camera: [0, 0, 0],
      // Шалны дөрвөлжин мешийг main.js үүсгэнэ
      groundMesh: null,
      // Гэрлийн анхдагч утгууд
      lightDir: [-0.45, 0.78, 0.44],
      lightColor: [1.0, 0.945, 0.82],
      sky: [1.0, 0.976, 0.94],
      ground: [0.90, 0.81, 0.68],
      fogColor: [0.968, 0.925, 0.851],
      fogNear: 8.0,
      fogFar: 24.0,
      dpr: 1
    };

    // Эхний resize
    resize(r, opts.maxDpr || 2);

    // Гүнзгий тест, нүүрний culling
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.frontFace(gl.CCW);

    return r;
  }

  // Canvas-ийн хэмжээг DPR-тай тааруулна
  function resize(r, maxDpr) {
    const canvas = r.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr || 2);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    r.dpr = dpr;
    r.gl.viewport(0, 0, w, h);
    r.aspect = w / h;
  }

  /* Кадр бүрийн эхлэл: тэнгэрийн өнгөөр цэвэрлэж,
     камерын матрицуудыг ачаална. */
  function beginFrame(r, viewProj, camera) {
    const gl = r.gl;
    r.viewProj.set(viewProj);
    r.camera[0] = camera[0];
    r.camera[1] = camera[1];
    r.camera[2] = camera[2];

    gl.clearColor(r.fogColor[0], r.fogColor[1], r.fogColor[2], 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(r.main);
    gl.uniformMatrix4fv(r.uniforms.uViewProj, false, r.viewProj);
    gl.uniform3fv(r.uniforms.uLightDir, r.lightDir);
    gl.uniform3fv(r.uniforms.uLightColor, r.lightColor);
    gl.uniform3fv(r.uniforms.uSky, r.sky);
    gl.uniform3fv(r.uniforms.uGround, r.ground);
    gl.uniform3fv(r.uniforms.uFogColor, r.fogColor);
    gl.uniform1f(r.uniforms.uFogNear, r.fogNear);
    gl.uniform1f(r.uniforms.uFogFar, r.fogFar);
    gl.uniform3fv(r.uniforms.uCamera, r.camera);

    // Анхдагч төлөв: тунгалаг биш, гэрэлтэй
    gl.uniform3f(r.uniforms.uTint, 1, 1, 1);
    gl.uniform1f(r.uniforms.uAlpha, 1);
    gl.uniform1f(r.uniforms.uUnlit, 0);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
  }

  // Мешийн шинж чанаруудыг холбоно
  function bindMesh(r, mesh) {
    const gl = r.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vbo);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ibo);
    const a = r.attribs;
    const stride = mesh.stride;
    gl.enableVertexAttribArray(a.aPos);
    gl.vertexAttribPointer(a.aPos, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(a.aNormal);
    gl.vertexAttribPointer(a.aNormal, 3, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(a.aColor);
    gl.vertexAttribPointer(a.aColor, 3, gl.FLOAT, false, stride, 24);
  }

  /* Объект зурах. opts: {tint:[r,g,b], alpha, unlit} */
  function draw(r, mesh, model, opts) {
    const gl = r.gl;
    opts = opts || {};
    bindMesh(r, mesh);

    gl.uniformMatrix4fv(r.uniforms.uModel, false, model);
    M.normalMatrix3(r.normalMat, model);
    gl.uniformMatrix3fv(r.uniforms.uNormalMat, false, r.normalMat);

    const tint = opts.tint || [1, 1, 1];
    gl.uniform3f(r.uniforms.uTint, tint[0], tint[1], tint[2]);
    const alpha = opts.alpha == null ? 1 : opts.alpha;
    gl.uniform1f(r.uniforms.uAlpha, alpha);
    gl.uniform1f(r.uniforms.uUnlit, opts.unlit ? 1 : 0);

    if (alpha < 1) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
    } else {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    }

    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);

    if (alpha < 1) {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.uniform1f(r.uniforms.uAlpha, 1);
    }
  }

  /* Контактын сүүдэр: шал дээр радиаль тунгалаг толбо.
     x,z — төв, radius — хэмжээ, alpha — бараан байдал. */
  function drawShadow(r, groundMesh, x, z, radius, alpha) {
    const gl = r.gl;
    gl.useProgram(r.shadowProg);
    gl.uniformMatrix4fv(r.shadowUniforms.uViewProj, false, r.viewProj);
    gl.uniform3f(r.shadowUniforms.uColor, 0.36, 0.26, 0.15);
    gl.uniform1f(r.shadowUniforms.uAlpha, alpha);

    const model = M.compose(x, 0.003, z, 0, 0, 0, radius, 1, radius,
      r._shadowModel || (r._shadowModel = new Float32Array(16)));
    gl.uniformMatrix4fv(r.shadowUniforms.uModel, false, model);

    gl.bindBuffer(gl.ARRAY_BUFFER, groundMesh.vbo);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, groundMesh.ibo);
    gl.enableVertexAttribArray(r.shadowPos);
    // Шалны меш нь [pos3, normal3, color3] тул бодит stride-ыг ашиглана
    gl.vertexAttribPointer(r.shadowPos, 3, gl.FLOAT, false,
      groundMesh.stride || 12, 0);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    // Хоёр талыг зурна — камер хаанаас ч харсан харагдана
    gl.disable(gl.CULL_FACE);
    gl.drawElements(gl.TRIANGLES, groundMesh.count, gl.UNSIGNED_SHORT, 0);
    gl.enable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    // Үндсэн програм руу буцаана
    gl.useProgram(r.main);
  }

  // Контекст алдагдсан үед мешүүд дахин байршина
  function resetState(r, meshList) {
    const gl = r.gl;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.frontFace(gl.CCW);
    if (meshList) {
      for (let i = 0; i < meshList.length; i++) {
        const m = meshList[i];
        m.vbo = null; m.ibo = null;
      }
    }
  }

  window.DOG.gl = {
    create: create,
    resize: resize,
    createMesh: createMesh,
    updateMesh: updateMesh,
    beginFrame: beginFrame,
    draw: draw,
    drawShadow: drawShadow,
    resetState: resetState
  };
})();
