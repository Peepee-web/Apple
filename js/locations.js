/**
 * Geometric Mushroom Forest — Procedural Terrain, Vegetation & 6 Location Layouts
 * Every mushroom spawn anchor is placed beside rocks/roots/stumps/grass on the flanks,
 * strictly leaving the central clearing open.
 */
window.GMF = window.GMF || {};

(function () {
  // Deterministic seeded PRNG so every location keeps a curated, balanced composition
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Terrain elevation function shared between terrain mesh and prop/mushroom placement
  function getHeight(locId, x, z) {
    var n = Math.sin(x * 0.22 + locId) * Math.cos(z * 0.19 - locId * 0.7) * 0.12;
    var sideRise = Math.max(0, Math.abs(x) - 5.5) * 0.085;
    var backSlope = z < -5 ? (-z - 5) * 0.075 : 0;

    if (locId === 1) {
      // 向陽松坡: gentle sunny slope rising softly toward back & sides
      return n * 0.8 + sideRise * 0.9 + backSlope * 1.15;
    }
    if (locId === 2) {
      // 靜謐白樺林: light, calm rolling flat meadow
      return n * 0.7 + sideRise * 0.5 + backSlope * 0.65;
    }
    if (locId === 3) {
      // 溪畔石灘: subtle shallow stream channel winding left-back to right-mid
      var streamCenterX = Math.sin(z * 0.22 + 0.8) * 1.65 - 0.15;
      var distToStream = Math.abs(x - streamCenterX);
      var channel = distToStream < 1.9 ? -Math.cos((distToStream / 1.9) * Math.PI * 0.5) * 0.22 : 0;
      // Keep foreground center gentle so path remains clear
      if (z > 4.2 && Math.abs(x) < 1.2) channel *= 0.35;
      return channel + n * 0.45 + sideRise * 0.65 + backSlope * 0.55;
    }
    if (locId === 4) {
      // 巨木樹蔭坡: cozy enclosing side banks + terraced moss mounds
      var bank = Math.max(0, Math.abs(x) - 4.0) * 0.14;
      return n * 0.9 + bank + backSlope * 0.95;
    }
    if (locId === 5) {
      // 薄霧蕨谷: shallow valley sloping up left & right
      var valley = Math.pow(Math.max(0, Math.abs(x) - 2.6) * 0.22, 1.45);
      return Math.min(2.8, valley) + n * 0.7 + backSlope * 0.55;
    }
    if (locId === 6) {
      // 高台星岩: elevated open plateau with soft drop-off far ahead for widest sky
      var edgeDrop = z < -10 ? -(-z - 10) * 0.08 : 0;
      var mound = Math.sin(x * 0.15) * 0.09;
      return Math.max(-0.9, mound + n * 0.35 + edgeDrop + Math.max(0, Math.abs(x) - 9.0) * 0.07);
    }
    return n + sideRise;
  }

  GMF.getTerrainHeight = getHeight;

  // Curated safe spawn anchors (9 per location, all off-center beside rocks/roots/grass)
  var SPAWN_ANCHORS = {
    1: [
      { x: -1.95, z: 5.55, hint: "rock" },
      { x: -3.25, z: 4.55, hint: "root" },
      { x: -2.45, z: 2.30, hint: "rock" },
      { x: -3.25, z: 1.15, hint: "root" },
      { x: 1.85,  z: 5.45, hint: "rock" },
      { x: 3.10,  z: 4.40, hint: "grass" },
      { x: 2.65,  z: 2.05, hint: "rock" },
      { x: 3.30,  z: 1.05, hint: "root" },
      { x: -3.65, z: -0.95, hint: "rock" }
    ],
    2: [
      { x: -1.85, z: 5.50, hint: "rock" },
      { x: -3.15, z: 4.35, hint: "root" },
      { x: -2.35, z: 2.15, hint: "log" },
      { x: -3.20, z: 1.18, hint: "root" },
      { x: 1.90,  z: 5.35, hint: "grass" },
      { x: 3.20,  z: 4.25, hint: "rock" },
      { x: 2.55,  z: 1.95, hint: "log" },
      { x: 3.25,  z: 1.02, hint: "root" },
      { x: 3.35,  z: -1.05, hint: "grass" }
    ],
    3: [
      { x: -2.15, z: 5.55, hint: "pebble" },
      { x: -3.35, z: 4.25, hint: "rock" },
      { x: -2.75, z: 2.25, hint: "pebble" },
      { x: -3.22, z: 1.15, hint: "root" },
      { x: 2.05,  z: 5.50, hint: "pebble" },
      { x: 3.35,  z: 4.20, hint: "rock" },
      { x: 2.85,  z: 2.15, hint: "pebble" },
      { x: 3.30,  z: 1.05, hint: "root" },
      { x: -3.55, z: -0.85, hint: "rock" }
    ],
    4: [
      { x: -1.95, z: 5.45, hint: "rock" },
      { x: -3.20, z: 4.20, hint: "stump" },
      { x: -2.55, z: 2.05, hint: "moss" },
      { x: -3.18, z: 1.15, hint: "root" },
      { x: 1.90,  z: 5.40, hint: "rock" },
      { x: 3.15,  z: 4.30, hint: "moss" },
      { x: 2.55,  z: 2.10, hint: "stump" },
      { x: 3.28,  z: 1.02, hint: "root" },
      { x: -3.45, z: -1.15, hint: "moss" }
    ],
    5: [
      { x: -1.95, z: 5.50, hint: "fern" },
      { x: -3.25, z: 4.35, hint: "rock" },
      { x: -2.50, z: 2.15, hint: "fern" },
      { x: -3.22, z: 1.15, hint: "rock" },
      { x: 1.95,  z: 5.40, hint: "fern" },
      { x: 3.25,  z: 4.25, hint: "rock" },
      { x: 2.60,  z: 2.05, hint: "fern" },
      { x: 3.28,  z: 1.05, hint: "root" },
      { x: 3.30,  z: -1.00, hint: "fern" }
    ],
    6: [
      { x: -1.85, z: 5.50, hint: "slab" },
      { x: -3.20, z: 4.30, hint: "rock" },
      { x: -2.75, z: 2.05, hint: "slab" },
      { x: -4.35, z: 0.50, hint: "rock" },
      { x: 1.90,  z: 5.45, hint: "slab" },
      { x: 3.20,  z: 4.35, hint: "rock" },
      { x: 2.75,  z: 2.10, hint: "slab" },
      { x: 4.35,  z: 0.45, hint: "rock" },
      { x: -3.85, z: -1.35, hint: "slab" }
    ]
  };

  GMF.getSpawnAnchors = function (locId) {
    return (SPAWN_ANCHORS[locId] || SPAWN_ANCHORS[1]).map(function (a) {
      return {
        x: a.x,
        z: a.z,
        y: getHeight(locId, a.x, a.z),
        hint: a.hint
      };
    });
  };

  // ---- Geometry Builders ----

  function createJitteredRock(radius, scaleX, scaleY, scaleZ, rng, mat) {
    var geo = new THREE.IcosahedronGeometry(radius, 1);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var px = pos.getX(i);
      var py = pos.getY(i);
      var pz = pos.getZ(i);
      var n = 0.86 + (Math.sin(px * 7.1 + py * 5.3 + pz * 6.7) * 0.5 + 0.5) * 0.24;
      pos.setXYZ(i, px * n * scaleX, py * n * scaleY, pz * n * scaleZ);
    }
    // Flatten underside slightly so rocks seat cleanly
    for (var j = 0; j < pos.count; j++) {
      if (pos.getY(j) < -radius * scaleY * 0.35) {
        pos.setY(j, -radius * scaleY * 0.35);
      }
    }
    geo.computeVertexNormals();
    var mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.rotation.y = rng() * Math.PI * 2;
    return mesh;
  }

  function createGrassTuft(rng, mat, scale) {
    var g = new THREE.Group();
    scale = scale || 1.0;
    var count = 5 + Math.floor(rng() * 3);
    for (var i = 0; i < count; i++) {
      var h = (0.28 + rng() * 0.22) * scale;
      var w = 0.045 * scale;
      var geo = new THREE.ConeGeometry(w, h, 4);
      geo.translate(0, h * 0.5, 0);
      var blade = new THREE.Mesh(geo, mat);
      var ang = (i / count) * Math.PI * 2 + rng() * 0.4;
      blade.position.set(Math.cos(ang) * 0.05 * scale, 0, Math.sin(ang) * 0.05 * scale);
      blade.rotation.z = Math.cos(ang) * (0.24 + rng() * 0.22);
      blade.rotation.x = Math.sin(ang) * (0.24 + rng() * 0.22);
      blade.castShadow = true;
      blade.receiveShadow = true;
      g.add(blade);
    }
    return g;
  }

  function createFernCluster(rng, mat, scale) {
    var g = new THREE.Group();
    scale = scale || 1.0;
    var fronds = 5 + Math.floor(rng() * 2);
    for (var i = 0; i < fronds; i++) {
      var frondG = new THREE.Group();
      var ang = (i / fronds) * Math.PI * 2 + rng() * 0.25;
      var len = (0.58 + rng() * 0.28) * scale;
      var leafGeo = new THREE.ConeGeometry(0.19 * scale, len, 3);
      leafGeo.scale(1.0, 1.0, 0.28);
      leafGeo.translate(0, len * 0.5, 0);
      var leaf = new THREE.Mesh(leafGeo, mat);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      frondG.add(leaf);

      // Subtle side notch leaflets
      var subGeo = new THREE.ConeGeometry(0.14 * scale, len * 0.65, 3);
      subGeo.scale(1.0, 1.0, 0.25);
      subGeo.translate(0, len * 0.28, 0);
      var sub = new THREE.Mesh(subGeo, mat);
      sub.position.y = len * 0.16;
      sub.castShadow = true;
      frondG.add(sub);

      frondG.rotation.y = ang;
      frondG.rotation.x = 0.88 + rng() * 0.26;
      g.add(frondG);
    }
    return g;
  }

  function createBush(rng, lightMat, darkMat, scale) {
    var g = new THREE.Group();
    scale = scale || 1.0;
    var blobs = 2 + Math.floor(rng() * 2);
    for (var i = 0; i < blobs; i++) {
      var r = (0.34 + rng() * 0.20) * scale;
      var geo = new THREE.IcosahedronGeometry(r, 1);
      var mesh = new THREE.Mesh(geo, i % 2 === 0 ? lightMat : darkMat);
      mesh.scale.set(1.1, 0.82, 1.0);
      mesh.position.set(
        (i === 0 ? 0 : (rng() - 0.5) * 0.52 * scale),
        r * 0.55,
        (i === 0 ? 0 : (rng() - 0.5) * 0.42 * scale)
      );
      mesh.rotation.y = rng() * Math.PI * 2;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    return g;
  }

  function createPineTree(rng, trunkMat, canopyDarkMat, canopyLightMat, scale) {
    var root = new THREE.Group();
    scale = scale || 1.0;
    var trunkH = (2.1 + rng() * 0.8) * scale;
    var trunkGeo = new THREE.CylinderGeometry(0.11 * scale, 0.23 * scale, trunkH, 7);
    trunkGeo.translate(0, trunkH * 0.5, 0);
    var trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    root.add(trunk);

    var canopy = new THREE.Group();
    canopy.position.y = trunkH * 0.52;
    var tiers = 4 + (rng() > 0.45 ? 1 : 0);
    for (var i = 0; i < tiers; i++) {
      var t = i / (tiers - 1);
      var tierR = (1.35 * (1 - t * 0.62)) * scale;
      var tierH = (1.42 * (1 - t * 0.22)) * scale;
      var geo = new THREE.ConeGeometry(tierR, tierH, 8, 1);
      var pos = geo.attributes.position;
      // Subtle notched pine skirt flare
      for (var v = 0; v < pos.count; v++) {
        if (pos.getY(v) < 0) {
          var px = pos.getX(v);
          var pz = pos.getZ(v);
          var notch = (v % 2 === 0 ? 1.08 : 0.88);
          pos.setX(v, px * notch);
          pos.setZ(v, pz * notch);
        }
      }
      geo.computeVertexNormals();
      var mat = i % 2 === 0 ? canopyDarkMat : canopyLightMat;
      var cone = new THREE.Mesh(geo, mat);
      cone.position.y = i * 0.78 * scale + tierH * 0.36;
      cone.rotation.y = rng() * Math.PI + i * 0.4;
      cone.castShadow = true;
      cone.receiveShadow = true;
      canopy.add(cone);
    }
    root.add(canopy);
    return { root: root, canopy: canopy };
  }

  function createBroadleafTree(rng, trunkMat, canopyLightMat, canopyDarkMat, scale, isGiant) {
    var root = new THREE.Group();
    scale = scale || 1.0;
    var thick = isGiant ? 1.55 : 1.0;
    var trunkH = (2.8 + rng() * 0.9) * scale * (isGiant ? 1.15 : 1.0);

    var trunkGeo = new THREE.CylinderGeometry(0.15 * scale * thick, 0.28 * scale * thick, trunkH, 7);
    trunkGeo.translate(0, trunkH * 0.5, 0);
    var trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    root.add(trunk);

    // Subtle forked branches
    var branchCount = isGiant ? 3 : 2;
    for (var b = 0; b < branchCount; b++) {
      var ang = (b / branchCount) * Math.PI * 2 + rng() * 0.5;
      var bLen = (0.95 + rng() * 0.4) * scale * (isGiant ? 1.25 : 1.0);
      var bGeo = new THREE.CylinderGeometry(0.06 * scale * thick, 0.11 * scale * thick, bLen, 5);
      bGeo.translate(0, bLen * 0.5, 0);
      var branch = new THREE.Mesh(bGeo, trunkMat);
      branch.position.y = trunkH * (0.68 + rng() * 0.14);
      branch.rotation.z = Math.cos(ang) * 0.56;
      branch.rotation.x = Math.sin(ang) * 0.56;
      branch.castShadow = true;
      root.add(branch);
    }

    // Exposed geometric roots on giant trees
    if (isGiant) {
      for (var rt = 0; rt < 4; rt++) {
        var rAng = (rt / 4) * Math.PI * 2 + rng() * 0.35;
        var rootGeo = new THREE.ConeGeometry(0.24 * scale, 1.05 * scale, 5);
        rootGeo.translate(0, 0.3, 0);
        var rootMesh = new THREE.Mesh(rootGeo, trunkMat);
        rootMesh.position.set(Math.cos(rAng) * 0.35 * scale, 0.12 * scale, Math.sin(rAng) * 0.35 * scale);
        rootMesh.rotation.z = -Math.cos(rAng) * 1.15;
        rootMesh.rotation.x = Math.sin(rAng) * 1.15;
        rootMesh.castShadow = true;
        rootMesh.receiveShadow = true;
        root.add(rootMesh);
      }
    }

    var canopy = new THREE.Group();
    canopy.position.y = trunkH * 0.92;
    var puffs = isGiant ? 5 : 4;
    for (var p = 0; p < puffs; p++) {
      var pr = (p === 0 ? 1.22 : 0.78 + rng() * 0.42) * scale * (isGiant ? 1.38 : 1.0);
      var pGeo = new THREE.IcosahedronGeometry(pr, 1);
      var pMesh = new THREE.Mesh(pGeo, p % 2 === 0 ? canopyLightMat : canopyDarkMat);
      var pAng = (p / puffs) * Math.PI * 2 + rng() * 0.6;
      pMesh.position.set(
        p === 0 ? 0 : Math.cos(pAng) * (0.75 + rng() * 0.35) * scale * (isGiant ? 1.35 : 1.0),
        (p === 0 ? 0.55 : 0.05 + rng() * 0.75) * scale,
        p === 0 ? 0 : Math.sin(pAng) * (0.55 + rng() * 0.30) * scale * (isGiant ? 1.25 : 1.0)
      );
      pMesh.scale.set(1.0 + rng() * 0.15, 0.95 + rng() * 0.32, 0.95 + rng() * 0.18);
      pMesh.rotation.y = rng() * Math.PI * 2;
      pMesh.castShadow = true;
      pMesh.receiveShadow = true;
      canopy.add(pMesh);
    }
    root.add(canopy);
    return { root: root, canopy: canopy };
  }

  function createBirchTree(rng, birchTrunkMat, birchBandMat, canopyLightMat, canopyDarkMat, scale) {
    var root = new THREE.Group();
    scale = scale || 1.0;
    var trunkH = (3.4 + rng() * 1.1) * scale;
    var trunkGeo = new THREE.CylinderGeometry(0.08 * scale, 0.135 * scale, trunkH, 6);
    trunkGeo.translate(0, trunkH * 0.5, 0);
    var trunk = new THREE.Mesh(trunkGeo, birchTrunkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    root.add(trunk);

    // Pure-geometry horizontal birch bark accent bands
    var bands = 4 + Math.floor(rng() * 3);
    for (var i = 0; i < bands; i++) {
      var by = trunkH * (0.14 + (i / bands) * 0.62);
      var rAt = THREE.MathUtils.lerp(0.135, 0.08, by / trunkH) * scale * 1.04;
      var bandGeo = new THREE.CylinderGeometry(rAt, rAt * 1.02, 0.065 * scale, 6, 1, true, rng() * Math.PI, Math.PI * 0.8);
      var band = new THREE.Mesh(bandGeo, birchBandMat);
      band.position.y = by;
      root.add(band);
    }

    var canopy = new THREE.Group();
    canopy.position.y = trunkH * 0.78;
    for (var p = 0; p < 3; p++) {
      var pr = (p === 0 ? 0.86 : 0.62 + rng() * 0.25) * scale;
      var pGeo = new THREE.IcosahedronGeometry(pr, 1);
      var pMesh = new THREE.Mesh(pGeo, p === 0 ? canopyLightMat : canopyDarkMat);
      pMesh.scale.set(0.88, 1.32, 0.88);
      pMesh.position.set(
        p === 0 ? 0 : (p === 1 ? -0.44 : 0.42) * scale,
        (p === 0 ? 0.95 : 0.35 + rng() * 0.35) * scale,
        (rng() - 0.5) * 0.35 * scale
      );
      pMesh.castShadow = true;
      pMesh.receiveShadow = true;
      canopy.add(pMesh);
    }
    root.add(canopy);
    return { root: root, canopy: canopy };
  }

  function createFallenLog(rng, trunkMat, mossMat, len) {
    var g = new THREE.Group();
    var geo = new THREE.CylinderGeometry(0.18, 0.24, len, 7);
    geo.rotateZ(Math.PI / 2);
    var log = new THREE.Mesh(geo, trunkMat);
    log.position.y = 0.14;
    log.castShadow = true;
    log.receiveShadow = true;
    g.add(log);

    // Subtle geometric moss cap patch
    var mGeo = new THREE.BoxGeometry(len * 0.38, 0.08, 0.28);
    var moss = new THREE.Mesh(mGeo, mossMat);
    moss.position.set((rng() - 0.5) * len * 0.3, 0.28, 0);
    moss.rotation.y = 0.12;
    moss.castShadow = true;
    g.add(moss);

    return g;
  }

  function createStump(trunkMat, capMat, mossMat, scale) {
    scale = scale || 1.0;
    var g = new THREE.Group();
    var geo = new THREE.CylinderGeometry(0.42 * scale, 0.54 * scale, 0.44 * scale, 8);
    geo.translate(0, 0.22 * scale, 0);
    var stump = new THREE.Mesh(geo, trunkMat);
    stump.castShadow = true;
    stump.receiveShadow = true;
    g.add(stump);

    var topGeo = new THREE.CylinderGeometry(0.39 * scale, 0.39 * scale, 0.04 * scale, 8);
    var top = new THREE.Mesh(topGeo, capMat);
    top.position.y = 0.44 * scale;
    top.receiveShadow = true;
    g.add(top);

    var mossGeo = new THREE.CylinderGeometry(0.28 * scale, 0.36 * scale, 0.06 * scale, 6);
    var moss = new THREE.Mesh(mossGeo, mossMat);
    moss.position.set(0.18 * scale, 0.04 * scale, 0.16 * scale);
    g.add(moss);
    return g;
  }

  /**
   * Builds a complete Three.js group for a given locationId (1–6),
   * returning references for smooth day/night tinting and sway animations.
   */
  GMF.buildLocationScene = function (locId, timeState) {
    var rng = mulberry32(1000 + locId * 7919);
    var root = new THREE.Group();

    // Shared theme-tracked materials
    var mat = function (hex, opts) {
      opts = opts || {};
      return new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex),
        roughness: opts.roughness !== undefined ? opts.roughness : 0.85,
        metalness: opts.metalness !== undefined ? opts.metalness : 0.05,
        flatShading: true
      });
    };

    var canopyLightMat = mat(timeState.canopyLight);
    var canopyDarkMat = mat(timeState.canopyDark);
    var trunkMat = mat(timeState.trunk);
    var rockMat = mat(timeState.rock, { roughness: 0.88 });
    var grassMat = mat(timeState.grass);
    var grassAccentMat = mat(new THREE.Color(timeState.grass).offsetHSL(0.01, 0.08, -0.07));
    var farHillMat = mat(timeState.farHill, { roughness: 0.94 });
    var birchTrunkMat = mat(0xd9d7ce, { roughness: 0.86 });
    var birchBandMat = mat(0x404346, { roughness: 0.90 });
    var stumpTopMat = mat(0xa99275, { roughness: 0.88 });
    var streamMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(timeState.streamColor || 0x8ab6bc),
      roughness: 0.22,
      metalness: 0.12,
      flatShading: true,
      transparent: true,
      opacity: 0.88
    });

    // 1. Faceted Low-Poly Ground Terrain
    var groundGeo = new THREE.PlaneGeometry(82, 74, 34, 30);
    groundGeo.rotateX(-Math.PI / 2);
    groundGeo.translate(0, 0, -9);

    var gPos = groundGeo.attributes.position;
    for (var i = 0; i < gPos.count; i++) {
      var gx = gPos.getX(i);
      var gz = gPos.getZ(i);
      gPos.setY(i, getHeight(locId, gx, gz));
    }
    var nonIndexed = groundGeo.toNonIndexed();
    nonIndexed.computeVertexNormals();

    // Precompute gentle per-triangle shade multipliers so terrain reads with clean faceted beauty
    var triCount = nonIndexed.attributes.position.count / 3;
    var groundShadeFactors = new Float32Array(triCount);
    var groundColors = new Float32Array(nonIndexed.attributes.position.count * 3);
    var baseGrass = new THREE.Color(timeState.grass);
    var tmpColor = new THREE.Color();

    for (var t = 0; t < triCount; t++) {
      var shade = 0.83 + rng() * 0.17;
      // Slightly cooler/darker tone inside shallow stream bed for location 3
      if (locId === 3) {
        var cx = (nonIndexed.attributes.position.getX(t * 3) + nonIndexed.attributes.position.getX(t * 3 + 1) + nonIndexed.attributes.position.getX(t * 3 + 2)) / 3;
        var cz = (nonIndexed.attributes.position.getZ(t * 3) + nonIndexed.attributes.position.getZ(t * 3 + 1) + nonIndexed.attributes.position.getZ(t * 3 + 2)) / 3;
        var streamCX = Math.sin(cz * 0.22 + 0.8) * 1.65 - 0.15;
        if (Math.abs(cx - streamCX) < 1.6) shade *= 0.82;
      }
      groundShadeFactors[t] = shade;
      tmpColor.copy(baseGrass).multiplyScalar(shade);
      for (var k = 0; k < 3; k++) {
        var idx = (t * 3 + k) * 3;
        groundColors[idx] = tmpColor.r;
        groundColors[idx + 1] = tmpColor.g;
        groundColors[idx + 2] = tmpColor.b;
      }
    }
    nonIndexed.setAttribute("color", new THREE.BufferAttribute(groundColors, 3));

    var groundMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.90,
      metalness: 0.03,
      flatShading: true
    });
    var groundMesh = new THREE.Mesh(nonIndexed, groundMat);
    groundMesh.receiveShadow = true;
    root.add(groundMesh);

    // 2. Distant Layered Low-Poly Hills / Ridges
    var hillLayers = locId === 5 ? 3 : 2;
    for (var hl = 0; hl < hillLayers; hl++) {
      var hillCount = locId === 6 ? 7 : 6;
      for (var hi = 0; hi < hillCount; hi++) {
        var hx = (hi - (hillCount - 1) * 0.5) * (9.5 + hl * 2.4) + (rng() - 0.5) * 3.5;
        var hz = -26 - hl * 11 - rng() * 5;
        var hHeight = (locId === 6 ? 4.2 : 6.4) + hl * 2.2 + rng() * 2.8;
        var hRad = 9.5 + rng() * 5.0 + hl * 2.5;
        var hillGeo = new THREE.ConeGeometry(hRad, hHeight, 6 + Math.floor(rng() * 2));
        var hillMesh = new THREE.Mesh(hillGeo, farHillMat);
        hillMesh.position.set(hx, hHeight * 0.42 - 1.1, hz);
        hillMesh.rotation.y = rng() * Math.PI;
        hillMesh.scale.set(1.35, 1.0, 0.72);
        root.add(hillMesh);
      }
    }

    // 3. Location 3 Stream Plane (shallow winding reflective ribbon)
    if (locId === 3) {
      var streamShape = new THREE.PlaneGeometry(2.55, 36, 8, 30);
      streamShape.rotateX(-Math.PI / 2);
      var sPos = streamShape.attributes.position;
      for (var si = 0; si < sPos.count; si++) {
        var sz = sPos.getZ(si) - 5.0;
        var sx = sPos.getX(si) + Math.sin(sz * 0.22 + 0.8) * 1.65 - 0.15;
        sPos.setX(si, sx);
        sPos.setZ(si, sz);
        sPos.setY(si, -0.09);
      }
      streamShape.computeVertexNormals();
      var streamMesh = new THREE.Mesh(streamShape, streamMat);
      streamMesh.receiveShadow = true;
      root.add(streamMesh);
    }

    // 4. Forest Trees (dense, multi-depth, framing left & right with airy center gaps)
    var swayCanopies = [];
    var swayGrass = [];

    function placeTree(x, z, type, scale) {
      var y = getHeight(locId, x, z) - 0.08;
      var tree;
      if (type === "pine") {
        tree = createPineTree(rng, trunkMat, canopyDarkMat, canopyLightMat, scale);
      } else if (type === "birch") {
        tree = createBirchTree(rng, birchTrunkMat, birchBandMat, canopyLightMat, canopyDarkMat, scale);
      } else if (type === "giant") {
        tree = createBroadleafTree(rng, trunkMat, canopyLightMat, canopyDarkMat, scale, true);
      } else {
        tree = createBroadleafTree(rng, trunkMat, canopyLightMat, canopyDarkMat, scale, false);
      }
      tree.root.position.set(x, y, z);
      root.add(tree.root);
      swayCanopies.push({
        obj: tree.canopy,
        phase: rng() * Math.PI * 2,
        speed: 0.75 + rng() * 0.45,
        amp: 0.45 + rng() * 0.45
      });
    }

    function pickTreeType(layer) {
      if (locId === 1) return rng() < 0.72 ? "pine" : (rng() < 0.55 ? "broadleaf" : "birch");
      if (locId === 2) return rng() < 0.74 ? "birch" : (rng() < 0.65 ? "pine" : "broadleaf");
      if (locId === 3) return rng() < 0.62 ? "broadleaf" : (rng() < 0.6 ? "pine" : "birch");
      if (locId === 4) return layer === "frame" ? "giant" : (rng() < 0.55 ? "broadleaf" : "pine");
      if (locId === 5) return rng() < 0.58 ? "pine" : (rng() < 0.6 ? "birch" : "broadleaf");
      if (locId === 6) return rng() < 0.65 ? "pine" : "broadleaf";
      return "pine";
    }

    // Hero framing trees on left & right midground (matching balanced composition of ref images)
    var frameTrees = locId === 6
      ? [
          { x: -6.4, z: 2.8, s: 1.05 }, { x: -8.2, z: -0.5, s: 1.15 }, { x: -9.8, z: -4.2, s: 1.2 },
          { x: 6.5,  z: 2.6, s: 1.05 }, { x: 8.4,  z: -0.8, s: 1.15 }, { x: 10.1, z: -4.5, s: 1.25 }
        ]
      : [
          { x: -4.9, z: 4.1, s: 1.08 }, { x: -3.9, z: 0.8, s: 0.96 }, { x: -6.2, z: 1.2, s: 1.14 },
          { x: -5.4, z: -2.2, s: 1.08 }, { x: -3.0, z: -3.4, s: 0.86 },
          { x: 4.9,  z: 4.0, s: 1.06 }, { x: 4.0,  z: 0.6, s: 0.94 }, { x: 6.4,  z: 1.1, s: 1.16 },
          { x: 5.2,  z: -2.4, s: 1.04 }, { x: 2.8,  z: -3.6, s: 0.88 }
        ];

    frameTrees.forEach(function (ft) {
      placeTree(ft.x + (rng() - 0.5) * 0.35, ft.z + (rng() - 0.5) * 0.35, pickTreeType("frame"), ft.s);
    });

    // Dense midground + background forest ring (retreated wide on Location 6)
    var midCount = locId === 6 ? 18 : 34;
    var minCenterGap = locId === 6 ? 5.6 : 1.75;
    for (var m = 0; m < midCount; m++) {
      var mx = (rng() - 0.5) * 34;
      var mz = -3.8 - rng() * 14.5;
      if (Math.abs(mx) < minCenterGap && mz > -10.5) {
        mx = (mx < 0 ? -1 : 1) * (minCenterGap + rng() * 4.2);
      }
      var ms = 0.82 + rng() * 0.48;
      placeTree(mx, mz, pickTreeType("mid"), ms);
    }

    // Far lush forest wall for rich depth through fog
    var farCount = locId === 6 ? 16 : 32;
    for (var f = 0; f < farCount; f++) {
      var fx = (rng() - 0.5) * 44;
      var fz = -15.5 - rng() * 10.5;
      if (locId === 6 && Math.abs(fx) < 6.8) {
        fx = (fx < 0 ? -1 : 1) * (6.8 + rng() * 8.0);
      }
      placeTree(fx, fz, pickTreeType("far"), 0.95 + rng() * 0.55);
    }

    // 5. Companion Props placed cleanly BESIDE each mushroom spawn anchor (never blocking front!)
    var anchors = GMF.getSpawnAnchors(locId);
    anchors.forEach(function (a) {
      var side = a.x < 0 ? -1 : 1;
      // Offset companion prop slightly outward & behind relative to camera at +z
      var px = a.x + side * (0.48 + rng() * 0.16);
      var pz = a.z - (0.14 + rng() * 0.18);
      var py = getHeight(locId, px, pz);

      if (a.hint === "rock" || a.hint === "pebble") {
        var rSize = a.hint === "pebble" ? 0.24 + rng() * 0.12 : 0.30 + rng() * 0.14;
        var rock = createJitteredRock(rSize, 1.25, 0.72, 1.05, rng, rockMat);
        rock.position.set(px, py + rSize * 0.16, pz);
        root.add(rock);

        // Smaller buddy pebble on far side
        var smRock = createJitteredRock(rSize * 0.45, 1.2, 0.65, 1.0, rng, rockMat);
        smRock.position.set(px + side * 0.28, py + rSize * 0.08, pz + 0.25);
        root.add(smRock);
      } else if (a.hint === "slab") {
        var slab = createJitteredRock(0.42, 1.45, 0.38, 1.15, rng, rockMat);
        slab.position.set(px, py + 0.07, pz);
        root.add(slab);
      } else if (a.hint === "stump") {
        var stump = createStump(trunkMat, stumpTopMat, canopyLightMat, 0.85 + rng() * 0.2);
        stump.position.set(px + side * 0.12, py - 0.02, pz);
        root.add(stump);
      } else if (a.hint === "log") {
        var log = createFallenLog(rng, trunkMat, canopyLightMat, 1.4 + rng() * 0.45);
        log.position.set(px + side * 0.18, py - 0.04, pz - 0.1);
        log.rotation.y = side * (0.35 + rng() * 0.3);
        root.add(log);
      } else if (a.hint === "fern") {
        var fern = createFernCluster(rng, canopyLightMat, 0.88 + rng() * 0.2);
        fern.position.set(px, py - 0.02, pz - 0.08);
        root.add(fern);
        swayGrass.push({ obj: fern, phase: rng() * Math.PI * 2, speed: 1.0 + rng() * 0.4 });
      } else if (a.hint === "moss") {
        var mound = createJitteredRock(0.36, 1.35, 0.56, 1.15, rng, canopyLightMat);
        mound.position.set(px, py + 0.06, pz);
        root.add(mound);
      } else {
        // grass / root tuft behind/outward of mushroom
        var tuft = createGrassTuft(rng, grassAccentMat, 0.95 + rng() * 0.25);
        tuft.position.set(px - side * 0.1, py - 0.02, pz - 0.14);
        root.add(tuft);
        swayGrass.push({ obj: tuft, phase: rng() * Math.PI * 2, speed: 1.1 + rng() * 0.5 });
      }

      // Add a small grass tuft framing the outer edge of the prop (never in front of mushroom)
      var outerTuft = createGrassTuft(rng, grassAccentMat, 0.72 + rng() * 0.24);
      outerTuft.position.set(px + side * 0.36, getHeight(locId, px + side * 0.36, pz + 0.12) - 0.02, pz + 0.12);
      root.add(outerTuft);
      swayGrass.push({ obj: outerTuft, phase: rng() * Math.PI * 2, speed: 1.0 + rng() * 0.5 });
    });

    // 6. Additional Atmosphere Ground Details (bushes, ferns, extra pebbles, fallen logs)
    // Bushes flanking sides & midground edge
    var bushCount = locId === 6 ? 7 : 13;
    for (var bi = 0; bi < bushCount; bi++) {
      var sideB = bi % 2 === 0 ? -1 : 1;
      var bx = sideB * (3.1 + rng() * 6.5);
      var bz = -1.2 - rng() * 9.5;
      if (locId === 6 && Math.abs(bx) < 5.2) bx = sideB * (5.2 + rng() * 3.5);
      var bush = createBush(rng, canopyLightMat, canopyDarkMat, 0.8 + rng() * 0.55);
      bush.position.set(bx, getHeight(locId, bx, bz) - 0.05, bz);
      root.add(bush);
    }

    // Ferns (rich & lush in Location 5 薄霧蕨谷, subtle accents in others)
    var fernCount = locId === 5 ? 24 : 9;
    for (var fi = 0; fi < fernCount; fi++) {
      var sideF = fi % 2 === 0 ? -1 : 1;
      var fxPos = sideF * (2.6 + rng() * 6.8);
      var fzPos = -0.8 - rng() * 10.5;
      if (locId === 6 && Math.abs(fxPos) < 5.0) fxPos = sideF * (5.0 + rng() * 3.2);
      var fc = createFernCluster(rng, fi % 2 === 0 ? canopyLightMat : canopyDarkMat, 0.85 + rng() * 0.45);
      fc.position.set(fxPos, getHeight(locId, fxPos, fzPos) - 0.02, fzPos);
      root.add(fc);
      swayGrass.push({ obj: fc, phase: rng() * Math.PI * 2, speed: 0.9 + rng() * 0.45 });
    }

    // Foreground corner grass framing (very far left/right so clearing stays pure)
    [
      { x: -3.55, z: 6.1 }, { x: -4.15, z: 5.5 }, { x: 3.55, z: 6.0 }, { x: 4.10, z: 5.3 }
    ].forEach(function (fg) {
      var t = createGrassTuft(rng, grassAccentMat, 1.05 + rng() * 0.25);
      t.position.set(fg.x, getHeight(locId, fg.x, fg.z) - 0.02, fg.z);
      root.add(t);
      swayGrass.push({ obj: t, phase: rng() * Math.PI * 2, speed: 1.05 + rng() * 0.4 });
    });

    // Extra location-signature landmarks
    if (locId === 2) {
      var heroLog = createFallenLog(rng, trunkMat, canopyLightMat, 2.2);
      heroLog.position.set(-4.6, getHeight(locId, -4.6, -2.1) - 0.04, -2.1);
      heroLog.rotation.y = 0.55;
      root.add(heroLog);
    } else if (locId === 3) {
      // River pebbles lining stream banks
      for (var rp = 0; rp < 18; rp++) {
        var rz = -7.0 + rng() * 11.5;
        var scx = Math.sin(rz * 0.22 + 0.8) * 1.65 - 0.15;
        var rx = scx + (rp % 2 === 0 ? -1 : 1) * (1.15 + rng() * 0.55);
        var pRock = createJitteredRock(0.14 + rng() * 0.14, 1.3, 0.55, 1.0, rng, rockMat);
        pRock.position.set(rx, getHeight(locId, rx, rz) + 0.03, rz);
        root.add(pRock);
      }
    } else if (locId === 4) {
      // Large flat rock shelf on far right midground
      var shelf = createJitteredRock(1.15, 1.6, 0.46, 1.25, rng, rockMat);
      shelf.position.set(5.4, getHeight(locId, 5.4, -1.8) + 0.14, -1.8);
      root.add(shelf);
    } else if (locId === 6) {
      // Iconic low flat star-rock slabs framing the wide plateau horizon
      var starRocks = [
        { x: -4.2, z: -4.2, r: 0.72 },
        { x: 4.5, z: -5.1, r: 0.84 },
        { x: -2.4, z: -7.8, r: 0.58 },
        { x: 2.8, z: -8.6, r: 0.62 }
      ];
      starRocks.forEach(function (sr) {
        var rMesh = createJitteredRock(sr.r, 1.5, 0.42, 1.15, rng, rockMat);
        rMesh.position.set(sr.x, getHeight(locId, sr.x, sr.z) + sr.r * 0.14, sr.z);
        root.add(rMesh);
      });
    }

    // Small scattered stones near midground borders
    for (var st = 0; st < 8; st++) {
      var sSide = st % 2 === 0 ? -1 : 1;
      var stx = sSide * (2.5 + rng() * 5.0);
      var stz = -1.5 - rng() * 7.5;
      var stR = 0.14 + rng() * 0.18;
      var stMesh = createJitteredRock(stR, 1.25, 0.68, 1.0, rng, rockMat);
      stMesh.position.set(stx, getHeight(locId, stx, stz) + stR * 0.16, stz);
      root.add(stMesh);
    }

    return {
      root: root,
      anchors: anchors,
      swayCanopies: swayCanopies,
      swayGrass: swayGrass,
      materials: {
        canopyLight: canopyLightMat,
        canopyDark: canopyDarkMat,
        trunk: trunkMat,
        rock: rockMat,
        farHill: farHillMat,
        grassAccent: grassAccentMat,
        stream: streamMat,
        groundMesh: groundMesh,
        groundShadeFactors: groundShadeFactors
      }
    };
  };
})();
