const $=s=>document.querySelector(s), money=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',useGrouping:true}).format(Number(n)||0), num=n=>new Intl.NumberFormat('it-IT',{useGrouping:true}).format(Number(n)||0);
let data=null,rows=[],gifts=[];
const months=['Gen','Feb','Mar','Apr','Mag','Giu','Lug','Ago','Set','Ott','Nov','Dic'];
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function date(s){if(!s)return '—';const p=String(s).slice(0,10).split('-');return p.length===3?`${p[2]}/${p[1]}/${p[0]}`:s}
function sold(r){return !!r.sale_date}
function paid(r){return Number(r.paid)||0}
function revenue(r){return Number(r.revenue)||0}
function render(){
 if(!data)return;
 const t=data.stats?.totals||{},fmt=(v)=>money(v);
 $('#metrics').innerHTML=[
 ['Ricavi vendite',fmt(t.revenue),'blue'],['Profitto vendite',fmt(t.sales_profit),'green'],['Set venduti',num(t.sold),'orange'],['Capitale magazzino',fmt(t.inventory_capital),'purple']
 ].map(x=>`<article class="metric ${x[2]}"><span>${x[0]}</span><b>${x[1]}</b></article>`).join('');
 $('#asof').textContent='Aggiornato '+new Date(data.exported_at).toLocaleString('it-IT');
 const years=[...(data.stats?.years||[])].map(x=>Number(x.year)).filter(Number.isFinite).sort((a,b)=>b-a);
 $('#annual').innerHTML=years.length?years.map(y=>{let a=data.stats.years.find(x=>Number(x.year)===y);return `<div class="annual-row"><b>${y}</b><span>${num(a.sales_count)} set</span><strong>${fmt(a.revenue)}</strong></div>`}).join(''):'<p class="muted">Nessun dato annuale.</p>';
 const summarySelect=$('#summaryYearSelect');
 summarySelect.innerHTML=years.map(y=>`<option value="${y}">${y}</option>`).join('');
 if(years.length){summarySelect.value=String(years[0]);renderAnnualSummary();}else{$('#annualMetrics').innerHTML='<p class="muted">Nessun dato annuale disponibile.</p>';}
 $('#yearSelect').innerHTML=years.map(y=>`<option value="${y}">${y}</option>`).join('');
 renderMonthly();
 $('#invCount').textContent=num(rows.length)+' set';$('#salesCount').textContent=num(rows.filter(sold).length)+' set';$('#giftCount').textContent=num(gifts.length)+' omaggi';
 renderInventory();renderSales();renderGifts();
 $('#version').textContent=`Dati esportati dalla versione ${data.app_version||'LEGO Vault'} · formato ${data.format_version}`;
 $('#notice').className='notice ok';$('#notice').textContent=`Archivio caricato correttamente · ${num(rows.length)} set · ${num(gifts.length)} omaggi. Consultazione in sola lettura.`;
}

function renderAnnualSummary(){
 const y=Number($('#summaryYearSelect').value),a=(data?.stats?.years||[]).find(x=>Number(x.year)===y);
 if(!a){$('#annualMetrics').innerHTML="<p class='muted'>Nessun dato per l'anno selezionato.</p>";return;}
 const items=[["Ricavo nell'anno",a.revenue,"blue-soft"],["Guadagno nell'anno",a.annual_result,"green-soft"],["Spesa nell'anno",a.purchases,"orange-soft"]];
 $('#annualMetrics').innerHTML=items.map(x=>`<article class="annual-metric ${x[2]}"><span>${x[0]}</span><b>${money(x[1])}</b></article>`).join('');
}

function renderMonthly(){
 const y=Number($('#yearSelect').value),items=Array.from({length:12},(_,i)=>rows.filter(r=>(r.sale_date||'').slice(0,7)===`${y}-${String(i+1).padStart(2,'0')}`).length),max=Math.max(1,...items);
 $('#monthly').innerHTML=items.map((v,i)=>`<div class="bar-col"><b>${v||''}</b><div class="bar-track"><i style="height:${Math.max(v?4:0,v/max*100)}%"></i></div><small>${months[i]}</small></div>`).join('');
}
function card(r,idx){return `<button class="record record-button" data-row="${idx}"><div class="record-top"><b>${esc(r.name||'Senza nome')}</b><strong>${esc(r.set_number||r.set||'')}</strong></div><div class="record-meta">${esc(r.theme||'Tema non indicato')} · ${r.sale_date?'Venduto '+date(r.sale_date):'In magazzino'}</div><div class="record-bottom"><span>Pagato ${money(r.paid)}</span>${r.sale_date?`<span>Ricavo ${money(r.revenue)}</span>`:''}<span class="open-hint">Dettaglio ›</span></div></button>`}
let invFilter='all';
function renderInventory(q=''){let a=rows.map((r,i)=>({r,i})).filter(x=>(invFilter==='all'||(invFilter==='sold'?sold(x.r):!sold(x.r)))&&[x.r.name,x.r.set_number,x.r.set,x.r.theme].join(' ').toLowerCase().includes(q.toLowerCase()));$('#invList').innerHTML=a.map(x=>card(x.r,x.i)).join('')||'<p class="muted">Nessun set trovato.</p>';$('#invCount').textContent=num(a.length)+' set';}
function renderSales(q=''){let a=rows.map((r,i)=>({r,i})).filter(x=>sold(x.r)).filter(x=>[x.r.name,x.r.set_number,x.r.set,x.r.theme].join(' ').toLowerCase().includes(q.toLowerCase())).sort((a,b)=>String(b.r.sale_date).localeCompare(String(a.r.sale_date)));$('#salesList').innerHTML=a.map(x=>card(x.r,x.i)).join('')||'<p class="muted">Nessuna vendita trovata.</p>'}
function field(r,keys){for(const k of keys){if(r[k]!==undefined&&r[k]!==null&&String(r[k]).trim()!=='')return r[k]}return null}
function showDetail(i){const r=rows[i];if(!r)return;const setNo=field(r,['set_number','set','number','set_num'])||'—';const net=Number(r.paid)||0;const cashback=field(r,['cashback','voucher','cashback_voucher']);const fields=[['Numero set',setNo],['Nome',field(r,['name','set_name'])],['Tema',r.theme],['Data acquisto',date(field(r,['purchase_date','buy_date','date_purchased','date']))],['Venditore',field(r,['seller','vendor','shop'])],['Piattaforma acquisto',field(r,['platform','purchase_platform'])],['Prezzo pagato (netto)',money(net)],['Cashback / voucher',cashback===null?null:money(cashback)],['Data vendita',r.sale_date?date(r.sale_date):null],['Ricavo lordo',field(r,['gross_revenue','sale_gross'])===null?null:money(field(r,['gross_revenue','sale_gross']))],['Spese spedizione',field(r,['shipping_cost','shipping'])===null?null:money(field(r,['shipping_cost','shipping']))],['Ricavo netto',r.sale_date?money(r.revenue):null],['Commissioni',field(r,['fee','fees','commission'])===null?null:money(field(r,['fee','fees','commission']))],['Piattaforma vendita',field(r,['sale_platform','platform_sold','sales_platform'])],['Note',field(r,['notes','note'])]];$('#detailContent').innerHTML=`<div class="detail-title"><h2>${esc(r.name||'Set LEGO')}</h2><b>${esc(setNo)}</b></div><div class="detail-status ${sold(r)?'is-sold':'is-stock'}">${sold(r)?'Venduto':'In magazzino'}</div><div class="paid-card"><span>PREZZO EFFETTIVAMENTE PAGATO</span><strong>${money(net)}</strong><small>Importo registrato nel gestionale, al netto di cashback e voucher.</small></div><div class="detail-fields">${fields.filter(x=>x[1]!==null&&x[1]!==undefined&&x[1]!=='').map(x=>`<div class="detail-field"><span>${esc(x[0])}</span><b>${esc(x[1])}</b></div>`).join('')}</div>`;$('#inventory').classList.remove('active');$('#sales').classList.remove('active');$('#home').classList.remove('active');$('#gifts').classList.remove('active');$('#detail').hidden=false;window.scrollTo(0,0)}
function closeDetail(){$('#detail').hidden=true;$('#inventory').classList.add('active');window.scrollTo(0,0)}
function renderGifts(q=''){let a=gifts.filter(g=>[g.name,g.gift_code,g.linked_sets].join(' ').toLowerCase().includes(q.toLowerCase()));$('#giftList').innerHTML=a.map(g=>`<article class="record"><div class="record-top"><b>${esc(g.name||'Omaggio')}</b><strong>${money(g.revenue)}</strong></div><div class="record-meta">Codice: ${esc(g.gift_code||'—')}</div><div class="record-bottom"><span>Set collegati: ${esc(g.linked_sets||'Nessuno')}</span></div></article>`).join('')||'<p class="muted">Nessun omaggio trovato.</p>'}
function parseZip(buf){
 const v=new DataView(buf),u=new Uint8Array(buf);let eocd=-1;
 for(let p=u.length-22;p>=Math.max(0,u.length-65558);p--)if(v.getUint32(p,true)===0x06054b50){eocd=p;break}
 if(eocd<0)throw Error('Archivio ZIP non valido.');
 const count=v.getUint16(eocd+10,true),offset=v.getUint32(eocd+16,true);let p=offset;
 for(let i=0;i<count;i++){
  if(v.getUint32(p,true)!==0x02014b50)throw Error('Indice ZIP non valido.');
  const method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),el=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),local=v.getUint32(p+42,true),name=new TextDecoder().decode(u.slice(p+46,p+46+nl));
  if(name==='mobile-data.json'){
   const lnl=v.getUint16(local+26,true),lel=v.getUint16(local+28,true),start=local+30+lnl+lel,raw=u.slice(start,start+size);
   if(method===0)return JSON.parse(new TextDecoder().decode(raw));
   if(method===8){if(!('DecompressionStream'in window))throw Error('Questo iPhone non supporta la decompressione ZIP richiesta. Aggiorna iOS/Safari.');return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text().then(JSON.parse)}
   throw Error('Metodo di compressione ZIP non supportato.');
  }p+=46+nl+el+cl;
 }
 throw Error('Nel pacchetto non trovo mobile-data.json.');
}
async function importFile(file){
 if(!file)return;$('#notice').className='notice';$('#notice').textContent='Importazione in corso…';
 try{const parsed=await parseZip(await file.arrayBuffer());if(parsed.format!=='lego-vault-mobile'||!Array.isArray(parsed.rows))throw Error('Il file non è un pacchetto LEGO Vault Mobile valido.');data=parsed;rows=parsed.rows;gifts=parsed.gifts||[];localStorage.setItem('lv-mobile-data',JSON.stringify(data));render();}
 catch(e){$('#notice').className='notice error';$('#notice').textContent='Importazione non riuscita: '+e.message;}
}
function loadSaved(){try{const x=JSON.parse(localStorage.getItem('lv-mobile-data'));if(x?.format==='lego-vault-mobile'){data=x;rows=x.rows||[];gifts=x.gifts||[];render()}}catch{}}
$('#importBtn').onclick=()=>$('#zipFile').click();$('#zipFile').onchange=e=>importFile(e.target.files[0]);$('#yearSelect').onchange=renderMonthly;$('#summaryYearSelect').onchange=renderAnnualSummary;
$('#invSearch').oninput=e=>renderInventory(e.target.value);document.querySelectorAll('#invFilters button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#invFilters button').forEach(x=>x.classList.remove('active'));b.classList.add('active');invFilter=b.dataset.filter;renderInventory($('#invSearch').value)});document.addEventListener('click',e=>{const b=e.target.closest('[data-row]');if(b)showDetail(Number(b.dataset.row))});$('#detailBack').onclick=closeDetail;$('#salesSearch').oninput=e=>renderSales(e.target.value);$('#giftSearch').oninput=e=>renderGifts(e.target.value);
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button,.view').forEach(x=>x.classList.remove('active'));b.classList.add('active');$('#'+b.dataset.tab).classList.add('active')});
loadSaved();

if('serviceWorker'in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
