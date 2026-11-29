(() => {
"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=n=>Number(n||0).toLocaleString();
const dt=v=>v?new Intl.DateTimeFormat("en-US",{timeZone:"America/Los_Angeles",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}).format(new Date(v)):"—";
const dayKey=v=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(v));
const statusLabel=v=>String(v||"planned").replaceAll("_"," ");
let ctx=null,events=[],live=[],divisions=[],roadmap=[],timer=null,editingRoadmapId=null,lastRange=7;
const DIVISION_LABELS={"company":"Company website","crowrulesentertainment":"Company website","podcasting":"Podcasting","tacoma-nights":"Tacoma Nights","tacomanights":"Tacoma Nights","back-deck-live":"Back Deck Live","backdecklive":"Back Deck Live","productions":"CrowRules Productions","crowrules-tv":"CrowRules TV","crowrules-plus":"CrowRules+","memorials":"CrowRules Memorials","dreamscapes":"CrowRules Dreamscapes","student-podcast":"Student Podcast","studentpodcast":"Student Podcast","tacoma-community-hub":"Tacoma Community Hub","tacoma":"Tacoma Community Hub"};
function db(){return ctx?.client}
function optOut(){try{return localStorage.getItem("cr_analytics_opt_out")==="1"}catch(_){return false}}
function setStatus(id,text){const el=$(id);if(el)el.textContent=text}
function uniqueSessions(rows){return new Set(rows.map(x=>x.session_id).filter(Boolean)).size}
function uniqueVisitors(rows){return new Set(rows.map(x=>x.metadata?.visitor_id).filter(Boolean)).size}
function isInternalPage(path){return /(^|\\/)(admin(?:\\.html)?|recruitment-admin(?:\\.html)?|control-room)(\\/|$)/i.test(String(path||""))}
function dedupeViews(rows){
 const seen=new Map(),out=[];
 rows.filter(x=>/^(page_view|pageview)$/i.test(x.event_name||"")).sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)).forEach(x=>{
  const key=[x.session_id||"no-session",x.property||"",x.page_url||"/"].join("|"),t=new Date(x.created_at).getTime(),prior=seen.get(key);
  if(prior==null||t-prior>30000){out.push(x);seen.set(key,t)}
 });
 return out;
}
function pathLabel(p){try{return decodeURIComponent(String(p||"/").split("?")[0]).replace(/\/+$/,"")||"/"}catch(_){return String(p||"/")}}
async function loadAnalytics(){
 const range=$("#ccRange")?.value||"7",allTime=range==="all",days=allTime?0:Number(range);lastRange=allTime?"all":days;
 const since=allTime?null:new Date(Date.now()-days*86400000).toISOString();
 const rows=[];let error=null;
 for(let start=0;start<100000;start+=1000){
  let query=db().from("analytics_events").select("id,session_id,property,page_url,event_name,created_at,metadata").in("event_name",["page_view","pageview"]).order("created_at",{ascending:true}).range(start,start+999);
  if(since)query=query.gte("created_at",since);
  const result=await query;
  if(result.error){error=result.error;break}
  rows.push(...(result.data||[]));if((result.data||[]).length<1000)break;
 }
 if(error)throw error;
 const raw=rows,views=dedupeViews(raw).filter(x=>!isInternalPage(pathLabel(x.page_url)));
 events=raw;
 const sessions=uniqueSessions(views),visitors=uniqueVisitors(views),paths=new Set(views.map(x=>[x.property||"unknown",pathLabel(x.page_url)].join("|")));
 const bySession=new Map();views.forEach(x=>{if(!x.session_id)return;bySession.set(x.session_id,(bySession.get(x.session_id)||0)+1)});
 const multiPage=[...bySession.values()].filter(n=>n>1).length;
 setStatus("#ccSessions",fmt(sessions));setStatus("#ccUniqueVisitors",visitors?fmt(visitors):"—");setStatus("#ccViews",fmt(views.length));setStatus("#ccReturning",fmt(multiPage));setStatus("#ccPages",fmt(paths.size));
 const chartDays=allTime&&views.length?Math.min(365,Math.max(1,Math.ceil((Date.now()-Math.min(...views.map(x=>new Date(x.created_at).getTime())))/86400000)+1)):days;
 renderTraffic(views,chartDays);renderPopular(views);renderDivisionTraffic(views);renderPageHistory(views);renderQuality(raw,views);
 setStatus("#ccHistoryStatus",allTime?"All recorded history":("Last "+days+" days")+" · "+fmt(views.length)+" page views");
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
