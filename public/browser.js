let tabs=[{h:[],i:-1,id:1}],t=0,uid=1;const frames=new Map();
const BLOCKS=['google.com','youtube.com','reddit.com','duckduckgo.com','discord.com','github.com','x.com','instagram.com','facebook.com','nytimes.com'];
const cur=()=>tabs[t].h[tabs[t].i]||'';
const blocked=u=>{const h=new URL(u).hostname;return BLOCKS.some(b=>h===b||h.endsWith('.'+b))};
function url(s){s=s.trim();if(!s)return'';if(!/^https?:\/\//i.test(s))s=/^[^\s]+\.[^\s]+$/.test(s)?'https://'+s:'https://duckduckgo.com/?q='+encodeURIComponent(s);try{const u=new URL(s);return u.origin===location.origin&&u.protocol!=='file:'?'':u.href}catch{return''}}
function tabFrame(x){let f=frames.get(x.id);if(!f){f=document.createElement('iframe');f.title='Page';f.sandbox='allow-scripts allow-same-origin allow-forms allow-popups';f.onload=()=>{clearTimeout(f.timer);f.state='';if(tabs[t].id===x.id)status()};frames.set(x.id,f);$('frames').append(f)}return f}
function status(){const u=cur(),f=frames.get(tabs[t].id);$('status').textContent=!u?'':blocked(u)?'':f?.state||'Blank page? The site may block embedding. Use “Open outside”.'}
function render(){const x=tabs[t],u=cur();$('addr').value=u;$('empty').hidden=!!u;const no=!!u&&blocked(u);$('nope').hidden=!no;
if(u){const f=tabFrame(x),want=no?'about:blank':u;if(f.dataset.u!==want){f.dataset.u=want;f.state='Loading…';clearTimeout(f.timer);f.timer=setTimeout(()=>{f.state='This is taking too long. Try Refresh or “Open outside”.';status()},10000);f.src=want}}
frames.forEach((f,id)=>f.hidden=id!==x.id||!u);status();$('back').disabled=x.i<1;$('fwd').disabled=x.i>=x.h.length-1;
$('tabs').replaceChildren(...tabs.map((y,i)=>btn(y.h[y.i]?new URL(y.h[y.i]).hostname:'New tab',()=>{t=i;render()},i===t)),btn('+',()=>{t=tabs.push({h:[],i:-1,id:++uid})-1;render()}),btn('Close tab',()=>{frames.get(tabs[t].id)?.remove();frames.delete(tabs[t].id);tabs.splice(t,1);if(!tabs.length)tabs=[{h:[],i:-1,id:++uid}];t=Math.min(t,tabs.length-1);render()}))}
function go(s){const u=url(s);if(!u)return;const x=tabs[t];x.h=[...x.h.slice(0,x.i+1),u];x.i++;visit(u);render()}
function openIn(s){show('Browser');go(s)}
const outside=()=>cur()&&window.open(cur(),'_blank','noopener');
function initBrowser(){$('hf').onsubmit=e=>{e.preventDefault();openIn($('hq').value)};$('af').onsubmit=e=>{e.preventDefault();go($('addr').value)};
$('back').onclick=()=>{if(tabs[t].i>0){tabs[t].i--;render()}};$('fwd').onclick=()=>{if(tabs[t].i<tabs[t].h.length-1){tabs[t].i++;render()}};
$('ref').onclick=()=>{const f=frames.get(tabs[t].id);if(f)delete f.dataset.u;render()};$('dup').onclick=()=>{t=tabs.push({h:[...tabs[t].h],i:tabs[t].i,id:++uid})-1;render()};
$('mark').onclick=()=>{if(cur()&&!marks.includes(cur())){marks.push(cur());save('marks',marks);draw()}};
$('full').onclick=()=>$('frames').requestFullscreen?.();$('ext').onclick=$('ext2').onclick=outside;render()}
