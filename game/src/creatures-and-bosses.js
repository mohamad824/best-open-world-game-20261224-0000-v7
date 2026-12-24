// creatures-and-bosses.js — wildlife, bandits with state machine, three bosses.

var HD = window.HD || (window.HD = {});

(function () {
  var THREE = window.THREE;

  HD.creatures = {
    scene: null,
    list: [], // all creatures
    deer: [], birds: [], fish: [], enemies: [], bosses: [],
    init: function (scene) { this.scene = scene; },
    spawnDeer: function (x, z) {
      var g = new THREE.Group();
      var body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 1.1), new THREE.MeshStandardMaterial({ color: 0x8d6e63, flatShading: true }));
      body.position.y = 0.75;
      g.add(body);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), new THREE.MeshStandardMaterial({ color: 0x795548, flatShading: true }));
      head.position.set(0.6, 1.0, -0.55);
      g.add(head);
      g.position.set(x, 0, z);
      this.scene.add(g);
      var ent = { mesh: g, kind: 'deer', state: 'graze', x: x, z: z, targetX: x, targetZ: z, timer: 0, health: 30, alive: true };
      ent.mesh.position.y = 0.75;
      this.list.push(ent); this.deer.push(ent);
      return ent;
    },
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
      g.position.set(x, 0, z);
      this.scene.add(g);
      var hp = type === 'tank' ? 140 : type === 'leader' ? 110 : 22;
      var ent = { mesh: g, kind: 'bandit', type: type, state: 'patrol', x: x, z: z, homeX: x, homeZ: z, timer: 0, health: hp, maxHp: hp, alive: true, alerted: false, attackCd: 0 };
      ent.mesh.position.y = 1.0;
      this.list.push(ent); this.enemies.push(ent);
      return ent;
    },
    spawnBoss: function (kind, x, z) {
      var g = new THREE.Group();
      var hp, matColor, scale;
      if (kind === 'ember') { hp = 700; matColor = 0xffa500; scale = 1; }
      else if (kind === 'frost') { hp = 700; matColor = 0x4fc3f7; scale = 3.0; }
      else { hp = 900; matColor = 0x512da8; scale = 2.6; }
      var STONE=0x8d6e63, STONED=0x6d4c41, CRACK=0xff6f00, EYE=0xff8a00;
      if (kind === 'ember') {
        var torsoH = 4.0, headH = 2.5;
        var torso = new THREE.Mesh(new THREE.BoxGeometry(2.6, torsoH, 2.2), new THREE.MeshStandardMaterial({ color: STONE, flatShading: true }));
        torso.position.y = torsoH / 2;
        g.add(torso);
        // huge arms reaching near ground
        var armL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.0, 1.2), new THREE.MeshStandardMaterial({ color: STONE, flatShading: true }));
        armL.position.set(-1.3, torsoH - 0.5, 0.3); armL.rotation.z = 0.3; g.add(armL);
        var fistL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.4), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
        fistL.position.set(-1.8, 0.8, 0.5); g.add(fistL);
        var armR = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.0, 1.2), new THREE.MeshStandardMaterial({ color: STONE, flatShading: true }));
        armR.position.set(1.3, torsoH - 0.5, 0.3); armR.rotation.z = -0.3; g.add(armR);
        var fistR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.4), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
        fistR.position.set(1.8, 0.8, 0.5); g.add(fistR);
        // legs
        var legL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.8), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
        legL.position.set(-0.6, 0.5, 0.1); g.add(legL);
        var legR = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.8), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
        legR.position.set(0.6, 0.5, 0.1); g.add(legR);
        // horned head - tall, 9+ units total
        var head = new THREE.Mesh(new THREE.BoxGeometry(1.6, headH, 1.4), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
        head.position.y = torsoH + headH / 2;
        g.add(head);
        // horn L
        var hornL = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.8, 6), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
        hornL.position.set(-0.7, torsoH + 1.2, 0.8); hornL.rotation.z = 0.4; g.add(hornL);
        // horn R
        var hornR = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.8, 6), new THREE.MeshStandardMaterial({ color: STONED, flatShading: true }));
        hornR.position.set(0.7, torsoH + 1.2, 0.8); hornR.rotation.z = -0.4; g.add(hornR);
        // glowing orange eyes
        var eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.35, 7, 6), new THREE.MeshStandardMaterial({ color: EYE, emissive: EYE, emissiveIntensity: 3 }));
        eyeL.position.set(-0.65, torsoH + 1.2, 0.95); g.add(eyeL);
        var eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.35, 7, 6), new THREE.MeshStandardMaterial({ color: EYE, emissive: EYE, emissiveIntensity: 3 }));
        eyeR.position.set(0.65, torsoH + 1.2, 0.95); g.add(eyeR);
        // glowing cracks - vertical fissures
        var crackMat = new THREE.MeshStandardMaterial({ color: CRACK, emissive: CRACK, emissiveIntensity: 2.0 });
        for (var ci = 0; ci < 6; ci++) {
          var crack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2 + ci, 0.05), crackMat);
          crack.position.set(-0.5 + ci * 0.3, torsoH / 2 + 0.6 + ci * 0.3, 1.15);
          crack.rotation.z = 0.3 + ci * 0.2;
          g.add(crack);
        }
        // side cracks
        var crackMat2 = new THREE.MeshStandardMaterial({ color: CRACK, emissive: CRACK, emissiveIntensity: 1.5 });
        for (var ci = 0; ci < 4; ci++) {
          var crack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6 + ci, 0.03), crackMat2);
          crack.position.set(1.35, torsoH / 2 + 0.8 + ci * 0.4, 0.55 + ci * 0.3);
          crack.rotation.z = 0.1 + ci * 0.1;
          g.add(crack);
        }
      } else {
        var body = new THREE.Mesh(new THREE.BoxGeometry(1.4 * scale, 2.2 * scale, 1.4 * scale), new THREE.MeshStandardMaterial({ color: matColor, flatShading: true }));
        body.position.y = 1.1 * scale;
        g.add(body);
        var head = new THREE.Mesh(new THREE.SphereGeometry(0.7 * scale, 8, 6), new THREE.MeshStandardMaterial({ color: matColor, flatShading: true }));
        head.position.y = 2.4 * scale;
        g.add(head);
      }
      g.add(head);
      g.position.set(x, 0, z);
      this.scene.add(g);
      var ent = { mesh: g, kind: 'boss', bossKind: kind, state: 'patrol', x: x, z: z, homeX: x, homeZ: z, targetX: x, targetZ: z, timer: 0, attackCd: 0, health: hp, maxHp: hp, alive: true, phase: 1, enrage: false };
      ent.mesh.position.y = kind === 'ember' ? 0 : 0.75;
      this.list.push(ent); this.bosses.push(ent);
      return ent;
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
      if (e.kind === 'deer') {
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
        }
      } else if (e.kind === 'bandit') {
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
      } else if (e.kind === 'boss') {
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
      }
      e.mesh.position.set(e.x, terrain ? terrain.getHeight(e.x, e.z) : 0, e.z);
      e.mesh.position.y += e.kind === 'boss' ? (e.bossKind === 'ember' ? 0 : e.bossKind === 'frost' ? 3.0 : 2.6) : (e.kind === 'deer' ? 0.75 : 1.0);
      e.mesh.lookAt(e.x + dx, e.mesh.position.y, e.z + dz);
    },
  };
})();
