import * as T from './assets/lib/three.module.min.js';
import {group,rock,box,cylinder,torus,pole,codeMark,bake,airplane,randomSource} from './models.js';
import {tinyIsland} from './island.js';

function token(){
  const g=new T.Group();
  cylinder(g,'#bf681f',0,0,0,.874,.874,.217,28).rotation.x=Math.PI/2;
  cylinder(g,'#6f351f',0,0,.125,.707,.707,.05,24).rotation.x=Math.PI/2;
  torus(g,'#ffd14a',0,0,.164,.771,.129,true);
  torus(g,'#fff0a1',0,0,.23,.82,.042,true);
  codeMark(g,0,0,.21,.588,'#fff2b1');
  return bake(g);
}
function bug(){
  const g=new T.Group();
  const dark='#391535';
  rock(g,'#e12042',0,0,0,.884,.832,.621,1);
  rock(g,dark,0,0,.472,.72,.535,.288,1);
  for(const sign of [-1,1]){
    for(let j=-1;j<=1;j++){
      const y=j*.434;
      pole(g,dark,[sign*.58,y*.8,.014],[sign*1.103,y*1.195,0],.111);
      pole(g,'#f72642',[sign*1.103,y*1.195,0],[sign*1.238,y*1.439-.172,0],.093,true);
    }
    pole(g,dark,[.337*sign,.64,.12],[.471*sign,1,.084],.057);
    rock(g,'#ff3245',sign*.471,1,.077,.12,.12,.12,1,true);
    box(g,'#ff485b',sign*.298,.057,.764,.485,.184,.077,true).rotation.z=sign*.422;
    box(g,'#fff3dc',sign*.309,.074,.813,.318,.088,.027,true).rotation.z=sign*.422;
  }
  return bake(g);
}

export function makeFlightScene(renderer){
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(45,1,.1,125);
  camera.position.set(0,4,10);
  camera.lookAt(0,-2.82,-31);
  scene.fog=new T.FogExp2(0xbba4ef,.015);
  const sun=new T.DirectionalLight(0xffe2bd,2.21);
  sun.position.set(-9,12,5);
  scene.add(sun,new T.HemisphereLight(0xffebfe,0x8785fd,1.65));
  const plane=airplane(scene);
  // Fresnel rim keeps the shield translucent around the pilot.
  const shield=new T.Mesh(new T.SphereGeometry(1.98,36,24),new T.ShaderMaterial({
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    vertexShader:`
      varying float edge;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        edge=pow(1.-max(dot(normalize(-p.xyz),normalize(normalMatrix*normal)),0.),2.);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying float edge;
      void main(){ gl_FragColor=vec4(.26,.91,1.,.085+edge); }`
  }));
  shield.scale.y=.68;
  plane.g.add(shield);
  const trails=group(plane.g);
  for(const side of [-1,1]){
    const plume=new T.Mesh(new T.CylinderGeometry(.068,.006,2.19,8),new T.MeshBasicMaterial({color:0x88faff,transparent:true,opacity:.8}));
    plume.rotation.x=-Math.PI/2;
    plume.position.set(1.31*side,-.14,1.16);
    trails.add(plume);
  }
  const coin=token(),hazard=bug(),pool=[];
  for(let i=0;i<15;i++){
    const pair={coin:coin.clone(),bug:hazard.clone()};
    scene.add(pair.coin,pair.bug);
    pool.push(pair);
  }
  const rand=randomSource(478);
  const sides=[];
  for(let i=0;i<7;i++){
    const sign=i%2?1:-1;
    const island=tinyIsland(scene,0,0,0,1);
    sides.push({g:island,x:sign*(2.46+rand()*1.65),y:rand()*6.8-3.9,size:1.21+rand()*1.21});
  }

  // Translucent contrails and lane markers receding into the horizon.
  const path=group(scene);
  const lanes=group(path);
  const markers=group(path);
  for(const x of [-1.5,-.5,.5,1.5]){
    const edge=Math.abs(x)>1;
    box(lanes,edge?'#ffdb83':'#dddeff',x,0,-35,edge?.014:.005,.014,82,true);
    for(let i=-19;i<=2;i++)box(markers,edge?'#fff9c2':'#effcff',x,.012,i*4,.034,.025,.756,true);
  }
  bake(lanes);bake(markers);
  const strip=new T.Mesh(new T.PlaneGeometry(3,88),new T.MeshBasicMaterial({color:0x746eff,opacity:.166,transparent:true,depthWrite:false}));
  strip.rotation.x=-Math.PI/2;
  strip.position.set(0,-.026,-37);
  path.add(strip);
  const dust=new T.BufferGeometry();
  const positions=[];
  for(let i=0;i<150;i++)positions.push(rand()*56-28,rand()*22-11,-rand()*90);
  dust.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const sparks=new T.Points(dust,new T.PointsMaterial({size:.1,color:0xffefd4}));
  scene.add(sparks);
  const burst=group(scene);
  const pieces=[];
  for(let i=0;i<16;i++){
    const piece=new T.Mesh(new T.OctahedronGeometry(.087),new T.MeshBasicMaterial({color:i%2?0xfbe091:0xffffff}));
    burst.add(piece);
    pieces.push(piece);
  }
  let lane,scale;
  function resize(){
    const canvas=renderer.domElement;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.45,Math.sqrt(2400000/(w*h))));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    lane=Math.min(4.7,2.62*camera.aspect);
    scale=lane/4;
    plane.g.scale.setScalar(scale);
    plane.g.rotation.order='YXZ';
    path.scale.x=lane;
    path.position.y=-scale*1.08;
  }
  let bank=0;
  function render({x,target,items,time,distance,flash,impactX,damage,boost,level}){
    shield.visible=trails.visible=boost>0;
    trails.scale.z=1+.131*Math.cos(time*32);
    strip.material.color.setHex(boost?0x32ebff:[0,0x746eff,0x8232bd,0xff5576,0x24c098][level]);
    scene.fog.color.setHex([0,0xbba4ef,0xcc95ea,0xffa4b6,0x92bbee][level]);
    bank+=(T.MathUtils.clamp(x-target,-1,1)-bank)*.32;
    plane.g.position.set(x*lane,Math.cos(time*4)*.052*scale,0);
    plane.g.rotation.z=bank*.7+Math.sin(time*2.2)*.033;
    plane.g.rotation.y=(x-target)*.179;
    plane.g.rotation.x=Math.sin(time*3.17)*.032;
    plane.prop.rotation.z=time*31;
    markers.position.z=distance%4;
    sparks.position.z=distance%24;
    sides.forEach(({g,x,y,size},i)=>{
      g.position.set(x*lane,y*scale,6-(i*12+83-distance%83)%83);
      g.scale.setScalar(size*scale);
    });
    pool.forEach(({coin,bug},i)=>{
      const item=items[i];
      bug.visible=coin.visible=false;
      if(!item||item.taken)return;
      const mesh=item.bad?bug:coin;
      mesh.visible=true;
      const pull=boost && !item.bad ? Math.pow(Math.max(0,1+item.z/49),6) : 0;
      const trackX=T.MathUtils.lerp(item.lane,x,pull);
      mesh.position.set(trackX*lane,Math.sin(3*time+i)*.081*scale,item.z);
      mesh.rotation.y=.45*Math.sin(time*3+i);
      mesh.rotation.z=.113*Math.cos(time*4+i);
      const distanceScale = 1+Math.max(0,-item.z)*.009;
      const tokenScale = item.bad ? 1 : camera.aspect<1 ? 1.28 : 1;
      mesh.scale.setScalar(scale*distanceScale*tokenScale);
    });
    burst.visible=flash>0;
    if(burst.visible) {
      burst.position.set(impactX*lane,0,0);
      pieces.forEach((obj,i)=>{
        const angle=i*2.4;
        const d=(1-flash)*scale*2.3;
        obj.position.set(Math.sin(angle)*d,Math.cos(angle)*d,.64);
        obj.scale.setScalar(flash*scale*1.33);
        obj.material.color.set(damage?0xff3156:i%2?0xffc038:0xffffef);
      });
    }
    renderer.render(scene,camera);
  }
  return {resize,render};
}
