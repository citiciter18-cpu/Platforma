/* Майнкрафт 3D — Complete Catalog of Blocks, Tools, Swords, Weapons, Armor, Food, Items, Biomes, Mobs & Crafting Recipes */
window.MinecraftData = (function () {
  /* ==================== BLOCK DEFINITIONS (ID 0 = AIR) ==================== */
  const BLOCKS = {
    0:  { id: 0,  key: 'air',         name: 'Воздух',            solid: false, transparent: true,  hardness: 0 },
    1:  { id: 1,  key: 'grass',       name: 'Блок травы',        solid: true,  hardness: 0.65, tool: 'shovel',  drop: 'dirt',          top: '#4E9F3D', side: '#7A5434', sideTop: '#4E9F3D', bot: '#7A5434' },
    2:  { id: 2,  key: 'dirt',        name: 'Земля',             solid: true,  hardness: 0.55, tool: 'shovel',  drop: 'dirt',          top: '#865A38', side: '#7A5132', bot: '#6A4428' },
    3:  { id: 3,  key: 'stone',       name: 'Камень',            solid: true,  hardness: 1.6,  tool: 'pickaxe', drop: 'cobblestone',   top: '#888D96', side: '#7D828B', bot: '#6F747D' },
    4:  { id: 4,  key: 'cobblestone', name: 'Булыжник',          solid: true,  hardness: 1.8,  tool: 'pickaxe', drop: 'cobblestone',   top: '#757B84', side: '#6B717A', bot: '#5E646D', pattern: 'cobble' },
    5:  { id: 5,  key: 'bedrock',     name: 'Бедрок',            solid: true,  hardness: 9999, tool: 'none',    drop: null,            top: '#32353C', side: '#292C33', bot: '#1F2227', pattern: 'cobble' },
    6:  { id: 6,  key: 'sand',        name: 'Песок',             solid: true,  hardness: 0.55, tool: 'shovel',  drop: 'sand',          top: '#E6D690', side: '#DCD086', bot: '#CFC078' },
    7:  { id: 7,  key: 'sandstone',   name: 'Песчаник',          solid: true,  hardness: 1.2,  tool: 'pickaxe', drop: 'sandstone',     top: '#DFCE8C', side: '#D2BD74', bot: '#C3AC64', pattern: 'brick' },
    8:  { id: 8,  key: 'water',       name: 'Вода',              solid: false, transparent: true, liquid: true, hardness: 9999, top: '#2B8CE8', side: '#2379CC', bot: '#1C65AD' },
    9:  { id: 9,  key: 'lava',        name: 'Лава',              solid: false, transparent: false, liquid: true, emissive: 0.92, hardness: 9999, top: '#FF5E14', side: '#F04908', bot: '#D93B00' },
    10: { id: 10, key: 'oak_log',     name: 'Дубовое бревно',    solid: true,  hardness: 1.4,  tool: 'axe',     drop: 'oak_log',       top: '#B8925A', side: '#6D4C2D', bot: '#B8925A', pattern: 'log' },
    11: { id: 11, key: 'birch_log',   name: 'Берёзовое бревно',  solid: true,  hardness: 1.4,  tool: 'axe',     drop: 'birch_log',     top: '#D8C39A', side: '#E8E4DA', bot: '#D8C39A', pattern: 'birch' },
    12: { id: 12, key: 'spruce_log',  name: 'Еловое бревно',     solid: true,  hardness: 1.4,  tool: 'axe',     drop: 'spruce_log',    top: '#8A633C', side: '#4A311B', bot: '#8A633C', pattern: 'log' },
    13: { id: 13, key: 'oak_leaves',  name: 'Листва дуба',       solid: true,  transparent: true, hardness: 0.35, tool: 'shears', drop: 'oak_leaves', top: '#3B8A2E', side: '#337A27', bot: '#29651F', pattern: 'leaves' },
    14: { id: 14, key: 'spruce_leaves',name:'Хвоя ели',          solid: true,  transparent: true, hardness: 0.35, tool: 'shears', drop: 'spruce_leaves', top: '#2B6244', side: '#235339', bot: '#1C442E', pattern: 'leaves' },
    15: { id: 15, key: 'oak_planks',  name: 'Дубовые доски',     solid: true,  hardness: 1.2,  tool: 'axe',     drop: 'oak_planks',    top: '#BD945A', side: '#B38950', bot: '#A37B44', pattern: 'planks' },
    16: { id: 16, key: 'spruce_planks',name:'Еловые доски',      solid: true,  hardness: 1.2,  tool: 'axe',     drop: 'spruce_planks', top: '#7C5835', side: '#72502F', bot: '#654528', pattern: 'planks' },
    17: { id: 17, key: 'glass',       name: 'Стекло',            solid: true,  transparent: true, hardness: 0.45, tool: 'pickaxe', drop: 'glass', top: '#BFEAF9', side: '#A8E2F7', bot: '#BFEAF9', pattern: 'glass' },
    18: { id: 18, key: 'bricks',      name: 'Кирпичи',           solid: true,  hardness: 1.9,  tool: 'pickaxe', drop: 'bricks',        top: '#A95240', side: '#9C4837', bot: '#8D3F2F', pattern: 'brick' },
    19: { id: 19, key: 'stone_bricks',name: 'Каменный кирпич',   solid: true,  hardness: 1.9,  tool: 'pickaxe', drop: 'stone_bricks',  top: '#7E848E', side: '#757B85', bot: '#6A707A', pattern: 'brick' },
    20: { id: 20, key: 'coal_ore',    name: 'Угольная руда',     solid: true,  hardness: 2.1,  tool: 'pickaxe', drop: 'coal',          top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#1F242B' },
    21: { id: 21, key: 'iron_ore',    name: 'Железная руда',     solid: true,  hardness: 2.5,  tool: 'pickaxe', minTier: 1, drop: 'raw_iron', top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#E0B493' },
    22: { id: 22, key: 'gold_ore',    name: 'Золотая руда',      solid: true,  hardness: 2.8,  tool: 'pickaxe', minTier: 2, drop: 'raw_gold', top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#FACC15' },
    23: { id: 23, key: 'diamond_ore', name: 'Алмазная руда',     solid: true,  hardness: 3.4,  tool: 'pickaxe', minTier: 2, drop: 'diamond',  top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#22E6F2' },
    24: { id: 24, key: 'emerald_ore', name: 'Изумрудная руда',   solid: true,  hardness: 3.4,  tool: 'pickaxe', minTier: 2, drop: 'emerald',  top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#10E86B' },
    25: { id: 25, key: 'redstone_ore',name: 'Красная руда',      solid: true,  hardness: 2.9,  tool: 'pickaxe', minTier: 2, drop: 'redstone', top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#EF233C' },
    26: { id: 26, key: 'lapis_ore',   name: 'Лазуритовая руда',  solid: true,  hardness: 2.6,  tool: 'pickaxe', minTier: 1, drop: 'lapis',    top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#2563EB' },
    27: { id: 27, key: 'ancient_debris', name: 'Древние обломки',solid: true,  hardness: 4.8,  tool: 'pickaxe', minTier: 4, drop: 'netherite_scrap', top: '#5D443B', side: '#4F3830', bot: '#443028', oreColor: '#9C6B53' },
    28: { id: 28, key: 'obsidian',    name: 'Обсидиан',          solid: true,  hardness: 6.0,  tool: 'pickaxe', minTier: 4, drop: 'obsidian', top: '#1E152B', side: '#171022', bot: '#120C1C', oreColor: '#4C287A' },
    29: { id: 29, key: 'glowstone',   name: 'Светокамень',       solid: true,  hardness: 0.7,  tool: 'pickaxe', drop: 'glowstone',     emissive: 0.85, top: '#FCD34D', side: '#F59E0B', bot: '#D97706', pattern: 'cobble' },
    30: { id: 30, key: 'crafting_table', name: 'Верстак',        solid: true,  hardness: 1.3,  tool: 'axe',     drop: 'crafting_table', interact: 'craft', top: '#C79253', side: '#9E6837', bot: '#8A5A2F', pattern: 'crafting' },
    31: { id: 31, key: 'furnace',     name: 'Печь',              solid: true,  hardness: 1.9,  tool: 'pickaxe', drop: 'furnace',       interact: 'smelt', top: '#7E848E', side: '#6C727B', bot: '#60666F', pattern: 'furnace' },
    32: { id: 32, key: 'chest',       name: 'Сундук',            solid: true,  hardness: 1.3,  tool: 'axe',     drop: 'chest',         interact: 'chest', top: '#BA7E34', side: '#A66D28', bot: '#8C5B1F', pattern: 'chest' },
    33: { id: 33, key: 'tnt',         name: 'Динамит (TNT)',     solid: true,  hardness: 0.4,  tool: 'none',    drop: 'tnt',           interact: 'tnt', top: '#C83B32', side: '#DC2626', bot: '#B91C1C', pattern: 'tnt' },
    34: { id: 34, key: 'torch',       name: 'Факел',             solid: false, transparent: true, emissive: 0.95, hardness: 0.15, tool: 'none', drop: 'torch', top: '#FDE047', side: '#8A5A2F', bot: '#6B4423', isTorch: true },
    35: { id: 35, key: 'snow',        name: 'Снег',              solid: true,  hardness: 0.4,  tool: 'shovel',  drop: 'snow',          top: '#F1F5F9', side: '#E2E8F0', bot: '#CBD5E1' },
    36: { id: 36, key: 'ice',         name: 'Лёд',               solid: true,  transparent: true, hardness: 0.6, tool: 'pickaxe', drop: 'ice', top: '#93C5FD', side: '#7BB6FB', bot: '#60A5FA' },
    37: { id: 37, key: 'cactus',      name: 'Кактус',            solid: true,  hardness: 0.5,  tool: 'axe',     drop: 'cactus',        top: '#3D8C37', side: '#2F7A2B', bot: '#266622', pattern: 'log' },
    38: { id: 38, key: 'pumpkin',     name: 'Тыква',             solid: true,  hardness: 0.9,  tool: 'axe',     drop: 'pumpkin',       top: '#D97706', side: '#EA580C', bot: '#C2410C', pattern: 'log' },
    39: { id: 39, key: 'melon_block', name: 'Арбуз',             solid: true,  hardness: 0.9,  tool: 'axe',     drop: 'melon_slice',   dropCount: 3, top: '#65A30D', side: '#4D7C0F', bot: '#3F6212', pattern: 'log' },
    40: { id: 40, key: 'iron_block',  name: 'Железный блок',     solid: true,  hardness: 3.0,  tool: 'pickaxe', drop: 'iron_block',    top: '#E2E8F0', side: '#CBD5E1', bot: '#B8C4D4' },
    41: { id: 41, key: 'gold_block',  name: 'Золотой блок',      solid: true,  hardness: 3.0,  tool: 'pickaxe', drop: 'gold_block',    top: '#FDE047', side: '#FACC15', bot: '#EAB308' },
    42: { id: 42, key: 'diamond_block',name:'Алмазный блок',     solid: true,  hardness: 3.8,  tool: 'pickaxe', drop: 'diamond_block', top: '#67E8F9', side: '#22D3EE', bot: '#06B6D4', emissive: 0.16 },
    43: { id: 43, key: 'emerald_block',name:'Изумрудный блок',   solid: true,  hardness: 3.8,  tool: 'pickaxe', drop: 'emerald_block', top: '#34D399', side: '#10B981', bot: '#059669', emissive: 0.14 },
    44: { id: 44, key: 'netherite_block',name:'Незеритовый блок',solid: true,  hardness: 5.5,  tool: 'pickaxe', drop: 'netherite_block', top: '#443B42', side: '#3A3238', bot: '#2E272D', oreColor: '#A855F7' },
    45: { id: 45, key: 'wool_white',  name: 'Белая шерсть',      solid: true,  hardness: 0.65, tool: 'shears',  drop: 'wool_white',    top: '#F8FAFC', side: '#F1F5F9', bot: '#E2E8F0' },
    46: { id: 46, key: 'wool_red',    name: 'Красная шерсть',    solid: true,  hardness: 0.65, tool: 'shears',  drop: 'wool_red',      top: '#EF4444', side: '#DC2626', bot: '#B91C1C' },
    47: { id: 47, key: 'wool_blue',   name: 'Синяя шерсть',      solid: true,  hardness: 0.65, tool: 'shears',  drop: 'wool_blue',     top: '#3B82F6', side: '#2563EB', bot: '#1D4ED8' },
    48: { id: 48, key: 'wool_gold',   name: 'Жёлтая шерсть',     solid: true,  hardness: 0.65, tool: 'shears',  drop: 'wool_gold',     top: '#FACC15', side: '#EAB308', bot: '#CA8A04' },
    49: { id: 49, key: 'terracotta',  name: 'Терракота',         solid: true,  hardness: 1.5,  tool: 'pickaxe', drop: 'terracotta',    top: '#C26D4A', side: '#B35F3E', bot: '#9E5033' },
    50: { id: 50, key: 'quartz_block',name: 'Кварцевый блок',    solid: true,  hardness: 1.6,  tool: 'pickaxe', drop: 'quartz_block',  top: '#F5F2EB', side: '#EAE5DA', bot: '#DDD6C7' },
    51: { id: 51, key: 'bookshelf',   name: 'Книжная полка',     solid: true,  hardness: 1.2,  tool: 'axe',     drop: 'bookshelf',     top: '#BD945A', side: '#7A5132', bot: '#BD945A', pattern: 'bookshelf' },
    52: { id: 52, key: 'farmland',    name: 'Пашня',             solid: true,  hardness: 0.6,  tool: 'shovel',  drop: 'dirt',          top: '#5C3A21', side: '#7A5132', bot: '#6A4428' },
    53: { id: 53, key: 'deepslate',   name: 'Глубинный сланец',  solid: true,  hardness: 2.3,  tool: 'pickaxe', drop: 'deepslate',     top: '#4B505B', side: '#434852', bot: '#393E47', pattern: 'cobble' },
    54: { id: 54, key: 'jungle_leaves',name:'Листва джунглей',   solid: true,  transparent: true, hardness: 0.35, tool: 'shears', drop: 'jungle_leaves', top: '#2E9E35', side: '#24892B', bot: '#1D7323', pattern: 'leaves' },
    55: { id: 55, key: 'bed_block',   name: 'Кровать',           solid: true,  hardness: 0.5,  tool: 'none',    drop: 'bed_block',     interact: 'bed', top: '#DC2626', side: '#BD945A', bot: '#8A5A2F', pattern: 'bed' }
  };

  const BLOCK_ID_BY_KEY = {};
  Object.values(BLOCKS).forEach(b => { BLOCK_ID_BY_KEY[b.key] = b.id; });

  /* ==================== MATERIAL TIERS FOR ALL TOOLS, SWORDS & ARMOR ==================== */
  const TIERS = [
    { id: 'wood',      name: 'Деревян.',  adjM: 'Деревянный',  adjF: 'Деревянная',  level: 1, speed: 2.4,  swordDmg: 5,  axeDmg: 6,  pickDmg: 2.5, durability: 60,   color: '#B58952', edge: '#8C6233', glow: false, mat: 'oak_planks' },
    { id: 'stone',     name: 'Каменн.',   adjM: 'Каменный',    adjF: 'Каменная',    level: 2, speed: 4.2,  swordDmg: 6,  axeDmg: 8,  pickDmg: 3.5, durability: 132,  color: '#94A3B8', edge: '#64748B', glow: false, mat: 'cobblestone' },
    { id: 'iron',      name: 'Железн.',   adjM: 'Железный',    adjF: 'Железная',    level: 3, speed: 6.4,  swordDmg: 8,  axeDmg: 9,  pickDmg: 4.5, durability: 250,  color: '#E2E8F0', edge: '#94A3B8', glow: false, mat: 'iron_ingot' },
    { id: 0 ? '' : 'gold', name: 'Золот.', adjM: 'Золотой',    adjF: 'Золотая',     level: 3, speed: 10.5, swordDmg: 7,  axeDmg: 8,  pickDmg: 3.5, durability: 85,   color: '#FACC15', edge: '#CA8A04', glow: true,  mat: 'gold_ingot' },
    { id: 'diamond',   name: 'Алмазн.',   adjM: 'Алмазный',    adjF: 'Алмазная',    level: 4, speed: 9.2,  swordDmg: 11, axeDmg: 10, pickDmg: 5.5, durability: 1561, color: '#22E6F2', edge: '#0891B2', glow: true,  mat: 'diamond' },
    { id: 'netherite', name: 'Незерит.',  adjM: 'Незеритовый', adjF: 'Незеритовая', level: 5, speed: 12.2, swordDmg: 14, axeDmg: 12, pickDmg: 6.5, durability: 2031, color: '#584B53', edge: '#A855F7', glow: true,  mat: 'netherite_ingot' }
  ];

  const ARMOR_TIERS = [
    { id: 'leather',   adjM: 'Кожаный',     adjF: 'Кожаная',     adjP: 'Кожаные',     def: [1, 3, 2, 1], color: '#A16236', edge: '#713F12', mat: 'leather' },
    { id: 'iron',      adjM: 'Железный',    adjF: 'Железная',    adjP: 'Железные',    def: [2, 6, 5, 2], color: '#E2E8F0', edge: '#94A3B8', mat: 'iron_ingot' },
    { id: 'gold',      adjM: 'Золотой',     adjF: 'Золотая',     adjP: 'Золотые',     def: [2, 5, 3, 1], color: '#FACC15', edge: '#CA8A04', mat: 'gold_ingot' },
    { id: 'diamond',   adjM: 'Алмазный',    adjF: 'Алмазная',    adjP: 'Алмазные',    def: [3, 8, 6, 3], color: '#22E6F2', edge: '#0E7490', mat: 'diamond' },
    { id: 'netherite', adjM: 'Незеритовый', adjF: 'Незеритовая', adjP: 'Незеритовые', def: [4, 9, 7, 4], color: '#584B53', edge: '#C084FC', mat: 'netherite_ingot' }
  ];

  /* ==================== ITEMS REGISTRY (120+ ITEMS) ==================== */
  const ITEMS = {};
  const ITEM_ORDER = [];

  function regItem(def) {
    ITEMS[def.id] = def;
    ITEM_ORDER.push(def.id);
    return def;
  }

  // 1. ALL SWORDS (6)
  TIERS.forEach(t => {
    regItem({
      id: `${t.id}_sword`, name: `${t.adjM} меч`, cat: 'weapons',
      kind: 'sword', tier: t.id, tierLevel: t.level, damage: t.swordDmg, speed: 1.6,
      stack: 1, color: t.color, edge: t.edge, glow: t.glow
    });
  });

  // 2. SPECIAL WEAPONS & RANGED (Bow, Crossbow, Trident, Shield, Arrow)
  regItem({ id: 'bow',        name: 'Лук',           cat: 'weapons', kind: 'bow',      damage: 9,  stack: 1,  color: '#A1622C', edge: '#E2E8F0' });
  regItem({ id: 'crossbow',   name: 'Арбалет',       cat: 'weapons', kind: 'crossbow', damage: 12, stack: 1,  color: '#78350F', edge: '#94A3B8' });
  regItem({ id: 'trident',    name: 'Трезубец',      cat: 'weapons', kind: 'trident',  damage: 13, stack: 1,  color: '#2DD4BF', edge: '#0F766E', glow: true });
  regItem({ id: 'shield',     name: 'Щит',           cat: 'weapons', kind: 'shield',   damage: 2,  stack: 1,  color: '#B58952', edge: '#CBD5E1' });
  regItem({ id: 'arrow',      name: 'Стрела',        cat: 'weapons', kind: 'ammo',     damage: 2,  stack: 64, color: '#D6B88D', edge: '#E2E8F0' });

  // 3. ALL TOOLS ACROSS ALL 6 TIERS (Pickaxes, Axes, Shovels, Hoes = 24 tools!)
  TIERS.forEach(t => {
    regItem({
      id: `${t.id}_pickaxe`, name: `${t.adjF} кирка`, cat: 'tools',
      kind: 'pickaxe', toolType: 'pickaxe', tier: t.id, tierLevel: t.level,
      mineSpeed: t.speed, damage: t.pickDmg, stack: 1, color: t.color, edge: t.edge, glow: t.glow
    });
    regItem({
      id: `${t.id}_axe`, name: `${t.adjM} топор`, cat: 'tools',
      kind: 'axe', toolType: 'axe', tier: t.id, tierLevel: t.level,
      mineSpeed: t.speed, damage: t.axeDmg, stack: 1, color: t.color, edge: t.edge, glow: t.glow
    });
    regItem({
      id: `${t.id}_shovel`, name: `${t.adjF} лопата`, cat: 'tools',
      kind: 'shovel', toolType: 'shovel', tier: t.id, tierLevel: t.level,
      mineSpeed: t.speed, damage: 2.5, stack: 1, color: t.color, edge: t.edge, glow: t.glow
    });
    regItem({
      id: `${t.id}_hoe`, name: `${t.adjF} мотыга`, cat: 'tools',
      kind: 'hoe', toolType: 'hoe', tier: t.id, tierLevel: t.level,
      mineSpeed: t.speed * 0.7, damage: 2.0, stack: 1, color: t.color, edge: t.edge, glow: t.glow
    });
  });

  // 4. UTILITY TOOLS & SPECIAL ITEMS
  regItem({ id: 'flint_and_steel', name: 'Огниво',          cat: 'tools', kind: 'flint',   stack: 1,  color: '#CBD5E1', edge: '#F97316' });
  regItem({ id: 'shears',          name: 'Ножницы',         cat: 'tools', kind: 'shears',  toolType: 'shears', mineSpeed: 8.0, stack: 1, color: '#E2E8F0', edge: '#64748B' });
  regItem({ id: 'fishing_rod',     name: 'Удочка',          cat: 'tools', kind: 'rod',     stack: 1,  color: '#A1622C', edge: '#38BDF8' });
  regItem({ id: 'bucket_empty',    name: 'Ведро',           cat: 'tools', kind: 'bucket',  stack: 16, color: '#CBD5E1', edge: '#64748B' });
  regItem({ id: 'bucket_water',    name: 'Ведро воды',      cat: 'tools', kind: 'bucket_water', stack: 1, color: '#38BDF8', edge: '#CBD5E1' });
  regItem({ id: 'bucket_lava',     name: 'Ведро лавы',      cat: 'tools', kind: 'bucket_lava',  stack: 1, color: '#F97316', edge: '#CBD5E1' });
  regItem({ id: 'compass',         name: 'Компас (Спавн)',  cat: 'tools', kind: 'compass', stack: 1,  color: '#CBD5E1', edge: '#EF4444' });
  regItem({ id: 'ender_pearl',     name: 'Жемчуг Края',     cat: 'tools', kind: 'pearl',   stack: 16, color: '#14B8A6', edge: '#042F2E', glow: true });
  regItem({ id: 'totem',           name: 'Тотем бессмертия',cat: 'tools', kind: 'totem',   stack: 1,  color: '#FACC15', edge: '#10B981', glow: true });

  // 5. FULL ARMOR SETS (20 pieces across 5 tiers!)
  ARMOR_TIERS.forEach(a => {
    regItem({ id: `${a.id}_helmet`,     name: `${a.adjM} шлем`,     cat: 'armor', kind: 'armor', armorSlot: 'helmet',     defense: a.def[0], stack: 1, color: a.color, edge: a.edge });
    regItem({ id: `${a.id}_chestplate`, name: `${a.adjM} нагрудник`,cat: 'armor', kind: 'armor', armorSlot: 'chestplate', defense: a.def[1], stack: 1, color: a.color, edge: a.edge });
    regItem({ id: `${a.id}_leggings`,   name: `${a.adjP} поножи`,   cat: 'armor', kind: 'armor', armorSlot: 'leggings',   defense: a.def[2], stack: 1, color: a.color, edge: a.edge });
    regItem({ id: `${a.id}_boots`,      name: `${a.adjP} ботинки`,  cat: 'armor', kind: 'armor', armorSlot: 'boots',      defense: a.def[3], stack: 1, color: a.color, edge: a.edge });
  });

  // 6. FOOD & POTIONS
  regItem({ id: 'apple',          name: 'Яблоко',             cat: 'food', kind: 'food',   heal: 4,  hunger: 4,  stack: 64, color: '#EF4444', edge: '#4ADE80' });
  regItem({ id: 'golden_apple',   name: 'Золотое яблоко',     cat: 'food', kind: 'food',   heal: 12, hunger: 8,  buff: 'regen', stack: 64, color: '#FACC15', edge: '#FEF08A', glow: true });
  regItem({ id: 'bread',          name: 'Хлеб',               cat: 'food', kind: 'food',   heal: 5,  hunger: 6,  stack: 64, color: '#D97706', edge: '#FDE68A' });
  regItem({ id: 'cooked_beef',    name: 'Жареная говядина',   cat: 'food', kind: 'food',   heal: 8,  hunger: 8,  stack: 64, color: '#9A3412', edge: '#EA580C' });
  regItem({ id: 'cooked_pork',    name: 'Жареная свинина',    cat: 'food', kind: 'food',   heal: 8,  hunger: 8,  stack: 64, color: '#B45309', edge: '#FDBA74' });
  regItem({ id: 'raw_meat',       name: 'Сырое мясо',         cat: 'food', kind: 'food',   heal: 3,  hunger: 3,  stack: 64, color: '#F87171', edge: '#FCA5A5' });
  regItem({ id: 'melon_slice',    name: 'Ломтик арбуза',      cat: 'food', kind: 'food',   heal: 3,  hunger: 3,  stack: 64, color: '#F43F5E', edge: '#4ADE80' });
  regItem({ id: 'potion_heal',    name: 'Зелье лечения',      cat: 'food', kind: 'potion', heal: 14, hunger: 0,  stack: 16, color: '#F43F5E', edge: '#FDA4AF', glow: true });
  regItem({ id: 'potion_speed',   name: 'Зелье скорости',     cat: 'food', kind: 'potion', heal: 0,  buff: 'speed', stack: 16, color: '#38BDF8', edge: '#BAE6FD', glow: true });
  regItem({ id: 'potion_strength',name: 'Зелье силы',         cat: 'food', kind: 'potion', heal: 0,  buff: 'strength', stack: 16, color: '#A855F7', edge: '#E9D5FF', glow: true });

  // 7. MATERIALS & LOOT
  regItem({ id: 'stick',          name: 'Палка',              cat: 'materials', kind: 'material', stack: 64, color: '#9A6B3A', edge: '#6B4423' });
  regItem({ id: 'coal',           name: 'Уголь',              cat: 'materials', kind: 'material', stack: 64, color: '#27272A', edge: '#52525B' });
  regItem({ id: 'raw_iron',       name: 'Сырое железо',       cat: 'materials', kind: 'material', stack: 64, color: '#D6A787', edge: '#9A7057' });
  regItem({ id: 'raw_gold',       name: 'Сырое золото',       cat: 'materials', kind: 'material', stack: 64, color: '#F59E0B', edge: '#FDE047' });
  regItem({ id: 'iron_ingot',     name: 'Железный слиток',    cat: 'materials', kind: 'material', stack: 64, color: '#E2E8F0', edge: '#94A3B8' });
  regItem({ id: 'gold_ingot',     name: 'Золотой слиток',     cat: 'materials', kind: 'material', stack: 64, color: '#FACC15', edge: '#CA8A04' });
  regItem({ id: 'diamond',        name: 'Алмаз',              cat: 'materials', kind: 'material', stack: 64, color: '#22E6F2', edge: '#06B6D4', glow: true });
  regItem({ id: 'emerald',        name: 'Изумруд',            cat: 'materials', kind: 'material', stack: 64, color: '#10E86B', edge: '#059669', glow: true });
  regItem({ id: 'redstone',       name: 'Красная пыль',       cat: 'materials', kind: 'material', stack: 64, color: '#EF4444', edge: '#991B1B' });
  regItem({ id: 'lapis',          name: 'Лазурит',            cat: 'materials', kind: 'material', stack: 64, color: '#2563EB', edge: '#1E40AF' });
  regItem({ id: 'netherite_scrap',name: 'Незеритовый лом',    cat: 'materials', kind: 'material', stack: 64, color: '#6E4C41', edge: '#443028' });
  regItem({ id: 'netherite_ingot',name: 'Незеритовый слиток', cat: 'materials', kind: 'material', stack: 64, color: '#4B4047', edge: '#A855F7', glow: true });
  regItem({ id: 'leather',        name: 'Кожа',               cat: 'materials', kind: 'material', stack: 64, color: '#B46936', edge: '#7C3E18' });
  regItem({ id: 'string',         name: 'Нить',               cat: 'materials', kind: 'material', stack: 64, color: '#F1F5F9', edge: '#CBD5E1' });
  regItem({ id: 'bone',           name: 'Кость',              cat: 'materials', kind: 'material', stack: 64, color: '#F8FAFC', edge: '#CBD5E1' });
  regItem({ id: 'gunpowder',      name: 'Порох',              cat: 'materials', kind: 'material', stack: 64, color: '#64748B', edge: '#334155' });
  regItem({ id: 'feather',        name: 'Перо',               cat: 'materials', kind: 'material', stack: 64, color: '#FFFFFF', edge: '#94A3B8' });
  regItem({ id: 'flint',          name: 'Кремень',            cat: 'materials', kind: 'material', stack: 64, color: '#334155', edge: '#1E293B' });

  // 8. ALL PLACEABLE BLOCK ITEMS
  Object.values(BLOCKS).forEach(b => {
    if (b.id === 0 || b.id === 5 || b.id === 8 || b.id === 9) return;
    regItem({
      id: b.key, name: b.name, cat: 'blocks', kind: 'block',
      blockId: b.id, stack: 64, color: b.top, edge: b.side, oreColor: b.oreColor || null
    });
  });

  /* ==================== CRAFTING & SMELTING RECIPES ==================== */
  const RECIPES = [
    // Basics
    { id: 'r_planks_oak',   out: 'oak_planks',     qty: 4, ing: { oak_log: 1 },        cat: 'basics' },
    { id: 'r_planks_birch', out: 'oak_planks',     qty: 4, ing: { birch_log: 1 },      cat: 'basics' },
    { id: 'r_planks_spruce',out: 'spruce_planks',  qty: 4, ing: { spruce_log: 1 },     cat: 'basics' },
    { id: 'r_sticks',       out: 'stick',          qty: 4, ing: { oak_planks: 2 },     cat: 'basics' },
    { id: 'r_table',        out: 'crafting_table', qty: 1, ing: { oak_planks: 4 },     cat: 'basics' },
    { id: 'r_furnace',      out: 'furnace',        qty: 1, ing: { cobblestone: 8 },    cat: 'basics' },
    { id: 'r_chest',        out: 'chest',          qty: 1, ing: { oak_planks: 8 },     cat: 'basics' },
    { id: 'r_torch',        out: 'torch',          qty: 4, ing: { coal: 1, stick: 1 }, cat: 'basics' },
    { id: 'r_bed',          out: 'bed_block',      qty: 1, ing: { wool_white: 3, oak_planks: 3 }, cat: 'basics' },
    { id: 'r_tnt',          out: 'tnt',            qty: 1, ing: { gunpowder: 4, sand: 4 }, cat: 'basics' },
    { id: 'r_stone_bricks', out: 'stone_bricks',   qty: 4, ing: { cobblestone: 4 },    cat: 'basics' },
    { id: 'r_bookshelf',    out: 'bookshelf',      qty: 1, ing: { oak_planks: 6, leather: 2 }, cat: 'basics' },
    // Smelting / Furnace
    { id: 's_iron',         out: 'iron_ingot',     qty: 1, ing: { raw_iron: 1, coal: 1 }, cat: 'smelt', furnace: true },
    { id: 's_gold',         out: 'gold_ingot',     qty: 1, ing: { raw_gold: 1, coal: 1 }, cat: 'smelt', furnace: true },
    { id: 's_netherite',    out: 'netherite_ingot',qty: 1, ing: { netherite_scrap: 2, gold_ingot: 2 }, cat: 'smelt', furnace: true },
    { id: 's_glass',        out: 'glass',          qty: 2, ing: { sand: 2, coal: 1 },  cat: 'smelt', furnace: true },
    { id: 's_stone',        out: 'stone',          qty: 2, ing: { cobblestone: 2, coal: 1 }, cat: 'smelt', furnace: true },
    { id: 's_beef',         out: 'cooked_beef',    qty: 2, ing: { raw_meat: 2, coal: 1 }, cat: 'smelt', furnace: true },
    { id: 's_gapple',       out: 'golden_apple',   qty: 1, ing: { apple: 1, gold_ingot: 4 }, cat: 'smelt' },
    // Special Weapons & Gear
    { id: 'r_bow',          out: 'bow',            qty: 1, ing: { stick: 3, string: 3 }, cat: 'weapons' },
    { id: 'r_crossbow',     out: 'crossbow',       qty: 1, ing: { stick: 3, string: 2, iron_ingot: 2 }, cat: 'weapons' },
    { id: 'r_arrows',       out: 'arrow',          qty: 8, ing: { stick: 2, feather: 1, cobblestone: 1 }, cat: 'weapons' },
    { id: 'r_trident',      out: 'trident',        qty: 1, ing: { diamond: 3, iron_ingot: 2, lapis: 2 }, cat: 'weapons' },
    { id: 'r_shield',       out: 'shield',         qty: 1, ing: { oak_planks: 6, iron_ingot: 1 }, cat: 'weapons' },
    { id: 'r_flint',        out: 'flint_and_steel',qty: 1, ing: { iron_ingot: 1, coal: 1 }, cat: 'tools' },
    { id: 'r_shears',       out: 'shears',         qty: 1, ing: { iron_ingot: 2 },     cat: 'tools' },
    { id: 'r_bucket',       out: 'bucket_empty',   qty: 1, ing: { iron_ingot: 3 },     cat: 'tools' },
    { id: 'r_compass',      out: 'compass',        qty: 1, ing: { iron_ingot: 4, redstone: 1 }, cat: 'tools' },
    { id: 'r_totem',        out: 'totem',          qty: 1, ing: { gold_ingot: 4, emerald: 2 }, cat: 'tools' },
    // Storage Blocks
    { id: 'r_iron_blk',     out: 'iron_block',     qty: 1, ing: { iron_ingot: 9 },     cat: 'blocks' },
    { id: 'r_gold_blk',     out: 'gold_block',     qty: 1, ing: { gold_ingot: 9 },     cat: 'blocks' },
    { id: 'r_dia_blk',      out: 'diamond_block',  qty: 1, ing: { diamond: 9 },        cat: 'blocks' },
    { id: 'r_eme_blk',      out: 'emerald_block',  qty: 1, ing: { emerald: 9 },        cat: 'blocks' },
    { id: 'r_neth_blk',     out: 'netherite_block',qty: 1, ing: { netherite_ingot: 9 },cat: 'blocks' }
  ];

  // Auto-generate ALL 6 tiers of Swords, Pickaxes, Axes, Shovels, Hoes!
  TIERS.forEach(t => {
    if (t.id === 'netherite') {
      RECIPES.push({ id: `r_${t.id}_sword`,   out: 'netherite_sword',   qty: 1, ing: { diamond_sword: 1, netherite_ingot: 1 },   cat: 'weapons' });
      RECIPES.push({ id: `r_${t.id}_pickaxe`, out: 'netherite_pickaxe', qty: 1, ing: { diamond_pickaxe: 1, netherite_ingot: 1 }, cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_axe`,     out: 'netherite_axe',     qty: 1, ing: { diamond_axe: 1, netherite_ingot: 1 },     cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_shovel`,  out: 'netherite_shovel',  qty: 1, ing: { diamond_shovel: 1, netherite_ingot: 1 },  cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_hoe`,     out: 'netherite_hoe',     qty: 1, ing: { diamond_hoe: 1, netherite_ingot: 1 },     cat: 'tools' });
    } else {
      RECIPES.push({ id: `r_${t.id}_sword`,   out: `${t.id}_sword`,   qty: 1, ing: { [t.mat]: 2, stick: 1 }, cat: 'weapons' });
      RECIPES.push({ id: `r_${t.id}_pickaxe`, out: `${t.id}_pickaxe`, qty: 1, ing: { [t.mat]: 3, stick: 2 }, cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_axe`,     out: `${t.id}_axe`,     qty: 1, ing: { [t.mat]: 3, stick: 2 }, cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_shovel`,  out: `${t.id}_shovel`,  qty: 1, ing: { [t.mat]: 1, stick: 2 }, cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_hoe`,     out: `${t.id}_hoe`,     qty: 1, ing: { [t.mat]: 2, stick: 2 }, cat: 'tools' });
    }
  });

  // Auto-generate ALL 5 tiers of Armor (Helmet, Chestplate, Leggings, Boots)
  ARMOR_TIERS.forEach(a => {
    if (a.id === 'netherite') {
      RECIPES.push({ id: `r_${a.id}_helm`,  out: 'netherite_helmet',     qty: 1, ing: { diamond_helmet: 1, netherite_ingot: 1 },     cat: 'armor' });
      RECIPES.push({ id: `r_${a.id}_chest`, out: 'netherite_chestplate', qty: 1, ing: { diamond_chestplate: 1, netherite_ingot: 1 }, cat: 'armor' });
      RECIPES.push({ id: `r_${a.id}_legs`,  out: 'netherite_leggings',   qty: 1, ing: { diamond_leggings: 1, netherite_ingot: 1 },   cat: 'armor' });
      RECIPES.push({ id: `r_${a.id}_boots`, out: 'netherite_boots',      qty: 1, ing: { diamond_boots: 1, netherite_ingot: 1 },      cat: 'armor' });
    } else {
      RECIPES.push({ id: `r_${a.id}_helm`,  out: `${a.id}_helmet`,     qty: 1, ing: { [a.mat]: 5 }, cat: 'armor' });
      RECIPES.push({ id: `r_${a.id}_chest`, out: `${a.id}_chestplate`, qty: 1, ing: { [a.mat]: 8 }, cat: 'armor' });
      RECIPES.push({ id: `r_${a.id}_legs`,  out: `${a.id}_leggings`,   qty: 1, ing: { [a.mat]: 7 }, cat: 'armor' });
      RECIPES.push({ id: `r_${a.id}_boots`, out: `${a.id}_boots`,      qty: 1, ing: { [a.mat]: 4 }, cat: 'armor' });
    }
  });

  /* ==================== BIOMES & MOBS ==================== */
  const BIOMES = {
    plains:   { id: 'plains',   name: 'Равнины',         grass: '#59B03C', accent: '#4ADE80' },
    forest:   { id: 'forest',   name: 'Дубовый лес',     grass: '#449334', accent: '#22C55E' },
    desert:   { id: 'desert',   name: 'Пустыня',         grass: '#E6D690', accent: '#FACC15' },
    taiga:    { id: 'taiga',    name: 'Снежные горы',    grass: '#D8E6EE', accent: '#7DD3FC' },
    jungle:   { id: 'jungle',   name: 'Джунгли',         grass: '#32A838', accent: '#10B981' },
    mesa:     { id: 'mesa',     name: 'Каньон Меса',     grass: '#C26D4A', accent: '#F97316' }
  };

  const MOB_TYPES = {
    pig:      { id: 'pig',      name: 'Свинья',   hostile: false, hp: 10, speed: 2.3, dmg: 0,  drop: 'raw_meat',    dropQty: 2, body: '#F4A6B8', head: '#F9B8C8', leg: '#E38BA0', h: 0.9, w: 0.7 },
    cow:      { id: 'cow',      name: 'Корова',   hostile: false, hp: 12, speed: 2.1, dmg: 0,  drop: 'leather',     dropQty: 2, drop2: 'raw_meat', body: '#5C4033', head: '#4E3529', leg: '#3F2A21', h: 1.3, w: 0.85 },
    sheep:    { id: 'sheep',    name: 'Овца',     hostile: false, hp: 10, speed: 2.2, dmg: 0,  drop: 'wool_white',  dropQty: 2, body: '#F1F5F9', head: '#E2C2A8', leg: '#CBD5E1', h: 1.15, w: 0.75 },
    zombie:   { id: 'zombie',   name: 'Зомби',    hostile: true,  hp: 22, speed: 2.9, dmg: 3,  drop: 'iron_ingot',  dropQty: 1, body: '#2563EB', head: '#4E8A42', leg: '#1E3A8A', h: 1.9, w: 0.65 },
    skeleton: { id: 'skeleton', name: 'Скелет',   hostile: true,  hp: 20, speed: 3.1, dmg: 3.5,drop: 'bone',        dropQty: 2, drop2: 'arrow', body: '#CBD5E1', head: '#E2E8F0', leg: '#94A3B8', h: 1.9, w: 0.6 },
    creeper:  { id: 'creeper',  name: 'Крипер',   hostile: true,  hp: 20, speed: 3.0, dmg: 9,  drop: 'gunpowder',   dropQty: 2, body: '#36A83A', head: '#2B8E2E', leg: '#1F6E22', h: 1.75, w: 0.62, explodes: true },
    enderman: { id: 'enderman', name: 'Эндермен', hostile: true,  hp: 36, speed: 4.0, dmg: 5.5,drop: 'ender_pearl', dropQty: 1, body: '#18181B', head: '#27272A', leg: '#09090B', h: 2.65, w: 0.6, eye: '#D946EF' }
  };

  /* ==================== PIXEL-ART SVG ICON GENERATOR FOR ALL 120+ ITEMS ==================== */
  const _svgCache = Object.create(null);

  function getItemSvg(itemId) {
    if (!itemId) return '';
    if (_svgCache[itemId]) return _svgCache[itemId];
    const it = ITEMS[itemId];
    if (!it) return '';
    const c = it.color || '#CBD5E1';
    const e = it.edge || '#64748B';
    const gl = it.glow ? `<circle cx="16" cy="16" r="13" fill="${c}" opacity="0.22"/>` : '';
    let svg = '';

    if (it.kind === 'block') {
      const blk = BLOCKS[it.blockId] || {};
      const top = blk.top || c;
      const left = blk.side || e;
      const right = blk.bot || e;
      if (blk.isTorch) {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <rect x="13.5" y="12" width="5" height="17" rx="1" fill="#8A5A2F" stroke="#4A2E14" stroke-width="1.2"/>
          <rect x="12.5" y="6" width="7" height="7" rx="1.5" fill="#F97316"/>
          <rect x="14" y="4" width="4" height="5" rx="1" fill="#FEF08A"/>
        </svg>`;
      } else {
        const oreDots = blk.oreColor
          ? `<rect x="8" y="16" width="3" height="3" fill="${blk.oreColor}"/><rect x="12" y="21" width="3" height="3" fill="${blk.oreColor}"/><rect x="20" y="18" width="3" height="3" fill="${blk.oreColor}"/>`
          : blk.pattern === 'tnt'
          ? `<polygon points="5,15 16,21 27,15 27,20 16,26 5,20" fill="#F8FAFC"/>`
          : blk.pattern === 'crafting'
          ? `<path d="M10 10l12 0M13 8l6 6M19 8l-6 6" stroke="#5C3A21" stroke-width="1.2"/>`
          : blk.pattern === 'furnace'
          ? `<rect x="19" y="17" width="5" height="5" fill="#1E293B"/><rect x="20" y="19" width="3" height="3" fill="#F97316"/>`
          : '';
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <polygon points="16,4 28,10 16,16 4,10" fill="${top}" stroke="#0F172A" stroke-width="1.2" stroke-linejoin="round"/>
          <polygon points="4,10 16,16 16,28 4,22" fill="${left}" stroke="#0F172A" stroke-width="1.2" stroke-linejoin="round"/>
          <polygon points="28,10 16,16 16,28 28,22" fill="${right}" stroke="#0F172A" stroke-width="1.2" stroke-linejoin="round"/>
          ${blk.sideTop ? `<polygon points="4,10 16,16 16,19.5 4,13.5" fill="${blk.sideTop}"/><polygon points="28,10 16,16 16,19.5 28,13.5" fill="${blk.sideTop}" opacity="0.88"/>` : ''}
          ${oreDots}
        </svg>`;
      }
    } else if (it.kind === 'sword') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <polygon points="26,4 28,6 15,19 13,17" fill="${c}" stroke="${e}" stroke-width="1.3" stroke-linejoin="round"/>
        <polygon points="26,4 27,5 14.5,17.5 13.5,16.5" fill="#FFFFFF" opacity="0.35"/>
        <polygon points="9,15 11,13 19,21 17,23" fill="${e}" stroke="#0F172A" stroke-width="1"/>
        <line x1="12" y1="20" x2="6" y2="26" stroke="#7C4D25" stroke-width="3.6" stroke-linecap="square"/>
        <rect x="4.5" y="24.5" width="4" height="4" rx="1" fill="${c}" stroke="#0F172A" stroke-width="1"/>
      </svg>`;
    } else if (it.kind === 'pickaxe') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <line x1="7" y1="25" x2="21" y2="11" stroke="#8A5A2F" stroke-width="3.4" stroke-linecap="square"/>
        <path d="M10 6 C17 4, 24 8, 26 22 L22 21 C21 12, 16 9, 9 10 Z" fill="${c}" stroke="${e}" stroke-width="1.4" stroke-linejoin="round"/>
      </svg>`;
    } else if (it.kind === 'axe') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <line x1="7" y1="25" x2="22" y2="10" stroke="#8A5A2F" stroke-width="3.4" stroke-linecap="square"/>
        <path d="M15 6 L25 7 L26 16 L18 18 L14 13 Z" fill="${c}" stroke="${e}" stroke-width="1.4" stroke-linejoin="round"/>
      </svg>`;
    } else if (it.kind === 'shovel') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <line x1="7" y1="25" x2="20" y2="12" stroke="#8A5A2F" stroke-width="3.4" stroke-linecap="square"/>
        <path d="M17 9 L24 5 L27 8 L23 15 L17 15 Z" fill="${c}" stroke="${e}" stroke-width="1.4" stroke-linejoin="round"/>
      </svg>`;
    } else if (it.kind === 'hoe') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <line x1="8" y1="25" x2="22" y2="11" stroke="#8A5A2F" stroke-width="3.4" stroke-linecap="square"/>
        <path d="M12 7 L25 7 L25 11 L16 12 Z" fill="${c}" stroke="${e}" stroke-width="1.3" stroke-linejoin="round"/>
      </svg>`;
    } else if (it.kind === 'bow' || it.kind === 'crossbow') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <path d="M9 5 Q26 16 9 27" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>
        <line x1="9" y1="6" x2="9" y2="26" stroke="${e}" stroke-width="1.6"/>
        <line x1="8" y1="16" x2="27" y2="16" stroke="#FDE68A" stroke-width="2"/>
        <polygon points="27,16 23,13 23,19" fill="#CBD5E1"/>
      </svg>`;
    } else if (it.kind === 'trident') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <line x1="6" y1="26" x2="23" y2="9" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
        <path d="M17 7 L25 5 L27 7 L25 15 M21 11 L26 6" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    } else if (it.kind === 'shield') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <rect x="7" y="5" width="18" height="22" rx="3" fill="${c}" stroke="${e}" stroke-width="2.4"/>
        <line x1="16" y1="5" x2="16" y2="27" stroke="#6B4423" stroke-width="1.6"/>
        <circle cx="16" cy="16" r="3" fill="${e}"/>
      </svg>`;
    } else if (it.kind === 'armor') {
      if (it.armorSlot === 'helmet') {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <path d="M6 19 V12 C6 7 11 5 16 5 C21 5 26 7 26 12 V19 H21 V14 H11 V19 Z" fill="${c}" stroke="${e}" stroke-width="1.6" stroke-linejoin="round"/>
        </svg>`;
      } else if (it.armorSlot === 'chestplate') {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <path d="M6 7 L12 6 L16 10 L20 6 L26 7 L28 15 L23 16 V26 H9 V16 L4 15 Z" fill="${c}" stroke="${e}" stroke-width="1.6" stroke-linejoin="round"/>
        </svg>`;
      } else if (it.armorSlot === 'leggings') {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <path d="M8 6 H24 V26 H18 V15 H14 V26 H8 Z" fill="${c}" stroke="${e}" stroke-width="1.6" stroke-linejoin="round"/>
        </svg>`;
      } else {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <path d="M5 13 H13 V25 H5 Z M19 13 H27 V25 H19 Z" fill="${c}" stroke="${e}" stroke-width="1.6" stroke-linejoin="round"/>
        </svg>`;
      }
    } else if (it.kind === 'food' || it.kind === 'potion') {
      if (it.kind === 'potion') {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <rect x="13" y="4" width="6" height="4" fill="#9A6B3A"/>
          <circle cx="16" cy="19" r="9" fill="#1E293B" stroke="#E2E8F0" stroke-width="1.8"/>
          <circle cx="16" cy="20" r="6.8" fill="${c}"/>
          <circle cx="13.5" cy="18" r="2" fill="#FFFFFF" opacity="0.55"/>
        </svg>`;
      } else {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <circle cx="16" cy="18" r="9" fill="${c}" stroke="${e}" stroke-width="1.6"/>
          <path d="M16 9 Q18 4 22 6" fill="none" stroke="#4ADE80" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="13" cy="15" r="2.2" fill="#FFFFFF" opacity="0.45"/>
        </svg>`;
      }
    } else {
      // Gems, ingots, sticks, pearls, buckets, totems
      if (itemId.includes('ingot')) {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <polygon points="5,18 11,11 27,13 21,21" fill="${c}" stroke="${e}" stroke-width="1.5" stroke-linejoin="round"/>
          <polygon points="5,18 21,21 21,25 5,22" fill="${e}"/>
        </svg>`;
      } else if (itemId === 'diamond' || itemId === 'emerald' || itemId === 'lapis') {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <polygon points="16,4 27,13 16,28 5,13" fill="${c}" stroke="${e}" stroke-width="1.6" stroke-linejoin="round"/>
          <polygon points="16,4 21,13 16,28 11,13" fill="#FFFFFF" opacity="0.28"/>
        </svg>`;
      } else if (itemId === 'stick' || itemId === 'arrow' || itemId === 'bone') {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <line x1="7" y1="25" x2="25" y2="7" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
          <circle cx="25" cy="7" r="2.5" fill="${e}"/>
        </svg>`;
      } else if (itemId.startsWith('bucket')) {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <polygon points="7,10 25,10 22,26 10,26" fill="#CBD5E1" stroke="#475569" stroke-width="1.6"/>
          <ellipse cx="16" cy="10" rx="9" ry="3.2" fill="${c}" stroke="#475569" stroke-width="1.4"/>
        </svg>`;
      } else {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <circle cx="16" cy="16" r="9.5" fill="${c}" stroke="${e}" stroke-width="1.8"/>
          <circle cx="13" cy="13" r="2.6" fill="#FFFFFF" opacity="0.4"/>
        </svg>`;
      }
    }

    _svgCache[itemId] = svg;
    return svg;
  }

  /* ==================== DEFAULT PERSISTENT STATE ==================== */
  function createDefaultState() {
    // Rich starter hotbar + backpack so player immediately has classic tools, sword, blocks & food,
    // and can craft ALL 6 material tiers OR switch to Creative for instant access to every single item!
    const hotbar = [
      { id: 'diamond_sword',   count: 1 },
      { id: 'diamond_pickaxe', count: 1 },
      { id: 'iron_axe',        count: 1 },
      { id: 'iron_shovel',     count: 1 },
      { id: 'bow',             count: 1 },
      { id: 'oak_planks',      count: 64 },
      { id: 'cobblestone',     count: 64 },
      { id: 'torch',           count: 32 },
      { id: 'golden_apple',    count: 8 }
    ];
    const bag = [
      { id: 'arrow',           count: 48 },
      { id: 'netherite_sword', count: 1 },
      { id: 'netherite_pickaxe', count: 1 },
      { id: 'trident',         count: 1 },
      { id: 'tnt',             count: 16 },
      { id: 'flint_and_steel', count: 1 },
      { id: 'ender_pearl',     count: 8 },
      { id: 'crafting_table',  count: 4 },
      { id: 'furnace',         count: 4 },
      { id: 'glass',           count: 32 },
      { id: 'bricks',          count: 32 },
      { id: 'glowstone',       count: 16 },
      { id: 'oak_log',         count: 32 },
      { id: 'coal',            count: 24 },
      { id: 'iron_ingot',      count: 16 },
      { id: 'diamond',         count: 8 },
      { id: 'cooked_beef',     count: 16 },
      { id: 'totem',           count: 1 }
    ];
    return {
      seed: 202607,
      gameMode: 'survival', // 'survival' | 'creative'
      pos: { x: 4.5, y: 24, z: 4.5, yaw: 0.4, pitch: -0.1 },
      hp: 20,
      hunger: 20,
      xp: 0,
      level: 1,
      timeOfDay: 0.22, // 0..1 (0.25 = noon)
      selectedSlot: 0,
      hotbar,
      bag,
      armor: {
        helmet: 'iron_helmet',
        chestplate: 'iron_chestplate',
        leggings: 'iron_leggings',
        boots: 'iron_boots'
      },
      blocksBroken: 0,
      blocksPlaced: 0,
      mobsDefeated: 0,
      edits: {} // "x,y,z": blockId
    };
  }

  return {
    BLOCKS,
    BLOCK_ID_BY_KEY,
    TIERS,
    ARMOR_TIERS,
    ITEMS,
    ITEM_ORDER,
    RECIPES,
    BIOMES,
    MOB_TYPES,
    getBlockById(id) { return BLOCKS[id] || BLOCKS[0]; },
    getItemById(id) { return ITEMS[id] || null; },
    getItemSvg,
    createDefaultState
  };
})();
