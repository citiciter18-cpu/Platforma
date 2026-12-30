(function(){
  var GAME_URL='https://citiciter18-cpu.github.io/Platforma/';
  var pageUrl=window.location.href.split('#')[0];
  document.querySelectorAll('[data-game-link]').forEach(function(a){a.href=GAME_URL;});
  document.querySelectorAll('[data-site-link]').forEach(function(el){el.textContent=pageUrl;});

  var GAMES=[
    {i:'🔫',t:'Шутер от первого лица',n:'AceStrike 3D',d:'23 пушки, 7 ножей с трюками, скины и кейсы! Собирай арсенал, открывай инвентарь как в Standoff и торгуй на рынке игроков.',c:['23 оружия','7 ножей','Рынок','Онлайн'],g:'linear-gradient(90deg,#f5a524,#ffcf6b)',a:'В бой →'},
    {i:'🐉',t:'3D-мир • Adopt',n:'Драконий Край 3D',d:'Большой 3D-остров, 35 питомцев, 5 яиц, Неон-Пещера, Бутик Стиля и полёты на драконах!',c:['35 питомцев','Драконы','Мега-неон','Онлайн'],g:'linear-gradient(90deg,#a78bfa,#f472b6)',a:'Играть →'},
    {i:'💎',t:'50 локаций • Huge Pet Simulator',n:'PS99 3D',d:'50 локаций за барьерами, 50 яиц на подиумах, 3D-ховерборды, геймпасы, HUGE и TITANIC!',c:['50 зон','Ховерборды','TITANIC'],g:'linear-gradient(90deg,#4cc2ff,#2dd4bf)',a:'Играть →'},
    {i:'🎣',t:'Новинка • Рыбалка от первого лица',n:'Рыбалка 3D',d:'Огромное лесное озеро: 100 удочек, 3000 видов рыб, лодки и вываживание рыб-монстров!',c:['Новинка','100 удочек','3000 рыб','5 лодок'],g:'linear-gradient(90deg,#34d399,#a3e635)',a:'На рыбалку →'},
    {i:'🏎️',t:'3D-гонки • Дрифт',n:'Мега Драйв 3D',d:'Гоняй по 3D-мегаполису и Серпантину: дрифти, прыгай с трамплинов, жги нитро и собирай гараж авто!',c:['Дрифт','Нитро','Гараж'],g:'linear-gradient(90deg,#fb7185,#f59e0b)',a:'За руль →'},
    {i:'⚔️',t:'Albion 3D • MMORPG',n:'Albion 3D',d:'Города, PvE- и PvP-зоны, Доска Судьбы на 23 оружия, снаряжение T1–T8, данжи и 15 маунтов!',c:['T1–T8','Данжи','15 маунтов'],g:'linear-gradient(90deg,#94a3b8,#4cc2ff)',a:'Войти в мир →'},
    {i:'🦍',t:'4 карты • Паркур',n:'Горилла 3D',d:'4 карты — Лес, Горы, Сити и Вулкан, и 4 режима: Заражение, Догонялки, Пол — лава! Скины и боты.',c:['4 режима','Паркур','Скины'],g:'linear-gradient(90deg,#facc15,#fb923c)',a:'Играть →'},
    {i:'⛏️',t:'Voxel • Песочница',n:'Майнкрафт 3D',d:'Блочный 3D-мир от первого лица: копай, строй и исследуй — прямо в браузере телефона.',c:['Voxel','Строительство','3D'],g:'linear-gradient(90deg,#65a30d,#4ade80)',a:'Играть →'}
  ];
  document.getElementById('gamesGrid').innerHTML=GAMES.map(function(x,idx){
    return '<article class="game" style="--g:'+x.g+'"><span class="game-icon">'+x.i+'</span><div class="tag">'+x.t+'</div><h3>'+x.n+'</h3><p>'+x.d+'</p><div class="chips">'+x.c.map(function(ch,j){return '<span class="chip'+(j===0?' hot':'')+'">'+ch+'</span>';}).join('')+'</div><a class="game-link" href="'+GAME_URL+'" target="_blank" rel="noopener">'+x.a+'</a></article>';
  }).join('');

  var WHY=[
    ['🚀','Без скачивания','Открывай портал в браузере телефона или на ПК — игра стартует сразу, ничего качать не надо.'],
    ['☁️','Облачное сохранение','Прогресс, питомцы, скины и Айсики хранятся онлайн — зашёл с другого устройства, а всё на месте.'],
    ['👥','Друзья и чат','Живые игроки, общий чат, друзья, приватные сообщения и подарки между игроками.'],
    ['🎁','Подарки и промокоды','Забирай бонусы, Айсики и внутриигровые подарки — следи за новостями в Telegram.'],
    ['🎮','8 жанров в одном месте','Шутер, питомцы, рыбалка, гонки, MMO, паркур и песочница — меняй игру, не меняя аккаунт.'],
    ['📱','Удобно на телефоне','Кнопки под палец, настраиваемый HUD и управление одной рукой — играй в транспорте и дома.']
  ];
  document.getElementById('whyGrid').innerHTML=WHY.map(function(x){return '<div class="why-card"><span class="ic">'+x[0]+'</span><h3>'+x[1]+'</h3><p>'+x[2]+'</p></div>';}).join('');

  var toast=document.getElementById('toast'),tt=null;
  function showToast(m){if(m)toast.textContent=m;toast.classList.add('show');clearTimeout(tt);tt=setTimeout(function(){toast.classList.remove('show');},2600);}
  var shareText='🎮 PLATFORMA — 8 3D-игр в одном портале! AceStrike, Драконий Край, PS99, Рыбалка и другие. Играй бесплатно: '+pageUrl;
  document.querySelectorAll('[data-share]').forEach(function(b){b.addEventListener('click',function(){window.open('https://t.me/share/url?url='+encodeURIComponent(pageUrl)+'&text='+encodeURIComponent(shareText),'_blank','noopener,width=640,height=560');});});
  document.getElementById('copyBtn').addEventListener('click',function(){
    var text=document.getElementById('adText').innerText.trim();
    function fb(){var ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');showToast('✅ Скопировано! Вставляй в Telegram ✈️');}catch(e){showToast('⚠️ Не вышло скопировать — выдели текст вручную');}document.body.removeChild(ta);}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){showToast('✅ Скопировано! Вставляй в Telegram ✈️');},fb);}else{fb();}
  });
  var mq=document.getElementById('marquee');mq.innerHTML+=mq.innerHTML;
})();
