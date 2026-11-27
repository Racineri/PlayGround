const STORAGE_KEY = 'afterbuzz-universe-v1';
const sampleLogs = `BOSTON CELTICS 112 — NEW YORK KNICKS 108
Jayson Tatum: 34 PTS, 8 REB, 6 AST — took over late.
Jalen Brunson: 31 PTS, 4 REB, 9 AST — kept New York within reach.
Jaylen Brown: 22 PTS, 7 REB, 3 AST.
Derrick White hit the go-ahead three with 38 seconds left.
Boston closed on a 9–2 run. The Garden was loud all night.`;
const initialState = {lore:[], episodes:[], players:{}, standings:{}, lastSaved:null, latest:null, canon:'',
  records:[{year:'1980s',title:'The Showtime Standard',detail:'Pace, poetry, and a league learning to dream in color.'},{year:'1990s',title:'The Last Dance Era',detail:'A dynasty turns every regular season into a measuring stick.'},{year:'2000s',title:'The Beautiful Rivalry',detail:'A new generation learns that legacy is built in June.'}]};
let state = loadState();
let currentSegment = 0;
let archiveFilter = 'ALL';
let toastTimer;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function loadState(){try{return {...structuredClone(initialState),...JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}')}}catch{return structuredClone(initialState)}}
function persist(){localStorage.setItem(STORAGE_KEY,JSON.stringify(state));updatePulse()}
function showToast(message){const t=$('#toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2600)}
function pad(n){return String(n).padStart(2,'0')}
function updatePulse(){
  $('#episodes-count').textContent=pad(state.episodes.length);
  $('#lore-count-stat').textContent=pad(state.lore.length);
  $('#players-count').textContent=pad(Object.keys(state.players).length);
  $('#next-episode-number').textContent=`EP. ${String(state.episodes.length+1).padStart(3,'0')}`;
  $('#show-nav-count').textContent=String(state.episodes.length).padStart(2,'0');
  $('#season-label').textContent=`SEASON ${String(Math.floor(state.episodes.length/10)+1).padStart(2,'0')}`;
  $('#last-saved').textContent=state.lastSaved ? `LAST SAVE · ${new Date(state.lastSaved).toLocaleDateString(undefined,{month:'short',day:'numeric'}).toUpperCase()}` : 'WAITING FOR YOUR FIRST SAVE';
  $('#memory-label').textContent=state.lore.length||state.episodes.length?'CANON SYNCED':'CANON READY';
  $('#ticker-copy').textContent=state.latest?.headline || 'The desk is clear. The next great debate is yours to write.';
}
function saveLore(){
  const text=$('#lore-input').value.trim();
  if(!text){showToast('Add a canon note first — the archive is ready.');$('#lore-input').focus();return}
  state.canon=text;
  state.lore.unshift({text,created:new Date().toISOString(),kind:'CANON'});
  state.lastSaved=new Date().toISOString();persist();showToast('Canon saved. The league will remember.');
}
function parseGame(text){
  const lines=text.split(/\n+/).map(x=>x.trim()).filter(Boolean);
  let matchup=null;
  const scorePatterns=[/^(.+?)\s+(\d{2,3})\s*[—–-]\s*(.+?)\s+(\d{2,3})$/i,/^(.+?)\s+(\d{2,3})\s*[-:]\s*(\d{2,3})\s+(.+)$/i,/^(.+?)\s+(\d{2,3})\s+(?:def\.?|beat|over)\s+(.+?)\s+(\d{2,3})$/i];
  for(const line of lines){let m=line.match(scorePatterns[0]);if(m){matchup={away:m[1].replace(/\b(100|112|108)\b$/,'').trim(),a:+m[2],home:m[3].trim(),b:+m[4]};break}
    m=line.match(scorePatterns[1]);if(m){matchup={away:m[1].trim(),a:+m[2],home:m[4].trim(),b:+m[3]};break}
    m=line.match(scorePatterns[2]);if(m){matchup={away:m[1].trim(),a:+m[2],home:m[3].trim(),b:+m[4]};break}}
  if(!matchup){const fallback=lines.find(x=>/\b\d{2,3}\s*[-–]\s*\d{2,3}\b/.test(x));if(fallback){const m=fallback.match(/(.+?)\s+(\d{2,3})\s*[-–]\s*(\d{2,3})\s*(.*)/);if(m)matchup={away:m[1].trim()||'VISITORS',a:+m[2],home:m[4].trim()||'HOME',b:+m[3]}}}
  matchup ||= {away:'BOSTON CELTICS',a:112,home:'NEW YORK KNICKS',b:108};
  const players=[];
  for(const line of lines){
    const m=line.match(/^([A-Z][A-Za-z.'’ -]{2,28}?)\s*[:—-]\s*(.+)$/);
    if(!m||/^(BOSTON|NEW YORK|LOS ANGELES|GOLDEN STATE|PHOENIX|MILWAUKEE|DENVER|DALLAS|MIAMI|CHICAGO|TORONTO|PHILADELPHIA|CLEVELAND|ORLANDO|INDIANA|BROOKLYN|ATLANTA|DETROIT|HOUSTON|MEMPHIS|MINNESOTA|OKLAHOMA|PORTLAND|SACRAMENTO|SAN ANTONIO|UTAH|CHARLOTTE|WASHINGTON)/i.test(m[1]))continue;
    if(/\d/.test(m[2]))players.push({name:m[1].trim(),stats:m[2].trim(),pts:(m[2].match(/(\d+)\s*(?:PTS|POINTS)/i)||[])[1]||'',reb:(m[2].match(/(\d+)\s*(?:REB|REBOUNDS)/i)||[])[1]||'',ast:(m[2].match(/(\d+)\s*(?:AST|ASSISTS)/i)||[])[1]||''});
  }
  return {matchup,players,lines,raw:text};
}
function makeEpisode(data){
  const {matchup:m,players,lines}=data;
  const winner=m.a>=m.b?m.away:m.home, loser=m.a>=m.b?m.home:m.away, winScore=Math.max(m.a,m.b),loseScore=Math.min(m.a,m.b),margin=winScore-loseScore;
  const player=players[0], second=players[1];
  const context=lines.filter(x=>!/^\w.*\d{2,3}\s*[—–-]\s*\w/.test(x)&&!players.some(p=>x.startsWith(p.name))).slice(0,3);
  const headline=player?`${player.name} puts a signature on ${winner}'s late-night statement.`:`${winner} takes the final word in a ${margin}-point statement.`;
  const close=lines.find(x=>/run|buzzer|three|seconds|fourth|overtime|rally|comeback|lead/i.test(x))||`${winner} found the final answer when the game tightened.`;
  const records=players.map(p=>{const key=p.name.toLowerCase();state.players[key]={name:p.name,stats:p.stats,team:players.indexOf(p)===0?winner:loser,appearances:(state.players[key]?.appearances||0)+1,latest:new Date().toISOString()};return p});
  const wkey=winner.toUpperCase(), lkey=loser.toUpperCase();
  state.standings[wkey]??={team:winner,w:0,l:0};state.standings[lkey]??={team:loser,w:0,l:0};state.standings[wkey].w++;state.standings[lkey].l++;
  const episode={id:Date.now(),number:state.episodes.length+1,created:new Date().toISOString(),winner,loser,winScore,loseScore,players,raw:data.raw,headline,title:`${winner} ${winScore} · ${loser} ${loseScore}`,margin,close,context,records};
  episode.segments=[
    {title:'Opening Thesis',eyebrow:'THE OPENING THESIS',lede:headline,body:[`The scoreboard reads ${winner} ${winScore}, ${loser} ${loseScore}. But a box score is only the first draft of the truth. Tonight, ${winner} leaves with the result; ${loser} leaves with a question that will follow them into the next game.`,`${margin<=5?'A one-possession ending turns every decision into evidence.':margin>=15?'The margin grew wide, but the tape asks where the game actually broke.':'The margin says close. The final stretch says who stayed composed.'} ${close}`]},
    {title:'Featured Game',eyebrow:'GAME FILM · FEATURED',lede:`${winner} ${winScore} — ${loser} ${loseScore}`,body:[`${winner} found the cleaner closing sequence in a contest that refused to settle early. ${close}`,context.length?context.join(' '):'The game turned on patience, pressure, and one last execution at the edge of the clock.'],stats:[{value:`${winScore}`,label:`${winner} POINTS`},{value:`${loseScore}`,label:`${loser} POINTS`},{value:`+${margin}`,label:'FINAL MARGIN'}]},
    {title:'Press Conference',eyebrow:'THE POSTGAME ROOM',lede:'A microphone changes the temperature of a win.',body:[`${player?.name||winner+'’s closer'} will be asked about the moment that decided it. The answer matters less than what the room hears underneath it: relief, belief, or a challenge aimed at the next opponent.`,`For ${loser}, the question is sharper. Was this a missed opportunity — or a blueprint for the rematch?`],quote:`“${close.replace(/[.!?]$/,'')}.”`},
    {title:'Personality Book',eyebrow:'PLAYER PERSONALITY BOOK',lede:player?`${player.name} · the moment-maker`: 'The habits behind the headline.',body:[player?`${player.name} moves into tonight's book with a fresh entry: ${player.stats}. Numbers describe the night; temperament describes what comes next.`:"No individual line was supplied, so tonight's dossier belongs to the team that kept its nerve.",second?`${second.name} gets the counter-entry. ${second.stats} keeps the debate alive even in defeat — a performance that refuses to be reduced to the final score.`:'The next game will reveal whether this result becomes a pattern or stays a one-night interruption.']},
    {title:'History Spotlight',eyebrow:'FROM THE LEAGUE ARCHIVE',lede:'History never repeats cleanly. It rhymes in pressure.',body:[`${winner} adds another line to a story that stretches beyond one night. The great teams are remembered not just for how often they win, but for the way their wins become reference points.`,`The archive keeps the score. The canon keeps the meaning. Tonight's entry: a late-game answer, preserved for the next time these teams meet.`]},
    {title:'Standings Map',eyebrow:'THE LEAGUE, IN MOTION',lede:`One result. Two records. A wider ripple.`,body:[`${winner} adds a win; ${loser} takes a loss. The standings move by a single line tonight, but the emotional table shifts more dramatically: confidence on one side, urgency on the other.`],stats:[{value:`${state.standings[wkey].w}–${state.standings[wkey].l}`,label:`${winner} RECORD`},{value:`${state.standings[lkey].w}–${state.standings[lkey].l}`,label:`${loser} RECORD`},{value:'↗',label:'RACE PRESSURE'}]},
    {title:'Award Races',eyebrow:'THE HARDWARE WATCH',lede:'Every big night files a quiet campaign contribution.',body:[player?`${player.name}'s ${player.stats} enters the MVP conversation as evidence, not a verdict. One performance can raise a name; consistency is what keeps it there.`:'The award race remains open. Tonight, team execution is the strongest argument on the tape.',`${second?second.name+' remains in the frame with a performance that complicates the winner-takes-all version of the story.':'The next box score will tell us whether this result has an individual face.'}`]},
    {title:'Leaderboard Radar',eyebrow:'THE NUMBERS DESK',lede:'A stat line is a signal. A pattern is a story.',body:[players.length?`${players.slice(0,3).map(p=>`${p.name}: ${p.stats}`).join(' · ')}. These are the names the radar follows into the next episode.`:'No player stats were pasted into the tape. Add a box score next time and the radar will remember the names.',`The system tracks players across episodes, turning scattered nights into a durable record. What repeats becomes a trend; what breaks the trend becomes the next debate.`]},
    {title:'Lore Meter',eyebrow:'CANON CHECK',lede:'Did tonight become part of the mythology?',body:[`${margin<=3?'HIGH DRAMA':margin>=15?'STATEMENT WIN':'THE DEBATE STAYS OPEN'} · ${winner} over ${loser}. The lore meter rises when the ending gives the season a new sentence to remember.`,`Saved canon notes: ${state.lore.length}. Every note you preserve can shape the way the desk interprets future nights.`],stats:[{value:margin<=3?'92':margin<=8?'78':'64',label:'DRAMA INDEX'},{value:pad(state.lore.length),label:'CANON NOTES'},{value:'LIVE',label:'MEMORY STATE'}]},
    {title:'Network Web',eyebrow:'RIVALRIES & RELATIONSHIPS',lede:'Every result is connected to the next one.',body:[`${winner} and ${loser} are now linked in the season's story web. A close finish creates unfinished business; a decisive finish creates a target.`,`The network grows with each show: players, teams, pressure moments, and saved lore become one evolving map. Add a rivalry or history note in Input Lore and the relationship becomes permanent.`]},
    {title:'Bench Signal',eyebrow:'THE BENCH SIGNAL REPORT',lede:'The game is often decided before the stars speak.',body:[`Tonight's bench signal: ${margin<=5?'late-game trust was the hidden currency.':margin>=15?'depth and sustained pressure helped stretch the margin.':'the supporting cast kept the game balanced until the closing minutes.'}`,`Watch the rotation next time. The first substitution pattern can tell us whether a coach is protecting a lead, chasing a matchup, or searching for a spark.`]},
    {title:'Closing Show',eyebrow:'THE FINAL WORD',lede:`${winner} gets the win. The story is still in motion.`,body:[`The tape is filed, the numbers are logged, and the league moves on — but not unchanged. ${winner} has something to defend. ${loser} has something to answer.`,`That's the Afterbuzz: the game ends, the meaning keeps playing. We'll see you after the next buzzer.`]}
  ];
  return episode;
}
let activeEpisode=null;
function dateLabel(date){return new Date(date).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}
function goTo(view){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active-view'));
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  $(`#${view}-view`).classList.add('active-view');
  if(view==='show')renderShow();if(view==='archive')renderArchive();if(view==='league')renderLeague();
  window.scrollTo({top:0,behavior:'smooth'});
}
function generateShow(){
  const text=$('#logs-input').value.trim()||sampleLogs;
  const data=parseGame(text);
  const ep=makeEpisode(data);
  state.episodes.unshift(ep);state.latest={headline:ep.headline};state.lastSaved=new Date().toISOString();
  activeEpisode=ep;currentSegment=0;persist();renderShow();goTo('show');showToast(`Episode ${String(ep.number).padStart(3,'0')} is on air.`);
}
function renderShow(){
  const root=$('#show-view'), ep=activeEpisode||state.episodes[0];
  if(!ep){root.innerHTML=`<div class="content-page"><div class="page-eyebrow">◉ &nbsp; THE BROADCAST</div><h1 class="page-title">The show is <em>yours to start.</em></h1><p class="page-deck">Paste a game log on the studio desk and launch your first episode.</p><div class="empty-state" style="margin-top:24px"><b>The studio is standing by.</b>Go to Studio and press “Start The Next Show” to create tonight's broadcast.</div></div>`;return}
  const seg=ep.segments[Math.min(currentSegment,ep.segments.length-1)];
  root.innerHTML=`<div class="content-page"><div class="page-eyebrow"><span>◉</span> AFTERBUZZ ORIGINAL · EPISODE ${String(ep.number).padStart(3,'0')}</div><div class="show-banner"><div><div class="panel-kicker">TONIGHT'S FEATURE · ${esc(dateLabel(ep.created).toUpperCase())}</div><h2>${esc(ep.title)}</h2><p>${esc(ep.headline)}</p></div><div class="banner-meta"><b>ON AIR</b>12 SEGMENTS · CANON PRESERVED</div></div><div class="episode-layout"><aside class="segment-list"><div class="segment-list-title">THE RUN OF SHOW</div>${ep.segments.map((s,i)=>`<button class="segment-tab ${i===currentSegment?'selected':''}" data-segment="${i}"><span class="segment-no">${String(i+1).padStart(2,'0')}</span><span>${esc(s.title)}</span><span class="segment-arrow">›</span></button>`).join('')}</aside><article class="segment-content"><div class="segment-eyebrow">${esc(seg.eyebrow)}</div><h2>${esc(seg.title)}</h2><p class="segment-lede">${esc(seg.lede)}</p>${seg.stats?`<div class="segment-data">${seg.stats.map(s=>`<div class="data-chip"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('')}</div>`:''}<div class="segment-copy">${seg.body.map(p=>`<p>${esc(p)}</p>`).join('')}${seg.quote?`<div class="quote-box">${esc(seg.quote)}<br><small style="font:7px var(--mono);color:#ab9368;letter-spacing:1px">THE POSTGAME ROOM</small></div>`:''}</div><div class="segment-bottom"><span class="segment-progress">SEGMENT ${String(currentSegment+1).padStart(2,'0')} / ${String(ep.segments.length).padStart(2,'0')}</span><button class="next-segment" id="next-segment">${currentSegment===ep.segments.length-1?'Replay opening':'Next segment'} &nbsp;→</button></div></article></div></div>`;
  root.querySelectorAll('.segment-tab').forEach(b=>b.addEventListener('click',()=>{currentSegment=+b.dataset.segment;renderShow()}));
  $('#next-segment').addEventListener('click',()=>{currentSegment=(currentSegment+1)%ep.segments.length;renderShow()});
}
function renderArchive(){
  const root=$('#archive-view');
  const items=[...state.episodes.map(ep=>({kind:'EPISODE',title:ep.title,detail:ep.headline,date:ep.created,id:ep.id,ep})),...Object.values(state.players).map(p=>({kind:'PLAYER DOSSIER',title:p.name,detail:`${p.team||'LEAGUE'} · ${p.stats} · ${p.appearances} appearance${p.appearances===1?'':'s'}`,date:p.latest,player:p})),...state.lore.map((l,i)=>({kind:'CANON NOTE',title:l.text.split(/[.!?\n]/)[0].slice(0,75)||'Canon entry',detail:l.text,date:l.created,index:i}))];
  const filtered=archiveFilter==='ALL'?items:items.filter(i=>i.kind===archiveFilter);
  root.innerHTML=`<div class="content-page"><div class="page-eyebrow">▤ &nbsp; THE PERMANENT RECORD</div><h1 class="page-title">What the league <em>remembers.</em></h1><p class="page-deck">Every show, player, and piece of lore stays in your local archive.</p><div class="archive-toolbar"><span class="panel-kicker">${String(filtered.length).padStart(2,'0')} ENTRIES IN THE VAULT</span><div class="archive-filter">${['ALL','EPISODE','PLAYER DOSSIER','CANON NOTE'].map(x=>`<button class="filter-chip ${archiveFilter===x?'active':''}" data-filter="${x}">${x==='PLAYER DOSSIER'?'PLAYERS':x==='CANON NOTE'?'CANON':x==='EPISODE'?'SHOWS':x}</button>`).join('')}</div></div>${filtered.length?`<div class="archive-grid">${filtered.map(i=>`<article class="archive-card" ${i.player?`data-player="${esc(i.player.name)}"`:i.ep?`data-episode="${i.id}"`:''}><div class="archive-card-head"><span class="archive-type">${esc(i.kind)}</span><span class="archive-mark">${i.kind==='EPISODE'?'◉':i.kind==='CANON NOTE'?'∞':'✦'}</span></div><h3>${esc(i.title)}</h3><p>${esc(i.detail)}</p><div class="archive-card-foot"><span>${esc(dateLabel(i.date).toUpperCase())}</span><span>${i.kind==='EPISODE'?'OPEN EPISODE ↗':i.player?'VIEW DOSSIER ↗':'PRESERVED ↗'}</span></div></article>`).join('')}</div>`:`<div class="empty-state"><b>The vault is waiting for its first story.</b>Save a canon note or launch an episode to start building the record.</div>`}</div>`;
  root.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{archiveFilter=b.dataset.filter;renderArchive()}));
  root.querySelectorAll('[data-player]').forEach(card=>card.addEventListener('click',()=>openDossier(card.dataset.player)));
  root.querySelectorAll('[data-episode]').forEach(card=>card.addEventListener('click',()=>{activeEpisode=state.episodes.find(ep=>String(ep.id)===card.dataset.episode)||state.episodes[0];currentSegment=0;goTo('show')}));
}
function openDossier(name){
  const p=Object.values(state.players).find(x=>x.name===name);if(!p)return;
  const modal=document.createElement('div');modal.className='dossier-modal';modal.innerHTML=`<div class="dossier-box"><button class="dossier-close" aria-label="Close">×</button><div class="dossier-meta">PLAYER PERSONALITY BOOK · ACTIVE DOSSIER</div><h2>${esc(p.name)}</h2><div class="dossier-meta">${esc(p.team||'LEAGUE')} · ${p.appearances} RECORDED APPEARANCE${p.appearances===1?'':'S'}</div><p><b style="color:#e6c785">LATEST LINE</b><br>${esc(p.stats)}</p><p>The archive is tracking this player across your saved episodes. Add context to Input Lore to define their personality, rivalries, and place in the league's mythology.</p><button class="next-segment close-dossier">Back to archive &nbsp;→</button></div>`;
  document.body.append(modal);modal.querySelector('.dossier-close').onclick=()=>modal.remove();modal.querySelector('.close-dossier').onclick=()=>modal.remove();modal.onclick=e=>{if(e.target===modal)modal.remove()};
}
function renderLeague(){
  const root=$('#league-view');
  const teams=Object.values(state.standings).sort((a,b)=>b.w-a.w||a.l-b.l);
  const players=Object.values(state.players).sort((a,b)=>(parseInt(b.stats.match(/\d+/)?.[0]||0)-parseInt(a.stats.match(/\d+/)?.[0]||0))).slice(0,5);
  root.innerHTML=`<div class="content-page"><div class="page-eyebrow">⌖ &nbsp; THE WIDER PICTURE</div><h1 class="page-title">A league in <em>motion.</em></h1><p class="page-deck">Standings, award races, and the long view — shaped by your saved game logs.</p><div class="league-grid"><section class="league-panel"><h3>Standings Map</h3><div class="panel-caption">RECORDS BUILT FROM YOUR EPISODES · WINNER FIRST</div>${teams.length?`<table class="standings-table"><thead><tr><th>POS</th><th>TEAM</th><th>W</th><th>L</th><th>FORM</th></tr></thead><tbody>${teams.map((t,i)=>`<tr><td>${String(i+1).padStart(2,'0')}</td><td>${esc(t.team)}</td><td>${t.w}</td><td>${t.l}</td><td>${t.w>=t.l?'↗':'↘'}</td></tr>`).join('')}</tbody></table>`:`<div class="empty-state" style="margin-top:15px;padding:24px"><b>No standings yet.</b>Each generated show adds a win and a loss to the map.</div>`}</section><section class="league-panel"><h3>Award Races</h3><div class="panel-caption">MVP RADAR · MOMENTUM IS NOT A VERDICT</div>${players.length?players.map((p,i)=>`<div class="race-item"><span class="race-rank">${String(i+1).padStart(2,'0')}</span><span class="race-avatar">${esc(p.name.split(' ').map(w=>w[0]).join('').slice(0,2))}</span><span class="race-copy"><b>${esc(p.name)}</b><span>${esc(p.team||'LATEST PERFORMANCE')}</span></span><span class="race-score">${esc(p.stats.match(/\d+\s*(?:PTS|POINTS)/i)?.[0]||'LIVE')}</span></div>`).join(''):`<div class="empty-state" style="margin-top:15px;padding:24px"><b>The ballot is blank.</b>Player stat lines in your game logs seed the award radar.</div>`}</section><section class="league-panel"><h3>League History Spotlight</h3><div class="panel-caption">THE LONG MEMORY · A FEW REFERENCE POINTS</div><div class="history-list">${state.records.map(r=>`<div class="history-item"><span class="history-year">${esc(r.year)}</span><b>${esc(r.title)}</b><span>CANON</span></div>`).join('')}</div></section><section class="league-panel"><h3>Lore Meter</h3><div class="panel-caption">CANON STRENGTH · STORIES THAT STICK</div><div class="segment-data" style="margin-top:20px"><div class="data-chip"><b>${state.episodes.length?Math.min(99,54+state.episodes.length*7):'—'}</b><span>UNIVERSE HEAT</span></div><div class="data-chip"><b>${String(state.lore.length).padStart(2,'0')}</b><span>CANON NOTES</span></div><div class="data-chip"><b>${String(Object.keys(state.players).length).padStart(2,'0')}</b><span>PLAYER THREADS</span></div></div><p class="segment-copy">The meter grows with the archive. Save personal histories, rivalries, or league rules from the studio to give future episodes more context.</p></section></div></div>`;
}
function initialize(){
  $('#lore-input').value=state.canon||'';
  $('#logs-input').value=sampleLogs;
  $('#lore-input').addEventListener('input',()=>$('#lore-count').textContent=`${$('#lore-input').value.length} characters`);
  $('#save-lore').addEventListener('click',saveLore);
  $('#start-show').addEventListener('click',generateShow);
  document.querySelectorAll('.nav-item').forEach(button=>button.addEventListener('click',()=>goTo(button.dataset.view)));
  $('#new-game').addEventListener('click',()=>$('#confirm-modal').hidden=false);
  $('#cancel-reset').addEventListener('click',()=>$('#confirm-modal').hidden=true);
  $('#confirm-reset').addEventListener('click',()=>{localStorage.removeItem(STORAGE_KEY);state=structuredClone(initialState);activeEpisode=null;currentSegment=0;archiveFilter='ALL';$('#lore-input').value='';$('#lore-count').textContent='0 characters';$('#confirm-modal').hidden=true;persist();goTo('studio');showToast('A fresh universe. The first page is yours.');});
  $('#confirm-modal').addEventListener('click',e=>{if(e.target.id==='confirm-modal')$('#confirm-modal').hidden=true});
  $('#sound-toggle').addEventListener('click',e=>{e.currentTarget.classList.toggle('sound-on');e.currentTarget.textContent=e.currentTarget.classList.contains('sound-on')?'◖)))':'◖))';showToast('Ambient audio is visual-only in this build.');});
  $('#lore-count').textContent=`${$('#lore-input').value.length} characters`;
  if(state.episodes.length)activeEpisode=state.episodes[0];
  updatePulse();drawStudio();
}
function drawStudio(){
  const canvas=$('#studio-canvas'),ctx=canvas.getContext('2d');let width=0,height=0,tick=0;
  const resize=()=>{const dpr=Math.min(window.devicePixelRatio||1,2);width=canvas.clientWidth;height=canvas.clientHeight;canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)};
  resize();window.addEventListener('resize',resize);
  function frame(){tick+=.004;ctx.clearRect(0,0,width,height);const glow=ctx.createRadialGradient(width*.5,height*.55,0,width*.5,height*.55,Math.max(width,height)*.65);glow.addColorStop(0,'rgba(169,127,65,.14)');glow.addColorStop(.38,'rgba(62,92,112,.07)');glow.addColorStop(1,'rgba(5,9,15,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
    const horizon=height*.64;ctx.strokeStyle='rgba(186,159,106,.09)';ctx.lineWidth=1;
    for(let i=-9;i<=9;i++){ctx.beginPath();ctx.moveTo(width*.5+i*2,horizon);ctx.lineTo(width*.5+i*width*.11,height);ctx.stroke()}
    for(let j=1;j<=9;j++){const y=horizon+(height-horizon)*Math.pow(j/9,1.8);ctx.beginPath();ctx.moveTo(width*.04,y);ctx.lineTo(width*.96,y);ctx.stroke()}
    const sweep=(Math.sin(tick)+1)/2;const beam=ctx.createLinearGradient(width*(.1+sweep*.55),0,width*(.33+sweep*.55),height*.75);beam.addColorStop(0,'rgba(227,183,105,0)');beam.addColorStop(.5,'rgba(227,183,105,.07)');beam.addColorStop(1,'rgba(227,183,105,0)');ctx.fillStyle=beam;ctx.fillRect(0,0,width,height);
    requestAnimationFrame(frame)}frame();
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('#confirm-modal').hidden=true;document.querySelector('.dossier-modal')?.remove()}});
initialize();
