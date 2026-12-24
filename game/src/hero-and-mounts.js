// hero-and-mounts.js — low-poly hero, movement physics, horse, boat, cart, glider.

var HD = window.HD || (window.HD = {});

(function () {
  var THREE = window.THREE;

  HD.hero = {
    object: null,
    body: null, cloak: null, scarf: null, sword: null, shield: null,
    cameraPivot: null,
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
    init: function (scene) {
      var group = new THREE.Group();
      var TEAL=0x2a9d8f, TEALD=0x217a77, SKIN=0xeac39b, BROWN=0x5d4037, RED=0xc62828, AMBER=0xffb300;
      var torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.05, 0.42), new THREE.MeshStandardMaterial({ color: TEAL, flatShading: true }));
      torso.position.y = 0.62;
      group.add(torso);
      var cloak = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.25, 0.08), new THREE.MeshStandardMaterial({ color: TEALD, flatShading: true }));
      cloak.position.set(0, 0.62, -0.26);
      group.add(cloak);
      this.cloak = cloak;
      var larm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.2), new THREE.MeshStandardMaterial({ color: TEAL, flatShading: true }));
      larm.position.set(-0.33, 0.75, 0.05); group.add(larm);
      var rarm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.2), new THREE.MeshStandardMaterial({ color: TEAL, flatShading: true }));
      rarm.position.set(0.33, 0.75, 0.05); group.add(rarm);
      var lhand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), new THREE.MeshStandardMaterial({ color: SKIN, flatShading: true }));
      lhand.position.set(-0.33, 0.28, 0.05); group.add(lhand);
      var rhand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), new THREE.MeshStandardMaterial({ color: SKIN, flatShading: true }));
      rhand.position.set(0.33, 0.28, 0.05); group.add(rhand);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 9, 7), new THREE.MeshStandardMaterial({ color: SKIN, flatShading: true }));
      head.position.y = 1.58;
      group.add(head);
      var hood = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.55, 8), new THREE.MeshStandardMaterial({ color: TEALD, flatShading: true }));
      hood.position.y = 1.72;
      group.add(hood);
      var lleg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.22), new THREE.MeshStandardMaterial({ color: TEAL, flatShading: true }));
      lleg.position.set(-0.17, 0.1, 0.02); group.add(lleg);
      var rleg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.22), new THREE.MeshStandardMaterial({ color: TEAL, flatShading: true }));
      rleg.position.set(0.17, 0.1, 0.02); group.add(rleg);
      var lboot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.28), new THREE.MeshStandardMaterial({ color: BROWN, flatShading: true }));
      lboot.position.set(-0.17, -0.22, 0.03); group.add(lboot);
      var rboot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.28), new THREE.MeshStandardMaterial({ color: BROWN, flatShading: true }));
      rboot.position.set(0.17, -0.22, 0.03); group.add(rboot);
      var belt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 10), new THREE.MeshStandardMaterial({ color: BROWN, flatShading: true }));
      belt.position.set(0, 0.08, 0.52); belt.rotation.x = Math.PI / 2; group.add(belt);
      var satchel = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 0.22), new THREE.MeshStandardMaterial({ color: BROWN, flatShading: true }));
      satchel.position.set(0.42, 0.0, 0.5); group.add(satchel);
      var scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.95, 6), new THREE.MeshStandardMaterial({ color: RED, flatShading: true }));
      scarf.position.set(0, 1.45, 0.3); scarf.rotation.x = -0.5; group.add(scarf);
      this.scarf = scarf;
      var sword = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.05, 6), new THREE.MeshStandardMaterial({ color: AMBER, emissive: 0xff8800, emissiveIntensity: 1, flatShading: true }));
      sword.position.set(0.38, 0.45, -0.3); sword.rotation.z = 0.9; sword.rotation.y = 0.4; group.add(sword);
      this.sword = sword;
      var shadow = new THREE.Mesh(new THREE.CircleGeometry(0.6, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.02;
      group.add(shadow);
      this.shadow = shadow;

      group.position.copy(this.position);
      group.position.copy(this.position);
      group.scale.setScalar(1.5);
      scene.add(group);
      this.object = group;
      this.cameraPivot = new THREE.Object3D();
      scene.add(this.cameraPivot);
    },
    // input: {left,right,up,down,sprint,jump,attack,block,dodge,interact,crouch,glide}
    update: function (dt, input, camera, terrain) {
      this.animTime += dt;
      this.scarfPhase += dt * 4;
      var grounded = this._groundHeight(terrain) !== null;
      this.onGround = grounded && !this.inWater;
      var inWater = this.inWater;
      var state = this.state;

      // mount overrides
      if (this.mounted) {
        this._updateMount(dt, input, camera, terrain);
        this.cameraPivot.position.copy(this.object.position).add(new THREE.Vector3(0, 1.4, 0));
        this.cameraPivot.quaternion.copy(this.object.quaternion);
        return;
      }

      // movement wish direction (camera-relative)
      var cam = camera;
      var forward = new THREE.Vector3();
      cam.getWorldDirection(forward);
      forward.y = 0; forward.normalize();
      var right = new THREE.Vector3().crossVectors(cam.up, forward).normalize();
      var wish = new THREE.Vector3();
      if (input.left) wish.add(right.clone().multiplyScalar(-1));
      if (input.right) wish.add(right);
      if (input.up) wish.add(forward);
      if (input.down) wish.add(forward.clone().multiplyScalar(-1));
      var wishSpeed = 0;
      var moving = wish.lengthSq() > 0.0001;
      if (moving) {
        wish.normalize();
        wishSpeed = input.sprint ? 11 : 7;
      }

      // terrain slow/speed
      var b = terrain ? terrain._biome(this.position.x, this.position.z) : 1;
      var biomeSlow = (b === 0 || b === 3) ? 0.82 : (b === 2 ? 0.9 : 1.0);
      // road bonus via golden route proximity
      var onRoad = terrain ? terrain._distToPoly(this.position.x, this.position.z, HD.GOLDEN_ROUTE) < 10 : false;
      if (onRoad) biomeSlow *= 1.25;
      wishSpeed *= biomeSlow;

      // stamina
      if (input.sprint && moving && this.stamina > 2) {
        this.stamina -= dt * 22;
        if (this.stamina < 0) this.stamina = 0;
      } else {
        this.stamina += dt * 14;
        if (this.stamina > this.maxStamina) this.stamina = this.maxStamina;
      }
      if (this.stamina <= 0) wishSpeed = Math.min(wishSpeed, 6);

      // state machine
      if (input.jump && grounded && this.state !== 'jump' && this.state !== 'glide') {
        this.state = 'jump';
        this.velocity.y = 7.2;
      }
      if (inWater) {
        this.state = 'swim';
        wishSpeed = 4;
        if (input.jump) this.velocity.y += 6;
      } else if (this.state === 'jump' || this.state === 'fall') {
        if (this.velocity.y > 0 || !grounded) this.state = grounded ? 'land' : 'fall';
        if (input.glide && !grounded && this.velocity.y < 0) this.state = 'glide';
      } else if (this.glide && !grounded) {
        this.state = 'glide';
      } else if (moving) {
        this.state = input.sprint && this.stamina > 0 ? 'run' : 'walk';
      } else {
        this.state = 'idle';
      }

      // glide physics
      if (this.state === 'glide') {
        this.velocity.y = Math.max(this.velocity.y, -2.6);
        wishSpeed = 8;
        this.glide = true;
      } else {
        this.glide = false;
      }

      // gravity
      if (!inWater && this.state !== 'glide') {
        this.velocity.y -= 26 * dt;
        if (grounded && this.velocity.y < 0) this.velocity.y = 0;
      }
      if (inWater) {
        this.velocity.y *= 0.92;
        var gh = this._groundHeight(terrain);
        if (gh !== null && this.position.y < gh + 0.3) { this.position.y = gh + 0.3; this.velocity.y = 0; }
      }

      // apply wish movement with acceleration/friction
      var accel = 26;
      var friction = 0.88;
      var moveDir = wish.clone().multiplyScalar(wishSpeed);
      this.velocity.x += (moveDir.x - this.velocity.x) * accel * dt;
      this.velocity.z += (moveDir.z - this.velocity.z) * accel * dt;
      this.velocity.x *= Math.pow(friction, dt * 60);
      this.velocity.z *= Math.pow(friction, dt * 60);

      // climbing
      if (input.up && this._climbProbe(terrain) && !grounded && this.stamina > 0 && !inWater) {
        this.state = 'climb';
        this.velocity.y = 2.4;
        this.stamina -= dt * 18;
      }

      // dodge roll
      if (input.dodge && this.stamina > 25 && grounded && this.state !== 'dodge') {
        this.state = 'dodge';
        this.stamina -= 25;
        this._dodgeDir = wish.lengthSq() > 0 ? wish.clone() : this.facing.clone();
        this._dodgeT = 0;
      }

      // integrate
      this.position.add(this.velocity.clone().multiplyScalar(dt));
      var gh = this._groundHeight(terrain);
      if (gh !== null && !inWater && this.state !== 'glide' && this.state !== 'climb') {
        if (this.position.y < gh + 0.95) {
          this.position.y = gh + 0.95;
          this.velocity.y = 0;
        }
      }
      // keep within world
      this.position.x = Math.max(-1950, Math.min(1950, this.position.x));
      this.position.z = Math.max(-1950, Math.min(1950, this.position.z));

      this.object.position.copy(this.position);
      if (moving) {
        this.facing.copy(wish);
        this.object.lookAt(this.position.x + this.facing.x, this.position.y, this.position.z + this.facing.z);
      }
      this.cameraPivot.position.copy(this.position).add(new THREE.Vector3(0, 1.45, 0));
      this.cameraPivot.quaternion.copy(this.object.quaternion);

      // animation visual
      this._animateVisuals(dt, state, moving, inWater);
    },
    _animateVisuals: function (dt, state, moving, inWater) {
      var walk = Math.sin(this.animTime * (this.state === 'run' ? 18 : 10)) * 0.5;
      this.cloak.rotation.x = -Math.PI / 2 + Math.sin(this.animTime * 6) * 0.15;
      this.scarf.rotation.x = -0.6 + Math.sin(this.scarfPhase) * 0.35;
      this.scarf.position.z = 0.35 + Math.cos(this.scarfPhase * 0.7) * 0.12;
      if (this.state === 'glide') {
        this.cloak.rotation.x = -Math.PI / 2 + 0.9;
        this.scarf.rotation.x = -0.2;
      }
      this.shadow.visible = this.state !== 'swim' && this.state !== 'glide';
      if (this.shadow.visible) {
        var gh = this._groundHeightHD();
        this.shadow.position.y = 0.04;
        // shadow scale by distance to ground
      }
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
    },
  };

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
