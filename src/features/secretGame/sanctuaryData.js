export const SAVE_PREFIX = 'bma_lunar_sanctuary_v1_';

// ==================== 5 ด่าน SURVIVOR (ไล่ระดับสู่ ENDLESS) ====================
export const STAGES = [
  {
    id: 'sea_tranquility',
    name: 'ทะเลแห่งความสงบ',
    en: 'Sea of Tranquility',
    icon: '🌕',
    hpMult: 1.0,
    dmgMult: 1.0,
    rewardMult: 1.0,
    bossInterval: 40,
    decorDropChance: 0.5,
    shardOnBoss: false,
    hasSplitters: false,
    hasShooters: false,
    endless: false,
    bg: '#040710',
    grid: 'rgba(30,58,95,0.26)',
    accent: '#38BDF8',
    unlockReq: { bossKills: 0, shards: 0 },
    desc: 'โซนเริ่มต้น อุกกาบาตและโดรนมาตรฐาน เหมาะฟาร์ม Stardust รอบแรก'
  },
  {
    id: 'crater_belt',
    name: 'แนวอุกกาบาตปล่องลึก',
    en: 'Deep Crater Belt',
    icon: '☄️',
    hpMult: 1.65,
    dmgMult: 1.3,
    rewardMult: 1.6,
    bossInterval: 38,
    decorDropChance: 0.65,
    shardOnBoss: false,
    hasSplitters: true,
    hasShooters: false,
    endless: false,
    bg: '#0A0812',
    grid: 'rgba(245,158,11,0.18)',
    accent: '#F59E0B',
    unlockReq: { bossKills: 1, shards: 0 },
    desc: 'อุกกาบาตแตกตัว (Splitter) + Stardust ×1.6 • ปลดล็อกเมื่อล้มบอส 1 ตัว'
  },
  {
    id: 'dark_side',
    name: 'ด้านมืดของดวงจันทร์',
    en: 'Far Side Relay',
    icon: '🌑',
    hpMult: 2.6,
    dmgMult: 1.7,
    rewardMult: 2.4,
    bossInterval: 36,
    decorDropChance: 0.78,
    shardOnBoss: false,
    hasSplitters: true,
    hasShooters: true,
    endless: false,
    bg: '#06030F',
    grid: 'rgba(139,92,246,0.2)',
    accent: '#C084FC',
    unlockReq: { bossKills: 3, shards: 0 },
    desc: 'มีโดรนยิงกระสุนพลาสมาสีแดง + Stardust ×2.4 • ปลดล็อกเมื่อล้มบอส 3 ตัว'
  },
  {
    id: 'blood_moon',
    name: 'จันทรุปราคาสีเลือด',
    en: 'Blood Moon Eclipse',
    icon: '🩸',
    hpMult: 4.2,
    dmgMult: 2.3,
    rewardMult: 3.6,
    bossInterval: 35,
    decorDropChance: 0.9,
    shardOnBoss: true,
    hasSplitters: true,
    hasShooters: true,
    endless: false,
    bg: '#120409',
    grid: 'rgba(239,68,68,0.2)',
    accent: '#F87171',
    unlockReq: { bossKills: 6, shards: 2 },
    desc: 'บอสทุกตัวดรอป +1 Eclipse Shard! • ปลดล็อกเมื่อล้มบอส 6 ตัวหรือมี 2 Shards'
  },
  {
    id: 'endless_void',
    name: 'ห้วงอวกาศไร้จุดจบ (Endless)',
    en: 'Infinite Blue Void',
    icon: '♾️',
    hpMult: 3.2,
    dmgMult: 2.0,
    rewardMult: 3.0,
    bossInterval: 30,
    decorDropChance: 0.85,
    shardOnBoss: true,
    hasSplitters: true,
    hasShooters: true,
    endless: true,
    bg: '#020614',
    grid: 'rgba(56,189,248,0.22)',
    accent: '#34D399',
    unlockReq: { bossKills: 8, shards: 3 },
    desc: 'Wave ไต่ระดับไม่สิ้นสุด บอสเกิดทุก 30 วิ ยิ่งอยู่นานยิ่งคูณรางวัล + ดรอป Shards!'
  }
];

export const isStageUnlocked = (state, stage) => {
  const req = stage.unlockReq || { bossKills: 0, shards: 0 };
  if (req.bossKills === 0 && req.shards === 0) return true;
  if (req.shards > 0) return (state.bossKills || 0) >= req.bossKills || (state.shards || 0) >= req.shards;
  return (state.bossKills || 0) >= req.bossKills;
};

// ==================== สิ่งก่อสร้าง 8 ระดับ (สมดุลใหม่) ====================
export const BUILDINGS = [
  { id: 'rover', name: 'หุ่นยนต์เก็บฝุ่น', icon: '🤖', baseCost: 15, baseDps: 1.0, syn: 'ขุดฝุ่นอัตโนมัติ + เพิ่มพลังคลิก (+0.35/ตัว)' },
  { id: 'solar', name: 'แผงโซลาร์เซลล์', icon: '☀️', baseCost: 85, baseDps: 5.0, syn: 'เพิ่มความเร็วยิงยานแบบลดหลั่น (สูงสุด +35%)' },
  { id: 'dome', name: 'โดมปลูกแครอทอวกาศ', icon: '🌱', baseCost: 240, baseDps: 16, carrotPerMin: 4.5, syn: 'ผลิตแครอทฟรี +4.5 🥕/นาที เลี้ยงน้องกระต่ายต่อเนื่อง!' },
  { id: 'drill', name: 'สว่านขุดปล่องลึก', icon: '⛏️', baseCost: 1200, baseDps: 68, syn: 'เพิ่ม Max HP ยานแบบลดหลั่น (สูงสุด +220 HP)' },
  { id: 'radio', name: 'สถานีวิทยุคลื่นจันทร์', icon: '📡', baseCost: 6500, baseDps: 260, syn: 'ปลดล็อกจรวดติดตาม + ดรอป Stardust (สูงสุด +60%)' },
  { id: 'reactor', name: 'เตาปฏิกรณ์ Helium-3', icon: '⚛️', baseCost: 32000, baseDps: 1100, syn: 'เพิ่มพลังโจมตียานแบบลดหลั่น (สูงสุด +85%)' },
  { id: 'warp', name: 'ประตูวาร์ปวงโคจร', icon: '🌀', baseCost: 180000, baseDps: 5200, syn: 'เพิ่มคริติคอล (สูงสุด +25%) & +12% XP กระต่าย' },
  { id: 'cathedral', name: 'มหาวิหารพระจันทร์สีน้ำเงิน', icon: '🏛️', baseCost: 950000, baseDps: 26000, syn: 'เพิ่มพลังโจมตียาน (สูงสุด +100%) & +20% ผลิตฝุ่น' }
];

export const TECHS = [
  { id: 't_click1', name: 'พลั่วไทเทเนียม', icon: '⚒️', dust: 55, star: 0, desc: 'พลังขุดต่อคลิก ×2', eff: { clickMult: 2 } },
  { id: 't_rover1', name: 'ล้อแม่เหล็กไร้ฝุ่น', icon: '🤖', dust: 220, star: 0, desc: 'หุ่นยนต์เก็บฝุ่นผลิต ×2.2', eff: { bId: 'rover', mult: 2.2 } },
  { id: 't_star_mine', name: 'เครื่องสกัดฝุ่น Stardust', icon: '⭐', dust: 480, star: 12, desc: 'พลังขุด ×2 + บวก 3% DPS + ยานแรงขึ้น 15%', eff: { clickMult: 2, clickDpsPct: 0.03, shipDmg: 0.15 } },
  { id: 't_dome1', name: 'ปุ๋ยเนบิวลาเร่งโต', icon: '🥕', dust: 1200, star: 20, desc: 'โดมปลูกแครอทผลิตฝุ่นและแครอท ×2.2', eff: { bId: 'dome', mult: 2.2, carrotMult: 2.2 } },
  { id: 't_lightning', name: 'หอคอยสายฟ้าวงโคจร', icon: '⚡', dust: 3800, star: 35, desc: 'เริ่มรอบ Survivor พร้อมสกิล Chain Lightning Lv.1!', eff: { startLightning: 1, shipDmg: 0.12 } },
  { id: 't_ai', name: 'เครือข่าย AI Blue Moon', icon: '🧠', dust: 8500, star: 50, desc: 'สิ่งก่อสร้างทั้งหมดผลิต ×1.6 + น้องกระต่ายได้ XP +35%', eff: { globalDust: 1.6, petXpMult: 0.35 } },
  { id: 't_cryo', name: 'สนามพลังเยือกแข็ง Cryo', icon: '❄️', dust: 18000, star: 80, desc: 'เริ่มรอบ Survivor พร้อม Cryo Field Lv.1 + ยานรีเลือด +2/วิ', eff: { startCryo: 1, hpRegen: 2 } },
  { id: 't_eclipse_core', name: 'แกนกักเก็บแสงจันทร์สีน้ำเงิน', icon: '🌌', dust: 42000, star: 120, desc: 'ผลิตฝุ่น ×2 + ดาเมจยาน +35%', eff: { globalDust: 2.0, shipDmg: 0.35 } },
  { id: 't_overclock', name: 'โอเวอร์คล็อกควอนตัม', icon: '🚀', dust: 160000, star: 240, desc: 'ความเร็วยิง +20% + ดรอป Stardust +30% + ผลิตฝุ่น ×2', eff: { fireRate: 0.2, greed: 0.3, globalDust: 2.0 } },
  { id: 't_infinity', name: 'พิมพ์เขียวนิรันดร์ (Infinity Core)', icon: '♾️', dust: 750000, star: 500, desc: 'คูณพลังทุกอย่าง ×1.5 (ฝุ่น, ยาน, XP กระต่าย)', eff: { globalDust: 1.5, shipDmg: 0.5, petXpMult: 0.5 } }
];

export const LORE = [
  { id: 'l1', reqDust: 100, reqBoss: 0, title: 'แฟ้ม #01 — แสงสีน้ำเงินใต้ปล่อง', text: 'ระหว่างตั้งฐานขุดแร่ ทีมสำรวจพบผลึกสีกรมท่าและไข่สีขาวใบหนึ่งซ่อนอยู่ในโดมแก้วเก่า...' },
  { id: 'l2', reqDust: 1500, reqBoss: 1, title: 'แฟ้ม #02 — คู่หูจากดวงจันทร์', text: 'เจ้ากระต่ายน้อยที่ฟักออกมาไม่ได้เป็นแค่สัตว์เลี้ยง มันสามารถสื่อสารกับระบบอาวุธของยานสำรวจผ่านคลื่นสมองได้!' },
  { id: 'l3', reqDust: 10000, reqBoss: 2, title: 'แฟ้ม #03 — คลื่น Disc Jam ด้านมืด', text: 'สถานีวิทยุจับเพลงเก่าจากยุค 90 ที่วนซ้ำอยู่ในวงโคจร เมื่อเปิดคลอไปกับห้องน้องกระต่าย ความเร็วยิงของยานพุ่งสูงขึ้นอย่างน่าประหลาด' },
  { id: 'l4', reqDust: 50000, reqBoss: 4, title: 'แฟ้ม #04 — จันทรุปราคาสีเลือด', text: 'เมื่อเงาโลกพาดผ่านดวงจันทร์เป็นสีแดงเข้ม บอสแห่งห้วงอวกาศจะตื่นขึ้นและคายผลึก Eclipse Shards ที่ไม่มีวันหมดสิ้น' },
  { id: 'l5', reqDust: 250000, reqBoss: 7, title: 'แฟ้ม #05 — พิกัดห้วงอวกาศไร้จุดจบ', text: 'ประตูวาร์ปชี้ไปยังพิกัดนอกระบบสุริยะ ที่ซึ่งเวลาหยุดนิ่งและคลื่นศัตรูถาโถมไม่รู้จักจบสิ้น... เหมาะสำหรับผู้พิทักษ์ตัวจริง' },
  { id: 'l6', reqDust: 1200000, reqBoss: 12, title: 'แฟ้ม #06 — ผู้สร้างจักรวาลของทอม', text: 'ยินดีด้วย! คุณปลดล็อกความลับสูงสุดของ Blue Moon Sanctuary แล้ว อาณานิคมและน้องกระต่ายจะเดินทางเคียงข้างคุณตลอดไป' }
];

export const FOODS = [
  { id: 'mochi', name: 'โมจิแป้งดวงจันทร์', icon: '🍡', cost: 0, hunger: 20, mood: 8, xp: 8, desc: 'กินฟรีตลอด (+20 อิ่ม, +8 สุข, +8 XP)' },
  { id: 'carrot', name: 'แครอทแสงดาว', icon: '🥕', cost: 8, hunger: 34, mood: 18, xp: 18, desc: 'กรอบหวานจากโดม (+34 อิ่ม, +18 สุข, +18 XP)' },
  { id: 'berry', name: 'เบอร์รี่เนบิวลา', icon: '🫐', cost: 16, hunger: 26, mood: 32, energy: 25, xp: 30, desc: 'ชาร์จความสุขและพลังงาน (+32 สุข, +25⚡, +30 XP)' },
  { id: 'cake', name: 'เค้กบลูมูนสเปเชียล', icon: '🎂', cost: 32, hunger: 55, mood: 45, energy: 35, xp: 65, desc: 'เร่งวิวัฒนาการร่าง Co-Pilot! (+65 XP)' },
  { id: 'parfait', name: 'พาร์เฟต์กาแล็กซี (Endless)', icon: '🍨', cost: 90, hunger: 80, mood: 70, energy: 60, xp: 210, desc: 'เมนูระดับตำนาน ปั้นเลเวล Ascended ไวมาก (+210 XP)' }
];

export const DECORS = [
  { id: 'rug', name: 'พรมดาวตกสีน้ำเงิน', icon: '🌌', costType: 'carrot', cost: 0, buffTxt: '+12% ผลิตฝุ่นดวงจันทร์', stat: { dustMult: 0.12 } },
  { id: 'lamp', name: 'โคมไฟพระจันทร์เสี้ยว', icon: '🌙', costType: 'carrot', cost: 25, buffTxt: '+22% XP น้องกระต่าย', stat: { petXp: 0.22 } },
  { id: 'bonsai', name: 'บอนไซเรืองแสง', icon: '🪴', costType: 'carrot', cost: 35, buffTxt: '+35% แครอทจากโดมปลูกพืช', stat: { carrotMult: 0.35 } },
  { id: 'vinyl', name: 'เครื่องเล่นแผ่นเสียง Disc Jam', icon: '💿', costType: 'star', cost: 28, buffTxt: '+14% ความเร็วยิงใน Survivor', stat: { fireRate: 0.14 } },
  { id: 'cassette', name: 'ชั้นม้วนเทปคาสเซ็ต 90s', icon: '📼', costType: 'star', cost: 38, buffTxt: '+24% ดรอป Stardust ใน Survivor', stat: { greed: 0.24 } },
  { id: 'telescope', name: 'กล้องโทรทรรศน์ดูโลก', icon: '🔭', costType: 'star', cost: 48, buffTxt: '+15% โอกาสคริติคอล (×2 ดาเมจ)', stat: { crit: 0.15 } },
  { id: 'poster', name: 'โปสเตอร์สมาคม Blue Moon', icon: '🖼️', costType: 'boss', cost: 65, buffTxt: '+20% ดาเมจยาน & +20% ผลิตฝุ่น', stat: { dustMult: 0.2, shipDmg: 0.2 } },
  { id: 'cushion', name: 'เบาะดาวนุ่มนิ่ม', icon: '🛋️', costType: 'carrot', cost: 40, buffTxt: 'นอนชาร์จพลังงานเร็วขึ้น 2 เท่า', stat: { sleepMult: 1.0 } },
  { id: 'bot', name: 'หุ่นยนต์เพื่อนเล่นจิ๋ว', icon: '🤖', costType: 'star', cost: 45, buffTxt: '+30% พลังขุดฝุ่นต่อคลิก', stat: { clickBonus: 0.3 } },
  { id: 'fish', name: 'โหลปลากาแล็กซี', icon: '🐟', costType: 'boss', cost: 80, buffTxt: '+45 Max HP & รีเลือด 3 HP/วิ ใน Survivor', stat: { bonusHp: 45, hpRegen: 3 } }
];

// อัปเกรดยานถาวร (กลุ่มหลักอัปเกรดได้ไม่จำกัดเลเวลสำหรับโหมด Endless!)
export const HANGAR_SHOP = [
  { id: 'hp', name: 'เกราะยานไทเทเนียม', icon: '🛡️', max: 99, base: 16, mult: 1.24, desc: '+28 Max HP ต่อเลเวล (Endless)' },
  { id: 'dmg', name: 'แกนพลาสมา Blue Moon', icon: '⚡', max: 99, base: 20, mult: 1.26, desc: '+18% พลังโจมตีทั้งหมด (Endless)' },
  { id: 'spd', name: 'ไอพ่นแรงขับสูง', icon: '💨', max: 10, base: 18, mult: 1.32, desc: '+7% ความเร็วเคลื่อนที่' },
  { id: 'mag', name: 'แรงดูดแม่เหล็กอวกาศ', icon: '🧲', max: 10, base: 15, mult: 1.3, desc: '+30% ระยะดูด XP และดาว' },
  { id: 'greed', name: 'เครื่องสกัด Stardust', icon: '⭐', max: 99, base: 24, mult: 1.28, desc: '+25% Stardust ที่ได้รับ (Endless)' },
  { id: 'crit', name: 'โมดูลเล็งจุดอ่อน (Crit)', icon: '🎯', max: 12, base: 28, mult: 1.34, desc: '+5% โอกาสคริติคอล (×2 ดาเมจ)' },
  { id: 'regen', name: 'นาโนบอตซ่อมเกราะ', icon: '🧬', max: 12, base: 30, mult: 1.35, desc: 'ฟื้นฟูเลือดอัตโนมัติ +1.5 HP/วินาที' }
];

export const getHangarCost = (item, lv) => Math.floor(item.base * Math.pow(item.mult || 1.28, lv));

export const SURVIVOR_SKILLS = {
  laser: { id: 'laser', name: 'Pulse Laser', icon: '🔫', max: 7, desc: (lv) => (lv === 0 ? 'ยิงเลเซอร์อัตโนมัติใส่ศัตรูใกล้สุด' : `ยิงเร็วขึ้นและเพิ่มกระสุน (Lv.${lv + 1})`) },
  orbit: { id: 'orbit', name: 'Orbital Satellites', icon: '🛰️', max: 7, desc: (lv) => (lv === 0 ? 'ดาวเทียมโคจรรอบยานชนศัตรู' : `เพิ่มดาวเทียมและแรงชน (Lv.${lv + 1})`) },
  nova: { id: 'nova', name: 'Moon Nova EMP', icon: '🔵', max: 7, desc: (lv) => (lv === 0 ? 'ระเบิดคลื่นรอบตัวผลักศัตรู' : `ขยายวงกว้างและแรงขึ้น (Lv.${lv + 1})`) },
  comet: { id: 'comet', name: 'Homing Comets', icon: '☄️', max: 7, desc: (lv) => (lv === 0 ? 'ปล่อยดาวตกติดตามเป้าหมาย' : `เพิ่มจำนวนดาวตกและดาเมจ (Lv.${lv + 1})`) },
  lightning: { id: 'lightning', name: 'Chain Lightning', icon: '⚡', max: 7, desc: (lv) => (lv === 0 ? 'สายฟ้าฟาดชิ่งศัตรูหลายตัวต่อเนื่อง' : `ชิ่งเป้าหมายเพิ่มและแรงขึ้น (Lv.${lv + 1})`) },
  cryo: { id: 'cryo', name: 'Cryo Field', icon: '❄️', max: 6, desc: (lv) => (lv === 0 ? 'ออร่าน้ำแข็งรอบยานลดความเร็ว + ทำดาเมจต่อเนื่อง' : `ขยายวงออร่าและสโลว์หนักขึ้น (Lv.${lv + 1})`) },
  magnet: { id: 'magnet', name: 'Gravity Pull', icon: '🧲', max: 5, desc: () => 'ขยายระยะดูด XP และแครอท +35%' },
  thruster: { id: 'thruster', name: 'Ion Boost', icon: '💨', max: 5, desc: () => 'เพิ่มความเร็วยาน +12%' },
  hull: { id: 'hull', name: 'Nano Repair', icon: '💚', max: 6, desc: () => 'เพิ่ม Max HP +35 และฟื้นเลือด 35%' }
};

// สกิล Endless Limit Break (โผล่เมื่ออัปสกิลหลักเต็มแล้ว)
export const LIMIT_BREAK_SKILLS = [
  { id: 'lb_dmg', name: 'Overdrive Power', icon: '🔥', desc: 'เพิ่มพลังโจมตีทั้งหมดรอบนี้ +18% (สะสมไม่จำกัด!)' },
  { id: 'lb_rate', name: 'Hyper Cadence', icon: '⚡', desc: 'เพิ่มความเร็วยิงทุกอาวุธ +12% (สะสมไม่จำกัด!)' },
  { id: 'lb_hp', name: 'Aegis Core', icon: '💖', desc: 'เพิ่ม Max HP +45 และฟื้นฟูเลือดเต็ม 100% ทันที!' }
];

export const EVOLUTION_STAGES = [
  { n: 1, lv: 'Lv.1+', name: 'Moon Bean', desc: 'ขึ้นยานช่วยขยายระยะแม่เหล็กดูด XP และแครอท +40% ตลอดเวลา' },
  { n: 2, lv: 'Lv.3+', name: 'Crater Hopper', desc: 'ปลดล็อกปืนเลเซอร์แครอท ยิงช่วยยานอัตโนมัติทุก 1.8 วินาที!' },
  { n: 3, lv: 'Lv.6+', name: 'Lunar Guardian', desc: 'สร้างโล่แสงจันทร์รอบยาน ป้องกันดาเมจได้ 1 ครั้งทุก 16 วินาที!' },
  { n: 4, lv: 'Lv.10+', name: 'Blue Moon Sovereign', desc: 'ปล่อยคลื่น Blue Moon Supernova กวาดศัตรูรอบจอทุก 13 วินาที!' },
  { n: 5, lv: 'Lv.15+', name: 'Celestial Eclipse Deity', desc: 'ยิงแครอทคู่ + Supernova แรงขึ้น 2 เท่า + ทุกเลเวลหลัง 15 เพิ่มดาเมจยานถาวร +4%!' }
];

// ==================== ภารกิจมือใหม่ (ROOKIE MISSIONS) ====================
export const ROOKIE_MISSIONS = [
  {
    id: 'm_build3',
    icon: '🏗️',
    title: 'สร้างอาณานิคมแรกเริ่ม',
    desc: 'ซื้อสิ่งก่อสร้างบนดวงจันทร์รวม 3 หลังขึ้นไป',
    rewardTxt: '+250 ✨ ฝุ่นดวงจันทร์',
    reward: { dust: 250 },
    targetView: 'colony',
    check: (s) => Object.values(s.buildings || {}).reduce((a, b) => a + b, 0) >= 3
  },
  {
    id: 'm_dome',
    icon: '🌱',
    title: 'ฟาร์มแครอทอวกาศ',
    desc: 'สร้าง "โดมปลูกแครอทอวกาศ" 1 หลัง เพื่อผลิตแครอทอัตโนมัติ',
    rewardTxt: '+20 🥕 แครอท',
    reward: { carrots: 20 },
    targetView: 'colony',
    check: (s) => (s.buildings?.dome || 0) >= 1
  },
  {
    id: 'm_pet3',
    icon: '🐇',
    title: 'ปลุกพลังคู่หู Co-Pilot',
    desc: 'เลี้ยงน้องกระต่ายให้ถึง Lv.3 (ปลดล็อกเลเซอร์แครอทช่วยยิง!)',
    rewardTxt: '+25 ⭐ Stardust',
    reward: { stardust: 25 },
    targetView: 'rabbit',
    check: (s) => (s.pet?.lv || 1) >= 3
  },
  {
    id: 'm_hangar',
    icon: '🛠️',
    title: 'ปรับแต่งยาน Blue Moon',
    desc: 'อัปเกรดสเปกยานในหน้าต่าง Hangar อย่างน้อย 1 ครั้ง',
    rewardTxt: '+35 ⭐ Stardust',
    reward: { stardust: 35 },
    targetView: 'survivor',
    check: (s) => Object.values(s.hangar || {}).reduce((a, b) => a + b, 0) >= 1
  },
  {
    id: 'm_overclock',
    icon: '⚡',
    title: 'ทดสอบระบบ Dust Overclock',
    desc: 'กดเปิดปุ่ม ⚡ OC ก่อนออกรบในโหมด Survivor 1 ครั้ง',
    rewardTxt: '+50 ⭐ Stardust',
    reward: { stardust: 50 },
    targetView: 'survivor',
    check: (s) => (s.overclockRuns || 0) >= 1
  },
  {
    id: 'm_boss',
    icon: '👑',
    title: 'ผู้พิชิตบอสอวกาศ',
    desc: 'ล้มบอสตัวแรกใน Survivor หรือเคลียร์ 🌑 Eclipse Raid 1 ครั้ง',
    rewardTxt: '+1 🌑 Eclipse Shard + 50 ⭐',
    reward: { shards: 1, stardust: 50 },
    targetView: 'survivor',
    check: (s) => (s.bossKills || 0) >= 1 || (s.raidsCleared || 0) >= 1
  }
];

// ==================== DAILY CHECK-IN ลูป 7 วัน (รีเซ็ต 06:00 GMT+7) ====================
// เลื่อนเวลา +1 ชม. จาก UTC (เทียบเท่า GMT+7 ลบ 6 ชม.) เพื่อให้ตัดวันใหม่ตรง 06:00 น. เวลาไทยทุกอุปกรณ์
export const getDailyKeyGMT7 = (nowMs = Date.now()) => {
  const shifted = new Date(nowMs + 3600000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getMsUntilNextResetGMT7 = (nowMs = Date.now()) => {
  const shiftedMs = nowMs + 3600000;
  const nextResetShifted = (Math.floor(shiftedMs / 86400000) + 1) * 86400000;
  return Math.max(0, nextResetShifted - shiftedMs);
};

export const canClaimDailyCheckIn = (state, nowMs = Date.now()) =>
  (state?.dailyCheckIn?.lastClaimKey || '') !== getDailyKeyGMT7(nowMs);

export const DAILY_REWARDS = [
  { day: 1, icon: '🌒', title: 'เสบียงเริ่มต้น', tag: 'ฝุ่น 15 นาที DPS' },
  { day: 2, icon: '🌓', title: 'ขนมน้องโมจิ', tag: 'แครอท + XP คู่หู' },
  { day: 3, icon: '🌔', title: 'ผลึกดวงดาว', tag: 'Stardust' },
  { day: 4, icon: '🌕', title: 'วันพักผ่อนในห้อง', tag: 'ฟื้นน้อง 100% + แครอท' },
  { day: 5, icon: '🌖', title: 'พลังงานโอเวอร์คล็อก', tag: 'Stardust + ตั๋ว OC ฟรี' },
  { day: 6, icon: '🌗', title: 'เร่งเครื่องอาณานิคม', tag: 'ฝุ่น 30 นาที + ×2' },
  { day: 7, icon: '🔵', title: 'Blue Moon Grand', tag: 'รางวัลใหญ่ครบลูป!' }
];

export const computeDailyReward = (state, dayIdx) => {
  const cycles = state?.dailyCheckIn?.cycles || 0;
  const cycleMult = 1 + Math.min(0.5, cycles * 0.1); // โบนัสรอบวงโคจร +10%/รอบ (สูงสุด +50%)
  const baseDps = getTotalDps(state, 0);

  if (dayIdx === 0) {
    const dust = Math.floor(Math.max(200, baseDps * 900) * cycleMult);
    return { dust, summaryTxt: `+${fmtNum(dust)} ✨`, detail: `ฝุ่นดวงจันทร์ +${fmtNum(dust)} ✨` };
  }
  if (dayIdx === 1) {
    const carrots = Math.round(25 * cycleMult);
    return { carrots, petXp: 40, summaryTxt: `+${carrots} 🥕 +40 XP`, detail: `แครอท +${carrots} 🥕 และ +40 XP น้องกระต่าย` };
  }
  if (dayIdx === 2) {
    const stardust = Math.round(35 * cycleMult);
    return { stardust, summaryTxt: `+${stardust} ⭐`, detail: `Stardust +${stardust} ⭐` };
  }
  if (dayIdx === 3) {
    const carrots = Math.round(40 * cycleMult);
    return { carrots, fullCare: true, summaryTxt: `ฟื้น 100% +${carrots} 🥕`, detail: `ฟื้นค่า อิ่ม/สุข/แรง/สะอาด เต็ม 100% + แครอท +${carrots} 🥕` };
  }
  if (dayIdx === 4) {
    const stardust = Math.round(65 * cycleMult);
    return { stardust, freeOverclock: 1, summaryTxt: `+${stardust} ⭐ +1 ⚡`, detail: `Stardust +${stardust} ⭐ และตั๋ว Free Overclock ×1` };
  }
  if (dayIdx === 5) {
    const dust = Math.floor(Math.max(1500, baseDps * 1800) * cycleMult);
    return { dust, boostSec: 180, summaryTxt: `+${fmtNum(dust)} ✨ (×2)`, detail: `ฝุ่น +${fmtNum(dust)} ✨ และบัฟผลิต ×2 นาน 3 นาที!` };
  }
  const stardust = Math.round(100 * cycleMult);
  const carrots = Math.round(60 * cycleMult);
  return {
    shards: 1,
    stardust,
    carrots,
    summaryTxt: `+1 🌑 +${stardust} ⭐ +${carrots} 🥕`,
    detail: `Eclipse Shard +1 🌑, Stardust +${stardust} ⭐ และแครอท +${carrots} 🥕`
  };
};

export const createDefaultState = () => ({
  dust: 0,
  lifetimeDust: 0,
  stardust: 0,
  carrots: 50,
  shards: 0,
  raidsCleared: 0,
  overclockRuns: 0,
  tutorial: {
    tourDone: false,
    welcomeClaimed: false,
    claimedMissions: {}
  },
  dailyCheckIn: {
    lastClaimKey: '',
    step: 0,
    cycles: 0,
    freeOverclock: 0
  },
  clicks: 0,
  bestTime: 0,
  endlessBestWave: 0,
  totalKills: 0,
  bossKills: 0,
  selectedStage: 'sea_tranquility',
  buildings: {},
  techs: {},
  hangar: {},
  pet: {
    name: 'น้องโมจิ',
    lv: 1,
    xp: 0,
    hunger: 85,
    mood: 88,
    energy: 95,
    clean: 92,
    sleeping: false,
    unlockedDecor: ['rug'],
    placedDecor: ['rug']
  },
  sound: true,
  lastTick: Date.now()
});

// ==================== FORMAT & AUDIO HELPERS ====================
export const fmtNum = (n) => {
  if (!Number.isFinite(n)) return '0';
  if (n < 1000) return n >= 100 ? Math.floor(n).toLocaleString() : (n % 1 === 0 ? n.toString() : n.toFixed(1));
  const u = ['K', 'M', 'B', 'T', 'Qa', 'Qi'];
  let i = -1;
  let v = n;
  while (v >= 1000 && i < u.length - 1) { v /= 1000; i++; }
  return v.toFixed(2) + u[i];
};

export const fmtTime = (sec) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

let sharedAudioCtx = null;
export const playSfx = (enabled, freq, dur = 0.06, type = 'sine', vol = 0.04) => {
  if (!enabled) return;
  try {
    if (!sharedAudioCtx) sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume();
    const o = sharedAudioCtx.createOscillator();
    const g = sharedAudioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, sharedAudioCtx.currentTime);
    g.gain.setValueAtTime(vol, sharedAudioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, sharedAudioCtx.currentTime + dur);
    o.connect(g);
    g.connect(sharedAudioCtx.destination);
    o.start();
    o.stop(sharedAudioCtx.currentTime + dur);
  } catch {}
};

// ==================== SYNERGY FORMULAS ====================
export const getPetStage = (lv = 1) => {
  if (lv >= 15) return { num: 5, name: 'Celestial Eclipse Deity', th: 'เทพกระต่ายจันทรุปราคา', short: 'แครอทคู่ + Supernova ×2 + โล่ + บัฟ Ascended' };
  if (lv >= 10) return { num: 4, name: 'Blue Moon Sovereign', th: 'ราชากระต่ายพระจันทร์สีน้ำเงิน', short: 'Supernova + โล่ + เลเซอร์แครอท + ดูด XP' };
  if (lv >= 6) return { num: 3, name: 'Lunar Guardian', th: 'กระต่ายจันทรา', short: 'โล่กันดาเมจ 16วิ + เลเซอร์แครอท + ดูด XP' };
  if (lv >= 3) return { num: 2, name: 'Crater Hopper', th: 'กระต่ายน้อยหูยาว', short: 'ยิงเลเซอร์แครอททุก 1.8วิ + ดูด XP' };
  return { num: 1, name: 'Moon Bean', th: 'ลูกกระต่ายเม็ดถั่ว', short: 'ดูด XP รอบยาน +40%' };
};

export const petXpNeed = (lv) => Math.floor(38 * Math.pow(1.3, lv - 1));

export const getDecorBuffs = (placedDecor = []) => {
  const b = { dustMult: 0, petXp: 0, carrotMult: 0, fireRate: 0, greed: 0, crit: 0, shipDmg: 0, sleepMult: 0, clickBonus: 0, bonusHp: 0, hpRegen: 0 };
  placedDecor.forEach((id) => {
    const d = DECORS.find((x) => x.id === id);
    if (!d) return;
    Object.entries(d.stat).forEach(([k, v]) => { b[k] = (b[k] || 0) + v; });
  });
  return b;
};

export const getMoodTier = (mood = 80) => {
  if (mood >= 88) return { label: 'อารมณ์ดีสุดขีด! (+50% ฐาน, +25% ยาน, +10% คริ)', dustMult: 1.5, shipDmg: 0.25, crit: 0.1 };
  if (mood >= 65) return { label: 'อารมณ์ดี (+25% ฐาน, +15% ยาน)', dustMult: 1.25, shipDmg: 0.15, crit: 0 };
  if (mood >= 35) return { label: 'ปกติ (ไม่มีบัฟเสริม)', dustMult: 1.0, shipDmg: 0, crit: 0 };
  return { label: 'น้องกำลังเหงา! แวะลูบหัวหรือป้อนขนม', dustMult: 0.9, shipDmg: 0, crit: 0 };
};

export const getShardMult = (shards = 0) => 1 + shards * 0.25;

export const getBuildingDps = (state, b, boostUntil = 0) => {
  const dec = getDecorBuffs(state.pet?.placedDecor);
  const mood = getMoodTier(state.pet?.mood);
  const boostM = Date.now() < boostUntil ? 2 : 1;
  const cathedralBonus = 1 + (state.buildings?.cathedral || 0) * 0.2;
  let techB = 1;
  let techGlobal = 1;
  TECHS.forEach((t) => {
    if (state.techs?.[t.id]) {
      if (t.eff.bId === b.id && t.eff.mult) techB *= t.eff.mult;
      if (t.eff.globalDust) techGlobal *= t.eff.globalDust;
    }
  });
  return b.baseDps * techB * techGlobal * cathedralBonus * (1 + dec.dustMult) * mood.dustMult * getShardMult(state.shards) * boostM;
};

export const getTotalDps = (state, boostUntil = 0) =>
  BUILDINGS.reduce((s, b) => s + (state.buildings?.[b.id] || 0) * getBuildingDps(state, b, boostUntil), 0);

export const getCarrotPerMin = (state) => {
  const domes = state.buildings?.dome || 0;
  if (domes <= 0) return 0;
  const dec = getDecorBuffs(state.pet?.placedDecor);
  const techM = state.techs?.t_dome1 ? 2.2 : 1;
  return domes * 4.5 * techM * (1 + dec.carrotMult);
};

export const getClickPower = (state, boostUntil = 0) => {
  const dec = getDecorBuffs(state.pet?.placedDecor);
  const boostM = Date.now() < boostUntil ? 2 : 1;
  let mult = 1;
  let dpsPct = 0;
  TECHS.forEach((t) => {
    if (state.techs?.[t.id]) {
      if (t.eff.clickMult) mult *= t.eff.clickMult;
      if (t.eff.clickDpsPct) dpsPct += t.eff.clickDpsPct;
    }
  });
  const roverBonus = (state.buildings?.rover || 0) * 0.35;
  return ((1 + roverBonus) * mult * (1 + dec.clickBonus) * getShardMult(state.shards) * boostM) + getTotalDps(state, boostUntil) * dpsPct;
};

export const getBuildingCost = (b, owned) => Math.floor(b.baseCost * Math.pow(1.15, owned));

export const getBuyPlan = (state, b, buyQty) => {
  const owned = state.buildings?.[b.id] || 0;
  if (buyQty === 'max') {
    let c = 0;
    let tot = 0;
    while (c < 100) {
      const nxt = getBuildingCost(b, owned + c);
      if (tot + nxt > state.dust) break;
      tot += nxt;
      c++;
    }
    if (c === 0) return { count: 1, cost: getBuildingCost(b, owned), can: false };
    return { count: c, cost: tot, can: true };
  }
  let tot = 0;
  for (let i = 0; i < buyQty; i++) tot += getBuildingCost(b, owned + i);
  return { count: buyQty, cost: tot, can: state.dust >= tot };
};

// ตัวคูณ Shards สำหรับโหมดต่อสู้ (นุ่มนวลกว่าฝั่ง Tycoon เพื่อไม่ให้วันช็อตทุกด่าน)
export const getCombatShardMult = (shards = 0) => {
  if (shards <= 10) return 1 + shards * 0.14;
  return 2.4 + Math.log2(shards - 9) * 0.28;
};

// ค่าเชื้อเพลิง Overclock 1 รอบ (จ่ายฝุ่น 20% ขั้นต่ำ 500 ✨)
export const getOverclockCost = (dust = 0) => Math.max(500, Math.floor(dust * 0.2));

export const getShipStats = (state, isOverclock = false) => {
  const dec = getDecorBuffs(state.pet?.placedDecor);
  const mood = getMoodTier(state.pet?.mood);
  const stage = getPetStage(state.pet?.lv);
  const bSolar = state.buildings?.solar || 0;
  const bDrill = state.buildings?.drill || 0;
  const bRadio = state.buildings?.radio || 0;
  const bReactor = state.buildings?.reactor || 0;
  const bWarp = state.buildings?.warp || 0;
  const bCathedral = state.buildings?.cathedral || 0;

  // บัฟจากสิ่งก่อสร้างใช้สูตร Logarithmic Diminishing Returns + เพดานชัดเจน
  const solarRate = Math.min(0.35, Math.log2(bSolar + 1) * 0.08);
  const drillHp = Math.min(220, Math.floor(Math.log2(bDrill + 1) * 48));
  const radioGreed = Math.min(0.60, Math.log2(bRadio + 1) * 0.12);
  const reactorDmg = Math.min(0.85, Math.log2(bReactor + 1) * 0.18);
  const warpCrit = Math.min(0.25, Math.log2(bWarp + 1) * 0.06);
  const cathedralDmg = Math.min(1.0, Math.log2(bCathedral + 1) * 0.22);
  const ascendedBonus = Math.min(0.8, Math.max(0, (state.pet?.lv || 1) - 15) * 0.03);

  let techDmg = 0;
  let techRate = 0;
  let techGreed = 0;
  let techRegen = 0;
  TECHS.forEach((t) => {
    if (state.techs?.[t.id]) {
      if (t.eff.shipDmg) techDmg += t.eff.shipDmg;
      if (t.eff.fireRate) techRate += t.eff.fireRate;
      if (t.eff.greed) techGreed += t.eff.greed;
      if (t.eff.hpRegen) techRegen += t.eff.hpRegen;
    }
  });

  const ocDmg = isOverclock ? 1.25 : 1.0;
  const ocRate = isOverclock ? 0.15 : 0;

  return {
    maxHp: 100 + (state.hangar?.hp || 0) * 28 + drillHp + dec.bonusHp,
    dmgMult:
      (1 + (state.hangar?.dmg || 0) * 0.16 + reactorDmg + cathedralDmg + mood.shipDmg + dec.shipDmg + techDmg + ascendedBonus) *
      getCombatShardMult(state.shards) *
      ocDmg,
    fireRateMult: 1 + solarRate + dec.fireRate + techRate + ocRate,
    speed: 195 * (1 + (state.hangar?.spd || 0) * 0.07),
    magnet: 85 * (1 + (state.hangar?.mag || 0) * 0.30 + 0.40),
    greedMult: 1 + (state.hangar?.greed || 0) * 0.25 + radioGreed + dec.greed + techGreed,
    critChance: Math.min(0.75, 0.05 + (state.hangar?.crit || 0) * 0.05 + warpCrit + mood.crit + dec.crit),
    hpRegen: dec.hpRegen + (state.hangar?.regen || 0) * 1.5 + techRegen,
    startComet: bRadio >= 1 ? 1 : 0,
    startLightning: state.techs?.t_lightning ? 1 : 0,
    startCryo: state.techs?.t_cryo ? 1 : 0,
    stage
  };
};

export const getRaidCost = (raidsCleared = 0) => Math.floor(12000 * Math.pow(2.3, raidsCleared));

export const applyPetXp = (state, baseAmount) => {
  const dec = getDecorBuffs(state.pet?.placedDecor);
  const warpBonus = (state.buildings?.warp || 0) * 0.12;
  let techPetXp = 0;
  TECHS.forEach((t) => { if (state.techs?.[t.id] && t.eff.petXpMult) techPetXp += t.eff.petXpMult; });

  const actualGain = baseAmount * (1 + dec.petXp + techPetXp + warpBonus) * getShardMult(state.shards);
  const oldStage = getPetStage(state.pet.lv).num;
  let lv = state.pet.lv;
  let xp = state.pet.xp + actualGain;
  let leveledUp = false;
  while (xp >= petXpNeed(lv)) {
    xp -= petXpNeed(lv);
    lv += 1;
    leveledUp = true;
  }
  const newStage = getPetStage(lv);
  return {
    nextPet: { ...state.pet, lv, xp },
    actualGain,
    leveledUp,
    evolvedTo: newStage.num > oldStage ? newStage : null
  };
};

// ==================== STORAGE HELPERS ====================
export const getSaveKey = (uid) => `${SAVE_PREFIX}${uid || 'guest'}`;

export const loadSanctuarySave = (uid) => {
  const base = createDefaultState();
  try {
    const raw = localStorage.getItem(getSaveKey(uid));
    if (!raw) return { state: base, offline: null };
    const parsed = JSON.parse(raw);
    const merged = {
      ...base,
      ...parsed,
      buildings: { ...(parsed.buildings || {}) },
      techs: { ...(parsed.techs || {}) },
      hangar: { ...(parsed.hangar || {}) },
      pet: { ...base.pet, ...(parsed.pet || {}) }, // <-- เพิ่มลูกน้ำตรงนี้
      tutorial: {
        ...base.tutorial,
        ...(parsed.tutorial || {}),
        claimedMissions: { ...(parsed.tutorial?.claimedMissions || {}) }
      },
      dailyCheckIn: {
        ...base.dailyCheckIn,
        ...(parsed.dailyCheckIn || {})
      }
    };

    const elapsedSec = Math.min(43200, Math.floor((Date.now() - (merged.lastTick || Date.now())) / 1000));
    let offline = null;
    if (elapsedSec >= 15) {
      // คลัง Offline แบบขั้นบันได: 0–2 ชม. = 50% | 2–6 ชม. = 15% | 6–12 ชม. = 3%
      const tier1 = Math.min(elapsedSec, 7200);
      const tier2 = Math.max(0, Math.min(elapsedSec, 21600) - 7200);
      const tier3 = Math.max(0, elapsedSec - 21600);
      const effectiveSec = tier1 * 0.5 + tier2 * 0.15 + tier3 * 0.03;

      const dustGain = getTotalDps(merged, 0) * effectiveSec;
      const carrotGain = (getCarrotPerMin(merged) / 60) * effectiveSec;
      if (dustGain >= 1 || carrotGain >= 1) {
        merged.dust += dustGain;
        merged.lifetimeDust += dustGain;
        merged.carrots += carrotGain;
        offline = { elapsedSec, dustGain, carrotGain, capped: elapsedSec > 7200 };
      }
      const mins = elapsedSec / 60;
      if (merged.pet.sleeping) {
        merged.pet.energy = Math.min(100, merged.pet.energy + mins * 10);
      } else {
        merged.pet.hunger = Math.max(15, merged.pet.hunger - mins * 0.8);
        merged.pet.mood = Math.max(20, merged.pet.mood - mins * 0.6);
      }
    }
    merged.lastTick = Date.now();
    return { state: merged, offline };
  } catch {
    return { state: base, offline: null };
  }
};

export const saveSanctuarySave = (state, uid) => {
  try {
    localStorage.setItem(getSaveKey(uid), JSON.stringify({ ...state, lastTick: Date.now() }));
  } catch {}
};