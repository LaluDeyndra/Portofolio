// A small WebGL illustration. All parts share a single mesh and shader.
(() => {
  const stage = document.querySelector('#computer');
  const canvas = stage.querySelector('canvas');
  const poster = stage.querySelector('img');
  // Preserve the tap interaction on devices where WebGL is unavailable.
  function usePoster() {
    canvas.hidden = true;
    stage.classList.add('poster');
    const describe = () => {
      stage.setAttribute('aria-label',document.documentElement.lang === 'id' ?
        'Klik untuk mengubah ekspresi komputer' : "Click to change the computer's expression");
    };
    describe();
    new MutationObserver(describe).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
    stage.addEventListener('click', () => {
      const heart = poster.src.endsWith('computer-heart.webp');
      poster.src = heart ? './assets/img/computer.webp' : './assets/img/computer-heart.webp';
    });
  }
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return usePoster();

  const vertexSource = `
    attribute vec3 position, normal, paint;
    attribute float material;
    uniform vec2 angle;
    uniform float zoom;
    varying vec3 p, n, color, eye;
    varying float surface;
    void main() {
      vec2 s = sin(angle), c = cos(angle);
      vec3 right = vec3(c.x, 0., -s.x);
      vec3 up = vec3(-s.x*s.y, c.y, -c.x*s.y);
      vec3 front = vec3(s.x*c.y, s.y, c.x*c.y);
      vec3 focus = vec3(.12, 1.36, .69);
      vec3 r = position - focus;
      float depth = dot(front,r);
      gl_Position = vec4(dot(right,r)*zoom, dot(up,r)*zoom*1.16, -depth*.12, 1. - depth*.059);
      p = position;
      n = normal;
      color = paint;
      surface = material;
      eye = front*17. - r;
    }
  `;
  const fragmentSource = `
    precision highp float;
    varying vec3 p, n, color, eye;
    varying float surface;
    uniform vec4 face;
    uniform float mood;
    float box(vec2 pos,vec2 size,float corner) {
      vec2 d = abs(pos)-size+corner;
      return length(max(d,0.))+min(max(d.x,d.y),0.)-corner;
    }
    float shape(float d) { return 1.-smoothstep(-.005,.005,d); }
    float shadow(vec2 center, vec2 size, float blur) {
      float d = box(p.xz-center,size,.16);
      return exp(-max(0.,d)/blur);
    }
    vec3 display(vec3 N,vec3 V) {
      vec2 uv = p.xy-vec2(0.,2.17);
      vec2 q = uv*(1.+.046*dot(uv,uv)) / .082;
      q -= face.xy;
      vec2 pixel = floor(q+.5);
      float mark;
      vec3 phosphor=vec3(1.,.48,.105);
      if(mood==1.) {
        // Pixel heart
        vec2 a = vec2(abs(pixel.x),pixel.y);
        mark = step(a.x, min(6.,a.y+5.))*step(a.y,5.-max(0.,abs(a.x-3.)-1.));
        phosphor=vec3(1.,.25,.13);
      } else if (mood==2.) {
        vec2 a = vec2(abs(pixel.x),abs(pixel.y));
        mark = max(step(a.y,3.)*step(abs(a.x+a.y-7.),.5),step(a.y,4.)*step(abs(pixel.x-floor(pixel.y*.5+.5)),.5));
      } else {
        vec2 a=vec2(abs(pixel.x),pixel.y);
        float eyes=step(abs(a.x-4.5),.5)*step(abs(a.y-2.),face.z);
        if(mood==3.) eyes=step(abs(abs(a.x-4.)+a.y-4.),.5)*step(abs(a.x-4.),2.);
        float smile = step(abs(a.y+4.-step(3.,a.x)-step(4.,a.x)),.5)*step(a.x,4.);
        mark = max(smile, eyes);
      }
      float lines = sin(uv.y*310.);
      vec3 base = vec3(.115,.115,.12)+.065*(1.-dot(uv,uv));
      base += .12*smoothstep(.1,1.3,uv.y-uv.x*.5);
      base += .052*smoothstep(.55,.59,uv.y-uv.x*.29+uv.x*uv.x*.12);
      vec2 dist = vec2(abs(q.x)-4.5,q.y-2.);
      float halo = exp(-.25*dot(dist,dist)) + exp(-.28*pow(abs(length(q*vec2(.7,1.))-3.6),2.))*(1.-smoothstep(-2.,0.,q.y));
      base += vec3(.26,.092,.015)*(mood==0.?halo:exp(-.057*dot(q,q)));
      float gloss=pow(1.-max(0.,dot(N,V)),3.);
      base+= gloss*.5 + .008*lines;
      float light=mark*(1.08+.065*lines+.085*face.w);
      return base+phosphor*light;
    }
    void main(){
      if(surface<-.5) {
        float shade = .28*shadow(vec2(.25,.02), vec2(1.21,1.01),.36)
          + .65*shadow(vec2(0.,.045),vec2(1.22,.98),.08)
          + .22*shadow(vec2(.03,2.2),vec2(1.47,.48),.13)
          + .62*shadow(vec2(-.03,2.19),vec2(1.45,.45),.042)
          + .17*shadow(vec2(2.08,1.85),vec2(.24,.37),.135)
          + .52*shadow(vec2(2.05,1.86),vec2(.22,.34),.05);
        gl_FragColor = vec4(vec3(.105,.079,.061)*shade,shade);
        return;
      }
      vec3 N=normalize(n), V=normalize(eye);
      vec3 L=normalize(vec3(-.65,1.,.58));
      float key=dot(N,L);
      float rim=dot(N,normalize(vec3(1.,.28,-1.)));
      float ao=.76+.24*smoothstep(-.06,.53,p.y);
      float diffuse=.642+.24*key+.105*max(0.,key)+.10*rim*rim;
      diffuse+=.085*abs(N.x)-.032*N.y+.091*N.z;
      diffuse+=.047*smoothstep(1.4,3.46,p.y)-.048*max(0.,p.x*.57)*smoothstep(.6,1.4,p.z);
      float spec=pow(max(0.,dot(N,normalize(V+L))),18.);
      vec3 c=color*diffuse*ao+.111*spec+.055*pow(max(0.,rim),8.);
      c-=.35*max(vec3(0.),c-.9);
      c+=vec3(.05,.038,.024)*max(0.,-N.y);
      if(surface==1.) {
        // Ventilation slots cut into each side of the case.
        vec2 uv=vec2(p.z,p.y);
        float vents=box(vec2(mod(uv.x+.049,.098)-.049,uv.y-2.75),vec2(.025,.34),.022);
        if(abs(N.x)>.9 && uv.x<.54 && uv.x>-.83){
          c+=.18*shape(vents-.014);
          c=mix(c,vec3(.155,.14,.12),shape(vents));
        }
        if(abs(N.x)>.9 && uv.x<.67 && uv.x>-.9){
          float bottom=box(vec2(uv.x+.108,mod(uv.y-.03,.09)-.045),vec2(.732,.021),.018);
          if(uv.y>.48&&uv.y<.84) c*=1.-.82*shape(bottom);
        }
      } else if(surface==2.) {
        c=display(N,V)*color;
      } else if(surface==3.) {
        // Keyboard well
        c*=.52+.48*smoothstep(-.09,-.028,box(p.xz-vec2(-.03,2.19),vec2(1.51,.51),.06));
      } else if(surface==4.) {
        c*=.59+.41*smoothstep(.125,.24,p.y);
      } else if(surface==5.) {
        c=color;
      }
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
      gl_FragColor=vec4(c+(noise-.5)*.037,1.);
    }
  `;

  function shader(type, source) {
    const part = gl.createShader(type);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(part));
    return part;
  }
  const program = gl.createProgram();
  try {
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
  } catch {
    return usePoster();
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return usePoster();
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);

  const vertices = [], indices = [];
  const cream = [1.04, 1.014, .963], bone = [.84,.81,.75], charcoal = [.16,.15,.14];
  const orange = [1.15,.365,.048], white = [1,1,1];
  function vertex(point, normal, color, type = 0) {
    vertices.push(...point,...normal,...color,type);
  }
  function join(a,b,count) {
    for (let i = 0; i < count; i++) {
      const j = (i+1)%count;
      indices.push(a+i,a+j,b+i, a+j,b+j,b+i);
    }
  }
  function cap(start,count) {
    for(let i=1;i<count-1;i++) indices.push(start,start+i,start+i+1);
  }

  // Loft rounded rectangular profiles along Z, or Y for the desk accessories.
  // Each row describes depth, width, height, corner radius, normal angle and shading.
  function loft(x,y,z,rows,paint,type=0,flat=false,steps=6) {
    const count = (steps+1)*4;
    rows.forEach(([depth,w,h,r,angle,shade=1,offset=0],i) => {
      const start=vertices.length/10;
      const color=paint.map(v=>v*shade);
      const a=angle*Math.PI/180;
      for(let k=0;k<4;k++) {
        for(let j=0;j<=steps;j++) {
          const t=(k+j/steps)*Math.PI/2, u=Math.cos(t), v=Math.sin(t);
          const dx=(k===0||k===3?1:-1)*(w/2-r)+r*u;
          const dy=(k<2?1:-1)*(h/2-r)+r*v+offset;
          const nx=Math.cos(a)*u, ny=Math.cos(a)*v, nz=Math.sin(a);
          if(flat) vertex([x+dx,y+depth,z-dy],[nx,nz,-ny],color,type);
          else vertex([x+dx,y+dy,z+depth],[nx,ny,nz],color,type);
        }
      }
      if(i) join(start-count,start,count);
      if(i===0||i===rows.length-1) cap(start,count);
    });
  }
  function block(x,y,z,w,h,d,r,b,paint,type=0,flat=false,steps=4) {
    const rows=[];
    for(const s of [-1,1]) {
      for(let i=0;i<=3;i++){
        const a=s===1?i*30:i*30-90;
        const trim=b*(1-Math.cos(a*Math.PI/180));
        rows.push([s*(d/2-b)+b*Math.sin(a*Math.PI/180),w-2*trim,h-2*trim,Math.max(.001,r-trim),a]);
      }
    }
    loft(x,y,z,rows,paint,type,flat,steps);
  }

  // Ground, plinth, tapered casing and faceplate
  for(const x of [-6,6]) for(const z of [-5,6]) vertex([x,0,z],[0,1,0],white,-1);
  indices.push(0,1,2,2,1,3);
  block(0,.116,0,2.54,.23,2.05,.105,.07,bone);
  block(0,1.76,.878,2.846,3.14,.13,.216,.028,[.49,.46,.4]);
  loft(0,1.76,0,[
    [-1.32,2.26,2.61,.15,-90],[-1.29,2.47,2.83,.205,-45],
    [-1.19,2.61,2.97,.231,-13],[-1,2.68,3.02,.235,-4],
    [.825,2.873,3.18,.228,-2],[.88,2.865,3.168,.225,24],[.893,2.84,3.144,.214,85]
  ],cream,1);
  block(0,1.76,1.073,2.89,3.19,.352,.243,.136,cream,0,false,9);
  // Recessed screen surround
  loft(0,2.17,0,[
    [1.242,2.59,2.105,.28,90],[1.256,2.545,2.068,.275,93],
    [1.26,2.482,2.002,.273,105,.965],[1.29,2.342,1.85,.264,132,.83],
    [1.304,2.278,1.796,.254,148,.692],[1.312,2.247,1.761,.25,162,.48]
  ],cream,0,false,10);
  loft(0,2.17,0,[
    [1.31,2.257,1.774,.26,0,.15],[1.34,2.216,1.738,.26,32,.52],
    [1.373,2.156,1.676,.27,62,.91],[1.409,1.93,1.49,.33,76],
    [1.44,1.5,1.19,.35,81],[1.467,.91,.75,.352,86],[1.476,.35,.32,.15,90]
  ],white,2,false,12);

  // Disk drive, eject button, power lamp and enamel code badge
  block(.524,.837,1.25,1.30,.133,.035,.064,.016,[.56,.53,.49]);
  block(.524,.837,1.266,1.245,.085,.014,.042,.006,[.066,.058,.048]);
  block(.991,.623,1.26,.27,.105,.04,.045,.018,bone);
  block(.991,.623,1.289,.229,.072,.052,.033,.016,orange);
  block(-.958,.744,1.252,.479,.409,.045,.079,.02,bone);
  block(-.958,.744,1.277,.443,.377,.05,.065,.023,orange);
  block(-.49,.826,1.252,.164,.067,.026,.033,.012,charcoal);
  block(-.49,.826,1.269,.119,.033,.018,.016,.008,[.65,1,.34],5);
  function tube(points,radius,paint,segments=8){
    points.forEach(([x,y,z],i)=>{
      const prev=points[Math.max(0,i-1)], next=points[Math.min(i+1,points.length-1)];
      const [dx,dy,dz]=next.map((v,j)=>v-prev[j]);
      const az=Math.atan2(dz,dx), alt=Math.atan2(dy,Math.hypot(dx,dz));
      const start=vertices.length/10;
      for(let j=0;j<segments;j++){
        const a=2*Math.PI*j/segments;
        const u=Math.cos(a),v=Math.sin(a);
        const nx=-u*Math.sin(az)-v*Math.sin(alt)*Math.cos(az);
        const ny=v*Math.cos(alt),nz=u*Math.cos(az)-v*Math.sin(alt)*Math.sin(az);
        vertex([x+radius*nx,y+radius*ny,z+radius*nz],[nx,ny,nz],paint);
      }
      if(i) join(start-segments,start,segments);
    });
  }
  for(const s of [1,-1]) tube([[s*.084,.058],[s*.149,0],[s*.084,-.058]].map(([x,y])=>[x-.958,y+.744,1.306]),.018,white);
  tube([[-.991,.64,1.306],[-.925,.848,1.306]],.018,white);

  // Sculpted keycaps
  block(-.03,.084,2.19,3.08,1.05,.15,.092,.049,cream,3,true);
  const rows = [
    [1,1,1,1,1,1,1,1,1,1,1,1,2],
    [1.35,1,1,1,1,1,1,1,1,1,1,1,1.65],
    [1.7,1,1,1,1,1,1,1,1,1,1,2.3],
    [2.15,1,1,1,1,1,1,1,1,1,1,1.85],
    [1.2,1.2,1.2,5.6,1.2,1.2,1.2,1.2]
  ];
  rows.forEach((row,j)=>{
    let left=-1.45;
    row.forEach((units,i)=>{
      const w=units*2.84/14;
      const paint=(j===2&&i===row.length-1)||(!i&&!j)?orange:
        units>1&&units<3?[.75,.724,.666]:cream;
      loft(left+w/2,.144,1.834+j*.178,[
        [0,w-.008,.174,.022,4,.71],[.087,w-.035,.15,.021,12,.94],
        [.108,w-.046,.138,.02,44],[.114,w-.066,.12,.013,90]
      ],paint,4,true,1);
      if (units===1 && i>0 && j<4) {
        const x=left+w/2-.023,z=1.86+j*.178;
        loft(x,.259,z,[[0,.03,.014,.004,90],[.001,.03,.014,.004,90]],bone,0,true,1);
      }
      left+=w;
    });
  });
  // Mouse and trailing cord
  function cord(path) {
    const points=[];
    for(let i=0;i<path.length-1;i+=3){
      for(let j=0;j<24;j++) {
        const t=j/24,u=1-t;
        points.push(path[i].map((v,k)=>u*u*u*v+3*u*u*t*path[i+1][k]+3*u*t*t*path[i+2][k]+t*t*t*path[i+3][k]));
      }
    }
    tube(points,.027,[.69,.66,.6]);
  }
  cord([[1.12,.11,-.34],[2.34,.045,-.39],[2.98,.029,.25],[2.55,.029,.62],
    [2.29,.029,.88],[2.01,.047,.93],[2.05,.11,1.6]]);
  cord([[-.98,.1,1.14],[-1.62,.065,1.31],[-1.64,.082,1.52],[-1.26,.099,1.75]]);
  block(2.05,.081,1.86,.518,.811,.14,.173,.059,bone,0,true);
  loft(2.05,.127,1.86,[
    [0,.51,.806,.168,0,.84],[.056,.516,.815,.17,1],
    [.129,.477,.754,.162,37,1,-.021],[.177,.395,.617,.15,61,1,-.04],
    [.201,.25,.405,.108,79,1,-.05],[.207,.121,.167,.052,90,1,-.07]
  ],cream,0,true);
  block(2.05,.282,1.658,.387,.235,.072,.065,.029,bone,0,true);
  block(2.05,.315,1.652,.351,.198,.048,.058,.021,cream,0,true);

  function buffer(target, data) {
    gl.bindBuffer(target,gl.createBuffer());
    gl.bufferData(target,data,gl.STATIC_DRAW);
  }
  buffer(gl.ARRAY_BUFFER,new Float32Array(vertices));
  buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices));
  for(const [i,name] of ['position','normal','paint','material'].entries()){
    const attr=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr,i===3?1:3,gl.FLOAT,false,40,12*i);
  }
  const uniform=name=>gl.getUniformLocation(program,name);
  const angle=uniform('angle'), zoom=uniform('zoom'), face=uniform('face'), mood=uniform('mood');
  gl.uniform1f(zoom,.336);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false, frame=0, blinkTimer, blinking=false, lastTime=0;
  let yaw=.46, pitch=.29, targetYaw=yaw, targetPitch=pitch, gazeX=0, gazeY=0;
  let expression=0, bounce=0, held=null, dragged=false;

  function draw(time){
    frame=0;
    if(!visible) return;
    const dt=Math.min(64,time-lastTime);
    lastTime=time;
    const ease=reduced.matches?1:1-Math.exp(-dt/92);
    yaw+=(targetYaw-yaw)*ease;
    pitch+=(targetPitch-pitch)*ease;
    bounce=Math.max(0,bounce-dt/510);
    const wobble=Math.sin(bounce*2*Math.PI)*bounce;
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(angle,yaw+wobble*.115,pitch+wobble*.06);
    gl.uniform4f(face,gazeX,gazeY,blinking?0:1.5,bounce);
    gl.uniform1f(mood,expression);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    canvas.hidden=false;
    if(bounce||Math.abs(targetYaw-yaw)+Math.abs(targetPitch-pitch)>.0006) requestDraw();
  }
  function requestDraw() {
    if(visible && !frame) frame=requestAnimationFrame(draw);
  }
  function resize() {
    const width=Math.min(1280, Math.round(stage.clientWidth*Math.min(window.devicePixelRatio*1.4,2.25)));
    canvas.width=width;
    canvas.height=Math.round(width/1.16);
    gl.viewport(0,0,canvas.width,canvas.height);
    requestDraw();
  }
  function nextBlink(){
    clearTimeout(blinkTimer);
    if(!visible||reduced.matches) return;
    blinkTimer=setTimeout(()=>{
      blinking=!blinking;
      requestDraw();
      nextBlink();
    },blinking?130:3700+Math.random()*2400);
  }
  function reset(){
    held=null;
    targetYaw=.46; targetPitch=.29;
    gazeX=gazeY=0;
    requestDraw();
  }
  stage.addEventListener('pointerdown',e=>{
    dragged=false;
    held=e.clientX;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove',e=>{
    if(reduced.matches) return;
    const bounds=stage.getBoundingClientRect();
    const x=(e.clientX-bounds.left)/bounds.width-.5;
    const y=(e.clientY-bounds.top)/bounds.height-.5;
    if(held!==null && Math.abs(e.clientX-held)>5) dragged=true;
    const drag=held===null?0:(e.clientX-held)/bounds.width;
    targetYaw=.46-x*.42-Math.max(-.6,Math.min(1.15,drag*2.6));
    targetPitch=.29+y*.29;
    gazeX=x*3; gazeY=-y*2;
    requestDraw();
  });
  for(const name of ['pointerleave','pointerup','pointercancel']) stage.addEventListener(name,reset);
  stage.addEventListener('keydown',e=>{
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const turn = e.key === 'ArrowLeft' ? .18 : -.18;
    targetYaw = Math.max(-.6, Math.min(1.1, targetYaw + turn));
    requestDraw();
  });
  stage.addEventListener('blur',reset);
  stage.addEventListener('click',e=>{
    if(dragged&&e.detail) return;
    expression=(expression+1)%4;
    bounce=reduced.matches?0:1;
    requestDraw();
  });
  const sizeObserver = new ResizeObserver(resize);
  const viewObserver = new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    blinking=false;
    nextBlink();
    requestDraw();
  });
  sizeObserver.observe(stage);
  viewObserver.observe(stage);
  canvas.addEventListener('webglcontextlost',()=>{
    sizeObserver.disconnect();
    viewObserver.disconnect();
    visible=false;
    clearTimeout(blinkTimer);
    usePoster();
  },{once:true});
  reduced.addEventListener('change',()=>{blinking=false;bounce=0;nextBlink();reset();});
})();
