/* Майнкрафт 3D — Massive Catalog: 102 Blocks, 380+ Items, 12 Tool/Sword Tiers, 15 Full Armor Sets, Magic Staves, Food, Potions & Recipes */
window.MinecraftData = (function () {
  /* ==================== BLOCK DEFINITIONS (ID 0 = AIR, 0..101 = 102 BLOCKS) ==================== */
  const BLOCKS = {
    0:   { id: 0,   key: 'air',             name: 'Воздух',              solid: false, transparent: true,  hardness: 0 },
    1:   { id: 1,   key: 'grass',           name: 'Блок травы',          solid: true,  hardness: 0.65, tool: 'shovel',  drop: 'dirt',            top: '#4E9F3D', side: '#7A5434', sideTop: '#4E9F3D', bot: '#7A5434' },
    2:   { id: 2,   key: 'dirt',            name: 'Земля',               solid: true,  hardness: 0.55, tool: 'shovel',  drop: 'dirt',            top: '#865A38', side: '#7A5132', bot: '#6A4428' },
    3:   { id: 3,   key: 'stone',           name: 'Камень',              solid: true,  hardness: 1.6,  tool: 'pickaxe', drop: 'cobblestone',     top: '#888D96', side: '#7D828B', bot: '#6F747D' },
    4:   { id: 4,   key: 'cobblestone',     name: 'Булыжник',            solid: true,  hardness: 1.8,  tool: 'pickaxe', drop: 'cobblestone',     top: '#757B84', side: '#6B717A', bot: '#5E646D', pattern: 'cobble' },
    5:   { id: 5,   key: 'bedrock',         name: 'Бедрок',              solid: true,  hardness: 9999, tool: 'none',    drop: null,              top: '#32353C', side: '#292C33', bot: '#1F2227', pattern: 'cobble' },
    6:   { id: 6,   key: 'sand',            name: 'Песок',               solid: true,  hardness: 0.55, tool: 'shovel',  drop: 'sand',            top: '#E6D690', side: '#DCD086', bot: '#CFC078' },
    7:   { id: 7,   key: 'sandstone',       name: 'Песчаник',            solid: true,  hardness: 1.2,  tool: 'pickaxe', drop: 'sandstone',       top: '#DFCE8C', side: '#D2BD74', bot: '#C3AC64', pattern: 'brick' },
    8:   { id: 8,   key: 'water',           name: 'Вода',                solid: false, transparent: true, liquid: true, hardness: 9999, top: '#2B8CE8', side: '#2379CC', bot: '#1C65AD' },
    9:   { id: 9,   key: 'lava',            name: 'Лава',                solid: false, transparent: false, liquid: true, emissive: 0.92, hardness: 9999, top: '#FF5E14', side: '#F04908', bot: '#D93B00' },
    10:  { id: 10,  key: 'oak_log',         name: 'Дубовое бревно',      solid: true,  hardness: 1.4,  tool: 'axe',     drop: 'oak_log',         top: '#B8925A', side: '#6D4C2D', bot: '#B8925A', pattern: 'log' },
    11:  { id: 11,  key: 'birch_log',       name: 'Берёзовое бревно',    solid: true,  hardness: 1.4,  tool: 'axe',     drop: 'birch_log',       top: '#D8C39A', side: '#E8E4DA', bot: '#D8C39A', pattern: 'birch' },
    12:  { id: 12,  key: 'spruce_log',      name: 'Еловое бревно',       solid: true,  hardness: 1.4,  tool: 'axe',     drop: 'spruce_log',      top: '#8A633C', side: '#4A311B', bot: '#8A633C', pattern: 'log' },
    13:  { id: 13,  key: 'oak_leaves',      name: 'Листва дуба',         solid: true,  transparent: true, hardness: 0.35, tool: 'shears', drop: 'oak_leaves', top: '#3B8A2E', side: '#337A27', bot: '#29651F', pattern: 'leaves' },
    14:  { id: 14,  key: 'spruce_leaves',   name: 'Хвоя ели',            solid: true,  transparent: true, hardness: 0.35, tool: 'shears', drop: 'spruce_leaves', top: '#2B6244', side: '#235339', bot: '#1C442E', pattern: 'leaves' },
    15:  { id: 15,  key: 'oak_planks',      name: 'Дубовые доски',       solid: true,  hardness: 1.2,  tool: 'axe',     drop: 'oak_planks',      top: '#BD945A', side: '#B38950', bot: '#A37B44', pattern: 'planks' },
    16:  { id: 16,  key: 'spruce_planks',   name: 'Еловые доски',        solid: true,  hardness: 1.2,  tool: 'axe',     drop: 'spruce_planks',   top: '#7C5835', side: '#72502F', bot: '#654528', pattern: 'planks' },
    17:  { id: 17,  key: 'glass',           name: 'Стекло',              solid: true,  transparent: true, hardness: 0.45, tool: 'pickaxe', drop: 'glass', top: '#BFEAF9', side: '#A8E2F7', bot: '#BFEAF9', pattern: 'glass' },
    18:  { id: 18,  key: 'bricks',          name: 'Кирпичи',             solid: true,  hardness: 1.9,  tool: 'pickaxe', drop: 'bricks',          top: '#A95240', side: '#9C4837', bot: '#8D3F2F', pattern: 'brick' },
    19:  { id: 19,  key: 'stone_bricks',    name: 'Каменный кирпич',     solid: true,  hardness: 1.9,  tool: 'pickaxe', drop: 'stone_bricks',    top: '#7E848E', side: '#757B85', bot: '#6A707A', pattern: 'brick' },
    20:  { id: 20,  key: 'coal_ore',        name: 'Угольная руда',       solid: true,  hardness: 2.1,  tool: 'pickaxe', drop: 'coal',            top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#1F242B' },
    21:  { id: 21,  key: 'iron_ore',        name: 'Железная руда',       solid: true,  hardness: 2.5,  tool: 'pickaxe', minTier: 1, drop: 'raw_iron', top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#E0B493' },
    22:  { id: 22,  key: 'gold_ore',        name: 'Золотая руда',        solid: true,  hardness: 2.8,  tool: 'pickaxe', minTier: 2, drop: 'raw_gold', top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#FACC15' },
    23:  { id: 23,  key: 'diamond_ore',     name: 'Алмазная руда',       solid: true,  hardness: 3.4,  tool: 'pickaxe', minTier: 2, drop: 'diamond',  top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#22E6F2' },
    24:  { id: 24,  key: 'emerald_ore',     name: 'Изумрудная руда',     solid: true,  hardness: 3.4,  tool: 'pickaxe', minTier: 2, drop: 'emerald',  top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#10E86B' },
    25:  { id: 25,  key: 'redstone_ore',    name: 'Красная руда',        solid: true,  hardness: 2.9,  tool: 'pickaxe', minTier: 2, drop: 'redstone', top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#EF233C' },
    26:  { id: 26,  key: 'lapis_ore',       name: 'Лазуритовая руда',    solid: true,  hardness: 2.6,  tool: 'pickaxe', minTier: 1, drop: 'lapis',    top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#2563EB' },
    27:  { id: 27,  key: 'ancient_debris',  name: 'Древние обломки',     solid: true,  hardness: 4.8,  tool: 'pickaxe', minTier: 4, drop: 'netherite_scrap', top: '#5D443B', side: '#4F3830', bot: '#443028', oreColor: '#9C6B53' },
    28:  { id: 28,  key: 'obsidian',        name: 'Обсидиан',            solid: true,  hardness: 6.0,  tool: 'pickaxe', minTier: 4, drop: 'obsidian', top: '#1E152B', side: '#171022', bot: '#120C1C', oreColor: '#4C287A' },
    29:  { id: 29,  key: 'glowstone',       name: 'Светокамень',         solid: true,  hardness: 0.7,  tool: 'pickaxe', drop: 'glowstone',       emissive: 0.85, top: '#FCD34D', side: '#F59E0B', bot: '#D97706', pattern: 'cobble' },
    30:  { id: 30,  key: 'crafting_table',  name: 'Верстак',             solid: true,  hardness: 1.3,  tool: 'axe',     drop: 'crafting_table',  interact: 'craft', top: '#C79253', side: '#9E6837', bot: '#8A5A2F', pattern: 'crafting' },
    31:  { id: 31,  key: 'furnace',         name: 'Печь',                solid: true,  hardness: 1.9,  tool: 'pickaxe', drop: 'furnace',         interact: 'smelt', top: '#7E848E', side: '#6C727B', bot: '#60666F', pattern: 'furnace' },
    32:  { id: 32,  key: 'chest',           name: 'Сундук',              solid: true,  hardness: 1.3,  tool: 'axe',     drop: 'chest',           interact: 'chest', top: '#BA7E34', side: '#A66D28', bot: '#8C5B1F', pattern: 'chest' },
    33:  { id: 33,  key: 'tnt',             name: 'Динамит (TNT)',       solid: true,  hardness: 0.4,  tool: 'none',    drop: 'tnt',             interact: 'tnt', top: '#C83B32', side: '#DC2626', bot: '#B91C1C', pattern: 'tnt' },
    34:  { id: 34,  key: 'torch',           name: 'Факел',               solid: false, transparent: true, emissive: 0.95, hardness: 0.15, tool: 'none', drop: 'torch', top: '#FDE047', side: '#8A5A2F', bot: '#6B4423', isTorch: true },
    35:  { id: 35,  key: 'snow',            name: 'Снег',                solid: true,  hardness: 0.4,  tool: 'shovel',  drop: 'snow',            top: '#F1F5F9', side: '#E2E8F0', bot: '#CBD5E1' },
    36:  { id: 36,  key: 'ice',             name: 'Лёд',                 solid: true,  transparent: true, hardness: 0.6, tool: 'pickaxe', drop: 'ice', top: '#93C5FD', side: '#7BB6FB', bot: '#60A5FA' },
    37:  { id: 37,  key: 'cactus',          name: 'Кактус',              solid: true,  hardness: 0.5,  tool: 'axe',     drop: 'cactus',          top: '#3D8C37', side: '#2F7A2B', bot: '#266622', pattern: 'log' },
    38:  { id: 38,  key: 'pumpkin',         name: 'Тыква',               solid: true,  hardness: 0.9,  tool: 'axe',     drop: 'pumpkin',         top: '#D97706', side: '#EA580C', bot: '#C2410C', pattern: 'log' },
    39:  { id: 39,  key: 'melon_block',     name: 'Арбуз',               solid: true,  hardness: 0.9,  tool: 'axe',     drop: 'melon_slice',     dropCount: 3, top: '#65A30D', side: '#4D7C0F', bot: '#3F6212', pattern: 'log' },
    40:  { id: 40,  key: 'iron_block',      name: 'Железный блок',       solid: true,  hardness: 3.0,  tool: 'pickaxe', drop: 'iron_block',      top: '#E2E8F0', side: '#CBD5E1', bot: '#B8C4D4' },
    41:  { id: 41,  key: 'gold_block',      name: 'Золотой блок',        solid: true,  hardness: 3.0,  tool: 'pickaxe', drop: 'gold_block',      top: '#FDE047', side: '#FACC15', bot: '#EAB308' },
    42:  { id: 42,  key: 'diamond_block',   name: 'Алмазный блок',       solid: true,  hardness: 3.8,  tool: 'pickaxe', drop: 'diamond_block',   top: '#67E8F9', side: '#22D3EE', bot: '#06B6D4', emissive: 0.16 },
    43:  { id: 43,  key: 'emerald_block',   name: 'Изумрудный блок',     solid: true,  hardness: 3.8,  tool: 'pickaxe', drop: 'emerald_block',   top: '#34D399', side: '#10B981', bot: '#059669', emissive: 0.14 },
    44:  { id: 44,  key: 'netherite_block', name: 'Незеритовый блок',    solid: true,  hardness: 5.5,  tool: 'pickaxe', drop: 'netherite_block', top: '#443B42', side: '#3A3238', bot: '#2E272D', oreColor: '#A855F7' },
    45:  { id: 45,  key: 'wool_white',      name: 'Белая шерсть',        solid: true,  hardness: 0.65, tool: 'shears',  drop: 'wool_white',      top: '#F8FAFC', side: '#F1F5F9', bot: '#E2E8F0' },
    46:  { id: 46,  key: 'wool_red',        name: 'Красная шерсть',      solid: true,  hardness: 0.65, tool: 'shears',  drop: 'wool_red',        top: '#EF4444', side: '#DC2626', bot: '#B91C1C' },
    47:  { id: 47,  key: 'wool_blue',       name: 'Синяя шерсть',        solid: true,  hardness: 0.65, tool: 'shears',  drop: 'wool_blue',       top: '#3B82F6', side: '#2563EB', bot: '#1D4ED8' },
    48:  { id: 48,  key: 'wool_gold',       name: 'Жёлтая шерсть',       solid: true,  hardness: 0.65, tool: 'shears',  drop: 'wool_gold',       top: '#FACC15', side: '#EAB308', bot: '#CA8A04' },
    49:  { id: 49,  key: 'terracotta',      name: 'Терракота',           solid: true,  hardness: 1.5,  tool: 'pickaxe', drop: 'terracotta',      top: '#C26D4A', side: '#B35F3E', bot: '#9E5033' },
    50:  { id: 50,  key: 'quartz_block',    name: 'Кварцевый блок',      solid: true,  hardness: 1.6,  tool: 'pickaxe', drop: 'quartz_block',    top: '#F5F2EB', side: '#EAE5DA', bot: '#DDD6C7' },
    51:  { id: 51,  key: 'bookshelf',       name: 'Книжная полка',       solid: true,  hardness: 1.2,  tool: 'axe',     drop: 'bookshelf',       top: '#BD945A', side: '#7A5132', bot: '#BD945A', pattern: 'bookshelf' },
    52:  { id: 52,  key: 'farmland',        name: 'Пашня',               solid: true,  hardness: 0.6,  tool: 'shovel',  drop: 'dirt',            top: '#5C3A21', side: '#7A5132', bot: '#6A4428' },
    53:  { id: 53,  key: 'deepslate',       name: 'Глубинный сланец',    solid: true,  hardness: 2.3,  tool: 'pickaxe', drop: 'deepslate',       top: '#4B505B', side: '#434852', bot: '#393E47', pattern: 'cobble' },
    54:  { id: 54,  key: 'jungle_leaves',   name: 'Листва джунглей',     solid: true,  transparent: true, hardness: 0.35, tool: 'shears', drop: 'jungle_leaves', top: '#2E9E35', side: '#24892B', bot: '#1D7323', pattern: 'leaves' },
    55:  { id: 55,  key: 'bed_block',       name: 'Кровать',             solid: true,  hardness: 0.5,  tool: 'none',    drop: 'bed_block',       interact: 'bed', top: '#DC2626', side: '#BD945A', bot: '#8A5A2F', pattern: 'bed' },

    // ---- 46 NEW BLOCKS (IDs 56..101) ----
    56:  { id: 56,  key: 'copper_ore',      name: 'Медная руда',         solid: true,  hardness: 2.3,  tool: 'pickaxe', minTier: 1, drop: 'raw_copper',     top: '#80858E', side: '#7B8089', bot: '#727780', oreColor: '#EA7A3E' },
    57:  { id: 57,  key: 'amethyst_ore',    name: 'Аметистовая руда',    solid: true,  hardness: 2.9,  tool: 'pickaxe', minTier: 2, drop: 'amethyst_shard', top: '#787B87', side: '#6D717D', bot: '#606470', oreColor: '#C084FC' },
    58:  { id: 58,  key: 'ruby_ore',        name: 'Рубиновая руда',      solid: true,  hardness: 3.6,  tool: 'pickaxe', minTier: 3, drop: 'ruby',           top: '#6E7380', side: '#626773', bot: '#565A66', oreColor: '#F43F5E' },
    59:  { id: 59,  key: 'titanium_ore',    name: 'Титановая руда',      solid: true,  hardness: 3.8,  tool: 'pickaxe', minTier: 3, drop: 'raw_titanium',   top: '#5A606E', side: '#505663', bot: '#464B57', oreColor: '#BAE6FD' },
    60:  { id: 60,  key: 'enderite_ore',    name: 'Эндеритовая руда',    solid: true,  hardness: 5.4,  tool: 'pickaxe', minTier: 5, drop: 'enderite_scrap', top: '#241B35', side: '#1D152B', bot: '#160F21', oreColor: '#2DD4BF', emissive: 0.25 },
    61:  { id: 61,  key: 'copper_block',    name: 'Медный блок',         solid: true,  hardness: 2.8,  tool: 'pickaxe', drop: 'copper_block',    top: '#EA7A3E', side: '#D66931', bot: '#B85625' },
    62:  { id: 62,  key: 'amethyst_block',  name: 'Аметистовый блок',    solid: true,  hardness: 2.6,  tool: 'pickaxe', drop: 'amethyst_block',  top: '#C084FC', side: '#A855F7', bot: '#7E22CE', emissive: 0.22 },
    63:  { id: 63,  key: 'ruby_block',      name: 'Рубиновый блок',      solid: true,  hardness: 4.0,  tool: 'pickaxe', drop: 'ruby_block',      top: '#FB7185', side: '#F43F5E', bot: '#BE123C', emissive: 0.24 },
    64:  { id: 64,  key: 'titanium_block',  name: 'Титановый блок',      solid: true,  hardness: 4.4,  tool: 'pickaxe', drop: 'titanium_block',  top: '#E0F2FE', side: '#94A3B8', bot: '#64748B' },
    65:  { id: 65,  key: 'enderite_block',  name: 'Эндеритовый блок',    solid: true,  hardness: 6.2,  tool: 'pickaxe', drop: 'enderite_block',  top: '#14B8A6', side: '#0F766E', bot: '#3B0764', oreColor: '#E879F9', emissive: 0.32 },
    66:  { id: 66,  key: 'netherrack',      name: 'Незерак',             solid: true,  hardness: 0.8,  tool: 'pickaxe', drop: 'netherrack',      top: '#7F2B2B', side: '#6E2323', bot: '#5C1B1B', pattern: 'cobble' },
    67:  { id: 67,  key: 'nether_bricks',   name: 'Незер-кирпич',        solid: true,  hardness: 2.2,  tool: 'pickaxe', drop: 'nether_bricks',   top: '#3E1E24', side: '#33181D', bot: '#291216', pattern: 'brick' },
    68:  { id: 68,  key: 'soul_sand',       name: 'Песок душ',           solid: true,  hardness: 0.65, tool: 'shovel',  drop: 'soul_sand',       top: '#5C473B', side: '#4E3B30', bot: '#413026' },
    69:  { id: 69,  key: 'soul_soil',       name: 'Почва душ',           solid: true,  hardness: 0.65, tool: 'shovel',  drop: 'soul_soil',       top: '#4A3A31', side: '#3E3028', bot: '#32261F' },
    70:  { id: 70,  key: 'basalt',          name: 'Базальт',             solid: true,  hardness: 1.8,  tool: 'pickaxe', drop: 'basalt',          top: '#545863', side: '#3E424B', bot: '#32353D', pattern: 'log' },
    71:  { id: 71,  key: 'blackstone',      name: 'Чернит',              solid: true,  hardness: 2.1,  tool: 'pickaxe', drop: 'blackstone',      top: '#312E38', side: '#27242E', bot: '#1E1B24', pattern: 'cobble' },
    72:  { id: 72,  key: 'crying_obsidian', name: 'Плачущий обсидиан',   solid: true,  hardness: 5.5,  tool: 'pickaxe', minTier: 4, drop: 'crying_obsidian', top: '#24143D', side: '#1C0F30', bot: '#140A24', oreColor: '#D946EF', emissive: 0.42 },
    73:  { id: 73,  key: 'end_stone',       name: 'Камень Края',         solid: true,  hardness: 2.6,  tool: 'pickaxe', drop: 'end_stone',       top: '#EAE6A9', side: '#DDD894', bot: '#CEC87F', pattern: 'cobble' },
    74:  { id: 74,  key: 'purpur_block',    name: 'Пурпурный блок',      solid: true,  hardness: 1.8,  tool: 'pickaxe', drop: 'purpur_block',    top: '#B57BC7', side: '#A168B5', bot: '#8A549E', pattern: 'brick' },
    75:  { id: 75,  key: 'shroomlight',     name: 'Грибосвет',           solid: true,  hardness: 0.8,  tool: 'hoe',     drop: 'shroomlight',     emissive: 0.90, top: '#FDBA74', side: '#FB923C', bot: '#EA580C' },
    76:  { id: 76,  key: 'prismarine',      name: 'Призмарин',           solid: true,  hardness: 2.0,  tool: 'pickaxe', drop: 'prismarine',      top: '#5EEAD4', side: '#2DD4BF', bot: '#0D9488', pattern: 'cobble' },
    77:  { id: 77,  key: 'dark_prismarine', name: 'Тёмный призмарин',    solid: true,  hardness: 2.2,  tool: 'pickaxe', drop: 'dark_prismarine', top: '#115E59', side: '#134E4A', bot: '#042F2E', pattern: 'brick' },
    78:  { id: 78,  key: 'sea_lantern',     name: 'Морской фонарь',      solid: true,  hardness: 0.6,  tool: 'pickaxe', drop: 'sea_lantern',     emissive: 0.94, top: '#CCFBF1', side: '#99F6E4', bot: '#5EEAD4' },
    79:  { id: 79,  key: 'coral_pink',      name: 'Розовый коралл',      solid: true,  hardness: 0.8,  tool: 'pickaxe', drop: 'coral_pink',      top: '#F472B6', side: '#EC4899', bot: '#DB2777' },
    80:  { id: 80,  key: 'coral_blue',      name: 'Синий коралл',        solid: true,  hardness: 0.8,  tool: 'pickaxe', drop: 'coral_blue',      top: '#60A5FA', side: '#3B82F6', bot: '#2563EB' },
    81:  { id: 81,  key: 'birch_planks',    name: 'Берёзовые доски',     solid: true,  hardness: 1.2,  tool: 'axe',     drop: 'birch_planks',    top: '#DFCE9B', side: '#D4C18B', bot: '#C3AE76', pattern: 'planks' },
    82:  { id: 82,  key: 'jungle_planks',   name: 'Доски джунглей',      solid: true,  hardness: 1.2,  tool: 'axe',     drop: 'jungle_planks',   top: '#B5825E', side: '#A67350', bot: '#946342', pattern: 'planks' },
    83:  { id: 83,  key: 'acacia_log',      name: 'Бревно акации',       solid: true,  hardness: 1.4,  tool: 'axe',     drop: 'acacia_log',      top: '#C26A3E', side: '#6B655E', bot: '#C26A3E', pattern: 'log' },
    84:  { id: 84,  key: 'acacia_planks',   name: 'Доски акации',        solid: true,  hardness: 1.2,  tool: 'axe',     drop: 'acacia_planks',   top: '#C96C38', side: '#BA5E2C', bot: '#A34F22', pattern: 'planks' },
    85:  { id: 85,  key: 'moss_block',      name: 'Блок мха',            solid: true,  hardness: 0.5,  tool: 'hoe',     drop: 'moss_block',      top: '#5E8C31', side: '#4F7A27', bot: '#41661E' },
    86:  { id: 86,  key: 'hay_block',       name: 'Сноп сена',           solid: true,  hardness: 0.6,  tool: 'hoe',     drop: 'hay_block',       top: '#EAB308', side: '#CA8A04', bot: '#A16207', pattern: 'tnt' },
    87:  { id: 87,  key: 'wool_green',      name: 'Зелёная шерсть',      solid: true,  hardness: 0.65, tool: 'shears',  drop: 'wool_green',      top: '#22C55E', side: '#16A34A', bot: '#15803D' },
    88:  { id: 88,  key: 'wool_purple',     name: 'Фиолетовая шерсть',   solid: true,  hardness: 0.65, tool: 'shears',  drop: 'wool_purple',     top: '#A855F7', side: '#9333EA', bot: '#7E22CE' },
    89:  { id: 89,  key: 'wool_black',      name: 'Чёрная шерсть',       solid: true,  hardness: 0.65, tool: 'shears',  drop: 'wool_black',      top: '#27272A', side: '#18181B', bot: '#09090B' },
    90:  { id: 90,  key: 'wool_cyan',       name: 'Бирюзовая шерсть',    solid: true,  hardness: 0.65, tool: 'shears',  drop: 'wool_cyan',       top: '#06B6D4', side: '#0891B2', bot: '#0E7490' },
    91:  { id: 91,  key: 'concrete_white',  name: 'Белый бетон',         solid: true,  hardness: 1.8,  tool: 'pickaxe', drop: 'concrete_white',  top: '#F1F5F9', side: '#E2E8F0', bot: '#CBD5E1' },
    92:  { id: 92,  key: 'concrete_red',    name: 'Красный бетон',       solid: true,  hardness: 1.8,  tool: 'pickaxe', drop: 'concrete_red',    top: '#DC2626', side: '#B91C1C', bot: '#991B1B' },
    93:  { id: 93,  key: 'concrete_cyan',   name: 'Голубой бетон',       solid: true,  hardness: 1.8,  tool: 'pickaxe', drop: 'concrete_cyan',   top: '#0EA5E9', side: '#0284C7', bot: '#0369A1' },
    94:  { id: 94,  key: 'concrete_black',  name: 'Чёрный бетон',        solid: true,  hardness: 1.8,  tool: 'pickaxe', drop: 'concrete_black',  top: '#1E293B', side: '#0F172A', bot: '#020617' },
    95:  { id: 95,  key: 'tuff',            name: 'Туф',                 solid: true,  hardness: 1.7,  tool: 'pickaxe', drop: 'tuff',            top: '#6B706B', side: '#5F645F', bot: '#525752', pattern: 'cobble' },
    96:  { id: 96,  key: 'enchanting_table',name: 'Стол зачарований',    solid: true,  hardness: 3.5,  tool: 'pickaxe', drop: 'enchanting_table',interact: 'craft', top: '#DC2626', side: '#1E152B', bot: '#120C1C', oreColor: '#38BDF8', emissive: 0.28 },
    97:  { id: 97,  key: 'anvil',           name: 'Наковальня',          solid: true,  hardness: 3.5,  tool: 'pickaxe', drop: 'anvil',           interact: 'craft', top: '#475569', side: '#334155', bot: '#1E293B' },
    98:  { id: 98,  key: 'barrel',          name: 'Бочка',               solid: true,  hardness: 1.3,  tool: 'axe',     drop: 'barrel',          interact: 'chest', top: '#9E6E3B', side: '#7C5329', bot: '#65421F', pattern: 'chest' },
    99:  { id: 99,  key: 'lantern',         name: 'Фонарь',              solid: false, transparent: true, emissive: 0.96, hardness: 0.35, tool: 'pickaxe', drop: 'lantern', top: '#FDE047', side: '#334155', bot: '#1E293B', isTorch: true },
    100: { id: 100, key: 'beacon',          name: 'Маяк',                solid: true,  hardness: 2.5,  tool: 'pickaxe', drop: 'beacon',          emissive: 0.96, top: '#67E8F9', side: '#A5F3FC', bot: '#1E152B' },
    101: { id: 101, key: 'jack_o_lantern',  name: 'Светильник Джека',    solid: true,  hardness: 0.9,  tool: 'axe',     drop: 'jack_o_lantern',  emissive: 0.85, top: '#D97706', side: '#F59E0B', bot: '#C2410C', pattern: 'furnace' }
  };

  const BLOCK_ID_BY_KEY = {};
  Object.values(BLOCKS).forEach(b => { BLOCK_ID_BY_KEY[b.key] = b.id; });

  /* ==================== 12 MATERIAL TIERS FOR ALL TOOLS & SWORDS ==================== */
  const TIERS = [
    { id: 'wood',      name: 'Деревян.',  adjM: 'Деревянный',   adjF: 'Деревянная',   level: 1, speed: 2.4,  swordDmg: 5,  axeDmg: 6,  pickDmg: 2.5, durability: 60,   color: '#B58952', edge: '#8C6233', glow: false, mat: 'oak_planks' },
    { id: 'stone',     name: 'Каменн.',   adjM: 'Каменный',     adjF: 'Каменная',     level: 2, speed: 4.2,  swordDmg: 6,  axeDmg: 8,  pickDmg: 3.5, durability: 132,  color: '#94A3B8', edge: '#64748B', glow: false, mat: 'cobblestone' },
    { id: 'copper',    name: 'Медн.',     adjM: 'Медный',       adjF: 'Медная',       level: 2, speed: 5.3,  swordDmg: 7,  axeDmg: 8.5,pickDmg: 4.0, durability: 200,  color: '#EA7A3E', edge: '#B45309', glow: false, mat: 'copper_ingot' },
    { id: 'iron',      name: 'Железн.',   adjM: 'Железный',     adjF: 'Железная',     level: 3, speed: 6.4,  swordDmg: 8,  axeDmg: 9,  pickDmg: 4.5, durability: 250,  color: '#E2E8F0', edge: '#94A3B8', glow: false, mat: 'iron_ingot' },
    { id: 'gold',      name: 'Золот.',    adjM: 'Золотой',      adjF: 'Золотая',      level: 3, speed: 10.5, swordDmg: 7,  axeDmg: 8,  pickDmg: 3.5, durability: 85,   color: '#FACC15', edge: '#CA8A04', glow: true,  mat: 'gold_ingot' },
    { id: 'amethyst',  name: 'Аметист.',  adjM: 'Аметистовый',  adjF: 'Аметистовая',  level: 3, speed: 7.8,  swordDmg: 9.5,axeDmg: 9.5,pickDmg: 5.0, durability: 640,  color: '#C084FC', edge: '#7E22CE', glow: true,  mat: 'amethyst_shard' },
    { id: 'diamond',   name: 'Алмазн.',   adjM: 'Алмазный',     adjF: 'Алмазная',     level: 4, speed: 9.2,  swordDmg: 11, axeDmg: 10, pickDmg: 5.5, durability: 1561, color: '#22E6F2', edge: '#0891B2', glow: true,  mat: 'diamond' },
    { id: 'emerald',   name: 'Изумруд.',  adjM: 'Изумрудный',   adjF: 'Изумрудная',   level: 4, speed: 10.2, swordDmg: 12, axeDmg: 11, pickDmg: 6.0, durability: 1680, color: '#10E86B', edge: '#047857', glow: true,  mat: 'emerald' },
    { id: 'ruby',      name: 'Рубинов.',  adjM: 'Рубиновый',    adjF: 'Рубиновая',    level: 4, speed: 10.8, swordDmg: 13, axeDmg: 11.5,pickDmg: 6.2,durability: 1820, color: '#FB7185', edge: '#BE123C', glow: true,  mat: 'ruby' },
    { id: 'obsidian',  name: 'Обсидиан.', adjM: 'Обсидиановый', adjF: 'Обсидиановая', level: 5, speed: 9.8,  swordDmg: 13.5,axeDmg: 13,pickDmg: 6.5, durability: 2400, color: '#4C287A', edge: '#1E152B', glow: true,  mat: 'obsidian' },
    { id: 'netherite', name: 'Незерит.',  adjM: 'Незеритовый',  adjF: 'Незеритовая',  level: 5, speed: 12.2, swordDmg: 14, axeDmg: 12.5,pickDmg: 6.8,durability: 2031, color: '#584B53', edge: '#A855F7', glow: true,  mat: 'netherite_ingot' },
    { id: 'enderite',  name: 'Эндерит.',  adjM: 'Эндеритовый',  adjF: 'Эндеритовая',  level: 6, speed: 15.0, swordDmg: 18, axeDmg: 15, pickDmg: 8.0, durability: 3600, color: '#14B8A6', edge: '#E879F9', glow: true,  mat: 'enderite_ingot' }
  ];

  const TIER_BY_ID = {};
  TIERS.forEach(t => { TIER_BY_ID[t.id] = t; });

  /* ==================== 15 FULL ARMOR SETS (60 PIECES + 6 SPECIAL PIECES = 66 ARMOR ITEMS!) ==================== */
  const ARMOR_TIERS = [
    { id: 'leather',    adjM: 'Кожаный',       adjF: 'Кожаная',       adjP: 'Кожаные',       def: [1, 3, 2, 1], color: '#A16236', edge: '#713F12', mat: 'leather' },
    { id: 'chainmail',  adjM: 'Кольчужный',    adjF: 'Кольчужная',    adjP: 'Кольчужные',    def: [2, 5, 4, 1], color: '#94A3B8', edge: '#475569', mat: 'iron_nugget' },
    { id: 'copper',     adjM: 'Медный',        adjF: 'Медная',        adjP: 'Медные',        def: [2, 5, 4, 2], color: '#EA7A3E', edge: '#9A3412', mat: 'copper_ingot' },
    { id: 'iron',       adjM: 'Железный',      adjF: 'Железная',      adjP: 'Железные',      def: [2, 6, 5, 2], color: '#E2E8F0', edge: '#94A3B8', mat: 'iron_ingot' },
    { id: 'gold',       adjM: 'Золотой',       adjF: 'Золотая',       adjP: 'Золотые',       def: [2, 5, 3, 1], color: '#FACC15', edge: '#CA8A04', glow: true, mat: 'gold_ingot' },
    { id: 'amethyst',   adjM: 'Аметистовый',   adjF: 'Аметистовая',   adjP: 'Аметистовые',   def: [3, 6, 5, 2], color: '#C084FC', edge: '#7E22CE', glow: true, mat: 'amethyst_shard' },
    { id: 'prismarine', adjM: 'Призмариновый', adjF: 'Призмариновая', adjP: 'Призмариновые', def: [3, 7, 5, 2], color: '#2DD4BF', edge: '#0F766E', glow: true, mat: 'prismarine_shard' },
    { id: 'titanium',   adjM: 'Титановый',     adjF: 'Титановая',     adjP: 'Титановые',     def: [3, 7, 6, 3], color: '#BAE6FD', edge: '#475569', glow: false, mat: 'titanium_ingot' },
    { id: 'diamond',    adjM: 'Алмазный',      adjF: 'Алмазная',      adjP: 'Алмазные',      def: [3, 8, 6, 3], color: '#22E6F2', edge: '#0E7490', glow: true, mat: 'diamond' },
    { id: 'emerald',    adjM: 'Изумрудный',    adjF: 'Изумрудная',    adjP: 'Изумрудные',    def: [4, 8, 6, 3], color: '#10E86B', edge: '#047857', glow: true, mat: 'emerald' },
    { id: 'ruby',       adjM: 'Рубиновый',     adjF: 'Рубиновая',     adjP: 'Рубиновые',     def: [4, 8, 7, 3], color: '#FB7185', edge: '#BE123C', glow: true, mat: 'ruby' },
    { id: 'obsidian',   adjM: 'Обсидиановый',  adjF: 'Обсидиановая',  adjP: 'Обсидиановые',  def: [4, 9, 7, 4], color: '#4C287A', edge: '#1E152B', glow: true, mat: 'obsidian' },
    { id: 'netherite',  adjM: 'Незеритовый',   adjF: 'Незеритовая',   adjP: 'Незеритовые',   def: [5, 9, 7, 4], color: '#584B53', edge: '#C084FC', glow: true, mat: 'netherite_ingot' },
    { id: 'dragon',     adjM: 'Драконий',      adjF: 'Драконья',      adjP: 'Драконьи',      def: [6, 10, 8, 4],color: '#1E1B2E', edge: '#E879F9', glow: true, mat: 'dragon_scale' },
    { id: 'enderite',   adjM: 'Эндеритовый',   adjF: 'Эндеритовая',   adjP: 'Эндеритовые',   def: [6, 11, 8, 5],color: '#14B8A6', edge: '#D946EF', glow: true, mat: 'enderite_ingot' }
  ];

  /* ==================== ITEMS REGISTRY (380+ ITEMS!) ==================== */
  const ITEMS = {};
  const ITEM_ORDER = [];

  function regItem(def) {
    ITEMS[def.id] = def;
    ITEM_ORDER.push(def.id);
    return def;
  }

  // 1. ALL SWORDS (12)
  TIERS.forEach(t => {
    regItem({
      id: `${t.id}_sword`, name: `${t.adjM} меч`, cat: 'weapons',
      kind: 'sword', tier: t.id, tierLevel: t.level, damage: t.swordDmg, speed: 1.6,
      stack: 1, color: t.color, edge: t.edge, glow: t.glow
    });
  });

  // 2. NEW WEAPON ARCHETYPES: BATTLEAXES, DAGGERS, SPEARS, WARHAMMERS, SCYTHES (+28)
  ['iron', 'gold', 'diamond', 'emerald', 'netherite', 'enderite'].forEach(tid => {
    const t = TIER_BY_ID[tid];
    regItem({
      id: `${tid}_battleaxe`, name: `${t.adjM} боевой топор`, cat: 'weapons',
      kind: 'battleaxe', toolType: 'axe', tier: tid, tierLevel: t.level,
      mineSpeed: t.speed * 0.9, damage: t.swordDmg + 3, stack: 1, color: t.color, edge: t.edge, glow: t.glow
    });
  });
  ['stone', 'iron', 'gold', 'diamond', 'ruby', 'netherite'].forEach(tid => {
    const t = TIER_BY_ID[tid];
    regItem({
      id: `${tid}_dagger`, name: `${t.adjM} кинжал`, cat: 'weapons',
      kind: 'dagger', tier: tid, tierLevel: t.level,
      damage: Math.max(4, t.swordDmg - 1.5), fastAttack: true, stack: 1, color: t.color, edge: t.edge, glow: t.glow
    });
  });
  ['wood', 'copper', 'iron', 'diamond', 'netherite', 'enderite'].forEach(tid => {
    const t = TIER_BY_ID[tid];
    regItem({
      id: `${tid}_spear`, name: `${t.adjM} копьё`, cat: 'weapons',
      kind: 'spear', tier: tid, tierLevel: t.level,
      damage: t.swordDmg + 1, reachBonus: 1.5, stack: 1, color: t.color, edge: t.edge, glow: t.glow
    });
  });
  ['stone', 'iron', 'gold', 'diamond', 'obsidian', 'netherite'].forEach(tid => {
    const t = TIER_BY_ID[tid];
    regItem({
      id: `${tid}_hammer`, name: `${t.adjM} молот`, cat: 'weapons',
      kind: 'warhammer', toolType: 'pickaxe', tier: tid, tierLevel: t.level,
      mineSpeed: t.speed * 0.85, damage: t.swordDmg + 3.5, stack: 1, color: t.color, edge: t.edge, glow: t.glow
    });
  });
  ['iron', 'diamond', 'netherite', 'enderite'].forEach(tid => {
    const t = TIER_BY_ID[tid];
    regItem({
      id: `${tid}_scythe`, name: `${t.adjF} коса`, cat: 'weapons',
      kind: 'scythe', toolType: 'hoe', tier: tid, tierLevel: t.level,
      mineSpeed: t.speed, damage: t.swordDmg + 2, stack: 1, color: t.color, edge: t.edge, glow: t.glow
    });
  });

  // 3. SPECIAL RANGED, MAGIC STAVES, LEGENDARY WEAPONS & AMMO (15)
  regItem({ id: 'bow',             name: 'Лук',              cat: 'weapons', kind: 'bow',        damage: 9,  stack: 1,  color: '#A1622C', edge: '#E2E8F0' });
  regItem({ id: 'crossbow',        name: 'Арбалет',          cat: 'weapons', kind: 'crossbow',   damage: 12, stack: 1,  color: '#78350F', edge: '#94A3B8' });
  regItem({ id: 'trident',         name: 'Трезубец',         cat: 'weapons', kind: 'trident',    damage: 13, stack: 1,  color: '#2DD4BF', edge: '#0F766E', glow: true });
  regItem({ id: 'shield',          name: 'Щит',              cat: 'weapons', kind: 'shield',     damage: 2,  stack: 1,  color: '#B58952', edge: '#CBD5E1' });
  regItem({ id: 'mace_heavy',      name: 'Булава Ветра',     cat: 'weapons', kind: 'warhammer',  damage: 19, stack: 1,  color: '#94A3B8', edge: '#38BDF8', glow: true });
  regItem({ id: 'katana_shadow',   name: 'Катана Тени',      cat: 'weapons', kind: 'sword',      damage: 17, fastAttack: true, stack: 1, color: '#312E81', edge: '#C084FC', glow: true });
  regItem({ id: 'dragon_blade',    name: 'Клинок Дракона',   cat: 'weapons', kind: 'sword',      damage: 22, stack: 1,  color: '#E879F9', edge: '#4C1D95', glow: true });
  regItem({ id: 'fire_staff',      name: 'Посох Огня',       cat: 'weapons', kind: 'staff_fire', damage: 16, stack: 1,  color: '#F97316', edge: '#FDE047', glow: true });
  regItem({ id: 'ice_staff',       name: 'Ледяной посох',    cat: 'weapons', kind: 'staff_ice',  damage: 14, stack: 1,  color: '#38BDF8', edge: '#E0F2FE', glow: true });
  regItem({ id: 'lightning_staff', name: 'Посох Молний',     cat: 'weapons', kind: 'staff_bolt', damage: 20, stack: 1,  color: '#FACC15', edge: '#A855F7', glow: true });
  regItem({ id: 'arrow',           name: 'Стрела',           cat: 'weapons', kind: 'ammo',       damage: 2,  stack: 64, color: '#D6B88D', edge: '#E2E8F0' });
  regItem({ id: 'spectral_arrow',  name: 'Призрачная стрела',cat: 'weapons', kind: 'ammo',       damage: 4,  stack: 64, color: '#FDE047', edge: '#F59E0B', glow: true });
  regItem({ id: 'fire_arrow',      name: 'Огненная стрела',  cat: 'weapons', kind: 'ammo',       damage: 5,  stack: 64, color: '#F97316', edge: '#EF4444', glow: true });
  regItem({ id: 'snowball',        name: 'Снежок',           cat: 'weapons', kind: 'snowball',   damage: 3,  stack: 16, color: '#F8FAFC', edge: '#BAE6FD' });
  regItem({ id: 'fire_charge',     name: 'Огненный шар',     cat: 'weapons', kind: 'fire_charge',damage: 14, stack: 64, color: '#F97316', edge: '#FDE047', glow: true });

  // 4. ALL TOOLS ACROSS ALL 12 TIERS (Pickaxes, Axes, Shovels, Hoes = 48 tools!)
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

  // 5. UTILITY, EXPLORATION & MAGIC TOOLS (25)
  regItem({ id: 'flint_and_steel',  name: 'Огниво',            cat: 'tools', kind: 'flint',        stack: 1,  color: '#CBD5E1', edge: '#F97316' });
  regItem({ id: 'shears',           name: 'Ножницы',           cat: 'tools', kind: 'shears',       toolType: 'shears', mineSpeed: 8.0, stack: 1, color: '#E2E8F0', edge: '#64748B' });
  regItem({ id: 'fishing_rod',      name: 'Удочка',            cat: 'tools', kind: 'rod',          stack: 1,  color: '#A1622C', edge: '#38BDF8' });
  regItem({ id: 'bucket_empty',     name: 'Ведро',             cat: 'tools', kind: 'bucket',       stack: 16, color: '#CBD5E1', edge: '#64748B' });
  regItem({ id: 'bucket_water',     name: 'Ведро воды',        cat: 'tools', kind: 'bucket_water', stack: 1,  color: '#38BDF8', edge: '#CBD5E1' });
  regItem({ id: 'bucket_lava',      name: 'Ведро лавы',        cat: 'tools', kind: 'bucket_lava',  stack: 1,  color: '#F97316', edge: '#CBD5E1' });
  regItem({ id: 'bucket_milk',      name: 'Ведро молока',      cat: 'tools', kind: 'potion',       heal: 6, stack: 1, color: '#F8FAFC', edge: '#CBD5E1' });
  regItem({ id: 'bucket_snow',      name: 'Ведро снега',       cat: 'tools', kind: 'bucket_snow',  stack: 1,  color: '#E0F2FE', edge: '#94A3B8' });
  regItem({ id: 'compass',          name: 'Компас (Спавн)',    cat: 'tools', kind: 'compass',      stack: 1,  color: '#CBD5E1', edge: '#EF4444' });
  regItem({ id: 'recovery_compass', name: 'Компас возврата',   cat: 'tools', kind: 'compass',      stack: 1,  color: '#0EA5E9', edge: '#1E293B', glow: true });
  regItem({ id: 'clock',            name: 'Часы (День/Ночь)',  cat: 'tools', kind: 'clock',        stack: 1,  color: '#FACC15', edge: '#38BDF8' });
  regItem({ id: 'spyglass',         name: 'Подзорная труба',   cat: 'tools', kind: 'spyglass',     stack: 1,  color: '#EA7A3E', edge: '#C084FC' });
  regItem({ id: 'brush',            name: 'Кисть археолога',   cat: 'tools', kind: 'brush',        stack: 1,  color: '#EA7A3E', edge: '#FDE68A' });
  regItem({ id: 'map_empty',        name: 'Карта мира',        cat: 'tools', kind: 'world_map',    stack: 16, color: '#F5E6C8', edge: '#92400E' });
  regItem({ id: 'lead',             name: 'Поводок',           cat: 'tools', kind: 'material',     stack: 64, color: '#B58952', edge: '#78350F' });
  regItem({ id: 'name_tag',         name: 'Бирка',             cat: 'tools', kind: 'material',     stack: 64, color: '#E2E8F0', edge: '#A1622C' });
  regItem({ id: 'saddle',           name: 'Седло',             cat: 'tools', kind: 'material',     stack: 1,  color: '#9A3412', edge: '#FACC15' });
  regItem({ id: 'ender_pearl',      name: 'Жемчуг Края',       cat: 'tools', kind: 'pearl',        stack: 16, color: '#14B8A6', edge: '#042F2E', glow: true });
  regItem({ id: 'ender_eye',        name: 'Око Края',          cat: 'tools', kind: 'pearl',        stack: 16, color: '#10B981', edge: '#FACC15', glow: true });
  regItem({ id: 'wind_charge',      name: 'Заряд ветра',       cat: 'tools', kind: 'wind_charge',  stack: 64, color: '#BAE6FD', edge: '#38BDF8', glow: true });
  regItem({ id: 'firework_rocket',  name: 'Фейерверк',         cat: 'tools', kind: 'wind_charge',  stack: 64, color: '#EF4444', edge: '#F8FAFC', glow: true });
  regItem({ id: 'xp_bottle',        name: 'Пузырёк опыта',     cat: 'tools', kind: 'xp_bottle',    stack: 64, color: '#A3E635', edge: '#FEF08A', glow: true });
  regItem({ id: 'enchanted_book',   name: 'Зачарованная книга',cat: 'tools', kind: 'enchant_book', stack: 1,  color: '#A855F7', edge: '#FACC15', glow: true });
  regItem({ id: 'hearthstone',      name: 'Камень Дома',       cat: 'tools', kind: 'compass',      stack: 1,  color: '#38BDF8', edge: '#F8FAFC', glow: true });
  regItem({ id: 'totem',            name: 'Тотем бессмертия',  cat: 'tools', kind: 'totem',        stack: 1,  color: '#FACC15', edge: '#10B981', glow: true });

  // 6. FULL ARMOR SETS (60 pieces across 15 tiers!) + 6 SPECIAL ARMOR PIECES = 66 ARMOR ITEMS!
  ARMOR_TIERS.forEach(a => {
    regItem({ id: `${a.id}_helmet`,     name: `${a.adjM} шлем`,      cat: 'armor', kind: 'armor', armorSlot: 'helmet',     defense: a.def[0], stack: 1, color: a.color, edge: a.edge, glow: !!a.glow });
    regItem({ id: `${a.id}_chestplate`, name: `${a.adjM} нагрудник`, cat: 'armor', kind: 'armor', armorSlot: 'chestplate', defense: a.def[1], stack: 1, color: a.color, edge: a.edge, glow: !!a.glow });
    regItem({ id: `${a.id}_leggings`,   name: `${a.adjP} поножи`,    cat: 'armor', kind: 'armor', armorSlot: 'leggings',   defense: a.def[2], stack: 1, color: a.color, edge: a.edge, glow: !!a.glow });
    regItem({ id: `${a.id}_boots`,      name: `${a.adjP} ботинки`,   cat: 'armor', kind: 'armor', armorSlot: 'boots',      defense: a.def[3], stack: 1, color: a.color, edge: a.edge, glow: !!a.glow });
  });
  regItem({ id: 'turtle_shell', name: 'Черепаший панцирь', cat: 'armor', kind: 'armor', armorSlot: 'helmet',     defense: 4, perk: 'water', stack: 1, color: '#22C55E', edge: '#15803D' });
  regItem({ id: 'crown_king',   name: 'Корона Короля',     cat: 'armor', kind: 'armor', armorSlot: 'helmet',     defense: 5, perk: 'regen', stack: 1, color: '#FACC15', edge: '#EF4444', glow: true });
  regItem({ id: 'viking_helm',  name: 'Шлем Викинга',      cat: 'armor', kind: 'armor', armorSlot: 'helmet',     defense: 4, perk: 'might', stack: 1, color: '#94A3B8', edge: '#F8FAFC' });
  regItem({ id: 'elytra',       name: 'Элитры (Крылья)',   cat: 'armor', kind: 'armor', armorSlot: 'chestplate', defense: 5, perk: 'glide', stack: 1, color: '#94A3B8', edge: '#C084FC', glow: true });
  regItem({ id: 'knight_cape',  name: 'Плащ Паладина',     cat: 'armor', kind: 'armor', armorSlot: 'chestplate', defense: 7, perk: 'might', stack: 1, color: '#DC2626', edge: '#FACC15', glow: true });
  regItem({ id: 'slime_boots',  name: 'Слизневые ботинки', cat: 'armor', kind: 'armor', armorSlot: 'boots',      defense: 3, perk: 'jump',  stack: 1, color: '#4ADE80', edge: '#15803D', glow: true });

  // 7. FOOD & POTIONS (38)
  regItem({ id: 'apple',                  name: 'Яблоко',                cat: 'food', kind: 'food',   heal: 4,  hunger: 4,  stack: 64, color: '#EF4444', edge: '#4ADE80' });
  regItem({ id: 'golden_apple',           name: 'Золотое яблоко',        cat: 'food', kind: 'food',   heal: 12, hunger: 8,  buff: 'regen', stack: 64, color: '#FACC15', edge: '#FEF08A', glow: true });
  regItem({ id: 'enchanted_golden_apple', name: 'Зачар. золотое яблоко', cat: 'food', kind: 'food',   heal: 20, hunger: 20, buff: 'elixir', stack: 64, color: '#F59E0B', edge: '#C084FC', glow: true });
  regItem({ id: 'bread',                  name: 'Хлеб',                  cat: 'food', kind: 'food',   heal: 5,  hunger: 6,  stack: 64, color: '#D97706', edge: '#FDE68A' });
  regItem({ id: 'cooked_beef',            name: 'Жареная говядина',      cat: 'food', kind: 'food',   heal: 8,  hunger: 8,  stack: 64, color: '#9A3412', edge: '#EA580C' });
  regItem({ id: 'cooked_pork',            name: 'Жареная свинина',       cat: 'food', kind: 'food',   heal: 8,  hunger: 8,  stack: 64, color: '#B45309', edge: '#FDBA74' });
  regItem({ id: 'cooked_chicken',         name: 'Жареная курица',        cat: 'food', kind: 'food',   heal: 6,  hunger: 6,  stack: 64, color: '#D97706', edge: '#FED7AA' });
  regItem({ id: 'cooked_mutton',          name: 'Жареная баранина',      cat: 'food', kind: 'food',   heal: 7,  hunger: 7,  stack: 64, color: '#92400E', edge: '#FDBA74' });
  regItem({ id: 'cooked_cod',             name: 'Жареная треска',        cat: 'food', kind: 'food',   heal: 5,  hunger: 5,  stack: 64, color: '#B4885A', edge: '#E2E8F0' });
  regItem({ id: 'cooked_salmon',          name: 'Жареный лосось',        cat: 'food', kind: 'food',   heal: 7,  hunger: 6,  stack: 64, color: '#FB7185', edge: '#FDBA74' });
  regItem({ id: 'raw_meat',               name: 'Сырое мясо',            cat: 'food', kind: 'food',   heal: 3,  hunger: 3,  stack: 64, color: '#F87171', edge: '#FCA5A5' });
  regItem({ id: 'melon_slice',            name: 'Ломтик арбуза',         cat: 'food', kind: 'food',   heal: 3,  hunger: 3,  stack: 64, color: '#F43F5E', edge: '#4ADE80' });
  regItem({ id: 'carrot',                 name: 'Морковь',               cat: 'food', kind: 'food',   heal: 3,  hunger: 4,  stack: 64, color: '#F97316', edge: '#22C55E' });
  regItem({ id: 'golden_carrot',          name: 'Золотая морковь',       cat: 'food', kind: 'food',   heal: 9,  hunger: 10, stack: 64, color: '#FACC15', edge: '#4ADE80', glow: true });
  regItem({ id: 'potato',                 name: 'Картофель',             cat: 'food', kind: 'food',   heal: 2,  hunger: 2,  stack: 64, color: '#D4A359', edge: '#A1622C' });
  regItem({ id: 'baked_potato',           name: 'Печёный картофель',     cat: 'food', kind: 'food',   heal: 6,  hunger: 6,  stack: 64, color: '#EAB308', edge: '#92400E' });
  regItem({ id: 'beetroot',               name: 'Свёкла',                cat: 'food', kind: 'food',   heal: 2,  hunger: 2,  stack: 64, color: '#BE123C', edge: '#4ADE80' });
  regItem({ id: 'beetroot_soup',          name: 'Свекольный суп',        cat: 'food', kind: 'food',   heal: 7,  hunger: 7,  stack: 16, color: '#E11D48', edge: '#A1622C' });
  regItem({ id: 'mushroom_stew',          name: 'Тушёные грибы',         cat: 'food', kind: 'food',   heal: 7,  hunger: 7,  stack: 16, color: '#B45309', edge: '#FDE68A' });
  regItem({ id: 'rabbit_stew',            name: 'Тушёный кролик',        cat: 'food', kind: 'food',   heal: 11, hunger: 10, stack: 16, color: '#D97706', edge: '#78350F' });
  regItem({ id: 'cookie',                 name: 'Печенье',               cat: 'food', kind: 'food',   heal: 3,  hunger: 3,  stack: 64, color: '#D99B52', edge: '#451A03' });
  regItem({ id: 'cake',                   name: 'Торт',                  cat: 'food', kind: 'food',   heal: 14, hunger: 14, stack: 8,  color: '#F8FAFC', edge: '#EF4444' });
  regItem({ id: 'pumpkin_pie',            name: 'Тыквенный пирог',       cat: 'food', kind: 'food',   heal: 8,  hunger: 8,  stack: 64, color: '#EA580C', edge: '#FDE68A' });
  regItem({ id: 'sweet_berries',          name: 'Сладкие ягоды',         cat: 'food', kind: 'food',   heal: 3,  hunger: 3,  stack: 64, color: '#DC2626', edge: '#16A34A' });
  regItem({ id: 'glow_berries',           name: 'Светящиеся ягоды',      cat: 'food', kind: 'food',   heal: 4,  hunger: 4,  stack: 64, color: '#FACC15', edge: '#16A34A', glow: true });
  regItem({ id: 'honey_bottle',           name: 'Бутылочка мёда',        cat: 'food', kind: 'potion', heal: 6,  hunger: 6,  stack: 16, color: '#F59E0B', edge: '#FEF08A' });
  regItem({ id: 'chorus_fruit',           name: 'Плод хоруса (Блинк)',   cat: 'food', kind: 'chorus', heal: 4,  hunger: 4,  stack: 64, color: '#C084FC', edge: '#6B21A8', glow: true });
  regItem({ id: 'potion_heal',            name: 'Зелье лечения',         cat: 'food', kind: 'potion', heal: 14, hunger: 0,  stack: 16, color: '#F43F5E', edge: '#FDA4AF', glow: true });
  regItem({ id: 'potion_speed',           name: 'Зелье скорости',        cat: 'food', kind: 'potion', heal: 0,  buff: 'speed',    stack: 16, color: '#38BDF8', edge: '#BAE6FD', glow: true });
  regItem({ id: 'potion_strength',        name: 'Зелье силы',            cat: 'food', kind: 'potion', heal: 0,  buff: 'strength', stack: 16, color: '#A855F7', edge: '#E9D5FF', glow: true });
  regItem({ id: 'potion_regen',           name: 'Зелье регенерации',     cat: 'food', kind: 'potion', heal: 4,  buff: 'regen',    stack: 16, color: '#EC4899', edge: '#FBCFE8', glow: true });
  regItem({ id: 'potion_jump',            name: 'Зелье прыгучести',      cat: 'food', kind: 'potion', heal: 0,  buff: 'jump',     stack: 16, color: '#4ADE80', edge: '#BBF7D0', glow: true });
  regItem({ id: 'potion_fire_res',        name: 'Зелье огнестойкости',   cat: 'food', kind: 'potion', heal: 2,  buff: 'fire_res', stack: 16, color: '#FB923C', edge: '#FED7AA', glow: true });
  regItem({ id: 'potion_night_vision',    name: 'Зелье ночного зрения',  cat: 'food', kind: 'potion', heal: 0,  buff: 'speed',    stack: 16, color: '#6366F1', edge: '#C7D2FE', glow: true });
  regItem({ id: 'potion_invis',           name: 'Зелье невидимости',     cat: 'food', kind: 'potion', heal: 0,  buff: 'speed',    stack: 16, color: '#CBD5E1', edge: '#F8FAFC', glow: true });
  regItem({ id: 'potion_turtle',          name: 'Зелье Черепахи',        cat: 'food', kind: 'potion', heal: 8,  buff: 'regen',    stack: 16, color: '#10B981', edge: '#A7F3D0', glow: true });
  regItem({ id: 'potion_water_breath',    name: 'Зелье подводн. дыхания',cat: 'food', kind: 'potion', heal: 2,  buff: 'speed',    stack: 16, color: '#06B6D4', edge: '#A5F3FC', glow: true });
  regItem({ id: 'potion_elixir',          name: 'Эликсир Титана',        cat: 'food', kind: 'potion', heal: 20, buff: 'elixir',   stack: 16, color: '#FACC15', edge: '#E879F9', glow: true });

  // 8. MATERIALS, GEMS, ORES & MONSTER LOOT (58)
  regItem({ id: 'stick',              name: 'Палка',               cat: 'materials', kind: 'material', stack: 64, color: '#9A6B3A', edge: '#6B4423' });
  regItem({ id: 'coal',               name: 'Уголь',               cat: 'materials', kind: 'material', stack: 64, color: '#27272A', edge: '#52525B' });
  regItem({ id: 'charcoal',           name: 'Древесный уголь',     cat: 'materials', kind: 'material', stack: 64, color: '#3F3F46', edge: '#71717A' });
  regItem({ id: 'raw_copper',         name: 'Сырая медь',          cat: 'materials', kind: 'material', stack: 64, color: '#EA7A3E', edge: '#14B8A6' });
  regItem({ id: 'copper_ingot',       name: 'Медный слиток',       cat: 'materials', kind: 'material', stack: 64, color: '#EA7A3E', edge: '#9A3412' });
  regItem({ id: 'raw_iron',           name: 'Сырое железо',        cat: 'materials', kind: 'material', stack: 64, color: '#D6A787', edge: '#9A7057' });
  regItem({ id: 'iron_ingot',         name: 'Железный слиток',     cat: 'materials', kind: 'material', stack: 64, color: '#E2E8F0', edge: '#94A3B8' });
  regItem({ id: 'iron_nugget',        name: 'Кусочек железа',      cat: 'materials', kind: 'material', stack: 64, color: '#CBD5E1', edge: '#64748B' });
  regItem({ id: 'raw_gold',           name: 'Сырое золото',        cat: 'materials', kind: 'material', stack: 64, color: '#F59E0B', edge: '#FDE047' });
  regItem({ id: 'gold_ingot',         name: 'Золотой слиток',      cat: 'materials', kind: 'material', stack: 64, color: '#FACC15', edge: '#CA8A04' });
  regItem({ id: 'gold_nugget',        name: 'Кусочек золота',      cat: 'materials', kind: 'material', stack: 64, color: '#FDE047', edge: '#CA8A04' });
  regItem({ id: 'amethyst_shard',     name: 'Осколок аметиста',    cat: 'materials', kind: 'material', stack: 64, color: '#C084FC', edge: '#7E22CE', glow: true });
  regItem({ id: 'raw_titanium',       name: 'Сырой титан',         cat: 'materials', kind: 'material', stack: 64, color: '#94A3B8', edge: '#38BDF8' });
  regItem({ id: 'titanium_ingot',     name: 'Титановый слиток',    cat: 'materials', kind: 'material', stack: 64, color: '#E0F2FE', edge: '#64748B' });
  regItem({ id: 'diamond',            name: 'Алмаз',               cat: 'materials', kind: 'material', stack: 64, color: '#22E6F2', edge: '#06B6D4', glow: true });
  regItem({ id: 'emerald',            name: 'Изумруд',             cat: 'materials', kind: 'material', stack: 64, color: '#10E86B', edge: '#059669', glow: true });
  regItem({ id: 'ruby',               name: 'Рубин',               cat: 'materials', kind: 'material', stack: 64, color: '#F43F5E', edge: '#BE123C', glow: true });
  regItem({ id: 'redstone',           name: 'Красная пыль',        cat: 'materials', kind: 'material', stack: 64, color: '#EF4444', edge: '#991B1B' });
  regItem({ id: 'lapis',              name: 'Лазурит',             cat: 'materials', kind: 'material', stack: 64, color: '#2563EB', edge: '#1E40AF' });
  regItem({ id: 'quartz',             name: 'Незер-кварц',         cat: 'materials', kind: 'material', stack: 64, color: '#F5F2EB', edge: '#CBD5E1' });
  regItem({ id: 'netherite_scrap',    name: 'Незеритовый лом',     cat: 'materials', kind: 'material', stack: 64, color: '#6E4C41', edge: '#443028' });
  regItem({ id: 'netherite_ingot',    name: 'Незеритовый слиток',  cat: 'materials', kind: 'material', stack: 64, color: '#4B4047', edge: '#A855F7', glow: true });
  regItem({ id: 'enderite_scrap',     name: 'Эндеритовый лом',     cat: 'materials', kind: 'material', stack: 64, color: '#0F766E', edge: '#A855F7', glow: true });
  regItem({ id: 'enderite_ingot',     name: 'Эндеритовый слиток',  cat: 'materials', kind: 'material', stack: 64, color: '#14B8A6', edge: '#E879F9', glow: true });
  regItem({ id: 'prismarine_shard',   name: 'Осколок призмарина',  cat: 'materials', kind: 'material', stack: 64, color: '#2DD4BF', edge: '#0F766E' });
  regItem({ id: 'prismarine_crystal', name: 'Кристалл призмарина', cat: 'materials', kind: 'material', stack: 64, color: '#99F6E4', edge: '#14B8A6', glow: true });
  regItem({ id: 'echo_shard',         name: 'Осколок эха',         cat: 'materials', kind: 'material', stack: 64, color: '#0284C7', edge: '#0F172A', glow: true });
  regItem({ id: 'nether_star',        name: 'Звезда Незера',       cat: 'materials', kind: 'material', stack: 64, color: '#FEF08A', edge: '#38BDF8', glow: true });
  regItem({ id: 'heart_of_the_sea',   name: 'Сердце моря',         cat: 'materials', kind: 'material', stack: 64, color: '#06B6D4', edge: '#BAE6FD', glow: true });
  regItem({ id: 'dragon_scale',       name: 'Чешуя Дракона',       cat: 'materials', kind: 'material', stack: 64, color: '#3B0764', edge: '#E879F9', glow: true });
  regItem({ id: 'blaze_rod',          name: 'Стержень ифрита',     cat: 'materials', kind: 'material', stack: 64, color: '#FACC15', edge: '#EA580C', glow: true });
  regItem({ id: 'blaze_powder',       name: 'Огненный порошок',    cat: 'materials', kind: 'material', stack: 64, color: '#F97316', edge: '#FDE047', glow: true });
  regItem({ id: 'breeze_rod',         name: 'Стержень вихря',      cat: 'materials', kind: 'material', stack: 64, color: '#BAE6FD', edge: '#818CF8', glow: true });
  regItem({ id: 'slime_ball',         name: 'Сгусток слизи',       cat: 'materials', kind: 'material', stack: 64, color: '#4ADE80', edge: '#16A34A' });
  regItem({ id: 'magma_cream',        name: 'Сгусток магмы',       cat: 'materials', kind: 'material', stack: 64, color: '#F97316', edge: '#DC2626', glow: true });
  regItem({ id: 'ghast_tear',         name: 'Слеза гаста',         cat: 'materials', kind: 'material', stack: 64, color: '#E2E8F0', edge: '#38BDF8', glow: true });
  regItem({ id: 'spider_eye',         name: 'Паучий глаз',         cat: 'materials', kind: 'material', stack: 64, color: '#991B1B', edge: '#4ADE80' });
  regItem({ id: 'rotten_flesh',       name: 'Гнилая плоть',        cat: 'materials', kind: 'material', stack: 64, color: '#854D0E', edge: '#65A30D' });
  regItem({ id: 'phantom_membrane',   name: 'Мембрана фантома',    cat: 'materials', kind: 'material', stack: 64, color: '#CBD5E1', edge: '#64748B' });
  regItem({ id: 'shulker_shell',      name: 'Панцирь шалкера',     cat: 'materials', kind: 'material', stack: 64, color: '#A855F7', edge: '#6B21A8' });
  regItem({ id: 'wither_skull',       name: 'Череп Визера',        cat: 'materials', kind: 'material', stack: 64, color: '#27272A', edge: '#94A3B8' });
  regItem({ id: 'dragon_breath',      name: 'Дыхание Дракона',     cat: 'materials', kind: 'material', stack: 64, color: '#D946EF', edge: '#F5D0FE', glow: true });
  regItem({ id: 'ink_sac',            name: 'Чернильный мешок',    cat: 'materials', kind: 'material', stack: 64, color: '#1E293B', edge: '#475569' });
  regItem({ id: 'glow_ink_sac',       name: 'Светящ. чернила',     cat: 'materials', kind: 'material', stack: 64, color: '#2DD4BF', edge: '#0F766E', glow: true });
  regItem({ id: 'leather',            name: 'Кожа',                cat: 'materials', kind: 'material', stack: 64, color: '#B46936', edge: '#7C3E18' });
  regItem({ id: 'string',             name: 'Нить',                cat: 'materials', kind: 'material', stack: 64, color: '#F1F5F9', edge: '#CBD5E1' });
  regItem({ id: 'bone',               name: 'Кость',               cat: 'materials', kind: 'material', stack: 64, color: '#F8FAFC', edge: '#CBD5E1' });
  regItem({ id: 'gunpowder',          name: 'Порох',               cat: 'materials', kind: 'material', stack: 64, color: '#64748B', edge: '#334155' });
  regItem({ id: 'feather',            name: 'Перо',                cat: 'materials', kind: 'material', stack: 64, color: '#FFFFFF', edge: '#94A3B8' });
  regItem({ id: 'flint',              name: 'Кремень',             cat: 'materials', kind: 'material', stack: 64, color: '#334155', edge: '#1E293B' });
  regItem({ id: 'paper',              name: 'Бумага',              cat: 'materials', kind: 'material', stack: 64, color: '#F8FAFC', edge: '#CBD5E1' });
  regItem({ id: 'book',               name: 'Книга',               cat: 'materials', kind: 'material', stack: 64, color: '#92400E', edge: '#F8FAFC' });
  regItem({ id: 'wheat',              name: 'Пшеница',             cat: 'materials', kind: 'material', stack: 64, color: '#EAB308', edge: '#A16207' });
  regItem({ id: 'sugar',              name: 'Сахар',               cat: 'materials', kind: 'material', stack: 64, color: '#F8FAFC', edge: '#E2E8F0' });
  regItem({ id: 'egg',                name: 'Яйцо',                cat: 'materials', kind: 'material', stack: 16, color: '#FEF3C7', edge: '#D6B88D' });
  regItem({ id: 'clay_ball',          name: 'Глина',               cat: 'materials', kind: 'material', stack: 64, color: '#94A3B8', edge: '#64748B' });
  regItem({ id: 'honeycomb',          name: 'Пчелиные соты',       cat: 'materials', kind: 'material', stack: 64, color: '#F59E0B', edge: '#B45309' });
  regItem({ id: 'bamboo',             name: 'Бамбук',              cat: 'materials', kind: 'material', stack: 64, color: '#4ADE80', edge: '#15803D' });

  // 9. ALL PLACEABLE BLOCK ITEMS (98 blocks!)
  Object.values(BLOCKS).forEach(b => {
    if (b.id === 0 || b.id === 5 || b.id === 8 || b.id === 9) return;
    regItem({
      id: b.key, name: b.name, cat: 'blocks', kind: 'block',
      blockId: b.id, stack: 64, color: b.top, edge: b.side, oreColor: b.oreColor || null, glow: !!(b.emissive && b.emissive >= 0.25)
    });
  });

  /* ==================== CRAFTING & SMELTING RECIPES (190+ RECIPES!) ==================== */
  const RECIPES = [
    // Basics
    { id: 'r_planks_oak',    out: 'oak_planks',      qty: 4, ing: { oak_log: 1 },            cat: 'basics' },
    { id: 'r_planks_birch',  out: 'birch_planks',    qty: 4, ing: { birch_log: 1 },          cat: 'basics' },
    { id: 'r_planks_spruce', out: 'spruce_planks',   qty: 4, ing: { spruce_log: 1 },         cat: 'basics' },
    { id: 'r_planks_acacia', out: 'acacia_planks',   qty: 4, ing: { acacia_log: 1 },         cat: 'basics' },
    { id: 'r_sticks',        out: 'stick',           qty: 4, ing: { oak_planks: 2 },         cat: 'basics' },
    { id: 'r_sticks_sp',     out: 'stick',           qty: 4, ing: { spruce_planks: 2 },      cat: 'basics' },
    { id: 'r_sticks_bi',     out: 'stick',           qty: 4, ing: { birch_planks: 2 },       cat: 'basics' },
    { id: 'r_table',         out: 'crafting_table',  qty: 1, ing: { oak_planks: 4 },         cat: 'basics' },
    { id: 'r_furnace',       out: 'furnace',         qty: 1, ing: { cobblestone: 8 },        cat: 'basics' },
    { id: 'r_chest',         out: 'chest',           qty: 1, ing: { oak_planks: 8 },         cat: 'basics' },
    { id: 'r_barrel',        out: 'barrel',          qty: 1, ing: { spruce_planks: 6 },      cat: 'basics' },
    { id: 'r_anvil',         out: 'anvil',           qty: 1, ing: { iron_ingot: 6 },         cat: 'basics' },
    { id: 'r_ench_table',    out: 'enchanting_table',qty: 1, ing: { obsidian: 4, diamond: 2, book: 1 }, cat: 'basics' },
    { id: 'r_beacon',        out: 'beacon',          qty: 1, ing: { glass: 5, obsidian: 3, nether_star: 1 }, cat: 'basics' },
    { id: 'r_torch',         out: 'torch',           qty: 4, ing: { coal: 1, stick: 1 },     cat: 'basics' },
    { id: 'r_lantern',       out: 'lantern',         qty: 2, ing: { torch: 1, iron_ingot: 2 }, cat: 'basics' },
    { id: 'r_bed',           out: 'bed_block',       qty: 1, ing: { wool_white: 3, oak_planks: 3 }, cat: 'basics' },
    { id: 'r_tnt',           out: 'tnt',             qty: 1, ing: { gunpowder: 4, sand: 4 }, cat: 'basics' },
    { id: 'r_stone_bricks',  out: 'stone_bricks',    qty: 4, ing: { cobblestone: 4 },        cat: 'basics' },
    { id: 'r_book',          out: 'book',            qty: 1, ing: { paper: 3, leather: 1 },  cat: 'basics' },
    { id: 'r_bookshelf',     out: 'bookshelf',       qty: 1, ing: { oak_planks: 6, leather: 2 }, cat: 'basics' },
    { id: 'r_bread',         out: 'bread',           qty: 2, ing: { wheat: 3 },              cat: 'basics' },
    { id: 'r_iron_nugget',   out: 'iron_nugget',     qty: 9, ing: { iron_ingot: 1 },         cat: 'basics' },
    { id: 'r_gold_nugget',   out: 'gold_nugget',     qty: 9, ing: { gold_ingot: 1 },         cat: 'basics' },
    { id: 'r_jack',          out: 'jack_o_lantern',  qty: 1, ing: { pumpkin: 1, torch: 1 },  cat: 'basics' },

    // Smelting / Furnace
    { id: 's_copper',        out: 'copper_ingot',    qty: 1, ing: { raw_copper: 1, coal: 1 }, cat: 'smelt', furnace: true },
    { id: 's_iron',          out: 'iron_ingot',      qty: 1, ing: { raw_iron: 1, coal: 1 },   cat: 'smelt', furnace: true },
    { id: 's_gold',          out: 'gold_ingot',      qty: 1, ing: { raw_gold: 1, coal: 1 },   cat: 'smelt', furnace: true },
    { id: 's_titanium',      out: 'titanium_ingot',  qty: 1, ing: { raw_titanium: 1, coal: 1 }, cat: 'smelt', furnace: true },
    { id: 's_netherite',     out: 'netherite_ingot', qty: 1, ing: { netherite_scrap: 2, gold_ingot: 2 }, cat: 'smelt', furnace: true },
    { id: 's_enderite',      out: 'enderite_ingot',  qty: 1, ing: { enderite_scrap: 2, diamond: 2 }, cat: 'smelt', furnace: true },
    { id: 's_glass',         out: 'glass',           qty: 2, ing: { sand: 2, coal: 1 },       cat: 'smelt', furnace: true },
    { id: 's_stone',         out: 'stone',           qty: 2, ing: { cobblestone: 2, coal: 1 }, cat: 'smelt', furnace: true },
    { id: 's_charcoal',      out: 'charcoal',        qty: 2, ing: { oak_log: 2 },             cat: 'smelt', furnace: true },
    { id: 's_beef',          out: 'cooked_beef',     qty: 2, ing: { raw_meat: 2, coal: 1 },   cat: 'smelt', furnace: true },
    { id: 's_potato',        out: 'baked_potato',    qty: 2, ing: { potato: 2, coal: 1 },     cat: 'smelt', furnace: true },
    { id: 's_gapple',        out: 'golden_apple',    qty: 1, ing: { apple: 1, gold_ingot: 4 }, cat: 'smelt' },
    { id: 's_egapple',       out: 'enchanted_golden_apple', qty: 1, ing: { golden_apple: 1, gold_block: 2 }, cat: 'smelt' },
    { id: 's_gcarrot',       out: 'golden_carrot',   qty: 1, ing: { carrot: 1, gold_ingot: 2 }, cat: 'smelt' },
    { id: 's_pot_heal',      out: 'potion_heal',     qty: 2, ing: { melon_slice: 2, redstone: 1 }, cat: 'smelt' },
    { id: 's_pot_spd',       out: 'potion_speed',    qty: 2, ing: { sugar: 2, redstone: 1 },  cat: 'smelt' },
    { id: 's_pot_str',       out: 'potion_strength', qty: 2, ing: { blaze_powder: 1, redstone: 1 }, cat: 'smelt' },
    { id: 's_pot_elixir',    out: 'potion_elixir',   qty: 1, ing: { potion_heal: 1, potion_strength: 1, diamond: 1 }, cat: 'smelt' },

    // Special Weapons & Staves
    { id: 'r_bow',           out: 'bow',             qty: 1, ing: { stick: 3, string: 3 }, cat: 'weapons' },
    { id: 'r_crossbow',      out: 'crossbow',        qty: 1, ing: { stick: 3, string: 2, iron_ingot: 2 }, cat: 'weapons' },
    { id: 'r_arrows',        out: 'arrow',           qty: 8, ing: { stick: 2, feather: 1, cobblestone: 1 }, cat: 'weapons' },
    { id: 'r_f_arrows',      out: 'fire_arrow',      qty: 8, ing: { arrow: 8, coal: 1 }, cat: 'weapons' },
    { id: 'r_trident',       out: 'trident',         qty: 1, ing: { diamond: 3, iron_ingot: 2, lapis: 2 }, cat: 'weapons' },
    { id: 'r_shield',        out: 'shield',          qty: 1, ing: { oak_planks: 6, iron_ingot: 1 }, cat: 'weapons' },
    { id: 'r_mace_heavy',    out: 'mace_heavy',      qty: 1, ing: { breeze_rod: 2, iron_block: 1, diamond: 2 }, cat: 'weapons' },
    { id: 'r_katana',        out: 'katana_shadow',   qty: 1, ing: { obsidian: 3, amethyst_shard: 2, netherite_ingot: 1 }, cat: 'weapons' },
    { id: 'r_dragon_blade',  out: 'dragon_blade',    qty: 1, ing: { dragon_scale: 4, enderite_ingot: 2, stick: 1 }, cat: 'weapons' },
    { id: 'r_fire_staff',    out: 'fire_staff',      qty: 1, ing: { blaze_rod: 2, ruby: 2, gold_ingot: 2 }, cat: 'weapons' },
    { id: 'r_ice_staff',     out: 'ice_staff',       qty: 1, ing: { stick: 2, diamond: 2, ice: 4 }, cat: 'weapons' },
    { id: 'r_bolt_staff',    out: 'lightning_staff', qty: 1, ing: { copper_ingot: 4, amethyst_shard: 3, diamond: 2 }, cat: 'weapons' },
    { id: 'r_fire_charge',   out: 'fire_charge',     qty: 4, ing: { gunpowder: 1, coal: 1, blaze_powder: 1 }, cat: 'weapons' },

    // Special Tools & Gear
    { id: 'r_flint',         out: 'flint_and_steel', qty: 1, ing: { iron_ingot: 1, coal: 1 }, cat: 'tools' },
    { id: 'r_shears',        out: 'shears',          qty: 1, ing: { iron_ingot: 2 }, cat: 'tools' },
    { id: 'r_bucket',        out: 'bucket_empty',    qty: 1, ing: { iron_ingot: 3 }, cat: 'tools' },
    { id: 'r_compass',       out: 'compass',         qty: 1, ing: { iron_ingot: 4, redstone: 1 }, cat: 'tools' },
    { id: 'r_clock',         out: 'clock',           qty: 1, ing: { gold_ingot: 4, redstone: 1 }, cat: 'tools' },
    { id: 'r_spyglass',      out: 'spyglass',        qty: 1, ing: { copper_ingot: 2, amethyst_shard: 1 }, cat: 'tools' },
    { id: 'r_ender_eye',     out: 'ender_eye',       qty: 2, ing: { ender_pearl: 2, blaze_powder: 1 }, cat: 'tools' },
    { id: 'r_wind_charge',   out: 'wind_charge',     qty: 4, ing: { breeze_rod: 1, feather: 2 }, cat: 'tools' },
    { id: 'r_firework',      out: 'firework_rocket', qty: 4, ing: { gunpowder: 1, paper: 1 }, cat: 'tools' },
    { id: 'r_hearthstone',   out: 'hearthstone',     qty: 1, ing: { diamond: 1, lapis: 4, cobblestone: 4 }, cat: 'tools' },
    { id: 'r_totem',         out: 'totem',           qty: 1, ing: { gold_ingot: 4, emerald: 2 }, cat: 'tools' },

    // Special Armor
    { id: 'r_crown',         out: 'crown_king',      qty: 1, ing: { gold_ingot: 5, ruby: 2, diamond: 1 }, cat: 'armor' },
    { id: 'r_viking',        out: 'viking_helm',     qty: 1, ing: { iron_ingot: 5, bone: 2 }, cat: 'armor' },
    { id: 'r_elytra',        out: 'elytra',          qty: 1, ing: { phantom_membrane: 6, ender_pearl: 2, diamond: 2 }, cat: 'armor' },
    { id: 'r_knight_cape',   out: 'knight_cape',     qty: 1, ing: { wool_red: 6, gold_ingot: 3, iron_ingot: 3 }, cat: 'armor' },
    { id: 'r_slime_boots',   out: 'slime_boots',     qty: 1, ing: { slime_ball: 6, iron_boots: 1 }, cat: 'armor' },

    // Storage Blocks
    { id: 'r_copper_blk',    out: 'copper_block',    qty: 1, ing: { copper_ingot: 9 }, cat: 'blocks' },
    { id: 'r_iron_blk',      out: 'iron_block',      qty: 1, ing: { iron_ingot: 9 }, cat: 'blocks' },
    { id: 'r_gold_blk',      out: 'gold_block',      qty: 1, ing: { gold_ingot: 9 }, cat: 'blocks' },
    { id: 'r_ame_blk',       out: 'amethyst_block',  qty: 1, ing: { amethyst_shard: 4 }, cat: 'blocks' },
    { id: 'r_tit_blk',       out: 'titanium_block',  qty: 1, ing: { titanium_ingot: 9 }, cat: 'blocks' },
    { id: 'r_dia_blk',       out: 'diamond_block',   qty: 1, ing: { diamond: 9 }, cat: 'blocks' },
    { id: 'r_eme_blk',       out: 'emerald_block',   qty: 1, ing: { emerald: 9 }, cat: 'blocks' },
    { id: 'r_ruby_blk',      out: 'ruby_block',      qty: 1, ing: { ruby: 9 }, cat: 'blocks' },
    { id: 'r_neth_blk',      out: 'netherite_block', qty: 1, ing: { netherite_ingot: 9 }, cat: 'blocks' },
    { id: 'r_end_blk',       out: 'enderite_block',  qty: 1, ing: { enderite_ingot: 9 }, cat: 'blocks' }
  ];

  // Auto-generate ALL 12 tiers of Swords, Pickaxes, Axes, Shovels, Hoes!
  TIERS.forEach(t => {
    if (t.id === 'netherite') {
      RECIPES.push({ id: `r_${t.id}_sword`,   out: 'netherite_sword',   qty: 1, ing: { diamond_sword: 1, netherite_ingot: 1 },   cat: 'weapons' });
      RECIPES.push({ id: `r_${t.id}_pickaxe`, out: 'netherite_pickaxe', qty: 1, ing: { diamond_pickaxe: 1, netherite_ingot: 1 }, cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_axe`,     out: 'netherite_axe',     qty: 1, ing: { diamond_axe: 1, netherite_ingot: 1 },     cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_shovel`,  out: 'netherite_shovel',  qty: 1, ing: { diamond_shovel: 1, netherite_ingot: 1 },  cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_hoe`,     out: 'netherite_hoe',     qty: 1, ing: { diamond_hoe: 1, netherite_ingot: 1 },     cat: 'tools' });
    } else if (t.id === 'enderite') {
      RECIPES.push({ id: `r_${t.id}_sword`,   out: 'enderite_sword',    qty: 1, ing: { netherite_sword: 1, enderite_ingot: 1 },   cat: 'weapons' });
      RECIPES.push({ id: `r_${t.id}_pickaxe`, out: 'enderite_pickaxe',  qty: 1, ing: { netherite_pickaxe: 1, enderite_ingot: 1 }, cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_axe`,     out: 'enderite_axe',      qty: 1, ing: { netherite_axe: 1, enderite_ingot: 1 },     cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_shovel`,  out: 'enderite_shovel',   qty: 1, ing: { netherite_shovel: 1, enderite_ingot: 1 },  cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_hoe`,     out: 'enderite_hoe',      qty: 1, ing: { netherite_hoe: 1, enderite_ingot: 1 },     cat: 'tools' });
    } else {
      RECIPES.push({ id: `r_${t.id}_sword`,   out: `${t.id}_sword`,   qty: 1, ing: { [t.mat]: 2, stick: 1 }, cat: 'weapons' });
      RECIPES.push({ id: `r_${t.id}_pickaxe`, out: `${t.id}_pickaxe`, qty: 1, ing: { [t.mat]: 3, stick: 2 }, cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_axe`,     out: `${t.id}_axe`,     qty: 1, ing: { [t.mat]: 3, stick: 2 }, cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_shovel`,  out: `${t.id}_shovel`,  qty: 1, ing: { [t.mat]: 1, stick: 2 }, cat: 'tools' });
      RECIPES.push({ id: `r_${t.id}_hoe`,     out: `${t.id}_hoe`,     qty: 1, ing: { [t.mat]: 2, stick: 2 }, cat: 'tools' });
    }
  });

  // Auto-generate Battleaxes, Daggers, Spears, Hammers, Scythes recipes
  ['iron', 'gold', 'diamond', 'emerald', 'netherite', 'enderite'].forEach(tid => {
    const t = TIER_BY_ID[tid];
    RECIPES.push({ id: `r_${tid}_baxe`, out: `${tid}_battleaxe`, qty: 1, ing: { [t.mat]: 4, stick: 2 }, cat: 'weapons' });
  });
  ['stone', 'iron', 'gold', 'diamond', 'ruby', 'netherite'].forEach(tid => {
    const t = TIER_BY_ID[tid];
    RECIPES.push({ id: `r_${tid}_dag`, out: `${tid}_dagger`, qty: 1, ing: { [t.mat]: 1, stick: 1 }, cat: 'weapons' });
  });
  ['wood', 'copper', 'iron', 'diamond', 'netherite', 'enderite'].forEach(tid => {
    const t = TIER_BY_ID[tid];
    RECIPES.push({ id: `r_${tid}_spr`, out: `${tid}_spear`, qty: 1, ing: { [t.mat]: 2, stick: 2 }, cat: 'weapons' });
  });
  ['stone', 'iron', 'gold', 'diamond', 'obsidian', 'netherite'].forEach(tid => {
    const t = TIER_BY_ID[tid];
    RECIPES.push({ id: `r_${tid}_ham`, out: `${tid}_hammer`, qty: 1, ing: { [t.mat]: 5, stick: 2 }, cat: 'weapons' });
  });
  ['iron', 'diamond', 'netherite', 'enderite'].forEach(tid => {
    const t = TIER_BY_ID[tid];
    RECIPES.push({ id: `r_${tid}_scy`, out: `${tid}_scythe`, qty: 1, ing: { [t.mat]: 3, stick: 2 }, cat: 'weapons' });
  });

  // Auto-generate ALL 15 tiers of Armor (Helmet, Chestplate, Leggings, Boots)
  ARMOR_TIERS.forEach(a => {
    if (a.id === 'netherite') {
      RECIPES.push({ id: `r_${a.id}_helm`,  out: 'netherite_helmet',     qty: 1, ing: { diamond_helmet: 1, netherite_ingot: 1 },     cat: 'armor' });
      RECIPES.push({ id: `r_${a.id}_chest`, out: 'netherite_chestplate', qty: 1, ing: { diamond_chestplate: 1, netherite_ingot: 1 }, cat: 'armor' });
      RECIPES.push({ id: `r_${a.id}_legs`,  out: 'netherite_leggings',   qty: 1, ing: { diamond_leggings: 1, netherite_ingot: 1 },   cat: 'armor' });
      RECIPES.push({ id: `r_${a.id}_boots`, out: 'netherite_boots',      qty: 1, ing: { diamond_boots: 1, netherite_ingot: 1 },      cat: 'armor' });
    } else if (a.id === 'enderite') {
      RECIPES.push({ id: `r_${a.id}_helm`,  out: 'enderite_helmet',      qty: 1, ing: { netherite_helmet: 1, enderite_ingot: 1 },     cat: 'armor' });
      RECIPES.push({ id: `r_${a.id}_chest`, out: 'enderite_chestplate',  qty: 1, ing: { netherite_chestplate: 1, enderite_ingot: 1 }, cat: 'armor' });
      RECIPES.push({ id: `r_${a.id}_legs`,  out: 'enderite_leggings',    qty: 1, ing: { netherite_leggings: 1, enderite_ingot: 1 },   cat: 'armor' });
      RECIPES.push({ id: `r_${a.id}_boots`, out: 'enderite_boots',       qty: 1, ing: { netherite_boots: 1, enderite_ingot: 1 },      cat: 'armor' });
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
    zombie:   { id: 'zombie',   name: 'Зомби',    hostile: true,  hp: 22, speed: 2.9, dmg: 3,  drop: 'iron_ingot',  dropQty: 1, drop2: 'rotten_flesh', body: '#2563EB', head: '#4E8A42', leg: '#1E3A8A', h: 1.9, w: 0.65 },
    skeleton: { id: 'skeleton', name: 'Скелет',   hostile: true,  hp: 20, speed: 3.1, dmg: 3.5,drop: 'bone',        dropQty: 2, drop2: 'arrow', body: '#CBD5E1', head: '#E2E8F0', leg: '#94A3B8', h: 1.9, w: 0.6 },
    creeper:  { id: 'creeper',  name: 'Крипер',   hostile: true,  hp: 20, speed: 3.0, dmg: 9,  drop: 'gunpowder',   dropQty: 2, body: '#36A83A', head: '#2B8E2E', leg: '#1F6E22', h: 1.75, w: 0.62, explodes: true },
    enderman: { id: 'enderman', name: 'Эндермен', hostile: true,  hp: 36, speed: 4.0, dmg: 5.5,drop: 'ender_pearl', dropQty: 1, drop2: 'dragon_scale', body: '#18181B', head: '#27272A', leg: '#09090B', h: 2.65, w: 0.6, eye: '#D946EF' }
  };

  /* ==================== PIXEL-ART SVG ICON GENERATOR FOR ALL 380+ ITEMS ==================== */
  const _svgCache = Object.create(null);

  function getItemSvg(itemId) {
    if (!itemId) return '';
    if (_svgCache[itemId]) return _svgCache[itemId];
    const it = ITEMS[itemId];
    if (!it) return '';
    const c = it.color || '#CBD5E1';
    const e = it.edge || '#64748B';
    const gl = it.glow ? `<circle cx="16" cy="16" r="13" fill="${c}" opacity="0.24"/>` : '';
    let svg = '';

    if (it.kind === 'block') {
      const blk = BLOCKS[it.blockId] || {};
      const top = blk.top || c;
      const left = blk.side || e;
      const right = blk.bot || e;
      if (blk.key === 'lantern') {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <path d="M13 5 H19 M16 5 V9" stroke="#94A3B8" stroke-width="2" fill="none"/>
          <rect x="9" y="9" width="14" height="17" rx="2" fill="#334155" stroke="#0F172A" stroke-width="1.4"/>
          <rect x="11.5" y="12" width="9" height="11" rx="1" fill="#FDE047"/>
          <rect x="13" y="14" width="6" height="6" fill="#FFFFFF" opacity="0.5"/>
        </svg>`;
      } else if (blk.isTorch) {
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
    } else if (it.kind === 'dagger') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <polygon points="23,7 25,9 16,18 14,16" fill="${c}" stroke="${e}" stroke-width="1.3" stroke-linejoin="round"/>
        <line x1="11" y1="15" x2="17" y2="21" stroke="${e}" stroke-width="2.6" stroke-linecap="round"/>
        <line x1="13" y1="19" x2="8" y2="24" stroke="#7C4D25" stroke-width="3.2" stroke-linecap="round"/>
      </svg>`;
    } else if (it.kind === 'battleaxe') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <line x1="6" y1="26" x2="24" y2="8" stroke="#7C4D25" stroke-width="3.4" stroke-linecap="square"/>
        <path d="M12 6 C18 4, 24 7, 26 14 L21 15 L14 10 Z" fill="${c}" stroke="${e}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M16 14 L25 18 C24 23, 20 26, 15 24 L14 19 Z" fill="${c}" stroke="${e}" stroke-width="1.3" stroke-linejoin="round"/>
      </svg>`;
    } else if (it.kind === 'warhammer') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <line x1="7" y1="25" x2="20" y2="12" stroke="#7C4D25" stroke-width="3.6" stroke-linecap="square"/>
        <polygon points="14,7 21,4 28,11 21,18 14,11" fill="${c}" stroke="${e}" stroke-width="1.6" stroke-linejoin="round"/>
      </svg>`;
    } else if (it.kind === 'spear') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <line x1="5" y1="27" x2="21" y2="11" stroke="#8A5A2F" stroke-width="3" stroke-linecap="round"/>
        <polygon points="27,5 23,14 18,9" fill="${c}" stroke="${e}" stroke-width="1.3" stroke-linejoin="round"/>
      </svg>`;
    } else if (it.kind === 'scythe') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <line x1="7" y1="26" x2="22" y2="8" stroke="#7C4D25" stroke-width="3" stroke-linecap="round"/>
        <path d="M22 7 C13 4, 6 9, 5 17 C10 13, 16 11, 22 12 Z" fill="${c}" stroke="${e}" stroke-width="1.4" stroke-linejoin="round"/>
      </svg>`;
    } else if (it.kind === 'staff_fire' || it.kind === 'staff_ice' || it.kind === 'staff_bolt') {
      svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
        <line x1="6" y1="26" x2="20" y2="12" stroke="#6B4423" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="23" cy="9" r="5.5" fill="${c}" stroke="${e}" stroke-width="1.6"/>
        <circle cx="22" cy="8" r="2.2" fill="#FFFFFF" opacity="0.7"/>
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
      if (itemId === 'elytra') {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <path d="M15 7 C8 8, 4 15, 6 26 C11 24, 14 19, 15 14 Z" fill="${c}" stroke="${e}" stroke-width="1.5"/>
          <path d="M17 7 C24 8, 28 15, 26 26 C21 24, 18 19, 17 14 Z" fill="${c}" stroke="${e}" stroke-width="1.5"/>
        </svg>`;
      } else if (itemId === 'crown_king') {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <polygon points="5,23 5,11 11,16 16,8 21,16 27,11 27,23" fill="${c}" stroke="#92400E" stroke-width="1.5" stroke-linejoin="round"/>
          <circle cx="16" cy="18" r="2.2" fill="${e}"/>
        </svg>`;
      } else if (it.armorSlot === 'helmet') {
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
    } else if (it.kind === 'food' || it.kind === 'potion' || it.kind === 'chorus' || it.kind === 'xp_bottle') {
      if (it.kind === 'potion' || it.kind === 'xp_bottle') {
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
      if (itemId.includes('ingot')) {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <polygon points="5,18 11,11 27,13 21,21" fill="${c}" stroke="${e}" stroke-width="1.5" stroke-linejoin="round"/>
          <polygon points="5,18 21,21 21,25 5,22" fill="${e}"/>
        </svg>`;
      } else if (itemId === 'diamond' || itemId === 'emerald' || itemId === 'ruby' || itemId === 'lapis' || itemId.includes('shard') || itemId.includes('crystal')) {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <polygon points="16,4 27,13 16,28 5,13" fill="${c}" stroke="${e}" stroke-width="1.6" stroke-linejoin="round"/>
          <polygon points="16,4 21,13 16,28 11,13" fill="#FFFFFF" opacity="0.28"/>
        </svg>`;
      } else if (itemId === 'nether_star') {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <polygon points="16,3 20,12 29,16 20,20 16,29 12,20 3,16 12,12" fill="${c}" stroke="${e}" stroke-width="1.5"/>
        </svg>`;
      } else if (itemId === 'stick' || itemId.includes('arrow') || itemId === 'bone' || itemId.includes('rod') || itemId === 'bamboo') {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <line x1="7" y1="25" x2="25" y2="7" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
          <circle cx="25" cy="7" r="2.5" fill="${e}"/>
        </svg>`;
      } else if (itemId.startsWith('bucket')) {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <polygon points="7,10 25,10 22,26 10,26" fill="#CBD5E1" stroke="#475569" stroke-width="1.6"/>
          <ellipse cx="16" cy="10" rx="9" ry="3.2" fill="${c}" stroke="#475569" stroke-width="1.4"/>
        </svg>`;
      } else if (itemId === 'book' || itemId === 'enchanted_book') {
        svg = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${gl}
          <rect x="7" y="5" width="18" height="22" rx="2" fill="${c}" stroke="${e}" stroke-width="1.8"/>
          <rect x="10" y="9" width="12" height="3" fill="${e}" opacity="0.85"/>
          <line x1="10" y1="16" x2="22" y2="16" stroke="#FFFFFF" stroke-width="1.4" opacity="0.7"/>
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

  /* ==================== DEFAULT PERSISTENT STATE (STRICTLY EMPTY START!) ==================== */
  function createDefaultState() {
    return {
      starterVersion: 2,
      seed: 202607,
      gameMode: 'survival', // 'survival' | 'creative'
      pos: { x: 4.5, y: 24, z: 4.5, yaw: 0.4, pitch: -0.1 },
      hp: 20,
      hunger: 20,
      xp: 0,
      level: 1,
      timeOfDay: 0.22, // 0..1 (0.25 = noon)
      selectedSlot: 0,
      hotbar: [null, null, null, null, null, null, null, null, null],
      bag: [],
      armor: {
        helmet: null,
        chestplate: null,
        leggings: null,
        boots: null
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
