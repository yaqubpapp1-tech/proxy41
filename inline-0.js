
const $=id=>document.getElementById(id);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('nx-'+k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem('nx-'+k,JSON.stringify(v))}catch{}};
let fav=load('fav',[]),recent=load('recent',[]),marks=load('marks',[]);
const btn=(t,f,on)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=f;if(on)b.className='on';return b};
const parse=s=>s.split(';').map(x=>x.split('|'));
let played=load('played',[]),opened=load('opened',[]);
function launch(x){const game=games.includes(x),list=[x.name,...(game?played:opened).filter(n=>n!==x.name)].slice(0,6);if(game){played=list;save('played',list)}else{opened=list;save('opened',list)}draw();
// External destinations open directly in a normal tab; only approved embeds and hosted games use the in-site dialog.
if(x.mode==='external'){window.open(x.url,'_blank','noopener,noreferrer');return}
$('dname').textContent=x.name;$('dext').href=x.page||x.url;$('dstate').textContent='Loading… If it stays blank or refuses to connect, use Open in new tab.';$('dframe').onload=()=>$('dstate').textContent='';$('dframe').src=x.url;$('dlg').showModal()}
const el=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';e.textContent=text||'';return e};
function card(x){const n=x.name,d=el('div','card'),art=el('div','art');art.style.setProperty('--h',[...n].reduce((h,c)=>h+c.charCodeAt(0)*7,0)%360);art.append(el('span','',n[0]));
// Optional artwork: thumbs/<name>.webp. Removed if the file is absent.
const img=el('img');img.alt='';img.loading='lazy';img.onerror=()=>img.remove();img.src='thumbs/'+n.toLowerCase().replace(/ /g,'-')+'.webp';art.append(img);
const row=el('div','row');row.append(btn(x.label||(games.includes(x)?'Play':'Open'),()=>launch(x),true),btn(fav.includes(n)?'★':'☆',()=>{fav=fav.includes(n)?fav.filter(v=>v!==n):[...fav,n];save('fav',fav);draw()}));row.lastChild.ariaLabel='Favorite '+n;
d.append(art,el('b','',n),el('small','',x.cat+'. '+x.desc),row);return d}
function visit(u){recent=[u,...recent.filter(x=>x!==u)].slice(0,6);save('recent',recent);draw()}
function catalog(data,q,c,l){l.replaceChildren(...data.filter(x=>x.name.toLowerCase().includes(q.value.toLowerCase())&&(c.value==='All'||x.cat===c.value)).map(card));if(!l.children.length)l.textContent='No matches.'}
function recents(id,names,data){$(id).replaceChildren(...names.map(n=>data.find(x=>x.name===n)).filter(Boolean).map(x=>btn(x.name,()=>launch(x))));if(!names.length)$(id).textContent='Nothing yet.'}
function draw(){catalog(games,$('gq'),$('gc'),$('gl'));catalog(apps,$('pq'),$('pc'),$('pl'));$('fg').replaceChildren(...games.slice(0,5).map(card));$('fa').replaceChildren(...apps.slice(0,4).map(card));
$('favs').replaceChildren(...[...games,...apps].filter(x=>fav.includes(x.name)).map(card));if(!fav.length)$('favs').textContent='Favorite a game or app to pin it here.';
recents('played',played,games);recents('gplayed',played,games);recents('opened',opened,apps);
$('recent').replaceChildren(...recent.map(u=>btn(u,()=>openIn(u))));$('marks').replaceChildren(...marks.map(u=>btn(u,()=>go(u))))}
for(const[d,c]of[[games,$('gc')],[apps,$('pc')]])['All',...new Set(d.map(x=>x.cat))].forEach(x=>c.add(new Option(x)));
['gq','gc','pq','pc'].forEach(i=>$(i).oninput=draw);
$('dclose').onclick=()=>$('dlg').close();$('dlg').onclose=()=>$('dframe').src='about:blank';
const pages=['Home','Browser','Games','Apps','AI','Music','Appearance'];
function show(p){pages.forEach(x=>{$(x).classList.toggle('on',x===p);$('n'+x).classList.toggle('on',x===p)})}
const icons=['M3 11l9-8 9 8v10H3z','M3 12a9 9 0 1018 0 9 9 0 10-18 0M3 12h18M12 3c4 5 4 13 0 18-4-5-4-13 0-18','M7 8h10a5 5 0 010 10l-3-3h-4l-3 3A5 5 0 017 8M8 11v3M6.500 12.500h3','M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z','M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z','M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0M20 16a3 3 0 11-6 0 3 3 0 016 0','M12 3a9 9 0 100 18c3 0 0-4 3-4h3c5 0 3-14-6-14M7 11h.1M11 7h.1M16 9h.1'];
pages.forEach((p,i)=>{const b=btn('',()=>show(p));b.id='n'+p;b.title=p;b.innerHTML=`<svg viewBox="0 0 24 24"><path d="${icons[i]}"/></svg>${p==='Appearance'?'Themes':p}`;$('nav').append(b)});
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>show(b.dataset.go));
let tracks=[],ti=0;const au=$('au');
function play(i){if(!tracks.length){$('more').hidden=false;return}ti=(i+tracks.length)%tracks.length;URL.revokeObjectURL(au.src);au.src=URL.createObjectURL(tracks[ti]);au.play();$('now').textContent=tracks[ti].name}
$('files').onchange=e=>{tracks=[...e.target.files];$('list').replaceChildren(...tracks.map((f,i)=>btn(f.name,()=>play(i))))};
$('pp').onclick=()=>!au.src?play(0):au.paused?au.play():au.pause();au.onplay=()=>$('pp').textContent='Pause';au.onpause=()=>$('pp').textContent='Play';au.onended=()=>play(ti+1);
$('prev').onclick=()=>play(ti-1);$('next').onclick=()=>play(ti+1);$('vol').oninput=e=>au.volume=e.target.value;$('exp').onclick=()=>$('more').hidden=!$('more').hidden;
au.ontimeupdate=()=>$('seek').value=au.currentTime/au.duration*100||0;$('seek').oninput=e=>{if(au.duration)au.currentTime=e.target.value/100*au.duration};
// name|description|category|background|surface|accent|glow|effect|serif
const themes=`New York — 2:17 AM|Wet asphalt and sodium light.|City|#08090c|#15161c|#e8b65a|#4a3a22|rain
Tokyo — Afterglow|Rose light after the rain.|City|#0d0710|#1d1222|#ee7fb0|#55204a|rain
Siberia — Nightfall|Deep cold and quiet snow.|Weather|#050a14|#0f1a2b|#a8d4f5|#1d3a63|snow
Dark Fantasy — Forgotten Kingdom|Violet dusk and old gold.|Fantasy|#0a0711|#19122a|#cdab62|#38215c|glow|1
London — Rainy District|Slate skies and brick warmth.|City|#0a0d0f|#161c20|#d98c6a|#2c3d46|rain
Seoul — Blue Hour|Cobalt evening over glass.|City|#050918|#0f1730|#6ea2ff|#1b347a|glow
Kyoto — Silent Autumn|Maple red and still air.|Nature|#100806|#21130f|#e57b4f|#5a2214|glow|1
Iceland — Northern Lights|Green light over black rock.|Nature|#030a0e|#0c1a20|#7fe8b5|#0f5a4c|stars
Alps — Winter Retreat|Pale peaks and lodge warmth.|Nature|#0b1017|#18212c|#f0c28b|#3b5470|snow
Abyss — Deep Ocean|Pressure, silence, drifting light.|Nature|#010810|#07192a|#4cc3d9|#07415f|bubbles
Gothic — Cathedral|Wine-dark stone and candlelight.|Fantasy|#0c0608|#1d0e14|#d4788e|#43142a|fog|1
Observatory — Deep Space|A dome open to the stars.|Space|#03050c|#0d1220|#9db4ff|#1b2552|stars
Desert — Last Sunset|The final warm hour.|Nature|#120805|#25130b|#ff9a56|#823a17|none
Monochrome — Studio|Neutral, calm, focused.|Minimal|#0c0c0d|#19191b|#ededed|#333336|none
Winter — Frozen Forest|Silver mist between pines.|Weather|#070b0d|#131b1f|#c3e4e8|#2f464d|snow`.split('\n').map(l=>{const[n,desc,cat,bg,panel,a,sky,fx,serif]=l.split('|');return{n,desc,cat,bg,panel,a,sky,fx,serif,slug:n.split(' — ')[0].toLowerCase().replace(' ','-')}});
const art=t=>`url("themes/${t.slug}.webp"),radial-gradient(ellipse at 75% 15%,${t.sky},transparent 65%),radial-gradient(ellipse at 10% 100%,${t.sky}99,transparent 55%),linear-gradient(${t.bg},${t.bg})`;
let saved=load('look',{n:themes[0].n,dim:70,anim:true}),mine=load('mine',[]),tfav=load('tfav',[]),look={...saved},parts=[],cur2,frame;
const full=n=>({Russia:'Siberia',Paris:'London',Orbit:'Observatory',Dusk:'Desert',Void:'Monochrome',Enchanted:'Kyoto','Retro Internet':'Monochrome'}[n]||n),match=n=>themes.find(t=>t.n===n||t.n.split(' — ')[0]===full(n))||themes[0];
const all=()=>[...themes,...mine.map(m=>({...match(m.base),...m,cat:'Custom'}))];
const still=matchMedia('(prefers-reduced-motion: reduce)');
function show2(){cur2=all().find(t=>t.n===look.n)||match(look.n);const a=look.a||cur2.a,st=document.documentElement.style;
for(const[k,v]of[['--bg',cur2.bg],['--panel',cur2.panel],['--a',a],['--display',cur2.serif?'Cormorant Garamond':'Inter']])st.setProperty(k,v);
const img=(look.wall?`url("${look.wall}"),`:'')+art(cur2);$('scene').style.backgroundImage=`linear-gradient(#0007,#000a),`+img;$('scene').style.opacity=look.dim/100;st.setProperty('--art',art(cur2));if(look.wall)st.setProperty('--art',img);
st.setProperty('--wm',{'new-york':'#f3e6c8',tokyo:'#ff3fa4',siberia:'#cfe8ff','dark-fantasy':'#c9a85c'}[cur2.slug]||a);$('hname').textContent=cur2.n;$('hdesc').textContent=cur2.desc||'';
$('accent').value=a;$('dim').value=look.dim;$('anim').checked=look.anim;
parts=Array.from({length:{rain:110,snow:130,fog:9,none:0}[cur2.fx]??50},()=>({x:Math.random(),y:Math.random(),s:.4+Math.random()}));cancelAnimationFrame(frame);tick()}
function tick(){const c=$('fx'),x=c.getContext('2d'),f=cur2.fx;if(c.width!==innerWidth||c.height!==innerHeight){c.width=innerWidth;c.height=innerHeight}x.clearRect(0,0,c.width,c.height);if(!look.anim||still.matches||f==='none')return;
for(const p of parts){p.y+={rain:.018,snow:.0015,bubbles:-.001,glow:-.0004,fog:0,stars:.0001}[f]*p.s;if(f==='fog')p.x+=.0003*p.s;if(f==='snow')p.x+=Math.sin(p.y*20)*.0004;p.y=(p.y+1)%1;p.x=(p.x+1)%1;const a=p.x*c.width,b=p.y*c.height;
x.globalAlpha=f==='fog'?.04:.55;x.fillStyle=f==='snow'||f==='stars'||f==='fog'?'#fff':cur2.a;
if(f==='rain')x.fillRect(a,b,1,14*p.s);else{x.beginPath();x.arc(a,b,f==='fog'?130*p.s:2*p.s,0,7);x.fill()}}frame=requestAnimationFrame(tick)}
function keep(){if($('pbar').hidden){saved={...look};save('look',saved)}}
function gallery(){const q=$('tq').value.toLowerCase(),cat=$('tc').value;
$('themes').replaceChildren(...all().filter(t=>t.n.toLowerCase().includes(q)&&(cat==='All'||(cat==='Favorites'?tfav.includes(t.n):t.cat===cat))).map(t=>{const d=document.createElement('div');d.className='card';const c=el('div','art preview');c.style.setProperty('--h',0);c.style.background=(t.wall?`url("${t.wall}") center/cover,`:'')+art(t);const b=el('b','',t.n);
d.append(c,b,el('small','',t.cat+'. '+t.desc),btn('Preview and apply',()=>{look={n:t.n,dim:saved.dim,anim:saved.anim,a:t.cat==='Custom'?t.a:undefined,wall:t.wall};$('pname').textContent='Previewing '+t.n;$('pbar').hidden=false;show2()}),btn(tfav.includes(t.n)?'Remove favorite':'Favorite',()=>{tfav=tfav.includes(t.n)?tfav.filter(n=>n!==t.n):[...tfav,t.n];save('tfav',tfav);gallery()}));return d}))}
['All','Favorites','City','Weather','Nature','Fantasy','Space','Minimal','Custom'].forEach(c=>$('tc').add(new Option(c)));
$('tq').oninput=$('tc').onchange=gallery;
$('apply').onclick=()=>{$('pbar').hidden=true;keep()};$('cancel').onclick=()=>{$('pbar').hidden=true;look={...saved};show2()};
$('accent').onchange=e=>{look.a=e.target.value;show2();keep()};$('dim').oninput=e=>{look.dim=+e.target.value;$('scene').style.opacity=look.dim/100;keep()};
$('anim').onchange=e=>{look.anim=e.target.checked;show2();keep()};
$('wall').onchange=async e=>{const f=e.target.files[0];if(!f)return;const i=await createImageBitmap(f),q=Math.min(1,1600/i.width),c=document.createElement('canvas');c.width=i.width*q;c.height=i.height*q;c.getContext('2d').drawImage(i,0,0,c.width,c.height);look.wall=c.toDataURL('image/jpeg',.7);show2();keep()};
$('nowall').onclick=()=>{delete look.wall;show2();keep()};
$('csave').onclick=()=>{const n=$('cname').value.trim();if(!n||themes.some(t=>t.n===n))return;mine=[...mine.filter(m=>m.n!==n),{n,base:cur2.base||cur2.n,a:look.a||cur2.a,wall:look.wall}];save('mine',mine);look.n=n;$('pbar').hidden=true;keep();gallery()};
$('clear').onclick=()=>{['played','opened','fav','recent','marks','look','mine','tfav'].forEach(k=>{try{localStorage.removeItem('nx-'+k)}catch{}});played=[];opened=[];fav=[];recent=[];marks=[];mine=[];tfav=[];saved={n:themes[0].n,dim:70,anim:true};look={...saved};$('pbar').hidden=true;show2();draw();gallery()};
addEventListener('resize',show2);still.onchange=show2;
show2();gallery();
draw();initBrowser();show('Home');
