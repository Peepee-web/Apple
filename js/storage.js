/**
 * Geometric Mushroom Forest — localStorage Persistence
 */
window.GMF = window.GMF || {};

(function () {
  var KEY = GMF.GAME_CONFIG.storageKey;

  function createEmptyState() {
    return {
      version: 1,
      collection: {}, // { [mushroomId]: { count: number, firstDate: string (YYYY-MM-DD) } }
      slots: {}       // { ["locId:slotIdx"]: { mushroomId, pickedAt, cooldownSec, yaw, scale } }
    };
  }

  function formatToday() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  GMF.Storage = {
    data: createEmptyState(),

    load: function () {
      try {
        var raw = localStorage.getItem(KEY);
        if (!raw) {
          this.data = createEmptyState();
          return this.data;
        }
        var parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") {
          this.data = createEmptyState();
          return this.data;
        }
        this.data = {
          version: 1,
          collection: parsed.collection && typeof parsed.collection === "object" ? parsed.collection : {},
          slots: parsed.slots && typeof parsed.slots === "object" ? parsed.slots : {}
        };
      } catch (e) {
        this.data = createEmptyState();
      }
      return this.data;
    },

    save: function () {
      try {
        localStorage.setItem(KEY, JSON.stringify(this.data));
      } catch (e) {
        // Ignore quota / privacy mode errors gracefully
      }
    },

    recordPick: function (mushroomId) {
      var id = String(mushroomId);
      if (!this.data.collection[id]) {
        this.data.collection[id] = {
          count: 1,
          firstDate: formatToday()
        };
      } else {
        this.data.collection[id].count += 1;
      }
      this.save();
      return this.data.collection[id];
    },

    getRecord: function (mushroomId) {
      return this.data.collection[String(mushroomId)] || null;
    },

    isCollected: function (mushroomId) {
      var rec = this.getRecord(mushroomId);
      return Boolean(rec && rec.count >= 1);
    },

    getCollectedCount: function () {
      var total = 0;
      var col = this.data.collection;
      for (var k in col) {
        if (Object.prototype.hasOwnProperty.call(col, k) && col[k] && col[k].count >= 1) {
          total += 1;
        }
      }
      return total;
    },

    getSlot: function (locationId, slotIndex) {
      return this.data.slots[locationId + ":" + slotIndex] || null;
    },

    setSlot: function (locationId, slotIndex, slotState) {
      var key = locationId + ":" + slotIndex;
      if (slotState === null) {
        delete this.data.slots[key];
      } else {
        this.data.slots[key] = slotState;
      }
      this.save();
    },

    resetAll: function () {
      this.data = createEmptyState();
      try {
        localStorage.removeItem(KEY);
      } catch (e) {
        // ignore
      }
      return this.data;
    }
  };
})();
