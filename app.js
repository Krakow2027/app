window.KLUCZ='9um2mvkrpmwc16m';
{
const kopia=o=>JSON.parse(JSON.stringify(o));
const PODGLAD=!!window.PODGLAD, KL='najem-v1', DB='najem-dropbox';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const zl=(n,g=2)=>(+n||0).toLocaleString('pl-PL',{minimumFractionDigits:g,maximumFractionDigits:g,useGrouping:true})+'\u00a0zł';
const il=n=>(+n).toLocaleString('pl-PL',{maximumFractionDigits:3});
const licz=s=>{s=String(s??'').replace(/\s/g,'').replace(',','.');return s===''||isNaN(s)?null:+s};
const gr=n=>Math.round((n+Number.EPSILON)*100)/100;
const p2=n=>String(n).padStart(2,'0'), dzis=()=>{const d=new Date();return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
const data=d=>d?d.split('-').reverse().join('.'):'bez daty';
const MC=['styczeń','luty','marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik','listopad','grudzień'];
const mies=d=>d?`${MC[+d.slice(5,7)-1]} ${d.slice(0,4)}`:'';
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const zyw=o=>Object.values(o).filter(x=>!x.del);
// Średnioroczne wskaźniki cen GUS (rok poprzedni = 100); 2026 = szacunek z ustawień
const CPI={1996:119.9,1997:114.9,1998:111.8,1999:107.3,2000:110.1,2001:105.5,2002:101.9,2003:100.8,2004:103.5,2005:102.1,2006:101,2007:102.5,2008:104.2,2009:103.5,2010:102.6,2011:104.3,2012:103.7,2013:100.9,2014:100,2015:99.1,2016:99.4,2017:102,2018:101.6,2019:102.3,2020:103.4,2021:105.1,2022:114.4,2023:111.4,2024:103.6,2025:103.6};

let S=null, W={ek:'roz'}, szkic={}, dbx=null, stanSync='';
const pusty=()=>({v:1,ust:{zw:14.86,podpis:'',infl:3.1,u:0},m:{},r:{},k:{},p:{},w:{},l:{},h:{},z:{},c:{},y:{},t:{}});
try{S=JSON.parse(localStorage.getItem(KL))}catch{}
try{dbx=JSON.parse(localStorage.getItem(DB))}catch{}
if(!S)S=window.DANE?kopia(window.DANE):pusty();
S.w??={};S.l??={};S.h??={};S.z??={};S.c??={};S.y??={};S.t??={};
const zapiszLok=()=>{try{localStorage.setItem(KL,JSON.stringify(S))}catch{dymek('Brak miejsca w pamięci urządzenia')}};
let tSync;const zapisz=()=>{zapiszLok();if(dbx?.r){clearTimeout(tSync);tSync=setTimeout(sync,1500)}};
const wpisz=(zb,o)=>{o.u=Date.now();S[zb][o.id]=o;zapisz()};
const usun=(zb,id)=>{S[zb][id]={id,del:1,u:Date.now()};zapisz()};
let tD;function dymek(t){document.querySelector('.dymek')?.remove();const e=document.createElement('div');e.className='dymek';e.setAttribute('role','status');e.textContent=t;document.body.append(e);clearTimeout(tD);tD=setTimeout(()=>e.remove(),3200)}

/* ---------- Dropbox ---------- */
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const arg=o=>JSON.stringify(o).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
const polePliku=()=>{$('#plikT')?.remove();const i=document.createElement('input');i.type='file';i.id='plikT';i.style.cssText='position:fixed;left:-999px;top:0;width:1px;height:1px;opacity:0';i.tabIndex=-1;document.body.append(i);return i};
const UPR='W Dropboxie brakuje zgody na pliki. Na stronie aplikacji w Dropboxie, w zakładce Permissions, włącz files.content.read i files.content.write i zapisz zmiany. Potem naciśnij tutaj „Odłącz to urządzenie” i połącz jeszcze raz.';
const blad=async r=>{const t=await r.text().catch(()=>'');return Error(/scope/.test(t)?UPR:r.status===401?'Połączenie wygasło. Odłącz to urządzenie i połącz jeszcze raz.':`błąd ${r.status} ${t.slice(0,200)}`)};
async function dbxStart(klucz){
  const ver=b64(crypto.getRandomValues(new Uint8Array(48)));
  const ch=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ver)));
  dbx={k:klucz,ver};localStorage.setItem(DB,JSON.stringify(dbx));
  return `https://www.dropbox.com/oauth2/authorize?client_id=${encodeURIComponent(klucz)}&response_type=code&code_challenge=${ch}&code_challenge_method=S256&token_access_type=offline`;
}
async function token(p){
  const r=await fetch('https://api.dropboxapi.com/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:dbx.k,...p})});
  if(!r.ok)throw Error(r.status===400?'Dropbox odrzucił kod lub połączenie wygasło':'Dropbox: błąd '+r.status);
  const j=await r.json();dbx.t=j.access_token;dbx.do=Date.now()+(j.expires_in-120)*1000;if(j.refresh_token)dbx.r=j.refresh_token;
  delete dbx.ver;localStorage.setItem(DB,JSON.stringify(dbx));
}
async function api(host,ep,a,body){
  if(!(dbx.do>Date.now()))await token({grant_type:'refresh_token',refresh_token:dbx.r});
  const h={Authorization:'Bearer '+dbx.t};let b;
  if(host==='content'){h['Dropbox-API-Arg']=arg(a);h['Content-Type']='application/octet-stream';if(body!==undefined)b=body}
  else{h['Content-Type']='application/json';b=JSON.stringify(a)}
  return fetch(`https://${host}.dropboxapi.com/2/${ep}`,{method:'POST',headers:h,body:b});
}
const scal=(a,b)=>{ // przy różnicy wygrywa nowszy zapis, osobno dla każdej pozycji
  const w={v:1,ust:(b.ust?.u||0)>(a.ust?.u||0)?b.ust:a.ust};
  for(const z of ['m','r','k','p','w','l','h','z','c','y','t']){w[z]={...a[z]};for(const[i,x]of Object.entries(b[z]||{}))if(!w[z][i]||(x.u||0)>(w[z][i].u||0))w[z][i]=x}
  return w};
if(PODGLAD&&window.DANE)S=scal(S,window.DANE); // nowe dane podglądu, bez kasowania wpisów użytkownika
const kanon=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v);
// Drobne zmiany przygotowane poza aplikacją: pliki /zmiany.json, /zmiany-2.json, /zmiany-3.json… (kolejne numery bez przerw) {u, zm:{zbiór:{id:{pola}}}}. Późniejszy wpis użytkownika zawsze wygrywa.
function nanies(z){if(!(z?.u>0))return;for(const[k,o]of Object.entries(z.zm||{}))if(k.length===1&&S[k])for(const[i,x]of Object.entries(o)){const a=S[k][i];if(a?(a.u||0)<z.u&&!a.del:x.id===i)S[k][i]={...a,...x,u:z.u}}}
let trwa=false,znow=false;
async function sync(){
  if(!dbx?.r)return; if(trwa){znow=true;return} trwa=true;
  try{
    for(let i=0;i<4;i++){
      const g=await api('content','files/download',{path:'/najem.json'});let rev=null,zdal=null;
      if(g.ok){rev=JSON.parse(g.headers.get('dropbox-api-result')||'{}').rev||null;zdal=await g.json();
        if(!rev)throw Error('Dropbox nie podał wersji pliku')}
      else if(g.status!==409)throw await blad(g);
      else if(!/not_found/.test(await g.text()))throw Error('Dropbox: nie mogę odczytać pliku');
      const przed=kanon(S);if(zdal)S=scal(S,zdal);if(!i)for(let n=1;n<40;n++){const q=await api('content','files/download',{path:`/zmiany${n>1?'-'+n:''}.json`});if(!q.ok)break;try{nanies(await q.json())}catch{}}
      if(kanon(S)!==przed){zapiszLok();if(!pisze())rysuj()}
      if(zdal&&kanon(zdal)===kanon(S))break;
      const w=await api('content','files/upload',{path:'/najem.json',mode:rev?{'.tag':'update',update:rev}:'add',mute:true},JSON.stringify(S));
      if(w.ok)break; if(w.status!==409)throw await blad(w); if(i===3)throw Error('Dropbox: plik zmienia się na innym urządzeniu');
    }
    for(const q of await idb('getAll')){const w=await api('content','files/upload',{path:q.sciezka,mode:'overwrite',mute:true},q.blob);if(!w.ok)throw await blad(w);await idb('delete',q.sciezka)}
    stanSync='Zapisane w Dropboxie, '+new Date().toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'});
  }catch(e){stanSync=navigator.onLine===false?'Brak internetu. Dane czekają na urządzeniu.':'Nie zapisano w Dropboxie: '+e.message}
  trwa=false;const s=$('#sync');if(s)s.textContent=stanSync;if(znow){znow=false;sync()}
}
const pisze=()=>/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'');
const idb=(op,x)=>new Promise((ok,zle)=>{const o=indexedDB.open('najem-pliki',1);o.onupgradeneeded=()=>o.result.createObjectStore('p',{keyPath:'sciezka'});o.onerror=()=>zle(o.error);
  o.onsuccess=()=>{const t=o.result.transaction('p',/^get/.test(op)?'readonly':'readwrite').objectStore('p')[op](x);t.onsuccess=()=>{ok(t.result);o.result.close()};t.onerror=()=>zle(t.error)}});
async function plikDodaj(sciezka,blob){await idb('put',{sciezka,blob});if(dbx?.r)sync()}
async function plikUrl(sciezka){
  const l=await idb('get',sciezka).catch(()=>null);if(l)return URL.createObjectURL(l.blob);
  if(!dbx?.r)throw Error('Plik jest w Dropboxie, a aplikacja nie jest połączona');
  const r=await api('api','files/get_temporary_link',{path:sciezka});if(!r.ok)throw Error('Nie znalazłem pliku w Dropboxie');return(await r.json()).link}

/* ---------- Obliczenia ---------- */
const mieszk=(a=0)=>zyw(S.m).filter(m=>!!m.arch===!!a&&!m.wl), wlasne=()=>zyw(S.m).filter(m=>m.wl&&!m.arch); // wl: niewynajmowane, liczone tylko koszty
const rozl=id=>zyw(S.r).filter(r=>r.m===id).sort((a,b)=>b.d.localeCompare(a.d)||(b.w||0)-(a.w||0)||b.u-a.u);
const stawka=(m,x)=>x.k==='zw'?S.ust.zw:x.s;
// Wynajęte, a woda stoi w miejscu: nie ma aktualnego odczytu. Zwraca poprzednie rozliczenie.
const stanW=(m,r)=>m.ryczalt?r.fakt:r.stan?.zw;
function bezOdcz(m,r){if(!r?.d||m.arch||m.wl||r.d<=(m.umOd||'')||r.f?.nowyLicz?.zw)return null;const s=stanW(m,r);if(s==null)return null;const p=rozl(m.id).find(x=>x.id!==r.id&&x.d<r.d&&stanW(m,x)!=null);return p&&stanW(m,p)===s?p:null}
const zalegle=r=>r.nowe&&!r.zapl;
function ostStan(m,k,bez){for(const r of rozl(m.id))if(r.id!==bez&&r.stan?.[k]!=null)return r.stan[k];return 0}
function ryczaltStan(m){let r1=null,r2=null;for(const r of rozl(m.id))if(r.fakt!=null){r2=r;break}
  if(!r2)return null;return{rozl:r2.stan.zw,fakt:r2.fakt,m3:gr(r2.stan.zw-r2.fakt),d:r2.d}}
const stal=(m,d)=>m.stale.filter(s=>(!s.od||!d||d.slice(0,7)>=s.od)&&(!s.do||!d||d.slice(0,7)<=s.do));
// Zaliczka na ciepło: zbierana przez pół roku od maja (po zmianie najemcy od nowa), potem odliczana w rozliczeniach
const zalicz=(m,bez)=>{let ze=0,ro=0,st=0;for(const x of zyw(S.r))if(x.m===m.id&&x.d&&x.id!==bez)for(const p of x.poz)if(p.zal){if(m.zalOd&&x.d<=m.zalOd)st+=p.kw;else if(p.kw>0)ze+=p.kw;else ro-=p.kw}return{ze:gr(ze),ro:gr(ro),zo:gr(ze-ro),st:gr(st)}};
const lato=mc=>{const n=+mc.slice(5),od=n>=5&&n<=8?mc:`${+mc.slice(0,4)+(n>8?1:0)}-05`;return{od,do:nast(od+'-01',5)}};
// administracja rozlicza ciepło po sezonie grzewczym, za pierwsze półrocze; wtedy oddajemy zaliczki i doliczamy jej kwotę
const rokC=m=>{const s=m.stale.find(s=>s.zal);return s?.do?+s.do.slice(0,4)+(s.do.slice(5)>'05'?1:0):0};
const czekaC=m=>rokC(m)&&dzis()<rokC(m)+'-06-30'&&!(m.umDo&&m.umDo<dzis());
function policz(m,f){
  const poz=[],stan={},brak=[];
  if(m.ryczalt){stan.zw=gr(ostStan(m,'zw',f.id)+m.ryczalt)}
  else for(const x of m.med){
    const w0=licz(f.odcz[x.k]),w=w0!=null&&x.j==='m³'?Math.round(w0):w0,pop=f.nowyLicz?.[x.k]?licz(f.start?.[x.k])??0:ostStan(m,x.k,f.id);
    if(w==null){brak.push(x.n.toLowerCase());continue}
    if(w<pop){brak.push(`${x.n.toLowerCase()} (stan niższy niż ${il(pop)})`);continue}
    const n=Math.round((w-pop)*1000)/1000,s=stawka(m,x);stan[x.k]=w;poz.push({n:x.n,il:n,j:x.j,s,kw:gr(n*s),st:w})}
  for(const s of stal(m,f.d))if(!f.bez?.[s.n])poz.push({n:s.n,kw:s.kw,...(s.zal?{zal:1}:{})});
  if(f.cie){const k=licz(f.cieK),z=zalicz(m,f.id).zo;if(k==null)brak.push('kwota z rozliczenia administracji');else{if(k)poz.push({n:'Ciepło, rozliczenie z administracji',kw:gr(k)});if(z>0)poz.push({n:'Zwrot zaliczek na ciepło',kw:-z,zal:1})}}
  const e=licz(f.extra);if(e)poz.push({n:(f.extraN||'').trim()||'Inne',kw:gr(e)});
  if(f.czynsz)poz.unshift({n:'Czynsz',kw:m.czynsz});
  return{poz,stan,brak,suma:gr(poz.reduce((a,p)=>a+p.kw,0))}}
// SMS po hiszpańsku w wersji argentyńskiej (voseo)
const ES={'zimna woda':'agua fría','ciepła woda':'agua caliente','ogrzewanie':'calefacción','prąd':'electricidad','administracja':'gastos de administración','czynsz':'alquiler','zaliczka na ciepło':'anticipo de calefacción','zwrot zaliczek na ciepło':'devolución del anticipo de calefacción','ciepło, rozliczenie z administracji':'calefacción, liquidación de la administración','ryczałt z wodą':'gastos fijos con agua','inne':'otros'};
function smsEs(m,d,w){const l=w.poz.map(p=>{const n=ES[p.n.toLowerCase()]||p.n;return p.il!=null?`- ${n}: ${il(p.il)} ${p.j||(p.n==='Ogrzewanie'?'GJ':'m³')} × ${il(p.s)} zł = ${zl(p.kw)}`:`- ${n}: ${zl(p.kw)}`}),mc=new Date(d+'T12:00').toLocaleDateString('es-AR',{month:'long',year:'numeric'});
  return `Hola${/^\S+$/.test(m.najemca||'')?' '+m.najemca:''}, ¿cómo estás?\nTe paso los gastos de ${mc}, ${m.ulica} ${m.plyta}:\n${l.join('\n')}\nTotal a ${w.suma<0?'devolverte':'pagar'}: ${zl(Math.abs(w.suma))}\n¡Gracias! Saludos${S.ust.podpis?',\n'+S.ust.podpis:''}`}
function sms(m,d,w){
  if(m.jez==='es')return smsEs(m,d,w);
  const l=w.poz.map(p=>p.il!=null?`- ${p.n.toLowerCase()}: ${il(p.il)} ${p.j||(p.n==='Ogrzewanie'?'GJ':'m³')} × ${il(p.s)} zł = ${zl(p.kw)}`:`- ${p.n.toLowerCase()}: ${zl(p.kw)}`);
  return `Dzień dobry,\nopłaty za ${mies(d)}, ${m.ulica} ${m.plyta}:\n${l.join('\n')}\nRazem do ${w.suma<0?'zwrotu':'zapłaty'}: ${zl(Math.abs(w.suma))}\nPozdrawiam${S.ust.podpis?',\n'+S.ust.podpis:''}`}
const smsLink=(m,t)=>`sms:${(m.tel||'').replace(/[^\d+]/g,'').replace(/^(\d{9})$/,'+48$1')}&body=${encodeURIComponent(t)}`;
function uwagi(){
  const u=[],t=new Date(dzis());
  for(const m of mieszk()){
    if(m.umDo){const dni=Math.round((new Date(m.umDo)-t)/864e5);
      if(dni<0)u.push([m.id,'m',`${m.ulica} ${m.plyta}: umowa skończyła się ${data(m.umDo)}`]);
      else if(dni<=60)u.push([m.id,'m',`${m.ulica} ${m.plyta}: umowa kończy się ${data(m.umDo)}`])}
    const z=rozl(m.id).filter(zalegle).filter(r=>(new Date(dzis())-new Date(r.d))/864e5>14);
    if(z.length)u.push([m.id,'roz',`${m.ulica} ${m.plyta}: niezapłacone ${zl(z.reduce((a,r)=>a+r.suma,0))}`])}
  return u}
const infl=rok=>{let w=1;const t=new Date().getFullYear();for(let r=+rok+1;r<=t;r++)w*=(CPI[r]??100+(+S.ust.infl||0))/100;return w};

/* ---------- Wyciąg z konta (CSV), czytany tylko na urządzeniu ---------- */
function csv(t){
  const ile=c=>t.split('\n').slice(0,60).reduce((a,l)=>a+l.split(c).length-1,0),sep=[';','\t',','].sort((a,b)=>ile(b)-ile(a))[0];
  const w=[[]];let p='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){p+='"';i++}else q=false}else p+=c}
    else if(c==='"')q=true;else if(c===sep){w.at(-1).push(p.trim());p=''}else if(c==='\n'){w.at(-1).push(p.trim());p='';w.push([])}else if(c!=='\r')p+=c}
  w.at(-1).push(p.trim());return w}
const kwBank=s=>{s=String(s??'').replace(/[^\d,.+\-−]/g,'').replace('−','-');if(!/\d/.test(s))return null;const i=Math.max(s.lastIndexOf(','),s.lastIndexOf('.'));
  if(i>=0&&s.length-i<=3)s=s.slice(0,i).replace(/[,.]/g,'')+'.'+s.slice(i+1);else s=s.replace(/[,.]/g,'');return isNaN(s)?null:+s};
const dBank=s=>{let m=/^\D{0,2}(\d{4})[-.\/](\d{2})[-.\/](\d{2})/.exec(s||'');if(m)return`${m[1]}-${m[2]}-${m[3]}`;m=/^\D{0,2}(\d{2})[-.\/](\d{2})[-.\/](\d{4})/.exec(s||'');return m?`${m[3]}-${m[2]}-${m[1]}`:null};
function wyciag(t){
  const w=csv(t.replace(/^\ufeff/,''));let h=w.findIndex(r=>r.some(c=>/^\W*data/i.test(c))&&r.some(c=>/kwota|uznani/i.test(c)));
  if(h<0)return null;const n=w[h].map(c=>c.toLowerCase());
  const di=n.findIndex(c=>/^\W*data/.test(c)),uz=n.findIndex(c=>/uznani/.test(c)),ki=uz>=0?uz:n.findIndex(c=>/kwota/.test(c)&&!/blokad|orygin|zablok/.test(c));
  const op=n.map((c,i)=>/opis|tytu|nadawc|kontrahent|odbiorc|kontrahenta|szczeg/.test(c)&&!/rachun|konto/.test(c)?i:-1).filter(i=>i>=0),licznik={},wyn=[],ob=n.findIndex(c=>/obci[aą][zż]/.test(c)),oi=n.findIndex(c=>/^(kontrahent|nadawca|nazwa nadawcy.*|odbiorca\/zleceniodawca|nadawca \/ odbiorca)$/.test(c)),ri=n.findIndex(c=>/^(rodzaj operacji|typ transakcji|rodzaj transakcji)$/.test(c)),wi=n.findIndex(c=>/^waluta$/.test(c));
  wyn.wyd=[];for(const r of w.slice(h+1)){const d=dBank(r[di]),k=kwBank(r[ki]);if(d&&d>(wyn.do||''))wyn.do=d;if(d&&d<(wyn.od||'9'))wyn.od=d;if(d&&!(k>0)&&!(wi>=0&&r[wi]&&r[wi].toUpperCase()!=='PLN')){const x=Math.abs(kwBank(r[ob>=0?ob:ki])||0),o=op.map(i=>r[i]).filter(Boolean).join(' ').replace(/\s+/g,' ').trim();if(x)wyn.wyd.push({d,kw:x,op:o})}
    if(!d||!(k>0)||(wi>=0&&r[wi]&&r[wi].toUpperCase()!=='PLN'))continue;
    // PKO dokleja opis w kolumnach bez nagłówka, więc biorę też nadmiarowe
    const o=[...op.map(i=>r[i]),...r.slice(n.filter(Boolean).length)].filter(Boolean).join(' ').replace(/\s+/g,' ').trim();
    const kl=`${d}|${k}|${o}`;licznik[kl]=(licznik[kl]||0)+1;let a=5381;for(const c of kl+'|'+licznik[kl])a=(a*33^c.charCodeAt(0))>>>0;
    wyn.push({id:`w${d.replace(/-/g,'')}-${Math.round(k*100)}-${a.toString(36)}`,d,kw:k,op:o,...(oi>=0&&r[oi]?{od:r[oi].replace(/\s+/g,' ')}:{}),...(ri>=0?{rk:r[ri]}:{})})}
  return wyn}
const slowa=s=>new Set(String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').split(/[^a-z]+/).filter(x=>x.length>3&&!/^(przelew|wplyw|zlecenie|przychodzacy|przychodzace|krakow|tytul|tytulem|nadawca|odbiorca|rachunek|rachunku|numer|nazwa|adres|oplata|oplaty|czynsz|czynsze|mieszkanie|wynajem|najem|express|elixir|natychmiastowy|konto|referencje|wlasne|ulica|styczen|luty|marzec|kwiecien|czerwiec|lipiec|sierpien|wrzesien|pazdziernik|listopad|grudzien)$/.test(x)&&!(S.ust.pomin||[]).includes(x)));
const nast=(d,o)=>{const t=new Date(+d.slice(0,4),+d.slice(5,7)-1+o,1);return`${t.getFullYear()}-${p2(t.getMonth()+1)}`};
const platne=r=>+r.d.slice(8)>=20?nast(r.d,1):r.d.slice(0,7); // odczyt z końca miesiąca płacony jest w następnym
const doZapl=(m,mc)=>zyw(S.r).filter(r=>r.m===m.id&&r.d&&r.poz?.length&&platne(r)===mc);
const oczek=(m,mc)=>{let r=doZapl(m,mc);if(m.ryczalt&&r.length>1)r=r.sort((a,b)=>b.d.localeCompare(a.d)).slice(0,1);const o=gr(r.reduce((a,x)=>a+x.suma,0)),wCz=r.some(x=>x.poz.some(p=>p.n==='Czynsz'));return{cz:wCz?0:(m.czKonto||m.czynsz||0),o,razem:gr((wCz?0:(m.czKonto||m.czynsz||0))+o)}};
const mcW=w=>{if(w.mc)return w.mc;const t=w.d.slice(0,7);if(+w.d.slice(8)<28)return t; // przelew z ostatnich dni miesiąca jest za następny, chyba że to dokładnie opłaty za bieżący
  const m=S.m[w.m],o=m?oczek(m,t):null;return o?.o&&[o.o,o.razem].some(k=>Math.abs(w.kw-k)<1)?t:nast(w.d,1)};
// „october expenses” w tytule: opłaty z odczytu za październik, płatne w listopadzie
const MEN=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const mcTyt=x=>{const s=zwykly(x.op),e=/expe\w*\s+([a-z]{3})|\b([a-z]{3})[a-z]*\s+expe/.exec(s),i=e?MEN.indexOf(e[1]||e[2]):-1;if(i<0)return null;let r=+x.d.slice(0,4);if(i+1>+x.d.slice(5,7))r--;return nast(`${r}-${p2(i+1)}-01`,1)};
const wpl=(m,mc)=>zyw(S.w).filter(w=>w.m===m.id&&mcW(w)===mc);
const odKiedy=m=>m.czOd||(m.umOd?(+m.umOd.slice(8)>=20?nast(m.umOd,1):m.umOd.slice(0,7)):'');
const zwykly=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l'), sq=s=>zwykly(s).replace(/[^a-z0-9]/g,'');
// Kto wpłacił: dwa pierwsze słowa nazwy bez cyfr, w stałej kolejności
const skrot=s=>{let a=5381;for(const c of s)a=(a*33^c.charCodeAt(0))>>>0;return a.toString(36)};
const ktoK=x=>x.kk||(x.od?skrot(zwykly(x.od).split(/[^a-z0-9]+/).filter(a=>a.length>1&&!/\d/.test(a)&&!/^(prov|ul)$/.test(a)).slice(0,2).sort().join(' ')):'');
function adres(x){ // ulica i numer lokalu w tytule albo adresie; sama ulica nie wystarcza
  const s=sq(x.op),l=zyw(S.m).filter(m=>{const u=sq(m.ulica.split(' ').at(-1)),p=sq(m.plyta),q=sq(m.plyta.split('/').at(-1));if(u.length<5)return 0;
    for(let i=s.indexOf(u);i>=0;i=s.indexOf(u,i+1)){const r=s.slice(i+u.length,i+u.length+10);if(r.startsWith(p)||r.startsWith(p.replace(q,'m'+q))||(/[a-z]$/.test(q)&&r.startsWith(q)))return 1}return 0});
  return l.length===1?l[0].id:null}
function zgadnij(x){ // adres, potem wcześniejsze wybory, potem nazwisko najemcy; kwota sama nie wystarcza
  const a=adres(x);if(a)return a;
  const kto=ktoK(x);if(kto){const c=new Set(zyw(S.w).filter(w=>(w.m||w.pom)&&ktoK(w)===kto).map(w=>w.m||'-'));if(c.size===1)return[...c][0];if(c.size)return null}
  const s=slowa(x.od||x.op),pkt={};
  if(!kto)for(const w of zyw(S.w))if(w.m||w.pom){const c=slowa(w.op);let n=0;for(const a of s)if(c.has(a))n++;if(n>=2||(n&&n===s.size)){const k=w.m||'-';pkt[k]=Math.max(pkt[k]||0,n)}}
  let l=Object.entries(pkt).sort((a,b)=>b[1]-a[1]);if(l.length&&(!l[1]||l[0][1]>l[1][1]))return l[0][0];
  l=mieszk().filter(m=>[...slowa(m.najemca)].some(a=>!/^(ojciec|synem)$/.test(a)&&s.has(a))&&(!m.umOd||x.d>=nast(m.umOd,-1)));return l.length===1?l[0].id:null}
// Zwroty z kart, przelewy na telefon i drobne kwoty bez słów o najmie nie są w ogóle zapisywane
const obojetne=x=>/kart|gotowk|walut|blik|lokat|zwrot/.test(zwykly(x.rk))||(x.kw<500&&/telefon/.test(zwykly(x.rk)))||/kaucj/.test(zwykly(x.op))||(!!x.od&&x.kw<500&&!/czynsz|naj[em]m|najem|wynaj|mieszkan|media|admin|apartam|\bwod[aey]\b/.test(zwykly(x.op)));
// O te wpłaty aplikacja nie pyta: sprzedaż w internecie i przelewy od samego siebie. Wpłat starszych niż pół roku też nie pokazuje, bo niczego już nie zmieniają.
const nieNajem=x=>{const s=zwykly((x.od||'')+' '+x.op),ja=S.ust.pomin||[];return/\bpayu\b|\bolx|allegro|vinted/.test(s)||ja.length>1&&ja.every(a=>s.includes(a))&&!/czynsz|najem|najm|mieszkan|oplat|media|woda/.test(s)};
function dlaPozyczki(x){const l=zyw(S.l).find(l=>{const km=/km \d+\/\d+/i.exec(l.st||'')?.[0],o=zwykly(x.od||x.op);return(km&&zwykly(x.op).includes(km.toLowerCase()))||[...slowa(l.n)].some(a=>a!=='zakroczym'&&o.includes(a))||(/zakroczym/.test(o)&&/zakroczym/i.test(l.n))});return l?.id}
// Koszty niewynajmowanego mieszkania: po numerze lokalu albo po hasłach wpisanych przy mieszkaniu
const KAT=[['Fundusz remontowy',/fundusz|remontow/],['Wspólnota',/eksploat|wspolnot|administr/],['Gaz',/\bgaz|pgnig/],['Prąd',/tauron|energ|prad/],['Internet',/netus|internet|orange|upc|vectra/],['Podatek od nieruchomości',/podatek|nieruchomosc|prezydent/],['Ubezpieczenie',/polis|ubezp|hestia|pzu|warta/],['Remont i wyposażenie',/remont|napraw/],['Inne',/./]];
const kategoria=o=>KAT.find(k=>k[1].test(zwykly(o)))?.[0]||'Inne';
function koszty(l){let n=0;const kl=x=>`${x.m}|${x.d}|${x.kw}|${x.n}`,ile={};for(const c of Object.values(S.c)){const k=c.kl||(c.del?'':kl(c));if(k)ile[k]=(ile[k]||0)+1}
  for(const x of l||[]){if(/kaucj/.test(zwykly(x.op)))continue;const s=zwykly(x.op),m=wlasne().find(m=>x.d>=(m.wlOd||'')&&((m.plyta.includes('/')&&new RegExp('(^|[^0-9/])'+m.plyta.replace('/','\\/')+'(?![0-9])','i').test(x.op))||(m.slk||'').split(',').map(a=>zwykly(a).trim()).some(a=>a.length>3&&s.includes(a))));if(!m)continue;
    const c={id:'c'+nid()+n,m:m.id,d:x.d,kw:x.kw,n:kategoria(x.op),op:x.op.slice(0,90)},k=kl(c);if(ile[k]>0){ile[k]--;continue}c.kl=k;wpisz('c',c);n++}
  return n}
const STALE=['Wspólnota','Fundusz remontowy','Podatek od nieruchomości','Ubezpieczenie'];
function sumaK(m){const l=zyw(S.c).filter(c=>c.m===m.id).sort((a,b)=>b.d.localeCompare(a.d)),od=(m.wlOd||l.at(-1)?.d||dzis()).slice(0,7),ko=[S.ust.wycDo||'',l[0]?.d||'',od].sort().at(-1).slice(0,7),mc=(+ko.slice(0,4)-+od.slice(0,4))*12+ +ko.slice(5)-+od.slice(5)+1,su=q=>gr(l.filter(q).reduce((a,c)=>a+c.kw,0)),kat={};
  for(const c of l)(kat[c.n]??=[]).push(c);return{l,od,ko,mc,raz:su(()=>1),st:su(c=>STALE.includes(c.n)),kat:Object.entries(kat).map(([n,a])=>({n,su:gr(a.reduce((x,c)=>x+c.kw,0)),ost:a[0].d})).sort((a,b)=>b.su-a.su)}}
function przyjmij(l){let nowe=0,pozy=0,pom=0,znane=0;const wazni=new Set(l.filter(x=>!obojetne(x)).map(ktoK).filter(Boolean)),bezk=x=>obojetne(x)&&!(wazni.has(ktoK(x))&&!obojetne({...x,op:'najem'}))||/kaucj/.test(zwykly(x.op));
  if(l.do&&(!S.ust.wycDo||l.do>S.ust.wycDo||l.od<S.ust.wycOd)){S.ust={...S.ust,wycDo:l.do>(S.ust.wycDo||'')?l.do:S.ust.wycDo,wycOd:l.od<(S.ust.wycOd||'9')?l.od:S.ust.wycOd,u:Date.now()};zapisz()}
  // ten sam przelew w dwóch wyciągach o różnym układzie: porównuję datę, kwotę i wpłacającego
  const kd=x=>ktoK(x)?`${x.d}|${x.kw}|${ktoK(x)}`:'',ile={};for(const w of Object.values(S.w))if(!w.del&&kd(w))ile[kd(w)]=(ile[kd(w)]||0)+1;for(const x of l)if(S.w[x.id]&&!S.w[x.id].del&&kd(x))ile[kd(x)]--;
  for(const x of l){if(S.w[x.id]){znane++;continue}if(kd(x)&&ile[kd(x)]>0){ile[kd(x)]--;znane++;continue}
    const p=dlaPozyczki(x);if(p){if(zyw(S.h).some(h=>h.l===p&&h.t==='wplyw'&&Math.abs(h.kw-x.kw)<.01&&Math.abs(dni(h.d,x.d))<=3))znane++;else{wpisz('h',{id:x.id,l:p,t:'wplyw',kw:x.kw,d:x.d,op:x.op.slice(0,90)});pozy++}continue}
    const g=zgadnij(x);if(/kaucj/.test(zwykly(x.op))||(!g&&bezk(x))){pom++;continue}
    const{rk,...y}=x,mt=g&&g!=='-'?mcTyt(x):null;wpisz('w',{...y,...(mt?{mc:mt}:{}),m:g&&g!=='-'?g:null,...(g==='-'?{pom:1}:{})});nowe++}
  for(const x of zyw(S.w))if(!x.m&&!x.pom){const g=zgadnij(x);if(g)wpisz('w',{...x,...(g==='-'?{pom:1}:{m:g})})}
  const kos=koszty(l.wyd);oznacz();return{nowe,pozy,pom,znane,kos}}
const ostDz=mc=>`${mc}-${p2(new Date(+mc.slice(0,4),+mc.slice(5,7),0).getDate())}`;
// Rozliczanie narastające: wszystkie wpłaty od wybranego miesiąca pokrywają najpierw opłaty, potem czynsz od najstarszego
// Stała różnica w opłatach, której nie pokazuję jako braku, bo użytkownik potrąci ją przy rozliczeniu wody (do zmiany najemcy)
const tol=(m,mc)=>(m.potr&&(!m.potr.do||mc<=m.potr.do)?m.potr.kw:0)+1;
function potracenia(m){if(!m.potr?.kw||m.potr.do||!S.ust.wycDo)return null;const p=podzial();let n=0,su=0;
  for(let mc=m.potr.od;mc<=nast(S.ust.wycDo,1);mc=nast(mc+'-01',1)){const O=oczek(m,mc).o,k=gr(O-wpl(m,mc).reduce((a,w)=>a+w.kw-(p[w.id]?.cz??0),0));if(O&&k>=1&&k<=m.potr.kw+.5){n++;su+=k}}
  return n?{n,su:gr(su)}:null}
function narast(m){if(!m.narOd||!S.ust.wycDo)return null;const k=S.ust.wycDo.slice(0,7),l=[];let pula=0;
  for(let mc=m.narOd;mc<=k;mc=nast(mc+'-01',1)){const o=oczek(m,mc);l.push({mc,O:o.o,C:o.cz});pula+=wpl(m,mc).reduce((a,w)=>a+w.kw,0)}
  for(const x of l){x.oW=gr(Math.min(pula,x.O));pula=gr(pula-x.oW)}for(const x of l){x.cW=gr(Math.min(pula,x.C));pula=gr(pula-x.cW);x.brak=gr(x.O-x.oW+x.C-x.cW)}
  return Object.fromEntries(l.map(x=>[x.mc,x]))}
const czBrak=m=>Object.values(narast(m)||{}).filter(x=>x.C-x.cW>=1&&S.ust.wycDo>=ostDz(x.mc)).map(x=>`<span class="st nie">Czynsz za ${mies(x.mc+'-01')}: brakuje ${zl(gr(x.C-x.cW))}</span>`).join('');
// Część czynszu na inne konto (np. żony), odhaczana ręcznie
const druga=m=>m.czKonto&&m.czynsz>m.czKonto?gr(m.czynsz-m.czKonto):0;
const dr=(m,mc)=>{const x=S.z[m.id+'-'+mc];return x&&!x.del?x:null};
const drPole=(m,mc,t)=>`<label class="wybor"><input type="checkbox" data-dr="${esc(m.id)}" data-mc="${mc}" ${dr(m,mc)?'checked':''}><span>${t}${dr(m,mc)?`, odhaczone ${data(dr(m,mc).d)}`:''}</span></label>`;
// Które wpłaty z miesiąca to opłaty, a które czynsz: po tytule i kwocie, reszta najpierw pokrywa czynsz
function oplaty(m,mc){const o=oczek(m,mc),O=o.o,l=wpl(m,mc).sort((a,b)=>a.d.localeCompare(b.d));if(!O||mc<odKiedy(m)||!S.ust.wycDo)return null;
  const C=o.cz,x={O,kw:0,d:null,st:''},do_=(w,k)=>{if(k>.005){x.kw=gr(x.kw+k);if(!x.d||w.d>x.d)x.d=w.d}},re=[];let cz=0;
  for(const w of l){const t=zwykly(w.op.slice(w.od&&w.op.startsWith(w.od)?w.od.length:0)),czesc=C&&[1,2,3,4].some(n=>Math.abs(w.kw-C/n)<=1.5);
    if(C&&w.kw>=C+O-1)do_(w,gr(w.kw-C)),cz=C;else if(czesc)cz+=w.kw;else if(w.kw>O+150&&/czynsz|najm/.test(t)&&cz)cz+=w.kw;else if(/admin|admn|media|water|expe|\bwod/.test(t)||Math.abs(w.kw-O)<1)do_(w,w.kw);else re.push(w)}
  for(const w of re){const b=Math.max(0,gr(C-cz)),k=Math.min(b<2?0:b,w.kw);cz+=k;do_(w,gr(w.kw-k))}
  const kon=ostDz(mc);const trwa=S.ust.wycDo<kon;x.st=x.kw>O-tol(m,mc)-.01?'tak':x.kw?(trwa?'narazie':'czesc'):S.ust.wycDo<mc+'-01'?'brak':S.ust.wycDo<kon?'czeka':'nie';
  x.t={narazie:`Na razie wpłacone ${zl(x.kw)} z ${zl(O)}, ${data(x.d)}`,tak:`Opłaty wpłacone ${data(x.d)}`+(m.potr&&x.kw<O-1?`, ${zl(m.potr?.kw||0,0)} do potrącenia z wody`:''),czesc:`Opłaty wpłacone częściowo ${data(x.d)}: ${zl(x.kw)} z ${zl(O)}`,brak:'Jeszcze nie ma wyciągu za ten okres',czeka:`Opłat jeszcze nie ma, wyciąg do ${data(S.ust.wycDo)}`,nie:'Opłaty nie wpłynęły na konto'}[x.st];
  if(x.st==='tak'&&x.kw>=O+1)x.t+=`, ${zl(x.kw)}, o ${zl(gr(x.kw-O))} więcej`;
  const nn=narast(m)?.[mc];if(nn&&nn.oW>=O-1&&x.st!=='tak'){x.st='tak';x.t='Opłaty uregulowane, zaliczone z innej wpłaty'}else if(nn&&x.st==='tak')x.t=`Opłaty wpłacone ${data(x.d)}`;
  const rr=doZapl(m,mc);if(x.st!=='tak'&&rr.length&&rr.every(r=>r.zapl&&!r.auto)){x.st='tak';x.t='Opłaty oznaczone jako zapłacone '+data(rr[0].zapl)}
  return x}
// Do podatku: ile z przelewu to czynsz. Liczy się data wpływu, nie miesiąc, za który jest wpłata.
const PODOD='2026-01'; // wcześniej były inne czynsze, więc podziału nie zgaduję
function podzial(){const out={};
  for(const m of zyw(S.m)){const C=m.czKonto||m.czynsz||0,l=zyw(S.w).filter(w=>w.m===m.id&&w.d>=PODOD).sort((a,b)=>a.d.localeCompare(b.d)||a.kw-b.kw);
    for(const w of l){const mc=mcW(w),O=oczek(m,mc).o,t=zwykly(w.op.slice(w.od&&w.op.startsWith(w.od)?w.od.length:0)),opl=/admin|admn|media|water|expe|\bwod/.test(t),caly=C&&[1,2,3,4].some(n=>Math.abs(w.kw-C/n)<=1.5);let cz,niep=0;
      if(w.cz!=null)cz=w.cz;
      else if(caly)cz=w.kw;else if(opl||O&&[1,2,3,4].some(n=>Math.abs(w.kw-O/n)<=Math.max(1,O/n*.1)))cz=0;
      else if(C&&w.kw>C){cz=C;niep=w.kw-C>O+50?1:0}
      else{cz=w.kw;niep=/czynsz|najm|najem|mieszkan|wynaj/.test(t)?0:1}
      if(w.spr)niep=1;
      out[w.id]={cz:gr(cz),niep}}}
  return out}
const wPod=(p,mc)=>{const l=zyw(S.w).filter(w=>w.m&&w.d.slice(0,7)===mc).sort((a,b)=>a.d.localeCompare(b.d)),s=q=>gr(l.reduce((a,w)=>a+q(w),0));return{l,raz:s(w=>w.kw),cz:s(w=>p[w.id]?.cz??0)}};
function podatek(mc){const rok=mc.slice(0,4),teraz=dzis().slice(0,7);if(mc>teraz)return'';
  if(mc<PODOD)return `<section class="pole pod"><h3>Wpłynęło w tym miesiącu: ${zl(wPod({},mc).raz)}</h3><p class="cichy">Czynsz oddzielam od opłat od stycznia 2026.</p></section>`;
  const p=podzial(),x=wPod(p,mc),niep=x.l.filter(w=>p[w.id].niep).length,kon=S.ust.wycDo&&S.ust.wycDo<ostDz(mc),zo=mieszk().filter(m=>druga(m)&&mc>=odKiedy(m)),lata=[];for(let k=[rok+'-01',PODOD].sort().at(-1);k<=rok+'-12'&&k<=teraz;k=nast(k+'-01',1))lata.push([k,wPod(p,k)]);const sr=q=>gr(lata.reduce((a,[,y])=>a+q(y),0));
  return `<section class="pole pod"><h3>Do urzędu skarbowego</h3><span class="cichy">Sam czynsz, który wpłynął: ${mies(mc)}</span><p class="ogrom" id="podCz">${zl(x.cz)}</p><div class="rz"><button data-a="kopiuj" data-z="podCz">Kopiuj kwotę</button></div>
   <div class="wyn"><span>Wszystko od najemców<br><span class="cichy">czynsz i opłaty razem</span></span><b>${zl(x.raz)}</b></div><div class="wyn"><span>W tym opłaty administracyjne<br><span class="cichy">bez podatku, jeśli w umowie płaci je najemca</span></span><b>${zl(gr(x.raz-x.cz))}</b></div>
   ${zo.map(m=>`<div class="wyn"><span>Czynsz na konto ${esc(m.druga||'drugiej osoby')}<br><span class="cichy">${esc(m.ulica)}, ${dr(m,mc)?'odhaczony':'nieodhaczony'}, nie ma go w kwotach wyżej</span></span><b>${zl(druga(m))}</b></div>`).join('')}
   ${kon?`<p class="st nie" style="white-space:normal">Wyciąg jest tylko do ${data(S.ust.wycDo)}, więc kwota może wzrosnąć.</p>`:''}<p class="cichy">Według daty wpływu na konto. Kaucje nie są wliczone.</p></section>
  <details style="margin-top:16px" id="dPod" ${W.dPod||W.cze?'open':''}><summary>${niep?`Z czego to się składa (do sprawdzenia: ${niep})`:'Z czego to się składa'}</summary><ul class="lista" style="margin-top:0">${x.l.map(w=>{const y=p[w.id],o=gr(w.kw-y.cz);return `<li style="padding:10px 0"><div class="wpl"><span><b>${zl(w.kw)}</b>, ${esc(S.m[w.m].ulica)} ${esc(S.m[w.m].plyta)}<br><span class="cichy">${data(w.d)}: ${!o?'czynsz':!y.cz?'opłaty':`czynsz ${zl(y.cz)}, opłaty ${zl(o)}`}</span>${y.niep?'<br><span class="st nie">Sprawdź, czy to czynsz</span>':''}</span>${W.cze===w.id?'':`<button class="link" data-a="cze" data-id="${esc(w.id)}">Zmień</button>`}</div>${W.cze===w.id?`<form id="fpc" class="stos" data-id="${esc(w.id)}">${pole('pc-cz','Ile z tego to czynsz, zł',String(y.cz).replace('.',','),'text',kwota)}<button class="gl">Zapisz</button></form>`:''}</li>`}).join('')||'<li style="padding:10px 0">W tym miesiącu nic nie wpłynęło.</li>'}</ul></details>
  <details style="margin-top:12px" id="dRok" ${W.dRok?'open':''}><summary>Cały rok ${rok}</summary><table class="rok"><thead><tr><th>Miesiąc</th><th>Razem</th><th>Czynsz</th></tr></thead><tbody>${lata.map(([k,y])=>`<tr><td>${mies(k+'-01').replace(' '+rok,'')}</td><td class="k">${zl(y.raz)}</td><td class="k"><b>${zl(y.cz)}</b></td></tr>`).join('')}<tr><td><b>Razem</b></td><td class="k">${zl(sr(y=>y.raz))}</td><td class="k"><b>${zl(sr(y=>y.cz))}</b></td></tr></tbody></table></details>`}
// Ile powinno wpłynąć na to konto za dany miesiąc; drobne potrącenie z wody nie jest oczekiwane
const potrM=(m,mc)=>m.potr&&mc>=m.potr.od&&(!m.potr.do||mc<=m.potr.do)?m.potr.kw:0;
const przed=(m,mc)=>{const t=dzis();return mc>t.slice(0,7)||mc===t.slice(0,7)&&+t.slice(8)<=(+m.termin||10)};
function powinno(mc){const L=mieszk().filter(m=>m.czynsz);if(!L.length||mc<PODOD||L.some(m=>mc<odKiedy(m)))return'';
  const teraz=dzis().slice(0,7);let cz=0,op=0,zo=0,zal=[],bez=[],dru=[];
  for(const m of L){const o=oczek(m,mc),pt=o.o?potrM(m,mc):0,raz=gr(o.razem-pt),nn=narast(m),wp=wpl(m,mc).reduce((a,w)=>a+w.kw,0),b=nn?.[mc]?nn[mc].brak:gr(raz-wp);
    cz+=o.cz;op+=o.o-pt;if(b>=1)zo+=b;if(!o.o)bez.push(m);if(druga(m))dru.push(m);
    if(mc===teraz&&nn)for(const x of Object.values(nn))if(x.mc<mc&&x.brak>=1)zal.push([m,x])}
  const su=gr(cz+op),nz=m=>`${esc(m.ulica)} ${esc(m.plyta)}`;zo=gr(zo);
  const w=(a,b,c)=>`<div class="wyn"><span>${a}${b?`<br><span class="cichy">${b}</span>`:''}</span><b>${zl(c)}</b></div>`;
  return `<section class="pole pod"><h3>${mc<teraz?'Powinno było wpłynąć':'Powinno wpłynąć'}: ${mies(mc)}</h3><span class="cichy">Czynsz i opłaty od wszystkich najemców</span><p class="ogrom">${zl(su)}</p>
   ${w('Czynsz','',gr(cz))}${w('Opłaty administracyjne',bez.length?`bez: ${bez.map(nz).join(', ')}, brak odczytu`:'',gr(op))}${w('Już wpłacone',S.ust.wycDo?`razem z przelewami z ostatnich dni poprzedniego miesiąca; wyciąg do ${data(S.ust.wycDo)}`:'',gr(su-zo))}${w(mc<teraz?'Zabrakło':'Zostało do wpłaty','',zo)}${zal.map(([m,x])=>w('Zaległe, ponad tę kwotę',`${nz(m)}, ${mies(x.mc+'-01')}`,x.brak)).join('')}
   ${dru.length?`<p class="cichy">Bez ${dru.map(m=>`${zl(druga(m),0)} na konto ${esc(m.druga||'drugiej osoby')}`).join(', ')}.</p>`:''}</section>`}
const oplR=(m,r)=>r?.d&&r.poz?.length&&r.suma?oplaty(m,platne(r)):null;
const oplH=o=>o?`<span class="st ${o.st==='nie'||o.st==='czesc'?'nie':o.st==='tak'?'tak':'cichy'}">${esc(o.t)}</span>`:'';
function oznacz(){for(const m of mieszk())for(const r of zyw(S.r).filter(r=>r.m===m.id&&zalegle(r))){const mc=platne(r),w=wpl(m,mc),o=oczek(m,mc);
  if(w.length&&w.reduce((a,x)=>a+x.kw,0)>o.razem-tol(m,mc)-.01){const n=kopia(r);n.zapl=w.map(x=>x.d).sort().at(-1);n.auto=1;wpisz('r',n)}}}

/* ---------- Ekrany ---------- */
const plyta=(m,c='')=>`<span class="plyta ${c}">${esc(m.plyta)}</span>`;
const pole=(id,n,v,t='text',x='')=>`<label><span>${n}</span><input id="${id}" type="${t}" value="${esc(v)}" ${x}></label>`;
const kwota='inputmode="decimal" autocomplete="off"';
const STRZ='<span class="strz" aria-hidden="true">›</span>';
const IK={foto:'<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.6"/></svg>'};
const E={};
E.roz=()=>{
  if(!mieszk().length)return start();
  if(W.id&&S.m[W.id])return W.nowe?formularz(S.m[W.id]):rozliczenie(S.m[W.id]);
  const u=uwagi();
  return `<button class="tylkoTel link" data-a="ekran" data-e="ust">Ustawienia</button><h1>Rozliczenia</h1>${u.length?`<ul class="uwagi">${u.map(([i,e,t])=>`<li><button data-a="idz" data-e="${e}" data-id="${esc(i)}">${esc(t)} ›</button></li>`).join('')}</ul>`:''}
  ${S.ust.wycDo?`<p class="cichy" style="margin-top:14px">Wpłaty według wyciągu do ${data(S.ust.wycDo)}.</p>`:''}
  <ul class="lista">${mieszk().map(m=>{const r=rozl(m.id)[0],ro=rozl(m.id).find(r=>{const o=oplR(m,r);return o&&o.st!=='brak'}),oo=ro&&oplR(m,ro);return `<li><button class="wiersz" data-a="otworz" data-id="${esc(m.id)}">${plyta(m)}<span class="o"><strong>${esc(m.ulica)}</strong><span class="cichy">${esc(m.najemca||m.opis)}</span></span>
   <span class="p">${r?`<span class="duza">${zl(r.suma)}</span><span class="cichy st ${zalegle(r)?'nie':''}">${mies(r.d)}${r.nowe?(r.zapl?', zapłacone':', czeka na wpłatę'):''}</span>`:'<span class="cichy">brak rozliczeń</span>'}</span>${STRZ}${bezOdcz(m,r)?`<span class="opl"><span class="st nie">Błąd: brak aktualnego odczytu wody. Licznik ${il(stanW(m,r))} m³, tyle samo co ${data(bezOdcz(m,r).d)}.</span></span>`:''}${oo?`<span class="opl"><span class="cichy">Odczyt ${data(ro.d)}, ${zl(ro.suma)}</span>${oplH(oo)}${czBrak(m)}${druga(m)?`<span class="cichy">Konto ${esc(m.druga||'drugiej osoby')}, ${mies(dzis())}: ${dr(m,dzis().slice(0,7))?'wpłynęło':'nieodhaczone'}</span>`:''}</span>`:''}</button></li>`}).join('')}</ul>
  ${PODGLAD?'<p class="demo">To podgląd. Wpisy zostają tylko w tej przeglądarce, bez Dropboxa. Telefony, e-maile i nazwiska najemców są usunięte.</p>':''}`};
const start=()=>`<h1>Zacznij od danych</h1><p style="margin:14px 0 22px">Wczytaj plik „najem-dane.json” przygotowany z Twoich arkuszy albo połącz Dropboxa, jeśli dane już tam są.</p><div class="rz"><button class="gl" data-a="import">Wczytaj plik</button><button data-a="ekran" data-e="ust">Połącz Dropboxa</button></div>`;
const tabPoz=(poz,suma)=>`<table><tbody>${poz.map(p=>`<tr><td>${esc(p.n)}${p.il!=null?`<br><span class="cichy">${il(p.il)} ${esc(p.j||(p.n==='Ogrzewanie'?'GJ':'m³'))} × ${il(p.s)} zł</span>`:''}</td><td class="k">${zl(p.kw)}</td></tr>`).join('')}<tr class="suma"><td>Razem</td><td class="k">${zl(suma)}</td></tr></tbody></table>`;
const glowa=(m,t)=>`<button class="link" data-a="wroc">‹ ${t}</button><div class="glowa">${plyta(m)}<div><h1>${esc(m.ulica)}</h1><span class="cichy">${esc([m.najemca,m.opis].filter(Boolean).join(', '))}</span></div></div>`;
function rozliczenie(m){
  const h=rozl(m.id),r=h.find(x=>x.id===W.r)||h[0],bo=bezOdcz(m,r),ry=m.ryczalt&&ryczaltStan(m),pt=potracenia(m);
  const zs=m.stale.find(s=>s.zal),za=zs&&zalicz(m);
  const t=r&&(r.sms||sms(m,r.d,r));
  return glowa(m,'Rozliczenia')+(bo?`<div class="blad" role="alert"><h2>Błąd: brak aktualnego odczytu wody</h2><p>Licznik pokazuje ${il(stanW(m,r))} m³, tyle samo co ${data(bo.d)}. ${r===h[0]?'Kwota jest bez zużytej wody.':'Zużycie weszło do następnego rozliczenia.'}</p>${r===h[0]?`<button class="gl" data-a="popraw" data-id="${esc(r.id)}">Wpisz aktualny odczyt</button>`:''}</div>`:'')+(r?`<div class="dwa"><section><span class="cichy">${r.d?`${mies(r.d)}, odczyt ${data(r.d)}`:'protokół'}</span><p class="ogrom" style="margin:4px 0 14px">${zl(r.suma)}</p>${r.poz.length?tabPoz(r.poz,r.suma):''}
   ${Object.keys(r.stan||{}).length?`<p class="cichy" style="margin-top:12px">Stan liczników: ${Object.entries(r.stan).map(([k,v])=>`${esc((m.med.find(x=>x.k===k)||{n:k}).n.toLowerCase())} ${il(v)}`).join(', ')}</p>`:''}
   ${r.uw?`<p class="cichy" style="margin-top:6px">${esc(r.uw)}</p>`:''}
   ${(r.foto||[]).map(f=>`<button class="link" data-a="plik" data-p="${esc(f)}">Pokaż zdjęcie licznika</button>`).join('')}</section>
  <section class="stos"><button class="gl" data-a="nowe">Nowe rozliczenie</button>
   ${r.nowe?`<label class="wybor"><input type="checkbox" id="zapl" data-a="zapl" data-id="${esc(r.id)}" ${r.zapl?'checked':''}><span>Zapłacone${r.zapl?' '+data(r.zapl):''}</span></label>`:''}
   ${m.arch?'':`<label><span>Treść SMS-a</span><textarea id="smsGot" rows="8" readonly>${esc(t)}</textarea></label><div class="rz">${PODGLAD?'<button class="gl" disabled>Wyślij SMS</button>':`<a class="gl" id="smsA" href="${esc(smsLink(m,t))}">Wyślij SMS</a>`}<button data-a="kopiuj" data-z="smsGot">Kopiuj</button></div>${PODGLAD?'<p class="cichy">SMS wyślesz z wersji zainstalowanej. Podgląd nie ma numerów telefonów.</p>':''}`}
   ${r.nowe?`<div class="rz"><button class="link" data-a="popraw" data-id="${esc(r.id)}">Popraw</button><button class="link zle" data-a="usunR" data-id="${esc(r.id)}">${W.pot===r.id?'Na pewno usunąć?':'Usuń'}</button></div>`:''}
  </section></div>`:`<button class="gl" data-a="nowe">Nowe rozliczenie</button>`)
  +(ry?`<section class="blok pole"><h2>${ry.m3>0?'Nadpłacona':'Niedopłacona'} woda: ${il(Math.abs(ry.m3))} m³</h2><p style="margin-top:6px">Rozliczone ${il(ry.rozl)} m³, na liczniku ${il(ry.fakt)} m³ (${data(ry.d)}). Po dzisiejszej stawce to ok. ${zl(Math.abs(ry.m3)*S.ust.zw,0)}.</p>${pt?`<div class="wyn" style="margin-top:10px"><span>Do potrącenia z wody<br><span class="cichy">niedopłacone opłaty, ${pt.n} × ${zl(m.potr.kw,0)}</span></span><b>${zl(pt.su,0)}</b></div><div class="wyn"><span>${ry.m3*S.ust.zw>=pt.su?'Zostaje do zwrotu najemcy':'Do dopłaty przez najemcę'}</span><b>ok. ${zl(Math.abs(ry.m3*S.ust.zw-pt.su),0)}</b></div>`:''}${m.potr&&!m.potr.do?`<p class="cichy" style="margin-top:8px">Brak ${zl(m.potr.kw,0)} w miesięcznych opłatach nie jest pokazywany jako zaległość, do zmiany najemcy.</p>`:''}</section>`:'')
  +(zs?`<section class="blok pole"><h2>Zaliczka na ciepło</h2><div class="wyn"><span>Zebrane od najemcy</span><b>${zl(za.ze,0)}</b></div>${za.ro?`<div class="wyn"><span>Odliczone w rozliczeniach</span><b>${zl(za.ro)}</b></div>`:''}<div class="wyn"><span>Do rozliczenia z najemcą${za.zo>0&&rokC(m)?`<br><span class="cichy">czeka na rozliczenie od administracji za pierwsze półrocze ${rokC(m)}</span>`:''}</span><b>${zl(za.zo)}</b></div>${za.st?`<div class="wyn"><span>Poprzedni najemca, nierozliczone</span><b>${zl(za.st)}</b></div>`:''}
   <p class="cichy" style="margin-top:8px">${zs.od&&zs.do?`${zl(zs.kw,0)} miesięcznie, od: ${mies(zs.od+'-01')}, do: ${mies(zs.do+'-01')}. `:''}Po zmianie najemcy doliczanie ruszy od nowa: przez pół roku, od maja.</p>${za.zo>0&&rokC(m)?`<div class="rz" style="margin-top:12px"><button data-a="rozC" ${czekaC(m)?'disabled':''}>Wpisz rozliczenie od administracji</button></div>${czekaC(m)?`<p class="cichy">Aktywne od 30.06.${rokC(m)}.</p>`:''}`:''}</section>`:'')
  +(czBrak(m)?`<section class="blok pole"><h2>Zaległość</h2><p class="opl" style="margin-top:6px;padding:0">${czBrak(m)}</p><p class="cichy">Wpłaty od: ${mies(m.narOd+'-01')} pokrywają najpierw opłaty, potem czynsz od najstarszego miesiąca.</p></section>`:'')
  +(druga(m)?`<section class="blok"><h2>Czynsz na konto ${esc(m.druga||'drugiej osoby')}: ${zl(druga(m),0)}</h2><p class="cichy">Odhacz miesiąc, gdy pieniądze wpłyną.</p>${[0,1,2,3,4,5].map(i=>nast(dzis(),-i)).map(mc=>drPole(m,mc,mies(mc+'-01'))).join('')}</section>`:'')
  +`<section class="blok"><h2>Historia</h2><table><tbody>${(W.cala?h:h.slice(0,12)).map(x=>`<tr><td>${x===r?`<b>${x.d?data(x.d):"protokół"}</b><br><span class="cichy">oglądasz to rozliczenie</span>`:`<button class="link" data-a="pokaz" data-id="${esc(x.id)}">${x.d?data(x.d):'protokół'}</button>`}${bezOdcz(m,x)?`<br><span class="st ${x===h[0]?'nie':'cichy'}">Brak aktualnego odczytu wody</span>`:''}${x.uw?`<br><span class="cichy">${esc(x.uw)}</span>`:''}${oplR(m,x)&&oplR(m,x).st!=='brak'?'<br>'+oplH(oplR(m,x)):''}</td><td class="k">${x.suma==null?'':zl(x.suma)}${zalegle(x)&&!oplR(m,x)?'<br><span class="st nie">czeka</span>':''}</td></tr>`).join('')}</tbody></table>${!W.cala&&h.length>12?`<button class="link" data-a="cala">Pokaż wszystkie (${h.length})</button>`:''}</section>`}
function formularz(m){
  const f=szkic[m.id]??={d:dzis(),odcz:{}};
  const pola=m.ryczalt?`<label><span>Stan na liczniku, zimna woda</span><div class="licz"><input id="fakt" ${kwota} value="${esc(f.fakt)}" placeholder="opcjonalnie">${foto('zw')}</div></label><p class="cichy">Najemca płaci stałą kwotę z ${m.ryczalt} m³ wody. Stan z licznika służy tylko do pokazania nadpłaty.</p>`
   :m.med.map(x=>`<div><label for="o-${x.k}"><span>${x.n}, poprzednio ${il(ostStan(m,x.k,f.id))} ${x.j}</span></label><div class="licz"><input id="o-${x.k}" data-k="${x.k}" ${kwota} value="${esc(f.odcz[x.k])}" placeholder="${il(ostStan(m,x.k,f.id))}">${foto(x.k)}</div><div id="z-${x.k}"></div>${f.nowyLicz?.[x.k]?pole('s-'+x.k,'Stan początkowy nowego licznika',f.start?.[x.k]??'0','text',kwota):''}</div>`).join('');
  return glowa(m,'Wróć')+`<div class="dwa"><section class="stos">${pole('fd','Data odczytu',f.d,'date')}${pola}<p class="st nie" style="white-space:normal" id="bezZm" role="alert"></p>
   ${f.cie?`<div class="pole stos"><h2>Rozliczenie ciepła</h2>${pole('fck','„Do zapłaty dla lokalu” z rozliczenia administracji, zł',f.cieK,'text','autocomplete="off" required')}<p class="cichy">Nadpłatę wpisz z minusem. Zebrane zaliczki, ${zl(zalicz(m,f.id).zo,0)}, aplikacja odda w tym rozliczeniu.</p><button class="link" data-a="bezC">Rozlicz bez ciepła</button></div>`:''}
   <details ${f.extra||f.czynsz||Object.values({...f.bez,...f.nowyLicz}).some(Boolean)?'open':''}><summary>Zmień składniki lub licznik</summary><div class="stos">
   ${stal(m,f.d).map((s,i)=>`<label class="wybor"><input type="checkbox" id="b-${i}" data-b="${esc(s.n)}" ${f.bez?.[s.n]?'':'checked'}><span>${esc(s.n)}, ${zl(s.kw)}</span></label>`).join('')}
   ${m.ryczalt?'':m.med.map(x=>`<label class="wybor"><input type="checkbox" id="n-${x.k}" data-nl="${x.k}" ${f.nowyLicz?.[x.k]?'checked':''}><span>Wymieniony licznik: ${x.n.toLowerCase()}</span></label>`).join('')}
   ${m.czynsz?`<label class="wybor"><input type="checkbox" id="fcz" ${f.czynsz?'checked':''}><span>Dolicz czynsz, ${zl(m.czynsz,0)}</span></label>`:''}
   <div class="siatka">${pole('fen','Inna pozycja',f.extraN)}${pole('fe','Kwota (może być z minusem)',f.extra,'text','autocomplete="off"')}</div></div></details></section>
  <section class="stos"><div><span class="cichy">Do zapłaty</span><p class="ogrom" id="suma"></p></div><div id="tab"></div><label><span>Treść SMS-a, możesz ją zmienić</span><textarea id="tsms" rows="13"></textarea></label>
   <div class="rz"><button class="gl" data-a="zapiszR">Zapisz rozliczenie</button></div><p class="cichy" id="brak" role="status"></p></section></div>`}
const foto=k=>`<label class="foto" title="Zdjęcie licznika">${IK.foto}<input type="file" id="ft-${k}" data-f="${k}" accept="image/*" aria-label="Zdjęcie licznika"></label>`;
let zdjecia={};
function przelicz(){
  const m=S.m[W.id],f=szkic[W.id];if(!W.nowe||!f)return;const w=policz(m,f);
  $('#suma').textContent=w.brak.length?'–':zl(w.suma);$('#tab').innerHTML=tabPoz(w.poz,w.suma);
  wylacz($('[data-a=zapiszR]'),w.brak.length||!f.d,0);$('#brak').textContent=!f.d?'Podaj datę odczytu.':w.brak.length?'Uzupełnij: '+w.brak.join(', ')+'.':m.ryczalt?'':m.med.filter(x=>x.j==='m³'&&licz(f.odcz[x.k])%1).map(x=>`${x.n}: zaokrąglone do ${w.stan[x.k]} m³.`).join(' ');
  const wp0=licz(m.ryczalt?f.fakt:f.odcz.zw),wp=wp0==null?null:Math.round(wp0),pw=rozl(m.id).find(x=>x.id!==f.id&&x.d<=f.d&&stanW(m,x)!=null);$('#bezZm').textContent=wp!=null&&pw&&!f.nowyLicz?.zw&&stanW(m,pw)===wp?`Stan wody jest taki sam jak ${data(pw.d)}. To znaczy, że brakuje aktualnego odczytu. Jeśli zapiszesz, rozliczenie będzie oznaczone jako błąd.`:'';
  if(f.sms==null)$('#tsms').value=w.brak.length?'':sms(m,f.d,w);else if(!pisze()||document.activeElement.id!=='tsms')$('#tsms').value=f.sms}
E.wp=()=>{
  if(!mieszk().length)return start();
  const mcs=zyw(S.w).filter(w=>w.m).map(mcW).sort(),mcMin=mcs[0]||dzis().slice(0,7),mcMax=[mcs.at(-1)||'',dzis().slice(0,7)].sort().at(-1),teraz=dzis().slice(0,7),mc=W.mc||[mcs.at(-1)||teraz,teraz].sort()[0],nie=zyw(S.w).filter(w=>!w.m&&!w.pom&&!nieNajem(w)).sort((a,b)=>b.d.localeCompare(a.d)),jest=zyw(S.w).length;
  const opcje=w=>`<option value="">Czyja to wpłata?</option>${[...mieszk(),...mieszk(1)].map(m=>`<option value="${esc(m.id)}">${esc(m.ulica+' '+m.plyta)}${m.arch?' (archiwum)':''}</option>`).join('')}<option value="-">To nie najem</option>`;
  const gr1={};for(const w of nie)(gr1[ktoK(w)||w.id]??=[]).push(w);const osoby=Object.values(gr1),kon=zyw(S.w).map(w=>w.d).sort().at(-1)||dzis(),swieze=osoby.filter(g=>dni(g[0].d,kon)<=183);
  const poz1=g=>{const w=g[0];return `<li class="stos" style="padding:14px 0;gap:8px"><div class="wyn" style="border:0;padding:0"><span>${esc(w.od?w.od.slice(0,60):w.op||'bez opisu')}<br><span class="cichy">${esc(w.od?w.op.replace(w.od,'').trim().slice(0,70):'')} ${data(w.d)}${g.length>1?`, wpłat: ${g.length}`:''}</span></span><b class="duza">${zl(w.kw)}</b></div><select data-w="${esc(w.id)}" aria-label="Czyja to wpłata">${opcje(w)}</select></li>`};
  const wszystkie=mieszk().flatMap(m=>wpl(m,mc)),su=wszystkie.reduce((a,w)=>a+w.kw,0);
  return `<h1>Wpływy</h1><p style="margin:12px 0 18px">Pobierz z banku historię konta jako plik CSV i wczytaj ją tutaj. Plik jest czytany tylko na tym urządzeniu.</p><button class="gl" data-a="wyciag">Wczytaj wyciąg</button>
  ${jest||zyw(S.y).length?`<ul class="lista"><li><button class="wiersz" data-a="ekran" data-e="prz"><span class="o"><strong>Przychód z najmu</strong><span class="cichy">sam czynsz, rok po roku</span></span>${STRZ}</button></li></ul>`:''}
  ${W.wyn?`<div class="pole" style="margin-top:18px" role="status">${W.wyn.map(a=>`<p>${esc(a)}</p>`).join('')}</div>`:''}
  ${swieze.length?`<section class="blok"><h2>Do przypisania: ${swieze.length}</h2><p class="cichy">Wybierz raz. Aplikacja przypisze wszystkie wpłaty tej osoby, także następne.</p><ul class="lista" style="margin-top:10px">${swieze.map(poz1).join('')}</ul></section>`:''}
  <section class="blok"><div class="rz" style="justify-content:space-between"><button data-a="mc" data-m="${nast(mc,-1)}" aria-label="Poprzedni miesiąc" ${mc<=mcMin?'disabled':''}>‹</button><h2>${mies(mc)}</h2><button data-a="mc" data-m="${nast(mc,1)}" aria-label="Następny miesiąc" ${mc>=mcMax?'disabled':''}>›</button></div>
  ${powinno(mc)}${jest?podatek(mc):''}<h2 style="margin-top:36px">Kto zapłacił za: ${mies(mc)}</h2>${jest?`<p class="cichy">Wpłacone za ten miesiąc: ${zl(su)}, czynsz i opłaty razem.</p>`:''}<ul class="lista">${mieszk().map(m=>{const o=oczek(m,mc),por=mc>=odKiedy(m),l=wpl(m,mc),s=gr(l.reduce((a,w)=>a+w.kw,0)),r0=gr(s-o.razem),nn=narast(m)?.[mc],r=nn?gr(-nn.brak):r0;
   return `<li><div class="wiersz">${plyta(m)}<span class="o"><strong>${esc(m.ulica)}</strong><span class="cichy">${por?`Należy się ${zl(o.razem)}${o.o?'':', bez opłat'}${m.czKonto?`, czynsz na to konto ${zl(m.czKonto,0)}`:''}`:'Przed obecną umową'}</span></span>
   ${jest?`<span class="p"><span class="duza">${zl(s)}</span><span class="st ${por&&r<=-tol(m,mc)-.01&&!przed(m,mc)?'nie':'cichy'}">${!por?'':r>-tol(m,mc)-.01&&r<1?(nn&&r0<=-1?'uregulowane':'zgadza się'):r<0?(przed(m,mc)?'do wpłaty ':'brakuje ')+zl(-r):'więcej o '+zl(r)}</span></span>`:''}<div class="opl">${por&&oplaty(m,mc)?oplH(oplaty(m,mc)):''}${l.map(w=>`<span class="wpl"><span>${data(w.d)}: ${zl(w.kw)}</span><button class="link" data-a="odepnij" data-id="${esc(w.id)}">${W.pot===w.id?'Na pewno odłączyć?':'Odłącz'}</button></span>`).join('')}${druga(m)&&por?drPole(m,mc,`Wpłynęło na konto ${esc(m.druga||'drugiej osoby')}: ${zl(druga(m),0)}`):''}</div></div></li>`}).join('')}</ul>
   <p class="cichy" style="margin-top:14px">W tej liście opłaty z odczytu zrobionego od 20. dnia miesiąca liczę jako płatne w następnym miesiącu, a przelewy od 28. dnia jako wpłaty za następny. Różnice poniżej 1 zł pomijam.</p></section>`};
// Przychód z najmu w latach: do 2025 z arkusza użytkownika (y), od 2026 z wyciągów
function lataNajmu(){const l=zyw(S.y).filter(y=>+y.id<+PODOD.slice(0,4)).map(y=>({rok:y.id,mc:y.mc,m:y.pelne?y.m:null,mn:!y.pelne&&Object.keys(y.m||{}).length?y.m:null,su:gr(y.mc.reduce((a,b)=>a+b,0))}));
  if(zyw(S.w).some(w=>w.m&&w.d>=PODOD)){const p=podzial();for(let r=+PODOD.slice(0,4);r<=+dzis().slice(0,4);r++){const mc=Array(12).fill(0),m={};for(const w of zyw(S.w))if(w.m&&w.d.startsWith(r+'-')){const i=+w.d.slice(5,7)-1,c=p[w.id]?.cz||0;mc[i]=gr(mc[i]+c);(m[w.m]??=Array(12).fill(0))[i]+=c}if(mc.some(x=>x))l.push({rok:String(r),mc,m,su:gr(mc.reduce((a,b)=>a+b,0)),wyc:1})}}
  return l.sort((a,b)=>b.rok-a.rok)}
// Ryczałt za rok: zapłacony (arkusz, potem przelewy PPE z wyciągu) i brakująca reszta wyliczona 8,5% do 100 tys. zł, 12,5% powyżej
const rycz=s=>s<=1e5?s*.085:8500+(s-1e5)*.125;
function podR(x){const pm=S.y[x.rok]?.pod||[],zap=gr(pm.reduce((a,b)=>a+(b||0),0)),br=x.mc.map((k,i)=>k>0&&pm[i]==null?i:-1).filter(i=>i>=0),res=br.length?Math.max(0,Math.round(rycz(x.su)-zap)):0;return{pm,zap,br,res,za:br.length===1?MC[br[0]]:`${br.length} mies.`}}
function podatkiW(wyd){const s={};for(const x of wyd||[]){const o=x.op||'';if(!/\bPPE\b/.test(o))continue;const r=/rok\W{0,3}(\d{4})/i.exec(o),m=/okres\W{0,3}M\W{0,2}(\d{1,2})/i.exec(o);if(!r||!m||+m[1]<1||+m[1]>12)continue;const k=r[1]+'|'+(m[1]-1);s[k]=gr((s[k]||0)+x.kw)}
  let n=0;for(const k in s){const[r,i]=k.split('|');if(r<PODOD.slice(0,4)&&!S.y[r])continue;const y=S.y[r]&&!S.y[r].del?kopia(S.y[r]):{id:r};y.pod=Array.from({length:12},(_,j)=>y.pod?.[j]??null);if((y.pod[i]||0)>=s[k])continue;y.pod[i]=s[k];wpisz('y',y);n++}return n}
E.prz=()=>{const l=lataNajmu();if(!l.length)return `<button class="link" data-a="ekran" data-e="wp">‹ Wpływy</button><h1 style="margin-top:10px">Przychód z najmu</h1><p class="cichy" style="margin-top:14px">Nie ma jeszcze danych. Wczytaj wyciąg w zakładce Wpływy.</p>`;
  const mx=Math.max(...l.map(x=>x.su),1),t=l[0],tp=podR(t),nr=i=>S.m[i]?`${S.m[i].ulica} ${S.m[i].plyta}`:i;
  return `<button class="link" data-a="ekran" data-e="wp">‹ Wpływy</button><h1 style="margin-top:10px">Przychód z najmu</h1><p class="cichy" style="margin-top:10px">Sam czynsz, bez opłat administracyjnych i kaucji.</p>
  <span class="cichy" style="display:block;margin-top:18px">Rok ${t.rok}</span><p class="ogrom">${zl(t.su)}</p>${t.wyc&&S.ust.wycDo?`<p class="cichy">Według wyciągu do ${data(S.ust.wycDo)}.</p>`:''}
  <div style="margin-top:12px"><div class="wyn"><span>Podatek zapłacony za ${t.rok}</span><b>${zl(tp.zap,0)}</b></div>${tp.res?`<div class="wyn"><span>Podatek do zapłaty za: ${tp.za}<br><span class="cichy">wyliczenie, ryczałt 8,5% do 100 000 zł i 12,5% powyżej</span></span><b>ok. ${zl(tp.res,0)}</b></div>`:''}</div>
  <ul class="lista">${l.map(x=>{const o=W.rok===x.rok,q=podR(x),mm=x.m&&Object.entries(x.m).map(([i,a])=>[i,gr(a.reduce((p,q)=>p+q,0))]).filter(a=>a[1]).sort((a,b)=>b[1]-a[1]);return `<li><button class="wiersz rokw" data-a="rok" data-r="${esc(x.rok)}" aria-expanded="${o}"><span class="o"><strong>${esc(x.rok)}</strong><span class="cichy">podatek ${zl(q.zap,0)}${q.res?`<br>i ok. ${zl(q.res,0)} za: ${q.za}`:''}${S.y[x.rok]?.uw?`<br>${esc(S.y[x.rok].uw)}`:''}</span></span><span class="p duza">${zl(x.su,0)}</span>${STRZ}<span class="slup"><span class="pasek" style="display:block;width:${x.su/mx*100}%"></span></span></button>
   ${o?`<div class="pole stos" style="margin-top:8px"><h3>Miesiące</h3><table class="rok"><thead><tr><th>Miesiąc</th><th>Czynsz</th><th>Podatek</th></tr></thead><tbody>${x.mc.map((k,i)=>`<tr><td>${MC[i]}</td><td class="k">${x.wyc&&`${x.rok}-${p2(i+1)}`>dzis().slice(0,7)?'–':zl(k)}</td><td class="k">${q.pm[i]!=null?zl(q.pm[i],0):q.br.length===1&&q.br[0]===i&&q.res?`ok. ${zl(q.res,0)}`:'–'}</td></tr>`).join('')}<tr class="suma"><td>Razem</td><td class="k">${zl(x.su)}</td><td class="k">${zl(gr(q.zap+q.res),0)}</td></tr></tbody></table><p class="cichy">Podatek stoi przy miesiącu, za który jest. Płacisz go w następnym.${S.y[x.rok]?.podZr?' '+esc(S.y[x.rok].podZr):''}${q.res?` Kwota „ok.” (${q.za}) to wyliczenie, ${x.wyc?'bo przelewu jeszcze nie ma w wyciągu':'bo w arkuszu nie ma tej wpłaty'}.`:''}</p>${mm?.length?`<h3>Mieszkania</h3><table><tbody>${mm.map(([i,k])=>`<tr><td>${esc(nr(i))}</td><td class="k">${zl(k)}</td></tr>`).join('')}</tbody></table>`:`<p class="cichy">${S.y[x.rok]?.zr?'Te zapisy nie mają podziału na mieszkania.':'Arkusz z tego roku nie ma pełnego podziału na mieszkania.'}</p>`}<p class="cichy">${x.wyc?'Z wyciągów, według daty wpływu na konto.':esc(S.y[x.rok]?.zr||'Z Twojego arkusza „Budżet”.')}</p></div>`:''}</li>`}).join('')}</ul>
  <div class="wyn" style="margin-top:20px"><span>Razem od ${esc(l.at(-1).rok)}</span><b>${zl(gr(l.reduce((a,x)=>a+x.su,0)),0)}</b></div><div class="wyn"><span>Podatek zapłacony razem${l.some(x=>podR(x).res)?`<br><span class="cichy">bez kwot „ok.”, które są wyliczone</span>`:''}</span><b>${zl(gr(l.reduce((a,x)=>a+podR(x).zap,0)),0)}</b></div>${mieszk().filter(m=>druga(m)).map(m=>`<p class="cichy" style="margin-top:14px">${esc(m.ulica)}: od 2026 liczona jest część czynszu z Twojego konta. Reszta idzie na konto ${esc(m.druga||'drugiej osoby')} i nie ma jej w tych kwotach.</p>`).join('')}`};
E.m=()=>{
  if(W.id&&S.m[W.id])return kartaM(S.m[W.id]);if(!zyw(S.m).length)return start();
  const l=a=>mieszk(a).map(m=>`<li><button class="wiersz" data-a="otworz" data-id="${esc(m.id)}">${plyta(m)}<span class="o"><strong>${esc(m.ulica)}</strong><span class="cichy">${esc(m.arch?m.opis:[m.najemca,m.umDo&&'umowa do '+data(m.umDo)].filter(Boolean).join(', '))}</span></span>${STRZ}${m.czynsz&&!m.arch||kauS(m.id)?`<span class="opl kwoty">${m.czynsz&&!m.arch?`<span><span class="cichy">Najem</span><b>${zl(m.czynsz,0)}</b></span>`:''}<span><span class="cichy">Kaucja</span><b>${zl(kauS(m.id),0)}</b></span></span>`:''}</button></li>`).join('');
  const wl=wlasne().map(m=>{const k=sumaK(m);return `<li><button class="wiersz" data-a="otworz" data-id="${esc(m.id)}">${plyta(m)}<span class="o"><strong>${esc(m.ulica)}</strong><span class="cichy">${esc(m.opis)}</span></span>${k.l.length?`<span class="p"><span class="duza">${zl(k.raz/k.mc,0)}</span><span class="cichy st">koszty, śr. na miesiąc</span></span>`:''}${STRZ}</button></li>`}).join('');
  const kr=gr(zyw(S.m).reduce((a,m)=>a+kauS(m.id),0));
  return `<h1>Mieszkania</h1><ul class="lista">${l(0)}</ul>${kr?`<p style="margin-top:14px">Kaucje razem: <b>${zl(kr,0)}</b></p>`:''}${wl?`<section class="blok"><h2>Bez najmu</h2><ul class="lista" style="margin-top:0">${wl}</ul></section>`:''}${mieszk(1).length?`<section class="blok"><h2>Archiwum</h2><ul class="lista" style="margin-top:0">${l(1)}</ul></section>`:''}`};
// Rzut lokalu: pole rzut {s: svg, o: opis}; pokazywany tylko jako obraz. Stuknięcie powiększa.
const rzut=m=>m.rzut?.s?`<section class="blok"><h2>Rzut</h2><button class="rzut${W.rz?' duzy':''}" data-a="rz" aria-label="${W.rz?'Pomniejsz rzut':'Powiększ rzut'}"><img alt="Rzut mieszkania ${esc(m.ulica+' '+m.plyta)}" src="data:image/svg+xml,${encodeURIComponent(m.rzut.s)}"></button><button class="link" data-a="rz">${W.rz?'Pomniejsz':'Powiększ'}</button>${m.rzut.o?`<p class="cichy">${esc(m.rzut.o)}</p>`:''}</section>`:'';
function doki(m,st=''){const pl=zyw(S.p).filter(p=>p.m===m.id);return `<h2${st}>Umowy i dokumenty</h2>${pl.length?`<table><tbody>${pl.map(p=>`<tr><td><button class="link" data-a="plik" data-p="${esc(p.sciezka)}">${esc(p.n)}</button></td><td class="k"><button class="link zle" data-a="usunP" data-id="${esc(p.id)}">${W.pot===p.id?'Na pewno?':'Usuń'}</button></td></tr>`).join('')}</tbody></table>`:'<p class="cichy" style="margin:8px 0">Nie ma jeszcze żadnych plików.</p>'}
   <label class="gl" style="margin-top:12px"><span>Dodaj plik PDF lub zdjęcie</span><input type="file" id="dok" accept="application/pdf,image/*"></label>`}
function kartaWl(m){
  if(W.edycja)return glowa(m,'Wróć')+`<form id="fwl" class="stos"><div class="siatka">${pole('q-opis','Opis',m.opis)}${pole('q-kw','Numer księgi wieczystej',m.kw)}${pole('q-od','Licz koszty od',m.wlOd,'date')}${pole('q-slk','Rozpoznawaj rachunki po słowach (po przecinku)',m.slk)}</div>${pole('q-dop','Dopisek',m.dop)}<label class="wybor"><input type="checkbox" id="q-wl"><span>Znowu wynajmowane</span></label><div class="rz"><button class="gl">Zapisz</button></div></form>`;
  const k=sumaK(m),na=x=>zl(x/k.mc);
  return glowa(m,'Mieszkania')+`${m.dop?`<p class="pole" style="margin-top:18px">${esc(m.dop)}</p>`:''}${k.l.length?`<div class="dwa" style="margin-top:22px"><section><h2>Koszty</h2><span class="cichy" style="display:block;margin-top:10px">Średnio na miesiąc</span><p class="ogrom">${zl(k.raz/k.mc,0)}</p><p class="cichy">Razem ${zl(k.raz)}: od ${data(k.l.at(-1).d)} do ${data(k.l[0].d)}, przez ${k.mc} mies.</p>
   <div class="wyn" style="margin-top:14px"><span>Koszty samego posiadania<br><span class="cichy">wspólnota, fundusz, podatek, ubezpieczenie</span></span><b>${na(k.st)}</b></div><div class="wyn"><span>Media i reszta<br><span class="cichy">płacisz je, bo tu mieszkacie</span></span><b>${na(k.raz-k.st)}</b></div></section>
   <section><h2>Na co idą</h2><table><tbody>${k.kat.map(c=>`<tr><td>${esc(c.n)}<br><span class="cichy">razem ${zl(c.su)}, ostatnio ${data(c.ost)}</span></td><td class="k">${na(c.su)}</td></tr>`).join('')}</tbody></table></section></div>`:'<p class="cichy" style="margin-top:18px">Nie ma jeszcze kosztów. Wczytaj wyciąg albo dodaj je niżej.</p>'}
  <section class="blok"><h2>Dodaj koszt</h2><form id="fc" class="stos pole" data-id="${esc(m.id)}" style="margin-top:12px"><div class="siatka"><label><span>Rodzaj</span><select id="c-n">${KAT.map(a=>`<option>${a[0]}</option>`).join('')}</select></label>${pole('c-kw','Kwota, zł','','text',kwota+' required')}${pole('c-d','Data',dzis(),'date','required')}${pole('c-op','Opis','')}</div><button class="gl">Dodaj koszt</button></form></section>
  ${k.l.length?`<section class="blok"><h2>Zapłacone rachunki</h2><table><tbody>${(W.cala?k.l:k.l.slice(0,12)).map(c=>`<tr><td>${esc(c.n)}<br><span class="cichy">${data(c.d)}</span></td><td class="k">${zl(c.kw)}<br><button class="link zle" data-a="usunC" data-id="${esc(c.id)}">${W.pot===c.id?'Na pewno?':'Usuń'}</button></td></tr>`).join('')}</tbody></table>${!W.cala&&k.l.length>12?`<button class="link" data-a="cala">Pokaż wszystkie (${k.l.length})</button>`:''}</section>`:''}
  ${rzut(m)}<section class="blok">${doki(m)}</section>
  ${kauS(m.id)?kaucja(m):''}
  <section class="blok"><h2>Księga wieczysta</h2><p class="duza" style="margin:10px 0;white-space:normal" id="kwn">${esc(m.kw||'nie wpisano')}</p>${m.kw?`<div class="rz"><button data-a="kopiuj" data-z="kwn">Kopiuj numer</button><a href="https://ekw.ms.gov.pl" target="_blank" rel="noopener">Otwórz EKW</a></div>`:''}</section>
  <div class="rz blok"><button data-a="edytuj">Zmień dane</button></div>`}
function kartaM(m){
  if(m.wl)return kartaWl(m);
  if(W.edycja)return edycjaM(m);
  const w=(n,v)=>v?`<div class="wyn"><span>${n}</span><b>${v}</b></div>`:'';
  return glowa(m,'Mieszkania')+`<div class="dwa"><section><h2>Najem</h2>${w('Najemca',esc(m.najemca))}${w('Telefon',m.tel&&`<a href="tel:${esc(m.tel)}">${esc(m.tel)}</a>`)}${w('E-mail',m.email&&`<a href="mailto:${esc(m.email)}">${esc(m.email)}</a>`)}${w('Czynsz',m.czynsz&&zl(m.czynsz,0))}${w('Kaucja',zl(kauS(m.id),0))}${w('Płatność do',m.termin&&m.termin+'. dnia miesiąca')}${w('Umowa od',m.umOd&&data(m.umOd))}${w('Umowa do',m.umDo&&data(m.umDo))}
   ${m.stale.map(s=>w(esc(s.n)+(s.do?`, do: ${mies(s.do+'-01')}`:''),zl(s.kw))).join('')}${m.dop?`<p class="pole" style="margin-top:16px">${esc(m.dop)}</p>`:''}</section>
  <section><h2>Księga wieczysta</h2><p class="duza" style="margin:10px 0;white-space:normal" id="kwn">${esc(m.kw||'nie wpisano')}</p>${m.kw?`<div class="rz"><button data-a="kopiuj" data-z="kwn">Kopiuj numer</button><a href="https://ekw.ms.gov.pl" target="_blank" rel="noopener">Otwórz EKW</a></div>`:''}
   ${doki(m,' style="margin-top:30px"')}</section></div>
  ${rzut(m)}${kaucja(m)}
  <div class="rz blok"><button data-a="edytuj">Zmień dane</button></div>`}
function edycjaM(m){return glowa(m,'Wróć')+`<form id="fm" class="stos"><div class="siatka">${pole('e-najemca','Najemca',m.najemca)}${pole('e-tel','Telefon',m.tel,'tel')}${pole('e-email','E-mail',m.email,'email')}${pole('e-czynsz','Czynsz, zł',m.czynsz,'text',kwota)}${pole('e-czKonto','Czynsz na Twoje konto, zł (jeśli tylko część)',m.czKonto,'text',kwota)}${pole('e-druga','Reszta czynszu idzie na konto (np. żony)',m.druga)}${pole('e-narOd','Licz zaległości łącznie od miesiąca',m.narOd,'month')}${pole('e-umOd','Umowa od',m.umOd,'date')}${pole('e-umDo','Umowa do',m.umDo,'date')}${pole('e-termin','Płatność do dnia',m.termin,'text',kwota)}${pole('e-kw','Numer księgi wieczystej',m.kw)}</div>${pole('e-dop','Dopisek',m.dop)}<label><span>Język SMS-ów</span><select id="e-jez"><option value="">Polski</option><option value="es" ${m.jez==='es'?'selected':''}>Hiszpański (Argentyna)</option></select></label>
  <h2>Opłaty stałe</h2>${[...m.stale,{n:'',kw:''}].map((s,i)=>`<div class="siatka">${pole('sn-'+i,'Nazwa',s.n)}${pole('sk-'+i,'Kwota, zł',s.kw,'text',kwota)}${s.zal?pole('so-'+i,'Pierwszy miesiąc',s.od,'month'):''}${pole('sd-'+i,'Ostatni miesiąc (puste: bez końca)',s.do,'month')}</div>`).join('')}<p class="cichy">Pusta nazwa usuwa pozycję.${m.stale.some(s=>s.zal)?' Po zmianie najemcy zaliczka na ciepło ruszy od nowa: przez pół roku, od maja.':''}</p>
  <h2>Stawki</h2><div class="siatka">${m.med.map(x=>pole('st-'+x.k,`${x.n}, zł za ${x.j}${x.k==='zw'?' (wszystkie mieszkania)':''}`,String(stawka(m,x)).replace('.',','),'text',kwota)).join('')}</div>
  <label class="wybor"><input type="checkbox" id="e-arch" ${m.arch?'checked':''}><span>Przenieś do archiwum</span></label><label class="wybor"><input type="checkbox" id="e-wl"><span>Już nie wynajmuję, licz tylko koszty</span></label><div class="rz"><button class="gl">Zapisz</button></div></form>`}
// Kaucje: bez osobnego ekranu, kwota na liście mieszkań, szczegóły w mieszkaniu
const kauS=id=>gr(zyw(S.k).filter(k=>k.m===id).reduce((a,k)=>a+(k.t==='przyjeta'?k.kw:-k.kw),0));
function kaucja(m){
  const TY={przyjeta:'Przyjęta',potracenie:'Potrącenie',oddana:'Oddana'},w=zyw(S.k).filter(k=>k.m===m.id).sort((a,b)=>b.d.localeCompare(a.d));
  return `<section class="blok"><h2>Kaucja: ${zl(kauS(m.id),0)}</h2>${w.length?`<table><tbody>${w.map(k=>`<tr><td>${TY[k.t]}<br><span class="cichy">${esc([data(k.d),k.uw].filter(Boolean).join(', '))}</span></td><td class="k">${k.t==='przyjeta'?'':'−'}${zl(k.kw)}<br><button class="link zle" data-a="usunK" data-id="${esc(k.id)}">${W.pot===k.id?'Na pewno?':'Usuń'}</button></td></tr>`).join('')}</tbody></table>`:''}
   <details id="dK" style="margin-top:12px"><summary>Dodaj wpis o kaucji</summary><form id="fk" class="stos" data-id="${esc(m.id)}"><div class="siatka"><label><span>Co się stało</span><select id="k-t">${Object.entries(TY).map(([a,b])=>`<option value="${a}">${b}</option>`).join('')}</select></label>${pole('k-kw','Kwota, zł','','text',kwota+' required')}${pole('k-d','Data',dzis(),'date')}${pole('k-uw','Uwaga','')}</div><button class="gl">Dodaj wpis</button></form></details></section>`}
E.k=()=>{W={ek:'m'};return E.m()};
// Przychód z najmu przy jednym mieszkaniu; lokal podzielony (wartZ) liczony razem z głównym
function przychM(m,lata){const cz=[m,...zyw(S.m).filter(x=>x.wartZ===m.id)],l=lata.map(x=>({rok:x.rok,cze:!!x.mn,su:x.m||x.mn?gr(cz.reduce((a,c)=>a+((x.m||x.mn)[c.id]||[]).reduce((p,q)=>p+q,0),0)):null}));
  for(const[k,v]of Object.entries(m.szac||{})){const x=l.find(x=>+x.rok===+k);if(!x)l.push({rok:+k,su:v,sz:1});else if(!x.su)Object.assign(x,{su:v,sz:1})}
  l.sort((a,b)=>b.rok-a.rok);const ma=l.filter(x=>x.su),sz=l.filter(x=>x.sz);if(!ma.length)return'';
  const od=ma.at(-1).rok,w=l.filter(x=>x.rok>=od),mx=Math.max(...ma.map(x=>x.su)),su=gr(ma.reduce((a,x)=>a+x.su,0)),umowa=m.wl?0:cz.reduce((a,c)=>a+(c.arch?0:c.czynsz||0),0)*12,n=w.filter(x=>x.cze||x.su===null).map(x=>x.rok),zr=+m.zakR||0,zp=Math.max(zr,+m.najOd||0),szs=gr(sz.reduce((a,x)=>a+x.su,0)),brk=[zr&&zp<od?(zp===od-1?`roku ${zp}`:`lat ${zp}–${od-1}`):'',n.length?`części ${n.join(', ')}`:''].filter(Boolean).join(' i ');
  const ln=(n,o,k)=>`<div class="wyn"><span>${n}${o?`<br><span class="cichy">${o}</span>`:''}</span><b>${zl(k,0)}</b></div>`;
  return `<div style="margin-bottom:14px">${ln('Najem w '+w[0].rok,druga(m)?`bez części na konto ${esc(m.druga)}`:'',w[0].su||0)}${ln('Najem od zakupu'+(zr?` (${zr})`:''),[brk?'co najmniej':'',sz.length?'częściowo szacunek':''].filter(Boolean).join(', '),su)}${umowa&&m.wart?ln('Roczny czynsz z umowy',`${il(Math.round(umowa/m.wart*1000)/10)}% wartości, przed podatkiem`,umowa):''}</div>
   <details id="dP-${esc(m.id)}" ${W['dP-'+m.id]?'open':''}><summary>Przychód rok po roku</summary><div class="paski">${w.map(x=>x.su===null?`<span>${x.rok}: arkusz bez pełnego podziału na mieszkania</span>`:`<span>${x.rok}: ${x.sz?'ok. ':''}<b>${zl(x.su,0)}</b>${x.sz?' <span class="cichy">(szacunek)</span>':''}${x.cze?' <span class="cichy">(niepełne dane)</span>':''}${m.uwP?.[x.rok]?`<br><span class="cichy">${esc(m.uwP[x.rok])}</span>`:''}</span><div class="pasek${x.sz?' sz':''}" style="width:${x.su/mx*100}%"></div>`).join('')}</div>${brk?`<p class="cichy" style="margin-top:10px">Co najmniej, bo w arkuszach brakuje podziału na mieszkania dla ${brk}.</p>`:''}${sz.length?`<p class="cichy" style="margin-top:10px">Szacunek to ok. ${zl(szs,0)} za lata ${sz.at(-1).rok}–${sz[0].rok}. Reszta, ${zl(gr(su-szs),0)}, jest z arkuszy i wyciągów.</p>`:''}${m.szacN?`<p class="cichy" style="margin-top:10px">${esc(m.szacN)}</p>`:''}<p style="margin-bottom:14px"><b>Razem od ${od}: ${zl(su,0)}</b></p></details>`}
E.w=()=>{
  const lata=lataNajmu();
  const l=[...mieszk().filter(m=>m.wart),...wlasne()],bez=l.filter(m=>!m.wart),su=l.reduce((a,m)=>a+(m.wart||0),0),bm=l.filter(m=>!m.moja),sm=l.reduce((a,m)=>a+(m.moja||m.wart||0),0);
  const pz=zyw(S.l).map(x=>({x,o:poz(x)})).filter(a=>a.o.nal!=null),sp=pz.reduce((a,p)=>a+p.o.nal,0),wi=(n,o,k,c='')=>`<div class="wyn${c}"><span>${n}${o?`<br><span class="cichy">${o}</span>`:''}</span><b>${zl(k,0)}</b></div>`,br=x=>x.map(m=>m.ulica+' '+m.plyta).join(', ');
  return `<h1>Wartość</h1><section class="suma"><h2>Mieszkania</h2>${wi('Wycena rynkowa',bez.length?'bez: '+esc(br(bez))+', brak wpisanej wartości':'',su)}${bm.length<l.length?wi('Moja wycena',bm.length?`bez Twojej kwoty: ${esc(br(bm))}, liczę tam wycenę rynkową`:'',sm):''}
  ${pz.length?`<h2>Pożyczka</h2>${pz.map(({x,o})=>wi('Należność na dziś',`${data(dzis())}${x.dz?`, rośnie o ${zl(x.dz)} dziennie`:''}`,o.nal)).join('')}<button class="link" data-a="ekran" data-e="poz">Zobacz pożyczkę</button>
  <h2>Razem z pożyczką</h2>${wi('Wycena rynkowa','',su+sp,' raz')}${bm.length<l.length?wi('Moja wycena','',sm+sp,' raz'):''}<p class="cichy">Przy założeniu, że pożyczka wróci w całości.</p>`:''}</section>
  <ul class="lista">${l.map(m=>{const o=W.wed===m.id,ok=m.zakC&&m.zakR&&m.wart,i=ok?m.zakC*infl(m.zakR):0,mx=Math.max(m.wart,i,m.zakC||0),r=ok?(m.wart/i-1)*100:0;
   return `<li style="padding:18px 0"><div class="glw"><h2>${esc(m.ulica)} <span>${esc(zyw(S.m).some(x=>x.wartZ===m.id)?m.plyta.replace(/ [A-Z]$/,''):m.plyta)}</span></h2></div><p class="cichy">${esc(m.wartOpis||m.opis)}${m.dop&&!m.wl?'<br>'+esc(m.dop):''}</p>
   <div style="margin-top:12px">${wi('Wycena rynkowa',m.wart?esc((m.wartUw||'').replace(/(\d) (?=\d{3}|zł)/g,'$1\u00a0')):'brak wpisanej wartości',m.wart||0)}${m.moja?wi('Moja wycena',m.wart&&m.moja!==m.wart?`${m.moja>m.wart?'+':'−'}${zl(Math.abs(m.moja-m.wart),0)} do rynkowej`:'',m.moja):''}</div>${W.wmo===m.id?`<form id="fmw" class="stos pole" data-id="${esc(m.id)}" style="margin:12px 0">${pole('w-m','Moja wycena, zł',m.moja?il(m.moja):'','text',kwota)}${m.moja&&m.wart?'<p class="cichy">Puste pole usuwa Twoją wycenę, wtedy liczy się rynkowa.</p>':''}<div class="rz"><button class="gl">Zapisz</button><button type="button" data-a="wmo" data-id="">Anuluj</button></div></form>`:`<button data-a="wmo" data-id="${esc(m.id)}" style="margin:12px 0 4px">${m.moja?'Zmień moją wycenę':'Wpisz moją wycenę'}</button>`}${przychM(m,lata)}${ok?`<div class="paski">${[[(m.zakOp?'Zakup z remontem, ':'Cena zakupu, ')+esc(m.zakR),m.zakC,'b'],['Ta cena po inflacji',i,'b'],['Wartość dzisiaj',m.wart,'']].map(([n,v,c])=>`<span>${n}: <b>${zl(v,0)}</b></span><div class="pasek ${c}" style="width:${v/mx*100}%"></div>`).join('')}</div><p><b>${r>=0?'Zysk':'Strata'} ponad inflację: ${zl(Math.abs(m.wart-i),0)}</b> (${r>=0?'+':'−'}${il(Math.abs(Math.round(r*10)/10))}%)</p>${m.zakOp||m.zakUw?`<p class="cichy">${esc(m.zakOp||m.zakUw)}</p>`:''}`:o?'':`<p class="cichy" style="margin-top:10px">Wpisz ${m.wart?'':'dzisiejszą wartość i '}${m.zakR?'cenę':'cenę i rok'} zakupu, a policzę zysk ponad inflację.</p>`}
   ${o?`<form id="fw" class="stos" data-id="${esc(m.id)}" style="margin-top:14px"><div class="siatka">${pole('w-c','Cena zakupu, zł',m.zakC,'text',kwota)}${pole('w-r','Rok zakupu',m.zakR,'text','inputmode="numeric"')}${pole('w-w','Wycena rynkowa, zł',m.wart,'text',kwota)}</div><button class="gl">Zapisz</button></form>`:`<button class="link" data-a="wed" data-id="${esc(m.id)}">${ok?'Zmień zakup lub wycenę rynkową':m.wart?'Wpisz zakup lub zmień wycenę rynkową':'Wpisz wycenę rynkową i zakup'}</button>`}</li>`}).join('')}</ul>
  <p class="cichy" style="margin-top:18px">Inflacja: roczne wskaźniki GUS do 2025 r. Za kolejne lata przyjmuję ${il(S.ust.infl)}% (listopad 2026 r/r), do zmiany w ustawieniach. Liczę od roku po zakupie.</p>`};
// Terminy: umowy i polisy z mieszkań, podatek z wpływów, własne z S.t
const robo=d=>{const x=new Date(d+'T12:00:00Z');while([0,6].includes(x.getUTCDay()))x.setUTCDate(x.getUTCDate()+1);return x.toISOString().slice(0,10)};
function terminy(){const l=[],nz=m=>m.ulica+' '+m.plyta,te=dzis().slice(0,7);
  for(const m of mieszk())if(m.umDo)l.push({id:'u-'+m.id,d:m.umDo,m,n:'Koniec umowy',op:`${nz(m)}${m.najemca?', '+m.najemca:''}`,a:'idz',e:'m',i:m.id});
  for(const m of [...mieszk(),...wlasne()])if(!m.wartZ&&(m.polDo||m.polU))l.push({id:'p-'+m.id,d:m.polDo||'',ok:m.polOk,m,n:'Koniec polisy',op:nz(m)+(zyw(S.m).some(x=>x.wartZ===m.id)?', cały lokal':'')+(m.polU?', '+m.polU:''),a:'ter',pol:1});
  for(const m of mieszk())if(rokC(m)){const z=zalicz(m).zo,d=rokC(m)+'-07-15';if(z>0)l.push({id:'z-'+m.id,d:dzis()>d?'':d,ok:1,sz:'przyjdzie mailem od administracji',cz:'czeka',n:'Rozliczenie ciepła z najemcą',op:`${nz(m)}, zebrane zaliczki: ${zl(z,0)}`,a:'idz',e:'roz',i:m.id})}
  for(const x of lataNajmu())if(x.wyc){const pm=S.y[x.rok]?.pod||[];let s=0,z=gr(pm.reduce((a,b)=>a+(b||0),0));x.mc.forEach((k,i)=>{s=gr(s+k);const mc=`${x.rok}-${p2(i+1)}`;if(!(k>0)||pm[i]!=null||mc>te)return;const kw=Math.max(0,Math.round(rycz(s)-z));z+=kw;const d=robo(nast(mc+'-01',1)+'-20');l.push({id:'pit-'+mc,d,n:'Podatek od najmu',op:`za ${mies(mc+'-01')}, ok. ${zl(kw,0)}${mc===te&&S.ust.wycDo<ostDz(mc)?' na razie':''}`,pit:1,a:'ekran',e:'prz'})})}
  for(const x of zyw(S.t))l.push({id:x.id,d:x.d,n:x.n,op:x.op||'',wl:x,a:'ter'});
  return l.sort((a,b)=>(a.d||'9').localeCompare(b.d||'9'))}
const ileDni=t=>{const n=dni(dzis(),t.d);return n===0?'dzisiaj':n===1?'jutro':n>0?`za ${n} dni`:t.pit&&!(S.ust.wycDo>=t.d)?'termin minął, wczytaj wyciąg, żeby sprawdzić wpłatę':n===-1?'minął wczoraj':`minął ${-n} dni temu`};
E.ter=()=>{const l=terminy(),w=t=>{const o=W.ter===t.id,po=t.d&&t.d<dzis();return `<li><button class="wiersz" data-a="${t.a}" ${t.e?`data-e="${t.e}"`:''} data-id="${esc(t.i||t.id)}" ${t.a==='ter'?`aria-expanded="${o}"`:''}><span class="o"><strong>${esc(t.n)}</strong><span class="cichy">${esc(t.op)}</span>${t.d?`<span class="st ${po?'nie':'cichy'}">${ileDni(t)}${t.ok?', '+(t.sz||'data szacowana, sprawdź na polisie'):''}</span>`:''}</span><span class="p duza">${t.d?(t.ok?'ok. ':'')+data(t.d):t.cz||'wpisz datę'}</span>${STRZ}</button>
   ${o?`<form id="${t.pol?'fpo':'fte'}" data-id="${esc(t.pol?t.m.id:t.id)}" class="stos pole" style="margin-top:8px">${t.pol?`<div class="siatka">${pole('po-d','Polisa ważna do',t.m.polDo,'date')}${pole('po-u','Ubezpieczyciel',t.m.polU)}</div>`:`${pole('te-n','Czego dotyczy',t.wl.n,'text','required')}<div class="siatka">${pole('te-d','Data',t.wl.d,'date','required')}${pole('te-op','Dopisek',t.wl.op)}</div>`}<div class="rz"><button class="gl">Zapisz</button>${t.wl?`<button type="button" class="link zle" data-a="usunT" data-id="${esc(t.id)}">${W.pot===t.id?'Na pewno?':'Usuń'}</button>`:''}</div></form>`:''}</li>`},
  gr90=nast(dzis(),3)+dzis().slice(7),cz=[['Po terminie',l.filter(t=>t.d&&t.d<dzis())],['Najbliższe 3 miesiące',l.filter(t=>t.d>=dzis()&&t.d<=gr90)],['Później',l.filter(t=>t.d>gr90)],['Bez daty',l.filter(t=>!t.d)]];
  return `<h1>Terminy</h1>${cz.filter(c=>c[1].length).map(([n,c])=>`<section class="blok"><h2>${n}</h2><ul class="lista" style="margin-top:0">${c.map(w).join('')}</ul></section>`).join('')}
  <section class="blok">${W.ter==='nowy'?`<form id="fte" class="stos pole"><h2>Nowy termin</h2>${pole('te-n','Czego dotyczy','','text','required')}<div class="siatka">${pole('te-d','Data','','date','required')}${pole('te-op','Dopisek','')}</div><button class="gl">Zapisz</button></form>`:'<button data-a="ter" data-id="nowy">Dodaj własny termin</button>'}</section>`};
// Pożyczki: l = pożyczka, h = przepływy (wpływ / koszt)
const dni=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const poz=x=>{const r=zyw(S.h).filter(h=>h.l===x.id).sort((a,b)=>b.d.localeCompare(a.d)),su=q=>gr(r.filter(q).reduce((a,h)=>a+h.kw,0)),we=su(h=>h.t==='wplyw'),ko=su(h=>h.t==='koszt'),n=x.na?Math.max(0,dni(x.na,dzis())):0;
  return{r,we,ko,n,brak:gr(x.kw+ko-we),nal:x.gl?gr(x.gl+(x.ods||0)+(x.zas||0)+n*(x.dz||0)-su(h=>h.t==='wplyw'&&h.d>x.na)):null}};
const formL=x=>`<form id="fl" class="stos" data-id="${esc(x.id||'')}"><div class="siatka">${pole('l-n','Nazwa',x.n,'text','required')}${pole('l-kw','Wypłacona kwota, zł',x.kw,'text',kwota+' required')}${pole('l-d','Data wypłaty',x.d,'date','required')}${pole('l-kwn','Księga wieczysta zabezpieczenia',x.kwn)}</div>${pole('l-st','Co się dzieje',x.st)}
  <h2>Należność z ostatniego pisma</h2><div class="siatka">${pole('l-na','Stan na dzień',x.na,'date')}${pole('l-gl','Należność główna, zł',x.gl,'text',kwota)}${pole('l-ods','Odsetki do tego dnia, zł',x.ods,'text',kwota)}${pole('l-dz','Odsetki za każdy dzień, zł',x.dz,'text',kwota)}${pole('l-zas','Koszty do zwrotu, zł',x.zas,'text',kwota)}</div><div class="rz"><button class="gl">Zapisz</button><button type="button" data-a="pozed" data-id="">Anuluj</button></div></form>`;
E.poz=()=>{
  const TY={wplyw:'Wpływ na konto',koszt:'Koszt'},l=zyw(S.l);
  if(W.ed)return `<h1>${W.ed==='nowa'?'Nowa pożyczka':'Zmień pożyczkę'}</h1><div style="margin-top:22px">${formL(S.l[W.ed]||{d:dzis()})}</div>`;
  return `<h1>Pożyczki</h1>${l.map(x=>{const o=poz(x),mx=Math.max(x.kw+o.ko,o.we);
   return `<section style="margin-top:22px"><h2>${esc(x.n)}</h2>${x.st?`<p class="pole" style="margin-top:12px">${esc(x.st)}</p>`:''}
   ${o.nal!=null?`<span class="cichy" style="display:block;margin-top:20px">Należność na dziś</span><p class="ogrom">${zl(o.nal)}</p><p class="cichy">Tyle jest do odzyskania. Ile z tego wróci, zależy od egzekucji.</p>`:''}
   <div class="dwa" style="margin-top:26px"><div><h3>Twoje pieniądze</h3><div class="paski"><span>Wyłożone z kosztami: <b>${zl(x.kw+o.ko)}</b></span><div class="pasek b" style="width:${(x.kw+o.ko)/mx*100}%"></div><span>Wróciło na konto: <b>${zl(o.we)}</b></span><div class="pasek" style="width:${o.we/mx*100}%"></div></div><p style="margin-top:12px"><b>${o.brak>0?'Do wyjścia na zero brakuje '+zl(o.brak):'Zysk '+zl(-o.brak)}</b></p></div>
   ${o.nal!=null?`<div><h3>Z czego się składa należność</h3>${[['Należność główna',x.gl],['Odsetki do '+data(x.na),x.ods],[`Odsetki za ${o.n} ${o.n===1?'kolejny dzień':'kolejnych dni'}`,o.n*(x.dz||0)],['Koszty do zwrotu',x.zas]].filter(q=>q[1]).map(([n,v])=>`<div class="wyn"><span>${n}</span><b>${zl(v)}</b></div>`).join('')}</div>`:''}</div>
   ${x.kwn?`<h3 style="margin-top:26px">Księga wieczysta zabezpieczenia</h3><p class="duza" style="margin:8px 0;white-space:normal" id="lkw-${esc(x.id)}">${esc(x.kwn)}</p><div class="rz"><button data-a="kopiuj" data-z="lkw-${esc(x.id)}">Kopiuj numer</button><a href="https://ekw.ms.gov.pl" target="_blank" rel="noopener">Otwórz EKW</a></div>`:''}
   <h3 style="margin-top:30px">Wpływy i koszty</h3><table><tbody>${o.r.map(h=>`<tr><td>${esc(h.op||TY[h.t])}<br><span class="cichy">${data(h.d)}, ${h.t==='wplyw'?'wpływ':'koszt'}</span></td><td class="k">${h.t==='wplyw'?'+':'−'}${zl(h.kw)}<br><button class="link zle" data-a="usunH" data-id="${esc(h.id)}">${W.pot===h.id?'Na pewno?':'Usuń'}</button></td></tr>`).join('')}<tr><td>Wypłata pożyczki<br><span class="cichy">${data(x.d)}</span></td><td class="k">−${zl(x.kw)}</td></tr></tbody></table>
   <form id="fh" class="stos pole" data-id="${esc(x.id)}" style="margin-top:18px"><div class="siatka"><label><span>Rodzaj</span><select id="h-t"><option value="wplyw">Wpływ na konto</option><option value="koszt">Koszt</option></select></label>${pole('h-kw','Kwota, zł','','text',kwota+' required')}${pole('h-d','Data',dzis(),'date','required')}${pole('h-op','Opis','')}</div><button class="gl">Dodaj wpis</button></form>
   <div class="rz" style="margin-top:22px"><button data-a="pozed" data-id="${esc(x.id)}">Zmień dane pożyczki</button></div></section>`}).join('')||'<p class="cichy" style="margin-top:18px">Nie ma jeszcze żadnej pożyczki.</p>'}
  <div class="rz blok"><button data-a="pozed" data-id="nowa">Dodaj pożyczkę</button></div>`};
E.ust=()=>`<h1>Ustawienia</h1><form id="fu" class="stos" style="margin-top:22px"><div class="siatka">${pole('u-zw','Zimna woda, zł za m³',String(S.ust.zw).replace('.',','),'text',kwota)}${pole('u-podpis','Podpis w SMS-ach',S.ust.podpis)}${pole('u-infl','Inflacja od 2026 r., %',String(S.ust.infl).replace('.',','),'text',kwota)}</div><button class="gl" style="justify-self:start">Zapisz</button></form>
  <section class="blok"><h2>Dropbox</h2>${PODGLAD?'<p>W podglądzie Dropbox jest wyłączony. Działa w wersji instalowanej na iPadzie i iPhonie.</p>':dbx?.r?`<p id="sync">${esc(stanSync||'Połączony')}</p><div class="rz" style="margin-top:12px"><button data-a="sync">Synchronizuj teraz</button><button class="link zle" data-a="rozlacz">Odłącz to urządzenie</button></div>`
   :`<div class="stos"><p>Aplikacja dostanie dostęp tylko do własnego folderu.</p>${pole('d-k','Klucz aplikacji (App key)',dbx?.k||window.KLUCZ||'')}<button class="gl" data-a="dbx1" style="justify-self:start">1. Otwórz Dropboxa</button><div id="dl"></div>${pole('d-c','Kod z Dropboxa','','text','autocomplete="off"')}<button data-a="dbx2" style="justify-self:start">2. Połącz</button></div>`}</section>
  <section class="blok"><h2>Kopia danych</h2><div class="rz"><button data-a="import">Wczytaj plik</button>${PODGLAD?'':'<button data-a="eksport">Zapisz kopię</button>'}</div></section>`;
// Przycisk jest szary i opisany, dopóki nie ma czego zapisać
let wzor={};
const odcisk=f=>JSON.stringify([...f.elements].filter(e=>e.id).map(e=>e.type==='checkbox'?e.checked:e.value));
function wylacz(b,czemu,opis=1){if(!b)return;b.disabled=!!czemu;if(!opis)return;let p=b.nextElementSibling;if(!p?.classList.contains('czemu')){p=document.createElement('span');p.className='czemu cichy';b.after(p)}p.textContent=czemu||'';p.hidden=!czemu}
function aktywne(){
  for(const f of document.querySelectorAll('main form')){const b=f.querySelector('button.gl'),zle=[...f.querySelectorAll('[required]')].find(e=>!e.value.trim()||e.inputMode==='decimal'&&!(licz(e.value)>0));
    wylacz(b,zle?'Uzupełnij: '+(zle.closest('label')?.querySelector('span')?.textContent||'pole').replace(', zł','').toLowerCase():['fm','fwl','fu','fw','fmw','fl','fpc','fpo','fte'].includes(f.id)&&odcisk(f)===wzor[f.id+f.dataset.id]?'Nic jeszcze nie zmieniono':f.id==='fk'&&!(licz($('#k-kw').value)>0)?'Uzupełnij: kwota':'')}
  if($('#d-k')){wylacz($('[data-a=dbx1]'),/^[a-z0-9]{8,}$/i.test($('#d-k').value.trim())?'':'Najpierw wpisz klucz aplikacji');wylacz($('[data-a=dbx2]'),!dbx?.ver?'Najpierw krok 1':$('#d-c').value.trim()?'':'Wklej kod z Dropboxa')}
}
document.addEventListener('toggle',e=>{if(/^d(Pod|Rok|P-.+)$/.test(e.target.id))W[e.target.id]=e.target.open?1:0},true);
document.addEventListener('input',aktywne);document.addEventListener('change',aktywne);
function rysuj(){
  const tr=scrollY;$('main').innerHTML=(E[W.ek]||E.roz)();
  document.querySelectorAll('nav button').forEach(b=>b.dataset.e===(W.ek==='prz'&&matchMedia('(max-width:760px)').matches?'wp':W.ek)?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  $('nav [data-e=ter]')?.classList.toggle('kropka',terminy().some(t=>t.d&&t.d<dzis()));
  if(W.nowe){przelicz();for(const[k,u]of Object.entries(zdjecia))podgladZdj(k,u.url)}
  wzor={};document.querySelectorAll('main form').forEach(f=>wzor[f.id+f.dataset.id]=odcisk(f));aktywne();
  scrollTo(0,W.gora?0:tr);W.gora=0}
const idz=o=>{W={gora:1,...o};rysuj()};
function podgladZdj(k,url){const c=$('#z-'+k);if(c)c.innerHTML=`<img class="zdj" style="margin-top:8px" alt="Zdjęcie licznika" src="${url}">`}
async function zmniejsz(f){const b=await createImageBitmap(f,{imageOrientation:'from-image'}),s=Math.min(1,1600/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*s;c.height=b.height*s;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return new Promise(o=>c.toBlob(o,'image/jpeg',.82))}
const potwierdz=(id,f)=>{if(W.pot===id){W.pot=null;f();rysuj()}else{W.pot=id;rysuj()}};
const A={
 rz(){W.rz=W.rz?0:1;rysuj()},
 ekran:d=>idz({ek:d.e}), idz:d=>idz({ek:d.e,id:d.id}), otworz:d=>idz({ek:W.ek,id:d.id}),
 wroc(){W.nowe||W.edycja?idz({ek:W.ek,id:W.id}):idz({ek:W.ek})},
 rozC(){zdjecia={};szkic[W.id]={d:dzis(),odcz:{},cie:1};idz({...W,nowe:1,r:null})}, bezC(){const f=szkic[W.id];delete f.cie;delete f.cieK;f.sms=null;rysuj()},
 nowe(){zdjecia={};if(szkic[W.id]?.id)delete szkic[W.id];idz({...W,nowe:1,r:null})}, pokaz:d=>idz({...W,r:d.id,gora:1}), cala(){W.cala=1;rysuj()},
 popraw(d){const r=S.r[d.id];zdjecia={};szkic[r.m]=kopia(r.f||{d:r.d,odcz:{}});szkic[r.m].id=r.id;idz({ek:'roz',id:r.m,nowe:1})},
 usunR:d=>potwierdz(d.id,()=>{usun('r',d.id);W.r=null}), usunP:d=>potwierdz(d.id,()=>usun('p',d.id)), usunC:d=>potwierdz(d.id,()=>{const k=S.c[d.id].kl;S.c[d.id]={id:d.id,del:1,kl:k,u:Date.now()};zapisz()}), ter(d){W.ter=W.ter===d.id?null:d.id;rysuj()}, usunT:d=>potwierdz(d.id,()=>usun('t',d.id)), usunH:d=>potwierdz(d.id,()=>usun('h',d.id)), pozed:d=>idz({ek:'poz',ed:d.id}), usunK:d=>potwierdz(d.id,()=>usun('k',d.id)),
 zapl(d){const r=kopia(S.r[d.id]);r.zapl=r.zapl?null:dzis();wpisz('r',r);rysuj()},
 async kopiuj(d){const e=document.getElementById(d.z);try{await navigator.clipboard.writeText(e.value??e.textContent);dymek('Skopiowane')}catch{const x=document.createElement('textarea');x.value=e.value??e.textContent;x.style.cssText='position:fixed;opacity:0';document.body.append(x);x.select();let k=false;try{k=document.execCommand('copy')}catch{}x.remove();dymek(k?'Skopiowane':'Nie udało się skopiować. Zaznacz tekst ręcznie.')}},
 async zapiszR(){const m=S.m[W.id],f=szkic[m.id],w=policz(m,f);if(!f.d)return dymek('Podaj datę');if(w.brak.length)return dymek('Uzupełnij: '+w.brak.join(', '));
  const st=f.id&&S.r[f.id],id=f.id||nid(),foto=[...(st?.foto||[])];
  try{for(const[k,z]of Object.entries(zdjecia)){const s=`/zdjecia/${m.id}/${f.d}-${k}-${nid()}.jpg`;await plikDodaj(s,z.blob);foto.push(s)}}catch{dymek('Nie zapisano zdjęcia')}
  const fk0=licz(f.fakt),fk=fk0==null?null:Math.round(fk0);const cz=kopia(f);delete cz.id;
  wpisz('r',{id,m:m.id,d:f.d,stan:w.stan,poz:w.poz,suma:w.suma,sms:f.sms??sms(m,f.d,w),nowe:1,zapl:st?.zapl||null,f:cz,...(fk!=null&&m.ryczalt?{fakt:fk}:{}),...(foto.length?{foto}:{})});
  delete szkic[m.id];zdjecia={};idz({ek:'roz',id:m.id,r:id});dymek('Rozliczenie zapisane')},
 edytuj(){idz({...W,edycja:1})}, wed(d){W.wed=d.id;W.wmo=null;rysuj()}, wmo(d){W.wmo=d.id||null;W.wed=null;rysuj();const i=$('#fmw input');if(i){i.focus();i.select()}},
 async plik(d){const o=PODGLAD?null:window.open('','_blank');try{const u=await plikUrl(d.p);if(o)o.location=u;else{const i=document.createElement('img');i.className='zdj';i.src=u;$('main').append(i);i.scrollIntoView()}}catch(e){o?.close();dymek(e.message)}},
 import(){const i=polePliku();i.accept='.json,application/json';i.onchange=async()=>{try{const j=JSON.parse(await i.files[0].text());if(j?.v!==1||!j.m||!j.r)throw 0;S=scal(S,j);zapisz();idz({ek:'roz'});dymek('Dane wczytane')}catch{dymek('To nie jest plik z danymi tej aplikacji')}finally{i.remove()}};i.click()},
 eksport(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`inwestycje-kopia-${dzis()}.json`;a.click()},
 async dbx1(){const k=$('#d-k').value.trim();if(!/^[a-z0-9]{8,}$/i.test(k))return dymek('Wpisz klucz aplikacji');const o=window.open('','_blank'),u=await dbxStart(k);aktywne();if(o)o.location=u;else $('#dl').innerHTML=`<a href="${esc(u)}" target="_blank" rel="noopener">Otwórz stronę Dropboxa</a>`},
 async dbx2(){const c=$('#d-c').value.trim();if(!dbx?.ver||!c)return dymek('Najpierw otwórz Dropboxa i skopiuj kod');try{await token({grant_type:'authorization_code',code:c,code_verifier:dbx.ver});dymek('Połączone');await sync();rysuj()}catch(e){dymek(e.message)}},
 mc(d){W.mc=d.m;W.cze=null;rysuj()}, rok(d){W.rok=W.rok===d.r?null:d.r;rysuj()}, cze(d){W.cze=d.id;rysuj()}, odepnij:d=>potwierdz(d.id,()=>{const w=kopia(S.w[d.id]);w.m=null;wpisz('w',w)}),
 wyciag(){const i=polePliku();i.accept='.csv,.txt,text/csv,text/plain';i.onchange=async()=>{const b=await i.files[0].arrayBuffer();let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{t=new TextDecoder('windows-1250').decode(b)}
  const l=wyciag(t);if(!l)return dymek('Nie rozpoznaję tego pliku. Potrzebny jest CSV z kolumnami daty i kwoty.');let n=0;
  const o=przyjmij(l),pd=podatkiW(l.wyd);idz({ek:'wp',mc:l.map(mcW).sort().at(-1)||null});W.wyn=[`Nowe wpływy z najmu: ${o.nowe}`,pd&&`Podatek od najmu, nowe wpłaty: ${pd}`,o.pozy&&`Dopisane do pożyczki: ${o.pozy}`,o.kos&&`Koszty niewynajmowanego mieszkania: ${o.kos}`,o.pom&&`Pominięte, bo nie wyglądają na najem: ${o.pom}`,o.znane&&`Były już wcześniej: ${o.znane}`].filter(Boolean);rysuj();dymek(o.nowe||o.pozy||o.kos||pd?'Wyciąg wczytany':'Te wpływy już tu są')};i.click()},
 sync, rozlacz(){dbx=null;localStorage.removeItem(DB);rysuj();dymek('Odłączone. Dane zostały na tym urządzeniu.')}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&b.type!=='checkbox')A[b.dataset.a]?.(b.dataset)});
document.addEventListener('input',e=>{const t=e.target,f=szkic[W.id];if(!W.nowe||!f)return;
  if(t.dataset.k)f.odcz[t.dataset.k]=t.value;else if(t.id==='fakt')f.fakt=t.value;else if(t.id==='fd')f.d=t.value;else if(t.id==='fe')f.extra=t.value;else if(t.id==='fck')f.cieK=t.value;else if(t.id==='fen')f.extraN=t.value;
  else if(t.id==='tsms'){f.sms=t.value;return}else if(t.id.startsWith('s-'))(f.start??={})[t.id.slice(2)]=t.value;else return;f.sms=null;przelicz()});
document.addEventListener('change',async e=>{const t=e.target,f=szkic[W.id];
  if(t.dataset.dr){const id=t.dataset.dr+'-'+t.dataset.mc;if(t.checked)wpisz('z',{id,m:t.dataset.dr,mc:t.dataset.mc,d:dzis()});else usun('z',id);return rysuj()}
  if(t.dataset.a==='zapl')return A.zapl(t.dataset);
  if(t.dataset.w&&t.value){const w=kopia(S.w[t.dataset.w]);if(t.value==='-')w.pom=1;else w.m=t.value;wpisz('w',w);const kk=ktoK(w);if(kk)for(const x of zyw(S.w))if(!x.m&&!x.pom&&ktoK(x)===kk)wpisz('w',{...x,...(w.pom?{pom:1}:{m:w.m})});for(const x of zyw(S.w))if(!x.m&&!x.pom){const g=zgadnij(x);if(g)wpisz('w',{...x,...(g==='-'?{pom:1}:{m:g})})}oznacz();return rysuj()}
  if(t.dataset.f&&t.files[0]){try{const b=await zmniejsz(t.files[0]);const u=URL.createObjectURL(b);zdjecia[t.dataset.f]={blob:b,url:u};podgladZdj(t.dataset.f,u);$('#o-'+t.dataset.f)?.focus()}catch{dymek('Nie mogę odczytać tego zdjęcia')}return}
  if(t.id==='dok'&&t.files[0]){const p=t.files[0],id=nid(),s=`/umowy/${W.id}/${id}-${p.name.replace(/[\\/:*?"<>|]/g,'_')}`;try{await plikDodaj(s,p);wpisz('p',{id,m:W.id,n:p.name,sciezka:s,d:dzis()});rysuj();dymek(dbx?.r?'Plik dodany':'Plik czeka na tym urządzeniu na połączenie z Dropboxem')}catch{dymek('Nie zapisano pliku')}return}
  if(!W.nowe||!f)return;
  if(t.dataset.nl){(f.nowyLicz??={})[t.dataset.nl]=t.checked;f.sms=null;rysuj()}else if(t.dataset.b){(f.bez??={})[t.dataset.b]=!t.checked;f.sms=null;przelicz()}else if(t.id==='fcz'){f.czynsz=t.checked;f.sms=null;przelicz()}});
document.addEventListener('submit',e=>{e.preventDefault();const v=i=>document.getElementById(i)?.value.trim()??'',id=e.target.dataset.id;
  if(e.target.id==='fk'){const k=licz(v('k-kw'));if(!(k>0))return dymek('Podaj kwotę');wpisz('k',{id:nid(),m:id,t:v('k-t'),kw:gr(k),d:v('k-d'),uw:v('k-uw')})}
  if(e.target.id==='fpc'){const w=kopia(S.w[id]),k=licz(v('pc-cz'));if(k==null||k<0||k>w.kw)return dymek('Podaj kwotę od 0 do '+zl(w.kw));w.cz=gr(k);delete w.spr;wpisz('w',w);W.cze=null;W.dPod=1;dymek('Zapisane')}
  if(e.target.id==='fc'){const k=licz(v('c-kw'));if(!(k>0))return dymek('Podaj kwotę');wpisz('c',{id:nid(),m:id,n:v('c-n'),kw:gr(k),d:v('c-d'),op:v('c-op')});dymek('Dodane')}
  if(e.target.id==='fwl'){const m=kopia(S.m[W.id]);Object.assign(m,{opis:v('q-opis'),kw:v('q-kw'),wlOd:v('q-od'),slk:v('q-slk'),dop:v('q-dop')});if($('#q-wl').checked)m.wl=0;wpisz('m',m);W.edycja=0;dymek('Zapisane')}
  if(e.target.id==='fh'){const k=licz(v('h-kw'));if(!(k>0))return dymek('Podaj kwotę');wpisz('h',{id:nid(),l:id,t:v('h-t'),kw:gr(k),d:v('h-d'),op:v('h-op')});dymek('Dodane')}
  if(e.target.id==='fl'){const x={...(S.l[id]||{id:nid()})},c=licz(v('l-kw'));if(!(c>0))return dymek('Podaj wypłaconą kwotę');Object.assign(x,{n:v('l-n'),kw:gr(c),d:v('l-d'),kwn:v('l-kwn'),st:v('l-st'),na:v('l-na')});
   for(const k of['gl','ods','dz','zas'])x[k]=licz(v('l-'+k));if(x.gl&&!x.na)return dymek('Podaj, na jaki dzień jest ta należność');wpisz('l',x);W={ek:'poz',gora:1};dymek('Zapisane')}
  if(e.target.id==='fw'){const m=kopia(S.m[id]),r=licz(v('w-r'));if(r&&(r<1995||r>new Date().getFullYear()))return dymek('Rok zakupu od 1995 do dziś');const c=licz(v('w-c'));if(c!==m.zakC){delete m.zakOp;delete m.zakUw}m.zakC=c;m.zakR=r;const nw=licz(v('w-w'))||m.wart;if(nw!==m.wart)delete m.wartUw;m.wart=nw;wpisz('m',m);W.wed=null}
  if(e.target.id==='fmw'){const t=v('w-m').trim(),mo=licz(t);if(t&&!(mo>0))return dymek('Podaj kwotę');const m=kopia(S.m[id]);m.moja=mo||null;m.mojaD=mo?dzis():'';wpisz('m',m);W.wmo=null;dymek('Zapisane')}
  if(e.target.id==='fpo'){const m=kopia(S.m[id]);m.polDo=v('po-d');m.polU=v('po-u');delete m.polOk;wpisz('m',m);W.ter=null;dymek('Zapisane')}
  if(e.target.id==='fte'){wpisz('t',{id:id||nid(),n:v('te-n'),d:v('te-d'),op:v('te-op')});W.ter=null;dymek('Zapisane')}
  if(e.target.id==='fu'){const z=licz(v('u-zw')),i=licz(v('u-infl'));if(!(z>0)||i==null)return dymek('Sprawdź liczby');S.ust={...S.ust,zw:z,infl:i,podpis:v('u-podpis'),u:Date.now()};zapisz();dymek('Zapisane')}
  if(e.target.id==='fm'){const m=kopia(S.m[W.id]),nn=v('e-najemca').trim(),nowyN=nn&&nn!==(m.najemca||'').trim();let zalN='';if(m.potr&&!m.potr.do&&v('e-najemca').trim()!==(m.najemca||'').trim())m.potr={...m.potr,do:dzis().slice(0,7)};for(const k of['najemca','tel','email','umOd','umDo','kw','dop'])m[k]=v('e-'+k);m.czynsz=licz(v('e-czynsz'))||0;m.czKonto=licz(v('e-czKonto'));m.druga=v('e-druga');m.narOd=v('e-narOd').slice(0,7);m.termin=licz(v('e-termin'));m.jez=v('e-jez');m.arch=$('#e-arch').checked?1:0;if($('#e-wl').checked){m.wl=1;m.arch=0;m.wlOd=dzis()}
   const st=[];for(let i=0;i<=m.stale.length;i++){const n=v('sn-'+i),k=licz(v('sk-'+i));if(n&&k==null)return dymek('Podaj kwotę: '+n);if(n)st.push({n,kw:gr(k),...(m.stale[i]?.zal?{zal:1}:{}),...(($('#so-'+i)?v('so-'+i).slice(0,7):m.stale[i]?.od)?{od:$('#so-'+i)?v('so-'+i).slice(0,7):m.stale[i].od}:{}),...(v('sd-'+i)?{do:v('sd-'+i).slice(0,7)}:{})})}
   if(nowyN)for(const s of st){const p=m.stale.find(x=>x.zal);if(s.zal&&s.od===p?.od&&s.do===p?.do){Object.assign(s,lato(dzis().slice(0,7)));m.zalOd=dzis();zalN=`. Zaliczka na ciepło: ${mies(s.od+'-01')} – ${mies(s.do+'-01')}`}}
   m.stale=st;
   for(const x of m.med){const s=licz(v('st-'+x.k));if(!(s>0))return dymek('Sprawdź stawkę: '+x.n);if(x.k==='zw'){if(s!==S.ust.zw)S.ust={...S.ust,zw:s,u:Date.now()}}else x.s=s}
   wpisz('m',m);W.edycja=0;dymek('Zapisane'+zalN)}
  document.activeElement?.blur();rysuj()});
window.claude?.hot?.snapshot(()=>({W,szkic}));
rysuj(); // od razu, bez czekania na cokolwiek
let ruszone=false;for(const z of ['pointerdown','keydown','input'])addEventListener(z,()=>ruszone=true,{once:true,capture:true});
const go=d=>{if(d?.W&&!ruszone){W=d.W;szkic=d.szkic||{};rysuj()}};
window.claude?.hot?.ready?.(go);
if(dbx?.r)sync();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});addEventListener('online',()=>sync());
if(!PODGLAD&&'serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
if(!PODGLAD)navigator.storage?.persist?.();
}
