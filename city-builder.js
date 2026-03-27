// Troll City World - Detailed City Builder
const CityBuilder = {
    buildings: [], interactables: [], roads: [], streetLights: [], sceneRef: null,

    buildCity(scene) {
        this.sceneRef = scene;
        this.createGround(scene);
        this.createRoads(scene);
        this.createSidewalks(scene);
        this.createTrollBuildings(scene);
        this.createFillerBuildings(scene);
        this.createEnvironment(scene);
        this.createStreetFurniture(scene);
        this.createStreetLights(scene);
        this.createTrafficLights(scene);
    },

    addBox(g, geo, color, x, y, z, opts) {
        var mat = opts && opts.emissive ? new THREE.MeshBasicMaterial({color:color, transparent:opts.transparent, opacity:opts.opacity}) : new THREE.MeshLambertMaterial({color:color, transparent:opts&&opts.transparent, opacity:opts&&opts.opacity});
        var m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if(opts&&opts.rotX) m.rotation.x = opts.rotX;
        if(opts&&opts.rotY) m.rotation.y = opts.rotY;
        if(opts&&opts.castShadow) m.castShadow = true;
        g.add(m); return m;
    },

    createGround(scene) {
        var g = new THREE.PlaneGeometry(1000,1000);
        var m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({color:0x3a5f3a}));
        m.rotation.x = -Math.PI/2; m.receiveShadow = true; scene.add(m);
    },

    createRoads(scene) {
        var roadMat = new THREE.MeshLambertMaterial({color:0x2a2a2a});
        var lineMat = new THREE.MeshLambertMaterial({color:0xffdd00});
        for(var z=-300;z<=300;z+=100){
            var r=new THREE.Mesh(new THREE.BoxGeometry(1000,0.15,26),roadMat);
            r.position.set(0,0.075,z);r.receiveShadow=true;scene.add(r);
            for(var x=-490;x<490;x+=6){var l=new THREE.Mesh(new THREE.BoxGeometry(3,0.17,0.3),lineMat);l.position.set(x,0.1,z);scene.add(l);}
        }
        for(var x2=-300;x2<=300;x2+=100){
            var r2=new THREE.Mesh(new THREE.BoxGeometry(26,0.15,1000),roadMat);
            r2.position.set(x2,0.075,0);r2.receiveShadow=true;scene.add(r2);
            for(var z2=-490;z2<490;z2+=6){var l2=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.17,3),lineMat);l2.position.set(x2,0.1,z2);scene.add(l2);}
        }
    },

    createSidewalks(scene) {
        var swMat = new THREE.MeshLambertMaterial({color:0xb0b0b0});
        for(var x=-350;x<=350;x+=100){
            for(var z=-350;z<=350;z+=100){
                var sw=new THREE.Mesh(new THREE.BoxGeometry(48,0.2,48),swMat);
                sw.position.set(x,0.1,z);sw.receiveShadow=true;scene.add(sw);
            }
        }
    },

    createTrollBuildings(scene) {
        this.buildStudio(scene,200,-200);
        this.buildCoinStore(scene,200,0);
        this.buildPods(scene,200,200);
        this.buildCourt(scene,-200,-200);
        this.buildJail(scene,-200,0);
        this.buildTownHQ(scene,-200,200);
    },

    buildStudio(scene,px,pz) {
        var g=new THREE.Group();
        var w=55,h=70,d=45;
        this.addBox(g,new THREE.BoxGeometry(w,h,d),0xc0392b,0,h/2,0,{castShadow:true});
        for(var y=14;y<h;y+=14) this.addBox(g,new THREE.BoxGeometry(w+1,1.5,d+1),0x8b2020,0,y,0);
        var winLit=0x87ceeb,winDark=0x1a1a3e;
        for(var f=0;f<5;f++){
            var yB=5+f*14;
            for(var wx=-w/2+7;wx<w/2-5;wx+=10){
                this.addBox(g,new THREE.BoxGeometry(6,8,0.3),Math.random()>0.25?winLit:winDark,wx,yB,d/2+0.5);
                this.addBox(g,new THREE.BoxGeometry(6,8,0.3),Math.random()>0.25?winLit:winDark,wx,yB,-d/2-0.5);
            }
        }
        this.addBox(g,new THREE.BoxGeometry(w+4,4,d+4),0x7b1818,0,h+2,0);
        this.addBox(g,new THREE.CylinderGeometry(1,1.5,20,8),0x666666,0,h+14,0);
        this.addBox(g,new THREE.SphereGeometry(1.2,8,8),0xff0000,0,h+25,0,{emissive:true});
        for(var i=0;i<3;i++){
            this.addBox(g,new THREE.TorusGeometry(5+i*4,0.3,8,24),0xff6666,0,h+25,0,{emissive:true,transparent:true,opacity:0.3-i*0.08,rotX:Math.PI/2});
        }
        this.addBox(g,new THREE.BoxGeometry(20,1,8),0xaa1818,0,12,d/2+4);
        for(var s=0;s<5;s++) this.addBox(g,new THREE.BoxGeometry(16,0.8,2.5),0x999999,0,s*0.8+0.4,d/2+5+s*2.5);
        this.addBox(g,new THREE.RingGeometry(w*0.6,w*0.65,32),0xff0000,0,0.25,0,{emissive:true,transparent:true,opacity:0.4,rotX:-Math.PI/2});
        this.addBox(g,new THREE.CircleGeometry(18,24),0xff0000,0,0.3,d/2+18,{emissive:true,transparent:true,opacity:0.12,rotX:-Math.PI/2});
        g.position.set(px,0,pz);scene.add(g);
        this.buildings.push({mesh:g,type:"streamStudio",name:"GO LIVE",position:new THREE.Vector3(px,0,pz),interactionPoint:new THREE.Vector3(px,0,pz+d/2+18)});
        this.createSign(scene,px,pz+d/2+28,0xff0000);
    },

    buildCoinStore(scene,px,pz) {
        var g=new THREE.Group();
        var w=50,h=45,d=50;
        this.addBox(g,new THREE.BoxGeometry(w,h,d),0xf5d76e,0,h/2,0,{castShadow:true});
        for(var y=0;y<h;y+=9) this.addBox(g,new THREE.BoxGeometry(w+0.5,1.5,d+0.5),0xfaf0d7,0,y,0);
        for(var i=-3;i<=3;i++){
            this.addBox(g,new THREE.CylinderGeometry(1.2,1.4,h*0.7,12),0xd4a017,i*7,h*0.35,d/2+4,{castShadow:true});
            this.addBox(g,new THREE.BoxGeometry(3.5,2,3.5),0xd4a017,i*7,1,d/2+4);
            this.addBox(g,new THREE.BoxGeometry(3,1.5,3),0xd4a017,i*7,h*0.7+0.5,d/2+4);
        }
        this.addBox(g,new THREE.BoxGeometry(w+6,4,d+6),0xc9a227,0,h+2,0);
        this.addBox(g,new THREE.CylinderGeometry(8,8,1.5,24),0xffd700,0,h*0.6,d/2+1,{emissive:true,rotX:Math.PI/2});
        this.addBox(g,new THREE.BoxGeometry(18,18,3),0x8b6914,0,9,d/2+1.5);
        for(var s=0;s<6;s++) this.addBox(g,new THREE.BoxGeometry(30-s*2,1,2.5),0xe8c840,0,s+0.5,d/2+6+s*2.5);
        this.addBox(g,new THREE.RingGeometry(w*0.5,w*0.55,32),0xffd700,0,0.25,0,{emissive:true,transparent:true,opacity:0.3,rotX:-Math.PI/2});
        this.addBox(g,new THREE.CircleGeometry(18,24),0xffd700,0,0.3,d/2+18,{emissive:true,transparent:true,opacity:0.12,rotX:-Math.PI/2});
        g.position.set(px,0,pz);scene.add(g);
        this.buildings.push({mesh:g,type:"coinStore",name:"COINS",position:new THREE.Vector3(px,0,pz),interactionPoint:new THREE.Vector3(px,0,pz+d/2+18)});
        this.createSign(scene,px,pz+d/2+30,0xffd700);
    },

    buildPods(scene,px,pz) {
        var g=new THREE.Group();
        var w=55,h=35,d=50;
        this.addBox(g,new THREE.BoxGeometry(w,h,d),0x2980b9,0,h/2,0,{castShadow:true});
        this.addBox(g,new THREE.SphereGeometry(w*0.4,16,16),0x5dade2,0,h,0,{transparent:true,opacity:0.7});
        for(var i=-1;i<=1;i++) this.addBox(g,new THREE.CylinderGeometry(0.3,0.3,10,6),0x555555,i*8,h+5,0);
        for(var f=0;f<2;f++){
            var yB=8+f*15;
            for(var wx=-w/2+6;wx<w/2-4;wx+=8){
                this.addBox(g,new THREE.BoxGeometry(5,6,0.3),0xaaddff,wx,yB,d/2+0.5);
                this.addBox(g,new THREE.BoxGeometry(5,6,0.3),0xaaddff,wx,yB,-d/2-0.5);
            }
        }
        this.addBox(g,new THREE.RingGeometry(w*0.5,w*0.55,32),0x00bfff,0,0.25,0,{emissive:true,transparent:true,opacity:0.3,rotX:-Math.PI/2});
        this.addBox(g,new THREE.CircleGeometry(18,24),0x00bfff,0,0.3,d/2+18,{emissive:true,transparent:true,opacity:0.12,rotX:-Math.PI/2});
        g.position.set(px,0,pz);scene.add(g);
        this.buildings.push({mesh:g,type:"trollPods",name:"TROLL PODS",position:new THREE.Vector3(px,0,pz),interactionPoint:new THREE.Vector3(px,0,pz+d/2+18)});
        this.createSign(scene,px,pz+d/2+28,0x00bfff);
    },

    buildCourt(scene,px,pz) {
        var g=new THREE.Group();
        var w=60,h=55,d=50;
        this.addBox(g,new THREE.BoxGeometry(w,h,d),0x8e44ad,0,h/2,0,{castShadow:true});
        for(var i=-4;i<=4;i++){
            this.addBox(g,new THREE.CylinderGeometry(1.5,1.5,h*0.8,12),0xdddddd,i*6,h*0.4,d/2+5,{castShadow:true});
            this.addBox(g,new THREE.BoxGeometry(4,2,4),0xdddddd,i*6,1,d/2+5);
            this.addBox(g,new THREE.BoxGeometry(3.5,1.5,3.5),0xdddddd,i*6,h*0.8,d/2+5);
        }
        this.addBox(g,new THREE.ConeGeometry(w*0.5,12,4),0x7d3c98,0,h+6,0,{rotY:Math.PI/4});
        for(var s=0;s<6;s++) this.addBox(g,new THREE.BoxGeometry(w-s*2,1,3),0xcccccc,0,s+0.5,d/2+6+s*3);
        this.addBox(g,new THREE.SphereGeometry(4,12,12),0xda70d6,0,h*0.6,d/2+1,{emissive:true});
        this.addBox(g,new THREE.RingGeometry(w*0.5,w*0.55,32),0xda70d6,0,0.25,0,{emissive:true,transparent:true,opacity:0.3,rotX:-Math.PI/2});
        this.addBox(g,new THREE.CircleGeometry(18,24),0xda70d6,0,0.3,d/2+18,{emissive:true,transparent:true,opacity:0.12,rotX:-Math.PI/2});
        g.position.set(px,0,pz);scene.add(g);
        this.buildings.push({mesh:g,type:"trollCourt",name:"TROLL COURT",position:new THREE.Vector3(px,0,pz),interactionPoint:new THREE.Vector3(px,0,pz+d/2+18)});
        this.createSign(scene,px,pz+d/2+32,0xda70d6);
    },

    buildJail(scene,px,pz) {
        var g=new THREE.Group();
        var w=50,h=45,d=40;
        this.addBox(g,new THREE.BoxGeometry(w,h,d),0x2c3e50,0,h/2,0,{castShadow:true});
        for(var x=-w/2+4;x<w/2-2;x+=5) this.addBox(g,new THREE.CylinderGeometry(0.4,0.4,h*0.5,6),0x555555,x,h*0.5,d/2+1);
        this.addBox(g,new THREE.BoxGeometry(8,h+15,8),0x1a252f,-w/2-5,(h+15)/2,-d/2+5);
        this.addBox(g,new THREE.BoxGeometry(8,h+15,8),0x1a252f,w/2+5,(h+15)/2,-d/2+5);
        this.addBox(g,new THREE.ConeGeometry(6,8,4),0x111111,-w/2-5,h+19,-d/2+5);
        this.addBox(g,new THREE.ConeGeometry(6,8,4),0x111111,w/2+5,h+19,-d/2+5);
        this.addBox(g,new THREE.SphereGeometry(1.5,8,8),0xffffaa,-w/2-5,h+12,d/2,{emissive:true});
        this.addBox(g,new THREE.SphereGeometry(1.5,8,8),0xffffaa,w/2+5,h+12,d/2,{emissive:true});
        this.addBox(g,new THREE.RingGeometry(w*0.5,w*0.55,32),0x666666,0,0.25,0,{emissive:true,transparent:true,opacity:0.3,rotX:-Math.PI/2});
        this.addBox(g,new THREE.CircleGeometry(18,24),0x666666,0,0.3,d/2+18,{emissive:true,transparent:true,opacity:0.12,rotX:-Math.PI/2});
        g.position.set(px,0,pz);scene.add(g);
        this.buildings.push({mesh:g,type:"jail",name:"JAIL",position:new THREE.Vector3(px,0,pz),interactionPoint:new THREE.Vector3(px,0,pz+d/2+18)});
        this.createSign(scene,px,pz+d/2+28,0x666666);
    },

    buildTownHQ(scene,px,pz) {
        var g=new THREE.Group();
        var w=65,h=50,d=55;
        this.addBox(g,new THREE.BoxGeometry(w,h,d),0x27ae60,0,h/2,0,{castShadow:true});
        for(var y=10;y<h;y+=12) this.addBox(g,new THREE.BoxGeometry(w+1,2,d+1),0x1e8449,0,y,0);
        for(var i=-1;i<=1;i++){
            this.addBox(g,new THREE.BoxGeometry(16,18,0.5),0x333333,i*20,9,d/2+0.3);
            this.addBox(g,new THREE.BoxGeometry(14,16,1),0x444444,i*20,8,d/2+0.5);
        }
        for(var f=0;f<3;f++){
            var yB=5+f*16;
            for(var wx=-w/2+8;wx<w/2-6;wx+=10){
                this.addBox(g,new THREE.BoxGeometry(6,8,0.3),0x87ceeb,wx,yB,d/2+0.5);
                this.addBox(g,new THREE.BoxGeometry(6,8,0.3),0x87ceeb,wx,yB,-d/2-0.5);
            }
        }
        this.addBox(g,new THREE.BoxGeometry(w+4,3,d+4),0x1e8449,0,h+1.5,0);
        this.addBox(g,new THREE.CylinderGeometry(0.3,0.3,15,6),0x888888,0,h+9,0);
        this.addBox(g,new THREE.BoxGeometry(8,5,0.2),0x2ecc71,4,h+14,0,{emissive:true});
        for(var s=0;s<5;s++) this.addBox(g,new THREE.BoxGeometry(w*0.8-s*2,1,2.5),0x2ecc71,0,s+0.5,d/2+6+s*2.5);
        this.addBox(g,new THREE.RingGeometry(w*0.5,w*0.55,32),0x00ff7f,0,0.25,0,{emissive:true,transparent:true,opacity:0.3,rotX:-Math.PI/2});
        this.addBox(g,new THREE.CircleGeometry(18,24),0x00ff7f,0,0.3,d/2+18,{emissive:true,transparent:true,opacity:0.12,rotX:-Math.PI/2});
        g.position.set(px,0,pz);scene.add(g);
        this.buildings.push({mesh:g,type:"trollTown",name:"TROLL TOWN",position:new THREE.Vector3(px,0,pz),interactionPoint:new THREE.Vector3(px,0,pz+d/2+18)});
        this.createSign(scene,px,pz+d/2+30,0x00ff7f);
    },

    createSign(scene,x,z,color) {
        var pole=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.3,8,6),new THREE.MeshLambertMaterial({color:0x555555}));
        pole.position.set(x,4,z);scene.add(pole);
        var sign=new THREE.Mesh(new THREE.BoxGeometry(14,5,0.5),new THREE.MeshBasicMaterial({color:color}));
        sign.position.set(x,9.5,z);scene.add(sign);
    },

    createFillerBuildings(scene) {
        var configs=[
            {x:-100,z:-200,w:25,h:35,d:25,c:0x7f8c8d},{x:0,z:-200,w:30,h:50,d:20,c:0x95a5a6},
            {x:100,z:-200,w:20,h:25,d:30,c:0xbdc3c7},{x:-100,z:200,w:25,h:30,d:25,c:0xecf0f1},
            {x:0,z:200,w:35,h:45,d:25,c:0xbdc3c7},{x:100,z:200,w:20,h:35,d:30,c:0x95a5a6},
            {x:-100,z:-100,w:20,h:40,d:20,c:0x7f8c8d},{x:0,z:-100,w:25,h:30,d:25,c:0xbdc3c7},
            {x:100,z:-100,w:30,h:55,d:20,c:0x95a5a6},{x:-100,z:100,w:20,h:25,d:30,c:0xecf0f1},
            {x:0,z:100,w:30,h:40,d:25,c:0x7f8c8d},{x:100,z:100,w:25,h:35,d:20,c:0xbdc3c7},
            {x:-300,z:-100,w:30,h:60,d:25,c:0x606060},{x:-300,z:100,w:25,h:45,d:30,c:0x505050},
            {x:300,z:-100,w:25,h:50,d:25,c:0x707070},{x:300,z:100,w:30,h:40,d:30,c:0x606060}
        ];
        configs.forEach(function(f){
            // Skip filler buildings at intersections inside the main area (to leave room for traffic lights)
            // Main area: x from -200 to 200, z from -200 to 200
            // Main building corners: (-200,-200), (-200,200), (200,-200), (200,200) - we don't have these in configs anyway
            if (f.x % 100 === 0 && f.z % 100 === 0 &&
                f.x >= -200 && f.x <= 200 &&
                f.z >= -200 && f.z <= 200 &&
                !((f.x === -200 || f.x === 200) && (f.z === -200 || f.z === 200))) {
                return; // skip this filler building
            }
            var g2=new THREE.Group();
            var body=new THREE.Mesh(new THREE.BoxGeometry(f.w,f.h,f.d),new THREE.MeshLambertMaterial({color:f.c}));
            body.position.set(0,f.h/2,0);body.castShadow=true;g2.add(body);
            var roof=new THREE.Mesh(new THREE.BoxGeometry(f.w+1,2,f.d+1),new THREE.MeshLambertMaterial({color:f.c*0.7|0}));
            roof.position.set(0,f.h+1,0);g2.add(roof);
            for(var wy=4;wy<f.h-3;wy+=6){
                for(var wx=-f.w/2+4;wx<f.w/2-2;wx+=7){
                    if(Math.random()>0.4){
                        var win=new THREE.Mesh(new THREE.BoxGeometry(3,3,0.3),new THREE.MeshLambertMaterial({color:0x87ceeb,emissive:0x87ceeb,emissiveIntensity:0.2}));
                        win.position.set(wx,wy,f.d/2+0.2);g2.add(win);
                    }
                }
            }
            g2.position.set(f.x,0,f.z);scene.add(g2);
        });
    },


    createEnvironment(scene) {
        var trunkMat=new THREE.MeshLambertMaterial({color:0x5d4037});
        var leafMat=new THREE.MeshLambertMaterial({color:0x2e7d32});
        for(var i=0;i<60;i++){
            var tx=(Math.random()-0.5)*700,tz=(Math.random()-0.5)*700;
            if(Math.abs(tx%100)<20&&Math.abs(tz%100)<20) continue;
            var trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.8,5,6),trunkMat);
            trunk.position.set(tx,2.5,tz);trunk.castShadow=true;scene.add(trunk);
            var leaves=new THREE.Mesh(new THREE.SphereGeometry(3+Math.random()*2,8,8),leafMat);
            leaves.position.set(tx,6+Math.random(),tz);leaves.castShadow=true;scene.add(leaves);
        }
    },

    createStreetFurniture(scene) {
        var lampMat=new THREE.MeshLambertMaterial({color:0x444444});
        for(var x=-300;x<=300;x+=100){
            for(var z=-300;z<=300;z+=100){
                var offsets=[[15,15],[-15,15],[15,-15],[-15,-15]];
                for(var oi=0;oi<offsets.length;oi++){
                    var ox2=offsets[oi][0],oz2=offsets[oi][1];
                    var pole=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,6,6),lampMat);
                    pole.position.set(x+ox2,3,z+oz2);scene.add(pole);
                    var lamp=new THREE.Mesh(new THREE.SphereGeometry(0.8,8,8),new THREE.MeshBasicMaterial({color:0xffffaa}));
                    lamp.position.set(x+ox2,6.5,z+oz2);scene.add(lamp);
                }
            }
        }
    },

    createStreetLights(scene) {
        for(var x=-300;x<=300;x+=100){
            for(var z=-300;z<=300;z+=100){
                var light=new THREE.PointLight(0xffffaa,0.5,30);
                light.position.set(x+15,7,z+15);scene.add(light);
                this.streetLights.push(light);
                var light2=new THREE.PointLight(0xffffaa,0.5,30);
                light2.position.set(x-15,7,z-15);scene.add(light2);
                this.streetLights.push(light2);
            }
        }
    },

    createTrafficLights(scene) {
        var poleMat=new THREE.MeshLambertMaterial({color:0x333333});
        for(var x=-200;x<=200;x+=100){
            for(var z=-200;z<=200;z+=100){
                var corners=[[14,14],[-14,14],[14,-14],[-14,-14]];
                for(var ci=0;ci<corners.length;ci++){
                    var cx=corners[ci][0],cz=corners[ci][1];
                    var pole=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.15,5,6),poleMat);
                    pole.position.set(x+cx,2.5,z+cz);scene.add(pole);
                    var box=new THREE.Mesh(new THREE.BoxGeometry(1,3,1),poleMat);
                    box.position.set(x+cx,5.5,z+cz);scene.add(box);
                    var colors=[0xff0000,0xffff00,0x00ff00];
                    for(var li=0;li<3;li++){
                        var lt=new THREE.Mesh(new THREE.SphereGeometry(0.3,8,8),new THREE.MeshBasicMaterial({color:li===2?colors[li]:0x333333}));
                        lt.position.set(x+cx,6.5-li*0.9,z+cz+0.5);scene.add(lt);
                    }
                }
            }
        }
    },

    getNearbyBuilding(position) {
        for(var i=0;i<this.buildings.length;i++){
            var dist=position.distanceTo(this.buildings[i].interactionPoint);
            if(dist<18) return this.buildings[i];
        }
        return null;
    }
};