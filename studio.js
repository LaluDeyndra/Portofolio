import * as T from './assets/lib/three.module.min.js';
import {object,box,rock,torus,pole,group,cylinder,tri,codeMark,randomSource,bake,TAU} from './models.js';

const rnd=randomSource(501);
const ink='#242038', oak='#be6848', cedar='#82403e', walnut='#562e3e', brass='#e89239';
const paper='#ffdfa4', bulb='#ffed9b', teal='#277385', black='#171b33';
const bookColors=['#c44e41','#539a91','#fdb450','#4a638e','#e7b483','#b13b62'];
const choose=a=>a[Math.floor(rnd()*a.length)];

// Soft forms share a small indexed mesh before the room is baked.
const ovalShape=new T.SphereGeometry(1,24,16);
function oval(g,color,x,y,z,rx,ry,rz,light=false){
  const o=object(g,ovalShape,color,x,y,z,light);
  o.scale.set(rx,ry,rz);
  return o;
}
function curve(g,color,points,r,lit=false,closed=false){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed);
  const geo=new T.TubeGeometry(path,Math.max(10,points.length*3),r,6,closed);
  return object(g,geo,color,0,0,0,lit);
}
function fabric(g,color,w,h,d){
  const shape=new T.SphereGeometry(1,32,16);
  const attr=shape.attributes.position;
  const round=v=>Math.sign(v)*Math.abs(v)**.48;
  for(let i=0;i<attr.count;i++){
    const x=round(attr.getX(i)),y=round(attr.getY(i)),z=round(attr.getZ(i));
    attr.setXYZ(i,x*w/2,y*h/2,z*d/2);
  }
  shape.computeVertexNormals();
  return object(g,shape,color,0,0,0);
}
function surface(g,color,cols,rows,vertex){
  const p=[],indices=[];
  for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
    p.push(...vertex(col/cols,row/rows));
    if(col===0||row===0)continue;
    const d=row*(cols+1)+col,b=d-cols-1;
    indices.push(b-1,b,d,d,d-1,b-1);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return object(g,geometry,color,0,0,0);
}

function plant(g,x,y,z,size,shade=paper,kind='fern') {
  const pot=group(g,x,y,z);
  pot.scale.setScalar(size);
  cylinder(pot,shade,0,.043,0,.377,.326,.086,24);
  cylinder(pot,shade,0,.315,0,.371,.272,.497,24);
  cylinder(pot,shade,0,.558,0,.398,.398,.088,24);
  cylinder(pot,'#4a2a32',0,.605,0,.349,.349,.018,24);
  cylinder(pot,'#e59555',0,.46,0,.362,.352,.036,24);
  cylinder(pot,shade===teal?'#71d7c9':paper,0,.132,0,.3,.294,.021,24);
  for(let i=0;i<7;i++){
    const a=i*TAU/7;
    rock(pot,i%2?'#9b614b':'#d99568',.265*Math.cos(a),.621,.265*Math.sin(a),.044,.031,.047);
  }
  const palette=kind==='aloe'?['#2e7f75','#57b7a0','#7bcc98','#38857a']:
    ['#39835f','#60b56c','#b2d75f','#368563','#67ad44'];
  const aloe=kind==='aloe', count=aloe?15:10;
  for(let j=0;j<count;j++){
    const leaf=group(pot,0,.61,0,j*2.4);
    const f=j/count;
    const spread=(aloe?.414:.642)*(1-f*.81);
    const h=(aloe?.275:.47)+f*(aloe?.518:.91)+rnd()*.15;
    const base=aloe?0:.23;
    const stem=t=>[0,t*(h+spread*(1-t)*(aloe?.615:2.16)),(aloe?.134:.045)*(1-f)+spread*Math.pow(t,1.32)];
    if(base)curve(leaf,'#427737',[stem(0),stem(.16),stem(base+.14)],.018);
    const tone=choose(palette);
    surface(leaf,tone,4,9,(u,v)=>{
      const t=base+v*(1-base),[,y,z]=stem(t);
      const w=(aloe?.146:.183)*Math.sin((aloe?.88:.022)+v*(aloe?2.254:3.107))**.74*(2*u-1);
      return [w,y+Math.abs(w)*.28,z-Math.abs(w)*.45];
    });
    if(!aloe)curve(leaf,'#a0d96b',[base,.45,.6,.78].map(stem),.009);
  }
}
function curtains(g) {
  const edge=2.39, middle=.226;
  pole(g,brass,[-4.236,5.099,middle-edge-.32],[-4.236,5.099,middle+edge+.32],.038);
  for(const side of [-1,1]){
    pole(g,walnut,[-4.655,5.099,middle+side*2.573],[-4.236,5.099,middle+side*2.573],.051);
    oval(g,brass,-4.236,5.099,middle+side*(edge+.32),.098,.098,.113);
    // A gathered waist and pleated hem, suspended from individual brass rings.
    const fold=(u,v)=>{
      const tie=Math.pow(Math.abs(v-.68)/.68,1.25);
      const width=.314+tie*.926;
      const z=middle+side*(edge+.067-(u-.5)*width-.277*tie);
      const wave=Math.cos(u*TAU*5+v*.79);
      return [-4.235+(.048+.054*tie)*wave+.045*Math.sin(v*6),
        5.014-v*3.038+Math.pow(v,8)*(.04*wave+.061*u),z];
    };
    surface(g,'#b84455',50,18,fold);
    for(let i=0;i<6;i++){
      const [x,y,z]=fold(i/5,0);
      torus(g,brass,-4.236,5.086,z,.089,.014);
      pole(g,'#b84455',[-4.236,5.005,z],[x,y-.05,z],.032);
    }
    for(const u of [0,1])curve(g,'#ff9a70',Array.from({length:16},(_,i)=>fold(u,i/15)),.014);
    curve(g,'#ffab68',Array.from({length:41},(_,i)=>fold(i/40,.968)),.013);
    for(const v of [.66,.685]){
      const z=fold(.5,v)[2];
      curve(g,brass,Array.from({length:16},(_,i)=>[-4.269+.123*Math.cos(TAU*i/16),5.014-v*3.038,z+.213*Math.sin(TAU*i/16)]),.025,false,true);
    }
    const z=fold(.5,.68)[2]-.118*side;
    curve(g,brass,[[-4.155,2.974,z],[-4.046,2.873,z-.105*side],[-4.028,2.701,z-.105*side]],.017);
    cylinder(g,brass,-4.028,2.634,z-.105*side,.032,.079,.174,12);
  }
}
function books(g,x,y,z,count,s=1){
  for(let i=0;i<count;i++) {
    const w=(.093+rnd()*.118)*s,h=(.43+rnd()*.25)*s;
    box(g,choose(bookColors),x+w/2,y+h/2,z,w,h,.335*s);
    for(const v of [.2,.83])box(g,paper,x+w/2,y+h*v,z+.169*s,w*.83,.021*s,.016*s);
    x+=w+.013;
  }
}

function walls(g,glow){
  box(g,walnut,0,-.29,0,9.81,.54,7.42);
  box(g,ink,0,-.565,0,9.58,.154,7.19);
  box(g,brass,0,-.17,0,9.837,.038,7.45);
  for(let i=0;i<15;i++) {
    const z=i*.48-3.36,cut=rnd()*5-2.5;
    for(const [l,r] of [[-4.8,cut],[cut,4.8]])box(g,choose(['#b16650','#c67c52','#b97451','#b7674a']),(l+r)/2,0,z,r-l-.024,.126,.468);
  }
  box(g,'#44447a',0,2.73,-3.52,9.6,5.41,.21);
  box(g,'#564979',-4.72,2.74,0,.22,5.42,7.19);
  // Paneled walls with exposed hardwood framing.
  for(let i=0;i<35;i++)box(g,i%2?walnut:cedar,i*.272-4.59,.528,-3.365,.263,.97,.11);
  for(let i=0;i<26;i++)box(g,i%2?cedar:walnut,-4.57,.528,i*.27-3.32,.1,.97,.259);
  for(const y of [.108,1.043,5.387]){
    box(g,walnut,0,y,-3.418,9.72,.187,.362);
    box(g,walnut,-4.643,y,0,.386,.187,7.37);
    box(g,oak,0,y+.067,-3.218,9.76,.043,.022);
    box(g,oak,-4.438,y+.067,0,.026,.043,7.37);
  }
  for(const [x,z] of [[-4.645,3.46],[-4.537,-3.36],[4.67,-3.415]])box(g,walnut,x,2.74,z,.31,5.57,.338);
  // Recessed sunset window, raised to clear the reading bench.
  for(const z of [-1.944,.226,2.396])box(g,walnut,-4.455,3.376,z,.244,3.215,.135);
  for(const y of [1.843,3.399,4.934])box(g,walnut,-4.45,y,.226,.268,.136,4.489);
  for(const z of [-1.862,2.314])box(g,cedar,-4.483,3.379,z,.14,3.026,.036);
  box(g,oak,-4.307,1.79,.226,.563,.129,4.941);
  box(g,cedar,-4.29,1.692,.226,.438,.098,4.79);
  box(g,cedar,-4.349,3.093,.226,.073,.347,.388);
  for(const side of [-1,1]){
    box(g,brass,-4.309,3.092,.226+.126*side,.044,.196,.056);
    box(g,brass,-4.273,3.045,.226+.148*side,.054,.042,.117);
  }
  curtains(g);
  plant(g,-4.281,1.855,1.516,.541,teal,'aloe');
  plant(g,-4.282,1.855,-1.253,.421);
  // Code sign, hanging framed print and book shelf.
  box(g,walnut,.667,4.217,-3.216,2.229,1.276,.119);
  box(g,black,.667,4.217,-3.146,2.115,1.157,.03);
  codeMark(g,.667,4.217,-3.082,.84,'#8dffff');
  glow(.667,4.217,-2.944,2.46,'#2687ff',.69);
  const print=group(g,3.683,3.756,-3.271);
  box(print,walnut,0,0,0,1.21,1.73,.163);
  box(print,paper,0,0,.091,1.102,1.611,.035);
  box(print,'#d7725a',0,0,.137,.97,1.449,.023);
  cylinder(print,bulb,.101,.242,.16,.241,.241,.014,28,true).rotation.x=Math.PI/2;
  for(let j=0;j<3;j++)tri(print,['#693660','#325071','#322346'][j],[-.479,-.712,.18+j*.02],[.48,-.712,.18+j*.02],[j*.345-.373,.145-j*.161,.18+j*.02]);
  box(g,oak,-2.384,3.733,-3.006,3.042,.115,.723);
  books(g,-3.656,3.79,-3.007,9,1.11);
  plant(g,-1.49,3.79,-3.017,.558,paper,'aloe');
  for(const x of [-3.56,-1.255])pole(g,walnut,[x,3.27,-3.31],[x,3.698,-2.731],.054);
  // Fairy lights strung across the ceiling beams.
  let last;
  for(let i=0;i<=30;i++){
    const p=[i*.292-4.386,5.244-.325*Math.abs(Math.sin(i*Math.PI/15)),-2.819];
    if(last)pole(g,ink,last,p,.015);
    if(i%2===0){
      rock(g,bulb,p[0],p[1]-.065,p[2],.065,.102,.065,1,true);
      glow(p[0],p[1]-.065,p[2]+.06,.84,'#ff9438',.66);
    }
    last=p;
  }
}

function mouse(g){
  const m=group(g,1.563,1.625,-1.572,-.155);
  // Sculpt a sloping shell with a split between the buttons and a raised wheel.
  const section=(u,t)=>{
    const a=u*Math.PI, r=Math.sin(Math.PI*t)**.38;
    return [.182*r*(1+.125*Math.cos(t*TAU))*Math.cos(a),
      .052+(.097+.051*t)*Math.sin(a)*r,.616*(t-.5)];
  };
  surface(m,'#202338',24,18,(u,t)=>{
    const [x,y,z]=section(u,t);
    return [x,.052-(y-.052)*.37,z];
  });
  for(const half of [0,.5])surface(m,'#ffeacc',10,18,(u,t)=>section(half+u*.5,t));
  curve(m,ink,[.01,.07,.13,.19,.25,.32,.404,.489].map(t=>section(.5,t)),.01);
  curve(m,ink,Array.from({length:11},(_,i)=>section(i/10,.491)),.007);
  oval(m,ink,0,.158,-.129,.029,.03,.076);
  oval(m,'#56e7f2',0,.173,-.129,.018,.02,.058,true);
  curve(m,'#59cfff',Array.from({length:16},(_,i)=>{
    const [x,,z]=section(i/15,.83+.168*Math.sin(i/15*Math.PI));
    return [x,.054,z];
  }),.009,true);
}
function tower(scene,glow,shadow,displays){
  // A freestanding tower with separate feet, glass side, internals and fan frames.
  const pc=group(scene,3.86,.063,-1.925),leds=group(pc);
  for(const x of [-.32,.32])for(const z of [-.55,.55])
    cylinder(pc,ink,x,.063,z,.086,.104,.126,10);
  box(pc,black,0,1.032,0,.971,1.843,1.622);
  box(pc,'#323752',0,1.942,0,.957,.064,1.61);
  box(pc,'#303950',0,.156,.014,.976,.091,1.654);
  box(pc,'#1a2c52',.488,1.105,-.015,.028,1.447,1.441);
  for(const z of [-.63,.604])for(const y of [.487,1.742])
    cylinder(pc,'#748bab',.507,y,z,.024,.024,.017,10).rotation.z=Math.PI/2;
  box(pc,'#445579',.508,1.32,-.271,.016,.624,.52);
  for(let i=0;i<3;i++)box(leds,i===0?'#7963ed':'#729cf6',.52,1.325,.089+.094*i,.012,.497,.046,true);
  box(pc,ink,.517,.858,-.02,.04,.227,1.045);
  box(leds,'#57bffb',.545,.842,-.126,.014,.033,.775,true);
  for(let j=0;j<9;j++)box(pc,'#15182e',0,1.978,-.595+.117*j,.674,.01,.06);
  const rotors=[],halos=[];
  for(const y of [.612,1.381]){
    cylinder(pc,'#324971',0,y,.823,.37,.37,.064,28).rotation.x=Math.PI/2;
    torus(pc,'#353854',0,y,.863,.321,.029);
    torus(leds,'#64e8ff',0,y,.864,.321,.03,true);
    cylinder(pc,ink,0,y,.837,.286,.286,.072,24).rotation.x=Math.PI/2;
    const rotor=group(scene,pc.position.x,pc.position.y+y,pc.position.z+.881);
    for(let j=0;j<8;j++){
      const blade=group(rotor);
      blade.rotation.z=j*TAU/8;
      oval(blade,'#4081b5',.028,.172,0,.052,.106,.017).rotation.z=.433;
    }
    rotors.push(bake(rotor));
    cylinder(pc,'#82d4ee',0,y,.884,.081,.081,.031,16).rotation.x=Math.PI/2;
    halos.push(glow(3.86,y+.063,-.972,1.15,'#1678f1',.62));
  }
  for(let i=0;i<2;i++)box(pc,'#98aac9',-.275+i*.108,1.838,.825,.066,.026,.027);
  oval(pc,'#ffa44d',.32,1.839,.825,.043,.043,.021,true);
  oval(leds,'#bcfcff',.32,1.839,.826,.048,.048,.022,true);
  shadow(3.86,-1.925,1.972,2.46);
  displays.attach(leds);
  return {pc:bake(pc),rotors,halos};
}

function desk(g,screen,lampBulb,shadow,displays){
  const y=1.574;
  box(g,walnut,-.158,1.406,-2.008,6.218,.142,1.957);
  box(g,'#e49960',-.158,1.519,-2.008,6.32,.146,2.026);
  for(const x of [-2.678,2.348]){
    box(g,walnut,x,.738,-2.057,.961,1.309,1.62);
    for(let j=0;j<3;j++){
      box(g,oak,x,.319+j*.405,-1.207,.878,.361,.084);
      box(g,brass,x,.39+j*.405,-1.141,.322,.051,.088);
    }
    shadow(x,-2.07,2.254,3.547);
  }
  for(const [x,a] of [[-.821,.14],[1.429,-.16]]){
    const monitor=group(g,x,2.524,-2.428,a);
    box(monitor,ink,0,-.901,.016,.796,.061,.331);
    box(monitor,black,0,-.628,0,.147,.634,.118);
    box(monitor,black,0,0,0,2.211,1.351,.141);
    if(x>0){
      // Anchor the screen relative to its own bezel so both rotate together.
      monitor.updateWorldMatrix(true,false);
      screen.position.copy(monitor.localToWorld(new T.Vector3(0,.027,.099)));
      monitor.getWorldQuaternion(screen.quaternion);
    }
    // Leave dark glass in the bezel when the PC is asleep.
    box(monitor,'#0c1021',0,.027,.075,2.126,1.196,.008,true);
    const panel=group(monitor);
    box(panel,'#111d38',0,.027,.08,2.123,1.193,.021,true);
    box(panel,'#61ffe4',1.018,-.621,.081,.075,.019,.015,true);
    if(x<0){
      box(panel,'#284571',-.849,.023,.101,.403,1.18,.02,true);
      for(let j=0;j<12;j++){
        const w=.246+rnd()*.154;
        box(panel,'#98b7de',-.847,.464-j*.078,.12,w,.021,.02,true);
      }
      for(let j=0;j<14;j++){
        const w=.331+rnd()*.615;
        box(panel,choose(['#72effb','#ed85c5','#ecba63','#adabff','#8bf5be']),-.6+w/2+(j%4)*.086,.544-j*.078,.116,w,.034,.012,true);
        box(panel,'#9d8cfa',-.561+(j%4)*.086,.544-j*.078,.132,.108,.035,.016,true);
      }
    }
    displays.attach(panel);
  }
  // Mechanical keyboard and mouse.
  box(g,ink,.302,y+.04,-1.599,3.338,.029,.903);
  box(g,'#475577',.155,y+.114,-1.582,1.823,.12,.631);
  for(let i=0;i<5;i++)for(let j=0;j<14;j++){
    if(i===4&&j>3&&j<10)continue;
    const color=j===13||i+j===0?'#ff9458':j<2?'#98a8da':'#f4ead4';
    box(g,color,j*.126-.662,y+.194,-1.817+.114*i,.108,.056,.091);
  }
  box(g,teal,.144,y+.194,-1.361,.721,.054,.098);
  mouse(g);
  cylinder(g,cedar,-1.907,1.611,-1.526,.244,.25,.037,24);
  cylinder(g,paper,-1.907,1.844,-1.526,.161,.137,.432,24);
  cylinder(g,walnut,-1.907,2.06,-1.526,.136,.136,.012,24);
  torus(g,paper,-2.072,1.864,-1.526,.119,.028);
  torus(g,paper,-1.907,2.062,-1.526,.15,.012).rotation.x=Math.PI/2;
  plant(g,2.633,1.592,-1.538,.521,teal,'aloe');
  // Articulated task light.
  cylinder(g,ink,-2.786,1.645,-2.211,.285,.293,.1,14);
  pole(g,brass,[-2.79,1.637,-2.2],[-3.082,2.72,-2.198],.045);
  pole(g,brass,[-3.082,2.72,-2.198],[-2.441,3.022,-1.969],.045);
  for(const p of [[-2.79,1.71,-2.2],[-3.082,2.72,-2.198],[-2.441,3.022,-1.969]])rock(g,ink,...p,.092);
  const lamp=group(g,-2.383,2.872,-1.911);
  lamp.rotation.z=.527;
  cylinder(lamp,teal,0,0,0,.151,.395,.401,14);
  lamp.updateWorldMatrix(true,false);
  lampBulb.position.copy(lamp.localToWorld(new T.Vector3(0,-.202,0)));
  lamp.getWorldQuaternion(lampBulb.quaternion);
  torus(lamp,brass,0,-.198,0,.389,.021).rotation.x=Math.PI/2;
}

function furniture(g,shadow){
  // Woven rug and reading bench under the window.
  for(const [i,c] of ['#732b4c','#feae68','#ac4257','#ef8153','#922e52'].entries()){
    box(g,c,-.07,.09+i*.009,1.013,6.329-i*.153,.028,3.703-i*.137);
  }
  for(const side of [-1,1])for(let i=0;i<28;i++){
    box(g,paper,-3.081+.22*i,.104,1.013+1.922*side,.074,.022,.214);
    if(i%2===0)box(g,'#e69778',-2.86+.419*i/2,.153,1.013+side*1.46,.116,.013,.116).rotation.y=.785;
  }
  // Recessed shelving: each book sits on the shelf and faces the room.
  const bench=group(g,-3.942,0,.703,Math.PI/2);
  box(bench,walnut,0,.521,-.391,4.165,.831,.145);
  for(const x of [-2.032,-.677,.677,2.032])box(bench,cedar,x,.543,0,.096,.828,.989);
  for(const y of [.148,.914])box(bench,oak,0,y,0,4.248,.123,1.046);
  for(let i=0;i<3;i++){
    const row=group(bench,(i-1)*1.354-.56,.21,.244);
    let x=0;
    for(let j=0;j<7;j++){
      const w=.104+rnd()*.065,h=.421+rnd()*.195;
      box(row,choose(bookColors),x+w/2,h*.5,0,w,h,.362);
      for(const v of [.15,.75,.84])box(row,paper,x+w/2,h*v,.186,w*.86,.019,.01);
      x+=w+.012;
    }
  }
  const seat=group(bench,0,1.065,0);
  fabric(seat,'#d9705c',4.212,.209,1.042);
  for(const x of [-1.103,.629]){
    const pillow=group(bench,x,1.402,-.05);
    pillow.rotation.set(-.315,x<0?.16:-.124,x<0?.078:-.093);
    fabric(pillow,x<0?'#388a99':'#579daf',.893,.558,.354);
    const rim=Array.from({length:32},(_,i)=>{
      const a=i*TAU/32,sp=v=>Math.sign(v)*Math.abs(v)**.48;
      return [.437*sp(Math.sin(a)),.275*sp(Math.cos(a)),.038];
    });
    curve(pillow,'#a3e2ce',rim,.015,false,true);
    for(const y of [-.022,.022]){
      for(const s of [-1,1]){
        pole(pillow,'#dfedce',[0,y*5,.184],[s*.184,0,.175],.018);
      }
    }
  }
  shadow(-3.754,.761,2.671,5.1);
  plant(g,3.763,.063,.534,.928,'#de8145');
  plant(g,-3.793,.063,3.225,.673,paper,'aloe');
  shadow(3.763,.534,1.39,1.407);
  shadow(-3.793,3.225,1.14,.89);
  const chair=group(g,-.85,.174,.053,-.59);
  for(let j=0;j<5;j++){
    const x=Math.cos(j*1.257)*.649,z=Math.sin(j*1.257)*.649;
    pole(chair,ink,[0,.27,0],[x,.148,z],.064);
    rock(chair,black,x,.102,z,.106,.117,.1);
  }
  cylinder(chair,ink,0,.49,0,.108,.121,.752);
  box(chair,ink,0,.886,0,1.388,.199,1.13);
  fabric(group(chair,0,1.011,0),teal,1.432,.234,1.171);
  const back=group(chair,0,1.583,.53);
  back.rotation.x=.136;
  box(back,ink,0,0,0,1.354,1.255,.133);
  fabric(group(back,0,.092,0),teal,1.439,1.332,.281);
  fabric(group(back,0,.682,.045),'#55a9a4',1.016,.351,.288);
  codeMark(back,0,.083,.161,.377);
  for(const s of [-1,1]){
    box(chair,ink,.713*s,1.183,.068,.092,.539,.098);
    fabric(group(chair,.713*s,1.477,.092),ink,.179,.097,.789);
  }
  shadow(-.85,.31,2.929,2.698);
}

function curledCat(root){
  const bed=group(root,1.927,.155,1.5,.29);
  const fur='#ff9b42',cream='#ffe6b9',tabby='#c35629',linen='#d96550';
  cylinder(bed,walnut,0,.119,0,1.079,.902,.215,36).scale.z=.77;
  oval(bed,linen,0,.239,0,1.109,.201,.837);
  const rim=(y,r)=>Array.from({length:32},(_,i)=>[r*Math.cos(i*TAU/32),y,r*.746*Math.sin(i*TAU/32)]);
  curve(bed,'#ff9869',rim(.267,1.036),.115,false,true);
  curve(bed,'#ffdd9e',rim(.219,1.144),.019,false,true);
  for(let i=0;i<22;i++){
    const a=TAU*i/22;
    pole(bed,paper,[1.137*Math.cos(a),.281,.884*Math.sin(a)],
      [1.14*Math.cos(a+.123),.281,.885*Math.sin(a+.123)],.012);
  }
  bake(bed);
  const cat=group(bed,0,.395,0);
  const body=group(bed,.205,.441,-.035);
  oval(body,fur,0,.206,0,.661,.468,.551);
  // Conform the tapered markings to the back, without a raised tube.
  for(const [i,offset] of [-.18,.046,.278,.46].entries()){
    surface(body,tabby,5,18,(u,v)=>{
      const x=offset+(u-.5)*.107*Math.sin(.022+v*3.091)**.51+.016*Math.sin(v*TAU);
      const a=2.27-v*(i%2?1.93:1.628);
      const r=Math.sqrt(1-(x/.661)**2);
      return [x,.206+.473*r*Math.sin(a),.556*r*Math.cos(a)];
    });
  }
  bake(body);
  const chest=group(cat);
  oval(chest,cream,-.241,.107,.25,.432,.217,.32);
  bake(chest);
  const head=group(cat,-.409,.331,.178,.178);
  head.rotation.x=-.146;
  oval(head,fur,0,.012,0,.44,.383,.379);
  for(const i of [-1,0,1]){
    surface(head,tabby,4,11,(u,v)=>{
      const x=i*.121+(u-.5)*.073*Math.sin(.04+v*3.064)**.59;
      const a=.992-v*(i===0?.724:.543);
      const length=Math.sqrt(1-(x/.44)**2);
      return [x,.012+.388*length*Math.sin(a),.384*length*Math.cos(a)];
    });
  }
  const closed=group(head),eyes=group(head),paws=[];
  for(const s of [-1,1]){
    oval(head,cream,s*.109,-.108,.319,.144,.107,.082);
    oval(head,'#f57862',s*.283,-.066,.282,.06,.026,.017);
    oval(eyes,ink,s*.166,.027,.353,.062,.084,.033);
    oval(eyes,'#fffaf0',s*.166-.016,.057,.386,.017,.021,.01,true);
    curve(closed,ink,[[s*.078,.025,.38],[s*.16,.001,.354],[s*.227,.009,.325],[s*.274,.046,.289]],.019);
    curve(head,walnut,[[0,-.089,.4],[s*.043,-.127,.407],[s*.089,-.119,.406]],.009);
    for(const i of [-1,1])curve(head,cream,[[s*.191,-.109+i*.029,.383],[s*.322,-.11+i*.04,.39],[s*.514,-.1+i*.071,.334]],.006);
    const paw=group(cat,-.417+s*.159,.083,.505);
    paws.push(paw);
    oval(paw,cream,0,0,0,.151,.098,.153);
    for(const i of [-1,1])oval(paw,'#dc9260',.042*i,-.009,.148,.007,.026,.005);
  }
  oval(head,'#953d3b',0,-.067,.41,.051,.034,.034);
  // Bake only the rigid pieces. The ears and eyes now travel with the head.
  head.remove(closed,eyes);
  bake(head);
  head.add(bake(closed),bake(eyes));
  eyes.visible=false;
  for(const paw of paws)bake(paw);
  // A short foreleg connects the raised paw to the chest during a wave.
  const leg=group(cat,-.487,.103,.407);
  oval(leg,cream,0,.5,0,.105,.57,.098);
  bake(leg);
  const shoulderUp=new T.Vector3(0,1,0),reachVector=new T.Vector3();
  const ears=[-1,1].map(s=>{
    const ear=group(head,s*.26,.218,-.036);
    cylinder(ear,fur,0,.086,0,.025,.204,.359,8);
    tri(ear,'#fa8575',[-.12,.013,.162],[.117,.013,.162],[0,.218,.071]);
    ear.rotation.z=s*-.365;
    return bake(ear);
  });
  const yawn=group(head);
  oval(yawn,'#752d3c',0,-.154,.405,.051,.068,.022);
  bake(yawn);
  yawn.visible=false;
  const tail=group(cat,.727,.196,-.042);
  const stripes=group(tail,-.727,-.196,.042);
  const path=new T.CatmullRomCurve3([[.727,.196,-.042],[.821,.19,.244],[.641,.155,.44],[.302,.133,.583],[-.016,.11,.582]].map(p=>new T.Vector3(...p)));
  const parts=[0,.255,.36,.503,.606,.738,.818,1];
  for(let i=1;i<parts.length;i++){
    const points=Array.from({length:5},(_,j)=>path.getPointAt(T.MathUtils.lerp(parts[i-1],parts[i],j/4)).toArray());
    curve(stripes,i===7?cream:i%2?fur:tabby,points,.118);
  }
  oval(stripes,cream,-.017,.11,.582,.119,.118,.117);
  bake(tail);
  let action='',elapsed=0;
  return {
    bed,
    react(name){
      action=name;
      elapsed=0;
    },
    animate(t,dt,low){
      if(low)action='';
      elapsed+=dt;
      const f=action?elapsed/2.1:0;
      if(f>=1)action='';
      // Ease into the pose, hold it, then settle back onto the cushion.
      const pose=action?T.MathUtils.smoothstep(f,0,.19)*(1-T.MathUtils.smoothstep(f,.63,1)):0;
      const beat=pose*Math.sin(f*TAU*3);
      const wave=action==='wave',rub=action==='rub',knead=action==='knead';
      const look=action==='look',sleep=action==='sleep',stretch=action==='yawn';
      const lift=pose*(sleep?-.042:knead?.092:stretch?.243:.194);
      body.scale.y=1+.046*Math.sin(t*2.17)+lift*.52+(knead?.063*beat:0);
      chest.scale.y=1+lift*1.67;
      head.position.y=.331+lift+(rub||knead?.046*beat:0);
      head.position.x=-.409+(rub?.105*beat:0);
      head.rotation.x=-.146-pose*(stretch?.61:sleep?-.18:look?.39:.21);
      head.rotation.y=.178+(look?-.95:wave?.4:.18)*pose;
      head.rotation.z=(wave?.26:look?-.18:0)*pose+(rub?.35*beat:0);
      eyes.visible=(wave||look)&&pose>.32&&Math.abs(f-.46)>.025;
      closed.visible=!eyes.visible;
      yawn.visible=stretch&&pose>.43;
      ears[0].rotation.z=.365+beat*.18;
      ears[1].rotation.z=-.365+.216*Math.sin(t*16)*Math.max(0,Math.cos(t*.912))**32-beat*.22;
      tail.rotation.y=.049*Math.sin(t*1.53)+.12*beat;
      tail.rotation.z=-(pose+beat*.6)*(sleep?.055:.24);
      paws.forEach((paw,i)=>{
        const reach=(knead?.12*(pose+(i?beat:-beat)):stretch?.19*pose:0);
        const raise=wave&&!i?pose:0;
        paw.position.x=-.417+(i?1:-1)*.159-raise*.242-(i?0:beat*raise*.104);
        paw.position.y=.083+raise*.36+reach*.23;
        paw.position.z=.505+reach+raise*.15;
        paw.rotation.z=raise*.35;
      });
      leg.visible=wave&&pose>.01;
      if(leg.visible){
        reachVector.subVectors(paws[0].position,leg.position);
        leg.scale.y=reachVector.length();
        leg.quaternion.setFromUnitVectors(shoulderUp,reachVector.normalize());
      }
    }
  };
}

// Soft, tapered wisps. Each one follows its own curling air current.
function coffeeSteam(scene){
  const strands=Array.from({length:3},(_,i)=>{
    const geometry=new T.PlaneGeometry(1,1,1,18);
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`
        varying vec2 vUv;
        void main(){
          vUv=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 vUv;
        void main(){
          float a=sin(vUv.x*3.14159)*sin(pow(1.-vUv.y,.56)*3.14159);
          gl_FragColor=vec4(1.,.942,.851,.37*a*a);
        }`
    });
    const wisp=new T.Mesh(geometry,material);
    wisp.frustumCulled=false;
    wisp.position.set(-1.907+(i-1)*.065,2.065,-1.526);
    scene.add(wisp);
    return geometry.attributes.position;
  });
  return t=>strands.forEach((attr,i)=>{
    for(let j=0;j<attr.count;j+=2){
      const f=j/(attr.count-2),phase=i*2.077-t*1.964+f*9;
      const x=f*(.136*Math.sin(phase)+.112*Math.cos(t*1.09-f*4));
      const z=f*(.125*Math.cos(phase)+.094*Math.sin(t*1.37+f*6));
      const y=f*(.701+i*.099+.11*Math.cos(t*1.7+i));
      const r=.021+.081*f;
      attr.setXYZ(j,x-r,y,z+r*.47);
      attr.setXYZ(j+1,x+r,y,z-r*.47);
    }
    attr.needsUpdate=true;
  });
}

export function createStudio(soft,refresh,shadowSize){
  const scene=new T.Scene(),body=group(scene);
  function glow(x,y,z,size,color,opacity){
    const s=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,opacity,color,depthWrite:false,blending:T.AdditiveBlending}));
    s.scale.setScalar(size);
    s.position.set(x,y,z);
    scene.add(s);
    return s;
  }
  function shadow(x,z,w,d){
    const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:soft,color:0x1e0b2a,transparent:true,depthWrite:false,opacity:.91}));
    m.position.set(x,.17,z);m.rotation.x=-Math.PI/2;
    scene.add(m);
  }
  const screen=new T.Mesh(new T.PlaneGeometry(2.126,1.196),new T.MeshBasicMaterial());
  const lampBulb=new T.Mesh(new T.CylinderGeometry(.374,.374,.028,24),new T.MeshBasicMaterial({color:bulb}));
  walls(body,glow);
  const displays=group(scene);
  desk(body,screen,lampBulb,shadow,displays);
  const {pc,rotors,halos}=tower(scene,glow,shadow,displays);
  bake(displays);
  displays.add(screen);
  furniture(body,shadow);
  bake(body);
  const cat=curledCat(scene);
  shadow(1.933,1.54,3.524,2.914);
  const steam=coffeeSteam(scene);
  const loader=new T.TextureLoader(), cache=new Map();
  function picture(url){
    if(!cache.has(url)){
      const map=loader.load(new URL(url,import.meta.url).href,refresh);
      map.colorSpace=T.SRGBColorSpace;
      cache.set(url,map);
    }
    return cache.get(url);
  }
  // Use a small, aspect-correct view of the outside panorama in the window.
  const outside=document.getElementById('dusk');
  const pane=document.createElement('canvas');
  pane.width=560;pane.height=400;
  const w=Math.min(outside.width,outside.height*1.4),h=w/1.4;
  pane.getContext('2d').drawImage(outside,(outside.width-w)/2,(outside.height-h)*.87,w,h,0,0,560,400);
  const panorama=new T.CanvasTexture(pane);
  panorama.colorSpace=T.SRGBColorSpace;
  const windowPane=new T.Mesh(new T.PlaneGeometry(4.384,3.122),new T.MeshBasicMaterial({map:panorama}));
  windowPane.position.set(-4.578,3.387,.226);
  windowPane.rotation.y=Math.PI/2;
  scene.add(windowPane,lampBulb);
  const sky=new T.HemisphereLight(0xaabaff,0x9c74bb,1.12);
  const dusk=new T.DirectionalLight(0xffb276,1.85);
  dusk.position.set(-2.6,8,5.5);
  dusk.castShadow=true;
  dusk.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(dusk.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:24});
  dusk.shadow.bias=-.00025;
  dusk.shadow.normalBias=.018;
  const moon=new T.PointLight(0x85baff,8,8,2);
  moon.position.set(-3.784,3.331,.687);
  const computer=new T.PointLight(0x609fff,4,4.11);
  computer.position.set(.472,2.71,-1.291);
  const deskLamp=new T.PointLight(0xffac43,5,5.1);
  deskLamp.position.set(-2.172,2.544,-1.814);
  const sideLamp=new T.PointLight(0xff9d51,8,6.47);
  sideLamp.position.set(3.12,2.758,1.112);
  const halo=glow(-2.219,2.63,-1.732,1.77,'#ff9a29',.87);
  scene.add(sky,dusk,moon,computer,deskLamp,sideLamp);
  let powered=true,spin=1;
  const targets=[pc,cat.bed];
  return {
    scene,
    hit(ray){
      const hit=ray.intersectObjects(targets,true)[0];
      if(!hit)return null;
      // At sharp angles a plant or a chair may cover part of the target.
      const front=ray.intersectObject(body,true)[0];
      if(front&&front.distance<hit.distance)return null;
      return hit.object.parent===pc?'pc-switch':'pet-cat';
    },
    react:cat.react,
    power(on){
      powered=on;
      displays.visible=on;
      computer.intensity=on?4:0;
      for(const halo of halos)halo.visible=on;
      refresh();
    },
    light(on){
      dusk.intensity=on?1.85:.17;
      deskLamp.intensity=on?5:0;
      sideLamp.intensity=on?8:0;
      sky.intensity=on?1.12:.58;
      halo.visible=on;
      lampBulb.material.color.set(on?bulb:'#6a5261');
      refresh();
    },
    show(id){
      screen.material.map=picture('./assets/previews/'+id+'.webp');
      screen.material.needsUpdate=true;
      refresh();
    },
    animate(t,dt,low){
      // Let the rotors coast to a stop independently of the LEDs.
      spin=low?Number(powered):T.MathUtils.damp(spin,Number(powered),powered?7:3.8,dt);
      if(!low&&spin>.01)for(const fan of rotors)fan.rotation.z-=dt*spin*4.6;
      cat.animate(t,dt,low);
      steam(t);
    }
  };
}
