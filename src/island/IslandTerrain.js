import * as THREE from 'three';

function organicRadius(angle, baseRx, baseRz, seed = 1.0) {
  const wobble =
    1 +
    0.11 * Math.sin(angle * 2 + seed * 1.3) +
    0.08 * Math.cos(angle * 3 - seed * 0.7) +
    0.05 * Math.sin(angle * 5 + seed * 2.1);
  return {
    x: Math.cos(angle) * baseRx * wobble,
    z: Math.sin(angle) * baseRz * wobble,
  };
}

function createOrganicSlabGeometry(rx, rz, height, segments, seed, topTaper = 1, bottomTaper = 0.92, bevel = 0.14) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    const p = organicRadius(a, rx, rz, seed);
    if (i === 0) shape.moveTo(p.x, p.z);
    else shape.lineTo(p.x, p.z);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: segments,
  });
  geo.rotateX(Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(-y / Math.max(0.001, height), 0, 1);
    const scale = THREE.MathUtils.lerp(topTaper, bottomTaper, t);
    pos.setX(i, pos.getX(i) * scale);
    pos.setZ(i, pos.getZ(i) * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

function createFloatingUnderside(rx, rz, depth, segments, seed) {
  const geo = new THREE.ConeGeometry(1, depth, segments, 4, false);
  geo.rotateX(Math.PI);
  geo.translate(0, -depth / 2, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.001) {
      const angle = Math.atan2(z, x);
      const t = THREE.MathUtils.clamp(-y / depth, 0, 1);
      const p = organicRadius(angle, rx, rz, seed);
      const step = 1 - Math.pow(t, 1.35) * 0.9 + Math.sin(t * 10 + angle * 2) * 0.055 * (1 - t);
      pos.setX(i, p.x * step);
      pos.setZ(i, p.z * step);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function addShadow(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

// Taper broken foam streaks along the same contours as the land.
function shoreline(rx, rz, seed, mat) {
  const positions = [];
  const indices = [];
  const segments = 96;
  for (let i = 0; i <= segments; i++) {
    const angle = i * 2 * Math.PI / segments;
    const point = organicRadius(angle, rx, rz, seed);
    const t = 1.035 + Math.sin(angle * 6) * 0.012;
    const width = Math.max(0, 0.007 + 0.011 * Math.sin(11 * angle) + 0.008 * Math.cos(7 * angle));
    positions.push(point.x * t, 0, point.z * t, point.x * (t + width), 0, point.z * (t + width));
    const n = i * 2;
    if (i > 0) indices.push(n - 2, n, n - 1, n - 1, n, n + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  return new THREE.Mesh(geometry, mat);
}

function makePathStones(points, y, mat, group, radius = 0.24) {
  const stoneGeo = new THREE.CylinderGeometry(radius, radius * 1.12, 0.08, 7);
  const matrices = [];
  const stone = new THREE.Object3D();
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x1, z1] = points[i];
    const [x2, z2] = points[i + 1];
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(2, Math.floor(dist / 0.56));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const jitterX = Math.sin(i * 11 + s * 3.7) * 0.1;
      const jitterZ = Math.cos(i * 7 + s * 5.1) * 0.1;
      stone.position.set(THREE.MathUtils.lerp(x1, x2, t) + jitterX, y, THREE.MathUtils.lerp(z1, z2, t) + jitterZ);
      stone.scale.set(0.82 + ((s * 3) % 4) * 0.12, 1, 0.72 + ((s * 5) % 4) * 0.11);
      stone.rotation.y = (i + s) * 0.9;
      stone.updateMatrix();
      matrices.push(stone.matrix.clone());
    }
  }
  const stones = addShadow(new THREE.InstancedMesh(stoneGeo, mat, matrices.length), false, true);
  matrices.forEach((matrix, i) => stones.setMatrixAt(i, matrix));
  group.add(stones);
}

export function buildIslandTerrain({ isMobile = false } = {}) {
  const root = new THREE.Group();
  root.name = 'IslandTerrain';

  const grassMat = new THREE.MeshStandardMaterial({ color: '#92c24e', roughness: 0.88, metalness: 0.02, flatShading: true });
  const grassHighMat = new THREE.MeshStandardMaterial({ color: '#78b94a', roughness: 0.88, metalness: 0.02, flatShading: true });
  const grassDeepMat = new THREE.MeshStandardMaterial({ color: '#55994a', roughness: 0.9, metalness: 0.02, flatShading: true });
  const sandMat = new THREE.MeshStandardMaterial({ color: '#f4dc9c', roughness: 0.92, metalness: 0.02, flatShading: true });
  const dirtMat = new THREE.MeshStandardMaterial({ color: '#c89566', roughness: 0.92, metalness: 0.02, flatShading: true });
  const rockMat = new THREE.MeshStandardMaterial({ color: '#a57150', roughness: 0.94, metalness: 0.04, flatShading: true });
  const rockDarkMat = new THREE.MeshStandardMaterial({ color: '#705143', roughness: 0.96, metalness: 0.05, flatShading: true });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#e6dcc8', roughness: 0.86, metalness: 0.02, flatShading: true });
  const foamMat = new THREE.MeshBasicMaterial({ color: '#e9fbff', transparent: true, opacity: 0.58, depthWrite: false });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#9c6644', roughness: 0.82, metalness: 0.04 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: '#6f452c', roughness: 0.86, metalness: 0.05 });

  // ── Main Island Base ──
  const mainGroup = new THREE.Group();
  const segs = isMobile ? 22 : 30;
  const mainGrass = addShadow(new THREE.Mesh(createOrganicSlabGeometry(6.8, 6.2, 0.55, segs, 1.4, 1.0, 1.02, 0.16), grassMat));
  mainGrass.position.set(0.3, 0.8, 0.2);
  mainGroup.add(mainGrass);

  const mainRim = addShadow(new THREE.Mesh(createOrganicSlabGeometry(6.95, 6.35, 0.65, segs, 1.4, 1.01, 0.93, 0.1), dirtMat));
  mainRim.position.set(0.3, 0.28, 0.2);
  mainGroup.add(mainRim);

  const mainRock = addShadow(new THREE.Mesh(createFloatingUnderside(6.3, 5.75, 4.1, segs, 1.4), rockMat));
  mainRock.position.set(0.3, -0.32, 0.2);
  mainGroup.add(mainRock);

  const mainTip = addShadow(new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.2, 7), rockDarkMat));
  mainTip.rotation.x = Math.PI;
  mainTip.position.set(0.2, -3.9, 0.1);
  mainGroup.add(mainTip);

  // North cliff terrace (Time Lighthouse)
  const northDirt = addShadow(new THREE.Mesh(createOrganicSlabGeometry(2.65, 2.35, 0.95, 18, 3.2, 0.98, 1.06, 0.12), dirtMat));
  northDirt.position.set(0.1, 1.78, -4.2);
  mainGroup.add(northDirt);

  const northTop = addShadow(new THREE.Mesh(createOrganicSlabGeometry(2.55, 2.25, 0.42, 18, 3.2, 0.97, 1.01, 0.14), grassHighMat));
  northTop.position.set(0.1, 2.18, -4.2);
  mainGroup.add(northTop);

  // Second small step for lighthouse stairs
  const northStep = addShadow(new THREE.Mesh(createOrganicSlabGeometry(1.5, 1.15, 0.48, 14, 5.1, 0.98, 1.04, 0.1), grassMat));
  northStep.position.set(0.15, 1.45, -2.35);
  mainGroup.add(northStep);

  // East rolling hill (Thought Forest)
  const eastDirt = addShadow(new THREE.Mesh(createOrganicSlabGeometry(3.0, 2.8, 0.48, 18, 2.6, 0.98, 1.05, 0.1), dirtMat));
  eastDirt.position.set(4.5, 1.08, -0.4);
  mainGroup.add(eastDirt);

  const eastTop = addShadow(new THREE.Mesh(createOrganicSlabGeometry(2.9, 2.7, 0.36, 18, 2.6, 0.97, 1.01, 0.12), grassDeepMat));
  eastTop.position.set(4.5, 1.4, -0.4);
  mainGroup.add(eastTop);

  // Southeast golden sandy cove (Memory Bay)
  const baySand = addShadow(new THREE.Mesh(createOrganicSlabGeometry(2.85, 2.3, 0.28, 18, 4.4, 0.98, 1.03, 0.12), sandMat), false, true);
  baySand.position.set(3.45, 0.88, 3.85);
  mainGroup.add(baySand);

  const bayShore = addShadow(new THREE.Mesh(createOrganicSlabGeometry(3.05, 2.48, 0.35, 18, 4.4, 0.98, 1.05, 0.08), dirtMat), false, true);
  bayShore.position.set(3.45, 0.56, 3.85);
  mainGroup.add(bayShore);

  // Southwest flat plaza pad (Whimsical Bazaar)
  const bazaarPad = addShadow(new THREE.Mesh(createOrganicSlabGeometry(2.55, 2.25, 0.22, 16, 6.2, 0.99, 1.02, 0.08), new THREE.MeshStandardMaterial({ color: '#e9cfa4', roughness: 0.88, flatShading: true })), false, true);
  bazaarPad.position.set(-3.75, 0.96, 3.4);
  mainGroup.add(bazaarPad);

  // Central Dock courtyard plaza
  const dockPlaza = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.02, 0.12, 14), stoneMat), false, true);
  dockPlaza.position.set(0, 0.94, 1.25);
  mainGroup.add(dockPlaza);

  // Connecting cobblestone paths
  makePathStones([[0, 0.2], [0.1, -1.6]], 0.97, stoneMat, mainGroup, 0.23);
  makePathStones([[1.2, 0.9], [2.4, 0.1]], 0.97, stoneMat, mainGroup, 0.22);
  makePathStones([[1.0, 2.2], [2.1, 3.1]], 0.97, stoneMat, mainGroup, 0.21);
  makePathStones([[-1.2, 2.0], [-2.5, 2.8]], 0.97, stoneMat, mainGroup, 0.22);
  makePathStones([[-1.6, 0.4], [-3.8, -0.5], [-5.5, -1.15]], 0.97, stoneMat, mainGroup, 0.2);

  // Little rocky cliff boulders around edges
  const boulderGeo = new THREE.DodecahedronGeometry(0.42, 0);
  const boulderCoords = [
    [-2.4, 1.0, -4.4, 1.1],
    [2.7, 1.05, -4.1, 0.9],
    [-5.8, 0.92, 1.1, 1.2],
    [6.1, 0.9, 1.8, 0.85],
    [-1.8, 0.95, 5.1, 0.9],
    [1.6, 0.9, 5.3, 0.72],
    [-3.1, 1.0, -2.5, 0.68],
  ];
  boulderCoords.forEach(([x, y, z, s], i) => {
    const b = addShadow(new THREE.Mesh(boulderGeo, i % 2 === 0 ? rockMat : rockDarkMat));
    b.position.set(x, y, z);
    b.scale.set(s * 1.15, s * 0.72, s);
    b.rotation.set(i * 0.5, i * 1.1, i * 0.3);
    mainGroup.add(b);
  });

  // Shoreline foam ring around main island
  const foamRing = shoreline(6.95, 6.35, 1.4, foamMat);
  foamRing.position.set(0.3, -0.11, 0.2);
  mainGroup.add(foamRing);

  root.add(mainGroup);

  // ── West Detached Mist Vault Island ──
  const mistIslet = new THREE.Group();
  mistIslet.name = 'MistIsletTerrain';
  mistIslet.position.set(-8.6, 0, -1.7);

  const mistTop = addShadow(new THREE.Mesh(createOrganicSlabGeometry(2.3, 2.05, 0.42, 16, 8.7, 0.99, 1.03, 0.12), new THREE.MeshStandardMaterial({ color: '#4d7c78', roughness: 0.88, flatShading: true })));
  mistTop.position.y = 0.92;
  mistIslet.add(mistTop);

  const mistRim = addShadow(new THREE.Mesh(createOrganicSlabGeometry(2.38, 2.12, 0.5, 16, 8.7, 1.0, 0.92, 0.08), rockDarkMat));
  mistRim.position.y = 0.46;
  mistIslet.add(mistRim);

  const mistUnder = addShadow(new THREE.Mesh(createFloatingUnderside(2.1, 1.85, 2.4, 14, 8.7), rockDarkMat));
  mistUnder.position.y = -0.02;
  mistIslet.add(mistUnder);

  const mistFoam = shoreline(2.38, 2.12, 8.7, foamMat);
  mistFoam.position.y = -0.14;
  mistFoam.position.x = mistIslet.position.x;
  mistFoam.position.z = mistIslet.position.z;
  root.add(mistFoam);

  root.add(mistIslet);

  // ── Drawbridge to Mist Island (partially incomplete when locked) ──
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(-6.05, 0.98, -1.35);
  bridgeGroup.rotation.y = -0.22;
  const bridgePlanks = [];
  const plankGeo = new THREE.BoxGeometry(0.42, 0.08, 1.05);
  const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.58, 6);
  for (let i = 0; i < 6; i += 1) {
    const plank = addShadow(new THREE.Mesh(plankGeo, i % 2 === 0 ? woodMat : woodDarkMat));
    plank.position.set(i * -0.46 + 0.4, 0, 0);
    plank.userData.baseY = 0;
    plank.userData.alwaysVisible = i < 2;
    bridgeGroup.add(plank);
    bridgePlanks.push(plank);
  }
  [0.45, -1.9].forEach((px) => {
    [-0.5, 0.5].forEach((pz) => {
      const post = addShadow(new THREE.Mesh(postGeo, woodDarkMat));
      post.position.set(px, 0.25, pz);
      bridgeGroup.add(post);
    });
  });
  const bridgeLanternMat = new THREE.MeshStandardMaterial({
    color: '#ffe8a3',
    emissive: '#ffb703',
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
  [-0.5, 0.5].forEach((pz) => {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), bridgeLanternMat);
    orb.position.set(0.45, 0.6, pz);
    bridgeGroup.add(orb);
  });
  root.add(bridgeGroup);

  // ── Distant Floating Mini-Islets for Depth ──
  const miniIslets = [];
  const miniSpecs = isMobile
    ? [
        { pos: [11.6, 0.6, -5.8], r: 1.05, s: 1.9 },
        { pos: [-12.2, 0.8, -5.4], r: 0.9, s: 3.1 },
      ]
    : [
        { pos: [12.0, 0.7, -5.8], r: 1.15, s: 1.9 },
        { pos: [-12.6, 0.9, -4.8], r: 0.95, s: 3.1 },
        { pos: [11.4, 0.3, 6.4], r: 0.85, s: 4.7 },
        { pos: [-17.2, 0.6, 3.2], r: 0.95, s: 6.3 },
      ];
  const miniFoliageMat = new THREE.MeshStandardMaterial({ color: '#4c9e52', roughness: 0.88, flatShading: true });
  miniSpecs.forEach((spec, idx) => {
    const g = new THREE.Group();
    g.position.set(...spec.pos);
    g.userData.baseY = spec.pos[1];
    g.userData.phase = idx * 1.7;
    const top = new THREE.Mesh(createOrganicSlabGeometry(spec.r, spec.r * 0.88, 0.26, 10, spec.s, 1, 1, 0.06), grassHighMat);
    const bot = new THREE.Mesh(createFloatingUnderside(spec.r * 0.95, spec.r * 0.84, spec.r * 1.25, 8, spec.s), rockMat);
    bot.position.y = -0.22;
    g.add(top, bot);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.42, 5), woodMat);
    trunk.position.y = 0.25;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 6), miniFoliageMat);
    crown.position.y = 0.76;
    g.add(trunk, crown);
    root.add(g);
    miniIslets.push(g);
  });

  function update(elapsed, { unlocked = false, dt = 0.016, isDark = false } = {}) {
    const pulse = 1 + Math.sin(elapsed * 1.45) * 0.018;
    foamRing.scale.setScalar(pulse);
    foamMat.opacity = (isDark ? 0.24 : 0.68) + Math.sin(elapsed * 1.9) * 0.12;
    mistFoam.scale.setScalar(pulse);
    mistIslet.position.y = Math.sin(elapsed * 0.85 + 1.2) * 0.12;

    miniIslets.forEach((m) => {
      m.position.y = m.userData.baseY + Math.sin(elapsed * 0.75 + m.userData.phase) * 0.18;
    });

    const targetLantern = unlocked ? 1.8 : 0.1;
    bridgeLanternMat.emissiveIntensity = THREE.MathUtils.lerp(bridgeLanternMat.emissiveIntensity, targetLantern, Math.min(1, dt * 4));
    bridgePlanks.forEach((plank, i) => {
      if (plank.userData.alwaysVisible) return;
      const targetY = unlocked ? 0 : -1.1 - i * 0.12;
      const targetRot = unlocked ? 0 : (i % 2 === 0 ? 0.35 : -0.35);
      plank.position.y = THREE.MathUtils.lerp(plank.position.y, targetY, Math.min(1, dt * 3.5));
      plank.rotation.z = THREE.MathUtils.lerp(plank.rotation.z, targetRot, Math.min(1, dt * 3.5));
      plank.visible = unlocked || plank.position.y > -1.05;
    });
  }

  return { group: root, mistIslet, update };
}
