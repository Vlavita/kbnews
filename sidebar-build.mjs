import {readFile,writeFile,copyFile} from 'node:fs/promises';
import {schedule,forecast} from './panel-data.mjs';
const now=Date.now(),valid=x=>Number.isFinite(x)&&x>0;
async function load(url){
  try{
    const r=await fetch(url,{signal:AbortSignal.timeout(12000)});
    if(!r.ok)throw Error(r.status);
    return await r.json();
  }catch(e){console.warn(new URL(url).hostname,e.message);return null}
}
const old=load('https://vlavita.github.io/kbnews/sidebar.json?t='+now);
const fiatCodes='aed amd aoa ars aud azn bam bdt bgn bhd bmd bob brl cad chf clp cny cop crc czk dkk dop egp etb eur gbp gel ghs gtq hkd hnl huf idr ils inr isk jmd jod jpy kes khr krw kwd kzt lbp lkr mad mdl mga mmk mxn myr ngn nok nzd pen pgk php pkr pln ron rub sar sek sgd svc thb try twd uah ugx usd uyu uzs vnd xaf xof zar zmw'.split(' ');
async function markets(){
 const [snapshot,stats,crypto,spot,last]=await Promise.all([
  load('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies='+fiatCodes.join(',')+'&include_24hr_change=true&include_last_updated_at=true&precision=full'),
  load('https://api.exchange.coinbase.com/products/stats'),
  load('https://api.coinbase.com/v2/currencies/crypto'),
  load('https://api.coinbase.com/v2/exchange-rates?currency=USD'),old
 ]);
 const cross=snapshot?.bitcoin,rates=spot?.data?.rates||{};
 const fx={},coins={};
 // The common asset cancels out in both ratios: BTC/EUR divided by BTC/USD.
 for(const code of fiatCodes){
  if(code==='usd')continue;
  const k=code.toUpperCase(),pct=cross?.[code+'_24h_change'],usdPct=cross?.usd_24h_change;
  if(valid(cross?.[code])&&valid(cross.usd)&&Number.isFinite(pct)&&Number.isFinite(usdPct)&&usdPct>-100){
   const delta=100*((100+pct)/(100+usdPct)-1);
   fx[k]={v:cross[code]/cross.usd,delta:Math.abs(delta)<1e-8?0:delta,at:cross.last_updated_at*1000,from:'CoinGecko'};
  }else if(last?.quotes?.fx?.[k]?.at>now-3600000)fx[k]=last.quotes.fx[k];
  else if(valid(+rates[k]))fx[k]={v:+rates[k],at:now,from:'Coinbase',delta:null};
 }
 const names=new Map((crypto?.data||[]).map(c=>[c.code,c.name]));
 for(const [pair,ticker] of Object.entries(stats||{})){
  if(!/^[A-Z0-9]+-USD$/.test(pair))continue;
  const k=pair.split('-')[0],s=ticker?.stats_24hour,v=+s?.last,base=+s?.open;
  if(!valid(v)||!valid(base)||!(+s.volume>0)||fx[k])continue;
  coins[k]={v,delta:100*(v/base-1),at:now,name:names.get(k)||last?.quotes?.coins?.[k]?.name||k,from:'Coinbase'};
 }
 for(const [k,q] of Object.entries(last?.quotes?.coins||{}))if(!coins[k]&&q.at>now-3600000)coins[k]=q;
 if(!coins.BTC||!coins.ETH||!coins.SOL||!coins.XRP){
  const alt=await load('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&per_page=250');
  if(Array.isArray(alt))for(const coin of alt){
   const k=coin.symbol.toUpperCase();
   if(!coins[k]&&/^[A-Z0-9]+$/.test(k)&&!fx[k]&&valid(coin.current_price)&&Number.isFinite(coin.price_change_percentage_24h))
    coins[k]={v:coin.current_price,delta:coin.price_change_percentage_24h,at:Date.parse(coin.last_updated),name:coin.name,from:'CoinGecko'};
  }
 }
 for(const k of ['BTC','ETH','SOL','XRP'])if(!coins[k]&&valid(+rates[k]))coins[k]={v:1/rates[k],at:now,from:'Coinbase',delta:null};
 return {fx:Object.keys(fx).length?fx:last?.quotes?.fx||{},coins:Object.keys(coins).length?coins:last?.quotes?.coins||{}};
}
const catalog=JSON.parse(await readFile('clubs.json','utf8'));
// Keep the schedule on GitHub Pages even for visitors who cannot reach ESPN.
// Refresh clubs with a due match immediately. Spread the other updates over six hours.
async function fixtures(){
 const prior=await old,teams={};
 const queue=Object.keys(catalog).sort((a,b)=>(prior?.teams?.[a]?.checked||0)-(prior?.teams?.[b]?.checked||0));
 async function worker(){
  while(queue.length){
   const id=queue.shift(),league=catalog[id].slug,previous=prior?.teams?.[id];
   const before=previous?.league===league?previous:null;
   const due=before?.next?.games.some(g=>g.at<=now&&g.at>=now-10800000);
   if(before?.checked>now-21600000&&!due&&!before?.live){teams[id]=before;continue}
   const [past,next]=await Promise.all([schedule(id,false,load,league,now),schedule(id,true,load,league,now)]);
   const recent=before?.next?.games.find(g=>g.at<=now&&g.at>=now-10800000)?.at||before?.live;
   const live=recent>now-10800000&&!past?.games.some(g=>g.at===recent)?recent:null;
   teams[id]={league,checked:past&&next?now:0,live,past:past||before?.past,next:next||before?.next};
  }
 }
 await Promise.all([worker(),worker(),worker()]);
 return teams;
}
const [weather,quotes,teams,prior]=await Promise.all([forecast(55.75,37.62,load),markets(),fixtures(),old]);
const data={at:now,weather:weather||prior?.weather,quotes,teams,catalog};
console.log('Weather',data.weather?.at,'rates',Object.keys(quotes.fx).length,Object.keys(quotes.coins).length,'teams',Object.values(teams).filter(t=>t.past&&t.next).length);
await writeFile('dist/sidebar.json',JSON.stringify(data));
for(const file of ['sidebar.css','sidebar.mjs','panel-data.mjs'])await copyFile(file,'dist/'+file);
await copyFile('feed-ui.mjs','dist/ui.mjs');
const html=await readFile('dist/index.html','utf8');
if(!html.includes('sidebar.css'))await writeFile('dist/index.html',html
  .replace("default-src 'self';","default-src 'self'; connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com;")
  .replace('src="./ui.mjs"','src="./ui.mjs?v=26"')
  .replace('</head>','<link rel="stylesheet" href="./sidebar.css?v=26"><script type="module" src="./sidebar.mjs?v=26"></script></head>')
  .replace('<section id="stream"','<div id="layout"><div id="rail"></div><div id="column"><section id="stream"')
  .replace('</main>','</div></div></main>'));
