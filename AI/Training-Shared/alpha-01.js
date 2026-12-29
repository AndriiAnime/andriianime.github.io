'use strict';
const kawaii=document.body.dataset.theme==='kawaii';
const KEY=kawaii?'andrii-training-alpha01-tanya-v1':'andrii-training-alpha01-v1';
const LEGACY_KEY=kawaii?'andrii-training-week1-tanya-kawaii-v1':'andrii-training-week1-v1';
const slots=[{label:'А',day:1,goal:'Вертикальна тяга, жим, квадрицепси та привідні м’язи.'},{label:'Б',day:3,goal:'Горизонтальна тяга, задня поверхня стегна, сідниці та плечі.'},{label:'В',day:5,goal:'Вертикальна тяга, ноги та пряме навантаження на руки.'}];
const modeNames={park:'майданчик',home:'вдома',mixed:'майданчик + дім'};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
const defaults={day:0,mode:'park',date:today(),anchor:false,logs:{},review:''};
let storageOK=true,state;
try{const raw=JSON.parse(localStorage.getItem(KEY)||'null');state=raw&&typeof raw==='object'&&!Array.isArray(raw)?{...defaults,...raw}:structuredClone(defaults);}catch{state=structuredClone(defaults);storageOK=false;}
if(!state.logs||typeof state.logs!=='object'||Array.isArray(state.logs))state.logs={};
if(typeof state.review!=='string')state.review='';
if(![0,1,2].includes(state.day))state.day=0;
if(!Object.hasOwn(modeNames,state.mode))state.mode='park';
// Older builds saved the selected date and shared one review across every day.
// Keep the old draft in place; only the device's local calendar picks the active date.
if(state.review && state.logs[logKey()] && !state.logs[logKey()].review){
 state.logs[logKey()].review=state.review;
 state.review='';
}
state.date=today();
state.anchor=state.anchor===true;
// An open В form can still save today's single-leg hip thrust under its former slot ID.
// Keep the original fields and never import older heel walks into hip-thrust history.
function migrateHipThrust(log){
 if(log?.day===2 && log.date>='2026-12-29' && log.ex?.walkout && !log.ex.hipthrust){
  log.ex.hipthrust={...log.ex.walkout};
 }
}
Object.values(state.logs).forEach(migrateHipThrust);
function getIds(day=state.day,mode=state.mode,anchor=state.anchor){return layouts[day].map(id=>mode==='home'?({pull:anchor?'pulldown':'hiprow',dips:'bandpush',row2:'bandrow2',row3:'bandrow3'}[id]||id):id);}
function logKey(){return `${state.date}|${state.day}|${state.mode}`;}
function getLog(){const k=logKey();if(!state.logs[k]||typeof state.logs[k]!=='object')state.logs[k]={};const log=state.logs[k];if(!log.ex||typeof log.ex!=='object')log.ex={};log.date=state.date;log.day=state.day;log.mode=state.mode;log.anchor=state.anchor;return log;}
function hasContent(log){return !!(log.review||log.sleep||log.duration||log.skate||log.effort||log.pain||log.nextday||log.notes||Object.values(log.ex||{}).some(e=>e&&(e.actual||e.rir||e.setup||e.done)));}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;}catch{storageOK=false;}$('storage-note').textContent=storageOK?'Збережено в цьому браузері. Дані не надсилаються в чат чи на GitHub. Для надійної копії завантаж .txt або резервну копію; очищення браузера може видалити записи.':'Браузер не дозволив збереження. Завантаж фідбек або резервну копію до закриття сторінки.';$('storage-note').classList.toggle('storage-warning',!storageOK);}
let toastHandle;
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastHandle);toastHandle=setTimeout(()=>$('toast').hidden=true,4200);}
function displayDate(value){return value.split('-').reverse().join('.');}
function validLog(log){
 return log && [0,1,2].includes(log.day) && Object.hasOwn(modeNames,log.mode) &&
  /^\d{4}-\d{2}-\d{2}$/.test(log.date) && hasContent(log);
}
function historyRender(){
 const select=$('history-select'), prior=select.value;
 const entries=Object.entries(state.logs).filter(([,log])=>validLog(log) && log.date!==state.date)
  .sort((a,b)=>b[1].date.localeCompare(a[1].date));
 select.replaceChildren(new Option(entries.length?'Обрати запис…':'Немає попередніх записів',''));
 for(const [key,log] of entries)select.add(new Option(displayDate(log.date)+' · '+slots[log.day].label+' · '+modeNames[log.mode],key));
 select.disabled=!entries.length;
 if(entries.some(([key])=>key===prior))select.value=prior;
 previewHistory();
}
function archivedLog(){
 const log=state.logs[$('history-select').value];
 return validLog(log) && log.date!==state.date ? log : null;
}
function recoveryTarget(log){return [today(),log.day,log.mode].join('|');}
function previewHistory(){
 const log=archivedLog();
 $('history-preview').hidden=!log;
 if(!log)return;
 $('history-text').value=report(log);
 $('history-nextday').value=log.nextday||'';
 const target=state.logs[recoveryTarget(log)];
 $('recover-log').disabled=!!(target && hasContent(target));
 $('recover-hint').textContent=$('recover-log').disabled
  ?'На сьогодні вже є запис цього заняття в цьому режимі. Його не буде перезаписано.'
  :'Якщо вводив дані не за ту дату, скопіюй їх у порожню форму на сьогодні. Оригінал залишиться в історії.';
}
$('history-select').addEventListener('change',previewHistory);
$('history-nextday').addEventListener('input',e=>{
 const log=archivedLog();if(!log)return;
 log.nextday=e.target.value;
 $('history-text').value=report(log);save();
});
$('copy-history').addEventListener('click',()=>{
 const log=archivedLog();if(!log)return;
 copyText(report(log),()=>{$('history-text').focus();$('history-text').select();});
});
$('recover-log').addEventListener('click',()=>{
 captureDraft();
 const source=archivedLog();if(!source)return;
 const key=recoveryTarget(source);
 if(state.logs[key] && hasContent(state.logs[key])){previewHistory();return;}
 state.logs[key]={...structuredClone(source),date:today(),nextday:'',updatedAt:Date.now()};
 migrateHipThrust(state.logs[key]);
 state.day=source.day;state.mode=source.mode;state.date=today();
 restoreContext();render();
 $('journal-archive').open=false;
 toast('Запис скопійовано на сьогодні. Оригінал залишився в історії.');
});
function syncDate(){
 const date=today();
 if(state.date===date)return false;
 state.date=date;restoreContext();render();
 toast('Нова дата: '+displayDate(date)+'. Попередній запис доступний в історії.');
 return true;
}
function checkResults(){
 const log=getLog(),missing=[];
 for(const id of getIds()){
  const ex=log.ex[id],el=$('exercise-'+id);
  const empty=!!ex?.done && !ex.actual?.trim();
  el.querySelector('.missing-actual').hidden=!empty;
  el.querySelector('[data-prop=actual]').setAttribute('aria-invalid',String(empty));
  if(empty)missing.push('<a href="#exercise-'+id+'">'+esc(exercises[id].name)+'</a>');
 }
 const note=$('missing-results');
 note.hidden=!missing.length;
 note.innerHTML=missing.length?'Позначено «Готово», але немає результату: '+missing.join(', ')+'. Можеш дописати його перед копіюванням.':'';
}
function hashRead(){const p=new URLSearchParams(location.hash.slice(1)),d=Number(p.get('day'));if(p.has('day')&&Number.isInteger(d)&&d>=1&&d<=3)state.day=d-1;if(Object.hasOwn(modeNames,p.get('mode')))state.mode=p.get('mode');}
function hashWrite(){try{history.replaceState(null,'','#day='+(state.day+1)+'&mode='+state.mode);}catch{}}
function dose(x){return x.hold?'1 × 20–40 с + 1 × 30–60 с на бік':`${x.sets} × ${x.reps}${x.unit?' '+x.unit:''}`;}
function restoreContext(){const log=state.logs[logKey()];if(log&&typeof log.anchor==='boolean')state.anchor=log.anchor;}
function locationLabel(id){if(state.mode!=='mixed')return '';return ['pull','dips','row2','row3'].includes(id)?' · на майданчику':' · вдома';}
// Both editions read the same published snapshot. Drafts stay in their original browser stores.
const resultsURL=new URL('last-results.json',document.currentScript.src);
resultsURL.search=new URL(document.currentScript.src).search;
const resultsCacheKey='training-alpha01-published-results-v1';
const resultKeys={row2:'row',row3:'row',bandrow2:'bandrow',bandrow3:'bandrow'};
let published=null, resultsFailed=false, resultsPending=false, lastResultRequest=0;
function isSnapshot(data){
 return data?.version===1 && data.results && typeof data.results==='object' && !Array.isArray(data.results)
  && Object.values(data.results).every(r=>r && typeof r==='object' && /^\d{4}-\d{2}-\d{2}$/.test(r.date)
   && (r.reps===null || (typeof r.reps==='string' && r.reps.length>0)));
}
try{const cached=JSON.parse(localStorage.getItem(resultsCacheKey));if(isSnapshot(cached))published=cached;}catch{}
// Rank by exercise, never by program slot. A fresh result can lack resistance.
function exerciseKey(id){return resultKeys[id]||id;}
function bandInitials(value){
 const colors={'ч':'чорна','з':'зелена','п':'помаранчева',p:'помаранчева',z:'зелена'};
 const parts=(value||'').trim().toLowerCase().split(/\s*(?:[+&,]|і|i|й|та)\s*|\s+/u);
 return parts.every(c=>Object.hasOwn(colors,c))?parts.map(c=>colors[c]).join(' + '):'';
}
function setupLabel(value){
 const full=bandInitials(value);
 return full?value+' ('+full+')':value;
}
function parseBand(value){
 const raw=(value||'').trim().toLowerCase(),full=bandInitials(value);
 if(full)return full;
 return /чорн|зел[еє]н|помаранч|син[яію]|червон|жовт|фіолетов|резинк[аи]\s*№?\s*\d|^№\s*\d/.test(raw)?value.trim():'';
}
function exerciseHistory(id){
 const key=exerciseKey(id),rows=[];
 const current=published?.results[key];
 if(current)rows.push(current);
 const older=published?.history?.[key];
 if(Array.isArray(older))for(const row of older)if(row && /^\d{4}-\d{2}-\d{2}$/.test(row.date))rows.push(row);
 for(const [k,log] of Object.entries(state.logs)){
  if(k===logKey() || !validLog(log) || log.date>state.date)continue;
  for(const [other,ex] of Object.entries(log.ex||{})){
   if(exerciseKey(other)!==key || !ex?.actual?.trim())continue;
   const setup=ex.setup?.trim(),session=slots[log.day].label;
   // A correction to this exact workout can fill missing equipment in an older local draft.
   const match=!setup && current?.date===log.date && current.session===session && !current.as ? current : null;
   const band=parseBand(setup)||match?.band;
   rows.push({date:log.date,session,reps:ex.actual,rir:ex.rir||null,band,load:match?.load,
    note:band?'':setup,local:true,updatedAt:log.updatedAt||0});
  }
 }
 return rows.sort((a,b)=>b.date.localeCompare(a.date) || (b.updatedAt||0)-(a.updatedAt||0));
}
function paintPublished(panel){
 const id=panel.dataset.resultKey,rows=exerciseHistory(id),r=rows[0];
 panel.classList.toggle('last-result-empty',!r);
 if(!r){
  panel.textContent=resultsFailed?'Немає доступного запису для цієї вправи. Онови сторінку, щоб перевірити ще раз.':published?'Для цієї вправи ще немає запису.':'Завантажую останній результат…';
  return;
 }
 const details=[];
 if(r.load)details.push(esc(r.load));
 if(r.band)details.push('Резинка: <strong>'+esc(r.band)+'</strong>');
 else if(exercises[id]?.band && !r.load){
  const prior=rows.find(v=>v.band && !v.load);
  if(prior)details.push('Останній відомий опір ('+displayDate(prior.date)+'): <strong>'+esc(prior.band)+'</strong>');
  else details.push('Опір ще не записано');
 }
 if(r.rir!=null)details.push((exercises[id]?.hold?'Запас, с: ':'RIR: ')+esc(r.rir));
 const priorReps=!r.reps && rows.find(v=>v.reps && v.date<r.date && v.load===r.load && v.as===r.as && !v.incomplete);
 const label=r.session?' · '+esc(r.session):'';
 panel.innerHTML='<div class="last-result-head"><strong>Останній результат'+label+'</strong><time datetime="'+esc(r.date)+'">'+esc(displayDate(r.date))+'</time>'+(r.local?' <span>· з цього браузера</span>':resultsFailed?' <span>· збережена копія</span>':'')+'</div>'
  +(r.as?'<div class="last-result-variant">Заміна: '+esc(r.as)+'</div>':'')
  +'<div class="last-result-reps">'+esc(r.reps??(r.done?'Виконано · повтори не записані':'Робочі повторення не записано'))+'</div>'
  +(details.length?'<div class="last-result-details">'+details.map(d=>'<span>'+d+'</span>').join('')+'</div>':'')
  +(priorReps?'<div class="last-result-note">Останні повтори'+(r.load?' з тим самим обтяженням':'')+' ('+displayDate(priorReps.date)+'): '+esc(priorReps.reps)+'</div>':'')
  +(r.note?'<div class="last-result-note">'+esc(r.note)+'</div>':'');
}
function mountPublished(){
 for(const article of $('exercise-list').querySelectorAll('article.exercise')){
  const panel=document.createElement('div');
  panel.className='last-result';panel.dataset.resultKey=article.id.slice('exercise-'.length);
  article.querySelector('.prescription').after(panel);paintPublished(panel);
 }
}
async function refreshPublished(){
 if(resultsPending || Date.now()-lastResultRequest<60000)return;
 resultsPending=true;lastResultRequest=Date.now();
 try{
  const response=await fetch(resultsURL,{cache:'no-cache',credentials:'omit'});
  if(!response.ok)throw Error('history');
  const data=await response.json();
  if(!isSnapshot(data))throw Error('history format');
  published=data;resultsFailed=false;
  try{localStorage.setItem(resultsCacheKey,JSON.stringify(data));}catch{}
 }catch{resultsFailed=true;}
 finally{
  resultsPending=false;
  // A response may arrive while someone is typing. Only replace the reference panels.
  for(const panel of $('exercise-list').querySelectorAll('[data-result-key]'))paintPublished(panel);
 }
}
let activeFormKey;
function render(){
 // A focused input may emit change while its old card is being removed.
 activeFormKey=null;
 if(state.date!==today()){state.date=today();restoreContext();}
 const slot=slots[state.day],home=state.mode==='home',mixed=state.mode==='mixed',log=getLog(),ids=getIds();
 document.querySelectorAll('[data-day]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.day)===state.day)));
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode)));
 $('equipment-label').textContent=home?'РЕЗИНКИ / КИЛИМОК / СТІЙКА ОПОРА':'ТУРНІК / БРУСИ / РЕЗИНКИ / КИЛИМОК';
 $('session-label').textContent='ALPHA 01 / '+modeNames[state.mode].toUpperCase()+' / '+displayDate(state.date);
 $('session-title').textContent='Заняття '+slot.label+' · 60 хв';
 $('session-description').textContent=slot.goal;
 $('session-notice').innerHTML=mixed?'<strong>Спочатку вправи на перекладинах надворі, решта — вдома.</strong> Збережи кількість підходів. Коли пара розділена переходом, виконуй її вправи окремо: 2–3 хв між основними підходами, 60–90 с між допоміжними. Після переходу розімнись 2–3 хв; час дороги в годину не входить.':home?'<strong>Кожна домашня вправа замінює один слот.</strong> Підходи й пари ті самі. За замовчуванням верхнього кріплення немає: замість підтягувань показана тяга до таза. Якщо маєш перевірене кріплення, увімкни його нижче.':'<strong>Працюй парами: 1а + 1б, потім наступний блок.</strong> Блоки 1–2: 45–60 с між вправами, 90 с після пари. Блоки 3–4: 20–30 с між вправами, 60–90 с після пари. На майданчик візьми резинки й килимок.';
 $('anchor-choice').hidden=!(home&&state.day!==1);$('anchor-toggle').checked=state.anchor;
 $('exercise-list').innerHTML=ids.map((id,i)=>{
  const x=exercises[id],saved=log.ex[id]||{},block=Math.floor(i/2)+1,label=block+(i%2?'б':'а');
  const first=i%2===0;
  const header=first?`<div class="block-heading"><h3>Блок ${block} · ${exercises[ids[i]].sets===exercises[ids[i+1]].sets?exercises[ids[i]].sets+' кола':'2 кола + 1 підхід '+block+'а'}</h3><p>${mixed?'Для розділеної пари виконуй вправи окремо з повними паузами.':block<3?'45–60 с між вправами · 90 с після пари':'20–30 с між вправами · 60–90 с після пари'}</p></div>`:'';
  const target=x.hold?'≈ 5 с чистої форми':x.rir==='контроль'?'якість руху':x.rir+' повторення';
  const rirLabel=x.hold?'Запас часу, с':x.rir==='контроль'?'Контроль / примітка':'RIR за підходами';
  const placeholder=id==='hipthrust'?'Л/П за кожен підхід':x.hold?'Л 30 / 45; П 30 / 45':x.unit?'Л 12 / 12; П 12 / 12':x.sets===3?'12 / 11 / 10':'12 / 12';
  return header+`<article class="exercise ${saved.done?'done':''}" id="exercise-${id}"><div class="exercise-header"><span class="exercise-index">${label}</span><div><h3>${x.name}</h3><div class="exercise-group">${x.group}${locationLabel(id)}</div></div><label class="complete"><input type="checkbox" data-ex="${id}" data-prop="done" ${saved.done?'checked':''} aria-label="Позначити ${x.name}: виконано"><span>Готово</span></label></div><div class="prescription"><div><span class="metric-label">ПІДХОДИ × ПОВТОРЕННЯ</span><span class="metric-value">${x.hold?'1 × 20–40 с<br>1 × 30–60 с':x.sets+' × '+x.reps} <small>${x.unit}</small></span></div><div><span class="metric-label">БЛОК / ПАРА</span><span class="metric-value">${block}а + ${block}б</span></div><div><span class="metric-label">ЗАПАС / ОРІЄНТИР</span><span class="metric-value">${target}</span></div></div><p class="technique">${x.cue}</p><details><summary>Техніка й адаптація</summary><p>${x.detail}</p></details><div class="exercise-log ${x.band?'band-log':''}"><label class="field">Мій результат<input type="text" data-ex="${id}" data-prop="actual" value="${esc(saved.actual)}" placeholder="${placeholder}" aria-label="Результат: ${x.name}"></label><label class="field">${rirLabel}<input type="text" data-ex="${id}" data-prop="rir" value="${esc(saved.rir)}" placeholder="${x.hold?'5 / 5':x.rir==='контроль'?'Чисто':'2 / 2 / 1'}" aria-label="${rirLabel}: ${x.name}"></label>${x.band?`<label class="field setup-field">Резинка / хват / налаштування<input type="text" data-ex="${id}" data-prop="setup" value="${esc(saved.setup)}" placeholder="№, довжина / хват, варіант"></label>`:''}<p class="missing-actual" hidden>Позначено як виконане. Додай результат, щоб він потрапив у звіт.</p></div></article>`;
 }).join('');
 mountPublished();
 document.querySelectorAll('[data-field]').forEach(el=>el.value=log[el.dataset.field]||'');
 $('log-date').value=displayDate(state.date);
 $('review-notes').value=log.review||'';
 activeFormKey=logKey();
 checkResults();$('feedback-output').hidden=true;updateProgress();historyRender();hashWrite();save();
}
function updateProgress(){const ids=getIds(),log=getLog(),n=ids.filter(id=>log.ex[id]?.done).length;$('completion-label').textContent=n+' / '+ids.length+' вправ';$('completion-fill').style.width=(n/ids.length*100)+'%';}
// Browser restoration or an autofill can change a visible value without firing input.
// Reconcile before exporting or leaving this form. Never read an archive preview into it.
function captureDraft(){
 if(activeFormKey!==logKey())return;
 const log=getLog();
 let changed=false;
 for(const el of document.querySelectorAll('#exercise-list [data-ex][data-prop], [data-field], #review-notes')){
  const {ex,prop,field}=el.dataset;
  const value=el.type==='checkbox'?el.checked:el.value;
  const key=prop||field||'review';
  const entry=ex?log.ex[ex]:log;
  if((entry?.[key]??(el.type==='checkbox'?false:''))===value)continue;
  const target=ex?(log.ex[ex]??={}):log;
  target[key]=value;
  changed=true;
 }
 if(changed){
  log.updatedAt=Date.now();
  save();checkResults();updateProgress();
  if(archivedLog())previewHistory();
 }
 return log;
}
function report(log=captureDraft()){
 const slot=slots[log.day],show=v=>v===undefined||v===null||v===''?'—':String(v);
 const lines=['ТРЕНУВАННЯ · ALPHA 01 · ГІПЕРТРОФІЯ','Заняття '+slot.label+' · '+modeNames[log.mode],
  'Дата: '+log.date,'Сон: '+show(log.sleep)+' год; тривалість із розминкою: '+show(log.duration)+' хв',
  'Скейт і готовність: '+show(log.skate),'','ВПРАВИ'];
 const ids=getIds(log.day,log.mode,log.anchor);
 // Only old В reports have the previous exercise in slot 3а.
 if(log.day===2 && !log.ex.hipthrust && log.date<'2026-12-29')ids[4]='walkout';
 for(const [i,id] of ids.entries()){
  const x=exercises[id],e=log.ex[id]||{};
  const actual=e.done && !e.actual?.trim()?'виконано, результат не записано':show(e.actual);
  const label=x.hold?'запас, с':x.rir==='контроль'?'контроль':'технічний RIR';
  lines.push((Math.floor(i/2)+1)+(i%2?'б':'а')+' · '+x.name+' ['+dose(x)+']: '+actual+'; '+label+' '+show(e.rir)
   +(e.setup?'; налаштування: '+setupLabel(e.setup):'')+(e.done?' · позначено виконаним':''));
 }
 lines.push('','Важкість заняття: '+show(log.effort)+'/10','Біль / дискомфорт: '+show(log.pain),
  'Наступного ранку: '+show(log.nextday),'Зміни / пропуски / питання: '+show(log.notes));
 if((log.review||'').trim())lines.push('','НОТАТКИ ТАНІ',log.review.trim());
 return lines.join('\n');
}
async function copyText(text,fallback){try{if(!navigator.clipboard)throw new Error('unavailable');await navigator.clipboard.writeText(text);toast('Скопійовано. Можна вставити в чат.');}catch{fallback();toast('Виділи й скопіюй текст нижче або завантаж .txt.');}}
function showReport(){const el=$('feedback-text');el.value=report();$('feedback-output').hidden=false;return el;}
function download(content,name,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
document.querySelectorAll('[data-day]').forEach(el=>el.addEventListener('click',()=>{captureDraft();state.day=Number(el.dataset.day);restoreContext();render();}));
document.querySelectorAll('[data-mode]').forEach(el=>el.addEventListener('click',()=>{captureDraft();state.mode=el.dataset.mode;restoreContext();render();}));
$('anchor-toggle').addEventListener('change',e=>{captureDraft();state.anchor=e.target.checked;render();});
$('exercise-list').addEventListener('change',captureDraft);
window.addEventListener('pagehide',captureDraft);
// Also handle a tab left open across midnight (including iOS back/forward cache).
document.addEventListener('click',syncDate,true);
document.addEventListener('focusin',syncDate,true);
function draftChanged(log){
 log.updatedAt=Date.now();
 save();checkResults();
 if(archivedLog())previewHistory();
 if(!$('feedback-output').hidden)showReport();
}
$('exercise-list').addEventListener('input',e=>{
 const el=e.target;if(!el.dataset.ex)return;
 const {ex:id,prop}=el.dataset;
 const rolled=syncDate(),log=getLog();
 log.ex[id]||={};
 log.ex[id][prop]=el.type==='checkbox'?el.checked:el.value;
 if(rolled){log.updatedAt=Date.now();render();return;}
 if(el.type==='checkbox'){el.closest('.exercise').classList.toggle('done',el.checked);updateProgress();}
 draftChanged(log);
});
document.querySelectorAll('[data-field],#review-notes').forEach(el=>{
 el.addEventListener('input',()=>{
  const value=el.value;
  if(syncDate())el.value=value;
  const log=getLog();log[el.dataset.field||'review']=value;
  draftChanged(log);
 });
});
$('show-feedback').addEventListener('click',showReport);
$('copy-feedback').addEventListener('click',()=>copyText(report(),()=>{const el=showReport();el.focus();el.select();}));
$('download-feedback').addEventListener('click',()=>download(report(),`training-alpha01-${state.date}-${state.day+1}-${state.mode}.txt`,'text/plain;charset=utf-8'));
$('backup-button').addEventListener('click',()=>{captureDraft();let legacy=null;try{legacy=JSON.parse(localStorage.getItem(LEGACY_KEY)||'null');}catch{}download(JSON.stringify({program:'Alpha 01',exportedAt:new Date().toISOString(),current:state,week1:legacy},null,2),`training-backup-${state.date}-${kawaii?'tanya':'andrii'}.json`,'application/json');});
$('print-button').addEventListener('click',()=>window.print());
$('share-button').addEventListener('click',()=>{const link=location.href.split('#')[0]+'#day='+(state.day+1)+'&mode='+state.mode;copyText(link,()=>{const el=$('feedback-text');el.value=link;$('feedback-output').hidden=false;el.focus();el.select();});});
window.addEventListener('hashchange',()=>{if(!location.hash.startsWith('#day=')&&!location.hash.startsWith('#mode='))return;captureDraft();hashRead();restoreContext();render();});
let printDetails=[];window.addEventListener('beforeprint',()=>{printDetails=[...document.querySelectorAll('.main-column details')].map(el=>[el,el.open]);printDetails.forEach(([el])=>el.open=true);});window.addEventListener('afterprint',()=>{printDetails.forEach(([el,open])=>el.open=open);printDetails=[];});
let timerPreset=90,remaining=90,deadline=0,running=false,timerInterval;
function timerRender(){$('timer-clock').textContent=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');$('timer-start').textContent=running?'Пауза':remaining===0?'Ще раз':'Старт';$('timer-duration').value=timerPreset;}
function tick(){if(!running)return;remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));if(!remaining){running=false;clearInterval(timerInterval);toast('Пауза завершена. Оціни готовність до наступного підходу.');}timerRender();}
function resetTimer(seconds=timerPreset){clearInterval(timerInterval);running=false;timerPreset=seconds;remaining=seconds;timerRender();}
$('timer-duration').addEventListener('change',e=>resetTimer(Number(e.target.value)));
$('timer-reset').addEventListener('click',()=>resetTimer());
$('timer-start').addEventListener('click',()=>{if(running){tick();running=false;clearInterval(timerInterval);}else{if(!remaining)remaining=timerPreset;deadline=Date.now()+remaining*1000;running=true;timerInterval=setInterval(tick,250);}timerRender();});document.addEventListener('visibilitychange',tick);
hashRead();restoreContext();render();timerRender();refreshPublished();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){syncDate();refreshPublished();}else captureDraft();});
window.addEventListener('focus',syncDate);
window.addEventListener('pageshow',e=>{syncDate();if(e.persisted)refreshPublished();});
