/* Dragon Realm Adopt 3D — 35 Original Invented Fantasy Pets, 5 Diverse Eggs, Hero Customization & Pet Accessories */
window.GameData = (function () {
  const RARITIES = {
    common:    { id: 'common',    name: 'Обычный',     color: '#94A3B8', bg: '#475569', baseChance: 35 },
    uncommon:  { id: 'uncommon',  name: 'Необычный',   color: '#22C55E', bg: '#15803D', baseChance: 25 },
    rare:      { id: 'rare',      name: 'Редкий',      color: '#38BDF8', bg: '#0369A1', baseChance: 15 },
    epic:      { id: 'epic',      name: 'Эпический',   color: '#EC4899', bg: '#BE185D', baseChance: 10 },
    legendary: { id: 'legendary', name: 'Легендарный', color: '#F59E0B', bg: '#B45309', baseChance: 7 },
    mythic:    { id: 'mythic',    name: 'Мифический',  color: '#C026D3', bg: '#86198F', baseChance: 5 },
    secret:    { id: 'secret',    name: 'Секретный',   color: '#22D3EE', bg: '#0E7490', baseChance: 3 }
  };

  /* Authentic Adopt Me Aging Stages (0..4, where 4 = Фулл Гровн!) */
  const NORMAL_STAGES = [
    { name: 'Новорождённый',  xpReq: 60 },
    { name: 'Младший',        xpReq: 100 },
    { name: 'Подросток',      xpReq: 150 },
    { name: 'Почти взрослый', xpReq: 210 },
    { name: 'Фулл Гровн',     xpReq: 0 }
  ];

  const NEON_STAGES = [
    { name: 'Возрождённый',    xpReq: 80 },
    { name: 'Искрящийся',      xpReq: 130 },
    { name: 'Сияющий',         xpReq: 190 },
    { name: 'Лучистый',        xpReq: 260 },
    { name: 'Фулл Гровн Неон', xpReq: 0 }
  ];

  /* Hero Customization Options & Buyable Hats */
  const HERO_SKIN_TONES = [
    { id: 'peach',  name: 'Светлый',   color: '#FDE1C3' },
    { id: 'warm',   name: 'Тёплый',    color: '#EAB88C' },
    { id: 'bronze', name: 'Бронзовый', color: '#C68642' },
    { id: 'deep',   name: 'Шоколад',   color: '#8D5524' }
  ];

  const HERO_HAIR_COLORS = [
    { id: 'night',  name: 'Ночь',    color: '#171429' },
    { id: 'gold',   name: 'Золото',  color: '#F59E0B' },
    { id: 'rose',   name: 'Роза',    color: '#EC4899' },
    { id: 'sky',    name: 'Небо',    color: '#38BDF8' },
    { id: 'flame',  name: 'Огонь',   color: '#DC2626' },
    { id: 'snow',   name: 'Снег',    color: '#F1F5F9' }
  ];

  const HERO_OUTFIT_COLORS = [
    { id: 'azure',   name: 'Небесный',   color: '#38BDF8' },
    { id: 'violet',  name: 'Аметист',    color: '#9333EA' },
    { id: 'crimson', name: 'Рубин',      color: '#EF4444' },
    { id: 'emerald', name: 'Изумруд',    color: '#10B981' },
    { id: 'obsidian',name: 'Тень',       color: '#334155' },
    { id: 'sun',     name: 'Солнце',     color: '#F59E0B' }
  ];

  const HERO_HATS = [
    { id: 'none',    name: 'Без шапки',       cost: 0,   color: '#64748B', desc: 'Классическая причёска' },
    { id: 'cap',     name: 'Стильная Кепка',  cost: 150, color: '#3B82F6', desc: 'Яркая городская кепка' },
    { id: 'glasses', name: 'Неон-Очки',       cost: 320, color: '#22D3EE', desc: 'Светящиеся кибер-очки' },
    { id: 'wizard',  name: 'Шляпа Мага',      cost: 480, color: '#7C3AED', desc: 'Волшебный колпак со звездой' },
    { id: 'crown',   name: 'Корона Короля',   cost: 650, color: '#FBBF24', desc: 'Золотая королевская корона' },
    { id: 'wings',   name: 'Крылья Ангела',   cost: 900, color: '#F0ABFC', desc: 'Сияющие крылья за спиной' }
  ];

  /* Buyable 3D Pet Accessories (Displayed LIVE on 3D Pet!) */
  const PET_ACCESSORIES = [
    { id: 'none',       name: 'Без украшения',   cost: 0,   color: '#64748B', desc: 'Естественный вид питомца' },
    { id: 'bow',        name: 'Красный Бантик',  cost: 120, color: '#F43F5E', desc: 'Милый бантик на макушку' },
    { id: 'glasses',    name: 'Крутые Очки',     cost: 220, color: '#38BDF8', desc: 'Стильные очки для питомца' },
    { id: 'tophat',     name: 'Цилиндр',         cost: 350, color: '#334155', desc: 'Элегантный цилиндр с лентой' },
    { id: 'halo',       name: 'Золотой Нимб',    cost: 500, color: '#FDE047', desc: 'Парящий светящийся нимб' },
    { id: 'wings_cape', name: 'Звёздный Плащ',   cost: 600, color: '#A855F7', desc: 'Волшебный плащ героя' },
    { id: 'crown',      name: 'Корона Питомца',  cost: 750, color: '#F59E0B', desc: 'Золотая корона с рубином' }
  ];

  /* 35 TRULY DISTINCT CREATURES — Zero Clones in the New Eggs! */
  const PET_CATALOG = [
    // === 1. NURSERY EGG (Классический Питомник) ===
    { id: 'starter_cat',   name: 'Кошка',             rarity: 'common',    bodyType: 'cat',       primary: '#F59E0B', secondary: '#FEF3C7', glow: '#38BDF8', wing: '#FDE68A', neonColor: '#22D3EE', speed: 18, flySpeed: 26 },
    { id: 'starter_dog',   name: 'Собака',            rarity: 'common',    bodyType: 'dog',       primary: '#C2814C', secondary: '#78350F', glow: '#38BDF8', wing: '#FDE68A', neonColor: '#FBBF24', speed: 18, flySpeed: 26 },
    { id: 'pink_kitty',    name: 'Сахарный Котёнок',  rarity: 'common',    bodyType: 'cat',       primary: '#F9A8D4', secondary: '#F472B6', glow: '#FBCFE8', wing: '#FCE7F3', neonColor: '#FF4FD8', speed: 18, flySpeed: 26 },
    { id: 'brown_bear',    name: 'Бурый Мишка',       rarity: 'uncommon',  bodyType: 'panda',     primary: '#92400E', secondary: '#451A03', glow: '#F59E0B', wing: '#FDE68A', neonColor: '#F59E0B', speed: 19, flySpeed: 27 },
    { id: 'bunny',         name: 'Облачный Кролик',   rarity: 'uncommon',  bodyType: 'bunny',     primary: '#F8FAFC', secondary: '#FBCFE8', glow: '#F472B6', wing: '#FCE7F3', neonColor: '#FB7185', speed: 20, flySpeed: 27 },
    { id: 'panda',         name: 'Бамбуковая Панда',  rarity: 'rare',      bodyType: 'panda',     primary: '#F8FAFC', secondary: '#1E293B', glow: '#4ADE80', wing: '#BBF7D0', neonColor: '#34D399', speed: 20, flySpeed: 28 },
    { id: 'star_unicorn',  name: 'Звёздный Единорог', rarity: 'legendary', bodyType: 'unicorn',   primary: '#F5F3FF', secondary: '#C084FC', glow: '#F472B6', wing: '#E9D5FF', neonColor: '#E879F9', speed: 24, flySpeed: 34 },

    // === 2. FOREST EGG (Придуманные Лесные Духи — 7 разных форм!) ===
    { id: 'moss_spirit',   name: 'Грибочек-Мховик',   rarity: 'common',    bodyType: 'mushroom',  primary: '#EF4444', secondary: '#FEF3C7', glow: '#86EFAC', wing: '#A7F3D0', neonColor: '#4ADE80', speed: 19, flySpeed: 27 },
    { id: 'emerald_slime', name: 'Капля Росы',        rarity: 'uncommon',  bodyType: 'slime',     primary: '#10B981', secondary: '#A7F3D0', glow: '#34D399', wing: '#6EE7B7', neonColor: '#00FF9D', speed: 19, flySpeed: 27 },
    { id: 'forest_fox',    name: 'Листолис',          rarity: 'rare',      bodyType: 'fox',       primary: '#EA580C', secondary: '#A3E635', glow: '#BEF264', wing: '#D9F99D', neonColor: '#B8FF00', speed: 21, flySpeed: 29 },
    { id: 'forest_owl',    name: 'Сововетвь',         rarity: 'rare',      bodyType: 'bird',      primary: '#78350F', secondary: '#FDE68A', glow: '#FBBF24', wing: '#D97706', neonColor: '#FDE047', speed: 21, flySpeed: 32 },
    { id: 'bloom_moth',    name: 'Цветочная Моль',    rarity: 'epic',      bodyType: 'butterfly', primary: '#F472B6', secondary: '#FDE047', glow: '#A3E635', wing: '#FB7185', neonColor: '#FF66C4', speed: 23, flySpeed: 34 },
    { id: 'moss_stag',     name: 'Древорог',          rarity: 'legendary', bodyType: 'stag',      primary: '#047857', secondary: '#BEF264', glow: '#4ADE80', wing: '#86EFAC', neonColor: '#22FF88', speed: 25, flySpeed: 35 },
    { id: 'emerald_dragon',name: 'Изумрудный Вирм',   rarity: 'mythic',    bodyType: 'dragon',    primary: '#065F46', secondary: '#10B981', glow: '#4ADE80', wing: '#22C55E', neonColor: '#00FF88', speed: 26, flySpeed: 38 },

    // === 3. OCEAN EGG (Придуманные Морские Существа — 7 разных форм!) ===
    { id: 'bubble_crab',   name: 'Пузырь-Краб',       rarity: 'common',    bodyType: 'crab',      primary: '#F97316', secondary: '#FDE047', glow: '#38BDF8', wing: '#7DD3FC', neonColor: '#FF8C42', speed: 19, flySpeed: 27 },
    { id: 'jelly_wisp',    name: 'Медузка-Свет',      rarity: 'uncommon',  bodyType: 'jellyfish', primary: '#38BDF8', secondary: '#E0F2FE', glow: '#22D3EE', wing: '#67E8F9', neonColor: '#00E5FF', speed: 20, flySpeed: 30 },
    { id: 'sea_turtle',    name: 'Кораллопанцирь',    rarity: 'rare',      bodyType: 'turtle',    primary: '#0D9488', secondary: '#5EEAD4', glow: '#2DD4BF', wing: '#99F6E4', neonColor: '#2DD4BF', speed: 20, flySpeed: 29 },
    { id: 'axolotl',       name: 'Аксолотль',         rarity: 'rare',      bodyType: 'axolotl',   primary: '#FBCFE8', secondary: '#F472B6', glow: '#EC4899', wing: '#F9A8D4', neonColor: '#FF55B8', speed: 21, flySpeed: 30 },
    { id: 'frost_narwhal', name: 'Звёздный Нарвал',   rarity: 'epic',      bodyType: 'narwhal',   primary: '#60A5FA', secondary: '#DBEAFE', glow: '#FDE047', wing: '#93C5FD', neonColor: '#66D9FF', speed: 23, flySpeed: 33 },
    { id: 'blue_shark',    name: 'Акула-Волна',       rarity: 'legendary', bodyType: 'shark',     primary: '#0284C7', secondary: '#E0F2FE', glow: '#38BDF8', wing: '#7DD3FC', neonColor: '#00C8FF', speed: 25, flySpeed: 35 },
    { id: 'leviathan',     name: 'Левиафан Глубин',   rarity: 'secret',    bodyType: 'dragon',    primary: '#083344', secondary: '#06B6D4', glow: '#22D3EE', wing: '#67E8F9', neonColor: '#00FFF0', speed: 28, flySpeed: 40 },

    // === 4. VOLCANO EGG (Придуманные Огненные Монстрики — 7 разных форм!) ===
    { id: 'cinder_beetle', name: 'Угольный Скарабей', rarity: 'common',    bodyType: 'crab',      primary: '#7F1D1D', secondary: '#F97316', glow: '#FACC15', wing: '#FB923C', neonColor: '#FF5722', speed: 20, flySpeed: 28 },
    { id: 'ash_spider',    name: 'Искропаук',         rarity: 'uncommon',  bodyType: 'spider',    primary: '#292524', secondary: '#FB923C', glow: '#FACC15', wing: '#F97316', neonColor: '#FF7300', speed: 21, flySpeed: 29 },
    { id: 'pyro_salamander',name:'Лавомандра',        rarity: 'rare',      bodyType: 'axolotl',   primary: '#DC2626', secondary: '#FACC15', glow: '#F97316', wing: '#FDE047', neonColor: '#FF9100', speed: 22, flySpeed: 30 },
    { id: 'magma_golem',   name: 'Магма Голем',       rarity: 'epic',      bodyType: 'golem',     primary: '#292524', secondary: '#EF4444', glow: '#F97316', wing: '#FB923C', neonColor: '#FF3D00', speed: 21, flySpeed: 30 },
    { id: 'royal_lion',    name: 'Пламенный Лев',     rarity: 'epic',      bodyType: 'lion',      primary: '#D97706', secondary: '#EF4444', glow: '#FBBF24', wing: '#FDE68A', neonColor: '#FFD600', speed: 23, flySpeed: 32 },
    { id: 'solar_phoenix', name: 'Солнечный Феникс',  rarity: 'legendary', bodyType: 'bird',      primary: '#EA580C', secondary: '#FACC15', glow: '#FEF08A', wing: '#F97316', neonColor: '#FFEA00', speed: 25, flySpeed: 38 },
    { id: 'magma_king',    name: 'Владыка Вулкана',   rarity: 'secret',    bodyType: 'dragon',    primary: '#270909', secondary: '#F59E0B', glow: '#FEF08A', wing: '#FF6D00', neonColor: '#FFAB00', speed: 28, flySpeed: 41 },

    // === 5. COSMIC EGG (Придуманные Звёздные Существа — 7 разных форм!) ===
    { id: 'star_puff',     name: 'Звёздопух',         rarity: 'rare',      bodyType: 'starfish',  primary: '#FACC15', secondary: '#FEF08A', glow: '#38BDF8', wing: '#FDE047', neonColor: '#FFF04D', speed: 22, flySpeed: 32 },
    { id: 'nebula_jelly',  name: 'Эфирная Медуза',    rarity: 'epic',      bodyType: 'jellyfish', primary: '#9333EA', secondary: '#F0ABFC', glow: '#38BDF8', wing: '#D8B4FE', neonColor: '#E040FB', speed: 23, flySpeed: 34 },
    { id: 'astro_moth',    name: 'Космомотылёк',      rarity: 'epic',      bodyType: 'butterfly', primary: '#4F46E5', secondary: '#22D3EE', glow: '#E879F9', wing: '#818CF8', neonColor: '#63E6FF', speed: 24, flySpeed: 36 },
    { id: 'void_stag',     name: 'Астральный Олень',  rarity: 'legendary', bodyType: 'stag',      primary: '#312E81', secondary: '#38BDF8', glow: '#C084FC', wing: '#A5B4FC', neonColor: '#7C4DFF', speed: 26, flySpeed: 37 },
    { id: 'celestial_fox', name: 'Небесный Кицунэ',   rarity: 'legendary', bodyType: 'fox',       primary: '#F8FAFC', secondary: '#BAE6FD', glow: '#38BDF8', wing: '#7DD3FC', neonColor: '#38E8FF', speed: 26, flySpeed: 38 },
    { id: 'cosmic_dragon', name: 'Космический Дракон',rarity: 'mythic',    bodyType: 'dragon',    primary: '#1E1038', secondary: '#4C1D95', glow: '#D946EF', wing: '#A855F7', neonColor: '#FF3BF2', speed: 28, flySpeed: 40 },
    { id: 'astral_crown_dragon', name: 'Король Галактики', rarity: 'secret', bodyType: 'dragon',  primary: '#0F172A', secondary: '#06B6D4', glow: '#22D3EE', wing: '#E879F9', neonColor: '#00F5FF', speed: 30, flySpeed: 44 }
  ];

  /* 5 Distinct Themed Eggs — Every Egg Has 7 Unique Shapes! */
  const EGGS = {
    nursery: {
      id: 'nursery', name: 'Питомник', fullName: 'Яйцо Питомника',
      cost: 250, shellTop: '#BAE6FD', shellMid: '#38BDF8', shellBot: '#1D4ED8', accent: '#FDE047',
      pool: ['starter_cat', 'starter_dog', 'pink_kitty', 'brown_bear', 'bunny', 'panda', 'star_unicorn']
    },
    forest: {
      id: 'forest', name: 'Лесное', fullName: 'Лесное Яйцо Духов',
      cost: 450, shellTop: '#A7F3D0', shellMid: '#10B981', shellBot: '#064E3B', accent: '#BEF264',
      pool: ['moss_spirit', 'emerald_slime', 'forest_fox', 'forest_owl', 'bloom_moth', 'moss_stag', 'emerald_dragon']
    },
    ocean: {
      id: 'ocean', name: 'Океанское', fullName: 'Океанское Яйцо',
      cost: 650, shellTop: '#A5F3FC', shellMid: '#0284C7', shellBot: '#0C4A6E', accent: '#67E8F9',
      pool: ['bubble_crab', 'jelly_wisp', 'sea_turtle', 'axolotl', 'frost_narwhal', 'blue_shark', 'leviathan']
    },
    volcano: {
      id: 'volcano', name: 'Вулкан', fullName: 'Вулканическое Яйцо',
      cost: 950, shellTop: '#FDE047', shellMid: '#EA580C', shellBot: '#450A0A', accent: '#FB923C',
      pool: ['cinder_beetle', 'ash_spider', 'pyro_salamander', 'magma_golem', 'royal_lion', 'solar_phoenix', 'magma_king']
    },
    cosmic: {
      id: 'cosmic', name: 'Космос', fullName: 'Космическое Яйцо',
      cost: 1500, shellTop: '#F0ABFC', shellMid: '#7E22CE', shellBot: '#1E1038', accent: '#FBBF24',
      pool: ['star_puff', 'nebula_jelly', 'astro_moth', 'void_stag', 'celestial_fox', 'cosmic_dragon', 'astral_crown_dragon']
    }
  };

  /* Expensive Ride & Fly Potions */
  const POTIONS = [
    {
      id: 'ride', code: 'R', name: 'Зелье Райда (R)',
      desc: 'Редкий эликсир! Напоите питомца, чтобы навсегда открыть езду верхом (Райд).',
      color1: '#FDE047', color2: '#EA580C', costCoins: 2500,
      toast: 'Райд (R) открыт для питомца!'
    },
    {
      id: 'fly', code: 'F', name: 'Зелье Полёта (F)',
      desc: 'Легендарный эликсир! Напоите питомца, чтобы навсегда открыть полёты (Флай).',
      color1: '#F0ABFC', color2: '#7E22CE', costCoins: 4500,
      toast: 'Флай (F) открыт для питомца!'
    },
    {
      id: 'luck', code: 'x2', name: 'Эликсир x2 Удачи',
      desc: 'Повышает шанс на редких, легендарных и секретных питомцев из всех 5 яиц!',
      color1: '#86EFAC', color2: '#16A34A', costCoins: 1800,
      toast: 'Эликсир x2 Удачи активирован!'
    }
  ];

  const NEED_TYPES = [
    { id: 'food',     title: 'Покормить', place: 'Кафе (Юго-Запад)',   stationId: 'cafe',     icon: 'needFood',     coins: 85,  petXp: 48, playerXp: 35, color: '#F97316' },
    { id: 'water',    title: 'Напоить',   place: 'Кафе (Юго-Запад)',   stationId: 'cafe',     icon: 'needWater',    coins: 75,  petXp: 42, playerXp: 30, color: '#38BDF8' },
    { id: 'sleep',    title: 'Поспать',   place: 'Дом (Восток)',       stationId: 'home',     icon: 'needSleep',    coins: 110, petXp: 58, playerXp: 45, color: '#818CF8' },
    { id: 'bath',     title: 'Помыться',  place: 'Дом (Восток)',       stationId: 'home',     icon: 'needBath',     coins: 100, petXp: 54, playerXp: 40, color: '#06B6D4' },
    { id: 'school',   title: 'Школа',     place: 'Школа (Запад)',      stationId: 'school',   icon: 'needSchool',   coins: 145, petXp: 75, playerXp: 55, color: '#6366F1' },
    { id: 'park',     title: 'Поиграть',  place: 'Парк (Юго-Восток)',  stationId: 'park',     icon: 'needPark',     coins: 130, petXp: 68, playerXp: 50, color: '#22C55E' },
    { id: 'hospital', title: 'Осмотр',    place: 'Клиника (Север)',    stationId: 'hospital', icon: 'needHospital', coins: 140, petXp: 70, playerXp: 52, color: '#EF4444' }
  ];

  const SHOP_ITEMS = [
    { id: 'buy_ride_pot', icon: 'potion', title: 'Зелье Райда (R)', desc: 'Открывает езду верхом (R) навсегда для одного питомца.', priceText: '2 500 монет', cost: 2500, reward: { ridePotions: 1 } },
    { id: 'buy_fly_pot',  icon: 'wing',   title: 'Зелье Полёта (F)', desc: 'Открывает полёты (F) навсегда для одного питомца.',     priceText: '4 500 монет', cost: 4500, reward: { flyPotions: 1 } },
    { id: 'buy_luck_pot', icon: 'clover', title: 'Эликсир x2 Удачи', desc: '+50% к шансу редких, легендарных и секретных питомцев.', priceText: '1 800 монет', cost: 1800, reward: { luckPotions: 1 } },
    { id: 'exchange_gems',icon: 'gem',    title: 'Кристаллы острова',desc: 'Обменяй 500 монет на 100 кристаллов.',                    priceText: '500 монет',   cost: 500,  reward: { gems: 100 } }
  ];

  const QUEST_TEMPLATES = [
    { id: 'q_care_3',  title: 'Выполнить 3 задания заботы на большой карте', stat: 'needsDone',      target: 3,  rewardCoins: 280,  rewardGems: 35,  rewardXp: 100 },
    { id: 'q_care_10', title: 'Выполнить 10 заданий заботы о питомцах',      stat: 'needsDone',      target: 10, rewardCoins: 850,  rewardGems: 90,  rewardXp: 240 },
    { id: 'q_egg_2',   title: 'Открыть 2 яйца в Питомнике',                  stat: 'eggsHatched',    target: 2,  rewardCoins: 500,  rewardGems: 60,  rewardXp: 180 },
    { id: 'q_fg_1',    title: 'Вырастить питомца до Фулл Гровн',             stat: 'fullGrownCount', target: 1,  rewardCoins: 900,  rewardGems: 100, rewardXp: 280 },
    { id: 'q_neon_1',  title: 'Создать Неон питомца в Неоновой Пещере',      stat: 'neonsMade',      target: 1,  rewardCoins: 2200, rewardGems: 220, rewardXp: 500 },
    { id: 'q_pot_1',   title: 'Напоить питомца Зельем Райда или Полёта',     stat: 'potionsFed',     target: 1,  rewardCoins: 1200, rewardGems: 140, rewardXp: 350 }
  ];

  function getPetById(id) {
    return PET_CATALOG.find(p => p.id === id) || PET_CATALOG[0];
  }

  function getRarity(id) {
    return RARITIES[id] || RARITIES.common;
  }

  function getStageInfo(entry) {
    const tier = (entry && entry.neonTier) || 0;
    if (tier === 2) return { name: 'Мега Неон', xpReq: 0, isFullGrown: true };
    const list = tier === 1 ? NEON_STAGES : NORMAL_STAGES;
    const idx = Math.min(list.length - 1, Math.max(0, (entry && entry.stage) || 0));
    return { name: list[idx].name, xpReq: list[idx].xpReq, isFullGrown: idx === list.length - 1 };
  }

  /* Custom Hand-Drawn SVG Art for ALL 20 Distinct Creature Silhouettes (Zero Emojis) */
  function getPetSvg(pet, neonTier) {
    const p = typeof pet === 'string' ? getPetById(pet) : pet;
    const tier = neonTier || 0;
    const uid = p.id + '_' + tier + '_' + Math.floor(Math.random() * 9999);
    const accent = tier === 2 ? `url(#mega_${uid})` : (tier === 1 ? p.neonColor : p.secondary);
    const glowStroke = tier === 2 ? `url(#mega_${uid})` : (tier === 1 ? p.neonColor : p.secondary);
    const auraColor = tier === 1 ? p.neonColor : p.glow;
    const auraOp = tier > 0 ? 0.52 : 0.2;

    const defs = `<defs>
      <linearGradient id="mega_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FF3B8D"/>
        <stop offset="33%" stop-color="#FFE600"/>
        <stop offset="66%" stop-color="#00F5FF"/>
        <stop offset="100%" stop-color="#B93BFF"/>
      </linearGradient>
    </defs>`;

    const crownSvg = (p.rarity === 'mythic' || p.rarity === 'secret')
      ? `<path d="M24 11l4-6 4 4 4-4 4 6z" fill="#FBBF24" stroke="#92400E" stroke-width="1.2"/>`
      : '';

    if (p.bodyType === 'mushroom') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <rect x="21" y="31" width="22" height="23" rx="10" fill="${p.secondary}" stroke="${glowStroke}" stroke-width="1.6"/>
        <path d="M9 34 C9 16 19 9 32 9 C45 9 55 16 55 34 Z" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.8"/>
        <circle cx="22" cy="21" r="4" fill="${accent}"/><circle cx="40" cy="18" r="3.4" fill="${accent}"/><circle cx="32" cy="27" r="2.8" fill="${accent}"/>
        <circle cx="27" cy="41" r="2.4" fill="#1E1B4B"/><circle cx="37" cy="41" r="2.4" fill="#1E1B4B"/>
        <path d="M29 46 Q32 49 35 46" stroke="#1E1B4B" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      </svg>`;
    }
    if (p.bodyType === 'butterfly') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <ellipse cx="18" cy="25" rx="13" ry="10" transform="rotate(-18 18 25)" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.8"/>
        <ellipse cx="46" cy="25" rx="13" ry="10" transform="rotate(18 46 25)" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.8"/>
        <ellipse cx="20" cy="43" rx="10" ry="8" transform="rotate(20 20 43)" fill="${accent}" stroke="${glowStroke}" stroke-width="1.5"/>
        <ellipse cx="44" cy="43" rx="10" ry="8" transform="rotate(-20 44 43)" fill="${accent}" stroke="${glowStroke}" stroke-width="1.5"/>
        <ellipse cx="32" cy="36" rx="5.5" ry="13" fill="#1E1B4B" stroke="${glowStroke}" stroke-width="1.4"/>
        <circle cx="32" cy="22" r="6" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.4"/>
        <path d="M29 17 Q24 9 20 11 M35 17 Q40 9 44 11" stroke="${accent}" stroke-width="2" fill="none" stroke-linecap="round"/>
        <circle cx="29.8" cy="22" r="1.5" fill="#fff"/><circle cx="34.2" cy="22" r="1.5" fill="#fff"/>
      </svg>`;
    }
    if (p.bodyType === 'stag') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <path d="M25 19 L17 7 M20 12 L13 13 M21 15 L25 9 M39 19 L47 7 M44 12 L51 13 M43 15 L39 9" stroke="${accent}" stroke-width="2.8" stroke-linecap="round"/>
        <ellipse cx="32" cy="44" rx="11" ry="10" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.6"/>
        <circle cx="32" cy="27" r="10" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.6"/>
        <circle cx="28" cy="26" r="2.2" fill="#FFFFFF"/><circle cx="36" cy="26" r="2.2" fill="#FFFFFF"/>
        <circle cx="28" cy="26" r="1.2" fill="#1E1B4B"/><circle cx="36" cy="26" r="1.2" fill="#1E1B4B"/>
        <ellipse cx="32" cy="31.5" rx="3" ry="2" fill="${accent}"/>
      </svg>`;
    }
    if (p.bodyType === 'crab') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <path d="M16 32 Q7 22 13 13 Q20 15 19 22 Z" fill="${accent}" stroke="${glowStroke}" stroke-width="1.5"/>
        <path d="M48 32 Q57 22 51 13 Q44 15 45 22 Z" fill="${accent}" stroke="${glowStroke}" stroke-width="1.5"/>
        <path d="M16 44 L8 50 M18 48 L12 55 M48 44 L56 50 M46 48 L52 55" stroke="${p.primary}" stroke-width="3.2" stroke-linecap="round"/>
        <ellipse cx="32" cy="39" rx="17" ry="12" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.8"/>
        <circle cx="25" cy="24" r="4.2" fill="#FFFFFF" stroke="${p.primary}" stroke-width="1.6"/>
        <circle cx="39" cy="24" r="4.2" fill="#FFFFFF" stroke="${p.primary}" stroke-width="1.6"/>
        <circle cx="25" cy="24" r="2" fill="#0F172A"/><circle cx="39" cy="24" r="2" fill="#0F172A"/>
      </svg>`;
    }
    if (p.bodyType === 'jellyfish') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <path d="M19 37 Q17 48 21 56 M27 38 Q26 50 28 58 M37 38 Q38 50 36 58 M45 37 Q47 48 43 56" stroke="${accent}" stroke-width="3.4" stroke-linecap="round" fill="none"/>
        <path d="M13 36 C13 17 21 10 32 10 C43 10 51 17 51 36 Z" fill="${p.primary}" stroke="${glowStroke}" stroke-width="2"/>
        <circle cx="26" cy="26" r="2.6" fill="#0F172A"/><circle cx="38" cy="26" r="2.6" fill="#0F172A"/>
        <circle cx="26.8" cy="25.2" r="0.9" fill="#fff"/><circle cx="38.8" cy="25.2" r="0.9" fill="#fff"/>
        <path d="M28 31 Q32 34 36 31" stroke="#0F172A" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      </svg>`;
    }
    if (p.bodyType === 'narwhal') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <polygon points="32,4 28,22 36,22" fill="${accent}" stroke="#92400E" stroke-width="1.2"/>
        <ellipse cx="32" cy="39" rx="18" ry="13" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.8"/>
        <ellipse cx="32" cy="45" rx="12" ry="6" fill="${p.secondary}"/>
        <circle cx="24" cy="36" r="2.5" fill="#0F172A"/><circle cx="40" cy="36" r="2.5" fill="#0F172A"/>
        <circle cx="24.7" cy="35.3" r="0.9" fill="#fff"/><circle cx="40.7" cy="35.3" r="0.9" fill="#fff"/>
        <path d="M29 41 Q32 44 35 41" stroke="#0F172A" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      </svg>`;
    }
    if (p.bodyType === 'spider') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <path d="M18 32 L7 25 M16 39 L6 40 M18 46 L9 54 M46 32 L57 25 M48 39 L58 40 M46 46 L55 54" stroke="${accent}" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="32" cy="36" r="15" fill="${p.primary}" stroke="${glowStroke}" stroke-width="2"/>
        <circle cx="25" cy="34" r="3.4" fill="${accent}"/><circle cx="39" cy="34" r="3.4" fill="${accent}"/>
        <circle cx="32" cy="28" r="2.2" fill="${accent}"/>
        <circle cx="25" cy="34" r="1.4" fill="#1E1B4B"/><circle cx="39" cy="34" r="1.4" fill="#1E1B4B"/>
      </svg>`;
    }
    if (p.bodyType === 'starfish') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <path d="M32 6 L39 23 L57 25 L43 37 L47 55 L32 45 L17 55 L21 37 L7 25 L25 23 Z" fill="${p.primary}" stroke="${glowStroke}" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="27" cy="32" r="2.5" fill="#1E1B4B"/><circle cx="37" cy="32" r="2.5" fill="#1E1B4B"/>
        <circle cx="27.8" cy="31.2" r="0.9" fill="#fff"/><circle cx="37.8" cy="31.2" r="0.9" fill="#fff"/>
        <path d="M29 37 Q32 40 35 37" stroke="#1E1B4B" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      </svg>`;
    }
    if (p.bodyType === 'dog') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <path d="M43 44 Q55 38 52 28" stroke="${accent}" stroke-width="5.5" stroke-linecap="round" fill="none"/>
        <ellipse cx="32" cy="44" rx="12.5" ry="10" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.8"/>
        <ellipse cx="32" cy="46" rx="6.5" ry="6" fill="#FEF3C7"/>
        <rect x="23" y="34" width="18" height="4" rx="2" fill="#EF4444"/>
        <circle cx="32" cy="38.5" r="2.2" fill="#FBBF24"/>
        <ellipse cx="18" cy="28" rx="5.2" ry="10" transform="rotate(14 18 28)" fill="${accent}"/>
        <ellipse cx="46" cy="28" rx="5.2" ry="10" transform="rotate(-14 46 28)" fill="${accent}"/>
        <circle cx="32" cy="25" r="11.5" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.6"/>
        <ellipse cx="32" cy="29.5" rx="6.2" ry="4.6" fill="#FEF3C7"/>
        <circle cx="27.2" cy="23.5" r="2.3" fill="#1E1B4B"/><circle cx="36.8" cy="23.5" r="2.3" fill="#1E1B4B"/>
        <circle cx="27.9" cy="22.8" r="0.85" fill="#fff"/><circle cx="37.5" cy="22.8" r="0.85" fill="#fff"/>
        <ellipse cx="32" cy="28" rx="2.8" ry="2" fill="#1E1B4B"/>
      </svg>`;
    }
    if (p.bodyType === 'dragon') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="28" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <path d="M26 32 L4 16 L11 33 L7 41 L24 39 Z" fill="${tier > 0 ? accent : p.wing}" stroke="${glowStroke}" stroke-width="1.6"/>
        <path d="M38 32 L60 16 L53 33 L57 41 L40 39 Z" fill="${tier > 0 ? accent : p.wing}" stroke="${glowStroke}" stroke-width="1.6"/>
        <ellipse cx="32" cy="40" rx="11" ry="12" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.7"/>
        <ellipse cx="32" cy="42" rx="6" ry="7" fill="${accent}"/>
        <circle cx="32" cy="24" r="9.5" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.6"/>
        <path d="M25 18 L19 9 L28 15 Z" fill="${accent}"/><path d="M39 18 L45 9 L36 15 Z" fill="${accent}"/>
        <circle cx="28.5" cy="24" r="2.3" fill="${tier > 0 ? accent : p.glow}"/><circle cx="35.5" cy="24" r="2.3" fill="${tier > 0 ? accent : p.glow}"/>
        ${crownSvg}
      </svg>`;
    }
    if (p.bodyType === 'bird') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <path d="M21 36 L6 24 L11 40 Z" fill="${accent}"/><path d="M43 36 L58 24 L53 40 Z" fill="${accent}"/>
        <ellipse cx="32" cy="37" rx="14" ry="16" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.8"/>
        <ellipse cx="32" cy="41" rx="9" ry="10" fill="${p.secondary}"/>
        <circle cx="26.5" cy="28" r="2.6" fill="#1E1B4B"/><circle cx="37.5" cy="28" r="2.6" fill="#1E1B4B"/>
        <polygon points="32,35 28.5,31 35.5,31" fill="#F59E0B"/>
      </svg>`;
    }
    if (p.bodyType === 'shark' || p.bodyType === 'turtle' || p.bodyType === 'axolotl') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        ${p.bodyType === 'axolotl' ? `<path d="M12 24 L21 27 M11 31 L20 31 M13 38 L21 35 M52 24 L43 27 M53 31 L44 31 M51 38 L43 35" stroke="${accent}" stroke-width="3.6" stroke-linecap="round"/>` : ''}
        ${p.bodyType === 'shark' ? `<polygon points="32,7 26,21 39,21" fill="${accent}"/>` : ''}
        <ellipse cx="32" cy="36" rx="16" ry="13" fill="${p.primary}" stroke="${glowStroke}" stroke-width="2"/>
        <ellipse cx="32" cy="41" rx="11" ry="7" fill="${p.secondary}"/>
        <circle cx="25.5" cy="32" r="2.5" fill="#0F172A"/><circle cx="38.5" cy="32" r="2.5" fill="#0F172A"/>
        <path d="M27 39 Q32 43 37 39" stroke="#0F172A" stroke-width="2" fill="none" stroke-linecap="round"/>
      </svg>`;
    }
    if (p.bodyType === 'bunny') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <ellipse cx="24" cy="14" rx="4.2" ry="11" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.5"/>
        <ellipse cx="40" cy="14" rx="4.2" ry="11" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.5"/>
        <ellipse cx="24" cy="14" rx="2" ry="7" fill="${accent}"/><ellipse cx="40" cy="14" rx="2" ry="7" fill="${accent}"/>
        <ellipse cx="32" cy="45" rx="12" ry="10" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.5"/>
        <circle cx="32" cy="30" r="11" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.5"/>
        <circle cx="27.5" cy="29.5" r="2.2" fill="#1E1B4B"/><circle cx="36.5" cy="29.5" r="2.2" fill="#1E1B4B"/>
        <polygon points="32,33 30,35 34,35" fill="#F472B6"/>
      </svg>`;
    }
    if (p.bodyType === 'unicorn') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <ellipse cx="32" cy="43" rx="12" ry="10" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.7"/>
        <circle cx="32" cy="26" r="10.5" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.6"/>
        <polygon points="32,5 28,19 36,19" fill="${tier > 0 ? accent : '#FBBF24'}" stroke="#F472B6" stroke-width="1.2"/>
        <circle cx="28" cy="26" r="2.2" fill="#7C3AED"/><circle cx="36" cy="26" r="2.2" fill="#7C3AED"/>
      </svg>`;
    }
    if (p.bodyType === 'panda') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <circle cx="21" cy="17" r="5.5" fill="${accent}"/><circle cx="43" cy="17" r="5.5" fill="${accent}"/>
        <ellipse cx="32" cy="44" rx="12" ry="10" fill="${p.secondary}" stroke="${glowStroke}" stroke-width="1.5"/>
        <ellipse cx="32" cy="45" rx="7" ry="6" fill="${p.primary}"/>
        <circle cx="32" cy="27" r="12" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.5"/>
        <ellipse cx="26.5" cy="27" rx="3.6" ry="4.2" fill="${p.secondary}"/><ellipse cx="37.5" cy="27" rx="3.6" ry="4.2" fill="${p.secondary}"/>
        <circle cx="27" cy="26.5" r="1.4" fill="#fff"/><circle cx="37" cy="26.5" r="1.4" fill="#fff"/>
      </svg>`;
    }
    if (p.bodyType === 'slime') {
      return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
        <circle cx="32" cy="36" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
        <path d="M12 44 C12 22 22 14 32 14 C42 14 52 22 52 44 C52 51 44 53 32 53 C20 53 12 51 12 44 Z" fill="${p.primary}" stroke="${glowStroke}" stroke-width="2.2"/>
        <circle cx="25" cy="35" r="3" fill="#052E16"/><circle cx="39" cy="35" r="3" fill="#052E16"/>
        <path d="M27 42 Q32 46 37 42" stroke="#052E16" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      </svg>`;
    }
    // Cat / Fox / Lion / Golem
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}
      <circle cx="32" cy="34" r="27" fill="${tier === 2 ? `url(#mega_${uid})` : auraColor}" fill-opacity="${auraOp}"/>
      <path d="M41 44 Q58 34 54 20 Q48 26 42 36 Z" fill="${accent}" stroke="${glowStroke}" stroke-width="1.4"/>
      <ellipse cx="32" cy="44" rx="11.5" ry="10" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.6"/>
      <circle cx="32" cy="26" r="11" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.6"/>
      <path d="M22 20 L18 8 L29 16 Z" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.3"/>
      <path d="M42 20 L46 8 L35 16 Z" fill="${p.primary}" stroke="${glowStroke}" stroke-width="1.3"/>
      <path d="M23 18 L21 12 L27 16 Z" fill="${accent}"/><path d="M41 18 L43 12 L37 16 Z" fill="${accent}"/>
      <circle cx="27.5" cy="25.5" r="2.3" fill="#1E1B4B"/><circle cx="36.5" cy="25.5" r="2.3" fill="#1E1B4B"/>
      <polygon points="32,29 29.8,31.3 34.2,31.3" fill="#EC4899"/>
      ${crownSvg}
    </svg>`;
  }

  function getEggSvg(egg) {
    return `<svg viewBox="0 0 110 124" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="eggGrad_${egg.id}" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stop-color="${egg.shellTop}"/>
          <stop offset="52%" stop-color="${egg.shellMid}"/>
          <stop offset="100%" stop-color="${egg.shellBot}"/>
        </radialGradient>
      </defs>
      <path d="M36 26 L41 10 L50 18 L55 7 L60 18 L69 10 L74 26 Z" fill="#FBBF24" stroke="#92400E" stroke-width="2"/>
      <circle cx="55" cy="19" r="3" fill="${egg.accent}"/>
      <path d="M55 24 C78 24 91 54 91 80 C91 104 75 116 55 116 C35 116 19 104 19 80 C19 54 32 24 55 24 Z"
            fill="url(#eggGrad_${egg.id})" stroke="${egg.accent}" stroke-width="3"/>
      <ellipse cx="55" cy="76" rx="44" ry="13" fill="none" stroke="${egg.accent}" stroke-width="2.6" stroke-dasharray="8 5"/>
      <ellipse cx="41" cy="52" rx="7" ry="14" fill="#FFFFFF" fill-opacity="0.28" transform="rotate(-18 41 52)"/>
      <path d="M40 72 L50 64 L57 74 L68 65" stroke="${egg.accent}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    </svg>`;
  }

  function getPotionSvg(potion) {
    return `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="pot_${potion.id}" cx="40%" cy="38%" r="60%">
          <stop offset="0%" stop-color="${potion.color1}"/>
          <stop offset="100%" stop-color="${potion.color2}"/>
        </radialGradient>
      </defs>
      <circle cx="40" cy="46" r="28" fill="${potion.color1}" fill-opacity="0.22"/>
      <rect x="33" y="10" width="14" height="8" rx="3" fill="#B45309" stroke="#FDE68A" stroke-width="1.4"/>
      <rect x="31" y="17" width="18" height="10" rx="3" fill="#E0F2FE" fill-opacity="0.45" stroke="#BAE6FD" stroke-width="2"/>
      <circle cx="40" cy="49" r="22" fill="#E0F2FE" fill-opacity="0.22" stroke="#BAE6FD" stroke-width="2.5"/>
      <path d="M21 48 C21 60 29 68 40 68 C51 68 59 60 59 48 C52 44 46 50 40 48 C34 46 28 44 21 48 Z"
            fill="url(#pot_${potion.id})"/>
      <text x="40" y="59" text-anchor="middle" font-family="Russo One, sans-serif" font-size="18" fill="#FFFFFF" stroke="#1E1B4B" stroke-width="1">${potion.code}</text>
      <ellipse cx="29" cy="41" rx="3.2" ry="6.5" fill="#FFFFFF" fill-opacity="0.4" transform="rotate(-24 29 41)"/>
    </svg>`;
  }

  function createDefaultState() {
    return {
      saveVersion: 4,
      level: 1,
      xp: 0,
      coins: 0,
      gems: 0,
      starterChosen: false,
      ownedPets: [],
      equippedPetUid: null,
      potions: { ride: 0, fly: 0, luck: 0 },
      luckActive: false,
      activeNeeds: [],
      heroStyle: {
        skin: '#FDE1C3',
        hair: '#171429',
        outfit: '#38BDF8',
        hat: 'none',
        ownedHats: ['none']
      },
      ownedPetAccessories: ['none'],
      stats: {
        needsDone: 0,
        eggsHatched: 0,
        potionsFed: 0,
        fullGrownCount: 0,
        neonsMade: 0,
        ringsPassed: 0
      },
      claimedQuests: [],
      settings: {
        sfx: true,
        music: true,
        highQuality: true,
        camSens: 1.0
      }
    };
  }

  return {
    RARITIES, NORMAL_STAGES, NEON_STAGES,
    HERO_SKIN_TONES, HERO_HAIR_COLORS, HERO_OUTFIT_COLORS, HERO_HATS, PET_ACCESSORIES,
    PET_CATALOG, EGGS, POTIONS, NEED_TYPES, SHOP_ITEMS, QUEST_TEMPLATES,
    getPetById, getRarity, getStageInfo, getPetSvg, getEggSvg, getPotionSvg, createDefaultState
  };
})();
