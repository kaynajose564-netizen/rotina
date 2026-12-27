const $=s=>document.querySelector(s);const $$=s=>[...document.querySelectorAll(s)];
const storeKey='kayna-control-v1';let parsedData=null;try{parsedData=JSON.parse(localStorage.getItem(storeKey)||'null')}catch(e){parsedData=null}let data=Object.assign({tasks:[],xp:0,minutes:0,streak:0,lastDay:null,theme:'dark',goalMinutes:50,history:{},totalSessions:0,goalBonusDay:null},parsedData&&typeof parsedData==='object'?parsedData:{});if(!Array.isArray(data.tasks))data.tasks=[];if(!data.history||typeof data.history!=='object'||Array.isArray(data.history))data.history={};['xp','minutes','streak','totalSessions'].forEach(k=>{data[k]=Number(data[k])||0});if(![30,50,60,90,120].includes(Number(data.goalMinutes)))data.goalMinutes=50;
const save=()=>localStorage.setItem(storeKey,JSON.stringify(data));const level=()=>Math.floor(data.xp/100)+1;const day=()=>new Date().toLocaleDateString('en-CA');
function render(){const done=data.tasks.filter(t=>t.done).length;$('#home-level').textContent='Nível '+level();$('#home-xp').textContent=data.xp+' XP acumulados';$('#home-streak').textContent=effectiveStreak()+' dias 🔥';$('#home-tasks').textContent=done+'/'+data.tasks.length;$('#home-progress').style.width=(data.xp%100)+'%';$('#home-progress-label').textContent=(data.xp%100)+' de 100 XP para o próximo nível';$('#study-level').textContent=level();$('#study-xp').textContent=data.xp+' XP';$('#task-count').textContent=data.tasks.length+' tarefas';$('#task-list').innerHTML=data.tasks.length?data.tasks.map(t=>'<div class="task '+(t.done?'done':'')+'"><input type="checkbox" data-task="'+t.id+'" '+(t.done?'checked':'')+'><div class="task-main"><b>'+esc(t.name)+'</b><small>'+esc(t.subject||'Geral')+'</small></div><span class="xp">+'+t.xp+' XP</span><button class="delete" data-delete="'+t.id+'" aria-label="Excluir missão">×</button></div>').join(''):'<p class="empty">Nenhuma missão ainda. Adicione a primeira!</p>';$('#ach-first').textContent=done>=1?'Desbloqueada':'Bloqueada';$('#ach-first').className=done>=1?'unlocked':'locked';$('#ach-five').textContent=done>=5?'Desbloqueada':'Bloqueada';$('#ach-five').className=done>=5?'unlocked':'locked';$('#ach-hour').textContent=data.minutes>=60?'Desbloqueada':'Bloqueada';$('#ach-hour').className=data.minutes>=60?'unlocked':'locked';document.body.classList.toggle('light',data.theme==='light');renderMotivation();if(window.__renderLife)window.__renderLife()}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function addXP(n){data.xp+=n;save();render()}
$('#task-form').addEventListener('submit',e=>{e.preventDefault();data.tasks.unshift({id:Date.now(),name:$('#task-name').value.trim(),subject:$('#task-subject').value.trim(),xp:Number($('#task-xp').value),done:false});e.target.reset();save();render()});
$('#task-list').addEventListener('change',e=>{if(!e.target.matches('[data-task]'))return;const t=data.tasks.find(x=>x.id===Number(e.target.dataset.task));if(!t)return;if(e.target.checked&&!t.done){t.done=true;markStudyDay();addXP(t.xp)}else if(!e.target.checked&&t.done){t.done=false;data.xp=Math.max(0,data.xp-t.xp)}save();render()});
$('#task-list').addEventListener('click',e=>{const b=e.target.closest('[data-delete]');if(!b)return;const t=data.tasks.find(x=>x.id===Number(b.dataset.delete));if(t?.done)data.xp=Math.max(0,data.xp-t.xp);data.tasks=data.tasks.filter(x=>x.id!==Number(b.dataset.delete));save();render()});
$$('.nav').forEach(b=>b.addEventListener('click',()=>show(b.dataset.view)));$$('[data-go]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.go)));function show(v){$$('.view').forEach(x=>x.classList.toggle('show',x.id===v));$$('.nav').forEach(x=>x.classList.toggle('active',x.dataset.view===v));$('#page-title').textContent=({home:'Visão geral',study:'KAYNÃ STUDY',pc:'KAYNÃ PC'})[v];window.scrollTo({top:0,behavior:'smooth'})}
$('#theme').onclick=()=>{data.theme=data.theme==='light'?'dark':'light';save();render()};
let total=25*60,left=total,interval=null;const display=()=>$('#timer-display').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');$$('[data-min]').forEach(b=>b.onclick=()=>{if(interval)return;total=Number(b.dataset.min)*60;left=total;$$('[data-min]').forEach(x=>x.classList.toggle('selected',x===b));display()});
$('#timer-start').onclick=()=>{if(interval){clearInterval(interval);interval=null;$('#timer-start').textContent='Continuar';return}if(left<=0)return;$('#timer-start').textContent='Pausar';interval=setInterval(()=>{left--;display();if(left<=0){clearInterval(interval);interval=null;$('#timer-start').textContent='Começar';registerStudy(Math.round(total/60))}},1000)};
$('#timer-reset').onclick=()=>{if(interval)clearInterval(interval);interval=null;left=total;display();$('#timer-start').textContent='Começar'};

async function refreshDesktopMetrics(){if(!window.kaynaDesktop?.isDesktop)return;try{const m=await window.kaynaDesktop.getMetrics();const cards=$('#pc .pc-card');const fmt=v=>v==null?'Indisponível':v;const pct=v=>v==null?'—':v.toFixed(1)+'%';if(cards[0]){cards[0].querySelector('strong').textContent=pct(m.cpu.usage);cards[0].querySelector('small').textContent=(m.cpu.brand||'Processador')+' • '+(m.cpu.cores||'—')+' núcleos'}if(cards[1]){cards[1].querySelector('strong').textContent=pct(m.memory.percent);cards[1].querySelector('small').textContent=m.memory.used==null?'Memória indisponível':(m.memory.used/1073741824).toFixed(1)+' / '+(m.memory.total/1073741824).toFixed(1)+' GB'}if(cards[2]){const gpu=m.gpu?.[0];cards[2].querySelector('strong').textContent=gpu?.utilization==null?'—':pct(gpu.utilization);cards[2].querySelector('small').textContent=gpu?(gpu.model+' • '+(gpu.vram?gpu.vram+' MB VRAM':'VRAM não informada')+(gpu.temperature!=null?' • '+gpu.temperature+' °C':'')):'GPU não identificada'}if(cards[3]){const d=m.disks?.[0];cards[3].querySelector('strong').textContent=d?pct(d.percent):'—';cards[3].querySelector('small').textContent=d?d.mount+' • '+(d.size/1073741824).toFixed(0)+' GB':'Disco indisponível'}if(cards[4]){const temp=m.gpu?.[0]?.temperature??m.temperature;cards[4].querySelector('strong').textContent=temp==null?'—':temp.toFixed(0)+' °C';cards[4].querySelector('small').textContent=temp==null?'Sensor não disponível':(m.gpu?.[0]?.temperature!=null?'Temperatura da GPU NVIDIA':'Temperatura da CPU')}if(cards[5]){cards[5].querySelector('strong').textContent='—';cards[5].querySelector('small').textContent='Não disponível: requer integração específica com jogos/overlay'}const notice=$('#pc .notice');if(notice){notice.querySelector('b').textContent='● Monitoramento desktop conectado';notice.querySelector('p').textContent='Leituras atualizadas automaticamente. Alguns sensores podem não estar disponíveis neste computador.'}const badge=$('#pc .section-intro .pill');if(badge){badge.textContent='DESKTOP CONECTADO';badge.className='pill green'}}catch(e){console.error('Falha ao ler sensores:',e)}}if(window.kaynaDesktop?.isDesktop){refreshDesktopMetrics();setInterval(refreshDesktopMetrics,2500)}


// --- Motivação para estudar (aditivo: mesma chave localStorage, dados antigos preservados) ---
const QUOTES=[
['Seja forte e corajoso. Não tenha medo, pois o Senhor, o seu Deus, estará com você por onde você andar.','Josué 1:9'],
['Tudo posso naquele que me fortalece.','Filipenses 4:13'],
['Disciplina é fazer hoje o que seu eu de amanhã vai agradecer.',''],
['Um passo de cada vez. Todo dia. Sem parar.',''],
['O Senhor é a minha força e o meu escudo; nele o meu coração confia.','Salmos 28:7'],
['Você não precisa estar motivado. Precisa começar. A motivação vem depois.',''],
['Entregue o seu caminho ao Senhor; confie nele, e ele agirá.','Salmos 37:5'],
['25 minutos de foco hoje valem mais que 5 horas de intenção amanhã.',''],
['Porque sou eu que conheço os planos que tenho para vocês, planos de fazê-los prosperar.','Jeremias 29:11'],
['Quem estuda um pouco todo dia chega onde quem só espera vontade nunca chega.',''],
['Esforça-te e tem bom ânimo; não temas, nem te espantes.','Josué 1:9'],
['Seu futuro emprego está sendo construído na sessão de hoje.',''],
['A fé sem obras é morta. Estude como quem acredita.','Tiago 2:26'],
['Não compare seu capítulo 1 com o capítulo 20 de ninguém. Continue.',''],
['O choro pode durar uma noite, mas a alegria vem pela manhã.','Salmos 30:5'],
['Constância vence talento quando o talento não é constante.',''],
['Agrada-te do Senhor, e ele satisfará os desejos do teu coração.','Salmos 37:4'],
['Foco é dizer não pra distração e sim pro seu objetivo 2027.',''],
['Sede fortes e corajosos; não temais, porque o Senhor vai convosco.','Deuteronômio 31:6'],
['Cada missão concluída é prova de que você não desistiu.',''],
['Deus não te deu espírito de covardia, mas de poder, amor e equilíbrio.','2 Timóteo 1:7'],
['Estudar cansado também conta. O que não conta é não tentar.',''],
['Espere no Senhor. Seja forte! Coragem! Espere no Senhor.','Salmos 27:14'],
['Pequenos avanços diários viram resultados que ninguém ignora.',''],
['O coração do homem planeja o seu caminho, mas o Senhor lhe dirige os passos.','Provérbios 16:9'],
['Não precisa ser perfeito. Precisa ser hoje.',''],
['Aquele que começou a boa obra em vocês vai completá-la.','Filipenses 1:6'],
['Sua disciplina de hoje é a liberdade de amanhã.',''],
['Buscai primeiro o Reino de Deus, e todas as outras coisas vos serão acrescentadas.','Mateus 6:33'],
['Quem mantém a sequência nos dias difíceis constrói a vida que quer.',''],
['Levanta, respira, ora e estuda. Um passo a vencer, todo dia.','']
];
function dateKey(d){return d.toLocaleDateString('en-CA')}
function todayEntry(){const t=day();if(!data.history[t]||typeof data.history[t]!=='object')data.history[t]={minutes:0,sessions:0};data.history[t].minutes=Number(data.history[t].minutes)||0;data.history[t].sessions=Number(data.history[t].sessions)||0;return data.history[t]}
function effectiveStreak(){const today=day();const yesterday=dateKey(new Date(Date.now()-86400000));return (data.lastDay===today||data.lastDay===yesterday)?(Number(data.streak)||0):0}
function markStudyDay(){const today=day();if(data.lastDay!==today){const yesterday=dateKey(new Date(Date.now()-86400000));data.streak=data.lastDay===yesterday?(Number(data.streak)||0)+1:1;data.lastDay=today}}
function quoteOfDay(){const now=new Date();const start=new Date(now.getFullYear(),0,0);const dayOfYear=Math.floor((now-start)/86400000);return QUOTES[dayOfYear%QUOTES.length]}
function celebrate(text){const box=$('#study-celebration');if(box){box.textContent=text;box.hidden=false;clearTimeout(celebrate._t);celebrate._t=setTimeout(()=>{box.hidden=true},7000)}confetti()}
function confetti(){if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const wrap=document.createElement('div');wrap.className='confetti-wrap';wrap.setAttribute('aria-hidden','true');const colors=['#9a7bff','#5f9bff','#43d6a0','#ffb45e','#f5f6ff'];for(let i=0;i<70;i++){const piece=document.createElement('i');piece.style.left=(Math.random()*100)+'%';piece.style.background=colors[i%colors.length];piece.style.animationDelay=(Math.random()*0.4)+'s';piece.style.animationDuration=(2.2+Math.random()*1.4)+'s';piece.style.transform='rotate('+(Math.random()*360)+'deg)';wrap.appendChild(piece)}document.body.appendChild(wrap);setTimeout(()=>wrap.remove(),4200)}
function registerStudy(minutes){const mins=Math.max(1,Math.round(Number(minutes)||0));const entry=todayEntry();const before=entry.minutes;data.minutes=(Number(data.minutes)||0)+mins;entry.minutes+=mins;entry.sessions+=1;data.totalSessions=(Number(data.totalSessions)||0)+1;markStudyDay();let xpGain=Math.max(5,mins);const goal=Number(data.goalMinutes)||50;const hitGoal=before<goal&&entry.minutes>=goal;let bonus=0;if(hitGoal&&data.goalBonusDay!==day()){bonus=20;data.goalBonusDay=day();xpGain+=bonus}data.xp=(Number(data.xp)||0)+xpGain;save();render();if(hitGoal)celebrate('🎉 Meta do dia batida! '+entry.minutes+' min de estudo'+(bonus?' e +'+bonus+' XP de bônus':'')+'. Orgulho de você, Kaynã!');else celebrate('✅ Sessão registrada! +'+xpGain+' XP • '+entry.minutes+' de '+goal+' min hoje. Continue firme!')}
function renderMotivation(){const q=quoteOfDay();const quoteEl=$('#daily-quote');if(!quoteEl)return;quoteEl.textContent='“'+q[0]+'”';$('#daily-quote-ref').textContent=q[1]?'— '+q[1]:'Frase do dia • muda todo dia, pra você não enjoar.';const entry=(data.history&&data.history[day()])||{minutes:0,sessions:0};const todayMinutes=Number(entry.minutes)||0;const todaySessions=Number(entry.sessions)||0;const goal=Number(data.goalMinutes)||50;const pct=Math.min(100,Math.round(todayMinutes/goal*100));$('#goal-label').textContent=todayMinutes+' de '+goal+' min';$('#goal-progress').style.width=pct+'%';$('#goal-progressbar').setAttribute('aria-valuenow',String(pct));const select=$('#goal-select');if(select&&select.value!==String(goal))select.value=String(goal);$('#goal-message').textContent=todayMinutes>=goal?'🎉 Meta batida hoje! Se quiser, faz mais uma sessão e voa.':todayMinutes===0?'Comece com uma sessão de 25 min. Você consegue!':'Faltam '+(goal-todayMinutes)+' min pra bater a meta de hoje. Tá perto!';const streak=effectiveStreak();$('#study-streak').textContent='🔥 '+streak+(streak===1?' dia seguido':' dias seguidos');$('#study-sessions-today').textContent='⏱️ '+todaySessions+(todaySessions===1?' sessão hoje':' sessões hoje');$('#study-next-level').textContent='⭐ Faltam '+(100-((Number(data.xp)||0)%100))+' XP pro próximo nível';const timerSessions=$('#timer-sessions');if(timerSessions)timerSessions.textContent='Sessões concluídas: '+(Number(data.totalSessions)||0)+' no total • '+todaySessions+' hoje';const labels=['dom','seg','ter','qua','qui','sex','sáb'];let week='';for(let i=6;i>=0;i--){const d=new Date(Date.now()-i*86400000);const e=(data.history&&data.history[dateKey(d)])||{minutes:0};const m=Number(e.minutes)||0;const h=Math.max(8,Math.min(100,Math.round(m/goal*100)));week+='<div class="week-day'+(m>0?' done':'')+(i===0?' today':'')+'" title="'+m+' min"><i style="height:'+h+'%"></i><span>'+labels[d.getDay()]+'</span><small>'+m+'m</small></div>'}$('#week-row').innerHTML=week;const setAch=(id,ok)=>{const el=$(id);if(el){el.textContent=ok?'Desbloqueada':'Bloqueada';el.className=ok?'unlocked':'locked'}};setAch('#ach-goal',todayMinutes>=goal);setAch('#ach-streak3',streak>=3);setAch('#ach-300',(Number(data.minutes)||0)>=300)}
const goalSelect=$('#goal-select');if(goalSelect)goalSelect.addEventListener('change',()=>{data.goalMinutes=Number(goalSelect.value)||50;save();render()});
$$('[data-manual-min]').forEach(b=>b.addEventListener('click',()=>registerStudy(Number(b.dataset.manualMin))));


// --- KAYNÃ STUDY alinhado ao aplicativo de estudo (metas, ano, dinheiro, conquistas, links) ---
(function(){
const MONTHS=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const brl=v=>'R$ '+Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
if(!data.life||typeof data.life!=='object')data.life={};
const L=data.life;
if(!Array.isArray(L.checklist))L.checklist=[{id:1,text:'Estudar hoje'},{id:2,text:'Treinar'},{id:3,text:'Orar e agradecer'},{id:4,text:'Guardar dinheiro'}];
if(!L.checks||typeof L.checks!=='object')L.checks={};
if(!L.money||typeof L.money!=='object')L.money={monthlyGoal:1000,entries:[]};
if(!(Number(L.money.monthlyGoal)>=0))L.money.monthlyGoal=1000;
if(!Array.isArray(L.money.entries))L.money.entries=[];
if(!Array.isArray(L.yearItems))L.yearItems=[];
if(!Array.isArray(L.goals))L.goals=[
{id:1,title:'Emprego melhor ganhando pelo menos R$ 2.500/mês',category:'emprego',deadline:'depois de março/2027',progress:0,done:false},
{id:2,title:'Perder peso treinando',category:'saúde',deadline:'2027',progress:0,done:false},
{id:3,title:'Continuar firme em Engenharia de Software',category:'estudo',deadline:'2027',progress:0,done:false},
{id:4,title:'Terminar o curso gratuito de IA do Curso em Vídeo',category:'estudo',deadline:'2027',progress:0,done:false}];
if(!Array.isArray(L.links))L.links=[];
const monthKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
const monthName=k=>{const p=k.split('-');return MONTHS[Number(p[1])-1]+' de '+p[0]};
function minutesSince(days){let sum=0;for(let i=0;i<days;i++){const e=data.history[dateKey(new Date(Date.now()-i*86400000))];sum+=Number(e&&e.minutes)||0}return sum}
function minutesYear(){const y=String(new Date().getFullYear());return Object.entries(data.history).reduce((s,[k,e])=>s+(k.startsWith(y)?Number(e.minutes)||0:0),0)}
function goalCard(label,current,target){const pct=target?Math.min(100,Math.round(current/target*100)):0;return '<div class="goal-card"><span>'+label+'</span><strong>'+current+' de '+target+' min</strong><div class="progress"><i style="width:'+pct+'%"></i></div><small>'+pct+'% da meta</small></div>'}
function renderLife(){
 const g=Number(data.goalMinutes)||50;
 const sg=$('#study-goals');if(sg)sg.innerHTML=goalCard('META DO DIA',minutesSince(1),g)+goalCard('META DA SEMANA',minutesSince(7),g*7)+goalCard('META DO MÊS',minutesSince(30),g*30)+goalCard('META DO ANO',minutesYear(),g*365);
 const today=day();const checked=L.checks[today]||[];
 const cl=$('#checklist-list');if(cl)cl.innerHTML=L.checklist.length?L.checklist.map(item=>'<div class="life-row"><input type="checkbox" data-check="'+item.id+'" '+(checked.includes(item.id)?'checked':'')+'><div class="task-main"><b>'+esc(item.text)+'</b></div><button class="delete" data-check-del="'+item.id+'" aria-label="Excluir item">×</button></div>').join(''):'<p class="empty">Checklist vazio. Adicione o primeiro item!</p>';
 const ym=$('#year-month');if(ym&&!ym.options.length)ym.innerHTML=MONTHS.map((m,i)=>'<option value="'+(i+1)+'">'+m+'</option>').join('');
 const yg=$('#year-grid');if(yg)yg.innerHTML=MONTHS.map((m,i)=>{const items=L.yearItems.filter(x=>Number(x.month)===i+1);return '<div class="year-month"><b>'+m+'</b>'+(items.length?items.map(x=>'<label class="year-item '+(x.done?'done':'')+'"><input type="checkbox" data-year="'+x.id+'" '+(x.done?'checked':'')+'> <span>'+esc(x.title)+'</span><button type="button" class="delete" data-year-del="'+x.id+'" aria-label="Excluir">×</button></label>').join(''):'<small>Nada ainda</small>')+'</div>'}).join('');
 const mk=monthKey();const goal=Number(L.money.monthlyGoal)||0;
 const netMonth=L.money.entries.filter(e=>String(e.date).startsWith(mk)).reduce((s,e)=>s+(e.type==='retirada'?-Number(e.amount):Number(e.amount)),0);
 const balance=L.money.entries.reduce((s,e)=>s+(e.type==='retirada'?-Number(e.amount):Number(e.amount)),0);
 const left=Math.max(0,goal-netMonth);const pct=goal?Math.min(100,Math.max(0,Math.round(netMonth/goal*100))):0;
 if($('#money-month-label'))$('#money-month-label').textContent=monthName(mk).toUpperCase();
 if($('#money-month-total'))$('#money-month-total').textContent=brl(netMonth);
 if($('#money-month-left'))$('#money-month-left').textContent=left>0?'Faltam '+brl(left)+' pra meta do mês':'Meta do mês batida! 🎉';
 if($('#money-balance'))$('#money-balance').textContent=brl(balance);
 if($('#money-progress'))$('#money-progress').style.width=pct+'%';
 if($('#money-message'))$('#money-message').textContent='Meta mensal editável de '+brl(goal)+' • '+pct+'% guardado em '+monthName(mk)+'.';
 const gi=$('#money-goal-input');if(gi&&document.activeElement!==gi)gi.value=goal;
 const byMonth={};L.money.entries.forEach(e=>{const k=String(e.date).slice(0,7);byMonth[k]=(byMonth[k]||0)+(e.type==='retirada'?-Number(e.amount):Number(e.amount))});
 const mm=$('#money-months');if(mm){const keys=Object.keys(byMonth).sort().reverse();mm.innerHTML=keys.length?keys.map(k=>'<div class="life-row"><div class="task-main"><b>'+monthName(k)+'</b><small>Meta '+brl(goal)+'</small></div><span class="xp">'+brl(byMonth[k])+'</span></div>').join(''):'<p class="empty">Nenhum mês registrado ainda. O primeiro depósito começa a história.</p>'}
 const me=$('#money-entries');if(me)me.innerHTML=L.money.entries.length?[...L.money.entries].reverse().map(e=>'<div class="life-row"><div class="task-main"><b>'+(e.type==='retirada'?'Retirada':'Depósito')+' • '+brl(e.amount)+'</b><small>'+esc(e.date)+' '+esc(e.note||'')+'</small></div><button class="delete" data-money-del="'+e.id+'" aria-label="Excluir movimento">×</button></div>').join(''):'<p class="empty">Saldo zerado. Registre o primeiro depósito quando guardar.</p>';
 const lg=$('#life-goals');if(lg)lg.innerHTML=L.goals.length?L.goals.map(x=>'<div class="life-goal '+(x.done?'done':'')+'"><div class="task-main"><b>'+esc(x.title)+'</b><small>'+esc(x.category||'')+(x.deadline?' • '+esc(x.deadline):'')+' • '+Number(x.progress||0)+'%</small><div class="progress"><i style="width:'+Number(x.progress||0)+'%"></i></div><input type="range" min="0" max="100" step="5" value="'+Number(x.progress||0)+'" data-goal-progress="'+x.id+'" aria-label="Progresso"></div><button type="button" class="secondary small-btn" data-goal-done="'+x.id+'">'+(x.done?'Conquistada 🏆':'Conquistei!')+'</button><button class="delete" data-goal-del="'+x.id+'" aria-label="Excluir conquista">×</button></div>').join(''):'<p class="empty">Nenhuma conquista ainda. Adicione a primeira!</p>';
 const sl=$('#saved-links');if(sl)sl.innerHTML=L.links.length?L.links.map(x=>'<div class="life-row"><div class="task-main"><b><a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+'</a></b><small>'+esc(x.category||'link')+'</small></div><button class="delete" data-link-del="'+x.id+'" aria-label="Excluir link">×</button></div>').join(''):'<p class="empty">Nenhum link salvo ainda.</p>';
}
window.__renderLife=renderLife;
$$('[data-life-tab]').forEach(b=>b.addEventListener('click',()=>{$$('[data-life-tab]').forEach(x=>x.classList.toggle('active',x===b));$$('.life-panel').forEach(p=>p.classList.toggle('show',p.id==='life-'+b.dataset.lifeTab))}));
$$('[data-toggle-form]').forEach(b=>b.addEventListener('click',()=>{const f=document.getElementById(b.dataset.toggleForm);if(f)f.hidden=!f.hidden}));
const on=(id,fn)=>{const el=document.getElementById(id);if(el)el.addEventListener('submit',fn)};
on('checklist-form',e=>{e.preventDefault();L.checklist.push({id:Date.now(),text:$('#checklist-text').value.trim()});e.target.reset();e.target.hidden=true;save();render()});
on('year-form',e=>{e.preventDefault();L.yearItems.push({id:Date.now(),month:Number($('#year-month').value),title:$('#year-title').value.trim(),done:false});e.target.reset();e.target.hidden=true;save();render()});
on('money-goal-form',e=>{e.preventDefault();L.money.monthlyGoal=Math.max(0,Number($('#money-goal-input').value)||0);e.target.hidden=true;save();render()});
on('money-form',e=>{e.preventDefault();const amount=Number($('#money-amount').value);if(!(amount>0))return;L.money.entries.push({id:Date.now(),date:day(),type:$('#money-type').value,amount,note:$('#money-note').value.trim()});e.target.reset();e.target.hidden=true;save();render();const mk=monthKey();const net=L.money.entries.filter(x=>String(x.date).startsWith(mk)).reduce((s,x)=>s+(x.type==='retirada'?-Number(x.amount):Number(x.amount)),0);if(net>=(Number(L.money.monthlyGoal)||0)&&L.money.monthlyGoal>0)celebrate('🎉 Meta de guardar dinheiro do mês batida: '+brl(net)+'!')});
on('life-goal-form',e=>{e.preventDefault();L.goals.push({id:Date.now(),title:$('#life-goal-title').value.trim(),category:$('#life-goal-category').value,deadline:$('#life-goal-deadline').value.trim(),progress:0,done:false});e.target.reset();e.target.hidden=true;save();render()});
on('link-form',e=>{e.preventDefault();let url=$('#link-url').value.trim();if(!/^https?:\/\//i.test(url))url='https://'+url;L.links.unshift({id:Date.now(),title:$('#link-title').value.trim(),url,category:$('#link-category').value.trim()});e.target.reset();e.target.hidden=true;save();render()});
document.addEventListener('change',e=>{
 if(e.target.matches('[data-check]')){const id=Number(e.target.dataset.check);const t=day();L.checks[t]=L.checks[t]||[];L.checks[t]=e.target.checked?[...new Set([...L.checks[t],id])]:L.checks[t].filter(x=>x!==id);save();render()}
 if(e.target.matches('[data-year]')){const x=L.yearItems.find(i=>i.id===Number(e.target.dataset.year));if(x){x.done=e.target.checked;save();render()}}
 if(e.target.matches('[data-goal-progress]')){const x=L.goals.find(i=>i.id===Number(e.target.dataset.goalProgress));if(x){x.progress=Number(e.target.value);if(x.progress>=100)x.done=true;save();render()}}
});
document.addEventListener('click',e=>{
 const del=(attr,fn)=>{const b=e.target.closest('['+attr+']');if(b)fn(Number(b.getAttribute(attr)))};
 del('data-check-del',id=>{L.checklist=L.checklist.filter(x=>x.id!==id);save();render()});
 del('data-year-del',id=>{L.yearItems=L.yearItems.filter(x=>x.id!==id);save();render()});
 del('data-money-del',id=>{L.money.entries=L.money.entries.filter(x=>x.id!==id);save();render()});
 del('data-goal-del',id=>{L.goals=L.goals.filter(x=>x.id!==id);save();render()});
 del('data-link-del',id=>{L.links=L.links.filter(x=>x.id!==id);save();render()});
 del('data-goal-done',id=>{const x=L.goals.find(i=>i.id===id);if(x){x.done=!x.done;if(x.done){x.progress=100;save();render();celebrate('🏆 Conquista batida: '+x.title+'!')}else{save();render()}}});
});
})();

render();display();if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));