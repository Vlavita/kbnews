import {readFile,writeFile,copyFile} from 'node:fs/promises';

const teams=['360','352','306','103'];
const now=Date.now();
async function load(url,xml=false){
  try{
    const r=await fetch(url,{signal:AbortSignal.timeout(10500)});
    if(!r.ok)throw Error(r.status);
    return await (xml?r.text():r.json());
  }catch(e){console.warn(new URL(url).hostname,e.message);return null}
}
const old=load('https://vlavita.github.io/kbnews/sidebar.json?t='+now);
const valid=x=>Number.isFinite(x)&&x>0;
async function weather(){
  const c=(await load('https://api.open-meteo.com/v1/forecast?latitude=55.75&longitude=37.62&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&wind_speed_unit=ms&timeformat=unixtime'))?.current;
  if(c&&[c.time,c.temperature_2m,c.apparent_temperature,c.wind_speed_10m,c.weather_code].every(Number.isFinite))
    return {at:c.time*1000,temp:c.temperature_2m,feels:c.apparent_temperature,wind:c.wind_speed_10m,code:c.weather_code};
  return (await old)?.weather;
}
async function markets(){
  const r=(await load('https://api.coinbase.com/v2/exchange-rates?currency=USD'))?.data?.rates||{};
  let fx={EUR:+r.EUR,RUB:+r.RUB};
  let coins={BTC:1/r.BTC,ETH:1/r.ETH,SOL:1/r.SOL,XRP:1/r.XRP};
  let from='Coinbase',via=from;
  if(!Object.values(fx).every(valid)){
    const xml=await load('https://www.cbr.ru/scripts/XML_daily.asp',true);
    const rate=id=>Number(xml?.match(new RegExp('<CharCode>'+id+'</CharCode>[^]*?<Value>([0-9,]+)</Value>'))?.[1].replace(',','.'));
    fx={EUR:rate('USD')/rate('EUR'),RUB:rate('USD')};from='ЦБ РФ';
  }
  if(!Object.values(coins).every(valid)){
    const result=(await load('https://api.kraken.com/0/public/Ticker?pair=XBTUSD,ETHUSD,SOLUSD,XRPUSD'))?.result||{};
    coins={BTC:+result.XXBTZUSD?.c?.[0],ETH:+result.XETHZUSD?.c?.[0],SOL:+result.SOLUSD?.c?.[0],XRP:+result.XXRPZUSD?.c?.[0]};via='Kraken';
  }
  const last=await old;
  return {fx:Object.values(fx).every(valid)?{at:now,from,values:fx}:last?.fx,
    coins:Object.values(coins).every(valid)?{at:now,from:via,values:coins}:last?.coins};
}
async function schedule(id,next){
  const key=next?'next':'past';
  const d=await load('https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/'+id+'/schedule'+(next?'?fixture=true':''));
  if(String(d?.team?.id)!==id||!Array.isArray(d?.events))return (await old)?.teams?.[id]?.[key];
  const games=[];
  for(const event of d.events){
    const c=event.competitions?.[0],status=c?.status?.type;
    const us=c?.competitors?.find(t=>String(t.team?.id)===id),them=c?.competitors?.find(t=>String(t.team?.id)!==id);
    const at=Date.parse(event.date);
    if(!us||!them?.team?.displayName||!Number.isFinite(at))continue;
    if(next?(status?.state!=='pre'||at<=now||/POSTPONED|CANCELED|CANCELLED/.test(status.name)):!status?.completed)continue;
    const game={at,home:us.homeAway==='home',opponent:them.team.shortDisplayName||them.team.displayName};
    if(!next){
      if(![us.score?.value,them.score?.value].every(Number.isFinite))continue;
      game.score=us.score.value+' : '+them.score.value;
    }else if(c.timeValid===false)game.tbd=true;
    games.push(game);
  }
  return {at:now,games:games.sort((a,b)=>next?a.at-b.at:b.at-a.at)};
}
const [w,rates,clubs]=await Promise.all([weather(),markets(),Promise.all(teams.map(async id=>{
  const [past,next]=await Promise.all([schedule(id,false),schedule(id,true)]);
  return [id,{past,next}];
}))]);
const data={at:now,weather:w,...rates,teams:Object.fromEntries(clubs)};
console.log('Weather',w?.at,'rates',rates.fx?.from,rates.coins?.from,'matches',clubs.map(([id,c])=>[id,c.past?.games.length,c.next?.games.length]));
await writeFile('dist/sidebar.json',JSON.stringify(data));
for(const file of ['sidebar.css','sidebar.mjs'])await copyFile(file,'dist/'+file);
const html=await readFile('dist/index.html','utf8');
if(!html.includes('sidebar.css'))await writeFile('dist/index.html',html
  .replace('</head>','<link rel="stylesheet" href="./sidebar.css"><script type="module" src="./sidebar.mjs"></script></head>')
  .replace('<section id="stream"','<div id="layout"><div id="rail"></div><div id="column"><section id="stream"')
  .replace('</main>','</div></div></main>'));
