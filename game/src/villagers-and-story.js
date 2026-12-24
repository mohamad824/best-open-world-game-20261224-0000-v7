// villagers-and-story.js — NPCs, schedules, dialog, factions, eight chapters,
// side contracts, random events, trading.

var HD = window.HD || (window.HD = {});

(function () {
  HD.story = {
    chapter: 1,
    bellRung: [],
    discoveries: {},
    reputation: { meadow: 0, forest: 0, desert: 0, snow: 0, coast: 0, shrine: 0 },
    activeContract: null,
    completedContracts: 0,
    npcs: [],
    events: [],
    init: function () {
      // place NPCs at settlements
      var self = this;
      HD.SETTLEMENTS.forEach(function (s) {
        for (var k = 0; k < 3; k++) {
          self.npcs.push({
            name: 'Villager ' + (k + 1),
            settlement: s.name,
            x: s.pos[0] + (k - 1) * 3, z: s.pos[2] + 2,
            schedule: 'work',
            dialog: 'Welcome to ' + s.name + '.',
          });
        }
      });
    },
    dialogFor: function (npc) {
      var reps = this.reputation;
      var base = npc.dialog;
      if (reps[npc.settlement.toLowerCase().split(' ')[0]] > 10) base = 'Greetings, friend of ' + npc.settlement + '.';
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
    // random events
    randomEvent: function () {
      var roll = Math.random();
      var ev;
      if (roll < 0.3) ev = { type: 'ambush', text: 'A merchant is ambushed by bandits nearby!', reward: 40 };
      else if (roll < 0.55) ev = { type: 'stampede', text: 'A wild stampede thunders across the meadow!', reward: 0 };
      else ev = { type: 'storm', text: 'A sudden storm rolls in.', reward: 0 };
      this.events.push(ev);
      setTimeout(function () { var idx = self.events.indexOf(ev); if (idx >= 0) self.events.splice(idx, 1); }.bind({ self: this, ev: ev }), 20000);
      return ev;
    },
    tradePrice: function (item, settlement) {
      var base = item.base || 10;
      var mod = 0.8 + Math.random() * 0.4;
      return Math.max(1, Math.round(base * mod));
    },
  };
})();
