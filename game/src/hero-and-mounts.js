// hero-and-mounts.js — articulated low-poly hero rig, movement physics, horse, boat, cart, glider.

var HD = window.HD || (window.HD = {});

(function () {
  var THREE = window.THREE;

  var HERO_SCALE = 1.5;
  var LEG_TOP = 0.95; // hip height in hero-local units (bottom of boots at ~0)
  var HIP_Y = 0.60;
  var CHEST_Y = 0.98;
  var HEAD_Y = 1.46;
  var ARM_LEN = 0.62; // upper arm
  var FORE_LEN = 0.56; // forearm
  var LEG_LEN = 0.55; // thigh
  var SHIN_LEN = 0.42; // shin
  var MAX_JOINT = Math.PI / 2 - 0.08;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // smooth lerp of a pose parameter toward its target (per-frame exponential, dt based)
  function damp(cur, target, lambda, dt) {
    return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
  }

  function mat(color) {
    return new THREE.MeshStandardMaterial({ color: color, flatShading: true });
  }

  function box(w, h, d, color) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
    m.castShadow = true;
    return m;
  }

  function sph(r, color, w, h) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, w || 8, h || 6), mat(color));
    m.castShadow = true;
    return m;
  }

  // pivot helper: group at joint origin, child mesh positioned along local +Y
  function joint(color) {
    return new THREE.Group();
  }

  function meshFromPivot(parent, geom, meshMat) {
    var m = new THREE.Mesh(geom, meshMat);
    m.castShadow = true;
    parent.add(m);
    return m;
  }

  HD.hero = {
    object: null,
    body: null, cloak: null, scarf: null, sword: null, shield: null,
    cameraPivot: null,
    rig: null,
    posePhase: 0,
    pose: {},
    position: new THREE.Vector3(-650, 6, -400),
    velocity: new THREE.Vector3(),
    speed: 0,
    state: 'idle', // idle, walk, run, jump, fall, glide, swim, climb, ride, attack, block, dodge, dead
    facing: new THREE.Vector3(0, 0, 1),
    health: 100, maxHealth: 100,
    stamina: 100, maxStamina: 100,
    hunger: 60, maxHunger: 100,
    temperature: 20,
    coins: 120,
    mounted: null, // 'horse'|'boat'|'cart'
    onGround: false,
    inWater: false,
    climbing: false,
    glide: false,
    animTime: 0,
    scarfPhase: 0,
    // runtime pose params (current) and target params (smoothed toward targets)
    p: {
      tRot: 0, tScaleY: 1,
      shoulderSwingL: 0, shoulderSwingR: 0,
      elbowBendL: 0.15, elbowBendR: 0.15,
      hipSwingL: 0, hipSwingR: 0,
      kneeBendL: 0, kneeBendR: 0,
      lean: 0, leanTarget: 0,
      headYaw: 0, headPitch: 0,
      armLSwing: 0, armRSwing: 0,
      armLBend: 0.15, armRBend: 0.15,
      legLSwing: 0, legRSwing: 0,
      legKBendL: 0, legKBendR: 0,
      bob: 0, bobTarget: 0,
      crouch: 0,
      dodgeRoll: 0,
      swordSwing: 0, shieldRaise: 0, swordHandRot: 0,
      armSwingL: 0, armSwingR: 0,
      legFlutter: 0, swimPitch: 0, armReach: 0,
      torsoTwist: 0,
      blend: 1
    },
    _prevGround: true,
    _prevY: 0,
    _dodgeT: 0,
    _landSquash: 0,
    _lastTarget: 0,
    init: function (scene) {
      var group = new THREE.Group();
      var TEAL=0x2a9d8f, TEALD=0x217a77, SKIN=0xeac39b, BROWN=0x5d4037, DARKT=0x2e3b46,
          RED=0xc62828, AMBER=0xffb300, LEATHER=0x4e342e, TAN=0x8d6e63, STONE=0x7a8b99;

      this.object = group;
      group.scale.setScalar(HERO_SCALE);

      // ---- hips / pelvis pivot ----
      var hips = new THREE.Group();
      hips.position.set(0, LEG_TOP + 0.02, 0);
      hips.name = 'hips';
      group.add(hips);
      this.rig = { hips: hips, torso: null, head: null, shoulderL: null, shoulderR: null,
        elbowL: null, elbowR: null, handL: null, handR: null, hipL: null, hipR: null,
        kneeL: null, kneeR: null, ankleL: null, ankleR: null, footL: null, footR: null };

      // pelvis mesh sits below the pivot (boots rest near y=0 at scale 1)
      var pelvis = box(0.5, 0.22, 0.34, TEAL);
      pelvis.position.y = -0.11;
      hips.add(pelvis);

      // ---- torso pivot (chest) ----
      var torso = new THREE.Group();
      torso.position.set(0, CHEST_Y, 0);
      torso.name = 'torso';
      hips.add(torso);
      this.rig.torso = torso;

      // chest / tunic
      var chest = box(0.56, 0.62, 0.4, TEAL);
      chest.position.set(0, 0.12, 0);
      torso.add(chest);
      // belt
      var belt = box(0.58, 0.14, 0.42, BROWN);
      belt.position.set(0, -0.28, 0);
      torso.add(belt);
      var buckle = box(0.12, 0.1, 0.1, AMBER);
      buckle.position.set(0, -0.28, 0.22);
      torso.add(buckle);
      // tunic skirt panels (slightly wider, darker hem)
      var hemL = box(0.3, 0.3, 0.36, TEALD);
      hemL.position.set(-0.13, -0.52, 0);
      torso.add(hemL);
      var hemR = box(0.3, 0.3, 0.36, TEALD);
      hemR.position.set(0.13, -0.52, 0);
      torso.add(hemR);
      // tunic back (cape) — 3 chained segments hanging from the shoulders
      var back0 = box(0.4, 0.42, 0.12, TEALD);
      back0.position.set(0, -0.16, -0.24);
      torso.add(back0);
      var back1 = box(0.4, 0.42, 0.12, TEALD);
      back1.position.set(0, -0.5, -0.24);
      torso.add(back1);
      var back2 = box(0.4, 0.42, 0.12, TEALD);
      back2.position.set(0, -0.84, -0.24);
      torso.add(back2);
      this.cloak = new THREE.Group();
      this.cloak.add(back0, back1, back2);
      this.cloak.name = 'cloak';
      // chain transform will be applied per frame in _poseHero

      // ---- head pivot ----
      var head = new THREE.Group();
      head.position.set(0, 0.55, 0);
      head.name = 'head';
      torso.add(head);
      this.rig.head = head;

      var skull = sph(0.27, SKIN, 10, 8);
      skull.position.y = 0.06;
      head.add(skull);
      // jaw/chin
      var jaw = box(0.2, 0.12, 0.2, SKIN);
      jaw.position.set(0, -0.1, 0.04);
      head.add(jaw);
      // eyes
      var eyeMat = mat(DARKT);
      var eyeL = box(0.05, 0.05, 0.03, 0xffffff);
      eyeL.position.set(-0.1, 0.1, 0.22);
      head.add(eyeL);
      var eyeR = box(0.05, 0.05, 0.03, 0xffffff);
      eyeR.position.set(0.1, 0.1, 0.22);
      head.add(eyeR);
      // hair cap
      var hair = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(TEALD));
      hair.position.y = 0.16;
      hair.scale.set(1, 1.15, 1);
      head.add(hair);
      // hair tufts
      var tuftL = box(0.14, 0.1, 0.08, TEALD);
      tuftL.position.set(-0.2, 0.32, 0.12); tuftL.rotation.z = 0.5;
      head.add(tuftL);
      var tuftR = box(0.14, 0.1, 0.08, TEALD);
      tuftR.position.set(0.2, 0.32, 0.12); tuftR.rotation.z = -0.5;
      head.add(tuftR);
      // scarf: 3 chained segments from neck, trailing behind (cloth)
      var scarfBase = new THREE.Group();
      scarfBase.position.set(0, 0.18, 0.22);
      scarfBase.name = 'scarf';
      head.add(scarfBase);
      this.scarf = scarfBase;
      var seg0 = box(0.16, 0.12, 0.55, RED); seg0.position.set(0, 0, -0.1); scarfBase.add(seg0);
      var seg1 = box(0.14, 0.1, 0.5, RED); seg1.position.set(0, -0.02, -0.45); scarfBase.add(seg1);
      var seg2 = box(0.12, 0.08, 0.45, RED); seg2.position.set(0, -0.02, -0.78); scarfBase.add(seg2);

      // ---- shoulders ----
      var shoulderSpec = [[-0.34, 0.62, 0], [0.34, 0.62, 0]];
      this.rig.shoulderL = new THREE.Group();
      this.rig.shoulderR = new THREE.Group();
      this.rig.shoulderL.name = 'shoulderL';
      this.rig.shoulderR.name = 'shoulderR';
      torso.add(this.rig.shoulderL);
      torso.add(this.rig.shoulderR);

      // ---- arms ----
      function buildArm(shoulder, upperColor, gloveMat) {
        var upper = meshFromPivot(shoulder, new THREE.BoxGeometry(0.17, ARM_LEN, 0.2), mat(upperColor));
        upper.position.y = -ARM_LEN / 2;
        shoulder.add(upper);
        // elbow pivot below upper arm end
        var elbow = new THREE.Group();
        elbow.position.y = -ARM_LEN;
        shoulder.add(elbow);
        this.rig[shoulder === this.rig.shoulderL ? 'elbowL' : 'elbowR'] = elbow;
        var fore = meshFromPivot(elbow, new THREE.BoxGeometry(0.15, FORE_LEN, 0.18), mat(upperColor));
        fore.position.y = -FORE_LEN / 2;
        elbow.add(fore);
        var hand = new THREE.Group();
        hand.position.y = -FORE_LEN;
        elbow.add(hand);
        this.rig[shoulder === this.rig.shoulderL ? 'handL' : 'handR'] = hand;
        var cuff = box(0.17, 0.14, 0.2, LEATHER);
        cuff.position.y = -0.02;
        hand.add(cuff);
        var skin = sph(0.12, SKIN, 8, 6);
        skin.position.y = -0.18;
        hand.add(skin);
        return hand;
      }

      var handL = buildArm.call(this, this.rig.shoulderL, TEAL, mat(SKIN));
      var handR = buildArm.call(this, this.rig.shoulderR, TEAL, mat(SKIN));
      this.rig.handL = handL;
      this.rig.handR = handR;

      // ---- legs ----
      function buildLeg(hip, upperColor) {
        var thigh = meshFromPivot(hip, new THREE.BoxGeometry(0.22, LEG_LEN, 0.24), mat(upperColor));
        thigh.position.y = -LEG_LEN / 2;
        hip.add(thigh);
        var knee = new THREE.Group();
        knee.position.y = -LEG_LEN;
        hip.add(knee);
        this.rig[hip === this.rig.hipL ? 'kneeL' : 'kneeR'] = knee;
        var shin = meshFromPivot(knee, new THREE.BoxGeometry(0.19, SHIN_LEN, 0.22), mat(TEALD));
        shin.position.y = -SHIN_LEN / 2;
        knee.add(shin);
        var ankle = new THREE.Group();
        ankle.position.y = -SHIN_LEN;
        knee.add(ankle);
        this.rig[hip === this.rig.hipL ? 'ankleL' : 'ankleR'] = ankle;
        var foot = new THREE.Group();
        foot.position.y = 0;
        ankle.add(foot);
        this.rig[hip === this.rig.hipL ? 'footL' : 'footR'] = foot;
        var boot = box(0.26, 0.3, 0.4, BROWN);
        boot.position.set(0, -0.15, 0.06);
        foot.add(boot);
        var toe = box(0.24, 0.16, 0.18, DARKT);
        toe.position.set(0, -0.2, 0.26);
        foot.add(toe);
      }
      this.rig.hipL = new THREE.Group();
      this.rig.hipR = new THREE.Group();
      this.rig.hipL.name = 'hipL';
      this.rig.hipR.name = 'hipR';
      hips.add(this.rig.hipL);
      hips.add(this.rig.hipR);
      this.rig.hipL.position.set(-0.16, 0.06, 0);
      this.rig.hipR.position.set(0.16, 0.06, 0);
      buildLeg.call(this, this.rig.hipL, TEAL);
      buildLeg.call(this, this.rig.hipR, TEAL);

      // ---- belt / satchel / boots accents ----
      var satchel = box(0.28, 0.4, 0.2, LEATHER);
      satchel.position.set(0.42, 0.02, 0.45);
      torso.add(satchel);
      var satFlap = box(0.3, 0.12, 0.06, BROWN);
      satFlap.position.set(0.42, 0.14, 0.56);
      torso.add(satFlap);

      // ---- sword parented to right hand pivot ----
      var swordPivot = new THREE.Group();
      swordPivot.name = 'swordPivot';
      handR.add(swordPivot);
      this.rig.swordPivot = swordPivot;
      var sword = box(0.07, 1.05, 0.07, AMBER);
      sword.position.set(0, -0.62, 0.02);
      sword.castShadow = true;
      swordPivot.add(sword);
      var guard = box(0.24, 0.08, 0.09, LEATHER);
      guard.position.set(0, -0.09, 0.02);
      swordPivot.add(guard);
      var pommel = sph(0.07, RED, 8, 6);
      pommel.position.set(0, 0.06, 0.02);
      swordPivot.add(pommel);
      this.sword = swordPivot;

      // ---- shield on left forearm ----
      var shieldPivot = new THREE.Group();
      shieldPivot.name = 'shieldPivot';
      handL.add(shieldPivot);
      this.rig.shieldPivot = shieldPivot;
      var shield = box(0.24, 0.4, 0.07, 0x8d6e63);
      shield.position.set(0, -0.28, -0.1);
      shield.castShadow = true;
      shieldPivot.add(shield);
      var rim = box(0.27, 0.43, 0.05, TAN);
      rim.position.set(0, -0.28, -0.14);
      shieldPivot.add(rim);
      var boss = box(0.12, 0.12, 0.06, RED);
      boss.position.set(0, -0.28, -0.19);
      shieldPivot.add(boss);
      this.shield = shieldPivot;

      // ---- ground shadow ----
      var shadow = new THREE.Mesh(new THREE.CircleGeometry(0.62, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.01;
      group.add(shadow);
      this.shadow = shadow;

      // ---- mount ghosts are parented under the hero group so they ride along ----
      // (horse/boat/cart objects are separate scene objects; hero stays grounded on them)

      this._poseTarget(0);
      group.position.copy(this.position);
      group.rotation.set(0, 0, 0);
      scene.add(group);
      this.cameraPivot = new THREE.Object3D();
      scene.add(this.cameraPivot);
    },
    _posePhaseNow: function (st) {
      var rate = st === 'run' ? 17 : (st === 'walk' || st === 'ride') ? 10 : 0;
      return this.animTime * rate;
    },
    // set smoothed target params; values are in hero-local radians/units
    _poseTarget: function (phase) {
      var T = this.p, t = T;
      var st = this.state, speed = this.speed, f = this.facing;
      var isRun = st === 'run';
      var isWalk = st === 'walk' || st === 'ride';
      var speedNorm = clamp(speed / 11, 0, 1);
      var T0 = phase;
      var cyc = isRun ? 1.6 : (isWalk ? 1.1 : 0);
      var phaseRate = (isRun ? 17 : isWalk ? 10 : 0);
      var ph = (typeof T0 === 'number' ? T0 : this.posePhase);

      t.bobTarget = (st === 'walk' || st === 'run') ? Math.abs(Math.sin(ph * Math.PI)) * 0.09 * speedNorm : 0;
      t.leanTarget = (st === 'run' ? 0.22 : 0.08) * speedNorm + (st === 'climb' ? 0.4 : 0);
      t.headYawTarget = Math.sin(this.animTime * 0.35) * 0.35;
      t.headPitchTarget = st === 'climb' ? 0.45 : 0;
      t.swordSwingTarget = 0;
      t.shieldRaiseTarget = 0;
      t.dodgeRollTarget = 0;
      t.crouchTarget = 0;
      t.torsoTwistTarget = 0;
      t.swimPitchTarget = 0;
      t.armReachTarget = 0;
      t.legFlutterTarget = 0;

      if (st === 'idle') {
        t.armSwingLTarget = 0; t.armSwingRTarget = 0;
        t.legLSwingTarget = 0; t.legRSwingTarget = 0;
        t.legKBendTargetL = 0.12; t.legKBendTargetR = 0.12;
      } else if (st === 'walk' || st === 'run') {
        var sw = isRun ? 1 : 0.7;
        t.armSwingLTarget = -Math.sin(ph) * 0.9 * sw;
        t.armSwingRTarget = Math.sin(ph) * 0.9 * sw;
        t.legLSwingTarget = Math.sin(ph) * 1.05 * sw;
        t.legRSwingTarget = -Math.sin(ph) * 1.05 * sw;
        t.legKBendTargetL = clamp(0.25 + Math.max(0, Math.sin(ph - 1.2)) * 1.1, 0, MAX_JOINT) * (isRun ? 1 : 0.8);
        t.legKBendTargetR = clamp(0.25 + Math.max(0, Math.sin(-ph - 1.2)) * 1.1, 0, MAX_JOINT) * (isRun ? 1 : 0.8);
        t.armLBendTarget = isRun ? 1.9 : 1.5;
        t.armRBendTarget = isRun ? 1.9 : 1.5;
      } else if (st === 'jump') {
        t.crouchTarget = -0.15;
        t.legKBendTargetL = 1.3; t.legKBendTargetR = 1.3;
        t.legLSwingTarget = 0.5; t.legRSwingTarget = 0.5;
        t.armSwingLTarget = 0.9; t.armSwingRTarget = 0.9;
        t.armLBendTarget = 0.3; t.armRBendTarget = 0.3;
      } else if (st === 'fall') {
        t.legKBendTargetL = 0.6; t.legKBendTargetR = 0.6;
        t.legLSwingTarget = -0.4; t.legRSwingTarget = 0.4;
        t.armSwingLTarget = -0.9; t.armSwingRTarget = 0.9;
        t.armLBendTarget = 0.6; t.armRBendTarget = 0.6;
      } else if (st === 'glide') {
        t.legLSwingTarget = 0; t.legRSwingTarget = 0;
        t.legKBendTargetL = 0.4; t.legKBendTargetR = 0.4;
        t.armSwingLTarget = 1.1; t.armSwingRTarget = 1.1;
        t.armLBendTarget = 0.25; t.armRBendTarget = 0.25;
        t.swimPitchTarget = 0;
      } else if (st === 'swim') {
        t.swimPitchTarget = -1.15;
        t.armSwingLTarget = Math.sin(ph) * 1.2;
        t.armSwingRTarget = -Math.sin(ph) * 1.2;
        t.legFlutterTarget = Math.sin(ph * 2) * 0.5;
        t.armLBendTarget = 1.2; t.armRBendTarget = 1.2;
      } else if (st === 'climb') {
        t.leanTarget = 0.55;
        t.armSwingLTarget = 1.3; t.armSwingRTarget = -1.3;
        t.armLBendTarget = 0.5; t.armRBendTarget = 0.5;
        t.legLSwingTarget = Math.sin(ph) * 0.5;
        t.legRSwingTarget = -Math.sin(ph) * 0.5;
        t.legKBendTargetL = 0.9; t.legKBendTargetR = 0.9;
      } else if (st === 'attack') {
        t.torsoTwistTarget = 0.6;
        t.swordSwingTarget = Math.sin(ph) * 1.4;
        t.armSwingRTarget = -Math.sin(ph) * 2.2;
        t.armRBendTarget = 0.4;
        t.armSwingLTarget = Math.sin(ph) * 0.5;
        t.armLBendTarget = 1.2;
      } else if (st === 'block') {
        t.shieldRaiseTarget = 1.2;
        t.crouchTarget = 0.4;
        t.armSwingLTarget = -1.6;
        t.armLBendTarget = 0.2;
        t.armSwingRTarget = 0;
        t.armRBendTarget = 1.0;
      } else if (st === 'dodge') {
        t.dodgeRollTarget = Math.sin(ph * Math.PI) * Math.PI;
        t.crouchTarget = 0.5;
        t.armSwingLTarget = -0.6; t.armSwingRTarget = 0.6;
      } else if (st === 'ride') {
        t.legKBendTargetL = 1.1; t.legKBendTargetR = 1.1;
        t.legLSwingTarget = 0; t.legRSwingTarget = 0;
        t.armSwingLTarget = 0; t.armSwingRTarget = 0;
        t.armLBendTarget = 1.3; t.armRBendTarget = 1.3;
        t.bobTarget = Math.abs(Math.sin(this.animTime * 6)) * 0.05;
      }

      // derived joint targets (sword swing arc, shield raise, dodge roll handled separately)
      t.armRSwingTarget = t.armRSwingTarget || 0;
      t.shoulderSwingL = t.armSwingLTarget;
      t.shoulderSwingR = t.armSwingRTarget;
      t.elbowBendL = t.armLBendTarget;
      t.elbowBendR = t.armRBendTarget;
      t.hipSwingL = t.legLSwingTarget;
      t.hipSwingR = t.legRSwingTarget;
      t.kneeBendL = t.legKBendTargetL;
      t.kneeBendR = t.legKBendTargetR;
      t.crouch = t.crouchTarget;
      t.lean = t.leanTarget;
      t.headYaw = t.headYawTarget;
      t.headPitch = t.headPitchTarget;
      t.bob = t.bobTarget;
      t.swordSwing = t.swordSwingTarget;
      t.shieldRaise = t.shieldRaiseTarget;
      t.torsoTwist = t.torsoTwistTarget;
      t.swimPitch = t.swimPitchTarget;
      t.armReach = t.armReachTarget;
      t.legFlutter = t.legFlutterTarget;
      t.dodgeRoll = t.dodgeRollTarget;
    },
    // per-frame update: advance animTime, update state from input, call animation
    update: function (dt, input, camera, terrain) {
      var h = this;
      var moveX = (input.left ? -1 : 0) + (input.right ? 1 : 0);
      var moveZ = (input.up ? 1 : 0) + (input.down ? -1 : 0);
      var moving = moveX !== 0 || moveZ !== 0;
      var sprint = input.sprint ? 14 : 9;
      // determine state based on conditions
      if (h.mounted) {
        h.state = 'ride';
      } else if (h.inWater) {
        h.state = 'swim';
      } else if (h.glide) {
        h.state = 'glide';
      } else if (h.climbing) {
        h.state = 'climb';
      } else if (input.attack) {
        h.state = 'attack';
      } else if (input.block) {
        h.state = 'block';
      } else if (input.dodge) {
        h.state = 'dodge';
      } else if (moving && input.sprint) {
        h.state = 'run';
      } else if (moving) {
        h.state = 'walk';
      } else {
        h.state = 'idle';
      }
      // advance animTime
      h.animTime += dt * (h.speed / 5 || 1);
      // smooth speed toward target
      h.speed = clamp(h.speed, 0, 11);
      if (moving) h.speed = sprint;
      // update facing
      if (moving) {
        h.facing.set(moveX, 0, moveZ).normalize();
      }
      // call animation visuals
      h._animateVisuals(dt, h.state, moving, h.inWater);
      // update position based on speed and time
      var fwd = new THREE.Vector3(h.facing.x, 0, h.facing.z);
      if (moving && h.speed > 0) {
        h.position.add(fwd.multiplyScalar(h.speed * dt));
      }
      h.object.position.copy(h.position);
    },
    _animateVisuals: function (dt, state, moving, inWater) {
      if (!this.rig) return;
      var st = this.state;
      // advance the gait phase with dt so it tracks real time regardless of state calls
      this.posePhase += dt * (st === 'run' ? 17 : (st === 'walk' || st === 'ride') ? 10 : 0);
      this.scarfPhase += dt * 5;

      var T = this.p;
      // blended target params from the state machine (phase advances with animTime so the
      // cycle keeps moving even if a caller holds posePhase static)
      this._poseTarget(this._posePhaseNow(st));
      var K = 14;
      // smooth every pose parameter toward its target (no snapping)
      function d(name, lambda) { T[name] = damp(T[name], T[name + 'Target'], lambda || K, dt); }
      d('bob'); d('lean'); d('headYaw'); d('headPitch'); d('crouch'); d('dodgeRoll');
      d('torsoTwist'); d('swimPitch'); d('armReach'); d('legFlutter'); d('swordSwing'); d('shieldRaise');
      // phase offset handled by _poseTarget targets (arm/leg swing opposite signs there)
      d('armSwingL', 16); d('armSwingR', 16); d('legLSwing', 16); d('legRSwing', 16);
      d('armLBend', 16); d('armRBend', 16); d('legKBendL', 16); d('legKBendR', 16);
      // mirror smoothed arm/leg values into derived joint params used by samplePose
      T.shoulderSwingL = T.armSwingL;
      T.shoulderSwingR = T.armSwingR;
      T.elbowBendL = T.armLBend;
      T.elbowBendR = T.armRBend;
      T.hipSwingL = T.legLSwing;
      T.hipSwingR = T.legRSwing;
      T.kneeBendL = T.legKBendL;
      T.kneeBendR = T.legKBendR;

      // shadow visibility
      this.shadow.visible = st !== 'swim' && st !== 'glide' && this.mounted !== 'boat';
      if (this.shadow.visible) this.shadow.position.y = 0.02;

      // continuous body sway from the current cycle phase (idle breathing, gait)
      var t = Math.sin(this.posePhase * Math.PI * 2) * 0.5;
      var cycle = (st === 'walk' || st === 'run') ? 0.5 : 0.0;
      T.tScaleY = 1 + T.bob * 0.5 + cycle * t * 0.02;

      // ---- apply rig ----
      var rig = this.rig;
      var cH = Math.cos(T.headYaw), sH = Math.sin(T.headYaw);
      headQuat(rig.head, 0, T.headYaw, T.headPitch);
      var lean = T.lean, twist = T.torsoTwist;
      rig.torso.rotation.z = lean;
      rig.torso.rotation.y = twist * 0.5;
      rig.torso.rotation.x = -lean * 0.6;
      rig.torso.scale.set(1, T.tScaleY, 1);
      rig.hips.position.y = LEG_TOP + 0.02 - T.crouch * 0.35;
      rig.hips.position.x = Math.sin(T.headYaw) * 0.02;

      // arms: swing at shoulder, bend at elbow, rotation at wrist for sword/shield
      rig.shoulderL.rotation.z = T.hipSwingL * -0.75;
      rig.shoulderR.rotation.z = T.hipSwingR * -0.75;
      rig.shoulderL.rotation.x = -T.armSwingL * 0.55;
      rig.shoulderR.rotation.x = -T.armSwingR * 0.55;
      rig.elbowL.rotation.x = T.elbowBendL;
      rig.elbowR.rotation.x = T.elbowBendR;
      rig.handL.rotation.y = -T.shieldRaise * 0.9;
      rig.handR.rotation.y = T.swordSwing * 0.6;
      // sword swings around the hand pivot so the blade arcs across the body
      if (this.rig.swordPivot) {
        this.rig.swordPivot.rotation.z = T.swordSwing * 0.9 + Math.sin(this.animTime * 9) * 0.05;
        this.rig.swordPivot.rotation.x = T.swordSwing * 0.4;
        this.rig.swordPivot.rotation.y = -T.swordSwing * 0.3;
      }
      if (this.rig.shieldPivot) {
        this.rig.shieldPivot.rotation.z = T.shieldRaise * 0.7;
        this.rig.shieldPivot.rotation.x = -T.shieldRaise * 0.6;
      }

      // legs: hip swing, knee bend (phase offset by half cycle), foot roll
      rig.hipL.rotation.z = T.hipSwingL;
      rig.hipR.rotation.z = T.hipSwingR;
      rig.hipL.rotation.x = T.legLSwing * 0.4;
      rig.hipR.rotation.x = T.legRSwing * 0.4;
      rig.kneeL.rotation.x = T.kneeBendL;
      rig.kneeR.rotation.x = T.kneeBendR;
      rig.ankleL.rotation.x = -T.kneeBendL * 0.4;
      rig.ankleR.rotation.x = -T.kneeBendR * 0.4;
      if (st === 'swim') {
        rig.kneeL.rotation.x = T.kneeBendL + Math.sin(this.posePhase * 2) * 0.35;
        rig.kneeR.rotation.x = T.kneeBendR - Math.sin(this.posePhase * 2) * 0.35;
      }

      // climb: knees lift and torso presses toward the wall
      if (st === 'climb') {
        rig.hipL.rotation.z = Math.sin(this.posePhase) * 0.5;
        rig.hipR.rotation.z = -Math.sin(this.posePhase) * 0.5;
        rig.kneeL.rotation.x = 1.0 + Math.cos(this.posePhase) * 0.4;
        rig.kneeR.rotation.x = 1.0 - Math.cos(this.posePhase) * 0.4;
        rig.torso.rotation.x = 0.5;
      }

      // swim: horizontal body pitch, arm strokes, leg flutter kick
      if (st === 'swim') {
        rig.torso.rotation.x = T.swimPitch;
        rig.hips.rotation.x = T.swimPitch * 0.5;
        rig.hipL.rotation.x = Math.sin(this.posePhase) * 0.5;
        rig.hipR.rotation.x = -Math.sin(this.posePhase) * 0.5;
      }

      // paraglide (glide): legs dangle, arms up, body sway
      if (st === 'glide') {
        rig.torso.rotation.x = -0.5;
        rig.hipL.rotation.z = 0.35; rig.hipR.rotation.z = -0.35;
        rig.kneeL.rotation.x = 0.35; rig.kneeR.rotation.x = 0.35;
        rig.shoulderL.rotation.z = -2.2; rig.shoulderR.rotation.z = 2.2;
        rig.elbowL.rotation.x = 0.3; rig.elbowR.rotation.x = 0.3;
      }

      // dodge: full body roll
      if (T.dodgeRoll) {
        this.object.rotation.z = T.dodgeRoll;
        this.object.rotation.x = Math.sin(this.posePhase * Math.PI) * 0.3;
      } else {
        this.object.rotation.z = 0;
        this.object.rotation.x = 0;
      }

      // crouch squash/stretch on the whole root when landing (squash then recover)
      if (st === 'jump' || st === 'fall' || st === 'land') {
        var vy = this.velocity ? this.velocity.y : 0;
        if (this._prevGround && vy < 0) this._landSquash = 1;
        this._prevGround = false;
      } else {
        this._prevGround = true;
        this._landSquash = Math.max(0, this._landSquash - dt * 3);
      }
      T.tScaleY *= 1 - T.crouch * 0.12;
      this.object.scale.set(HERO_SCALE * (1 + T.crouch * 0.1 + this._landSquash * 0.06), HERO_SCALE * (1 - T.crouch * 0.14 - this._landSquash * 0.1), HERO_SCALE * (1 + T.crouch * 0.1 + this._landSquash * 0.06));

      // scarf/cape: 3 chained segments, lag and sway with speed and phase
      var lag = Math.min(1, this.speed / 11);
      var sway = Math.sin(this.scarfPhase) * (0.15 + lag * 0.5);
      var clothY = -0.02 - lag * 0.06;
      this.cloak.position.y = clothY;
      this.cloak.rotation.z = 0.18 + sway * 0.6;
      this.cloak.rotation.x = -1.35 + Math.sin(this.scarfPhase * 1.3) * 0.12;
      this.scarf.rotation.z = -0.4 + sway * 1.1;
      this.scarf.rotation.x = -0.25 + Math.sin(this.scarfPhase * 0.8) * 0.2;
      this.scarf.position.y = clothY - 0.02 - lag * 0.05;
      this.scarf.position.z = 0.22 + lag * 0.06;

      // cape tilt follows torso lean a bit more
      this.cloak.rotation.z += lean * 0.8;
      this.cloak.rotation.y = twist * 0.7;

      // ground shadow follows the hero's feet and shrinks when airborne
      if (this.shadow.visible) {
        this.shadow.position.set(0, 0.01, 0);
        this.shadow.scale.setScalar(this._landSquash > 0.5 ? 0.8 : 1);
      }
    },
    // sample rounded joint angles for headless tests
    samplePose: function () {
      var T = this.p;
      return {
        tRot: round3(T.tRot),
        torsoRoll: round3(T.lean),
        torsoTwist: round3(T.torsoTwist),
        headYaw: round3(T.headYaw),
        headPitch: round3(T.headPitch),
        shoulderLSwing: round3(T.shoulderSwingL),
        shoulderRSwing: round3(T.shoulderSwingR),
        elbowLBend: round3(T.elbowBendL),
        elbowRBend: round3(T.elbowBendR),
        hipLSwing: round3(T.hipSwingL),
        hipRSwing: round3(T.hipSwingR),
        kneeLBend: round3(T.kneeBendL),
        kneeRBend: round3(T.kneeBendR),
        swordSwing: round3(T.swordSwing),
        shieldRaise: round3(T.shieldRaise),
        dodgeRoll: round3(T.dodgeRoll),
        bob: round3(T.bob),
        crouch: round3(T.crouch),
        swimPitch: round3(T.swimPitch)
      };
    },
    _groundHeight: function (terrain) {
      if (!terrain) return null;
      var h = terrain.getHeight(this.position.x, this.position.z);
      return h;
    },
    _groundHeightHD: function () { return 0; },
    _climbProbe: function (terrain) {
      if (!terrain || !terrain.getHeight) return false;
      var here = terrain.getHeight(this.position.x, this.position.z);
      var fx = this.facing.x, fz = this.facing.z;
      var len = Math.sqrt(fx * fx + fz * fz) || 1;
      var ax = this.position.x + (fx / len) * 3;
      var az = this.position.z + (fz / len) * 3;
      var ahead = terrain.getHeight(ax, az);
      return (ahead - here) > 2.2;
    },
    takeDamage: function (amount) {
      this.health -= amount;
      if (this.health < 0) this.health = 0;
    },
    heal: function (amount) { this.health = Math.min(this.maxHealth, this.health + amount); },
    // mounts
    mount: function (kind) { this.mounted = kind; },
    dismount: function () { this.mounted = null; },
    _updateMount: function (dt, input, camera, terrain) {
      // simple mount: move forward/back, turn
      var turn = 0;
      if (input.left) turn = 1;
      if (input.right) turn = -1;
      this.object.rotation.y += turn * dt * 2.5;
      var fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(this.object.quaternion);
      var sp = input.up ? (input.sprint ? 14 : 9) : (input.down ? -5 : 0);
      this.position.add(fwd.multiplyScalar(sp * dt));
      var gh = terrain ? terrain.getHeight(this.position.x, this.position.z) : 0;
      this.position.y = gh + 1.2;
      this.object.position.copy(this.position);
      this.animTime += dt * 2;
      this.speed = Math.abs(sp);
      this.state = 'ride';
      if (this.rig) {
        this._poseTarget(this.posePhase);
        this.posePhase += dt * 6;
        var T = this.p;
        T.hipSwingL = damp(T.hipSwingL, 0, 10, dt);
        T.hipSwingR = damp(T.hipSwingR, 0, 10, dt);
        T.kneeBendL = damp(T.kneeBendL, 1.1, 8, dt);
        T.kneeBendR = damp(T.kneeBendR, 1.1, 8, dt);
        T.elbowBendL = damp(T.elbowBendL, 1.3, 8, dt);
        T.elbowBendR = damp(T.elbowBendR, 1.3, 8, dt);
        this._animateVisuals(dt, 'ride', false, false);
      }
    },
  };

  function headQuat(head, x, y, z) {
    head.rotation.set(x, y, z);
  }

  function round3(v) { return Math.round(v * 1000) / 1000; }

  // ---- Horse model ----
  HD.horse = { object: null, active: false };
  HD.horse.spawn = function (scene, x, z) {
    var BROWN=0x6d4c41, DARK=0x3e2723, TAN=0x8d6e63;
    var group = new THREE.Group();
    var body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.75, 1.9), new THREE.MeshStandardMaterial({ color: BROWN, flatShading: true }));
    body.position.y = 0.95;
    group.add(body);
    // neck
    var neck = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.6, 0.75), new THREE.MeshStandardMaterial({ color: BROWN, flatShading: true }));
    neck.position.set(0.62, 1.32, -0.92);
    neck.rotation.z = 0.35;
    group.add(neck);
    // head
    var head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.5), new THREE.MeshStandardMaterial({ color: DARK, flatShading: true }));
    head.position.set(0.92, 1.5, -1.32);
    head.rotation.z = -0.2;
    group.add(head);
    // ears
    var earL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.12), new THREE.MeshStandardMaterial({ color: DARK, flatShading: true }));
    earL.position.set(0.84, 1.62, -1.42); group.add(earL);
    var earR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.12), new THREE.MeshStandardMaterial({ color: DARK, flatShading: true }));
    earR.position.set(1.0, 1.62, -1.42); group.add(earR);
    // four legs
    var legSpec = [[-0.42,0.45,0.45], [0.42,0.45,0.45], [-0.42,0.45,-0.62], [0.42,0.45,-0.62]];
    legSpec.forEach(function(p){ var l=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.7,0.16),new THREE.MeshStandardMaterial({color:DARK,flatShading:true})); l.position.set(p[0],p[1],p[2]); group.add(l); });
    // hooves
    legSpec.forEach(function(p){ var h=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.14,0.22),new THREE.MeshStandardMaterial({color:0x222,flatShading:true})); h.position.set(p[0],p[1]-0.42,p[2]); group.add(h); });
    // mane
    var mane = new THREE.Mesh(new THREE.BoxGeometry(0.12,0.55,0.5), new THREE.MeshStandardMaterial({ color: DARK, flatShading: true }));
    mane.position.set(0.62,1.55,-0.95); mane.rotation.z=0.35; group.add(mane);
    // tail
    var tail = new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,0.55,6), new THREE.MeshStandardMaterial({ color: DARK, flatShading: true }));
    tail.position.set(-0.62,1.0,0.95); tail.rotation.z=0.5; group.add(tail);
    // saddle
    var saddle = new THREE.Mesh(new THREE.BoxGeometry(0.7,0.14,0.6), new THREE.MeshStandardMaterial({ color: 0x4e342e, flatShading: true }));
    saddle.position.set(0.1,1.45,-0.25); group.add(saddle);
    group.position.set(x, 0, z);
    scene.add(group);
    this.object = group;
    this.active = true;
    return group;
  };

  HD.boat = { object: null, active: false };
  HD.boat.spawn = function (scene, x, z) {
    var group = new THREE.Group();
    var hull = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0x5d4037, flatShading: true }));
    hull.rotation.z = Math.PI / 2;
    hull.position.y = 0.1;
    group.add(hull);
    var sail = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.4), new THREE.MeshBasicMaterial({ color: 0xffefba }));
    sail.position.set(0, 0.9, 0);
    group.add(sail);
    group.position.set(x, 0, z);
    scene.add(group);
    this.object = group;
    this.active = true;
    return group;
  };

  HD.cart = { object: null, active: false };
  HD.cart.spawn = function (scene, x, z) {
    var group = new THREE.Group();
    var body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 1.4), new THREE.MeshStandardMaterial({ color: 0x795548, flatShading: true }));
    body.position.y = 0.6;
    group.add(body);
    var boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.7, 8), new THREE.MeshStandardMaterial({ color: 0x4e342e, flatShading: true }));
    boiler.position.set(0, 0.95, -0.3);
    group.add(boiler);
    var light = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffeb3b }));
    light.position.set(0, 0.85, -0.75);
    group.add(light);
    this.light = light;
    group.position.set(x, 0, z);
    scene.add(group);
    this.object = group;
    this.active = true;
    return group;
  };
})();