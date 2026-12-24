// combat-and-stealth.js — melee combo, block/parry, dodge-roll, bow aim, lock-on,
// hit-stop, damage numbers, hit sparks, enemy health bars, stealth.

var HD = window.HD || (window.HD = {});

(function () {
  HD.combat = {
    active: false,
    mode: 'melee', // melee, bow
    locked: null, // locked enemy
    combo: 0,
    comboTimer: 0,
    attackCd: 0,
    block: false,
    parryWindow: false,
    dodge: false,
    dodgeTimer: 0,
    iframes: 0,
    hitStop: 0,
    damageNumbers: [],
    hitSparks: [],
    aim: { x: 0, y: 0 },
    init: function () {
      this.active = true;
    },
    // call each frame with input and hero
    update: function (dt, input, hero, creatures, camera) {
      if (this.hitStop > 0) { this.hitStop -= dt; return; }
      if (this.iframes > 0) this.iframes -= dt;
      if (this.dodgeTimer > 0) { this.dodgeTimer -= dt; if (this.dodgeTimer <= 0) this.dodge = false; }
      if (this.attackCd > 0) this.attackCd -= dt;
      if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) this.combo = 0; }
      this.block = input.block && hero.stamina > 0;
      if (this.block) { hero.stamina -= dt * 10; if (hero.stamina < 0) { hero.stamina = 0; this.block = false; } }
      this.parryWindow = this.block && input.block && (this.comboTimer % 1) > 0.7; // simplistic parry timing
      // bow aim
      if (input.aimBow && this.attackCd <= 0) {
        this.mode = 'bow';
      } else if (input.attack && this.mode === 'bow' && this.attackCd <= 0) {
        this._shootArrow(hero, camera);
        this.attackCd = 0.9;
        this.mode = 'melee';
      }
      // melee attack
      if (input.attack && this.mode === 'melee' && this.attackCd <= 0) {
        this._melee(hero, creatures);
        this.attackCd = 0.3;
        this.combo = (this.combo % 3) + 1;
        this.comboTimer = 1.2;
      }
      // lock-on toggle
      if (input.lockOn && this.attackCd <= 0) {
        this.locked = this._nearestEnemy(hero, creatures);
        this.mode = 'melee';
      }
      // pebble
      if (input.pebble) { this._throwPebble(hero); }
      // update damage numbers
      for (var i = this.damageNumbers.length - 1; i >= 0; i--) {
        var d = this.damageNumbers[i];
        d.t -= dt; d.y += dt * 12;
        if (d.t <= 0) this.damageNumbers.splice(i, 1);
      }
      for (var i = this.hitSparks.length - 1; i >= 0; i--) {
        var s = this.hitSparks[i];
        s.t -= dt;
        if (s.t <= 0) this.hitSparks.splice(i, 1);
      }
    },
    _melee: function (hero, creatures) {
      var reach = 4.2;
      var hitAny = false;
      for (var i = 0; i < creatures.enemies.length; i++) {
        var e = creatures.enemies[i];
        if (!e.alive) continue;
        var dx = e.x - hero.position.x, dz = e.z - hero.position.z;
        var d = Math.sqrt(dx * dx + dz * dz);
        var inCone = this.locked === e || Math.abs(Math.atan2(dx, dz) - Math.atan2(hero.facing.x, hero.facing.z)) < 1.4;
        if (d < reach && inCone) {
          var dmg = 22 + hero.combatBonus || 22;
          if (this.combo === 3) dmg *= 1.6;
          e.health -= dmg;
          this._spawnDamage(e, dmg);
          this._spawnSpark(e);
          hitAny = true;
          this.hitStop = 0.06;
          if (e.health <= 0) { e.alive = false; hero.coins += 12; }
        }
      }
      // bosses also take melee damage
      for (var i = 0; i < creatures.bosses.length; i++) {
        var e = creatures.bosses[i];
        if (!e.alive) continue;
        var dx = e.x - hero.position.x, dz = e.z - hero.position.z;
        var d = Math.sqrt(dx * dx + dz * dz);
        var inCone = this.locked === e || Math.abs(Math.atan2(dx, dz) - Math.atan2(hero.facing.x, hero.facing.z)) < 1.4;
        if (d < reach && inCone) {
          var dmg = 22 + hero.combatBonus || 22;
          if (this.combo === 3) dmg *= 1.6;
          e.health -= dmg;
          this._spawnDamage(e, dmg);
          this._spawnSpark(e);
          hitAny = true;
          this.hitStop = 0.06;
          if (e.health <= 0) e.alive = false;
        }
      }
      // block stamina cost handled in update
      return hitAny;
    },
    _shootArrow: function (hero, camera) {
      var dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      var hit = false;
      for (var i = 0; i < HD.creatures.enemies.length; i++) {
        var e = HD.creatures.enemies[i];
        if (!e.alive) continue;
        var dx = e.x - hero.position.x, dz = e.z - hero.position.z;
        var d = Math.sqrt(dx * dx + dz * dz);
        if (d < 60) { e.health -= 30; hit = true; this._spawnDamage(e, 30); this._spawnSpark(e); if (e.health <= 0) { e.alive = false; hero.coins += 12; } break; }
      }
      for (var i = 0; i < HD.creatures.bosses.length; i++) {
        var e = HD.creatures.bosses[i];
        if (!e.alive) continue;
        var dx = e.x - hero.position.x, dz = e.z - hero.position.z;
        var d = Math.sqrt(dx * dx + dz * dz);
        if (d < 60) { e.health -= 30; hit = true; this._spawnDamage(e, 30); this._spawnSpark(e); if (e.health <= 0) e.alive = false; break; }
      }
      this._spawnSpark({ x: hero.position.x + dir.x * 40, z: hero.position.z + dir.z * 40, y: hero.position.y + 1.2 });
    },
    _spawnDamage: function (e, dmg) {
      this.damageNumbers.push({ x: e.x, y: e.mesh ? e.mesh.position.y + 2 : 2, z: e.z, t: 1.1, text: '-' + Math.round(dmg) });
    },
    _spawnSpark: function (e) {
      this.hitSparks.push({ x: e.x, y: (e.mesh ? e.mesh.position.y : 0) + 1, z: e.z, t: 0.25 });
    },
    _throwPebble: function (hero) {
      // distract: noise marker handled by enemies hearing radius
    },
    _nearestEnemy: function (hero, creatures) {
      var best = null, bestD = 1e9;
      for (var i = 0; i < creatures.enemies.length; i++) {
        var e = creatures.enemies[i];
        if (!e.alive) continue;
        var dx = e.x - hero.position.x, dz = e.z - hero.position.z;
        var d = dx * dx + dz * dz;
        if (d < bestD) { bestD = d; best = e; }
      }
      return bestD < 900 ? best : null;
    },
  };
})();
