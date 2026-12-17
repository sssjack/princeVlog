import * as THREE from 'three';

/**
 * 岛岛 (Daodao) — Stylized 3D Sea Otter Curator Mascot.
 * Built with distinct sculpted multi-part geometry: caramel body, cream belly,
 * plump snout, blinking glossy eyes, rosy cheeks, explorer hat with gold pin,
 * leather crossbody satchel, articulated limbs, and wagging tail.
 * States: idle | walk | wave | point | happy | sleep | surprise | celebrate
 */
export function buildOtterMascot() {
  const root = new THREE.Group();
  root.name = 'OtterMascot';

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const furMat = new THREE.MeshStandardMaterial({ color: '#8d5534', roughness: 0.76, metalness: 0.02 });
  const furLightMat = new THREE.MeshStandardMaterial({ color: '#c48f65', roughness: 0.78, metalness: 0.02 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#f6e7cf', roughness: 0.8, metalness: 0.01 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1f1612', roughness: 0.2, metalness: 0.1 });
  const eyeShineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const blushMat = new THREE.MeshStandardMaterial({ color: '#f28c7d', roughness: 0.7 });
  const hatMat = new THREE.MeshStandardMaterial({ color: '#e6c587', roughness: 0.72, metalness: 0.04 });
  const hatBandMat = new THREE.MeshStandardMaterial({ color: '#2b6cb0', roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f4b41a', roughness: 0.3, metalness: 0.6 });
  const bagMat = new THREE.MeshStandardMaterial({ color: '#c8552d', roughness: 0.68 });

  // Plump torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), furMat);
  torso.scale.set(1.02, 1.18, 0.92);
  torso.position.y = 0.42;
  torso.castShadow = true;
  bodyRig.add(torso);

  // Cream belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), creamMat);
  belly.scale.set(0.92, 1.1, 0.56);
  belly.position.set(0, 0.4, 0.22);
  bodyRig.add(belly);

  // Crossbody satchel strap + bag
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.028, 6, 20), bagMat);
  strap.position.set(0, 0.44, 0.02);
  strap.rotation.set(0.35, 0.45, 0.72);
  bodyRig.add(strap);

  const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.12), bagMat);
  satchel.position.set(0.3, 0.34, 0.14);
  satchel.rotation.y = 0.55;
  satchel.rotation.z = -0.18;
  satchel.castShadow = true;
  bodyRig.add(satchel);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.03), goldMat);
  buckle.position.set(0, 0.01, 0.06);
  satchel.add(buckle);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 0.88, 0.02);
  bodyRig.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 14), furLightMat);
  skull.scale.set(1.08, 0.96, 1.0);
  skull.castShadow = true;
  head.add(skull);

  // Cute round ears
  [-0.24, 0.24].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), furMat);
    ear.position.set(ex, 0.18, -0.02);
    head.add(ear);
  });

  // Plump cream snout
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), creamMat);
  snout.scale.set(1.22, 0.78, 0.86);
  snout.position.set(0, -0.05, 0.24);
  head.add(snout);

  // Button nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), darkMat);
  nose.scale.set(1.25, 0.85, 0.9);
  nose.position.set(0, 0.0, 0.36);
  head.add(nose);

  // Expressive eyes (scaleY animates for blink / sleep)
  const eyes = [];
  [-0.12, 0.12].forEach((ex) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(ex, 0.06, 0.26);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), darkMat);
    eyeGroup.add(pupil);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), eyeShineMat);
    shine.position.set(0.015, 0.016, 0.036);
    eyeGroup.add(shine);
    head.add(eyeGroup);
    eyes.push(eyeGroup);
  });

  // Rosy cheeks
  [-0.19, 0.19].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), blushMat);
    cheek.scale.set(1.2, 0.7, 0.45);
    cheek.position.set(cx, -0.02, 0.25);
    head.add(cheek);
  });

  // Mini explorer hat
  const hat = new THREE.Group();
  hat.position.set(0, 0.24, -0.01);
  hat.rotation.set(-0.08, 0, -0.09);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.045, 16), hatMat);
  brim.scale.set(1.06, 1, 1.12);
  brim.castShadow = true;
  hat.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.19, 14), hatMat);
  crown.position.y = 0.11;
  crown.castShadow = true;
  hat.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.238, 0.244, 0.055, 14), hatBandMat);
  band.position.y = 0.05;
  hat.add(band);
  const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), goldMat);
  pin.position.set(0.12, 0.07, 0.21);
  hat.add(pin);
  head.add(hat);

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.08, 0.2, 6, 8);
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.34, 0.56, 0.04);
  const leftArm = new THREE.Mesh(armGeo, furMat);
  leftArm.position.set(-0.04, -0.1, 0.06);
  leftArm.rotation.z = -0.35;
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);
  bodyRig.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.34, 0.56, 0.04);
  const rightArm = new THREE.Mesh(armGeo, furMat);
  rightArm.position.set(0.04, -0.1, 0.06);
  rightArm.rotation.z = 0.35;
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);
  bodyRig.add(rightArmPivot);

  // Feet
  const footGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const leftFoot = new THREE.Mesh(footGeo, furMat);
  leftFoot.scale.set(1.0, 0.55, 1.38);
  leftFoot.position.set(-0.15, 0.06, 0.08);
  const rightFoot = new THREE.Mesh(footGeo, furMat);
  rightFoot.scale.set(1.0, 0.55, 1.38);
  rightFoot.position.set(0.15, 0.06, 0.08);
  bodyRig.add(leftFoot, rightFoot);

  // Tapered wagging tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.16, -0.3);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 8), furMat);
  tail.rotation.x = -Math.PI * 0.44;
  tail.position.set(0, 0.02, -0.2);
  tail.castShadow = true;
  tailPivot.add(tail);
  bodyRig.add(tailPivot);

  // Floating tiny sleep bubbles (shown only when state === 'sleep')
  const zGroup = new THREE.Group();
  zGroup.position.set(0.28, 1.32, 0.12);
  const zMat = new THREE.MeshBasicMaterial({ color: '#fff8db', transparent: true, opacity: 0.85 });
  const zDots = [0.04, 0.06, 0.085].map((r, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 8), zMat);
    m.position.set(i * 0.1, i * 0.14, 0);
    zGroup.add(m);
    return m;
  });
  zGroup.visible = false;
  root.add(zGroup);

  // Generous clickable hit volume
  const hit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 1.45, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.72;
  hit.userData = { interactType: 'mascot' };
  root.add(hit);

  let state = 'idle';
  let stateTimer = 0;
  let targetYaw = 0.25;
  let blinkClock = 2.4;

  function setState(next, duration = 0, lookAtPos = null) {
    state = next;
    stateTimer = duration;
    if (lookAtPos) {
      const dx = lookAtPos[0] - root.position.x;
      const dz = lookAtPos[2] - root.position.z;
      targetYaw = Math.atan2(dx, dz);
    }
  }

  function update(elapsed, dt, { isNight = false } = {}) {
    if (stateTimer > 0) {
      stateTimer -= dt;
      if (stateTimer <= 0) {
        state = isNight ? 'sleep' : 'idle';
      }
    }

    const active = state;
    const k = Math.min(1, dt * 8);

    // Smooth yaw turn
    let diff = targetYaw - bodyRig.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    bodyRig.rotation.y += diff * Math.min(1, dt * 6);

    // Defaults
    let rigY = 0;
    let rigScaleY = 1 + Math.sin(elapsed * 2.6) * 0.02;
    let headPitch = Math.sin(elapsed * 1.4) * 0.04;
    let headRoll = Math.sin(elapsed * 1.1) * 0.05;
    let leftArmZ = 0;
    let rightArmZ = 0;
    let rightArmX = 0;
    let hatY = 0.24;
    let footSwing = 0;

    zGroup.visible = active === 'sleep';

    if (active === 'wave') {
      rightArmZ = 2.15 + Math.sin(elapsed * 12) * 0.38;
      headRoll = -0.14;
      rigY = Math.abs(Math.sin(elapsed * 5)) * 0.05;
    } else if (active === 'point') {
      rightArmX = -1.35;
      rightArmZ = 0.45;
      headPitch = -0.1;
    } else if (active === 'happy') {
      rigY = Math.abs(Math.sin(elapsed * 9.5)) * 0.26;
      leftArmZ = -1.7;
      rightArmZ = 1.7;
      hatY = 0.24 + rigY * 0.28;
    } else if (active === 'surprise') {
      rigY = 0.22;
      rigScaleY = 1.12;
      leftArmZ = -2.2;
      rightArmZ = 2.2;
      hatY = 0.36;
    } else if (active === 'celebrate') {
      rigY = Math.abs(Math.sin(elapsed * 11)) * 0.34;
      bodyRig.rotation.y += dt * 5.2;
      leftArmZ = -2.4 + Math.sin(elapsed * 14) * 0.25;
      rightArmZ = 2.4 - Math.sin(elapsed * 14) * 0.25;
      hatY = 0.26 + rigY * 0.35;
    } else if (active === 'walk') {
      footSwing = Math.sin(elapsed * 10) * 0.1;
      rigY = Math.abs(Math.sin(elapsed * 10)) * 0.06;
      leftArmZ = Math.sin(elapsed * 10) * 0.35;
      rightArmZ = -Math.sin(elapsed * 10) * 0.35;
    } else if (active === 'sleep') {
      headPitch = 0.34 + Math.sin(elapsed * 1.4) * 0.05;
      rigScaleY = 0.94 + Math.sin(elapsed * 1.4) * 0.03;
      zDots.forEach((d, i) => {
        d.position.y = ((elapsed * 0.28 + i * 0.33) % 0.65);
        d.scale.setScalar(0.6 + ((elapsed * 0.28 + i * 0.33) % 0.65));
      });
    }

    bodyRig.position.y = THREE.MathUtils.lerp(bodyRig.position.y, rigY, k);
    bodyRig.scale.y = THREE.MathUtils.lerp(bodyRig.scale.y, rigScaleY, k);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, headPitch, k);
    head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, headRoll, k);
    leftArmPivot.rotation.z = THREE.MathUtils.lerp(leftArmPivot.rotation.z, leftArmZ, k);
    rightArmPivot.rotation.z = THREE.MathUtils.lerp(rightArmPivot.rotation.z, rightArmZ, k);
    rightArmPivot.rotation.x = THREE.MathUtils.lerp(rightArmPivot.rotation.x, rightArmX, k);
    hat.position.y = THREE.MathUtils.lerp(hat.position.y, hatY, k);
    leftFoot.position.z = 0.08 + footSwing;
    rightFoot.position.z = 0.08 - footSwing;
    tailPivot.rotation.y = Math.sin(elapsed * (active === 'happy' || active === 'celebrate' ? 11 : 3.2)) * 0.32;

    // Periodic blinking (or closed when sleeping)
    blinkClock -= dt;
    let eyeScaleY = 1;
    if (active === 'sleep') {
      eyeScaleY = 0.14;
    } else if (blinkClock < 0) {
      eyeScaleY = 0.12;
      if (blinkClock < -0.14) blinkClock = 2.6 + Math.random() * 2.8;
    }
    eyes.forEach((eye) => {
      eye.scale.y = THREE.MathUtils.lerp(eye.scale.y, eyeScaleY, Math.min(1, dt * 18));
    });
  }

  return { group: root, hit, setState, getState: () => state, update };
}
