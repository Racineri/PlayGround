(() => {
  'use strict';
  const STORE = 'fullcourt-universe-v1';
  const views = ['home','show','standings','awards','players','history','network'];
  const segments = [
    ['OPENING SHOW','The night, in one sentence.'],
    ['OVERALL RATINGS BOARD','The temperature across the league.'],
    ['FEATURED GAME RECAP','The game that bent the evening.'],
    ['FULL PRESS CONFERENCES','What they said — and what they meant.'],
    ['PLAYER PERSONALITY BOOK','The person behind the performance.'],
    ['LEAGUE HISTORY SPOTLIGHT','Tonight joins a longer story.'],
    ['LEAGUE GRAVITY CHECK','Who is pulling the season toward them?'],
    ['DESK MINI-GAME','Crown, Flame, or Fraud Watch.'],
    ['FIVE FAST TRUTHS','Five quick reads from the night.'],
    ['LEAGUE LEADERBOARD RADAR','The numbers moving the room.'],
    ['POSSESSION LAB','The detail inside the decisive sequence.'],
    ['STAT ODDITY BOARD','The number that refuses to sit still.'],
    ['NETWORK WEB','Follow the signal between stories.'],
    ['BENCH SIGNAL REPORT','What the sideline saw first.'],
    ['LORE METER','A universe gaining dimension.'],
    ['STANDINGS MAP','The new shape of the race.'],
    ['CLOSING SHOW','The final word before tomorrow.']
  ];
  const specialPlayers = ['Teely Barbosa','Julio Andrade','David Tavares'];
  const blank = () => ({lore:'', loreEntries:[], logs:'', episodes:[], players:[], east:[], west:[], awards:[], history:[], created:Date.now(), season:''});
  let state = load();
  let activeSegment = 0;
  let activeEpisode = state.episodes[0] || null;
  let toastTimer;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function load(){
    try {
      const saved=JSON.parse(localStorage.getItem(STORE));
      if(!saved || !Array.isArray(saved.episodes)) return blank();
      const fresh=blank();
      return {...fresh,...saved,players:Array.isArray(saved.players)?saved.players:[],east:Array.isArray(saved.east)?saved.east:[],west:Array.isArray(saved.west)?saved.west:[],awards:Array.isArray(saved.awards)?saved.awards:[],history:Array.isArray(saved.history)?saved.history:[],loreEntries:Array.isArray(saved.loreEntries)?saved.loreEntries:[]};
    } catch { return blank(); }
  }
  function persist(){ localStorage.setItem(STORE,JSON.stringify(state)); }
  function notify(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2500)}
  function setView(name){document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===`view-${name}`));document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));const title={home:'STUDIO CONTROL ROOM',show:'ON AIR / EPISODE',standings:'THE LANDSCAPE / STANDINGS',awards:'THE RACE / AWARDS RADAR',players:'THE DOSSIER ROOM / PLAYERS',history:'THE PERMANENT RECORD / HISTORY',network:'THE WEB / CONNECTIONS'};$('top-context').textContent=title[name]||'STUDIO';window.scrollTo({top:0,behavior:'smooth'});}
  function teamMatch(raw){
    const known=['Boston Celtics','New York Knicks','Milwaukee Bucks','Cleveland Cavaliers','Philadelphia 76ers','Miami Heat','Orlando Magic','Indiana Pacers','Chicago Bulls','Atlanta Hawks','Brooklyn Nets','Toronto Raptors','Denver Nuggets','Oklahoma City Thunder','Minnesota Timberwolves','LA Clippers','Los Angeles Clippers','Los Angeles Lakers','Phoenix Suns','Dallas Mavericks','New Orleans Pelicans','Golden State Warriors','Sacramento Kings','Houston Rockets','Memphis Grizzlies','San Antonio Spurs','Portland Trail Blazers','Utah Jazz','Charlotte Hornets','Washington Wizards','Detroit Pistons'];
    return known.find(t=>raw.toLowerCase().includes(t.toLowerCase()))||null;
  }
  function parseGame(text){
    const scoreMatch=text.match(/([A-Za-z][A-Za-z .'-]{1,35}?)\s+(\d{2,3})\s*[,–—-]+\s*([A-Za-z][A-Za-z .'-]{1,35}?)\s+(\d{2,3})/);
    let matchup='GAME NIGHT / LEAGUE WIDE',score='NO SCORE PROVIDED',winner='',loser='';
    if(scoreMatch){let a=scoreMatch[1].trim().replace(/\s+/g,' '),b=scoreMatch[3].trim().replace(/\s+/g,' ');matchup=`${a.toUpperCase()} VS. ${b.toUpperCase()}`;score=`${a.toUpperCase()} ${scoreMatch[2]} — ${b.toUpperCase()} ${scoreMatch[4]}`;winner=Number(scoreMatch[2])>Number(scoreMatch[4])?a:b;loser=winner===a?b:a;}
    const playerRows=[],seen=new Set();
    for(const value of text.split(/[\n;]+/).map(x=>x.trim()).filter(Boolean)){
      const stats=value.match(/(\d{1,2}(?:\.\d)?)\s*(?:PTS?|POINTS?)\b/i); if(!stats)continue;
      let name='';const colon=value.match(/^([A-ZÀ-ÿ][\p{L}.'’ -]{1,35})\s*:/u);if(colon)name=colon[1].trim();else {const prefix=value.match(/^([A-ZÀ-ÿ][\p{L}.'’ -]{1,35}?)\s+(?:had|finished|scored|with)\b/i);if(prefix)name=prefix[1].trim();}
      if(!name||name.length<3||/^(points|quarter|final|game|team|score)$/i.test(name)||seen.has(name.toLowerCase()))continue;
      seen.add(name.toLowerCase());const grab=re=>value.match(re)?.[1]||'—';
      playerRows.push({name,pts:stats[1],reb:grab(/(\d{1,2}(?:\.\d)?)\s*(?:REB|REBOUNDS?)\b/i),ast:grab(/(\d{1,2}(?:\.\d)?)\s*(?:AST|ASSISTS?)\b/i),stl:grab(/(\d{1,2}(?:\.\d)?)\s*(?:STL|STEALS?)\b/i),blk:grab(/(\d{1,2}(?:\.\d)?)\s*(?:BLK|BLOCKS?)\b/i),team:teamMatch(value)||teamMatch(text)||'Not specified',source:value});
    }
    const lines=text.split(/\n+/).map(x=>x.trim()).filter(Boolean);
    const decisive=lines.find(x=>/run|fourth|OT|overtime|buzzer|comeback|closes|closing|game-winner|final minute|injur|ejected/i.test(x))||'';
    const injuries=lines.filter(x=>/injur|miss \d+ games|questionable|out for/i.test(x));
    const possessions=lines.filter(x=>/possession|play-by-play|shot clock|turnover|screen|switch|coverage|pick.?and.?roll/i.test(x));
    return {matchup,score,winner,loser,players:playerRows,decisive,injuries,possessions,raw:text};
  }
  function awardLines(text,name){
    const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const playerMention=new RegExp(escaped,'i');
    const awardMention=/champion|championship|finals mvp|mvp|dpoy|defensive player|6moy|sixth man|roy|rookie of the year|mip|most improved|award|all-nba|all star/i;
    return [...new Set(text.split(/\n+/).map(row=>row.trim()).filter(row=>playerMention.test(row)&&awardMention.test(row)))];
  }
  function upsertPlayer(name,source,stats){
    let p=state.players.find(x=>x.name.toLowerCase()===name.toLowerCase());
    if(!p){p={name,team:'Not specified',archetype:'Not established in provided canon',personality:'Not established in provided canon',publicPersona:'Not established in provided canon',onCourtIdentity:'Not established in provided canon',leagueStatus:'Not established in provided canon',historicalStatus:'Not established in provided canon',bloodline:'Not established in provided canon',signatureMoves:'Not established in provided canon',currentNarrative:'Not established in provided canon',injuryContext:'No injury context provided',teamHistory:'Not established in provided canon',accolades:[],stats:{pts:'—',reb:'—',ast:'—',stl:'—'},notes:[]};state.players.push(p);}
    if(source){const line=source.trim();if(line&&!p.notes.includes(line))p.notes.push(line);const team=teamMatch(line);if(team)p.team=team.toUpperCase();}
    if(stats)p.stats={...p.stats,...stats};
    const allLore=state.lore;
    p.accolades=[...new Set([...(p.accolades||[]),...awardLines(allLore,name)])];
    return p;
  }
  function parseLore(text){
    const input=text.trim();if(!input)return;
    const rows=input.split(/\n+/).map(x=>x.trim()).filter(Boolean);
    const names=new Set([...specialPlayers,...state.players.map(p=>p.name)]);
    for(const line of rows){
      const match=line.match(/(?:^|\n)([A-ZÀ-ÿ][\p{L}.'’ -]{2,35})(?:\s*[—:-])/u);if(match)names.add(match[1].trim());
    }
    for(const name of names){
      const line=rows.find(x=>x.toLowerCase().includes(name.toLowerCase()));
      if(line){const p=upsertPlayer(name,line);const plain=line.replace(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),'').replace(/^\s*[—:-]\s*/,'').trim();
        if(plain){p.currentNarrative=plain; if(/archetype|role|style|identity/i.test(plain))p.archetype=plain;if(/personality|temperament|persona|charismatic|quiet|leader|volatile/i.test(plain))p.personality=plain;if(/bloodline|family|brother|father|sister|cousin/i.test(plain))p.bloodline=plain;if(/signature|move|stepback|fadeaway|post game/i.test(plain))p.signatureMoves=plain;if(/injur|questionable|out for/i.test(plain))p.injuryContext=plain;}
      }
    }
    const season=(input.match(/(?:season\s+)?(20\d{2}\s*[–-]\s*20\d{2})/i)||[])[1];if(season)state.season=season.replace(/\s/g,'');
    const conferences=[['east',/eastern conference|east standings/i],['west',/western conference|west standings/i]];
    for(const [key,re] of conferences){
      const start=rows.findIndex(x=>re.test(x));if(start<0)continue;const found=[];
      for(const row of rows.slice(start+1)){if(/conference|standings/i.test(row)&&found.length)break;const m=row.match(/^(.+?)\s+(\d{1,2})\s*[-–]\s*(\d{1,2})(?:\s+([.\d]+))?(?:\s+(W\d+|L\d+))?$/i);if(m)found.push([m[1].trim(),`${m[2]}–${m[3]}`,m[4]?m[4].startsWith('.')?m[4]:`.${m[4]}`:'—',m[5]||'—']);}
      if(found.length)state[key]=found;
    }
    for(const row of rows){
      if(/\b(champion|championship|finals mvp|mvp|dpoy|defensive player of the year|6moy|sixth man|roy|rookie of the year|mip|most improved)\b/i.test(row)){
        const existing=state.history.find(x=>x===row);if(!existing)state.history.unshift(row);
        for(const name of names)if(row.toLowerCase().includes(name.toLowerCase()))upsertPlayer(name,row);
        if(!state.awards.includes(row))state.awards.push(row);
      }
    }
  }
  function appendLore(text){
    const contribution=state.lore&&text.startsWith(state.lore)?text.slice(state.lore.length).trim():text.trim();
    if(!contribution||state.loreEntries.includes(contribution))return false;
    state.loreEntries.push(contribution);state.lore=state.lore?`${state.lore}\n\n${contribution}`:contribution;parseLore(contribution);return true;
  }
  function saveLore(){
    const text=$('lore-input').value.trim();if(!text){notify('Add canon in Input Lore before saving.');return;}
    if(!appendLore(text)){notify('No new canon to save. Add a new line or passage first.');return;}
    persist();renderAll();$('save-status').innerHTML='<i></i> ALL CHANGES SAVED';$('save-status').classList.remove('unsaved');notify('Lore saved to the permanent archive.');
  }
  function createEpisode(){
    const raw=$('logs-input').value.trim()||state.logs.trim();
    if(!raw){notify('Paste a game log into the textbox to build the show. No sample results are invented.');$('logs-input').focus();return;}
    state.logs=raw;const game=parseGame(raw);const num=state.episodes.length+1;const star=game.players.slice().sort((a,b)=>Number(b.pts)-Number(a.pts))[0];
    for(const row of game.players)upsertPlayer(row.name,row.source,{pts:row.pts,reb:row.reb,ast:row.ast,stl:row.stl});
    for(const name of specialPlayers)if(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i').test(raw)||state.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))upsertPlayer(name,raw.match(new RegExp(`[^\\n]*${name}[^\\n]*`,'i'))?.[0]||'');
    const involved=game.players.map(x=>x.name);for(const name of specialPlayers)if(raw.toLowerCase().includes(name.toLowerCase())&&!involved.some(x=>x.toLowerCase()===name.toLowerCase()))involved.push(name);
    const headline=star?`${star.name} made the night answer back.`:game.winner?`${game.winner} took the room.`:'The night belongs to the bold.';
    const thesis=game.decisive||`${game.winner?`${game.winner} got the result`:'The result is not stated'}. The archive will not invent what the tape does not tell us.`;
    const title=game.winner?`${game.winner} owns the final word`:game.matchup==='GAME NIGHT / LEAGUE WIDE'?'The night belongs to the bold':game.matchup;
    const episode={id:num,date:new Date().toISOString(),headline,title,thesis,game,star:star?.name||'',involved,segmentNotes:{},loreSize:state.lore.length};
    episode.segmentNotes={
      1:game.players.length?`${game.players.length} player stat line${game.players.length===1?'':'s'} parsed. ${game.winner?`${game.winner} won the stated final score.`:'No winner or final score was stated.'}`:'No player box-score lines were detected. Ratings remain unassigned rather than fabricated.',
      3:`${game.decisive||'No decisive sequence was explicitly supplied in the game log.'} ${game.score}. ${game.winner?`${game.winner} defeated ${game.loser}.`:'The final result remains unspecified.'}`,
      4:game.players.length?`Full press-conference transcript was not included. Questions for the room: what changed the game, what did the numbers miss, and what must carry into the next night? ${star?`${star.name} led the supplied scoring lines with ${star.pts} points.`:''}`:'No quotes were supplied; the show will not fabricate player or coach statements.',
      5:involved.length?involved.map(name=>formatDossier(state.players.find(p=>p.name.toLowerCase()===name.toLowerCase()))).join('\n\n'):'No materially involved player names were identified in this log. Add player lore or box-score lines to build permanent dossiers.',
      6:state.history.length?state.history.slice(0,8).join('\n'):`No champions or historical awards have been provided yet. The league history archive is ready for canon; no titles are assumed.`,
      7:game.winner?`${game.winner} gains one result in the record provided tonight. A single game is not enough to claim a standings or award-race shift without season context.`:'No result supplied, so league gravity cannot be assigned honestly. Provide season context to establish who is rising.',
      8:star?`CROWN: ${star.name} for the highest supplied points total (${star.pts}). FLAME: ${game.decisive||'no explicit swing supplied'}. FRAUD WATCH: not assigned; one game log is not enough evidence.`:'CROWN / FLAME / FRAUD WATCH remain open: the supplied tape has no parsed player box score.',
      9:fastTruths(game),
      10:leaderText(),
      11:game.possessions.length?game.possessions.join('\n'):`No possession-level play-by-play was supplied. The lab stays open rather than inventing a tactical sequence.`,
      12:game.players.length?`Highest parsed scoring line: ${star.name}, ${star.pts} points. Additional statistical oddities need comparable league or season data; no unsupported record claim is made.`:'No player stats were parsed, so the oddity board has no verified numbers tonight.',
      13:`The game connects ${game.players.map(p=>p.name).join(', ')||'no identified players'}${game.winner?` with ${game.winner}`:''}. Connections beyond this log appear only when saved canon establishes them.`,
      14:game.decisive||game.injuries.join('\n')||'No bench observations or rotation notes were provided. Add sideline notes to the game-log textbox to preserve them.',
      15:`PERMANENT LORE: ${state.lore.length} characters across ${state.loreEntries.length} saved canon update${state.loreEntries.length===1?'':'s'}. EPISODES: ${num}. DOSSIERS: ${state.players.length}. The meter measures archive depth, not truth or quality.`,
      16:`${game.winner?`${game.winner} adds a win and ${game.loser} a loss in this episode record.`:'Standings movement is not calculated without a verified standings table.'} Use Input Lore to provide the current conference tables.`,
      0:`${thesis} ${star?`The name on the marquee: ${star.name}, with ${star.pts} points in the supplied box score.`:'No player is elevated without a supplied stat line.'}`
    };
    if(game.injuries.length)episode.segmentNotes[13]=game.injuries.join('\n');
    state.episodes.unshift(episode);state.episodes=state.episodes.slice(0,100);persist();activeEpisode=episode;activeSegment=0;renderAll();setView('show');renderEpisode();
  }
  function formatDossier(p){
    if(!p)return 'The player file is not present in the permanent archive.';
    const awards=p.accolades?.length?p.accolades.map(x=>`• ${x}`).join('\n'):'Known awards: none listed in provided history. No accolades are inferred.';
    return `${p.name} — ${p.team}\nArchetype: ${p.archetype}\nCore personality: ${p.personality}\nPublic persona: ${p.publicPersona}\nOn-court identity: ${p.onCourtIdentity}\nLeague status: ${p.leagueStatus}\nHistorical status: ${p.historicalStatus}\nFamily / bloodline: ${p.bloodline}\nSignature moves: ${p.signatureMoves}\nCurrent narrative: ${p.currentNarrative}\nInjury context: ${p.injuryContext}\nTeam history: ${p.teamHistory}\nExact accolades / awards:\n${awards}\nLatest supplied stats: ${p.stats.pts} PTS · ${p.stats.reb} REB · ${p.stats.ast} AST`;
  }
  function fastTruths(game){
    const facts=[];
    facts.push(game.score==='NO SCORE PROVIDED'?'1. No final score was provided.':`1. Final score: ${game.score}.`);
    facts.push(game.winner?`2. Winner: ${game.winner}.`:'2. Winner: not identified.');
    facts.push(game.players.length?`3. ${game.players.length} player scoring line${game.players.length===1?'':'s'} parsed.`:'3. No player scoring lines parsed.');
    facts.push(game.decisive?`4. Turning point noted: ${game.decisive}`:'4. No turning point was explicitly described.');
    facts.push(game.injuries.length?`5. Injury note: ${game.injuries.join(' ')}`:'5. No injury note was supplied.');return facts.join('\n');
  }
  function leaderText(){
    if(!state.players.length)return 'No league leaders have been provided. Single-game lines are preserved in dossiers, but are not presented as season leaders.';
    return 'SUPPLIED DOSSIER STAT LINES (not a season leaderboard):\n'+state.players.map(p=>`${p.name}: ${p.stats.pts} PTS · ${p.stats.reb} REB · ${p.stats.ast} AST`).join('\n');
  }
  function renderEpisode(){
    const ep=activeEpisode||state.episodes[0];activeEpisode=ep||null;
    if(!ep){$('show-headline').textContent='The night belongs to the bold.';$('show-subtitle').textContent='Your first episode is one game log away.';$('show-episode-id').textContent='EPISODE 001';$('broadcast-time').textContent='AWAITING YOUR GAME LOG';$('broadcast-feature').innerHTML='THE GAME<br>CHANGES EVERYTHING';$('broadcast-tag').textContent='THE FEATURE';$('broadcast-matchup').textContent='GAME NIGHT / LEAGUE WIDE';$('broadcast-score').textContent='NO RESULTS INVENTED';$('segment-list').innerHTML=segments.map((s,i)=>`<div class="segment-row ${i===activeSegment?'active':''}" data-segment="${i}"><span class="segment-number">${String(i+1).padStart(2,'0')}</span><span>${esc(s[0])}</span><b>›</b></div>`).join('');renderSegment();return;}
    $('show-headline').textContent=ep.headline;$('show-subtitle').textContent=`${ep.game.matchup} · ${new Date(ep.date).toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})}`;$('show-episode-id').textContent=`EPISODE ${String(ep.id).padStart(3,'0')}`;$('broadcast-time').textContent=`EPISODE ${String(ep.id).padStart(3,'0')} · ON DEMAND`;$('broadcast-matchup').textContent=ep.game.matchup;
    $('segment-list').innerHTML=segments.map((s,i)=>`<div class="segment-row ${i===activeSegment?'active':''}" data-segment="${i}"><span class="segment-number">${String(i+1).padStart(2,'0')}</span><span>${esc(s[0])}</span><b>›</b></div>`).join('');renderSegment();
  }
  function renderSegment(){
    const ep=activeEpisode;const idx=activeSegment;let body='';
    if(!ep)body='<p>Paste game logs on the Studio page and start the next show. The broadcast will build all 17 recurring segments and keep the episode in this archive.</p>';
    else {const content=idx===2?`${ep.game.decisive||'No decisive sequence was explicitly supplied in the game log.'} ${ep.game.score}`:ep.segmentNotes[idx]||segments[idx][1];body=`<div class="segment-prose">${esc(content).split('\n').map(line=>`<p>${line||'&nbsp;'}</p>`).join('')}</div>`;}
    $('segment-detail').innerHTML=`<span class="detail-kicker">SEGMENT ${String(idx+1).padStart(2,'0')} / ${esc(segments[idx][0])}</span><h3>${esc(segments[idx][1])}</h3>${body}`;
    if(ep){$('broadcast-tag').textContent=segments[idx][0];$('broadcast-feature').innerHTML=esc(segments[idx][0]).replaceAll(' ','<br>');$('broadcast-score').textContent=idx===0?ep.thesis:ep.game.score;$('broadcast-matchup').textContent=ep.game.matchup;}
    document.querySelectorAll('.segment-row').forEach(r=>r.classList.toggle('active',Number(r.dataset.segment)===idx));
  }
  function renderTeams(target,rows){
    if(!rows.length){$(target).innerHTML='<p class="empty-state">No standings supplied yet. Paste a conference table into Input Lore; records will remain blank until canon provides them.</p>';return;}
    const header='<div class="team-header"><span>RK</span><span>FRANCHISE</span><span style="text-align:right">W–L</span><span style="text-align:right">WIN%</span><span style="text-align:right">FORM</span></div>';
    $(target).innerHTML=header+rows.map((r,i)=>`<div class="team-row"><span class="rank">${String(i+1).padStart(2,'0')}</span><span class="team-name">${esc(r[0])}</span><span class="record">${esc(r[1])}</span><span class="pct">${esc(r[2])}</span><span class="streak">${esc(r[3])}</span></div>`).join('');
  }
  function renderPlayers(){
    const q=$('player-search').value.toLowerCase();const found=state.players.filter(p=>`${p.name} ${p.team} ${p.archetype}`.toLowerCase().includes(q));$('player-count').textContent=String(state.players.length).padStart(2,'0');
    $('player-grid').innerHTML=found.length?found.map(p=>{const awards=p.accolades?.length?p.accolades.map(x=>`<li>${esc(x)}</li>`).join(''):'<li>Known awards: none listed in provided history.</li>';return `<article class="player-card" data-initial="${esc(p.name.split(' ').map(x=>x[0]).join(''))}"><div class="player-top"><div class="player-avatar">${esc(p.name.split(' ').map(x=>x[0]).join(''))}</div><span class="player-team">${esc(p.team)}</span></div><h3>${esc(p.name)}</h3><span class="player-position">${esc(p.archetype)}</span><p>${esc(p.currentNarrative)}</p><div class="player-stats"><span>PTS<b>${esc(p.stats.pts)}</b></span><span>REB<b>${esc(p.stats.reb)}</b></span><span>AST<b>${esc(p.stats.ast)}</b></span><span>AWARDS<b>${p.accolades?.length||'NONE LISTED'}</b></span></div><details class="dossier-details"><summary>OPEN FULL DOSSIER</summary><pre>${esc(formatDossier(p))}</pre><ul>${awards}</ul></details></article>`;}).join(''):'<div class="data-panel">No dossiers match that search. Dossiers are created from submitted lore and game logs—no default players are invented.</div>';
  }
  function renderAwards(){
    const rows=state.awards.slice(0,12);$('award-grid').innerHTML=rows.length?rows.map((a,i)=>`<article class="award-card"><span>CANON AWARD / ${String(i+1).padStart(2,'0')}</span><h3>${esc(a)}</h3><p>Recorded exactly as provided in saved lore.</p><strong>ARCHIVED / VERIFIED INPUT</strong></article>`).join(''):'<div class="data-panel empty-state">No awards or award-race claims have been provided. The game will not fabricate MVP, DPOY, ROY, or other award histories.</div>';
    $('leaderboard').innerHTML=state.players.length?state.players.map((p,i)=>`<div class="leader-row"><span>${String(i+1).padStart(2,'0')} &nbsp; ${esc(p.name)} / SUPPLIED PTS LINE</span><b>${esc(p.stats.pts)}</b></div>`).join(''):'<p class="card-copy">No player stat lines are archived yet.</p>';
  }
  function renderAll(){
    $('lore-input').value=state.lore;$('lore-count').textContent=`${state.lore.length} characters`;$('season-label').textContent=`SEASON ${state.season||'NOT SET'}`;$('date-label').textContent=`EPISODE ${String(state.episodes.length+1).padStart(3,'0')}`;$('stage-episode').textContent=`NO. ${String(state.episodes.length+1).padStart(3,'0')}`;
    if(state.logs&&!$('logs-input').value)$('logs-input').value=state.logs;$('logs-count').textContent=`${$('logs-input').value.length} characters`;
    renderTeams('east-table',state.east);renderTeams('west-table',state.west);renderPlayers();renderAwards();
    const meter=Math.min(100,Math.round((state.lore.length/1200)*36+Math.min(state.episodes.length,12)*4+Math.min(state.players.length,15)*2));$('lore-meter-value').textContent=`${meter}%`;$('lore-meter-fill').style.width=`${meter}%`;$('big-lore-meter').innerHTML=`${meter}<small>%</small>`;$('history-episodes').textContent=String(state.episodes.length).padStart(2,'0');$('history-players').textContent=String(state.players.length).padStart(2,'0');
    const timeline=[...state.episodes].map(e=>`<article class="timeline-entry episode-entry" data-episode="${e.id}"><time>EPISODE ${String(e.id).padStart(3,'0')} · ${new Date(e.date).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}</time><h3>${esc(e.title)}</h3><p>${esc(e.thesis)} ${e.game.score?`— ${esc(e.game.score)}`:''}</p><button class="timeline-open" data-open-episode="${e.id}">OPEN BROADCAST ↗</button></article>`);if(state.history.length)timeline.push(...state.history.map(h=>`<article class="timeline-entry"><time>PERMANENT LEAGUE HISTORY</time><h3>${esc(h)}</h3><p>Preserved from supplied canon; no details added.</p></article>`));if(state.lore)timeline.push(`<article class="timeline-entry"><time>FOUNDATION / CANON UPDATE · ${state.loreEntries.length} SAVES</time><h3>The universe remembers.</h3><p>${esc(state.lore.slice(0,700))}${state.lore.length>700?'…':''}</p></article>`);if(!timeline.length)timeline.push('<article class="timeline-entry"><time>THE FIRST PAGE</time><h3>History is waiting for its opening night.</h3><p>Save league lore or start a show. Nothing is pre-seeded; the permanent record begins with your input.</p></article>');$('timeline').innerHTML=timeline.join('');
    const latest=state.episodes[0];const bench=latest?.game.decisive||latest?.game.injuries.join(' ')||'The reserve unit is waiting for its first signal. Add game logs to see verified swing moments and rotation notes.';$('bench-report').innerHTML=`<div class="bench-item"><span>THE SWING</span><p>${esc(bench)}</p></div><div class="bench-item"><span>THE NEXT ADJUSTMENT</span><p>${esc(latest?.game.winner?`The ${latest.game.winner} need to prove this was a pattern, not a single night.`:'Rotation notes will develop alongside your game logs.')}</p></div><div class="bench-item"><span>SIDELINE TEMPERATURE</span><p>${latest?.star?`${esc(latest.star)} has the room listening after tonight's supplied performance.`:'Quiet before the next tip. The archive is listening.'}</p></div>`;
    const links=[['PLAYER DOSSIERS',state.players.length],['EPISODES AIRED',state.episodes.length],['CANON CHARACTERS',new Set(state.players.map(p=>p.name)).size],['RIVALRY THREADS',(state.lore.match(/rival/gi)||[]).length]];$('lore-web-list').innerHTML=links.map(x=>`<div class="lore-link"><span>${x[0]}</span><b>${String(x[1]).padStart(2,'0')} NODES</b></div>`).join('');renderEpisode();
  }
  $('save-lore').addEventListener('click',saveLore);
  $('lore-input').addEventListener('input',()=>{$('lore-count').textContent=`${$('lore-input').value.length} characters`;$('save-status').innerHTML='<i></i> UNSAVED CANON';$('save-status').classList.add('unsaved');});
  $('logs-input').addEventListener('input',()=>{$('logs-count').textContent=`${$('logs-input').value.length} characters`;state.logs=$('logs-input').value;persist();});
  $('start-show').addEventListener('click',()=>{const text=$('lore-input').value.trim();if(text&&text!==state.lore){appendLore(text);persist();$('save-status').innerHTML='<i></i> ALL CHANGES SAVED';$('save-status').classList.remove('unsaved');}createEpisode();});
  document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
  document.querySelectorAll('[data-view="home"]').forEach(b=>b.addEventListener('click',e=>{if(b.tagName==='A')e.preventDefault();setView('home')}));
  document.addEventListener('click',e=>{
    const row=e.target.closest('.segment-row');if(row){activeSegment=Number(row.dataset.segment);renderEpisode();}
    const open=e.target.closest('[data-open-episode]');if(open){activeEpisode=state.episodes.find(x=>x.id===Number(open.dataset.openEpisode))||state.episodes[0];activeSegment=0;setView('show');renderEpisode();}
  });
  $('next-segment').addEventListener('click',()=>{activeSegment=(activeSegment+1)%segments.length;renderEpisode();});$('player-search').addEventListener('input',renderPlayers);
  $('new-game').addEventListener('click',()=>{$('confirm-modal').classList.add('open');$('confirm-modal').setAttribute('aria-hidden','false');});
  $('cancel-new').addEventListener('click',()=>{$('confirm-modal').classList.remove('open');$('confirm-modal').setAttribute('aria-hidden','true');});
  $('confirm-new').addEventListener('click',()=>{state=blank();activeEpisode=null;activeSegment=0;localStorage.removeItem(STORE);$('logs-input').value='';$('logs-count').textContent='0 characters';$('confirm-modal').classList.remove('open');$('confirm-modal').setAttribute('aria-hidden','true');renderAll();setView('home');notify('A fresh, empty league universe is ready.');});
  $('confirm-modal').addEventListener('click',e=>{if(e.target===$('confirm-modal'))$('cancel-new').click();});
  $('sound-toggle').addEventListener('click',e=>{e.currentTarget.classList.toggle('active');notify(e.currentTarget.classList.contains('active')?'Studio signal on.':'Studio signal muted.');});
  renderAll();
})();
