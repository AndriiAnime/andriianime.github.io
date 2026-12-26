const $=s=>document.querySelector(s),main=$('#main'),pop=$('#pop'),keyStore='zelena.menu.public.v1';
const paths={search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',sort:'M5 6h14M5 12h10M5 18h6',tick:'M5 12l5 5L20 6',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',swap:'M3 7h17l-4-4M21 17H4l4 4',bolt:'M13 2 4 14h7l-1 8 10-13h-8z',down:'m6 9 6 6 6-6',lift:'M3 7v10M6 5v14M18 5v14M21 7v10M6 12h12',ride:'M3 14c2 3 15 3 18 0M5 10l7-6 7 6M8 19h.1M16 19h.1',leaf:'M20 3C9 3 4 7 4 13a7 7 0 0 0 7 7c6 0 10-7 9-17ZM3 21 15 9',settings:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',print:'M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6z',close:'M6 6l12 12M18 6 6 18',bag:'M5 7h14l2 14H3zM9 9V6a3 3 0 0 1 6 0v3',snow:'M12 2v20M3 7l18 10M21 7 3 17M9 4l3 3 3-3M9 20l3-3 3 3',cup:'M3 9h14v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM17 11h2a3 3 0 1 1 0 6h-2M7 3v3m5-3v3',plus:'M4 12h16M12 4v16',copy:'M8 8h12v13H8zM4 16V3h12',safe:'M3 8h18l-1 12H4zM2 4h20v4H2zM10 12h4',save:'M12 3v12M7 10l5 5 5-5M4 16v5h16v-5'};
const ic=k=>`<svg class="${k==='down'?'chev':''}" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" fill="none" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const fig=key=>`<img class="pic" src="./img/${key}.webp" width="384" height="384" loading="lazy" decoding="async" alt="">`;
const btn=(title,att,ico='',cls='')=>`<button class="btn ${cls}" ${att}>${ico?ic(ico):''}${title}</button>`;
const ib=(name,attr,label,cls='')=>`<button class="icon ${cls}" ${attr} aria-label="${label}" title="${label}">${ic(name)}</button>`;
const sel=(id,label,values,index,ico)=>`<label class="select">${ic(ico)}<select aria-label="${label}" id="${id}">${values.map((x,i)=>`<option value="${i}" ${index===i?'selected':''}>${x}</option>`).join('')}</select>${ic('down')}</label>`;
const link=(url,name)=>url?`<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`:name;
const fmt=(n,d=0)=>n.toLocaleString('uk-UA',{maximumFractionDigits:d}),g=n=>fmt(n,1)+' г',sgn=n=>(n>0?'+':'')+fmt(n);
const nums=(n,prec=0)=>`<span class="nutrition"><b>${fmt(n[0])} ккал</b>${['Б','Ж','В'].map((t,i)=>`<span>${t} ${fmt(n[i+1],prec)}</span>`).join('')}</span>`;
const tabs=['Меню','Тиждень','Заготовки','Покупки','Страви'];
const actIcons=['leaf','lift','ride'],modeIcons=['bolt','snow','cup','safe','clock'];
let state=defaults(),tab=0,scope=0,local=true,flashTimer;
try{let prev=JSON.parse(localStorage.getItem(keyStore));if(prev&&prev.goal){
 state={...state,...prev};
 // Older saves used unchecked as the default and zero for missing beverage labels.
 if(!prev.drinkDefaults){
   state.iso=true;
   state.drinkDefaults=1;
   state.custom={...prev.custom};
   for(const k of drinkKeys)if(!state.custom[k])delete state.custom[k];
 }
}}catch{local=false}
function persist(){try{localStorage.setItem(keyStore,JSON.stringify(state))}catch{local=false}$('#save').textContent=local?'Зміни зберігаються лише в цьому браузері · На 1 людину':'Браузер не дозволив зберегти вибір. Зміни діють до закриття сторінки.'}
function flash(t){let z=$('#toast');z.textContent=t;z.classList.remove('no');clearTimeout(flashTimer);flashTimer=setTimeout(()=>z.classList.add('no'),2700)}
function modal(title,content){pop.innerHTML=`<div class="between dialoghead"><h2>${title}</h2>${ib('close','data-x','Закрити')}</div><div class="inside">${content}</div>`;if(!pop.open)pop.showModal();pop.scrollTop=0}
function intro(title,sub='',tools='',over=''){return `<div class="intro"><div>${over?`<div class="eyebrow">${over}</div>`:''}<h1>${title}</h1>${sub?`<p class="sub">${sub}</p>`:''}</div>${tools?`<div class="actions">${tools}</div>`:''}</div>`}
function days(){return `<div class="days">${weekday.map((t,i)=>`<button class="day ${i===state.d?'on':''}" data-day="${i}" aria-label="${t}, ${acts[state.act[i]]}" aria-pressed="${i===state.d}"><span class="between"><span class="fullday">${t}</span><span class="smday">${short[i]}</span>${ic(actIcons[state.act[i]])}</span><span class="small">${actsShort[state.act[i]]}</span></button>`).join('')}</div>`}
function panel(d){
 const arr=meals(d),n=calc(arr),target=goal(d),ratio=n[0]/target[0],p=n[1],miss=target[1]-p;
 return `<section class="panel"><div class="between head"><h2>${weekday[d]}</h2>${ib('settings','data-settings','Змінити цілі')}</div>
 <div class="kcal"><div class="ring" style="--angle:${Math.min(1,ratio)*360}deg"><b>${fmt(ratio*100)}%</b></div><div class="num"><strong>${fmt(n[0])}</strong><div class="small">із ${fmt(target[0])} ккал</div></div></div>
 ${['Білки','Жири','Вуглеводи'].map((t,i)=>`<div class="meter"><div class="between"><span class="small">${t}</span><b>${fmt(n[i+1],1)} <span class="small">/ ${target[i+1]} г</span></b></div><div class="track"><span style="width:${Math.min(100,100*n[i+1]/target[i+1])}%;--line:${['#d6f69f','#ffbb77','#83d7cf'][i]}"></span></div></div>`).join('')}
 <div class="drinkCa"><span>Кальцій з напоїв</span><b>≈${fmt(ca(arr))} мг</b></div>
 <div class="fine">${miss>0?`До цілі бракує ${g(miss)} білка.${p<120?' Нижче мінімуму 120 г.':''}`:'Білка достатньо за планом.'} ${Math.abs(n[0]-target[0])<55?'Калорійність близька до цілі.':`Різниця ${sgn(n[0]-target[0])} ккал.`}</div></section>`
}
function row(o){let r=recipe(o.key);return `<article class="meal"><button class="mealopen" data-recipe="${o.key}" data-slot="${o.j}">${fig(r.key)}<span class="crop"><span class="slot"><b>${o.j===5?'Додаткова порція':slots[o.j]}</b> · ${ic('clock')} ${r.time} хв</span><span class="mealname">${r.title}</span><span class="meta">${r.method}</span>${nums(r.n)}</span></button>${ib('swap',`data-swap="${o.j}"`,'Замінити страву')}</article>`}
function menu(){
 let d=state.d,m=state.mode[d],a=state.act[d],arr=meals(d),id=d+'-'+m;
 let tip=['','Використовуй лише продукти зі стабільною температурою до +4 °C. Якщо холод під сумнівом, обери термопот або меню без холоду й нагріву.','План без холодильника. Для кускусу потрібен окріп і крупа, яку виробник дозволяє запарювати. Якщо в термопоті лише тепла вода, вибери режим без нагріву.','План без холодильника, окропу й плити. Бери лише герметичні продукти, яким дозволена кімнатна температура, та цілі свіжі овочі. Відкриті швидкопсувні продукти з’їдай одразу.','На аврал є окреме коротке меню. Усі страви холодні, за день потрібно приблизно 15 хвилин на збірку. Зранку загорни порції окремо й поклади в холодильник до +4 °C. Щоб скоротити список покупок, цей режим можна застосувати на весь тиждень у вкладці «Тиждень».'][m];
 let cta=state.boost[id]?btn('Прибрати додаткову порцію','data-remove'):btn('Додати перекус','data-swap="5"','plus');
 return intro('Меню на тиждень','',btn(m===4?'Повернути звичайне меню':'Аврал на роботі','data-rush','clock'),'Рослинний раціон  /  7 днів')+days()+`<div class="grid main"><div class="stack meals"><div class="today">${sel('mode','Умови приготування',modes,m,modeIcons[m])}${sel('act','Навантаження',acts,a,actIcons[a])}</div><div class="printonly">${weekday[d]} · ${modes[m]} · ${acts[a]}</div>
 ${tip?`<div class="notice warm">${tip} <button class="plain" data-safe>Правила зберігання</button></div>`:''}
 ${arr.map(row).join('')}<div class="between actions">${cta}<button class="plain" data-resetday>Відновити меню дня</button></div>
 <p class="small">Натисни на страву, щоб побачити вагу продуктів і рецепт. Кнопка ${ic('swap')} показує заміни та прогноз на день. На картках Б, Ж і В вказані в грамах.</p></div>
 <div class="stack side">${panel(d)}
 <div class="block"><h3>Рецепти</h3><p class="small">Вибери страву та кількість порцій, щоб скопіювати посилання на рецепт.</p><button class="plain" data-go="4">Усі страви →</button></div>
 <div class="block"><h3>Що підготувати</h3><p class="small">${prepLine(arr)}</p><div class="buttons">${btn('Заготовки','data-go="2"')}${btn('Покупки','data-go="3"','bag','primary')}</div></div>
 <button class="plain" data-safe>Коли холодильник без світла</button></div></div>`
}
function prepLine(arr){let a=items(arr);return [a.rice&&`Зваж ${g(a.rice)} сухого рису. Готовий рис використай за 24 години.`,a.buck&&`Відміряй ${g(a.buck)} гречки до варіння.`,a.pot&&`Наріж ${g(a.pot)} картоплі для духовки.`,a.tofu&&`На день відклади ${g(a.tofu)} звичайного тофу.`,a.dog&&`Потрібно ${g(a.dog)} Hot-Dog.`,(a.eto||a.tem)&&'Візьми запечатану пачку, якій дозволене зберігання без холодильника.',a.cous&&'Перевір, чи є в термопоті окріп.',a.bean&&`Квасолі потрібно ${g(a.bean)} без заливки.`,a.pea&&`Нуту потрібно ${g(a.pea)} без заливки.`].filter(Boolean).join(' ')||'Збери сухі порції окремо. Рідину долий перед їжею.'}
function week(){
 let list=weekday.map((_,d)=>meals(d)),ns=list.map(calc),mean=total(ns).map(v=>v/7);
 return intro('План на 7 днів','Стартовий розклад умовний. Меню, навантаження й покупки змінюються окремо для кожного дня.',btn('Покупки на тиждень','data-weekshop','bag','primary'))+`<div class="stack">
 <div class="notice between actions"><b>У середньому за добу</b>${nums(mean,1)}<span class="small">Кальцій з напоїв · ≈${fmt(list.reduce((s,a)=>s+ca(a),0)/list.length)} мг</span></div>
 <div class="controls noPrint">${sel('allmode','Умови для всього тижня',modes,state.mode[0],'bolt')}${btn('Застосувати на 7 днів','data-allmode')}${btn('Усі дні без тренувань','data-rest')}</div>
 ${list.map((arr,d)=>`<section class="block weekrow"><div><div class="eyebrow">${actsShort[state.act[d]]}</div><h3>${weekday[d]}</h3><p class="small tip">${modes[state.mode[d]]}</p></div>
 <div class="col">${arr.map(o=>`<div><span class="minor">${slots[o.j]||'Ще перекус'} · </span>${base[o.key].title}</div>`).join('')}</div>
 <div class="weeknumbers"><div class="numb">${fmt(ns[d][0])} <span class="small">ккал</span></div><span class="small">Б ${fmt(ns[d][1],1)} · Ж ${fmt(ns[d][2])} · В ${fmt(ns[d][3])}</span><div class="minor">Ca з напоїв · ≈${fmt(ca(arr))} мг</div></div>
 <div class="openweek">${btn('Обрати',`data-open="${d}"`)}</div></section>`).join('')}
 <div class="buttons">${btn('Відновити початковий план','data-resetweek')}${btn('Друк тижня','data-print','print')}</div></div>`
}
function detail(key,idx,amount=1,iso=state.iso){
 let r=recipe(key,iso),mg=drinkCalcium(r.ing),arr=Object.entries(r.ing),toasts=['lavsh','burr','roll','sand','clubs','spread','toast'].includes(key),extra='';
 if(r.ing.lemon)extra+='Сік додавай за смаком. Почни з чайної ложки на порцію. ';
 if(r.ing.berry)extra+='Час на картці передбачає вже підготовлену полуницю. Для заморожених імпортних ягід або якщо походження невідоме — прокип’яти 1 хв, охолоди. Дотримуйся вказівок пачки. ';
 if(toasts)extra+='Прес лише для рум’яної скоринки. Не перетискай замок. Вологі овочі краще зберігати окремо. ';
 if(r.ing.wrap)extra+='Якщо холодна тортилья тріскається, склади як тако. Звір веганську позначку на пачці. ';
 if([0,3].includes(r.level))extra+='Без холодильника відкривай тільки перед їжею. Не залишай відкриті консерви, рослинне молоко чи тофу на наступний прийом. ';
 if(r.ing.rice)extra+='Охолоди рис у неглибокому боксі протягом години, з’їж до 24 годин. ';
 if(r.ing.dog)extra+='Зніми пластикову оболонку. Сосиска готова до споживання. ';
 if(r.ing.cous)extra+='Вода має бути достатньо гарячою за інструкцією. Якщо потрібно варити, обери страву без запарювання. ';
 modal(r.title,`<div class="detail">${fig(r.key)}<div><span class="tag">${r.time} хв · ${kinds[r.level]}</span><p class="tip">${r.method}</p><p class="minor">На одну порцію</p>${nums(r.n,1)}${mg>0?`<p class="small drinkUnit">Кальцій з напою · ≈${fmt(mg,1)} мг</p>`:""}</div></div>
 <div class="buttons shareActions">${btn('Скопіювати посилання',`data-dish="${key}" data-iso="${base[key].ing.bio?(iso?1:0):''}"`,'copy','primary')}${(idx>=0&&idx!==4)?btn('Замінити страву',`data-swap="${idx}"`,'swap'):''}</div>
 <div class="between vspace"><h3 style="margin:0">Продукти</h3><div class="controls">${[1,2,3].map(i=>btn(i===1?'1 порція':i+' порції',`data-count="${i}"`,'',i===1?'on':'')).join('')}</div></div>
 <table><thead><tr><th>Де взяти</th><th class="right">Кількість</th><th class="right">ккал</th></tr></thead><tbody>${arr.map(([k,v])=>{let f=foods[k];return `<tr><td>${link(f.link,f.name)}<div class="minor">${shops[f.shop]}</div></td><td class="right" data-amount="${v}" data-unit="${f.unit}">${fmt(v,1)} ${f.unit}</td><td class="right" data-amount="${v*f.n[0]/100}">${fmt(v*f.n[0]/100)}</td></tr>`}).join('')}</tbody></table>
 <div class="notice tip" id="batch" data-val="${r.n.join(',')}">${nums(r.n,1)}</div>${mg>0?`<div class="small tip">Кальцій з напою на вибрану кількість порцій · ≈<b data-amount="${mg}" data-unit="мг">${fmt(mg,1)} мг</b></div>`:""}<p class="minor tip">Множник змінює лише обсяг приготування. У меню залишається одна порція. Крупи зважуй сухими, бобові після зливання, фрукти без шкірки й кісточок, інші овочі до приготування.</p>
 ${['sand','burr','lavsh','clubs','taco','grab','long','roll','tempe'].includes(key)?`<p class="small tip"><b>Половина порції з усіма додатками</b></p>${nums(r.n.map(v=>v/2),1)}`:''}
 <div class="buttons">${btn("Покупки для цієї страви",`data-basketdish="${key}"`,"bag")}</div><h3>Як приготувати</h3><p class="minor">Кроки описано для однієї порції.</p><ol>${guide[key].map(t=>`<li>${t}</li>`).join('')}</ol>${extra?`<div class="notice warm">${extra}</div>`:''}<p class="minor tip">Зображення ілюстративне. Вода та дрібка сухих спецій у КБЖВ не враховані.</p>`)
 if(amount!==1)pop.querySelector(`[data-count="${amount}"]`).click();
}
function swap(j){
 let d=state.d,m=state.mode[d],arr=meals(d),before=calc(arr),same=arr.find(o=>o.j===j)?.key;
 let options=choices(j,m).map(k=>{let tmp=[...arr.filter(o=>o.j!==j),{key:k,j}],n=calc(tmp);return {r:recipe(k),n,score:Math.abs(n[0]-goal(d)[0])+Math.max(0,goal(d)[1]-n[1])*15}}).sort((a,b)=>a.score-b.score);
 modal(j===5?'Додатковий перекус':slots[j]+' · Заміна',`<div class="notice"><b>${weekday[d]} · ${modes[m]}</b><div class="small">Зараз на день</div>${nums(before,1)}</div><p class="small tip">Першими йдуть варіанти, найближчі до цілі за калоріями та білком. Натисни на страву, щоб вибрати.</p>${options.map(({r,n})=>`<button class="choice ${same===r.key?'active':''}" data-pick="${r.key}" data-idx="${j}">${fig(r.key)}<span><b>${r.title}${same===r.key?' ✓':''}</b><span class="minor" style="display:block">${r.time} хв · ${r.method}</span>${nums(r.n)}<span class="small">За день ${fmt(n[0])} ккал · Б ${fmt(n[1],1)} · Ж ${fmt(n[2])} · В ${fmt(n[3])}</span></span></button>`).join('')}`)
}

const safety=`<div class="notice warm"><b>Орієнтир для холодильника — до +4 °C.</b> Акумулятори холоду допомагають, але впевненість дає термометр поруч із продуктами. Якщо холод невідомий, безпечніше взяти запас із полиці.</div>
<ul><li><b>Без електрики.</b> Зачинений холодильник зазвичай утримує безпечну температуру до 4 годин. Після цього без підтвердженого холоду викинь швидкопсувні продукти. Якщо вони були вище +4 °C понад 2 години, викинь незалежно від тривалості відключення. Повторне охолодження не обнуляє час.</li>
<li><b>Одразу після приготування.</b> Розклади їжу в неглибокі бокси й перенеси в робочий холодильник протягом 2 годин, за температури понад +32 °C — протягом години. Для рису ціль — охолодити й прибрати за 1 годину. Не чекай, поки охолоне вся чаша Redmond.</li>
<li><b>До наступної їжі.</b> Рис тримай до 24 годин. Інші готові бокси в цьому плані розраховані на 24–48 годин із надійним холодом. На відкритих продуктах дотримуйся коротшого строку з етикетки. Сендвічі збирай максимум на наступний день.</li>
<li><b>Розігрів.</b> За потреби прогрій готові залишки до 74 °C у центрі. У мікрохвильовці перемішай і перевір кілька ділянок. Рис розігрівай лише один раз. Прес підрум’янює скоринку і не гарантує прогріву начинки. Небезпечну їжу не врятує розігрів. Не куштуй її для перевірки.</li>
<li><b>Пальник — тільки надворі</b> подалі від вікон, дверей і вентиляції. У квартирі, зокрема біля відкритого вікна, є ризик отруєння чадним газом. Усі резервні дні можна пройти без пальника.</li></ul>`;
function prep(){
 let arr=weekday.map((_,d)=>meals(d)),order=[],counts={};
 arr.forEach((day,d)=>day.forEach(({key:k})=>{if(!counts[k]){order.push(k);counts[k]=[]}counts[k].push(short[d])}));
 let hot=order.filter(k=>['box','grech','spuds'].includes(k));
 return intro('Заготовки в боксах','Одна порція на зараз, друга на наступний день. Без смаження на пательні.',btn('Правила зберігання','data-safe','snow'))+`<div class="stack">
 <div class="block"><div class="between bottom"><h2>Коли є 40 хвилин світла</h2><span class="tag noMobile">10–15 хв активної роботи</span></div>
 <div class="columns"><div><b>0–5 хв · Redmond</b><p class="small tip">Обери одну страву. Зваж суху крупу на дві порції, промий і запусти програму. Увімкни духовку на 210 °C.</p></div>
 <div><b>5–15 хв · Деко</b><p class="small tip">Обсуши тофу, додай зважену олію та спеції. Розклади на пергаменті. Для картоплі дай часточкам 12 хв фори, врахуй ще 10 хв до загального часу.</p></div>
 <div><b>15–40 хв · Збірка</b><p class="small tip">Поки готується гаряче, поріж сухі овочі, зроби сендвічі, відваж насіння на смузі. Поділи готову крупу порівну. Другу порцію відразу почни охолоджувати.</p></div></div></div>
 <div class="notice"><b>Як розподілити початковий тиждень</b><p class="tip">У понеділок зварити рис на два обіди. У вівторок з’їсти другу порцію до спливу 24 годин. У середу приготувати дві порції гречки. У п’ятницю запекти картоплю на п’ятницю й неділю лише за надійного холоду та інтервалу до 48 год. Інакше в неділю запекти свіжу порцію.</p><p>Пачку Hot-Dog поділи на 4 × 70 г від вечора вівторка до вечора п’ятниці, в межах 72 годин після відкриття. Банки квасолі розділи між середою і четвергом та між п’ятницею і суботою. Нут за планом іде в суботу й неділю. Переклади залишок консервів у чистий закритий бокс та одразу в холод. Якщо на упаковці коротший термін, він має пріоритет.</p></div><h2 class="vspace">Гаряче за поточним планом</h2><div class="columns">${hot.map(k=>{let r=recipe(k);return `<div class="block"><div class="eyebrow">${counts[k].join(' · ')}</div><h3>${r.title}</h3><p>${Object.entries(r.ing).map(([id,v])=>foods[id].name+' '+g(v*counts[k].length)).join(', ')}.</p><p class="small">Разом на ${counts[k].length} порц. ${k==='box'?'Другу порцію рису їж не пізніше цього ж часу завтра.':'Якщо між прийомами понад 48 годин, готуй окремо.'}</p>${btn('Відкрити рецепт','data-recipe="'+k+'"')}</div>`}).join('')||'<div class="notice">На тиждень обрані страви без духовки та мультиварки.</div>'}</div>
 <p class="small">Це потреба за тиждень, а не строк зберігання. Якщо світло зникає до завершення варіння, переходь на готовий запас. Не залишай напівготову крупу до наступного ввімкнення.</p>
 <div class="cards"><section class="block"><h3>Зібрати між дзвінками</h3><p>Поклади начинку на дві пари скибок. Зроби тонкий шар паштету, поклади суху капусту та обсушений тофу. Загорни кожен окремо і відразу прибери в холод. Помідор та огірок додай перед їжею.</p>
 <p>${nums(recipe('grab').n.map(v=>v/2),1)}<span class="minor">Один кишеньковий сендвіч</span></p>${btn('Два сендвічі','data-recipe="grab"')}</section>
 <section class="block"><h3>Буріто, тако чи лаваш</h3><p>Буріто краще тримає начинку. У тортилью загортай обсушену квасолю й тофу. Тако складай прямо перед їжею. Лаваш поклади швом униз у прогріту бутербродницю на 1–2 хв.</p><p class="small">З двох буріто одне можна залишити на перерву. Обидва вже входять у КБЖВ страви.</p><div class="buttons">${btn('Буріто','data-recipe="burr"')}${btn('Тако','data-recipe="taco"')}${btn('Лаваш','data-recipe="lavsh"')}</div></section></div>
 <div class="notice"><b>Дві години світла за день</b><p class="tip">Спершу наповни термопот питною водою та перевір температуру холодильника. Якщо зберігати готове ніде, готуй лише на зараз. Збери сухі пакетики на потім. Для білка без плити використай готове едамаме, герметичний тофу або шейкер.</p><div class="buttons">${btn('Резерв на 48 годин','data-reserve','bag')}</div></div>
 <details class="sheet"><summary>Що готувати по днях</summary>${arr.map((a,d)=>`<p><b>${weekday[d]}</b> · ${prepLine(a)}</p>`).join('')}</details>
 <details class="sheet"><summary>Скляні бокси і безпека під час відключення</summary>${safety}</details></div>`
}
const scopeLabels=['Поточний тиждень','Обраний день','Два дні','Резерв на 48 годин','GymBeam на 4 тижні','GymBeam на 8 тижнів'];
function basket(){
 let d=state.d,arr=scope===1?meals(d):scope===2?[...meals(d),...meals((d+1)%7)]:scope===3?[...meals(0,3,0,true),...meals(1,3,0,true)]:weekday.flatMap((_,i)=>meals(i));
 let data=items(arr);
 if(scope>=4)for(let k in data){if(foods[k].shop!==3)delete data[k];else data[k]*=scope===4?4:8}
 return data
}
// One shopping calculation for the editable list, the share link and print.
const pantryName='Перевірити вдома';
const pantry=new Set('tofu dog bio rice buck cous oil must ses chia poppy eda pb iso'.split(' '));
const checkFirst=(k,period)=>pantry.has(k)&&(period<=2||period===6);
const productName=k=>k==='lemon'?'Лимони':foods[k].name;
const pasteAlternative=VEG+'pashtety-rastitelnye/pashtet-meksikanskij-vegetus-150g-622.html';
function orderGroups(data=orderData,period=orderScope){
 const list=[],stock=new Map();
 for(const [store,section,ids] of groups){
   const buy=[];
   for(const k of ids.split(' ')){
     if(!data[k])continue;
     if(!checkFirst(k,period)){buy.push(k);continue}
     const source=store==='Власний запас'?'Протеїн':store;
     if(!stock.has(source))stock.set(source,[]);
     stock.get(source).push(k)
   }
   if(buy.length)list.push([store,section,buy])
 }
 for(const [source,keys] of stock)list.push([pantryName,source,keys]);
 return list
}
function purchaseUnit(k,n){
 const f=foods[k];
 if(k==='lemon')return Math.ceil(n/35)+' шт.';
 if(weekly[k]===n&&gross[k])return gross[k];
 if(f.pack){
   const pack=k==='bean'||k==='pea'?'400 г':k==='oil'?'500 мл':f.pack===1000?(f.unit==='г'?'1 кг':'1 л'):fmt(f.pack)+' '+f.unit;
   return Math.ceil(n/f.pack)+' × '+pack
 }
 const waste={ban:1.55,man:1.55,apple:1.12,pot:1.22,cuc:1.10,pep:1.30,cab:1.20,car:1.20,tom:1.08,bro:1.35};
 if(waste[k]){
   const weight=50*Math.ceil(n*waste[k]/50);
   return '≈'+(weight>=1000?fmt(weight/1000,2)+' кг':fmt(weight)+' г')
 }
 return fmt(n,1)+' '+f.unit
}
function amountFor(k,n=orderData[k],period=orderScope){
 const net=fmt(n,1)+' '+foods[k].unit,pack=purchaseUnit(k,n);
 const check=checkFirst(k,period);
 const hints={bean:'без рідини',pea:'без рідини',lemon:'соку, додавай за смаком',ban:'без шкірки',man:'без шкірки',bro:'суцвіть',wrap:'· звір позначку Vegan',lav:'· перевір склад'};
 const notes=[];
 if(check){
   if(k==='must')notes.push('За бажанням');
   else if(k==='tofu'||k==='dog')notes.push('Спершу використай наявний запас');
   else if(pack!==net)notes.push('Якщо закінчується, '+pack);
 }else if(pack!==net)notes.push(('Потрібно '+net+' '+(hints[k]||'')).trim());
 if(k==='ban'&&n>=1300)notes.push('Частину візьми зеленуватими');
 if(k==='lemon'&&n===90)notes.push('5–8 г на порцію');
 return {title:productName(k),label:check?net:pack,hint:notes.join(' · '),net,pack,check}
}
function need(k,v){
 const n=Math.max(0,Math.round((v-(state.stock[k]||0))*10)/10);
 if(!n)return {n,txt:'Вистачає',desc:''};
 const a=amountFor(k,n,scope);
 return {n,txt:a.label,desc:a.check?(a.hint||'Перевір запас'):a.net!==a.label?(k==='lemon'?a.net+' соку':a.net+' нетто'):''}
}
function shopout(k,v){let x=need(k,v);return `<b>${x.txt}</b><span class="minor">${x.desc}</span>`}
function remainder(){
 const entries=Object.entries(basket()).map(([k,v])=>[k,need(k,v).n]).filter(([k,v])=>v>0&&!state.checks[scope+'-'+k]);
 return Object.fromEntries(entries)
}
function shoppingText(data,period,title,checks={}){
 return ['Список покупок · '+title,...orderGroups(data,period).map(([shop,section,keys])=>{
   let lines=keys.filter(k=>!checks[k]).map(k=>{let a=amountFor(k,data[k],period);return '• '+a.title+' — '+a.label+(a.hint?' ('+a.hint+')':'')});
   return lines.length?[shop+(section?' · '+section:''),...lines].join('\n'):''
 }).filter(Boolean)].join('\n\n')
}
function summaryText(){return shoppingText(remainder(),scope,scopeLabels[scope])}
function orderText(buyOnly=false){
 const data=buyOnly?Object.fromEntries(Object.entries(orderData).filter(([k])=>!checkFirst(k,orderScope))):orderData;
 if(!Object.keys(data).some(k=>!orderChecks[k]))return '';
 return shoppingText(data,orderScope,orderTitle(),orderChecks)
}

function shop(){
 let data=basket(),daysel=scope===1?weekday[state.d]:scope===2?weekday[state.d]+' + '+weekday[(state.d+1)%7]:'';
 let sections=orderGroups(data,scope);
 let group=[...new Set(sections.map(row=>row[0]))].map(name=>{
 let i=shops.indexOf(name),keys=sections.filter(row=>row[0]===name).flatMap(row=>row[2]);
 return `<section class="block"><div class="between"><h2>${link(shopUrl[i],name)}</h2><span class="tag">${keys.length} поз.</span></div>${name===pantryName?'<p class="small">Тут указано потребу за меню. Познач усе, чого вистачає, або впиши точний залишок.</p>':''}${keys.map(k=>{let f=foods[k],v=data[k];return `<div class="shoprow"><label class="check"><input type="checkbox" data-tick="${scope}-${k}" ${state.checks[scope+'-'+k]?'checked':''}><span><span class="label">${link(f.link,k==='lemon'?'Лимони для соку':f.name)}</span>${name===pantryName?`<span class="minor" style="display:block">${shops[f.shop]}</span>`:''}${f.note?`<span class="minor" style="display:block">${f.note}</span>`:''}</span></label><div><span class="minor">За меню</span><b>${fmt(v,1)} ${f.unit}</b></div><label class="field"><span class="minor">Є, ${f.unit}</span><input aria-label="Є вдома · ${f.name}" type="number" step="any" min="0" inputmode="decimal" placeholder="—" data-stock="${k}" value="${state.stock[k]||''}"></label><div><span class="minor">${name===pantryName?'Бракує':'Докупити'}</span><div id="buy-${k}">${shopout(k,v)}</div></div></div>`}).join('')}</section>`}).join('');
 return intro('Список покупок','Введи залишки вдома, щоб відняти їх від потреби. Для лимонів вкажи грами соку. Назви продуктів відкривають магазини.')+`<div class="stack"><div class="between actions">${sel('scope','Період покупок',scopeLabels,scope,'bag')}<div class="actions">${btn('Посилання на список','data-linklist','copy','primary')}${btn('Копіювати текст','data-copy')}${btn('Друк','data-print','print')}</div></div>
 <p class="small">Посилання містить лише потрібні продукти й кількості. Враховано залишки вдома. Позначені позиції пропускаються. Після змін скопіюй нове посилання.</p>
 <div class="printonly">${scopeLabels[scope]}</div>${daysel?`<h2>${daysel}</h2>`:''}
 ${scope===3?`<div class="notice"><b>Окремий резерв на два звичайні дні.</b> Це готові меню понеділка й вівторка без нагріву і холодильника, без спортивних перекусів. Цілі фрукти, свіжі овочі та хліб докупи ближче до дня. Заздалегідь запасись питною водою та відкривачкою. Цей набір не додається автоматично до тижня.</div>`:scope>=4?`<div class="notice">Обсяг вибраного тижня × ${scope===4?4:8}. Враховано лише позиції GymBeam. Для довгого запасу орієнтуйся на строки придатності. Продукти на випадок блекауту переглянь окремо.</div>`:`<div class="notice">Перед замовленням перевір запас тофу й Hot-Dog. За основу взято звичайний пресований Vegetus. Вказуй лише ту частину запасу, яку безпечно використати.</div>`}
 ${group||'<p>На цей період товари не потрібні.</p>'}
 <div class="block"><h3>Що варто тримати на полиці</h3><p>Для щомісячного замовлення спершу перевір залишок ${link(foods.iso.link,'ізоляту')}, ${link(foods.gran.link,'граноли')} та ${link(foods.pb.link,'арахісової пасти')}. Для резерву особливо зручні ${link(foods.eto.link,'натуральний тофу по 200 г')}, ${link(foods.eda.link,'едамаме')} і ${link(foods.rp.link,'рисова каша')}. Не покладайся на кімнатне зберігання, якщо на твоїй пачці вказаний холодильник.</p>
 <p>У Пан-і-Веган є ${link(foods.paste.link,'мексиканський паштет')}. Якщо потрібна тільки одна баночка, зручніше додати ${link(VEG+'pashtety-rastitelnye/pashtet-meksikanskij-vegetus-150g-622.html','той самий паштет до Vegetus')}. До тофу підійдуть паприка, чорний перець, зіра, сушений часник. Сейтан і хліб уже солоні.</p>
 <p class="small">У колонці «За меню» вказана чиста вага. Для замовлення враховано очищення овочів і фруктів та розмір пачок. Деякі продукти доведеться брати меншими порціями через строки після відкриття. Асортимент «Сільпо» залежить від адреси. На етикетці звіряй рослинний склад і БЖВ конкретної партії.</p></div>
 <div class="buttons">${btn('Зняти позначки списку','data-clearchecks')}${btn('Очистити залишки','data-clearstock')}</div></div>`
}

const drinkLabels={milk:'Green Smile вівсяний 2,5%',soy:'Alpro Soya без цукру',coco:'Alpro Coconut Original',choc:'Alpro Protein Chocolate 250 мл'};
function settings(){modal('Цілі та етикетки',`<form id="goalForm"><p class="small">Це цілі для звичайного дня. Силове додає 200 ккал і 50 г вуглеводів, тривале катання — 450 ккал і 110 г. Зміна цілей оновлює порівняння та порядок замін. Самі порції змінюються через меню.</p>
 <div class="inputs">${['Енергія, ккал','Білки, г','Жири, г','Вуглеводи, г'].map((x,i)=>`<label class="field">${x}<input type="number" required min="1" max="${i?1500:12000}" name="goal${i}" value="${state.goal[i]}"></label>`).join('')}</div>

 <h3>Протеїн</h3>
 <label class="check"><input type="checkbox" name="iso" ${state.iso?'checked':''}><span>Використовувати <b>GymBeam Soy Isolate</b> замість BioTechUSA</span></label>
 <p class="small">За замовчуванням вибрано ванільний ізолят. Вага порцій зберігається, КБЖВ та покупки перераховуються.</p>
 <h3>Кальцій з напоїв</h3>
 <p class="small">Для збагачених Green Smile та Alpro з меню автоматично враховано 120 мг на 100 мл. Для Alpro Protein Chocolate використано дані європейської версії.</p>
 <details class="drinkEditor"><summary>Змінити за етикеткою</summary>
 <p class="small">Вкажи мг на 100 мл. Порожнє поле повертає стандартне значення, а нуль виключає напій із підрахунку.</p>
 <div class="inputs">${drinkKeys.map(k=>`<label class="field">${drinkLabels[k]}<input type="number" min="0" max="1000" step="any" name="${k}" value="${foods[k].ca}" placeholder="120"></label>`).join('')}</div></details>
 <h3>Твій звичайний тофу</h3><p class="small">Усі значення на 100 г. Початкові дані відповідають Vegetus Mega Pack.</p>
 <div class="inputs">${['ккал','Білки, г','Жири, г','Вуглеводи, г'].map((x,i)=>`<label class="field">${x}<input type="number" required min="0" max="${i?100:1000}" step="any" name="tofu${i}" value="${foods.tofu.n[i]}"></label>`).join('')}</div>
 <div class="buttons"><button class="btn primary" type="submit">Зберегти</button><button type="button" class="btn" data-restore>Початкові значення</button></div></form>`)}
const info=`<h3 style="margin-top:0">Меню та порції</h3><p>Калорійність і БЖВ враховують лише їжу та напої. У налаштуваннях можна змінити цілі на день і дані з етикеток.</p>



<h3>Точність даних</h3><p>Калорії та БЖВ підсумовані окремо з етикеток. Можливі розбіжності через округлення, клітковину й різні правила обліку. Склад простих овочів, фруктів та насіння частково довідковий. Для «Верес» взято дані виробника. Свіжа етикетка має пріоритет. Крупи вказані сухими, консерви зважуй без заливки.</p>
 <p>Кожна фотографія — ілюстрація подачі, згенерована для меню. Для ваги й складу користуйся рецептом. Уміст порції показує весь прийом разом із напоями, намазками та гарнірами. Час орієнтовний і залежить від техніки.</p>
 <h3>Кальцій з напоїв</h3>
 <p>Для збагачених напоїв у меню взято 120 мг на 100 мл. Множимо об’єм порції на 1,2 мг/мл. У 132 мл Green Smile це 158,4 мг. Сума стосується лише цих напоїв. Інші продукти та добавки до неї не входять.</p>
 <p>Для Green Smile виробник підтверджує збагачення кальцієм. Кількість на 100 мл взято з картки ListEx за штрихкодом 4820003487686. Для шоколадного Alpro 250 мл використано орієнтир із європейської лінійки Alpro Protein.</p>
 <h3>Перевірені джерела</h3><ul>
 <li>${link('https://www.loostdorf.com/ua/our-brands/nap-j-ultrapasterizovanij-v-vsyanij-zbagachenij-kalciem-tm-green-smile/','Люстдорф · Green Smile')} · ${link('https://listex.info/en/product/napiy-ultrapasterizovaniy-vivsyaniy-zbagacheniy-kalciem-25-zhiru-tm-green-smile-1027g-ua-4820003487686','ListEx · склад на 100 мл')}</li>
 <li>${link('https://www.alpro.com/ua/products/drinks/alpro-soya-unsweetened','Alpro Soya')} · ${link('https://www.alpro.com/ua/products/drinks/alpro-coconut-original','Alpro Coconut')} · ${link('https://www.alpro.com/nl-be/products/drinks/high-protein-chocolate-15g-250ml','Alpro Protein Chocolate')} · ${link('https://www.danone.bg/products/118/alpro-protein','Danone · смаки Alpro Protein')}</li>
 <li>${link(foods.iso.link,'GymBeam · соєвий ізолят, ваніль')}</li>



 <li>${link(VEG+'tofu/tofu-mega-pack-vegetus-1kg-10595.html','Тофу Mega Pack')} · ${link(foods.dog.link,'Vegetus Hot-Dog B12')} · ${link('https://www.veresfood.com/product/nut','Нут «Верес»')} · ${link('https://www.veresfood.com/product/kvasolya-chervona','Квасоля «Верес»')}</li>
 <li>${link('https://www.foodsafety.gov/food-safety-charts/food-safety-during-power-outage','FoodSafety.gov про відключення')} · ${link('https://www.food.gov.uk/sites/default/files/media/document/sfbb-chinese-05-cooking-04-rice_0.pdf','FSA про рис')} · ${link('https://ask.fsis.usda.gov/article/How-do-I-handle-leftovers-safely/','USDA про бокси')} · ${link('https://ask.fsis.usda.gov/article/What-methods-of-reheating-food-are-safe','Підігрівання')}</li>
 <li>${link('https://www.cdc.gov/natural-disasters/response/what-to-do-protect-yourself-during-a-power-outage.html','CDC про пальники')} · ${link('https://www.fsai.ie/consumer-advice/food-safety-and-hygiene/berries-advice-to-boil-imported-frozen-berries','FSAI про заморожені ягоди')}</li>
 </ul><p class="small">Посилання на товари відкривають сайти магазинів. Налаштування й позначки зберігаються лише в цьому браузері.</p>`;
function applyLabels(){foods.tofu.n=state.custom.tofu||[145.4,15,8.6,2];for(const k of drinkKeys)foods[k].ca=state.custom[k]??standardCa[k]}
const routes=['menu','week','prep','shopping','recipes','order'];
// The shareable base week always follows the default recipes, even on a customized device.
const weekly=items(defaults().act.flatMap((activity,d)=>meals(d,0,activity,true)),defaults().iso);
const gross={ban:'≈2,6 кг',man:'≈300 г',apple:'1 велике',pot:'≈1 кг',bro:'500–600 г',tom:'≈750 г',cuc:'≈650 г',pep:'≈450 г',cab:'≈650 г',car:'≈300 г',bread:'500 г',apri:'150 г'};
const groups=[
 ['Сільпо','Фрукти й овочі','ban man apple lemon berry pot bro tom cuc pep cab car'],
 ['Сільпо','Хліб і консерви','bread wrap lav rc crisp bean pea'],
 ['Сільпо','Рослинні напої','soy coco choc'],
 ['Сільпо','Сухофрукти','apri'],
 ['Сільпо','Крупи й добавки до страв','rice buck cous oil must ses chia poppy'],
 ['Vegetus','','milk tofu dog'],
 ['Пан-і-Веган','','paste'],
 ['GymBeam','','gran iso eda pb rp eto tem'],
 ['Власний запас','','bio']
];
let orderData=null,orderChecks={},orderScope=0,orderId='',sourceDish='';
// Catalog filters are local to this tab. They never replace the scheduled meals.
const catalogGroups=['Сніданки','Обіди та вечері','Перекуси','На тренування'];
const catalogKeys=opts.flatMap((keys,group)=>keys.split(' ').map(key=>({key,group})));
const catalogModes={
 all:{levels:allow[0],hint:''},
 outage:{levels:[0,1,3,4],label:'Холод і окріп',hint:'Усі страви без електрики. На картках вказано, для яких потрібен холод або окріп.'},
 fridge:{levels:allow[1],label:'Лише холод',hint:'Без нагріву. Сендвічі й лаваші можна їсти холодними.'},
 thermopot:{levels:allow[2],label:'Лише термопот',hint:'Без холодильника. Якщо вода вже не підходить для запарювання, вибери «Без холоду й нагріву».'},
 dry:{levels:allow[3],label:'Без холоду й нагріву',hint:'Відкривай упаковки перед їжею. Заздалегідь можна розкласти сухі продукти на порції.'},
 rush:{levels:allow[4],hint:'До 5 хвилин без нагріву. Деякі продукти потребують холодильника.'}
};
const catalogTimes=[0,3,5,10,15,30];
const catalogSort=['За прийомами їжі','Спершу швидкі','Більше білка','Більше ккал','Менше ккал'];
const catalogDefaults=()=>({mode:'all',group:0,time:0,sort:0,q:''});
let filters=catalogDefaults();
function catalogPath(){
 const p=new URLSearchParams();
 if(filters.group)p.set('meal',filters.group);
 if(filters.time)p.set('min',catalogTimes[filters.time]);
 if(filters.sort)p.set('sort',filters.sort);
 if(filters.q.trim())p.set('q',filters.q.trim());
 return 'recipes'+(filters.mode==='all'?'':'/'+filters.mode)+(p.toString()?'?'+p:'')
}
function readCatalog(path){
 const [route,query]=path.split('?'),m=route.split('/')[1],p=new URLSearchParams(query);
 const index=(k,n)=>{let v=Number(p.get(k));return Number.isInteger(v)&&v>0&&v<n?v:0};
 return {mode:Object.hasOwn(catalogModes,m)?m:'all',group:index('meal',catalogGroups.length+1),
  time:Math.max(0,catalogTimes.indexOf(+p.get('min'))),sort:index('sort',catalogSort.length),q:(p.get('q')||'').slice(0,80)}
}
function catalogText(s){return s.toLowerCase().replace(/['’ʼ`]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function fitsMode(r,m){return catalogModes[m].levels.includes(r.level)&&(m!=='rush'||r.time<=5)}
function catalogResults(f){
 const terms=catalogText(f.q).split(' ').filter(Boolean),limit=catalogTimes[f.time];
 const found=[];
 for(const {key,group} of catalogKeys){
  if(f.group&&group+1!==f.group)continue;
  const r=recipe(key);
  if(!fitsMode(r,f.mode)||limit&&r.time>limit)continue;
  if(terms.length){
   const text=catalogText([r.title,...Object.keys(r.ing).map(k=>foods[k].name)].join(' '));
   if(!terms.every(t=>text.includes(t)))continue
  }
  found.push({...r,group})
 }
 const compare=[null,(a,b)=>a.time-b.time,(a,b)=>b.n[1]-a.n[1],(a,b)=>b.n[0]-a.n[0],(a,b)=>a.n[0]-b.n[0]];
 return f.sort?found.sort(compare[f.sort]):found
}
function catalogModeControls(){
 const m=filters.mode,outage=!!catalogModes[m].label;
 const choice=(key,label,active,icon='')=>btn(label,`id="cm-${icon?icon:key}" data-cmode="${key}" aria-pressed="${active}"`,icon,active?'on':'');
 return `<div class="catModes" role="group" aria-label="Умови приготування">${choice('all','Усі умови',m==='all')}${choice('outage','Без світла',outage,'bolt')}${choice('rush','Аврал',m==='rush','clock')}</div>`+
 (outage?`<div class="catResources" role="group" aria-label="Що є під рукою без світла">${Object.entries(catalogModes).filter(([,v])=>v.label).map(([k,v])=>choice(k,v.label,k===m)).join('')}</div>`:'')+
 (catalogModes[m].hint?`<p class="small catHint">${catalogModes[m].hint} <button class="plain" data-safe>Як зберігати</button></p>`:'')
}
function catalogCard(r){
 const picked=daySet.has(r.key);
 return `<article class="catalogCard"><button class="choice" data-recipe="${r.key}">${fig(r.key)}<span>${filters.sort&&!filters.group?`<span class="minor">${catalogGroups[r.group]}</span>`:''}<b>${r.title}</b><span class="small">${r.time} хв · ${kinds[r.level]}</span>${nums(r.n)}</span></button>
 <button class="icon dayPick noPrint" aria-pressed="${picked}" data-daypick="${r.key}" aria-label="Мій день · ${r.title}" title="${picked?'Прибрати з добірки':'Додати до добірки'}">${ic(picked?'tick':'plus')}</button></article>`
}
function catalogResultsHTML(rows){
 if(!rows.length)return `<div class="catEmpty"><h3>За цими умовами страв немає</h3><p class="small">Спробуй інший продукт або збільш час приготування.</p>${btn('Скинути фільтри','data-creset')}</div>`;
 const grid=arr=>`<div class="dishgrid">${arr.map(catalogCard).join('')}</div>`;
 if(filters.sort)return grid(rows);
 return catalogGroups.map((title,i)=>{
   const list=rows.filter(r=>r.group===i);
   return list.length?`<section class="cat"><h2>${title} <span class="catN">${list.length}</span></h2>${grid(list)}</section>`:''
 }).join('')
}
function catalogCount(rows){return `<b>${rows.length} із ${catalogKeys.length}</b> страв`}
function catalog(){
 const rows=catalogResults(filters);
 const value=filters.q.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 return intro('Усі страви','Натисни «+» на картці, щоб зібрати свій день окремо від тижневого меню.',btn('Покупки за планом','data-go="3"','bag'))+
 `<section aria-label="Фільтри страв" class="catalogPanel noPrint">
 <div id="catModes">${catalogModeControls()}</div>
 <div class="catFields"><label class="catSearch">${ic('search')}<input id="cq" type="search" aria-label="Пошук за назвою або продуктом" placeholder="Страва або продукт" maxlength="80" value="${value}"></label>
 ${sel('cgroup','Прийом їжі',['Усі прийоми їжі',...catalogGroups],filters.group,'leaf')}
 ${sel('ctime','Час приготування',catalogTimes.map(t=>t?'До '+t+' хв':'Будь-який час'),filters.time,'clock')}
 ${sel('csort','Сортування',catalogSort,filters.sort,'sort')}</div>
 </section>
 <div class="catStatus between"><span class="small" role="status" id="catCount">${catalogCount(rows)}</span><button class="plain noPrint" data-creset id="catReset" ${catalogPath()==='recipes'?'hidden':''}>Скинути фільтри</button></div>
 <div id="catResults">${catalogResultsHTML(rows)}</div><div id="ownDay" class="noPrint">${dayBar()}</div>`
}
function refreshCatalog(modeFocus=''){
 if(modeFocus){
  $('#catModes').innerHTML=catalogModeControls();
  $('#cm-'+modeFocus)?.focus({preventScroll:true})
 }
 const rows=catalogResults(filters),path=catalogPath();
 $('#catCount').innerHTML=catalogCount(rows);
 $('#catReset').hidden=path==='recipes';
 $('#catResults').innerHTML=catalogResultsHTML(rows);
 $('#ownDay').innerHTML=dayBar();
 history.replaceState(null,'','#'+path)
}
function resetCatalog(){
 filters=catalogDefaults();
 for(const id of ['cgroup','ctime','csort'])$('#'+id).value='0';
 $('#cq').value='';
 refreshCatalog('all')
}

// Keep the ad-hoc day separate from the weekly plan and its shopping checks.
const dayStorage=keyStore+'/catalog-day',daySet=new Set();
try{
 const saved=JSON.parse(localStorage.getItem(dayStorage));
 if(Array.isArray(saved))for(const k of saved)if(typeof k==='string'&&Object.hasOwn(base,k))daySet.add(k)
}catch{}
function dayRecipes(){return [...daySet].map(key=>recipe(key))}
function dayBar(){
 if(!daySet.size)return '';
 const list=dayRecipes(),incompatible=list.filter(r=>!fitsMode(r,filters.mode)).length;
 return `<button class="openDay" data-ownday><span class="dayTitle">Мій день · ${list.length} ${ic('down')}</span>${nums(calc(list))}${incompatible?`<span class="dayWarning">Не підходять за умовами · ${incompatible}</span>`:''}</button>`
}
function showOwnDay(){
 const list=dayRecipes();
 modal('Мій день',`<p class="small">По одній порції кожної страви. Добірка зберігається в цьому браузері окремо від тижневого плану.</p>
 <div class="dayTotal"><b>Разом за день</b>${nums(calc(list),1)}</div>
 ${list.map(r=>`<div class="dayItem"><button data-recipe="${r.key}">${fig(r.key)}<span>${r.title}<span class="small">${r.time} хв · ${kinds[r.level]}</span>${!fitsMode(r,filters.mode)?'<span class="dayMismatch">Не підходить за обраних умов</span>':''}</span></button>${ib('close',`data-dayremove="${r.key}"`,'Прибрати · '+r.title)}</div>`).join('')}
 <div class="between actions dayActions">${btn('Покупки на день','data-dayorder','bag','primary')}<button class="plain" data-dayclear>Очистити добірку</button></div>`)
}
function updateOwnDay(key,fromDialog=false){
 if(!key)daySet.clear();
 else if(daySet.has(key))daySet.delete(key);
 else if(Object.hasOwn(base,key))daySet.add(key);
 try{localStorage.setItem(dayStorage,JSON.stringify([...daySet]))}catch{flash('Добірка діятиме до оновлення сторінки')}
 $('#ownDay').innerHTML=dayBar();
 if(key){
  const b=$('[data-daypick="'+key+'"]');
  if(b){
   const active=daySet.has(key);
   b.setAttribute('aria-pressed',String(active));
   b.title=active?'Прибрати з добірки':'Додати до добірки';
   b.innerHTML=ic(active?'tick':'plus')
  }
 }else $('#catResults').innerHTML=catalogResultsHTML(catalogResults(filters));
 if(fromDialog){
  if(!daySet.size)pop.close();
  else showOwnDay()
 }
}
function ownDayPath(){
 return 'order/1/'+Object.entries(items(dayRecipes())).map(([k,v])=>k+'-'+Number(v.toFixed(1))).join('_')
}
function catalogAction(b){
 const x=b.dataset;
 if('cmode'in x){
  filters.mode=x.cmode;
  refreshCatalog(b.id.slice(3))
 }else if('creset'in x)resetCatalog();
 else if('daypick'in x)updateOwnDay(x.daypick);
 else if('ownday'in x)showOwnDay();
 else if('dayremove'in x)updateOwnDay(x.dayremove,true);
 else if('dayclear'in x){if(confirm('Очистити добірку «Мій день»?'))updateOwnDay('',true)}
 else if('dayorder'in x){pop.close();location.hash=ownDayPath()}
 else return false;
 return true
}


function dishPath(key,n=Number(pop.querySelector('[data-count].on')?.dataset.count||1)){
 const flag=pop.querySelector('[data-dish]')?.dataset.iso;
 return 'recipe/'+key+(n>1?'/'+n:'')+(flag==='1'?'/iso':flag==='0'?'/bio':'')
}
function readDish(path){
 let m=path.match(/^recipe\/([a-z]+)(?:\/([123]))?(?:\/(iso|bio))?$/);
 return m&&Object.hasOwn(base,m[1])?{key:m[1],n:+m[2]||1,iso:m[3]?m[3]==='iso':state.iso}:null
}
function shoppingPath(){
 const entries=Object.entries(remainder());
 if(!entries.length)return '';
 if(scope===0&&entries.length===Object.keys(weekly).length&&entries.every(([k,v])=>weekly[k]===v))return 'order';
 return 'order/'+scope+'/'+entries.map(([k,v])=>k+'-'+v).join('_')
}
function parseOrder(path){
 if(path==='order')return {scope:0,data:weekly};
 if(path.startsWith('order/recipe/')){
   let dish=readDish(path.slice(6));if(!dish)return null;
   let {key,n,iso}=dish;
   return {scope:6,dish:path.slice(6),data:Object.fromEntries(Object.entries(recipe(key,iso).ing).map(([k,v])=>[k,v*n]))}
 }
 if(path.length>1500||!/^order\/[0-5]\/[a-z0-9._-]+$/.test(path))return null;
 const [,s,raw]=path.split('/'),data={};
 for(const token of raw.split('_')){
   let m=token.match(/^([a-z]+)-([0-9]{1,6}(?:\.[0-9])?)$/);
   if(!m||!Object.hasOwn(foods,m[1])||Object.hasOwn(data,m[1])||+m[2]<=0)return null;
   data[m[1]]=+m[2]
 }
 return {scope:+s,data}
}
function route(){
 let path=location.hash.slice(1);
 if(pop.open)pop.close();
 const match=readDish(path);
 if(match){
   tab=4;render();detail(match.key,-1,match.n,match.iso);document.title=base[match.key].title+' · Зелена кухня';return
 }
 if(path==='order'||path.startsWith('order/')){
   let parsed=parseOrder(path);orderData=parsed?.data;orderScope=parsed?.scope||0;sourceDish=parsed?.dish||'';
   orderId=keyStore+'/check/'+path;orderChecks={};
   if(orderData)try{orderChecks=JSON.parse(localStorage.getItem(orderId))||{}}catch{}
   tab=5
 }else if(/^recipes(?:[/?]|$)/.test(path)){
   filters=readCatalog(path);tab=4
 }else tab=path.startsWith('recipe/')?4:Math.max(0,routes.indexOf(path));
 render();window.scrollTo(0,0);
 if(path.startsWith('recipe/'))flash('Не вдалося знайти страву. Вибери рецепт зі списку.')
}
function restoreButton(b){clearTimeout(b.restoreTimer);if(b.orig)b.innerHTML=b.orig}
async function copyText(text,b,isLink=false){
 const where=pop.open?pop.querySelector('.inside'):main;
 where.querySelector('.copyFallback')?.remove();
 try{
  await navigator.clipboard.writeText(text);restoreButton(b);b.orig=b.innerHTML;
  b.textContent='Скопійовано ✓';b.restoreTimer=setTimeout(()=>restoreButton(b),2200)
 }catch{
  let box=document.createElement('div');box.className='notice copyFallback';box.textContent=isLink?'Скопіюй це посилання':'Скопіюй список';
  let area=document.createElement('textarea');area.readOnly=true;area.value=text;area.rows=isLink?3:9;area.setAttribute('aria-label',box.textContent);box.appendChild(area);
  b.closest('.shareActions,.intro,.actions').after(box);area.focus();area.select()
 }
}
function copyLink(b,path){return copyText(new URL('#'+path,location.href).href,b,true)}
function orderTitle(){
 if(!sourceDish)return orderData===weekly?'На 7 днів · 1 людина':scopeLabels[orderScope];
 const {key,n}=readDish(sourceDish);return base[key].title+' · '+n+(n===1?' порція':' порції')
}
function saveOrder(){try{localStorage.setItem(orderId,JSON.stringify(orderChecks))}catch{flash('Позначки доступні лише до закриття сторінки')}}
function progress(){let keys=Object.keys(orderData);return 'Позначено '+keys.filter(k=>orderChecks[k]).length+' із '+keys.length}
function updateProgress(){$('#progress').textContent=progress()}
function order(){
 if(!orderData)return intro('Неповне посилання','Попроси надіслати посилання ще раз. Список не завантажився.');
 let list=orderGroups(),stores=[...new Set(list.map(a=>a[0]))];
 const all=Object.keys(orderData),stock=all.filter(k=>checkFirst(k,orderScope)).length;
 const lead=stock?`<b>До замовлення · ${all.length-stock}</b><button class="plain" data-jump="${stores.indexOf(pantryName)}">Перевірити вдома · ${stock} ↓</button>`:'';
 const tip=orderData===weekly?'Для граноли вистачить соєвого напою з цього списку. Паштет можна додати до замовлення Vegetus, щоб не платити за окрему доставку.':'Вага свіжих продуктів орієнтовна. Пачки округлено вгору.';
 const pantryTip='Порівняй кількість праворуч із запасом. Замовляй лише те, чого бракує.';
 return intro('Список покупок','Натисни назву товару, щоб відкрити його в магазині. Позначай те, що вже є або додано до кошика.',btn('Скопіювати посилання','data-copyorder','copy','primary'),orderTitle())+
 `<div class="stack order"><div class="between actions"><b id="progress" aria-live="polite">${progress()}</b><div class="actions">${stock&&stock<all.length?btn('Копіювати лише покупки','data-buyonly','copy'):''}${btn('Копіювати решту','data-ordertext')}${btn('Друк / PDF','data-print','print')}</div></div>
 <div class="actions noPrint">${sourceDish?btn("До рецепта","data-backdish","leaf","on"):""}${stores.map((name,i)=>name===pantryName?'':`<button class="btn" data-jump="${i}">${name}</button>`).join('')}</div>
 <div class="notice summaryBuy">${lead?`<div class="splitBuy">${lead}</div>`:''}${tip}</div>
 ${stores.map((name,i)=>`<section class="block store ${name===pantryName?'supplies':''}" id="store-${i}"><h2>${link(shopUrl[shops.indexOf(name)],name)}</h2>${name===pantryName?`<p class="small">${pantryTip}</p>`:''}${list.filter(a=>a[0]===name).map(([,section,keys])=>`${section?`<h3>${section}</h3>`:''}${keys.map(k=>{
  let f=foods[k],a=amountFor(k);
  return `<div class="product"><label class="check"><input type="checkbox" aria-label="${a.title}" data-ordered="${k}" ${orderChecks[k]?'checked':''}></label><div>${link(f.link===shopUrl[f.shop]?'':f.link,a.title)}${a.hint?`<span class="minor">${a.hint}</span>`:''}${k==='paste'?`<span class="minor">Або ${link(pasteAlternative,'додай до замовлення Vegetus')}</span>`:''}</div><b>${a.label}</b></div>`
 }).join('')}`).join('')}</section>`).join('')}
 <div class="actions">${btn('Зняти всі позначки','data-uncheck')}${btn('Усі рецепти','data-go="4"','leaf')}</div></div>`
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-jump]');if(b)$('#store-'+b.dataset.jump)?.scrollIntoView({block:'start'})});

function render(up=false){
 applyLabels();persist();$('#nav').innerHTML=tabs.map((t,i)=>`<button data-go="${i}" class="${(tab===5?3:tab)===i?'on':''}" ${(tab===5?3:tab)===i?'aria-current="page"':''}>${t}</button>`).join('');
 $('#top').innerHTML=ib('print','data-print','Друк сторінки','printbtn')+ib('settings','data-settings','Цілі та етикетки');
 main.innerHTML=[menu,week,prep,shop,catalog,order][tab]();
 document.title=(tabs[tab]||'Список покупок')+' · Зелена кухня';
 if(up){history.replaceState(null,'','#'+(tab===4?catalogPath():routes[tab]));window.scrollTo(0,0)}
}
document.addEventListener('click',async e=>{
 if(e.target===pop){let r=pop.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)pop.close();return}
 let b=e.target.closest('button');if(!b)return;let x=b.dataset,d=state.d,id=d+'-'+state.mode[d],up=false;
 if(tab===4&&catalogAction(b))return;
 if('basketdish'in x){location.hash='order/'+dishPath(x.basketdish);return}
 if('backdish'in x){location.hash=sourceDish;return}
 if('dish'in x)return copyLink(b,dishPath(x.dish));
 if('linklist'in x){let path=shoppingPath();if(!path)return flash('Усі позиції вже є або позначені');return copyLink(b,path)}
 if('copyorder'in x)return copyLink(b,location.hash.slice(1));
 if('ordertext'in x||'buyonly'in x){let t=orderText('buyonly'in x);return t?copyText(t,b):flash('Усі позиції вже позначено')}
 if('uncheck'in x){if(!confirm('Зняти всі позначки в цьому списку?'))return;orderChecks={};saveOrder();render();return}
 if('x'in x)return pop.close();
 if('print'in x)return window.print();
 if('settings'in x)return settings();
 if('restore'in x){let f=$('#goalForm');defaults().goal.forEach((v,i)=>f.elements['goal'+i].value=v);[145.4,15,8.6,2].forEach((v,i)=>f.elements['tofu'+i].value=v);f.elements.iso.checked=defaults().iso;for(const k of drinkKeys)f.elements[k].value=standardCa[k];return}
 if('info'in x)return modal('Методика та джерела',info);
 if('safe'in x)return modal('Як зберігати їжу',safety);
 if('recipe'in x){
   detail(x.recipe,Number(x.slot??-1));
   history.replaceState(null,'','#'+dishPath(x.recipe,1));
   document.title=base[x.recipe].title+' · Зелена кухня';
   return
 }
 if('swap'in x){leaveDish();return swap(+x.swap)}
 if('count'in x){let times=+x.count;
 let share=pop.querySelector('[data-dish]');if(share){restoreButton(share);pop.querySelector('.copyFallback')?.remove()}
 if(location.hash.startsWith('#recipe/')&&share)history.replaceState(null,'','#'+dishPath(share.dataset.dish,times));
 pop.querySelectorAll('[data-count]').forEach(a=>a.classList.toggle('on',a===b));pop.querySelectorAll('[data-amount]').forEach(a=>a.textContent=fmt(+a.dataset.amount*times,a.dataset.unit?1:0)+' '+(a.dataset.unit||''));let w=$('#batch');w.innerHTML=nums(w.dataset.val.split(',').map(v=>v*times),1);return}
 if('copy'in x){let t=summaryText();try{await navigator.clipboard.writeText(t);flash('Скопійовано без позначених позицій')}catch{modal('Список для копіювання','<textarea id="copyarea" style="width:100%;height:48vh;font:inherit"></textarea>');$('#copyarea').value=t;$('#copyarea').select()}return}
 if('pick'in x){if(+x.idx===5)state.boost[id]=x.pick;else{state.changes[id]??={};state.changes[id][x.idx]=x.pick}pop.close();flash('План і список покупок оновлено')}
 else if('remove'in x)delete state.boost[id];
 else if('go'in x){tab=+x.go;up=true}
 else if('day'in x)state.d=+x.day;
 else if('rush'in x){if(state.mode[d]===4)state.mode[d]=0;else if([2,3].includes(state.mode[d]))return modal('Потрібне охолодження','<p>Для швидких сендвічів із Vegetus потрібен справний холодильник. За відсутності холоду залиш поточний режим або обери запас без нагріву.</p>'+btn('Без холоду й нагріву','data-dry'));else state.mode[d]=4}
 else if('dry'in x){pop.close();state.mode[d]=3}
 else if('open'in x){state.d=+x.open;tab=0;up=true}
 else if('reserve'in x){scope=3;tab=3;up=true}
 else if('weekshop'in x){scope=0;tab=3;up=true}
 else if('allmode'in x){state.mode.fill(+$('#allmode').value);flash('Змінено умови на 7 днів')}
 else if('rest'in x){state.act.fill(0);flash('Спортивні перекуси прибрано')}
 else if('resetday'in x){delete state.changes[id];delete state.boost[id];flash('Початкові страви відновлено')}
 else if('resetweek'in x){if(!confirm('Відновити вихідні страви, навантаження та умови на весь тиждень?'))return;let a=defaults();state.act=a.act;state.mode=a.mode;state.changes={};state.boost={};up=true}
 else if('clearchecks'in x){for(let k in state.checks)if(k.startsWith(scope+'-'))delete state.checks[k]}
 else if('clearstock'in x){if(!confirm('Очистити введені залишки для всіх періодів?'))return;state.stock={}}
 else return;
 render(up)
});
document.addEventListener('input',e=>{
 let el=e.target,k=el.dataset.stock;
 if(el.id==='cq'){filters.q=el.value;refreshCatalog();return}
 if(!k)return;let v=Math.min(1e6,Math.max(0,Number(el.value)||0));state.stock[k]=v;$('#buy-'+k).innerHTML=shopout(k,basket()[k]);persist()});
document.addEventListener('change',e=>{
 let el=e.target;
 if(['cgroup','ctime','csort'].includes(el.id)){filters[el.id.slice(1)]=+el.value;refreshCatalog();return}
 if(el.dataset.ordered){orderChecks[el.dataset.ordered]=el.checked;saveOrder();updateProgress();return}if(el.dataset.tick){state.checks[el.dataset.tick]=el.checked;persist();return}if(el.id==='act'){state.act[state.d]=+el.value;let ch=state.changes[state.d+'-'+state.mode[state.d]];if(ch)delete ch[4]}else if(el.id==='mode')state.mode[state.d]=+el.value;else if(el.id==='scope')scope=+el.value;else return;render()});
document.addEventListener('submit',e=>{if(e.target.id!=='goalForm')return;e.preventDefault();let f=new FormData(e.target);state.goal=[0,1,2,3].map(i=>+f.get('goal'+i));state.iso=f.has('iso');state.custom={tofu:[0,1,2,3].map(i=>+f.get('tofu'+i)),...Object.fromEntries(drinkKeys.filter(k=>f.get(k)!==''&&f.get(k)!=null&&+f.get(k)!==standardCa[k]).map(k=>[k,+f.get(k)]))};pop.close();render();flash('Розрахунки оновлено')});
window.addEventListener('hashchange',route);
function leaveDish(){
 if(location.hash.startsWith('#recipe/')){
  history.replaceState(null,'','#'+(tab===4?catalogPath():routes[tab]));document.title=tabs[tab]+' · Зелена кухня'
 }
}
pop.addEventListener('close',()=>{if(!pop.open)leaveDish()});
route();

