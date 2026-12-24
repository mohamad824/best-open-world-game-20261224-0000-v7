// save-slots.js — autosave + three slots in localStorage, try/catch, version + migration.

var HD = window.HD || (window.HD = {});

(function () {
  HD.save = {
    version: 1,
    slots: ['slot1', 'slot2', 'slot3'],
    autoKey: 'hd_autosave',
    enabled: true,
    _test: function () {
      try {
        var k = '__hd_test__';
        localStorage.setItem(k, '1');
        localStorage.removeItem(k);
        return true;
      } catch { return false; }
    },
    init: function () {
      try { this.enabled = this._test(); } catch { this.enabled = false; }
    },
    _key: function (slot) { return 'hd_' + slot; },
    save: function (slot, state) {
      if (!this.enabled) return false;
      try {
        var payload = { v: this.version, t: Date.now(), state: state };
        localStorage.setItem(this._key(slot), JSON.stringify(payload));
        return true;
      } catch { return false; }
    },
    load: function (slot) {
      if (!this.enabled) return null;
      try {
        var raw = localStorage.getItem(this._key(slot));
        if (!raw) return null;
        var payload = JSON.parse(raw);
        return this._migrate(payload);
      } catch { return null; }
    },
    autosave: function (state) { return this.save(this.autoKey, state); },
    autoload: function () { return this.load(this.autoKey); },
    list: function () {
      var out = {};
      for (var i = 0; i < this.slots.length; i++) {
        var s = this.slots[i];
        try { var r = localStorage.getItem(this._key(s)); out[s] = !!r; } catch { out[s] = false; }
      }
      return out;
    },
    _migrate: function (payload) {
      if (!payload || payload.v === undefined) return null;
      if (payload.v < this.version) {
        if (payload.v === 0) {
          var s = payload.state || {};
          payload.state = {
            chapter: s.chapter !== undefined ? s.chapter : 1,
            coins: s.coins !== undefined ? s.coins : 0,
            discovered: Array.isArray(s.discovered) ? s.discovered : [],
          };
          payload.v = this.version;
        }
      }
      return payload.state;
    },
  };
})();
