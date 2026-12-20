import{S as e,_ as t,a as n,b as r,c as i,d as a,f as o,g as s,h as c,i as l,l as u,m as d,n as f,o as p,p as m,r as h,s as g,t as _,u as v,v as y,x as b,y as x}from"./three-BEzTub3J.js";var S=class{container;profile;sim;renderer=null;scene;camera;loader=new _;sakuraGeo=null;sakuraMat=null;fireflyMat=null;lanterns=[];moonMesh=null;scrollProgress=0;scrollVelocity=0;pointerX=0;pointerY=0;rafId=0;lastTime=performance.now();lastRenderedAt=0;frameIntervalMs;elapsed=0;disposed=!1;running=!1;decorationsPromise=null;decorationsReadyMs=null;loadedModelCount=0;frameCount=0;totalRenderedFrames=0;fpsAccum=0;currentFps=60;constructor(e,t,r){this.container=e,this.profile=t,this.sim=r,this.frameIntervalMs=1e3/t.targetFps,this.scene=new x,this.scene.background=new n(`#090818`),this.scene.fog=new i(`#0d0b22`,.028);let a=e.clientWidth||window.innerWidth,o=e.clientHeight||window.innerHeight;this.camera=new m(52,a/o,.1,140),this.camera.position.set(0,2.3,12)}async init(e){if(!this.profile.webglSupported)return!1;try{this.renderer=new f({antialias:this.profile.tier===`HIGH`&&!this.profile.isMobile,powerPreference:`high-performance`,alpha:!1}),this.renderer.setPixelRatio(this.profile.pixelRatio),this.renderer.setSize(this.container.clientWidth||window.innerWidth,this.container.clientHeight||window.innerHeight),this.renderer.outputColorSpace=y,this.renderer.toneMapping=4,this.renderer.toneMappingExposure=1.15,this.profile.shadows&&(this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=2),this.container.appendChild(this.renderer.domElement)}catch(e){return console.warn(`WebGL renderer init failed, falling back to 2D:`,e),!1}try{this.setupLightingAndSky(),e?.(20),await this.setupParticles(),e?.(45),await this.loadCoreModels(e),e?.(100)}catch(e){return console.warn(`Festival scene assets unavailable, falling back to 2D:`,e),this.dispose(),!1}return window.addEventListener(`resize`,this.onResize),window.addEventListener(`pointermove`,this.onPointerMove,{passive:!0}),document.addEventListener(`visibilitychange`,this.onVisibilityChange),this.startAnimation(),!0}setupLightingAndSky(){let e=new u(`#a99bff`,`#1a1026`,.9);this.scene.add(e);let n=new p(`#ffd8e8`,1.45);n.position.set(8,18,-14),this.profile.shadows&&(n.castShadow=!0,n.shadow.mapSize.set(1024,1024)),this.scene.add(n);let r=new c(`#ff9e5e`,2.4,24,1.4);r.position.set(0,2.8,2),this.scene.add(r);let i=new c(`#ff6fae`,1.8,28,1.5);i.position.set(-4,5,-6),this.scene.add(i);let f=new d(90,90),m=new o({color:`#110e24`,roughness:.42,metalness:.25}),g=new v(f,m);g.rotation.x=-Math.PI/2,g.position.y=0,g.receiveShadow=this.profile.shadows,this.scene.add(g);let _=new b(3.4,32,32),y=new a({color:`#fff3de`});this.moonMesh=new v(_,y),this.moonMesh.position.set(7.5,13.5,-42),this.scene.add(this.moonMesh);let x=this.profile.tier===`HIGH`?650:280,S=new Float32Array(x*3);for(let e=0;e<x;e++)S[e*3]=(Math.random()-.5)*90,S[e*3+1]=6+Math.random()*34,S[e*3+2]=-15-Math.random()*45;let C=new l;C.setAttribute(`position`,new h(S,3));let w=new t({color:`#ffe9f6`,size:.16,transparent:!0,opacity:.85,blending:2,depthWrite:!1});this.scene.add(new s(C,w))}async setupParticles(){let t=new e,[n,i]=await Promise.all([t.loadAsync(`/siri-birthday/assets/textures/sakura_petals/sakura_petals_atlas.png`),t.loadAsync(`/siri-birthday/assets/textures/magical_particles/magical_firefly_atlas.png`)]);n.colorSpace=y,i.colorSpace=y;let a=this.profile.sakuraCount;this.sim.init(a,16,11,18,20261220);let o=new h(this.sim.getPositions(),3);o.setUsage(g);let c=new h(this.sim.getRotations(),3);c.setUsage(g);let u=new h(this.sim.getScales(),1),d=new Float32Array(a);for(let e=0;e<a;e++)d[e]=e%12;this.sakuraGeo=new l,this.sakuraGeo.setAttribute(`position`,o),this.sakuraGeo.setAttribute(`aRot`,c),this.sakuraGeo.setAttribute(`aScale`,u),this.sakuraGeo.setAttribute(`aCell`,new h(d,1)),this.sakuraMat=new r({transparent:!0,depthWrite:!1,uniforms:{uMap:{value:n},uPixelRatio:{value:this.profile.pixelRatio}},vertexShader:`
        attribute vec3 aRot;
        attribute float aScale;
        attribute float aCell;
        varying float vAngle;
        varying float vCell;
        varying float vAlpha;
        uniform float uPixelRatio;
        void main() {
          vAngle = aRot.z;
          vCell = aCell;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mv.z);
          vAlpha = smoothstep(32.0, 8.0, dist);
          gl_PointSize = (220.0 * aScale * uPixelRatio) / dist;
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform sampler2D uMap;
        varying float vAngle;
        varying float vCell;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float c = cos(vAngle);
          float s = sin(vAngle);
          vec2 ruv = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c) + 0.5;
          if (ruv.x < 0.0 || ruv.x > 1.0 || ruv.y < 0.0 || ruv.y > 1.0) discard;

          float col = mod(vCell, 4.0);
          float row = floor(vCell / 4.0);
          vec2 atlasUv = vec2((col + ruv.x) / 4.0, 1.0 - (row + 1.0 - ruv.y) / 3.0);
          vec4 tex = texture2D(uMap, atlasUv);
          if (tex.a < 0.08) discard;
          gl_FragColor = vec4(tex.rgb, tex.a * vAlpha * 0.92);
        }
      `});let f=new s(this.sakuraGeo,this.sakuraMat);f.frustumCulled=!1,this.scene.add(f);let p=this.profile.fireflyCount,m=new Float32Array(p*3),_=new Float32Array(p),v=new Float32Array(p);for(let e=0;e<p;e++)m[e*3]=(Math.random()-.5)*24,m[e*3+1]=.4+Math.random()*6.5,m[e*3+2]=(Math.random()-.5)*28-4,_[e]=Math.random()*Math.PI*2,v[e]=e%12;let b=new l;b.setAttribute(`position`,new h(m,3)),b.setAttribute(`aPhase`,new h(_,1)),b.setAttribute(`aCell`,new h(v,1)),this.fireflyMat=new r({transparent:!0,depthWrite:!1,blending:2,uniforms:{uMap:{value:i},uTime:{value:0},uPixelRatio:{value:this.profile.pixelRatio}},vertexShader:`
        attribute float aPhase;
        attribute float aCell;
        varying float vPulse;
        varying float vCell;
        uniform float uTime;
        uniform float uPixelRatio;
        void main() {
          vCell = aCell;
          vPulse = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 2.2 + aPhase));
          vec3 p = position;
          p.x += sin(uTime * 0.7 + aPhase) * 0.45;
          p.y += cos(uTime * 0.9 + aPhase * 1.3) * 0.35;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = max(1.0, -mv.z);
          gl_PointSize = (180.0 * vPulse * uPixelRatio) / dist;
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform sampler2D uMap;
        varying float vPulse;
        varying float vCell;
        void main() {
          float col = mod(vCell, 4.0);
          float row = floor(vCell / 4.0);
          vec2 uv = gl_PointCoord;
          vec2 atlasUv = vec2((col + uv.x) / 4.0, 1.0 - (row + 1.0 - uv.y) / 3.0);
          vec4 tex = texture2D(uMap, atlasUv);
          gl_FragColor = vec4(tex.rgb * vPulse, 1.0);
        }
      `});let x=new s(b,this.fireflyMat);x.frustumCulled=!1,this.scene.add(x)}async loadModel(e){try{let t=await this.loader.loadAsync(e);return this.loadedModelCount++,t.scene}catch(t){return console.warn(`Failed to load model ${e}:`,t),null}}getLoadedModelCount(){return this.loadedModelCount}getParticleDiagnostics(){return{sakuraCount:this.sakuraGeo?.getAttribute(`position`).count??0,firefliesActive:this.fireflyMat!==null}}getRenderState(){return{running:this.running,renderedFrames:this.totalRenderedFrames}}async loadCoreModels(e){let[t,n]=await Promise.all([this.loadModel(`/siri-birthday/assets/models/torii_gate/torii_gate.glb`),this.loadModel(`/siri-birthday/assets/models/sakura_tree/sakura_tree.glb`)]);e?.(85),t&&(t.position.set(0,0,-4),t.scale.setScalar(1.05),this.scene.add(t)),n&&[[-6.2,0,-2,.95],[6.2,0,-3.5,1],[-7.5,0,-14,1.15],[7.5,0,-15,1.1]].slice(0,this.profile.treeCount).forEach(([e,t,r,i],a)=>{let o=a===0?n:n.clone();o.position.set(e,t,r),o.rotation.y=a*1.4,o.scale.setScalar(i),this.scene.add(o)})}async loadDecorations(){let[e,t,n]=await Promise.all([this.loadModel(`/siri-birthday/assets/models/stone_lantern/japanese_stone_lantern.glb`),this.loadModel(`/siri-birthday/assets/models/lanterns/japanese_hanging_lantern.glb`),this.loadModel(`/siri-birthday/assets/models/wisteria/wisteria_cluster.glb`)]);if(e&&[[-2.8,0,2.5],[2.8,0,2.5],[-3.2,0,-8.5],[3.2,0,-8.5]].forEach(([t,n,r],i)=>{let a=i===0?e:e.clone();a.position.set(t,n,r),this.scene.add(a)}),t)for(let e=0;e<this.profile.lanternCount;e++){let n=e===0?t:t.clone(),r=e%2==0?-1:1;n.position.set(r*(2.6+e%3*1.1),3.6+e%2*.7,1.5-e*2.1),n.scale.setScalar(.95),this.scene.add(n),this.lanterns.push(n)}if(n)for(let e=0;e<this.profile.wisteriaCount;e++){let t=e===0?n:n.clone(),r=e%2==0?-1:1;t.position.set(r*(2.2+e%2*1.8),5.6,-2.5-e*2.4),t.rotation.y=e*.9,this.scene.add(t)}}setScroll(e,t){this.scrollProgress=Math.max(0,Math.min(1,e)),this.scrollVelocity=t,this.scrollProgress>.08&&this.ensureDecorationsLoaded()}ensureDecorationsLoaded(){if(!this.decorationsPromise){let e=performance.now();this.decorationsPromise=this.loadDecorations().catch(e=>{console.warn(`Festival decorations unavailable:`,e)}).finally(()=>{this.decorationsReadyMs=Math.round(performance.now()-e)})}return this.decorationsPromise}getDecorationsReadyMs(){return this.decorationsReadyMs}triggerSakuraBurst(){this.sim.triggerBurst(0,2.2,2,7.5,Math.min(220,this.sim.count))}onPointerMove=e=>{this.pointerX=(e.clientX/window.innerWidth-.5)*2,this.pointerY=(e.clientY/window.innerHeight-.5)*2};onResize=()=>{if(!this.renderer)return;let e=this.container.clientWidth||window.innerWidth,t=this.container.clientHeight||window.innerHeight;this.camera.aspect=e/t,this.camera.updateProjectionMatrix(),this.renderer.setSize(e,t)};startAnimation(){this.disposed||this.running||document.hidden||(this.running=!0,this.lastTime=performance.now(),this.lastRenderedAt=0,this.rafId=requestAnimationFrame(this.animate))}stopAnimation(){this.running=!1,this.rafId&&cancelAnimationFrame(this.rafId),this.rafId=0}onVisibilityChange=()=>{document.hidden?this.stopAnimation():this.startAnimation()};animate=()=>{if(this.disposed||!this.running||document.hidden){this.stopAnimation();return}this.rafId=requestAnimationFrame(this.animate);let e=performance.now();if(e-this.lastRenderedAt<this.frameIntervalMs)return;let t=(e-this.lastTime)/1e3;this.lastTime=e,this.lastRenderedAt=e,this.elapsed+=t,this.frameCount++,this.fpsAccum+=t,this.fpsAccum>=.5&&(this.currentFps=Math.round(this.frameCount/this.fpsAccum),this.frameCount=0,this.fpsAccum=0);let n=Math.sin(this.elapsed*.35)*.45+this.pointerX*.3,r=Math.cos(this.elapsed*.25)*.3;this.sim.update(t,this.elapsed,n,r,this.scrollVelocity),this.scrollVelocity*=.9,this.sakuraGeo&&(this.sakuraGeo.attributes.position.needsUpdate=!0,this.sakuraGeo.attributes.aRot.needsUpdate=!0),this.fireflyMat&&(this.fireflyMat.uniforms.uTime.value=this.elapsed);for(let e=0;e<this.lanterns.length;e++)this.lanterns[e].rotation.z=Math.sin(this.elapsed*1.3+e)*.05;let i=11.5-this.scrollProgress*19.5,a=2.2+Math.sin(this.scrollProgress*Math.PI)*1.4,o=Math.sin(this.scrollProgress*Math.PI*2)*1.1+this.pointerX*.45,s=2.3-this.pointerY*.25+this.scrollProgress*1.2;this.camera.position.x+=(o-this.camera.position.x)*.06,this.camera.position.y+=(a-this.camera.position.y)*.06,this.camera.position.z+=(i-this.camera.position.z)*.06,this.camera.lookAt(0,s,i-10),this.renderer?.render(this.scene,this.camera),this.totalRenderedFrames++};dispose(){this.disposed=!0,this.stopAnimation(),window.removeEventListener(`resize`,this.onResize),window.removeEventListener(`pointermove`,this.onPointerMove),document.removeEventListener(`visibilitychange`,this.onVisibilityChange),this.sim.dispose(),this.scene.traverse(e=>{e.geometry&&e.geometry.dispose();let t=e.material;Array.isArray(t)?t.forEach(e=>e.dispose()):t&&t.dispose()}),this.renderer?.dispose(),this.renderer?.domElement.remove()}};export{S as FestivalScene};