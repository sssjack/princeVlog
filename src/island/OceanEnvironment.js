import * as THREE from 'three';

function createCloud(scale = 1) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, metalness: 0, flatShading: true });
  const puffs = [
    [0, 0, 0, 0.72],
    [-0.58, -0.08, 0.08, 0.54],
    [0.58, -0.06, -0.06, 0.56],
    [0.18, 0.22, -0.1, 0.48],
    [-0.24, 0.16, 0.12, 0.44],
  ];
  puffs.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    m.position.set(x, y, z);
    group.add(m);
  });
  group.scale.setScalar(scale);
  return group;
}

function createSailboat() {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: '#fbf4e4', roughness: 0.65, flatShading: true });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#e05a2b', roughness: 0.65 });
  const mastMat = new THREE.MeshStandardMaterial({ color: '#8d5b3e', roughness: 0.8 });
  const sailMat = new THREE.MeshStandardMaterial({ color: '#fff8eb', roughness: 0.85, side: THREE.DoubleSide });

  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.58, 0.24, 6), stripeMat);
  hull.scale.z = 0.39;
  hull.castShadow = true;
  g.add(hull);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.81, 0.79, 0.06, 6), hullMat);
  deck.scale.z = 0.39;
  deck.position.y = 0.14;
  g.add(deck);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.35, 6), mastMat);
  mast.position.set(0, 0.72, 0);
  g.add(mast);

  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(0.63, 0);
  sailShape.lineTo(0, 1.05);
  sailShape.closePath();
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), sailMat);
  sail.position.set(0.04, 0.28, 0);
  g.add(sail);
  const jib = sail.clone();
  jib.position.x = -0.04;
  jib.rotation.y = Math.PI;
  jib.scale.set(0.9, 0.75, 1);
  g.add(jib);
  const wake = new THREE.Mesh(
    new THREE.RingGeometry(0.77, 0.83, 24, 1, -2.3, 4.6),
    new THREE.MeshBasicMaterial({ color: '#e1fffa', transparent: true, opacity: 0.62, depthWrite: false })
  );
  wake.scale.set(1.6, 0.53, 1);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(-0.45, -0.005, 0);
  g.add(wake);
  return g;
}

function createHotAirBalloon() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#f06449', roughness: 0.6, flatShading: true })
  );
  body.scale.set(0.92, 1.18, 0.92);
  body.position.y = 1.25;
  body.castShadow = true;
  g.add(body);

  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.71, 0.71, 0.26, 12),
    new THREE.MeshStandardMaterial({ color: '#f4c430', roughness: 0.65, flatShading: true })
  );
  band.position.y = 1.25;
  g.add(band);

  const basket = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.28, 0.36),
    new THREE.MeshStandardMaterial({ color: '#9c6644', roughness: 0.85 })
  );
  basket.position.y = 0;
  g.add(basket);

  const ropeMat = new THREE.LineBasicMaterial({ color: '#704b33' });
  [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(([rx, rz]) => {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(rx, 0.14, rz),
      new THREE.Vector3(rx * 1.4, 0.48, rz * 1.4),
    ]);
    g.add(new THREE.Line(geo, ropeMat));
  });

  // Warm burner flame (pulsing when boosted)
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.34, 8),
    new THREE.MeshBasicMaterial({ color: '#ffae2b', transparent: true, opacity: 0.92 })
  );
  flame.position.y = 0.36;
  flame.visible = false;
  g.add(flame);

  // Invisible generous hit sphere for Easter egg click
  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 1.0;
  hit.userData = { interactType: 'egg', eggId: 'balloon' };
  g.add(hit);
  return { group: g, hit, flame };
}

function createBird() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#fffdf7' });
  const wingGeo = new THREE.BoxGeometry(0.32, 0.03, 0.1);
  const left = new THREE.Mesh(wingGeo, mat);
  left.position.x = -0.15;
  const right = new THREE.Mesh(wingGeo, mat);
  right.position.x = 0.15;
  g.add(left, right);
  return { group: g, left, right };
}

export function buildOceanEnvironment(initialPeriod, { isMobile = false } = {}) {
  const root = new THREE.Group();
  root.name = 'OceanEnvironment';

  // ── Sky Gradient Dome ──
  const skyUniforms = {
    topColor: { value: new THREE.Color(initialPeriod.skyTop) },
    midColor: { value: new THREE.Color(initialPeriod.skyMid) },
    bottomColor: { value: new THREE.Color(initialPeriod.skyBottom) },
  };
  const skyGeo = new THREE.SphereGeometry(95, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = h > 0.0
          ? mix(midColor, topColor, pow(clamp(h * 1.4, 0.0, 1.0), 0.7))
          : mix(midColor, bottomColor, clamp(-h * 2.5, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.renderOrder = 1;
  root.add(skyDome);

  // ── Twinkling Starfield (visible at dusk & night) ──
  const starCount = isMobile ? 90 : 180;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.18 + Math.random() * 0.82);
    const r = 68;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 4;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#fff6d6',
    size: isMobile ? 0.85 : 1.0,
    transparent: true,
    opacity: initialPeriod.starOpacity,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  root.add(stars);

  // ── Stylized Wave Ocean Plane ──
  const oceanSegs = isMobile ? 28 : 44;
  const oceanGeo = new THREE.PlaneGeometry(50, 50, oceanSegs, oceanSegs);
  oceanGeo.rotateX(-Math.PI / 2);
  const sea = oceanGeo.attributes.position;
  const tint = [];
  // Concentrate the wave grid in the visible shallows. Stretch only the
  // outermost row to cover the far corners on very tall/wide screens.
  for (let i = 0; i < sea.count; i++) {
    let x = sea.getX(i);
    let z = sea.getZ(i);
    if (Math.abs(x) >= 25) x *= 3;
    if (Math.abs(z) >= 25) z *= 3;
    sea.setXYZ(i, x, 0, z);
    const distance = Math.hypot(x * 0.92, z) + 0.7 * Math.cos(x + z);
    const shoal = 1 - THREE.MathUtils.smoothstep(distance, 6.5, 13.8);
    tint.push(0.24 + 0.65 * shoal, 0.52 + 0.64 * shoal, 0.65 + 0.32 * shoal);
  }
  oceanGeo.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  sea.setUsage(THREE.DynamicDrawUsage);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPeriod.oceanShallow),
    roughness: 0.56,
    metalness: 0.06,
    vertexColors: true,
    flatShading: true,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.y = -0.25;
  ocean.receiveShadow = true;
  root.add(ocean);

  // Short, tapered flecks of sunlight scattered across the waves, drawn
  // together to avoid adding a draw call for each reflection.
  const glints = [];
  for (let i = 1; i <= (isMobile ? 48 : 100); i++) {
    const a = i * 2.4;
    const r = 7.4 + (i % 17) * 0.58;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const d = 0.045 + (i % 6) * 0.025;
    glints.push(x - d, 0, z + d, x + d, 0, z - d, x, 0, z - 0.05);
  }
  const fleckGeo = new THREE.BufferGeometry();
  fleckGeo.setAttribute('position', new THREE.Float32BufferAttribute(glints, 3));
  const flecks = new THREE.Mesh(fleckGeo, new THREE.MeshBasicMaterial({
    color: '#d3ffff', transparent: true, opacity: 0.55, depthWrite: false,
  }));
  flecks.position.y = -0.17;
  root.add(flecks);

  // ── Drifting Clouds ──
  const clouds = [];
  const cloudSpecs = isMobile
    ? [
        { pos: [-12, 8.8, -11], s: 1.05, speed: 0.18 },
        { pos: [11, 9.2, -10], s: 1.15, speed: 0.16 },
        { pos: [0, 9.8, -15], s: 1.3, speed: 0.13 },
      ]
    : [
        { pos: [-14, 8.8, -11], s: 1.15, speed: 0.18 },
        { pos: [12, 9.0, -9.5], s: 1.2, speed: 0.15 },
        { pos: [0, 9.8, -15], s: 1.4, speed: 0.12 },
        { pos: [-14, 7.6, -2.5], s: 0.9, speed: 0.16 },
        { pos: [14, 7.8, 1.5], s: 0.95, speed: 0.14 },
      ];
  cloudSpecs.forEach((spec, i) => {
    const c = createCloud(spec.s);
    c.position.set(...spec.pos);
    c.userData = { speed: spec.speed, baseY: spec.pos[1], phase: i * 1.4 };
    root.add(c);
    clouds.push(c);
  });

  // ── Orbiting Sailboat + Second Calm Dinghy ──
  const sailboat = createSailboat();
  root.add(sailboat);

  const dinghy = createSailboat();
  dinghy.scale.setScalar(0.68);
  dinghy.position.set(-5.8, -0.16, 7.6);
  root.add(dinghy);

  // ── Floating Hot Air Balloon (interactive Easter egg) ──
  const balloon = createHotAirBalloon();
  balloon.group.position.set(7.4, 5.6, -2.0);
  balloon.boost = 0;
  root.add(balloon.group);

  // ── Soaring Seagulls ──
  const birds = [];
  const birdCount = isMobile ? 3 : 5;
  for (let i = 0; i < birdCount; i += 1) {
    const b = createBird();
    b.radius = 5.4 + i * 1.15;
    b.height = 5.6 + (i % 3) * 0.85;
    b.speed = 0.26 + i * 0.04;
    b.phase = i * 1.35;
    root.add(b.group);
    birds.push(b);
  }

  // ── Soft Golden Floating Fireflies / Ambient Motes ──
  const moteCount = isMobile ? 24 : 46;
  const motePos = new Float32Array(moteCount * 3);
  const moteBase = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i += 1) {
    const x = (Math.random() - 0.5) * 18;
    const y = 1.2 + Math.random() * 5.2;
    const z = (Math.random() - 0.5) * 15;
    motePos[i * 3] = moteBase[i * 3] = x;
    motePos[i * 3 + 1] = moteBase[i * 3 + 1] = y;
    motePos[i * 3 + 2] = moteBase[i * 3 + 2] = z;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: '#ffe699',
    size: 0.2,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  root.add(motes);

  const tmpTop = new THREE.Color();
  const tmpMid = new THREE.Color();
  const tmpBot = new THREE.Color();
  const tmpShallow = new THREE.Color();
  const tmpDeep = new THREE.Color();
  let staticPoseReady = false;

  function triggerBalloonBoost() {
    balloon.boost = 2.6;
  }

  function update(elapsed, dt, period, reducedMotion = false) {
    const k = Math.min(1, dt * 2.2);
    skyUniforms.topColor.value.lerp(tmpTop.set(period.skyTop), k);
    skyUniforms.midColor.value.lerp(tmpMid.set(period.skyMid), k);
    skyUniforms.bottomColor.value.lerp(tmpBot.set(period.skyBottom), k);
    oceanMat.color.lerp(tmpShallow.set(period.oceanShallow).lerp(tmpDeep.set(period.oceanDeep), 0.12), k);
    starMat.opacity = THREE.MathUtils.lerp(starMat.opacity, period.starOpacity, k);
    moteMat.opacity = THREE.MathUtils.lerp(moteMat.opacity, period.isDark ? 0.92 : 0.42, k);

    flecks.material.opacity = (period.isDark ? 0.12 : 0.56) + (reducedMotion ? 0 : Math.sin(elapsed * 1.9) * 0.055);
    if (staticPoseReady && reducedMotion && balloon.boost <= 0) return;
    staticPoseReady = reducedMotion;
    if (reducedMotion) elapsed = 0;
    flecks.position.x = Math.sin(elapsed * 0.77) * 0.24;

    // Flat shading derives its normals from screen-space derivatives.
    // No CPU normal rebuild or per-frame normal upload is needed.
    for (let i = 0; i < sea.count; i += 1) {
      const x = sea.getX(i);
      const z = sea.getZ(i);
      const wave =
        Math.sin(x * 1.35 + z * 0.48 + elapsed * 1.15) * 0.036 +
        Math.cos(z * 1.17 - x * 0.28 + elapsed * 0.92) * 0.031;
      sea.setY(i, wave);
    }
    sea.needsUpdate = true;

    // Clouds drift
    clouds.forEach((c) => {
      if (!reducedMotion) c.position.x += c.userData.speed * dt;
      if (c.position.x > 18) c.position.x = -18;
      c.position.y = c.userData.baseY + Math.sin(elapsed * 0.5 + c.userData.phase) * 0.16;
    });

    // Sailboat gentle cruise in southern ocean
    const boatAngle = 2.08 - elapsed * 0.066;
    const bx = Math.cos(boatAngle) * 12.7;
    const bz = Math.sin(boatAngle) * 10 + 1.85;
    sailboat.position.set(bx, -0.14 + Math.sin(elapsed * 2.1) * 0.05, bz);
    sailboat.rotation.y = Math.atan2(10 * Math.cos(boatAngle), 12.7 * Math.sin(boatAngle));
    sailboat.rotation.z = Math.sin(elapsed * 1.95) * 0.07;

    // Second calm dinghy drifting in southwestern lagoon (staggered phase)
    const dinghyAngle = elapsed * 0.055 + 2.4;
    dinghy.position.set(
      -5.8 + Math.cos(dinghyAngle) * 0.9,
      -0.16 + Math.sin(elapsed * 1.85 + 1.9) * 0.045,
      7.6 + Math.sin(dinghyAngle) * 0.65
    );
    dinghy.rotation.y = 0.8 + Math.sin(elapsed * 0.4) * 0.35;
    dinghy.rotation.z = Math.sin(elapsed * 1.7 + 1.2) * 0.065;

    // Hot-air balloon bob + gentle horizontal drift + boost flame
    balloon.boost = Math.max(0, balloon.boost - dt * 1.35);
    balloon.group.position.x = 7.4 + Math.sin(elapsed * 0.28) * 0.3;
    balloon.group.position.z = -2 + Math.cos(elapsed * 0.22) * 0.26;
    balloon.group.position.y = 5.6 + Math.sin(elapsed * 0.82 + 0.5) * 0.36 + balloon.boost;
    balloon.group.rotation.y = elapsed * 0.2;
    if (balloon.flame) {
      const firing = balloon.boost > 0.12 || Math.sin(elapsed * 0.75) > 0.92;
      balloon.flame.visible = firing;
      if (firing) {
        const pulse = 0.85 + Math.sin(elapsed * 26) * 0.28 + balloon.boost * 0.22;
        balloon.flame.scale.set(0.85 + pulse * 0.15, pulse, 0.85 + pulse * 0.15);
      }
    }

    // Birds circle with staggered flap-and-glide rhythm (4 flaps, then smooth glide)
    birds.forEach((b) => {
      const a = elapsed * b.speed + b.phase;
      b.group.position.set(
        Math.cos(a) * b.radius,
        b.height + Math.sin(elapsed * 1.45 + b.phase) * 0.24,
        Math.sin(a) * b.radius
      );
      b.group.rotation.y = -a;
      const cycle = (elapsed + b.phase * 1.7) % 4.6;
      const flap = cycle < 2.1 ? Math.sin(cycle * 11.8) * 0.48 : 0.14 + Math.sin(elapsed * 1.8 + b.phase) * 0.05;
      b.left.rotation.z = flap;
      b.right.rotation.z = -flap;
    });

    // Floating ambient motes
    const mp = moteGeo.attributes.position;
    for (let i = 0; i < moteCount; i += 1) {
      mp.setY(i, moteBase[i * 3 + 1] + Math.sin(elapsed * 0.8 + i) * 0.35);
      mp.setX(i, moteBase[i * 3] + Math.cos(elapsed * 0.55 + i * 0.7) * 0.25);
    }
    mp.needsUpdate = true;
    stars.rotation.y = elapsed * 0.008;
  }

  return { group: root, balloonHit: balloon.hit, triggerBalloonBoost, update };
}
