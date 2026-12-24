// villagers-and-story.js — NPCs, schedules, dialog, factions, eight chapters,
// side contracts, random events, trading. Articulated NPC rigs.

var HD = window.HD || (window.HD = {});

(function () {
  function mkMat(c) { return new THREE.MeshStandardMaterial({ color: c, flatShading: true }); }
  var SKINS = [0xd9b08c, 0xc6906a, 0xa87250, 0x8b5a3c];
  var TUNICS = {
    meadow: 0x5a8f4b, forest: 0x3b6b3b, desert: 0xc9a24a, snow: 0x9fb7c9,
    coast: 0x4a7fb5, shrine: 0x9a6fb0
  };
  var HATS = ['cap', 'hood', 'straw', 'scarf', 'hair'];

  HD.story = {
    chapter: 1,
    bellRung: [],
    discoveries: {},
    reputation: { meadow: 0, forest: 0, desert: 0, snow: 0, coast: 0, shrine: 0 },
    activeContract: null,
    completedContracts: 0,
    npcs: [],
    events: [],
    _hour: null,
    init: function () {
      var self = this;
      HD.SETTLEMENTS.forEach(function (s) {
        for (var k = 0; k < 3; k++) {
          self.npcs.push({
            name: 'Villager ' + (k + 1),
            settlement: s.name,
            x: s.pos[0] + (k - 1) * 3, z: s.pos[2] + 2,
            schedule: 'work',
            dialog: 'Welcome to ' + s.name + '.',
            anchor: { x: s.pos[0] + (k - 1) * 3, z: s.pos[2] + 2 }
          });
        }
      });
      if (HD.villagers) HD.villagers.build(self.npcs);
    },
    dialogFor: function (npc) {
      var reps = this.reputation;
      var base = npc.dialog;
      var key = npc.settlement.toLowerCase().split(' ')[0];
      if (reps[key] > 10) base = 'Greetings, friend of ' + npc.settlement + '.';
      var hour = (typeof this._hour === 'number') ? this._hour : new Date().getHours();
      return base + ' [' + this.scheduleFor(hour) + ']';
    },
    scheduleFor: function (hour) {
      if (hour >= 7 && hour < 17) return 'work';
      if (hour >= 17 && hour < 19) return 'eat';
      return 'sleep';
    },
    contract: function () {
      var types = ['hunt', 'deliver', 'protect', 'fetch'];
      var idx = this.completedContracts % types.length;
      var settlements = HD.SETTLEMENTS || [];
      var si = this.completedContracts % (settlements.length || 1);
      var target = settlements.length ? settlements[si].name : 'Aurel';
      var c = { type: types[idx], target: target, reward: 50 + idx * 25 };
      this.activeContract = c;
      return c;
    },
    completeContract: function () {
      if (!this.activeContract) return false;
      var r = this.activeContract.reward || 0;
      if (HD.inventory) HD.inventory.coins = (HD.inventory.coins || 0) + r;
      this.completedContracts++;
      this.activeContract = null;
      return true;
    },
    chapterTask: function () {
      var c = HD.CHAPTERS[this.chapter - 1];
      return c ? c.task : 'Continue your journey.';
    },
    chapterTitle: function () {
      var c = HD.CHAPTERS[this.chapter - 1];
      return c ? c.title : 'The Journey';
    },
    discover: function (key) {
      this.discoveries[key] = true;
    },
    advanceChapter: function () {
      if (this.chapter < HD.CHAPTERS.length) this.chapter++;
    },
    randomEvent: function () {
      var roll = Math.random();
      var ev;
      if (roll < 0.3) ev = { type: 'ambush', text: 'A merchant is ambushed by bandits nearby!', reward: 40 };
      else if (roll < 0.55) ev = { type: 'stampede', text: 'A wild stampede thunders across the meadow!', reward: 0 };
      else ev = { type: 'storm', text: 'A sudden storm rolls in.', reward: 0 };
      var self = this;
      this.events.push(ev);
      setTimeout(function () { var idx = self.events.indexOf(ev); if (idx >= 0) self.events.splice(idx, 1); }, 20000);
      return ev;
    },
    tradePrice: function (item, settlement) {
      var base = item.base || 10;
      var mod = 0.8 + Math.random() * 0.4;
      return Math.max(1, Math.round(base * mod));
    },
  };

  HD.villagers = {
    scene: null,
    rigs: [],
    build: function (npcs) {
      var self = this;
      npcs.forEach(function (npc, i) {
        var rig = self.makeRig(npc, i);
        self.rigs.push(rig);
      });
    },
    makeRig: function (npc, i) {
      var seed = i * 9301 + 49297;
      var rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      var height = 0.85 + rnd() * 0.3;
      var skin = SKINS[Math.floor(rnd() * SKINS.length)];
      var key = (npc.settlement || '').toLowerCase().split(' ')[0];
      var tunic = TUNICS[key] || 0x7a6a5a;
      var hat = HATS[Math.floor(rnd() * HATS.length)];
      var carry = rnd() < 0.5 ? (rnd() < 0.5 ? 'basket' : 'tool') : (rnd() < 0.3 ? 'staff' : null);

      var group = new THREE.Group();
      group.position.set(npc.x, 0, npc.z);

      var hips = new THREE.Group(); hips.position.y = 0.9 * height;
      var torso = new THREE.Group(); torso.position.y = 0.5 * height;
      var head = new THREE.Group(); head.position.y = 0.7 * height;
      var shoulderL = new THREE.Group(); shoulderL.position.set(-0.22, 0.45 * height, 0);
      var shoulderR = new THREE.Group(); shoulderR.position.set(0.22, 0.45 * height, 0);
      var elbowL = new THREE.Group(); elbowL.position.set(0, -0.3 * height, 0);
      var elbowR = new THREE.Group(); elbowR.position.set(0, -0.3 * height, 0);
      var hipL = new THREE.Group(); hipL.position.set(-0.12, 0, 0);
      var hipR = new THREE.Group(); hipR.position.set(0.12, 0, 0);
      var kneeL = new THREE.Group(); kneeL.position.set(0, -0.4 * height, 0);
      var kneeR = new THREE.Group(); kneeR.position.set(0, -0.4 * height, 0);

      // meshes
      var legGeo = new THREE.BoxGeometry(0.18, 0.4, 0.18);
      var armGeo = new THREE.BoxGeometry(0.16, 0.3, 0.16);
      var torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5 * height, 0.25), mkMat(tunic));
      torso.add(torsoMesh);
      var headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.3), mkMat(skin));
      head.add(headMesh);

      // hat
      if (hat === 'cap') {
        var cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.12, 6), mkMat(0x333333));
        cap.position.y = 0.22; head.add(cap);
      } else if (hat === 'hood') {
        var hood = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mkMat(tunic));
        hood.position.y = 0.12; head.add(hood);
      } else if (hat === 'straw') {
        var straw = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 8), mkMat(0xc9a24a));
        straw.position.y = 0.18; head.add(straw);
      } else if (hat === 'scarf') {
        var scarf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.32), mkMat(0xaa3333));
        scarf.position.y = 0.05; head.add(scarf);
      } else {
        var hair = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mkMat(0x3a2a1a));
        hair.position.y = 0.16; head.add(hair);
      }

      var legL = new THREE.Mesh(legGeo, mkMat(0x444444));
      legL.position.y = -0.2; hipL.add(legL);
      var legR = new THREE.Mesh(legGeo, mkMat(0x444444));
      legR.position.y = -0.2; hipR.add(legR);
      var armL = new THREE.Mesh(armGeo, mkMat(skin));
      armL.position.y = -0.15; shoulderL.add(armL);
      var armR = new THREE.Mesh(armGeo, mkMat(skin));
      armR.position.y = -0.15; shoulderR.add(armR);
      var forearmL = new THREE.Mesh(armGeo, mkMat(skin));
      forearmL.position.y = -0.15; elbowL.add(forearmL);
      var forearmR = new THREE.Mesh(armGeo, mkMat(skin));
      forearmR.position.y = -0.15; elbowR.add(forearmR);

      // carry prop
      if (carry === 'basket') {
        var basket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.2), mkMat(0x8a6a3a));
        basket.position.set(0.1, -0.25, 0.15); elbowR.add(basket);
      } else if (carry === 'tool') {
        var tool = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), mkMat(0x666666));
        tool.position.set(0, -0.3, 0.1); elbowR.add(tool);
      } else if (carry === 'staff') {
        var staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), mkMat(0x6a4a2a));
        staff.position.set(0.15, -0.5, 0); shoulderR.add(staff);
      }

      // assemble
      hipL.add(kneeL); hipR.add(kneeR);
      hips.add(hipL); hips.add(hipR);
      shoulderL.add(elbowL); shoulderR.add(elbowR);
      torso.add(shoulderL); torso.add(shoulderR);
      torso.add(head);
      hips.add(torso);
      group.add(hips);

      if (this.scene) this.scene.add(group);

      return {
        npc: npc, group: group, height: height,
        joints: { hips: hips, torso: torso, head: head,
          shoulderL: shoulderL, shoulderR: shoulderR,
          elbowL: elbowL, elbowR: elbowR,
          hipL: hipL, hipR: hipR,
          kneeL: kneeL, kneeR: kneeR },
        angles: { hipSwing: 0, armSwing: 0, bob: 0, headYaw: 0, headPitch: 0,
          elbowBendL: 0, elbowBendR: 0, kneeBendL: 0, kneeBendR: 0 },
        activity: 'idle', phase: rnd() * Math.PI * 2,
        carry: carry, hat: hat
      };
    },
    init: function (scene) {
      this.scene = scene;
      this.rigs = [];
    },
    build: function (npcs) {
      var self = this;
      if (!self.scene) return;
      npcs.forEach(function (npc, i) {
        var rig = self.makeRig(npc, i);
        self.rigs.push(rig);
      });
    },
    update: function (dt, hero) {
      var hour = new Date().getHours();
      if (HD.story) HD.story._hour = hour;
      var act = (HD.story) ? HD.story.scheduleFor(hour) : 'work';
      this.rigs.forEach(function (rig, i) {
        rig.activity = act;
        var npc = rig.npc;
        // anchor position based on activity
        var ax = npc.x, az = npc.z;
        if (act === 'work') { ax = npc.anchor.x; az = npc.anchor.z; }
        else if (act === 'eat') { ax = npc.anchor.x + 1; az = npc.anchor.z + 1; }
        else { ax = npc.anchor.x; az = npc.anchor.z - 1; }
        // lerp position toward anchor
        rig.group.position.x += (ax - rig.group.position.x) * Math.min(1, dt * 0.6);
        rig.group.position.z += (az - rig.group.position.z) * Math.min(1, dt * 0.6);

        var j = rig.joints;
        var a = rig.angles;
        rig.phase += dt * 2;
        var heroNear = false;
        if (hero && hero.position) {
          var dx = hero.position.x - rig.group.position.x;
          var dz = hero.position.z - rig.group.position.z;
          heroNear = (dx * dx + dz * dz) < 25;
        }
        // reset rotations
        j.hips.rotation.set(0, 0, 0);
        j.torso.rotation.set(0, 0, 0);
        j.head.rotation.set(0, 0, 0);
        j.shoulderL.rotation.set(0, 0, 0);
        j.shoulderR.rotation.set(0, 0, 0);
        j.elbowL.rotation.set(0, 0, 0);
        j.elbowR.rotation.set(0, 0, 0);
        j.hipL.rotation.set(0, 0, 0);
        j.hipR.rotation.set(0, 0, 0);
        j.kneeL.rotation.set(0, 0, 0);
        j.kneeR.rotation.set(0, 0, 0);

        var bob = 0;
        if (act === 'work') {
          // hammer/chop/sweep cycle
          var c = Math.sin(rig.phase * 3);
          j.shoulderR.rotation.x = -1.2 + c * 0.6;
          j.elbowR.rotation.x = 0.6 - c * 0.4;
          j.torso.rotation.x = 0.1;
          a.elbowBendR = j.elbowR.rotation.x;
        } else if (act === 'eat') {
          var e = Math.sin(rig.phase * 2);
          j.shoulderR.rotation.x = -0.8;
          j.elbowR.rotation.x = 1.0 + e * 0.2;
          j.head.rotation.x = -0.3;
          a.headPitch = j.head.rotation.x;
        } else if (act === 'sleep') {
          j.torso.rotation.x = 0.4;
          j.head.rotation.x = 0.3;
          bob = Math.sin(rig.phase * 0.8) * 0.02;
          j.hips.position.y = 0.9 * rig.height + bob;
        } else {
          // idle gesture
          j.shoulderL.rotation.z = Math.sin(rig.phase) * 0.1;
          j.shoulderR.rotation.z = -Math.sin(rig.phase) * 0.1;
        }

        // walk animation when moving toward anchor
        var dx = ax - rig.group.position.x;
        var dz = az - rig.group.position.z;
        var dist = Math.sqrt(dx * dx + dz * dz);
        if (dist > 0.15) {
          var swing = Math.sin(rig.phase * 4) * 0.6;
          j.hipL.rotation.x = swing;
          j.hipR.rotation.x = -swing;
          j.kneeL.rotation.x = Math.max(0, -swing) * 0.8;
          j.kneeR.rotation.x = Math.max(0, swing) * 0.8;
          j.shoulderL.rotation.x = -swing * 0.7;
          j.shoulderR.rotation.x = swing * 0.7;
          bob = Math.abs(Math.sin(rig.phase * 4)) * 0.04;
          // face movement
          rig.group.rotation.y = Math.atan2(dx, dz);
        }
        rig.group.position.y = bob;

        if (heroNear) {
          // wave + head look at hero
          j.shoulderR.rotation.z = -1.2;
          j.elbowR.rotation.x = -0.6;
          var hy = Math.atan2(hero.position.x - rig.group.position.x, hero.position.z - rig.group.position.z) - rig.group.rotation.y;
          j.head.rotation.y = hy * 0.6;
          a.headYaw = j.head.rotation.y;
        }

        a.hipSwing = j.hipL.rotation.x;
        a.armSwing = j.shoulderL.rotation.x;
        a.bob = bob;
        a.kneeBendL = j.kneeL.rotation.x;
        a.kneeBendR = j.kneeR.rotation.x;
      });
    },
    samplePose: function (i) {
      var rig = this.rigs[i];
      if (!rig) return null;
      var j = rig.joints;
      function r(v) { return Math.round(v * 1000) / 1000; }
      return {
        hips: r(j.hips.rotation.x), torso: r(j.torso.rotation.x),
        head: r(j.head.rotation.y), headPitch: r(j.head.rotation.x),
        shoulderL: r(j.shoulderL.rotation.x), shoulderR: r(j.shoulderR.rotation.x),
        elbowL: r(j.elbowL.rotation.x), elbowR: r(j.elbowR.rotation.x),
        hipL: r(j.hipL.rotation.x), hipR: r(j.hipR.rotation.x),
        kneeL: r(j.kneeL.rotation.x), kneeR: r(j.kneeR.rotation.x),
        bob: r(rig.angles.bob)
      };
    }
  };

  HD.villagers.init = function (scene) { this.scene = scene; this.rigs = []; };
})();
