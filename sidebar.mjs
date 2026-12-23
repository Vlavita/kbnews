const rail=document.querySelector('#rail');
// A pinned category can be selected thousands of pixels down the previous feed.
const bar=document.querySelector('#bar');
bar.addEventListener('click',event=>{
  if(event.target.closest('button'))requestAnimationFrame(()=>window.scrollTo(0,0));
},{capture:true});
const clubs={'360':['Манчестер Юнайтед','Manchester United'],'352':['Рексхэм','Wrexham'],'306':['Халл Сити','Hull City'],'103':['Милан','AC Milan']};
const rivals={
 'AS Roma':'Рома','Ararat-Armenia':'Арарат-Армения',Arsenal:'Арсенал','Aston Villa':'Астон Вилла',Atalanta:'Аталанта','Atlético':'Атлетико',Bayern:'Бавария',Benfica:'Бенфика',Birmingham:'Бирмингем',Blackburn:'Блэкберн',Bologna:'Болонья',Bolton:'Болтон',Boro:'Мидлсбро',Bournemouth:'Борнмут',Brentford:'Брентфорд',Brighton:'Брайтон','Bristol City':'Бристоль Сити',Burnley:'Бернли','C Palace':'Кристал Пэлас',Cagliari:'Кальяри',Cardiff:'Кардифф',Celtic:'Селтик',Charlton:'Чарльтон',Chelsea:'Челси',Como:'Комо',Coventry:'Ковентри',Derby:'Дерби',Everton:'Эвертон',Ferencvaros:'Ференцварош',Fiorentina:'Фиорентина',Frankfurt:'Айнтрахт',Frosinone:'Фрозиноне',Fulham:'Фулхэм',Genoa:'Дженоа',Hull:'Халл Сити','Inter Milan':'Интер',Ipswich:'Ипсвич',Juventus:'Ювентус',Lazio:'Лацио',Lecce:'Лечче',Leeds:'Лидс','Levski Sofia':'Левски','Lincoln City':'Линкольн Сити',Liverpool:'Ливерпуль','Man City':'Манчестер Сити','Man Utd':'Манчестер Юнайтед',Milan:'Милан',Millwall:'Миллуолл',Monza:'Монца',Napoli:'Наполи',Newcastle:'Ньюкасл',Nice:'Ницца','Norwich City':'Норвич','Nottm Forest':'Ноттингем Форест',Olympiacos:'Олимпиакос',PSG:'ПСЖ',Parma:'Парма',Portsmouth:'Портсмут',Preston:'Престон',QPR:'КПР','RB Leipzig':'РБ Лейпциг','RB Salzburg':'Зальцбург',Rosenborg:'Русенборг',Sabah:'Сабах',Sassuolo:'Сассуоло','Sheffield Utd':'Шеффилд Юнайтед',Southampton:'Саутгемптон',Sporting:'Спортинг',Spurs:'Тоттенхэм',Stoke:'Сток Сити',Sunderland:'Сандерленд',Swansea:'Суонси',Torino:'Торино',Udinese:'Удинезе',Venezia:'Венеция',Villarreal:'Вильярреал',Watford:'Уотфорд','West Brom':'Вест Бромвич','West Ham':'Вест Хэм',Wolves:'Вулверхэмптон',Wrexham:'Рексхэм'
};
const cities=[
 ['Москва','Moscow','Europe/Moscow'],['Алматы','Almaty','Asia/Almaty'],['Киев','Kyiv','Europe/Kyiv'],
 ['Нью-Йорк','New York','America/New_York'],['Лос-Анджелес','Los Angeles','America/Los_Angeles']
];
const zones=cities.map(([,,zone])=>{
  const format=timeZone=>new Intl.DateTimeFormat('en-GB',{timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  try{return format(zone)}catch{return format(zone==='Europe/Kyiv'?'Europe/Kiev':zone)}
});
const icons={
 weather:'M6 19a4 4 0 0 1 0-8 6 6 0 0 1 12 1 3.5 3.5 0 1 1 .5 7H6 M5 7V4 M2 8l-1-1 M10 5l1-2',
 rates:'M3 19V5 M3 19h18 M6 14l5-5 3 3 7-8 M15 4h6v6',
 ball:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 7l5 4-2 5H9l-2-5z M12 7V2 M7 11 3 9 M17 11l4-2 M9 16l-3 4 M15 16l3 4',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 6v6l4 2'
};
let data,ru,expanded=false;
const opened=new Set();
const tr=(a,b)=>ru?a:b;
function add(parent,tag,cls='',text=''){
  const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
}
function icon(parent,key){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');p.setAttribute('d',icons[key]);svg.append(p);parent.prepend(svg);
}
const fmt=(at,opts)=>new Date(at).toLocaleString(tr('ru-RU','en-GB'),{timeZone:'Europe/Moscow',...opts});
const day=at=>fmt(at,{day:'2-digit',month:'2-digit'});
const time=at=>fmt(at,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function stamp(at){return at?(Date.now()-at>3600000?day(at)+' ':'')+time(at)+tr(' МСК',' MSK'):''}
function num(v,d=0){return v.toLocaleString(tr('ru-RU','en-US'),{maximumFractionDigits:d,minimumFractionDigits:d})}
function card(root,key,title,note){
  const card=add(root,'section','kb-card'),head=add(card,'h2','',title);
  icon(head,key);add(head,'small','',note);return card;
}
function source(card,label,url){
  const link=add(card,'a','kb-credit',label);link.href=url;link.target='_blank';link.rel='noopener noreferrer';
}
function condition(code){
  if(code===0)return tr('Ясно','Clear');
  if(code===1)return tr('Малооблачно','Mostly clear');
  if(code===2)return tr('Переменная облачность','Partly cloudy');
  if(code===3)return tr('Пасмурно','Overcast');
  if(code<50)return tr('Туман','Fog');
  if(code<60)return tr('Морось','Drizzle');
  if(code>=95)return tr('Гроза','Thunderstorm');
  if(code<70||code>=80&&code<=82)return tr('Дождь','Rain');
  return tr('Снег','Snow');
}
function weather(root){
  const w=data?.weather,cardEl=card(root,'weather',tr('Москва','Moscow'),stamp(w?.at));
  if(!w)return add(cardEl,'p','kb-muted',tr('Погода недоступна','Weather unavailable'));
  const box=add(cardEl,'div','kb-weather');add(box,'span','kb-temp',num(w.temp)+'°C');
  const label=add(box,'div');add(label,'div','',condition(w.code));
  add(label,'div','kb-muted',tr('Ощущается как ','Feels like ')+num(w.feels)+'° · '+num(w.wind,1)+tr(' м/с',' m/s'));
  source(cardEl,'Open-Meteo','https://open-meteo.com/');
}
function rates(root){
  const {fx,coins}=data||{};
  const oldest=Math.min(fx?.at||Infinity,coins?.at||Infinity);
  const box=card(root,'rates',tr('Курсы','Markets'),Number.isFinite(oldest)?stamp(oldest):'');
  const grid=add(box,'div','kb-grid');
  for(const key of ['EUR','RUB','BTC','ETH','SOL','XRP']){
    const fiat=['EUR','RUB'].includes(key),v=(fiat?fx:coins)?.values?.[key],row=add(grid,'div','kb-rate');
    add(row,'span','kb-muted',fiat?'USD/'+key:key);
    add(row,'span','',v?(fiat?'':'$')+num(v,['EUR','XRP'].includes(key)?4:2):'—');
  }
  add(box,'div','kb-muted kb-via',[...new Set([fx?.from,coins?.from].filter(Boolean))].map(s=>!ru&&s==='ЦБ РФ'?'Bank of Russia':s).join(' · '));
}
function football(root){
  const box=card(root,'ball',tr('Футбол','Football'),tr('Время МСК','MSK'));
  for(const id of ['360','352','306','103']){
    const team=data?.teams?.[id],past=team?.past?.games||[],next=(team?.next?.games||[]).filter(g=>g.at>Date.now());
    const club=add(box,'div','kb-club'),trigger=add(club,'button','kb-team',tr(...clubs[id]));
    const more=opened.has(id);
    trigger.setAttribute('aria-expanded',String(more));trigger.setAttribute('aria-controls','games-'+id);
    function match(g,future,where){
      const row=add(where,'div','kb-game');
      if(!g){add(row,'span','kb-muted',future?tr('Нет расписания','No fixtures'):tr('Нет результата','No result'));return}
      add(row,'span','kb-muted',day(g.at));
      const title=add(row,'span','kb-opponent',tr(rivals[g.opponent]||g.opponent,g.opponent)+' ');
      add(title,'small','kb-muted',g.home?tr('дома','home'):tr('в гостях','away'));
      add(row,'span',future?'kb-time':'kb-score',future?(g.tbd?'—':time(g.at)):g.score);
    }
    match(next[0],true,club);match(past[0],false,club);
    const rest=add(club,'div','kb-rest');rest.id='games-'+id;rest.hidden=!more;
    function populate(){
      for(const [list,future] of [[next,true],[past,false]]){
        if(list.length<2)continue;
        add(rest,'div','kb-label',future?tr('Расписание','Fixtures'):tr('Результаты','Results'));
        for(const game of list.slice(1))match(game,future,rest);
      }
    }
    if(more)populate();
    trigger.disabled=next.length<2&&past.length<2;
    trigger.onclick=()=>{
      if(rest.hidden){if(!rest.children.length)populate();opened.add(id)}else opened.delete(id);
      rest.hidden=!rest.hidden;trigger.setAttribute('aria-expanded',String(!rest.hidden));
    };
  }
  add(box,'p','kb-muted kb-explain',tr('Первым указан счёт выбранной команды','Selected team’s score is shown first'));
  source(box,'ESPN','https://www.espn.com/soccer/');
}
function tick(){
  const now=new Date();
  rail.querySelectorAll('.kb-clock time').forEach((el,i)=>el.textContent=zones[i].format(now));
}
function draw(){
  ru=document.documentElement.lang==='ru';
  rail.replaceChildren();
  const toggle=add(rail,'button','kb-toggle',tr('Погода, курсы, футбол и часы','Weather, markets, football & clocks'));
  const group=add(rail,'div','kb-cards');group.id='kb-cards';
  toggle.setAttribute('aria-controls',group.id);
  function show(){toggle.setAttribute('aria-expanded',String(expanded))}
  toggle.onclick=()=>{expanded=!expanded;show()};show();
  weather(group);rates(group);football(group);
  const clocks=card(group,'clock',tr('Мировые часы','World clocks'),'');
  for(const [r,e] of cities){const row=add(clocks,'div','kb-clock');add(row,'span','',tr(r,e));add(row,'time')}
  tick();
}
async function refresh(){
  try{
    const r=await fetch('./sidebar.json',{cache:'no-cache',signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw Error(r.status);
    const update=await r.json();if(update.at>0&&(!data||update.at>data.at)){data=update;draw()}
  }catch{if(!data)draw()}
}
new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
refresh();
setInterval(()=>{if(!document.hidden)refresh()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();refresh()}});
function minute(){tick();setTimeout(minute,60050-Date.now()%60000)}
minute();
