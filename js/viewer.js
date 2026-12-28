/**
 * Geometric Mushroom Forest — Offscreen 3D Thumbnails & Interactive 360° Detail Viewer
 * Renders procedural 3D mushroom models directly with Three.js (zero external images).
 */
window.GMF = window.GMF || {};

GMF.ThumbnailRenderer = (function () {
  var cache = {};
  var renderer = null;
  var scene = null;
  var camera = null;
  var SIZE = 180;

  function ensureInit() {
    if (renderer) return;
    var canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setSize(SIZE, SIZE, false);
    renderer.setPixelRatio(1);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(34, 1, 0.05, 10);

    var hemi = new THREE.HemisphereLight(0xf6fafc, 0x8ea18a, 1.0);
    scene.add(hemi);

    var key = new THREE.DirectionalLight(0xfff6e8, 1.15);
    key.position.set(-2.5, 4.0, 3.2);
    scene.add(key);

    var rim = new THREE.DirectionalLight(0xc2dcf0, 0.45);
    rim.position.set(2.5, 2.0, -2.5);
    scene.add(rim);
  }

  return {
    getThumbnail: function (mushroomData) {
      if (cache[mushroomData.id]) return cache[mushroomData.id];
      ensureInit();

      var model = GMF.createMushroomModel(mushroomData, { addLight: false, contactShadow: false });
      scene.add(model);

      // Fit camera nicely to mushroom bounding box
      var box = new THREE.Box3().setFromObject(model.userData.visualRoot);
      var size = new THREE.Vector3();
      var center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      var maxDim = Math.max(size.x, size.y, size.z, 0.22);
      var dist = (maxDim / (2 * Math.tan((34 * Math.PI) / 360))) * 1.48;
      model.position.set(-center.x, -center.y, -center.z);
      model.rotation.y = 0.48;

      camera.position.set(0, maxDim * 0.24, dist);
      camera.lookAt(0, 0, 0);

      renderer.clear();
      renderer.render(scene, camera);

      var url = renderer.domElement.toDataURL("image/png");
      cache[mushroomData.id] = url;

      scene.remove(model);
      model.traverse(function (obj) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(function (m) { m.dispose(); });
          else obj.material.dispose();
        }
      });

      return url;
    }
  };
})();

GMF.DetailViewer = function (container) {
  var width = container.clientWidth || 240;
  var height = container.clientHeight || 220;

  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 12);

  var hemi = new THREE.HemisphereLight(0xf6fafc, 0x8a9d86, 0.98);
  scene.add(hemi);

  var key = new THREE.DirectionalLight(0xfff5e4, 1.2);
  key.position.set(-2.5, 4.2, 3.4);
  scene.add(key);

  var rim = new THREE.DirectionalLight(0xbed6ea, 0.5);
  rim.position.set(2.8, 1.8, -2.5);
  scene.add(rim);

  var turntable = new THREE.Group();
  scene.add(turntable);

  // Subtle low-poly circular pedestal base
  var baseGeo = new THREE.CylinderGeometry(0.24, 0.27, 0.032, 12);
  var baseMat = new THREE.MeshStandardMaterial({
    color: 0x8d9b8f,
    roughness: 0.9,
    metalness: 0.02,
    flatShading: true,
    transparent: true,
    opacity: 0.28
  });
  var baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = -0.016;
  turntable.add(baseMesh);

  var currentModel = null;
  var rotY = 0.5;
  var pitch = 0.28;
  var isDragging = false;
  var lastX = 0;
  var lastY = 0;
  var autoSpin = true;
  var running = false;
  var rafId = 0;

  function onPointerDown(e) {
    isDragging = true;
    autoSpin = false;
    lastX = e.clientX;
    lastY = e.clientY;
    renderer.domElement.setPointerCapture && renderer.domElement.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    if (!isDragging) return;
    var dx = e.clientX - lastX;
    var dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    rotY += dx * 0.012;
    pitch = Math.max(-0.22, Math.min(0.85, pitch + dy * 0.008));
  }
  function onPointerUp() {
    isDragging = false;
  }

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);

  var dist = 1.05;

  function tick() {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    if (autoSpin) rotY += 0.007;
    turntable.rotation.y = rotY;
    camera.position.set(0, Math.sin(pitch) * dist + 0.14, Math.cos(pitch) * dist);
    camera.lookAt(0, 0.14, 0);
    renderer.render(scene, camera);
  }

  this.show = function (mushroomData) {
    if (currentModel) {
      turntable.remove(currentModel);
      currentModel.traverse(function (obj) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(function (m) { m.dispose(); });
          else obj.material.dispose();
        }
      });
    }

    currentModel = GMF.createMushroomModel(mushroomData, { addLight: Boolean(mushroomData.emissive), contactShadow: false });
    turntable.add(currentModel);

    var box = new THREE.Box3().setFromObject(currentModel.userData.visualRoot);
    var size = new THREE.Vector3();
    box.getSize(size);
    var maxDim = Math.max(size.x, size.y, size.z, 0.25);
    var targetScale = 0.36 / maxDim;
    currentModel.scale.setScalar(targetScale);
    baseMesh.scale.setScalar(Math.max(0.75, Math.min(1.25, (size.x * targetScale) * 2.8)));

    dist = 0.92;
    rotY = 0.45;
    pitch = 0.28;
    autoSpin = true;

    this.resize();
    if (!running) {
      running = true;
      tick();
    }
  };

  this.stop = function () {
    running = false;
    cancelAnimationFrame(rafId);
  };

  this.resize = function () {
    var w = container.clientWidth || 240;
    var h = container.clientHeight || 220;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
};
