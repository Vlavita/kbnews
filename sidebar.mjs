import {forecast} from './panel-data.mjs';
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
 settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10 M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M13 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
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
const defaults={city:{id:524901,name:'Москва',lat:55.75,lon:37.62},teams:['360','352','306','103'],markets:['EUR','RUB','BTC','ETH','SOL','XRP']};
const preferenceKey='kbnews:widgets:1';
function saved(key){
 try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
const prefs=saved(preferenceKey)||structuredClone(defaults);
let weatherCache=saved('kbnews:weather'),pendingCity,requested=0;
const moscow=c=>c?.id===defaults.city.id;
async function json(url){
 try{const response=await fetch(url,{signal:AbortSignal.timeout(10000),credentials:'omit'});
  if(response.ok)return await response.json()
 }catch{}
 return null;
}
async function customWeather(){
 const c=prefs.city;
 if(!c||moscow(c)||pendingCity===c.id||Date.now()-requested<900000)return;
 pendingCity=c.id;requested=Date.now();
 const w=await forecast(c.lat,c.lon,json);
 if(prefs.city?.id!==c.id)return;
 pendingCity=null;
 if(w){
  weatherCache={id:c.id,w};
  try{localStorage.setItem('kbnews:weather',JSON.stringify(weatherCache))}catch{}
 }else requested=Date.now()-840000;
 draw();
}
const coinNames={BTC:'Биткоин Bitcoin',ETH:'Эфириум Эфир Ethereum',SOL:'Солана Solana',XRP:'Рипл Ripple',DOGE:'Догикоин Dogecoin',USDT:'Тезер Tether',ADA:'Кардано',BNB:'Бинанс',LTC:'Лайткоин'};
function currencyName(code,locale){
 try{return new Intl.DisplayNames(locale,{type:'currency'}).of(code)||code}catch{return code}
}
function teamName(id){
 const c=data?.catalog?.[id];
 return clubs[id]?tr(...clubs[id]):c?tr(rivals[c.short]||c.name,c.name):id;
}
function marketLabel(code){return data?.quotes?.fx?.[code]||['RUB','EUR'].includes(code)?'USD/'+code:code}
const normalize=s=>s.toLowerCase().replaceAll('ё','е').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
function configure(box,key,title){
 const b=add(box.querySelector('h2'),'button','kb-settings');
 b.type='button';b.title=tr('Настроить','Configure')+' · '+title;b.setAttribute('aria-label',b.title);
 icon(b,'settings');b.onclick=()=>editor(key,title);
}
function editor(key,title){
 const isCity=key==='city',isTeam=key==='teams';
 const selected=isCity?(prefs.city?[prefs.city]:[]):[...prefs[key]];
 const dlg=add(document.body,'dialog','kb-editor');dlg.setAttribute('aria-label',title);
 const head=add(dlg,'div','kb-editor-head');
 add(head,'h2','',title);
 const close=add(head,'button','kb-close','×');close.setAttribute('aria-label',tr('Закрыть','Close'));close.onclick=()=>dlg.close();
 const chips=add(dlg,'div','kb-chips');
 const input=add(dlg,'input','kb-find');input.type='search';input.autocomplete='off';
 input.placeholder=isCity?tr('Найти город','Find city'):isTeam?tr('Найти клуб','Find a club'):tr('Название или код валюты','Currency name or symbol');
 input.setAttribute('aria-label',input.placeholder);
 const info=add(dlg,'div','kb-muted');info.setAttribute('role','status');
 const results=add(dlg,'div','kb-results');
 const footer=add(dlg,'div','kb-footer');
 const cancel=add(footer,'button','',tr('Отмена','Cancel'));cancel.onclick=()=>dlg.close();
 const save=add(footer,'button','kb-save',tr('Сохранить','Save'));
 function cityName(c){return moscow(c)?tr('Москва','Moscow'):c.name}
 function selectedLabel(k){return isCity?cityName(k):isTeam?teamName(k):marketLabel(k)}
 const choices=[];
 if(isTeam)for(const [id,c] of Object.entries(data?.catalog||{})){
  const label=teamName(id);
  choices.push({id,label,detail:c.league,match:[id==='360'?'МЮ MUFC':'',label,c.name,c.short,rivals[c.short]||'',c.league].join(' ')});
 }
 if(key==='markets')for(const [type,quotes] of Object.entries(data?.quotes||{})){
  for(const [id,q] of Object.entries(quotes)){
   const fiat=type==='fx',label=marketLabel(id);
   const detail=fiat?currencyName(id,ru?'ru':'en'):q.name;
   choices.push({id,label,detail,match:fiat?[label,currencyName(id,'ru'),currencyName(id,'en')].join(' '):[id,q.name,coinNames[id]||''].join(' ')});
  }
 }
 choices.sort((a,b)=>a.label.localeCompare(b.label,ru?'ru':'en'));
 let timer,serial=0;
 function chipsDraw(){
  chips.replaceChildren();
  selected.forEach((value,i)=>{
   const label=selectedLabel(value),chip=add(chips,'button','kb-chip',label+'  ×');
   chip.setAttribute('aria-label',tr('Убрать ','Remove ')+label);
   chip.onclick=()=>{selected.splice(i,1);chipsDraw();search();input.focus()};
  });
 }
 function result(item){
  const button=add(results,'button','kb-result');
  const label=add(button,'span','',item.label);add(label,'small','kb-muted',item.detail);
  add(button,'span','kb-plus','+');
  button.onclick=()=>{
   if(isCity)selected.splice(0,selected.length,item.city);
   else if(!selected.includes(item.id))selected.push(item.id);
   input.value='';chipsDraw();search();input.focus();
  };
 }
 function search(){
  clearTimeout(timer);
  const version=++serial,q=normalize(input.value);
  results.replaceChildren();results.scrollTop=0;info.textContent='';
  if(!isCity){
   const list=choices.filter(x=>!selected.includes(x.id)&&normalize(x.match).includes(q));
   list.sort((a,b)=>Number(b.id.toLowerCase()===q)-Number(a.id.toLowerCase()===q));
   for(const item of list)result(item);
   if(!list.length)info.textContent=tr('Ничего не найдено','No results');
   return;
  }
  if(q.length<2){
   info.textContent=tr('Введите минимум две буквы','Enter at least two letters');
   if(!moscow(selected[0]))result({city:defaults.city,label:cityName(defaults.city),detail:tr('Россия','Russia')});
   return;
  }
  info.textContent=tr('Ищем…','Searching…');
  timer=setTimeout(async()=>{
   const args=new URLSearchParams({name:input.value.trim(),language:ru?'ru':'en',count:12});
   const response=await json('https://geocoding-api.open-meteo.com/v1/search?'+args);
   if(serial!==version||!dlg.open)return;
   if(!response){info.textContent=tr('Поиск городов недоступен','City search unavailable');return}
   for(const c of response.results||[]){
    if(c.id===selected[0]?.id||!Number.isFinite(c.latitude)||!Number.isFinite(c.longitude))continue;
    result({city:{id:c.id,name:c.name,lat:c.latitude,lon:c.longitude},label:c.name,detail:[c.admin1,c.country].filter(Boolean).join(', ')});
   }
   info.textContent=results.childElementCount?'':tr('Новых совпадений нет','No other matches');
  },350);
 }
 input.oninput=search;
 save.onclick=()=>{
  const next={...prefs,[key]:isCity?selected[0]||null:selected};
  try{localStorage.setItem(preferenceKey,JSON.stringify(next))}
  catch{info.textContent=tr('Браузер не разрешил сохранение','Browser storage is unavailable');return}
  Object.assign(prefs,next);
  if(isCity){requested=0;pendingCity=null}
  dlg.close();customWeather();draw();
 };
 dlg.onclose=()=>{clearTimeout(timer);dlg.remove()};
 chipsDraw();search();dlg.showModal();input.focus();
}
function weather(root){
  const c=prefs.city,main=moscow(c);
  const title=!c?tr('Погода','Weather'):main?tr('Москва','Moscow'):c.name;
  const w=!c?null:main?data?.weather:weatherCache?.id===c.id?weatherCache.w:null;
  const cardEl=card(root,'weather',title,stamp(w?.at));
  configure(cardEl,'city',tr('Город для погоды','Weather city'));
  if(!c)return add(cardEl,'p','kb-muted',tr('Город не выбран','No city selected'));
  if(!w)return add(cardEl,'p','kb-muted',pendingCity?tr('Обновляем…','Updating…'):tr('Погода недоступна','Weather unavailable'));
  const box=add(cardEl,'div','kb-weather');add(box,'span','kb-temp',num(w.temp)+'°C');
  const label=add(box,'div');add(label,'div','',condition(w.code));
  add(label,'div','kb-muted',tr('Ощущается как ','Feels like ')+num(w.feels)+'° · '+num(w.wind,1)+tr(' м/с',' m/s'));
  source(cardEl,'Open-Meteo','https://open-meteo.com/');
}
function rates(root){
  const quote=k=>data?.quotes?.fx?.[k]||data?.quotes?.coins?.[k];
  const quotes=prefs.markets.map(quote).filter(Boolean);
  const box=card(root,'rates',tr('Курсы','Markets'),tr('За 24 ч','24h'));
  configure(box,'markets',tr('Валюты и криптовалюты','Currencies & crypto'));
  if(!prefs.markets.length)return add(box,'div','kb-muted',tr('Валюты не выбраны','No currencies selected'));
  const grid=add(box,'div','kb-grid');
  for(const key of prefs.markets){
    const q=quote(key),v=q?.v,d=q?.delta;
    const row=add(grid,'div','kb-rate');
    add(row,'span','kb-muted',marketLabel(key));
    const digits=v<0.01?Math.min(12,3-Math.floor(Math.log10(v))):v<1||key==='EUR'?4:2;
    add(row,'span','kb-price',v?(data.quotes.fx[key]?'':'$')+num(v,digits):'—');
    const dir=!Number.isFinite(d)||!d?'':d>0?'up':'down';
    const pct=!Number.isFinite(d)?'—':(d>0?'▲ +':d<0?'▼ −':'')+(d&&Math.abs(d)<0.005?'<'+num(0.01,2):num(Math.abs(d),2))+'%';
    add(row,'span','kb-pct '+dir,pct);
  }
  const sources=[...new Set(quotes.map(q=>q.from))];
  const note=add(box,'div','kb-muted kb-via',quotes.length?stamp(Math.min(...quotes.map(q=>q.at)))+' · ':'');
  for(const [i,name] of sources.entries()){
    if(i)note.append(' / ');
    source(note,name,name==='CoinGecko'?'https://www.coingecko.com/':'https://www.coinbase.com/');
  }
}
function football(root){
  const box=card(root,'ball',tr('Футбол','Football'),tr('Время МСК','MSK'));
  configure(box,'teams',tr('Футбольные клубы','Football clubs'));
  if(!prefs.teams.length)return add(box,'p','kb-muted',tr('Клубы не выбраны','No clubs selected'));
  for(const id of prefs.teams){
    const team=data?.teams?.[id],past=team?.past?.games||[],next=(team?.next?.games||[]).filter(g=>g.at>Date.now());
    const club=add(box,'div','kb-club'),trigger=add(club,'button','kb-team',teamName(id));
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
  const scroll=rail.scrollTop;
  rail.replaceChildren();
  const toggle=add(rail,'button','kb-toggle',tr('Погода, курсы, футбол и часы','Weather, markets, football & clocks'));
  const group=add(rail,'div','kb-cards');group.id='kb-cards';
  toggle.setAttribute('aria-controls',group.id);
  function show(){toggle.setAttribute('aria-expanded',String(expanded))}
  toggle.onclick=()=>{expanded=!expanded;show()};show();
  weather(group);rates(group);football(group);
  const clocks=card(group,'clock',tr('Мировые часы','World clocks'),'');
  for(const [r,e] of cities){const row=add(clocks,'div','kb-clock');add(row,'span','',tr(r,e));add(row,'time')}
  tick();rail.scrollTop=scroll;
}
async function refresh(){
  customWeather();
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
