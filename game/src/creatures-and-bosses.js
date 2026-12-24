// creatures-and-bosses.js — wildlife, bandits with state machine, three articulated bosses.

var HD = window.HD || (window.HD = {});

(function () {
  var THREE = window.THREE;

  HD.creatures = {
    scene: null,
    list: [], // all creatures
    deer: [], birds: [], fish: [], enemies: [], bosses: [],
    init: function (scene) { this.scene = scene; },

    // ---------- deer with leg trot + head graze ----------
    spawnDeer: function (x, z) {
      var g = new THREE.Group();
      var body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 1.1), new THREE.MeshStandardMaterial({ color: 0x8d6e63, flatShading: true }));
      body.position.y = 0.75;
      g.add(body);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), new THREE.MeshStandardMaterial({ color: 0x795548, flatShading: true }));
      head.position.set(0.6, 1.0, -0.55);
      g.add(head);
      // leg pivots
      var hipL = new THREE.Group(); hipL.position.set(-0.15, -0.1, 0.05); g.add(hipL);
      var thighL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), new THREE.MeshStandardMaterial({ color: 0x8b5a2b, flatShading: true }));
      thighL.position.set(0, -0.25, 0); hipL.add(thighL);
      var calfL = new THREE.Group(); calfL.position.set(0, -0.5, 0); thighL.add(calfL);
      var shinL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.45, 0.16), new THREE.MeshStandardMaterial({ color: 0x8b5a2b, flatShading: true }));
      shinL.position.set(0, -0.22, 0); calfL.add(shinL);
      var ankleL = new THREE.Group(); ankleL.position.set(0, -0.44, 0); shinL.add(ankleL);
      var footL = new THREE.Group(); footL.position.set(0, -0.1, 0); ankleL.add(footL);
      var bootL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.25, 0.3), new THREE.MeshStandardMaterial({ color: 0x5d4037, flatShading: true }));
      bootL.position.set(0, -0.02, 0.04); footL.add(bootL);
      var hipR = new THREE.Group(); hipR.position.set(0.15, -0.1, 0.05); g.add(hipR);
      var thighR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), new THREE.MeshStandardMaterial({ color: 0x8b5a2b, flatShading: true }));
      thighR.position.set(0, -0.25, 0); hipR.add(thighR);
      var calfR = new THREE.Group(); calfR.position.set(0, -0.5, 0); thighR.add(calfR);
      var shinR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.45, 0.16), new THREE.MeshStandardMaterial({ color: 0x8b5a2b, flatShading: true }));
      shinR.position.set(0, -0.22, 0); calfR.add(shinR);
      var ankleR = new THREE.Group(); ankleR.position.set(0, -0.44, 0); shinR.add(ankleR);
      var footR = new THREE.Group(); footR.position.set(0, -0.1, 0); ankleR.add(footR);
      var bootR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.25, 0.3), new THREE.MeshStandardMaterial({ color: 0x5d4037, flatShading: true }));
      bootR.position.set(0, -0.02, 0.04); footR.add(bootR);
      g.position.set(x, 0, z);
      this.scene.add(g);
      var ent = { mesh: g, kind: 'deer', state: 'graze', x: x, z: z, targetX: x, targetZ: z, timer: 0, health: 30, alive: true, legTimer: 0 };
      ent.mesh.position.y = 0.75;
      this.list.push(ent); this.deer.push(ent);
      return ent;
    },

    // ---------- bandit with simple articulated arms/legs ----------
    spawnBandit: function (x, z, type) {
      type = type || 'runner';
      var g = new THREE.Group();
      var body = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.0, 4, 6), new THREE.MeshStandardMaterial({ color: 0x754422, flatShading: true }));
      body.position.y = 1.0;
      g.add(body);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 4), new THREE.MeshStandardMaterial({ color: 0xeac39b, flatShading: true }));
      head.position.y = 1.75;
      g.add(head);
      var cloth = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 6), new THREE.MeshStandardMaterial({ color: type === 'tank' ? 0x4e342e : type === 'leader' ? 0x512da8 : 0xbf360c, flatShading: true }));
      cloth.position.y = 0.7;
      g.add(cloth);
      // arm pivots (simple articulated)
      var shoulderL = new THREE.Group(); shoulderL.position.set(-0.3, 0.6, 0); g.add(shoulderL);
      var upperL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 0.15), new THREE.MeshStandardMaterial({ color: 0x754422, flatShading: true }));
      upperL.position.set(0, -0.25, 0); shoulderL.add(upperL);
      var elbowL = new THREE.Group(); elbowL.position.set(0, -0.5, 0); shoulderL.add(elbowL);
      var forearmL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.45, 0.13), new THREE.MeshStandardMaterial({ color: 0x754422, flatShading: true }));
      forearmL.position.set(0, -0.22, 0); elbowL.add(forearmL);
      var handL = new THREE.Group(); handL.position.set(0, -0.42, 0); elbowL.add(handL);
      var fistL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2), new THREE.MeshStandardMaterial({ color: 0x3e2723, flatShading: true }));
      fistL.position.set(0, -0.05, 0); handL.add(fistL);
      var shoulderR = new THREE.Group(); shoulderR.position.set(0.3, 0.6, 0); g.add(shoulderR);
      var upperR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 0.15), new THREE.MeshStandardMaterial({ color: 0x754422, flatShading: true }));
      upperR.position.set(0, -0.25, 0); shoulderR.add(upperR);
      var elbowR = new THREE.Group(); elbowR.position.set(0, -0.5, 0); shoulderR.add(elbowR);
      var forearmR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.45, 0.13), new THREE.MeshStandardMaterial({ color: 0x754422, flatShading: true }));
      forearmR.position.set(0, -0.22, 0); elbowR.add(forearmR);
      var handR = new THREE.Group(); handR.position.set(0, -0.42, 0); elbowR.add(handR);
      var fistR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2), new THREE.MeshStandardMaterial({ color: 0x3e2723, flatShading: true }));
      fistR.position.set(0, -0.05, 0); handR.add(fistR);
      // leg pivots (simple articulated)
      var hipLg = new THREE.Group(); hipLg.position.set(-0.25, -0.3, 0.05); g.add(hipLg);
      var thighLg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), new THREE.MeshStandardMaterial({ color: 0x754422, flatShading: true }));
      thighLg.position.set(0, -0.25, 0); hipLg.add(thighLg);
      var calfLg = new THREE.Group(); calfLg.position.set(0, -0.5, 0); thighLg.add(calfLg);
      var shinLg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.45, 0.16), new THREE.MeshStandardMaterial({ color: 0x754422, flatShading: true }));
      shinLg.position.set(0, -0.22, 0); calfLg.add(shinLg);
      var ankleLg = new THREE.Group(); ankleLg.position.set(0, -0.44, 0); shinLg.add(ankleLg);
      var footLg = new THREE.Group(); footLg.position.set(0, -0.1, 0); ankleLg.add(footLg);
      var bootLg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.25, 0.3), new THREE.MeshStandardMaterial({ color: 0x5d4037, flatShading: true }));
      bootLg.position.set(0, -0.02, 0.04); footLg.add(bootLg);
      var hipRg = new THREE.Group(); hipRg.position.set(0.25, -0.3, 0.05); g.add(hipRg);
      var thighRg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), new THREE.MeshStandardMaterial({ color: 0x754422, flatShading: true }));
      thighRg.position.set(0, -0.25, 0); hipRg.add(thighRg);
      var calfRg = new THREE.Group(); calfRg.position.set(0, -0.5, 0); thighRg.add(calfRg);
      var shinRg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.45, 0.16), new THREE.MeshStandardMaterial({ color: 0x754422, flatShading: true }));
      shinRg.position.set(0, -0.22, 0); calfRg.add(shinRg);
      var ankleRg = new THREE.Group(); ankleRg.position.set(0, -0.44, 0); shinRg.add(ankleRg);
      var footRg = new THREE.Group(); footRg.position.set(0, -0.1, 0); ankleRg.add(footRg);
      var bootRg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.25, 0.3), new THREE.MeshStandardMaterial({ color: 0x5d4037, flatShading: true }));
      bootRg.position.set(0, -0.02, 0.04); footRg.add(bootRg);
      g.position.set(x, 0, z);
      this.scene.add(g);
      var hp = type === 'tank' ? 140 : type === 'leader' ? 110 : 22;
      var ent = { mesh: g, kind: 'bandit', type: type, state: 'patrol', x: x, z: z, homeX: x, homeZ: z, timer: 0, health: hp, maxHp: hp, alive: true, alerted: false, attackCd: 0 };
      ent.mesh.position.y = 1.0;
      this.list.push(ent); this.enemies.push(ent);
      return ent;
    },

    // ---------- boss rig types ----------
    _buildEmberRig: function (g, x, z) {
      var THREE = window.THREE;
      var STONE = 0x4a4038, STONED = 0x5a4a3a, CRACK = 0xff6f00, EYE = 0xff8a00;

      // pelvis pivot
      var pelvis = new THREE.Group();
      pelvis.position.set(0, 0, 0);
      g.add(pelvis);

      // torso pivot
      var torso = new THREE.Group();
      torso.position.set(0, 4.0, 0);
      pelvis.add(torso);

      // chest/stone block
      var chest = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.0, 2.2), new THREE.MeshStandardMaterial({ color: STONE, flatShading: true }));
      chest.position.y = 2.0;
      torso.add(chest);

      // magma core sphere in chest (emissive pulsing)
      var core = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffa500, emissive: 0xffa500, emissiveIntensity: 2.0 }));
      core.position.set(0, 0.5, 0);
      torso.add(core);

      // shoulder rock plates
      var plateL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.2, 0.1), new THREE.MeshStandardMaterial({ color: STONED, emissive: STONED, emissiveIntensity: 0.3 }));
      plateL.position.set(-1.4, 0, 0.9); plateL.rotation.z = 0.15; torso.add(plateL);
      var plateR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.2, 0.1), new THREE.MeshStandardMaterial({ color: STONED, emissive: STONED, emissiveIntensity: 0.3 }));
      plateR.position.set(1.4, 0, 0.9); plateR.rotation.z = -0.15; torso.add(plateR);

      // back spikes
      for (var si = 0; si < 5; si++) {
        var spike = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), new THREE.MeshStandardMaterial({ color: CRACK, emissive: CRACK, emissiveIntensity: 1.5 }));
        spike.position.set((si - 2) * 0.3, 4.0 + 0.4 * si, 0); spike.rotation.z = 0.2; torso.add(spike);
      }

      // head pivot (horns, glowing yellow eyes, jaw)
      var head = new THREE.Group();
      head.position.set(0, 5.0, 0);
      torso.add(head);

      // head stone block
      var headBlock = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.5, 1.4), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
      headBlock.position.y = 1.25; head.add(headBlock);

      // horn L
      var hornL = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.0, 6), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
      hornL.position.set(-0.7, 1.8, 0.8); hornL.rotation.z = 0.5; head.add(hornL);
      // horn R
      var hornR = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.0, 6), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
      hornR.position.set(0.7, 1.8, 0.8); hornR.rotation.z = -0.5; head.add(hornR);

      // glowing yellow eyes
      var eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.35, 7, 6), new THREE.MeshStandardMaterial({ color: EYE, emissive: EYE, emissiveIntensity: 3 }));
      eyeL.position.set(-0.65, 1.7, 0.95); head.add(eyeL);
      var eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.35, 7, 6), new THREE.MeshStandardMaterial({ color: EYE, emissive: EYE, emissiveIntensity: 3 }));
      eyeR.position.set(0.65, 1.7, 0.95); head.add(eyeR);

      // jaw
      var jaw = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 4), new THREE.MeshStandardMaterial({ color: 0x8b5a2b, flatShading: true }));
      jaw.position.set(0, -0.3, 0.1); head.add(jaw);

      // shoulderL pivot -> elbow -> fist
      var shoulderL = new THREE.Group(); shoulderL.position.set(-1.3, 3.5, 0.3); shoulderL.rotation.z = 0.3; torso.add(shoulderL);
      var upperL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.5, 1.2), new THREE.MeshStandardMaterial({ color: STONE, flatShading: true }));
      upperL.position.set(0, -2.75, 0); shoulderL.add(upperL);
      var elbowL = new THREE.Group(); elbowL.position.set(0, -5.5, 0); shoulderL.add(elbowL);
      var forearmL = new THREE.Mesh(new THREE.BoxGeometry(1.0, 4.5, 1.0), new THREE.MeshStandardMaterial({ color: STONE, flatShading: true }));
      forearmL.position.set(0, -2.25, 0); elbowL.add(forearmL);
      var fistL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.4), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
      fistL.position.set(-0.3, -1.0, 0.5); elbowL.add(fistL);
      // fingers on fistL
      for (var fi = 0; fi < 5; fi++) {
        var f = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.35, 0.12), new THREE.MeshStandardMaterial({ color: STONED, emissive: STONED, emissiveIntensity: 0.5 }));
        f.position.set(-0.25 + fi * 0.2, 0.1, 0.15); fistL.add(f);
      }

      // shoulderR pivot -> elbow -> fist
      var shoulderR = new THREE.Group(); shoulderR.position.set(1.3, 3.5, 0.3); shoulderR.rotation.z = -0.3; torso.add(shoulderR);
      var upperR = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.5, 1.2), new THREE.MeshStandardMaterial({ color: STONE, flatShading: true }));
      upperR.position.set(0, -2.75, 0); shoulderR.add(upperR);
      var elbowR = new THREE.Group(); elbowR.position.set(0, -5.5, 0); shoulderR.add(elbowR);
      var forearmR = new THREE.Mesh(new THREE.BoxGeometry(1.0, 4.5, 1.0), new THREE.MeshStandardMaterial({ color: STONE, flatShading: true }));
      forearmR.position.set(0, -2.25, 0); elbowR.add(forearmR);
      var fistR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.4), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
      fistR.position.set(0.3, -1.0, 0.5); elbowR.add(fistR);
      // fingers on fistR
      for (var fi = 0; fi < 5; fi++) {
        var f = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.35, 0.12), new THREE.MeshStandardMaterial({ color: STONED, emissive: STONED, emissiveIntensity: 0.5 }));
        f.position.set(-0.25 + fi * 0.2, 0.1, 0.15); fistR.add(f);
      }

      // hipL pivot -> knee -> foot
      var hipL = new THREE.Group(); hipL.position.set(-0.6, 0.0, 0.1); pelvis.add(hipL);
      var upperLegL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.0, 0.8), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
      upperLegL.position.set(0, -2.0, 0); hipL.add(upperLegL);
      var kneeL = new THREE.Group(); kneeL.position.set(0, -4.0, 0); upperLegL.add(kneeL);
      var lowerLegL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.5, 0.7), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
      lowerLegL.position.set(0, -1.75, 0); kneeL.add(lowerLegL);
      var footL = new THREE.Group(); footL.position.set(0, -3.5, 0); kneeL.add(footL);
      var toeL = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshStandardMaterial({ color: 0x5d4037, flatShading: true }));
      toeL.position.set(0, -0.3, 0); footL.add(toeL);

      // hipR pivot -> knee -> foot
      var hipR = new THREE.Group(); hipR.position.set(0.6, 0.0, 0.1); pelvis.add(hipR);
      var upperLegR = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.0, 0.8), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
      upperLegR.position.set(0, -2.0, 0); hipR.add(upperLegR);
      var kneeR = new THREE.Group(); kneeR.position.set(0, -4.0, 0); upperLegR.add(kneeR);
      var lowerLegR = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.5, 0.7), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
      lowerLegR.position.set(0, -1.75, 0); kneeR.add(lowerLegR);
      var footR = new THREE.Group(); footR.position.set(0, -3.5, 0); kneeR.add(footR);
      var toeR = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshStandardMaterial({ color: 0x5d4037, flatShading: true }));
      toeR.position.set(0, -0.3, 0); footR.add(toeR);

      // store rig refs on the ent
      g.rig = {
        pelvis, torso, head,
        shoulderL, elbowL, fistL,
        shoulderR, elbowR, fistR,
        hipL, kneeL, footL,
        hipR, kneeR, footR,
        chest, core,
        plateL, plateR,
        // animation state
        state: 'idle', timer: 0, enrage: false, phase: 1,
        // pose targets
        armLSwingTarget: 0, armRSwingTarget: 0,
        elbowLBendTarget: 0.15, elbowRBendTarget: 0.15,
        hipSwingLTarget: 0, hipSwingRTarget: 0,
        kneeBendLTarget: 0, kneeBendRTarget: 0,
        headSwingTarget: 0, headPitchTarget: 0,
        coreIntensityTarget: 2.0, coreScaleTarget: 1.0,
        // enrage / telegraph
        telegraph: false, slam: false, throw: false, hurt: false,
        // dust ring ref (if shot mode creates one)
        dustRing: null
      };

      return g;
    },

    _buildFrostRig: function (g, x, z) {
      var THREE = window.THREE;
      var ICE = 0x90e0ef, ICE_CRACK = 0x60b8e7, CORE_CYAN = 0x00ffff;

      // pelvis pivot
      var pelvis = new THREE.Group();
      pelvis.position.set(0, 0, 0);
      g.add(pelvis);

      // torso pivot (slender)
      var torso = new THREE.Group();
      torso.position.set(0, 3.5, 0);
      pelvis.add(torso);

      // ice crystal torso segments
      for (var i = 0; i < 3; i++) {
        var seg = new THREE.Mesh(new THREE.BoxGeometry(1.6 - i * 0.2, 1.0, 1.6 - i * 0.2), new THREE.MeshStandardMaterial({ color: ICE, emissive: ICE_CRACK, emissiveIntensity: 0.5 + i * 0.1 }));
        seg.position.y = 0.5 + i * 1.0;
        torso.add(seg);
      }

      // core cyan sphere in chest
      var core = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 12), new THREE.MeshStandardMaterial({ color: CORE_CYAN, emissive: CORE_CYAN, emissiveIntensity: 1.5 }));
      core.position.set(0, 0.2, 0);
      torso.add(core);

      // shard crown on head
      var head = new THREE.Group();
      head.position.set(0, 4.0, 0);
      torso.add(head);
      var crown = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.4, 1.8), new THREE.MeshStandardMaterial({ color: ICE_CRACK, emissive: ICE_CRACK, emissiveIntensity: 2.0 }));
      crown.position.y = 1.8; head.add(crown);
      for (var si = 0; si < 6; si++) {
        var shard = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.6, 0.15), new THREE.MeshStandardMaterial({ color: CORE_CYAN, emissive: CORE_CYAN, emissiveIntensity: 3.0 }));
        shard.position.set(Math.cos(si * Math.PI / 3) * 0.7, 2.2, Math.sin(si * Math.PI / 3) * 0.7); head.add(shard);
      }

      // arm pivots - ice crystal arms
      var shoulderL = new THREE.Group(); shoulderL.position.set(-0.8, 2.8, 0.2); torso.add(shoulderL);
      var upperL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.5, 0.4), new THREE.MeshStandardMaterial({ color: ICE, emissive: ICE_CRACK, emissiveIntensity: 1.0 }));
      upperL.position.set(0, -1.75, 0); shoulderL.add(upperL);
      var elbowL = new THREE.Group(); elbowL.position.set(0, -3.5, 0); shoulderL.add(elbowL);
      var forearmL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.8, 0.35), new THREE.MeshStandardMaterial({ color: ICE, emissive: ICE_CRACK, emissiveIntensity: 1.0 }));
      forearmL.position.set(0, -0.8, 0); elbowL.add(forearmL);
      var handL = new THREE.Group(); handL.position.set(0, -2.8, 0); elbowL.add(handL);
      var crystalL = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 12), new THREE.MeshStandardMaterial({ color: CORE_CYAN, emissive: CORE_CYAN, emissiveIntensity: 2.0 }));
      crystalL.position.set(0, -0.2, 0); handL.add(crystalL);

      var shoulderR = new THREE.Group(); shoulderR.position.set(0.8, 2.8, 0.2); torso.add(shoulderR);
      var upperR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.5, 0.4), new THREE.MeshStandardMaterial({ color: ICE, emissive: ICE_CRACK, emissiveIntensity: 1.0 }));
      upperR.position.set(0, -1.75, 0); shoulderR.add(upperR);
      var elbowR = new THREE.Group(); elbowR.position.set(0, -3.5, 0); shoulderR.add(elbowR);
      var forearmR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.8, 0.35), new THREE.MeshStandardMaterial({ color: ICE, emissive: ICE_CRACK, emissiveIntensity: 1.0 }));
      forearmR.position.set(0, -0.8, 0); elbowR.add(forearmR);
      var handR = new THREE.Group(); handR.position.set(0, -2.8, 0); elbowR.add(handR);
      var crystalR = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 12), new THREE.MeshStandardMaterial({ color: CORE_CYAN, emissive: CORE_CYAN, emissiveIntensity: 2.0 }));
      crystalR.position.set(0, -0.2, 0); handR.add(crystalR);

      // leg pivots - slender
      var hipL = new THREE.Group(); hipL.position.set(-0.3, 0.0, 0.05); pelvis.add(hipL);
      var upperLegL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.0, 0.4), new THREE.MeshStandardMaterial({ color: ICE, emissive: ICE_CRACK, emissiveIntensity: 0.8 }));
      upperLegL.position.set(0, -1.5, 0); hipL.add(upperLegL);
      var kneeL = new THREE.Group(); kneeL.position.set(0, -3.0, 0); upperLegL.add(kneeL);
      var lowerLegL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.5, 0.35), new THREE.MeshStandardMaterial({ color: ICE, emissive: ICE_CRACK, emissiveIntensity: 0.8 }));
      lowerLegL.position.set(0, -1.25, 0); kneeL.add(lowerLegL);
      var footL = new THREE.Group(); footL.position.set(0, -2.5, 0); kneeL.add(footL);
      var iceFootL = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 12), new THREE.MeshStandardMaterial({ color: ICE, emissive: ICE_CRACK, emissiveIntensity: 1.0 }));
      iceFootL.position.set(0, -0.2, 0); footL.add(iceFootL);

      var hipR = new THREE.Group(); hipR.position.set(0.3, 0.0, 0.05); pelvis.add(hipR);
      var upperLegR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.0, 0.4), new THREE.MeshStandardMaterial({ color: ICE, emissive: ICE_CRACK, emissiveIntensity: 0.8 }));
      upperLegR.position.set(0, -1.5, 0); hipR.add(upperLegR);
      var kneeR = new THREE.Group(); kneeR.position.set(0, -3.0, 0); upperLegR.add(kneeR);
      var lowerLegR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.5, 0.35), new THREE.MeshStandardMaterial({ color: ICE, emissive: ICE_CRACK, emissiveIntensity: 0.8 }));
      lowerLegR.position.set(0, -1.25, 0); kneeR.add(lowerLegR);
      var footR = new THREE.Group(); footR.position.set(0, -2.5, 0); kneeR.add(footR);
      var iceFootR = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 12), new THREE.MeshStandardMaterial({ color: ICE, emissive: ICE_CRACK, emissiveIntensity: 1.0 }));
      iceFootR.position.set(0, -0.2, 0); footR.add(iceFootR);

      // back shard spikes
      for (var si = 0; si < 4; si++) {
        var spike = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), new THREE.MeshStandardMaterial({ color: CORE_CYAN, emissive: CORE_CYAN, emissiveIntensity: 2.0 }));
        spike.position.set((si - 1.5) * 0.3, 3.5 + 0.3 * si, 0); head.add(spike);
      }

      g.rig = {
        pelvis, torso, head,
        shoulderL, elbowL, handL,
        shoulderR, elbowR, handR,
        hipL, kneeL, footL,
        hipR, kneeR, footR,
        core,
        // animation state
        state: 'idle', timer: 0, enrage: false, phase: 1,
        armLSwingTarget: 0, armRSwingTarget: 0,
        elbowLBendTarget: 0, elbowRBendTarget: 0,
        hipSwingLTarget: 0, hipSwingRTarget: 0,
        kneeBendLTarget: 0, kneeBendRTarget: 0,
        headSwingTarget: 0, headPitchTarget: 0,
        coreIntensityTarget: 1.5, coreScaleTarget: 1.0,
        telegraph: false, slam: false, throw: false, hurt: false
      };

      return g;
    },

    _buildGloomRig: function (g, x, z) {
      var THREE = window.THREE;
      var PURPLE = 0x6a0dad, CLOAK = 0x2d0f3f, CORE_PURPLE = 0x9b59b6;

      // pelvis / hooded cloak base
      var pelvis = new THREE.Group();
      pelvis.position.set(0, 0, 0);
      g.add(pelvis);

      // long cloak segments
      for (var i = 0; i < 5; i++) {
        var seg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.3), new THREE.MeshStandardMaterial({ color: CLOAK, flatShading: true }));
        seg.position.set(0, -0.9 - i * 1.8, 0); seg.rotation.y = (i % 2 === 0 ? 0.1 : -0.1); pelvis.add(seg);
      }

      // torso
      var torso = new THREE.Group();
      torso.position.set(0, 2.5, 0);
      pelvis.add(torso);

      // scythe arm pivot
      var scytheGroup = new THREE.Group(); scytheGroup.position.set(0, 2.0, 0); torso.add(scytheGroup);

      // scythe arm: long sweep
      var scytheShaft = new THREE.Mesh(new THREE.BoxGeometry(0.15, 5.0, 0.15), new THREE.MeshStandardMaterial({ color: PURPLE, flatShading: true }));
      scytheShaft.position.set(0, -2.5, 0); scytheGroup.add(scytheShaft);
      var scytheBlade = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.2), new THREE.MeshStandardMaterial({ color: CORE_PURPLE, flatShading: true }));
      scytheBlade.position.set(0, -5.2, 0.1); scytheGroup.add(scytheBlade);

      // head (hooded)
      var head = new THREE.Group(); head.position.set(0, 4.0, 0); torso.add(head);
      var hood = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.0, 1.6), new THREE.MeshStandardMaterial({ color: CLOAK, flatShading: true }));
      hood.position.y = 1.0; head.add(hood);
      var eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.3, 7, 6), new THREE.MeshStandardMaterial({ color: CORE_PURPLE, emissive: CORE_PURPLE, emissiveIntensity: 4 }));
      eyeL.position.set(-0.5, 0.5, 0.8); head.add(eyeL);
      var eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.3, 7, 6), new THREE.MeshStandardMaterial({ color: CORE_PURPLE, emissive: CORE_PURPLE, emissiveIntensity: 4 }));
      eyeR.position.set(0.5, 0.5, 0.8); head.add(eyeR);

      // arm pivots - simple humanoid under cloak
      var shoulderL = new THREE.Group(); shoulderL.position.set(-0.7, 2.2, 0.3); torso.add(shoulderL);
      var upperL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.5, 0.3), new THREE.MeshStandardMaterial({ color: PURPLE, flatShading: true }));
      upperL.position.set(0, -1.25, 0); shoulderL.add(upperL);
      var elbowL = new THREE.Group(); elbowL.position.set(0, -2.5, 0); shoulderL.add(elbowL);
      var forearmL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.8, 0.25), new THREE.MeshStandardMaterial({ color: PURPLE, flatShading: true }));
      forearmL.position.set(0, -0.9, 0); elbowL.add(forearmL);
      var handL = new THREE.Group(); handL.position.set(0, -2.0, 0); elbowL.add(handL);
      var fistL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshStandardMaterial({ color: 0x1a1a2e, flatShading: true }));
      fistL.position.set(0, 0, 0); handL.add(fistL);

      var shoulderR = new THREE.Group(); shoulderR.position.set(0.7, 2.2, 0.3); torso.add(shoulderR);
      var upperR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.5, 0.3), new THREE.MeshStandardMaterial({ color: PURPLE, flatShading: true }));
      upperR.position.set(0, -1.25, 0); shoulderR.add(upperR);
      var elbowR = new THREE.Group(); elbowR.position.set(0, -2.5, 0); shoulderR.add(elbowR);
      var forearmR = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.8, 0.25), new THREE.MeshStandardMaterial({ color: PURPLE, flatShading: true }));
      forearmR.position.set(0, -0.9, 0); elbowR.add(forearmR);
      var handR = new THREE.Group(); handR.position.set(0, -2.0, 0); elbowR.add(handR);
      var fistR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshStandardMaterial({ color: 0x1a1a2e, flatShading: true }));
      fistR.position.set(0, 0, 0); handR.add(fistR);

      // leg pivots
      var hipL = new THREE.Group(); hipL.position.set(-0.3, 0.0, 0.05); pelvis.add(hipL);
      var upperLegL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.8, 0.35), new THREE.MeshStandardMaterial({ color: PURPLE, flatShading: true }));
      upperLegL.position.set(0, -1.4, 0); hipL.add(upperLegL);
      var kneeL = new THREE.Group(); kneeL.position.set(0, -2.8, 0); upperLegL.add(kneeL);
      var lowerLegL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.2, 0.3), new THREE.MeshStandardMaterial({ color: PURPLE, flatShading: true }));
      lowerLegL.position.set(0, -1.1, 0); kneeL.add(lowerLegL);
      var footL = new THREE.Group(); footL.position.set(0, -2.2, 0); kneeL.add(footL);
      var bootL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.2), new THREE.MeshStandardMaterial({ color: 0x1a1a2e, flatShading: true }));
      bootL.position.set(0, -0.1, 0.05); footL.add(bootL);

      var hipR = new THREE.Group(); hipR.position.set(0.3, 0.0, 0.05); pelvis.add(hipR);
      var upperLegR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.8, 0.35), new THREE.MeshStandardMaterial({ color: PURPLE, flatShading: true }));
      upperLegR.position.set(0, -1.4, 0); hipR.add(upperLegR);
      var kneeR = new THREE.Group(); kneeR.position.set(0, -2.8, 0); upperLegR.add(kneeR);
      var lowerLegR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.2, 0.3), new THREE.MeshStandardMaterial({ color: PURPLE, flatShading: true }));
      lowerLegR.position.set(0, -1.1, 0); kneeR.add(lowerLegR);
      var footR = new THREE.Group(); footR.position.set(0, -2.2, 0); kneeR.add(footR);
      var bootR = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.2), new THREE.MeshStandardMaterial({ color: 0x1a1a2e, flatShading: true }));
      bootR.position.set(0, -0.1, 0.05); footR.add(bootR);

      g.rig = {
        pelvis, torso, head,
        scytheGroup,
        shoulderL, elbowL, fistL,
        shoulderR, elbowR, fistR,
        hipL, kneeL, footL,
        hipR, kneeR, footR,
        // animation state
        state: 'idle', timer: 0, enrage: false, phase: 1,
        armLSwingTarget: 0, armRSwingTarget: 0,
        elbowLBendTarget: 0, elbowRBendTarget: 0,
        hipSwingLTarget: 0, hipSwingRTarget: 0,
        kneeBendLTarget: 0, kneeBendRTarget: 0,
        headSwingTarget: 0, headPitchTarget: 0,
        coreIntensityTarget: 2.0, coreScaleTarget: 1.0,
        telegraph: false, slam: false, throw: false, hurt: false
      };

      return g;
    },

    spawnBoss: function (kind, x, z) {
      var g = new THREE.Group();
      var hp, matColor, scale;
      if (kind === 'ember') { hp = 700; matColor = 0xffa500; scale = 1; }
      else if (kind === 'frost') { hp = 700; matColor = 0x4fc3f7; scale = 3.0; }
      else { hp = 900; matColor = 0x512da8; scale = 2.6; }

      g.position.set(x, 0, z);
      this.scene.add(g);

      if (kind === 'ember') {
        this._buildEmberRig(g, x, z);
      } else if (kind === 'frost') {
        this._buildFrostRig(g, x, z);
      } else {
        this._buildGloomRig(g, x, z);
      }

      var ent = { mesh: g, kind: 'boss', bossKind: kind, state: 'patrol', x: x, z: z, homeX: x, homeZ: z, targetX: x, targetZ: z, timer: 0, attackCd: 0, health: hp, maxHp: hp, alive: true, phase: 1, enrage: false };
      ent.mesh.position.y = kind === 'ember' ? 0 : kind === 'frost' ? 3.0 : 2.6;
      this.list.push(ent); this.bosses.push(ent);
      return ent;
    },

    // ---------- animation / pose blending ----------
    _lerp: function (a, b, t) { return a + (b - a) * t; },

    _updateBossRig: function (e, dt) {
      var g = e.mesh, rig = g.rig;
      if (!rig) return;
      if (!rig.core) rig.core = { rotation: { y: 0 }, scale: { setScalar: function(){}, set: function(){} }, material: { emissiveIntensity: 1, color: { set: function(){} }, emissive: { set: function(){} } } };
      var state = e.state, kind = e.bossKind;
      var phase = rig.phase;
      var timer = rig.timer += dt;
      var hpRatio = e.health / e.maxHp;
      var enrage = hpRatio <= 0.66 || (e.phase >= 2 && hpRatio <= 0.33);
      if (enrage && !rig.enrage) { rig.enrage = true; if (HD.hud) HD.hud.showToast('ENRAGED'); var pb = document.getElementById('phase-banner'); if (pb) { pb.textContent = 'ENRAGED'; pb.style.display = ''; } }

      // colour / intensity enrage multipliers
      var enrageMult = rig.enrage ? 1.8 : 1.0;
      var eyeColorEnrage = rig.enrage ? 0xffff00 : (kind === 'ember' ? 0xffa500 : kind === 'frost' ? 0x00ffff : 0x9b59b6);
      var coreIntensityBase = (kind === 'ember' ? 2.0 : kind === 'frost' ? 1.5 : 2.0) * enrageMult;
      var coreScaleBase = (kind === 'ember' ? 1.0 : kind === 'frost' ? 1.0 : 1.2) * enrageMult;

      // ---- state-driven animation ----
      if (state === 'idle') {
        // breathing torso rise
        var breathe = Math.sin(timer * 1.5) * 0.1;
        rig.torso.rotation.x = breathe * 0.3;
        rig.torso.scale.set(1, 1 + breathe * 0.15, 1);
        // arms sway heavy
        var armSway = Math.sin(timer * 0.8) * 0.3 * enrageMult;
        rig.shoulderL.rotation.z = armSway * 0.5; rig.elbowL.rotation.x = 0.15 + armSway * 0.1;
        rig.shoulderR.rotation.z = -armSway * 0.5; rig.elbowR.rotation.x = 0.15 + armSway * 0.1;
        // head scans slowly
        rig.head.rotation.y = Math.sin(timer * 0.4) * 0.15;
        // core pulse
        rig.core.rotation.y += 0.1;
        rig.core.scale.setScalar(coreScaleBase * (0.9 + 0.1 * Math.sin(timer * 2.0)));
        rig.core.material.emissiveIntensity = coreIntensityBase * (0.8 + 0.2 * Math.sin(timer * 2.0));
      } else if (state === 'chase' || state === 'patrol') {
        // heavy lumbering gait: opposite arm-leg swing slow
        var gaitPhase = timer * 2.0;
        var swing = Math.sin(gaitPhase) * 0.4 * enrageMult;
        // body roll side to side
        rig.torso.rotation.z = Math.sin(gaitPhase * 0.7) * 0.2 * enrageMult;
        // arms: opposite swing
        rig.shoulderL.rotation.z = swing * 0.6; rig.elbowL.rotation.x = 0.2 - swing * 0.1;
        rig.shoulderR.rotation.z = -swing * 0.6; rig.elbowR.rotation.x = 0.2 - swing * 0.1;
        // legs: hip drive + knee bend
        rig.hipL.rotation.z = swing * 0.4; rig.kneeL.rotation.x = 0.3 + Math.abs(swing) * 0.2;
        rig.hipR.rotation.z = -swing * 0.4; rig.kneeR.rotation.x = 0.3 + Math.abs(swing) * 0.2;
        // head forward focus
        rig.head.rotation.y = -Math.sin(gaitPhase * 0.3) * 0.1;
        // core pulse during movement
        rig.core.scale.setScalar(coreScaleBase * (0.95 + 0.05 * Math.sin(timer * 3.0)));
        rig.core.material.emissiveIntensity = coreIntensityBase * (0.9 + 0.1 * Math.sin(timer * 3.0));
      } else if (state === 'telegraph') {
        // raise both fists high, lean back, core flares bright, shake slightly
        rig.shoulderL.rotation.z = 1.2; rig.elbowL.rotation.x = 1.5; fistL.position.y = 2.0;
        rig.shoulderR.rotation.z = -1.2; rig.elbowR.rotation.x = 1.5; fistR.position.y = 2.0;
        rig.torso.rotation.z = -0.4; // lean back
        rig.core.material.emissiveIntensity = coreIntensityBase * (2.5 + 0.5 * Math.sin(timer * 4.0));
        rig.core.scale.setScalar(coreScaleBase * (1.5 + 0.5 * Math.sin(timer * 4.0)));
        // slight shake
        rig.torso.rotation.x = Math.sin(timer * 6.0) * 0.1;
      } else if (state === 'slam') {
        // fists crash down fast, torso pitch forward, dust ring scale out if effect exists
        var tSlam = Math.min(1, timer * 4);
        rig.shoulderL.rotation.z = 1.2 * (1 - tSlam); rig.elbowL.rotation.x = 1.5 * tSlam; fistL.position.y = 2.0 * (1 - tSlam);
        rig.shoulderR.rotation.z = -1.2 * (1 - tSlam); rig.elbowR.rotation.x = 1.5 * tSlam; fistR.position.y = 2.0 * (1 - tSlam);
        rig.torso.rotation.z = tSlam * 0.6; // pitch forward
        rig.torso.rotation.x = tSlam * 0.3; // pitch down
        // dust ring scale out (if exists)
        if (rig.dustRing) {
          var dr = rig.dustRing;
          dr.scale.set(1 + tSlam * 3, 1 + tSlam * 3, 1 + tSlam * 3);
          dr.opacity = 1 - tSlam;
        }
        // core flares
        rig.core.material.emissiveIntensity = coreIntensityBase * (3.0 - 2.0 * tSlam);
        rig.core.scale.setScalar(coreScaleBase * (2.0 - 1.0 * tSlam));
        // recover slowly after
        if (tSlam >= 1) {
          rig.core.material.emissiveIntensity = coreIntensityBase;
          rig.core.scale.setScalar(coreScaleBase);
          rig.torso.rotation.z = 0; rig.torso.rotation.x = 0;
          rig.shoulderL.rotation.z = 0; rig.elbowL.rotation.x = 0.15;
          rig.shoulderR.rotation.z = 0; rig.elbowR.rotation.x = 0.15;
          e.state = 'chase'; // return to patrol after slam
          rig.state = 'idle';
        }
      } else if (state === 'throw') {
        // one arm windup then hurl forward
        var tThrow = Math.min(1, timer * 3);
        // windup: left arm back
        rig.shoulderL.rotation.z = -1.0 * tThrow; rig.elbowL.rotation.x = 0.5 * tThrow;
        rig.shoulderR.rotation.z = 0.2; rig.elbowR.rotation.x = 0.15;
        // hurl forward at end
        if (tThrow >= 1) {
          rig.shoulderL.rotation.z = -1.0; rig.elbowL.rotation.x = 0.5;
          // reset after windup
          if (timer > 1.5) { e.state = 'chase'; rig.state = 'idle'; }
        }
      } else if (state === 'hurt') {
        // flinch recoil head/torso
        rig.head.rotation.x = -0.5;
        rig.torso.rotation.x = -0.3;
        if (timer > 0.3) { rig.head.rotation.x = 0; rig.torso.rotation.x = 0; e.state = 'chase'; rig.state = 'idle'; }
      }

      // enrage visual updates: eyes/core colour hotter, cracks brighter, spikes scale up
      if (rig.enrage) {
        // eyes
        if (rig.eyeL) { rig.eyeL.material.color.set(eyeColorEnrage); rig.eyeL.material.emissive.set(eyeColorEnrage); }
        if (rig.eyeR) { rig.eyeR.material.color.set(eyeColorEnrage); rig.eyeR.material.emissive.set(eyeColorEnrage); }
        // cracks brighter
        if (rig.crackMats) {
          for (var ci = 0; ci < rig.crackMats.length; ci++) {
            rig.crackMats[ci].emissiveIntensity = 2.0 * enrageMult;
          }
        }
        // spikes scale up
        if (rig.spikes) {
          for (var si = 0; si < rig.spikes.length; si++) {
            rig.spikes[si].scale.set(1 + 0.3 * enrageMult, 1 + 0.3 * enrageMult, 1 + 0.3 * enrageMult);
          }
        }
        // core colour hotter
        if (rig.core) {
          rig.core.material.color.set(eyeColorEnrage);
          rig.core.material.emissive.set(eyeColorEnrage);
        }
      }

      // position mesh above terrain
      g.position.set(e.x, 0, e.z);
    },

    // ---------- per-boss samplePose ----------
    _sampleBossPose: function (e) {
      var g = e.mesh, rig = g.rig;
      if (!rig) return { state: e.state, phase: rig ? rig.phase : 1 };
      // return key joint angles in radians
      return {
        state: e.state,
        phase: rig.phase,
        torsoX: rig.torso.rotation.x,
        torsoZ: rig.torso.rotation.z,
        headY: rig.head.rotation.y,
        headX: rig.head.rotation.x,
        shoulderLSwing: rig.shoulderL.rotation.z,
        shoulderRSwing: rig.shoulderR.rotation.z,
        elbowLBend: rig.elbowL.rotation.x,
        elbowRBend: rig.elbowR.rotation.x,
        hipLSwing: rig.hipL.rotation.z,
        hipRSwing: rig.hipR.rotation.z,
        kneeLBend: rig.kneeL.rotation.x,
        kneeRBend: rig.kneeR.rotation.x,
        coreScale: rig.core ? rig.core.scale.y : 1.0,
        coreIntensity: rig.core ? rig.core.material.emissiveIntensity : 1.0
      };
    },

    update: function (dt, hero, terrain) {
      for (var i = this.list.length - 1; i >= 0; i--) {
        var e = this.list[i];
        if (!e.alive) { this.scene.remove(e.mesh); this.list.splice(i, 1); continue; }
        this._updateEnt(e, dt, hero, terrain);
        if (e.health <= 0) {
          e.alive = false;
          if (e.kind === 'boss') {
            HD.inventory.coins += 150;
            if (HD.hud) HD.hud.showToast('Boss defeated — +150 coins');
          }
          this.scene.remove(e.mesh);
          this.list.splice(i, 1);
        }
      }
    },

    _updateEnt: function (e, dt, hero, terrain) {
      var hx = hero.position.x, hz = hero.position.z;
      var dx = hx - e.x, dz = hz - e.z;
      var dist = Math.sqrt(dx * dx + dz * dz);
      e.timer += dt;
      var kind = e.kind;

      if (kind === 'deer') {
        if (dist < 14 && e.state !== 'flee') e.state = 'flee';
        if (e.state === 'flee') {
          var ax = e.x - hx, az = e.z - hz;
          var d = Math.sqrt(ax * ax + az * az) || 1;
          e.x += (ax / d) * 6 * dt; e.z += (az / d) * 6 * dt;
          if (dist > 30) e.state = 'graze';
        } else if (e.state === 'graze' && e.timer > 3) {
          e.targetX = e.x + (Math.random() * 2 - 1) * 12;
          e.targetZ = e.z + (Math.random() * 2 - 1) * 12;
          e.timer = 0;
        }
        if (e.state === 'graze') {
          var tx = e.targetX, tz = e.targetZ;
          var dx2 = tx - e.x, dz2 = tz - e.z;
          var d2 = Math.sqrt(dx2 * dx2 + dz2 * dz2) || 1;
          e.x += (dx2 / d2) * 1.4 * dt; e.z += (dz2 / d2) * 1.4 * dt;
          // leg trot + head graze bob
          e.legTimer += dt;
          if (e.legTimer > 0.3) {
            e.legTimer = 0;
            // alternate leg lift simulation (visually via rig if exists, just timer here)
            e.mesh.children[0].rotation.x = Math.sin(e.legTimer * 5) * 0.1;
            e.mesh.children[1].rotation.y = Math.sin(e.legTimer * 5 + Math.PI) * 0.15; // head graze
          }
        }
      } else if (kind === 'bandit') {
        // state machine: patrol, suspicious, chase, attack, flee, search
        var hear = dist < 22;
        var see = dist < 40;
        if (hero.state === 'crouch') { see = dist < 16; hear = dist < 10; }
        if (e.state === 'patrol') {
          if (see || hear) { e.state = 'suspicious'; e.timer = 0; }
          else if (e.timer > 4) { e.x = e.homeX + (Math.random() * 2 - 1) * 8; e.z = e.homeZ + (Math.random() * 2 - 1) * 8; e.timer = 0; }
          else { var tdx = e.homeX - e.x, tdz = e.homeZ - e.z; var d = Math.sqrt(tdx * tdx + tdz * tdz) || 1; e.x += (tdx / d) * 1.2 * dt; e.z += (tdz / d) * 1.2 * dt; }
        } else if (e.state === 'suspicious') {
          if (e.timer > 2.5) { e.state = see ? 'chase' : 'search'; e.timer = 0; }
        } else if (e.state === 'search') {
          if (e.timer > 5) { e.state = 'patrol'; e.timer = 0; }
          else { var sx = e.homeX + Math.sin(e.timer) * 6, sz = e.homeZ + Math.cos(e.timer) * 6; var ddx = sx - e.x, ddz = sz - e.z; var d = Math.sqrt(ddx * ddx + ddz * ddz) || 1; e.x += (ddx / d) * 1.5 * dt; e.z += (ddz / d) * 1.5 * dt; }
          if (see) { e.state = 'chase'; e.timer = 0; }
        } else if (e.state === 'chase') {
          if (!see && !hear && e.timer > 6) { e.state = 'search'; e.timer = 0; }
          else {
            var d = dist || 1;
            e.x += (dx / d) * 4.6 * dt; e.z += (dz / d) * 4.6 * dt;
            if (dist < 2.4 && e.attackCd <= 0) { e.state = 'attack'; e.attackCd = 1.4; hero.takeDamage(e.type === 'tank' ? 18 : e.type === 'leader' ? 14 : 10); }
          }
        } else if (e.state === 'attack') {
          e.attackCd -= dt;
          if (e.attackCd <= 0) e.state = 'chase';
        } else if (e.state === 'flee') {
          var ax = e.x - hx, az = e.z - hz; var d = Math.sqrt(ax * ax + az * az) || 1;
          e.x += (ax / d) * 5 * dt; e.z += (az / d) * 5 * dt;
          if (dist > 45) e.state = 'patrol';
        }
      } else if (kind === 'boss') {
        // boss state machine
        if (dist < 34) { e.state = 'chase'; e.timer = 0; }
        e.timer += dt;
        // boss phases: enrage at 66% and 33% HP
        var hpRatio = e.maxHp > 0 ? e.health / e.maxHp : 1;
        if (!e.enrage && hpRatio <= 0.66) { e.enrage = true; e.phase = 2; if (HD.hud) HD.hud.showToast('ENRAGED'); var pb = document.getElementById('phase-banner'); if (pb) { pb.textContent = 'ENRAGED'; pb.style.display = ''; } }
        else if (e.phase < 3 && hpRatio <= 0.33) { e.phase = 3; if (HD.hud) HD.hud.showToast('ENRAGED'); var pb = document.getElementById('phase-banner'); if (pb) { pb.textContent = 'ENRAGED'; pb.style.display = ''; } }
        var mult = e.enrage ? 1.5 : 1;
        if (e.state === 'chase' && e.timer > 4) { e.state = 'patrol'; e.timer = 0; }
        e.attackCd = (e.attackCd || 0) - dt;
        if (e.state === 'chase') {
          if (dist < 3.4 && e.attackCd <= 0) { e.attackCd = 1.8; hero.takeDamage((e.bossKind === 'ember' ? 24 : e.bossKind === 'frost' ? 18 : 30) * mult); }
          else { var d = dist || 1; e.x += (dx / d) * 5.5 * mult * dt; e.z += (dz / d) * 5.5 * mult * dt; }
        } else {
          if (e.timer > 8) { e.timer = 0; e.homeX += (Math.random() * 2 - 1) * 10; e.homeZ += (Math.random() * 2 - 1) * 10; }
          var tx = e.homeX, tz = e.homeZ;
          var dx2 = tx - e.x, dz2 = tz - e.z;
          var d2 = Math.sqrt(dx2 * dx2 + dz2 * dz2) || 1;
          e.x += (dx2 / d2) * 1.8 * mult * dt; e.z += (dz2 / d2) * 1.8 * mult * dt;
        }
        // update the articulated rig animation
        this._updateBossRig(e, dt);
      }
      e.mesh.position.set(e.x, terrain ? terrain.getHeight(e.x, e.z) : 0, e.z);
      e.mesh.lookAt(e.x + dx, e.mesh.position.y, e.z + dz);
    },
  };
})();