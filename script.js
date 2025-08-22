// DOM
const game = document.getElementById('game');
const player = document.getElementById('player');
const gift = document.getElementById('gift');
const giftTimerBar = document.getElementById('giftTimer');
const scoreEl = document.getElementById('score');
const timeEl = document.getElementById('time');
const livesWrap = document.getElementById('lives');
const iloveDiv = document.getElementById('ilove');
const toast = document.getElementById('toast');
const bgHearts = document.getElementById('backgroundHearts');
const loveSong = document.getElementById('loveSong');
const modal = document.getElementById('gameOver');
const finalScoreEl = document.getElementById('finalScore');
const bestScoreEl = document.getElementById('bestScore');
const finalMsgEl = document.getElementById('finalMsg');
const btnRestart = document.getElementById('btnRestart');
const btnShare = document.getElementById('btnShare');
const btnShare2 = document.getElementById('btnShare2');
const btnSound = document.getElementById('btnSound');
const bgUpload = document.getElementById('bgUpload');

// GAME STATE
let score = 0;
let best = Number(localStorage.getItem('love_best') || 0);
let lives = 3;
let gameTime = 60; // seconds
let playing = true;
let combo = 0;

let giftTTL = 3000; // ms allowed to collect current gift (will speed up)
let giftDeadline = 0;

let allowSound = true;
try { loveSong.volume = 0.3; loveSong.play().catch(()=>{}); } catch(e){}

const romanticMsgs = [
  "Ты моё сердечко ❤️",
  "Ты моё солнышко ☀️",
  "Всегда рядом 🌸",
  "Скучаю по тебе 😘",
  "Ты — моя удача 🍀",
  "Обожаю тебя 💋",
  "Ты лучшая в мире 💖",
];
const milestoneMsgs = [
  "Ты покоряешь мой мир 💫",
  "Моё сердце твоё навсегда 💍",
  "Ты — моя вселенная ✨",
];

// PLAYER & INPUT
let playerPos = { x: game.clientWidth * 0.5, y: game.clientHeight * 0.7 };
let giftPos = { x: 0, y: 0 };

// mouse + touch
const moveTo = (clientX, clientY) => {
  const rect = game.getBoundingClientRect();
  const x = Math.max(30, Math.min(rect.width - 30, clientX - rect.left));
  const y = Math.max(30, Math.min(rect.height - 30, clientY - rect.top));
  playerPos.x = x; playerPos.y = y;
  renderPlayer();
  spawnTrail(x, y);
  checkCollision();
};
game.addEventListener('mousemove', e => moveTo(e.clientX, e.clientY));
game.addEventListener('touchmove', e => { const t=e.touches[0]; moveTo(t.clientX,t.clientY); e.preventDefault(); }, {passive:false});

// RENDER
function renderPlayer(){
  player.style.left = `${playerPos.x}px`;
  player.style.top  = `${playerPos.y}px`;
}
function renderGift(){
  gift.style.left = `${giftPos.x}px`;
  gift.style.top  = `${giftPos.y}px`;
}

// LIVES UI
function drawLives(){
  livesWrap.innerHTML = '';
  for(let i=0;i<lives;i++){
    const d=document.createElement('div'); d.className='life';
    livesWrap.appendChild(d);
  }
}

// BACKGROUND HEARTS
function createBgHeart(){
  const h = document.createElement('div');
  h.className = 'heart';
  const size = Math.random()*18+10;
  h.style.width = `${size}px`; h.style.height = `${size}px`;
  h.style.left = `${Math.random()*100}%`;
  h.style.top = '100%';
  h.style.background = `hsl(${Math.random()*360},70%,70%)`;
  h.style.animationDuration = `${Math.random()*8+8}s`;
  bgHearts.appendChild(h);
  setTimeout(()=>h.remove(), 18000);
}
for(let i=0;i<20;i++) createBgHeart();
setInterval(createBgHeart, 1000);

// TRAIL
function spawnTrail(x,y){
  const p = document.createElement('div');
  p.className='spark';
  p.style.left = `${x}px`; p.style.top = `${y}px`;
  const s = Math.random()*10+6;
  p.style.width = `${s}px`; p.style.height = `${s}px`;
  p.style.background = `rgba(255,255,255,.85)`;
  game.appendChild(p);
  p.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:0.9},{transform:'translate(-50%,-80%) scale(0.3)',opacity:0}],{duration:600,easing:'ease-out'});
  setTimeout(()=>p.remove(),600);
}

// SOUNDS (без файлов — через WebAudio)
let ctx;
function playTone(freq=880, time=0.08, type='sine', gain=0.05){
  if(!allowSound) return;
  try{
    ctx = ctx || new (window.AudioContext||window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.value=freq;
    g.gain.value=gain;
    o.connect(g); g.connect(ctx.destination);
    o.start();
    setTimeout(()=>{ o.stop(); }, time*1000);
  }catch(e){}
}
function popSound(){ playTone(1100,0.07,'triangle',0.06); }
function bonusSound(){ playTone(600,0.1,'sawtooth',0.06); playTone(1200,0.1,'square',0.04); }
function loseSound(){ playTone(220,0.25,'sine',0.08); }

// SOUND TOGGLE
btnSound.addEventListener('click', ()=>{
  allowSound = !allowSound;
  btnSound.textContent = allowSound ? '🔊 Звук' : '🔇 Без звука';
  try{ loveSong.muted = !allowSound; if(allowSound) loveSong.play().catch(()=>{}); }catch(e){}
});

// SHARE
async function doShare(){
  const text = `Мой счёт в "Game": ${score}! Попробуешь побить?`;
  const url = location.href;
  if(navigator.share){
    try{ await navigator.share({title:'For YOU ❤️', text, url}); }catch(e){}
  }else{
    await navigator.clipboard.writeText(`${text} ${url}`);
    showToast('Ссылка скопирована 📋');
  }
}
btnShare.addEventListener('click', doShare);
btnShare2.addEventListener('click', doShare);

// BG UPLOAD
bgUpload.addEventListener('change', (e)=>{
  const file = e.target.files[0]; if(!file) return;
  const url = URL.createObjectURL(file);
  game.style.backgroundImage = `url(${url})`;
  game.style.backgroundSize = 'cover';
  game.style.backgroundPosition = 'center';
});

// MESSAGES
function showToast(msg){
  toast.textContent = msg;
  toast.classList.remove('show');
  // reflow
  void toast.offsetWidth;
  toast.classList.add('show');
}

// GIFT TYPES
const giftTypes = [
  {name:'black', color:'black', points:1},
  {name:'heart', color:'#ff2d55', points:2},
  {name:'star',  color:'#ffd166', points:3},
];

// SPAWN GIFT
function spawnGift(){
  const rect = game.getBoundingClientRect();
  const pad = 40;
  giftPos.x = Math.random()*(rect.width-pad*2)+pad;
  giftPos.y = Math.random()*(rect.height-pad*2)+pad;
  // random type
  const t = giftTypes[Math.floor(Math.random()*giftTypes.length)];
  gift.dataset.type = t.name;
  gift.style.background = t.color;
  // size variance
  const size = 34 + Math.floor(Math.random()*16);
  gift.style.width = size+'px';
  gift.style.height = size+'px';
  renderGift();

  // reset timer for this gift
  const difficultyFactor = 1 - Math.min(0.6, Math.floor(score/10)*0.1); // быстрее с ростом счёта
  const ttl = Math.max(1200, giftTTL * difficultyFactor);
  giftDeadline = performance.now() + ttl;
  // animate bar
  giftTimerBar.style.setProperty('--ttl', ttl);
  giftTimerBar.style.transformOrigin = 'left center';
  giftTimerBar.style.animation = 'none';
  void giftTimerBar.offsetWidth; // reflow
  giftTimerBar.style.animation = `giftbar ${ttl}ms linear forwards`;

  // scale in
  gift.style.transition = 'transform .2s';
  gift.style.transform = 'translate(-50%,-50%) scale(1)';
}
// CSS keyframes for gift bar (created dynamically for compatibility)
const styleEl = document.createElement('style');
styleEl.textContent = `
@keyframes giftbar { from { transform: scaleX(1) } to { transform: scaleX(0) } }
`;
document.head.appendChild(styleEl);

// COLLISION
function distance(a,b){ const dx=a.x-b.x, dy=a.y-b.y; return Math.hypot(dx,dy); }
function checkCollision(){
  const d = distance(playerPos, giftPos);
  const radius = Math.max(parseFloat(player.style.width||60)/2, 30);
  if(d < radius){
    collectGift();
  }
}
function collectGift(){
  // points by type
  const type = gift.dataset.type || 'black';
  const pts = (giftTypes.find(g=>g.name===type)?.points) || 1;
  score += pts;
  combo++;
  scoreEl.textContent = score;
  popSound();

  // burst
  burstHearts(giftPos.x, giftPos.y, 7 + Math.floor(Math.random()*4));

  // every 10 -> I LOVE YOU
  if(score % 10 === 0) showILoveYou();

  // combo bonus if >=3
  if(combo>=3){
    score += combo; scoreEl.textContent = score; bonusSound();
    showToast(`Комбо +${combo}! ✨`);
    combo = 0;
  }

  // milestones -> fireworks
  if([20,30,50].includes(score)){ fireworks(); showToast(milestoneMsgs[Math.floor(Math.random()*milestoneMsgs.length)]); }

  // random romantic message sometimes
  if(score>0 && score % 5 === 0){
    showToast(romanticMsgs[Math.floor(Math.random()*romanticMsgs.length)]);
  }

  // animate out & respawn
  gift.style.transform = 'translate(-50%,-50%) scale(0)';
  setTimeout(spawnGift, 180);
}

// HEART PARTICLES
function burstHearts(x,y,count=8){
  for(let i=0;i<count;i++){
    const h=document.createElement('div'); h.className='heart';
    h.style.left = x+'px'; h.style.top = y+'px';
    const s = Math.random()*16+10; h.style.width=`${s}px`; h.style.height=`${s}px`;
    h.style.background = `hsl(${Math.random()*360},70%,70%)`;
    game.appendChild(h);
    const ang = Math.random()*Math.PI*2;
    const dist = Math.random()*70+30;
    h.animate([
      { transform:'translate(-50%,-50%) scale(1)', opacity:1 },
      { transform:`translate(${Math.cos(ang)*dist}px, ${Math.sin(ang)*dist}px) scale(0.4)`, opacity:0 }
    ], { duration: 700, easing:'ease-out' });
    setTimeout(()=>h.remove(), 720);
  }
}

// FIREWORKS
function fireworks(){
  const cx = game.clientWidth/2, cy = game.clientHeight/2;
  for(let r=0;r<36;r++){
    const sp=document.createElement('div'); sp.className='spark';
    sp.style.left = cx+'px'; sp.style.top = cy+'px';
    const sz = Math.random()*10+6; sp.style.width=`${sz}px`; sp.style.height=`${sz}px`;
    sp.style.background = `hsl(${Math.random()*360},85%,70%)`;
    game.appendChild(sp);
    const ang = (Math.PI*2/36)*r;
    const dist = 120 + Math.random()*60;
    sp.animate([
      { transform:'translate(-50%,-50%) scale(1)', opacity:1 },
      { transform:`translate(${Math.cos(ang)*dist}px, ${Math.sin(ang)*dist}px) scale(0.2)`, opacity:0 }
    ], { duration: 900, easing:'ease-out' });
    setTimeout(()=>sp.remove(), 920);
  }
}

// I LOVE YOU center
function showILoveYou(){
  iloveDiv.textContent = "I LOVE YOU 😘❤️";
  iloveDiv.style.opacity = 1;
  iloveDiv.style.transform = 'translate(-50%,-50%) scale(1.2)';
  // small hearts around
  burstHearts(game.clientWidth/2, game.clientHeight/2, 12);
  setTimeout(()=>{
    iloveDiv.style.opacity = 0;
    iloveDiv.style.transform = 'translate(-50%,-50%) scale(1)';
  }, 1800);
}

// TIMER & LIFE LOSS
function tick(now){
  if(!playing) return;

  // game timer each second
  if(now - lastSecond >= 1000){
    gameTime--; timeEl.textContent = gameTime; lastSecond = now;
    if(gameTime<=0){ return gameOver(); }
  }
  // gift timeout
  if(now > giftDeadline){
    // missed gift
    loseLife();
    // reset deadline to avoid multiple hits in same frame
    giftDeadline = now + 999999;
    setTimeout(spawnGift, 120);
  }

  requestAnimationFrame(tick);
}
function loseLife(){
  lives--; combo=0; loseSound();
  drawLives();
  showToast('Упс, не успели 😅 — минус жизнь');
  if(lives<=0) gameOver();
}

// GAME OVER
function gameOver(){
  if(!playing) return;
  playing = false;
  finalScoreEl.textContent = score;
  best = Math.max(best, score);
  localStorage.setItem('love_best', String(best));
  bestScoreEl.textContent = best;
  if(score>=50) finalMsgEl.textContent = "Будь моей навсегда 💍";
  else if(score>=30) finalMsgEl.textContent = "Ты делаешь меня счастливым 💞";
  else finalMsgEl.textContent = "Ты — моё сердце ❤️";
  modal.classList.remove('hidden');
}

// RESTART
btnRestart.addEventListener('click', ()=>{
  score=0; combo=0; lives=3; gameTime=60; playing=true;
  scoreEl.textContent = score; timeEl.textContent = gameTime;
  drawLives(); modal.classList.add('hidden');
  spawnGift(); lastSecond = performance.now();
  requestAnimationFrame(tick);
});

// INIT
drawLives();
renderPlayer();
spawnGift();

let lastSecond = performance.now();
requestAnimationFrame(tick);
