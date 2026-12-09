import * as THREE from 'three';
import type { CarCustomization } from './types';

export interface CarRig {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  frontWheels: THREE.Group[]; // pivot for steering
  wheelSpinMeshes: THREE.Object3D[]; // rotate on X
  brakeMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.22)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCarRig(config: CarCustomization, isGhost = false): CarRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const isGloss = config.paintFinish === 'gloss';

  const makeMat = (params: THREE.MeshPhysicalMaterialParameters | THREE.MeshStandardMaterialParameters, physical = false) => {
    if (isGhost) {
      return track(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.35,
          roughness: 0.3,
          metalness: 0.1,
          transparent: true,
          opacity: 0.36,
          depthWrite: false,
        })
      );
    }
    const m = physical
      ? new THREE.MeshPhysicalMaterial(params)
      : new THREE.MeshStandardMaterial(params);
    return track(m);
  };

  // Materials with >= 0.25 roughness variation across silhouette layers
  const bodyMat = makeMat(
    {
      color: config.primaryColor,
      roughness: isGloss ? 0.18 : 0.54,
      metalness: isGloss ? 0.25 : 0.12,
      clearcoat: isGloss ? 0.95 : 0.15,
      clearcoatRoughness: isGloss ? 0.08 : 0.45,
      flatShading: true,
    },
    true
  );

  const accentMat = makeMat({
    color: config.accentColor,
    roughness: isGloss ? 0.22 : 0.5,
    metalness: 0.2,
    flatShading: true,
  });

  const trimMat = makeMat({
    color: 0x1e2530,
    roughness: 0.82,
    metalness: 0.08,
    flatShading: true,
  });

  const glassMat = makeMat(
    {
      color: 0x182232,
      roughness: 0.08,
      metalness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      flatShading: true,
    },
    true
  );

  const tireMat = makeMat({
    color: 0x191d24,
    roughness: 0.9,
    metalness: 0.05,
    flatShading: true,
  });

  const rimMat = makeMat({
    color: config.rimColor,
    roughness: 0.22,
    metalness: 0.85,
    flatShading: true,
  });

  const headlightMat = makeMat({
    color: 0xfff8e6,
    emissive: 0xffe4a0,
    emissiveIntensity: isGhost ? 0.2 : 1.1,
    roughness: 0.15,
  });

  const brakeMat = track(
    new THREE.MeshStandardMaterial({
      color: isGhost ? 0x38bdf8 : 0xff3b30,
      emissive: isGhost ? 0x0ea5e9 : 0xef4444,
      emissiveIntensity: isGhost ? 0.2 : 0.65,
      roughness: 0.2,
      transparent: isGhost,
      opacity: isGhost ? 0.36 : 1,
    })
  );

  // 1. Soft contact shadow disc at y=0.02
  if (!isGhost) {
    const shadowTex = track(createContactShadowTexture());
    const shadowGeo = track(new THREE.PlaneGeometry(3.2, 5.2));
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.y = 0.025;
    root.add(shadowMesh);
  }

  // 2. Build Body Chassis Silhouette by Style (centered around Z, facing +Z!)
  const wheelY = 0.36;
  const frontZ = 1.32;
  const rearZ = -1.28;
  const trackHalf = config.bodyStyle === 'proto_open' ? 1.02 : 0.96;

  if (config.bodyStyle === 'apex_gt') {
    // Sleek Trackmania/PolyTrack wedge GT profile extruded along X
    const profile = new THREE.Shape();
    profile.moveTo(-2.15, 0.24);
    profile.lineTo(2.15, 0.22); // bottom undertray
    profile.lineTo(2.22, 0.44); // sharp front nose
    profile.lineTo(1.55, 0.68); // sloped hood
    profile.lineTo(0.62, 0.78); // base of windshield
    profile.lineTo(0.05, 1.16); // roof apex
    profile.lineTo(-0.85, 1.14); // rear roof
    profile.lineTo(-1.85, 0.84); // fastback rear deck
    profile.lineTo(-2.18, 0.72); // tail edge
    profile.lineTo(-2.15, 0.24);

    const bodyGeo = track(
      new THREE.ExtrudeGeometry(profile, {
        depth: 1.76,
        bevelEnabled: true,
        bevelSegments: 1,
        steps: 1,
        bevelSize: 0.08,
        bevelThickness: 0.1,
      })
    );
    // Extrude is in XY extruded along +Z; rotate so X profile becomes Z forward (+Z) and depth spans X!
    bodyGeo.center();
    bodyGeo.rotateY(-Math.PI / 2);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.position.y = 0.68;
    bodyMesh.castShadow = !isGhost;
    bodyMesh.receiveShadow = !isGhost;
    chassisGroup.add(bodyMesh);

    // Cabin greenhouse glass canopy
    const cabinGeo = track(new THREE.BoxGeometry(1.42, 0.44, 1.82));
    // Taper top slightly by editing top vertices
    const pos = cabinGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0) {
        pos.setX(i, pos.getX(i) * 0.8);
        if (pos.getZ(i) > 0) pos.setZ(i, pos.getZ(i) * 0.72);
        else pos.setZ(i, pos.getZ(i) * 0.88);
      }
    }
    cabinGeo.computeVertexNormals();
    const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
    cabinMesh.position.set(0, 1.0, -0.18);
    chassisGroup.add(cabinMesh);

    // Front splitter
    const splitterGeo = track(new THREE.BoxGeometry(2.04, 0.1, 0.55));
    const splitter = new THREE.Mesh(splitterGeo, trimMat);
    splitter.position.set(0, 0.23, 2.02);
    chassisGroup.add(splitter);

    // Rear diffuser
    const diffGeo = track(new THREE.BoxGeometry(1.88, 0.18, 0.35));
    const diff = new THREE.Mesh(diffGeo, trimMat);
    diff.position.set(0, 0.26, -2.06);
    chassisGroup.add(diff);

    // Racing accent hood/roof stripe
    const stripeGeo = track(new THREE.BoxGeometry(0.42, 0.03, 3.65));
    const stripe = new THREE.Mesh(stripeGeo, accentMat);
    stripe.position.set(0, 1.24, -0.05);
    // Adjust stripe segments so hood sits low: actually place hood stripe + rear stripe separately
    stripe.visible = false;
    const hoodStripeGeo = track(new THREE.BoxGeometry(0.42, 0.035, 1.18));
    const hoodStripe = new THREE.Mesh(hoodStripeGeo, accentMat);
    hoodStripe.position.set(0, 0.69, 1.38);
    hoodStripe.rotation.x = 0.22;
    chassisGroup.add(hoodStripe);

    const roofStripeGeo = track(new THREE.BoxGeometry(0.42, 0.035, 0.95));
    const roofStripe = new THREE.Mesh(roofStripeGeo, accentMat);
    roofStripe.position.set(0, 1.23, -0.34);
    chassisGroup.add(roofStripe);

    // Side skirts accent
    for (const side of [-1, 1]) {
      const skirtGeo = track(new THREE.BoxGeometry(0.1, 0.12, 2.1));
      const skirt = new THREE.Mesh(skirtGeo, accentMat);
      skirt.position.set(side * 0.99, 0.27, 0);
      chassisGroup.add(skirt);
    }
  } else if (config.bodyStyle === 'baja_rally') {
    // Rugged chunky Group-B rally hatch
    const lowerGeo = track(new THREE.BoxGeometry(1.94, 0.54, 4.05));
    const lowerMesh = new THREE.Mesh(lowerGeo, bodyMat);
    lowerMesh.position.set(0, 0.55, 0);
    lowerMesh.castShadow = !isGhost;
    chassisGroup.add(lowerMesh);

    // Tapered upper hatch cabin
    const cabinGeo = track(new THREE.BoxGeometry(1.56, 0.52, 2.25));
    const pos = cabinGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0) {
        pos.setX(i, pos.getX(i) * 0.84);
        if (pos.getZ(i) > 0) pos.setZ(i, pos.getZ(i) * 0.76);
      }
    }
    cabinGeo.computeVertexNormals();
    const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
    cabinMesh.position.set(0, 1.05, -0.25);
    chassisGroup.add(cabinMesh);

    // Roof cap & scoop
    const roofCapGeo = track(new THREE.BoxGeometry(1.34, 0.1, 1.75));
    const roofCap = new THREE.Mesh(roofCapGeo, accentMat);
    roofCap.position.set(0, 1.32, -0.38);
    chassisGroup.add(roofCap);

    const scoopGeo = track(new THREE.BoxGeometry(0.44, 0.16, 0.52));
    const scoop = new THREE.Mesh(scoopGeo, trimMat);
    scoop.position.set(0, 1.4, -0.2);
    chassisGroup.add(scoop);

    // Flared widebody fender arches
    for (const side of [-1, 1]) {
      for (const fz of [frontZ, rearZ]) {
        const archGeo = track(new THREE.BoxGeometry(0.24, 0.36, 0.96));
        const arch = new THREE.Mesh(archGeo, trimMat);
        arch.position.set(side * 0.98, 0.52, fz);
        chassisGroup.add(arch);
      }
    }

    // Front rally skid-plate bumper
    const bumperGeo = track(new THREE.BoxGeometry(1.88, 0.2, 0.34));
    const bumper = new THREE.Mesh(bumperGeo, trimMat);
    bumper.position.set(0, 0.3, 2.04);
    chassisGroup.add(bumper);
  } else {
    // proto_open: Trackmania Stadium-inspired open-wheel buggy
    const tubGeo = track(new THREE.BoxGeometry(0.92, 0.44, 3.35));
    const pos = tubGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getZ(i) > 0.6) {
        pos.setX(i, pos.getX(i) * 0.58);
        if (pos.getY(i) > 0) pos.setY(i, pos.getY(i) * 0.45);
      }
    }
    tubGeo.computeVertexNormals();
    const tubMesh = new THREE.Mesh(tubGeo, bodyMat);
    tubMesh.position.set(0, 0.46, 0.25);
    tubMesh.castShadow = !isGhost;
    chassisGroup.add(tubMesh);

    // Sidepods
    for (const side of [-1, 1]) {
      const podGeo = track(new THREE.BoxGeometry(0.46, 0.34, 1.65));
      const pod = new THREE.Mesh(podGeo, accentMat);
      pod.position.set(side * 0.64, 0.42, -0.2);
      pod.castShadow = !isGhost;
      chassisGroup.add(pod);
    }

    // Front Formula Wing
    const fWingGeo = track(new THREE.BoxGeometry(2.05, 0.08, 0.46));
    const fWing = new THREE.Mesh(fWingGeo, accentMat);
    fWing.position.set(0, 0.22, 2.02);
    chassisGroup.add(fWing);

    // Cockpit visor + roll hoop
    const visorGeo = track(new THREE.BoxGeometry(0.62, 0.26, 0.88));
    const visor = new THREE.Mesh(visorGeo, glassMat);
    visor.position.set(0, 0.76, -0.05);
    chassisGroup.add(visor);

    const hoopGeo = track(new THREE.TorusGeometry(0.32, 0.055, 8, 12, Math.PI));
    const hoop = new THREE.Mesh(hoopGeo, trimMat);
    hoop.position.set(0, 0.78, -0.45);
    chassisGroup.add(hoop);

    // Suspension wishbone arms
    for (const side of [-1, 1]) {
      for (const fz of [frontZ, rearZ]) {
        const armGeo = track(new THREE.BoxGeometry(0.62, 0.06, 0.12));
        const arm = new THREE.Mesh(armGeo, trimMat);
        arm.position.set(side * 0.66, 0.36, fz);
        chassisGroup.add(arm);
      }
    }
  }

  // 3. Headlights & Tail Light Bar
  const lightX = config.bodyStyle === 'proto_open' ? 0.32 : 0.68;
  const lightZ = config.bodyStyle === 'proto_open' ? 1.86 : 2.08;
  for (const side of [-1, 1]) {
    const hlGeo = track(new THREE.BoxGeometry(0.34, 0.13, 0.1));
    const hl = new THREE.Mesh(hlGeo, headlightMat);
    hl.position.set(side * lightX, 0.54, lightZ);
    chassisGroup.add(hl);
  }

  const tailGeo = track(
    new THREE.BoxGeometry(config.bodyStyle === 'proto_open' ? 0.75 : 1.56, 0.12, 0.1)
  );
  const tailBar = new THREE.Mesh(tailGeo, brakeMat);
  tailBar.position.set(0, 0.58, config.bodyStyle === 'proto_open' ? -1.46 : -2.06);
  chassisGroup.add(tailBar);

  // Twin exhaust tips
  const exhaustZ = config.bodyStyle === 'proto_open' ? -1.48 : -2.08;
  for (const side of [-1, 1]) {
    const exGeo = track(new THREE.CylinderGeometry(0.07, 0.08, 0.24, 10));
    exGeo.rotateX(Math.PI / 2);
    const ex = new THREE.Mesh(exGeo, rimMat);
    ex.position.set(side * (config.bodyStyle === 'proto_open' ? 0.24 : 0.42), 0.28, exhaustZ);
    chassisGroup.add(ex);
  }

  // 4. Spoiler Wing
  if (config.spoilerStyle === 'gt_wing') {
    const wingY = config.bodyStyle === 'baja_rally' ? 1.42 : 1.16;
    const wingZ = config.bodyStyle === 'proto_open' ? -1.42 : -1.92;
    for (const side of [-1, 1]) {
      const pylonGeo = track(new THREE.BoxGeometry(0.07, 0.34, 0.24));
      const pylon = new THREE.Mesh(pylonGeo, trimMat);
      pylon.position.set(side * 0.46, wingY - 0.16, wingZ);
      chassisGroup.add(pylon);

      const endplateGeo = track(new THREE.BoxGeometry(0.05, 0.24, 0.44));
      const endplate = new THREE.Mesh(endplateGeo, accentMat);
      endplate.position.set(side * 0.94, wingY, wingZ);
      chassisGroup.add(endplate);
    }
    const bladeGeo = track(new THREE.BoxGeometry(1.9, 0.07, 0.38));
    const blade = new THREE.Mesh(bladeGeo, bodyMat);
    blade.position.set(0, wingY + 0.04, wingZ);
    blade.rotation.x = 0.12;
    blade.castShadow = !isGhost;
    chassisGroup.add(blade);
  } else if (config.spoilerStyle === 'lip') {
    const lipGeo = track(new THREE.BoxGeometry(1.66, 0.12, 0.24));
    const lip = new THREE.Mesh(lipGeo, accentMat);
    lip.position.set(0, 0.84, -2.0);
    lip.rotation.x = -0.35;
    chassisGroup.add(lip);
  }

  // 5. Four Wheels with Rim Customization
  const tireGeo = track(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 16));
  tireGeo.rotateZ(Math.PI / 2);

  const hubGeo = track(new THREE.CylinderGeometry(0.23, 0.23, 0.295, 12));
  hubGeo.rotateZ(Math.PI / 2);

  const spokeGeo = track(new THREE.BoxGeometry(0.31, 0.06, 0.42));

  const frontWheels: THREE.Group[] = [];
  const wheelSpinMeshes: THREE.Object3D[] = [];

  const wheelCoords: Array<{ x: number; z: number; isFront: boolean }> = [
    { x: trackHalf, z: frontZ, isFront: true },
    { x: -trackHalf, z: frontZ, isFront: true },
    { x: trackHalf, z: rearZ, isFront: false },
    { x: -trackHalf, z: rearZ, isFront: false },
  ];

  for (const wc of wheelCoords) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wc.x, wheelY, wc.z);

    const spinGroup = new THREE.Group();
    const tireMesh = new THREE.Mesh(tireGeo, tireMat);
    tireMesh.castShadow = !isGhost;
    spinGroup.add(tireMesh);

    const hubMesh = new THREE.Mesh(hubGeo, rimMat);
    spinGroup.add(hubMesh);

    if (config.rimStyle === 'five_spoke') {
      for (let s = 0; s < 3; s++) {
        const sp = new THREE.Mesh(spokeGeo, trimMat);
        sp.rotation.x = (s * Math.PI) / 3;
        spinGroup.add(sp);
      }
    } else if (config.rimStyle === 'turbofan') {
      const capGeo = track(new THREE.CylinderGeometry(0.27, 0.27, 0.3, 12));
      capGeo.rotateZ(Math.PI / 2);
      const cap = new THREE.Mesh(capGeo, accentMat);
      spinGroup.add(cap);
    } else {
      // rally_mesh
      for (let s = 0; s < 4; s++) {
        const sp = new THREE.Mesh(spokeGeo, trimMat);
        sp.rotation.x = (s * Math.PI) / 4;
        spinGroup.add(sp);
      }
    }

    steerPivot.add(spinGroup);
    root.add(steerPivot);

    if (wc.isFront) {
      frontWheels.push(steerPivot);
    }
    wheelSpinMeshes.push(spinGroup);
  }

  return {
    root,
    chassisGroup,
    frontWheels,
    wheelSpinMeshes,
    brakeMat,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
