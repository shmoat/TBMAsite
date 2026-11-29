import React, { useEffect, useRef, useState } from 'react';
import {
  STAGES,
  DECORS,
  SURVIVOR_SKILLS,
  LIMIT_BREAK_SKILLS,
  fmtTime,
  playSfx,
  getShipStats,
  getShardMult
} from './sanctuaryData';

export default function SurvivorArena({ gameState, stageId, isRaid = false, isOverclock = false, onComplete }) {
  const canvasRef = useRef(null);
  const runRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Snapshot initial run parameters on mount so background idle ticks never reset the run
  const initSnapRef = useRef(null);
  if (!initSnapRef.current) {
    const resolvedStage =
      STAGES.find((s) => s.id === (stageId || gameState.selectedStage)) || STAGES[0];
    initSnapRef.current = {
      stage: resolvedStage,
      stats: getShipStats(gameState, isOverclock),
      shards: gameState.shards || 0,
      raidsCleared: gameState.raidsCleared || 0,
      unlockedDecor: [...(gameState.pet?.unlockedDecor || [])],
      sound: gameState.sound !== false,
      isRaid,
      isOverclock
    };
  }

  // HUD DOM refs (updated directly in RAF loop for smooth 60 FPS)
  const xpFillRef = useRef(null);
  const lvRef = useRef(null);
  const hpFillRef = useRef(null);
  const hpTxtRef = useRef(null);
  const timeRef = useRef(null);
  const waveRef = useRef(null);
  const starRef = useRef(null);
  const carRef = useRef(null);
  const shardRunRef = useRef(null);
  const shieldPillRef = useRef(null);
  const bossWrapRef = useRef(null);
  const bossTitleRef = useRef(null);
  const bossFillRef = useRef(null);
  const bossHpTxtRef = useRef(null);

  const [phase, setPhase] = useState('playing'); // 'playing' | 'paused' | 'levelup'
  const [levelChoices, setLevelChoices] = useState([]);
  const [activeSkills, setActiveSkills] = useState(() => ({
    laser: 1,
    orbit: 0,
    nova: 0,
    comet: initSnapRef.current.stats.startComet || 0,
    lightning: initSnapRef.current.stats.startLightning || 0,
    cryo: initSnapRef.current.stats.startCryo || 0,
    magnet: 0,
    thruster: 0,
    hull: 0
  }));
  const [lbStacks, setLbStacks] = useState(0);

  const finishRun = (raidWon = false) => {
    const run = runRef.current;
    if (!run || run.finished) return;
    run.finished = true;
    run.mode = 'over';
    playSfx(
      initSnapRef.current.sound,
      raidWon ? 880 : 180,
      0.3,
      raidWon ? 'triangle' : 'sawtooth',
      0.06
    );
    onCompleteRef.current?.({
      isRaid: run.isRaid,
      raidWon,
      stageId: run.stage.id,
      stageName: run.stage.name,
      endlessWave: run.stage.endless ? run.wave : 0,
      time: run.time,
      kills: run.kills,
      bossesDefeated: run.bossesDefeated,
      starEarned: Math.floor(run.starEarned),
      carrotsEarned: Math.floor(run.carrotsEarned),
      dustEarned: Math.floor(run.dustEarned),
      shardsEarned: run.shardsEarned,
      droppedDecorIds: [...run.droppedDecorIds]
    });
  };

  const togglePause = () => {
    const run = runRef.current;
    if (!run || run.finished) return;
    if (run.mode === 'playing') {
      run.mode = 'paused';
      setPhase('paused');
    } else if (run.mode === 'paused') {
      run.mode = 'playing';
      setPhase('playing');
    }
  };

  const handlePickSkill = (choice) => {
    const run = runRef.current;
    if (!run || run.finished) return;

    if (choice.isLimitBreak) {
      if (choice.id === 'lb_dmg') run.stats.dmgMult *= 1.18;
      else if (choice.id === 'lb_rate') run.stats.fireRateMult *= 1.12;
      else if (choice.id === 'lb_hp') {
        run.p.maxHp += 45;
        run.p.hp = run.p.maxHp;
      }
      run.limitBreaks += 1;
      setLbStacks(run.limitBreaks);
    } else {
      const id = choice.id;
      run.skills[id] = (run.skills[id] || 0) + 1;
      if (id === 'magnet') run.stats.magnet *= 1.35;
      if (id === 'thruster') run.stats.speed *= 1.12;
      if (id === 'hull') {
        run.p.maxHp += 35;
        run.p.hp = Math.min(run.p.maxHp, run.p.hp + run.p.maxHp * 0.35);
      }
      setActiveSkills({ ...run.skills });
    }

    setLevelChoices([]);
    run.mode = 'playing';
    setPhase('playing');
    playSfx(initSnapRef.current.sound, 880, 0.12, 'triangle', 0.06);
  };

  useEffect(() => {
    const snap = initSnapRef.current;
    const stageObj = snap.stage;
    const ss = { ...snap.stats };
    const soundOn = snap.sound;
    const shardMult = getShardMult(snap.shards);
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let W = window.innerWidth;
    let H = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', resize);
    resize();

    const run = {
      mode: 'playing',
      finished: false,
      isRaid: snap.isRaid,
      stage: stageObj,
      time: 0,
      wave: 1,
      kills: 0,
      bossesDefeated: 0,
      starEarned: 0,
      carrotsEarned: 0,
      dustEarned: 0,
      shardsEarned: 0,
      limitBreaks: 0,
      droppedDecorIds: [],
      stats: ss,
      p: {
        x: 0,
        y: 0,
        r: 15,
        hp: ss.maxHp,
        maxHp: ss.maxHp,
        invuln: 0,
        sinceHit: 5,
        hitStack: 0,
        hitStackTimer: 0,
        angle: -Math.PI / 2,
        thrust: 0.25, // ระดับเปลวไฟไอพ่น (0.25 ตอนลอยนิ่ง -> 1.0 ตอนเร่งเครื่อง)
        lv: 1,
        xp: 0,
        xpNext: 12
      },
      copilot: {
        stage: ss.stage.num,
        ang: 0,
        x: 34,
        y: 0,
        laserCd: 1.2,
        shieldReady: ss.stage.num >= 3,
        shieldCd: 0,
        superCd: 10
      },
      skills: {
        laser: 1,
        orbit: 0,
        nova: 0,
        comet: ss.startComet || 0,
        lightning: ss.startLightning || 0,
        cryo: ss.startCryo || 0,
        magnet: 0,
        thruster: 0,
        hull: 0
      },
      timers: {
        laser: 0,
        nova: 0,
        comet: 0,
        lightning: 0.8,
        cryo: 0,
        spawn: 0,
        bossNext: snap.isRaid ? 15 : stageObj.bossInterval,
        miniBossNext: 60, // Endless Twin Mini-Boss ทุก 60 วิ
        regen: 0
      },
      orbitAng: 0,
      cryoAng: 0,
      enemies: [],
      bullets: [],
      eBullets: [], // enemy projectiles (Shooters & High-tier Bosses)
      bolts: [], // chain lightning arcs
      drops: [],
      particles: [],
      novas: [],
      floaters: [],
      shake: 0,
      boss: null
    };
    runRef.current = run;
    playSfx(soundOn, 520, 0.14, 'triangle', 0.06);

    // Input (Keyboard + Touch Virtual Joystick)
    const keys = {};
    const onKeyDown = (e) => {
      keys[e.key.toLowerCase()] = true;
      if (e.key === 'Escape' && (run.mode === 'playing' || run.mode === 'paused')) {
        togglePause();
      }
    };
    const onKeyUp = (e) => {
      keys[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const joy = { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
    const onPointerDown = (e) => {
      if (run.mode !== 'playing') return;
      joy.active = true;
      joy.id = e.pointerId;
      joy.sx = e.clientX;
      joy.sy = e.clientY;
      joy.dx = 0;
      joy.dy = 0;
      try { canvas.setPointerCapture?.(e.pointerId); } catch {}
    };
    const onPointerMove = (e) => {
      if (!joy.active || e.pointerId !== joy.id) return;
      const vx = e.clientX - joy.sx;
      const vy = e.clientY - joy.sy;
      const dist = Math.hypot(vx, vy);
      const maxR = 50;
      if (dist > 4) {
        const c = Math.min(dist, maxR) / maxR;
        joy.dx = (vx / dist) * c;
        joy.dy = (vy / dist) * c;
      } else {
        joy.dx = 0;
        joy.dy = 0;
      }
    };
    const endJoy = (e) => {
      if (joy.active && e.pointerId === joy.id) {
        joy.active = false;
        joy.dx = 0;
        joy.dy = 0;
      }
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', endJoy);
    canvas.addEventListener('pointercancel', endJoy);

    const spawnPart = (x, y, col, cnt = 7, sp = 130) => {
      for (let i = 0; i < cnt; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = (0.3 + Math.random() * 0.7) * sp;
        run.particles.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: 0.38, maxLife: 0.38, col, r: 2 + Math.random() * 2.4
        });
      }
    };

    const addFloater = (x, y, txt, col = '#fff') => {
      if (run.floaters.length > 44) return;
      run.floaters.push({ x, y, txt: String(txt), col, life: 0.58 });
    };

    const openLevelUp = () => {
      run.mode = 'levelup';
      joy.active = false;
      joy.dx = 0;
      joy.dy = 0;
      const pool = Object.values(SURVIVOR_SKILLS)
        .filter((s) => (run.skills[s.id] || 0) < s.max)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((s) => ({ ...s, currentLv: run.skills[s.id] || 0, isLimitBreak: false }));

      // Fill remaining slots with Endless Limit Break skills once core skills max out
      if (pool.length < 3) {
        const lbPicks = [...LIMIT_BREAK_SKILLS]
          .sort(() => Math.random() - 0.5)
          .slice(0, 3 - pool.length)
          .map((lb) => ({ ...lb, isLimitBreak: true }));
        pool.push(...lbPicks);
      }

      setLevelChoices(pool);
      setPhase('levelup');
      playSfx(soundOn, 660, 0.12, 'sine', 0.06);
    };

    const getDynamicRewardMult = () => {
      const waveBonus = stageObj.endless ? 1 + (run.wave - 1) * 0.25 : 1;
      return stageObj.rewardMult * waveBonus;
    };

    const damagePlayer = (rawAmount, { minPct = 0, pierceShield = false } = {}) => {
      const p = run.p;
      const cp = run.copilot;
      if (p.invuln > 0 || run.finished) return;

      if (!pierceShield && cp.stage >= 3 && cp.shieldReady) {
        cp.shieldReady = false;
        cp.shieldCd = 16;
        p.invuln = 0.65;
        run.novas.push({ x: p.x, y: p.y, r: 10, maxR: 115, life: 0.3, maxLife: 0.3, col: '#38BDF8' });
        addFloater(p.x, p.y - 24, '🛡️ BLOCKED!', '#38BDF8');
        playSfx(soundOn, 640, 0.12, 'sine', 0.05);
        return;
      }

      // 1. บังคับดาเมจขั้นต่ำตาม % Max HP เพื่อกันการปั๊มเลือดจนเป็นอมตะ
      const baseDmg = Math.max(rawAmount, Math.round(p.maxHp * minPct));
      // 2. Overrun Penalty: ยืนให้มอนรุมชนติดๆ กันภายใน 2.5 วิ ดาเมจจะแรงขึ้นทีละขั้น
      const overrunMult = 1 + p.hitStack * 0.25;
      const finalDmg = Math.round(baseDmg * overrunMult);

      p.hp -= finalDmg;
      p.invuln = 0.42;
      p.sinceHit = 0; // รีเซตเวลารอรีเลือด (3 วินาที)
      p.hitStack = Math.min(4, p.hitStack + 1);
      p.hitStackTimer = 2.5;

      run.shake = 8;
      spawnPart(p.x, p.y, '#F87171', 10, 160);
      if (pierceShield) addFloater(p.x, p.y - 34, `💥 ทะลุโล่ -${finalDmg}`, '#FB7185');
      else if (p.hitStack >= 2) addFloater(p.x, p.y - 34, `⚠️ OVERRUN ×${overrunMult.toFixed(2)}`, '#F87171');
      playSfx(soundOn, 130, 0.14, 'sawtooth', 0.055);
      if (p.hp <= 0) {
        p.hp = 0;
        finishRun(false);
      }
    };

    const hitEnemy = (e, baseDmg, kx = 0, ky = 0) => {
      if (e.dead || run.finished) return;
      const isCrit = Math.random() < run.stats.critChance;
      const dmg = isCrit ? baseDmg * 2 : baseDmg;
      e.hp -= dmg;
      e.flash = 0.08;
      if (!e.isBoss) {
        e.x += kx;
        e.y += ky;
      }
      addFloater(
        e.x,
        e.y - e.r,
        isCrit ? `${Math.round(dmg)}!` : Math.round(dmg),
        isCrit ? '#FBBF24' : '#E0F2FE'
      );

      if (e.hp <= 0) {
        e.dead = true;
        run.kills += 1;
        const rewM = getDynamicRewardMult();
        run.dustEarned += (e.isBoss ? 280 : 7) * rewM * shardMult;
        spawnPart(e.x, e.y, e.col, e.isBoss ? 30 : 8, e.isBoss ? 250 : 130);

        // Splitter breaks into 2 fast mini-asteroids
        if (e.shape === 'splitter' && !e.isMini && run.enemies.length < 95) {
          for (let s = 0; s < 2; s++) {
            const ang = Math.random() * Math.PI * 2;
            const miniHp = Math.max(8, Math.round(e.maxHp * 0.34));
            run.enemies.push({
              x: e.x + Math.cos(ang) * 14,
              y: e.y + Math.sin(ang) * 14,
              r: 10,
              hp: miniHp,
              maxHp: miniHp,
              sp: 122,
              dmg: Math.round(e.dmg * 0.75),
              col: '#FBBF24',
              shape: 'rock',
              isMini: true,
              xp: 2,
              sVal: 1,
              flash: 0
            });
          }
        }

        if (e.isBoss) {
          run.bossesDefeated += 1;
          run.shake = 14;
          run.boss = null;
          if (bossWrapRef.current) bossWrapRef.current.style.display = 'none';

          if (e.isRaidBoss) {
            run.starEarned += (40 + snap.raidsCleared * 18) * run.stats.greedMult;
            run.carrotsEarned += 22;
            finishRun(true);
            return;
          }

          // Stage Boss Rewards
          for (let i = 0; i < 6; i++) {
            run.drops.push({
              x: e.x + (Math.random() - 0.5) * 50,
              y: e.y + (Math.random() - 0.5) * 50,
              t: 'star',
              v: Math.round(5 * rewM)
            });
          }
          run.drops.push({ x: e.x + 12, y: e.y, t: 'carrot', v: Math.round(8 * Math.sqrt(rewM)) });
          run.drops.push({ x: e.x - 12, y: e.y, t: 'heal', v: Math.round(run.p.maxHp * 0.35) });

          if (stageObj.shardOnBoss) {
            run.shardsEarned += 1;
            addFloater(e.x, e.y - 48, '+1 🌑 SHARD!', '#C084FC');
          }

          const ownedSet = new Set([...snap.unlockedDecor, ...run.droppedDecorIds]);
          const locked = DECORS.filter((d) => !ownedSet.has(d.id));
          if (locked.length > 0 && Math.random() < stageObj.decorDropChance) {
            const prize = locked[Math.floor(Math.random() * locked.length)];
            run.droppedDecorIds.push(prize.id);
            addFloater(e.x, e.y - 32, `🎁 ${prize.icon} ${prize.name}!`, '#34D399');
          }
          playSfx(soundOn, 190, 0.28, 'sawtooth', 0.06);
        } else {
          run.drops.push({ x: e.x, y: e.y, t: 'xp', v: e.xp });
          if (Math.random() < 0.28) {
            run.drops.push({ x: e.x + 7, y: e.y - 5, t: 'star', v: Math.max(1, Math.round((e.sVal || 1) * rewM)) });
          }
          if (Math.random() < 0.14) run.drops.push({ x: e.x - 7, y: e.y + 5, t: 'carrot', v: 2 });
          if (Math.random() < 0.03) run.drops.push({ x: e.x, y: e.y + 8, t: 'heal', v: Math.round(run.p.maxHp * 0.2) });
          playSfx(soundOn, 240 + Math.random() * 70, 0.04, 'triangle', 0.02);
        }
      }
    };

    const spawnEnemy = (isBoss = false, isRaidBoss = false) => {
      const p = run.p;
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.hypot(W, H) * 0.54 + 36;
      const x = p.x + Math.cos(ang) * dist;
      const y = p.y + Math.sin(ang) * dist;

      const timeScale = stageObj.endless
        ? 1 + run.time / 38 + (run.wave - 1) * 0.24
        : 1 + run.time / 52;
      const hpSc = stageObj.hpMult * timeScale;
      const dmgSc = stageObj.dmgMult * (1 + run.time / 160);

      if (isBoss) {
        const raidSc = isRaidBoss ? (1 + snap.raidsCleared * 0.65) * 1.45 : hpSc;
        const hp = Math.round(350 * raidSc);
        const boss = {
          x, y,
          r: isRaidBoss ? 40 : 34,
          hp, maxHp: hp,
          sp: isRaidBoss ? 88 : 74 + Math.min(35, run.wave * 3),
          dmg: Math.round((isRaidBoss ? 25 : 20) * (isRaidBoss ? 1 + snap.raidsCleared * 0.2 : dmgSc)),
          col: isRaidBoss ? '#C084FC' : stageObj.accent || '#EF4444',
          isBoss: true,
          isRaidBoss,
          shape: 'boss',
          shootCd: 3.5,
          xp: 45,
          flash: 0
        };
        run.enemies.push(boss);
        run.boss = boss;
        if (bossTitleRef.current) {
          bossTitleRef.current.textContent = isRaidBoss
            ? `🌑 ECLIPSE OVERLORD Lv.${snap.raidsCleared + 1}`
            : `${stageObj.icon} BOSS: ${stageObj.endless ? `VOID TITAN W${run.wave}` : stageObj.en.toUpperCase()}`;
        }
        if (bossWrapRef.current) bossWrapRef.current.style.display = 'block';
        playSfx(soundOn, 110, 0.32, 'sawtooth', 0.06);
        return;
      }

      const r = Math.random();
      if (stageObj.hasShooters && run.time > 10 && r < 0.2) {
        const hp = Math.round(24 * hpSc);
        run.enemies.push({
          x, y, r: 14, hp, maxHp: hp, sp: 74, dmg: Math.round(13 * dmgSc),
          col: '#F43F5E', shape: 'shooter', shootCd: 1.8 + Math.random(), xp: 6, sVal: 2, flash: 0
        });
      } else if (stageObj.hasSplitters && run.time > 12 && r < 0.38) {
        const hp = Math.round(36 * hpSc);
        run.enemies.push({
          x, y, r: 18, hp, maxHp: hp, sp: 68, dmg: Math.round(14 * dmgSc),
          col: '#F59E0B', shape: 'splitter', xp: 6, sVal: 2, flash: 0
        });
      } else if (run.time > 16 && r < 0.62) {
        const hp = Math.round(15 * hpSc);
        run.enemies.push({
          x, y, r: 11, hp, maxHp: hp, sp: 122 + Math.min(45, run.time * 0.25),
          dmg: Math.round(10 * dmgSc), col: '#C084FC', shape: 'drone', xp: 4, sVal: 1, flash: 0
        });
      } else if (run.time > 28 && r > 0.82) {
        const hp = Math.round(52 * hpSc);
        run.enemies.push({
          x, y, r: 22, hp, maxHp: hp, sp: 58, dmg: Math.round(17 * dmgSc),
          col: '#FB923C', shape: 'rock', xp: 8, sVal: 2, flash: 0
        });
      } else {
        const hp = Math.round(21 * hpSc);
        run.enemies.push({
          x, y, r: 14, hp, maxHp: hp, sp: 82 + Math.min(35, run.time * 0.2),
          dmg: Math.round(12 * dmgSc), col: '#94A3B8', shape: 'rock', xp: 3, sVal: 1, flash: 0
        });
      }
    };

    const update = (dt) => {
      if (run.mode !== 'playing' || run.finished) return;
      const p = run.p;
      const cp = run.copilot;
      run.time += dt;
      run.wave = 1 + Math.floor(run.time / 30);

      if (run.shake > 0) run.shake = Math.max(0, run.shake - dt * 28);
      if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
      p.sinceHit += dt;
      if (p.hitStackTimer > 0) {
        p.hitStackTimer -= dt;
        if (p.hitStackTimer <= 0) p.hitStack = 0;
      }

      // Combat Regen Delay: รีเลือดทำงานเฉพาะตอนไม่โดนดาเมจต่อเนื่องครบ 3 วินาที
      if (ss.hpRegen > 0 && p.hp < p.maxHp && p.sinceHit >= 3.0) {
        run.timers.regen += dt;
        if (run.timers.regen >= 1) {
          run.timers.regen -= 1;
          p.hp = Math.min(p.maxHp, p.hp + ss.hpRegen);
        }
      }

      // Movement
      let mx = 0;
      let my = 0;
      if (keys.w || keys.arrowup) my -= 1;
      if (keys.s || keys.arrowdown) my += 1;
      if (keys.a || keys.arrowleft) mx -= 1;
      if (keys.d || keys.arrowright) mx += 1;
      if (mx || my) {
        const m = Math.hypot(mx, my);
        mx /= m;
        my /= m;
      } else if (joy.active) {
        mx = joy.dx;
        my = joy.dy;
      }
      const isMoving = Math.hypot(mx, my) > 0.05;
      if (isMoving) {
        // หมุนหัวยานอย่างนุ่มนวลตามทิศที่บังคับ
        const targetAng = Math.atan2(my, mx);
        let diff = targetAng - p.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.angle += diff * Math.min(1, dt * 16);
      }
      p.thrust += ((isMoving ? 1 : 0.25) - p.thrust) * Math.min(1, dt * 12);
      p.x += mx * ss.speed * dt;
      p.y += my * ss.speed * dt;

      // Spawning + Endless Escalation
      run.timers.spawn -= dt;
      if (run.timers.spawn <= 0 && run.enemies.length < 100) {
        spawnEnemy(false);
        if (stageObj.endless && run.wave >= 3 && Math.random() < 0.45) spawnEnemy(false);
        run.timers.spawn = Math.max(0.18, 1.05 - run.time * 0.009);
      }
      if (run.time >= run.timers.bossNext && !run.boss) {
        spawnEnemy(true, run.isRaid);
        run.timers.bossNext += stageObj.bossInterval;
      }
      // Endless Twin Mini-Bosses ทุก 60 วินาที
      if (stageObj.endless && run.time >= run.timers.miniBossNext) {
        run.timers.miniBossNext += 60;
        addFloater(p.x, p.y - 38, '⚠️ TWIN ELITE INCOMING!', '#F59E0B');
        for (let k = 0; k < 2; k++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = Math.hypot(W, H) * 0.5 + 30;
          const mHp = Math.round(160 * stageObj.hpMult * (1 + run.wave * 0.35));
          run.enemies.push({
            x: p.x + Math.cos(ang) * dist,
            y: p.y + Math.sin(ang) * dist,
            r: 24, hp: mHp, maxHp: mHp, sp: 105 + Math.min(40, run.wave * 4),
            dmg: Math.round(22 * stageObj.dmgMult), col: '#F59E0B',
            shape: 'splitter', xp: 24, sVal: 6, flash: 0
          });
        }
      }

      // Moon Rabbit Co-Pilot Orbit & Skills (Stages 1–5)
      cp.ang += 1.95 * dt;
      const cpx = p.x + Math.cos(cp.ang) * 34;
      const cpy = p.y + Math.sin(cp.ang) * 34;
      cp.x = cpx;
      cp.y = cpy;

      if (cp.stage >= 2 && run.enemies.length > 0) {
        cp.laserCd -= dt;
        if (cp.laserCd <= 0) {
          cp.laserCd = Math.max(0.75, 1.75 / ss.fireRateMult);
          const sorted = [...run.enemies]
            .filter((e) => !e.dead)
            .sort((a, b) => Math.hypot(a.x - cpx, a.y - cpy) - Math.hypot(b.x - cpx, b.y - cpy));
          const shotCount = cp.stage >= 5 ? Math.min(2, sorted.length) : Math.min(1, sorted.length);
          for (let i = 0; i < shotCount; i++) {
            const target = sorted[i];
            const a = Math.atan2(target.y - cpy, target.x - cpx);
            run.bullets.push({
              x: cpx, y: cpy, vx: Math.cos(a) * 570, vy: Math.sin(a) * 570,
              r: 5.5, dmg: (cp.stage >= 5 ? 30 : 22) * ss.dmgMult, life: 1.4, col: '#F59E0B', homing: false
            });
          }
          playSfx(soundOn, 900, 0.04, 'triangle', 0.02);
        }
      }

      if (cp.stage >= 3 && !cp.shieldReady) {
        cp.shieldCd -= dt;
        if (cp.shieldCd <= 0) {
          cp.shieldReady = true;
          addFloater(p.x, p.y - 24, '🛡️ โล่จันทร์พร้อม!', '#38BDF8');
        }
      }

      if (cp.stage >= 4) {
        cp.superCd -= dt;
        if (cp.superCd <= 0) {
          cp.superCd = 13;
          const superR = cp.stage >= 5 ? 300 : 255;
          const superDmg = (cp.stage >= 5 ? 110 : 58) * ss.dmgMult;
          run.novas.push({ x: cpx, y: cpy, r: 15, maxR: superR, life: 0.52, maxLife: 0.52, col: cp.stage >= 5 ? '#F59E0B' : '#C084FC' });
          run.shake = 8;
          addFloater(cpx, cpy - 18, cp.stage >= 5 ? '👑 CELESTIAL ECLIPSE!' : '🌕 BLUE MOON SUPERNOVA!', '#C084FC');
          playSfx(soundOn, 220, 0.24, 'triangle', 0.055);
          for (const e of run.enemies) {
            if (!e.dead && Math.hypot(e.x - cpx, e.y - cpy) < superR + e.r) {
              hitEnemy(e, superDmg);
              if (run.finished) return;
            }
          }
        }
      }

      // Weapon 1: Pulse Laser
      run.timers.laser -= dt;
      if (run.skills.laser > 0 && run.timers.laser <= 0 && run.enemies.length > 0) {
        run.timers.laser = Math.max(0.18, (0.68 - run.skills.laser * 0.065) / ss.fireRateMult);
        const sorted = [...run.enemies]
          .filter((e) => !e.dead)
          .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
        const shots = Math.min(sorted.length, 1 + Math.floor(run.skills.laser / 2));
        const dmg = (15 + run.skills.laser * 5.5) * ss.dmgMult;
        for (let i = 0; i < shots; i++) {
          const a = Math.atan2(sorted[i].y - p.y, sorted[i].x - p.x);
          run.bullets.push({
            x: p.x, y: p.y, vx: Math.cos(a) * 530, vy: Math.sin(a) * 530,
            r: 4.5, dmg, life: 1.4, col: '#38BDF8', homing: false
          });
        }
        playSfx(soundOn, 720, 0.035, 'square', 0.014);
      }

      // Weapon 2: Orbital Satellites
      if (run.skills.orbit > 0) {
        run.orbitAng += (2.5 + run.skills.orbit * 0.35) * dt;
        const cnt = 1 + run.skills.orbit;
        const r = 64 + run.skills.orbit * 5;
        const dmg = (14 + run.skills.orbit * 6.5) * ss.dmgMult;
        for (let i = 0; i < cnt; i++) {
          const a = run.orbitAng + (Math.PI * 2 * i) / cnt;
          const sx = p.x + Math.cos(a) * r;
          const sy = p.y + Math.sin(a) * r;
          for (const e of run.enemies) {
            if (e.dead || (e.satCd || 0) > 0) continue;
            if (Math.hypot(e.x - sx, e.y - sy) < e.r + 10) {
              e.satCd = 0.22;
              const ka = Math.atan2(e.y - p.y, e.x - p.x);
              hitEnemy(e, dmg, Math.cos(ka) * 10, Math.sin(ka) * 10);
              if (run.finished) return;
            }
          }
        }
      }

      // Weapon 3: Moon Nova EMP
      if (run.skills.nova > 0) {
        run.timers.nova -= dt;
        if (run.timers.nova <= 0) {
          run.timers.nova = Math.max(1.5, (3.5 - run.skills.nova * 0.28) / ss.fireRateMult);
          const maxR = 98 + run.skills.nova * 22;
          const dmg = (22 + run.skills.nova * 11) * ss.dmgMult;
          run.novas.push({ x: p.x, y: p.y, r: 10, maxR, life: 0.35, maxLife: 0.35, col: '#38BDF8' });
          playSfx(soundOn, 280, 0.14, 'sine', 0.04);
          for (const e of run.enemies) {
            if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < maxR + e.r) {
              const ka = Math.atan2(e.y - p.y, e.x - p.x);
              hitEnemy(e, dmg, Math.cos(ka) * 24, Math.sin(ka) * 24);
              if (run.finished) return;
            }
          }
        }
      }

      // Weapon 4: Homing Comets
      if (run.skills.comet > 0) {
        run.timers.comet -= dt;
        if (run.timers.comet <= 0 && run.enemies.length > 0) {
          run.timers.comet = Math.max(0.72, (2.0 - run.skills.comet * 0.18) / ss.fireRateMult);
          const cnt = 1 + Math.floor((run.skills.comet + 1) / 2);
          const dmg = (24 + run.skills.comet * 10) * ss.dmgMult;
          for (let i = 0; i < cnt; i++) {
            const a = Math.random() * Math.PI * 2;
            run.bullets.push({
              x: p.x, y: p.y, vx: Math.cos(a) * 290, vy: Math.sin(a) * 290,
              r: 6, dmg, life: 2.7, col: '#F59E0B', homing: true
            });
          }
        }
      }

      // Weapon 5: Chain Lightning
      if (run.skills.lightning > 0) {
        run.timers.lightning -= dt;
        if (run.timers.lightning <= 0 && run.enemies.length > 0) {
          const lv = run.skills.lightning;
          run.timers.lightning = Math.max(0.65, (2.1 - lv * 0.18) / ss.fireRateMult);
          const jumps = 2 + lv;
          const dmg = (20 + lv * 9) * ss.dmgMult;
          const hitSet = new Set();
          const pts = [{ x: p.x, y: p.y }];
          let curX = p.x;
          let curY = p.y;

          for (let j = 0; j < jumps; j++) {
            let best = null;
            let bestD = j === 0 ? 340 : 185;
            for (const e of run.enemies) {
              if (e.dead || hitSet.has(e)) continue;
              const d = Math.hypot(e.x - curX, e.y - curY);
              if (d < bestD) { bestD = d; best = e; }
            }
            if (!best) break;
            hitSet.add(best);
            pts.push({ x: best.x, y: best.y });
            curX = best.x;
            curY = best.y;
            hitEnemy(best, dmg);
            if (run.finished) return;
          }
          if (pts.length > 1) {
            run.bolts.push({ pts, life: 0.22, maxLife: 0.22 });
            playSfx(soundOn, 1120, 0.08, 'sawtooth', 0.025);
          }
        }
      }

      // Weapon 6: Cryo Field (Slow + Periodic Frost Damage)
      const cryoLv = run.skills.cryo;
      const cryoR = cryoLv > 0 ? 78 + cryoLv * 18 : 0;
      if (cryoLv > 0) {
        run.cryoAng += 0.9 * dt;
        run.timers.cryo -= dt;
        if (run.timers.cryo <= 0) {
          run.timers.cryo = Math.max(0.28, 0.5 / ss.fireRateMult);
          const dmg = (8 + cryoLv * 4.5) * ss.dmgMult;
          for (const e of run.enemies) {
            if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < cryoR + e.r) {
              hitEnemy(e, dmg);
              if (run.finished) return;
            }
          }
        }
      }

      // Update Player Bullets
      for (let i = run.bullets.length - 1; i >= 0; i--) {
        const b = run.bullets[i];
        b.life -= dt;
        if (b.homing && run.enemies.length > 0) {
          let near = null;
          let bd = Infinity;
          for (const e of run.enemies) {
            if (!e.dead) {
              const d = Math.hypot(e.x - b.x, e.y - b.y);
              if (d < bd) { bd = d; near = e; }
            }
          }
          if (near) {
            const ta = Math.atan2(near.y - b.y, near.x - b.x);
            const ca = Math.atan2(b.vy, b.vx);
            let df = ta - ca;
            while (df > Math.PI) df -= Math.PI * 2;
            while (df < -Math.PI) df += Math.PI * 2;
            const na = ca + Math.max(-5.5 * dt, Math.min(5.5 * dt, df));
            b.vx = Math.cos(na) * 350;
            b.vy = Math.sin(na) * 350;
          }
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        let hit = false;
        for (const e of run.enemies) {
          if (!e.dead && Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) {
            hitEnemy(e, b.dmg, b.vx * 0.014, b.vy * 0.014);
            if (run.finished) return;
            spawnPart(b.x, b.y, b.col, 3, 85);
            hit = true;
            break;
          }
        }
        if (hit || b.life <= 0) run.bullets.splice(i, 1);
      }

      // Update Enemy Projectiles
      for (let i = run.eBullets.length - 1; i >= 0; i--) {
        const eb = run.eBullets[i];
        eb.life -= dt;
        eb.x += eb.vx * dt;
        eb.y += eb.vy * dt;
        if (Math.hypot(eb.x - p.x, eb.y - p.y) < p.r + eb.r - 2) {
          run.eBullets.splice(i, 1);
          damagePlayer(eb.dmg, { minPct: 0.07, pierceShield: Boolean(eb.pierceShield) });
          if (run.finished) return;
          continue;
        }
        if (eb.life <= 0) run.eBullets.splice(i, 1);
      }

      // Update Enemies
      for (let i = run.enemies.length - 1; i >= 0; i--) {
        const e = run.enemies[i];
        if (e.dead) { run.enemies.splice(i, 1); continue; }
        if (e.flash > 0) e.flash -= dt;
        if (e.satCd > 0) e.satCd -= dt;

        const distToP = Math.hypot(p.x - e.x, p.y - e.y);
        const slowed = cryoLv > 0 && distToP < cryoR + e.r;
        const endlessSpd = stageObj.endless && run.wave >= 4 ? Math.min(1.65, 1 + (run.wave - 3) * 0.07) : 1;
        const slowFactor = (slowed ? Math.max(0.35, 0.72 - cryoLv * 0.06) : 1) * endlessSpd;
        const a = Math.atan2(p.y - e.y, p.x - e.x);

        // Shooters stop slightly at mid-range and fire plasma orbs
        if (e.shape === 'shooter') {
          if (distToP > 210) {
            e.x += Math.cos(a) * e.sp * slowFactor * dt;
            e.y += Math.sin(a) * e.sp * slowFactor * dt;
          }
          e.shootCd -= dt;
          if (e.shootCd <= 0 && distToP < 440) {
            e.shootCd = 2.6;
            run.eBullets.push({
              x: e.x, y: e.y, vx: Math.cos(a) * 215, vy: Math.sin(a) * 215,
              r: 5.5, dmg: e.dmg, life: 3.2, col: '#FB7185'
            });
          }
        } else {
          e.x += Math.cos(a) * e.sp * slowFactor * dt;
          e.y += Math.sin(a) * e.sp * slowFactor * dt;
        }

        // Boss radial burst on higher stages or raids
        if (e.isBoss && (stageObj.hasShooters || run.isRaid)) {
          e.shootCd -= dt;
          if (e.shootCd <= 0) {
            e.shootCd = 4.2;
            const ringCnt = run.isRaid ? 8 : 6;
            for (let k = 0; k < ringCnt; k++) {
              const ba = (Math.PI * 2 * k) / ringCnt + run.time;
              run.eBullets.push({
                x: e.x, y: e.y, vx: Math.cos(ba) * 195, vy: Math.sin(ba) * 195,
                r: 6.5, dmg: Math.round(e.dmg * 0.8), life: 3.6,
                col: k % 2 === 0 && (run.isRaid || stageObj.shardOnBoss) ? '#FF2E63' : e.col,
                pierceShield: k % 2 === 0 && (run.isRaid || stageObj.shardOnBoss)
              });
            }
          }
        }

        if (distToP < e.r + p.r - 2) {
          const minPct = e.isRaidBoss ? 0.14 : e.isBoss ? 0.10 : (stageObj.endless || stageObj.shardOnBoss ? 0.05 : 0.03);
          damagePlayer(e.dmg, { minPct });
          if (run.finished) return;
        }
      }

      // Update Drops
      for (let i = run.drops.length - 1; i >= 0; i--) {
        const d = run.drops[i];
        const dist = Math.hypot(p.x - d.x, p.y - d.y);
        if (dist < ss.magnet) {
          const a = Math.atan2(p.y - d.y, p.x - d.x);
          d.x += Math.cos(a) * 390 * dt;
          d.y += Math.sin(a) * 390 * dt;
        }
        if (dist < p.r + 12) {
          if (d.t === 'xp') {
            p.xp += d.v;
            if (p.xp >= p.xpNext) {
              p.xp -= p.xpNext;
              p.lv += 1;
              p.xpNext = Math.floor(p.xpNext * 1.3 + 6);
              run.drops.splice(i, 1);
              openLevelUp();
              return;
            }
          } else if (d.t === 'star') {
            const g = d.v * ss.greedMult;
            run.starEarned += g;
            addFloater(p.x, p.y - 20, `+${g.toFixed(0)}⭐`, '#FBBF24');
          } else if (d.t === 'carrot') {
            run.carrotsEarned += d.v;
            addFloater(p.x, p.y - 20, `+${d.v}🥕`, '#34D399');
          } else if (d.t === 'heal') {
            p.hp = Math.min(p.maxHp, p.hp + d.v);
            addFloater(p.x, p.y - 20, `+${d.v}HP`, '#34D399');
          }
          run.drops.splice(i, 1);
        }
      }

      // FX Timers
      for (let i = run.particles.length - 1; i >= 0; i--) {
        const pt = run.particles[i];
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
        if (pt.life <= 0) run.particles.splice(i, 1);
      }
      for (let i = run.novas.length - 1; i >= 0; i--) {
        const nv = run.novas[i];
        nv.life -= dt; nv.r = nv.maxR * (1 - nv.life / nv.maxLife);
        if (nv.life <= 0) run.novas.splice(i, 1);
      }
      for (let i = run.bolts.length - 1; i >= 0; i--) {
        run.bolts[i].life -= dt;
        if (run.bolts[i].life <= 0) run.bolts.splice(i, 1);
      }
      for (let i = run.floaters.length - 1; i >= 0; i--) {
        const fl = run.floaters[i];
        fl.y -= 34 * dt; fl.life -= dt;
        if (fl.life <= 0) run.floaters.splice(i, 1);
      }

      // Sync HUD directly via refs
      if (xpFillRef.current) xpFillRef.current.style.width = `${Math.min(100, (p.xp / p.xpNext) * 100)}%`;
      if (lvRef.current) lvRef.current.textContent = p.lv;
      if (hpFillRef.current) hpFillRef.current.style.width = `${Math.max(0, (p.hp / p.maxHp) * 100)}%`;
      if (hpTxtRef.current) hpTxtRef.current.textContent = `${Math.ceil(p.hp)}/${Math.round(p.maxHp)}`;
      if (timeRef.current) timeRef.current.textContent = fmtTime(run.time);
      if (waveRef.current) waveRef.current.textContent = `W${run.wave}`;
      if (starRef.current) starRef.current.textContent = Math.floor(run.starEarned);
      if (carRef.current) carRef.current.textContent = Math.floor(run.carrotsEarned);
      if (shardRunRef.current) shardRunRef.current.textContent = run.shardsEarned;
      if (cp.stage >= 3 && shieldPillRef.current) {
        shieldPillRef.current.textContent = cp.shieldReady ? '🛡️ READY' : `🛡️ ${Math.ceil(cp.shieldCd)}s`;
        shieldPillRef.current.style.opacity = cp.shieldReady ? '1' : '0.5';
      }
      if (run.boss && bossFillRef.current && bossHpTxtRef.current) {
        bossFillRef.current.style.width = `${Math.max(0, (run.boss.hp / run.boss.maxHp) * 100)}%`;
        bossHpTxtRef.current.textContent = `${Math.max(0, Math.ceil(run.boss.hp))}/${run.boss.maxHp}`;
      }
    };

    const drawBlueMoonShip = (ctx, p, cp, time, isOverclock) => {
      const thrust = p.thrust ?? 0.3;
      const flick = 0.86 + Math.sin(time * 44) * 0.16;

      ctx.save();
      ctx.translate(p.x, p.y);

      // 1. วงแหวนโล่แสงจันทร์จากน้องกระต่าย Co-Pilot (ร่าง 3+)
      if (cp.stage >= 3) {
        if (cp.shieldReady) {
          ctx.save();
          ctx.rotate(time * 1.3);
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
          ctx.fill();
          ctx.setLineDash([8, 5]);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        } else {
          // เกจคูลดาวน์โล่กำลังชาร์จ (หมุนเต็มวงใน 16 วิ)
          const pct = Math.max(0, Math.min(1, 1 - cp.shieldCd / 16));
          ctx.beginPath();
          ctx.arc(0, 0, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      }

      // 2. ออร่าสีทองเมื่อเปิด Dust Overclock
      if (isOverclock) {
        ctx.save();
        ctx.rotate(-time * 2.2);
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.setLineDash([5, 7]);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      // เอฟเฟกต์กะพริบช่วงอมตะหลังโดนชน
      if (p.invuln > 0 && Math.floor(p.invuln * 18) % 2 === 0) {
        ctx.globalAlpha = 0.42;
      }

      // หมุนตัวยานตามทิศทางการเคลื่อนที่ (+X คือหัวเรือ)
      ctx.rotate(p.angle);

      // 3. แสงฟุ้งและเปลวไฟไอพ่นด้านท้าย
      const mainFlameLen = (9 + thrust * 15) * flick;
      const engineGlow = ctx.createRadialGradient(-13, 0, 1, -13, 0, 14 + thrust * 8);
      engineGlow.addColorStop(0, isOverclock ? 'rgba(251,191,36,0.75)' : 'rgba(56,189,248,0.75)');
      engineGlow.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = engineGlow;
      ctx.beginPath();
      ctx.arc(-13, 0, 14 + thrust * 8, 0, Math.PI * 2);
      ctx.fill();

      // เปลวไฟไอพ่นหลัก
      ctx.beginPath();
      ctx.moveTo(-11, -4.2);
      ctx.lineTo(-11 - mainFlameLen, 0);
      ctx.lineTo(-11, 4.2);
      ctx.closePath();
      ctx.fillStyle = isOverclock ? '#F59E0B' : '#38BDF8';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-11, -2.1);
      ctx.lineTo(-11 - mainFlameLen * 0.58, 0);
      ctx.lineTo(-11, 2.1);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      // ไอพ่นเสริมคู่ข้างปีก (ติดตอนเร่งเครื่อง)
      if (thrust > 0.45) {
        const sideLen = (5 + thrust * 7) * flick;
        [-8.5, 8.5].forEach((sy) => {
          ctx.beginPath();
          ctx.moveTo(-10, sy - 1.8);
          ctx.lineTo(-10 - sideLen, sy);
          ctx.lineTo(-10, sy + 1.8);
          ctx.closePath();
          ctx.fillStyle = isOverclock ? '#FDE68A' : '#7DD3FC';
          ctx.fill();
        });
      }

      // 4. โครงปีกยานอวกาศ (Delta Swept Wings)
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-3, -10);
      ctx.lineTo(-12, -19.5);
      ctx.lineTo(-14.5, -15.5);
      ctx.lineTo(-9, -6.5);
      ctx.lineTo(-12.5, 0);
      ctx.lineTo(-9, 6.5);
      ctx.lineTo(-14.5, 15.5);
      ctx.lineTo(-12, 19.5);
      ctx.lineTo(-3, 10);
      ctx.closePath();
      ctx.fillStyle = isOverclock ? '#B45309' : '#0284C7';
      ctx.fill();
      ctx.strokeStyle = isOverclock ? '#FDE68A' : '#BAE6FD';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // ลายเส้นพลังงานบนปีกซ้าย–ขวา
      ctx.beginPath();
      ctx.moveTo(-2, -8.5);
      ctx.lineTo(-11, -16);
      ctx.moveTo(-2, 8.5);
      ctx.lineTo(-11, 16);
      ctx.strokeStyle = isOverclock ? '#FBBF24' : '#7DD3FC';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // 5. ลำตัวหลัก (Fuselage)
      ctx.beginPath();
      ctx.moveTo(22.5, 0);
      ctx.lineTo(5, -6);
      ctx.lineTo(-9, -6.5);
      ctx.lineTo(-13, 0);
      ctx.lineTo(-9, 6.5);
      ctx.lineTo(5, 6);
      ctx.closePath();
      ctx.fillStyle = isOverclock ? '#FFFBEB' : '#E0F2FE';
      ctx.fill();
      ctx.strokeStyle = isOverclock ? '#F59E0B' : '#38BDF8';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 6. กระจกห้องนักบิน (Cockpit Canopy + แสงสะท้อน)
      ctx.beginPath();
      ctx.ellipse(5, 0, 6.8, 3.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = isOverclock ? '#D97706' : '#0369A1';
      ctx.fill();
      ctx.strokeStyle = isOverclock ? '#FEF3C7' : '#7DD3FC';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(7.2, -1, 2.6, 0.9, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.fill();

      // 7. จุดแกนพระจันทร์สีน้ำเงินท้ายห้องนักบิน
      ctx.beginPath();
      ctx.arc(-6, 0, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = isOverclock ? '#FBBF24' : '#38BDF8';
      ctx.fill();

      ctx.restore();
    };

    const draw = () => {
      ctx.fillStyle = run.isRaid ? '#090416' : stageObj.bg || '#040710';
      ctx.fillRect(0, 0, W, H);
      const p = run.p;
      const cp = run.copilot;
      const camX = p.x - W / 2 + (Math.random() - 0.5) * run.shake;
      const camY = p.y - H / 2 + (Math.random() - 0.5) * run.shake;

      // Space Grid
      const gs = 80;
      const ox = -((camX % gs) + gs) % gs;
      const oy = -((camY % gs) + gs) % gs;
      ctx.strokeStyle = run.isRaid ? 'rgba(126,34,206,0.22)' : stageObj.grid || 'rgba(30,58,95,0.26)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = ox; x < W; x += gs) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      for (let y = oy; y < H; y += gs) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke();

      ctx.save();
      ctx.translate(-camX, -camY);

      // Cryo Field Aura
      if (run.skills.cryo > 0) {
        const cryoR = 78 + run.skills.cryo * 18;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, cryoR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Rotating frost ticks
        for (let k = 0; k < 6; k++) {
          const a = run.cryoAng + (Math.PI * 2 * k) / 6;
          ctx.fillStyle = '#BAE6FD';
          ctx.beginPath();
          ctx.arc(p.x + Math.cos(a) * cryoR, p.y + Math.sin(a) * cryoR, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Novas
      for (const nv of run.novas) {
        ctx.strokeStyle = nv.col;
        ctx.globalAlpha = Math.max(0, nv.life / nv.maxLife);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(nv.x, nv.y, nv.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Chain Lightning Bolts
      for (const bl of run.bolts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, bl.life / bl.maxLife);
        ctx.strokeStyle = '#7DD3FC';
        ctx.shadowColor = '#38BDF8';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < bl.pts.length; i++) {
          const pt = bl.pts[i];
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else {
            const prev = bl.pts[i - 1];
            const midX = (prev.x + pt.x) / 2 + (Math.random() - 0.5) * 16;
            const midY = (prev.y + pt.y) / 2 + (Math.random() - 0.5) * 16;
            ctx.lineTo(midX, midY);
            ctx.lineTo(pt.x, pt.y);
          }
        }
        ctx.stroke();
        ctx.restore();
      }

      // Drops
      for (const d of run.drops) {
        if (d.t === 'xp') {
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.moveTo(d.x, d.y - 5); ctx.lineTo(d.x + 4, d.y);
          ctx.lineTo(d.x, d.y + 5); ctx.lineTo(d.x - 4, d.y);
          ctx.fill();
        } else if (d.t === 'star') {
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(d.x, d.y, 5, 0, Math.PI * 2);
          ctx.fill();
        } else if (d.t === 'carrot') {
          ctx.fillStyle = '#FB923C';
          ctx.beginPath();
          ctx.moveTo(d.x, d.y + 6); ctx.lineTo(d.x - 4, d.y - 4); ctx.lineTo(d.x + 4, d.y - 4);
          ctx.fill();
        } else {
          ctx.fillStyle = '#34D399';
          ctx.fillRect(d.x - 5, d.y - 2, 10, 4);
          ctx.fillRect(d.x - 2, d.y - 5, 4, 10);
        }
      }

      // Enemies
      for (const e of run.enemies) {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.fillStyle = e.flash > 0 ? '#FFFFFF' : e.col;
        if (e.isBoss) {
          ctx.shadowColor = e.col;
          ctx.shadowBlur = 20;
          ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#050811';
          ctx.beginPath(); ctx.arc(7, -4, e.r * 0.56, 0, Math.PI * 2); ctx.fill();
        } else if (e.shape === 'drone' || e.shape === 'shooter') {
          ctx.rotate(Math.atan2(p.y - e.y, p.x - e.x));
          ctx.beginPath();
          ctx.moveTo(e.r, 0); ctx.lineTo(-e.r, -e.r * 0.78);
          ctx.lineTo(-e.r * 0.45, 0); ctx.lineTo(-e.r, e.r * 0.78);
          ctx.closePath(); ctx.fill();
          if (e.shape === 'shooter') {
            ctx.fillStyle = '#FEF08A';
            ctx.beginPath(); ctx.arc(2, 0, 3.5, 0, Math.PI * 2); ctx.fill();
          }
        } else if (e.shape === 'splitter') {
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI * 2 * k) / 6;
            if (k === 0) ctx.moveTo(Math.cos(a) * e.r, Math.sin(a) * e.r);
            else ctx.lineTo(Math.cos(a) * e.r, Math.sin(a) * e.r);
          }
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#FEF3C7'; ctx.lineWidth = 1.5; ctx.stroke();
        } else {
          ctx.beginPath();
          for (let k = 0; k < 7; k++) {
            const a = (Math.PI * 2 * k) / 7;
            const rr = e.r * (k % 2 ? 0.82 : 1);
            if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }

      // Enemy Projectiles
      for (const eb of run.eBullets) {
        ctx.fillStyle = eb.col;
        ctx.shadowColor = eb.col;
        ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r * 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Player Bullets
      for (const b of run.bullets) {
        ctx.fillStyle = b.col;
        ctx.shadowColor = b.col;
        ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Orbitals
      if (run.skills.orbit > 0) {
        const cnt = 1 + run.skills.orbit;
        const r = 64 + run.skills.orbit * 5;
        for (let i = 0; i < cnt; i++) {
          const a = run.orbitAng + (Math.PI * 2 * i) / cnt;
          ctx.fillStyle = '#7DD3FC';
          ctx.beginPath();
          ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (cp.stage >= 3 && cp.shieldReady) {
        ctx.strokeStyle = 'rgba(56,189,248,0.65)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 7, 0, Math.PI * 2); ctx.stroke();
      }

      // Blue Moon Spacecraft (Mk.I)
      drawBlueMoonShip(ctx, p, run.copilot, run.time, Boolean(snap.isOverclock));

      // Moon Rabbit Co-Pilot Drone
      ctx.save();
      ctx.translate(cp.x, cp.y);
      ctx.fillStyle = cp.stage >= 4 ? '#E0F2FE' : '#F8FAFC';
      ctx.shadowColor = cp.stage >= 5 ? '#C084FC' : cp.stage >= 4 ? '#F59E0B' : '#F472B6';
      ctx.shadowBlur = cp.stage >= 5 ? 16 : 10;
      ctx.beginPath(); ctx.ellipse(-3, -10, 2.5, 6, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(3, -10, 2.5, 6, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-3, -1, 1.8, 1.8);
      ctx.fillRect(1.2, -1, 1.8, 1.8);
      if (cp.stage >= 5) {
        ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(0, -16, 7, 2.5, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();

      // Particles & Floaters
      for (const pt of run.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      for (const fl of run.floaters) {
        ctx.globalAlpha = Math.max(0, fl.life / 0.58);
        ctx.fillStyle = fl.col;
        ctx.fillText(fl.txt, fl.x, fl.y);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Virtual Touch Joystick
      if (joy.active) {
        ctx.strokeStyle = 'rgba(56,189,248,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(joy.sx, joy.sy, 46, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(56,189,248,0.7)';
        ctx.beginPath(); ctx.arc(joy.sx + joy.dx * 46, joy.sy + joy.dy * 46, 18, 0, Math.PI * 2); ctx.fill();
      }
    };

    let rafId = 0;
    let lastT = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      update(dt);
      draw();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', endJoy);
      canvas.removeEventListener('pointercancel', endJoy);
    };
  }, []);

  const snap = initSnapRef.current;
  const hasShieldStage = snap.stats.stage.num >= 3;

  return (
    <div className="fixed inset-0 z-[120] bg-[#040710] select-none">
      <canvas ref={canvasRef} className="block w-screen h-[100dvh] touch-none" />

      {/* Top HUD */}
      <div className="fixed top-0 left-0 right-0 z-[125] pointer-events-none p-2.5 sm:p-3.5 flex flex-col gap-2">
        <div className="w-full h-2 bg-[#0B1325]/85 border border-[#1E3A5F] rounded-full overflow-hidden">
          <div
            ref={xpFillRef}
            className="h-full w-0 bg-gradient-to-r from-sky-600 via-sky-400 to-sky-200 transition-[width] duration-150"
          />
        </div>

        <div className="flex items-center justify-between flex-wrap gap-1.5">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <div className="bg-[#0B1325]/90 border border-[#1E3A5F] rounded-full px-2.5 py-1 font-mono text-xs font-extrabold text-sky-400">
              LV <span ref={lvRef}>1</span>
            </div>
            <div className="bg-[#0B1325]/90 border border-[#1E3A5F] rounded-full px-2.5 py-1 font-mono text-xs font-extrabold flex items-center gap-1.5">
              <span>❤️</span>
              <div className="w-24 sm:w-28 h-2.5 bg-[#1e1b2e] rounded-full overflow-hidden border border-red-400/50">
                <div
                  ref={hpFillRef}
                  className="h-full w-full bg-gradient-to-r from-red-500 to-emerald-400 transition-[width] duration-150"
                />
              </div>
              <span ref={hpTxtRef} className="text-white">
                {Math.round(snap.stats.maxHp)}/{Math.round(snap.stats.maxHp)}
              </span>
            </div>
            {hasShieldStage && (
              <div
                ref={shieldPillRef}
                className="bg-[#0B1325]/90 border border-sky-400 rounded-full px-2.5 py-1 font-mono text-xs font-extrabold text-sky-300"
              >
                🛡️ READY
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            <div className="hidden sm:flex bg-[#0B1325]/90 border border-[#1E3A5F] rounded-full px-2.5 py-1 text-[11px] font-bold text-slate-200 items-center gap-1">
              <span>{snap.isRaid ? '🌑' : snap.stage.icon}</span>
              <span>{snap.isRaid ? 'Eclipse Raid' : snap.stage.name}</span>
            </div>
            <div className="bg-[#0B1325]/90 border border-[#1E3A5F] rounded-full px-2.5 py-1 font-mono text-xs font-extrabold text-white">
              ⏱️ <span ref={timeRef}>00:00</span>
              {snap.stage.endless && <span ref={waveRef} className="ml-1.5 text-emerald-400">W1</span>}
            </div>
            <div className="bg-[#0B1325]/90 border border-[#1E3A5F] rounded-full px-2.5 py-1 font-mono text-xs font-extrabold text-amber-400">
              ⭐ <span ref={starRef}>0</span>
            </div>
            <div className="bg-[#0B1325]/90 border border-[#1E3A5F] rounded-full px-2.5 py-1 font-mono text-xs font-extrabold text-emerald-400">
              🥕 <span ref={carRef}>0</span>
            </div>
            {snap.stage.shardOnBoss && !snap.isRaid && (
              <div className="bg-[#0B1325]/90 border border-purple-400/60 rounded-full px-2.5 py-1 font-mono text-xs font-extrabold text-purple-300">
                🌑 <span ref={shardRunRef}>0</span>
              </div>
            )}
            <button
              type="button"
              onClick={togglePause}
              className="bg-[#0B1325]/90 border border-[#1E3A5F] hover:border-sky-400 text-white rounded-xl px-2.5 py-1 text-xs font-bold"
            >
              ⏸️
            </button>
          </div>
        </div>

        {/* Boss HP Bar */}
        <div
          ref={bossWrapRef}
          style={{ display: 'none' }}
          className="max-w-md w-[90%] mx-auto bg-[#0B1325]/95 border border-red-400 rounded-xl px-3 py-1.5 shadow-lg"
        >
          <div className="flex justify-between text-[11px] font-extrabold text-red-300 mb-1">
            <span ref={bossTitleRef}>☄️ BOSS</span>
            <span ref={bossHpTxtRef} className="font-mono" />
          </div>
          <div className="h-2 bg-[#1f0a0a] rounded-full overflow-hidden">
            <div ref={bossFillRef} className="h-full w-full bg-gradient-to-r from-red-600 to-purple-400 transition-[width] duration-100" />
          </div>
        </div>
      </div>

      {/* Bottom Active Skills Strip */}
      <div className="fixed bottom-3 left-3 z-[125] pointer-events-none flex flex-wrap gap-1.5 max-w-[88vw]">
        {Object.entries(activeSkills)
          .filter(([, lv]) => lv > 0)
          .map(([id, lv]) => (
            <div
              key={id}
              className="bg-[#0B1325]/85 border border-[#1E3A5F] rounded-lg px-2 py-1 text-[11px] font-bold text-white flex items-center gap-1"
            >
              <span>{SURVIVOR_SKILLS[id].icon}</span>
              <span>{SURVIVOR_SKILLS[id].name}</span>
              <span className="text-sky-400 font-mono">Lv.{lv}</span>
            </div>
          ))}
        {lbStacks > 0 && (
          <div className="bg-amber-950/90 border border-amber-400 rounded-lg px-2 py-1 text-[11px] font-extrabold text-amber-300">
            🔥 Limit Break ×{lbStacks}
          </div>
        )}
      </div>

      {/* Level Up Modal */}
      {phase === 'levelup' && (
        <div className="fixed inset-0 z-[140] bg-[#050811]/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-[#0B1325] border border-sky-400 rounded-2xl p-5 shadow-2xl space-y-4">
            <h2 className="text-center text-lg font-extrabold text-amber-400">
              ⚡ LEVEL UP! เลือกสกิล 1 อย่าง
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {levelChoices.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handlePickSkill(s)}
                  className={`bg-[#050811] hover:bg-[#0F2547] border rounded-xl p-3.5 flex flex-col items-center text-center gap-2 transition-colors ${
                    s.isLimitBreak ? 'border-amber-400/70' : 'border-[#1E3A5F] hover:border-sky-400'
                  }`}
                >
                  <span className="text-3xl">{s.icon}</span>
                  <span className="font-extrabold text-sm text-white">{s.name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                    s.isLimitBreak
                      ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                      : 'bg-sky-500/20 text-sky-300 border-sky-400/40'
                  }`}>
                    {s.isLimitBreak
                      ? 'LIMIT BREAK ♾️'
                      : s.currentLv === 0
                        ? 'NEW!'
                        : `Lv.${s.currentLv} → ${s.currentLv + 1}`}
                  </span>
                  <span className="text-[11px] text-slate-300 leading-snug">
                    {s.isLimitBreak ? s.desc : s.desc(s.currentLv)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {phase === 'paused' && (
        <div className="fixed inset-0 z-[140] bg-[#050811]/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-[#0B1325] border border-sky-400 rounded-2xl p-5 shadow-2xl text-center space-y-3">
            <h2 className="text-lg font-extrabold text-sky-400">⏸️ พักการรบชั่วคราว</h2>
            <button
              type="button"
              onClick={togglePause}
              className="w-full py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#050811] font-extrabold text-sm"
            >
              ▶️ ลุยต่อ
            </button>
            <button
              type="button"
              onClick={() => finishRun(false)}
              className="w-full py-2.5 rounded-xl bg-red-950/60 hover:bg-red-600 border border-red-400/50 text-red-200 hover:text-white font-bold text-xs"
            >
              🏠 ถอนทัพกลับฐาน (เก็บของทั้งหมด)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}