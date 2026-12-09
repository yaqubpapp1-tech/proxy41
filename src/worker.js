const json=(d,status=200)=>Response.json(d,{status,headers:{'cache-control':'no-store'}});
export function check(raw,list){let u;try{u=new URL(raw)}catch{return null}
 // Exact-host allowlist: localhost, IPs and internal names never match unless you list them.
 const h=u.hostname;if(u.protocol!=='https:'||u.port||u.username||u.password||/^[\d.]+$|^\[|localhost$|\.(local|internal)$/.test(h))return null;
 return list.includes(h)?u:null}
export default{async fetch(req,env){const q=new URL(req.url);
 if(q.pathname==='/api/health')return json({ok:true});
 if(q.pathname!=='/api/fetch')return q.pathname.startsWith('/api/')?json({error:'Not found'},404):env.ASSETS.fetch(req);
 if(req.method!=='GET')return json({error:'GET only'},405);
 if(!env.ACCESS_KEY||!env.LIMIT)return json({error:'Not configured'},503);
 if(!(await env.LIMIT.limit({key:req.headers.get('cf-connecting-ip')||'x'})).success)return json({error:'Too many requests'},429);
 if(req.headers.get('authorization')!=='Bearer '+env.ACCESS_KEY)return json({error:'Unauthorized'},401);
 const list=(env.ALLOWED_HOSTS||'').split(',');let u=check(q.searchParams.get('url'),list);
 try{for(let i=0;i<4;i++){if(!u)return json({error:'Destination not allowed'},403);
  const r=await fetch(u,{redirect:'manual',signal:AbortSignal.timeout(10000)});
  if(r.status>=300&&r.status<400&&r.headers.get('location')){u=check(new URL(r.headers.get('location'),u).href,list);continue}
  return new Response(r.body,{status:r.status,headers:{'content-type':r.headers.get('content-type')||'text/plain','content-security-policy':'sandbox',"x-content-type-options":'nosniff','cache-control':'no-store'}})}
  return json({error:'Too many redirects'},502)}catch{return json({error:'Upstream request failed'},502)}}};
