(() => {
"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=n=>Number(n||0).toLocaleString();
const dt=v=>v?new Intl.DateTimeFormat("en-US",{timeZone:"America/Los_Angeles",month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"}).format(new Date(v)):"—";
const dayKey=v=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(v));
const statusLabel=v=>String(v||"planned").replaceAll("_"," ");
let ctx=null,events=[],live=[],divisions=[],roadmap=[],timer=null,editingRoadmapId=null,lastRange=7;
const DIVISION_LABELS={"company":"Company website","crowrulesentertainment":"Company website","podcasting":"Podcasting","tacoma-nights":"Tacoma Nights","tacomanights":"Tacoma Nights","back-deck-live":"Back Deck Live","backdecklive":"Back Deck Live","productions":"CrowRules Productions","crowrules-tv":"CrowRules TV","crowrules-plus":"CrowRules+","memorials":"CrowRules Memorials","dreamscapes":"CrowRules Dreamscapes","student-podcast":"Student Podcast","studentpodcast":"Student Podcast","tacoma-community-hub":"Tacoma Community Hub","tacoma":"Tacoma Community Hub"};
function db(){return ctx?.client}
function optOut(){try{return localStorage.getItem("cr_analytics_opt_out")==="1"}catch(_){return false}}
function setStatus(id,text){const el=$(id);if(el)el.textContent=text}
function uniqueSessions(rows){return new Set(rows.map(x=>x.session_id).filter(Boolean)).size}
function uniqueVisitors(rows){return new Set(rows.map(x=>x.metadata?.visitor_id).filter(Boolean)).size}
function isInternalPage(path){return String(path||"").toLowerCase().split("/").some(part=>["admin","admin.html","recruitment-admin","recruitment-admin.html","control-room","control-room.html","remote-host-admin.html","remote-host-operations.html","production-center.html","producer.html","episode-planner.html","crew-chat.html","upload.html","insights.html"].includes(part))}
function dedupeViews(rows){
 const seen=new Map(),out=[];
 rows.filter(x=>/^(page_view|pageview)$/i.test(x.event_name||"")).sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)).forEach(x=>{
  const key=[x.session_id||("event-"+(x.id||Math.random())),x.property||"",x.page_url||"/"].join("|"),t=new Date(x.created_at).getTime(),prior=seen.get(key);
  if(!x.session_id||prior==null||t-prior>30000){out.push(x);if(x.session_id)seen.set(key,t)}
 });
 return out;
}
function pathLabel(p){try{return decodeURIComponent(String(p||"/").split("?")[0]).replace(/\/+$/,"")||"/"}catch(_){return String(p||"/")}}
async function loadAnalytics(){
 const range=$("#ccRange")?.value||"7",allTime=range==="all",days=allTime?0:Number(range);lastRange=allTime?"all":days;
 const since=allTime?null:new Date(Date.now()-days*86400000).toISOString();
 const rows=[];let error=null;
 for(let start=0;start<100000;start+=1000){
  let query=db().from("analytics_events").select("id,session_id,property,page_url,event_name,created_at,metadata").in("event_name",["page_view","pageview"]).neq("property","podcasting").order("created_at",{ascending:true}).range(start,start+999);
  if(since)query=query.gte("created_at",since);
  const result=await query;
  if(result.error){error=result.error;break}
  rows.push(...(result.data||[]));if((result.data||[]).length<1000)break;
 }
 if(error)throw error;
 const legacyRows=[];let legacyError=null;
 for(let start=0;start<50000;start+=1000){
  let query=db().from("tacoma_nights_page_views").select("page_path,session_hash,created_at").order("created_at",{ascending:true}).range(start,start+999);
  if(since)query=query.gte("created_at",since);
  const result=await query;
  if(result.error){legacyError=result.error;break}
  legacyRows.push(...(result.data||[]));if((result.data||[]).length<1000)break;
 }
 if(legacyError)throw new Error("Legacy Tacoma Nights history could not be loaded: "+legacyError.message);
 const visitorSessions=new Map(),legacy=legacyRows.slice().sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)).map(x=>{
  const visitor=String(x.session_hash||"").trim(),time=new Date(x.created_at).getTime();let state=visitorSessions.get(visitor);
  if(!state||time-state.last>30*60*1000){state={last:time,index:(state?.index||0)+1};visitorSessions.set(visitor,state)}else state.last=time;
  return {id:"legacy-tn-"+visitor+"-"+time,session_id:visitor?("legacy-tn-"+visitor+"-"+state.index):null,event_name:"page_view",property:"tacoma-nights",page_url:x.page_path,created_at:x.created_at,metadata:{visitor_id:visitor,source:"legacy-tacoma-nights-page-views"}};
 });
 const hubRows=[];let hubError=null;
 for(let start=0;start<100000;start+=1000){
  let query=db().from("hub_page_views").select("session_id,page_path,viewed_at").order("viewed_at",{ascending:true}).range(start,start+999);
  if(since)query=query.gte("viewed_at",since);
  const result=await query;
  if(result.error){hubError=result.error;break}
  hubRows.push(...(result.data||[]));if((result.data||[]).length<1000)break;
 }
 if(hubError)throw new Error("Tacoma Community Hub page history could not be loaded: "+hubError.message);
 const hub=hubRows.map(x=>({id:"hub-"+x.session_id+"-"+x.viewed_at,session_id:x.session_id?String(x.session_id):null,event_name:"page_view",property:"tacoma-community-hub",page_url:x.page_path,created_at:x.viewed_at,metadata:{source:"hub-page-views"}}));
 const homeRows=[];let homeError=null;
 for(let start=0;start<50000;start+=1000){
  let query=db().from("tn_homepage_views").select("visitor_id,page_path,created_at").order("created_at",{ascending:true}).range(start,start+999);
  if(since)query=query.gte("created_at",since);
  const result=await query;
  if(result.error){homeError=result.error;break}
  homeRows.push(...(result.data||[]));if((result.data||[]).length<1000)break;
 }
 if(homeError)throw new Error("Tacoma Nights homepage history could not be loaded: "+homeError.message);
 const homePaths=new Set(homeRows.map(x=>pathLabel(x.page_path)));
 const home=homeRows.map(x=>({id:"tn-home-"+x.visitor_id+"-"+x.created_at,session_id:x.visitor_id?("tn-home-"+String(x.visitor_id)):null,event_name:"page_view",property:"tacoma-nights",page_url:x.page_path,created_at:x.created_at,metadata:{visitor_id:x.visitor_id?("tn-home-"+String(x.visitor_id)):"",source:"tn-homepage-views"}}));
 const productionRows=[];let productionError=null;
 for(let start=0;start<50000;start+=1000){
  let query=db().from("tn_production_page_views").select("visitor_id,page_path,created_at").order("created_at",{ascending:true}).range(start,start+999);
  if(since)query=query.gte("created_at",since);
  const result=await query;
  if(result.error){productionError=result.error;break}
  productionRows.push(...(result.data||[]));if((result.data||[]).length<1000)break;
 }
 if(productionError)throw new Error("Tacoma Nights production page history could not be loaded: "+productionError.message);
 const knownTnPaths=new Set(rows.filter(x=>x.property==="tacoma-nights").map(x=>pathLabel(x.page_url)));
 const prodVisitorSessions=new Map(),production=productionRows.filter(x=>!knownTnPaths.has(pathLabel(x.page_path))&&!homePaths.has(pathLabel(x.page_path))).sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)).map(x=>{
  const visitor=String(x.visitor_id||"").trim(),time=new Date(x.created_at).getTime();let state=prodVisitorSessions.get(visitor);
  if(!state||time-state.last>30*60*1000){state={last:time,index:(state?.index||0)+1};prodVisitorSessions.set(visitor,state)}else state.last=time;
  return {id:"tn-prod-"+visitor+"-"+time,session_id:visitor?("tn-prod-"+visitor+"-"+state.index):null,event_name:"page_view",property:"tacoma-nights",page_url:x.page_path,created_at:x.created_at,metadata:{visitor_id:visitor?("tn-prod-"+visitor):"",source:"tn-production-page-views"}};
 });
 const podcastRows=[];let podcastError=null;
 for(let start=0;start<100000;start+=1000){
  let query=db().from("podcasting_page_view_events").select("visitor_id,session_id,page_path,created_at").order("created_at",{ascending:true}).range(start,start+999);
  if(since)query=query.gte("created_at",since);
  const result=await query;
  if(result.error){podcastError=result.error;break}
  podcastRows.push(...(result.data||[]));if((result.data||[]).length<1000)break;
 }
 if(podcastError)throw new Error("Podcasting page history could not be loaded: "+podcastError.message);
 const podcast=podcastRows.map(x=>({id:"podcast-"+x.session_id+"-"+x.created_at,session_id:x.session_id?("podcast-"+String(x.session_id)):null,event_name:"page_view",property:"podcasting",page_url:x.page_path,created_at:x.created_at,metadata:{visitor_id:x.visitor_id?("podcast-"+String(x.visitor_id)):"",source:"podcasting-page-view-events"}}));
 const sharedRows=rows.filter(x=>!(x.property==="company"&&pathLabel(x.page_url).startsWith("/crowrulesentertainment/tacoma-nights"))&&!(x.property==="tacoma-nights"&&homePaths.has(pathLabel(x.page_url))));
 const raw=sharedRows.concat(legacy,podcast,hub,home,production),views=dedupeViews(raw).filter(x=>!isInternalPage(pathLabel(x.page_url)));
 events=raw;
 const sessions=uniqueSessions(views),visitors=uniqueVisitors(views),paths=new Set(views.map(x=>[x.property||"unknown",pathLabel(x.page_url)].join("|")));
 const bySession=new Map();views.forEach(x=>{if(!x.session_id)return;bySession.set(x.session_id,(bySession.get(x.session_id)||0)+1)});
 const multiPage=[...bySession.values()].filter(n=>n>1).length;
 setStatus("#ccSessions",fmt(sessions));setStatus("#ccUniqueVisitors",visitors?fmt(visitors):"—");setStatus("#ccViews",fmt(views.length));setStatus("#ccReturning",fmt(multiPage));setStatus("#ccPages",fmt(paths.size));
 const chartDays=allTime&&views.length?Math.min(365,Math.max(1,Math.ceil((Date.now()-Math.min(...views.map(x=>new Date(x.created_at).getTime())))/86400000)+1)):days;
 renderTraffic(views,chartDays);renderPopular(views);renderDivisionTraffic(views);renderPageHistory(views);renderQuality(raw,views);
 setStatus("#ccHistoryStatus",allTime?"All recorded history":("Last "+days+" days")+" · "+fmt(views.length)+" page views");
}
function renderTraffic(rows,days){
 const bins=new Map();for(let i=days-1;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);bins.set(dayKey(d),{sessions:new Set(),views:0})}
 rows.forEach(x=>{const k=dayKey(x.created_at);if(!bins.has(k))return;const b=bins.get(k);if(x.session_id)b.sessions.add(x.session_id);b.views++});
 const max=Math.max(1,...[...bins.values()].map(x=>x.sessions.size));
 $("#ccTraffic").innerHTML=[...bins.entries()].map(([k,v])=>'<div class="cc-bar-row"><span>'+esc(new Intl.DateTimeFormat("en-US",{timeZone:"America/Los_Angeles",month:"short",day:"numeric"}).format(new Date(k+"T12:00:00-08:00")))+'</span><div class="cc-track"><b style="width:'+Math.max(v.sessions.size?2:0,v.sessions.size/max*100)+'%"></b></div><strong>'+fmt(v.sessions.size)+'</strong></div>').join("")||'<div class="empty">No traffic recorded.</div>';
}
function renderPopular(rows){
 const groups=new Map();rows.forEach(x=>{const key=pathLabel(x.page_url);if(!groups.has(key))groups.set(key,{path:key,views:0,sessions:new Set(),division:x.property});const g=groups.get(key);g.views++;if(x.session_id)g.sessions.add(x.session_id)});
 const top=[...groups.values()].sort((a,b)=>b.views-a.views).slice(0,10),max=Math.max(1,...top.map(x=>x.views));
 $("#ccPopularPages").innerHTML=top.map((x,i)=>'<div class="cc-rank-row"><span><strong>#'+(i+1)+' '+esc(x.path)+'</strong><small style="display:block;color:var(--muted)">'+esc(DIVISION_LABELS[x.division]||x.division||"Unknown")+'</small></span><div class="cc-track"><b style="width:'+Math.max(2,x.views/max*100)+'%"></b></div><span class="cc-rank-value">'+fmt(x.views)+' <small>'+fmt(x.sessions.size)+' sessions</small></span></div>').join("")||'<div class="empty">No page-view events in this period.</div>';
}
function renderPageHistory(rows){
 const groups=new Map();
 rows.forEach(x=>{
  const property=x.property||"unknown",path=pathLabel(x.page_url),key=property+"|"+path;
  if(!groups.has(key))groups.set(key,{property,path,views:0,sessions:new Set(),visitors:new Set(),first:x.created_at,last:x.created_at});
  const g=groups.get(key);g.views++;if(x.session_id)g.sessions.add(x.session_id);
  if(x.metadata?.visitor_id)g.visitors.add(x.metadata.visitor_id);
  if(new Date(x.created_at)<new Date(g.first))g.first=x.created_at;
  if(new Date(x.created_at)>new Date(g.last))g.last=x.created_at;
 });
 const data=[...groups.values()].sort((a,b)=>b.views-a.views||a.path.localeCompare(b.path));
 const body=data.map(x=>'<div class="cc-history-row"><div class="cc-history-page"><strong>'+esc(DIVISION_LABELS[x.property]||x.property)+'</strong><code>'+esc(x.path)+'</code></div><strong class="cc-history-num">'+fmt(x.views)+'</strong><span>'+fmt(x.sessions.size)+'</span><span>'+(x.visitors.size?fmt(x.visitors.size):"—")+'</span><time>'+esc(dt(x.first))+'</time><time>'+esc(dt(x.last))+'</time></div>').join("");
 $("#ccPageHistory").innerHTML=body||'<div class="empty">No public page-view history is recorded for this period.</div>';
 setStatus("#ccHistoryCount",fmt(data.length)+" pages");
}
function renderDivisionTraffic(rows){
 const groups=new Map();rows.forEach(x=>{const k=x.property||"unknown";if(!groups.has(k))groups.set(k,{views:0,sessions:new Set()});const g=groups.get(k);g.views++;if(x.session_id)g.sessions.add(x.session_id)});
 const data=[...groups.entries()].sort((a,b)=>b[1].sessions.size-a[1].sessions.size),max=Math.max(1,...data.map(x=>x[1].sessions.size));
 $("#ccDivisionTraffic").innerHTML=data.map(([k,v])=>'<div class="cc-rank-row"><span><strong>'+esc(DIVISION_LABELS[k]||k)+'</strong><small style="display:block;color:var(--muted)">'+fmt(v.views)+' deduplicated views</small></span><div class="cc-track"><b style="width:'+Math.max(v.sessions.size?2:0,v.sessions.size/max*100)+'%"></b></div><span class="cc-rank-value">'+fmt(v.sessions.size)+' sessions</span></div>').join("")||'<div class="empty">No division events found.</div>';
}
function renderQuality(raw,views){
 const publicRaw=raw.filter(x=>/^(page_view|pageview)$/i.test(x.event_name||"")&&!isInternalPage(pathLabel(x.page_url)));
 const count=publicRaw.length,dup=Math.max(0,count-views.length),ratio=count?Math.round(dup/count*100):0;
 const noSession=publicRaw.filter(x=>!x.session_id).length;
 const legacy=raw.filter(x=>x.metadata?.source==="legacy-tacoma-nights-page-views").length,podcast=raw.filter(x=>x.metadata?.source==="podcasting-page-view-events").length,hub=raw.filter(x=>x.metadata?.source==="hub-page-views").length,home=raw.filter(x=>x.metadata?.source==="tn-homepage-views").length,production=raw.filter(x=>x.metadata?.source==="tn-production-page-views").length;
 const badge=$("#ccQualityBadge");badge.textContent=ratio>35?"Review needed":"Monitoring";badge.className="pill "+(ratio>35?"warning":"");
 $("#ccQuality").innerHTML='<div class="cc-quality-row"><span>Public raw page-view events</span><strong>'+fmt(count)+'</strong></div><div class="cc-quality-row"><span>Collapsed rapid repeats</span><strong>'+fmt(dup)+' ('+ratio+'%)</strong></div><div class="cc-quality-row"><span>Legacy Tacoma Nights records scanned</span><strong>'+fmt(legacy)+'</strong></div><div class="cc-quality-row"><span>Podcasting native records scanned</span><strong>'+fmt(podcast)+'</strong></div><div class="cc-quality-row"><span>Tacoma Community Hub records scanned</span><strong>'+fmt(hub)+'</strong></div><div class="cc-quality-row"><span>Tacoma Nights homepage records scanned</span><strong>'+fmt(home)+'</strong></div><div class="cc-quality-row"><span>Tacoma Nights extra production records</span><strong>'+fmt(production)+'</strong></div><div class="cc-quality-row"><span>Public events missing session IDs</span><strong>'+fmt(noSession)+'</strong></div><div class="cc-quality-row"><span>Daily rollups</span><strong>Not used for visitor totals</strong></div><p class="muted small">A 30-second same-session/same-page repeat filter is applied. Legacy Tacoma Nights sessions are estimated from anonymous visitor IDs and 30-minute inactivity windows. Podcasting uses its native visitor and session IDs. Native Podcasting and legacy Tacoma Nights visitor IDs are source-specific and are not matched to the shared analytics browser ID.</p>';
}
async function loadLive(){
 const cutoff=new Date(Date.now()-75*1000).toISOString();
 const {data,error}=await db().from("analytics_realtime").select("session_id,property,page_url,activity_type,last_seen_at,metadata").gte("last_seen_at",cutoff).order("last_seen_at",{ascending:false}).limit(1000);
 if(error)throw error;live=data||[];
 const visitors=new Set(live.map(x=>x.metadata?.visitor_id||x.session_id).filter(Boolean));
 const pages=new Set(live.map(x=>[x.property,pathLabel(x.page_url)].join("|")));
 const divisions=new Set(live.map(x=>x.property).filter(Boolean));
 const latest=live.reduce((a,b)=>!a||new Date(b.last_seen_at)>new Date(a)?b.last_seen_at:a,null);
 setStatus("#ccLiveTotal",fmt(visitors.size));setStatus("#ccLivePages",fmt(pages.size));setStatus("#ccLiveDivisions",fmt(divisions.size));setStatus("#ccLiveFreshness",latest?dt(latest):"—");setStatus("#ccLiveUpdated","Updated "+dt(new Date()));
 const groups=new Map();live.forEach(x=>{const key=[x.property||"unknown",pathLabel(x.page_url)].join("|");if(!groups.has(key))groups.set(key,{property:x.property,path:pathLabel(x.page_url),visitors:new Set(),last:null});const g=groups.get(key);g.visitors.add(x.metadata?.visitor_id||x.session_id);if(!g.last||new Date(x.last_seen_at)>new Date(g.last))g.last=x.last_seen_at});
 const rows=[...groups.values()].sort((a,b)=>b.visitors.size-a.visitors.size);
 $("#ccLiveTable").innerHTML=rows.map(x=>'<div class="cc-live-row"><div><strong>'+esc(DIVISION_LABELS[x.property]||x.property)+'</strong><small>'+esc(x.path)+'</small></div><div><strong>'+fmt(x.visitors.size)+' active</strong><small>Anonymous sessions</small></div><div><strong>'+esc(dt(x.last))+'</strong><small>Last activity</small></div><div><span class="pill">Browsing</span></div></div>').join("")||'<div class="empty">No visitors are active right now. Live sessions expire after 75 seconds without a heartbeat.</div>';
}
async function loadDivisions(){
 const {data,error}=await db().from("corporate_divisions").select("*").order("sort_order").order("division_number");
 if(error)throw error;divisions=data||[];
 setStatus("#ccDivisionCount",fmt(divisions.length));setStatus("#ccOperationalCount",fmt(divisions.filter(x=>["active","testing"].includes(x.status)).length));setStatus("#ccDevelopingCount",fmt(divisions.filter(x=>x.status==="in_development").length));setStatus("#ccPlannedCount",fmt(divisions.filter(x=>["planned","coming_soon"].includes(x.status)).length));
 $("#ccRoadmapDivision").innerHTML='<option value="">Company-wide</option>'+divisions.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join("");
 $("#ccDivisionCards").innerHTML=divisions.map(d=>{
 const readiness=d.readiness||{},progress=d.progress_percent;
 const statusOptions=["active","testing","in_development","planned","coming_soon"].map(v=>'<option value="'+v+'" '+(d.status===v?"selected":"")+'>'+statusLabel(v)+'</option>').join("");
 return '<article class="cc-division-card"><div class="cc-division-top"><div><p class="eyebrow">DIVISION '+String(d.division_number).padStart(2,"0")+'</p><h3>'+esc(d.name)+'</h3><small class="muted">'+esc(d.description||"")+'</small></div><span class="pill">'+esc(statusLabel(d.status))+'</span></div><div class="cc-division-meta"><div><small>Development progress</small><strong>'+(progress==null?"Not assessed":fmt(progress)+"%")+'</strong></div><div><small>Launch target</small><strong>'+(d.launch_target?esc(d.launch_target):"Not set")+'</strong></div></div><div class="cc-progress"><b style="width:'+Math.max(0,Math.min(100,Number(progress)||0))+'%"></b></div><form class="cc-division-form" data-division-form="'+esc(d.id)+'"><div class="form-row"><label>Status<select name="status">'+statusOptions+'</select></label><label>Progress %<input name="progress_percent" type="number" min="0" max="100" value="'+(progress==null?"":esc(progress))+'" placeholder="Not assessed"></label></div><div class="cc-readiness-grid">'+["technical","content","staffing","launch"].map(k=>'<label>'+k[0].toUpperCase()+k.slice(1)+' readiness<select name="ready_'+k+'">'+["not_assessed","not_started","in_progress","ready","blocked"].map(v=>'<option value="'+v+'" '+((readiness[k]||"not_assessed")===v?"selected":"")+'>'+statusLabel(v)+'</option>').join("")+'</select></label>').join("")+'</div><label>Next milestone<input name="next_milestone" maxlength="180" value="'+esc(d.next_milestone||"")+'" placeholder="Next meaningful step"></label><label>Blockers / risks<textarea name="blockers" rows="2" maxlength="1200">'+esc(d.blockers||"")+'</textarea></label><label>Team requirements<textarea name="team_needs" rows="2" maxlength="1200">'+esc(d.team_needs||"")+'</textarea></label><label>Milestone notes<textarea name="milestone_notes" rows="2" maxlength="1500">'+esc(d.milestone_notes||"")+'</textarea></label><div class="team-form-actions"><button class="btn btn-primary btn-small" type="submit">Save division progress</button>'+(d.public_url?'<a class="btn btn-outline btn-small" href="'+esc(d.public_url)+'" target="_blank" rel="noopener">Open website ↗</a>':"")+'</div></form></article>';
 }).join("")||'<div class="empty">No division records are configured.</div>';
 $$("#ccDivisionCards [data-division-form]").forEach(f=>f.addEventListener("submit",saveDivision));
}
async function saveDivision(e){
 e.preventDefault();const f=e.currentTarget,id=f.dataset.divisionForm,d=divisions.find(x=>x.id===id);if(!d)return;
 const v=Object.fromEntries(new FormData(f).entries()),readiness={...(d.readiness||{})};
 ["technical","content","staffing","launch"].forEach(k=>readiness[k]=v["ready_"+k]);
 const progress=v.progress_percent===""?null:Number(v.progress_percent);
 const payload={status:v.status,progress_percent:progress,readiness,next_milestone:v.next_milestone||"",blockers:v.blockers||"",team_needs:v.team_needs||"",milestone_notes:v.milestone_notes||"",updated_by:ctx.user.id,last_reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()};
 const {error}=await db().from("corporate_divisions").update(payload).eq("id",id);
 if(error){notify("Division update failed: "+error.message,true);return}
 notify(d.name+" progress updated.");await loadDivisions();
}
function downloadCsv(filename,rows){
 if(!rows.length){notify("There is no report data to export yet.");return}
 const keys=Object.keys(rows[0]),quote=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
 const csv=[keys.map(quote).join(","),...rows.map(row=>keys.map(k=>quote(row[k])).join(","))].join("\r\n");
 const blob=new Blob(["\\ufeff",csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
}
function exportAnalytics(){
 const groups=new Map();
 dedupeViews(events).filter(x=>!isInternalPage(pathLabel(x.page_url))).forEach(x=>{const key=[x.property||"unknown",pathLabel(x.page_url)].join("|");if(!groups.has(key))groups.set(key,{division:DIVISION_LABELS[x.property]||x.property||"Unknown",page_path:pathLabel(x.page_url),deduplicated_page_views:0,unique_sessions:new Set(),anonymous_visitor_ids:new Set()});const g=groups.get(key);g.deduplicated_page_views++;if(x.session_id)g.unique_sessions.add(x.session_id);if(x.metadata?.visitor_id)g.anonymous_visitor_ids.add(x.metadata.visitor_id)});
 const rows=[...groups.values()].map(x=>({division:x.division,page_path:x.page_path,deduplicated_page_views:x.deduplicated_page_views,unique_sessions:x.unique_sessions.size,anonymous_visitor_ids:x.anonymous_visitor_ids.size,period_days:lastRange}));
 downloadCsv("crowrules-audience-"+lastRange+(lastRange==="all"?"":"-days")+".csv",rows);
}
function exportRoadmap(){downloadCsv("crowrules-company-roadmap.csv",roadmap.map(x=>({title:x.title,division:divisions.find(d=>d.id===x.division_id)?.name||"Company-wide",stage:x.stage,status:x.status,priority:x.priority,due_date:x.due_date||"",description:x.description||""})))}
function notify(message,error=false){const el=$("#globalStatus");if(el){el.textContent=message;el.className="global-status show"+(error?" error":"")}}
async function loadRoadmap(){
 const {data,error}=await db().from("corporate_roadmap_items").select("*").order("sort_order").order("due_date");
 if(error)throw error;roadmap=data||[];setStatus("#ccRoadmapCount",roadmap.length+" items");
 const names=new Map(divisions.map(x=>[x.id,x.name]));
 $("#ccRoadmapList").innerHTML=roadmap.map(x=>'<article class="cc-roadmap-item"><div class="cc-roadmap-head"><strong>'+esc(x.title)+'</strong><span class="pill">'+esc(statusLabel(x.status))+'</span></div><div class="cc-roadmap-meta"><span>'+esc(names.get(x.division_id)||"Company-wide")+'</span><span>'+esc(statusLabel(x.stage))+'</span><span>Priority: '+esc(x.priority)+'</span><span>Target: '+esc(x.due_date||"Not set")+'</span></div>'+(x.description?'<p class="muted small">'+esc(x.description)+'</p>':"")+'<div class="cc-roadmap-actions"><select data-roadmap-status="'+esc(x.id)+'">'+["planned","in_progress","blocked","completed","deferred"].map(v=>'<option value="'+v+'" '+(x.status===v?"selected":"")+'>'+statusLabel(v)+'</option>').join("")+'</select><button class="btn btn-outline btn-small" type="button" data-roadmap-edit="'+esc(x.id)+'">Edit</button><button class="btn btn-quiet btn-small" type="button" data-roadmap-delete="'+esc(x.id)+'">Delete</button></div></article>').join("")||'<div class="empty">No roadmap milestones yet. Add the first milestone to start tracking execution.</div>';
 $$("[data-roadmap-status]").forEach(s=>s.addEventListener("change",async()=>{const payload={status:s.value,updated_at:new Date().toISOString(),completed_at:s.value==="completed"?new Date().toISOString():null};const {error}=await db().from("corporate_roadmap_items").update(payload).eq("id",s.dataset.roadmapStatus);if(error)notify("Could not update milestone: "+error.message,true);else loadRoadmap()}));
 $$("[data-roadmap-edit]").forEach(b=>b.addEventListener("click",()=>editRoadmap(b.dataset.roadmapEdit)));
 $$("[data-roadmap-delete]").forEach(b=>b.addEventListener("click",async()=>{if(!confirm("Delete this roadmap milestone?"))return;const {error}=await db().from("corporate_roadmap_items").delete().eq("id",b.dataset.roadmapDelete);if(error)notify(error.message,true);else{notify("Milestone deleted.");loadRoadmap()}}));
}
function editRoadmap(id){const x=roadmap.find(r=>r.id===id);if(!x)return;editingRoadmapId=id;const f=$("#ccRoadmapForm");Object.entries({title:x.title,division_id:x.division_id||"",description:x.description||"",stage:x.stage,priority:x.priority,status:x.status,due_date:x.due_date||""}).forEach(([k,v])=>f.elements[k].value=v);setStatus("#ccRoadmapFormTitle","Edit roadmap milestone");$("#ccRoadmapCancel").classList.remove("hidden");f.scrollIntoView({behavior:"smooth",block:"center"})}
function resetRoadmap(){const f=$("#ccRoadmapForm");if(!f)return;f.reset();editingRoadmapId=null;setStatus("#ccRoadmapFormTitle","Add a roadmap milestone");$("#ccRoadmapCancel").classList.add("hidden");setStatus("#ccRoadmapStatus","")}
async function saveRoadmap(e){e.preventDefault();const f=e.currentTarget,v=Object.fromEntries(new FormData(f).entries());const payload={title:v.title.trim(),division_id:v.division_id||null,description:v.description||"",stage:v.stage,priority:v.priority,status:v.status,due_date:v.due_date||null,created_by:ctx.user.id,updated_at:new Date().toISOString()};const q=editingRoadmapId?db().from("corporate_roadmap_items").update(payload).eq("id",editingRoadmapId):db().from("corporate_roadmap_items").insert(payload);const {error}=await q;if(error){setStatus("#ccRoadmapStatus",error.message);return}notify("Roadmap milestone saved.");resetRoadmap();await loadRoadmap()}
async function loadSystems(){
 const urls=[["Company website","https://crowrulesentertainment-oss.github.io/crowrulesentertainment/"],["Podcasting","https://crowrulesentertainment-oss.github.io/podcasting/"],["Tacoma Nights","https://crowrulesentertainment-oss.github.io/tacomanights/"],["Back Deck Live","https://crowrulesentertainment-oss.github.io/backdecklive/"],["CrowRules TV","https://crowrulesentertainment-oss.github.io/crowrulestv/"]];
 const checks=await Promise.all(urls.map(async([name,url])=>{try{const r=await fetch(url,{method:"HEAD",cache:"no-store",mode:"cors"});return{name,url,ok:r.ok,detail:"HTTP "+r.status}}catch(_){return{name,url,ok:null,detail:"Browser check unavailable"}}}));
 const pages=await fetch("https://api.github.com/repos/crowrulesentertainment-oss/crowrulesentertainment/pages",{headers:{Accept:"application/vnd.github+json"},cache:"no-store"}).then(async r=>r.ok?await r.json():{status:"unavailable",error:"GitHub Pages API "+r.status}).catch(()=>({status:"unavailable",error:"GitHub Pages API unavailable"}));
 $("#ccSystemGrid").innerHTML=checks.map(x=>'<article class="cc-system-card"><strong>'+esc(x.name)+'</strong><small>'+esc(x.detail)+'</small><p><span class="pill '+(x.ok===true?"success":x.ok===false?"warning":"")+'">'+(x.ok===true?"Reachable":x.ok===false?"Check failed":"Unverified")+'</span></p><a href="'+esc(x.url)+'" target="_blank" rel="noopener">Open website ↗</a></article>').join("")+'<article class="cc-system-card"><strong>GitHub Pages deployment</strong><small>'+esc(pages.error||("Status: "+(pages.status||"unknown")) )+'</small><p><span class="pill">'+esc(pages.status||"Unknown")+'</span></p><a href="https://github.com/crowrulesentertainment-oss/crowrulesentertainment/deployments" target="_blank" rel="noopener">View deployments ↗</a></article><article class="cc-system-card"><strong>Supabase analytics</strong><small>Authenticated admin queries to shared analytics tables.</small><p><span class="pill success">Connected</span></p><small>Existing RLS and administrator checks remain in force.</small></article>';
}
async function refreshAll(){
 if(!db())return;
 try{await Promise.all([loadAnalytics(),loadLive(),loadSystems()]);await loadDivisions();await loadRoadmap()}
 catch(e){notify("Command Center refresh: "+e.message,true);console.error("[CrowRules Command Center]",e)}
}
function activate(name){
 if(!db())return;
 const task={analytics:loadAnalytics,live:loadLive,divisions:loadDivisions,roadmap:()=>Promise.all([loadDivisions(),loadRoadmap()]),systems:loadSystems}[name];
 if(name==="roadmap")loadDivisions().then(loadRoadmap).catch(e=>notify("Could not load roadmap: "+e.message,true));else if(task)task().catch(e=>notify("Could not load "+name+": "+e.message,true));
}
function init(){
 window.addEventListener("crowrules-admin-ready",()=>{ctx=window.CrowRulesAdminContext;refreshAll();if(timer)clearInterval(timer);timer=setInterval(()=>{if(ctx&&document.visibilityState==="visible"){loadLive().catch(()=>{})}},20000)});
 window.addEventListener("crowrules-admin-logout",()=>{ctx=null;if(timer)clearInterval(timer)});
 $("#ccAnalyticsRefresh")?.addEventListener("click",()=>loadAnalytics().catch(e=>notify(e.message,true)));
 $("#ccExportAnalytics")?.addEventListener("click",exportAnalytics);
 $("#ccExportRoadmap")?.addEventListener("click",exportRoadmap);
 $("#ccRange")?.addEventListener("change",()=>loadAnalytics().catch(e=>notify(e.message,true)));
 $("#ccLiveRefresh")?.addEventListener("click",()=>loadLive().catch(e=>notify(e.message,true)));
 $("#ccDivisionsRefresh")?.addEventListener("click",()=>loadDivisions().catch(e=>notify(e.message,true)));
 $("#ccRoadmapRefresh")?.addEventListener("click",()=>Promise.all([loadDivisions(),loadRoadmap()]).catch(e=>notify(e.message,true)));
 $("#ccSystemsRefresh")?.addEventListener("click",()=>loadSystems().catch(e=>notify(e.message,true)));
 $("#ccRoadmapForm")?.addEventListener("submit",saveRoadmap);
 $("#ccRoadmapCancel")?.addEventListener("click",resetRoadmap);
 $("#ccOptOut")?.addEventListener("change",e=>{try{if(e.target.checked)localStorage.setItem("cr_analytics_opt_out","1");else localStorage.removeItem("cr_analytics_opt_out")}catch(_){}window.CrowRulesAnalytics?.setOptOut?.(e.target.checked);notify(e.target.checked?"This browser will be excluded from new analytics and live presence.":"This browser will resume anonymous analytics and live presence.");});
 if($("#ccOptOut"))$("#ccOptOut").checked=optOut();
}
window.CrowRulesCommandCenter={refreshAll,activate};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
