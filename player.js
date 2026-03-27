// Troll City World - Player Controller
const PlayerController = {
  mesh: null,
  body: null,
  velocity: new THREE.Vector3(),
  speed: 8,
  runSpeed: 14,
  health: 100,
  maxHealth: 100,
  isRunning: false,
  isGrounded: true,
  inVehicle: false,
  currentVehicle: null,
  rotation: 0,
  pitch: 0,
  cameraOffset: new THREE.Vector3(0, 8, -15),
  firstPerson: false,

  // Weapons
  weapons: [
    {
      name: "Pistol",
      damage: 15,
      fireRate: 400,
      ammo: 30,
      maxAmmo: 30,
      reserve: 90,
      range: 100,
      spread: 0.02,
    },
    {
      name: "SMG",
      damage: 10,
      fireRate: 100,
      ammo: 50,
      maxAmmo: 50,
      reserve: 150,
      range: 60,
      spread: 0.05,
    },
  ],
  currentWeapon: 0,
  lastShot: 0,
  muzzleFlash: null,

  init(scene) {
    this.scene = scene;
    this.createPlayerMesh();
    this.createMuzzleFlash();
  },

  createPlayerMesh() {
    const group = new THREE.Group();

    // Body
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x2980b9 });
    this.body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.5, 1), bodyMat);
    this.body.position.y = 2.25;
    this.body.castShadow = true;
    group.add(this.body);

    // Head
    const headMat = new THREE.MeshLambertMaterial({ color: 0xf5cba7 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 8), headMat);
    head.position.y = 4.2;
    head.castShadow = true;
    group.add(head);

    // Legs
    const legMat = new THREE.MeshLambertMaterial({ color: 0x2c3e50 });
    const leftLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 1.5, 0.5),
      legMat,
    );
    leftLeg.position.set(-0.4, 0.75, 0);
    group.add(leftLeg);
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.4;
    group.add(rightLeg);

    // Arms
    const armMat = new THREE.MeshLambertMaterial({ color: 0x2980b9 });
    const leftArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 1.8, 0.4),
      armMat,
    );
    leftArm.position.set(-1.1, 2.5, 0);
    group.add(leftArm);
    const rightArm = leftArm.clone();
    rightArm.position.x = 1.1;
    group.add(rightArm);

    group.position.set(0, 0, 50);
    this.scene.add(group);
    this.mesh = group;
  },

  createMuzzleFlash() {
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });
    this.muzzleFlash = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 4, 4),
      flashMat,
    );
    this.muzzleFlash.visible = false;
    this.scene.add(this.muzzleFlash);
  },

  update(delta, keys, mouse) {
    if (this.inVehicle) return;

    // Mouse look
    this.rotation -= mouse.dx * 0.003;
    this.pitch -= mouse.dy * 0.003;
    this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch));

    // Movement
    const moveDir = new THREE.Vector3();
    this.isRunning = keys["ShiftLeft"] || keys["ShiftRight"];
    const currentSpeed = this.isRunning ? this.runSpeed : this.speed;

    if (keys["KeyW"]) moveDir.z += 1;
    if (keys["KeyS"]) moveDir.z -= 1;
    if (keys["KeyA"]) moveDir.x += 1;
    if (keys["KeyD"]) moveDir.x -= 1;

    if (moveDir.length() > 0) {
      moveDir.normalize();
      moveDir.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotation);
      this.mesh.position.add(moveDir.multiplyScalar(currentSpeed * delta));
    }

    // Apply rotation to mesh
    this.mesh.rotation.y = this.rotation;

    // Clamp to city bounds
    this.mesh.position.x = Math.max(-390, Math.min(390, this.mesh.position.x));
    this.mesh.position.z = Math.max(-390, Math.min(390, this.mesh.position.z));

    // Animate legs while moving
    if (moveDir.length() > 0) {
      const t = Date.now() * 0.01;
      this.mesh.children[2].position.z = Math.sin(t) * 0.5;
      this.mesh.children[3].position.z = -Math.sin(t) * 0.5;
    }
  },

  getPosition() {
    return this.mesh ? this.mesh.position.clone() : new THREE.Vector3();
  },

  shoot() {
    const now = Date.now();
    const weapon = this.weapons[this.currentWeapon];
    if (now - this.lastShot < weapon.fireRate) return null;
    if (weapon.ammo <= 0) return null;

    this.lastShot = now;
    weapon.ammo--;

    // Muzzle flash
    const dir = new THREE.Vector3(0, 0, 1).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      this.rotation,
    );
    this.muzzleFlash.position
      .copy(this.mesh.position)
      .add(new THREE.Vector3(0, 3.5, 0))
      .add(dir.clone().multiplyScalar(2));
    this.muzzleFlash.visible = true;
    setTimeout(() => (this.muzzleFlash.visible = false), 50);

    // Raycast
    const origin = this.mesh.position.clone().add(new THREE.Vector3(0, 3.5, 0));
    const spread = weapon.spread;
    const shootDir = dir.clone();
    shootDir.x += (Math.random() - 0.5) * spread;
    shootDir.y += (Math.random() - 0.5) * spread;
    shootDir.z += (Math.random() - 0.5) * spread;
    shootDir.normalize();

    return {
      origin,
      direction: shootDir,
      damage: weapon.damage,
      range: weapon.range,
    };
  },

  reload() {
    const weapon = this.weapons[this.currentWeapon];
    const needed = weapon.maxAmmo - weapon.ammo;
    const available = Math.min(needed, weapon.reserve);
    weapon.ammo += available;
    weapon.reserve -= available;
  },

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) this.die();
  },

  die() {
    document.getElementById("death-screen").style.display = "flex";
    setTimeout(() => {
      this.health = this.maxHealth;
      this.weapons.forEach((w) => {
        w.ammo = w.maxAmmo;
        w.reserve = w.maxAmmo * 3;
      });
      this.mesh.position.set(0, 0, 50);
      document.getElementById("death-screen").style.display = "none";
    }, 3000);
  },

  enterVehicle(vehicle) {
    this.inVehicle = true;
    this.currentVehicle = vehicle;
    this.mesh.visible = false;
    document.getElementById("vehicle-info").style.display = "block";
  },

  exitVehicle() {
    if (!this.currentVehicle) return;
    const exitPos = this.currentVehicle.mesh.position.clone();
    exitPos.x += 5;
    this.mesh.position.copy(exitPos);
    this.mesh.visible = true;
    this.inVehicle = false;
    this.currentVehicle = null;
    document.getElementById("vehicle-info").style.display = "none";
  },

  switchWeapon(index) {
    if (index >= 0 && index < this.weapons.length) {
      this.currentWeapon = index;
    }
  },
};
