import * as T from './assets/lib/three.module.min.js';
import {TAU, group, box, rock, cylinder, pole, torus, tri, quad, bake, pine, codeMark, randomSource} from './models.js';

const rand=randomSource(7913);
const range=(a,b)=>a+(b-a)*rand();
const choose=items=>items[Math.floor(rand()*items.length)];
const wood='#643340', gold='#ffba46', bulb='#fff4aa', beam='#532a38', slate='#353256';
const turf=['#71ab52','#93b949','#aac74c','#6aa657','#559345'];
const stone=['#59527c','#49426e','#373158','#69567a','#413354'];
const pink=['#f76889','#fa818c','#ffa694','#e34979'];
const lilac=['#9971ed','#dc91fe','#f7a9d3','#cb81fa'];
const teal=['#207967','#278571','#419653','#89b845'];

function ground(g) {
  const count=48;
  const radii=Array.from({length:count},()=>range(.965,1.035));
  const layers=[[0,1],[-.21,1.009],[-.47,.978],[-1.32,.899],[-2.35,.675],[-3.41,.22],[-3.68,.02]];
  const colors=[['#add04c','#86bd47','#9cb74d'],['#5c873f','#739441','#527750'],stone,stone,['#403661','#302d56','#4b3c68'],stone];
  let ring;
  for(let i=0;i<layers.length;i++) {
    const [height,size]=layers[i];
    const next=radii.map((r,j)=>{
      const a=j*TAU/count;
      const rad=size*r*(i<3?1:range(.87,1.08));
      return [Math.cos(a)*7.37*rad,height+(i<2?0:range(-.24,.17)),Math.sin(a)*4.52*rad];
    });
    next.forEach((p,j)=>{
      const k=(j+1)%count;
      if(!ring) tri(g,'#87b84f',[0,0,0],next[k],p);
      else {
        tri(g,choose(colors[i-1]),ring[j],ring[k],p);
        tri(g,choose(colors[i-1]),p,ring[k],next[k]);
      }
    });
    ring=next;
  }
  for(let i=0;i<124;i++) {
    const a=i/124*TAU,r=range(.84,1.01),x=Math.cos(a)*7.35*r,z=Math.sin(a)*4.52*r;
    if(z>2.85&&Math.abs(x+2.05)<1.06) continue;
    const h=range(.35,1.56);
    rock(g,choose(stone),x*.91,-.72-h*.4,z*.91,.62,h,.59);
    if(i%3===0) rock(g,choose(stone),x*.68,-2,z*.68,.64,range(.65,1.66),.73);
    rock(g,choose(turf),x,-.12,z,range(.22,.52),range(.14,.29),.4);
    if(i%3===1) {
      const length=range(.3,1.48);
      const drop=[x*1.035,-length,z*1.044];
      pole(g,'#225563',[x,-.03,z],drop,.028);
      for(let j=0;j<length*6;j++) rock(g,choose(teal),drop[0]+Math.sin(j*4)*.044,-j*.166,drop[2],.137,.153,.108);
    }
  }
  for(let i=0;i<19;i++){
    const s=range(.06,.24);
    rock(g,choose(stone),range(-5.7,5.7),range(-3.66,-2.5),range(-2,2),s,1.44*s,s);
  }
}

function bush(g,x,y,z,s,colors=teal) {
  for(let j=0;j<6;j++) {
    const a=j*2.4;
    rock(g,choose(colors),x+Math.sin(a)*.42*s,y+s*range(.06,.36),z+Math.cos(a)*.42*s,.47*s,range(.31,.54)*s,.47*s,1);
  }
}

function blossom(g,x,z,h,colors) {
  const tree=group(g,x,0,z);
  tree.scale.setScalar(h/3);
  cylinder(tree,wood,0,.96,0,.108,.21,2.04,7);
  for(let i=0;i<8;i++){
    const a=i*2.4;
    const p=[Math.cos(a)*range(.54,.97),range(1.6,2.34),Math.sin(a)*.66];
    pole(tree,wood,[0,.67+i*.077,0],p,.081);
    rock(tree,choose(colors),...p,range(.54,.81),range(.49,.8),.67,1);
    rock(tree,choose(colors),p[0]+.23,p[1]+.32,p[2],.52,.45,.53,1);
  }
  rock(tree,colors[1],0,2.6,0,.89,.754,.92,1);
}

function studio(g,lights) {
  const h=group(g,.04,0,-1.18,-.23);
  // The view through the windows follows the switches in the studio.
  const entry=group(g.parent,h.position.x,0,h.position.z,h.rotation.y);
  const windows=group(entry),editors=group(entry);
  const tile=['#bf3941','#d34b42','#df523e','#b33341','#e46340'];
  const wall='#ffce85';
  box(h,slate,0,.23,0,4.8,.46,3.37);
  box(h,wall,0,1.48,0,4.59,2.18,3.2);
  for(const side of [-1,1]) {
    tri(h,wall,[-2.3,2.55,1.6*side],[2.3,2.55,1.6*side],[0,4.1,1.6*side]);
    box(h,wood,0,2.51,1.621*side,4.83,.15,.15);
    for(const z of [-1.6,1.61]) box(h,wood,side*2.24,1.48,z,.18,2.37,.2);
    box(h,wood,side*2.3,.58,0,.097,.13,3.24);
    box(h,wood,side*2.3,2.2,0,.097,.11,3.24);
    for(let j=0;j<3;j++){
      const z=(j-1)*.87;
      box(h,beam,side*2.321,1.42,z,.112,1.169,.76);
      box(h,'#37375b',side*2.39,1.42,z,.033,1.012,.61,true);
      box(windows,'#ffb43e',side*2.39,1.42,z,.04,1.012,.61,true);
      box(h,wood,side*2.422,1.62,z,.054,.062,.69);
      box(h,wood,side*2.422,1.42,z,.054,1.06,.056);
    }
    const roof=group(h,0,4.18,0);
    roof.rotation.z=-side*.595;
    box(roof,beam,side*1.62,0,0,3.32,.21,4.034);
    for(let row=0;row<7;row++) {
      for(let j=0;j<10;j++) {
        const shingle=box(roof,choose(tile),side*(.28+row*.46),.14,-1.872+j*.414,.54,.108,.412);
        shingle.rotation.z=-side*.094;
      }
    }
    box(roof,'#803341',side*1.62,.04,2.063,3.29,.23,.128);
    box(roof,'#ff9955',side*1.62,.088,2.13,3.29,.053,.035);
    for(let i=0;i<8;i++) {
      const pos=side*(i+.5)*.405;
      cylinder(roof,bulb,pos,-.13,2.09,.038,.038,.084,6,true);
    }
    box(h,wood,side*1.51,2.85,1.633,.11,.72,.12);
  }
  cylinder(h,'#bf493e',0,4.37,0,.122,.122,4.17,9).rotation.x=Math.PI/2;
  // Code sign in the timber gable.
  box(h,wood,0,3.34,1.65,.14,1.428,.16);
  cylinder(h,beam,0,3.14,1.79,.786,.786,.28,30).rotation.x=Math.PI/2;
  torus(h,'#ffba49',0,3.14,1.955,.716,.046,true);
  cylinder(h,'#232240',0,3.14,1.955,.675,.675,.06,30).rotation.x=Math.PI/2;
  codeMark(h,0,3.14,2.02,.58);
  lights.push([-.42,3.14,.87,1.82,'#ff9939',.32]);
  for(let row=0;row<7;row++) box(h,row%2?'#904147':'#a94e49',1.43,3.43+row*.168,-.68,.61,.16,.554);
  box(h,'#693349',1.43,4.58,-.68,.757,.164,.704);
  box(h,slate,1.43,4.69,-.68,.47,.09,.45);
  // Bay window with two illuminated code editors.
  box(h,wood,-.628,1.522,1.673,2.866,1.687,.237);
  box(h,'#37375b',-.628,1.53,1.804,2.616,1.409,.056,true);
  box(windows,'#ff9837',-.628,1.53,1.804,2.616,1.409,.064,true);
  box(h,beam,-.628,1.37,1.85,2.46,1.047,.045);
  for(let i=0;i<6;i++) box(h,wood,-1.877+i*.49,2.108,1.867,.044,.298,.087);
  for(const x of [-1.199,-.093]){
    const monitor=group(h,x,1.36,1.952,x<-1?.09:-.09);
    box(monitor,'#232445',0,0,0,1.017,.684,.105);
    box(monitor,'#0c1021',0,0,.059,.941,.577,.022,true);
    const display=group(editors,x,1.36,1.952,monitor.rotation.y);
    box(display,'#152145',0,0,.059,.941,.577,.031,true);
    for(let j=0;j<6;j++) {
      const w=range(.24,.58);
      box(display,choose(['#65efff','#eeddfd','#f982b3','#f8d884']),w/2-.382+(j%3)*.06,.204-j*.08,.081,w,.031,.012,true);
    }
    box(monitor,'#2e2542',0,-.382,0,.074,.154,.067);
  }
  box(h,wood,-.632,.936,1.9,2.95,.147,.58);
  box(h,'#ec9641',-.62,.886,2.212,2.868,.054,.025);
  cylinder(h,'#ffe6aa',.514,1.09,2.015,.093,.078,.16,9);
  box(h,beam,1.445,1.348,1.71,1.126,1.99,.218);
  // Keep the doorway separate from the baked house for animation and picking.
  const opening=group(entry,1.445,1.333,1.833);
  box(opening,'#fffde0',0,0,0,.944,1.892,.026,true);
  bake(opening);
  const door=group(entry,1.915,.404,1.883);
  box(door,'#994937',-.45,.917,0,.9,1.834,.07);
  for(let i=0;i<5;i++)box(door,wood,-.87+.209*i,.917,.041,.026,1.814,.023);
  box(door,beam,-.45,1.278,.05,.75,.784,.057);
  box(door,'#ffb340',-.45,1.278,.096,.647,.689,.037,true);
  box(door,wood,-.45,1.278,.125,.058,.735,.04);
  box(door,wood,-.45,1.278,.125,.693,.058,.04);
  for(const y of [.115,.76,1.773]) box(door,beam,-.45,y,.056,.888,.092,.039);
  rock(door,gold,-.742,.735,.131,.073,.073,.073,1,true);
  bake(door);
  door.rotation.y=.59;
  const spill=new T.BufferGeometry();
  spill.setAttribute('position',new T.Float32BufferAttribute([
    .981,.389,1.86, 1.47,.389,1.86, .51,.39,2.427, 1.62,.39,2.427,
    .31,.08,3.29, 1.86,.08,3.29
  ],3));
  spill.setIndex([0,1,2,1,2,3,2,3,4,3,4,5]);
  spill.setAttribute('color',new T.Float32BufferAttribute([1,1,.57,.96,1,1,.5,.92,1,.68,.12,.38,1,.71,.23,.63,1,.47,.08,0,1,.47,.08,0],4));
  const pool=new T.Mesh(spill,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  entry.add(pool);
  for(let j=0;j<4;j++) box(h,'#b86740',0,.273,1.817+j*.208,4.96,.208,.195);
  for(let j=0;j<3;j++) box(h,'#ad5d3c',1.368,.277-j*.096,2.505+j*.224,1.564,.13,.249);
  for(const x of [-2.27,2.253]){
    cylinder(h,wood,x,.599,2.21,.236,.166,.44,8);
    bush(h,x,.82,2.21,.414);
  }
  return {door,opening,pool,windows:bake(windows),editors:bake(editors)};
}

function mill(g) {
  const m=group(g,-4.912,0,-1.153,.19);
  cylinder(m,'#ffdbab',0,1.123,0,.515,.849,2.365,12);
  cylinder(m,wood,0,2.278,0,.712,.708,.183,12);
  cylinder(m,'#32787c',0,2.772,0,.048,.802,.936,12);
  cylinder(m,wood,0,.157,0,.921,.924,.315,12);
  for(const x of [-.835,.835]) box(m,wood,x,.39,0,.051,.43,.088);
  box(m,wood,0,.569,.777,.577,1.12,.137);
  box(m,'#ffbf60',0,.689,.863,.419,.721,.057,true);
  box(m,wood,0,.689,.896,.047,.751,.047);
  box(m,wood,0,.689,.896,.427,.044,.047);
  pole(m,wood,[0,2.29,0],[0,2.29,1.01],.109);
}
function blades(root){
  const g=group(root,-4.72,2.29,-.174,.19);
  const fan=group(g);
  for(let j=0;j<4;j++){
    const blade=group(fan);
    blade.rotation.z=j*Math.PI/2;
    box(blade,wood,0,.96,0,.066,1.94,.066);
    box(blade,'#ffdf9b',.166,1.212,0,.279,1.418,.054);
    for(let i=0;i<5;i++) box(blade,'#a95f42',.166,.528+i*.345,.043,.366,.027,.034);
    box(blade,'#f25b32',.168,1.767,.059,.28,.101,.025);
  }
  cylinder(fan,wood,0,0,0,.204,.204,.248).rotation.x=Math.PI/2;
  rock(fan,gold,0,0,.116,.148,.148,.11,1);
  return bake(fan);
}

function servers(g,lights){
  const s=group(g,4.858,.03,-1.08,-.49);
  box(s,'#494a70',0,.132,0,1.937,.264,1.669);
  for(let i=0;i<4;i++){
    const y=.534+i*.523;
    box(s,'#282543',0,y,0,1.504,.484,1.195);
    box(s,'#68658d',0,y+.134,0,1.584,.157,1.229);
    box(s,'#322e56',0,y,.62,1.398,.366,.074);
    for(let j=0;j<6;j++) box(s,'#111634',-.104+.116*j,y,.667,.055,.248,.025);
    for(let j=0;j<2;j++) rock(s,j?'#ffbd59':'#75ffcc',-.531+j*.17,y,.67,.054,.054,.038,1,true);
    box(s,'#73eefd',.794,y,0,.021,.074,1.018,true);
  }
  cylinder(s,'#c6b3cc',0,2.663,0,.114,.178,.703);
  const dish=group(s,0,3.014,0);
  dish.rotation.z=.85;
  cylinder(dish,'#b6bfe2',0,0,0,.735,.241,.461,14);
  cylinder(dish,'#e1e9ff',0,.223,0,.686,.648,.047,14);
  for(let j=0;j<3;j++) pole(dish,slate,[Math.sin(2.094*j)*.574,.2,Math.cos(j*2.094)*.574],[0,.897,0],.034);
  rock(dish,'#6ff8ff',0,.887,0,.116,.121,.11,1,true);
  pole(s,slate,[.628,2,0],[.628,3.417,0],.039);
  rock(s,'#ff564c',.628,3.43,0,.09,.09,.09,1,true);
  lights.push([5.359,3.457,-.77,1.23,'#ff3948',.8]);
}
function mailbox(g,lights) {
  const m=group(g,3.67,.032,2.516,-.389);
  cylinder(m,wood,0,.653,0,.108,.142,1.32,8);
  box(m,beam,0,1.168,0,1.13,.122,1.213);
  box(m,'#e53946',0,1.443,0,.982,.485,1.167);
  cylinder(m,'#ec3b3f',0,1.71,0,.49,.49,1.172,18).rotation.x=Math.PI/2;
  box(m,'#ffbd47',0,1.224,.61,1,.057,.09);
  box(m,'#802840',0,1.887,.603,.61,.077,.044);
  box(m,'#ffedb0',0,1.55,.627,.619,.365,.045,true);
  for(const d of [-1,1]) pole(m,'#b63146',[.297*d,1.704,.658],[0,1.505,.658],.019);
  pole(m,wood,[.516,1.38,.267],[.516,2.62,.267],.04);
  box(m,'#ff6337',.717,2.481,.26,.439,.284,.064);
  rock(m,gold,.52,1.48,.343,.117);
  lights.push([3.437,1.692,3.1,1.26,'#ff9541',.35]);
}

function stream(g) {
  const path=[[-3.38,-2.8,.12],[-3.17,-2.1,.344],[-3.27,-1,.46],[-3.45,.24,.528],[-3.4,1.62,.643],[-2.38,2.4,.79],[-2.016,3.45,.713],[-2.07,4.57,.72]];
  for(let i=0;i<path.length-1;i++) {
    const [x,z,r]=path[i], [X,Z,R]=path[i+1];
    for(let j=0;j<9;j++) {
      const point=(u,v)=>[u+v*(j/4.5-1),.049,u===x?z:Z];
      const a=point(x,r),b=point(X,R);
      quad(g,choose(['#28bec8','#39c6d0','#48cad5','#33b6cf']),a,b,[b[0]+R*.23,.048,Z],[a[0]+r*.23,.048,z],true);
    }
    for(let j=0;j<9;j++) {
      const u=rand();
      box(g,'#aefffb',x+(X-x)*u+range(-r*.68,r*.68),.068,z+(Z-z)*u,range(.065,.23),.012,.018,true);
    }
    for(const side of [-1,1])for(let j=0;j<5;j++){
      const u=j/5;
      rock(g,choose(['#686689','#948a98','#d79d84','#5e647c']),x+(X-x)*u+side*(r+(R-r)*u+.078),.045,z+(Z-z)*u,.176,range(.07,.231),.187);
    }
  }
  for(let i=0;i<10;i++){
    const x=-4.743+i*.281, y=.383-.112*Math.pow((i-4.5)/4.5,2);
    box(g,'#bc693f',x,y,.745,.273,.135,1.079);
    if(i%3===0){
      for(const d of [-1,1]) {
        box(g,wood,x,y+.247,.745+d*.48,.122,.651,.113);
        if(i!==0) pole(g,'#824538',[x,y+.474,.745+d*.48],[x-.843,y+.474,.745+d*.48],.053);
      }
    }
  }
  // A narrowing curtain of water falls away to mist.
  for(let j=0;j<15;j++){
    const x=-2.08+(j-7)*.099, z=4.46+range(.04,.13);
    const low=range(-3.88,-3.1);
    const c=choose(['#2db1dd','#5ee9f9','#67e5fd','#43d6f2','#73f4fa']);
    quad(g,c,[x-.053,.052,4.526],[x+.053,.052,4.526],[x+.053,-.19,z+.135],[x-.053,-.19,z+.135],true);
    const ribbon=new T.PlaneGeometry(.11,.19-low);
    const colors=[];
    const tint=new T.Color(c);
    for(let n=0;n<4;n++) colors.push(tint.r,tint.g,tint.b,n<2?1:0);
    ribbon.setAttribute('color',new T.Float32BufferAttribute(colors,4));
    const fall=new T.Mesh(ribbon,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
    fall.position.set(x,(low-.168)*.5,z+.145);
    fall.rotation.x=-.054;
    g.parent.add(fall);
    rock(g,'#b9fffa',x,.045,4.528,.158,range(.078,.134),.126,1,true);
  }
}

function path(g,points) {
  for(let j=0;j<points.length-1;j++) {
    const [x,z]=points[j],[X,Z]=points[j+1];
    const steps=Math.ceil(Math.hypot(x-X,z-Z)/.324);
    for(let i=0;i<steps;i++){
      const a=Math.atan2(X-x,Z-z),u=i/steps;
      const p=rock(g,choose(['#e3b471','#db9d57','#ebc388']),x+u*(X-x),.029,z+u*(Z-z),range(.44,.59),.049,.222,1);
      p.rotation.y=a+range(-.13,.13);
    }
  }
}

export function buildIsland(root) {
  const g=group(root), lights=[];
  ground(g);
  path(g,[[1,1.59],[1.16,2.184],[1.89,2.692],[3.368,2.682],[4.397,1.542],[4.735,.079]]);
  path(g,[[1.05,2.1],[-.182,2.232],[-1.773,1.652],[-2.261,.821]]);
  const entry=studio(g,lights);
  mill(g);
  servers(g,lights);
  mailbox(g,lights);
  stream(g);
  for(const [x,z,h,c] of [[-5.86,-1.737,2.52,1],[-3.759,-2.64,3,0],[-2.794,-2.55,3.93,1],[-2.825,-1.11,1.868,2],[2.754,-2.91,3.857,1],[3.984,-2.639,3.338,0],[5.816,-1.674,2.74,1],[6.134,.256,2.634,0],[6.24,1.36,1.407,2],[5.33,2.158,1.8,1],[-6.518,-.31,1.641,0],[-6.015,1.386,1.583,0],[-4.66,2.163,1.022,2]]) pine(g,x,0,z,h,c);
  blossom(g,-5.633,1.055,2.41,pink);
  blossom(g,3.11,.21,2.84,pink);
  for (const [x,z,s,p] of [[-6.542,.462,.988,teal],[4.31,.84,.681,lilac],[-5.32,1.961,1.034,teal],[-1.076,3.477,.693,teal],[1.108,3.652,.713,pink],[2.95,3.003,.684,teal],[-3.873,2.843,.701,lilac],[5.618,.31,1.191,teal],[4.81,2.266,.904,teal],[-2.243,.144,.676,teal],[2.363,.99,.578,teal]]) bush(g,x,.063,z,s,p);
  for(let j=0;j<520;j++) {
    const a=rand()*TAU,r=Math.sqrt(rand());
    const x=6.964*r*Math.cos(a),z=4.309*r*Math.sin(a);
    if(z<1.32&&Math.abs(x)<2.466||Math.abs(x+3)<1&&z<2.35||Math.abs(x+2)<1&&z>2.1||z>1.53&&z<3.03&&x>-2.62&&x<4.4||x>3.9&&x<5&&z<1.86)continue;
    const size=range(.056,.154);
    if(j%6===0){
      pole(g,'#416b43',[x,.03,z],[x,.193,z],.019);
      rock(g,choose(['#fff4ab','#ffbe2e','#ff7c4a','#ffc6e4']),x,.219,z,size*.65,size*.68,size*.65,0,true);
    } else {
      const c=choose(['#cce247','#9ec943','#68a24a','#48894d']);
      tri(g,c,[x-.035,.023,z],[x+.042,.027,z],[x+.068,size+.036,z+.035]);
    }
  }
  // Split rail fence and the lights marking the path to the studio.
  for (const side of [-1,1]) {
    for(let i=0;i<5;i++){
      const x=side*(3.606+.631*i),z=3.807-.34*i;
      box(g,wood,x,.322,z,.128,.658,.132);
      if(i>0) for(const y of [.185,.474]) pole(g,'#985837',[x,y,z],[x-side*.631,y,z+.34],.064);
    }
  }
  for(const [x,z] of [[-4.778,1.348],[-2.14,.206],[-.493,3.174],[2.743,2.016],[5.338,1.2]]){
    cylinder(g,beam,x,.399,z,.051,.073,.773);
    cylinder(g,'#32304c',x,.84,z,.163,.15,.072,6);
    cylinder(g,'#ffdc74',x,1.034,z,.146,.136,.363,6,true);
    cylinder(g,beam,x,1.3,z,.035,.223,.17,6);
    lights.push([x,1.02,z,1.57,'#ff9d37',.84]);
  }
  for(const [from,to] of [[[-5.1,1.75,.257],[-2.68,2.17,.871]],[[2.187,2.07,1.174],[5.992,1.951,.916]]]){
    let last;
    for(let i=0;i<=10;i++){
      const t=i/10;
      const p=from.map((n,k)=>n+(to[k]-n)*t-(k===1?.394*Math.sin(t*Math.PI):0));
      if(last) pole(g,beam,last,p,.014);
      rock(g,bulb,...p,.051,.076,.051,1,true);
      if(i%2===0) lights.push([...p,.624,'#ff913a',.53]);
      last=p;
    }
  }
  bake(g);
  return {fan:blades(root), lights, ...entry, terrain:g};
}

export function tinyIsland(parent,x,y,z,size) {
  const g=group(parent,x,y,z);
  g.scale.setScalar(size);
  rock(g,'#544478',0,-.45,0,1.62,.86,1.31);
  rock(g,'#443567',.214,-.993,0,.731,.977,.78);
  rock(g,'#76b99e',0,.006,0,1.524,.41,1.27,1);
  for(let i=0;i<10;i++) {
    const a=i*TAU/10;
    rock(g,i%2?'#444174':'#514880',Math.sin(a)*1.02,-.527,Math.cos(a)*.865,.458,range(.39,.894),.381);
  }
  bush(g,-.16,.26,.617,.473);
  bush(g,.753,.18,.44,.354,lilac);
  pine(g,-.42,.17,0,2.08,0);
  pine(g,.41,.277,.027,1.467,1);
  pine(g,.78,.178,-.45,.868,2);
  rock(g,'#695797',-1.012,-1.098,.24,.162,.219,.233);
  return bake(g);
}
