/* app.js - Vanilla JS for UI interactions, mode switching, voice I/O, SOS countdown, simple charts, meal analyzer, localStorage caching */

(() => {
  // ---------- Helpers ----------
  const qs = s => document.querySelector(s);
  const qsa = s => document.querySelectorAll(s);
  const save = (k,v) => localStorage.setItem(k, JSON.stringify(v));
  const load = k => JSON.parse(localStorage.getItem(k));

  // ---------- Mode handling ----------
  const modeSelect = qs('#modeSelect');
  const healthScoreText = qs('#healthScore');
  const healthStatusText = qs('#healthStatusText');

  function applyMode(mode){
    document.documentElement.setAttribute('data-mode', mode);
    modeSelect.value = mode;
    save('hc_mode', mode);

    // Simplified UI changes per mode
    if(mode === 'simple'){
      // Big icons, less text
      healthStatusText.textContent = 'You’re doing well — stay hydrated!';
      qs('body').style.fontSize = '16px';
      // make tiles larger
      qsa('.tile').forEach(t => t.style.padding = '18px');
    } else if(mode === 'family'){
      healthStatusText.textContent = 'Quick summary: BP 120/78 • Sugar 6.1';
      qs('body').style.fontSize = '15px';
      qsa('.tile').forEach(t => t.style.padding = '14px');
    } else {
      healthStatusText.textContent = 'Detailed analytics available in Pro.';
      qs('body').style.fontSize = '14px';
      qsa('.tile').forEach(t => t.style.padding = '10px');
    }
  }

  modeSelect.addEventListener('change', e => applyMode(e.target.value));
  const initMode = load('hc_mode') || 'family';
  applyMode(initMode);

  // ---------- Navigation ----------
  const screens = qsa('.screen');
  const navButtons = qsa('.nav-btn');
  function showScreen(id){
    screens.forEach(s => {
      if(s.id === id){
        s.classList.add('active'); s.hidden = false;
      } else { s.classList.remove('active'); s.hidden = true; }
    });
    navButtons.forEach(b => {
      b.classList.toggle('active', b.dataset.screen === id);
    });
    // special: set focus
    setTimeout(()=>qs(`#${id} h2, #${id} h1`)?.focus(), 100);
  }
  navButtons.forEach(btn => btn.addEventListener('click', () => showScreen(btn.dataset.screen)));
  // quick action tiles
  qsa('.tile').forEach(t => t.addEventListener('click', () => {
    const target = t.dataset.target;
    if(target === 'emergency') showScreen('emergency');
    else if(target === 'meals') showScreen('meals');
    else if(target === 'vitals') showScreen('doctor');
    else showScreen('home');
  }));

  // default
  showScreen('home');

  // ---------- AI Assistant (basic simulated) ----------
  const chatArea = qs('#chatArea');
  const chatInput = qs('#chatInput');
  const sendBtn = qs('#sendBtn');
  function appendMsg(text, who='ai'){
    const div = document.createElement('div');
    div.className = `msg ${who}`;
    div.textContent = text;
    chatArea.appendChild(div);
    chatArea.scrollTop = chatArea.scrollHeight;
  }
  sendBtn.addEventListener('click', () => {
    const t = chatInput.value.trim();
    if(!t) return;
    appendMsg(t, 'user');
    chatInput.value = '';
    appendMsg('Thinking...', 'ai');
    // simulate typing and response
    setTimeout(()=> {
      // remove last "Thinking..." and replace
      const msgs = chatArea.querySelectorAll('.msg.ai');
      msgs[msgs.length -1].textContent = `AI: I recommend monitoring symptoms. If severe, press Emergency. (mode: ${modeSelect.value})`;
      if(modeSelect.value === 'simple') speakText("Please take rest and drink water.");
    }, 900);
  });

  // ---------- Voice Input (Web Speech) ----------
  const voiceBtn = qs('#voiceInputBtn');
  let recognition = null;
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(SpeechRecognition){
    recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.onresult = (ev) => {
      const text = ev.results[0][0].transcript;
      chatInput.value = text;
      sendBtn.click();
    };
    recognition.onerror = (ev) => console.error("Voice error", ev);
  } else {
    voiceBtn.title = 'Voice not supported in this browser';
    voiceBtn.disabled = true;
  }
  voiceBtn.addEventListener('click', () => {
    if(!recognition) return;
    if(voiceBtn.dataset.listening === '1'){
      recognition.stop();
      voiceBtn.dataset.listening = '0';
      voiceBtn.textContent = '🎙 Start';
    } else {
      recognition.start();
      voiceBtn.dataset.listening = '1';
      voiceBtn.textContent = '🎙 Listening...';
    }
  });

  // Ask AI voice button on home
  qs('#askAI').addEventListener('click', () => {
    showScreen('assistant');
    // auto-start voice
    if(recognition){ recognition.start(); voiceBtn.dataset.listening = '1'; voiceBtn.textContent = '🎙 Listening...'; }
  });

  // ---------- Text-to-Speech ----------
  function speakText(txt){
    try {
      const s = new SpeechSynthesisUtterance(txt);
      s.lang = 'en-US';
      window.speechSynthesis.speak(s);
    } catch (e){
      console.warn('TTS not available', e);
    }
  }
  // small speak button behavior on assistant messages (not shown as button in markup) — automatic for simple mode
  if(modeSelect.value === 'simple') speakText("Welcome back. You are doing well today.");

  // ---------- SOS Emergency -------
  const sosBtn = qs('#sosBtn');
  const sosCountdown = qs('#sosCountdown');
  const sosPulse = qs('#sosPulse');
  let sosTimer = null;
  sosBtn.addEventListener('click', () => {
    if(sosTimer) return; // already counting
    let t = 10; // seconds to auto-alert
    sosCountdown.textContent = `Auto alert in ${t}s — tap SOS again to cancel.`;
    sosPulse.style.display = 'block';
    sosTimer = setInterval(() => {
      t--;
      if(t <= 0){
        clearInterval(sosTimer); sosTimer = null;
        sosCountdown.textContent = 'Alert sent to emergency contacts!';
        sosPulse.style.display = 'none';
        // simulate call / alert
        speakText('Emergency alert sent. Help is on the way.');
      } else {
        sosCountdown.textContent = `Auto alert in ${t}s — tap SOS again to cancel.`;
      }
    }, 1000);
    // second click cancels
    const cancelOnce = () => {
      if(sosTimer){
        clearInterval(sosTimer); sosTimer = null;
        sosCountdown.textContent = 'Alert canceled';
        sosPulse.style.display = 'none';
      }
      sosBtn.removeEventListener('click', cancelOnce);
    };
    sosBtn.addEventListener('click', cancelOnce);
  });

  // geolocation (non-blocking)
  const currentLocationEl = qs('#currentLocation');
  if(navigator.geolocation){
    navigator.geolocation.getCurrentPosition(pos => {
      const {latitude, longitude} = pos.coords;
      currentLocationEl.textContent = `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
    }, err => {
      currentLocationEl.textContent = 'Location unavailable';
    }, {timeout:5000});
  } else currentLocationEl.textContent = 'Not supported';

  // ---------- Meal Analyzer (photo preview & simulated nutrition) ----------
  const mealPhoto = qs('#mealPhoto');
  const analyzeBtn = qs('#analyzeBtn');
  const mealResult = qs('#mealResult');
  const mealPreview = qs('#mealPreview');
  const mealAItxt = qs('#mealAItxt');

  mealPhoto.addEventListener('change', (e) => {
    const f = e.target.files[0];
    if(!f) return;
    const url = URL.createObjectURL(f);
    mealPreview.src = url;
    mealResult.hidden = false;
  });

  analyzeBtn.addEventListener('click', () => {
    // Simulate analysis — change bar widths randomly but deterministic-ish
    const r = Math.floor(Math.random()*30)+50; // carbs
    const p = Math.floor(Math.random()*30)+10;
    const f = 100 - r - p;
    qs('#carbBar').style.width = `${clamp(r,10,90)}%`;
    qs('#protBar').style.width = `${clamp(p,5,60)}%`;
    qs('#fatBar').style.width = `${clamp(Math.max(0,f),3,50)}%`;
    mealAItxt.textContent = 'AI: Your meal appears high in carbohydrates — a light 15-minute walk is suggested.';
    speakText('Meal analyzed. Suggest a 15 minute walk.');
    mealResult.hidden = false;
  });

  function clamp(v,min,max){ return Math.min(max,Math.max(min,v)); }

  qs('#addLogBtn').addEventListener('click', () => {
    // simple local log
    const logs = load('meal_logs') || [];
    logs.unshift({time:Date.now(), carbs:qs('#carbBar').style.width});
    save('meal_logs', logs);
    alert('Added to log');
  });

  // ---------- Simple doctor chart drawing (canvas) ----------
  function drawHeartChart(){
    const c = qs('#hrChart');
    if(!c) return;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    ctx.clearRect(0,0,w,h);
    // background grid
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,w,h);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#f1f5f9';
    for(let x=0;x<w;x+=40){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,h); ctx.stroke(); }
    for(let y=0;y<h;y+=20){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke(); }

    // draw heart rate-like waveform
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const points = 80;
    for(let i=0;i<points;i++){
      const px = (i/points)*w;
      const amp = 20 * Math.sin(i*0.6) + 30*Math.sin(i*0.2);
      const py = h/2 - amp;
      if(i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.stroke();
  }
  drawHeartChart();
  window.addEventListener('resize', () => { drawHeartChart(); });

  // tabs in doctor
  qsa('.tab').forEach(tab => tab.addEventListener('click', () => {
    qsa('.tab').forEach(t => t.classList.remove('active'));
    qsa('.tab-content').forEach(tc => { tc.classList.remove('active'); tc.hidden = true; });
    tab.classList.add('active');
    const id = tab.dataset.tab;
    const el = qs(`#${id}`) || qs(`#${id}Tab`);
    if(el){ el.classList.add('active'); el.hidden = false; }
    // redraw chart when reports selected
    if(id === 'reports') setTimeout(drawHeartChart, 200);
  }));

  // ---------- small extras ----------
  // Mode-specific onboarding: show simple voice confirmation when language changed
  qs('#langBtn').addEventListener('click', () => {
    const cur = qs('#langBtn').textContent.trim();
    qs('#langBtn').textContent = cur === 'EN' ? 'UR' : 'EN';
    speakText(cur === 'EN' ? 'Language switched to Urdu' : 'Language switched to English');
  });

  // doctor chat switch
  qs('#doctorChatSwitch').addEventListener('click', () => showScreen('doctor'));

  // bottom nav "reports" leads to doctor->reports
  qs('[data-screen="reports"]').addEventListener('click', () => {
    showScreen('doctor'); // recommended
    // activate Reports tab
    const reportsTab = Array.from(qsa('.tab')).find(t => t.dataset.tab === 'reports');
    reportsTab?.click();
  });

  // initial health ring animation (simulate)
  const ring = qs('.ring-progress');
  function setHealth(val){
    const circumference = 2*Math.PI*48;
    const offset = circumference - (val/100)*circumference;
    ring.style.strokeDashoffset = offset;
    healthScoreText.textContent = val;
    // color change
    if(val>75) ring.style.stroke = 'var(--primary)';
    else if(val>45) ring.style.stroke = 'var(--warning)';
    else ring.style.stroke = 'var(--danger)';
  }
  setHealth(92);

  // keyboard: nav by number keys 1..5 for quick testing
  window.addEventListener('keydown', (e) => {
    if(e.key >= '1' && e.key <= '5'){
      const idx = parseInt(e.key,10)-1;
      const mapping = ['home','assistant','doctor','home','emergency'];
      showScreen(mapping[idx]);
    }
  });

  // small accessibility: focus outlines
  document.addEventListener('keydown', (ev) => {
    if(ev.key === 'Tab') document.body.classList.add('show-focus');
  });

  // done
})();
