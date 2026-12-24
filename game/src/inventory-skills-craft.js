// inventory-skills-craft.js — inventory, equipment, rarity, skill tree, crafting, trade.

var HD = window.HD || (window.HD = {});

(function () {
  HD.inventory = {
    items: [],
    equipped: { weapon: null, armour: null, accessory: null },
    weight: 0, maxWeight: 100,
    coins: 120,
    skillPoints: 0,
    skills: { warrior: 0, hunter: 0, explorer: 0, crafter: 0 },
    rarityColors: { common: 0xffffff, rare: 0x4fc3f7, epic: 0xbf40ff, legendary: 0xffd700 },
    init: function () {
      this.items = [
        { id: 'sword0', name: 'Amber Blade', category: 'weapon', weight: 3, rarity: 'common', equip: true, slot: 'weapon', stats: { dmg: 8 } },
        { id: 'arm0', name: 'Leather Jerkin', category: 'armour', weight: 4, rarity: 'rare', equip: true, slot: 'armour', stats: { def: 3 } },
        { id: 'acc0', name: 'Travel Charm', category: 'accessory', weight: 1, rarity: 'epic', equip: true, slot: 'accessory', stats: { stam: 10 } },
        { id: 'herb', name: 'Sunherb', category: 'consume', weight: 0.5, rarity: 'common' },
        { id: 'ore', name: 'Iron Lump', category: 'craft', weight: 2, rarity: 'common' },
        { id: 'fish', name: 'Riverfish', category: 'consume', weight: 0.8, rarity: 'common' },
        { id: 'herb2', name: 'Moonleaf', category: 'consume', weight: 0.3, rarity: 'rare' },
        { id: 'gem', name: 'Star Gem', category: 'craft', weight: 0.1, rarity: 'legendary' },
      ];
      this.equipped.weapon = this.items[0];
      this.equipped.armour = this.items[1];
      this.equipped.accessory = this.items[2];
      this._recalcWeight();
    },
    _recalcWeight: function () {
      this.weight = 0;
      for (var i = 0; i < this.items.length; i++) this.weight += this.items[i].weight;
    },
    add: function (item) {
      this.items.push(item);
      this._recalcWeight();
    },
toggleFavorite: function (id) {
      for (var i = 0; i < this.items.length; i++) {
        if (this.items[i].id === id) {
          this.items[i].favorite = !this.items[i].favorite;
          return this.items[i].favorite;
        }
      }
      return false;
    },
    cook: function () {
      var fishIdx = -1, herbIdx = -1;
      for (var i = 0; i < this.items.length; i++) {
        if (fishIdx < 0 && this.items[i].id === 'fish' && !this.items[i].equip) fishIdx = i;
        if (herbIdx < 0 && (this.items[i].id === 'herb' || this.items[i].id === 'herb2') && !this.items[i].equip) herbIdx = i;
      }
      if (fishIdx < 0 || herbIdx < 0) return false;
      var a = Math.max(fishIdx, herbIdx), b = Math.min(fishIdx, herbIdx);
      this.items.splice(a, 1);
      this.items.splice(b, 1);
      this.items.push({ id: 'meal', name: 'Hearty Meal', category: 'consume', weight: 0.5, rarity: 'common' });
      this._recalcWeight();
      return true;
    },
    consume: function (id) {
      for (var i = 0; i < this.items.length; i++) {
        if (this.items[i].id === id && !this.items[i].equip) {
          if (id === 'meal' && HD.hero) {
            HD.hero.hunger = Math.min((HD.hero.maxHunger || 100), (HD.hero.hunger || 0) + 40);
          }
          this.items.splice(i, 1);
          this._recalcWeight();
          return true;
        }
      }
      return false;
    },
    craft: function (recipe) {
      var cost = recipe.cost || [];
      for (var c = 0; c < cost.length; c++) {
        var have = 0;
        for (var i = 0; i < this.items.length; i++) if (this.items[i].id === cost[c].id) have++;
        if (have < (cost[c].n || 1)) return false;
      }
      for (var c = 0; c < cost.length; c++) {
        var need = cost[c].n || 1;
        for (var i = this.items.length - 1; i >= 0 && need > 0; i--) {
          if (this.items[i].id === cost[c].id && !this.items[i].equip) { this.items.splice(i, 1); need--; }
        }
      }
      this.items.push({ id: recipe.id, name: recipe.name, category: recipe.category || 'craft', weight: recipe.weight || 1, rarity: recipe.rarity || 'common' });
      this._recalcWeight();
      this.skillPoints += 1;
      return true;
    },
    statBonus: function (key) {
      var v = 0;
      for (var s in this.equipped) {
        var e = this.equipped[s];
        if (e && e.stats && e.stats[key] !== undefined) v += e.stats[key];
      }
      if (key === 'dmg') v += this.skills.warrior * 3;
      if (key === 'stam') v += this.skills.explorer * 5;
      return v;
    },
  };

  HD.skillPaths = {
    warrior: { name: 'Warrior', desc: 'Damage and parry.', max: 10 },
    hunter: { name: 'Hunter', desc: 'Bow and stealth.', max: 10 },
    explorer: { name: 'Explorer', desc: 'Glide, stamina, climbing.', max: 10 },
    crafter: { name: 'Crafter', desc: 'Better crafting yield.', max: 10 },
  };
})();
