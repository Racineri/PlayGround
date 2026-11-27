import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// HALFCOURT: original, real-time 3D basketball game. Geometry, court, athletes,
// animation, shadows, ball and hoop are 3D meshes (not a projected 2D scene).
const $=s=>document.querySelector(s), clamp=THREE.MathUtils.clamp, lerp=THREE.MathUtils.lerp;
const canvas=$('#game'), renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
const scene=new THREE.Scene();scene.background=new THREE.Color('#080c0d');scene.fog=new THREE.FogExp2('#080c0d',.012);
const camera=new THREE.PerspectiveCamera(38,1,.1,100), target=new THREE.Vector3(0,1.65,6.2), clock=new THREE.Clock();
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), mat=(c,r=.72,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
let speed=.38,state='menu',score=0,cpuScore=0,shotClock=12,elapsed=0,combo=1,comboT=0,charge=0,charging=false,flight=null,stun=0,netShake=0,bannerT=0;
const sceneRoot=new THREE.Group();scene.add(sceneRoot);
scene.add(new THREE.HemisphereLight(0xcad8d8,0x1a1c19,1.55));
const key=new THREE.DirectionalLight(0xffeccf,3.1);key.position.set(-6,13,8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-12;key.shadow.camera.right=12;key.shadow.camera.top=14;key.shadow.camera.bottom=-8;key.shadow.bias=-.0004;scene.add(key);
const fill=new THREE.DirectionalLight(0xc7e3ff,1.5);fill.position.set(7,8,-5);scene.add(fill);
const frontFill=new THREE.PointLight(0xf2e7d8,32,17,2);frontFill.position.set(2,6,13);scene.add(frontFill);
const spot=new THREE.SpotLight(0xd8ffb8,48,35,Math.PI/5,.5,1.2);spot.position.set(0,14,-2);spot.target.position.set(0,0,2);scene.add(spot,spot.target);
const orange=mat('#e47a2c',.58), seamMat=mat('#51301d',.75), lineMat=mat('#e8e5d9'), limeMat=new THREE.MeshStandardMaterial({color:'#d8ff3e',emissive:'#62751e',emissiveIntensity:.2});
const box=(parent,size,pos,material,cast=true)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...size),material);m.position.set(...pos);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;};
const cylinder=(parent,rt,rb,h,pos,material,n=18)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,n),material);m.position.set(...pos);m.castShadow=true;parent.add(m);return m;};
function tube(points,r,material,closed=false){const curve=new THREE.CatmullRomCurve3(points.map(p=>V(...p)),closed,'centripetal');const m=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(24,points.length*4),r,6,closed),material);sceneRoot.add(m);return m;}

// Maple court: independent plank meshes, polished floor, dimensional painted lines.
box(sceneRoot,[16.6,.2,16],[0,-.14,4],mat('#302a22'));
for(let z=0;z<30;z++)for(let x=0;x<8;x++){
 const plank=mat(z%3===0?'#806647':z%2?'#71583d':'#786044');
 box(sceneRoot,[1.98,.034,.49],[-7+x*2+(z%2?.16:-.16),-.025,-3.65+z*.5],plank,false);
}
const sheen=new THREE.Mesh(new THREE.PlaneGeometry(15.24,14),new THREE.MeshPhysicalMaterial({color:'#ffffff',roughness:.25,metalness:.07,transparent:true,opacity:.065,clearcoat:.9}));sheen.rotation.x=-Math.PI/2;sheen.position.set(0,.002,3.8);sceneRoot.add(sheen);
box(sceneRoot,[4.9,.012,5.8],[0,.008,0],mat('#46534b'),false);
tube([[-7.62,.03,-3.2],[7.62,.03,-3.2],[7.62,.03,11.8],[-7.62,.03,11.8]],.022,lineMat,true);
tube([[-7.62,.04,-3.2],[7.62,.04,-3.2]],.025,limeMat);
tube([[-2.45,.04,-3.2],[-2.45,.04,2.8],[2.45,.04,2.8],[2.45,.04,-3.2]],.02,lineMat);
const ftArc=[];for(let i=0;i<=48;i++){let a=Math.PI+Math.PI*i/48;ftArc.push([Math.cos(a)*1.82,.04,2.8+Math.sin(a)*1.82]);}tube(ftArc,.016,lineMat);
const three=[];for(let i=0;i<=90;i++){let a=Math.PI*.13+Math.PI*.74*i/90;three.push([Math.cos(a)*6.75,.04,-2.55+Math.sin(a)*6.75]);}tube(three,.023,lineMat);
// NBA-inspired but original arena: stands, people silhouettes, seating rail, LED signage.
box(sceneRoot,[27,5,.7],[0,2.9,-5.7],mat('#111718'));
box(sceneRoot,[27,.5,.72],[0,.68,-5.08],mat('#141b18'));
for(let i=-13;i<=13;i++)box(sceneRoot,[.64,.18,.06],[i,.74,-4.69],i%3?mat('#343c34'):new THREE.MeshStandardMaterial({color:'#c2e436',emissive:'#9abb27',emissiveIntensity:.4}),false);
const crowdCols=['#272f30','#454a42','#554d41','#2b3939','#39413c'];
for(let i=0;i<140;i++){let g=new THREE.Group();g.position.set((Math.random()-.5)*25,0,-5.2-Math.random());sceneRoot.add(g);let c=mat(crowdCols[i%5]);let t=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.26+Math.random()*.28,3,6),c);t.position.y=.45;g.add(t);let h=new THREE.Mesh(new THREE.SphereGeometry(.085,8,7),mat('#86634f'));h.position.y=.78;g.add(h);}

// Backboard, support, authentic rim and net geometry.
const hoop=new THREE.Group();hoop.position.set(0,0,-2.65);sceneRoot.add(hoop);
const steel=mat('#646e6b',.4,.5);box(hoop,[1.2,.16,.85],[0,.15,-1],steel);cylinder(hoop,.12,.15,3.35,[0,1.85,-1],steel);box(hoop,[.12,.12,1.4],[0,3.3,-.3],steel);
const board=new THREE.Mesh(new THREE.BoxGeometry(1.83,1.05,.075),new THREE.MeshPhysicalMaterial({color:'#ecf2ed',transparent:true,opacity:.73,roughness:.2,clearcoat:.85}));board.position.set(0,3.6,-.13);board.castShadow=true;hoop.add(board);
const boardEdge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.83,1.05,.08)),new THREE.LineBasicMaterial({color:'#f5f3e9'}));boardEdge.position.copy(board.position);hoop.add(boardEdge);
const targetSquare=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.58,.42,.01)),new THREE.LineBasicMaterial({color:'#f17d43'}));targetSquare.position.set(0,3.28,-.08);hoop.add(targetSquare);
const rim=new THREE.Mesh(new THREE.TorusGeometry(.23,.024,10,36),new THREE.MeshStandardMaterial({color:'#ed7135',roughness:.32,metalness:.18}));rim.rotation.x=Math.PI/2;rim.position.set(0,3.05,.36);hoop.add(rim);
const net=new THREE.Group();hoop.add(net);
for(let i=0;i<12;i++){let a=i*Math.PI/6,b=(i+1)*Math.PI/6;const ptsA=[V(Math.cos(a)*.23,3.05,.36+Math.sin(a)*.23),V(Math.cos(a)*.10,2.69,.36+Math.sin(a)*.10)];net.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA),8,.006,4),new THREE.MeshStandardMaterial({color:'#ecebe4',transparent:true,opacity:.72})));let curve=new THREE.CatmullRomCurve3([V(Math.cos(a)*.10,2.69,.36+Math.sin(a)*.10),V(Math.cos(b)*.10,2.69,.36+Math.sin(b)*.10)]);net.add(new THREE.Mesh(new THREE.TubeGeometry(curve,5,.005,4),new THREE.MeshStandardMaterial({color:'#ecebe4',transparent:true,opacity:.62})));}

// Articulated athlete model. Every athlete is built from mesh anatomy, joints,
// clothing panels, shoes, face and procedural limb animation.
function capsule(parent,r,length,pos,material){const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,length,6,12),material);m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function createAthlete(cfg){
 const root=new THREE.Group();sceneRoot.add(root);const torso=new THREE.Group();torso.position.y=.97;root.add(torso);
 const jersey=mat(cfg.jersey,.65),trim=mat(cfg.trim,.5),skin=mat(cfg.skin,.78),shorts=mat(cfg.shorts,.7),shoe=mat(cfg.shoe,.34),hair=mat('#191512');
 const hip=capsule(torso,.265,.18,[0,-.13,0],shorts);
 const chest=capsule(torso,.29,.43,[0,.29,0],jersey);chest.scale.set(1,.95,.83);
 for(const s of [-1,1]){box(torso,[.035,.46,.28],[s*.275,.29,0],trim);}
 const collar=new THREE.Mesh(new THREE.TorusGeometry(.11,.022,6,20),trim);collar.position.set(0,.53,.025);collar.rotation.x=Math.PI/2;torso.add(collar);
 // visible cloth number graphic on front of jersey
 const nc=document.createElement('canvas');nc.width=128;nc.height=128;const nctx=nc.getContext('2d');nctx.fillStyle=cfg.trim;nctx.font='900 88px sans-serif';nctx.textAlign='center';nctx.textBaseline='middle';nctx.fillText(cfg.number,64,67);const tex=new THREE.CanvasTexture(nc);tex.colorSpace=THREE.SRGBColorSpace;
 const number=new THREE.Mesh(new THREE.PlaneGeometry(.25,.27),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}));number.position.set(0,.28,.245);torso.add(number);
 const neck=cylinder(torso,.085,.1,.14,[0,.59,0],skin,12);
 const head=new THREE.Group();head.position.set(0,.78,0);torso.add(head);
 const skull=new THREE.Mesh(new THREE.SphereGeometry(.165,16,12),skin);skull.scale.set(.9,1.08,.94);head.add(skull);
 const cap=new THREE.Mesh(new THREE.SphereGeometry(.169,16,10,0,Math.PI*2,0,Math.PI*.55),hair);cap.position.y=.045;head.add(cap);
 const band=new THREE.Mesh(new THREE.TorusGeometry(.16,.023,6,24),trim);band.position.y=.055;head.add(band);
 for(const s of [-1,1]){let eye=new THREE.Mesh(new THREE.SphereGeometry(.016,8,8),mat('#171414'));eye.position.set(s*.05,.014,.148);head.add(eye);let brow=new THREE.Mesh(new THREE.BoxGeometry(.048,.012,.01),hair);brow.position.set(s*.05,.039,.15);head.add(brow);let ear=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),skin);ear.position.set(s*.16,0,0);head.add(ear);}
 const nose=new THREE.Mesh(new THREE.ConeGeometry(.022,.055,8),skin);nose.rotation.x=Math.PI/2;nose.position.set(0,-.01,.17);head.add(nose);
 const arms=[],legs=[];
 for(const s of [-1,1]){
  const shoulder=new THREE.Group();shoulder.position.set(s*.29,.49,0);torso.add(shoulder);
  capsule(shoulder,.095,.22,[0,-.16,0],jersey);
  const elbow=new THREE.Group();elbow.position.set(0,-.32,0);shoulder.add(elbow);capsule(elbow,.068,.23,[0,-.16,0],skin);
  const wrist=new THREE.Mesh(new THREE.TorusGeometry(.065,.014,5,14),trim);wrist.position.y=-.29;elbow.add(wrist);
  const hand=new THREE.Mesh(new THREE.SphereGeometry(.074,10,8),skin);hand.position.set(0,-.35,.025);elbow.add(hand);
  for(let f=0;f<4;f++){const finger=capsule(elbow,.012,.045,[(-1.5+f)*.025,-.405,.045],skin);finger.rotation.x=-.35;}
  const bandArm=new THREE.Mesh(new THREE.TorusGeometry(.083,.014,5,14),trim);bandArm.position.y=-.25;shoulder.add(bandArm);
  arms.push({s,shoulder,elbow,hand});
  const leg=new THREE.Group();leg.position.set(s*.14,-.17,0);torso.add(leg);
  capsule(leg,.12,.27,[0,-.19,0],shorts);
  const knee=new THREE.Group();knee.position.set(0,-.39,0);leg.add(knee);capsule(knee,.078,.31,[0,-.18,0],skin);
  cylinder(knee,.079,.079,.11,[0,-.38,0],mat('#eeeeea'),10);
  const foot=new THREE.Group();foot.position.set(0,-.43,.04);knee.add(foot);
  box(foot,[.16,.11,.32],[0,-.015,.07],shoe);box(foot,[.166,.024,.33],[0,-.07,.07],mat('#efeee7'));box(foot,[.17,.03,.045],[0,.018,.2],trim);
  legs.push({s,leg,knee,foot});
 }
 return {root,torso,head,arms,legs,anim:cfg.defender?'defend':'dribble',t:0,side:1,stun:0,run:0,skin};
}
const player=createAthlete({jersey:'#12191b',trim:'#d8ff3e',skin:'#986649',shorts:'#0f1416',shoe:'#e9e9df',number:'01'});
const defender=createAthlete({jersey:'#deddd4',trim:'#277967',skin:'#b57c5b',shorts:'#c7c5bb',shoe:'#f3f0e6',number:'04',defender:true});
player.root.position.set(0,0,7.7);defender.root.position.set(.8,0,6.0);

// Real leather basketball mesh with curved channels and surface pebble studs.
const ball=new THREE.Group();sceneRoot.add(ball);const bmat=new THREE.MeshStandardMaterial({color:'#df7428',roughness:.68});
const ballSphere=new THREE.Mesh(new THREE.SphereGeometry(.12,28,22),bmat);ballSphere.castShadow=true;ball.add(ballSphere);
for(let i=0;i<3;i++){const seam=new THREE.Mesh(new THREE.TorusGeometry(.121,.0035,5,48),mat('#532c17'));seam.rotation.set(i===0?0:Math.PI/2,i===1?Math.PI/2:0,0);ball.add(seam);}
const pebbleGeo=new THREE.SphereGeometry(.0028,4,3),pebbleMat=mat('#f28b3a',.85);
for(let i=0;i<100;i++){const y=1-2*(i+.5)/100,p=Math.acos(y),a=Math.PI*(1+Math.sqrt(5))*i;const dot=new THREE.Mesh(pebbleGeo,pebbleMat);dot.position.set(.121*Math.cos(a)*Math.sin(p),.121*y,.121*Math.sin(a)*Math.sin(p));ball.add(dot);}

const portrait=()=>innerHeight>innerWidth;
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=portrait()?40:35;camera.updateProjectionMatrix();camera.position.set(portrait()?2.8:10.5,portrait()?10.5:9.8,portrait()?18.2:15.2);camera.lookAt(target);}
addEventListener('resize',resize);resize();
function facing(actor,x,z){const wanted=Math.atan2(x-actor.root.position.x,z-actor.root.position.z);let delta=((wanted-actor.root.rotation.y+Math.PI*3)%(2*Math.PI))-Math.PI;actor.root.rotation.y+=delta*.12;}
function animateActor(a,dt){a.t+=dt;const run=a.anim==='run';const phase=a.t*(run?10.5:7.5),crouch=['dribble','cross','between','hesi','stepback','snatch'].includes(a.anim)?.06:0;
 a.torso.position.y=-crouch+Math.max(0,Math.sin(phase))*.015;
 a.torso.rotation.x=run?-.14:a.anim==='shoot'?.05:-.035;
 a.torso.rotation.z=a.anim==='cross'?Math.sin(phase)*.15:a.anim==='stumble'?Math.sin(phase)*.22:0;
 a.head.rotation.z=a.anim==='stumble'?Math.sin(phase*1.4)*.1:Math.sin(a.t*2)*.018;
 for(const arm of a.arms){const s=arm.s,lead=s===a.side;arm.shoulder.rotation.set(0,0,0);arm.elbow.rotation.set(0,0,0);
  if(a.anim==='shoot'){arm.shoulder.rotation.x=lead?-1.15:-.92;arm.shoulder.rotation.z=s*.09;arm.elbow.rotation.x=lead?-1.05:-.62;}
  else if(a.anim==='gather'){arm.shoulder.rotation.x=-.72;arm.elbow.rotation.x=-.83;}
  else if(a.anim==='contest'&&a===defender){arm.shoulder.rotation.x=-1.92;arm.elbow.rotation.x=-.12;}
  else if(a.anim==='stumble'&&a===defender){arm.shoulder.rotation.x=-1+Math.sin(phase+s)*.48;arm.shoulder.rotation.z=s*.4;arm.elbow.rotation.x=-.2;}
  else {const swing=Math.sin(phase+(lead?0:Math.PI));arm.shoulder.rotation.x=-.07+swing*(run?.42:.2);arm.shoulder.rotation.z=s*(.05+swing*.13);arm.elbow.rotation.x=-.2-Math.max(0,swing)*.7;if(lead&&a===player)arm.shoulder.rotation.x=-.34+Math.sin(phase)*.25;}
 }
 for(const leg of a.legs){const wave=phase+(leg.s<0?0:Math.PI);leg.leg.rotation.x=run?Math.sin(wave)*.48:Math.sin(wave)*.035;leg.knee.rotation.x=run?Math.max(0,Math.sin(wave+Math.PI))*.82:Math.max(0,Math.sin(wave))*.02;leg.foot.rotation.x=-leg.knee.rotation.x*.2;}
}
function ballHand(){const arm=player.arms[player.side>0?1:0],p=new THREE.Vector3(0,-.35,.025);arm.elbow.localToWorld(p);return p;}

// Touch/keyboard controls. Left floating analog; all right-side gesture control is swipe-only.
const stick=$('#stick'),knob=$('#knob'),input={x:0,y:0};let stickId=null,center={x:0,y:0},gesture=null;
function setHome(){if(stickId===null){stick.style.left='5%';stick.style.top='auto';stick.style.bottom='12%';stick.style.transform='';}}
setHome();
function moveStick(x,y){let dx=x-center.x,dy=y-center.y,d=Math.hypot(dx,dy);if(d>44){dx*=44/d;dy*=44/d;}input.x=dx/44;input.y=-dy/44;knob.style.transform=`translate(${dx}px,${dy}px)`;knob.classList.toggle('sprint',Math.hypot(input.x,input.y)>.82);}
function startShot(){if(state!=='live'||charging)return;charging=true;charge=0;state='gather';player.anim='gather';player.t=0;ticker('HOLD · FLICK UP AT THE PEAK');}
function releaseShot(){if(!charging)return;charging=false;state='flight';player.anim='shoot';player.t=0;
 const style=shotStyle,green=charge>=style.min&&charge<=style.max,gap=player.root.position.distanceTo(defender.root.position);
 const chance=green?.99:clamp(.66-Math.abs(charge-(style.min+style.max)/2)*1.1-(defender.stun<=0?clamp(1.6-gap,0,.85)*.22:0)+(combo-1)*.025,.04,.9);
 const made=Math.random()<chance;const start=ball.position.clone(),range=player.root.position.distanceTo(V(0,0,-2));
 const end=made?V((Math.random()-.5)*.04,3.05,-2.28):V((Math.random()-.5)*.68,2.95,-2.12);
 flight={start,end,arc:style.arc+clamp(range/15,0,.8),t:0,duration:clamp(.7+range*.023,.75,1.08),made,green};ticker(green?'PERFECT RELEASE':charge<style.min?'EARLY':'LATE');if(green)showBanner('GREEN','RELEASE');}
function shootResult(){const f=flight;if(!f)return;flight=null;
 if(f.made){score+=2;combo=Math.min(5,combo+(f.green?1:.5));comboT=5;netShake=1;showBanner(f.green?'SPLASH':'BUCKET','+2');ticker('CHECK BALL · YOU');}
 else{cpuScore++;combo=1;showBanner('OFF THE RIM');ticker('REBOUND · RESET');}
 updateHud();state='reset';if(score>=11||cpuScore>=11){state='over';showBanner(score>=11?'BALL GAME':'CPU WINS',score>=11?'YOU WIN':'');setTimeout(()=>$('#start').classList.remove('hide'),2300);return;}
 setTimeout(resetPlay,950);
}
function resetPlay(){if(state!=='reset')return;player.root.position.set(0,0,7.7);defender.root.position.set(.8,0,6);defender.stun=0;player.side=1;shotClock=12;combo=1;state='live';player.anim='dribble';defender.anim='defend';ball.position.set(0,1,7.8);updateHud();}
function showBanner(a,b='',color='#d8ff3e'){const e=$('#banner');e.innerHTML=`${a}${b?` <em>${b}</em>`:''}`;e.style.color=color;e.classList.add('on');bannerT=1.15;}
function ticker(t){$('#ticker').textContent=t;}
function updateHud(){$('#scoreYou').textContent=score;$('#scoreCpu').textContent=cpuScore;$('#clock').textContent=state==='live'||state==='gather'||state==='flight'?String(Math.ceil(Math.max(0,shotClock))).padStart(2,'0'):'--';$('#comboVal').textContent='×'+combo.toFixed(1);$('#comboBar').style.setProperty('--w',`${combo/5*100}%`);$('#combo').classList.toggle('on',combo>1.05);}
const styles=[{name:'QUICK DRAW',charge:.94,min:.61,max:.80,arc:1.25},{name:'HIGH ARC',charge:1.32,min:.65,max:.87,arc:1.68},{name:'FADEAWAY',charge:1.14,min:.65,max:.83,arc:1.45},{name:'SET SHOT',charge:1.48,min:.58,max:.89,arc:1.18},{name:'ONE MOTION',charge:.84,min:.67,max:.82,arc:1.34}];let styleIndex=0,shotStyle=styles[0];
$('#styleBtn').addEventListener('click',()=>{styleIndex=(styleIndex+1)%styles.length;shotStyle=styles[styleIndex];$('#styleBtn').textContent=shotStyle.name;ticker(shotStyle.name+' · RHYTHM SHOT');});
document.querySelectorAll('[data-speed]').forEach(b=>b.addEventListener('click',()=>{speed=+b.dataset.speed;document.querySelectorAll('[data-speed]').forEach(c=>c.classList.toggle('on',c===b));ticker(speed===1?'REAL TIME':speed<.2?'ULTRA SLOW MOTION':'SLOW MOTION');}));
function startGame(){state='live';score=cpuScore=0;combo=1;shotClock=12;elapsed=0;player.root.position.set(0,0,7.7);defender.root.position.set(.8,0,6);player.anim='dribble';defender.anim='defend';$('#start').classList.add('hide');showBanner('CHECK','BALL');ticker('SWIPE RIGHT TO COOK · ↓ HOLD ↑ SHOOT');updateHud();}
$('#startBtn').addEventListener('click',startGame);
function uiTarget(t){return t.closest('.speedbox,.shotstyle,.start,.scoreboard');}
addEventListener('pointerdown',e=>{if(uiTarget(e.target)||state==='menu')return;if(e.clientX<innerWidth*.43){stickId=e.pointerId;center={x:e.clientX,y:e.clientY};stick.style.left=`${center.x-64}px`;stick.style.top=`${center.y-64}px`;stick.style.bottom='auto';moveStick(e.clientX,e.clientY);try{stick.setPointerCapture(e.pointerId);}catch{}return;}gesture={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now(),down:false,low:e.clientY,sweep:0,last:null};},{passive:false});
addEventListener('pointermove',e=>{if(stickId===e.pointerId){moveStick(e.clientX,e.clientY);return;}if(!gesture||gesture.id!==e.pointerId)return;let dx=e.clientX-gesture.x,dy=e.clientY-gesture.y,a=Math.atan2(dy,dx);if(gesture.last!==null){let d=a-gesture.last;while(d>Math.PI)d-=2*Math.PI;while(d< -Math.PI)d+=2*Math.PI;gesture.sweep+=Math.abs(d);}gesture.last=a;gesture.x=e.clientX;gesture.y=e.clientY;
 if(!gesture.down&&Math.hypot(e.clientX-gesture.x0,e.clientY-gesture.y0)>30&&e.clientY>gesture.y0+18&&Math.abs(e.clientX-gesture.x0)<75&&performance.now()-gesture.t<480){gesture.down=true;gesture.low=e.clientY;startShot();}
 else if(gesture.down){gesture.low=Math.max(gesture.low,e.clientY);if(e.clientY<gesture.low-32&&charge>.1){releaseShot();gesture=null;}}
},{passive:false});
function pointerUp(e){if(stickId===e.pointerId){stickId=null;input.x=input.y=0;knob.style.transform='translate(0,0)';knob.classList.remove('sprint');setHome();return;}if(!gesture||gesture.id!==e.pointerId)return;const g=gesture;gesture=null;if(g.down){if(charging)releaseShot();return;}const dx=e.clientX-g.x0,dy=e.clientY-g.y0,d=Math.hypot(dx,dy),dur=performance.now()-g.t;if(d<24||dur>800||state!=='live')return;doDribble(dx,dy,g.sweep,d/Math.max(60,dur));}
addEventListener('pointerup',pointerUp,{passive:false});addEventListener('pointercancel',pointerUp);addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault();},{passive:false});
const keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.code==='Space'){e.preventDefault();if(state==='menu')startGame();else startShot();}const k=e.key.toLowerCase();if(['j','k','l'].includes(k)){const v={j:[-85,0],k:[0,-85],l:[85,0]}[k];doDribble(...v,0,.8);}if(k.startsWith('arrow'))e.preventDefault();});addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(e.code==='Space'&&charging)releaseShot();});
function doDribble(dx,dy,sweep,velocity){if(state!=='live')return;const ax=Math.abs(dx),ay=Math.abs(dy);let move;
 if(sweep>2.7&&ax+ay>80){move='spin';player.side*=-1;}
 else if(ax>ay*1.2){move='cross';player.side=dx>0?-1:1;}
 else if(dy>0){move='hesi';}
 else if(ay>ax*.85){move='between';player.side*=-1;}
 else{move='stepback';}
 player.anim=move;player.t=0;const p=player.root.position;if(move==='stepback')p.z=Math.min(11.7,p.z+.24);else if(move==='cross')p.x=clamp(p.x+Math.sign(dx)*.32,-6.4,6.4);else if(move==='spin')p.z=clamp(p.z-.2,1.2,11.7);
 combo=Math.min(5,combo+.15);comboT=4;ticker(({cross:'CROSSOVER',between:'BETWEEN THE LEGS',hesi:'HESITATION',stepback:'STEPBACK',spin:'SPIN MOVE'})[move]);
 const gap=p.distanceTo(defender.root.position),odds=clamp(1.5-gap,0,1)*clamp(velocity*1.5,.35,1)*(move==='hesi'||move==='cross'?.45:.32);
 if(defender.stun<=0&&Math.random()<odds){defender.stun=1.35;defender.anim='stumble';defender.t=0;combo=Math.min(5,combo+.7);showBanner('ANKLES','BROKEN');ticker('DEFENDER FROZEN');}
}

function update(dt){elapsed+=dt;
 if(state==='menu'){player.anim='dribble';defender.anim='defend';animateActor(player,dt);animateActor(defender,dt);return;}
 if(state==='live'||state==='gather'||state==='flight'){
  const x=clamp(input.x+(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),-1,1),z=clamp(-input.y+(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0),-1,1);const amount=Math.hypot(x,z),sprint=amount>.82;const vmax=sprint?5.0:3.0;
  player.root.position.x=clamp(player.root.position.x+x*vmax*dt,-6.5,6.5);player.root.position.z=clamp(player.root.position.z+z*vmax*dt,1.1,11.8);
  const desired=(amount>.15)?Math.atan2(x,-z):Math.atan2(-player.root.position.x,-2.25-player.root.position.z);let da=((desired-player.root.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;player.root.rotation.y+=da*(1-Math.exp(-dt*7));
  player.run=lerp(player.run||0,sprint?1:0,1-Math.exp(-dt*8));
  if(state==='live'&&!['cross','between','hesi','stepback','spin','stumble'].includes(player.anim))player.anim=sprint?'run':'dribble';
  animateActor(player,dt);
  const p=player.root.position,dx=-p.x,dz=-2.2-p.z,d=Math.hypot(dx,dz)||1;const tx=p.x+dx/d*1.0,tz=p.z+dz/d*1.0;
  if(defender.stun>0){defender.stun-=dt;defender.anim='stumble';}
  else{defender.root.position.x=lerp(defender.root.position.x,tx,1-Math.exp(-dt*4.7));defender.root.position.z=lerp(defender.root.position.z,tz,1-Math.exp(-dt*4.7));if(defender.anim==='stumble')defender.anim='defend';}
  const face=Math.atan2(p.x-defender.root.position.x,p.z-defender.root.position.z);let fd=((face-defender.root.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;defender.root.rotation.y+=fd*(1-Math.exp(-dt*7));animateActor(defender,dt);
  if(state==='live'){shotClock-=dt;if(shotClock<=0){cpuScore++;state='reset';showBanner('SHOT CLOCK','VIOLATION','#ff7653');updateHud();setTimeout(resetPlay,900);}}
  if(state==='gather'){charge+=dt/shotStyle.charge;if(charge>=1.2)releaseShot();}
 }
 if(comboT>0){comboT-=dt;if(comboT<=0)combo=Math.max(1,combo-.15);}
 if(flight){flight.t+=dt;let u=clamp(flight.t/flight.duration,0,1);ball.position.copy(flight.start).lerp(flight.end,u);ball.position.y+=Math.sin(Math.PI*u)*flight.arc;ball.rotation.x+=dt*8;ball.rotation.z+=dt*4;if(u>=1)shootResult();}
 else if(state==='gather'){const p=player.arms[1].elbow.localToWorld(V(0,-.35,.025));ball.position.copy(p);}
 else {const p=player.arms[player.side>0?1:0].elbow.localToWorld(V(0,-.35,.025));ball.position.copy(p);ball.position.y-=((1-Math.cos(elapsed*10))*.5)*.4;ball.rotation.z+=dt*7;}
 if(state==='live'||state==='gather'||state==='flight'){shotClock=Math.max(0,shotClock);}
 if(bannerT>0){bannerT-=dt/speed;if(bannerT<=0)$('#banner').classList.remove('on');}
 if(netShake>0){netShake-=dt/speed;net.rotation.x=Math.sin(elapsed*15)*netShake*.08;net.rotation.z=Math.cos(elapsed*12)*netShake*.05;}
}
function drawMeter(){if(state!=='gather')return;const q=player.root.position.clone().add(V(0,2.2,0)).project(camera),x=(q.x*.5+.5)*innerWidth,y=(-q.y*.5+.5)*innerHeight-32,w=Math.min(170,innerWidth*.38),h=8,left=x-w/2;
 const o=overlayCtx;o.fillStyle='#080c0ddd';o.fillRect(left-3,y-3,w+6,h+6);o.fillStyle='#d8ff3e';o.fillRect(left+w*shotStyle.min,y,w*(shotStyle.max-shotStyle.min),h);o.fillStyle=charge>shotStyle.max?'#ff7955':'#fff';o.fillRect(left,y+2,w*Math.min(charge,1),4);o.strokeStyle='#ffffff90';o.strokeRect(left-2,y-2,w+4,h+4);o.font='10px monospace';o.textAlign='center';o.fillStyle='#fff';o.fillText(charge>shotStyle.max?'RELEASE':'HOLD · FLICK UP',x,y-9);}
const overlay=document.createElement('canvas');overlay.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4';document.body.appendChild(overlay);const overlayCtx=overlay.getContext('2d');function sizeOverlay(){overlay.width=innerWidth*devicePixelRatio;overlay.height=innerHeight*devicePixelRatio;overlayCtx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);}addEventListener('resize',sizeOverlay);sizeOverlay();
function loop(){requestAnimationFrame(loop);const real=Math.min(clock.getDelta(),.05),dt=real*speed;update(dt);camera.position.x=lerp(camera.position.x,(portrait()?player.root.position.x+2.6:player.root.position.x+10.2),1-Math.exp(-real));camera.position.z=lerp(camera.position.z,(portrait()?player.root.position.z+9.0:player.root.position.z+7.8),1-Math.exp(-real));target.x=lerp(target.x,player.root.position.x*.14,1-Math.exp(-real));camera.lookAt(target);overlayCtx.clearRect(0,0,innerWidth,innerHeight);drawMeter();updateHud();renderer.render(scene,camera);}
requestAnimationFrame(loop);
window.__game={start:startGame,setSpeed:v=>speed=v,get state(){return state},scene,renderer};
