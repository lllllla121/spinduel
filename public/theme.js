/* Spinduel — theme picker (🎨 button in the top bar). Themes: Neon (default), Shadow, Y2K, Frutiger Aero.
   The choice is remembered in this browser. Load this in <head> so the theme applies before the page paints. */
(function () {
  const THEMES = [
    { id: 'neon', name: 'Neon', icon: '✨', sw: 'linear-gradient(135deg,#29e3ff,#7c5cff 50%,#ff4fd8)' },
    { id: 'shadow', name: 'Shadow', icon: '🌑', sw: 'radial-gradient(circle at 35% 35%,#3a1a4a,#09070d 70%)' },
    { id: 'y2k', name: 'Y2K', icon: '💿', sw: 'linear-gradient(135deg,#e9eef8,#8f9ab3 45%,#ff5ec4 70%,#5ee7ff)' },
    { id: 'aero', name: 'Frutiger Aero', icon: '🫧', sw: 'linear-gradient(180deg,#7fd6ff,#2fb8f0 55%,#7bd65a)' },
  ];
  const FONTS = {
    shadow: 'https://fonts.googleapis.com/css2?family=Cinzel:wght@600;800&display=swap',
    y2k: 'https://fonts.googleapis.com/css2?family=Orbitron:wght@600;800;900&display=swap',
    aero: 'https://fonts.googleapis.com/css2?family=Nunito:wght@500;700;800;900&display=swap',
  };
  const store = { get() { try { return localStorage.getItem('sd-theme'); } catch (e) { return null; } }, set(v) { try { localStorage.setItem('sd-theme', v); } catch (e) { /* ignore */ } } };
  const root = document.documentElement;
  const fontsAdded = {};
  function apply(id) {
    if (!THEMES.some((t) => t.id === id)) id = 'neon';
    if (id === 'neon') delete root.dataset.theme; else root.dataset.theme = id;
    if (FONTS[id] && !fontsAdded[id]) {
      fontsAdded[id] = true;
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONTS[id]; document.head.appendChild(l);
    }
    document.querySelectorAll('.theme-menu button').forEach((b) => b.classList.toggle('on', b.dataset.t === id));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = { neon: '#0a0a18', shadow: '#030305', y2k: '#000006', aero: '#5fc6ff' }[id];
  }

  // Grain texture for Shadow and Y2K.
  const GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.55'/%3E%3C/svg%3E\")";
  const STARS = 'radial-gradient(1px 1px at 20px 30px,#fff,transparent),radial-gradient(1px 1px at 120px 80px,#cfe8ff,transparent),radial-gradient(1.5px 1.5px at 60px 150px,#fff,transparent),radial-gradient(1px 1px at 170px 20px,#ffd6f5,transparent),radial-gradient(1px 1px at 90px 110px,#fff,transparent),radial-gradient(2px 2px at 150px 170px,#e4fbff,transparent)';

  const css = `
  /* ---------- picker ---------- */
  .theme-wrap{position:relative}
  @property --tb-a{syntax:'<angle>';inherits:false;initial-value:0deg}
  .theme-btn{position:relative;display:inline-flex;align-items:center;gap:7px;height:38px;padding:0 15px 0 11px;border-radius:999px;cursor:pointer;font:700 14px var(--body);color:#fff;white-space:nowrap;
    border:2px solid transparent;background:linear-gradient(#16163a,#16163a) padding-box,conic-gradient(from var(--tb-a),#29e3ff,#ff4fd8,#ffd23f,#3dff9a,#29e3ff) border-box;
    box-shadow:0 0 18px rgba(255,79,216,.4);animation:tbSpin 3.5s linear infinite;transition:transform .15s,box-shadow .15s}
  .theme-btn:hover{transform:translateY(-1px) scale(1.04);box-shadow:0 0 28px rgba(255,79,216,.65)}
  @keyframes tbSpin{to{--tb-a:360deg}}
  .theme-btn .tb-ico{font-size:18px;display:inline-block;animation:tbWiggle 2.8s ease-in-out infinite}
  @keyframes tbWiggle{0%,78%,100%{transform:rotate(0)}84%{transform:rotate(-16deg) scale(1.15)}90%{transform:rotate(12deg) scale(1.15)}96%{transform:rotate(-5deg)}}
  .theme-btn .tb-new{position:absolute;top:-8px;right:-8px;font:800 9px var(--mono);font-style:normal;letter-spacing:.06em;padding:2px 5px;border-radius:6px;background:#ffd23f;color:#0a0a18;box-shadow:0 2px 8px rgba(0,0,0,.45);animation:tbPop 1.4s ease-in-out infinite}
  @keyframes tbPop{50%{transform:scale(1.15)}}
  .theme-btn.seen .tb-new{display:none}
  html[data-theme=aero] .theme-btn{color:#063a5c;background:linear-gradient(#fff,#e9f7ff) padding-box,conic-gradient(from var(--tb-a),#0a96da,#21b04b,#ffd23f,#3dc6ff,#0a96da) border-box;box-shadow:0 4px 16px rgba(0,110,190,.35)}
  html[data-theme=y2k] .theme-btn{background:linear-gradient(#0b0d1f,#0b0d1f) padding-box,conic-gradient(from var(--tb-a),#5ee7ff,#ff5ec4,#b6ff3b,#9b7bff,#5ee7ff) border-box}
  html[data-theme=shadow] .theme-btn{background:linear-gradient(#0e0b13,#0e0b13) padding-box,conic-gradient(from var(--tb-a),#a897ff,#d1245e,#d9ac52,#6b42c2,#a897ff) border-box;box-shadow:0 0 18px rgba(209,36,94,.35)}
  @media (max-width:420px){.theme-btn{padding:0 11px 0 9px;font-size:13px}}
  @media (prefers-reduced-motion:reduce){.theme-btn,.theme-btn .tb-ico,.theme-btn .tb-new{animation:none}}
  .theme-menu{position:absolute;right:0;top:calc(100% + 10px);z-index:60;min-width:210px;padding:8px;border-radius:16px;background:#14142b;border:1px solid rgba(255,255,255,.14);box-shadow:0 20px 60px rgba(0,0,0,.55);display:none}
  .theme-menu.open{display:block;animation:themeIn .18s ease}
  @keyframes themeIn{from{opacity:0;transform:translateY(-6px)}}
  .theme-menu .tm-h{font:700 11px var(--mono);letter-spacing:.16em;color:#a19fc4;padding:6px 8px 8px}
  .theme-menu button{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border:0;border-radius:11px;background:transparent;color:#f4f3ff;font:600 15px var(--body);cursor:pointer;text-align:left}
  .theme-menu button:hover{background:rgba(255,255,255,.08)}
  .theme-menu button.on{background:rgba(255,255,255,.12)}
  .theme-menu button.on::after{content:'✓';margin-left:auto;font-weight:800}
  .theme-menu .sw{width:26px;height:26px;border-radius:8px;flex:none;border:1px solid rgba(255,255,255,.3)}

  html[data-theme] .grad{text-shadow:none}
  /* =================================================== SHADOW */
  html[data-theme=shadow]{--bg:#030305;--bg2:#0b0a10;--ink:#e8e2ee;--muted:#8d8499;--line:rgba(255,255,255,.07);--glass:rgba(255,255,255,.028);--glass2:rgba(255,255,255,.06);
    --pink:#d1245e;--violet:#6b42c2;--cyan:#a897ff;--lime:#86e6ab;--gold:#d9ac52;--red:#e0344f;--orange:#d9733a;--me:#a897ff;--opp:#e0345f;--display:'Cinzel',Georgia,serif}
  html[data-theme=shadow] body{background:radial-gradient(ellipse at 50% -10%,#15101e 0%,#030305 60%)}
  html[data-theme=shadow] .blob{filter:blur(120px);opacity:.22;animation-duration:40s}
  html[data-theme=shadow] .b1{background:radial-gradient(circle,#3d1259,transparent 65%)}
  html[data-theme=shadow] .b2{background:radial-gradient(circle,#5a0f24,transparent 65%);opacity:.28}
  html[data-theme=shadow] .b3{background:radial-gradient(circle,#1a1a2e,transparent 65%);opacity:.4}
  html[data-theme=shadow] .grid{display:none}
  html[data-theme=shadow] .bg::before{content:'';position:absolute;inset:-20%;background:radial-gradient(ellipse 40% 20% at 30% 70%,rgba(120,110,150,.10),transparent 70%),radial-gradient(ellipse 50% 25% at 70% 40%,rgba(90,80,120,.09),transparent 70%),radial-gradient(ellipse 35% 18% at 50% 90%,rgba(140,120,160,.08),transparent 70%);animation:fog 38s ease-in-out infinite alternate}
  html[data-theme=shadow] .bg::after{content:'';position:absolute;inset:0;background:${GRAIN},radial-gradient(ellipse at center,transparent 35%,rgba(0,0,0,.85) 100%);opacity:.5;mix-blend-mode:normal}
  @keyframes fog{to{transform:translate(8%,-4%) scale(1.15)}}
  html[data-theme=shadow] .topbar{background:rgba(3,3,5,.72);border-bottom:1px solid rgba(255,255,255,.04)}
  html[data-theme=shadow] .card{background:linear-gradient(160deg,rgba(24,18,30,.78),rgba(8,6,11,.86));border-color:rgba(255,255,255,.06);box-shadow:0 40px 90px -20px #000,inset 0 1px 0 rgba(255,255,255,.04)}
  html[data-theme=shadow] h1,html[data-theme=shadow] .intro h2,html[data-theme=shadow] .result h2,html[data-theme=shadow] .party-title,html[data-theme=shadow] .end-title{letter-spacing:.02em;text-shadow:0 0 30px rgba(168,151,255,.25)}
  html[data-theme=shadow] .grad{background:linear-gradient(90deg,#efe9f7,#a897ff 50%,#d1245e);-webkit-background-clip:text;background-clip:text;color:transparent}
  html[data-theme=shadow] .btn{background:rgba(255,255,255,.03);border-color:rgba(255,255,255,.1)}
  html[data-theme=shadow] .btn.primary{color:#f3ecff;background:linear-gradient(100deg,#2b1240,#5d1736 60%,#2b1240);background-size:200% 100%;border:1px solid rgba(209,36,94,.45);box-shadow:0 0 34px -6px rgba(209,36,94,.5),inset 0 1px 0 rgba(255,255,255,.08)}
  html[data-theme=shadow] .btn.primary:hover{box-shadow:0 0 44px -4px rgba(209,36,94,.7)}
  html[data-theme=shadow] .input{background:rgba(0,0,0,.6);border-color:rgba(255,255,255,.1)}
  html[data-theme=shadow] .eyebrow{color:#a897ff}
  html[data-theme=shadow] .toast{background:#0e0b13}

  /* =================================================== Y2K */
  html[data-theme=y2k]{--bg:#000006;--bg2:#070716;--ink:#f3f7ff;--muted:#a3b2d6;--line:rgba(190,215,255,.16);--glass:rgba(200,220,255,.06);--glass2:rgba(200,220,255,.12);
    --pink:#ff5ec4;--violet:#9b7bff;--cyan:#5ee7ff;--lime:#b6ff3b;--gold:#fff275;--red:#ff4d6d;--orange:#ffa23d;--me:#5ee7ff;--opp:#ff5ec4;--display:'Orbitron','Bricolage Grotesque',sans-serif;--radius:26px}
  html[data-theme=y2k] body{background:#000006}
  html[data-theme=y2k] .bg{background:${STARS};background-size:200px 200px}
  html[data-theme=y2k] .blob{filter:blur(70px);opacity:.28}
  html[data-theme=y2k] .b1{background:conic-gradient(from 90deg,#5ee7ff,#ff5ec4,#b6ff3b,#9b7bff,#5ee7ff);border-radius:50%}
  html[data-theme=y2k] .b2{background:radial-gradient(circle,#ff5ec4,transparent 65%)}
  html[data-theme=y2k] .b3{background:radial-gradient(circle,#5ee7ff,transparent 65%);opacity:.2}
  html[data-theme=y2k] .grid{display:block;top:auto;bottom:-10vh;left:-50%;right:-50%;height:55vh;opacity:.55;
    background-image:linear-gradient(rgba(94,231,255,.55) 2px,transparent 2px),linear-gradient(90deg,rgba(255,94,196,.55) 2px,transparent 2px);background-size:60px 60px;
    transform:perspective(380px) rotateX(62deg);transform-origin:50% 0;mask-image:linear-gradient(transparent,#000 40%);-webkit-mask-image:linear-gradient(transparent,#000 40%);animation:y2kGrid 3s linear infinite}
  @keyframes y2kGrid{to{background-position:0 60px,0 0}}
  html[data-theme=y2k] .bg::after{content:'';position:absolute;inset:0;background:${GRAIN};opacity:.32;mix-blend-mode:overlay}
  html[data-theme=y2k] .topbar{background:linear-gradient(180deg,rgba(20,24,40,.85),rgba(4,4,14,.7));border-bottom:1px solid rgba(190,215,255,.18)}
  html[data-theme=y2k] .card{background:linear-gradient(160deg,rgba(220,232,255,.13),rgba(120,140,200,.04) 45%,rgba(255,94,196,.05));border:1px solid rgba(200,220,255,.28);
    box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -1px 0 rgba(94,231,255,.2),0 0 0 1px rgba(0,0,0,.6),0 24px 70px -20px rgba(94,231,255,.35)}
  html[data-theme=y2k] h1,html[data-theme=y2k] .party-title{font-weight:900;text-transform:uppercase;font-size:clamp(34px,5.4vw,64px);line-height:1.05;
    background:linear-gradient(180deg,#ffffff 0%,#dfe7f7 38%,#6c7796 50%,#eef3ff 58%,#a4afca 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #20263a) drop-shadow(0 0 18px rgba(94,231,255,.35))}
  html[data-theme=y2k] .grad{background:linear-gradient(90deg,#5ee7ff,#b6ff3b 35%,#ff5ec4 70%,#9b7bff);-webkit-background-clip:text;background-clip:text;color:transparent}
  html[data-theme=y2k] .intro h2,html[data-theme=y2k] .result h2,html[data-theme=y2k] .mode-lbl,html[data-theme=y2k] .section-title{text-transform:uppercase;letter-spacing:.04em}
  html[data-theme=y2k] .eyebrow{color:#b6ff3b}
  html[data-theme=y2k] .btn{border-radius:999px;color:#121726;text-shadow:0 1px 0 rgba(255,255,255,.7);border:1px solid #2a3148;
    background:linear-gradient(180deg,#ffffff 0%,#dfe5f2 42%,#9aa4bd 50%,#cfd7ea 78%,#f4f7ff 100%);box-shadow:inset 0 1px 0 #fff,0 2px 0 #3a4260,0 6px 16px rgba(0,0,0,.45)}
  html[data-theme=y2k] .btn:hover{filter:brightness(1.07);background:linear-gradient(180deg,#ffffff 0%,#e9eefa 42%,#aab4cc 50%,#dde4f4 78%,#ffffff 100%)}
  html[data-theme=y2k] .btn.primary{color:#fff;text-shadow:0 1px 2px rgba(60,0,60,.6);border:1px solid rgba(255,255,255,.6);
    background:linear-gradient(180deg,#ffb3e6 0%,#ff5ec4 45%,#c42ea0 52%,#7a7dff 80%,#5ee7ff 100%);box-shadow:inset 0 2px 0 rgba(255,255,255,.75),inset 0 -3px 8px rgba(40,0,80,.35),0 0 26px rgba(255,94,196,.55)}
  html[data-theme=y2k] .btn.ghost{background:transparent;border-color:transparent;box-shadow:none;color:var(--muted);text-shadow:none}
  html[data-theme=y2k] .icon-btn{border-radius:50%;background:linear-gradient(180deg,#fff,#aab4cc);color:#121726;border:1px solid #2a3148}
  html[data-theme=y2k] .input{border-radius:999px;background:rgba(0,0,12,.7);border:1px solid rgba(200,220,255,.35);box-shadow:inset 0 2px 6px rgba(0,0,0,.6)}
  html[data-theme=y2k] .pill{border-color:rgba(200,220,255,.3)}
  html[data-theme=y2k] .mode-card,html[data-theme=y2k] .pcard{border-color:rgba(200,220,255,.2);box-shadow:inset 0 1px 0 rgba(255,255,255,.18)}
  html[data-theme=y2k] .party-link small{color:#3d4562;text-shadow:none}
  html[data-theme=y2k] .toast{background:#0b0d1f;border-color:rgba(200,220,255,.3)}

  /* =================================================== FRUTIGER AERO */
  html[data-theme=aero]{--bg:#bfe9ff;--bg2:#e8f8ff;--ink:#06324f;--muted:#2f6a8f;--line:rgba(255,255,255,.75);--glass:rgba(255,255,255,.42);--glass2:rgba(255,255,255,.65);
    --pink:#18a957;--violet:#1f7fe0;--cyan:#0a9ee0;--lime:#21b04b;--gold:#e8a200;--red:#e0344f;--orange:#f08a00;--me:#0a8fe0;--opp:#21a64a;
    --display:'Nunito','Segoe UI','Frutiger','Myriad Pro',sans-serif;--body:'Nunito','Segoe UI','Frutiger','Myriad Pro',sans-serif;--radius:24px}
  html[data-theme=aero] body{background:linear-gradient(180deg,#3fb7f5 0%,#8fd8ff 34%,#dff5ff 62%,#bdeca0 80%,#6cc94a 100%);background-attachment:fixed}
  html[data-theme=aero] .bg::before{content:'';position:absolute;left:-10%;right:-10%;bottom:-18vh;height:42vh;border-radius:50% 50% 0 0;background:radial-gradient(ellipse at 50% 0%,#a8ec7a,#4cb52f 60%,#2f8f1f);box-shadow:0 -10px 60px rgba(255,255,255,.6)}
  html[data-theme=aero] .bg::after{content:'';position:absolute;top:-20vmax;left:-10vmax;width:70vmax;height:70vmax;background:radial-gradient(circle,rgba(255,255,255,.85),rgba(255,255,255,0) 60%);opacity:.6}
  html[data-theme=aero] .blob{filter:none;opacity:.75;width:16vmax;height:16vmax;animation:aeroFloat 14s ease-in-out infinite alternate;
    background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.95) 0 8%,rgba(255,255,255,.25) 22%,rgba(140,215,255,.18) 55%,rgba(255,255,255,.55) 68%,transparent 70%)!important;box-shadow:inset 0 0 30px rgba(255,255,255,.4)}
  html[data-theme=aero] .b1{top:12%;left:6%}
  html[data-theme=aero] .b2{bottom:auto;top:52%;right:8%;width:22vmax;height:22vmax;animation-delay:-5s}
  html[data-theme=aero] .b3{top:22%;left:62%;width:9vmax;height:9vmax;animation-delay:-9s}
  @keyframes aeroFloat{to{transform:translateY(-5vmax) translateX(2vmax)}}
  html[data-theme=aero] .grid{display:none}
  html[data-theme=aero] .topbar{background:linear-gradient(180deg,rgba(255,255,255,.85),rgba(220,242,255,.6));border-bottom:1px solid rgba(255,255,255,.9);box-shadow:0 4px 20px rgba(0,90,150,.18)}
  html[data-theme=aero] .brand-word{color:#06324f}
  html[data-theme=aero] .card{background:linear-gradient(180deg,rgba(255,255,255,.86),rgba(235,248,255,.58));border:1px solid rgba(255,255,255,.95);box-shadow:0 14px 40px -8px rgba(0,80,140,.35),inset 0 1px 0 #fff}
  html[data-theme=aero] h1,html[data-theme=aero] .party-title{font-weight:900;color:#063a5c;text-shadow:0 2px 0 rgba(255,255,255,.8)}
  html[data-theme=aero] .grad{background:linear-gradient(90deg,#0a8fe0,#14b6c9 50%,#21b04b);-webkit-background-clip:text;background-clip:text;color:transparent}
  html[data-theme=aero] .eyebrow{color:#0a7fc4}
  html[data-theme=aero] .btn{border-radius:999px;color:#063a5c;border:1px solid #84c6ee;background:linear-gradient(180deg,#ffffff 0%,#eef8ff 48%,#cfeaff 52%,#f1faff 100%);box-shadow:inset 0 1px 0 #fff,0 3px 10px rgba(0,90,150,.2)}
  html[data-theme=aero] .btn:hover{background:linear-gradient(180deg,#ffffff 0%,#f6fbff 48%,#dff2ff 52%,#ffffff 100%);border-color:#4fb0ea}
  html[data-theme=aero] .btn.primary{color:#fff;text-shadow:0 -1px 0 rgba(0,60,110,.45);border:1px solid #0a7fc4;
    background:linear-gradient(180deg,#a5ecff 0%,#38c2f5 48%,#0a96da 52%,#3dc6ff 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),inset 0 -2px 6px rgba(0,70,140,.3),0 8px 20px -4px rgba(0,120,200,.55)}
  html[data-theme=aero] .btn.primary:hover{filter:brightness(1.06)}
  html[data-theme=aero] .btn.ghost{background:transparent;border-color:transparent;box-shadow:none}
  html[data-theme=aero] .icon-btn{border-radius:50%;background:linear-gradient(180deg,#fff,#d6efff);border:1px solid #9fd2f2}
  html[data-theme=aero] .input{background:#fff;color:#06324f;border:1px solid #9ccfee;box-shadow:inset 0 2px 4px rgba(0,60,110,.12)}
  html[data-theme=aero] .input:focus{border-color:#0a96da;box-shadow:0 0 0 4px rgba(10,150,218,.2)}
  html[data-theme=aero] .pill{background:rgba(255,255,255,.7)}
  html[data-theme=aero] .avatars button{background:rgba(255,255,255,.7);border-color:rgba(130,190,230,.5)}
  html[data-theme=aero] .avatars button.sel{border-color:#0a96da;background:#d9f1ff}
  html[data-theme=aero] .mode-card{background:linear-gradient(180deg,rgba(255,255,255,.8),rgba(230,246,255,.55));box-shadow:0 6px 18px -6px rgba(0,80,140,.3),inset 0 1px 0 #fff}
  html[data-theme=aero] .pcard,html[data-theme=aero] .av{background:rgba(255,255,255,.6)}
  html[data-theme=aero] .pips i:not(.on):not(.won):not(.fill){background:rgba(6,50,79,.16)}
  html[data-theme=aero] .room-code{color:#063a5c}
  html[data-theme=aero] .toast{background:#0b4f7a;color:#fff;border-color:rgba(255,255,255,.4)}
  html[data-theme=aero] .conn{color:#fff}
  /* the game area stays a deep glassy blue so every mini-game keeps its contrast */
  html[data-theme=aero] .stage,html[data-theme=aero] .board{--ink:#ffffff;--muted:#bfe6ff;--line:rgba(255,255,255,.16);--glass:rgba(255,255,255,.08);--glass2:rgba(255,255,255,.15);
    --pink:#ff6fb5;--violet:#7c9bff;--cyan:#5fe0ff;--lime:#6dff9e;--gold:#ffd84a;color:#fff;
    background:linear-gradient(180deg,rgba(14,104,160,.94),rgba(5,52,92,.96));border:1px solid rgba(255,255,255,.7);box-shadow:0 18px 50px -10px rgba(0,60,120,.55),inset 0 1px 0 rgba(255,255,255,.55)}
  html[data-theme=aero] .stage .btn:not(.primary){color:#063a5c}
  `;
  const st = document.createElement('style'); st.id = 'sd-themes'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
  apply(store.get());

  function mount() {
    const bar = document.querySelector('.top-right');
    if (!bar || bar.querySelector('.theme-wrap')) return;
    const wrap = document.createElement('div'); wrap.className = 'theme-wrap';
    let seen = false; try { seen = !!localStorage.getItem('sd-theme-seen'); } catch (e) { /* ignore */ }
    wrap.innerHTML = `<button class="theme-btn${seen ? ' seen' : ''}" id="theme-btn" title="Change theme" aria-label="Change theme" aria-haspopup="true" aria-expanded="false"><span class="tb-ico">🎨</span><span class="tb-txt">Themes</span><i class="tb-new">NEW</i></button>
      <div class="theme-menu" role="menu"><div class="tm-h">THEME</div>${THEMES.map((t) => `<button role="menuitemradio" data-t="${t.id}"><span class="sw" style="background:${t.sw}"></span>${t.icon} ${t.name}</button>`).join('')}</div>`;
    const mute = bar.querySelector('#mute');
    bar.insertBefore(wrap, mute || null);
    const btn = wrap.querySelector('#theme-btn'), menu = wrap.querySelector('.theme-menu');
    const close = () => { menu.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', (e) => {
      e.stopPropagation(); const o = menu.classList.toggle('open'); btn.setAttribute('aria-expanded', String(o));
      btn.classList.add('seen'); try { localStorage.setItem('sd-theme-seen', '1'); } catch (err) { /* ignore */ }
    });
    menu.addEventListener('click', (e) => { const b = e.target.closest('button[data-t]'); if (!b) return; store.set(b.dataset.t); apply(b.dataset.t); close(); });
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    apply(store.get());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
