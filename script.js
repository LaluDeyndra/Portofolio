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

  const detail = $('#detail');
  const finder = $('#finder');
  const cards = $('#cards');
  const prev = $('#prev');
  const next = $('#next-slide');
  const track = $('.track');
  const techFilter = $('#tech-filter');
  let category = 'all';
  let technology = '';
  let selection;
  let pageIndex = 0;
  let touchStart;
  const gallery = $('.gallery');
  gallery.addEventListener('touchstart', e => {
    touchStart = e.touches.length === 1 ? e.touches[0] : null;
  },{passive:true});
  gallery.addEventListener('touchend', e => {
    if (!touchStart || selection.images.length < 2) return;
    const dx = e.changedTouches[0].clientX - touchStart.clientX;
    const dy = e.changedTouches[0].clientY - touchStart.clientY;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy)*1.5)) showImage(dx < 0 ? pageIndex + 1 : pageIndex - 1);
    touchStart = null;
  },{passive:true});

  function renderCards() {
    const visible = projects.filter(p => technology ? p.tech.includes(technology) : category === 'all' || p.categories.includes(category));
    for (const button of all('[data-filter]')) button.setAttribute('aria-pressed', !technology && button.dataset.filter === category);
    techFilter.hidden = !technology;
    techFilter.querySelector('span').textContent = technology;
    techFilter.setAttribute('aria-label', t('Hapus filter ', 'Remove filter ') + technology);
    cards.replaceChildren(...visible.map(p => {
      const item = document.createElement('article');
      item.className = 'project-card';
      item.dataset.projectId = p.id;
      item.innerHTML = `
        <div class="cover">
          <div class="window">
            <div class="chrome"><i></i><i></i><i></i></div>
            <img draggable="false" loading="lazy" src="./assets/previews/${p.id}.webp" alt="">
          </div>
          <span class="project-status" data-id="${p.id}"></span>
        </div>
        <div class="card-foot">
          <h3><button class="inspect" aria-haspopup="dialog">${p.name}</button></h3>
          <p>${t(...p.type)}</p>
          <a class="icon" target="_blank" rel="noopener noreferrer" href="${p.url}" aria-label="${t('Buka ', 'Visit ')}${p.name}">${icon('arrow')}</a>
        </div>`;
      item.querySelector('button').addEventListener('click', () => openProject(p));
      return item;
    }));
    cards.scrollLeft = 0;
    renderStatus();
    updateSlider();
  }
  function filter(categoryName, tech = '') {
    category = categoryName;
    technology = tech;
    renderCards();
  }
  for (const button of all('[data-filter]')) button.addEventListener('click', () => filter(button.dataset.filter));
  techFilter.addEventListener('click', () => filter('all'));

  // Use the scroll position as the source of truth for swipes, mouse drag and keys.
  function updateSlider() {
    const x = cards.scrollLeft;
    const max = cards.scrollWidth - cards.clientWidth;
    prev.disabled = x < 2;
    next.disabled = x > max - 2;
    track.hidden = max < 2;
    const bar = track.firstElementChild;
    bar.style.width = (100 * cards.clientWidth / cards.scrollWidth) + '%';
    bar.style.transform = 'translateX(' + (100 * x / cards.clientWidth) + '%)';
    const step = cards.children.length > 1 ? cards.children[1].offsetLeft - cards.firstElementChild.offsetLeft : 0;
    // Let the preview lag behind the frame, then align it at the snap point.
    const progress = step && max > 0 ? x / max * Math.round(max / step) : 0;
    const shift = motion.matches ? 0 : Math.sin(progress * 2 * Math.PI) * Math.min(step * .05, 20);
    cards.style.setProperty('--parallax', shift + 'px');
  }
  let sliderFrame;
  cards.addEventListener('scroll', () => {
    if (!sliderFrame) sliderFrame = requestAnimationFrame(() => { sliderFrame = 0; updateSlider(); });
  });
  new ResizeObserver(updateSlider).observe(cards);
  function slide(dir) {
    const x = cards.scrollLeft;
    const stops = Array.from(cards.children, card => card.offsetLeft - cards.firstElementChild.offsetLeft);
    const end = cards.scrollWidth - cards.clientWidth;
    const target = dir > 0 ? stops.find(stop => stop > x + 3) ?? end : stops.reverse().find(stop => stop < x - 3) ?? 0;
    cards.scrollTo({left: target, behavior: motion.matches ? 'instant' : 'smooth'});
  }
  prev.onclick = () => slide(-1);
  next.onclick = () => slide(1);
  cards.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      slide(e.key === 'ArrowRight' ? 1 : -1);
    }
  });

  let drag, suppressClick = false;
  cards.addEventListener('pointerdown', e => {
    suppressClick = false;
    if (e.pointerType !== 'mouse' || e.button !== 0 || cards.scrollWidth <= cards.clientWidth || cards.children.length < 2) return;
    drag = { start: e.clientX, left: cards.scrollLeft };
  });
  cards.addEventListener('pointermove', e => {
    if (!drag || !e.buttons) return;
    const dx = e.clientX - drag.start;
    if (Math.abs(dx) < 6 && !suppressClick) return;
    suppressClick = true;
    cards.setPointerCapture(e.pointerId);
    cards.classList.add('dragging');
    cards.scrollLeft = drag.left - dx;
  });
  function endDrag() {
    if (!drag) return;
    if (suppressClick) {
      const dist = cards.scrollLeft - drag.left;
      const step = cards.children[1].offsetLeft - cards.firstElementChild.offsetLeft;
      const count = Math.abs(dist) < 35 ? 0 : Math.sign(dist) * Math.max(1, Math.round(Math.abs(dist) / step));
      cards.classList.remove('dragging');
      cards.scrollTo({left: drag.left + count * step, behavior: motion.matches ? 'instant' : 'smooth'});
    }
    drag = null;
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  cards.addEventListener('click', e => {
    if (suppressClick && e.detail) { e.preventDefault(); e.stopPropagation(); }
    suppressClick = false;
  }, true);

  function openProject(p) {
    selection = p;
    pageIndex = 0;
    $('#detail-title').textContent = p.name;
    $('#detail-copy').textContent = t(...p.description);
    $('#detail .project-status').dataset.id = p.id;
    $('#visit').href = p.url;
    $('#features').replaceChildren(...t(...p.features).map(label => {
      const li = document.createElement('li');
      li.textContent = label;
      return li;
    }));
    $('#tech').replaceChildren(...p.tech.map(label => {
      const span = document.createElement('span');
      span.textContent = label;
      return span;
    }));
    const thumbs = $('#thumbs');
    thumbs.hidden = p.images.length < 2;
    thumbs.replaceChildren(...p.images.map((file, i) => {
      const thumb = document.createElement('button');
      thumb.innerHTML = `<img src="./assets/img/${file}" alt="${p.name} ${i+1}">`;
      thumb.onclick = () => showImage(i);
      return thumb;
    }));
    showImage(0);
    renderStatus();
    detail.showModal();
    detail.scrollTop = 0;
  }
  function showImage(i) {
    pageIndex = (i + selection.images.length) % selection.images.length;
    $('#preview').src = './assets/img/' + selection.images[pageIndex];
    $('#preview').alt = selection.name + ' ' + (pageIndex + 1);
    all('#thumbs button').forEach((thumb,index) => thumb.setAttribute('aria-pressed', pageIndex === index));
  }
  detail.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') showImage(pageIndex + 1);
    if (e.key === 'ArrowLeft') showImage(pageIndex - 1);
  });
  for (const dialog of [detail, finder]) {
    dialog.querySelector('.close').onclick = () => dialog.close();
    dialog.onclick = e => {
      const bounds = dialog.getBoundingClientRect();
      if (e.target === dialog && (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom)) dialog.close();
    };
  }

  const technologies = {
    'Front-end': ['HTML', 'CSS', 'JavaScript', 'Tailwind CSS', 'TypeScript'],
    'Back-end': ['PHP', 'Laravel', 'Node.js', 'MySQL', 'REST API', 'Discord.js'],
    'Platform': ['Cloudflare', 'Vercel', 'IoT', 'Linux / Bash'],
    'Tools': ['Git', 'GitHub', 'VS Code', 'Cursor', 'Codex', 'Antigravity']
  };
  for (const [group, labels] of Object.entries(technologies)) {
    const row = document.createElement('div');
    row.className = 'tool-row';
    row.innerHTML = `<h3>${group}</h3><div class="tool-tags"></div>`;
    for (const label of labels) {
      const linked = projects.some(p => p.tech.includes(label));
      const tag = document.createElement(linked ? 'button' : 'span');
      tag.textContent = label;
      if (linked) {
        tag.insertAdjacentHTML('beforeend', icon('arrow'));
        tag.onclick = () => {
          filter('all', label);
          $('#projects').scrollIntoView();
          techFilter.focus({preventScroll:true});
        };
      }
      row.lastElementChild.append(tag);
    }
    $('#technologies').append(row);
  }

  // Navigation, preferences and local time.
  const language = $('#language');
  const languages = $('#languages');
  const menu = $('#menu-toggle');
  const nav = $('#links');
  const theme = $('#theme');
  const links = all('nav a');
  const sections = links.map(link => $(link.hash));
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
    menu.querySelector('use').setAttribute('href',open ? '#x' : '#menu');
  }
  function setLanguages(open) {
    languages.hidden = !open;
    language.setAttribute('aria-expanded', open);
  }
  menu.onclick = () => setMenu(!nav.classList.contains('open'));
  language.onclick = () => setLanguages(languages.hidden);
  function closeMenus(e) {
    if (!e.target.closest('.language')) setLanguages(false);
    if (!e.target.closest('#menu-toggle,nav') || e.target.closest('nav a')) setMenu(false);
  }
  document.addEventListener('click',closeMenus);
  document.addEventListener('focusin',e=>{
    if (!e.target.closest('nav')) closeMenus(e);
    else setLanguages(false);
  });

  const localized = all('[data-en]').map(el => [el,el.textContent]);
  const labels = all('[data-label]').map(el => [el,el.getAttribute('aria-label')]);
  function renderLanguage() {
    document.documentElement.lang = t('id','en');
    for (const [el,id] of localized) el.textContent = t(id,el.dataset.en);
    for (const [el,id] of labels) el.setAttribute('aria-label',t(id,el.dataset.label));
    for (const btn of languages.children) btn.setAttribute('aria-pressed',btn.lang === document.documentElement.lang);
    language.querySelector('span').textContent = t('ID','EN');
    $('.desk').alt = t('Meja kerja Lalu Deyndra', "Lalu Deyndra's workspace");
    $('#finder input').placeholder = t('Cari halaman atau proyek…','Search pages or projects…');
    renderCards();
  }
  for (const btn of languages.children) btn.onclick = () => {
    english = btn.lang === 'en';
    save('lang',t('ID','EN'));
    renderLanguage();
    setLanguages(false);
    language.focus({preventScroll:true});
  };
  function renderTheme() {
    const dark = document.documentElement.dataset.theme === 'dark';
    theme.setAttribute('aria-pressed',dark);
    theme.innerHTML = icon(dark ? 'sun' : 'moon');
  }
  theme.onclick = () => {
    const value = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = value;
    save('theme',value);
    renderTheme();
  };
  const clock = new Intl.DateTimeFormat('en-GB', { hour:'2-digit', minute:'2-digit', timeZone:'Asia/Jakarta' });
  function updateClock() {
    const now = new Date();
    $('#local-time').textContent = clock.format(now) + ' WIB';
    $('#local-time').dateTime = now.toISOString();
    $('#year').textContent = now.getFullYear();
  }
  let scrollFrame;
  function updatePage() {
    scrollFrame = 0;
    const boundary = $('header').offsetHeight + 75;
    let active = 0;
    sections.forEach((section,i) => { if (section.getBoundingClientRect().top <= boundary) active = i; });
    if (window.innerHeight + scrollY >= document.documentElement.scrollHeight - 2) active = links.length - 1;
    const nextLink = links[active];
    if (!nextLink.hasAttribute('aria-current')) {
      nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
      nextLink.setAttribute('aria-current','location');
    }
    const clamp = (x,limit) => Math.max(-limit,Math.min(x,limit));
    const progress = el => {
      const box = el.getBoundingClientRect();
      return motion.matches ? 0 : clamp((innerHeight - box.top*2 - box.height) / (innerHeight + box.height),1);
    };
    const maxDepth = innerWidth <= 760 ? 18 : 50;
    const depth = motion.matches ? 0 : clamp(scrollY*.105, maxDepth);
    const lift = progress(cards) * 10;
    const shift = progress($('.desk-frame')) * 7;
    $('.studio').style.setProperty('--depth', depth + 'px');
    cards.style.setProperty('--lift', lift + 'px');
    $('.desk').style.setProperty('--shift', shift + '%');
  }
  function schedulePage() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updatePage);
  }
  window.addEventListener('scroll',schedulePage,{passive:true});
  window.addEventListener('resize',schedulePage);
  motion.addEventListener('change',() => { updatePage(); updateSlider(); });

  // Quick search remains available through Ctrl/Cmd + K.
  const search = $('#finder input');
  function showMatches() {
    const term = search.value.trim().toLowerCase();
    const matches = [
      ...links.map(link => ({ name:link.textContent, keywords:link.hash, run:()=>link.click() })),
      ...projects.map(p => ({ name:p.name, keywords:p.tech.join(' '), run:()=>openProject(p) }))
    ].filter(item => (item.name+' '+item.keywords).toLowerCase().includes(term));
    $('#results').replaceChildren(...matches.map(item => {
      const button = document.createElement('button');
      button.textContent = item.name;
      button.onclick = () => { finder.close(); item.run(); };
      return button;
    }));
    if (!matches.length) $('#results').innerHTML = '<p>'+t('Tidak ada hasil.','No matches.')+'</p>';
  }
  function find() {
    search.value = '';
    showMatches();
    finder.showModal();
    search.focus();
  }
  $('#quick').onclick = find;
  search.oninput = showMatches;
  finder.addEventListener('keydown', e => {
    const options = [search,...all('#results button')];
    const i = options.indexOf(document.activeElement);
    if (['ArrowDown','ArrowUp'].includes(e.key)) {
      e.preventDefault();
      options[(i+(e.key==='ArrowDown'?1:-1)+options.length)%options.length].focus();
    }
    if (e.key === 'Enter' && i===0) { e.preventDefault(); options[1]?.click(); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!languages.hidden) { setLanguages(false); language.focus(); }
      if (nav.classList.contains('open')) { setMenu(false); menu.focus(); }
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (detail.open) detail.close();
      if (finder.open) finder.close();
      else find();
    }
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

  renderLanguage();
  renderTheme();
  updatePage();
  updateClock();
  setInterval(updateClock,10000);
  loadStatus();
})();
