// Troll City World - Wanted System
const WantedSystem = {
  level: 0,
  maxLevel: 5,
  heat: 0,
  decayRate: 2,
  lastCrime: 0,

  // Heat thresholds per star
  thresholds: [0, 20, 50, 100, 200, 400],

  addHeat(amount) {
    this.heat += amount;
    this.lastCrime = Date.now();
    this.updateLevel();
  },

  updateLevel() {
    let newLevel = 0;
    for (let i = this.thresholds.length - 1; i >= 0; i--) {
      if (this.heat >= this.thresholds[i]) {
        newLevel = i;
        break;
      }
    }
    if (newLevel !== this.level) {
      this.level = newLevel;
      this.updateUI();
      if (typeof GameWorld !== "undefined") {
        GameWorld.broadcastWantedChange();
      }
    }
  },

  update(delta) {
    const timeSinceCrime = Date.now() - this.lastCrime;
    if (timeSinceCrime > 5000 && this.heat > 0) {
      this.heat -= this.decayRate * delta * (this.level + 1);
      this.heat = Math.max(0, this.heat);
      this.updateLevel();
    }
  },

  onCivilianKilled() {
    this.addHeat(30);
  },

  onPoliceKilled() {
    this.addHeat(80);
  },

  onVehicleStolen() {
    this.addHeat(10);
  },

  onShooting() {
    this.addHeat(5);
  },

  onHitAndRun() {
    this.addHeat(15);
  },

  reset() {
    this.heat = 0;
    this.level = 0;
    this.updateUI();
  },

  updateUI() {
    const stars = document.querySelectorAll(".wanted-star");
    stars.forEach((star, i) => {
      star.classList.toggle("active", i < this.level);
    });
  },
};
