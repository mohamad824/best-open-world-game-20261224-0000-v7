// terrain-tiles.js — seeded heightfield world, streamed square tiles around the
// player, vertex-coloured by biome/height/slope, smooth low-poly look, water,
// roads, caves, settlement buildings and instanced nature props with distance LOD.

var HD = window.HD || (window.HD = {});

(function () {
  var THREE = window.THREE;
  var B = HD.BIOMES;
  var noise = HD.noise.layered(HD.DEFAULT_SEED);

  var TILE = 160;
  var RES = 33;            // denser segments so hills read as sculpted
  var BUILD_RADIUS = 3;
  var DISPOSE_RADIUS = 5;
  var PROP_HIDE = 260;
  var seaLevel = 4;

  HD.terrain = {
    scene: null,
    tileSize: TILE,
    seaLevel: seaLevel,
    tiles: {},
    order: [],
    props: [],
    clearedZones: [],
    water: null,
    riverLine: null,
    roadLine: null,
    goldenLine: null,
    caveMeshes: [],
    settlementMeshes: [],
    getHeight: function (x, z) { return this._height(x, z); },
    getBiome: function (x, z) { return this._biome(x, z); },
    init: function (scene) {
      this.scene = scene;
      this._buildWater();
      this._buildRiver();
      this._buildRoads();
      this._buildCaves();
      this._buildSettlements();
      this._buildInstancedProps();
    },
    update: function (px, pz) {
      var tx = Math.floor(px / TILE);
      var tz = Math.floor(pz / TILE);
      var keep = {};
      for (var dx = -BUILD_RADIUS; dx <= BUILD_RADIUS; dx++) {
        for (var dz = -BUILD_RADIUS; dz <= BUILD_RADIUS; dz++) {
          var kx = tx + dx;
          var kz = tz + dz;
          var key = kx + ',' + kz;
          keep[key] = true;
          if (!this.tiles[key]) { this._buildTile(kx, kz); }
        }
      }
      var keys = Object.keys(this.tiles);
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        if (keep[key]) continue;
        var parts = key.split(',').map(Number);
        if (Math.abs(parts[0] - tx) > DISPOSE_RADIUS || Math.abs(parts[1] - tz) > DISPOSE_RADIUS) {
          this._disposeTile(key);
          i--;
        }
      }
      this._updatePropsLOD(px, pz);
      this._updateInstancedLOD(px, pz);
      // windmill blade rotation
      for (var i = 0; i < this.settlementMeshes.length; i++) {
        var g = this.settlementMeshes[i];
        if (g.userData && g.userData.windmill) g.userData.windmill.rotation.z += 0.1;
      }
    },
    // ---------------------------------------------------------------- height
    _height: function (x, z) {
      var n = noise(x, z, 4, 2.0, 0.5, 0.0014);
      var n2 = noise(x * 0.3 + 50, z * 0.3 - 30, 3, 2.0, 0.5, 0.0006);
      var h = 12 + n * 6 + n2 * 8;
      var edge = Math.max(Math.abs(x), Math.abs(z));
      if (edge > 1500) h += (edge - 1500) * 0.12;
      var snowRegion = (x < -700 && z > 800) || (x < -800 && z > 600);
      if (snowRegion) h += 40 + n * 20;
      var rdist = this._distToPoly(x, z, HD.RIVER);
      if (rdist < 25) h -= (25 - rdist) * 0.6;
      if (edge > 1900) h = Math.min(h, 2);
      if (h < 4 && rdist >= 25 && edge <= 1900) h = 4 + (h - 4) * 0.1;
      return h;
    },
    _distToPoly: function (x, z, poly) {
      var best = 1e9;
      for (var i = 1; i < poly.length; i++) {
        var a = poly[i - 1], b = poly[i];
        var abx = b[0] - a[0], abz = b[2] - a[2];
        var t = ((x - a[0]) * abx + (z - a[2]) * abz) / (abx * abx + abz * abz + 1e-6);
        t = Math.max(0, Math.min(1, t));
        var cx = a[0] + abx * t, cz = a[2] + abz * t;
        var d = Math.sqrt((x - cx) * (x - cx) + (z - cz) * (z - cz));
        if (d < best) best = d;
      }
      return best;
    },
    _biome: function (x, z) {
      var h = this._height(x, z);
      var edge = 1900 - Math.max(Math.abs(x), Math.abs(z));
      if (edge < 240) return 4;
      if (h > 70) return 3;
      if (x > 800 && z < -500) return 2;
      var rdist = this._distToPoly(x, z, HD.RIVER);
      if (rdist < 60) return 0;
      if (x > 500 && z > 400) return 0;
      return 1;
    },
    // ---------------------------------------------------------------- water
    _buildWater: function () {
      var geo = new THREE.PlaneGeometry(4300, 4300, 60, 60);
      geo.rotateX(-Math.PI / 2);
      var count = geo.attributes.position.count;
      var offsets = new Float32Array(count);
      for (var i = 0; i < count; i++) offsets[i] = Math.random() * 2;
      geo.setAttribute('offset', new THREE.BufferAttribute(offsets, 1));
      var material = new THREE.ShaderMaterial({
        uniforms: { time: { value: 0 }, color: { value: new THREE.Color(0x1a6f8c) } },
        vertexShader: [
          'uniform float time;',
          'attribute float offset;',
          'varying float vWave;',
          'void main(){',
          '  vWave = sin(position.x * 0.02 + time + offset * 6.0) * 0.6 + cos(position.z * 0.025 + time * 0.7 + offset) * 0.4;',
          '  vec3 pos = position; pos.y += vWave;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);',
          '}',
        ].join('\n'),
        fragmentShader: [
          'uniform vec3 color;',
          'varying float vWave;',
          'void main(){',
          '  float spec = pow(smoothstep(0.55, 1.0, vWave), 2.0);',
          '  gl_FragColor = vec4(mix(color, color * 1.5, spec * 0.5), 0.95);',
          '}',
        ].join('\n'),
        transparent: true,
      });
      this.water = new THREE.Mesh(geo, material);
      this.water.position.y = seaLevel;
      this.water.frustumCulled = false;
      this.scene.add(this.water);
      this._waterTime = 0;
    },
    // ---------------------------------------------------------------- river / roads
    _buildRiver: function () {
      var pts = [];
      for (var i = 0; i < HD.RIVER.length; i++) {
        var p = HD.RIVER[i];
        pts.push(new THREE.Vector3(p[0], this._height(p[0], p[2]) - 0.4, p[2]));
      }
      var geo = new THREE.BufferGeometry().setFromPoints(pts);
      var mat = new THREE.LineBasicMaterial({ color: 0x145a7a });
      this.riverLine = new THREE.Line(geo, mat);
      this.scene.add(this.riverLine);
    },
    _buildRoads: function () {
      var makeLine = function (pts, color) {
        var v3 = [];
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          v3.push(new THREE.Vector3(p[0], this._height(p[0], p[2]) + 0.05, p[2]));
        }
        var geo = new THREE.BufferGeometry().setFromPoints(v3);
        var line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: color }));
        this.scene.add(line);
        return line;
      }.bind(this);
      this.goldenLine = makeLine(HD.GOLDEN_ROUTE, 0xfbc02d);
      var dirt = [];
      for (var i = 0; i < HD.DIRT_PATHS.length; i++) dirt = dirt.concat(HD.DIRT_PATHS[i]);
      this.roadLine = makeLine(dirt, 0x8d6e63);
    },
    // ---------------------------------------------------------------- caves
    _buildCaves: function () {
      for (var i = 0; i < HD.CAVES.length; i++) {
        var c = HD.CAVES[i];
        var geo = new THREE.CylinderGeometry(c.radius, c.radius, c.depth, 12, 1, true);
        geo.rotateX(Math.PI / 2);
        var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x111111 }));
        m.position.set(c.pos[0], c.pos[1] - c.depth / 2, c.pos[2]);
        this.scene.add(m);
        this.caveMeshes.push(m);
      }
    },
    // ---------------------------------------------------------------- settlements
    _buildSettlements: function () {
      var scene = this.scene;
      var self = this;
      HD.SETTLEMENTS.forEach(function (s) {
        var h = self._height(s.pos[0], s.pos[2]);
        var group = new THREE.Group();
        group.position.set(s.pos[0], h, s.pos[2]);
        // central hall
        self._addHouse(group, 0, 0, 5.5, 3.6, 5.5, s.roof);
        // smaller huts around
        for (var k = 0; k < 3; k++) {
          var ang = (k / 3) * Math.PI * 2;
          var r = 7 + k * 2;
          self._addHouse(group, Math.sin(ang) * r, Math.cos(ang) * r, 3.2 + k, 2.6, 3.2 + k, s.roof);
        }
        // settlement-specific landmark
        if (s.building === 'windmill') self._addWindmill(group, 0, 10);
        if (s.building === 'lighthouse') self._addLighthouse(group, 0, 12);
        if (s.building === 'docks') self._addDock(group, 0, -12);
        if (s.building === 'bell tower') self._addBellTower(group, 0, 14);
        if (s.building === 'tents') self._addTents(group, 0, 8);
        if (s.building === 'chimneys') self._addChimneys(group, 0, 8);
        if (s.building === 'sawmill') self._addSawmill(group, 0, 10);
        scene.add(group);
        self.settlementMeshes.push(group);
      });
    },
    _addHouse: function (group, x, z, w, hh, d, roofColor) {
      var walls = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), new THREE.MeshStandardMaterial({ color: 0xe3d2a8, flatShading: true }));
      walls.position.set(x, hh / 2, z);
      walls.castShadow = true; walls.receiveShadow = true;
      group.add(walls);
      var roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.7, hh * 0.7, 4), new THREE.MeshStandardMaterial({ color: roofColor, flatShading: true }));
      roof.position.set(x, hh + hh * 0.35, z);
      roof.rotation.y = Math.PI / 4;
      group.add(roof);
      var door = new THREE.Mesh(new THREE.BoxGeometry(0.5, hh * 0.55, 0.12), new THREE.MeshStandardMaterial({ color: 0x4e342e }));
      door.position.set(x, hh * 0.28, z + d / 2 + 0.07);
      group.add(door);
      var win = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.12), new THREE.MeshBasicMaterial({ color: 0xffd54f }));
      win.position.set(x + w / 2 - 0.7, hh * 0.6, z + d / 2 + 0.07);
      group.add(win);
    },
    _addWindmill: function (group, x, z) {
      var tower = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.7, 7, 8), new THREE.MeshStandardMaterial({ color: 0x8d6e63, flatShading: true }));
      tower.position.set(x, 3.5, z); tower.castShadow = true; tower.receiveShadow = true;
      group.add(tower);
      var blades = new THREE.Group();
      for (var k = 0; k < 4; k++) {
        var blade = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 0.2), new THREE.MeshStandardMaterial({ color: 0xe3d2a8 }));
        blade.rotation.z = (k / 4) * Math.PI * 2;
        blades.add(blade);
      }
      blades.position.set(x, 7.2, z);
      group.add(blades);
      group.userData.windmill = blades;
    },
    _addLighthouse: function (group, x, z) {
      var tower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.9, 11, 10), new THREE.MeshStandardMaterial({ color: 0xf5f5f5, flatShading: true }));
      tower.position.set(x, 5.5, z); tower.castShadow = true; tower.receiveShadow = true;
      group.add(tower);
      var light = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1.2, 10), new THREE.MeshBasicMaterial({ color: 0xffd54f }));
      light.position.set(x, 11.5, z); group.add(light);
    },
    _addDock: function (group, x, z) {
      var pier = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 2.6), new THREE.MeshStandardMaterial({ color: 0x795548, flatShading: true }));
      pier.position.set(x, 0.2, z); pier.receiveShadow = true; group.add(pier);
      var boat = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0x5d4037, flatShading: true }));
      boat.rotation.z = Math.PI / 2;
      boat.position.set(x, 0.8, z - 3); boat.castShadow = true; group.add(boat);
    },
    _addBellTower: function (group, x, z) {
      var tower = new THREE.Mesh(new THREE.BoxGeometry(3, 14, 3), new THREE.MeshStandardMaterial({ color: 0xe0e0e0, flatShading: true }));
      tower.position.set(x, 7, z); tower.castShadow = true; tower.receiveShadow = true; group.add(tower);
      var roof = new THREE.Mesh(new THREE.ConeGeometry(2, 3, 4), new THREE.MeshStandardMaterial({ color: 0x7e57c2, flatShading: true }));
      roof.position.set(x, 15, z); group.add(roof);
      var bell = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffd54f }));
      bell.position.set(x, 14.2, z); group.add(bell);
    },
    _addTents: function (group, x, z) {
      for (var k = 0; k < 4; k++) {
        var ang = (k / 4) * Math.PI * 2;
        var tent = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.6, 5), new THREE.MeshStandardMaterial({ color: 0xff6f00, flatShading: true }));
        tent.position.set(Math.sin(ang) * 6, 1.3, Math.cos(ang) * 6);
        group.add(tent);
      }
      var palm = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4, 6), new THREE.MeshStandardMaterial({ color: 0x5d4037 }));
      palm.position.set(4, 2, 0); group.add(palm);
      var fronds = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.6, 5), new THREE.MeshStandardMaterial({ color: 0x2e7d32 }));
      fronds.position.set(4, 4.2, 0); group.add(fronds);
    },
    _addChimneys: function (group, x, z) {
      for (var k = 0; k < 3; k++) {
        var chim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 0.7), new THREE.MeshStandardMaterial({ color: 0x4e342e }));
        chim.position.set((k - 1) * 2.5, 2.5, z + 2); group.add(chim);
      }
    },
    _addSawmill: function (group, x, z) {
      var shed = new THREE.Mesh(new THREE.BoxGeometry(6, 3.2, 5), new THREE.MeshStandardMaterial({ color: 0x795548, flatShading: true }));
      shed.position.set(x, 1.6, z); shed.castShadow = true; shed.receiveShadow = true; group.add(shed);
      var log = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.6, 8), new THREE.MeshStandardMaterial({ color: 0x5d4037 }));
      log.position.set(x, 3.4, z - 2); log.rotation.x = Math.PI / 2; group.add(log);
    },
    // ---------------------------------------------------------------- instanced props (grass tufts, flowers, rocks)
    _buildInstancedProps: function () {
      var scene = this.scene;
      var r = HD.noise.makePRNG((HD.DEFAULT_SEED || 7) + 21);
      var self = this;
      var anchors = [];
      if (HD.SETTLEMENTS) {
        for (var i = 0; i < HD.SETTLEMENTS.length; i++) {
          anchors.push([HD.SETTLEMENTS[i].pos[0], HD.SETTLEMENTS[i].pos[2]]);
        }
      }
      anchors.push([-650, -400]);
      anchors.push([600, 700]);
      function pickAnchor() {
        var a = anchors[Math.floor(r() * anchors.length)];
        return { x: a[0] + (r() * 2 - 1) * 120, z: a[1] + (r() * 2 - 1) * 120 };
      }
      function scatter(n) {
        var out = [];
        for (var i = 0; i < n; i++) {
          var p = pickAnchor();
          out.push({ x: p.x, z: p.z, y: self._height(p.x, p.z) + 0.45 });
        }
        return out;
      }
      function frame(p) {
        var m = new THREE.Matrix4();
        m.compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * Math.PI * 2, r() * Math.PI * 2)), new THREE.Vector3(1, 1, 1));
        return m;
      }
      function buildInstanced(geo, mat, count, positions) {
        var mesh = new THREE.InstancedMesh(geo, mat, count);
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        for (var i = 0; i < positions.length; i++) {
          mesh.setMatrixAt(i, frame(positions[i]));
        }
        mesh.instanceMatrix.needsUpdate = true;
        scene.add(mesh);
        return mesh;
      }
      // grass tufts: 2000 (small green blades)
      var grassPos = scatter(2000);
      var grassGeo = new THREE.ConeGeometry(0.14, 0.6, 4);
      var grassMat = new THREE.MeshStandardMaterial({ color: 0x66bb6a, flatShading: true, roughness: 1 });
      var grassMesh = buildInstanced(grassGeo, grassMat, grassPos.length, grassPos);
      // flowers: 300 (small pink petals)
      var flowerPos = scatter(300);
      var flowerGeo = new THREE.SphereGeometry(0.16, 6, 4);
      var flowerMat = new THREE.MeshStandardMaterial({ color: 0xff80ab, flatShading: true, roughness: 1 });
      var flowerMesh = buildInstanced(flowerGeo, flowerMat, flowerPos.length, flowerPos);
      // rocks: 150 (grey dodecahedra)
      var rockPos = scatter(150);
      var rockGeo = new THREE.DodecahedronGeometry(0.5, 0);
      var rockMat = new THREE.MeshStandardMaterial({ color: 0x8d6e63, flatShading: true, roughness: 1 });
      var rockMesh = buildInstanced(rockGeo, rockMat, rockPos.length, rockPos);
      this.instancedProps = { grass: grassMesh, flowers: flowerMesh, rocks: rockMesh };
      // bounds for LOD: average position of each set
      function avg(list) {
        var sx = 0, sz = 0;
        for (var i = 0; i < list.length; i++) { sx += list[i].x; sz += list[i].z; }
        return { x: sx / list.length, z: sz / list.length };
      }
      this.instancedBounds = {
        grass: avg(grassPos), flowers: avg(flowerPos), rocks: avg(rockPos),
      };
    },
    _updateInstancedLOD: function (px, pz) {
      if (!this.instancedProps || !this.instancedBounds) return;
      var self = this;
      function vis(mesh, c) {
        if (!mesh) return;
        var dx = px - c.x, dz = pz - c.z;
        mesh.visible = (dx * dx + dz * dz) < 900 * 900;
      }
      vis(this.instancedProps.grass, this.instancedBounds.grass);
      vis(this.instancedProps.flowers, this.instancedBounds.flowers);
      vis(this.instancedProps.rocks, this.instancedBounds.rocks);
    },
    // ---------------------------------------------------------------- tiles
    _buildTile: function (tx, tz) {
      var key = tx + ',' + tz;
      var ox = tx * TILE, oz = tz * TILE;
      var geo = new THREE.BufferGeometry();
      var pos = [], col = [], idx = [];
      var BIOME_IDS = HD.BIOME_IDS;
      for (var iy = 0; iy < RES; iy++) {
        for (var ix = 0; ix < RES; ix++) {
          var x = ox + (ix / (RES - 1)) * TILE;
          var z = oz + (iy / (RES - 1)) * TILE;
          var h = this._height(x, z);
          var b = this._biome(x, z);
          pos.push(x, h, z);
          var bc = new THREE.Color(B[b].color);
          var hv = Math.min(1, Math.max(0, (h - seaLevel) / 60));
          col.push(bc.r * (0.7 + hv * 0.3), bc.g * (0.7 + hv * 0.3), bc.b * (0.7 + hv * 0.3));
        }
      }
      for (var iy = 0; iy < RES - 1; iy++) {
        for (var ix = 0; ix < RES - 1; ix++) {
          var a = iy * RES + ix;
          var b = iy * RES + (ix + 1);
          var c = (iy + 1) * RES + ix;
          var d = (iy + 1) * RES + (ix + 1);
          idx.push(a, b, c);
          idx.push(b, d, c);
        }
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
      geo.computeVertexNormals();
      var mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: false, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
      var mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true; mesh.receiveShadow = true;
      this.scene.add(mesh);
      var tile = { key: key, mesh: mesh, props: [], tx: tx, tz: tz };
      this.tiles[key] = tile;
      this.order.push(key);
      this._addProps(tile);
    },
    _hash: function (tx, tz, kind, i) {
      var s = tx * 73851093 ^ tz * 19349663 ^ kind * 834927 ^ i;
      s = (s ^ (s >>> 13)) * 12741;
      s = (s ^ (s >>> 16)) * 12741;
      return ((s ^ (s >>> 16)) >>> 0) / 4294967296;
    },
    _addProps: function (tile) {
      var scene = this.scene;
      var tx = tile.tx, tz = tile.tz;
      var ox = tx * TILE, oz = tz * TILE;
      var b = this._biome(ox + TILE / 2, oz + TILE / 2);
      var P = HD.PROPS;
      var pdef = P[HD.BIOME_IDS[b]] || P.meadow;
      var types = ['trees', 'pines', 'rocks', 'flowers', 'cacti', 'reeds'];
      for (var ti = 0; ti < types.length; ti++) {
        var type = types[ti];
        var dens = pdef[type];
        if (!dens) continue;
        var count = Math.floor(dens * TILE * TILE * 1.6);
        for (var i = 0; i < count; i++) {
          var rx = this._hash(tx, tz, ti * 100 + i, 0);
          var rz = this._hash(tx, tz, ti * 100 + i, 1);
           var x = ox + rx * TILE;
           var z = oz + rz * TILE;
           // skip if inside a cleared shot zone
           var skip = false;
           for (var cz = 0; cz < this.clearedZones.length; cz++) {
             var czn = this.clearedZones[cz];
             var ddx = x - czn.x, ddz = z - czn.z;
             if (ddx * ddx + ddz * ddz < czn.r * czn.r) { skip = true; break; }
           }
           if (skip) continue;
           var h = this._height(x, z);
          var mesh = this._propMesh(type, h, b);
          if (!mesh) continue;
          mesh.position.set(x, h + (mesh.userData.ph || 1) * 0.5, z);
          mesh.rotation.y = rx * 6;
          var sc = 0.85 + rx * 0.7;
          mesh.scale.set(sc, sc, sc);
          mesh.traverse(function (m) { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
          scene.add(mesh);
          tile.props.push(mesh);
          this.props.push(mesh);
        }
      }
    },
    _propMesh: function (type, h, biome) {
      var geo, mat, trunk;
      var green = 0x4caf50, brown = 0x5d4037, grey = 0x8d6e63, dark=0x3e2723;
      var group = new THREE.Group();
      if (type === 'trees') {
        var s = 4 + Math.random() * 3;
        trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, s * 0.5, 6), new THREE.MeshStandardMaterial({ color: dark, flatShading: true }));
        trunk.position.y = s * 0.25;
        group.add(trunk);
        geo = new THREE.ConeGeometry(0.9, s * 0.55, 6);
        mat = new THREE.MeshStandardMaterial({ color: green, flatShading: true });
      } else if (type === 'pines') {
        var s = 4.5 + Math.random() * 2.5;
        trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, s * 0.4, 6), new THREE.MeshStandardMaterial({ color: dark, flatShading: true }));
        trunk.position.y = s * 0.2;
        group.add(trunk);
        geo = new THREE.ConeGeometry(1.0, s * 0.6, 6);
        mat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, flatShading: true });
      } else if (type === 'rocks') {
        var s = 0.8 + Math.random() * 1.2;
        geo = new THREE.DodecahedronGeometry(s, 0);
        mat = new THREE.MeshStandardMaterial({ color: grey, flatShading: true });
      } else if (type === 'cacti') {
        var s = 1.5 + Math.random() * 1.5;
        geo = new THREE.CylinderGeometry(0.4, 0.4, s, 6);
        mat = new THREE.MeshStandardMaterial({ color: 0x689f38, flatShading: true });
      } else if (type === 'reeds') {
        var s = 0.7 + Math.random() * 0.8;
        geo = new THREE.CylinderGeometry(0.06, 0.06, s, 4);
        mat = new THREE.MeshStandardMaterial({ color: 0x558b2f, flatShading: true });
      } else return null;
      var mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = (type === 'rocks') ? s * 0.5 : s * 0.55;
      group.add(mesh);
      group.userData.ph = s;
      group.position.y = 0;
      return group;
    },
    _disposeTile: function (key) {
      var tile = this.tiles[key];
      if (!tile) return;
      var scene = this.scene;
      if (tile.mesh) {
        scene.remove(tile.mesh);
        if (tile.mesh.geometry) tile.mesh.geometry.dispose();
        if (tile.mesh.material) tile.mesh.material.dispose();
      }
      for (var i = 0; i < tile.props.length; i++) {
        var m = tile.props[i];
        scene.remove(m);
        if (m.geometry) m.geometry.dispose();
        if (m.material) m.material.dispose();
      }
      for (var i = this.props.length - 1; i >= 0; i--) {
        if (tile.props.indexOf(this.props[i]) >= 0) this.props.splice(i, 1);
      }
      delete this.tiles[key];
    },
     _clearPropsNear: function (x, z, r) {
       // record cleared zone so future tile generation skips props here
       this.clearedZones.push({ x: x, z: z, r: r });
       for (var i = this.props.length - 1; i >= 0; i--) {
         var m = this.props[i];
         var dx = m.position.x - x, dz = m.position.z - z;
         if (dx * dx + dz * dz < r * r) {
           this.scene.remove(m);
           if (m.geometry) m.geometry.dispose();
           if (m.material) m.material.dispose();
           this.props.splice(i, 1);
           // also remove from tile.props
           for (var tk in this.tiles) {
             var tile = this.tiles[tk];
             if (!tile || !tile.props) continue;
             var idx = tile.props.indexOf(m);
             if (idx >= 0) tile.props.splice(idx, 1);
           }
         }
       }
     },
    _updatePropsLOD: function (px, pz) {
      for (var i = 0; i < this.props.length; i++) {
        var m = this.props[i];
        var dx = m.position.x - px, dz = m.position.z - pz;
        m.visible = (dx * dx + dz * dz) < PROP_HIDE * PROP_HIDE;
      }
    },
  };
})();
