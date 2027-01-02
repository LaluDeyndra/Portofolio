(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function save(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  }
  let english = false;
  try { english = localStorage.getItem('lang') === 'EN'; } catch {}
  const t = (id, en) => english ? en : id;

  const projects = [
    {
      id: 'readnime', name: 'ReadNime', url: 'https://comic.readnime.site',
      categories: ['web', 'reader'], type: ['Pembaca manga & komik', 'Manga & comic reader'],
      images: ['readnime.png', 'readnime-detail.png', 'readnime-mobile.jpeg', 'readnime-reader-mobile.jpeg'],
      description: [
        'Platform baca manga dan komik dengan pencarian judul, penanda bacaan, dan cache untuk menghemat kuota.',
        'A comic and manga reader with title search, bookmarks, and caching to reduce data usage.'
      ],
      features: [
        ['Baca dengan gulir vertikal atau per halaman', 'Pencarian berdasarkan judul dan genre', 'Optimasi gambar untuk ponsel dan desktop'],
        ['Vertical scrolling and page-by-page reading', 'Search by title or genre', 'Image optimization for phones and desktops']
      ],
      tech: ['HTML', 'CSS', 'JavaScript', 'PHP', 'MySQL', 'Cloudflare']
    },
    {
      id: 'arctic-vision', name: 'Arctic Vision', url: 'https://www.arvi.life',
      categories: ['web', 'ai'], type: ['Platform AI & IoT', 'AI & IoT platform'],
      images: ['arctic-vision.png'],
      description: [
        'Direktori ekosistem Kutub Utara yang menggabungkan data sensor lingkungan dengan asisten untuk menjelajahi spesies dan iklim.',
        'An Arctic ecosystem directory that combines environmental sensor data with an assistant for exploring climate and wildlife.'
      ],
      features: [
        ['Asisten eksplorasi spesies dan iklim', 'Visualisasi data sensor secara langsung', 'REST API berbasis Laravel'],
        ['Species and climate assistant', 'Live sensor visualizations', 'Laravel REST API']
      ],
      tech: ['Laravel', 'PHP', 'Tailwind CSS', 'IoT', 'MySQL', 'REST API']
    },
    {
      id: 'sistem-pkl', name: 'Sistem Informasi PKL', url: 'https://pkl.senvada.id/',
      categories: ['web'], type: ['Aplikasi manajemen sekolah', 'School management app'],
      images: ['senvada.png'],
      description: [
        'Aplikasi untuk membantu siswa dan guru memantau Praktik Kerja Lapangan, mulai dari kehadiran sampai evaluasi akhir.',
        'An app for students and teachers to manage internships, from daily attendance to final evaluations.'
      ],
      features: [
        ['Akses terpisah untuk admin, guru, dan siswa', 'Absensi dan jurnal kegiatan harian', 'Ekspor nilai dan laporan kegiatan ke PDF'],
        ['Separate access for admins, teachers and students', 'Daily check-ins and activity logs', 'PDF exports of grades and activity reports']
      ],
      tech: ['Laravel', 'PHP', 'MySQL', 'Tailwind CSS', 'JWT', 'REST API']
    },
    {
      id: 'gacha-bot', name: 'Discord Gacha Bot', url: 'https://laludeyndra.github.io/PageInviteGachaBot/',
      categories: ['bot'], type: ['Bot Discord', 'Discord bot'],
      images: ['waifuGacha.png'],
      description: [
        'Bot permainan untuk komunitas Discord. Anggota bisa mengumpulkan kartu karakter dan bermain bersama di server.',
        'A game bot for Discord communities. Members can collect character cards and play together on their server.'
      ],
      features: [
        ['Kartu acak dengan tingkat kelangkaan berbeda', 'Inventori dan profil koleksi', 'Minigame dan hadiah harian', 'Perintah garis miring Discord'],
        ['Card rolls with dynamic rarity rates', 'Inventory and collection profiles', 'Minigames and daily rewards', 'Discord slash commands']
      ],
      tech: ['Node.js', 'Discord.js', 'JavaScript', 'JSON']
    },
    {
      id: 'galeri-prestasi', name: 'Galeri Prestasi', url: 'https://galeri-prestasi.vercel.app/',
      categories: ['web'], type: ['Galeri sekolah', 'School showcase'],
      images: ['GaleriPrestasi.png'],
      description: [
        'Galeri untuk mendokumentasikan prestasi siswa, menampilkan sertifikat, dan mengenalkan profil siswa berprestasi.',
        'A gallery documenting student achievements, sharing certificates and introducing award-winning students.'
      ],
      features: [
        ['Tata letak responsif', 'Navigasi berdasarkan kategori prestasi', 'Distribusi konten melalui Vercel'],
        ['Responsive gallery', 'Navigation by award category', 'Content delivery through Vercel']
      ],
      tech: ['HTML', 'CSS', 'JavaScript', 'Vercel']
    }
  ];

  // All badges, including the open dialog, share one GitHub Actions snapshot.
  let feed = null;
  let loading = false;
  let unavailable = false;
  const refresh = $('#refresh');
  function renderStatus() {
    const labels = {
      up: t('Aktif', 'Online'), down: t('Nonaktif', 'Offline'),
      unknown: t('Belum dicek', 'Not checked'), loading: t('Memeriksa', 'Checking'),
      failed: t('Status tidak tersedia', 'Status unavailable')
    };
    for (const badge of all('.project-status[data-id]')) {
      const value = feed?.projects[badge.dataset.id]?.status;
      const state = ['up', 'down'].includes(value) ? value :
        !feed && loading ? 'loading' : !feed && unavailable ? 'failed' : 'unknown';
      badge.dataset.state = state;
      badge.textContent = labels[state];
    }
    const date = new Date(feed?.checked_at);
    const time = feed?.checked_at && Number.isFinite(date.getTime()) ?
      date.toLocaleString(t('id-ID','en-GB'), { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }) : '';
    let summary = t('Status belum diperbarui', 'Awaiting status update');
    if (time) summary = t('Perubahan terakhir ', 'Last change ') + time + ' WIB';
    if (unavailable) summary = feed ? t('Gagal memperbarui, menampilkan status sebelumnya', 'Refresh failed, showing previous data') :
      t('Status tidak tersedia. Coba lagi', 'Status unavailable. Retry');
    $('#status-checked-at').textContent = loading ? t('Memuat status…', 'Loading statuses…') : summary;
    refresh.disabled = loading;
  }

  async function loadStatus() {
    if (loading) return;
    loading = true;
    renderStatus();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`./status.json?t=${Date.now()}`, { cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw Error('Status feed unavailable');
      const data = await response.json();
      if (!data?.projects || typeof data.projects !== 'object' || Array.isArray(data.projects)) throw Error('Invalid feed');
      feed = data;
      unavailable = false;
    } catch {
      unavailable = true;
    } finally {
      clearTimeout(timeout);
      loading = false;
      renderStatus();
    }
  }
  refresh.addEventListener('click', loadStatus);
  setInterval(() => { if (!document.hidden) loadStatus(); }, 15 * 60 * 1000);


  // The poster and the four locations also work without a GPU.
  const home=$('#experience'), canvas=$('#world'), portfolio=$('#portfolio');
  const content=$('#content');
  const clock=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'});
  function updateClock(){
    const now=new Date();
    $('#time').textContent=clock.format(now)+' WIB';
    $('#time').dateTime=now.toISOString();
  }
  updateClock();
  setInterval(updateClock,10000);
  let world,worldReady,flightActive=false;
  // Shared project links should be usable before downloading Three.js.
  function prepareWorld(){return worldReady??=initWorld();}
  async function initWorld(){
    try{
      const {createWorld}=await import('./world.js');
      world=createWorld(canvas,placeStudioMarkers);
      if(!portfolio.hidden || flightActive)world.pause();
      home.classList.add('live');
    }catch(error){
      usePoster();
      console.warn('3D unavailable',error);
    }
  }
  canvas.addEventListener('webglcontextlost',()=>{
    world?.pause();
    world=null;
    usePoster();
    if(flightActive) closeGame();
  });
  let inRoom=false, changing=false, screenIndex=0, lit=true;
  const door=$('#door'),veil=$('#threshold');
  const studioLight=$('#light-switch'), back=$('#leave');
  const powerButton=$('#pc-switch'),petButton=$('#pet-cat'),mood=$('#cat-mood');
  let powered=true,moodTimer,previousMood,remaining=[];
  const reactions={
    rub:['love','love','love'],wave:['glint','love','glint'],
    knead:['paw','paw','paw'],yawn:['z','z','love'],
    look:['glint','glint','glint'],sleep:['z','z','z']
  };
  function react(name){
    clearTimeout(moodTimer);
    world?.react(name);
    mood.dataset.action=name;
    mood.innerHTML=reactions[name].map(mark=>'<i>'+(mark==='z'?'Z':icon(mark))+'</i>').join('');
    moodTimer=setTimeout(()=>mood.replaceChildren(),2150);
  }
  petButton.onclick=()=>{
    if(!inRoom||changing)return;
    // Draw without replacement so a few taps reveal different personalities.
    if(!remaining.length)remaining=['rub','wave','knead','yawn','look'];
    const choices=remaining.filter(action=>action!==previousMood);
    const name=choices[Math.floor(Math.random()*choices.length)];
    remaining.splice(remaining.indexOf(name),1);
    previousMood=name;
    react(name);
    mew(name);
  };
  function powerLabel(){
    powerButton.querySelector('span').textContent=powered?t('Matikan PC','Turn off PC'):t('Nyalakan PC','Turn on PC');
  }
  function setPower(on){
    powered=on;
    home.classList.toggle('pc-off',!on);
    powerButton.setAttribute('aria-checked',String(on));
    powerLabel();
    for(const el of all('.room-spots .projects,.room-spots .stack,.monitor-controls'))el.hidden=!on;
    measureRoomButtons();
    world?.power(on);
    if(!world&&inRoom)zoomPoster(magnification);
  }
  powerButton.onclick=()=>{
    if(!inRoom||changing)return;
    setPower(!powered);
    react(powered?'look':'sleep');
    fx(powered?'boot':'off');
  };
  // Project the three points with the same orthographic camera as the room.
  // The still image uses the default camera pose when WebGL is unavailable.
  const roomButtons=all('.room-spots .spot');
  const roomSizes=new Map();
  let markerPose;
  function measureRoomButtons(){
    if(!inRoom)return;
    markerPose=null;
    for(const button of roomButtons){
      roomSizes.set(button,{w:button.offsetWidth,h:button.offsetHeight});
    }
  }
  function placeStudioMarkers(w,h,unit,zoom,cx=w/2,cy=h/2,yaw=.56,pitch=.435){
    if(!roomSizes.size)measureRoomButtons();
    const pose=[w,h,unit*10,cx,cy,yaw*unit*8,pitch*unit*8];
    if(markerPose&&pose.every((v,i)=>Math.abs(v-markerPose[i])<.33))return;
    markerPose=pose;
    const portrait=w/h<=1.1;
    const close=Math.min(1,Math.max(0,(zoom-1.08)/.39));
    const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
    const span=clamp(unit*1.15,34,78);
    function project(x,y,z){
      return [cx+unit*(x*Math.cos(yaw)-z*Math.sin(yaw)),
        cy-unit*((y-2.43)*Math.cos(pitch)-(z*Math.cos(yaw)+x*Math.sin(yaw))*Math.sin(pitch))];
    }
    const [headX,headY]=project(1.59,1.65,1.79);
    mood.style.transform='translate('+headX+'px,'+headY+'px)';
    mood.style.fontSize=clamp(unit*.39,18,38)+'px';
    if(!world){
      const [x,y]=project(1.927,.67,1.5);
      const [px,py]=project(3.86,1.1,-1.925);
      posterTarget=e=>{
        if(!inRoom)return null;
        const dx=(e.clientX-px)/unit,dy=(e.clientY-py)/unit;
        if(Math.hypot((e.clientX-x)/unit,(e.clientY-y)/(unit*.68))<1.08)return 'pet-cat';
        if(Math.abs(dx)<.84&&Math.abs(dy+.17*dx)<1.14)return 'pc-switch';
        return null;
      };
    }
    function pin(button,x,y,z,side){
      if(button.hidden)return;
      const {w:bw,h:bh}=roomSizes.get(button);
      const [tx,ty]=project(x,y,z);
      const name=button.dataset.open;
      // On phones keep the top pair in their own columns. Move controls
      // toward the edges as the visitor zooms in to inspect the desk.
      let left=tx,top=ty,dx=0,dy=0;
      const margin=12+bw/2;
      const minTop=h<530?76:Math.max(104,h*.15);
      if(side==='top'||side==='bottom'){
        const below=side==='bottom';
        const direction=below?1:-1;
        const spacing=portrait?span+bh/2:span*1.13+bh/2;
        top=ty+direction*spacing;
        dy=-direction*bh/2;
        if(portrait){
          left=name==='about'?clamp(tx,margin,w*.253):clamp(tx,w*.723,w-margin);
          if(below){
            const limit=h-Math.max(w<=810?146:110,h*.242);
            top=clamp(top+(limit-top)*close,h*.597,limit);
          }else{
            const limit=(h<685?.255:.215)*h;
            top=clamp(top+(limit-top)*close,limit,h*.398);
          }
        }else{
          left=clamp(tx,w*.585,w<700?w*.65:w-margin);
          top=clamp(top,minTop,h*.35);
        }
      }else{
        const direction=side==='left'?-1:1;
        dx=-direction*bw/2;
        left=clamp(tx+direction*(span+bw/2),margin,w-margin);
        top=clamp(ty,side==='right'&&w<700?h*.54:h*.34,h*.72);
      }
      left=Math.round(left);
      top=Math.round(top);
      button.style.transform='translate('+left+'px,'+top+'px)';
      const line=button.lastElementChild;
      const vx=tx-left-dx,vy=ty-top-dy;
      const len=Math.hypot(vx,vy);
      // Do not point to an object that has already left the viewport.
      line.hidden=tx<6||tx>w-6||ty<6||ty>h-6||vx*dx+vy*dy<0||len>span*2.7||len<8;
      if(line.hidden)return;
      line.style.height=Math.round(len)+'px';
      line.style.transform='translate('+(dx-1)+'px,'+dy+'px) rotate('+Math.atan2(-vx,vy)+'rad)';
    }
    const [about,projects,stack]=roomButtons;
    pin(about,-4.42,portrait?4.98:3.71,2.322,portrait?'top':'left');
    pin(projects,1.52,4.778,-3.14,'top');
    pin(stack,4.22,portrait?.546:1.193,-1.154,portrait?'bottom':'right');
  }
  window.addEventListener('resize',measureRoomButtons);

  // Match the stationary island camera when displaying the fallback poster.
  let magnification=1,posterTarget=()=>null;
  function zoomPoster(value){
    magnification=Math.max(.72,Math.min(1.52,value));
    const w=home.clientWidth,h=home.clientHeight;
    const portrait=w/h<=1.1;
    const size=portrait?w:Math.min(w,1.6*h);
    const unit=size/(portrait?16.7:26.64)*magnification;
    const center=h/2+(portrait?h*.048:size*.04625)*magnification;
    home.classList.toggle('close-up',magnification>1.16);
    $('#poster').style.scale=magnification;
    $('#zoom-out').disabled=magnification<=.72;
    $('#zoom-in').disabled=magnification>=1.52;
    if(inRoom){
      const posterWidth=$('.studio-poster').offsetWidth;
      placeStudioMarkers(w,h,posterWidth/22.24*magnification,magnification);
      return;
    }
    // Rotate the height and depth of each target into screen space.
    const screenY=(y,z)=>center-(y*Math.cos(.416)-z*Math.sin(.416))*unit;
    door.style.left=w/2+.997*unit+'px';
    door.style.top=screenY(1.33,.986)+'px';
    door.style.width=.928*unit+'px';
    door.style.height=1.68*unit+'px';
    for(const el of all('[data-pin]')){
      const [x,y,z]=el.dataset.pin.split(',').map(Number);
      let left=w/2+x*unit,top=screenY(y,z);
      if(portrait){
        left=Math.min(w-63,Math.max(63,left));
        if(el.id==='enter')left=w*.48;
        if(el.dataset.open==='contact')top=Math.min(top,.668*h);
      }else{
        left=Math.max(Math.min(160,w*.23)+w*.044,Math.min(w*.91-Math.min(135,w*.21),left));
      }
      if(el.id==='enter')top=Math.max(top,h*(portrait?.317:.239)+42);
      el.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
    }
  }
  function usePoster(){
    home.classList.remove('live');
    canvas.classList.remove('over-door');
    const fingers=new Map();
    canvas.dataset.hover='';
    let gap=0,press;
    const distance=()=>{
      const [a,b]=fingers.values();
      return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
    };
    canvas.onpointerdown=e=>{
      canvas.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId,e);
      press=fingers.size===1?e:null;
      if(fingers.size===2)gap=distance();
    };
    canvas.onpointermove=e=>{
      if(!fingers.has(e.pointerId)){
        canvas.dataset.hover=posterTarget(e)||'';
        return;
      }
      if(press&&Math.hypot(press.clientX-e.clientX,press.clientY-e.clientY)>6)press=null;
      fingers.set(e.pointerId,e);
      if(fingers.size===2){
        const d=distance();
        zoomPoster(magnification*d/gap);
        gap=d;
      }
    };
    canvas.onpointerleave=()=>{canvas.dataset.hover='';};
    canvas.onpointerup=canvas.onpointercancel=e=>{
      if(!fingers.delete(e.pointerId))return;
      if(press&&e.type==='pointerup'&&e.button===0){
        const id=posterTarget(e);
        if(id&&id===posterTarget(press))document.getElementById(id).click();
      }
      press=null;
    };
    canvas.onwheel=e=>{
      if(e.ctrlKey||e.metaKey)return;
      e.preventDefault();
      zoomPoster(magnification*Math.exp(-e.deltaY*.0017));
    };
    if(inRoom)selectScreen(screenIndex);
    zoomPoster(1);
  }
  window.addEventListener('resize',()=>{if(!world)zoomPoster(magnification);});
  function selectScreen(n){
    screenIndex=(n+projects.length)%projects.length;
    const p=projects[screenIndex];
    $('#screen-title').textContent=p.name;
    if(world)world.show(p.id);
    else $('#still-screen').src='./assets/previews/'+p.id+'.webp';
  }
  function zoom(direction){
    if(changing)return;
    if(world)world.stepZoom(direction);
    else zoomPoster(magnification*Math.pow(1.18,direction));
  }
  $('#zoom-in').onclick=()=>zoom(1);
  $('#zoom-out').onclick=()=>zoom(-1);
  $('#reset').onclick=()=>world?world.reset():zoomPoster(1);
  $('#screen-prev').onclick=()=>selectScreen(screenIndex-1);
  $('#screen-next').onclick=()=>selectScreen(screenIndex+1);
  studioLight.onclick=()=>{
    lit=!lit;
    home.classList.toggle('dim',!lit);
    studioLight.setAttribute('aria-pressed',lit);
    world?.light(lit);
    react(lit?'look':powered?'yawn':'sleep');
    fx();
  };
  function tween(duration,update){
    return new Promise(resolve=>{
      const start=performance.now();
      function step(now){
        const f=Math.max(0,Math.min(1,(now-start)/duration));
        update(f*f*(3-2*f));
        if(f<1)requestAnimationFrame(step);
        else resolve();
      }
      requestAnimationFrame(step);
    });
  }
  async function switchScene(enter){
    if(changing||enter===inRoom||flightActive||!portfolio.hidden)return;
    changing=true;
    home.classList.add('crossing');
    $('.home').inert=true;
    fx();
    try {
      await prepareWorld();
      await tween(motion.matches?110:enter?940:420,f=>{
        if(enter&&!motion.matches)world?.approachDoor(f);
        veil.style.opacity=enter?Math.max(0,(f-.29)/.71):f;
      });
      inRoom=enter;
      home.classList.toggle('inside',inRoom);
      home.classList.remove('close-up');
      if(inRoom)measureRoomButtons();
      mood.replaceChildren();
      canvas.dataset.hover='';
      if(world)world.setRoom(inRoom,projects[screenIndex].id,lit,powered);
      else zoomPoster(1);
      if(inRoom)selectScreen(screenIndex);
      await tween(motion.matches?120:640,f=>{veil.style.opacity=1-f;});
    }finally{
      changing=false;
      $('.home').inert=false;
      home.classList.remove('crossing');
      veil.style.opacity=0;
      (inRoom?back:$('#enter')).focus({preventScroll:true});
      if(inRoom!==(route()==='studio')||sections.includes(route()))showRoute();
    }
  }
  door.onclick=$('#enter').onclick=()=>navigate('studio');
  back.onclick=goBack;

  let sound=false, context;
  try {sound=localStorage.getItem('island-sound')==='true';}catch{}
  function fx(kind='click'){
    if(!audioContext())return;
    const osc=context.createOscillator(),gain=context.createGain(), now=context.currentTime;
    const [start,end,seconds]=({hit:[180,38,.24],get:[690,1560,.15],click:[520,280,.07],move:[360,540,.055],boot:[310,960,.32],off:[520,110,.26]})[kind];
    osc.type=kind==='hit'?'sawtooth':'sine';
    osc.frequency.setValueAtTime(start,now);
    osc.frequency.exponentialRampToValueAtTime(end,now+seconds);
    gain.gain.setValueAtTime(.046,now);
    gain.gain.exponentialRampToValueAtTime(.0001,now+seconds);
    osc.connect(gain).connect(context.destination);
    osc.start(now); osc.stop(now+seconds);
  }
  // A short, rounded pitch bend through the same muted-by-default audio bus.
  function mew(name){
    if(!audioContext())return;
    const voice=context.createOscillator(),volume=context.createGain();
    const now=context.currentTime,duration=name==='yawn'?.62:.39;
    const pitch=name==='wave'?620:name==='yawn'?370:490;
    voice.type='triangle';
    voice.frequency.setValueAtTime(pitch*.68,now);
    voice.frequency.exponentialRampToValueAtTime(pitch*1.31,now+duration*.31);
    voice.frequency.exponentialRampToValueAtTime(pitch*.74,now+duration);
    volume.gain.setValueAtTime(0,now);
    volume.gain.linearRampToValueAtTime(.039,now+.054);
    volume.gain.exponentialRampToValueAtTime(.0001,now+duration);
    voice.connect(volume).connect(context.destination);
    voice.start(now);voice.stop(now+duration);
  }
  // One wind buffer and a pair of detuned propeller oscillators per flight.
  let engine;
  function audioContext(){
    if(!sound||!window.AudioContext)return null;
    context??=new AudioContext();
    if(context.state==='suspended')context.resume().catch(()=>{});
    return context;
  }
  function stopEngine(){
    if(!engine)return;
    const {bus,nodes}=engine;
    const now=context.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(0,now,.028);
    for(const node of nodes)node.stop(now+.18);
    nodes[0].onended=()=>bus.disconnect();
    engine=null;
  }
  function startEngine(){
    if(!running||engine||!audioContext())return;
    const bus=context.createGain(), wind=context.createBufferSource();
    const rumble=context.createBiquadFilter(),blades=context.createGain();
    const now=context.currentTime;
    const buffer=context.createBuffer(1,context.sampleRate*3,context.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1;
    wind.buffer=buffer;wind.loop=true;
    rumble.type='lowpass';rumble.frequency.value=580;rumble.Q.value=.5;
    wind.connect(rumble).connect(bus);
    const motors=[1,1.98].map(mult=>{
      const osc=context.createOscillator();
      osc.type=mult===1?'triangle':'sine';
      osc.frequency.value=mult*53;
      osc.connect(blades);
      return osc;
    });
    const rotor=context.createOscillator(),pulse=context.createGain();
    rotor.frequency.value=21;pulse.gain.value=.054;
    blades.gain.value=.109;
    rotor.connect(pulse).connect(blades.gain);
    blades.connect(bus);
    bus.gain.setValueAtTime(0,now);
    bus.gain.setTargetAtTime(.297,now,.15);
    bus.connect(context.destination);
    const nodes=[wind,rotor,...motors];
    nodes.forEach(node=>node.start());
    engine={bus,nodes,motors,rotor,rumble,next:0};
  }
  function throttle(speed,turn){
    if(!engine||context.currentTime<engine.next)return;
    const now=context.currentTime;
    engine.next=now+.066;
    const rpm=31+speed*1.34+turn*4;
    engine.motors[0].frequency.setTargetAtTime(rpm,now,.119);
    engine.motors[1].frequency.setTargetAtTime(rpm*1.985,now,.119);
    engine.rotor.frequency.setTargetAtTime(rpm*.37,now,.105);
    engine.rumble.frequency.setTargetAtTime(230+speed*21+turn*490,now,.144);
  }
  function updateSound(){
    for(const btn of [$('#audio'),$('#game-audio')]){
      btn.setAttribute('aria-pressed',sound);
      btn.innerHTML=icon(sound?'note':'mute');
    }
  }
  $('#audio').onclick=$('#game-audio').onclick=()=>{
    sound=!sound;
    save('island-sound',String(sound));
    updateSound();
    if(sound){fx();startEngine();}else stopEngine();
  };
  updateSound();


  const localized=all('[data-en]').map(el=>[el,el.textContent]);
  const labels=all('[data-label]').map(el=>[el,el.getAttribute('aria-label')]);
  function renderLanguage(){
    document.documentElement.lang=t('id','en');
    for(const [el,original] of localized)el.textContent=t(original,el.dataset.en);
    for(const [el,original] of labels)el.setAttribute('aria-label',t(original,el.dataset.label));
    powerLabel();
    $('#language').textContent=t('ID','EN');
    $('#language').setAttribute('aria-label',t('Switch to English','Ganti ke Indonesia'));
    renderStatus();
  }
  $('#language').onclick=()=>{
    english=!english;
    save('lang',t('ID','EN'));
    renderLanguage();
    if(inRoom){
      measureRoomButtons();
      if(world)world.refresh();
      else zoomPoster(magnification);
    }
    fx();
  };

  let section='', current=0, shot=0, matches=projects;
  // Separate, addressable pages keep browser Back and shared links useful on static hosting.
  const siteTitle=document.title;
  const sections=['about','projects','stack','contact'];
  const pageName=id=>$('.room-spots [data-open="'+id+'"] span, .spots [data-open="'+id+'"] span')?.textContent;
  const route=()=>location.hash.slice(2).split('/')[0];
  const url=id=>location.pathname+location.search+(id?'#/'+id:'');
  function navigate(id,params={}){
    if(changing||flightActive||id===route())return;
    history.pushState({parent:route(),...params},'',url(id));
    showRoute();
  }
  function goBack(){
    if(changing)return;
    if(typeof history.state?.parent==='string')return history.back();
    // A direct link has no previous portfolio entry.
    history.replaceState(null,'',url(section&&section!=='contact'?'studio':''));
    showRoute();
  }
  function showRoute(){
    if(changing)return;
    const id=route();
    if(flightActive)closeGame();
    const projectId=location.hash.split('/')[2];
    if(viewer.open){
      viewer.close();
      if(id==='projects'&&projectId===matches[current].id)return;
    }
    if(sections.includes(id)){
      // Browser history and shared links can also wake the workstation.
      if(!powered&&(id==='projects'||id==='stack'))setPower(true);
      fx();
      section=id;
      world?.pause();
      home.inert=true;
      portfolio.hidden=false;
      for(const page of all('#content section'))page.hidden=page.id!==id;
      portfolio.dataset.view=id;
      const label=pageName(id);
      document.title=label+' · '+siteTitle;
      $('#section-title').textContent=label;
      const parent=history.state?.parent;
      $('#close span').textContent=sections.includes(parent)?pageName(parent):
        id==='contact'?t('Kembali ke pulau','Back to island'):t('Kembali ke studio','Back to studio');
      if(id==='projects'){
        const state=history.state||{};
        setFilter(state.tech,projectId||projects[state.projectIndex]?.id,state.category);
        if(state.viewing)openViewer();
      }
      content.scrollTop=0;
      $('#close').focus({preventScroll:true});
      return;
    }
    const previous=section;
    section='';
    document.title=siteTitle;
    portfolio.hidden=true;
    home.inert=false;
    prepareWorld();
    world?.resume();
    if(inRoom!==(id==='studio'))switchScene(id==='studio');
    else if(previous)$('.spot[data-open="'+previous+'"]')?.focus({preventScroll:true});
  }
  for(const btn of all('button[data-open]')){
    btn.onclick=()=>navigate(btn.dataset.open,btn.classList.contains('projects')?{projectIndex:screenIndex}:{});
  }
  $('#close').onclick=goBack;
  window.addEventListener('popstate',showRoute);

  function showShot(n){
    const p=matches[current];
    shot=(n+p.images.length)%p.images.length;
    const img=$('#preview');
    img.src='./assets/img/'+p.images[shot];
    img.alt=p.name+' '+(shot+1);
    if(viewer.open)loadShot();
    all('#thumbs button').forEach((button,i)=>button.setAttribute('aria-pressed',i===shot));
  }
  function renderProject(n){
    current=(n+matches.length)%matches.length;
    const p=matches[current];
    $('#project-name').textContent=p.name;
    document.title=p.name+' · '+siteTitle;
    history.replaceState({...history.state,category:filter.value},'',url('projects/'+p.id));
    if(projects[screenIndex]!==p){
      screenIndex=projects.indexOf(p);
      if(inRoom)selectScreen(screenIndex);
    }
    $('.project-intro .project-status').dataset.id=p.id;
    $('#count').textContent=(current+1)+' / '+matches.length;
    $('#prev').disabled=$('#forward').disabled=matches.length<2;
    $('#thumbs').replaceChildren(...p.images.map((path,i)=>{
      const thumb=document.createElement('button');
      thumb.innerHTML=`<img src="./assets/img/${path}" alt="${p.name} ${i+1}">`;
      thumb.onclick=()=>showShot(i);
      return thumb;
    }));
    $('#thumbs').hidden=p.images.length<2;
    showShot(0);
    $('#description').textContent=t(...p.description);
    $('#features').innerHTML=t(...p.features).map(line=>'<li>'+line+'</li>').join('');
    $('#tech').innerHTML=p.tech.map(tag=>'<span>'+tag+'</span>').join('');
    $('#projects details').open=false;
    $('#visit').href=p.url;
    all('#project-list button').forEach((btn,i)=>btn.setAttribute('aria-current',i===current));
    renderStatus();
    content.scrollTop=0;
    if(!motion.matches) $('.gallery').animate([{opacity:.48,transform:'translateX(10px)'},{opacity:1,transform:'translateX(0)'}],{duration:280});
  }
  const filter=$('#filter');
  function setFilter(tech,projectId,category){
    filter.querySelector('[data-temp]')?.remove();
    if(tech){
      const option=new Option(tech,'tech');
      option.dataset.temp='';
      filter.add(option);
    }
    filter.value=category|| (tech?'tech':'all');
    listProjects(tech,projectId);
  }
  function listProjects(tech,projectId){
    matches=projects.filter(p=>filter.value==='tech'?p.tech.includes(tech):filter.value==='all'||p.categories.includes(filter.value));
    $('#project-list').replaceChildren(...matches.map((p,i)=>{
      const button=document.createElement('button');
      button.innerHTML=`<span>${p.name}</span><span class="project-status" data-id="${p.id}"></span>`;
      button.onclick=()=>renderProject(i);
      return button;
    }));
    renderProject(Math.max(0,matches.findIndex(p=>p.id===projectId)));
  }
  filter.onchange=()=>listProjects(filter.selectedOptions[0].textContent);
  $('#prev').onclick=()=>renderProject(current-1);
  $('#forward').onclick=()=>renderProject(current+1);
  // Open a full-resolution shot without changing the visitor's place on the page.
  const viewer=$('#viewer'),stage=$('#image-stage'),enlarged=$('#enlarged');
  const fingers=new Map();
  let scale=1,dx=0,dy=0,gesture,swipeStart,ignoreClick=false;
  function fitImage(next=1,x=0,y=0){
    scale=Math.max(1,Math.min(6,next));
    const maxX=Math.max(0,(enlarged.offsetWidth*scale-stage.clientWidth)/2);
    const maxY=Math.max(0,(enlarged.offsetHeight*scale-stage.clientHeight)/2);
    dx=Math.max(-maxX,Math.min(maxX,x));
    dy=Math.max(-maxY,Math.min(maxY,y));
    enlarged.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')';
    stage.classList.toggle('magnified',scale>1);
    $('#shot-reset').textContent=Math.round(scale*100)+'%';
    $('#shot-out').disabled=scale===1;
    $('#shot-in').disabled=scale===6;
  }
  function magnify(factor,x=0,y=0,moveX=0,moveY=0){
    const next=Math.max(1,Math.min(6,scale*factor));
    fitImage(next,x+(dx-x)*next/scale+moveX,y+(dy-y)*next/scale+moveY);
  }
  function loadShot(){
    const p=matches[current];
    $('#viewer-title').textContent=p.name;
    $('#shot-number').textContent=(shot+1)+' / '+p.images.length;
    $('.viewer-step').hidden=p.images.length<2;
    enlarged.src=$('#preview').src;
    enlarged.alt=$('#preview').alt;
    fitImage();
  }
  function nextShot(dir){
    if(matches[current].images.length>1)showShot(shot+dir);
  }
  function openViewer(){
    viewer.showModal();
    loadShot();
  }
  function closeViewer(){
    if(history.state?.viewing)history.back();
    else viewer.close();
  }
  $('#viewer-close').onclick=closeViewer;
  viewer.oncancel=e=>{e.preventDefault();closeViewer();};
  viewer.onclose=()=>{fingers.clear();gesture=null;};
  $('#shot-prev').onclick=()=>nextShot(-1);
  $('#shot-next').onclick=()=>nextShot(1);
  $('#shot-out').onclick=()=>magnify(1/1.5);
  $('#shot-in').onclick=()=>magnify(1.5);
  $('#shot-reset').onclick=()=>fitImage();
  window.addEventListener('resize',()=>{if(viewer.open)fitImage();});
  viewer.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')nextShot(e.key==='ArrowLeft'?-1:1);
    if(e.key==='+'||e.key==='=')magnify(1.5);
    if(e.key==='-')magnify(1/1.5);
    if(e.key==='0')fitImage();
  };
  function imagePoint(e){
    const box=stage.getBoundingClientRect();
    return {x:e.clientX-box.x-box.width/2,y:e.clientY-box.y-box.height/2};
  }
  function pinch(){
    const [a,b]=fingers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y))};
  }
  stage.onwheel=e=>{
    if(e.metaKey||e.ctrlKey)return;
    e.preventDefault();
    const p=imagePoint(e);
    magnify(Math.exp(-Math.sign(e.deltaY)*.25),p.x,p.y);
  };
  stage.onpointerdown=e=>{
    if(e.button!==0||fingers.size>=2)return;
    stage.setPointerCapture(e.pointerId);
    const p=imagePoint(e);
    fingers.set(e.pointerId,p);
    if(fingers.size===1)gesture={...p,moved:false};
    else{gesture.moved=true;gesture.pinch=pinch();}
  };
  stage.onpointermove=e=>{
    const prev=fingers.get(e.pointerId);
    if(!prev||!gesture)return;
    const p=imagePoint(e);
    fingers.set(e.pointerId,p);
    if(fingers.size===2){
      const next=pinch(),last=gesture.pinch;
      magnify(next.d/last.d,last.x,last.y,next.x-last.x,next.y-last.y);
      gesture.pinch=next;
    }else{
      if(Math.hypot(p.x-gesture.x,p.y-gesture.y)>6)gesture.moved=true;
      if(scale>1)fitImage(scale,dx+p.x-prev.x,dy+p.y-prev.y);
    }
  };
  stage.onpointerup=stage.onpointercancel=e=>{
    if(!fingers.delete(e.pointerId)||fingers.size||!gesture)return;
    const p=imagePoint(e);
    if(e.type==='pointerup'&&!gesture.pinch){
      const delta=p.x-gesture.x;
      if(!gesture.moved){
        if(scale>1)fitImage();
        else magnify(2.4,p.x,p.y);
      }else if(scale===1&&Math.abs(delta)>40&&Math.abs(delta)>Math.abs(p.y-gesture.y)){
        nextShot(delta<0?1:-1);
      }
    }
    gesture=null;
  };
  const gallery=$('.gallery');
  gallery.onpointerdown=e=>{
    if(!e.isPrimary)return;
    ignoreClick=false;
    swipeStart=e.clientX;
    gallery.setPointerCapture(e.pointerId);
  };
  gallery.onpointerup=e=>{
    if(!e.isPrimary)return;
    const delta=e.clientX-swipeStart;
    ignoreClick=Math.abs(delta)>8;
    if(Math.abs(delta)>40){
      const direction=delta<0?1:-1;
      if(matches[current].images.length>1)nextShot(direction);
      else renderProject(current+direction);
    }
  };
  gallery.onclick=e=>{
    if(e.detail&&ignoreClick)return;
    history.pushState({...history.state,viewing:true},'',location.href);
    openViewer();
  };
  for(const [name,tools] of Object.entries({
    'Front-end':['HTML','CSS','JavaScript','TypeScript','Tailwind CSS'],
    'Back-end':['PHP','Laravel','Node.js','MySQL','REST API','Discord.js'],
    'Platform':['Cloudflare','Vercel','IoT','Linux / Bash'],
    'Tools':['Git','GitHub','VS Code','Cursor','Codex','Antigravity']
  })){
    const title=document.createElement('h3'), row=document.createElement('div');
    title.textContent=name;
    row.className='tags';
    for(const tool of tools){
      const linked=projects.some(p=>p.tech.includes(tool));
      const tag=document.createElement(linked?'button':'span');
      tag.textContent=tool;
      if(linked){
        tag.insertAdjacentHTML('beforeend',icon('arrow'));
        tag.onclick=()=>navigate('projects',{tech:tool});
      }
      row.append(tag);
    }
    const group=document.createElement('article');
    const symbols={'Front-end':'globe','Back-end':'layers','Platform':'folder','Tools':'work'};
    title.insertAdjacentHTML('afterbegin',icon(symbols[name]));
    group.append(title,row);
    $('#tools').append(group);
  }
  document.addEventListener('keydown',e=>{
    if(flightActive||viewer.open)return;
    if(!portfolio.hidden) {
      if(e.key==='Escape')goBack();
      if(section==='projects'&&['ArrowLeft','ArrowRight'].includes(e.key)&&e.target!==filter){
        e.preventDefault();
        const inc=e.key==='ArrowLeft'?-1:1;
        if(e.target.closest('#thumbs')) showShot(shot+inc);
        else renderProject(current+inc);
      }
      return;
    }
    if(changing||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='Escape'&&inRoom)goBack();
    if(e.key==='+'||e.key==='=')zoom(1);
    if(e.key==='-')zoom(-1);
    if(e.key==='0')$('#reset').click();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')world?.rotate(e.key==='ArrowLeft'?.15:-.15);
  });
  // Load EmailJS only when a visitor submits a valid message.
  const owner = $('.email-line a').textContent;
  const form = $('#contact-form');
  const message = form.elements.message;
  const feedback = $('#feedback');
  let timer;
  $('#copy-email').onclick = async () => {
    try {
      await navigator.clipboard.writeText(owner);
      feedback.textContent = t('Alamat email disalin','Email address copied');
    } catch {
      const range = document.createRange();
      range.selectNodeContents($('.email-line a'));
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      feedback.textContent = t('Salin alamat yang dipilih','Copy the selected address');
    }
    clearTimeout(timer);
    timer = setTimeout(()=>{ feedback.textContent = ''; },2500);
  };
  function getMailer() {
    if (window.emailjs) return Promise.resolve(window.emailjs);
    return new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
      const timeout = setTimeout(reject,10000);
      script.onload = () => { clearTimeout(timeout); resolve(window.emailjs); };
      script.onerror = () => { clearTimeout(timeout); reject(); };
      document.head.append(script);
    });
  }
  message.oninput = () => message.setCustomValidity('');
  form.onsubmit = async e => {
    e.preventDefault();
    const submit = form.querySelector('button');
    if (submit.disabled) return;
    const data = new FormData(form);
    const [name,email,subject,body] = ['name','email','subject','message'].map(key => data.get(key).trim());
    const output = form.querySelector('[role=status]');
    if (!body) {
      message.setCustomValidity(t('Tuliskan pesanmu.','Please enter a message.'));
      message.reportValidity();
      return;
    }
    submit.disabled = true;
    output.textContent = t('Mengirim…','Sending…');
    try {
      const mailer = await getMailer();
      mailer.init({ publicKey: 'ID27XBMUYROT2P-Sy' });
      const now = new Date();
      await mailer.send('service_t6gttvr','template_en6yj23',{
        from_name:name, from_email:email, subject, message:body, to_email:owner,
        date:now.toLocaleDateString('id-ID'), time:now.toLocaleTimeString('id-ID')
      });
      form.reset();
      output.textContent = t('Pesan terkirim. Terima kasih!','Message sent. Thank you!');
      // A failed acknowledgement must never cause a duplicate submission.
      try {
        await mailer.send('service_t6gttvr','template_2luf90z',{
          to_email:email, to_name:name, name, from_name:'Lalu Deyndra Favian',
          message_id:'MSG'+Date.now().toString().slice(-6), year:now.getFullYear()
        });
      } catch {
        output.textContent = t('Pesan terkirim, tetapi email konfirmasi gagal dikirim.','Message sent, but the confirmation email failed.');
      }
    } catch {
      output.textContent = t('Pesan belum terkirim. ','Message could not be sent. ');
      const link = document.createElement('a');
      link.textContent = t('Buka aplikasi email','Open email app');
      link.href = 'mailto:'+owner+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body+'\n\n'+name+' <'+email+'>');
      output.append(link);
    } finally {
      submit.disabled = false;
    }
  };


  // Code Rush. The same simulation drives WebGL and the canvas fallback.
  const flight=$('#flight'), launch=$('#launch'), panel=$('#game-panel');
  const scoreText=$('#score'),lives=$('#lives'),start=$('#start');
  const flat=$('#flat');
  const goal=15;
  let gameView, running=false, state, frame=0, last=0, record=0;
  try { record=Number(localStorage.getItem('code-rush-best'))||0; } catch {}
  function makeFlatScene(){
    const ctx=flat.getContext('2d');
    const sprites=new Image();
    sprites.src='./assets/flight.webp';
    function drawSprite(index,x,y,size){
      ctx.drawImage(sprites,index*256,0,256,256,x-size/2,y-size/2,size,size);
    }
    function resize(){flat.width=flat.clientWidth;flat.height=flat.clientHeight;}
    function render({x,target,distance,items,time,boost}){
      const {width:w,height:h}=flat;
      const lane=Math.min(w*.29,h*.42);
      ctx.clearRect(0,0,w,h);
      ctx.strokeStyle='#fffbe494';
      ctx.lineWidth=2;
      ctx.setLineDash([13,11]);ctx.lineDashOffset=-distance*9;
      for(const i of [-1.5,-.5,.5,1.5]){
        ctx.beginPath();ctx.moveTo(w/2+i*lane*.14,h*.19);ctx.lineTo(w/2+i*lane*1.35,h);ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.textAlign='center';ctx.textBaseline='middle';
      const ready=sprites.complete&&sprites.naturalWidth>0;
      for(const item of items){
        if(item.taken)continue;
        const z=(item.z+55)/55,y=h*(.19+z*.58),xx=w/2+lane*item.lane*(.14+.86*z);
        const r=Math.min(lane*.26,70)*(.26+.74*z);
        const drawX=boost&&!item.bad?xx+(w/2+x*lane-xx)*Math.pow(z,6):xx;
        if(ready){
          drawSprite(item.bad?2:1,drawX,y,r*2.22);
          continue;
        }
        ctx.beginPath();ctx.arc(xx,y,r,0,Math.PI*2);
        ctx.fillStyle=item.bad?'#dd1941':'#ffcf64';ctx.fill();
        ctx.fillStyle='#281f48';ctx.font='bold '+r*.79+'px monospace';
        ctx.fillText(item.bad?'BUG':'</>',xx,y);
      }
      ctx.fillStyle='white';ctx.font=Math.min(lane*.8,120)+'px system-ui';
      ctx.save();
      ctx.translate(w/2+x*lane,h*.77+Math.sin(time*4)*3);
      if(boost){
        ctx.beginPath();ctx.arc(0,0,lane*.49,0,Math.PI*2);
        ctx.lineWidth=4;ctx.strokeStyle='#85faff';ctx.stroke();
      }
      if(ready){
        ctx.rotate((target-x)*.38);
        drawSprite(0,0,0,lane*1.03);
      }else{
        ctx.rotate(-Math.PI/4);
        ctx.fillText('✈',0,0);
      }
      ctx.restore();
    }
    return {resize,render};
  }
  const boost=$('#boost'), notice=$('#event');
  let bestPoints=0,noticeTimer;
  try {bestPoints=Number(localStorage.getItem('rush-points'))||0;} catch {}
  function notify(text) {
    notice.textContent=text;
    clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>{notice.textContent='';},1250);
  }
  function hud(){
    const s=state;
    scoreText.textContent=s.score;
    $('#goal').textContent=s.endless?' / ∞':' / '+goal;
    $('#stage').textContent=s.endless?t('Tanpa batas','Endless'):t('Tahap ','Stage ')+s.level+' / 3';
    $('#run-points').textContent=s.points.toLocaleString(t('id-ID','en-US'))+' '+t('poin','pts');
    $('#streak').textContent=s.streak>1?t('Kombo ×','Combo ×')+s.streak:'';
    lives.textContent='♥'.repeat(s.lives)+'♡'.repeat(3-s.lives);
    lives.setAttribute('aria-label',s.lives+t(' nyawa',' lives'));
    boost.disabled=s.charge<3||s.boost>0;
    boost.querySelector('span').textContent=s.boost>0?t('Terlindungi','Shielded'):s.charge===3?t('Turbo siap','Turbo ready'):'Turbo · '+s.charge+'/3';
    flight.classList.toggle('turbo',s.boost>0);
  }
  function showGame(mode){
    running=false;
    stopEngine();
    cancelAnimationFrame(frame);
    panel.hidden=false;
    panel.dataset.mode=mode;
    const won=mode==='won',intro=mode==='intro',paused=mode==='paused';
    $('#best').textContent=t('Rekor','Best')+' · '+bestPoints+' '+t('poin','pts')+' · '+record+' token';
    $('#instructions').hidden=!(intro||paused);
    $('#instructions').textContent=t('Geser atau tekan ← → untuk terbang. Setiap 3 token, ketuk Turbo atau tekan spasi untuk menembus bug dan menarik token.','Swipe or press ← → to fly. Every 3 tokens, tap Turbo or press Space to fly through bugs and attract tokens.');
    $('#game-title').textContent=intro?'Code Rush':paused?t('Jeda','Paused'):won?t('Kode lengkap!','Code complete!'):t('Penerbangan usai','Flight over');
    $('#game-prompt').textContent=intro?
      t('Ambil 15 token emas dalam 3 tahap. Hindari bug merah dan jaga kombo untuk melipatgandakan poin.','Collect 15 gold tokens across 3 stages. Dodge red bugs and keep your combo for extra points.'):
      paused?t('Lanjutkan saat kamu siap.','Continue when you’re ready.'):
      state.score+' token · '+state.points+' '+t('poin · kombo terbaik ×','pts · best combo ×')+state.longest;
    start.querySelector('span').textContent=intro?t('Mulai terbang','Start flying'):paused?t('Lanjutkan','Resume'):t('Main lagi','Play again');
    $('#endless').hidden=!won;
    start.focus();
  }
  function newGame(){
    state={x:0,target:0,items:[],time:0,distance:0,score:0,lives:3,flash:0,wave:0,spawn:0,
      level:1,points:0,streak:0,longest:0,charge:0,boost:0,endless:false,pattern:[]};
    notify('');
    hud();
  }
  function closeGame(){
    running=flightActive=false;
    stopEngine();
    cancelAnimationFrame(frame);
    home.classList.remove('playing');
    flight.hidden=true;
    flat.hidden=true;
    canvas.classList.remove('game');
    world?.resume();
    launch.disabled=false;
    launch.focus();
  }
  async function openGame(){
    if(changing||inRoom||!portfolio.hidden)return;
    launch.disabled=true;
    fx();
    await prepareWorld();
    if(!gameView&&world){
      try{
        const {makeFlightScene}=await import('./rush.js');
        gameView=makeFlightScene(world.renderer);
      }catch{gameView=null;}
    }
    world?.pause();
    flightActive=true;
    home.classList.add('playing');
    flight.hidden=false;
    if(!world||!gameView){
      flat.hidden=false;
      gameView=makeFlatScene();
    }else canvas.classList.add('game');
    newGame();
    gameView.resize();
    gameView.render(state);
    showGame('intro');
  }
  // Each wave has one reachable token. Later stages alternate slaloms and narrow gaps.
  function wave(){
    const s=state;
    if(!s.pattern.length){
      const patterns=[[0,1,0,-1],[1,1,0,-1,0],[-1,0,1,0]];
      if(s.level>1)patterns.push([0,1,-1,0],[1,0,-1,1,-1]);
      if(s.level>2)patterns.push([-1,1,-1,1,0],[0,-1,1,1,0,-1]);
      const pattern=patterns[s.wave===0?0:Math.floor(Math.random()*patterns.length)];
      const sign=Math.random()<.5?-1:1;
      s.pattern=pattern.map(l=>l*sign);
    }
    const lane=s.pattern.shift();
    const blocked=[-1,0,1].filter(n=>n!==lane);
    if(s.wave===0)blocked.length=0;
    else if(s.level===1||s.level===2&&s.wave%2)blocked.splice(Math.floor(Math.random()*2),1);
    s.items.push({lane,z:-49,bad:false,blocked});
    for(const other of blocked)s.items.push({lane:other,z:-49,bad:true});
    s.wave++;
    const spacing=[0,1.35,1.085,.92,.79][s.level];
    s.spawn=spacing*(s.wave%4===0?1.14:1);
  }
  function resolveWave(item){
    const s=state;
    const lane=Math.round(s.x);
    const collected=s.boost>0||lane===item.lane;
    const crash=!collected&&item.blocked.includes(lane);
    s.impactX=lane;
    s.damage=crash;
    if(collected){
      item.taken=true;
      s.flash=1;
      s.score++;
      s.streak++;
      s.longest=Math.max(s.longest,s.streak);
      const mult=Math.min(4,1+Math.floor((s.streak-1)/3));
      s.points+=100*mult;
      fx('get');
      if(s.boost<=0&&s.charge<3){
        s.charge++;
        if(s.charge===3)notify(t('Turbo siap!','Turbo ready!'));
      }
      if(!s.endless&&s.score%5===0&&s.score<goal){
        s.level++;
        s.pattern=[];
        notify(t('Tahap ','Stage ')+s.level);
      }
      if(s.score>record){record=s.score;save('code-rush-best',record);}
      if(s.points>bestPoints){bestPoints=s.points;save('rush-points',bestPoints);}
      if(!motion.matches)scoreText.animate([{scale:'1.6'},{scale:'1'}],{duration:310});
    }else{
      s.streak=0;
      if(crash){
        s.lives--;
        s.flash=1;
        fx('hit');
        if(!motion.matches)flight.animate([{boxShadow:'inset 0 0 80px #ff3247'},{boxShadow:'inset 0 0 0 transparent'}],{duration:440});
      }
    }
    hud();
  }
  function tick(now){
    if(!running)return;
    const dt=Math.min(.083,(now-last)/1000);
    last=now;
    const s=state;
    s.time+=dt;
    s.flash=Math.max(0,s.flash-dt*2.06);
    if(s.boost>0){
      s.boost=Math.max(0,s.boost-dt);
      if(!s.boost)hud();
    }
    s.x+=Math.max(-dt*7.5,Math.min(dt*7.5,s.target-s.x));
    const speed=17+s.level*3.25+(s.boost>0?7:0);
    throttle(speed,Math.abs(s.target-s.x));
    const dz=dt*speed;
    s.distance+=dz;
    s.spawn-=dt;
    if(s.spawn<=0)wave();
    for(const item of s.items){
      const before=item.z;
      item.z+=dz;
      if(before<0&&item.z>=0){
        if(!item.bad)resolveWave(item);
        else if(item.lane===Math.round(s.x))item.taken=true;
      }
    }
    s.items=s.items.filter(item=>item.z<6);
    gameView.render(s);
    if(s.lives<=0)showGame('lost');
    else if(!s.endless&&s.score>=goal)showGame('won');
    else frame=requestAnimationFrame(tick);
  }
  boost.onclick=()=>{
    if(!running||state.charge<3||state.boost>0)return;
    state.boost=3;
    state.charge=0;
    notify(t('Perisai aktif','Shield active'));
    fx('get');
    hud();
  };
  function steer(dir) {
    if(!running)return;
    const lane=Math.max(-1,Math.min(1,state.target+dir));
    if(lane!==state.target)fx('move');
    state.target=lane;
  }
  launch.onclick=openGame;
  function fly(){
    if(running)return;
    panel.hidden=true;
    fx();
    running=true;
    startEngine();
    last=performance.now();
    frame=requestAnimationFrame(tick);
  }
  start.onclick=()=>{
    if(panel.dataset.mode!=='paused')newGame();
    fly();
  };
  $('#endless').onclick=()=>{
    state.endless=true;
    state.level=4;
    state.items=[];
    state.pattern=[];
    state.spawn=0;
    notify(t('Terbang tanpa batas!','Endless flight!'));
    hud();
    fly();
  };
  $('#exit').onclick=closeGame;
  $('#pause').onclick=()=>showGame('paused');
  $('#left').onclick=()=>steer(-1);
  $('#right').onclick=()=>steer(1);
  let swipe;
  flight.onpointerdown=e=>{
    if(!running||e.target.closest('button'))return;
    swipe=e.clientX;
    flight.setPointerCapture(e.pointerId);
  };
  flight.onpointermove=e=>{
    if(swipe===undefined)return;
    const dx=e.clientX-swipe;
    if(Math.abs(dx)>38){steer(Math.sign(dx));swipe=e.clientX;}
  };
  flight.onpointerup=flight.onpointercancel=()=>{swipe=undefined;};
  document.addEventListener('keydown',e=>{
    if(!flightActive||e.repeat)return;
    if(e.key==='Escape'){
      if(running)showGame('paused');else closeGame();
    }else if(running){
      if(['ArrowLeft','a','A'].includes(e.key))steer(-1);
      if(['ArrowRight','d','D'].includes(e.key))steer(1);
      if(e.key===' '){e.preventDefault();boost.click();}
      if(['p','P'].includes(e.key)){e.preventDefault();showGame('paused');}
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)showGame('paused');});
  window.addEventListener('resize',()=>{
    if(flightActive){gameView.resize();gameView.render(state);}
  });

  renderLanguage();
  loadStatus();
  if(route())showRoute();
  else prepareWorld();
})();
