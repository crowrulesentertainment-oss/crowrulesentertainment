/* CrowRules Universal Notifications V5 — Intelligence */
(()=>{"use strict";
const wait=()=>window.CrowRulesAuth?.ready?init():setTimeout(wait,50);
const esc=v=>String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const css=()=>{if(document.getElementById("crn-css"))return;const s=document.createElement("style");s.id="crn-css";s.textContent=String.raw`
#crn{position:fixed;right:18px;top:76px;z-index:100000;font:14px system-ui,sans-serif;color:#fff}#crn button{font:inherit}.crn-trigger{display:flex;align-items:center;gap:8px;border:1px solid #ffffff22;border-radius:13px;background:#090c14ee;color:#fff;padding:9px 12px;cursor:pointer;box-shadow:0 10px 35px #0008}.crn-badge{min-width:18px;padding:2px 6px;border-radius:99px;background:#e14bff;text-align:center;font-size:11px}.crn-panel{display:none;position:absolute;right:0;top:52px;width:min(460px,calc(100vw - 28px));max-height:calc(100vh - 85px);overflow:auto;background:#090c14f8;border:1px solid #ffffff1d;border-radius:17px;box-shadow:0 20px 60px #000b;backdrop-filter:blur(16px)}.crn-panel.open{display:block}.crn-head{padding:14px 16px;border-bottom:1px solid #ffffff12}.crn-head-row{display:flex;justify-content:space-between;align-items:center}.crn-head b{font-size:15px}.crn-summary{font-size:11px;opacity:.6;margin-top:4px}.crn-tabs{display:flex;gap:6px;padding:9px;border-bottom:1px solid #ffffff12;overflow:auto}.crn-tabs button,.crn-actions button{flex:1;white-space:nowrap;border:1px solid #ffffff12;background:#ffffff08;color:#fff;border-radius:8px;padding:7px;cursor:pointer}.crn-list{padding:9px}.crn-group{margin:0 0 9px}.crn-group-title{font-size:10px;text-transform:uppercase;letter-spacing:.12em;opacity:.5;padding:7px 5px}.crn-item{display:block;padding:11px;border-radius:11px;text-decoration:none;color:#fff;border:1px solid transparent}.crn-item:hover{background:#ffffff08;border-color:#ffffff12}.crn-item.unread{background:#ffffff0b}.crn-item.high{border-left:3px solid #e14bff}.crn-title{font-weight:700}.crn-body{font-size:12px;opacity:.72;margin-top:3px}.crn-meta{font-size:10px;opacity:.5;margin-top:5px}.crn-empty{padding:24px;text-align:center;opacity:.6}.crn-actions{padding:10px;border-top:1px solid #ffffff12;display:flex;gap:7px}.crn-actions button{padding:8px}@media(max-width:720px){#crn{left:10px;right:10px;top:66px}.crn-panel{left:0;right:0;width:auto}}
`;document.head.appendChild(s)};
async function init(){
 css();const db=window.CrowRulesAuth.client;let session=(await db.auth.getSession()).data.session;
 let root=document.getElementById("crn");if(!root){root=document.createElement("div");root.id="crn";document.body.appendChild(root)}
 let personal=[],broadcasts=[],filter="all",busy=false,reads=new Set();
 const localKey="cr_universal_broadcast_reads_v1";
 const localReads=()=>{try{return new Set(JSON.parse(localStorage.getItem(localKey)||"[]"))}catch(_){return new Set()}};
 const saveLocalReads=set=>{try{localStorage.setItem(localKey,JSON.stringify([...set].slice(-500)))}catch(_){}};
 const fmt=d=>{const x=new Date(d);return Number.isNaN(x.getTime())?"":x.toLocaleString([],{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})};
 const isRead=x=>x._kind==="broadcast"?reads.has(x.id):!!x.is_read;
 const allItems=()=>[...broadcasts.map(x=>({...x,_kind:"broadcast",type:"announcement",division:x.division||"CrowRules Network",priority:x.priority||50})),...personal.map(x=>({...x,_kind:"personal"}))].sort((a,b)=>Number(b.priority||0)-Number(a.priority||0)||new Date(b.created_at)-new Date(a.created_at));
 const markRead=async item=>{
  if(item._kind==="broadcast"){reads.add(item.id);if(session){const {error}=await db.from("crowrules_notification_broadcast_reads").upsert({broadcast_id:item.id,user_id:session.user.id,read_at:new Date().toISOString()},{onConflict:"broadcast_id,user_id"});if(error)console.warn("[CrowRules notifications] Receipt failed:",error.message)}else saveLocalReads(reads)}
  else if(session){const {error}=await db.from("crowrules_notifications").update({is_read:true,read_at:new Date().toISOString()}).eq("id",item.id).eq("user_id",session.user.id);if(error)console.warn("[CrowRules notifications] Mark read failed:",error.message)}
 };
 const load=async()=>{
  if(busy)return;busy=true;
  try{const now=new Date().toISOString();const [b,n,rr]=await Promise.all([
   db.from("crowrules_notification_broadcasts").select("id,title,body,severity,priority,division,action_url,created_at,starts_at,ends_at").eq("is_published",true).order("priority",{ascending:false}).order("created_at",{ascending:false}).limit(100),
   session?db.from("crowrules_notifications").select("*").eq("user_id",session.user.id).order("priority",{ascending:false}).order("created_at",{ascending:false}).limit(100):Promise.resolve({data:[],error:null}),
   session?db.from("crowrules_notification_broadcast_reads").select("broadcast_id").eq("user_id",session.user.id):Promise.resolve({data:[],error:null})
  ]);
  if(b.error)throw b.error;if(n.error&&n.error.code!=="42P01")console.warn("[CrowRules notifications] Personal inbox:",n.error.message);
  broadcasts=(b.data||[]).filter(x=>(!x.starts_at||Date.parse(x.starts_at)<=Date.now())&&(!x.ends_at||Date.parse(x.ends_at)>Date.now()));personal=n.data||[];reads=session?new Set((rr.data||[]).map(x=>x.broadcast_id)):localReads();draw();
  }finally{busy=false}
 };
 const card=x=>'<a class="crn-item '+(isRead(x)?"":"unread ")+(Number(x.priority)>=70?"high ":"")+(x.severity==="urgent"?"urgent":"")+'" href="'+esc(x.action_url||"#")+'" '+(!x.action_url?'role="button"':'')+' data-notice-id="'+esc(x.id)+'" data-kind="'+x._kind+'"><div class="crn-title">'+esc(x.title)+'</div><div class="crn-body">'+esc(x.body||"")+'</div><div class="crn-meta">'+esc(x.type||"notification")+' · '+esc(fmt(x.created_at))+(Number(x.priority)>=70?" · Priority":"")+(isRead(x)?" · Read":" · Unread")+'</div></a>';
 const render=()=>{const list=root.querySelector("#crn-list");if(!list)return;let items=allItems();if(filter==="unread")items=items.filter(x=>!isRead(x));if(filter==="high")items=items.filter(x=>Number(x.priority)>=70||["important","urgent"].includes(x.severity));const groups={};items.forEach(x=>(groups[x.division||"CrowRules Network"]??=[]).push(x));list.innerHTML=items.length?Object.entries(groups).map(([name,arr])=>'<div class="crn-group"><div class="crn-group-title">'+esc(name)+'</div>'+arr.map(card).join("")+'</div>').join(""):'<div class="crn-empty">'+(filter==="groups"?"No notification groups yet.":"You are all caught up.")+'</div>';list.querySelectorAll("[data-notice-id]").forEach(a=>a.addEventListener("click",async e=>{e.preventDefault();const href=a.getAttribute("href");const item=allItems().find(x=>x._kind===a.dataset.kind&&x.id===a.dataset.noticeId);if(item&&!isRead(item)){await markRead(item);await load()}if(href&&href!=="#")location.href=href}))};
 const draw=()=>{const items=allItems(),unread=items.filter(x=>!isRead(x)).length,groups=new Set(items.map(x=>x.division||"CrowRules")).size;root.innerHTML='<button class="crn-trigger" id="crn-open">🔔 Notifications '+(unread?'<span class="crn-badge">'+unread+'</span>':'')+'</button><section class="crn-panel" id="crn-panel"><header class="crn-head"><div class="crn-head-row"><b>Universal Notifications</b><span>'+unread+' unread</span></div><div class="crn-summary">'+groups+' active groups · network announcements + personal updates</div></header><nav class="crn-tabs"><button data-filter="all">All</button><button data-filter="unread">Unread</button><button data-filter="high">Priority</button><button data-filter="groups">Groups</button></nav><div class="crn-list" id="crn-list"></div><footer class="crn-actions"><button id="crn-read">Mark all read</button><button id="crn-refresh">Refresh</button><button id="crn-settings">Preferences</button></footer></section>';root.querySelector("#crn-open").onclick=()=>root.querySelector("#crn-panel").classList.toggle("open");root.querySelectorAll(".crn-tabs button").forEach(b=>{b.classList.toggle("active",b.dataset.filter===filter);b.onclick=()=>{filter=b.dataset.filter;render();root.querySelectorAll(".crn-tabs button").forEach(x=>x.classList.toggle("active",x.dataset.filter===filter))}});root.querySelector("#crn-read").onclick=async()=>{for(const item of allItems().filter(x=>!isRead(x)))await markRead(item);if(session)await db.rpc("cr_mark_notifications_read",{p_ids:null});await load()};root.querySelector("#crn-refresh").onclick=load;root.querySelector("#crn-settings").onclick=()=>location.href="https://crowrulesentertainment-oss.github.io/members/settings.html";render()};
 await load();db.channel("cr-universal-notifications-v5").on("postgres_changes",{event:"*",schema:"public",table:"crowrules_notification_broadcasts"},()=>load()).subscribe();if(session)db.channel("cr-personal-notifications-v5-"+session.user.id).on("postgres_changes",{event:"*",schema:"public",table:"crowrules_notifications",filter:"user_id=eq."+session.user.id},()=>load()).subscribe();window.setInterval(load,60000);window.CrowRulesNotifications={refresh:load,markAllRead:async()=>{for(const item of allItems().filter(x=>!isRead(x)))await markRead(item);if(session)await db.rpc("cr_mark_notifications_read",{p_ids:null});await load()}};db.auth.onAuthStateChange((_e,s)=>{session=s;load()})
}

/* Podcasting pages get a division-specific dropdown inside the universal navigation. */
function loadPodcastingNavigation(){
 if(!location.pathname.includes('/podcasting/'))return;
 if(document.querySelector('script[data-crowrules-podcasting-nav]'))return;
 const s=document.createElement('script');
 s.src='https://crowrulesentertainment-oss.github.io/crowrulesentertainment/js/crowrules-podcasting-nav.js?v=1';
 s.defer=true;
 s.dataset.crowrulesPodcastingNav='true';
 document.head.appendChild(s);
}
loadPodcastingNavigation();
wait();
})();