import * as T from './assets/lib/three.module.min.js';

export const TAU = 2 * Math.PI;
export const vec = (x,y,z) => new T.Vector3(x,y,z);
export function randomSource(seed) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
}
const random = randomSource(7281);
export const group = (parent,x=0,y=0,z=0,yaw=0) => {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x,y,z);
  g.rotation.y = yaw;
  return g;
};

const lit = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const unlit = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const unitBox = new T.BoxGeometry();
const sphere = [new T.IcosahedronGeometry(1,0),new T.IcosahedronGeometry(1,1)];
const solid = new T.MeshBasicMaterial();
const materialCache = new Map();
export function object(parent, geometry, color, x,y,z, glow=false) {
  const obj = new T.Mesh(geometry,solid);
  obj.position.set(x,y,z);
  obj.userData = {color:new T.Color(color), glow};
  parent.add(obj);
  return obj;
}
export function box(parent,color,x,y,z,w,h,d,glow=false) {
  const mesh = object(parent,unitBox,color,x,y,z,glow);
  mesh.scale.set(w,h,d);
  return mesh;
}
export function rock(parent,color,x,y,z,w,h=w,d=w,detail=0,glow=false) {
  const mesh = object(parent,sphere[detail],color,x,y,z,glow);
  mesh.scale.set(w,h,d);
  mesh.rotation.y = random()*TAU;
  return mesh;
}
export function cylinder(parent,color,x,y,z,rt,rb,h,n=10,glow=false) {
  const key = [rt,rb,h,n].join('_');
  if (!materialCache.has(key)) materialCache.set(key,new T.CylinderGeometry(rt,rb,h,n,1));
  return object(parent,materialCache.get(key),color,x,y,z,glow);
}
export function pole(parent,color,a,b,r,glow=false,n=7) {
  const v = vec(...b).sub(vec(...a));
  const mid = vec(...a).addScaledVector(v,.5);
  const pole = cylinder(parent,color,mid.x,mid.y,mid.z,r,r,v.length(),n,glow);
  pole.quaternion.setFromUnitVectors(vec(0,1,0),v.normalize());
  return pole;
}
export function torus(parent,color,x,y,z,r,tube,glow=false,n=28) {
  return object(parent,new T.TorusGeometry(r,tube,6,n),color,x,y,z,glow);
}
export function tri(parent,color,a,b,c,glow=false) {
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3));
  geo.computeVertexNormals();
  object(parent,geo,color,0,0,0,glow);
}
export function quad(parent,color,a,b,c,d,glow=false){
  tri(parent,color,a,b,c,glow);
  tri(parent,color,c,d,a,glow);
}

// Bake a hierarchy of colored parts into at most two draw calls per rigid body.
export function bake(root) {
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  const buckets=[0,1].map(()=>({points:[],normals:[],colors:[]}));
  const pos=vec(),normal=vec(),matrix=new T.Matrix4(),normalMatrix=new T.Matrix3();
  root.traverse(obj=>{
    if (!obj.isMesh) return;
    const {color,glow}=obj.userData;
    const {points,normals,colors}=buckets[Number(glow)];
    const {position,normal:direction}=obj.geometry.attributes;
    const idx=obj.geometry.index;
    matrix.multiplyMatrices(inverse,obj.matrixWorld);
    normalMatrix.getNormalMatrix(matrix);
    for(let j=0;j<(idx?idx.count:position.count);j++) {
      const k=idx?idx.getX(j):j;
      pos.fromBufferAttribute(position,k).applyMatrix4(matrix);
      normal.fromBufferAttribute(direction,k).applyNormalMatrix(normalMatrix);
      points.push(pos.x,pos.y,pos.z);
      normals.push(normal.x,normal.y,normal.z);
      colors.push(color.r,color.g,color.b);
    }
  });
  root.clear();
  buckets.forEach(({points,normals,colors},i)=>{
    if(!points.length) return;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh=new T.Mesh(geo,i?unlit:lit);
    mesh.castShadow=mesh.receiveShadow=!i;
    root.add(mesh);
  });
  materialCache.clear();
  return root;
}

export function codeMark(g,x,y,z,s,color='#fff8be'){
  const icon=group(g,x,y,z);
  icon.scale.setScalar(s);
  for (const side of [-1,1]) {
    for (const sign of [-1,1]) pole(icon,color,[.49*side,.34*sign,0],[.9*side,0,0],.084,true);
  }
  pole(icon,color,[-.19,-.58,0],[.19,.58,0],.087,true);
}

export function pine(g,x,y,z,h,tint=0) {
  const palettes = [
    ['#11404e','#166060','#298071','#4ba176'],
    ['#242c56','#234962','#266273','#368775'],
    ['#284640','#407450','#60a342','#9abe59']
  ];
  const tree=group(g,x,y,z,random()*TAU);
  tree.scale.setScalar(h);
  const palette=palettes[tint];
  cylinder(tree,'#613438',0,.28,0,.04,.052,.56,7);
  for (let i=0;i<4;i++) {
    const r=.248-i*.037;
    cylinder(tree,palette[i],0,.375+i*.154,0,.013,r,.36,8).rotation.y=i*.72;
  }
}

export function airplane(parent) {
  const g=group(parent), red='#f04138', yellow='#ffb322', cream='#fff1bc', metal='#343450';
  const fuselage=cylinder(g,yellow,0,0,.06,.31,.09,1.89,12);
  fuselage.rotation.x=-Math.PI/2;
  for(const [z,r,c,d] of [[-.89,.32,red,.21],[-.72,.315,cream,.10],[-.55,.296,red,.09],[.78,.13,cream,.1]]) {
    cylinder(g,c,0,0,z,r,r,d,12).rotation.x=Math.PI/2;
  }
  rock(g,red,0,0,-.991,.235,.235,.17,1);
  rock(g,metal,0,.197,0,.19,.1,.27,1);
  rock(g,'#63353a',0,.321,.066,.156,.162,.173,1);
  rock(g,cream,0,.353,.058,.163,.046,.18,1);
  rock(g,'#8af5fb',0,.37,-.066,.15,.055,.066,1);
  for (const y of [-.14,.63]) {
    box(g,yellow,0,y,-.255,3.07,.089,.64);
    for(const s of [-1,1]) {
      rock(g,red,s*1.538,y,-.255,.213,.057,.316,1);
      for(let i=0;i<2;i++) box(g,i?cream:red,(1.24+i*.17)*s,y,-.255,.144,.099,.643);
    }
  }
  for (const s of [-1,1]) {
    for(const z of [-.47,-.035]) {
      pole(g,metal,[s*.98,-.14,z],[s*1.07,.63,z],.026);
      pole(g,metal,[s*.12,.1,z],[s*.36,.63,z],.021);
    }
    pole(g,metal,[s*.1,-.16,-.28],[s*.34,-.54,-.28],.031);
    cylinder(g,metal,s*.34,-.56,-.28,.153,.153,.095,12).rotation.z=Math.PI/2;
    cylinder(g,cream,s*.34,-.56,-.28,.07,.07,.101,12).rotation.z=Math.PI/2;
  }
  rock(g,red,0,.166,.91,.05,.282,.246,1);
  rock(g,red,0,.02,.831,.58,.046,.21,1);
  box(g,cream,0,.237,.91,.1,.059,.365);
  bake(g);
  const prop=group(g,0,0,-1.12);
  for(const s of [-1,1]) rock(prop,metal,0,.384*s,0,.081,.406,.033,1);
  rock(prop,cream,0,0,-.025,.096,.096,.099,1);
  bake(prop);
  return {g,prop};
}
