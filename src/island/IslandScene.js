import * as THREE from 'three';
import { DAY_PERIODS, getZoneById } from './config.js';
import { TOTAL_TREASURE_COUNT } from './treasure.js';
import { buildIslandTerrain } from './IslandTerrain.js';
import { buildOceanEnvironment } from './OceanEnvironment.js';
import { buildIslandBuildings } from './IslandBuildings.js';
import { buildOtterMascot } from './OtterMascot.js';

export function createIslandScene(container, options = {}) {
  const {
    initialPeriodId = 'afternoon',
    initialFound = [],
    onHoverZone = () => {},
    onSelectZone = () => {},
    onCollectExhibit = () => {},
    onMascotClick = () => {},
    onEggClick = () => {},
  } = options;

  const width = Math.max(300, container.clientWidth || window.innerWidth);
  const height = Math.max(300, container.clientHeight || window.innerHeight);
  const isMobile = width < 768;
  const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  let activePeriod = DAY_PERIODS[initialPeriodId] || DAY_PERIODS.afternoon;
  scene.fog = new THREE.Fog(activePeriod.fog, 32, 86);

  // Orthographic Isometric Camera
  const getFrustumSize = (w, h) => {
    const aspect = w / Math.max(1, h);
    if (aspect < 0.75) return 24.8;
    if (aspect < 1.15) return 20.4;
    return 17.6;
  };
  let frustumSize = getFrustumSize(width, height);
  const aspect = width / height;
  const camera = new THREE.OrthographicCamera(
    (-frustumSize * aspect) / 2,
    (frustumSize * aspect) / 2,
    frustumSize / 2,
    -frustumSize / 2,
    -40,
    160
  );

  const baseTarget = new THREE.Vector3(-0.75, 1.35, 0.35);
  const currentTarget = baseTarget.clone();
  const desiredTarget = baseTarget.clone();
  const baseAzimuth = Math.PI * 0.22;
  const baseElevation = 0.61;
  let desiredAzimuth = baseAzimuth;
  let currentAzimuth = baseAzimuth;
  let desiredZoom = 1.0;
  let currentZoom = 1.0;
  const orbitDist = 30;
  let pointerNdcX = 0;
  let pointerNdcY = 0;

  function applyCamera() {
    const px = reducedMotion || isMobile ? 0 : pointerNdcX * 0.065;
    const py = reducedMotion || isMobile ? 0 : pointerNdcY * 0.032;
    const az = currentAzimuth + px;
    const el = THREE.MathUtils.clamp(baseElevation + py, 0.42, 0.85);
    camera.position.set(
      currentTarget.x + Math.cos(el) * Math.sin(az) * orbitDist,
      currentTarget.y + Math.sin(el) * orbitDist,
      currentTarget.z + Math.cos(el) * Math.cos(az) * orbitDist
    );
    camera.zoom = currentZoom;
    camera.lookAt(currentTarget);
    camera.updateProjectionMatrix();
  }
  applyCamera();

  // Lighting
  const hemiLight = new THREE.HemisphereLight(activePeriod.hemiSky, activePeriod.hemiGround, activePeriod.hemiIntensity);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(activePeriod.sunColor, activePeriod.sunIntensity);
  sunLight.position.set(...activePeriod.sunPos);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  sunLight.shadow.camera.left = -15;
  sunLight.shadow.camera.right = 13;
  sunLight.shadow.camera.top = 13;
  sunLight.shadow.camera.bottom = -13;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 52;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(activePeriod.fillColor, activePeriod.fillIntensity);
  fillLight.position.set(-14, 10, -10);
  scene.add(fillLight);

  // Build world modules
  const ocean = buildOceanEnvironment(activePeriod, { isMobile });
  scene.add(ocean.group);

  const terrain = buildIslandTerrain({ isMobile });
  scene.add(terrain.group);

  const buildings = buildIslandBuildings({ isMobile });
  scene.add(buildings.group);

  const mascot = buildOtterMascot();
  mascot.group.position.set(0.05, 1.0, 2.52);
  mascot.group.scale.setScalar(isMobile ? 0.86 : 0.96);
  mascot.setState('wave', 3.4);
  scene.add(mascot.group);

  // Confetti particle burst (reused on 5x logo egg & treasure celebration)
  const confettiCount = 54;
  const confettiMeshes = [];
  const confettiGroup = new THREE.Group();
  const cGeo = new THREE.BoxGeometry(0.14, 0.04, 0.14);
  const cColors = ['#e05a2b', '#facc15', '#38bdf8', '#22c55e', '#fb7185', '#f59e0b'];
  for (let i = 0; i < confettiCount; i += 1) {
    const m = new THREE.Mesh(cGeo, new THREE.MeshBasicMaterial({ color: cColors[i % cColors.length] }));
    m.visible = false;
    m.userData = { vel: new THREE.Vector3(), life: 0 };
    confettiGroup.add(m);
    confettiMeshes.push(m);
  }
  scene.add(confettiGroup);

  function triggerConfetti(origin = [0, 3.2, 1.8]) {
    confettiMeshes.forEach((m) => {
      m.visible = true;
      m.position.set(origin[0], origin[1], origin[2]);
      m.userData.vel.set(
        (Math.random() - 0.5) * 6.5,
        3.5 + Math.random() * 4.5,
        (Math.random() - 0.5) * 6.5
      );
      m.userData.life = 1.6 + Math.random() * 0.9;
    });
  }

  let foundSet = new Set(initialFound);
  buildings.syncCollectibles(foundSet);

  function getInteractiveMeshes() {
    const activeTokens = buildings.collectibles.filter((c) => c.group.visible).map((c) => c.hit);
    return [...activeTokens, mascot.hit, ocean.balloonHit, ...buildings.extraHits, ...buildings.zoneHits];
  }

  const raycaster = new THREE.Raycaster();
  const rayPointer = new THREE.Vector2();
  let hoveredZone = null;
  let highlightedZone = null;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartAz = baseAzimuth;
  let dragMoved = 0;
  let focused = false;
  let paused = false;
  let lastInteractionAt = performance.now();

  function markInteracted() {
    lastInteractionAt = performance.now();
  }

  function updateRay(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    rayPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    rayPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    pointerNdcX = rayPointer.x;
    pointerNdcY = rayPointer.y;
  }

  function pick(clientX, clientY) {
    updateRay(clientX, clientY);
    raycaster.setFromCamera(rayPointer, camera);
    const hits = raycaster.intersectObjects(getInteractiveMeshes(), false);
    return hits[0]?.object?.userData || null;
  }

  const dom = renderer.domElement;
  dom.style.touchAction = 'pan-y';

  function onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    markInteracted();
    isDragging = true;
    dragStartX = e.clientX;
    dragStartAz = desiredAzimuth;
    dragMoved = 0;
  }

  function onPointerMove(e) {
    if (isDragging) {
      markInteracted();
      const dx = e.clientX - dragStartX;
      dragMoved = Math.max(dragMoved, Math.abs(dx));
      if (dragMoved > 5 && !focused) {
        desiredAzimuth = THREE.MathUtils.clamp(dragStartAz - dx * 0.005, baseAzimuth - 0.58, baseAzimuth + 0.58);
      }
    }
    if (e.pointerType !== 'mouse' || e.target !== dom) return;
    markInteracted();
    const hit = pick(e.clientX, e.clientY);
    const nextZone = hit?.interactType === 'zone' ? hit.zoneId : null;
    dom.style.cursor = hit ? 'pointer' : isDragging && dragMoved > 5 ? 'grabbing' : 'grab';
    if (nextZone !== hoveredZone) {
      hoveredZone = nextZone;
      onHoverZone(nextZone);
      if (nextZone && !mascot.isSleeping() && mascot.getState() !== 'walk') {
        const z = getZoneById(nextZone);
        if (z) mascot.setState('point', 2.0, z.position);
      }
    }
  }

  function onPointerUp(e) {
    const wasTap = isDragging && dragMoved < 8;
    isDragging = false;
    if (!wasTap) return;
    markInteracted();
    const hit = pick(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.interactType === 'treasure') {
      const token = buildings.collectibles.find((c) => c.exhibitId === hit.exhibitId);
      if (token) triggerConfetti([token.group.position.x, token.group.position.y + 0.3, token.group.position.z]);
      mascot.setState('happy', 2.4);
      onCollectExhibit(hit.exhibitId);
    } else if (hit.interactType === 'mascot') {
      if (mascot.isSleeping()) {
        mascot.wake();
        onMascotClick({ wokeUp: true, zoneId: mascot.currentZone() });
      } else {
        mascot.setState('happy', 2.2);
        onMascotClick({ wokeUp: false, zoneId: mascot.currentZone() });
      }
    } else if (hit.interactType === 'egg') {
      if (hit.eggId === 'balloon') ocean.triggerBalloonBoost();
      else if (hit.eggId === 'clock') buildings.triggerClockSpin();
      else if (hit.eggId === 'ferris') buildings.triggerFerrisBoost();
      else if (hit.eggId === 'notice') buildings.triggerNoticeWobble();
      if (!mascot.isSleeping()) mascot.setState('surprise', 1.7);
      onEggClick(hit.eggId);
    } else if (hit.interactType === 'zone') {
      onSelectZone(hit.zoneId);
    }
  }

  function onWheel(e) {
    markInteracted();
    if (!e.ctrlKey && Math.abs(e.deltaY) > 0) {
      // Allow Ctrl+wheel or gentle hover zoom when Shift/Alt or within canvas,
      // while letting normal page scrolling stay effortless unless already zoomed.
      if (!e.altKey && currentZoom <= 1.01 && e.deltaY > 0) return;
    }
    e.preventDefault();
    desiredZoom = THREE.MathUtils.clamp(desiredZoom - e.deltaY * 0.0012, 0.88, 1.85);
  }

  dom.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp);
  dom.addEventListener('wheel', onWheel, { passive: false });

  function focusZone(zoneId) {
    const z = getZoneById(zoneId);
    if (!z) return;
    markInteracted();
    focused = true;
    highlightedZone = zoneId;
    desiredTarget.set(...z.cameraTarget);
    desiredZoom = z.zoom || 1.9;
    mascot.setState('point', 2.5, z.position);
  }

  function previewZone(zoneId) {
    const z = getZoneById(zoneId);
    if (!z) return;
    markInteracted();
    focused = true;
    highlightedZone = zoneId;
    desiredTarget.set(...z.cameraTarget);
    desiredZoom = Math.max(1.45, (z.zoom || 1.9) * 0.88);
    if (zoneId === 'lighthouse') buildings.triggerLighthousePulse();
    mascot.walkToZone(zoneId);
  }

  function focusTimeLighthouse() {
    const z = getZoneById('lighthouse');
    if (!z) return;
    markInteracted();
    focused = true;
    highlightedZone = 'lighthouse';
    desiredTarget.set(...z.cameraTarget);
    desiredZoom = 2.05;
    buildings.triggerLighthousePulse();
    mascot.setState('point', 2.6, z.position);
  }

  function setHighlightedZone(zoneId) {
    highlightedZone = zoneId || null;
  }

  function setPaused(nextPaused) {
    paused = Boolean(nextPaused);
    if (!paused) {
      lastTime = performance.now();
    }
  }

  function resetView() {
    markInteracted();
    focused = false;
    highlightedZone = null;
    desiredTarget.copy(baseTarget);
    desiredAzimuth = baseAzimuth;
    desiredZoom = 1.0;
  }

  function adjustZoom(delta) {
    desiredZoom = THREE.MathUtils.clamp(desiredZoom + delta, 0.88, 1.85);
  }

  function setPeriod(periodId) {
    if (DAY_PERIODS[periodId]) activePeriod = DAY_PERIODS[periodId];
  }

  function setFound(ids) {
    foundSet = new Set(ids || []);
    buildings.syncCollectibles(foundSet);
  }

  function celebrate() {
    mascot.setState('celebrate', 4.5);
    triggerConfetti([0, 3.6, 1.6]);
    triggerConfetti([-7.8, 3.2, -1.6]);
  }

  function handleResize() {
    const w = Math.max(300, container.clientWidth || window.innerWidth);
    const h = Math.max(300, container.clientHeight || window.innerHeight);
    frustumSize = getFrustumSize(w, h);
    const a = w / h;
    camera.left = (-frustumSize * a) / 2;
    camera.right = (frustumSize * a) / 2;
    camera.top = frustumSize / 2;
    camera.bottom = -frustumSize / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', handleResize);

  const tmpFog = new THREE.Color();
  const tmpSun = new THREE.Color();
  const tmpHemiSky = new THREE.Color();
  const tmpHemiGround = new THREE.Color();
  const tmpFill = new THREE.Color();
  const tmpSunPos = new THREE.Vector3();

  let rafId = 0;
  let disposed = false;
  let lastTime = performance.now();
  let elapsed = 0;
  let isVisible = true;

  const onVisibility = () => {
    isVisible = !document.hidden;
    if (isVisible) lastTime = performance.now();
  };
  document.addEventListener('visibilitychange', onVisibility);

  function animate(now) {
    if (disposed) return;
    rafId = window.requestAnimationFrame(animate);
    if (!isVisible || paused) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    // Smooth day/night lighting & fog transitions
    const lk = Math.min(1, dt * 2.2);
    scene.fog.color.lerp(tmpFog.set(activePeriod.fog), lk);
    sunLight.color.lerp(tmpSun.set(activePeriod.sunColor), lk);
    sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, activePeriod.sunIntensity, lk);
    sunLight.position.lerp(tmpSunPos.set(...activePeriod.sunPos), lk);
    hemiLight.color.lerp(tmpHemiSky.set(activePeriod.hemiSky), lk);
    hemiLight.groundColor.lerp(tmpHemiGround.set(activePeriod.hemiGround), lk);
    hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, activePeriod.hemiIntensity, lk);
    fillLight.color.lerp(tmpFill.set(activePeriod.fillColor), lk);
    fillLight.intensity = THREE.MathUtils.lerp(fillLight.intensity, activePeriod.fillIntensity, lk);

    // Smooth camera
    const ck = Math.min(1, dt * 5.2);
    currentTarget.lerp(desiredTarget, ck);
    currentAzimuth = THREE.MathUtils.lerp(currentAzimuth, desiredAzimuth, ck);
    currentZoom = THREE.MathUtils.lerp(currentZoom, desiredZoom, ck);
    applyCamera();

    const unlocked = foundSet.size >= TOTAL_TREASURE_COUNT;
    const isIdleTimeout = now - lastInteractionAt > 38000;
    ocean.update(elapsed, dt, activePeriod, reducedMotion);
    terrain.update(elapsed, { unlocked, dt });
    buildings.update(elapsed, dt, { period: activePeriod, hoveredZone, highlightedZone, unlocked, reducedMotion });
    mascot.update(elapsed, dt, { isNight: activePeriod.isDark, isIdleTimeout, focused, reducedMotion });

    // Confetti physics
    confettiMeshes.forEach((m) => {
      if (!m.visible) return;
      m.userData.life -= dt;
      if (m.userData.life <= 0) {
        m.visible = false;
        return;
      }
      m.userData.vel.y -= 9.5 * dt;
      m.position.addScaledVector(m.userData.vel, dt);
      m.rotation.x += dt * 7;
      m.rotation.y += dt * 5;
    });

    renderer.render(scene, camera);
  }
  rafId = window.requestAnimationFrame(animate);

  return {
    focusZone,
    previewZone,
    focusTimeLighthouse,
    setHighlightedZone,
    setPaused,
    resetView,
    adjustZoom,
    setPeriod,
    setFound,
    celebrate,
    triggerMascot: (state, duration) => mascot.setState(state, duration),
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', onVisibility);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((mat) => {
            if (mat.map) mat.map.dispose();
            mat.dispose();
          });
        }
      });
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    },
  };
}
