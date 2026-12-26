import {text,latest,article} from './language.mjs';
import {search,fullView,categories} from './feed.mjs';
const $=id=>document.getElementById(id);
function el(tag,cls='',text=''){const e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
function btn(label,fn,cls='',alt=''){const b=el('button',cls,label);b.onclick=fn;if(alt){b.title=alt;b.setAttribute('aria-label',alt)}return b}
function toggle(b,v){b.setAttribute('aria-pressed',String(!!v));return b}
function read(k,d){try{return JSON.parse(localStorage.getItem('kbnews:'+k))??d}catch{return d}}
function write(k,v){try{localStorage.setItem('kbnews:'+k,JSON.stringify(v))}catch{}}
function url(s){try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}}
let russian=read('translate',true);
const t=key=>text(key,russian),locale=()=>russian?'ru-RU':'en-GB';
const overrides=new Map();
function label(id,key,tooltip=false){
 const e=$(id);e.setAttribute('aria-label',t(key));if(tooltip)e.title=t(key)
}
function date(){
 const d=new Date().toLocaleDateString(locale(),{weekday:'long',day:'numeric',month:'long'});
 $('date').textContent=d[0].toUpperCase()+d.slice(1)
}
function themeLabel(){label('theme',document.documentElement.classList.contains('dark')?'Light mode':'Dark mode',true)}
function localize(){
 document.documentElement.lang=russian?'ru':'en';toggle($('ru'),russian);toggle($('original'),!russian);
 label('menu','Toggle publication list');label('drawer','Publications');label('shade','Close publication list');
 label('languages','Feed language');label('stream','News');label('refresh','Check for updates',true);
 label('query','Search sources and articles');$('query').placeholder=t('Search sources and articles');
 $('heading').textContent=t('Your feed');$('more').textContent=t('Load more');$('toast').hidden=true;
 $('status').textContent=t('Checking for updates…');themeLabel();date()
}
function switchLanguage(ru){
 russian=ru;write('translate',ru);overrides.clear();localize();
 if(sources)render();else if(catalogFailed)$('status').textContent=t('The catalog could not be loaded. Please reload this page.')
}
$('ru').onclick=()=>switchLanguage(true);$('original').onclick=()=>switchLanguage(false);
const mobile=matchMedia('(max-width:920px)');
function drawer(v){document.body.classList.toggle('open',v);$('menu').setAttribute('aria-expanded',v);if(!mobile.matches)write('panel',v)}
$('menu').onclick=()=>drawer(!document.body.classList.contains('open'));
$('shade').onclick=()=>drawer(false);drawer(!mobile.matches&&read('panel',true));
document.addEventListener('keydown',e=>{if(e.key==='Escape')drawer(false)});
function theme(dark){document.documentElement.classList.toggle('dark',dark);$('theme').textContent=dark?'☀':'☾';toggle($('theme'),dark);write('dark',dark);themeLabel()}
$('theme').onclick=()=>theme(!document.documentElement.classList.contains('dark'));
theme(read('dark',matchMedia('(prefers-color-scheme:dark)').matches));
localize();
let sources,catalogFailed=false;
try{sources=await(await fetch('./publications.json')).json();if(!Array.isArray(sources)||!sources.length)throw Error()}
catch{sources=null;catalogFailed=true;$('status').textContent=t('The catalog could not be loaded. Please reload this page.');throw Error('Missing catalog')}
const index=new Map(sources.map(s=>[s.id,s])),valid=ids=>ids.filter(id=>index.has(id));
const fav=new Set(valid(read('favorites',[...index.keys()]))),active=new Set(valid(read('active',[...fav]))),seen=new Set(read('read',[]));
// Favorites are eligible sources. Currently Viewing can still be a subset.
for(const id of active)if(!fav.has(id))active.delete(id);
function favorite(ids,on){
 for(const id of ids){
  if(on){fav.add(id);active.add(id)}
  else{fav.delete(id);active.delete(id)}
 }
 if(!active.has(solo))solo='';
 if(group&&![...active].some(id=>index.get(id)?.grp===group))group='';
 save();render()
}
let group='',solo='',limit=100,articles=[],pending=null,unavailable=[],stale=[],loaded=false,last=0;
const opened=new Set(read('opened',[])), pick=(set,id)=>set.has(id)?set.delete(id):set.add(id);
function save(){for(const [k,v] of Object.entries({favorites:[...fav],active:[...active],opened:[...opened]}))write(k,v)}
function change(){save();solo=group='';limit=100;render();window.scrollTo(0,0)}
function focus(id){solo=solo===id?'':id;group='';limit=100;if(mobile.matches)drawer(false);render();window.scrollTo(0,0)}
function anchor(a,cls){const t=el('a',cls+(seen.has(a.link)?' read':''),a.title);t.href=a.link;t.target='_blank';t.rel='noopener noreferrer';t.onclick=()=>{seen.add(a.link);t.classList.add('read');write('read',[...seen].slice(-2500))};return t}
function row(s){
 const r=el('div','row'+(active.has(s.id)?' active':''));
 const choose=btn(s.label,()=>{pick(active,s.id);if(active.has(s.id))fav.add(s.id);change()},'',t(active.has(s.id)?'Remove from feed':'Add to feed')+' · '+s.label);
 choose.setAttribute('aria-pressed',active.has(s.id));
 const star=btn(fav.has(s.id)?'★':'☆',()=>{favorite([s.id],!fav.has(s.id))},'star',t(fav.has(s.id)?'Unfavorite':'Favorite')+' · '+s.label);
 star.setAttribute("aria-pressed",fav.has(s.id));r.append(choose,star);return r
}
function panel(){
 const list=$('list'),top=$('drawer').scrollTop,q=$('query').value.trim();list.replaceChildren();
 if(q){
  if(q.replace(/\s/g,'').length<3){list.append(el('p','hint',t('Type at least 3 characters.')));return}
  const hits=search(q,sources.map(s=>({...s,sub:[s.sub,t(s.grp),t(s.cat)].join(' ')})),articles.filter(a=>fav.has(a.source)).map(a=>article(a,russian)));
  list.append(el('div','section',t('Publications')+' · '+hits.sources.length),...hits.sources.map(row),el('div','section',t('Articles')+' · '+hits.articles.length));
  for(const a of hits.articles){const l=anchor(a,'match');l.prepend(el('small','',index.get(a.source).label));list.append(l)}
  if(!loaded)list.append(el('p','hint',t('Checking for articles…')));return
 }
 function section(label,items){
  const d=el('details'),head=el('summary','',t(label));head.append(el('small','',items.length));d.append(head);
  d.open=opened.has(label);d.ontoggle=()=>{if(!d.isConnected)return;if(d.open)opened.add(label);else opened.delete(label);save()};
  list.append(d);return d
 }
 const sorted=[...sources].sort((a,b)=>a.label.localeCompare(b.label));
 for(const [label,set] of [['Favorites',fav],['Currently Viewing',active]]){
  const items=sorted.filter(s=>set.has(s.id)),d=section(label,items),tools=el('div','section');
  if(set===fav)tools.append(btn(t('All'),()=>{for(const id of fav)active.add(id);change()}));
  tools.append(btn(t('Clear'),()=>{if(set===fav)active.clear();set.clear();change()}));d.append(tools,...items.map(row))
 }
 for(const g of categories(sources)){
  const items=sorted.filter(s=>s.grp===g),d=section(g,items);
  for(const cat of new Set(items.map(x=>x.cat))){
   const part=items.filter(s=>s.cat===cat),head=el('div','section'),all=part.every(s=>fav.has(s.id));
   head.append(el('span','',t(cat)),btn(all?'★':'☆',()=>{favorite(part.map(s=>s.id),!all)},'star',t(all?'Unfavorite':'Favorite')+' · '+t(cat)));
   d.append(head,...part.map(row))
  }
 }
 $('drawer').scrollTop=top
}
$('query').oninput=()=>{panel();$('drawer').scrollTop=0};
let toastTimer;
function notify(s){$('toast').hidden=false;$('toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3500)}
async function share(a){try{if(navigator.share)await navigator.share({title:a.title,url:a.link});else{await navigator.clipboard.writeText(a.link);notify(t('Link copied'))}}catch(e){if(e.name!=='AbortError')window.prompt(t('Copy article link'),a.link)}}
function story(a){
 const block=el('article','story'),copy=el('div','copy'),meta=el('div','byline');
 const stamp=a.pubDateTs?new Date(a.pubDateTs).toLocaleString(locale(),{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
 meta.append(btn(index.get(a.source).label,()=>focus(a.source)),el('time','',stamp),btn(t('Share'),()=>share(article(a,overrides.get(a.link)??russian)),'share'));
 const title=anchor(a,'title'),desc=a.description?el('p','',a.description):null;
 const language=el('button','language');language.lang='ru';meta.append(language);
 copy.append(meta,title);if(desc)copy.append(desc);
 const lang=index.get(a.source).lang;
 function paint(){
  const current=article(a,overrides.get(a.link)??russian),translated=current!==a;
  title.textContent=current.title;title.lang=translated?'ru':lang;
  if(desc){desc.textContent=current.description;desc.lang=title.lang}
  language.hidden=lang==='ru'||!a.ru?.title;
  language.textContent=translated?'Оригинал':'На русский';
  block.querySelector('a.picture')?.setAttribute('aria-label',current.title)
 }
 language.onclick=()=>{overrides.set(a.link,title.lang!=='ru');paint()};
 if(url(a.image).startsWith('https:')){
  const img=el('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';const link=anchor(a,'picture');link.textContent='';link.setAttribute('aria-label',a.title);img.onerror=()=>link.remove();img.src=a.image;link.append(img);block.append(link)
 }
 block.append(copy);paint();return block
}
function draw(){
 count();
 const bar=$('bar'),stream=$('stream');
 bar.replaceChildren();stream.replaceChildren();$('more').hidden=true;
 $('heading').textContent=solo?index.get(solo).label:t('Your feed');
 const chosen=solo?new Set([solo]):active;
 const bad=unavailable.filter(id=>chosen.has(id)),old=stale.filter(id=>chosen.has(id));
 const stamp=last?new Date(last).toLocaleString(locale(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
 const status=[russian?'Выбрано изданий — '+chosen.size:chosen.size+' selected',loaded?(last?(russian?'Обновлено ':'Updated ')+stamp:t('Live feeds unavailable')):t('Checking for updates…')];
 if(bad.length)status.push(russian?'Недоступно — '+bad.length:bad.length+' unavailable');
 if(old.length)status.push(russian?'Из кеша — '+old.length:old.length+' cached');
 $('translation').hidden=true;
 $('status').textContent=status.join(' · ');$('status').title=[...bad,...old].map(id=>index.get(id)?.label).join(', ');
 if(!chosen.size){
  const blank=el('div','empty',t('Choose publications to start reading.'));blank.append(el('br'),btn(t('Browse publications'),()=>drawer(true)));stream.append(blank);return
 }
  if(solo)bar.append(btn(t('Back to all selected'),()=>focus(solo)));
  else for(const g of ['',...new Set(sources.filter(s=>active.has(s.id)).map(s=>s.grp))])bar.append(toggle(btn((russian?t(g):g.replace('News · ',''))||t('All'),()=>{group=g;limit=100;draw()}),group===g));
  const rows=fullView(sources,articles,chosen,group);
  const page=rows.slice(0,limit);
  if(russian&&page.some(a=>!a.ru?.title&&index.get(a.source).lang!=='ru')){
   $('translation').hidden=false;$('translation').textContent=t('Some translations are unavailable. Originals are shown.')
  }
  stream.append(...page.map(story));$('more').hidden=rows.length<=limit;
  if(!rows.length)stream.append(el('div','empty',loaded?t('No articles available. Try refreshing or choosing another source.'):t('Fetching the latest headlines…')))
}
function render(){panel();draw()}
function count(){const n=pending?.fresh.filter(x=>solo?x.source===solo:active.has(x.source)&&(!group||index.get(x.source).grp===group)).length||0;$('fresh').hidden=!n;$('fresh').textContent=latest(n,russian);label('fresh','Show new articles',true);$('fresh').setAttribute('aria-label',t('Show new articles')+' · '+n);document.title=(n?'('+(russian?'+':'')+n+') ':'')+'KBNews'}
$('more').onclick=()=>{limit+=100;draw()};
function apply(data){articles=data;pending=null;render()}
$('fresh').onclick=()=>{if(pending)apply(pending.data);scrollTo(0,0)};
let busy=false;
async function check(manual=false){
 if(busy)return;busy=true;$('refresh').disabled=true;
 try{
  const res=await fetch('./news.json',{cache:'no-cache',signal:AbortSignal.timeout(28000)});
  if(!res.ok)throw Error('Feed request failed');
  const data=await res.json();if(!Array.isArray(data.items)||!Array.isArray(data.failed))throw Error('Invalid response');
  const ok=data.items.filter(a=>index.has(a.source)&&url(a.link)&&a.title);
  const old=articles.filter(a=>data.failed.includes(a.source));
  const combined=[...ok,...old];const known=new Set(articles.map(a=>a.link));
  const fresh=ok.filter(a=>!known.has(a.link));
  stale=[...new Set([...(data.stale||[]),...old.map(a=>a.source)])];unavailable=data.failed.filter(k=>!stale.includes(k));
  last=data.checkedAt;loaded=true;
  if(!articles.length||manual){apply(combined)}else if(fresh.length){pending={data:combined,fresh};count();if($('fresh').hidden)apply(combined)}else if(!pending){apply(combined)}
  if(manual)notify(ok.length?t('Feed refreshed'):t('No live articles received'))
 }catch{loaded=true;last=0;stale=[...new Set(articles.map(a=>a.source))];unavailable=[...index.keys()].filter(k=>!stale.includes(k));render();if(manual)notify(t('Could not reach the feeds'))}
 finally{busy=false;$('refresh').disabled=false}
}
$('refresh').onclick=()=>check(true);
render();check();setInterval(()=>{date();if(!document.hidden)check()},60000);document.addEventListener('visibilitychange',()=>{date();if(!document.hidden&&Date.now()-last>60000)check()});
