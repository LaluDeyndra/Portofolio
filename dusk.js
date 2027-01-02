// Paint one twilight panorama at the viewport's aspect ratio, independent of the orbit camera.
(() => {
  'use strict';
  const canvas=document.getElementById('dusk');
  const ctx=canvas.getContext('2d',{alpha:false});
  const stars=document.getElementById('stars');
  let seed;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

  function gradient(y1,y2,stops){
    const g=ctx.createLinearGradient(0,y1,0,y2);
    for(const [t,c] of stops)g.addColorStop(t,c);
    return g;
  }
  function glow(x,y,rx,ry,color){
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(rx,ry);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+'00');
    ctx.fillStyle=g;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  function dot(x,y,r,color){
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fill();
  }
  function sky(width,portrait){
    ctx.fillStyle=gradient(0,1000,[
      [0,'#0c1837'],[.19,'#1d3470'],[.36,'#425da9'],[.493,'#8984cc'],
      [.59,'#ec8eaf'],[.669,'#ffbd91'],[.735,'#ffdaab'],[1,'#575d9c']
    ]);
    ctx.fillRect(0,0,width,1000);
    glow(width*.14,681,width*.57,233,'#ffca7255');
    glow(width*.232,686,width*.299,113,'#ffedaddf');
    glow(width*.93,633,width*.32,180,'#ffb27c70');
    glow(width*.62,355,width*.51,348,'#567fc345');

    // Stars are fixed to the sky. Leave some breathing room around the name.
    seed=233;
    const smallLights=document.createDocumentFragment();
    for(let i=0;i<width*.142;i++){
      const x=rand(),y=rand()*.51;
      if(Math.abs(x-.5)<(portrait?.43:.218)&&y<(portrait?.26:.21))continue;
      const size=.33+rand()**4*1.08;
      if(size>1.15&&i%2){
        const point=document.createElement('i');
        point.style.cssText='left:'+x*100+'%;top:'+y*100+'%;--size:'+size*1.51+'px;animation-delay:-'+rand()*12+'s';
        smallLights.append(point);
      }else{
        ctx.globalAlpha=(1-y*1.66)*(.35+rand()*.58);
        dot(x*width,y*1000,size,'#e3ecff');
      }
    }
    ctx.globalAlpha=1;
    for(let i=0;i<46;i++){
      const point=document.createElement('i');
      point.className='indoor';
      point.style.cssText='left:'+rand()*100+'%;top:'+rand()*80+'%;--size:'+(1+rand()*1.8)+'px;animation-delay:-'+rand()*9+'s';
      smallLights.append(point);
    }
    stars.replaceChildren(smallLights);
    const mx=width*(portrait?(width<800?.726:.864):.773);
    const my=portrait?(width<800?122:186):207;
    const r=portrait?13:24;
    glow(mx,my,r*5.8,r*5.8,'#b6d5ff28');
    glow(mx,my,r*1.95,r*1.95,'#ffe1ac33');
    ctx.save();
    ctx.translate(mx,my);
    ctx.rotate(-.39);
    ctx.scale(r,r);
    ctx.fillStyle='#ffedc5';
    ctx.beginPath();
    ctx.arc(0,0,1,Math.PI*.16,Math.PI*1.66);
    ctx.bezierCurveTo(-.43,-.33,-.096,.66,.876,.482);
    ctx.fill();
    ctx.restore();
  }

  // Broad, tapered cirrus streaks. The lit lower edges face the sunset.
  function cirrus(x,y,w,h,top,edge){
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(x<0?.057:-.04);
    ctx.scale(w/500,h/52);
    const path=new Path2D('M0 40 Q58 38 100 32 Q141 19 173 25 Q194 10 217 14 Q255 -3 284 9 Q314 9 340 19 Q371 17 394 28 L500 37 Q395 34 322 37 L378 42 Q281 39 189 45 L233 46 Q138 51 56 47 L126 41 Z');
    ctx.fillStyle=gradient(5,49,[[0,top],[.8,edge],[1,edge]]);
    ctx.fill(path);
    ctx.fillStyle=edge;
    ctx.fill(new Path2D('M30 53 L178 53 121 55 Z M350 48 L484 46 441 49 Z M430 29 L493 31 469 32 Z'));
    ctx.restore();
  }
  function clouds(w){
    cirrus(-w*.12,369,w*.365,33,'#b99bdb08','#bfa0db52');
    cirrus(w*.748,329,w*.39,40,'#ad92d00d','#bc9dd95a');
    cirrus(w*.684,374,w*.237,12,'#b99ad809','#d0a2dd45');
    cirrus(-w*.19,466,w*.508,52,'#ce98cf35','#f7adc187');
    cirrus(w*.043,531,w*.263,14,'#eea9c13b','#ffbbb091');
    cirrus(w*.765,469,w*.27,19,'#cd8dbc39','#ffaeae82');
    cirrus(w*.7,533,w*.469,47,'#d98fb650','#ffbc9fbd');
    cirrus(-w*.058,572,w*.351,33,'#e48daf4a','#ffc394cf');
    cirrus(w*.711,603,w*.281,14,'#f79c9d45','#ffda9fb3');
    cirrus(w*.068,642,w*.278,18,'#f7a68d1f','#ffcb8bd4');
  }

  // A broken ridgeline, using the same seed at every resolution.
  function ridge(points,roughness,paint,profile){
    const path=new Path2D();
    function split(a,b,depth){
      if(!depth){
        path.lineTo(...b);
        if(profile){
          for(let x=Math.ceil(a[0]);x<b[0];x++){
            profile[x]=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
          }
        }
        return;
      }
      const d=(rand()-.5)*roughness*Math.sqrt(b[0]-a[0]);
      const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2+d];
      split(a,mid,depth-1);
      split(mid,b,depth-1);
    }
    path.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)split(points[i-1],points[i],5);
    path.lineTo(1600,1150);
    path.lineTo(0,1150);
    path.closePath();
    ctx.fillStyle=paint;
    ctx.fill(path);
    return path;
  }
  function landscape(width,portrait){
    seed=852;
    ctx.save();
    ctx.scale(width/1600,1);
    if(portrait){ctx.translate(0,358);ctx.scale(1,.61);}
    ridge([[0,590],[107,642],[188,633],[307,675],[436,633],[643,702],[987,701],[1176,637],[1249,661],[1366,613],[1434,641],[1580,552],[1600,560]],1.05,
      gradient(540,749,[[0,'#a875a7'],[1,'#f7bba4']]));
    const peak=ridge([[0,678],[65,656],[133,638],[203,596],[226,587],[252,592],[304,641],[352,667],[508,713],[781,773],[1037,741],[1226,706],[1398,656],[1458,620],[1519,595],[1538,596],[1571,616],[1600,617]],.77,
      gradient(578,774,[[0,'#705e99'],[.54,'#ab81a9'],[1,'#ffc7b6']]));
    ctx.save();
    ctx.clip(peak);
    ctx.fillStyle=gradient(585,719,[[0,'#fba8a598'],[1,'#f7b0a002']]);
    ctx.fill(new Path2D('M209 591 L231 590 251 619 228 608 263 650 286 662 309 694 326 697 379 729 510 744 407 658 225 545 Z M1519 579 1507 610 1467 633 1476 632 1422 673 1436 670 1340 738 1231 695 1392 618 Z'));
    ctx.fillStyle='#5759954d';
    ctx.fill(new Path2D('M231 589 213 599 198 619 174 628 151 650 177 635 210 626 185 649 223 627 218 642 237 619 Z M1531 595 1540 617 1566 635 1542 625 1556 653 1520 622 1511 619 Z'));
    ctx.restore();
    glow(380,710,444,106,'#ffd99dac');
    ridge([[0,641],[63,679],[105,691],[146,686],[243,738],[319,724],[451,749],[786,812],[1136,748],[1255,718],[1329,733],[1418,696],[1451,674],[1517,671],[1600,626]],1.1,
      gradient(630,838,[[0,'#494e89'],[.5,'#806ba3'],[.88,'#dc98af'],[1,'#ffb69b']]));
    glow(1317,768,472,74,'#ffb9a358');
    ridge([[0,730],[87,742],[125,778],[182,764],[206,773],[272,756],[332,777],[478,784],[637,832],[792,866],[1140,796],[1282,761],[1349,773],[1447,749],[1533,711],[1600,697]],1.23,
      gradient(682,920,[[0,'#363d78'],[.43,'#57538e'],[.76,'#9574a2'],[1,'#ba809a']]));
    ctx.restore();
  }

  // Broken tree lines give the near slopes a different silhouette from the peaks.
  function evergreens(profile,paint,width){
    ctx.fillStyle=paint;
    for(let edge=0;edge<2;edge++){
      for(let i=0;i<118;i++){
        const d=rand()**1.3,x=edge?1600-d*424:d*424;
        const y=profile[Math.floor(x)]+2;
        const h=(1-d*.82)*(rand()*39+8),size=h*1600/width*.23;
        ctx.beginPath();
        for(let j=1;j<=3;j++){
          const span=size*(.36+j*.21),base=y-h*(3-j)*.268;
          ctx.moveTo(x,base-h*.505);
          ctx.lineTo(x-span,base+.8);
          ctx.lineTo(x+span,base+.8);
        }
        ctx.fill();
      }
    }
  }
  function valley(width,portrait){
    // Staggered strings of warm windows and street lights in the valley.
    seed=947;
    for(let i=0;i<width*.053;i++){
      const x=width*rand(),y=(portrait?837:813)+rand()*74-39*Math.abs(x/width-.5);
      const slope=rand()*.37-.185;
      const bulbs=2+rand()*10;
      glow(x,y,27,9,'#ff9d4124');
      for(let j=0;j<bulbs;j++){
        const px=x+rand()*47-24,py=y+slope*(px-x)+rand()*9;
        const size=.46+rand()**2*1.53;
        if(size>1.65)glow(px,py,7,7,'#ffbd5977');
        dot(px,py,size,j%3?'#ffbd6ec9':'#ffefd6b2');
      }
    }
    ctx.save();
    ctx.scale(width/1600,1);
    if(portrait){ctx.translate(0,291);ctx.scale(1,.68);}
    ridge([[0,755],[65,781],[95,777],[233,837],[313,836],[391,867],[551,838],[744,889],[883,875],[1069,860],[1139,832],[1238,845],[1314,816],[1395,818],[1509,774],[1535,753],[1600,744]],1.38,
      gradient(746,993,[[0,'#272e60'],[.64,'#39386c'],[1,'#434175']]));
    const forest=gradient(819,1000,[[0,'#191f48'],[1,'#121a39']]);
    const profile=new Float32Array(1600);
    ridge([[0,816],[100,868],[174,853],[278,887],[375,881],[558,902],[631,944],[897,915],[1237,881],[1387,853],[1472,884],[1600,810]],.76,forest,profile);
    evergreens(profile,forest,width);
    ctx.restore();
    ctx.fillStyle=gradient(804,1000,[[0,'#121d4500'],[1,'#0b1339a1']]);
    ctx.fillRect(0,804,width,196);
  }

  // A small flock above the western ridge.
  function birds(width,portrait){
    const flock=[[0,0,1],[18,-13,.73],[35,-9,.51],[-19,11,.59],[-29,4,.4]];
    ctx.save();
    ctx.translate(width*.123,portrait?651:498);
    ctx.scale(portrait?.55:1,portrait?.55:1);
    ctx.fillStyle='#404578';
    for(const [x,y,s] of flock){
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate((rand()-.5)*.64);
      ctx.scale(s,s);
      ctx.fill(new Path2D('M-10 -3 Q-4 -4 0 -.8 Q5 -5 10 -4 Q4 -2 0 2 Q-4 -1 -10 -3Z'));
      ctx.restore();
    }
    ctx.restore();
  }

  function paint(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const resolution=Math.min(devicePixelRatio,2,Math.sqrt(3800000/(w*h)));
    canvas.width=Math.round(w*resolution);
    canvas.height=Math.round(h*resolution);
    const width=1000*w/h,portrait=w/h<1;
    ctx.setTransform(canvas.width/width,0,0,canvas.height/1000,0,0);
    sky(width,portrait);
    clouds(width);
    landscape(width,portrait);
    valley(width,portrait);
    birds(width,portrait);
  }
  paint();
  let timer;
  window.addEventListener('resize',()=>{
    clearTimeout(timer);
    timer=setTimeout(paint,120);
  });
})();
