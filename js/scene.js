/**
 * Geometric Mushroom Forest — Core Three.js Scene Engine
 * Eye-level camera, mouse parallax, smooth day/night color lerping,
 * air particles & breathing fireflies, mushroom lifecycle & spore bursts.
 */
window.GMF = window.GMF || {};

GMF.ForestEngine = function (canvas, callbacks) {
  var self = this;
  var cfg = GMF.GAME_CONFIG;
  callbacks = callbacks || {};

  // ---- Renderer ----
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;

  // ---- Scene & Fog ----
  var scene = new THREE.Scene();
  var initState = GMF.TIME_STATES.NOON;
  scene.fog = new THREE.FogExp2(initState.fogColor, initState.fogDensity);

  // ---- Camera (Eye-level, gentle parallax) ----
  var camera = new THREE.PerspectiveCamera(cfg.cameraFov, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.position.set(0, cfg.cameraHeight, cfg.cameraZ);
  camera.lookAt(0, cfg.cameraLookAtY, cfg.cameraLookAtZ);

  var mouseTarget = { x: 0, y: 0 };
  var mouseSmooth = { x: 0, y: 0 };
  var pointerNDC = new THREE.Vector2(-10, -10);
  var raycaster = new THREE.Raycaster();

  // ---- Sky Gradient Dome (pure shader, no textures) ----
  var skyUniforms = {
    topColor: { value: new THREE.Color(initState.skyTop) },
    bottomColor: { value: new THREE.Color(initState.skyBottom) }
  };
  var skyGeo = new THREE.SphereGeometry(95, 24, 16);
  var skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: [
      "varying vec3 vWorldPos;",
      "void main() {",
      "  vec4 wp = modelMatrix * vec4(position, 1.0);",
      "  vWorldPos = wp.xyz;",
      "  gl_Position = projectionMatrix * viewMatrix * wp;",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform vec3 topColor;",
      "uniform vec3 bottomColor;",
      "varying vec3 vWorldPos;",
      "void main() {",
      "  float h = clamp((normalize(vWorldPos).y + 0.05) * 1.45, 0.0, 1.0);",
      "  vec3 col = mix(bottomColor, topColor, pow(h, 0.85));",
      "  gl_FragColor = vec4(col, 1.0);",
      "}"
    ].join("\n"),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false
  });
  var skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  // ---- Subtle Night Stars ----
  var starCount = 140;
  var starGeo = new THREE.BufferGeometry();
  var starPos = new Float32Array(starCount * 3);
  for (var s = 0; s < starCount; s++) {
    var theta = Math.random() * Math.PI * 2;
    var phi = Math.random() * Math.PI * 0.42 + 0.06;
    var r = 82;
    starPos[s * 3] = Math.cos(theta) * Math.sin(phi) * r;
    starPos[s * 3 + 1] = Math.cos(phi) * r;
    starPos[s * 3 + 2] = -Math.abs(Math.sin(theta) * Math.sin(phi) * r) * 0.85 + 10;
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  var starMat = new THREE.PointsMaterial({
    color: 0xeef4ff,
    size: 0.42,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    fog: false
  });
  var starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // ---- Lighting ----
  var hemiLight = new THREE.HemisphereLight(initState.hemiSky, initState.hemiGround, initState.hemiIntensity || 0.72);
  scene.add(hemiLight);

  var sunLight = new THREE.DirectionalLight(initState.lightColor, initState.lightIntensity);
  sunLight.position.set(initState.lightPos.x, initState.lightPos.y, initState.lightPos.z);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 48;
  var d = 14;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  // ---- Air Particles / Fireflies (Pool of 80 soft geometric glowing specks) ----
  var MAX_PARTICLES = 80;
  var particleGroup = new THREE.Group();
  var particles = [];
  var pGeo = new THREE.OctahedronGeometry(0.036, 0);
  var pBaseColor = new THREE.Color(initState.particleColor);

  for (var pi = 0; pi < MAX_PARTICLES; pi++) {
    var pMat = new THREE.MeshBasicMaterial({
      color: pBaseColor.clone(),
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    var pMesh = new THREE.Mesh(pGeo, pMat);
    var pData = {
      mesh: pMesh,
      mat: pMat,
      baseX: (Math.random() - 0.5) * 18,
      baseY: 0.25 + Math.random() * 4.2,
      baseZ: -6.5 + Math.random() * 13.5,
      phase: Math.random() * Math.PI * 2,
      speed: 0.35 + Math.random() * 0.65,
      driftAmp: 0.18 + Math.random() * 0.38,
      pulseSpeed: 1.0 + Math.random() * 1.4
    };
    pMesh.position.set(pData.baseX, pData.baseY, pData.baseZ);
    particleGroup.add(pMesh);
    particles.push(pData);
  }
  scene.add(particleGroup);

  // ---- Ephemeral FX (Spores & Respawn Soil Chips) ----
  var fxChips = [];
  var chipGeo = new THREE.OctahedronGeometry(0.026, 0);
  var soilGeo = new THREE.BoxGeometry(0.032, 0.028, 0.032);

  function spawnSpores(worldPos, hexColor) {
    var count = 5 + Math.floor(Math.random() * 4); // 5 ~ 8 spore chips
    for (var i = 0; i < count; i++) {
      var mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(hexColor),
        transparent: true,
        opacity: 0.92
      });
      var mesh = new THREE.Mesh(chipGeo, mat);
      mesh.position.copy(worldPos);
      mesh.position.y += 0.18;
      var ang = Math.random() * Math.PI * 2;
      var spd = 0.45 + Math.random() * 0.65;
      scene.add(mesh);
      fxChips.push({
        mesh: mesh,
        mat: mat,
        vel: new THREE.Vector3(Math.cos(ang) * spd, 0.55 + Math.random() * 0.75, Math.sin(ang) * spd),
        age: 0,
        life: 0.65 + Math.random() * 0.45,
        gravity: 0.65
      });
    }
  }

  function spawnSoilChips(worldPos) {
    var count = 1 + (Math.random() > 0.45 ? 1 : 0); // 1 ~ 2 tiny soil chips
    for (var i = 0; i < count; i++) {
      var mat = new THREE.MeshStandardMaterial({
        color: 0x6f6255,
        roughness: 0.95,
        flatShading: true,
        transparent: true,
        opacity: 0.9
      });
      var mesh = new THREE.Mesh(soilGeo, mat);
      mesh.position.copy(worldPos);
      mesh.position.y += 0.03;
      var ang = Math.random() * Math.PI * 2;
      scene.add(mesh);
      fxChips.push({
        mesh: mesh,
        mat: mat,
        vel: new THREE.Vector3(Math.cos(ang) * 0.25, 0.55 + Math.random() * 0.25, Math.sin(ang) * 0.25),
        age: 0,
        life: 0.5 + Math.random() * 0.25,
        gravity: 2.2
      });
    }
  }

  // ---- Time Blend State ----
  function cloneTimeParams(s) {
    return {
      skyTop: new THREE.Color(s.skyTop),
      skyBottom: new THREE.Color(s.skyBottom),
      fogColor: new THREE.Color(s.fogColor),
      fogDensity: s.fogDensity,
      farHill: new THREE.Color(s.farHill),
      canopyLight: new THREE.Color(s.canopyLight),
      canopyDark: new THREE.Color(s.canopyDark),
      trunk: new THREE.Color(s.trunk),
      rock: new THREE.Color(s.rock),
      grass: new THREE.Color(s.grass),
      lightColor: new THREE.Color(s.lightColor),
      lightIntensity: s.lightIntensity,
      lightPos: new THREE.Vector3(s.lightPos.x, s.lightPos.y, s.lightPos.z),
      hemiSky: new THREE.Color(s.hemiSky),
      hemiGround: new THREE.Color(s.hemiGround),
      hemiIntensity: s.hemiIntensity !== undefined ? s.hemiIntensity : 0.72,
      particleColor: new THREE.Color(s.particleColor),
      particleCount: s.particleCount,
      fireflyStrength: s.fireflyMode ? 1.0 : 0.0,
      streamColor: new THREE.Color(s.streamColor || 0x8ab6bc),
      starOpacity: s.starOpacity || 0.0
    };
  }

  var curTime = cloneTimeParams(initState);
  var blendFrom = cloneTimeParams(initState);
  var blendTo = cloneTimeParams(initState);
  var blendProgress = 1.0;
  var blendDuration = 1.0;
  var lastGroundHex = "";
  var currentLocationId = 1;
  var currentLocData = GMF.getLocationById(1);
  var activeLocation = null;

  // ---- Mushroom Slot Instances ----
  var mushroomGroup = new THREE.Group();
  scene.add(mushroomGroup);
  var activeMushrooms = {}; // { [slotIdx]: entry }
  var hitboxes = [];
  var hoveredSlotIdx = null;
  var hitGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.44, 8);
  var hitMat = new THREE.MeshBasicMaterial({ visible: false });

  function rebuildHitboxes() {
    hitboxes = [];
    Object.keys(activeMushrooms).forEach(function (key) {
      var entry = activeMushrooms[key];
      if (entry && entry.state === "idle" && entry.hitbox) {
        hitboxes.push(entry.hitbox);
      }
    });
  }

  function applyGroundColors() {
    if (!activeLocation) return;
    var mats = activeLocation.materials;
    var hex = curTime.grass.getHexString();
    if (hex === lastGroundHex) return;
    lastGroundHex = hex;

    var colAttr = mats.groundMesh.geometry.attributes.color;
    var factors = mats.groundShadeFactors;
    var arr = colAttr.array;
    var r = curTime.grass.r, g = curTime.grass.g, b = curTime.grass.b;
    for (var t = 0; t < factors.length; t++) {
      var f = factors[t];
      var cr = r * f, cg = g * f, cb = b * f;
      for (var k = 0; k < 3; k++) {
        var idx = (t * 3 + k) * 3;
        arr[idx] = cr;
        arr[idx + 1] = cg;
        arr[idx + 2] = cb;
      }
    }
    colAttr.needsUpdate = true;
  }

  function applyTimeToScene() {
    skyUniforms.topColor.value.copy(curTime.skyTop);
    skyUniforms.bottomColor.value.copy(curTime.skyBottom);
    scene.fog.color.copy(curTime.fogColor);
    scene.fog.density = curTime.fogDensity * (currentLocData ? currentLocData.fogMultiplier : 1.0);

    sunLight.color.copy(curTime.lightColor);
    sunLight.intensity = curTime.lightIntensity;
    sunLight.position.copy(curTime.lightPos);

    hemiLight.color.copy(curTime.hemiSky);
    hemiLight.groundColor.copy(curTime.hemiGround);
    hemiLight.intensity = curTime.hemiIntensity;
    starMat.opacity = curTime.starOpacity;

    if (activeLocation) {
      var mats = activeLocation.materials;
      mats.canopyLight.color.copy(curTime.canopyLight);
      mats.canopyDark.color.copy(curTime.canopyDark);
      mats.trunk.color.copy(curTime.trunk);
      mats.rock.color.copy(curTime.rock);
      mats.farHill.color.copy(curTime.farHill);
      mats.grassAccent.color.copy(curTime.grass).offsetHSL(0.01, 0.08, -0.07);
      mats.stream.color.copy(curTime.streamColor);
      applyGroundColors();
    }

    // Update emissive glow intensity gently (brighter in night/dusk, serene in dawn)
    var nightBoost = 0.45 + curTime.fireflyStrength * 0.72;
    Object.keys(activeMushrooms).forEach(function (k) {
      var e = activeMushrooms[k];
      if (!e || !e.model) return;
      var u = e.model.userData;
      if (u.emissiveMaterials.length > 0) {
        u.emissiveMaterials.forEach(function (item) {
          item.mat.emissiveIntensity = item.base * nightBoost;
        });
      }
      if (u.pointLight) {
        u.pointLight.intensity = (0.30 + curTime.fireflyStrength * 0.88) * e.opacity;
      }
    });
  }

  // ---- Public API ----

  this.loadLocation = function (locId) {
    currentLocationId = locId;
    currentLocData = GMF.getLocationById(locId);
    lastGroundHex = "";

    // Dispose old location group
    if (activeLocation) {
      scene.remove(activeLocation.root);
      activeLocation.root.traverse(function (obj) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(function (m) { m.dispose(); });
          else obj.material.dispose();
        }
      });
    }

    // Clear active mushrooms
    this.clearMushrooms();

    // Build new location with current blended colors
    var tempState = {
      canopyLight: curTime.canopyLight.getHex(),
      canopyDark: curTime.canopyDark.getHex(),
      trunk: curTime.trunk.getHex(),
      rock: curTime.rock.getHex(),
      grass: curTime.grass.getHex(),
      farHill: curTime.farHill.getHex(),
      streamColor: curTime.streamColor.getHex()
    };
    activeLocation = GMF.buildLocationScene(locId, tempState);
    scene.add(activeLocation.root);
    applyTimeToScene();
    return activeLocation.anchors;
  };

  this.clearMushrooms = function () {
    Object.keys(activeMushrooms).forEach(function (k) {
      var e = activeMushrooms[k];
      if (e && e.wrapper) mushroomGroup.remove(e.wrapper);
    });
    activeMushrooms = {};
    hoveredSlotIdx = null;
    hitboxes = [];
    if (callbacks.onHoverChange) callbacks.onHoverChange(null);
  };

  this.spawnMushroom = function (slotIdx, mushroomData, opts) {
    opts = opts || {};
    if (!activeLocation || !activeLocation.anchors[slotIdx]) return;
    if (activeMushrooms[slotIdx]) {
      mushroomGroup.remove(activeMushrooms[slotIdx].wrapper);
    }

    var anchor = activeLocation.anchors[slotIdx];
    var wrapper = new THREE.Group();
    wrapper.position.set(anchor.x, anchor.y, anchor.z);

    var scale = (opts.scale || 1.0) * cfg.mushroomBaseScale;
    var yaw = opts.yaw !== undefined ? opts.yaw : Math.random() * Math.PI * 2;

    var model = GMF.createMushroomModel(mushroomData, { addLight: true, contactShadow: true });
    model.rotation.y = yaw;
    wrapper.add(model);

    // Invisible generous hitbox for effortless picking of delicate small mushrooms
    var hitbox = new THREE.Mesh(hitGeo, hitMat);
    hitbox.position.y = 0.22;
    hitbox.userData.slotIdx = slotIdx;
    wrapper.add(hitbox);

    var animateRise = Boolean(opts.animateRise);
    var entry = {
      slotIdx: slotIdx,
      data: mushroomData,
      wrapper: wrapper,
      model: model,
      hitbox: hitbox,
      baseScale: scale,
      currentScale: animateRise ? 0.01 : scale,
      baseY: 0,
      hoverMix: 0,
      opacity: animateRise ? 0.1 : 1.0,
      state: animateRise ? "rising" : "idle",
      stateAge: 0
    };

    if (animateRise) {
      model.scale.setScalar(0.01);
      spawnSoilChips(wrapper.position);
    } else {
      model.scale.setScalar(scale);
    }

    mushroomGroup.add(wrapper);
    activeMushrooms[slotIdx] = entry;
    rebuildHitboxes();
    applyTimeToScene();
  };

  this.startTimeExit = function (slotIdx) {
    var entry = activeMushrooms[slotIdx];
    if (!entry || entry.state !== "idle") return;
    entry.state = "exiting";
    entry.stateAge = 0;
    if (hoveredSlotIdx === slotIdx) {
      hoveredSlotIdx = null;
      canvas.style.cursor = "default";
      if (callbacks.onHoverChange) callbacks.onHoverChange(null);
    }
    rebuildHitboxes();
  };

  this.getActiveSlotIndices = function () {
    return Object.keys(activeMushrooms).map(Number).filter(function (idx) {
      var e = activeMushrooms[idx];
      return e && (e.state === "idle" || e.state === "rising");
    });
  };

  this.getActiveMushroomData = function (slotIdx) {
    var e = activeMushrooms[slotIdx];
    return e ? e.data : null;
  };

  this.setTargetTimeState = function (stateKey, durationSec) {
    var target = GMF.TIME_STATES[stateKey];
    if (!target) return;
    blendFrom = {
      skyTop: curTime.skyTop.clone(),
      skyBottom: curTime.skyBottom.clone(),
      fogColor: curTime.fogColor.clone(),
      fogDensity: curTime.fogDensity,
      farHill: curTime.farHill.clone(),
      canopyLight: curTime.canopyLight.clone(),
      canopyDark: curTime.canopyDark.clone(),
      trunk: curTime.trunk.clone(),
      rock: curTime.rock.clone(),
      grass: curTime.grass.clone(),
      lightColor: curTime.lightColor.clone(),
      lightIntensity: curTime.lightIntensity,
      lightPos: curTime.lightPos.clone(),
      hemiSky: curTime.hemiSky.clone(),
      hemiGround: curTime.hemiGround.clone(),
      hemiIntensity: curTime.hemiIntensity,
      particleColor: curTime.particleColor.clone(),
      particleCount: curTime.particleCount,
      fireflyStrength: curTime.fireflyStrength,
      streamColor: curTime.streamColor.clone(),
      starOpacity: curTime.starOpacity
    };
    blendTo = cloneTimeParams(target);
    blendProgress = 0.0;
    blendDuration = Math.max(0.05, durationSec || 1.0);
  };

  this.snapTimeState = function (stateKey) {
    var target = GMF.TIME_STATES[stateKey];
    if (!target) return;
    curTime = cloneTimeParams(target);
    blendFrom = cloneTimeParams(target);
    blendTo = cloneTimeParams(target);
    blendProgress = 1.0;
    lastGroundHex = "";
    applyTimeToScene();
  };

  // ---- Input Handlers ----
  var interactionEnabled = true;
  this.setInteractionEnabled = function (enabled) {
    interactionEnabled = enabled;
    if (!enabled && hoveredSlotIdx !== null) {
      hoveredSlotIdx = null;
      canvas.style.cursor = "default";
      if (callbacks.onHoverChange) callbacks.onHoverChange(null);
    }
  };

  function onPointerMove(ev) {
    var nx = (ev.clientX / window.innerWidth) * 2 - 1;
    var ny = (ev.clientY / window.innerHeight) * 2 - 1;
    mouseTarget.x = nx;
    mouseTarget.y = ny;
    pointerNDC.x = nx;
    pointerNDC.y = -ny;
  }

  function onPointerDown(ev) {
    if (!interactionEnabled || ev.button !== 0) return;
    pointerNDC.x = (ev.clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -((ev.clientY / window.innerHeight) * 2 - 1);
    raycaster.setFromCamera(pointerNDC, camera);
    var hits = raycaster.intersectObjects(hitboxes, false);
    if (hits.length > 0) {
      var slotIdx = hits[0].object.userData.slotIdx;
      var entry = activeMushrooms[slotIdx];
      if (entry && entry.state === "idle") {
        entry.state = "picking";
        entry.stateAge = 0;
        entry.pickedSpores = false;
        hoveredSlotIdx = null;
        canvas.style.cursor = "default";
        rebuildHitboxes();
        if (callbacks.onHoverChange) callbacks.onHoverChange(null);
        if (callbacks.onPickMushroom) callbacks.onPickMushroom(slotIdx, entry.data);
      }
    }
  }

  function onResize() {
    var w = window.innerWidth;
    var h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("resize", onResize);

  // ---- Main Update & Render ----
  var elapsed = 0;
  var tmpProj = new THREE.Vector3();

  this.update = function (dt) {
    elapsed += dt;

    // 1. Time state smooth interpolation
    if (blendProgress < 1.0) {
      blendProgress = Math.min(1.0, blendProgress + dt / blendDuration);
      var k = blendProgress * blendProgress * (3 - 2 * blendProgress); // smoothstep
      curTime.skyTop.lerpColors(blendFrom.skyTop, blendTo.skyTop, k);
      curTime.skyBottom.lerpColors(blendFrom.skyBottom, blendTo.skyBottom, k);
      curTime.fogColor.lerpColors(blendFrom.fogColor, blendTo.fogColor, k);
      curTime.fogDensity = THREE.MathUtils.lerp(blendFrom.fogDensity, blendTo.fogDensity, k);
      curTime.farHill.lerpColors(blendFrom.farHill, blendTo.farHill, k);
      curTime.canopyLight.lerpColors(blendFrom.canopyLight, blendTo.canopyLight, k);
      curTime.canopyDark.lerpColors(blendFrom.canopyDark, blendTo.canopyDark, k);
      curTime.trunk.lerpColors(blendFrom.trunk, blendTo.trunk, k);
      curTime.rock.lerpColors(blendFrom.rock, blendTo.rock, k);
      curTime.grass.lerpColors(blendFrom.grass, blendTo.grass, k);
      curTime.lightColor.lerpColors(blendFrom.lightColor, blendTo.lightColor, k);
      curTime.lightIntensity = THREE.MathUtils.lerp(blendFrom.lightIntensity, blendTo.lightIntensity, k);
      curTime.lightPos.lerpVectors(blendFrom.lightPos, blendTo.lightPos, k);
      curTime.hemiSky.lerpColors(blendFrom.hemiSky, blendTo.hemiSky, k);
      curTime.hemiGround.lerpColors(blendFrom.hemiGround, blendTo.hemiGround, k);
      curTime.hemiIntensity = THREE.MathUtils.lerp(blendFrom.hemiIntensity, blendTo.hemiIntensity, k);
      curTime.particleColor.lerpColors(blendFrom.particleColor, blendTo.particleColor, k);
      curTime.particleCount = THREE.MathUtils.lerp(blendFrom.particleCount, blendTo.particleCount, k);
      curTime.fireflyStrength = THREE.MathUtils.lerp(blendFrom.fireflyStrength, blendTo.fireflyStrength, k);
      curTime.streamColor.lerpColors(blendFrom.streamColor, blendTo.streamColor, k);
      curTime.starOpacity = THREE.MathUtils.lerp(blendFrom.starOpacity, blendTo.starOpacity, k);
      applyTimeToScene();
    }

    // 2. Smooth eye-level mouse parallax
    mouseSmooth.x = THREE.MathUtils.lerp(mouseSmooth.x, mouseTarget.x, cfg.parallaxSmoothing);
    mouseSmooth.y = THREE.MathUtils.lerp(mouseSmooth.y, mouseTarget.y, cfg.parallaxSmoothing);
    camera.position.x = mouseSmooth.x * cfg.parallaxX;
    camera.position.y = cfg.cameraHeight - mouseSmooth.y * cfg.parallaxY * 0.55;
    var locLookOffset = currentLocData ? (currentLocData.cameraLookAtOffsetY || 0) : 0;
    camera.lookAt(
      mouseSmooth.x * cfg.parallaxX * 0.35,
      cfg.cameraLookAtY + locLookOffset - mouseSmooth.y * cfg.parallaxY * 0.35,
      cfg.cameraLookAtZ
    );

    // 3. Ambient gentle sway (<= 1.6 degrees)
    if (activeLocation) {
      var maxRad = cfg.swayMaxAngleRad;
      activeLocation.swayCanopies.forEach(function (c) {
        var s = Math.sin(elapsed * cfg.swaySpeed * c.speed + c.phase);
        c.obj.rotation.z = s * maxRad * c.amp * 0.72;
        c.obj.rotation.x = Math.cos(elapsed * cfg.swaySpeed * c.speed * 0.8 + c.phase) * maxRad * c.amp * 0.38;
      });
      activeLocation.swayGrass.forEach(function (g) {
        g.obj.rotation.z = Math.sin(elapsed * cfg.swaySpeed * 1.45 * g.speed + g.phase) * maxRad * 0.92;
      });
    }

    // 4. Air particles & breathing fireflies
    var targetCount = Math.round(curTime.particleCount);
    var isFirefly = curTime.fireflyStrength;
    for (var pi = 0; pi < MAX_PARTICLES; pi++) {
      var p = particles[pi];
      if (pi >= targetCount) {
        p.mesh.visible = false;
        continue;
      }
      p.mesh.visible = true;
      p.mat.color.copy(curTime.particleColor);
      p.mesh.position.x = p.baseX + Math.sin(elapsed * p.speed + p.phase) * p.driftAmp;
      p.mesh.position.y = p.baseY + Math.cos(elapsed * p.speed * 0.72 + p.phase * 1.3) * (p.driftAmp * 0.75);
      p.mesh.position.z = p.baseZ + Math.sin(elapsed * p.speed * 0.45 + p.phase * 0.6) * p.driftAmp * 0.5;

      if (isFirefly > 0.1) {
        var pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * p.pulseSpeed + p.phase * 2.1), 1.6);
        var dayOpacity = 0.42;
        p.mat.opacity = THREE.MathUtils.lerp(dayOpacity, 0.95 * pulse, isFirefly);
        var sScale = THREE.MathUtils.lerp(0.65, 0.78 + 0.58 * pulse, isFirefly);
        p.mesh.scale.setScalar(sScale);
      } else {
        p.mat.opacity = 0.34 + 0.22 * (0.5 + 0.5 * Math.sin(elapsed * 0.9 + p.phase));
        p.mesh.scale.setScalar(0.62);
      }
    }

    // 5. Raycast hover detection
    if (interactionEnabled && hitboxes.length > 0) {
      raycaster.setFromCamera(pointerNDC, camera);
      var hits = raycaster.intersectObjects(hitboxes, false);
      var newHover = hits.length > 0 ? hits[0].object.userData.slotIdx : null;
      if (newHover !== hoveredSlotIdx) {
        hoveredSlotIdx = newHover;
        canvas.style.cursor = newHover !== null ? "pointer" : "default";
      }
    }

    // 6. Update mushroom animations & subtle hover feedback
    var toDelete = [];
    Object.keys(activeMushrooms).forEach(function (k) {
      var e = activeMushrooms[k];
      if (!e) return;
      var u = e.model.userData;

      if (e.state === "rising") {
        e.stateAge += dt;
        var rt = Math.min(1.0, e.stateAge / cfg.respawnRiseDuration);
        var ease = 1 - Math.pow(1 - rt, 3); // ease-out cubic
        e.currentScale = e.baseScale * (0.01 + 0.99 * ease);
        e.model.scale.set(e.currentScale, e.currentScale * (0.65 + 0.35 * ease), e.currentScale);
        e.model.position.y = -(1 - ease) * 0.09;
        e.opacity = ease;
        if (rt >= 1.0) {
          e.state = "idle";
          e.model.position.y = 0;
          e.model.scale.setScalar(e.baseScale);
          rebuildHitboxes();
        }
      } else if (e.state === "idle") {
        var targetHover = hoveredSlotIdx === e.slotIdx ? 1.0 : 0.0;
        e.hoverMix = THREE.MathUtils.lerp(e.hoverMix, targetHover, Math.min(1.0, dt * 10));
        var hs = e.baseScale * (1.0 + (cfg.hoverScale - 1.0) * e.hoverMix);
        e.model.scale.setScalar(hs);
        e.model.position.y = cfg.hoverFloatY * e.hoverMix;
        if (u.contactShadow) {
          u.contactShadow.material.opacity = 0.24 * (1.0 - e.hoverMix * 0.42);
        }
      } else if (e.state === "picking") {
        e.stateAge += dt;
        var squashT = cfg.pickSquashDuration;
        var fadeT = cfg.pickFadeDuration;
        if (e.stateAge <= squashT) {
          var p1 = e.stateAge / squashT;
          var sqY = 1.0 - p1 * 0.26;
          var sqXZ = 1.0 + p1 * 0.14;
          e.model.scale.set(e.baseScale * sqXZ, e.baseScale * sqY, e.baseScale * sqXZ);
        } else {
          if (!e.pickedSpores) {
            e.pickedSpores = true;
            spawnSpores(e.wrapper.position, u.baseColor);
          }
          var p2 = Math.min(1.0, (e.stateAge - squashT) / fadeT);
          var shrink = 1.0 - p2 * p2;
          e.model.scale.setScalar(Math.max(0.001, e.baseScale * shrink));
          e.model.rotation.y += dt * 4.2;
          e.opacity = 1.0 - p2;
          u.allMaterials.forEach(function (m) {
            m.transparent = true;
            m.opacity = e.opacity;
          });
          if (u.contactShadow) u.contactShadow.material.opacity = 0.24 * e.opacity;
          if (u.pointLight) u.pointLight.intensity = (0.30 + curTime.fireflyStrength * 0.88) * e.opacity;
          if (p2 >= 1.0) toDelete.push(k);
        }
      } else if (e.state === "exiting") {
        e.stateAge += dt;
        var et = Math.min(1.0, e.stateAge / cfg.timeoutShrinkDuration);
        var easeIn = et * et;
        var sc = Math.max(0.001, e.baseScale * (1.0 - easeIn));
        e.model.scale.set(sc, sc, sc);
        e.model.position.y = -easeIn * 0.08;
        e.opacity = 1.0 - easeIn;
        u.allMaterials.forEach(function (m) {
          m.transparent = true;
          m.opacity = e.opacity;
        });
        if (u.contactShadow) u.contactShadow.material.opacity = 0.24 * e.opacity;
        if (u.pointLight) u.pointLight.intensity = (0.30 + curTime.fireflyStrength * 0.88) * e.opacity;
        if (et >= 1.0) toDelete.push(k);
      }
    });

    toDelete.forEach(function (k) {
      var e = activeMushrooms[k];
      if (e) mushroomGroup.remove(e.wrapper);
      delete activeMushrooms[k];
    });

    // 7. Report hover label screen projection (UI decides whether to show name!)
    if (callbacks.onHoverChange) {
      if (hoveredSlotIdx !== null && activeMushrooms[hoveredSlotIdx]) {
        var he = activeMushrooms[hoveredSlotIdx];
        tmpProj.copy(he.wrapper.position);
        tmpProj.y += he.model.userData.height * he.baseScale + 0.22;
        tmpProj.project(camera);
        callbacks.onHoverChange({
          mushroom: he.data,
          x: (tmpProj.x * 0.5 + 0.5) * window.innerWidth,
          y: (-tmpProj.y * 0.5 + 0.5) * window.innerHeight
        });
      } else {
        callbacks.onHoverChange(null);
      }
    }

    // 8. Update spores & soil chips
    for (var fi = fxChips.length - 1; fi >= 0; fi--) {
      var c = fxChips[fi];
      c.age += dt;
      if (c.age >= c.life) {
        scene.remove(c.mesh);
        c.mat.dispose();
        fxChips.splice(fi, 1);
        continue;
      }
      c.vel.y -= c.gravity * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += dt * 3.5;
      c.mesh.rotation.z += dt * 2.8;
      var fade = 1.0 - c.age / c.life;
      c.mat.opacity = fade * 0.9;
      c.mesh.scale.setScalar(0.5 + fade * 0.65);
    }

    // Subtle night star slow drift
    starField.rotation.y += dt * 0.004;

    renderer.render(scene, camera);
  };

  this.dispose = function () {
    window.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("resize", onResize);
  };
};
