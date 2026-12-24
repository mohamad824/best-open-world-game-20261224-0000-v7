// hud-map-menus.js — HUD, minimap, full map, menus, photo mode, touch, gamepad.

var HD = window.HD || (window.HD = {});

(function () {
  HD.hud = {
    container: null,
    camera: null,
    renderer: null,
    visible: true,
    paused: false,
    menuOpen: null,
    photoMode: false,
    mmCanvas: null, mmCtx: null,
    compassCanvas: null, compassCtx: null,
    mapCanvas: null, mapCtx: null,
    init: function (container, camera, renderer) {
      this.container = container;
      this.camera = camera;
      this.renderer = renderer;
      HD.discovered = HD.discovered || new Set();
      this._buildDOM();
    },
    _buildDOM: function () {
      var c = this.container;
      var style = document.createElement('style');
      style.textContent = [
        '#hd-ui { position: absolute; inset: 0; pointer-events: none; font-family: sans-serif; color: #fff; text-shadow: 0 1px 2px #000; }',
        '.hud-panel { pointer-events: auto; position: absolute; padding: 8px 10px; border: 2px solid #ffd54f; background: rgba(0,0,0,0.55); border-radius: 8px; backdrop-filter: blur(4px); }',
        '#quest-card { top: 14px; left: 14px; width: 300px; }',
        '#compass { top: 14px; left: 50%; transform: translateX(-50%); width: 420px; height: 30px; border: 2px solid #ffd54f; background: rgba(0,0,0,0.5); border-radius: 15px; }',
        '#compass-label { position: absolute; top: 6px; left: 50%; transform: translateX(-50%); font-size: 13px; font-weight: bold; color: #ffd54f; pointer-events: none; }',
        '#compass-ticks { position: absolute; inset: 0; pointer-events: none; }',
        '#title-ribbon { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); font-size: 36px; font-weight: bold; color: #ffd54f; text-shadow: 0 2px 12px rgba(0,0,0,0.9); letter-spacing: 4px; pointer-events: none; z-index: 60; white-space: nowrap; }.',
        '#tick { position: absolute; top: 0; width: 2px; height: 20px; background: #ffd54f; }',
        '#tick-lbl { position: absolute; top: 22px; font-size: 11px; color: #ffd54f; font-weight: bold; pointer-events: none; }',
        '#obj-marker { position: absolute; top: 6px; width: 10px; height: 10px; background: #ff3b3b; border-radius: 50%; border: 2px solid #fff; pointer-events: none; }',
        '#minimap { top: 14px; right: 14px; width: 170px; height: 170px; border-radius: 10px; border: 2px solid #ffd54f; background: rgba(0,0,0,0.7); }',
        '#minimap-canvas { width: 100%; height: 100%; border-radius: 8px; display: block; }',
        '#bars { bottom: 14px; left: 14px; width: 260px; display: flex; flex-direction: column; gap: 8px; }',
        '.bar { height: 14px; background: rgba(0,0,0,0.45); border-radius: 7px; overflow: hidden; border: 1px solid rgba(255,255,255,0.25); }',
        '.bar-fill { height: 100%; width: 100%; } .hp { background: #ff4d4d; } .st { background: #4fc3f7; }',
        '#clock { bottom: 14px; right: 14px; text-align: right; font-size: 16px; }',
        '#toast { bottom: 40%; left: 50%; transform: translateX(-50%); pointer-events: none; font-weight: bold; font-size: 18px; }',
        '.menu { position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%); width: 420px; background: rgba(10,10,20,0.9); border: 3px solid #ffd54f; border-radius: 12px; padding: 24px; display: none; pointer-events: auto; color: #fff; }',
        '.shot-map #menu-map, .shot-inventory #menu-inventory { left: 0 !important; transform: none !important; top: 90px !important; width: 62% !important; height: calc(100% - 110px) !important; border-radius: 0; border: none; padding: 0; background: rgba(10,10,20,0.92); overflow: hidden; }',
        '.shot-map #menu-map h2, .shot-inventory #menu-inventory h2 { position: absolute; top: 18px; left: 24px; margin: 0; z-index: 2; }',
        '.shot-map #map-canvas-wrap, .shot-inventory #inv-list { position: absolute; top: 70px; left: 24px; right: 24px; bottom: 24px; overflow: auto; }',
        '.shot-map #map-canvas-wrap { height: calc(100% - 100px); }',
        '.menu h2 { margin-top: 0; color: #ffd54f; }',
        '.menu button, .menu .btn { width: 100%; padding: 10px; margin: 6px 0; background: #ffd54f; color: #1a1a1a; border: none; border-radius: 6px; font-weight: bold; cursor: pointer; }',
        '.menu button.secondary { background: rgba(255,255,255,0.12); color: #fff; }',
        '.hidden { display: none !important; }',
        '.inv-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 8px; }',
        '.inv-cell { border: 2px solid rgba(255,255,255,0.25); border-radius: 6px; padding: 6px; font-size: 12px; text-align: center; background: rgba(255,255,255,0.05); }',
        '.inv-cell.rare { border-color: #4fc3f7; } .inv-cell.epic { border-color: #bf40ff; } .inv-cell.legendary { border-color: #ffd700; }',
        '.eq-slot { margin: 6px 0; font-size: 13px; }',
        '#boss-bar { top: 14px; left: 50%; transform: translateX(-50%); width: 460px; height: 16px; background: rgba(0,0,0,0.5); border-radius: 8px; border: 2px solid #bf360c; overflow: hidden; pointer-events: none; display: none; }',
        '#boss-bar-fill { height: 100%; width: 100%; background: #bf360c; }',
        '#boss-shot-name { position: absolute; left: 8px; top: 0; font-size: 11px; color: #fff; font-weight: bold; }',
        '#phase-banner { top: 70px; left: 50%; transform: translateX(-50%); font-size: 20px; font-weight: bold; color: #ffd54f; text-shadow: 0 2px 4px #000; pointer-events: none; display: none; }',
        '#win-screen, #lose-screen { position: absolute; inset: 0; background: rgba(10,10,20,0.85); display: none; flex-direction: column; align-items: center; justify-content: center; pointer-events: auto; color: #fff; text-align: center; }',
        '#win-screen h1, #lose-screen h1 { color: #ffd54f; font-size: 42px; margin: 0 0 12px; }',
      ].join('\n');
      c.appendChild(style);

      var ui = document.createElement('div'); ui.id = 'hd-ui';
      ui.innerHTML = [
        '<div id="title-ribbon">HORIZON DRIFT</div>',
        '<div id="quest-card" class="hud-panel"><div style="font-weight:bold;color:#ffd54f">Chapter <span id="q-ch">1</span> — <span id="q-title">The Dawn Bell</span></div><div id="q-task">Ring the dawn bell.</div><div id="q-dist" style="font-size:12px;opacity:0.85">Distance: --</div></div>',
        '<div id="compass" class="hud-panel"><canvas id="compass-canvas" width="420" height="30"></canvas></div>',
        '<div id="minimap" class="hud-panel"><canvas id="minimap-canvas" width="170" height="170"></canvas></div>',
        '<div id="bars" class="hud-panel">',
        '  <div class="bar hp"><div class="bar-fill" id="hp-fill"></div></div>',
        '  <div class="bar st"><div class="bar-fill" id="st-fill"></div></div>',
        '</div>',
        '<div id="clock" class="hud-panel">06:00 \u2022 Clear</div>',
        '<div id="toast" class="hud-panel"></div>',
        '<div id="boss-bar"><span id="boss-shot-name"></span><div id="boss-bar-fill"></div></div>',
        '<div id="phase-banner"></div>',
      ].join('');
      c.appendChild(ui);

      this.mmCanvas = document.getElementById('minimap-canvas');
      this.mmCtx = this.mmCanvas.getContext('2d');
      this.compassCanvas = document.getElementById('compass-canvas');
      this.compassCtx = this.compassCanvas.getContext('2d');

      var menus = document.createElement('div');
      menus.innerHTML = [
        '<div id="menu-pause" class="menu"><h2>Paused</h2>',
        '<button onclick="HD.hud.resume()">Resume</button>',
        '<button onclick="HD.hud.openMenu(\'inventory\')">Inventory</button>',
        '<button onclick="HD.hud.openMenu(\'map\')">World Map</button>',
        '<button onclick="HD.hud.openMenu(\'skills\')">Skills</button>',
        '<button onclick="HD.hud.openMenu(\'journal\')">Journal</button>',
        '<button onclick="HD.hud.openMenu(\'settings\')">Settings</button>',
        '<button class="secondary" onclick="location.reload()">Title Screen</button>',
        '</div>',
        '<div id="menu-inventory" class="menu"><h2>Inventory</h2><div style="display:flex;justify-content:center;margin:8px 0;"><button class="secondary" onclick="HD.hud.openMenu(\'inventory\')">Inventory</button><button class="secondary" onclick="HD.hud.openMenu(\'skills\')">Skills</button><button class="secondary" onclick="HD.hud.openMenu(\'craft\')">Craft</button></div><div id="inv-summary"></div><div id="inv-list" class="inv-grid"></div></div>',
        '<div id="menu-map" class="menu"><h2>World Map</h2><div id="map-canvas-wrap" style="width:100%;max-width:720px;height:460px;border:1px solid #333;margin:8px auto;background:#111;position:relative;"><canvas id="map-canvas" width="720" height="460"></canvas></div><div id="map-keys" style="font-size:12px;opacity:0.8">Close: M</div></div>',
        '<div id="menu-skills" class="menu"><h2>Skill Tree</h2><div id="skills-list"></div></div>',
        '<div id="menu-journal" class="menu"><h2>Journal</h2><div id="journal-list"></div></div>',
        '<div id="menu-settings" class="menu"><h2>Settings</h2>',
        '<div style="margin:8px 0"><label>Graphics</label><button onclick="HD.hud.setQuality(\'low\')">Low</button><button onclick="HD.hud.setQuality(\'med\')">Med</button><button onclick="HD.hud.setQuality(\'high\')">High</button></div>',
        '<div style="margin:8px 0"><label>Audio</label><input type="range" id="aud-vol" min="0" max="1" step="0.1" value="1" oninput="HD.hud.setVolume(this.value)"><button id="aud-mute" onclick="HD.hud.toggleMute()">Mute</button></div>',
        '<label style="margin-right:12px"><input type="checkbox" id="acc-survival"> Survival</label> <label style="margin-right:12px"><input type="checkbox" id="acc-shake"> Screen shake</label> <label><input type="checkbox" id="acc-sub"> Subtitles</label>',
        '<button onclick="HD.hud.closeMenu()">Done</button>',
        '</div>',
        '<div id="win-screen" class="hidden"><h1>Dawn Ending</h1><div id="win-stats"></div><button onclick="location.reload()">Play Again</button></div>',
        '<div id="lose-screen" class="hidden"><h1>Drift Ending</h1><div id="lose-stats"></div><button onclick="location.reload()">Play Again</button></div>',
      ].join('');
      c.appendChild(menus);

      this.mapCanvas = document.getElementById('map-canvas');
      this.mapCtx = this.mapCanvas.getContext('2d');
    },
    // ---------------------------------------------------------------- update
    update: function (dt, hero, story, terrain, camera) {
      if (!this.visible) return;
      var qc = document.getElementById('q-ch'), qt = document.getElementById('q-title'), qt2 = document.getElementById('q-task'), qd = document.getElementById('q-dist');
      if (qc) { qc.textContent = story.chapter; qt.textContent = HD.CHAPTERS[story.chapter - 1] ? HD.CHAPTERS[story.chapter - 1].title : ''; qt2.textContent = story.chapterTask(); }
      if (qd && hero && terrain) {
        var d = 0;
        if (HD.shotObjective) {
          d = Math.sqrt(Math.pow(HD.shotObjective.x - hero.position.x, 2) + Math.pow(HD.shotObjective.z - hero.position.z, 2));
        } else if (story.chapter <= HD.CHAPTERS.length) {
          var bell = HD.CHAPTERS[story.chapter - 1];
          var lm = HD.LANDMARKS.find(function (l) { return l.name === bell.bell; });
          if (lm) d = Math.sqrt(Math.pow(lm.pos[0] - hero.position.x, 2) + Math.pow(lm.pos[2] - hero.position.z, 2));
        }
        qd.textContent = 'Objective: ' + Math.round(d) + ' m';
      }
      if (hero) {
        var hf = document.getElementById('hp-fill'); var sf = document.getElementById('st-fill');
        if (hf) hf.style.width = (hero.health / hero.maxHealth * 100) + '%';
        if (sf) sf.style.width = (hero.stamina / hero.maxStamina * 100) + '%';
      }
      var clk = document.getElementById('clock');
      if (clk) {
        var t = (skyTime() * 24);
        var hh = Math.floor(t) % 24, mm = Math.floor((t % 1) * 60);
        clk.textContent = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm + ' \u2022 ' + (HD.sky ? HD.sky.weather : 'clear');
      }
      var toast = document.getElementById('toast');
      if (toast) toast.textContent = '';
      var bb = document.getElementById('boss-bar'), bf = document.getElementById('boss-bar-fill'), bn = document.getElementById('boss-shot-name');
      var boss = HD.creatures && HD.creatures.bosses && HD.creatures.bosses.find(function (b) { return b.alive; });
      if (HD.shotBossHPBar && HD.shotBossHPBar.bg) {
        HD.shotBossHPBar.bg.style.display = (HD.shotMode === 'boss') ? 'block' : 'none';
        if (HD.shotMode === 'boss' && boss) {
          HD.shotBossHPBar.fill.style.width = (boss.health / boss.maxHp * 100) + '%';
          if (bn) bn.textContent = 'EMBER GOLEM';
        }
      } else if (bb && bf) {
        if (HD.shotMode === 'boss' && boss) { bb.style.display = 'block'; bf.style.width = (boss.health / boss.maxHp * 100) + '%'; if (bn) bn.textContent = (boss.bossKind === 'ember' ? 'Ember Golem' : 'Boss') + ' ' + Math.round((1 - boss.health / boss.maxHp) * 100) + '% HP'; }
        else { bb.style.display = 'none'; if (bn) bn.textContent = ''; }
      }
      if (hero) this._revealAround(hero);
      this._drawMinimap(hero, terrain);
      this._drawCompass(hero, story, terrain);
    },
    // ---------------------------------------------------------------- minimap
    _drawMinimap: function (hero, terrain) {
      var ctx = this.mmCtx;
      if (!ctx || !hero || !terrain) return;
      var w = this.mmCanvas.width, h = this.mmCanvas.height;
      ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, w, h);
      ctx.beginPath(); ctx.arc(w / 2, h / 2, 74, 0, Math.PI * 2); ctx.fillStyle = 'rgba(10,16,30,0.95)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,213,79,0.45)'; ctx.lineWidth = 2; ctx.stroke();
      var hx = hero.position.x, hz = hero.position.z;
      var scale = 0.14;
      var BIOME_IDS = HD.BIOME_IDS, B = HD.BIOMES;
      for (var py = 0; py < h; py += 6) {
        for (var px = 0; px < w; px += 6) {
          var wx = hx + (px - w / 2) / scale;
          var wz = hz + (py - h / 2) / scale;
          var key = Math.round(wx / 16) + ',' + Math.round(wz / 16);
          var discovered = HD.discovered && HD.discovered.has(key);
          var b = terrain._biome(wx, wz);
          var c = new (window.THREE).Color(B[b].color);
          var hh = terrain._height(wx, wz);
          var bright = hh < terrain.seaLevel + 1 ? 0.7 : 1;
          ctx.fillStyle = 'rgb(' + Math.round(c.r * 220 * bright) + ',' + Math.round(c.g * 220 * bright) + ',' + Math.round(c.b * 220 * bright) + ')';
          ctx.fillRect(px, py, 6, 6);
          if (!discovered) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(px, py, 6, 6); }
        }
      }
      // water
      ctx.fillStyle = 'rgba(26,111,140,0.55)';
      for (var py = 0; py < h; py += 6) {
        for (var px = 0; px < w; px += 6) {
          var wx = hx + (px - w / 2) / scale;
          var wz = hz + (py - h / 2) / scale;
          if (terrain._height(wx, wz) < terrain.seaLevel + 1) {
            ctx.fillRect(px, py, 6, 6);
          }
        }
      }
      // golden route
      ctx.strokeStyle = '#fbc02d'; ctx.lineWidth = 2; ctx.beginPath();
      var first = true;
      for (var i = 0; i < HD.GOLDEN_ROUTE.length; i++) {
        var p = HD.GOLDEN_ROUTE[i];
        var dx = (p[0] - hx) * scale, dz = (p[2] - hz) * scale;
        if (first) { ctx.moveTo(w / 2 + dx, h / 2 + dz); first = false; }
        else ctx.lineTo(w / 2 + dx, h / 2 + dz);
      }
      ctx.stroke();
      // settlements + landmarks
      ctx.fillStyle = '#ffd54f';
      for (var i = 0; i < HD.SETTLEMENTS.length; i++) {
        var s = HD.SETTLEMENTS[i];
        var dx = (s.pos[0] - hx) * scale, dz = (s.pos[2] - hz) * scale;
        if (dx * dx + dz * dz > 74 * 74) continue;
        ctx.beginPath(); ctx.arc(w / 2 + dx, h / 2 + dz, 3, 0, Math.PI * 2); ctx.fill();
      }
      for (var i = 0; i < HD.LANDMARKS.length; i++) {
        var l = HD.LANDMARKS[i];
        var dx = (l.pos[0] - hx) * scale, dz = (l.pos[2] - hz) * scale;
        if (dx * dx + dz * dz > 74 * 74) continue;
        ctx.fillStyle = l.color ? '#' + l.color.toString(16).padStart(6, '0') : '#ffd54f';
        ctx.beginPath(); ctx.arc(w / 2 + dx, h / 2 + dz, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      // hero arrow
      ctx.save(); ctx.translate(w / 2, h / 2);
      ctx.rotate(Math.atan2(hero.facing.x, hero.facing.z));
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-5, 7); ctx.lineTo(5, 7); ctx.closePath(); ctx.fill();
      ctx.restore();
    },
    // reveal minimap cells around hero each update
    _revealAround: function (hero) {
      if (!HD.discovered) HD.discovered = new Set();
      var hx = hero.position.x, hz = hero.position.z;
      var r = 48, step = 16;
      for (var z = -r; z <= r; z += step) {
        for (var x = -r; x <= r; x += step) {
          HD.discovered.add(Math.round((hx + x) / 16) + ',' + Math.round((hz + z) / 16));
        }
      }
    },
    // ---------------------------------------------------------------- compass
    _drawCompass: function (hero, story, terrain) {
      var ctx = this.compassCtx;
      if (!ctx) return;
      var w = this.compassCanvas.width, h = this.compassCanvas.height;
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h);
      var cam = this.camera;
      var yaw = 0;
      if (cam) { var dir = new (window.THREE).Vector3(); cam.getWorldDirection(dir); yaw = Math.atan2(dir.x, dir.z); }
      var labels = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
      for (var i = 0; i < 8; i++) {
        var a = (i / 8) * Math.PI * 2;
        var rel = (a - yaw);
        var x = w / 2 + Math.sin(rel) * (w / 2 - 12);
        ctx.fillStyle = (i % 2 === 0) ? '#ffd54f' : 'rgba(255,213,79,0.6)';
        ctx.font = (i % 2 === 0) ? 'bold 13px sans-serif' : '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(labels[i], x, 18);
        ctx.fillRect(x - 1, 20, 2, 8);
      }
      // objective marker
      if (hero && story.chapter <= HD.CHAPTERS.length) {
        var bell = HD.CHAPTERS[story.chapter - 1];
        var lm = HD.LANDMARKS.find(function (l) { return l.name === bell.bell; });
        if (lm) {
          var dx = lm.pos[0] - hero.position.x, dz = lm.pos[2] - hero.position.z;
          var ang = Math.atan2(dx, dz) - yaw;
          var px = w / 2 + Math.sin(ang) * (w / 2 - 12);
          if (Math.cos(ang) > 0) {
            ctx.fillStyle = '#ff3b3b';
            ctx.beginPath(); ctx.arc(px, 14, 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif';
            ctx.fillText('\u25bc', px, 16);
          }
        }
      }
      ctx.textAlign = 'left';
    },
    // ---------------------------------------------------------------- map
    _drawMap: function (hero, terrain) {
      var ctx = this.mapCtx;
      if (!ctx || !hero || !terrain) return;
      var w = this.mapCanvas.width, h = this.mapCanvas.height;
      // fog of war: unknown corners dark, explored lighter - simple radial from player
      var grad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 300);
      grad.addColorStop(0, 'rgba(0,0,0,0.35)');
      grad.addColorStop(1, 'rgba(0,0,0,0.85)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      var hx = hero.position.x, hz = hero.position.z;
      var scale = 0.10;
      var BIOME_IDS = HD.BIOME_IDS, B = HD.BIOMES;
      ctx.save(); ctx.translate(w / 2, h / 2);
      var step = 14;
      for (var py = -h / 2; py < h / 2; py += step) {
        for (var px = -w / 2; px < w / 2; px += step) {
          var wx = hx + px / scale;
          var wz = hz + py / scale;
          var b = terrain._biome(wx, wz);
          var c = new (window.THREE).Color(B[b].color);
          var hh = terrain._height(wx, wz);
          var bright = hh < terrain.seaLevel + 1 ? 0.5 : 1;
          ctx.fillStyle = 'rgb(' + Math.round(c.r * 190 * bright) + ',' + Math.round(c.g * 190 * bright) + ',' + Math.round(c.b * 190 * bright) + ')';
          ctx.fillRect(px, py, step, step);
        }
      }
      // water
      ctx.fillStyle = 'rgba(26,111,140,0.5)';
      for (var py = -h / 2; py < h / 2; py += step) {
        for (var px = -w / 2; px < w / 2; px += step) {
          var wx = hx + px / scale;
          var wz = hz + py / scale;
          if (terrain._height(wx, wz) < terrain.seaLevel + 1) ctx.fillRect(px, py, step, step);
        }
      }
      // golden route
      ctx.strokeStyle = '#fbc02d'; ctx.lineWidth = 3; ctx.beginPath();
      var first = true;
      for (var i = 0; i < HD.GOLDEN_ROUTE.length; i++) {
        var p = HD.GOLDEN_ROUTE[i];
        var dx = (p[0] - hx) * scale, dz = (p[2] - hz) * scale;
        if (first) { ctx.moveTo(dx, dz); first = false; }
        else ctx.lineTo(dx, dz);
      }
      ctx.stroke();
      // roads
      ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2;
      for (var i = 0; i < HD.DIRT_PATHS.length; i++) {
        ctx.beginPath();
        for (var j = 0; j < HD.DIRT_PATHS[i].length; j++) {
          var p = HD.DIRT_PATHS[i][j];
          var dx = (p[0] - hx) * scale, dz = (p[2] - hz) * scale;
          if (j === 0) ctx.moveTo(dx, dz); else ctx.lineTo(dx, dz);
        }
        ctx.stroke();
      }
      // settlements
      ctx.fillStyle = '#ffd54f';
      for (var i = 0; i < HD.SETTLEMENTS.length; i++) {
        var s = HD.SETTLEMENTS[i];
        var dx = (s.pos[0] - hx) * scale, dz = (s.pos[2] - hz) * scale;
        ctx.beginPath(); ctx.arc(dx, dz, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText(s.name, dx + 7, dz - 7);
        ctx.fillStyle = '#ffd54f';
      }
      // landmarks
      for (var i = 0; i < HD.LANDMARKS.length; i++) {
        var l = HD.LANDMARKS[i];
        var dx = (l.pos[0] - hx) * scale, dz = (l.pos[2] - hz) * scale;
        ctx.fillStyle = '#bf40ff';
        ctx.beginPath(); ctx.arc(dx, dz, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText(l.name, dx + 7, dz - 7);
      }
      // player arrow
      ctx.fillStyle = '#ffd54f';
      ctx.save(); ctx.translate(0, 0); ctx.rotate(Math.atan2(hero.facing.x, hero.facing.z));
      ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(-5, 6); ctx.lineTo(5, 6); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.restore();
    },
    // ---------------------------------------------------------------- menus
    openMenu: function (name) { this.menuOpen = name; this.paused = true; var el = document.getElementById('menu-' + name); if (el) el.style.display = 'block'; this._refreshMenu(name); },
    closeMenu: function () { this.paused = false; this.menuOpen = null; var menus = document.querySelectorAll('.menu'); for (var i = 0; i < menus.length; i++) menus[i].style.display = 'none'; },
    resume: function () { this.closeMenu(); },
    _refreshMenu: function (name) {
      if (name === 'map' && this.mapCtx) { this._drawMap(HD.hero, HD.terrain); }
      if (name === 'inventory') {
        var list = document.getElementById('inv-list'); var summary = document.getElementById('inv-summary');
        var inv = HD.inventory;
        var html = '<div style="font-size:13px;margin-bottom:6px">Coins: ' + inv.coins + '  &bull;  Weight: ' + inv.weight.toFixed(1) + '/' + inv.maxWeight + '  &bull;  Skill points: ' + inv.skillPoints + '</div>';
        html += '<div style="font-size:13px;margin-bottom:8px"><b>Equipped:</b> ';
        for (var s in inv.equipped) {
          var e = inv.equipped[s];
          html += s + ': ' + (e ? e.name + ' (' + (e.rarity || 'common') + ')' : '—') + '  ';
        }
        html += '</div>';
        for (var i = 0; i < inv.items.length; i++) {
          var it = inv.items[i];
          var cls = it.rarity || 'common';
          var equipped = inv.equipped.weapon === it || inv.equipped.armour === it || inv.equipped.accessory === it ? ' <b>[EQUIPPED]</b>' : '';
          var stats = '';
          if (it.stats) { var ks = Object.keys(it.stats); stats = ' <span style="font-size:11px;opacity:0.8">(' + ks.map(function (k) { return k + '+' + it.stats[k]; }).join(', ') + ')</span>'; }
          html += '<div class="inv-cell ' + cls + '">' + it.name + equipped + stats + '<br><span style="font-size:11px;opacity:0.7">' + it.category + ' w:' + it.weight + '</span></div>';
        }
        list.innerHTML = html;
      }
      if (name === 'skills') {
        var list = document.getElementById('skills-list'); var html = '';
        var sp = HD.inventory.skills;
        for (var k in HD.skillPaths) {
          html += '<div style="padding:8px;border-bottom:1px solid #333;"><b>' + HD.skillPaths[k].name + '</b>: ' + sp[k] + '/10 <span style="color:#888">— ' + HD.skillPaths[k].desc + '</span></div>';
        }
        list.innerHTML = html;
      }
      if (name === 'journal') {
        var list = document.getElementById('journal-list'); var html = '';
        var ch = HD.CHAPTERS;
        for (var i = 0; i < ch.length; i++) {
          html += '<div style="padding:8px;border-bottom:1px solid #333;"><b>Ch ' + ch[i].id + ' ' + ch[i].title + '</b><br>' + ch[i].task + '</div>';
        }
        list.innerHTML = html;
      }
    },
    showToast: function (text) { var el = document.getElementById('toast'); if (el) el.textContent = text; },
    setQuality: function (level) {
      var pr = { low: 0.5, med: 1, high: 2 }[level] || 1;
      if (this.renderer) this.renderer.setPixelRatio(pr);
      if (typeof window.HD.setQuality === 'function') window.HD.setQuality(level);
      else HD.quality = level;
    },
    setVolume: function (v) { if (HD.audio && HD.audio.masterGain) HD.audio.masterGain.gain.value = parseFloat(v); },
    toggleMute: function () { var m = !!(HD.audio && HD.audio.muted); if (HD.audio) HD.audio.mute(!m); var el = document.getElementById('aud-mute'); if (el) el.textContent = m ? 'Unmute' : 'Mute'; },
    togglePhoto: function () { this.photoMode = !this.photoMode; var ui = document.getElementById('hd-ui'); if (ui) ui.style.display = this.photoMode ? 'none' : ''; return this.photoMode; },
  };

  function skyTime() { return HD.sky ? HD.sky.timeOfDay : 0.5; }
})();
