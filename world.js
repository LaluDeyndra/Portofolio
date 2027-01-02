import * as T from './assets/lib/three.module.min.js';
import {buildIsland,tinyIsland} from './island.js';
import {createStudio} from './studio.js';
import {group,vec,airplane,randomSource} from './models.js';

function softDot() {
  const c=document.createElement('canvas');
  c.width=c.height=128;
  const ctx=c.getContext('2d'), g=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [k,a] of [[0,1],[.14,.71],[.32,.39],[.56,.14],[1,0]]) g.addColorStop(k,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=g;
  ctx.fillRect(0,0,128,128);
  return new T.CanvasTexture(c);
}

const touchDevice=matchMedia('(pointer: coarse)').matches;
const shadowSize=touchDevice?1024:1536;

function illuminate(scene) {
  scene.add(new T.HemisphereLight(0xffedea,0xb494ff,1.47));
  const key=new T.DirectionalLight(0xffd7a1,2.12);
  key.position.set(-8,12,6);
  key.castShadow=true;
  key.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(key.shadow.camera,{left:-9,right:9,top:8,bottom:-8,near:.1,far:36});
  key.shadow.normalBias=.022;
  key.shadow.bias=-.0003;
  const rim=new T.DirectionalLight(0xff8f94,2.45);
  rim.position.set(-4,3,-10);
  scene.add(key,rim);
}

export function createWorld(canvas,placeStudioMarkers) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true, antialias:true, powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-8,8,5,-5,.01,150);
  const island=group(scene), {fan,lights,door,opening,pool,terrain,windows,editors}=buildIsland(island);
  const rand=randomSource(42);
  const soft=softDot();
  function sprite(parent,color,size,x,y,z,opacity=1,glow=true) {
    const s=new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,depthWrite:false,
      blending:glow?T.AdditiveBlending:T.NormalBlending,opacity}));
    s.position.set(x,y,z);
    s.scale.setScalar(size);
    parent.add(s);
    return s;
  }
  lights.forEach(([x,y,z,s,c,a])=>sprite(island,c,s,x,y,z+.084,a));
  for(const [x,z,w,d] of [[0,-.822,7,7],[-4.915,-1,3.686,3.411],[4.88,-1.18,3.18,3.41],[3.641,2.541,1.967,1.48],[3.21,.45,2.79,2.247],[-5.68,1.056,2.79,2.32]]){
    const mat=new T.MeshBasicMaterial({map:soft,transparent:true,color:0x271941,opacity:.85,depthWrite:false});
    const mesh=new T.Mesh(new T.PlaneGeometry(w,d),mat);
    mesh.position.set(x,.036,z);
    mesh.rotation.x=-Math.PI/2;
    island.add(mesh);
  }
  const glow=sprite(island,'#ffbf43',2.26,.724,1.185,1.104,.7);
  const shine=sprite(island,'#ffcd5f',1.52,.642,.647,1.302,.77);
  const motes=Array.from({length:10},()=>sprite(island,'#fff9b9',.098,.74,.45,1.42));
  const doorButton=document.getElementById('door');
  const ray=new T.Raycaster();
  const doorPos=vec();
  let inside=false, room, approach=0, overDoor=false;
  const pointers=new Map();
  let pinch, entering=false, pressed=null, hovered=null;
  illuminate(scene);
  const smoke=Array.from({length:8},(_,i)=>sprite(island,'#f6dbef',.5,1,5,-2,.5,false));
  const waterfall=Array.from({length:48},(_,i)=>sprite(island,'#8bdfff',.2,-2.803+rand()*1.46,0,4.83+rand()*.061,.8));
  const orbs=Array.from({length:56},()=>sprite(island,'#ffcf59',.16,rand()*13-6.5,rand()*2.5-.16,rand()*6-1,.93));
  const sideSizes=[.804,.636,.368];
  const sides=sideSizes.map(scale=>tinyIsland(scene,0,0,0,scale));
  sides.forEach((g,i)=>g.children.forEach(m=>{
    m.castShadow=false;
    m.material=m.material.clone();
    m.material.color.set(0xbaa4fd);
    m.material.transparent=true;
    m.material.opacity=i===2?.56:.84;
  }));
  const plane=airplane(scene);
  plane.g.traverse(o=>{o.castShadow=false});
  const view=vec(), origin=vec();
  const prefs=matchMedia('(prefers-reduced-motion: reduce)');
  let width,height,unit,zoom=1,targetZoom=1,az=0,targetAz=0,tilt=.416,targetTilt=.416;
  let panX=0,panY=0,targetPanX=0,targetPanY=0;
  let active=true,last=0,time=0,drag=null,turned=false,px=0,py=0,frame;
  const pins=[...document.querySelectorAll('[data-pin]')].map(el=>({
    el,point:vec(...el.dataset.pin.split(',').map(Number))
  }));

  function size(){
    const oldWidth=width,oldHeight=height;
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    if(!width||!height)return;
    if(oldWidth&&oldHeight){
      targetPanX*=width/oldWidth;
      targetPanY*=height/oldHeight;
      panX=targetPanX;
      panY=targetPanY;
    }
    const pixelLimit=touchDevice?1700000:3500000;
    renderer.setPixelRatio(Math.min(devicePixelRatio,touchDevice?1.55:1.7,Math.sqrt(pixelLimit/(width*height))));
    renderer.setSize(width,height,false);
    unit=Math.min(width/22,height/16.65);
    if(width/height<1.12) unit=Math.min(width/16.7,height/15.6);
    request();
  }
  function place(obj,x,y,d){
    obj.position.set(camera.left+x*(camera.right-camera.left),camera.top-y*(camera.top-camera.bottom),-d).applyMatrix4(camera.matrixWorld);
  }
  function animate(dt) {
    const low=prefs.matches;
    const ease=low?1:1-Math.exp(-dt*7.2);
    if(!low) time+=dt;
    const t=time;
    az+=(targetAz+px*.093-az)*ease;
    tilt+=(targetTilt+py*.043-tilt)*ease;
    zoom+=(targetZoom-zoom)*ease;
    const u=inside?Math.min(width/13.24,height/13.9)*zoom:unit*zoom*(1+approach*3.76);
    panX+=(targetPanX-panX)*ease;
    panY+=(targetPanY-panY)*ease;
    const offsetX=panX*(1-approach),offsetY=panY*(1-approach);
    camera.right=(width/2-offsetX)/u;
    camera.left=(-width/2-offsetX)/u;
    camera.top=(height/2+offsetY)/u;
    camera.bottom=(-height/2+offsetY)/u;
    camera.updateProjectionMatrix();
    const yaw=inside?az+.56:az*(1-approach)-.23*approach;
    const pitch=inside?tilt+.019:tilt*(1-approach)+.058*approach;
    if(inside) origin.set(0,2.43,0);
    else origin.set(0,(width/height<1?.048:.074)*height/(u*Math.cos(tilt)),0).lerp(vec(.997,1.334,.991),approach);
    camera.position.copy(origin).addScaledVector(vec(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)),34);
    camera.lookAt(origin);
    camera.updateMatrixWorld();
    if(inside) {
      placeStudioMarkers(width,height,u,zoom,width/2+offsetX,height/2+offsetY,yaw,pitch);
      room.animate(t,dt,low);
      renderer.render(room.scene,camera);
      return;
    }
    island.position.y=Math.sin(t*1.14)*.065*(1-approach);
    door.rotation.y=.72+approach*.84;
    glow.material.opacity=(overDoor?.97:.68)+.08*Math.sin(t*2.7);
    shine.material.opacity=.67+approach*.33;
    pool.material.opacity=.89+.11*Math.sin(t*2.7);
    motes.forEach((m,i)=>{
      const f=(t*.56+i*.295)%1;
      m.position.set(.721+Math.sin(i*4+f*4)*.331,.45+f*1.474,1.284+.178*Math.sin(i+f*4));
      m.material.opacity=Math.sin(f*Math.PI);
    });
    doorPos.set(.997,1.33+island.position.y,.986).project(camera);
    doorButton.style.left=((doorPos.x+1)*50)+'%';
    doorButton.style.top=((1-doorPos.y)*50)+'%';
    fan.rotation.z=.47+t*.27;
    for (let i=0;i<smoke.length;i++) {
      const s=smoke[i],f=(t*.259+i/8)%1;
      s.position.set(1.527+f*f*1.04+Math.sin(7*f)*.071,4.66+f*1.679,-1.526);
      s.material.opacity=.73*(1-f);
      s.scale.setScalar(.35+f*1.12);
    }
    waterfall.forEach((drop,i)=>{
      const f=(t*.77+i*.38)%1;
      drop.position.y=.04-3.79*f*f;
      drop.material.opacity=1-f*.86;
      drop.scale.set(.077,.28+f*.733,1);
    });
    orbs.forEach((orb,i)=>{
      orb.position.y+=dt*Math.sin(t+i*2.4)*.183;
      orb.material.opacity=.55+.45*Math.sin(i*1.456+t*1.472);
    });
    const mobile=width/height<1.12;
    // The background is placed in screen space. Cancel both camera zoom and
    // the portal animation so only the foreground moves closer.
    const backgroundScale=unit/u;
    const locations=mobile?[[.126,.289],[.896,.712],[.972,.318]]:[[.107,.635],[.888,.447],[.818,.686]];
    for(const [i,g] of sides.entries()){
      const [x,y]=locations[i];
      place(g,x+Math.sin(t*.174+i)*.012+az*.028,y+Math.cos(t*.51+i)*.011,48);
      g.scale.setScalar(sideSizes[i]*backgroundScale);
      g.rotation.y=-.42*az;
    }
    place(plane.g,mobile?.81:.165+Math.sin(t*.26)*.028,mobile?.297:.312+Math.sin(t*.74)*.019,46);
    plane.g.scale.setScalar((mobile?.806:.937)*backgroundScale);
    plane.g.rotation.set(.065+Math.sin(t*.98)*.073,-1.981+az,.287+Math.sin(t*.94)*.147,'YXZ');
    plane.prop.rotation.z=t*17;
    for(const pin of pins){
      view.copy(pin.point).add(island.position).project(camera);
      const entry=pin.el.id==='enter';
      const pad=mobile?67:Math.min(225,width*.202);
      let x=Math.max(pad,Math.min(width-pad,(view.x*.5+.5)*width));
      let y=(.5-view.y*.5)*height;
      if(entry){
        if(width<=690&&width<=height)x=Math.min(width*.504,Math.max(width*.473,x));
        y=Math.max(y,height*(mobile?.317:.239)+42);
      }else if(mobile){
        y=Math.min(y,height*.668);
      }else{
        x=Math.min(x,width*.91-Math.min(135,width*.21));
        y=Math.min(y,height*.782);
      }
      pin.el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
    }
    renderer.render(scene,camera);
  }

  function request() {
    if(active&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    if(!active) return;
    // Use a lower idle frame rate on touch screens. Gestures and door travel
    // still run at display speed.
    const settled=Math.abs(targetZoom-zoom)+Math.abs(targetAz-az)+Math.abs(targetTilt-tilt)<.002&&Math.abs(targetPanX-panX)+Math.abs(targetPanY-panY)<.3;
    if(touchDevice&&!prefs.matches&&settled&&!drag&&!entering&&now-last<31){
      request();
      return;
    }
    const dt=Math.min(.07,(now-last)/1000);
    last=now;
    animate(dt);
    if(!prefs.matches)request();
  }
  function reset(){
    targetAz=0;targetTilt=.416;setZoom(1);px=py=0;
    request();
  }
  function rotate(dx,dy=0){
    const limit=inside?.428:width/height<1.12?.44:.79;
    targetAz=Math.max(-limit,Math.min(limit,targetAz+dx));
    targetTilt=Math.min(.61,Math.max(.264,targetTilt+dy));
    request();
  }
  function centerY(){
    return height*(inside?.5:width<height?.548:.574);
  }
  function setZoom(value,anchorX=width/2,anchorY=centerY(),moveX=0,moveY=0) {
    const max=inside?1.68:1.76;
    const next=T.MathUtils.clamp(value,.67,max);
    // Keep the point under the cursor or the pinch midpoint stationary.
    const ratio=next/targetZoom;
    const extent=Math.max(0,next-1);
    const dx=width*.49*extent,dy=height*.43*extent;
    targetPanX=T.MathUtils.clamp(targetPanX*ratio+(anchorX-width/2)*(1-ratio)+moveX,-dx,dx);
    targetPanY=T.MathUtils.clamp(targetPanY*ratio+(anchorY-centerY())*(1-ratio)+moveY,-dy,dy);
    targetZoom=next;
    document.getElementById('zoom-out').disabled=next<=.67;
    document.getElementById('zoom-in').disabled=next>=max;
    canvas.parentElement.classList.toggle('close-up',next>1.16);
    request();
  }
  function stepZoom(direction){setZoom(targetZoom*Math.pow(1.18,direction));}
  function targetAt(e){
    if(entering||!active)return null;
    const p={x:2*e.clientX/width-1,y:1-2*e.clientY/height};
    if(inside){
      ray.setFromCamera(p,camera);
      return room.hit(ray);
    }
    if(Math.abs(p.x-doorPos.x)*width>unit*zoom*4 || Math.abs(p.y-doorPos.y)*height>unit*zoom*4)return null;
    ray.setFromCamera(p,camera);
    // Terrain can obscure the doorway. It is an occluder, never a navigation target.
    const first=ray.intersectObjects([door,opening,terrain],true)[0];
    return first&&(first.object.parent===door||first.object.parent===opening)?'door':null;
  }
  function hover(hit){
    if(hovered===hit)return;
    hovered=hit;
    overDoor=hit==='door';
    canvas.classList.toggle('over-door',overDoor);
    canvas.dataset.hover=hit||'';
    request();
  }
  function pinchState(){
    const [a,b]=pointers.values();
    return {gap:Math.max(2,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2};
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||entering||!active||pointers.size>=2)return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY};
    pointers.set(e.pointerId,drag);
    turned=pointers.size>1;
    pressed=turned?null:targetAt(e);
    if(turned)pinch=pinchState();
  };
  canvas.onpointermove=e=>{
    if(entering||!active)return;
    if(pointers.has(e.pointerId)){
      const prev=pointers.get(e.pointerId);
      const dx=e.clientX-prev.x,dy=e.clientY-prev.y;
      if(!turned&&Math.abs(dx)+Math.abs(dy)<5)return;
      turned=true;
      hover(null);
      drag={x:e.clientX,y:e.clientY};
      pointers.set(e.pointerId,drag);
      if(pointers.size>1){
        const next=pinchState();
        setZoom(targetZoom*next.gap/pinch.gap,pinch.x,pinch.y,next.x-pinch.x,next.y-pinch.y);
        pinch=next;
      }else if(e.shiftKey&&targetZoom>1){
        setZoom(targetZoom,0,0,dx,dy);
      }else rotate(-dx/(unit*7.8*zoom),dy/(unit*14*zoom));
    } else if(e.pointerType==='mouse'){
      hover(targetAt(e));
      if(!prefs.matches){
        px=e.clientX/width-.5;py=e.clientY/height-.5;
      }
    }
  };
  canvas.onpointerleave=e=>{
    if(!e.relatedTarget?.closest?.('.spot'))px=py=0;
    hover(null);
  };
  canvas.onpointerup=canvas.onpointercancel=e=>{
    if(!pointers.delete(e.pointerId))return;
    if(e.type==='pointerup'&&!turned&&pressed&&pressed===targetAt(e)){
      document.getElementById(pressed).click();
    }
    pressed=null;
    drag=pointers.values().next().value;
  };
  canvas.onwheel=e=>{
    if(!active||entering||e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    const delta=e.deltaY*(e.deltaMode===1?16:1);
    setZoom(targetZoom*Math.exp(-Math.max(-.25,Math.min(.25,delta*.0017))),e.clientX,e.clientY);
  };
  function setRoom(value,project,lit,powered){
    hover(null);
    inside=value;
    windows.visible=lit;
    editors.visible=powered;
    if(inside){
      room??=createStudio(soft,request,shadowSize);
      room.show(project);
      room.light(lit);
      room.power(powered);
      room.react(null);
    }
    approach=0;
    entering=false;
    px=py=0;
    az=targetAz=0;
    tilt=targetTilt=.416;
    zoom=1;
    panX=panY=targetPanX=targetPanY=0;
    setZoom(1);
    renderer.shadowMap.needsUpdate=true;
    animate(0);
  }
  function approachDoor(fraction){
    entering=true;
    approach=fraction;
    hover(null);
    request();
  }
  addEventListener('resize',size);
  prefs.addEventListener('change',request);
  document.addEventListener('visibilitychange',request);
  size();
  animate(0);
  return {
    renderer,reset,rotate,stepZoom,setRoom,approachDoor,refresh:request,
    light(value){room?.light(value);},
    power(value){room?.power(value);},
    react(name){room?.react(name);request();},
    show(id){room?.show(id);},
    pause(){active=false;},resume(){active=true;size();request();}
  };
}
