export async function schedule(id,next,load,league,now=Date.now()){
  if(!['eng.1','eng.2','ita.1'].includes(league)||!/^\d+$/.test(id))return null;
  const d=await load('https://site.api.espn.com/apis/site/v2/sports/soccer/'+league+'/teams/'+id+'/schedule'+(next?'?fixture=true':''));
  if(String(d?.team?.id)!==id||!Array.isArray(d?.events))return null;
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
    }else if(event.timeValid===false||c.timeValid===false)game.tbd=true;
    games.push(game);
  }
  return {at:now,games:games.sort((a,b)=>next?a.at-b.at:b.at-a.at)};
}
export async function forecast(lat,lon,load){
  const c=(await load('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&wind_speed_unit=ms&timeformat=unixtime'))?.current;
  if(c&&[c.time,c.temperature_2m,c.apparent_temperature,c.wind_speed_10m,c.weather_code].every(Number.isFinite))
    return {at:c.time*1000,temp:c.temperature_2m,feels:c.apparent_temperature,wind:c.wind_speed_10m,code:c.weather_code};
  return null;
}
