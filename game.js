// ═══════════════════════════════════════════════
//  FísicaRush — game.js  (canvas puro, sem Phaser)
// ═══════════════════════════════════════════════

// ── Constantes físicas ──
const G = 800;   // gravidade px/s²
const SPD = 240;   // velocidade lateral px/s
const JMP = -570;  // impulso de pulo px/s

// ── Estado global ──
let playerName = 'Player', currentLevel = 1;
let score = 0, startTime = 0, elapsed = 0;
let gameRunning = false, levelComplete = false;
let animId = null;
let friction = 0.4; // μ
let player = {}, platforms = [], coins = [], flag = {}, particles = [];
let velHistory = [], lastSample = 0;
const keys = {};

// ── DOM cache ──
let gc, ctx, vc, vctx;

// ═══════════════════════════════════════════════
//  DEFINIÇÃO DAS FASES
// ═══════════════════════════════════════════════
// Canvas: 900×370. Chão: y=336, h=34

const LVLS = {
    1: {
        name: 'Fase 1 – Saltos Básicos',
        concept: 'MUV & Saltos',
        formula: 'h_max = v₀² / (2·g)',
        panel: null, timeGoal: 45,
        plats: [
            { x: 0, y: 336, w: 900, h: 34, t: 'ground' },
            { x: 170, y: 272, w: 110, h: 14, t: 'grass' },
            { x: 360, y: 215, w: 110, h: 14, t: 'grass' },
            { x: 545, y: 250, w: 110, h: 14, t: 'grass' },
            { x: 718, y: 185, w: 120, h: 14, t: 'grass' },
        ],
        coins: [
            { x: 192, y: 250 }, { x: 220, y: 250 },
            { x: 385, y: 193 }, { x: 413, y: 193 },
            { x: 571, y: 228 }, { x: 600, y: 228 },
            { x: 738, y: 163 }, { x: 768, y: 163 }, { x: 798, y: 163 },
        ],
        flag: { x: 820, y: 150 }, start: { x: 50, y: 290 }
    },
    2: {
        name: 'Fase 2 – Rampas e Energia',
        concept: 'Conservação de Energia',
        formula: 'Ep = mgh  →  Ec = ½mv²',
        panel: null, timeGoal: 55,
        plats: [
            { x: 0, y: 336, w: 900, h: 34, t: 'ground' },
            { x: 50, y: 130, w: 130, h: 14, t: 'grass', etag: 'alto' },
            { x: 240, y: 188, w: 120, h: 14, t: 'grass', etag: 'medio' },
            { x: 408, y: 248, w: 120, h: 14, t: 'grass', etag: 'baixo' },
            { x: 575, y: 175, w: 120, h: 14, t: 'grass', etag: 'medio' },
            { x: 730, y: 125, w: 130, h: 14, t: 'grass', etag: 'alto' },
        ],
        coins: [
            { x: 75, y: 108 }, { x: 105, y: 108 }, { x: 135, y: 108 },
            { x: 265, y: 166 }, { x: 293, y: 166 },
            { x: 433, y: 226 }, { x: 461, y: 226 },
            { x: 598, y: 153 }, { x: 626, y: 153 },
            { x: 750, y: 103 }, { x: 778, y: 103 }, { x: 806, y: 103 },
        ],
        flag: { x: 828, y: 90 }, start: { x: 60, y: 88 }
    },
    3: {
        name: 'Fase 3 – Superfície Escorregadia',
        concept: 'Atrito & Força Normal',
        formula: 'F_atrito = μ · N',
        panel: 'friction', timeGoal: 60,
        plats: [
            { x: 0, y: 336, w: 220, h: 34, t: 'ground' },
            { x: 220, y: 336, w: 260, h: 34, t: 'ice' },
            { x: 480, y: 336, w: 160, h: 34, t: 'rough' },
            { x: 640, y: 336, w: 260, h: 34, t: 'ground' },
            { x: 95, y: 268, w: 100, h: 14, t: 'grass' },
            { x: 305, y: 240, w: 100, h: 14, t: 'ice' },
            { x: 503, y: 254, w: 90, h: 14, t: 'rough' },
            { x: 678, y: 230, w: 110, h: 14, t: 'grass' },
        ],
        coins: [
            { x: 115, y: 245 }, { x: 142, y: 245 },
            { x: 325, y: 217 }, { x: 352, y: 217 }, { x: 379, y: 217 },
            { x: 520, y: 230 }, { x: 548, y: 230 },
            { x: 698, y: 207 }, { x: 726, y: 207 }, { x: 754, y: 207 }, { x: 782, y: 207 },
        ],
        flag: { x: 838, y: 302 }, start: { x: 38, y: 294 }
    },
    4: {
        name: 'Fase 4 – Corrida Final',
        concept: 'Lançamento Oblíquo',
        formula: 'x=v₀·cos(θ)·t\ny=v₀·sen(θ)·t − ½g·t²',
        panel: null, timeGoal: 75,
        plats: [
            { x: 0, y: 336, w: 900, h: 34, t: 'ground' },
            { x: 118, y: 276, w: 90, h: 14, t: 'grass' },
            { x: 268, y: 222, w: 80, h: 14, t: 'grass' },
            { x: 115, y: 165, w: 82, h: 14, t: 'grass' },
            { x: 295, y: 138, w: 90, h: 14, t: 'grass' },
            { x: 452, y: 188, w: 80, h: 14, t: 'ice' },
            { x: 583, y: 138, w: 90, h: 14, t: 'grass' },
            { x: 716, y: 186, w: 82, h: 14, t: 'rough' },
            { x: 798, y: 138, w: 82, h: 14, t: 'grass' },
        ],
        coins: [
            { x: 138, y: 254 }, { x: 158, y: 254 },
            { x: 288, y: 200 }, { x: 308, y: 200 },
            { x: 135, y: 143 }, { x: 158, y: 143 }, { x: 181, y: 143 },
            { x: 315, y: 116 }, { x: 338, y: 116 }, { x: 361, y: 116 },
            { x: 468, y: 165 },
            { x: 600, y: 116 }, { x: 623, y: 116 },
            { x: 732, y: 163 },
            { x: 815, y: 116 }, { x: 838, y: 116 },
        ],
        flag: { x: 852, y: 103 }, start: { x: 38, y: 294 }
    }
};

// ═══════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════
window.onload = () => {
    gc = document.getElementById('gameCanvas');
    ctx = gc.getContext('2d');
    vc = document.getElementById('velCanvas');
    vctx = vc.getContext('2d');

    window.addEventListener('keydown', e => {
        keys[e.code] = true;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });

    // Nav
    $('btn-play').onclick = () => { playerName = $('inp-name').value.trim() || 'Player'; refreshBests(); showScreen('levelselect'); };
    $('btn-instr').onclick = () => showScreen('instructions');
    $('btn-rank').onclick = () => { buildRanking(); showScreen('ranking'); };
    $('btn-instr-back').onclick = () => showScreen('menu');
    $('btn-ls-back').onclick = () => showScreen('menu');
    $('btn-rank-back').onclick = () => showScreen('menu');
    $('btn-next').onclick = () => { if (currentLevel < 4) startLevel(currentLevel + 1); else showScreen('menu'); };
    $('btn-replay').onclick = () => startLevel(currentLevel);
    $('btn-rmenu').onclick = () => showScreen('menu');

    document.querySelectorAll('.lcard').forEach(c =>
        c.addEventListener('click', () => startLevel(parseInt(c.dataset.lv)))
    );

    $('fric-slider').addEventListener('input', e => {
        friction = parseFloat(e.target.value);
        $('fric-val').textContent = friction.toFixed(2);
        const tag = friction < 0.25 ? '🧊 Muito escorregadio!' : friction > 0.7 ? '🪨 Muito rugoso!' : '✅ Controle normal';
        feedback(`μ = ${friction.toFixed(2)}\nF_atrito = ${friction.toFixed(2)}·N\n${tag}`);
        flashFormula();
    });
};

function $(id) { return document.getElementById(id); }

// ═══════════════════════════════════════════════
//  SCREEN MANAGER
// ═══════════════════════════════════════════════
function showScreen(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('s-' + name).classList.add('active');
    if (name !== 'game' && animId) { cancelAnimationFrame(animId); animId = null; gameRunning = false; }
}

// ═══════════════════════════════════════════════
//  START LEVEL
// ═══════════════════════════════════════════════
function startLevel(lv) {
    currentLevel = lv;
    const def = LVLS[lv];
    score = 0; levelComplete = false; friction = 0.4;
    particles = []; velHistory = []; lastSample = 0;

    platforms = def.plats.map(p => ({ ...p }));
    coins = def.coins.map((c, i) => ({ x: c.x, y: c.y, r: 11, collected: false, anim: i * 0.6 }));
    flag = { ...def.flag, w: 28, h: 58, reached: false };

    const ps = def.start;
    player = { x: ps.x, y: ps.y, w: 28, h: 44, vx: 0, vy: 0, onGround: false, facing: 1, runT: 0 };

    // Panel
    $('p-concept-name').textContent = def.concept;
    $('p-formula').textContent = def.formula;
    const fc = $('fric-ctrl');
    fc.style.display = def.panel === 'friction' ? 'block' : 'none';
    $('fric-slider').value = '0.4'; $('fric-val').textContent = '0.40';
    $('hud-phase-badge').textContent = `Fase ${lv}`;
    feedback('Use ← → para mover e ↑ para pular.\nColete todas as moedas! 🪙');
    updateHUD();

    showScreen('game');
    startTime = performance.now();
    gameRunning = true;

    if (animId) cancelAnimationFrame(animId);
    lastTS = 0;
    animId = requestAnimationFrame(loop);
}

// ═══════════════════════════════════════════════
//  GAME LOOP
// ═══════════════════════════════════════════════
let lastTS = 0;
function loop(ts) {
    const dt = Math.min((ts - lastTS) / 1000, 0.05);
    lastTS = ts;
    if (gameRunning) update(dt);
    render();
    animId = requestAnimationFrame(loop);
}

// ═══════════════════════════════════════════════
//  UPDATE
// ═══════════════════════════════════════════════
function update(dt) {
    if (levelComplete) return;

    elapsed = (performance.now() - startTime) / 1000;

    // ── Input ──
    const goL = keys['ArrowLeft'] || keys['KeyA'];
    const goR = keys['ArrowRight'] || keys['KeyD'];
    const goU = keys['ArrowUp'] || keys['KeyW'] || keys['Space'];

    // ── Determine platform under player for friction type ──
    let curFric = friction; // default
    const footY = player.y + player.h;
    for (const p of platforms) {
        if (player.x + player.w > p.x && player.x < p.x + p.w &&
            footY >= p.y && footY <= p.y + p.h + 4) {
            if (p.t === 'ice') curFric = currentLevel === 3 ? friction * 0.2 : 0.12;
            if (p.t === 'rough') curFric = currentLevel === 3 ? Math.min(friction * 1.8, 1.0) : 0.85;
            break;
        }
    }

    // ── Lateral movement ──
    if (goL) { player.vx = -SPD; player.facing = -1; }
    else if (goR) { player.vx = SPD; player.facing = 1; }
    else {
        const decel = curFric * G * dt;
        if (Math.abs(player.vx) < decel) player.vx = 0;
        else player.vx -= Math.sign(player.vx) * decel;
    }

    // ── Phase 2: energy – gain speed when descending ──
    if (currentLevel === 2) {
        // Already handled by gravity; show feedback based on height
        const relH = Math.max(0, 336 - (player.y + player.h));
        const theorV = Math.sqrt(2 * G / 100 * relH); // scaled for display
        if (Math.abs(player.vy) > 50 && player.vy > 0) flashFormula();
    }

    // ── Gravity ──
    player.vy += G * dt;

    // ── Jump ──
    if (goU && player.onGround) {
        player.vy = JMP;
        player.onGround = false;
        keys['ArrowUp'] = keys['KeyW'] = keys['Space'] = false;
        // Feedback
        const hMax = (JMP * JMP) / (2 * G);
        feedback(`🦘 Pulo executado!\nh_max = v₀²/(2g)\nh_max ≈ ${(hMax / 60).toFixed(1)} m`);
        flashFormula();
    }

    // ── Move ──
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // ── Collision ──
    player.onGround = false;
    for (const p of platforms) collide(player, p);

    // ── World bounds ──
    if (player.x < 0) { player.x = 0; player.vx = 0; }
    if (player.x + player.w > 900) { player.x = 900 - player.w; player.vx = 0; }
    if (player.y > 420) { player.y = 420; player.vy = 0; } // safety net

    // ── Coins ──
    let anyNew = false;
    for (const c of coins) {
        if (c.collected) continue;
        c.anim += dt * 2.5;
        if (rectsOverlap(player, { x: c.x - c.r, y: c.y - c.r, w: c.r * 2, h: c.r * 2 })) {
            c.collected = true; score += 10; anyNew = true;
            spawnParts(c.x, c.y, '#ffd700', 10);
        }
    }
    if (anyNew) {
        const left = coins.filter(c => !c.collected).length;
        feedback(left === 0
            ? '🌟 Todas as moedas coletadas!\nVá até a bandeira!'
            : `🪙 +10 pontos! Ainda faltam ${left} moeda${left > 1 ? 's' : ''}!`);
    }

    // ── Flag ──
    const allCollected = coins.every(c => c.collected);
    if (allCollected && rectsOverlap(player, { x: flag.x, y: flag.y, w: flag.w, h: flag.h })) {
        completeLevel();
        return;
    }

    // ── Velocity history for graph ──
    if (elapsed - lastSample > 0.08) {
        velHistory.push({ t: elapsed, v: Math.abs(player.vx) / 60 }); // px→m/s scale
        if (velHistory.length > 100) velHistory.shift();
        lastSample = elapsed;
    }

    // ── Particles ──
    particles = particles.filter(p => p.life > 0);
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }

    // ── Phase 3 friction feedback on ice/rough ──
    if (currentLevel === 3) {
        for (const p of platforms) {
            if (p.t === 'ice' && rectsOverlap(player, p) && Math.abs(player.vx) > 20) {
                if (Math.random() < 0.02)
                    feedback(`🧊 Gelo! μ_efetivo = ${(friction * 0.2).toFixed(2)}\nF_atrito baixa → escorregando!`);
            }
        }
    }

    updateHUD();
}

// ── AABB Collision ──
function collide(p, plat) {
    if (!rectsOverlap(p, plat)) return;
    const oL = (p.x + p.w) - plat.x, oR = (plat.x + plat.w) - p.x;
    const oT = (p.y + p.h) - plat.y, oB = (plat.y + plat.h) - p.y;
    const mH = Math.min(oL, oR), mV = Math.min(oT, oB);
    if (mV <= mH) {
        if (oT < oB) { p.y = plat.y - p.h; if (p.vy > 0) p.vy = 0; p.onGround = true; }
        else { p.y = plat.y + plat.h; if (p.vy < 0) p.vy = 0; }
    } else {
        if (oL < oR) { p.x = plat.x - p.w; if (p.vx > 0) p.vx = 0; }
        else { p.x = plat.x + plat.w; if (p.vx < 0) p.vx = 0; }
    }
}
function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// ── Particles ──
function spawnParts(x, y, color, n) {
    for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i / n), sp = 80 + Math.random() * 120;
        particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color, life: .7 + Math.random() * .3 });
    }
}

// ── Level Complete ──
function completeLevel() {
    if (levelComplete) return;
    levelComplete = true;
    gameRunning = false;
    spawnParts(player.x + player.w / 2, player.y + player.h / 2, '#00ff88', 30);
    const timeBonus = Math.max(0, Math.floor((LVLS[currentLevel].timeGoal - elapsed) * 2));
    const coinBonus = coins.filter(c => c.collected).length * 10;
    score += 100 + timeBonus;
    saveScore(playerName, score, elapsed, currentLevel);

    const stars = elapsed < LVLS[currentLevel].timeGoal * 0.6 ? '⭐⭐⭐' :
        elapsed < LVLS[currentLevel].timeGoal ? '⭐⭐' : '⭐';

    setTimeout(() => {
        $('r-stars').textContent = stars;
        $('r-title').textContent = currentLevel < 4 ? 'FASE COMPLETA! 🎉' : 'VOCÊ VENCEU! 🏆';
        $('r-phase').textContent = LVLS[currentLevel].name;
        $('r-score').textContent = score;
        $('r-time').textContent = elapsed.toFixed(1) + 's';
        $('r-coins').textContent = coins.filter(c => c.collected).length + '/' + coins.length;
        $('btn-next').textContent = currentLevel < 4 ? 'Próxima Fase ▶' : '🏠 Menu';
        showScreen('result');
    }, 1200);
}

// ═══════════════════════════════════════════════
//  RENDER
// ═══════════════════════════════════════════════
function render() {
    ctx.clearRect(0, 0, 900, 370);

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, 370);
    sky.addColorStop(0, '#5da0e8'); sky.addColorStop(1, '#a8d8f0');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 900, 370);

    drawBgElements();
    drawPlatforms();
    drawFlag();
    drawCoins();
    drawPlayer();
    drawParticles();
    drawPhysicsPanel();
}

// ── Background (mountains + clouds) ──
function drawBgElements() {
    // Mountains
    ctx.fillStyle = '#7cb8e8';
    drawMountain(120, 336, 180); drawMountain(400, 336, 220); drawMountain(680, 336, 160);
    ctx.fillStyle = '#9accea';
    drawMountain(260, 336, 130); drawMountain(560, 336, 150); drawMountain(800, 336, 110);

    // Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    drawCloud(80, 50, 60); drawCloud(330, 40, 80); drawCloud(600, 55, 65); drawCloud(820, 45, 55);
}
function drawMountain(x, y, h) {
    ctx.beginPath(); ctx.moveTo(x - h * .8, y); ctx.lineTo(x, y - h); ctx.lineTo(x + h * .8, y); ctx.closePath(); ctx.fill();
}
function drawCloud(x, y, r) {
    ctx.beginPath(); ctx.arc(x, y, r * .55, 0, Math.PI * 2);
    ctx.arc(x + r * .5, y - r * .2, r * .4, 0, Math.PI * 2);
    ctx.arc(x - r * .4, y - r * .15, r * .38, 0, Math.PI * 2); ctx.fill();
}

// ── Platforms ──
const PLT_COLS = {
    ground: { top: '#66BB6A', bot: '#5D4037' },
    grass: { top: '#4CAF50', bot: '#6D4C41' },
    ice: { top: '#b2ebf2', bot: '#80deea' },
    rough: { top: '#8D6E63', bot: '#6D4C41' },
};
function drawPlatforms() {
    for (const p of platforms) {
        const c = PLT_COLS[p.t] || PLT_COLS.ground;
        // Base
        ctx.fillStyle = c.bot;
        ctx.beginPath(); ctx.roundRect(p.x, p.y + 6, p.w, p.h, [0, 0, 4, 4]); ctx.fill();
        // Top grass/surface
        ctx.fillStyle = c.top;
        ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, 10, [4, 4, 0, 0]); ctx.fill();
        // Ice shine
        if (p.t === 'ice') {
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fillRect(p.x + 4, p.y + 1, p.w - 8, 3);
            ctx.fillStyle = 'rgba(150,230,255,0.25)';
            ctx.fillRect(p.x, p.y, p.w, p.h);
        }
        // Friction label on phase 3 ground sections
        if (currentLevel === 3 && p.t !== 'grass') {
            const labels = { ice: 'μ baixo 🧊', rough: 'μ alto 🪨', ground: 'normal' };
            ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = 'bold 10px Nunito,sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(labels[p.t] || '', p.x + p.w / 2, p.y + p.h + 12);
        }
        // Phase 2 energy tags
        if (currentLevel === 2 && p.etag) {
            const etags = { alto: '⬆ Alta Ep', medio: '↕ Média', baixo: '⬇ Alta Ec' };
            ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = 'bold 10px Nunito,sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(etags[p.etag] || '', p.x + p.w / 2, p.y - 5);
        }
        ctx.textAlign = 'left';
    }
}

// ── Flag ──
function drawFlag() {
    const allDone = coins.every(c => c.collected);
    const fx = flag.x, fy = flag.y;
    // Pole
    ctx.strokeStyle = '#888'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(fx + 4, fy + flag.h); ctx.lineTo(fx + 4, fy); ctx.stroke();
    // Flag banner
    ctx.fillStyle = allDone ? '#ff3344' : '#888';
    ctx.beginPath(); ctx.moveTo(fx + 4, fy); ctx.lineTo(fx + 28, fy + 10); ctx.lineTo(fx + 4, fy + 20); ctx.closePath(); ctx.fill();
    // Glow if ready
    if (allDone) {
        ctx.shadowBlur = 15; ctx.shadowColor = '#ff3344';
        ctx.fillStyle = '#ff3344';
        ctx.beginPath(); ctx.moveTo(fx + 4, fy); ctx.lineTo(fx + 28, fy + 10); ctx.lineTo(fx + 4, fy + 20); ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0;
    }
}

// ── Coins ──
function drawCoins() {
    const T = performance.now() / 1000;
    for (const c of coins) {
        if (c.collected) continue;
        const cy = c.y + Math.sin(c.anim + T) * 4;
        // Glow
        const g = ctx.createRadialGradient(c.x, cy, 2, c.x, cy, c.r * 1.8);
        g.addColorStop(0, 'rgba(255,215,0,.35)'); g.addColorStop(1, 'rgba(255,180,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, cy, c.r * 1.8, 0, Math.PI * 2); ctx.fill();
        // Coin body
        const cg = ctx.createRadialGradient(c.x - 3, cy - 3, 1, c.x, cy, c.r);
        cg.addColorStop(0, '#ffe566'); cg.addColorStop(1, '#c47a00');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(c.x, cy, c.r, 0, Math.PI * 2); ctx.fill();
        // Shine
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.beginPath(); ctx.arc(c.x - 3, cy - 3, 4, 0, Math.PI * 2); ctx.fill();
    }
}

// ── Player (cartoon boy) ──
function drawPlayer() {
    const p = player;
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
    if (p.facing === -1) ctx.scale(-1, 1);

    const hw = p.w / 2, hh = p.h / 2;

    // Body
    ctx.fillStyle = '#e65100';
    ctx.beginPath(); ctx.roundRect(-hw + 2, -hh + 16, p.w - 4, p.h - 16, [0, 0, 5, 5]); ctx.fill();
    // Pants
    ctx.fillStyle = '#1565C0';
    ctx.beginPath(); ctx.roundRect(-hw + 2, hh - 14, p.w - 4, 14, [0, 0, 5, 5]); ctx.fill();
    // Shoes
    ctx.fillStyle = '#212121';
    ctx.beginPath(); ctx.roundRect(-hw, hh - 4, 14, 8, 3); ctx.fill();
    ctx.beginPath(); ctx.roundRect(hw - 14, hh - 4, 14, 8, 3); ctx.fill();
    // Neck
    ctx.fillStyle = '#ffcc80';
    ctx.fillRect(-5, -hh + 10, 10, 8);
    // Head
    ctx.fillStyle = '#ffcc80';
    ctx.beginPath(); ctx.ellipse(0, -hh + 4, 13, 12, 0, 0, Math.PI * 2); ctx.fill();
    // Helmet
    const hg = ctx.createLinearGradient(-12, -hh - 6, 12, -hh + 8);
    hg.addColorStop(0, '#1976D2'); hg.addColorStop(1, '#0d47a1');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.roundRect(-12, -hh - 6, 24, 16, [8, 8, 3, 3]); ctx.fill();
    // Visor
    ctx.fillStyle = 'rgba(180,230,255,.82)';
    ctx.beginPath(); ctx.roundRect(-9, -hh - 2, 18, 9, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath(); ctx.roundRect(-9, -hh - 2, 7, 4, 2); ctx.fill();
    // Eye
    ctx.fillStyle = '#333';
    ctx.beginPath(); ctx.arc(5, -hh + 6, 2.5, 0, Math.PI * 2); ctx.fill();
    // Smile
    ctx.strokeStyle = '#b55'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, -hh + 9, 5, 0.2, Math.PI - 0.2); ctx.stroke();
    // Arms (slight run animation)
    const armSwing = Math.sin(performance.now() / 120 * (Math.abs(p.vx) > 10 ? 1 : 0)) * 12;
    ctx.fillStyle = '#e65100';
    ctx.beginPath(); ctx.roundRect(-hw - 4, -hh + 16 + armSwing, 7, 14, 3); ctx.fill();
    ctx.beginPath(); ctx.roundRect(hw - 3, -hh + 16 - armSwing, 7, 14, 3); ctx.fill();

    ctx.restore();
}

// ── Particles ──
function drawParticles() {
    for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
}

// ── Physics Panel (velocity graph) ──
function drawPhysicsPanel() {
    // Velocity graph
    const W = vc.width, H = vc.height;
    vctx.clearRect(0, 0, W, H);

    // Background
    vctx.fillStyle = '#060f1a'; vctx.fillRect(0, 0, W, H);
    // Grid
    vctx.strokeStyle = 'rgba(255,255,255,0.05)'; vctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) { vctx.beginPath(); vctx.moveTo(0, H * i / 4); vctx.lineTo(W, H * i / 4); vctx.stroke(); }
    for (let i = 1; i < 5; i++) { vctx.beginPath(); vctx.moveTo(W * i / 5, 0); vctx.lineTo(W * i / 5, H); vctx.stroke(); }

    // Axes labels
    vctx.fillStyle = '#334'; vctx.font = '9px monospace'; vctx.textAlign = 'right';
    vctx.fillText('v(m/s)', 38, 10); vctx.textAlign = 'left'; vctx.fillText('t(s)', W - 24, H - 4);

    // Data line
    if (velHistory.length > 1) {
        const maxV = Math.max(4, ...velHistory.map(d => d.v));
        const tMin = velHistory[0].t, tMax = Math.max(velHistory[velHistory.length - 1].t, tMin + 0.1);

        vctx.beginPath();
        vctx.strokeStyle = '#ff4455'; vctx.lineWidth = 2.5;
        velHistory.forEach((d, i) => {
            const px = ((d.t - tMin) / (tMax - tMin)) * (W - 20) + 10;
            const py = H - (d.v / maxV) * (H - 16) - 8;
            if (i === 0) vctx.moveTo(px, py); else vctx.lineTo(px, py);
        });
        vctx.stroke();

        // Current point dot
        const last = velHistory[velHistory.length - 1];
        const dotX = ((last.t - tMin) / (tMax - tMin)) * (W - 20) + 10;
        const dotY = H - (last.v / maxV) * (H - 16) - 8;
        vctx.fillStyle = '#ff4455'; vctx.beginPath(); vctx.arc(dotX, dotY, 4, 0, Math.PI * 2); vctx.fill();
        vctx.fillStyle = 'rgba(255,255,255,.8)'; vctx.font = '10px monospace';
        vctx.fillText(`${last.v.toFixed(1)}`, dotX + 6, dotY - 2);
    }
}

// ═══════════════════════════════════════════════
//  HUD & FEEDBACK
// ═══════════════════════════════════════════════
function updateHUD() {
    $('h-score').textContent = score;
    $('h-coins').textContent = coins.filter(c => c.collected).length + '/' + coins.length;
    $('h-time').textContent = elapsed.toFixed(1) + 's';
}

function feedback(msg) {
    const el = $('p-feedback');
    el.textContent = msg;
    el.classList.remove('flash');
    void el.offsetWidth; // reflow
    el.classList.add('flash');
}

function flashFormula() {
    const el = $('p-formula');
    el.style.background = 'rgba(0,200,255,0.25)';
    setTimeout(() => el.style.background = '', 400);
}

// ═══════════════════════════════════════════════
//  RANKING  (localStorage)
// ═══════════════════════════════════════════════
function saveScore(name, pts, time, lv) {
    const key = 'fisicaRush_scores';
    const all = JSON.parse(localStorage.getItem(key) || '[]');
    all.push({ name, pts, time: parseFloat(time.toFixed(1)), lv, date: Date.now() });
    all.sort((a, b) => b.pts - a.pts);
    localStorage.setItem(key, JSON.stringify(all.slice(0, 20)));
    // Also save best per level
    const bkey = `fisicaRush_best_lv${lv}`;
    const prev = JSON.parse(localStorage.getItem(bkey) || 'null');
    if (!prev || pts > prev.pts) localStorage.setItem(bkey, JSON.stringify({ pts, time }));
}

function buildRanking() {
    const all = JSON.parse(localStorage.getItem('fisicaRush_scores') || '[]');
    const list = $('rank-list');
    if (all.length === 0) { list.innerHTML = '<div style="color:#445;text-align:center;padding:20px">Nenhum registro ainda.</div>'; return; }
    list.innerHTML = all.slice(0, 10).map((r, i) => {
        const medal = i === 0 ? 'g' : i === 1 ? 's' : i === 2 ? 'b' : '';
        const icons = ['🥇', '🥈', '🥉'];
        return `<div class="rank-row">
      <span class="rpos ${medal}">${icons[i] || i + 1}</span>
      <span class="rname">${r.name}</span>
      <span class="rtm">F${r.lv} · ${r.time}s</span>
      <span class="rpts">${r.pts} pts</span>
    </div>`;
    }).join('');
}

function refreshBests() {
    for (let lv = 1; lv <= 4; lv++) {
        const b = JSON.parse(localStorage.getItem(`fisicaRush_best_lv${lv}`) || 'null');
        const el = $(`best-${lv}`);
        if (el) el.textContent = b ? `Melhor: ${b.pts}pts` : '';
    }
}
