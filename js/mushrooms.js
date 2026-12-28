/**
 * Geometric Mushroom Forest — 10 Parametric Low-Poly Archetypes & 32 Models
 * Local origin y = 0 sits flush at the ground surface.
 */
window.GMF = window.GMF || {};

(function () {
  function enrichColor(hex, isEmissive) {
    var c = new THREE.Color(hex);
    var hsl = {};
    c.getHSL(hsl);
    // Subtle saturation & value nudge so mushrooms stay soft yet distinct
    var satBoost = hsl.s > 0.06 ? Math.min(1.0, hsl.s * 1.12 + 0.015) : hsl.s;
    var lightScale = isEmissive ? 0.98 : 0.93;
    c.setHSL(hsl.h, satBoost, Math.max(0.08, Math.min(0.95, hsl.l * lightScale)));
    return c;
  }

  function makeMat(hex, opts) {
    opts = opts || {};
    var isEmissive = Boolean(opts.emissive);
    var mat = new THREE.MeshStandardMaterial({
      color: enrichColor(hex, isEmissive),
      roughness: opts.roughness !== undefined ? opts.roughness : 0.85,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.05,
      flatShading: true,
      transparent: Boolean(opts.transparent),
      opacity: opts.opacity !== undefined ? opts.opacity : 1.0,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
    });
    if (isEmissive) {
      mat.emissive = enrichColor(opts.emissiveColor || hex, true);
      mat.emissiveIntensity = opts.emissiveIntensity !== undefined ? opts.emissiveIntensity : 0.72;
    }
    return mat;
  }

  function makeCurvedStem(points, radiusBottom, radiusTop, radialSegments, mat) {
    var curve = new THREE.CatmullRomCurve3(points);
    var tubularSegments = 5;
    var geo = new THREE.TubeGeometry(curve, tubularSegments, 1.0, radialSegments, false);
    var pos = geo.attributes.position;
    var v = new THREE.Vector3();
    var c = new THREE.Vector3();

    for (var i = 0; i <= tubularSegments; i++) {
      var t = i / tubularSegments;
      curve.getPointAt(t, c);
      // Slight gentle swell near bottom for natural low-poly mushroom stem
      var swell = t < 0.35 ? 1.0 + Math.sin((t / 0.35) * Math.PI) * 0.22 : 1.0;
      var r = THREE.MathUtils.lerp(radiusBottom, radiusTop, t) * swell;
      for (var j = 0; j <= radialSegments; j++) {
        var idx = i * (radialSegments + 1) + j;
        v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(r).add(c);
        // Keep base flat at y = 0
        if (i === 0) v.y = Math.max(0, v.y);
        pos.setXYZ(idx, v.x, v.y, v.z);
      }
    }
    geo.computeVertexNormals();
    var mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function makeStraightStem(height, rBottom, rTop, segs, mat) {
    var pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, height * 0.38, 0),
      new THREE.Vector3(0, height * 0.72, 0),
      new THREE.Vector3(0, height, 0)
    ];
    return makeCurvedStem(pts, rBottom, rTop, segs || 7, mat);
  }

  function addStemRing(parent, y, radius, mat) {
    var ringGeo = new THREE.CylinderGeometry(radius * 0.85, radius * 1.15, radius * 0.35, 7);
    var ring = new THREE.Mesh(ringGeo, mat);
    ring.position.y = y;
    ring.castShadow = true;
    ring.receiveShadow = true;
    parent.add(ring);
  }

  function addMossBase(parent, radius, mat) {
    var geo = new THREE.CylinderGeometry(radius * 0.82, radius * 1.08, 0.045, 7);
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.02;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }

  function addSpots(parent, count, capRadius, capY, capHeight, spotMat, seed) {
    for (var i = 0; i < count; i++) {
      var a = (i / count) * Math.PI * 2 + seed * 1.3;
      var dist = capRadius * (0.28 + ((i * 37) % 10) * 0.04);
      var spotGeo = new THREE.CylinderGeometry(0.018, 0.024, 0.016, 5);
      var spot = new THREE.Mesh(spotGeo, spotMat);
      var sx = Math.cos(a) * dist;
      var sz = Math.sin(a) * dist;
      var slope = (dist / capRadius);
      spot.position.set(sx, capY + capHeight * (1 - slope * 0.45), sz);
      spot.rotation.z = -Math.cos(a) * slope * 0.25;
      spot.rotation.x = Math.sin(a) * slope * 0.25;
      spot.scale.set(0.85 + ((i * 19) % 5) * 0.14, 1, 0.85 + ((i * 13) % 5) * 0.12);
      parent.add(spot);
    }
  }

  // ---- 10 Archetype Builders ----

  function buildDome(cfg, ctx) {
    var g = new THREE.Group();
    var h = cfg.height || 0.26;
    var r = cfg.capRadius || 0.125;
    var capMat = ctx.capMat;
    var stemMat = ctx.stemMat;

    var stem = makeCurvedStem([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(cfg.curveX || 0.008, h * 0.32, 0),
      new THREE.Vector3((cfg.curveX || 0.008) * 0.6, h * 0.65, cfg.curveZ || 0),
      new THREE.Vector3(0, h * 0.82, 0)
    ], cfg.stemBottom || r * 0.32, cfg.stemTop || r * 0.23, 7, stemMat);
    g.add(stem);

    // Low-poly plump dome via LatheGeometry (clean underside rim)
    var profile = [
      new THREE.Vector2(0.0, h * 0.68),
      new THREE.Vector2(r * 0.82, h * 0.68),
      new THREE.Vector2(r * 1.0, h * 0.72),
      new THREE.Vector2(r * 0.96, h * 0.84),
      new THREE.Vector2(r * 0.78, h * 0.98),
      new THREE.Vector2(r * 0.45, h * 1.07),
      new THREE.Vector2(0.0, h * 1.10)
    ];
    var capGeo = new THREE.LatheGeometry(profile, 10);
    var cap = new THREE.Mesh(capGeo, capMat);
    cap.castShadow = true;
    cap.receiveShadow = true;
    g.add(cap);

    if (cfg.dewdrop) {
      var dewGeo = new THREE.OctahedronGeometry(0.022, 0);
      var dew = new THREE.Mesh(dewGeo, makeMat(cfg.dewdropColor || "#EEF6F9", {
        roughness: 0.25, metalness: 0.12, transparent: true, opacity: 0.88
      }));
      dew.position.set(r * 0.26, h * 1.08, r * 0.12);
      g.add(dew);
    }

    return g;
  }

  function buildFlat(cfg, ctx) {
    var g = new THREE.Group();
    var h = cfg.height || 0.27;
    var r = cfg.capRadius || 0.16;

    var stem = makeStraightStem(h * 0.84, r * 0.22, r * 0.14, 7, ctx.stemMat);
    g.add(stem);

    if (cfg.mossBase && ctx.extraMat) {
      addMossBase(g, r * 0.42, ctx.extraMat);
    }

    // Wide octagonal bevelled disc
    var profile = [
      new THREE.Vector2(0.0, h * 0.74),
      new THREE.Vector2(r * 0.72, h * 0.74),
      new THREE.Vector2(r * 1.0, h * 0.80),
      new THREE.Vector2(r * 0.96, h * 0.88),
      new THREE.Vector2(r * 0.56, h * 0.95),
      new THREE.Vector2(0.0, h * 0.97)
    ];
    var capGeo = new THREE.LatheGeometry(profile, 8);
    var capGroup = new THREE.Group();
    var cap = new THREE.Mesh(capGeo, ctx.capMat);
    cap.castShadow = true;
    cap.receiveShadow = true;
    capGroup.add(cap);

    if (cfg.spots && ctx.spotMat) {
      addSpots(capGroup, cfg.spots, r, h * 0.86, h * 0.12, ctx.spotMat, cfg.seed || 1);
    }
    if (cfg.capTilt) {
      capGroup.rotation.z = cfg.capTilt;
    }
    g.add(capGroup);
    return g;
  }

  function buildCone(cfg, ctx) {
    var g = new THREE.Group();
    var h = cfg.height || 0.31;
    var r = cfg.capRadius || 0.105;

    var stem = makeStraightStem(h * 0.45, r * 0.34, r * 0.22, 6, ctx.stemMat);
    g.add(stem);

    var tiers = cfg.tiers || 4;
    var coneGroup = new THREE.Group();
    var baseY = h * 0.33;
    var span = h * 0.68;

    for (var i = 0; i < tiers; i++) {
      var t = i / (tiers - 1 || 1);
      var tierR = r * (1.0 - t * 0.60);
      var tierH = (span / tiers) * 1.48;
      var tierGeo = new THREE.ConeGeometry(tierR, tierH, cfg.radialSegs || 8, 1);
      var tierMesh = new THREE.Mesh(tierGeo, i % 2 === 1 && cfg.altMat ? cfg.altMat : ctx.capMat);
      tierMesh.position.y = baseY + t * (span * 0.78) + tierH * 0.38;
      tierMesh.rotation.y = (i * Math.PI) / (cfg.radialSegs || 8);
      tierMesh.castShadow = true;
      tierMesh.receiveShadow = true;
      coneGroup.add(tierMesh);
    }
    if (cfg.tilt) {
      coneGroup.rotation.z = cfg.tilt;
      coneGroup.position.x = -cfg.tilt * h * 0.28;
    }
    g.add(coneGroup);
    return g;
  }

  function buildBell(cfg, ctx) {
    var g = new THREE.Group();
    var h = cfg.height || 0.26;
    var r = cfg.capRadius || 0.105;

    var stem = makeCurvedStem([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(cfg.curveX || 0.015, h * 0.32, 0),
      new THREE.Vector3(-(cfg.curveX || 0.015) * 0.4, h * 0.62, 0),
      new THREE.Vector3(0, h * 0.84, 0)
    ], r * 0.20, r * 0.14, 6, ctx.stemMat);
    g.add(stem);

    // Flared scalloped bell skirt
    var segs = 10;
    var profile = [
      new THREE.Vector2(0.0, h * 0.62),
      new THREE.Vector2(r * 0.96, h * 0.50),
      new THREE.Vector2(r * 1.04, h * 0.56),
      new THREE.Vector2(r * 0.78, h * 0.72),
      new THREE.Vector2(r * 0.62, h * 0.92),
      new THREE.Vector2(r * 0.34, h * 1.03),
      new THREE.Vector2(0.0, h * 1.06)
    ];
    var capGeo = new THREE.LatheGeometry(profile, segs);
    // Subtle skirt ripple for bell silhouette
    var pos = capGeo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var px = pos.getX(i);
      var py = pos.getY(i);
      var pz = pos.getZ(i);
      var dist = Math.hypot(px, pz);
      if (py < h * 0.62 && dist > r * 0.5) {
        var angle = Math.atan2(pz, px);
        var ripple = Math.sin(angle * 5) * 0.016;
        pos.setY(i, py + ripple);
      }
    }
    capGeo.computeVertexNormals();
    var cap = new THREE.Mesh(capGeo, ctx.capMat);
    cap.castShadow = true;
    cap.receiveShadow = true;
    if (cfg.tilt) {
      cap.rotation.z = cfg.tilt;
      cap.position.x = -cfg.tilt * 0.04;
    }
    g.add(cap);
    return g;
  }

  function buildFunnel(cfg, ctx) {
    var g = new THREE.Group();
    var h = cfg.height || 0.25;
    var r = cfg.capRadius || 0.145;

    var stem = makeCurvedStem([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(cfg.curveX || 0.01, h * 0.28, 0),
      new THREE.Vector3(0.0, h * 0.56, 0)
    ], r * 0.19, r * 0.24, 7, ctx.stemMat);
    g.add(stem);

    // Upward-flared trumpet bowl with visible concave hollow
    var deep = cfg.deep ? 0.14 : 0.08;
    var profile = [
      new THREE.Vector2(0.0, h * 0.52),
      new THREE.Vector2(r * 0.26, h * 0.56),
      new THREE.Vector2(r * 0.62, h * 0.72),
      new THREE.Vector2(r * 1.0, h * 0.96),
      new THREE.Vector2(r * 0.95, h * 1.02),
      new THREE.Vector2(r * 0.58, h * (0.94 - deep * 0.5)),
      new THREE.Vector2(r * 0.24, h * (0.76 - deep)),
      new THREE.Vector2(0.0, h * (0.72 - deep))
    ];
    var capGeo = new THREE.LatheGeometry(profile, 9);
    var cap = new THREE.Mesh(capGeo, ctx.capMat);
    cap.castShadow = true;
    cap.receiveShadow = true;
    g.add(cap);
    return g;
  }

  function buildShelf(cfg, ctx) {
    var g = new THREE.Group();
    var h = cfg.height || 0.27;
    var baseR = cfg.capRadius || 0.11;

    var stub = makeStraightStem(h * 0.78, baseR * 0.34, baseR * 0.22, 6, ctx.stemMat);
    g.add(stub);

    var shelves = cfg.shelves || [
      { y: 0.09, r: baseR * 0.68, a: 0.6, d: 0.045 },
      { y: 0.15, r: baseR * 0.88, a: 2.3, d: 0.055 },
      { y: 0.21, r: baseR * 0.76, a: 4.1, d: 0.05 },
      { y: 0.25, r: baseR * 0.62, a: 1.2, d: 0.032 }
    ];

    shelves.forEach(function (s, idx) {
      var shape = new THREE.Shape();
      var segs = 6;
      shape.moveTo(0, 0);
      for (var k = 0; k <= segs; k++) {
        var ang = -Math.PI * 0.48 + (k / segs) * Math.PI * 0.96;
        var rad = s.r * (0.88 + 0.12 * Math.sin(k * 1.9));
        shape.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      shape.closePath();

      var geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.024,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 1
      });
      geo.rotateX(-Math.PI / 2);

      var mesh = new THREE.Mesh(geo, idx % 2 === 1 && ctx.altCapMat ? ctx.altCapMat : ctx.capMat);
      mesh.position.set(Math.cos(s.a) * s.d, s.y, Math.sin(s.a) * s.d);
      mesh.rotation.y = -s.a;
      mesh.rotation.z = cfg.fanTilt || 0.08;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);
    });

    return g;
  }

  function buildHex(cfg, ctx) {
    var g = new THREE.Group();
    var h = cfg.height || 0.25;
    var r = cfg.capRadius || 0.125;

    // Chunky faceted hex stem
    var stem = makeStraightStem(h * 0.72, r * 0.40, r * 0.28, 6, ctx.stemMat);
    g.add(stem);

    // Bevelled hexagonal stone-lantern cap
    var segs = cfg.star ? 12 : 6;
    var profile = [
      new THREE.Vector2(0.0, h * 0.62),
      new THREE.Vector2(r * 0.80, h * 0.62),
      new THREE.Vector2(r * 1.0, h * 0.70),
      new THREE.Vector2(r * 1.0, h * 0.84),
      new THREE.Vector2(r * 0.70, h * 0.96),
      new THREE.Vector2(0.0, h * 0.99)
    ];
    var capGeo = new THREE.LatheGeometry(profile, segs);
    if (cfg.star) {
      var pos = capGeo.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        var px = pos.getX(i);
        var pz = pos.getZ(i);
        var dist = Math.hypot(px, pz);
        if (dist > r * 0.6) {
          var ang = Math.atan2(pz, px);
          var starScale = Math.abs(Math.cos(ang * 3)) > 0.6 ? 1.18 : 0.84;
          pos.setX(i, px * starScale);
          pos.setZ(i, pz * starScale);
        }
      }
      capGeo.computeVertexNormals();
    }
    var cap = new THREE.Mesh(capGeo, ctx.capMat);
    cap.castShadow = true;
    cap.receiveShadow = true;
    g.add(cap);
    return g;
  }

  function buildPuffball(cfg, ctx) {
    var g = new THREE.Group();
    var r = cfg.capRadius || 0.095;
    var pear = cfg.pear ? 1.18 : 1.0;

    // Tiny flared collar base resting flush at y = 0
    var baseGeo = new THREE.CylinderGeometry(r * 0.56, r * 0.44, r * 0.34, 8);
    var base = new THREE.Mesh(baseGeo, ctx.stemMat);
    base.position.y = r * 0.17;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    // Faceted low-poly sphere
    var ballGeo = new THREE.IcosahedronGeometry(r, 1);
    var ball = new THREE.Mesh(ballGeo, ctx.capMat);
    ball.scale.set(1.0, pear * 0.96, 1.0);
    ball.position.y = r * (0.86 * pear);
    ball.castShadow = true;
    ball.receiveShadow = true;
    g.add(ball);
    return g;
  }

  function buildCoral(cfg, ctx) {
    var g = new THREE.Group();
    var h = cfg.height || 0.28;
    var stout = Boolean(cfg.stout);

    // Shared rounded low base
    var baseGeo = new THREE.CylinderGeometry(stout ? 0.068 : 0.052, stout ? 0.08 : 0.062, 0.05, 7);
    var base = new THREE.Mesh(baseGeo, ctx.stemMat);
    base.position.y = 0.025;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    function addBranch(start, dir, len, rad, depth) {
      var end = start.clone().addScaledVector(dir, len);
      var mid = start.clone().add(end).multiplyScalar(0.5);
      var geo = new THREE.CylinderGeometry(rad * 0.68, rad, len, 5);
      var mat = depth === 0 && ctx.altCapMat ? ctx.altCapMat : ctx.capMat;
      var mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(mid);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);

      if (depth > 0) {
        var forks = 2;
        for (var f = 0; f < forks; f++) {
          var spread = (f === 0 ? -1 : 1) * (0.38 + (depth * 0.08));
          var axis = depth % 2 === 0 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
          var newDir = dir.clone().applyAxisAngle(axis, spread).add(new THREE.Vector3(0, 0.2, 0)).normalize();
          addBranch(end, newDir, len * 0.72, rad * 0.72, depth - 1);
        }
      }
    }

    var trunkCount = stout ? 3 : 4;
    for (var i = 0; i < trunkCount; i++) {
      var a = (i / trunkCount) * Math.PI * 2 + 0.35;
      var dir = new THREE.Vector3(Math.cos(a) * 0.42, 1.0, Math.sin(a) * 0.42).normalize();
      var start = new THREE.Vector3(Math.cos(a) * 0.02, 0.035, Math.sin(a) * 0.02);
      addBranch(start, dir, h * (stout ? 0.38 : 0.42), stout ? 0.022 : 0.015, stout ? 1 : 2);
    }

    return g;
  }

  function buildLantern(cfg, ctx) {
    var g = new THREE.Group();
    var h = cfg.height || 0.30;
    var r = cfg.capRadius || 0.125;

    var stem = makeCurvedStem([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.012, h * 0.28, 0),
      new THREE.Vector3(0, h * 0.62, 0)
    ], r * 0.24, r * 0.16, 7, ctx.stemMat);
    g.add(stem);

    addStemRing(g, h * 0.28, r * 0.28, ctx.stemMat);

    // Lower wider pleated skirt
    var lowerProfile = [
      new THREE.Vector2(0.0, h * 0.50),
      new THREE.Vector2(r * 0.85, h * 0.50),
      new THREE.Vector2(r * 1.05, h * 0.54),
      new THREE.Vector2(r * 0.82, h * 0.68),
      new THREE.Vector2(r * 0.42, h * 0.72),
      new THREE.Vector2(0.0, h * 0.72)
    ];
    var lower = new THREE.Mesh(new THREE.LatheGeometry(lowerProfile, 9), ctx.capMat);
    lower.castShadow = true;
    lower.receiveShadow = true;
    g.add(lower);

    // Upper dome tier
    var upperProfile = [
      new THREE.Vector2(0.0, h * 0.70),
      new THREE.Vector2(r * 0.76, h * 0.70),
      new THREE.Vector2(r * 0.86, h * 0.75),
      new THREE.Vector2(r * 0.72, h * 0.89),
      new THREE.Vector2(r * 0.40, h * 0.99),
      new THREE.Vector2(0.0, h * 1.02)
    ];
    var upper = new THREE.Mesh(new THREE.LatheGeometry(upperProfile, 9), ctx.altCapMat || ctx.capMat);
    upper.castShadow = true;
    upper.receiveShadow = true;
    g.add(upper);

    return g;
  }

  var BUILDERS = {
    dome: buildDome,
    flat: buildFlat,
    cone: buildCone,
    bell: buildBell,
    funnel: buildFunnel,
    shelf: buildShelf,
    hex: buildHex,
    puffball: buildPuffball,
    coral: buildCoral,
    lantern: buildLantern
  };

  function getClusterConfigs(m) {
    // Per-species parametric clusters matching descriptions in the 32-species table
    switch (m.id) {
      case 1:  return [{ x: 0, z: 0, s: 1.0, height: 0.25, capRadius: 0.125 }];
      case 2:  return [
        { x: -0.02, z: 0.0, s: 1.0, height: 0.26, capRadius: 0.145, spots: 5, seed: 2 },
        { x: 0.14, z: 0.06, s: 0.56, height: 0.22, capRadius: 0.13, spots: 3, seed: 5 },
        { x: -0.13, z: -0.05, s: 0.46, height: 0.20, capRadius: 0.12, spots: 2, seed: 8 }
      ];
      case 3:  return [
        { x: -0.06, z: 0.0, s: 1.0, height: 0.28, capRadius: 0.10, curveX: 0.012 },
        { x: 0.09, z: 0.03, s: 0.72, height: 0.24, capRadius: 0.095, curveX: -0.01 }
      ];
      case 4:  return [{ x: 0, z: 0, s: 1.0, height: 0.24, capRadius: 0.135, stemBottom: 0.052, stemTop: 0.042 }];
      case 5:  return [
        { x: -0.06, z: 0.0, s: 1.0, capRadius: 0.092 },
        { x: 0.09, z: 0.05, s: 0.68, capRadius: 0.088 }
      ];
      case 6:  return [{ x: 0, z: 0, s: 1.0, height: 0.28, stout: false }];
      case 7:  return [{ x: 0, z: 0, s: 1.0, height: 0.34, capRadius: 0.105, tiers: 5, radialSegs: 8 }];
      case 8:  return [{ x: 0, z: 0, s: 1.0, height: 0.32, capRadius: 0.125 }];
      case 9:  return [{ x: 0, z: 0, s: 1.0, height: 0.25, capRadius: 0.115 }];
      case 10: return [{ x: 0, z: 0, s: 1.0, capRadius: 0.105, pear: true }];
      case 11: return [{ x: 0, z: 0, s: 1.0, height: 0.24, capRadius: 0.155, deep: false }];
      case 12: return [
        { x: 0.0, z: -0.02, s: 1.0, height: 0.29, capRadius: 0.095 },
        { x: -0.10, z: 0.05, s: 0.72, height: 0.24, capRadius: 0.09 },
        { x: 0.10, z: 0.04, s: 0.56, height: 0.21, capRadius: 0.085 }
      ];
      case 13: return [{ x: 0, z: 0, s: 1.0, height: 0.27, capRadius: 0.165, mossBase: true }];
      case 14: return [{ x: 0, z: 0, s: 1.0, height: 0.29, stout: true }];
      case 15: return [{ x: 0, z: 0, s: 1.0, height: 0.28, capRadius: 0.115, fanTilt: 0.24 }];
      case 16: return [{ x: 0, z: 0, s: 1.0, height: 0.29, capRadius: 0.135, deep: true }];
      case 17: return [{ x: 0, z: 0, s: 1.0, height: 0.25, capRadius: 0.13 }];
      case 18: return [{ x: 0, z: 0, s: 1.0, height: 0.36, capRadius: 0.095, tiers: 5, tilt: 0.16 }];
      case 19: return [{ x: 0, z: 0, s: 1.0, height: 0.25, capRadius: 0.115, dewdrop: true, dewdropColor: m.colors[1] }];
      case 20: return [{ x: 0, z: 0, s: 1.0, height: 0.26, capRadius: 0.115, fanTilt: 0.14 }];
      case 21: return [
        { x: -0.05, z: -0.02, s: 1.0, height: 0.22, capRadius: 0.092 },
        { x: 0.08, z: 0.03, s: 0.80, height: 0.19, capRadius: 0.088 },
        { x: -0.01, z: 0.08, s: 0.65, height: 0.17, capRadius: 0.085 }
      ];
      case 22: return [{ x: 0, z: 0, s: 1.0, height: 0.23, capRadius: 0.15, deep: false }];
      case 23: return [{ x: 0, z: 0, s: 1.0, height: 0.30, capRadius: 0.135 }];
      case 24: return [{ x: 0, z: 0, s: 1.0, height: 0.31, capRadius: 0.10, tilt: 0.18 }];
      case 25: return [{ x: 0, z: 0, s: 1.0, height: 0.34, capRadius: 0.10, tiers: 4, radialSegs: 7 }];
      case 26: return [
        { x: -0.06, z: 0.0, s: 1.0, capRadius: 0.09 },
        { x: 0.09, z: 0.04, s: 0.72, capRadius: 0.085 }
      ];
      case 27: return [{ x: 0, z: 0, s: 1.05, height: 0.37, capRadius: 0.115, tiers: 2, radialSegs: 8 }];
      case 28: return [{ x: 0, z: 0, s: 1.05, height: 0.31, stout: false }];
      case 29: return [{ x: 0, z: 0, s: 1.05, height: 0.33, capRadius: 0.13 }];
      case 30: return [{ x: 0, z: 0, s: 1.08, height: 0.28, capRadius: 0.175, spots: 5, capTilt: 0.13, seed: 9 }];
      case 31: return [
        { x: -0.055, z: -0.01, s: 1.0, height: 0.27, capRadius: 0.105 },
        { x: 0.09, z: 0.05, s: 0.72, height: 0.22, capRadius: 0.095 }
      ];
      case 32: return [{ x: 0, z: 0, s: 1.08, height: 0.29, capRadius: 0.135, star: true }];
      default: return [{ x: 0, z: 0, s: 1.0 }];
    }
  }

  /**
   * Builds a complete procedural 3D mushroom group.
   * @param {object} mushroomData - Entry from GMF.MUSHROOMS
   * @param {object} [options] - { addLight: boolean, contactShadow: boolean, cloneMats: boolean }
   */
  GMF.createMushroomModel = function (mushroomData, options) {
    options = options || {};
    var group = new THREE.Group();
    var capHex = mushroomData.colors[0] || "#DDD5C7";
    var secHex = mushroomData.colors[1] || "#CFC8B8";
    var tertHex = mushroomData.colors[2] || secHex;

    // Color role assignments per archetype / species
    var stemHex = secHex;
    var spotHex = null;
    var extraHex = null;
    var glowHex = mushroomData.emissive ? (mushroomData.colors[1] || capHex) : null;

    if (mushroomData.id === 2) { spotHex = mushroomData.colors[1]; stemHex = mushroomData.colors[2]; }
    else if (mushroomData.id === 13) { extraHex = mushroomData.colors[1]; stemHex = mushroomData.colors[2]; }
    else if (mushroomData.id === 19) { stemHex = mushroomData.colors[2]; }
    else if (mushroomData.id === 25) { stemHex = mushroomData.colors[2]; glowHex = mushroomData.colors[1]; }
    else if (mushroomData.id === 30) { spotHex = mushroomData.colors[1]; stemHex = "#C8A78D"; }

    var capMat = makeMat(capHex, {
      emissive: Boolean(mushroomData.emissive),
      emissiveColor: glowHex || capHex,
      emissiveIntensity: mushroomData.emissive ? 0.65 : 0.0,
      roughness: mushroomData.emissive ? 0.68 : 0.85
    });

    var altCapMat = null;
    if (mushroomData.id === 27 || mushroomData.id === 29 || mushroomData.id === 28 || mushroomData.id === 32) {
      altCapMat = makeMat(secHex, {
        emissive: Boolean(mushroomData.emissive),
        emissiveColor: secHex,
        emissiveIntensity: mushroomData.emissive ? 0.85 : 0.0,
        roughness: mushroomData.emissive ? 0.62 : 0.85
      });
    }

    var stemMat = makeMat(stemHex, {
      emissive: Boolean(mushroomData.emissive),
      emissiveColor: glowHex || stemHex,
      emissiveIntensity: mushroomData.emissive ? 0.28 : 0.0,
      roughness: 0.88
    });

    var spotMat = spotHex ? makeMat(spotHex, { roughness: 0.85 }) : null;
    var extraMat = extraHex ? makeMat(extraHex, { roughness: 0.90 }) : null;

    var ctx = {
      capMat: capMat,
      altCapMat: altCapMat,
      stemMat: stemMat,
      spotMat: spotMat,
      extraMat: extraMat
    };

    var builder = BUILDERS[mushroomData.archetype] || buildDome;
    var clusters = getClusterConfigs(mushroomData);
    var visualRoot = new THREE.Group();

    clusters.forEach(function (cfg, idx) {
      var unit = builder(cfg, ctx);
      unit.position.set(cfg.x || 0, 0, cfg.z || 0);
      unit.scale.setScalar(cfg.s || 1.0);
      unit.rotation.y = idx * 1.1;
      visualRoot.add(unit);
    });

    group.add(visualRoot);

    // Subtle soft ground contact shadow disc (fades slightly on hover)
    var contactShadow = null;
    if (options.contactShadow !== false) {
      var sGeo = new THREE.CircleGeometry(0.18, 12);
      sGeo.rotateX(-Math.PI / 2);
      var sMat = new THREE.MeshBasicMaterial({
        color: 0x1e2c24,
        transparent: true,
        opacity: 0.24,
        depthWrite: false
      });
      contactShadow = new THREE.Mesh(sGeo, sMat);
      contactShadow.position.y = 0.008;
      group.add(contactShadow);
    }

    // Gentle local point light ONLY for emissive species (just like ref image 2)
    var pointLight = null;
    if (mushroomData.emissive && options.addLight) {
      pointLight = new THREE.PointLight(new THREE.Color(glowHex || capHex), 0.72, 2.2, 2.0);
      pointLight.position.set(0, 0.22, 0);
      group.add(pointLight);
    }

    // Collect materials for smooth fade-out / opacity transitions
    var allMaterials = [];
    visualRoot.traverse(function (obj) {
      if (obj.isMesh && obj.material && allMaterials.indexOf(obj.material) === -1) {
        allMaterials.push(obj.material);
      }
    });

    var emissiveMaterials = [];
    if (mushroomData.emissive) {
      emissiveMaterials.push({ mat: capMat, base: 0.65 });
      if (altCapMat) emissiveMaterials.push({ mat: altCapMat, base: 0.85 });
      emissiveMaterials.push({ mat: stemMat, base: 0.28 });
    }

    // Measure height for hitbox & hover label offset
    var box = new THREE.Box3().setFromObject(visualRoot);
    var size = new THREE.Vector3();
    box.getSize(size);

    group.userData = {
      mushroomData: mushroomData,
      visualRoot: visualRoot,
      contactShadow: contactShadow,
      pointLight: pointLight,
      allMaterials: allMaterials,
      emissiveMaterials: emissiveMaterials,
      height: Math.max(0.2, size.y),
      baseColor: capHex
    };

    return group;
  };

  /**
   * Minimalist geometric SVG silhouettes for uncollected encyclopedia cards.
   */
  GMF.getArchetypeSilhouetteSVG = function (archetype) {
    var paths = {
      dome: '<path d="M16 40 C16 20 64 20 64 40 Z" /><path d="M34 39 L46 39 L48 64 L32 64 Z" />',
      flat: '<polygon points="10,36 22,26 58,26 70,36 60,41 20,41" /><path d="M36 40 L44 40 L46 64 L34 64 Z" />',
      cone: '<polygon points="40,12 58,42 22,42" /><polygon points="40,22 62,48 18,48" /><path d="M36 47 L44 47 L45 64 L35 64 Z" />',
      bell: '<path d="M40 16 C52 16 56 32 62 46 L18 46 C24 32 28 16 40 16 Z" /><path d="M37 45 L43 45 C44 54 40 58 42 64 L36 64 C35 58 38 54 37 45 Z" />',
      funnel: '<polygon points="16,24 64,24 47,45 33,45" /><path d="M36 44 L44 44 L42 64 L36 64 Z" />',
      shelf: '<ellipse cx="44" cy="24" rx="18" ry="6" /><ellipse cx="34" cy="36" rx="20" ry="6" /><ellipse cx="46" cy="48" rx="18" ry="6" /><rect x="37" y="24" width="6" height="40" rx="2" />',
      hex: '<polygon points="40,16 62,28 62,42 40,46 18,42 18,28" /><polygon points="32,44 48,44 50,64 30,64" />',
      puffball: '<polygon points="40,16 58,26 62,44 50,58 30,58 18,44 22,26" /><rect x="31" y="56" width="18" height="8" rx="2" />',
      coral: '<path d="M36 64 L34 46 L22 30 L27 27 L36 40 L38 22 L43 22 L44 40 L54 26 L59 30 L46 46 L44 64 Z" />',
      lantern: '<path d="M22 30 C22 14 58 14 58 30 Z" /><polygon points="16,42 64,42 54,31 26,31" /><path d="M36 41 L44 41 L45 64 L35 64 Z" />'
    };
    var body = paths[archetype] || paths.dome;
    return '<svg viewBox="0 0 80 76" class="silhouette-svg" aria-hidden="true">' + body + '</svg>';
  };
})();
