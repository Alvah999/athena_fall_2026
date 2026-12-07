/* =========================================================
   MAIN — САНГ БҮТЭЭЖ, КАДРЫН ДАВТАЛТ АЖИЛЛУУЛАХ
   - WebGL рендер, хуваалцсан мешүүд
   - Нохой, хүн, prop, камер, үйлдэл, UI-г эхлүүлнэ
   - requestAnimationFrame: update → begin → draw
   - WebGL боломжгүй/алдаа гарвал #fallback харуулна
   ========================================================= */
(function () {
  'use strict';

  const DOG = window.DOG;
  const GL = DOG.gl;
  const MSH = DOG.mesh;

  // Дэлгэцийн хэмжээгээр DPR-ийг хязгаарлана
  function maxDpr() {
    return window.innerWidth < 600 ? 1.5 : 2;
  }

  function boot() {
    const canvas = document.getElementById('stage');
    if (!canvas) return;

    // WebGL контекст байхгүй бол нөөц мессеж
    let renderer = null;
    try {
      renderer = GL.create(canvas, { maxDpr: maxDpr() });
    } catch (err) {
      // Бодит алдааг console-д үлдээнэ — дараа нь шалтгааныг олоход хэрэгтэй
      if (window.console && console.error) {
        console.error('WebGL scene could not start:', err);
      }
      renderer = null;
    }
    if (!renderer) {
      DOG.ui.fallback(null);
      return;
    }

    /* ---------- Хуваалцсан мешүүд ----------
       Бүх дүр, prop ижил геометрийг дахин ашиглана. */
    const meshes = {
      sphere: GL.createMesh(renderer, MSH.sphere(20, 28)),
      box: GL.createMesh(renderer, MSH.box()),
      torus: GL.createMesh(renderer, MSH.torus(24, 12)),
      cylinder: GL.createMesh(renderer, MSH.cylinder(16)),
      ball: GL.createMesh(renderer, MSH.ball(18, 26))
    };

    /* ---------- Дүр ба тайз ---------- */
    const dog = DOG.dog.create(renderer, meshes);
    const human = DOG.human.create(renderer, meshes);
    const props = DOG.props.create(renderer, meshes);
    const scene = DOG.scene.create(renderer, meshes);

    /* ---------- UI ба үйлдэл ---------- */
    const ui = DOG.ui.init({ scene: scene, dog: dog });
    const actions = DOG.actions.create({
      dog: dog,
      human: human,
      props: props,
      scene: scene,
      react: ui.react,
      status: ui.status
    });
    DOG.ui.bind(ui, actions);

    // Дибаг/шалгалтад зориулсан холбоос (хэрэглэгчид нөлөөгүй)
    DOG.app = {
      renderer: renderer, meshes: meshes, dog: dog, human: human,
      props: props, scene: scene, actions: actions, ui: ui
    };

    /* ---------- Resize ---------- */
    function onResize() {
      GL.resize(renderer, maxDpr());
      DOG.scene.resize(scene);
    }
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });

    /* ---------- Контекст алдагдах ---------- */
    let running = true;
    canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      running = false;
      if (ui.fallbackEl) {
        const p = ui.fallbackEl.querySelector('p');
        if (p) {
          p.textContent = 'The 3D scene stopped. Reload the page to meet the dog again.';
        }
      }
      DOG.ui.fallback(ui);
    }, false);
    canvas.addEventListener('webglcontextrestored', function () {
      // Дахин эхлүүлэхэд хялбар арга — хуудсыг дахин ачаална
      window.location.reload();
    }, false);

    /* ---------- Кадрын давталт ---------- */
    let last = 0;

    function frame(now) {
      if (!running) return;

      if (!last) last = now;
      let dt = (now - last) / 1000;
      last = now;
      // Том завсарлага (таб сольсон гэх мэт) үсрэхээс сэргийлнэ
      if (!(dt > 0)) dt = 0.016;
      if (dt > 0.05) dt = 0.05;

      DOG.actions.update(actions, dt);
      DOG.dog.update(dog, dt);
      DOG.human.update(human, dt);
      DOG.scene.update(scene, dt);
      DOG.props.update(props, dt, DOG.scene.eye(scene));

      DOG.scene.begin(scene);
      DOG.scene.draw(scene, dog, human, props);

      window.requestAnimationFrame(frame);
    }

    window.requestAnimationFrame(frame);
  }

  // Бүх алдааг нөөц мессеж рүү чиглүүлнэ
  try {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  } catch (err) {
    if (window.console && console.error) console.error(err);
    if (window.DOG && DOG.ui) DOG.ui.fallback(null);
  }
})();
