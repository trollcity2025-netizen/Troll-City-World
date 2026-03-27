// Troll City World - NPC System
const NPCSystem = {
  npcs: [],
  police: [],
  maxNPCs: 40,
  maxPolice: 10,

  init(scene) {
    this.scene = scene;
    this.spawnNPCs();
  },

  spawnNPCs() {
    for (let i = 0; i < this.maxNPCs; i++) {
      this.spawnNPC();
    }
  },

  spawnNPC() {
    const group = new THREE.Group();
    const colors = [
      0xe74c3c, 0x3498db, 0x2ecc71, 0xf39c12, 0x9b59b6, 0x1abc9c, 0xe67e22,
    ];
    const skinTones = [0xf5cba7, 0xd4a574, 0x8d5524, 0xc68642, 0xffe0bd];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const skin = skinTones[Math.floor(Math.random() * skinTones.length)];

    // Body
    const bodyMat = new THREE.MeshLambertMaterial({ color });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2, 0.8), bodyMat);
    body.position.y = 2;
    group.add(body);

    // Head
    const headMat = new THREE.MeshLambertMaterial({ color: skin });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), headMat);
    head.position.y = 3.5;
    group.add(head);

    // Legs
    const legMat = new THREE.MeshLambertMaterial({ color: 0x2c3e50 });
    [-0.3, 0.3].forEach((x) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.2, 0.4), legMat);
      leg.position.set(x, 0.6, 0);
      group.add(leg);
    });

    // Random position on sidewalk
    let x, z;
    do {
      x = (Math.random() - 0.5) * 700;
      z = (Math.random() - 0.5) * 700;
    } while (Math.abs(x % 100) < 15 || Math.abs(z % 100) < 15);

    group.position.set(x, 0, z);
    this.scene.add(group);

    const npc = {
      mesh: group,
      type: "civilian",
      speed: 2 + Math.random() * 2,
      direction: Math.random() * Math.PI * 2,
      state: "walking",
      changeTimer: Math.random() * 5,
      health: 30,
      dead: false,
      panic: false,
      panicTimer: 0,
    };

    this.npcs.push(npc);
  },

  spawnPolice(x, z) {
    const group = new THREE.Group();

    // Body (blue uniform)
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x1a237e });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, 0.9), bodyMat);
    body.position.y = 2.1;
    group.add(body);

    // Head
    const headMat = new THREE.MeshLambertMaterial({ color: 0xf5cba7 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), headMat);
    head.position.y = 3.7;
    group.add(head);

    // Hat
    const hatMat = new THREE.MeshLambertMaterial({ color: 0x0d47a1 });
    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.6, 0.3, 8),
      hatMat,
    );
    hat.position.y = 4.3;
    group.add(hat);

    // Legs
    const legMat = new THREE.MeshLambertMaterial({ color: 0x1a237e });
    [-0.35, 0.35].forEach((lx) => {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 1.3, 0.45),
        legMat,
      );
      leg.position.set(lx, 0.65, 0);
      group.add(leg);
    });

    group.position.set(x, 0, z);
    this.scene.add(group);

    const police = {
      mesh: group,
      type: "police",
      speed: 6,
      target: null,
      state: "patrol",
      health: 80,
      dead: false,
      lastShot: 0,
      patrolAngle: Math.random() * Math.PI * 2,
      patrolTimer: 0,
      weapon: { damage: 8, fireRate: 800, range: 80 },
    };

    this.police.push(police);
  },

  update(delta, playerPos, wantedLevel) {
    // Update civilians
    this.npcs.forEach((npc) => {
      if (npc.dead) return;

      if (npc.panic) {
        npc.panicTimer -= delta;
        if (npc.panicTimer <= 0) {
          npc.panic = false;
          npc.state = "walking";
        }
        // Run away from player
        const away = new THREE.Vector3()
          .subVectors(npc.mesh.position, playerPos)
          .normalize();
        npc.mesh.position.add(away.multiplyScalar(npc.speed * 2 * delta));
        npc.mesh.lookAt(npc.mesh.position.clone().add(away));
      } else {
        npc.changeTimer -= delta;
        if (npc.changeTimer <= 0) {
          npc.direction = Math.random() * Math.PI * 2;
          npc.changeTimer = 2 + Math.random() * 5;
          npc.state = Math.random() > 0.3 ? "walking" : "idle";
        }

        if (npc.state === "walking") {
          const moveDir = new THREE.Vector3(
            Math.sin(npc.direction),
            0,
            Math.cos(npc.direction),
          );
          npc.mesh.position.add(moveDir.multiplyScalar(npc.speed * delta));
          npc.mesh.rotation.y = npc.direction;

          // Keep on sidewalks
          npc.mesh.position.x = Math.max(
            -380,
            Math.min(380, npc.mesh.position.x),
          );
          npc.mesh.position.z = Math.max(
            -380,
            Math.min(380, npc.mesh.position.z),
          );

          // Animate legs
          const t = Date.now() * 0.008;
          npc.mesh.children[2].position.z = Math.sin(t) * 0.3;
          npc.mesh.children[3].position.z = -Math.sin(t) * 0.3;
        }
      }

      // React to gunfire nearby
      if (wantedLevel > 0) {
        const dist = npc.mesh.position.distanceTo(playerPos);
        if (dist < 30 && !npc.panic) {
          npc.panic = true;
          npc.panicTimer = 10;
        }
      }
    });

    // Update police
    if (wantedLevel > 0) {
      // Spawn police if needed
      const neededPolice = Math.min(wantedLevel * 2, this.maxPolice);
      while (this.police.length < neededPolice) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 60 + Math.random() * 40;
        this.spawnPolice(
          playerPos.x + Math.cos(angle) * dist,
          playerPos.z + Math.sin(angle) * dist,
        );
      }
    }

    this.police.forEach((police) => {
      if (police.dead) return;

      if (wantedLevel > 0) {
        // Chase player
        const toPlayer = new THREE.Vector3().subVectors(
          playerPos,
          police.mesh.position,
        );
        const dist = toPlayer.length();
        toPlayer.normalize();
        police.mesh.lookAt(playerPos);
        police.mesh.rotation.x = 0;

        if (dist > 15) {
          police.mesh.position.add(
            toPlayer.multiplyScalar(police.speed * delta),
          );
        }

        // Shoot at player
        const now = Date.now();
        if (
          dist < police.weapon.range &&
          now - police.lastShot > police.weapon.fireRate
        ) {
          police.lastShot = now;
          if (Math.random() < 0.3) {
            PlayerController.takeDamage(police.weapon.damage);
          }
        }
      } else {
        // Patrol
        police.patrolTimer -= delta;
        if (police.patrolTimer <= 0) {
          police.patrolAngle = Math.random() * Math.PI * 2;
          police.patrolTimer = 3 + Math.random() * 5;
        }
        const moveDir = new THREE.Vector3(
          Math.sin(police.patrolAngle),
          0,
          Math.cos(police.patrolAngle),
        );
        police.mesh.position.add(moveDir.multiplyScalar(3 * delta));
        police.mesh.rotation.y = police.patrolAngle;
      }

      police.mesh.position.y = 0;
    });

    // Remove distant police when wanted is 0
    if (wantedLevel === 0) {
      this.police = this.police.filter((p) => {
        if (p.mesh.position.distanceTo(playerPos) > 150) {
          this.scene.remove(p.mesh);
          return false;
        }
        return true;
      });
    }
  },

  checkHit(origin, direction, range) {
    const raycaster = new THREE.Raycaster(origin, direction, 0, range);

    // Check NPCs
    for (const npc of this.npcs) {
      if (npc.dead) continue;
      const intersects = raycaster.intersectObject(npc.mesh, true);
      if (intersects.length > 0) {
        npc.health -= 25;
        if (npc.health <= 0) {
          npc.dead = true;
          npc.mesh.rotation.x = Math.PI / 2;
          npc.mesh.position.y = 0.5;
          return { hit: true, killed: true, type: "civilian" };
        }
        return { hit: true, killed: false, type: "civilian" };
      }
    }

    // Check police
    for (const police of this.police) {
      if (police.dead) continue;
      const intersects = raycaster.intersectObject(police.mesh, true);
      if (intersects.length > 0) {
        police.health -= 20;
        if (police.health <= 0) {
          police.dead = true;
          police.mesh.rotation.x = Math.PI / 2;
          police.mesh.position.y = 0.5;
          return { hit: true, killed: true, type: "police" };
        }
        return { hit: true, killed: false, type: "police" };
      }
    }

    return { hit: false };
  },

  triggerPanic(playerPos, radius) {
    this.npcs.forEach((npc) => {
      if (npc.dead) return;
      const dist = npc.mesh.position.distanceTo(playerPos);
      if (dist < radius) {
        npc.panic = true;
        npc.panicTimer = 15;
      }
    });
  },
};
