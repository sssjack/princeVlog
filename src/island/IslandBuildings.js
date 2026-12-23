import * as THREE from 'three';

function makeCanvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

function addShadow(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function makePineTree(height = 1.4, color = '#2f7d44') {
  const g = new THREE.Group();
  const trunk = addShadow(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.13, height * 0.34, 6),
      new THREE.MeshStandardMaterial({ color: '#7f4f32', roughness: 0.88 })
    )
  );
  trunk.position.y = height * 0.17;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color, roughness: 0.86, flatShading: true });
  const tiers = [
    { r: 0.56, h: height * 0.42, y: height * 0.44 },
    { r: 0.44, h: height * 0.38, y: height * 0.68 },
    { r: 0.3, h: height * 0.34, y: height * 0.9 },
  ];
  tiers.forEach((t, i) => {
    const cone = addShadow(new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), leafMat));
    cone.position.y = t.y;
    cone.rotation.y = i * 0.5;
    g.add(cone);
  });
  return g;
}

function makeRoundTree(scale = 1, color = '#4fa353') {
  const g = new THREE.Group();
  const trunk = addShadow(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.14, 0.55, 6),
      new THREE.MeshStandardMaterial({ color: '#8a5a3c', roughness: 0.88 })
    )
  );
  trunk.position.y = 0.27;
  g.add(trunk);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.84, flatShading: true });
  const crown = addShadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), mat));
  crown.position.y = 0.82;
  g.add(crown);
  const puff = addShadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), mat));
  puff.position.set(0.28, 0.72, 0.18);
  g.add(puff);
  g.scale.setScalar(scale);
  return g;
}

function makePalmTree() {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#a26b42', roughness: 0.86, flatShading: true });
  for (let i = 0; i < 6; i += 1) {
    const seg = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.08 - i * 0.008, 0.1 - i * 0.008, 0.34, 6), trunkMat));
    seg.position.set(Math.sin(i * 0.22) * 0.26, 0.17 + i * 0.3, Math.cos(i * 0.18) * 0.1);
    seg.rotation.z = -i * 0.09;
    g.add(seg);
  }
  const top = new THREE.Group();
  top.position.set(0.26, 1.9, 0.06);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#3b9b56', roughness: 0.8, flatShading: true });
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const frond = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.92), leafMat));
    frond.position.set(Math.sin(a) * 0.42, -0.06, Math.cos(a) * 0.42);
    frond.rotation.y = a;
    frond.rotation.x = 0.42;
    top.add(frond);
  }
  g.add(top);
  return g;
}

function makeCollectibleToken(exhibitId, color) {
  const g = new THREE.Group();
  g.name = `Collectible-${exhibitId}`;

  const gem = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.65,
    roughness: 0.26,
    metalness: 0.42,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#fff4cc',
    emissive: '#ffd166',
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.35,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.35, metalness: 0.55 });

  if (exhibitId === 'golden-ticket') {
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.055), mainMat);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.25, 0.065), trimMat);
    stripe.position.x = 0.1;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), trimMat);
    star.position.set(-0.08, 0, 0.04);
    gem.add(card, stripe, star);
  } else if (exhibitId === 'mini-camera') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.26, 0.2), darkMat);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.14), trimMat);
    top.position.set(-0.02, 0.16, 0);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.14, 12), mainMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, -0.01, 0.14);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.05, 8), new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#f97316', emissiveIntensity: 0.5 }));
    btn.position.set(-0.13, 0.15, 0.02);
    gem.add(body, top, lens, btn);
  } else if (exhibitId === 'hidden-notebook') {
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.34), mainMat);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.32), trimMat);
    left.position.set(-0.12, 0.05, 0);
    left.rotation.z = 0.35;
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.32), trimMat);
    right.position.set(0.12, 0.05, 0);
    right.rotation.z = -0.35;
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.02), new THREE.MeshStandardMaterial({ color: '#e55c38', emissive: '#e55c38', emissiveIntensity: 0.45 }));
    ribbon.position.set(0, -0.04, 0.16);
    gem.add(spine, left, right, ribbon);
  } else if (exhibitId === 'mist-key') {
    const brass = new THREE.MeshStandardMaterial({ color: '#f5b82e', emissive: '#14b8a6', emissiveIntensity: 0.5, roughness: 0.25, metalness: 0.65 });
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.036, 8, 16), brass);
    bow.position.y = 0.16;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 8), brass);
    shaft.position.y = -0.1;
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.04), brass);
    tooth1.position.set(0.06, -0.2, 0);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.04), brass);
    tooth2.position.set(0.05, -0.12, 0);
    gem.add(bow, shaft, tooth1, tooth2);
  } else if (exhibitId === 'flashlight-2024') {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.34, 10), mainMat);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.08, 0.13, 10), darkMat);
    head.position.y = 0.2;
    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
    bulb.rotation.x = -Math.PI / 2;
    bulb.position.y = 0.27;
    const glow = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.28, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })
    );
    glow.rotation.x = Math.PI;
    glow.position.y = 0.41;
    gem.rotation.z = -0.42;
    gem.add(barrel, head, bulb, glow);
  } else {
    gem.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mainMat));
  }
  g.add(gem);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.026, 6, 20),
    new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.85 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.18;
  g.add(ring);

  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.userData = { interactType: 'treasure', exhibitId };
  g.add(hit);
  return { group: g, gem, ring, hit, exhibitId };
}

function makeHitBox(w, h, d, zoneId, yOffset = h / 2) {
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = yOffset;
  hit.userData = { interactType: 'zone', zoneId };
  return hit;
}

export function buildIslandBuildings({ isMobile = false } = {}) {
  const root = new THREE.Group();
  root.name = 'IslandBuildings';

  const zoneGroups = {};
  const zoneHits = [];
  const windowMats = [];
  const swayingTrees = [];
  const floatingBooks = [];
  const collectibles = [];
  const extraHits = [];

  const creamMat = new THREE.MeshStandardMaterial({ color: '#fbf4e4', roughness: 0.74 });
  const warmWallMat = new THREE.MeshStandardMaterial({ color: '#f5e4c3', roughness: 0.78 });
  const coralMat = new THREE.MeshStandardMaterial({ color: '#eb5d30', roughness: 0.72, flatShading: true });
  const coralDarkMat = new THREE.MeshStandardMaterial({ color: '#c44225', roughness: 0.68 });
  const tealMat = new THREE.MeshStandardMaterial({ color: '#1b8a85', roughness: 0.68 });
  const slateMat = new THREE.MeshStandardMaterial({ color: '#334e68', roughness: 0.7 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f2b705', roughness: 0.34, metalness: 0.5 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#9c6644', roughness: 0.82 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: '#6b4228', roughness: 0.86 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#2b3440', roughness: 0.5, metalness: 0.6 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 });
  const makeWindowMat = (color = '#ffd470', staggerIdx = windowMats.length) => {
    const m = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.15,
      roughness: 0.25,
      metalness: 0.1,
    });
    m.userData = {
      delay: (staggerIdx % 8) * 0.22,
      phase: staggerIdx * 1.37,
    };
    windowMats.push(m);
    return m;
  };
  const winMat = makeWindowMat('#ffd269', 0);
  const winBlueMat = makeWindowMat('#8be3ff', 2);

  // =========================================================================
  // A. 中央码头 (Central Dock)
  // =========================================================================
  const dock = new THREE.Group();
  dock.position.set(0, 1.0, 1.25);

  // Museum Entrance Pavilion
  const musBase = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 1.4), creamMat));
  musBase.position.set(0, 0.58, -0.45);
  dock.add(musBase);

  const musRoof = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 1.68, 0.65, 4), coralMat));
  musRoof.rotation.y = Math.PI / 4;
  musRoof.scale.set(1.02, 1, 0.74);
  musRoof.position.set(0, 1.52, -0.45);
  dock.add(musRoof);
  const eaves = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.09, 1.75), woodDarkMat));
  eaves.position.set(0, 1.15, -0.45);
  dock.add(eaves);

  // Front columns & arched entry
  [-0.72, -0.38, 0.38, 0.72].forEach((cx) => {
    const col = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.0, 8), whiteMat));
    col.position.set(cx, 0.52, 0.3);
    dock.add(col);
  });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.08), winMat);
  door.position.set(0, 0.36, 0.25);
  dock.add(door);
  [-0.76, -0.2].forEach((z) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.49, 0.27), winMat);
    pane.position.set(1, 0.58, z);
    dock.add(pane);
  });

  // Crisp "MUSEUM OF MY LIFE" signboard
  const signTex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#1b3545';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f2b705';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 21px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MUSEUM OF MY LIFE', w / 2, h / 2 + 1);
  });
  const signBoard = addShadow(
    new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 0.09), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 }))
  );
  signBoard.position.set(0, 1.06, 0.44);
  dock.add(signBoard);

  // Wooden directional signpost
  const post = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.95, 6), woodDarkMat));
  post.position.set(1.38, 0.48, 0.45);
  dock.add(post);
  [
    { y: 0.78, rot: 0.3, col: '#e55c38' },
    { y: 0.62, rot: -2.6, col: '#1b8a85' },
  ].forEach((a) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.11, 0.04), new THREE.MeshStandardMaterial({ color: a.col, roughness: 0.7 }));
    blade.position.set(1.38 + Math.cos(a.rot) * 0.2, a.y, 0.45 + Math.sin(a.rot) * 0.2);
    blade.rotation.y = -a.rot;
    dock.add(blade);
  });

  // Ticket desk & tiny striped umbrella (left side)
  const desk = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.42), woodMat));
  desk.position.set(-1.35, 0.18, 0.55);
  desk.rotation.y = 0.25;
  dock.add(desk);
  const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.92, 6), woodDarkMat);
  umbPole.position.set(-1.55, 0.46, 0.35);
  dock.add(umbPole);
  const umbTop = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.2, 8), goldMat));
  umbTop.position.set(-1.55, 0.92, 0.35);
  dock.add(umbTop);

  // Noticeboard
  const noticeTex = makeCanvasTexture(128, 96, (ctx, w, h) => {
    ctx.fillStyle = '#c89566';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(10, 12, 46, 36);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(66, 16, 48, 42);
    ctx.fillStyle = '#fecaca';
    ctx.fillRect(22, 56, 42, 28);
  });
  const notice = addShadow(
    new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.5, 0.06), new THREE.MeshStandardMaterial({ map: noticeTex, roughness: 0.8 }))
  );
  notice.position.set(1.22, 0.66, -0.25);
  notice.rotation.y = -0.35;
  dock.add(notice);
  const noticeHit = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
  noticeHit.position.set(1.22, 0.66, -0.2);
  noticeHit.userData = { interactType: 'egg', eggId: 'notice' };
  dock.add(noticeHit);
  extraHits.push(noticeHit);
  [-0.24, 0.24].forEach((nx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 5), woodDarkMat);
    leg.position.set(1.22 + nx * 0.9, 0.22, -0.25 + nx * 0.35);
    dock.add(leg);
  });

  // Keep the landing and boat still when the pavilion lifts on hover.
  const pier = new THREE.Group();
  pier.position.set(0, 0.95, 5.8);
  const boards = addShadow(new THREE.InstancedMesh(new THREE.BoxGeometry(1.72, 0.1, 0.36), woodMat, 7));
  for (let i = 0; i < boards.count; i += 1) {
    boards.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 0, i * 0.38));
    boards.setColorAt(i, new THREE.Color(i % 2 ? '#fae3cc' : '#ffffff'));
  }
  const piles = addShadow(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.1, 1.64, 8), woodDarkMat, 6));
  [-0.75, 0.75].forEach((px, side) => {
    [0.22, 1.15, 2.23].forEach((pz, i) => {
      piles.setMatrixAt(side * 3 + i, new THREE.Matrix4().makeTranslation(px, -0.6, pz));
    });
  });
  pier.add(boards, piles);
  root.add(pier);

  // Small moored rowboat next to pier
  const rowboat = new THREE.Group();
  rowboat.position.set(1.68, -0.12, 7.65);
  rowboat.rotation.y = 0.35;
  const rbHull = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.48), coralMat));
  const rbSeat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.44), creamMat);
  rbSeat.position.y = 0.08;
  const rbLantern = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), winMat);
  rbLantern.position.set(0.36, 0.2, 0);
  rowboat.add(rbHull, rbSeat, rbLantern);
  root.add(rowboat);

  const dockHit = makeHitBox(3.4, 2.2, 2.7, 'dock', 1.1);
  dock.add(dockHit);
  zoneGroups.dock = dock;
  zoneHits.push(dockHit);
  root.add(dock);

  // Collectible #1: Golden Ticket at dock ticket desk
  const ticketToken = makeCollectibleToken('golden-ticket', '#f59e0b');
  ticketToken.group.position.set(-1.45, 1.72, 1.9);
  ticketToken.baseY = 1.72;
  root.add(ticketToken.group);
  collectibles.push(ticketToken);

  // =========================================================================
  // B. 北方：时间灯塔 (Time Lighthouse)
  // =========================================================================
  const lighthouse = new THREE.Group();
  lighthouse.position.set(0.1, 2.28, -4.25);

  const lhBase = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.18, 0.46, 12), new THREE.MeshStandardMaterial({ color: '#d6cbb8', roughness: 0.88, flatShading: true })));
  lhBase.position.y = 0.23;
  lighthouse.add(lhBase);

  // Alternating cream & coral-red tapered tower bands
  const bands = [
    { rTop: 0.72, rBot: 0.86, h: 0.78, y: 0.85, mat: creamMat },
    { rTop: 0.62, rBot: 0.72, h: 0.68, y: 1.58, mat: coralMat },
    { rTop: 0.53, rBot: 0.62, h: 0.66, y: 2.25, mat: creamMat },
    { rTop: 0.46, rBot: 0.53, h: 0.58, y: 2.87, mat: coralMat },
  ];
  bands.forEach((b) => {
    const seg = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(b.rTop, b.rBot, b.h, 14), b.mat));
    seg.position.y = b.y;
    lighthouse.add(seg);
  });

  // Iron gallery balcony
  const gallery = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.52, 0.14, 14), ironMat));
  gallery.position.y = 3.22;
  lighthouse.add(gallery);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.025, 6, 18), ironMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 3.44;
  lighthouse.add(rail);
  const railPost = new THREE.CylinderGeometry(0.017, 0.017, 0.21, 5);
  const railPosts = new THREE.InstancedMesh(railPost, ironMat, 10);
  for (let i = 0; i < railPosts.count; i++) {
    const a = i * 2 * Math.PI / railPosts.count;
    railPosts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(Math.cos(a) * 0.64, 3.35, Math.sin(a) * 0.64));
  }
  lighthouse.add(railPosts);

  // Glowing glass lantern room
  const lanternMat = makeWindowMat('#ffe082');
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.52, 12), lanternMat);
  lantern.position.y = 3.54;
  lighthouse.add(lantern);

  // Conical dome + brass finial
  const lhDome = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.52, 12), coralDarkMat));
  lhDome.position.y = 4.05;
  lighthouse.add(lhDome);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), goldMat);
  finial.position.y = 4.35;
  lighthouse.add(finial);

  // Rotating volumetric light beam
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 3.55;
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffe58f',
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  [-1, 1].forEach((dir) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 5.8, 14, 1, true), beamMat);
    cone.rotation.z = dir * (Math.PI / 2);
    cone.position.x = dir * 2.95;
    beamPivot.add(cone);
  });
  lighthouse.add(beamPivot);

  // Vintage clock face medallion on front of tower
  const clockTex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#fffdf7';
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40);
      ctx.lineTo(64 + Math.cos(a) * 49, 64 + Math.sin(a) * 49);
      ctx.stroke();
    }
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(64, 30);
    ctx.stroke();
    ctx.strokeStyle = '#dc4a2d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(90, 64);
    ctx.stroke();
  });
  const clockMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16),
    [goldMat, new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.4 }), goldMat]
  );
  clockMesh.rotation.x = Math.PI / 2;
  clockMesh.position.set(0, 2.24, 0.58);
  lighthouse.add(clockMesh);
  const clockHit = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
  clockHit.position.set(0, 2.24, 0.72);
  clockHit.userData = { interactType: 'egg', eggId: 'clock' };
  lighthouse.add(clockHit);
  extraHits.push(clockHit);

  // Adjacent mini glass display pedestals
  [[-1.35, 0.55], [1.32, 0.45]].forEach(([px, pz], idx) => {
    const ped = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.42, 8), creamMat));
    ped.position.set(px, 0.21, pz);
    lighthouse.add(ped);
    const artifact = new THREE.Mesh(
      idx === 0 ? new THREE.OctahedronGeometry(0.11, 0) : new THREE.TorusKnotGeometry(0.08, 0.025, 24, 6),
      idx === 0 ? goldMat : tealMat
    );
    artifact.position.set(px, 0.54, pz);
    lighthouse.add(artifact);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#e0f7ff', transparent: true, opacity: 0.35, roughness: 0.1 })
    );
    dome.position.set(px, 0.42, pz);
    lighthouse.add(dome);
  });

  const lhHit = makeHitBox(3.2, 4.6, 2.8, 'lighthouse', 2.2);
  lighthouse.add(lhHit);
  zoneGroups.lighthouse = lighthouse;
  zoneHits.push(lhHit);
  root.add(lighthouse);

  // Collectible #5: Mist Key near lighthouse
  const keyToken = makeCollectibleToken('mist-key', '#0f766e');
  keyToken.group.position.set(1.55, 3.05, -3.55);
  keyToken.baseY = 3.05;
  root.add(keyToken.group);
  collectibles.push(keyToken);

  // =========================================================================
  // C. 东方：思想森林 (Thought Forest & Library)
  // =========================================================================
  const forest = new THREE.Group();
  forest.position.set(4.55, 1.5, -0.4);

  // Whimsical Forest Library
  const libWall = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.15, 1.18, 10), warmWallMat));
  libWall.position.y = 0.59;
  forest.add(libWall);
  const libRoof = addShadow(new THREE.Mesh(new THREE.ConeGeometry(1.48, 1.05, 10), slateMat));
  libRoof.position.y = 1.66;
  forest.add(libRoof);
  const libDormer = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.62), creamMat));
  libDormer.position.set(-0.62, 1.38, 0.52);
  libDormer.rotation.y = -0.65;
  forest.add(libDormer);
  const libWin = new THREE.Mesh(new THREE.CircleGeometry(0.18, 10), makeWindowMat('#ffd875', 3));
  libWin.position.set(-0.82, 1.38, 0.76);
  libWin.rotation.y = -0.65;
  forest.add(libWin);
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.08), makeWindowMat('#ffd269', 4 + i));
    w.position.set(Math.cos(a) * 1.1, 0.58, Math.sin(a) * 1.1);
    w.rotation.y = -a + Math.PI / 2;
    forest.add(w);
  }
  const chimney = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.58, 0.24), coralDarkMat));
  chimney.position.set(0.55, 1.98, -0.25);
  forest.add(chimney);

  // Soft rising chimney smoke puffs
  const smokePuffs = [];
  const smokeCount = isMobile ? 3 : 5;
  const smokeGeo = new THREE.IcosahedronGeometry(0.11, 1);
  for (let i = 0; i < smokeCount; i += 1) {
    const sm = new THREE.Mesh(
      smokeGeo,
      new THREE.MeshBasicMaterial({ color: '#fff8ec', transparent: true, opacity: 0.5, depthWrite: false })
    );
    sm.position.set(0.55, 2.34, -0.25);
    sm.userData = { phase: i / smokeCount };
    forest.add(sm);
    smokePuffs.push(sm);
  }

  // Orbiting floating open books
  const bookColors = ['#e55c38', '#f2b705', '#2b8cbe'];
  for (let i = 0; i < 3; i += 1) {
    const book = new THREE.Group();
    const coverMat = new THREE.MeshStandardMaterial({ color: bookColors[i], roughness: 0.6 });
    const leftPage = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.34), whiteMat);
    leftPage.position.set(-0.11, 0.03, 0);
    leftPage.rotation.z = 0.28;
    const rightPage = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.34), whiteMat);
    rightPage.position.set(0.11, 0.03, 0);
    rightPage.rotation.z = -0.28;
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.36), coverMat);
    book.add(spine, leftPage, rightPage);
    book.userData = { angle: (i / 3) * Math.PI * 2, radius: 1.55, baseY: 2.05 + i * 0.22 };
    forest.add(book);
    floatingBooks.push(book);
  }

  // Varied pine & round trees
  const treeSpecs = isMobile
    ? [
        [-1.65, -0.95, 'pine', 1.45, '#2b7a4b'],
        [1.55, -1.1, 'pine', 1.65, '#23663e'],
        [1.75, 0.65, 'round', 0.95, '#52b05a'],
        [-1.35, 1.35, 'round', 0.85, '#3f964e'],
        [0.45, -1.7, 'pine', 1.35, '#348c52'],
      ]
    : [
        [-1.65, -0.95, 'pine', 1.45, '#2b7a4b'],
        [1.55, -1.1, 'pine', 1.72, '#23663e'],
        [1.82, 0.65, 'round', 1.0, '#52b05a'],
        [-1.4, 1.38, 'round', 0.88, '#3f964e'],
        [0.45, -1.78, 'pine', 1.4, '#348c52'],
        [-0.7, -1.72, 'round', 0.82, '#62ba64'],
        [1.1, 1.58, 'pine', 1.25, '#2c7d48'],
        [-1.9, 0.25, 'pine', 1.15, '#3d9454'],
      ];
  treeSpecs.forEach(([tx, tz, kind, s, col], i) => {
    const t = kind === 'pine' ? makePineTree(s, col) : makeRoundTree(s, col);
    t.position.set(tx, 0, tz);
    t.userData.phase = i * 0.95;
    forest.add(t);
    swayingTrees.push(t);
  });

  // Glowing mushrooms
  const mushMat = makeWindowMat('#7ef9ff');
  [[-1.1, 0.95], [0.95, 1.15], [-0.3, -1.35]].forEach(([mx, mz]) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.14, 6), creamMat);
    stem.position.set(mx, 0.07, mz);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), mushMat);
    cap.position.set(mx, 0.14, mz);
    forest.add(stem, cap);
  });

  const forestHit = makeHitBox(3.8, 3.0, 3.6, 'forest', 1.5);
  forest.add(forestHit);
  zoneGroups.forest = forest;
  zoneHits.push(forestHit);
  root.add(forest);

  // Collectible #3: Hidden Notebook near Forest Library
  const bookToken = makeCollectibleToken('hidden-notebook', '#15803d');
  bookToken.group.position.set(2.95, 2.22, -0.05);
  bookToken.baseY = 2.22;
  root.add(bookToken.group);
  collectibles.push(bookToken);

  // =========================================================================
  // D. 东南方：记忆海湾 (Memory Bay & Photo Gallery)
  // =========================================================================
  const bay = new THREE.Group();
  bay.position.set(3.45, 0.94, 3.85);

  // Small seaside photo gallery pavilion
  const galBody = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.9, 1.05), creamMat));
  galBody.position.set(-0.55, 0.45, -0.55);
  galBody.rotation.y = -0.3;
  bay.add(galBody);
  const galRoof = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.28), tealMat));
  galRoof.position.set(-0.55, 0.96, -0.55);
  galRoof.rotation.y = -0.3;
  bay.add(galRoof);
  const galWin = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.42, 0.06), winBlueMat);
  galWin.position.set(-0.4, 0.48, -0.04);
  galWin.rotation.y = -0.3;
  bay.add(galWin);

  // Oversized iconic retro film camera sculpture
  const cam = new THREE.Group();
  cam.position.set(0.68, 0.34, 0.35);
  cam.rotation.y = 0.37;
  const camBody = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 0.44), ironMat));
  const camTop = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.16, 0.46), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35, metalness: 0.5 })));
  camTop.position.y = 0.28;
  const camFinder = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.24), ironMat);
  camFinder.position.set(0, 0.4, 0);
  const camLensOuter = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.3, 14), ironMat));
  camLensOuter.rotation.x = Math.PI / 2;
  camLensOuter.position.set(0, -0.02, 0.28);
  const camLensGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.16, 14),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.45, roughness: 0.1, metalness: 0.7 })
  );
  camLensGlass.position.set(0, -0.02, 0.44);
  const shutter = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8), coralMat);
  shutter.position.set(-0.3, 0.4, 0.04);
  cam.add(camBody, camTop, camFinder, camLensOuter, camLensGlass, shutter);
  bay.add(cam);

  // Polaroid display rack
  const rack = new THREE.Group();
  rack.position.set(-0.85, 0, 0.75);
  rack.rotation.y = 0.55;
  [-0.5, 0.5].forEach((rx) => {
    const leg = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.9, 6), woodMat));
    leg.position.set(rx, 0.45, 0);
    rack.add(leg);
  });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.08, 6), woodDarkMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 0.84;
  rack.add(bar);
  ['#f97316', '#0ea5e9', '#10b981'].forEach((pCol, idx) => {
    const frame = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.03), whiteMat));
    frame.position.set((idx - 1) * 0.32, 0.62, 0);
    frame.rotation.z = (idx - 1) * 0.12;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.2), new THREE.MeshBasicMaterial({ color: pCol }));
    pic.position.set(0, 0.03, 0.018);
    frame.add(pic);
    rack.add(frame);
  });
  bay.add(rack);

  // Palm tree
  const palm = makePalmTree();
  palm.position.set(1.38, 0, -0.82);
  palm.userData.phase = 2.4;
  bay.add(palm);
  swayingTrees.push(palm);

  // Seashells
  [[0.1, 1.05], [1.25, 0.92], [-0.15, 0.88]].forEach(([sx, sz], i) => {
    const shell = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 6), new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#fecdd3' : '#fef3c7', roughness: 0.7 }));
    shell.position.set(sx, 0.05, sz);
    shell.rotation.z = 1.2;
    bay.add(shell);
  });

  // Floating glass drift bottle Easter egg in shallow water
  const bottle = new THREE.Group();
  bottle.position.set(5.95, -0.14, 5.45);
  bottle.rotation.z = 0.65;
  const bGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 0.38, 8),
    new THREE.MeshStandardMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.78, roughness: 0.12 })
  );
  const bCork = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 6), woodMat);
  bCork.position.y = 0.22;
  const bHit = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
  bHit.userData = { interactType: 'egg', eggId: 'bottle' };
  bottle.add(bGlass, bCork, bHit);
  root.add(bottle);
  extraHits.push(bHit);

  const bayHit = makeHitBox(3.5, 2.2, 2.8, 'bay', 1.0);
  bay.add(bayHit);
  zoneGroups.bay = bay;
  zoneHits.push(bayHit);
  root.add(bay);

  // Collectible #2: Mini Camera near Memory Bay
  const camToken = makeCollectibleToken('mini-camera', '#0284c7');
  camToken.group.position.set(4.88, 2.02, 4.45);
  camToken.baseY = 2.02;
  root.add(camToken.group);
  collectibles.push(camToken);

  // =========================================================================
  // E. 西南方：不正经集市 (Whimsical Bazaar)
  // =========================================================================
  const bazaar = new THREE.Group();
  bazaar.position.set(-3.75, 1.02, 3.4);

  // Striped market stall 1
  const makeStall = (x, z, rotY, stripeA, stripeB) => {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;
    const counter = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.44, 0.62), creamMat));
    counter.position.y = 0.22;
    sg.add(counter);
    [[-0.5, -0.24], [0.5, -0.24], [-0.5, 0.24], [0.5, 0.24]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.92, 5), woodDarkMat);
      p.position.set(px, 0.46, pz);
      sg.add(p);
    });
    for (let i = 0; i < 4; i += 1) {
      const strip = addShadow(
        new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.86), new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? stripeA : stripeB, roughness: 0.68 }))
      );
      strip.position.set(-0.48 + i * 0.32, 0.96, 0.02);
      strip.rotation.x = 0.18;
      sg.add(strip);
    }
    return sg;
  };
  bazaar.add(makeStall(-0.75, -0.55, 0.45, '#e55c38', '#fff8eb'));
  bazaar.add(makeStall(0.75, 0.72, -0.6, '#f2b705', '#1b8a85'));

  // Miniature rotating Ferris wheel!
  const ferris = new THREE.Group();
  ferris.position.set(0.55, 0, -0.68);
  ferris.rotation.y = 0.38;
  [-0.26, 0.26].forEach((fz) => {
    const legL = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 1.55, 6), whiteMat));
    legL.position.set(-0.32, 0.74, fz);
    legL.rotation.z = -0.22;
    const legR = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 1.55, 6), whiteMat));
    legR.position.set(0.32, 0.74, fz);
    legR.rotation.z = 0.22;
    ferris.add(legL, legR);
  });
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(0, 1.46, 0);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.045, 8, 24), coralMat);
  const rimInner = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.025, 6, 18), goldMat);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), winMat);
  wheelPivot.add(rim, rimInner, hub);

  const gondolas = [];
  const gColors = ['#f97316', '#facc15', '#38bdf8', '#34d399', '#fb7185', '#f59e0b'];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.96, 4), whiteMat);
    spoke.rotation.z = a;
    wheelPivot.add(spoke);
    const car = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.26), new THREE.MeshStandardMaterial({ color: gColors[i], roughness: 0.5 }));
    car.position.set(Math.cos(a) * 0.98, Math.sin(a) * 0.98, 0);
    car.castShadow = true;
    wheelPivot.add(car);
    gondolas.push(car);
  }
  ferris.add(wheelPivot);
  const ferrisHit = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
  ferrisHit.position.set(0, 1.46, 0.35);
  ferrisHit.userData = { interactType: 'egg', eggId: 'ferris' };
  ferris.add(ferrisHit);
  extraHits.push(ferrisHit);
  bazaar.add(ferris);

  // Retro capsule vending machine
  const vend = new THREE.Group();
  vend.position.set(-0.92, 0, 0.68);
  vend.rotation.y = 0.85;
  const vBody = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.96, 0.42), coralMat));
  vBody.position.y = 0.48;
  const vGlass = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.05), winBlueMat);
  vGlass.position.set(0, 0.62, 0.2);
  const vSlot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.05), ironMat);
  vSlot.position.set(0, 0.2, 0.2);
  vend.add(vBody, vGlass, vSlot);
  bazaar.add(vend);

  const bazaarHit = makeHitBox(3.4, 2.8, 3.0, 'bazaar', 1.4);
  bazaar.add(bazaarHit);
  zoneGroups.bazaar = bazaar;
  zoneHits.push(bazaarHit);
  root.add(bazaar);

  // Collectible #9: Night-climb Flashlight near Whimsical Bazaar southwest shore
  const torchToken = makeCollectibleToken('flashlight-2024', '#b91c1c');
  torchToken.group.position.set(-5.15, 1.92, 3.85);
  torchToken.baseY = 1.92;
  root.add(torchToken.group);
  collectibles.push(torchToken);

  // =========================================================================
  // F. 西部：迷雾收藏岛 (Mist Vault Island)
  // =========================================================================
  const mist = new THREE.Group();
  mist.position.set(-8.6, 1.0, -1.7);

  const vaultMat = new THREE.MeshStandardMaterial({ color: '#1e3a4c', roughness: 0.52, metalness: 0.25, flatShading: true });
  const vBase = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.24, 0.28, 8), slateMat));
  vBase.position.y = 0.14;
  mist.add(vBase);
  const vTower = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.94, 1.25, 8), vaultMat));
  vTower.position.y = 0.9;
  mist.add(vTower);
  const vDome = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.86, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), goldMat));
  vDome.position.y = 1.5;
  mist.add(vDome);
  const vDoor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.1), goldMat);
  vDoor.position.set(0.82, 0.64, 0.2);
  vDoor.rotation.y = 1.32;
  mist.add(vDoor);

  const vaultRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.38, 0.04, 8, 28),
    new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: '#f4b41a', emissiveIntensity: 0.45, roughness: 0.3 })
  );
  vaultRing.position.y = 1.65;
  vaultRing.rotation.x = 0.55;
  mist.add(vaultRing);

  // Swirling mist clouds (fade out & drift apart when unlocked)
  const mistClouds = [];
  const mistMat = new THREE.MeshStandardMaterial({ color: '#dceef0', transparent: true, opacity: 0.78, roughness: 1, depthWrite: false, flatShading: true });
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75 + (i % 2) * 0.22, 1), mistMat);
    puff.position.set(Math.cos(a) * 1.45, 0.85 + (i % 3) * 0.35, Math.sin(a) * 1.45);
    puff.userData = { angle: a, baseY: puff.position.y };
    mist.add(puff);
    mistClouds.push(puff);
  }

  const mistHit = makeHitBox(3.4, 3.0, 3.2, 'mist', 1.4);
  mist.add(mistHit);
  zoneGroups.mist = mist;
  zoneHits.push(mistHit);
  root.add(mist);

  // Subtle decorative scatter trees around main island
  const accentTrees = [
    [-2.5, 0.96, -1.75, 'round', 0.72, '#5cb85c'],
    [-3.4, 0.96, -2.55, 'pine', 1.12, '#3a8f50'],
    [2.3, 0.96, -3.15, 'round', 0.76, '#64c265'],
    [-4.9, 0.96, 0.35, 'round', 0.78, '#4ea854'],
    [-2.1, 0.96, 4.75, 'round', 0.62, '#6cc464'],
  ];
  accentTrees.forEach(([x, y, z, kind, s, col], i) => {
    const t = kind === 'pine' ? makePineTree(s, col) : makeRoundTree(s, col);
    t.position.set(x, y, z);
    t.userData.phase = i * 1.3;
    root.add(t);
    swayingTrees.push(t);
  });

  // Base Y storage & active-zone ground highlight halos
  const zoneBaseY = {};
  const zoneHalos = {};
  const haloSpecs = {
    dock: { r: 2.05, color: '#e05a2b' },
    lighthouse: { r: 1.95, color: '#dc4a2d' },
    forest: { r: 2.35, color: '#15803d' },
    bay: { r: 2.1, color: '#0284c7' },
    bazaar: { r: 2.05, color: '#d97706' },
    mist: { r: 1.95, color: '#0f766e' },
  };
  Object.entries(zoneGroups).forEach(([id, grp]) => {
    zoneBaseY[id] = grp.position.y;
    const spec = haloSpecs[id];
    if (spec) {
      const haloMat = new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const halo = new THREE.Mesh(new THREE.RingGeometry(spec.r - 0.16, spec.r, 36), haloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.05;
      grp.add(halo);
      zoneHalos[id] = { mesh: halo, mat: haloMat };
    }
  });

  // Precompute approximate world XZ of trees for travelling wind-wave sway
  swayingTrees.forEach((t) => {
    const parentPos = t.parent ? t.parent.position : { x: 0, z: 0 };
    t.userData.windOffset = (t.position.x + parentPos.x + t.position.z + parentPos.z) * 0.32;
  });

  let clockSpin = 0;
  let ferrisBoost = 0;
  let ferrisAngle = 0;
  let noticeWobble = 0;
  let beamPulse = 0;
  let beamAngle = 0;
  let lastPeriodId = null;
  let periodChangeElapsed = 0;

  function triggerClockSpin() { clockSpin = 2.6; }
  function triggerFerrisBoost() { ferrisBoost = 3.2; }
  function triggerNoticeWobble() { noticeWobble = 1.6; }
  function triggerLighthousePulse() { beamPulse = 2.2; }

  function syncCollectibles(foundSet) {
    collectibles.forEach((c) => {
      const visible = !foundSet.has(c.exhibitId);
      c.group.visible = visible;
      c.hit.visible = false;
    });
  }

  const tmpScale = new THREE.Vector3();

  function update(elapsed, dt, { period, hoveredZone = null, highlightedZone = null, unlocked = false, reducedMotion = false } = {}) {
    if (period.id !== lastPeriodId) {
      lastPeriodId = period.id;
      periodChangeElapsed = elapsed;
    }
    const sinceChange = elapsed - periodChangeElapsed;
    const k = Math.min(1, dt * 3.2);

    // Staggered warm window illumination & gentle night flicker
    windowMats.forEach((m) => {
      const delay = m.userData?.delay || 0;
      const phase = m.userData?.phase || 0;
      const ready = period.windowEmissive <= 0.25 || sinceChange >= delay;
      if (ready) {
        const flicker = period.windowEmissive > 0.6 && !reducedMotion
          ? Math.sin(elapsed * 2.1 + phase) * 0.09
          : 0;
        m.emissiveIntensity = THREE.MathUtils.lerp(m.emissiveIntensity, Math.max(0, period.windowEmissive + flicker), k * 0.85);
      }
    });

    beamPulse = Math.max(0, beamPulse - dt * 1.3);
    const targetBeamOpacity = Math.min(0.68, period.beamOpacity + (beamPulse > 0 ? Math.sin(beamPulse * Math.PI) * 0.28 + 0.16 : 0));
    beamMat.opacity = THREE.MathUtils.lerp(beamMat.opacity, targetBeamOpacity, k * 1.4);

    // Zone hover lift, subtle scale feedback & ground highlight halo
    Object.entries(zoneGroups).forEach(([id, grp]) => {
      const isHovered = hoveredZone === id;
      const isHighlighted = highlightedZone === id;
      const targetScale = isHovered ? 1.055 : isHighlighted ? 1.028 : 1.0;
      const mistBob = id === 'mist' ? Math.sin((reducedMotion ? 0 : elapsed) * 0.85 + 1.2) * 0.12 : 0;
      const targetY = zoneBaseY[id] + mistBob + (isHovered ? 0.18 : isHighlighted ? 0.08 : 0);
      tmpScale.set(targetScale, targetScale, targetScale);
      grp.scale.lerp(tmpScale, Math.min(1, dt * 9));
      grp.position.y = THREE.MathUtils.lerp(grp.position.y, targetY, Math.min(1, dt * 9));

      const halo = zoneHalos[id];
      if (halo) {
        const targetOp = isHovered || isHighlighted ? 0.62 + Math.sin(elapsed * 3.4) * 0.14 : 0;
        halo.mat.opacity = THREE.MathUtils.lerp(halo.mat.opacity, targetOp, Math.min(1, dt * 8));
        const hs = isHovered || isHighlighted ? 1 + Math.sin(elapsed * 2.8) * 0.045 : 0.92;
        halo.mesh.scale.setScalar(hs);
      }
    });

    // Mist Island fog dispersal when unlocked
    const targetMistOpacity = unlocked ? 0.0 : 0.72;
    mistMat.opacity = THREE.MathUtils.lerp(mistMat.opacity, targetMistOpacity, Math.min(1, dt * 2.5));
    mistClouds.forEach((puff) => {
      const a = puff.userData.angle + elapsed * 0.22;
      const spread = unlocked ? 3.2 : 1.42;
      puff.position.x = THREE.MathUtils.lerp(puff.position.x, Math.cos(a) * spread, Math.min(1, dt * 3));
      puff.position.z = THREE.MathUtils.lerp(puff.position.z, Math.sin(a) * spread, Math.min(1, dt * 3));
      puff.visible = mistMat.opacity > 0.02;
    });

    if (reducedMotion) return;

    // Slower, grander lighthouse beam spin (speeds up softly during time-warp pulse)
    beamAngle += dt * (0.46 + beamPulse * 0.95);
    beamPivot.rotation.y = beamAngle;

    // Clock spin Easter egg
    if (clockSpin > 0) {
      clockSpin = Math.max(0, clockSpin - dt);
      clockMesh.rotation.y -= dt * (4.5 * (clockSpin / 2.6) + 1.2);
    }

    // Noticeboard wobble Easter egg
    if (noticeWobble > 0) {
      noticeWobble = Math.max(0, noticeWobble - dt);
      notice.rotation.z = Math.sin(noticeWobble * 22) * 0.16 * (noticeWobble / 1.6);
    } else {
      notice.rotation.z = THREE.MathUtils.lerp(notice.rotation.z, 0, Math.min(1, dt * 8));
    }

    // Ferris wheel rotation (with smooth boost egg; gondolas stay upright)
    ferrisBoost = Math.max(0, ferrisBoost - dt);
    const wheelSpeed = 0.4 + (ferrisBoost > 0 ? Math.min(1, ferrisBoost / 0.8) * 1.45 : 0);
    ferrisAngle += dt * wheelSpeed;
    wheelPivot.rotation.z = ferrisAngle;
    gondolas.forEach((car) => {
      car.rotation.z = -ferrisAngle;
    });

    // Floating books orbit library
    floatingBooks.forEach((book, i) => {
      const a = book.userData.angle + elapsed * 0.52;
      book.position.set(
        Math.cos(a) * book.userData.radius,
        book.userData.baseY + Math.sin(elapsed * 1.85 + i * 2) * 0.14,
        Math.sin(a) * book.userData.radius
      );
      book.rotation.y = -a + Math.PI / 2;
      book.rotation.x = Math.sin(elapsed * 1.45 + i) * 0.18;
    });

    // Chimney smoke puffs rising & drifting softly
    smokePuffs.forEach((sm) => {
      const t = (elapsed * 0.24 + sm.userData.phase) % 1;
      sm.position.set(
        0.55 + Math.sin(t * 4.5 + elapsed * 0.5) * 0.12 + t * 0.28,
        2.32 + t * 1.25,
        -0.25 + Math.cos(t * 3.8) * 0.08
      );
      const sc = 0.55 + t * 1.35;
      sm.scale.setScalar(sc);
      sm.material.opacity = Math.sin(t * Math.PI) * 0.42;
    });

    // Travelling wind-wave tree sway (staggered across island coordinates)
    swayingTrees.forEach((t) => {
      const wave = Math.sin(elapsed * 0.9 - (t.userData.windOffset || 0));
      const gust = 0.72 + Math.sin(elapsed * 0.31) * 0.28;
      t.rotation.z = wave * 0.036 * gust;
    });

    // Vault golden ring orbit
    vaultRing.rotation.z = elapsed * 0.42;
    vaultRing.rotation.y = elapsed * 0.28;

    // Moored rowboat & drift bottle bobbing
    rowboat.position.y = -0.12 + Math.sin(elapsed * 2.2) * 0.055;
    rowboat.rotation.z = Math.sin(elapsed * 2.0) * 0.08;
    bottle.position.y = -0.14 + Math.sin(elapsed * 2.3 + 1.0) * 0.06;
    bottle.rotation.z = 0.65 + Math.sin(elapsed * 1.8) * 0.18;

    // Floating spinning collectibles
    collectibles.forEach((c, i) => {
      if (!c.group.visible) return;
      c.group.position.y = c.baseY + Math.sin(elapsed * 2.9 + i * 1.4) * 0.16;
      c.gem.rotation.y = elapsed * 2.1 + i * 0.8;
      c.ring.rotation.z = elapsed * 1.6;
    });
  }

  return {
    group: root,
    zoneGroups,
    zoneHits,
    collectibles,
    extraHits,
    syncCollectibles,
    triggerClockSpin,
    triggerFerrisBoost,
    triggerNoticeWobble,
    triggerLighthousePulse,
    update,
  };
}
