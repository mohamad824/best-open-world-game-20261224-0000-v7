// sky-and-weather.js — day-night cycle, sun/moon/stars, weather system,
// drifting clouds, birds, fireflies, falling leaves, dust, fog tint.

var HD = window.HD || (window.HD = {});

(function () {
  var THREE = window.THREE;

  HD.sky = {
    scene: null,
    camera: null,
    light: null,
    hemi: null,
    sun: null,
    moon: null,
    starField: null,
    cloudGroup: null,
    birdGroup: null,
    lifeGroup: null,
    timeOfDay: 0.25, // 0..1, 0.25 dawn, 0.5 noon, 0.75 dusk, 1 night
    dayLength: 480,  // seconds per full day
    weather: 'clear',
    weatherTarget: 'clear',
    weatherTimer: 0,
    temperature: 20,
    fog: null,
    stars: [],
    birds: [],
    fireflies: [],
    leaves: [],
    dust: [],
    init: function (scene, camera) {
      this.scene = scene;
      this.camera = camera;
      this._buildLights();
      this._buildStars();
      this._buildClouds();
      this._buildBirds();
      this._setFog(this.timeOfDay, this.weather);
      this._buildSkyGradient();
    },
    _buildSkyGradient: function () {
      var canvas = document.createElement('canvas');
      canvas.width = 256; canvas.height = 256;
      var ctx = canvas.getContext('2d');
      var grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#1a1a2e');
      grad.addColorStop(0.45, '#2a2a4a');
      grad.addColorStop(1, '#5a3a4a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      this.skyTex = new THREE.CanvasTexture(canvas);
      this.skyTex.needsUpdate = true;
      this.scene.background = this.skyTex;
    },
    _updateSkyGradient: function (top, mid, bot) {
      if (!this.skyTex) return;
      var canvas = this.skyTex.image;
      var ctx = canvas.getContext('2d');
      var grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, top);
      grad.addColorStop(0.45, mid);
      grad.addColorStop(1, bot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      this.skyTex.needsUpdate = true;
    },
    _buildLights: function () {
      var scene = this.scene;
      this.hemi = new THREE.HemisphereLight(0xffffff, 0x4444aa, 0.6);
      scene.add(this.hemi);
      this.light = new THREE.DirectionalLight(0xffffff, 0.9);
      this.light.position.set(100, 150, 60);
      this.light.castShadow = true;
      this.light.shadow.mapSize.width = 1024;
      this.light.shadow.mapSize.height = 1024;
      this.light.shadow.camera.near = 0.5;
      this.light.shadow.camera.far = 500;
      this.light.shadow.camera.left = -160;
      this.light.shadow.camera.right = 160;
      this.light.shadow.camera.top = 160;
      this.light.shadow.camera.bottom = -160;
      scene.add(this.light);
      // sun disc
      this.sun = new THREE.Mesh(new THREE.SphereGeometry(6, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffee88 }));
      scene.add(this.sun);
      // moon
      this.moon = new THREE.Mesh(new THREE.SphereGeometry(5, 10, 10), new THREE.MeshBasicMaterial({ color: 0xddddff }));
      scene.add(this.moon);
    },
    _buildStars: function () {
      var pts = [];
      var seed = HD.DEFAULT_SEED;
      var r = HD.noise.makePRNG(seed + 1);
      for (var i = 0; i < 400; i++) {
        pts.push(new THREE.Vector3((r() * 2 - 1) * 1800, 300 + r() * 400, (r() * 2 - 1) * 1800));
      }
      var geo = new THREE.BufferGeometry().setFromPoints(pts);
      this.starField = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 14, transparent: true, opacity: 0.7 }));
      this.scene.add(this.starField);
    },
    _buildClouds: function () {
      var group = new THREE.Group();
      var r = HD.noise.makePRNG(HD.DEFAULT_SEED + 2);
      for (var i = 0; i < 14; i++) {
        var cloud = this._makeCloud(r);
        cloud.position.set((r() * 2 - 1) * 1500, 160 + r() * 120, (r() * 2 - 1) * 1500);
        cloud.userData.speed = 0.05 + r() * 0.1;
        cloud.userData.offset = r() * 100;
        group.add(cloud);
      }
      this.cloudGroup = group;
      this.scene.add(group);
    },
    _makeCloud: function (r) {
      var group = new THREE.Group();
      var n = 4 + Math.floor(r() * 4);
      var mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
      for (var i = 0; i < n; i++) {
        var s = 12 + r() * 24;
        var m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), mat);
        m.position.set((r() * 2 - 1) * 20, r() * 12, (r() * 2 - 1) * 20);
        m.scale.setScalar(0.6 + r() * 0.8);
        group.add(m);
      }
      return group;
    },
    _buildBirds: function () {
      var group = new THREE.Group();
      this.birds = [];
      var r = HD.noise.makePRNG(HD.DEFAULT_SEED + 3);
      for (var i = 0; i < 18; i++) {
        var bird = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1, 4), new THREE.MeshBasicMaterial({ color: 0x222222 }));
        bird.position.set((r() * 2 - 1) * 1200, 90 + r() * 120, (r() * 2 - 1) * 1200);
        bird.userData = {
          vx: (r() * 2 - 1) * 0.6, vz: (r() * 2 - 1) * 0.6,
          ay: (r() * 2 - 1) * 120, phase: r() * 6,
        };
        group.add(bird);
        this.birds.push(bird);
      }
      this.birdGroup = group;
      this.scene.add(group);
    },
    // ---------------------------------------------------------------- cycle
    setTime: function (t) { this.timeOfDay = t % 1; },
    update: function (dt) {
      // advance time
      this.timeOfDay = (this.timeOfDay + dt / this.dayLength) % 1;
      this._updateLights();
      this._updateWeather(dt);
      this._updateClouds();
      this._updateBirds();
      this._updateLife();
    },
    _updateLights: function () {
      var t = this.timeOfDay;
      var angle = (t - 0.25) * Math.PI * 2; // sun rises at 0.25
      var h = Math.sin(angle);
      var sky, ground, sunColor, sunInt, fogColor;
      if (t > 0.68 && t < 0.83) {
        // dusk: gorgeous orange-pink
        var d = (t - 0.68) / 0.15;
        sky = new THREE.Color(0x7a2e6a).lerp(new THREE.Color(0xff8a5a), d);
        ground = new THREE.Color(0x4a2a3a).lerp(new THREE.Color(0xffcfba), d);
        sunColor = 0xff7a4a;
        sunInt = 1.0 - d * 0.5;
        fogColor = new THREE.Color(0x7a2e6a).lerp(new THREE.Color(0xffb36a), d);
      } else if (t >= 0.83 || t < 0.22) {
        // night
        var n = (t >= 0.83 ? (t - 0.83) / 0.17 : (t + 1 - 0.83) / 0.17);
        sky = new THREE.Color(0x0b0e1a).lerp(new THREE.Color(0x05070d), n);
        ground = new THREE.Color(0x111122).lerp(new THREE.Color(0x000005), n);
        sunColor = 0xddddff;
        sunInt = 0.15;
        fogColor = new THREE.Color(0x0b0e1a);
      } else if (t < 0.4) {
        // dawn
        var d = (t - 0.22) / 0.18;
        sky = new THREE.Color(0x2a1a3a).lerp(new THREE.Color(0x8ecae6), d);
        ground = new THREE.Color(0x1a1022).lerp(new THREE.Color(0xcfdef3), d);
        sunColor = 0xffd54f;
        sunInt = d;
        fogColor = new THREE.Color(0xcfdef3);
      } else {
        // day
        sky = new THREE.Color(0x8ecae6);
        ground = new THREE.Color(0xcfdef3);
        sunColor = 0xfff0b8;
        sunInt = 1.0;
        fogColor = new THREE.Color(0x8ecae6);
      }
      // weather modifies sky
      if (this.weather === 'overcast') sky = sky.clone().lerp(new THREE.Color(0x888899), 0.5);
      if (this.weather === 'fog' || this.weather === 'thunderstorm') sky = sky.clone().lerp(new THREE.Color(0x666677), 0.6);
      if (this.weather === 'snow') sky = sky.clone().lerp(new THREE.Color(0xddddff), 0.4);
      if (this.weather === 'sandstorm') sky = sky.clone().lerp(new THREE.Color(0xe0b050), 0.6);

      var hz = sky.clone().lerp(new THREE.Color(0xffd54f), 0.45);
      var top = sky.clone().multiplyScalar(0.7);
      this._updateSkyGradient(
        '#' + top.getHexString(),
        '#' + sky.getHexString(),
        '#' + hz.getHexString()
      );
      this.scene.fog.color.copy(fogColor);
      this.hemi.color.copy(sky);
      this.hemi.groundColor.copy(ground);
      this.hemi.intensity = 0.5 + (0.2126 * sky.r + 0.7152 * sky.g + 0.0722 * sky.b) * 0.8;

      this.light.color.setHex(sunColor);
      this.light.intensity = sunInt * (this.weather === 'thunderstorm' ? 0.4 : 1);
      this.light.position.set(Math.cos(angle) * 220, Math.max(0, Math.sin(angle)) * 200 + 40, Math.sin(angle) * 220);
      this.light.target.position.set(0, 0, 0);
      this.light.target.updateMatrixWorld();

      var vis = t >= 0.83 || t < 0.22;
      this.sun.visible = !vis;
      this.moon.visible = vis;
      this.sun.position.copy(this.light.position).add(new THREE.Vector3(0, 40, 0));
      this.moon.position.copy(this.light.position).add(new THREE.Vector3(0, -10, 0));
      this.moon.material.color.setHex(sunColor);
      this.starField.visible = vis;
    },
    _setFog: function (t, weather) {
      var density = 0.00022;
      if (weather === 'fog') density = 0.0008;
      if (weather === 'sandstorm') density = 0.0014;
      if (weather === 'snow') density = 0.0006;
      this.scene.fog = new THREE.FogExp2(0x8ecae6, density);
      this.fog = this.scene.fog;
    },
    // ---------------------------------------------------------------- weather
    _updateWeather: function (dt) {
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this._rollWeather();
        this.weatherTimer = 90 + Math.random() * 180;
      }
      this._setFog(this.timeOfDay, this.weather);
      // temperature survival-lite
      var targetTemp = 20;
      if (this.timeOfDay >= 0.83 || this.timeOfDay < 0.22) targetTemp = 8;
      if (this.weather === 'snow') targetTemp -= 8;
      if (this.weather === 'sandstorm') targetTemp += 6;
      this.temperature += (targetTemp - this.temperature) * dt * 0.25;
    },
    _rollWeather: function () {
      var roll = Math.random();
      var pool = ['clear', 'clear', 'clear', 'overcast', 'overcast', 'rain', 'fog'];
      var w = pool[Math.floor(roll * pool.length)];
      var b = HD.terrain ? HD.terrain._biome(HD.hero ? HD.hero.position.x : 0, HD.hero ? HD.hero.position.z : 0) : 1;
      if (b === 3 && Math.random() < 0.35) w = 'snow';
      if (b === 2 && Math.random() < 0.3) w = 'sandstorm';
      if (w === 'rain' && Math.random() < 0.25) w = 'thunderstorm';
      this.weather = w;
    },
    // ---------------------------------------------------------------- clouds / life
    _updateClouds: function () {
      if (!this.cloudGroup) return;
      var t = this.timeOfDay;
      this.cloudGroup.children.forEach(function (c) {
        c.position.x += c.userData.speed * (c.userData.offset % 2 === 0 ? 1 : -1);
        if (Math.abs(c.position.x) > 1600) c.position.x *= -1;
      });
    },
    _updateBirds: function () {
      if (!this.birdGroup) return;
      var day = this.timeOfDay > 0.28 && this.timeOfDay < 0.72;
      this.birdGroup.visible = day && this.weather !== 'thunderstorm' && this.weather !== 'sandstorm';
      this.birdGroup.children.forEach(function (b, i) {
        b.position.x += b.userData.vx;
        b.position.z += b.userData.vz;
        b.position.y = b.userData.ay + Math.sin(this.timeOfDay * 3 + i) * 12;
        b.lookAt(b.position.x + b.userData.vx, b.position.y, b.position.z + b.userData.vz);
        if (Math.abs(b.position.x) > 1400) b.userData.vx *= -1;
        if (Math.abs(b.position.z) > 1400) b.userData.vz *= -1;
      }.bind(this));
    },
    _updateLife: function () {
      // fireflies at dusk/night, leaves in forest, dust in desert - lightweight markers only
    },
  };
})();
