// Troll City World - Main Game Engine
const GameWorld = {
  scene: null,
  camera: null,
  renderer: null,
  clock: null,
  keys: {},
  mouse: { dx: 0, dy: 0, locked: false },
  isRunning: false,
  dayTime: 0.3,
  daySpeed: 0.008,
  ambientLight: null,
  dirLight: null,
  skyColor: new THREE.Color(),
  onlinePlayers: {},
  remotePlayerMeshes: {},

  async init() {
    try {
      this.clock = new THREE.Clock();
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x87ceeb);
      this.scene.fog = new THREE.Fog(0x87ceeb, 100, 500);
      this.camera = new THREE.PerspectiveCamera(
        65,
        window.innerWidth / window.innerHeight,
        0.1,
        1000,
      );
      this.camera.position.set(0, 15, -20);
      this.camera.lookAt(0, 5, 0);
      this.renderer = new THREE.WebGLRenderer({ antialias: true });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.setClearColor(0x87ceeb);
      this.renderer.domElement.style.cssText =
        "position:fixed;top:0;left:0;z-index:0;width:100vw;height:100vh;";
      document.body.insertBefore(
        this.renderer.domElement,
        document.body.firstChild,
      );
      this.ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
      this.scene.add(this.ambientLight);
      this.dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
      this.dirLight.position.set(100, 200, 100);
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.set(2048, 2048);
      this.dirLight.shadow.camera.near = 1;
      this.dirLight.shadow.camera.far = 500;
      this.dirLight.shadow.camera.left = -200;
      this.dirLight.shadow.camera.right = 200;
      this.dirLight.shadow.camera.top = 200;
      this.dirLight.shadow.camera.bottom = -200;
      this.scene.add(this.dirLight);
      this.scene.add(new THREE.HemisphereLight(0x87ceeb, 0x3a5f3a, 0.6));
      console.log("Building city...");
      CityBuilder.buildCity(this.scene);
      console.log("City built. Buildings:", CityBuilder.buildings.length);
      PlayerController.init(this.scene);
      NPCSystem.init(this.scene);
      VehicleSystem.spawnVehicles(this.scene);
      BuildingInteractions.init();
      GamepadController.init();
      this.minimapCtx = document
        .getElementById("minimap-canvas")
        .getContext("2d");
      this.setupInput();
      this.isRunning = true;
      this.renderer.render(this.scene, this.camera);
      this.animate();
      console.log("Game started successfully");
    } catch (err) {
      console.error("Game init error:", err);
      alert("Game error: " + err.message);
    }
  },

  setupInput() {
    document.addEventListener("keydown", (e) => {
      this.keys[e.code] = true;
      if (e.code === "Digit1") PlayerController.switchWeapon(0);
      if (e.code === "Digit2") PlayerController.switchWeapon(1);
      if (e.code === "KeyR") PlayerController.reload();
      if (e.code === "KeyE") this.handleVehicleInteraction();
      if (e.code === "Tab") {
        e.preventDefault();
        this.toggleMissionLog();
      }
    });
    document.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });
    document.addEventListener("mousemove", (e) => {
      if (document.pointerLockElement) {
        this.mouse.dx += e.movementX;
        this.mouse.dy += e.movementY;
      }
    });
    document.addEventListener("click", () => {
      if (
        !document.pointerLockElement &&
        !document.querySelector(".game-panel[style*=block]")
      )
        document.body.requestPointerLock();
    });
    document.addEventListener("pointerlockchange", () => {
      this.mouse.locked = !!document.pointerLockElement;
    });
    window.addEventListener("resize", () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
    document.addEventListener("mousedown", (e) => {
      if (e.button === 0 && this.mouse.locked) this.handleShoot();
    });
  },

  handleVehicleInteraction() {
    if (PlayerController.inVehicle) {
      PlayerController.exitVehicle();
      this.broadcastGameEvent("exit_vehicle", {});
      return;
    }
    const vehicle = VehicleSystem.getNearbyVehicle(
      PlayerController.getPosition(),
    );
    if (vehicle) {
      vehicle.occupied = true;
      vehicle.driver = "player";
      PlayerController.enterVehicle(vehicle);
      this.broadcastGameEvent("enter_vehicle", { vehicle: vehicle.config.id });
      TrollCitySync.syncToPlatform("enter_vehicle", {
        vehicle: vehicle.config.id,
      });
    }
  },

  handleShoot() {
    const shot = PlayerController.shoot();
    if (!shot) return;
    WantedSystem.onShooting();
    const hit = NPCSystem.checkHit(shot.origin, shot.direction, shot.range);
    if (hit.hit) {
      GamepadController.vibrate(100, 0.5, 0.3);
      if (hit.type === "civilian" && hit.killed) {
        WantedSystem.onCivilianKilled();
        NPCSystem.triggerPanic(PlayerController.getPosition(), 40);
        this.broadcastGameEvent("civilian_killed", {});
        TrollCitySync.syncToPlatform("civilian_killed", {});
      }
      if (hit.type === "police" && hit.killed) {
        WantedSystem.onPoliceKilled();
        this.broadcastGameEvent("police_killed", {});
        TrollCitySync.syncToPlatform("police_killed", {});
      }
    }
    const impact = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 4, 4),
      new THREE.MeshBasicMaterial({ color: 0xffaa00 }),
    );
    impact.position
      .copy(shot.origin)
      .add(shot.direction.clone().multiplyScalar(shot.range * 0.8));
    this.scene.add(impact);
    setTimeout(() => this.scene.remove(impact), 80);
    GamepadController.vibrate(50, 0.3, 0.2);
  },

  animate() {
    if (!this.isRunning) return;
    requestAnimationFrame(() => this.animate());
    const delta = Math.min(this.clock.getDelta(), 0.05);
    GamepadController.update();
    const gpKeys = GamepadController.getKeys();
    const mergedKeys = { ...this.keys };
    if (GamepadController.connected) {
      Object.keys(gpKeys).forEach((k) => {
        if (gpKeys[k]) mergedKeys[k] = true;
      });
      const gpm = GamepadController.getMouseDelta();
      this.mouse.dx += gpm.dx;
      this.mouse.dy += gpm.dy;
      if (GamepadController.isShooting()) this.handleShoot();
    }
    PlayerController.update(delta, mergedKeys, this.mouse);
    this.mouse.dx = 0;
    this.mouse.dy = 0;
    VehicleSystem.update(delta, mergedKeys);
    NPCSystem.update(delta, PlayerController.getPosition(), WantedSystem.level);
    WantedSystem.update(delta);
    this.updateDayNight(delta);
    this.updateCamera();
    this.updateHUD();
    this.updateMinimap();
    this.syncPlayerPosition();
    this.renderer.render(this.scene, this.camera);
  },

  updateCamera() {
    if (PlayerController.inVehicle && VehicleSystem.getPlayerVehicle()) {
      const v = VehicleSystem.getPlayerVehicle();
      const off = new THREE.Vector3(0, 10, -18).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        v.mesh.rotation.y,
      );
      this.camera.position.copy(v.mesh.position).add(off);
      this.camera.lookAt(
        v.mesh.position.clone().add(new THREE.Vector3(0, 3, 0)),
      );
    } else {
      const off = PlayerController.cameraOffset.clone();
      off.applyAxisAngle(new THREE.Vector3(0, 1, 0), PlayerController.rotation);
      off.y += PlayerController.pitch * 5;
      this.camera.position.copy(PlayerController.getPosition()).add(off);
      this.camera.lookAt(
        PlayerController.getPosition()
          .clone()
          .add(new THREE.Vector3(0, 4, 0)),
      );
    }
  },

  updateDayNight(delta) {
    this.dayTime += this.daySpeed * delta;
    if (this.dayTime > 1) this.dayTime = 0;
    const t = this.dayTime;
    let r, g, b, si, ai;
    if (t < 0.25) {
      const p = t / 0.25;
      r = 0.1 + p * 0.43;
      g = 0.1 + p * 0.7;
      b = 0.2 + p * 0.72;
      si = 0.1 + p * 0.7;
      ai = 0.2 + p * 0.4;
    } else if (t < 0.75) {
      r = 0.53;
      g = 0.81;
      b = 0.92;
      si = 0.8;
      ai = 0.6;
    } else {
      const p = (t - 0.75) / 0.25;
      r = 0.53 - p * 0.43;
      g = 0.81 - p * 0.7;
      b = 0.92 - p * 0.72;
      si = 0.8 - p * 0.7;
      ai = 0.6 - p * 0.4;
    }
    this.skyColor.setRGB(r, g, b);
    this.scene.background = this.skyColor;
    this.scene.fog.color = this.skyColor;
    this.dirLight.intensity = si;
    this.ambientLight.intensity = ai;
    const sa = t * Math.PI * 2;
    this.dirLight.position.set(Math.cos(sa) * 150, Math.sin(sa) * 150 + 20, 50);
    const nf = t > 0.7 || t < 0.2 ? 1 : 0;
    CityBuilder.streetLights.forEach((l) => {
      l.intensity = nf * 0.6;
    });
  },

  updateHUD() {
    document.getElementById("health-fill").style.width =
      PlayerController.health + "%";
    document.getElementById("health-text").textContent = Math.floor(
      PlayerController.health,
    );
    const w = PlayerController.weapons[PlayerController.currentWeapon];
    document.getElementById("ammo-display").textContent =
      w.ammo + " / " + w.reserve;
    document.getElementById("weapon-switch").textContent = w.name;
    const nb = CityBuilder.getNearbyBuilding(PlayerController.getPosition());
    const h = document.getElementById("controls-hint");
    if (nb) {
      h.textContent = "Press F to enter " + nb.name;
      h.style.color = "rgba(255,255,100,0.9)";
    } else {
      const nv = VehicleSystem.getNearbyVehicle(PlayerController.getPosition());
      if (nv && !PlayerController.inVehicle) {
        h.textContent = "Press E to enter " + nv.config.name;
        h.style.color = "rgba(100,255,100,0.9)";
      } else if (PlayerController.inVehicle) {
        h.textContent = "WASD Drive | E Exit";
        h.style.color = "rgba(255,255,255,0.6)";
      } else {
        h.textContent = "WASD Move | E Vehicle | Click Shoot | F Interact";
        h.style.color = "rgba(255,255,255,0.6)";
      }
    }
  },

  updateMinimap() {
    const ctx = this.minimapCtx,
      w = 180,
      h = 180;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(30,60,30,0.8)";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const p = 15 + i * 25;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
    }
    CityBuilder.buildings.forEach((b) => {
      const mx = ((b.position.x + 400) / 800) * w,
        mz = ((b.position.z + 400) / 800) * h;
      ctx.fillStyle = "#e74c3c";
      ctx.fillRect(mx - 4, mz - 4, 8, 8);
    });
    const px = ((PlayerController.getPosition().x + 400) / 800) * w,
      pz = ((PlayerController.getPosition().z + 400) / 800) * h;
    ctx.fillStyle = "#0f0";
    ctx.beginPath();
    ctx.arc(px, pz, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0f0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, pz);
    ctx.lineTo(
      px + Math.sin(PlayerController.rotation) * 8,
      pz + Math.cos(PlayerController.rotation) * 8,
    );
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "10px Arial";
    ctx.fillText("N", w / 2 - 3, 12);
  },

  syncPlayerPosition() {
    if (TrollCitySync.isConnected && Math.random() < 0.1)
      TrollCitySync.broadcastPlayerMove(
        PlayerController.getPosition(),
        PlayerController.rotation,
      );
  },

  broadcastGameEvent(type, data) {
    if (TrollCitySync.isConnected) TrollCitySync.broadcastGameEvent(type, data);
  },
  broadcastWantedChange() {
    this.broadcastGameEvent("wanted_change", { level: WantedSystem.level });
  },

  onRemotePlayerMove(payload) {
    const { user_id, position, rotation } = payload;
    if (user_id === TrollCitySync.user?.id) return;
    if (!this.remotePlayerMeshes[user_id]) {
      const g = new THREE.Group();
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 2.5, 1),
        new THREE.MeshLambertMaterial({ color: 0xe67e22 }),
      );
      b.position.y = 2.25;
      g.add(b);
      const hd = new THREE.Mesh(
        new THREE.SphereGeometry(0.7, 8, 8),
        new THREE.MeshLambertMaterial({ color: 0xf5cba7 }),
      );
      hd.position.y = 4.2;
      g.add(hd);
      this.scene.add(g);
      this.remotePlayerMeshes[user_id] = g;
    }
    this.remotePlayerMeshes[user_id].position.set(position.x, 0, position.z);
    this.remotePlayerMeshes[user_id].rotation.y = rotation;
  },

  onGameEvent(payload) {
    const { type, username } = payload;
    if (type === "stream_start")
      BuildingInteractions.showMessage(username + " went LIVE!");
    if (type === "civilian_killed")
      BuildingInteractions.showMessage(username + " caused chaos!");
  },
  onPlatformSync(payload) {},
  updateOnlinePlayers(state) {
    this.onlinePlayers = state;
  },
  toggleMissionLog() {
    const p = document.getElementById("mission-info");
    p.innerHTML = p.innerHTML
      ? ""
      : "<h3>Mission Log</h3><p>Explore Troll City</p><p>Visit all 6 buildings</p><p>Buy a vehicle at Troll Town</p>";
  },
};

function startGame() {
  document.getElementById("start-screen").style.display = "none";
  GameWorld.init();
}
