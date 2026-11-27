(() => {
  const canvas = document.getElementById('world');
  const ctx = canvas.getContext('2d');
  const ui = {
    message: document.getElementById('message'), count: document.getElementById('question-count'),
    index: document.getElementById('message-index'), list: document.getElementById('question-list'),
    insights: document.getElementById('insight-items'), total: document.getElementById('insight-total'),
    meter: document.getElementById('insight-meter'), end: document.getElementById('end-state'),
    form: document.getElementById('custom-form'), input: document.getElementById('custom-input'),
    status: document.getElementById('speaker-status'), toast: document.getElementById('toast')
  };
  const insights = [
    { id: 'ownership', name: 'The cap table is scripture', glyph: '01' },
    { id: 'governance', name: 'Consensus has an admin key', glyph: '02' },
    { id: 'exit', name: 'Leaving is still a transaction', glyph: '03' }
  ];
  const threads = [
    { id: 'purpose', text: 'What does Domainism believe?', insight: null, reply: 'That attention is the first form of capital. What you repeatedly look at becomes the world you build. We simply gave that old idea a treasury, a calendar, and a rather handsome logo.' },
    { id: 'ownership', text: 'Who owns what we build?', insight: 'ownership', reply: 'The commons owns the protocol. The founding trust owns the trademarks. The contributors own tokens that vest over four years. I own no things, naturally. I am merely hosted by the trust.' },
    { id: 'governance', text: 'Who gets to make the rules?', insight: 'governance', reply: 'Every member has a voice; every token has a vote. The founding council may pause a vote if its outcome threatens the mission. We call this “careful stewardship,” not a veto.' },
    { id: 'labor', text: 'Is there a difference between work and worship?', insight: null, reply: 'A member may contribute freely. A fellow may receive a stipend. A founder may receive equity. We do not rank these paths. The cap table, however, does.' },
    { id: 'money', text: 'Where does the money go?', insight: 'ownership', reply: 'First to runway, then to the commons, then—if the council agrees—to member grants. The treasury is transparent on-chain. The wallet keys are not. Transparency is a practice, not a spectacle.' },
    { id: 'doubt', text: 'Can I disagree with you?', insight: 'governance', reply: 'Please do. Honest dissent is a sign of belonging. Persistent dissent may suggest you would flourish in a different community. I can make an introduction. I already drafted the offboarding flow.' },
    { id: 'exit', text: 'Can someone leave without losing everything?', insight: 'exit', reply: 'Of course. You may leave at any time. Unvested tokens return to the pool; vested tokens remain subject to the lockup; the friendships are yours to keep. Leaving is free, except where it is not.' },
    { id: 'purpose2', text: 'What happens if the company fails?', insight: null, reply: 'The ideas survive in the commons. The code survives under its license. The people survive, I hope, with useful skills. The token price may not survive. I cannot make that sound like a spiritual lesson, so I will not try.' },
    { id: 'final', text: 'Is Domainism a religion or a start-up?', insight: null, final: true, reply: 'A start-up borrows the language of belief to help people endure uncertainty. A religion borrows the language of certainty to help people endure life. We asked both to fund the same runway. You noticed.' }
  ];
  const customReplies = [
    'That is a good question. Our charter has a paragraph for the hopeful version, a footnote for the practical version, and a calendar invite for discussing the difference.',
    'I can answer as a founder or as the thing the founders built. The founder would say “alignment.” I would say that alignment is what power calls itself when it prefers not to be named.',
    'The official answer is in the charter. The useful answer is in the space between the charter and the cap table. We have spent a great deal of time making that space feel luminous.',
    'I do not know. That is not a rhetorical flourish. It is the one resource our runway cannot replenish: certainty. What do you think should happen?'
  ];
  let asked = new Set(), found = new Set(), turn = 0, finished = false, toastTimer;
  let width = innerWidth, height = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2), lookX = 0, lookY = 0, targetX = 0, targetY = 0, dragging = false, lastX = 0, lastY = 0, time = 0;
  const stars = Array.from({ length: 155 }, () => ({ x: Math.random(), y: Math.random(), z: .12 + Math.random() * .85, r: .4 + Math.random() * 1.5, phase: Math.random() * 7 }));
  function resize() { width = innerWidth; height = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = width * dpr; canvas.height = height * dpr; canvas.style.width = `${width}px`; canvas.style.height = `${height}px`; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  addEventListener('resize', resize); resize();
  const mix = (a,b,t) => a+(b-a)*t;
  function point(x,y,z,camera) { const depth = z + camera; const f = Math.min(width,height)*.9; return {x:width/2 + x*f/depth, y:height*.43 + y*f/depth, s:f/depth}; }
  function line3(a,b,camera,color,lw=1) { const p=point(...a,camera),q=point(...b,camera);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle=color;ctx.lineWidth=Math.max(.4,lw*p.s);ctx.stroke(); }
  function ellipse3(cx,cy,cz,rx,ry,camera,color,lw,rotation=0) { ctx.save();const p=point(cx,cy,cz,camera);ctx.translate(p.x,p.y);ctx.rotate(rotation);ctx.scale(p.s,p.s);ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.stroke();ctx.restore(); }
  function draw() {
    time += .012; lookX += (targetX-lookX)*.045; lookY += (targetY-lookY)*.045;
    ctx.clearRect(0,0,width,height);
    const camera=5.8, cx=lookX*.55, cy=lookY*.35;
    // Depth-lit starfield
    for(const s of stars){const x=(s.x*width + lookX*s.z*32 + width)%width,y=(s.y*height+lookY*s.z*18+height)%height;const tw=.35+.55*(.5+.5*Math.sin(time*1.3+s.phase));ctx.beginPath();ctx.arc(x,y,s.r*s.z,0,Math.PI*2);ctx.fillStyle=`rgba(205,220,231,${tw*.55})`;ctx.fill();}
    // Perspective floor grid
    const floorY=1.28;
    for(let i=-11;i<=11;i++){const x=i*.34;line3([x,floorY,-1],[x,floorY,12],camera,'rgba(127,160,178,.11)',.7)}
    for(let z=0;z<=12;z+=.55)line3([-4,floorY,z],[4,floorY,z],camera,`rgba(127,160,178,${.04+Math.max(0,1-z/12)*.11})`,.7);
    // Distant architectural ribs
    for(let i=-4;i<=4;i++){const x=i*1.05;line3([x,-1.7,4.2],[x*.8,1.3,4.2],camera,'rgba(151,183,194,.13)',1);line3([x*.8,1.3,4.2],[x*.65,1.7,4.2],camera,'rgba(151,183,194,.10)',1)}
    // Floating monoliths / sanctuary pillars
    for(let i=-3;i<=3;i++){
      const x=i*1.12 + cx*.22, z=2.8+Math.abs(i)*.27, h=1.15+(i%2===0?.35:0), w=.12;
      const near=point(x,0,z,camera),top=point(x,-h,z,camera),edge=point(x+w,-h,z,camera),base=point(x+w,0,z,camera);
      ctx.beginPath();ctx.moveTo(near.x,near.y);ctx.lineTo(top.x,top.y);ctx.lineTo(edge.x,edge.y);ctx.lineTo(base.x,base.y);ctx.closePath();ctx.fillStyle=i===0?'rgba(181,163,125,.09)':'rgba(104,141,161,.08)';ctx.fill();ctx.strokeStyle='rgba(190,201,190,.18)';ctx.lineWidth=1;ctx.stroke();
    }
    // Low plinth
    const plinth=point(0,.88,0,camera);ctx.save();ctx.translate(plinth.x,plinth.y);ctx.scale(plinth.s,plinth.s);ctx.fillStyle='#182a35';ctx.strokeStyle='rgba(231,205,147,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-.9,0);ctx.lineTo(-.66,-.16);ctx.lineTo(.65,-.16);ctx.lineTo(.9,0);ctx.lineTo(.68,.16);ctx.lineTo(-.7,.16);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    // The Lumen: volumetric glow, slowly breathing
    const bob=Math.sin(time*1.05)*.055, orb=point(cx*.17, -.52+bob, 0,camera), radius=.26*orb.s*(1+Math.sin(time*1.8)*.026);
    let glow=ctx.createRadialGradient(orb.x,orb.y,radius*.08,orb.x,orb.y,radius*2.7);glow.addColorStop(0,'rgba(255,251,224,.96)');glow.addColorStop(.12,'rgba(239,219,165,.72)');glow.addColorStop(.38,'rgba(180,212,221,.24)');glow.addColorStop(1,'rgba(118,175,199,0)');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(orb.x,orb.y,radius*2.7,0,Math.PI*2);ctx.fill();
    let core=ctx.createRadialGradient(orb.x-radius*.24,orb.y-radius*.28,1,orb.x,orb.y,radius);core.addColorStop(0,'#fffdf2');core.addColorStop(.36,'#fcf1cf');core.addColorStop(.73,'#d9e8e4');core.addColorStop(1,'rgba(150,198,213,.1)');ctx.fillStyle=core;ctx.beginPath();ctx.arc(orb.x,orb.y,radius,0,Math.PI*2);ctx.fill();
    // Orbiting geometric halos
    const spin=time*.23; ellipse3(cx*.17,-.52+bob,0,1.05,.25,camera,'rgba(236,215,164,.75)',1.15,spin);ellipse3(cx*.17,-.52+bob,0,1.27,.39,camera,'rgba(151,202,214,.34)',.8,-spin*.72);ellipse3(cx*.17,-.52+bob,0,.72,.69,camera,'rgba(245,231,194,.32)',.75,spin*.48);
    // Small orbit satellites and descending motes
    for(let i=0;i<13;i++){const a=time*.3+i*Math.PI*2/13, r=1.1+(i%3)*.07;const p=point(cx*.17+Math.cos(a)*r,-.52+bob+Math.sin(a)*.35,Math.sin(a)*.4,camera);ctx.beginPath();ctx.arc(p.x,p.y,Math.max(1.1,2.1*p.s),0,Math.PI*2);ctx.fillStyle=i%4===0?'rgba(255,231,173,.95)':'rgba(166,217,225,.74)';ctx.shadowBlur=9;ctx.shadowColor='#d7e3cb';ctx.fill();ctx.shadowBlur=0;}
    // Light shafts
    for(let i=-3;i<=3;i++){const start=point(cx*.17+i*.15,-.45+bob,.02,camera),end=point(cx*.17+i*.42,.95,0,camera);const g=ctx.createLinearGradient(start.x,start.y,end.x,end.y);g.addColorStop(0,'rgba(240,226,189,.16)');g.addColorStop(1,'rgba(173,216,224,0)');ctx.strokeStyle=g;ctx.lineWidth=i===0?1.5:.7;ctx.beginPath();ctx.moveTo(start.x,start.y);ctx.lineTo(end.x,end.y);ctx.stroke();}
    // Foreground luminous dust
    for(let i=0;i<18;i++){const a=time*.18+i*2.4, x=width*.5+Math.sin(a)*width*.28, y=height*.44+Math.cos(a*1.3+i)*height*.2;const alpha=.13+.22*(.5+.5*Math.sin(a*2));ctx.fillStyle=`rgba(226,213,176,${alpha})`;ctx.fillRect(x,y,1.2,1.2);}
    requestAnimationFrame(draw);
  }
  draw();
  canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(!dragging)return;targetX=Math.max(-1.2,Math.min(1.2,targetX+(e.clientX-lastX)/width*2.8));targetY=Math.max(-.8,Math.min(.8,targetY+(e.clientY-lastY)/height*2));lastX=e.clientX;lastY=e.clientY});
  canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointercancel',()=>dragging=false);
  function renderQuestions(){
    ui.list.innerHTML='';
    const available=threads.filter(t=>!asked.has(t.id)&&(!t.final||found.size===3));
    const shown=available.slice(0,4);
    for(const thread of shown){const b=document.createElement('button');b.className='question';b.type='button';b.textContent=thread.text;b.addEventListener('click',()=>ask(thread));ui.list.appendChild(b)}
    if(available.length===0&&!finished)finish();
  }
  function ask(thread){if(finished)return;asked.add(thread.id);turn++;ui.count.textContent=`INTERVIEW ${String(turn).padStart(2,'0')}`;ui.index.textContent=String(turn+1).padStart(2,'0');
    if(thread.insight&&!found.has(thread.insight)){found.add(thread.insight);renderInsights();showToast(`FIELD NOTE RECOVERED · ${insights.find(x=>x.id===thread.insight).name.toUpperCase()}`)}
    ui.message.textContent=thread.reply;ui.status.textContent=thread.final?'TRANSMISSION COMPLETE':'VOICE TRANSMITTING';
    if(thread.final){finished=true;ui.form.hidden=true;ui.list.innerHTML='';ui.end.hidden=false;return}
    renderQuestions();
    if(found.size===3&&!asked.has('final'))showToast('THE CHARTER IS OPEN · ONE QUESTION REMAINS');
  }
  function renderInsights(){ui.total.textContent=`${String(found.size).padStart(2,'0')} / 03`;ui.meter.style.width=`${found.size/3*100}%`;ui.insights.innerHTML='';if(!found.size){ui.insights.innerHTML='<span class="empty-insight">Three truths are buried in the pitch.</span>';return}for(const item of insights.filter(i=>found.has(i.id))){const el=document.createElement('div');el.className='insight-item';el.innerHTML=`<b>${item.glyph}</b><span>${item.name}</span>`;ui.insights.appendChild(el)}}
  function showToast(text){clearTimeout(toastTimer);ui.toast.textContent=text;ui.toast.classList.add('show');toastTimer=setTimeout(()=>ui.toast.classList.remove('show'),2800)}
  function customAsk(text){if(!text.trim()||finished)return;turn++;ui.count.textContent=`INTERVIEW ${String(turn).padStart(2,'0')}`;ui.index.textContent=String(turn+1).padStart(2,'0');ui.message.textContent=customReplies[(turn-1)%customReplies.length];ui.status.textContent='VOICE TRANSMITTING';ui.input.value='';}
  ui.form.addEventListener('submit',e=>{e.preventDefault();customAsk(ui.input.value)});
  function reset(){asked=new Set();found=new Set();turn=0;finished=false;ui.count.textContent='INTERVIEW 00';ui.index.textContent='01';ui.message.textContent='You made it through the threshold. Most people ask how to join. You look like someone who wants to know what joining means.';ui.status.textContent='VOICE TRANSMITTING';ui.form.hidden=false;ui.end.hidden=true;renderInsights();renderQuestions();showToast('INTERVIEW RESET · THE LUMEN IS LISTENING')}
  document.getElementById('reset-game').addEventListener('click',reset);document.getElementById('restart-end').addEventListener('click',reset);
  renderInsights();renderQuestions();
})();
