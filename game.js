const WORDS = {
  S: ['a','about','and','any','as','ask','at','back','be','but','by','can','come','do','down','end','few','find','for','go','group','have','he','help','home','house','how','I','if','in','into','it','large','last','late','lead','life','line','man','many','may','more','move','new','no','not','now','of','on','one','open','or','other','out','own','part','plan','play','point','real','run','same','say','set','she','so','some','take','the','this','those','time','to','turn','up','use','want','we','what','who','with','work','you'],
  A: ['against','also','another','before','begin','both','change','child','could','course','day','each','early','face','form','from','get','give','great','hand','hold','just','know','leave','like','long','make','mean','might','most','must','number','old','only','over','person','place','right','should','show','since','stand','such','than','then','they','thing','think','very','way','when','while','word','would','write','year'],
  B: ['again','all','call','even','eye','fact','feel','good','here','high','increase','keep','nation','off','order','see','seem','small','still','tell','that','these','too','well','where','which','will','without'],
  C: ['after','because','become','between','consider','develop','during','first','follow','general','however','interest','little','look','need','never','people','present','problem','program','public','school','state','system','there','through','under','world'],
};

// Weighted pool: S=40%, A=30%, B=20%, C=10%
const WORD_POOL = [
  ...WORDS.S.flatMap(w => [w,w,w,w]),
  ...WORDS.A.flatMap(w => [w,w,w]),
  ...WORDS.B.flatMap(w => [w,w]),
  ...WORDS.C,
];

const FISH_EMOJIS = ['🐟','🐠','🐡','🦈','🐙','🦐','🦞','🦀'];

const $ = id => document.getElementById(id);

let state = {};

function init() {
  $('start-btn').addEventListener('click', startGame);
  $('restart-btn').addEventListener('click', () => showScreen('start-screen'));
  $('word-input').addEventListener('input', onInput);

  document.querySelectorAll('.timer-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.timer-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  document.querySelectorAll('.dir-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.dir-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });
}

function showScreen(id) {
  ['start-screen','game-screen','end-screen'].forEach(s => {
    $(s).classList.toggle('hidden', s !== id);
  });
}

function startGame() {
  const duration = parseInt(document.querySelector('.timer-btn.active').dataset.time);
  const direction = document.querySelector('.dir-btn.active').dataset.dir;
  state = {
    duration,
    direction,
    timeLeft: duration,
    score: 0,
    streak: 0,
    bestStreak: 0,
    charsTyped: 0,
    interval: null,
    activefish: [],
    lockedFish: null,
  };

  $('fish-lane').innerHTML = '';
  $('word-input').value = '';
  $('timer').textContent = duration;
  $('score').textContent = 0;
  $('streak').textContent = 0;
  showScreen('game-screen');
  $('word-input').focus();

  state.interval = setInterval(tick, 1000);
  refillFish();
}

function tick() {
  state.timeLeft--;
  $('timer').textContent = state.timeLeft;
  if (state.timeLeft <= 0) endGame();
}

function endGame() {
  clearInterval(state.interval);
  state.activefish.forEach(f => f.el.remove());
  state.activefish = [];

  const wpm = Math.round((state.charsTyped / 5) / (state.duration / 60));
  $('final-score').textContent = state.score;
  $('final-streak').textContent = state.bestStreak;
  $('final-wpm').textContent = wpm;
  showScreen('end-screen');
}

const TARGET_FISH = 4;

function refillFish() {
  while (state.activefish.length < TARGET_FISH && state.timeLeft > 0) spawnFish();
}

function spawnFish() {
  const word = WORD_POOL[Math.floor(Math.random() * WORD_POOL.length)];
  const emoji = FISH_EMOJIS[Math.floor(Math.random() * FISH_EMOJIS.length)];
  const lane = $('fish-lane');

  const el = document.createElement('div');
  el.className = 'fish-snack';
  el.innerHTML = `<div class="fish-body">${emoji}</div><div class="fish-word">${word}</div>`;

  // Duration: 7–10s depending on word length
  const dur = 7000 + word.length * 300;

  // Position and animate based on direction
  if (state.direction === 'ttb') {
    // 5 zones with random offset within each zone
    const zone = Math.floor(Math.random() * 5);
    const zoneW = (lane.clientWidth - 80) / 5;
    el.style.left = (10 + zone * zoneW + Math.random() * zoneW * 0.5) + 'px';
    el.style.top = '-60px';
    el.style.animation = `swim-ttb ${dur}ms linear forwards`;
  } else {
    // 4 zones with random offset within each zone
    const zone = Math.floor(Math.random() * 4);
    const zoneH = (lane.clientHeight - 80) / 4;
    el.style.top = (10 + zone * zoneH + Math.random() * zoneH * 0.5) + 'px';
    el.style.left = '-100px';
    el.style.animation = `swim-ltr ${dur}ms linear forwards`;
  }

  lane.appendChild(el);

  const fish = { el, word, typed: '' };
  state.activefish.push(fish);

  el.addEventListener('animationend', () => {
    if (state.lockedFish === fish) state.lockedFish = null;
    removeFish(fish);
    refillFish();
  });
}

function removeFish(fish) {
  state.activefish = state.activefish.filter(f => f !== fish);
  fish.el.remove();
}

function onInput(e) {
  const val = e.target.value.trim().toLowerCase();

  // On backspace/clear, reset all highlights and unlock
  if (!val) {
    state.lockedFish = null;
    state.activefish.forEach(f => { f.typed = ''; updateFishDisplay(f); });
    return;
  }

  // If locked fish left the screen, release lock
  if (state.lockedFish && !state.activefish.includes(state.lockedFish)) {
    state.lockedFish = null;
  }

  // If locked, stay locked regardless of mismatch (let user backspace to fix)
  if (state.lockedFish) {
    if (!state.lockedFish.word.startsWith(val)) return; // mistype — do nothing
    state.lockedFish.typed = val;
    updateFishDisplay(state.lockedFish);
    if (val === state.lockedFish.word) completefish(state.lockedFish);
    return;
  }

  // No lock — find first matching fish
  const best = state.activefish.find(f => f.word.startsWith(val));
  if (!best) { $('word-input').value = ''; return; }

  state.lockedFish = best;
  best.typed = val;
  updateFishDisplay(best);
  if (val === best.word) completefish(best);
}

function completefish(fish) {
  state.score++;
  state.streak++;
  state.charsTyped += fish.word.length;
  if (state.streak > state.bestStreak) state.bestStreak = state.streak;
  $('score').textContent = state.score;
  $('streak').textContent = state.streak;
  fish.el.classList.add('correct');
  state.lockedFish = null;
  setTimeout(() => { removeFish(fish); refillFish(); }, 300);
  $('word-input').value = '';
}

function updateFishDisplay(fish) {
  const typed = fish.typed;
  const rest = fish.word.slice(typed.length);
  fish.el.querySelector('.fish-word').innerHTML =
    `<span class="typed">${typed}</span>${rest}`;
}

init();
