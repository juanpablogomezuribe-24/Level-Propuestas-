'use strict';
(async()=>{
const d=document, get=id=>d.getElementById(id), nf=new Intl.NumberFormat('es-CO'), pct=new Intl.NumberFormat('es-CO',{style:'percent',maximumFractionDigits:2,minimumFractionDigits:2});
const fmt=x=>x===null||x===undefined?'—':nf.format(x), isNum=x=>typeof x==='number'&&Number.isFinite(x);
function el(t,cl,value){const x=d.createElement(t);if(cl)x.className=cl;if(value!==undefined)x.textContent=value;return x}
function href(label,url,cl,external=false){const x=el('a',cl,label);x.href=url;if(external){x.target='_blank';x.rel='noopener noreferrer'}return x}
const norm=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
try {
const embedded=get('embedded-data'), payload=embedded?JSON.parse(embedded.textContent):await fetch('assets/data.json').then(r=>{if(!r.ok)throw new Error('Datos no disponibles');return r.json()});
const rows=payload.posts, keys=['likes','replies','retweets','quotes'], metricNames={views:'Visualizaciones',likes:'Me gusta',replies:'Respuestas',retweets:'Reposts',quotes:'Citas',bookmarks:'Guardados',engagement:'Interacciones'};
for(const r of rows){const m=r.metrics;m.engagement=keys.every(k=>isNum(m[k]))?keys.reduce((s,k)=>s+m[k],0):null;}
const clock=new Intl.DateTimeFormat('es-CO',{dateStyle:'long',timeStyle:'short',timeZone:'America/Bogota'});
const count=k=>rows.filter(r=>isNum(r.metrics[k])).length,sum=k=>count(k)?rows.reduce((s,r)=>s+(r.metrics[k]??0),0):null;
const ranked=k=>rows.filter(r=>isNum(r.metrics[k])).slice().sort((a,b)=>b.metrics[k]-a.metrics[k] || a.id.localeCompare(b.id));
const indexed=rows.filter(r=>r.verified).length, covered=count('views'), complete=covered===rows.length, eComplete=count('engagement')===rows.length;
const views=sum('views'), interaction=sum('engagement'), eRate=(complete&&eComplete&&views>0)?interaction/views:null, winner=ranked('views')[0];
get('cover-cut').textContent='Corte: '+clock.format(new Date(payload.cut))+' (Bogotá)';
get('summary').textContent=complete && winner?
  'Las '+fmt(rows.length)+' publicaciones sumaron '+fmt(views)+' visualizaciones. '+winner.name+' lideró el ranking con '+fmt(winner.metrics.views)+' vistas.' :
  indexed+' de '+rows.length+' publicaciones verificadas; '+covered+' con contador de vistas disponible. El ranking incluye solo esas salidas.';
if(complete && winner){
 const top=ranked('views').slice(0,5).reduce((s,r)=>s+r.metrics.views,0), conversation=ranked('replies')[0];
 const box=get('insight');
 box.append(el('strong','','Dos datos para destacar'),el('span','','El top 5 concentró el '+pct.format(top/views)+' de las vistas. '+(conversation?conversation.name+' fue la publicación con más respuestas ('+fmt(conversation.metrics.replies)+').':'')));
}
get('coverage').textContent=rows.length+' enlaces únicos cruzados con el registro de campaña. '+covered+' de '+rows.length+' con visualizaciones disponibles.';
const kpis=[
  ['Visualizaciones',fmt(views),complete?'Vistas acumuladas':'Total parcial ('+covered+'/'+rows.length+')'],
  ['Interacciones públicas',fmt(interaction),eComplete?'Me gusta, respuestas, reposts y citas':'Suma de las publicaciones con datos completos'],
  ['Tasa de interacción',eRate===null?'—':pct.format(eRate),'Interacciones sobre vistas'],
  ['Publicaciones',fmt(rows.length),indexed===rows.length?'Enlaces y autores verificados':indexed+' verificadas en X'],
  ['Me gusta',fmt(sum('likes')),count('likes')+'/'+rows.length+' publicaciones medidas'],
  ['Respuestas',fmt(sum('replies')),count('replies')+'/'+rows.length+' publicaciones medidas'],
  ['Reposts',fmt(sum('retweets')),count('retweets')+'/'+rows.length+' publicaciones medidas'],
  ['Citas',fmt(sum('quotes')),count('quotes')+'/'+rows.length+' publicaciones medidas']
];
for(const [label,value,cap] of kpis){const node=el('div','kpi');node.append(el('span','',label),el('strong','',value),el('small','',cap));get('kpis').append(node)}
const leader=get('leader');
if(winner)leader.append(el('span','eyebrow',complete?'N.º 1 EN VISUALIZACIONES':'MÁS VISTA ENTRE LAS MEDIDAS'),el('strong','',winner.name),el('small','',winner.handle),el('span','leader-value',fmt(winner.metrics.views)),el('small','','visualizaciones'),href('Ver publicación en X',winner.url,'',true));else leader.append(el('strong','','Sin ranking consolidado'),el('small','','No se obtuvieron contadores de vistas.'));
function drawRank(){
const key=get('rank-metric').value, all=ranked(key).slice(0,5), max=all[0]?.metrics[key]??0;
get('chart-title').textContent=metricNames[key];
get('bars').replaceChildren();
all.forEach((r,i)=>{
  const li=el('li'), a=href('','#p-'+r.id,'bar-link'), meta=el('span','bar-meta'), track=el('span','bar-track'), fill=el('span','bar-fill');
  meta.append(el('span','rank-n',String(i+1).padStart(2,'0')),el('span','bar-label',r.name),el('strong','bar-val',fmt(r.metrics[key])));
  track.setAttribute('aria-hidden','true');fill.style.width=(max? r.metrics[key]/max*100:0)+'%';track.append(fill);a.append(meta,track);li.append(a);
  a.addEventListener('click',e=>{e.preventDefault();get('search').value='';drawPosts();const item=get('p-'+r.id);item.open=true;history.replaceState(null,'','#p-'+r.id);item.scrollIntoView({block:'start'});item.querySelector('summary').focus({preventScroll:true});});
  get('bars').append(li);
});
if(!all.length)get('bars').append(el('li','','Sin datos para este indicador.'));
}
function rowCard(r){const m=r.metrics, detail=el('details','post'), s=el('summary'), name=el('span','p-name');
detail.id='p-'+r.id;
name.append(el('b','',r.name),el('small','',r.handle));s.append(name);
for(const k of ['views','likes','replies','retweets']){
  const value=el('span','metric'+(k==='views'?' view':''),fmt(m[k]));
  value.setAttribute('aria-label',metricNames[k]+': '+(isNum(m[k])?fmt(m[k]):'sin dato'));
  if(k==='views')value.append(el('small','','vistas'));s.append(value);
}
s.append(el('span','plus'));s.lastElementChild.setAttribute('aria-hidden','true');
const body=el('div','post-body'), timestamp=r.created?new Date(r.created*1000):null;
if(timestamp)body.append(el('p','post-date',clock.format(timestamp)+' (Bogotá)'));
if(r.text)body.append(el('blockquote','',r.text));else body.append(el('p','','El texto está en el enlace original.'));
const dl=el('dl');for(const k of ['views','likes','replies','retweets','quotes','bookmarks','engagement']){const g=el('div');g.append(el('dt','',metricNames[k]+':'),el('dd','',fmt(m[k])));dl.append(g)}
body.append(dl,href('Abrir el original en X',r.url,'link',true));detail.append(s,body);return detail;}
function drawPosts(){const term=norm(get('search').value.trim()), key=get('sort').value;
const set=rows.filter(r=>norm(r.name+' '+r.handle+' '+(r.text||'')).includes(term));
set.sort((a,b)=>key==='chron'?a.id.localeCompare(b.id):(b.metrics[key]??-1)-(a.metrics[key]??-1)||a.id.localeCompare(b.id));
get('posts').replaceChildren(...set.map(rowCard));get('post-count').textContent=set.length+' publicaciones visibles';
if(!set.length)get('posts').append(el('p','section-text','No hay resultados para esa búsqueda.'));
}
get('rank-metric').addEventListener('change',drawRank);get('sort').addEventListener('change',drawPosts);get('search').addEventListener('input',drawPosts);
drawRank();drawPosts();
if(location.hash.startsWith('#p-')){const hit=get(location.hash.slice(1));if(hit){hit.open=true;hit.scrollIntoView();}}
} catch(e){get('summary').textContent='No se pudieron cargar los datos del informe. Recarga la página.';console.error(e)}
})();
