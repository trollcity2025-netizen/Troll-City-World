// Troll City World - Vehicle System
const VehicleSystem = {
  vehicles: [],
  availableVehicles: [
    {
      id: "sedan",
      name: "Troll Sedan",
      color: 0xe74c3c,
      speed: 25,
      price: 500,
      handling: 0.8,
    },
    {
      id: "suv",
      name: "Troll SUV",
      color: 0x2ecc71,
      speed: 20,
      price: 800,
      handling: 0.6,
    },
    {
      id: "sports",
      name: "Troll GT",
      color: 0xf1c40f,
      speed: 40,
      price: 2000,
      handling: 0.9,
    },
    {
      id: "truck",
      name: "Troll Hauler",
      color: 0x3498db,
      speed: 15,
      price: 1200,
      handling: 0.4,
    },
    {
      id: "muscle",
      name: "Troll Charger",
      color: 0x9b59b6,
      speed: 35,
      price: 1500,
      handling: 0.7,
    },
    {
      id: "super",
      name: "Troll Hyper",
      color: 0xe67e22,
      speed: 55,
      price: 5000,
      handling: 1.0,
    },
  ],

  spawnVehicles(scene) {
    const spawnPoints = [
      { x: 30, z: 50 },
      { x: -30, z: 50 },
      { x: 30, z: -50 },
      { x: -30, z: -50 },
      { x: 130, z: 50 },
      { x: -130, z: 50 },
      { x: 130, z: -50 },
      { x: -130, z: -50 },
      { x: 30, z: 150 },
      { x: -30, z: 150 },
      { x: 30, z: -150 },
      { x: -30, z: -150 },
      { x: 50, z: 0 },
      { x: -50, z: 0 },
      { x: 0, z: 50 },
      { x: 0, z: -50 },
      { x: 150, z: 0 },
      { x: -150, z: 0 },
      { x: 250, z: 50 },
      { x: -250, z: 50 },
      { x: 250, z: -50 },
      { x: -250, z: -50 },
    ];

    spawnPoints.forEach((sp, i) => {
      const vConfig = this.availableVehicles[i % this.availableVehicles.length];
      const vehicle = this.createVehicle(
        scene,
        vConfig,
        sp.x,
        sp.z,
        Math.random() * Math.PI * 2,
      );
      this.vehicles.push(vehicle);
    });
  },

  createVehicle(scene, config, x, z, rotation) {
    const group = new THREE.Group();

    // Body
    const bodyMat = new THREE.MeshLambertMaterial({ color: config.color });
    const body = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 5.5), bodyMat);
    body.position.y = 1;
    body.castShadow = true;
    group.add(body);

    // Cabin
    const cabinMat = new THREE.MeshLambertMaterial({
      color: 0x87ceeb,
      transparent: true,
      opacity: 0.6,
    });
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.2, 3), cabinMat);
    cabin.position.y = 2.1;
    cabin.position.z = -0.3;
    group.add(cabin);

    // Wheels
    const wheelMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
    const wheelPositions = [
      [-1.6, 0.4, 1.8],
      [1.6, 0.4, 1.8],
      [-1.6, 0.4, -1.8],
      [1.6, 0.4, -1.8],
    ];
    wheelPositions.forEach(([wx, wy, wz]) => {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 0.4, 12),
        wheelMat,
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, wy, wz);
      group.add(wheel);
    });

    // Headlights
    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xffffaa });
    [-1, 1].forEach((side) => {
      const hl = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 6, 6),
        headlightMat,
      );
      hl.position.set(side * 1, 1, 2.8);
      group.add(hl);
    });

    // Taillights
    const taillightMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    [-1, 1].forEach((side) => {
      const tl = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 6, 6),
        taillightMat,
      );
      tl.position.set(side * 1, 1, -2.8);
      group.add(tl);
    });

    group.position.set(x, 0, z);
    group.rotation.y = rotation;
    scene.add(group);

    return {
      mesh: group,
      config: config,
      speed: 0,
      maxSpeed: config.speed,
      handling: config.handling,
      occupied: false,
      driver: null,
      health: 100,
      engineForce: 0,
      turnSpeed: 0,
    };
  },

  update(delta, keys) {
    this.vehicles.forEach((vehicle) => {
      if (!vehicle.occupied || !vehicle.driver) return;

      // Acceleration
      if (keys["KeyW"] || keys["ArrowUp"]) {
        vehicle.engineForce = Math.min(
          vehicle.engineForce + vehicle.maxSpeed * delta * 2,
          vehicle.maxSpeed,
        );
      } else if (keys["KeyS"] || keys["ArrowDown"]) {
        vehicle.engineForce = Math.max(
          vehicle.engineForce - vehicle.maxSpeed * delta * 3,
          -vehicle.maxSpeed * 0.3,
        );
      } else {
        vehicle.engineForce *= 0.98;
      }

      // Steering
      const steerSpeed = 2 * vehicle.handling;
      if (keys["KeyA"] || keys["ArrowLeft"]) {
        vehicle.turnSpeed = steerSpeed;
      } else if (keys["KeyD"] || keys["ArrowRight"]) {
        vehicle.turnSpeed = -steerSpeed;
      } else {
        vehicle.turnSpeed *= 0.9;
      }

      // Only steer when moving
      if (Math.abs(vehicle.engineForce) > 1) {
        vehicle.mesh.rotation.y +=
          vehicle.turnSpeed * delta * Math.sign(vehicle.engineForce);
      }

      // Apply movement
      const dir = new THREE.Vector3(0, 0, 1).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        vehicle.mesh.rotation.y,
      );
      vehicle.mesh.position.add(
        dir.multiplyScalar(vehicle.engineForce * delta),
      );

      // Gravity
      vehicle.mesh.position.y = 0;

      // Bounds
      vehicle.mesh.position.x = Math.max(
        -390,
        Math.min(390, vehicle.mesh.position.x),
      );
      vehicle.mesh.position.z = Math.max(
        -390,
        Math.min(390, vehicle.mesh.position.z),
      );

      vehicle.speed = Math.abs(vehicle.engineForce);

      // Update speed display
      document.getElementById("speed-display").textContent = Math.floor(
        vehicle.speed * 3,
      );
    });
  },

  getNearbyVehicle(position) {
    for (const vehicle of this.vehicles) {
      if (vehicle.occupied) continue;
      const dist = position.distanceTo(vehicle.mesh.position);
      if (dist < 8) return vehicle;
    }
    return null;
  },

  getPlayerVehicle() {
    return this.vehicles.find((v) => v.occupied && v.driver === "player");
  },
};
