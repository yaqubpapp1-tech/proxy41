let tabs=[{h:[],i:-1,id:1}],t=0,uid=1;const frames=new Map();
let activeYoutubeMeta='';
let metadataLookupFor='';
let metadataRequestId=0;
const cur=()=>tabs[t].h[tabs[t].i]||'';
function youtubeEmbed(u){
 const host=u.hostname.toLowerCase().replace(/^www\./,'');
 let id='';
 if(host==='youtu.be') id=u.pathname.split('/').filter(Boolean)[0]||'';
 else if(host==='youtube.com'||host==='youtube-nocookie.com'||host.endsWith('.youtube.com')||host.endsWith('.youtube-nocookie.com')){
  if(u.pathname==='/watch') id=u.searchParams.get('v')||'';
  else {const m=u.pathname.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})(?:\/|$)/);if(m)id=m[1]}
 }
 if(id && /^[A-Za-z0-9_-]{11}$/.test(id)){
  const e=new URL('https://www.youtube-nocookie.com/embed/'+id);
  const start=u.searchParams.get('start')||u.searchParams.get('t');
  if(start){const seconds=String(start).match(/^(\d+)(?:s)?$/);if(seconds)e.searchParams.set('start',seconds[1])}
  return e.href;
 }
 return u.href;
}
function blocked(raw){
 const u=new URL(raw),h=u.hostname.toLowerCase();
 if(h==='poki.com'||h.endsWith('.poki.com'))return true;
 if(h==='youtu.be'||h==='youtube.com'||h.endsWith('.youtube.com'))return true;
 if(h==='youtube-nocookie.com'||h.endsWith('.youtube-nocookie.com'))return !/^\/embed\/[A-Za-z0-9_-]{11}$/.test(u.pathname);
 return false;
}
function url(s){s=s.trim();if(!s)return'';if(!/^https?:\/\//i.test(s))s=/^[^\s]+\.[^\s]+$/.test(s)?'https://'+s:'https://duckduckgo.com/?q='+encodeURIComponent(s);try{const u=new URL(s);if(u.origin===location.origin&&u.protocol!=='file:')return'';return youtubeEmbed(u)}catch{return''}}
function getYoutubeVideoId(raw){
 try{
  const u=new URL(raw),h=u.hostname.toLowerCase().replace(/^www\./,'');let id='';
  if(h==='youtu.be')id=u.pathname.split('/').filter(Boolean)[0]||'';
  else if(h==='youtube.com'||h==='youtube-nocookie.com'||h.endsWith('.youtube.com')||h.endsWith('.youtube-nocookie.com')){
   if(u.pathname==='/watch')id=u.searchParams.get('v')||'';
   else {const m=u.pathname.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})(?:\/|$)/);if(m)id=m[1]}
  }
  return /^[A-Za-z0-9_-]{11}$/.test(id)?id:'';
 }catch{return''}
}
function updateYoutubeMetadata(raw){
 const id=getYoutubeVideoId(raw);
 if(!id){activeYoutubeMeta='';metadataLookupFor='';metadataRequestId++;return;}
 if(metadataLookupFor===id)return;
 metadataLookupFor=id;activeYoutubeMeta='Loading video details…';status();
 const requestId=++metadataRequestId;
 fetch('/api/youtube/oembed?url='+encodeURIComponent(raw),{headers:{accept:'application/json'},credentials:'same-origin'})
  .then(async response=>{const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Metadata unavailable');return data;})
  .then(data=>{
   if(requestId!==metadataRequestId||getYoutubeVideoId(cur())!==id)return;
   activeYoutubeMeta=data.title?(data.title+' — '+data.authorName+''):'YouTube video · loaded through the official player';
   status();
  })
  .catch(()=>{
   if(requestId!==metadataRequestId||getYoutubeVideoId(cur())!==id)return;
   activeYoutubeMeta='YouTube official player · video details unavailable';status();
  });
}
function tabFrame(x){let f=frames.get(x.id);if(!f){f=document.createElement('iframe');f.title='Page';f.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.onload=()=>{clearTimeout(f.timer);f.state='';if(tabs[t].id===x.id)status()};frames.set(x.id,f);$('frames').append(f)}return f}
function status(){const u=cur(),f=frames.get(tabs[t].id);$('status').textContent=!u?'':activeYoutubeMeta&&getYoutubeVideoId(u)?activeYoutubeMeta:blocked(u)?'':f?.state||'Blank page? The site may block embedding. Use “Open outside”.'}
function render(){const x=tabs[t],u=cur();$('addr').value=u;$('empty').hidden=!!u;const no=!!u&&blocked(u);$('nope').hidden=!no;
 if(no){const h=new URL(u).hostname.toLowerCase(),p=$('nope').querySelector('p');p.textContent=(h==='poki.com'||h.endsWith('.poki.com'))?'Poki does not provide a general-purpose embedded version of its full website here. Open Poki in a new tab to play.':'YouTube pages cannot be browsed as a full website inside this frame. Paste a video or Shorts link to use the official embedded player, or open YouTube in a new tab.'}
 if(u){updateYoutubeMetadata(u);const f=tabFrame(x),want=no?'about:blank':u;if(f.dataset.u!==want){f.dataset.u=want;f.state='Loading…';clearTimeout(f.timer);f.timer=setTimeout(()=>{f.state='This is taking too long. Try Refresh or “Open outside”.';status()},10000);f.src=want}}
 else{activeYoutubeMeta='';metadataLookupFor='';metadataRequestId++;}
 frames.forEach((f,id)=>f.hidden=id!==x.id||!u);status();$('back').disabled=x.i<1;$('fwd').disabled=x.i>=x.h.length-1;
 $('tabs').replaceChildren(...tabs.map((y,i)=>btn(y.h[y.i]?new URL(y.h[y.i]).hostname:'New tab',()=>{t=i;render()},i===t)),btn('+',()=>{t=tabs.push({h:[],i:-1,id:++uid})-1;render()}),btn('Close tab',()=>{frames.get(tabs[t].id)?.remove();frames.delete(tabs[t].id);tabs.splice(t,1);if(!tabs.length)tabs=[{h:[],i:-1,id:++uid}];t=Math.min(t,tabs.length-1);render()}))}
function go(s){const u=url(s);if(!u)return;const x=tabs[t];x.h=[...x.h.slice(0,x.i+1),u];x.i++;visit(u);render()}
function openIn(s){show('Browser');go(s)}
const outside=()=>cur()&&window.open(cur(),'_blank','noopener');

const CLOUD_SESSION_STORAGE='proxyhub-private-browser-session';
function normalizeRemoteAddress(value){
 let raw=String(value||'').trim();if(!raw)return'';
 if(!/^https?:\/\//i.test(raw))raw='https://'+raw;
 try{const u=new URL(raw);return u.protocol==='https:'?u.href:''}catch{return''}
}
function setUnrestrictedView(authenticated){
 $('unrestrictedLogin').hidden=authenticated;
 $('unrestrictedPanel').hidden=!authenticated;
}
async function checkUnrestrictedAccess(){
 try{
  const response=await fetch('/api/unrestricted/status',{credentials:'same-origin',cache:'no-store'});
  const data=await response.json().catch(()=>({}));
  setUnrestrictedView(!!data.authenticated);
  if(!data.authenticated)$('unrestrictedPassword').value='';
 }catch{$('unrestrictedLoginStatus').textContent='Could not check access. Refresh and try again.'}
}
async function loginUnrestricted(event){
 event.preventDefault();$('unrestrictedLoginStatus').textContent='Checking password…';
 try{
  const response=await fetch('/api/unrestricted/login',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({password:$('unrestrictedPassword').value})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||'Could not unlock browser.');
  $('unrestrictedPassword').value='';$('unrestrictedLoginStatus').textContent='';setUnrestrictedView(true);$('unrestrictedStatus').textContent='Unlocked. Your private browser is ready.';
 }catch(error){$('unrestrictedLoginStatus').textContent=error.message}
}
async function launchUnrestrictedBrowser(event){
 event.preventDefault();
 const destination=normalizeRemoteAddress($('unrestrictedUrl').value);
 if(!destination){$('unrestrictedStatus').textContent='Enter a valid public HTTPS website address.';return}
 const launchButton=$('unrestrictedLaunchForm').querySelector('button[type="submit"]');
 launchButton.disabled=true;$('unrestrictedStatus').textContent='Starting your remote Chromium session…';
 try{
  const response=await fetch('/api/browser/session',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json',accept:'application/json'},body:JSON.stringify({url:destination})});
  const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Browser could not start.');
  sessionStorage.setItem(CLOUD_SESSION_STORAGE,data.sessionId);
  const view=$('unrestrictedLiveView')||document.createElement('iframe');view.id='unrestrictedLiveView';view.title='Private remote browser';view.allow='clipboard-read; clipboard-write; fullscreen';view.allowFullscreen=true;view.referrerPolicy='no-referrer';view.style.cssText='display:block;width:100%;height:min(72dvh,760px);min-height:420px;border:0;border-radius:14px;background:#111;margin-top:14px';view.src=data.liveViewUrl;
  if(!view.isConnected){$('unrestrictedPanel').append(view);const link=document.createElement('a');link.id='unrestrictedOpenExternal';link.href=data.liveViewUrl;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Open remote browser in a new tab';link.className='go';link.style.display='inline-block';link.style.marginTop='10px';$('unrestrictedPanel').append(link)}$('unrestrictedEnd').disabled=false;
  $('unrestrictedStatus').textContent='Remote browser started for '+data.initialUrl+'. End the session when finished.';
 }catch(error){$('unrestrictedStatus').textContent=error.message;if(responseStatus401(error))setUnrestrictedView(false)}
 finally{launchButton.disabled=false}
}
function responseStatus401(error){return /sign in|unauthorized/i.test(error.message)}
async function endUnrestrictedBrowser(){
 const sessionId=sessionStorage.getItem(CLOUD_SESSION_STORAGE);
 if(!sessionId){$('unrestrictedStatus').textContent='No active session is recorded in this tab.';return}
 $('unrestrictedEnd').disabled=true;$('unrestrictedStatus').textContent='Closing remote browser…';
 try{
  const response=await fetch('/api/browser/close',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json',accept:'application/json'},body:JSON.stringify({sessionId})});
  const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Could not close browser session.');
  sessionStorage.removeItem(CLOUD_SESSION_STORAGE);$('unrestrictedStatus').textContent='Remote browser session closed.';
 }catch(error){$('unrestrictedStatus').textContent=error.message;$('unrestrictedEnd').disabled=false}
}
async function logoutUnrestricted(){
 const sessionId=sessionStorage.getItem(CLOUD_SESSION_STORAGE);if(sessionId)await endUnrestrictedBrowser();
 await fetch('/api/unrestricted/logout',{method:'POST',credentials:'same-origin'}).catch(()=>{});
 setUnrestrictedView(false);$('unrestrictedLoginStatus').textContent='Browser locked.';
}
function initUnrestrictedBrowser(){
 $('unrestrictedLoginForm').onsubmit=loginUnrestricted;
 $('unrestrictedLaunchForm').onsubmit=launchUnrestrictedBrowser;
 $('unrestrictedEnd').onclick=endUnrestrictedBrowser;
 $('unrestrictedLogout').onclick=logoutUnrestricted;
 $('unrestrictedEnd').disabled=!sessionStorage.getItem(CLOUD_SESSION_STORAGE);
}

function initBrowser(){$('hf').onsubmit=e=>{e.preventDefault();openIn($('hq').value)};$('af').onsubmit=e=>{e.preventDefault();go($('addr').value)};
 $('back').onclick=()=>{if(tabs[t].i>0){tabs[t].i--;render()}};$('fwd').onclick=()=>{if(tabs[t].i<tabs[t].h.length-1){tabs[t].i++;render()}};
 $('ref').onclick=()=>{const f=frames.get(tabs[t].id);if(f)delete f.dataset.u;render()};$('dup').onclick=()=>{t=tabs.push({h:[...tabs[t].h],i:tabs[t].i,id:++uid})-1;render()};
 $('mark').onclick=()=>{if(cur()&&!marks.includes(cur())){marks.push(cur());save('marks',marks);draw()}};
 $('full').onclick=()=>$('frames').requestFullscreen?.();$('ext').onclick=$('ext2').onclick=outside;initUnrestrictedBrowser();render()}
