(() => {
"use strict";
const URL="https://cevylpnoexugwgygvtgu.supabase.co";
const KEY="sb_publishable_AdfM5y6RqvF3tbvEVzDZSg_JuGTQLD-";
const STORAGE_KEY="sb-cevylpnoexugwgygvtgu-auth-token";
const db=window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:window.localStorage,storageKey:STORAGE_KEY}});
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const label=v=>String(v||"").replaceAll("_"," ").replaceAll("-"," ").replace(/\b\w/g,c=>c.toUpperCase());
const num=v=>Number(v||0).toLocaleString();
const isoDay=d=>new Date(d).toISOString().slice(0,10);
let user=null,summary=null,goals=[],ideas=[],reports=[],snapshots=[];
function status(message,bad=false){const el=$("#growthStatus");if(!el)return;el.textContent=message;el.className="growth-status show"+(bad?" error":"");}
function sinceValue(){const value=$("#growthRange")?.value||"365";if(value==="all")return null;const d=new Date();d.setDate(d.getDate()-Number(value));return d.toISOString();}
function fmtDate(v){return v?new Date(v).toLocaleDateString():"—";}
function divName(v){return ({company:"CrowRules Entertainment", "tacoma-nights":"Tacoma Nights","back-deck-live":"Back Deck Live",podcasting:"CrowRules Podcasting",all:"All divisions"})[v]||label(v);}
function metrics(){return [
 {division:"company",name:"CROWRULES ENTERTAINMENT",data:summary?.company||{},items:[["page_views","Page views"],["sessions","Sessions"],["active_projects","Active projects"],["open_tasks","Open tasks"],["completed_tasks","Completed tasks"]]},
 {division:"tacoma-nights",name:"TACOMA NIGHTS",data:summary?.tacoma_nights||{},items:[["page_views","Page views"],["sessions","Sessions"],["active_members","Active fan memberships"],["new_members","New memberships in range"],["episode_plans","Episode plans"]]},
 {division:"back-deck-live",name:"BACK DECK LIVE",data:summary?.back_deck_live||{},items:[["page_views","Page views"],["sessions","Sessions"],["published_episodes","Published episodes"]]},
 {division:"podcasting",name:"CROWRULES PODCASTING",data:summary?.podcasting||{},items:[["page_views","Page views"],["sessions","Sessions"],["active_creators","Active creators"],["published_shows","Published shows"],["published_episodes","Published episodes"],["plays","Episode plays"]]}
 ];}
function renderMetrics(){
 const host=$("#growthMetrics");if(!host)return;
 host.innerHTML=metrics().map(m=>'<article class="growth-metric"><small>'+m.name+'</small><strong>'+num(m.data.page_views)+'</strong><span>Recorded page views in selected window</span><div class="growth-submetrics">'+m.items.slice(1).map(([key,title])=>'<span><b>'+num(m.data[key])+'</b><small>'+esc(title)+'</small></span>').join("")+'</div></article>').join("");
}
function renderMissionPulse(){
 const host=$("#missionPulse");if(!host)return;
 const total=goals.length,done=goals.filter(g=>g.status==="completed").length,attention=goals.filter(g=>["off_track","needs_attention"].includes(g.status)).length,onTrack=goals.filter(g=>g.status==="on_track").length;
 const divisions=[
  {key:"company",name:"CROWRULES ENTERTAINMENT",data:summary?.company||{},primary:"active_projects",label:"Active projects",secondary:"open_tasks",secondaryLabel:"Open tasks"},
  {key:"tacoma_nights",name:"TACOMA NIGHTS",data:summary?.tacoma_nights||{},primary:"active_members",label:"Active memberships",secondary:"page_views",secondaryLabel:"Page views"},
  {key:"back_deck_live",name:"BACK DECK LIVE",data:summary?.back_deck_live||{},primary:"published_episodes",label:"Published episodes",secondary:"sessions",secondaryLabel:"Sessions"},
  {key:"podcasting",name:"CROWRULES PODCASTING",data:summary?.podcasting||{},primary:"active_creators",label:"Active creators",secondary:"plays",secondaryLabel:"Episode plays"}
 ];
 host.innerHTML='<div class="mission-pulse-intro"><span>2027 MISSION</span><strong>Build first. Connect second. Promote third.</strong><small>'+total+' tracked objectives · '+done+' completed · '+onTrack+' on track · '+attention+' needing attention</small></div><div class="mission-pulse-divisions">'+divisions.map(d=>'<article><span>'+d.name+'</span><strong>'+num(d.data[d.primary])+'</strong><small>'+d.label+'</small><div><b>'+num(d.data.page_views)+'</b> page views <i>·</i> <b>'+num(d.data.sessions)+'</b> sessions</div><em>'+num(d.data[d.secondary])+' '+d.secondaryLabel+'</em></article>').join("")+'</div>';
}
function renderGoals(){
 const host=$("#growthGoalsList");if(!host)return;
 if(!goals.length){host.innerHTML='<p class="empty">No growth goals yet. Add a goal or load the suggested 2027 starter targets.</p>';return;}
 host.innerHTML=goals.map(g=>{
  const target=Number(g.target_value),current=Number(g.current_value),pct=target>0?Math.max(0,Math.min(100,current/target*100)):0;
  return '<article class="growth-record"><div class="growth-record-top"><div><div class="growth-record-meta"><span class="growth-chip">'+esc(divName(g.division))+'</span><span class="growth-chip">'+esc("Q"+g.quarter+" · "+g.year)+'</span><span class="growth-chip">'+esc(label(g.status))+'</span></div><h3>'+esc(g.title)+'</h3></div><span class="growth-chip">'+esc(g.owner_label||"Unassigned")+'</span></div><div class="growth-goal-progress"><i style="width:'+pct+'%"></i></div><p>Baseline: '+(g.baseline==null?"Not set":num(g.baseline))+' · Current: '+(g.current_value==null?"Not recorded":num(g.current_value))+' · Target: '+(g.target_value==null?"Not set":num(g.target_value))+' '+esc(g.unit||"")+'</p>'+(g.notes?'<p>'+esc(g.notes)+'</p>':'')+'<div class="growth-record-actions"><button class="button quiet" data-goal-edit="'+g.id+'">Edit</button><button class="button danger" data-goal-delete="'+g.id+'">Delete</button></div></article>';
 }).join("");
}
function renderIdeas(){
 const host=$("#growthIdeasList");if(!host)return;
 const filter=$("#growthIdeaFilter")?.value||"",q=($("#growthIdeaSearch")?.value||"").trim().toLowerCase();
 const rows=ideas.filter(i=>(!filter||i.division===filter)&&(!q||[i.title,i.details,i.rationale,i.category].join(" ").toLowerCase().includes(q)));
 if(!rows.length){host.innerHTML='<p class="empty">'+(ideas.length?"No ideas match the selected filter.":"No shared ideas yet. Add the first idea to start the board.")+'</p>';return;}
 host.innerHTML=rows.map(i=>'<article class="growth-record"><div class="growth-record-top"><div><div class="growth-record-meta"><span class="growth-chip">'+esc(divName(i.division))+'</span><span class="growth-chip">'+esc(label(i.category))+'</span><span class="growth-chip '+(i.priority==="high"?"high":"")+'">'+esc(label(i.priority))+' priority</span><span class="growth-chip">'+esc(label(i.approval_status||"pending"))+' approval</span></div><h3>'+esc(i.title)+'</h3></div></div>'+(i.details?'<p>'+esc(i.details)+'</p>':'')+(i.rationale?'<p><b>Why it matters:</b> '+esc(i.rationale)+'</p>':'')+'<div class="growth-record-actions"><label class="visually-hidden" for="growth-idea-status-'+i.id+'">Idea status</label><select id="growth-idea-status-'+i.id+'" data-idea-status="'+i.id+'">'+["backlog","exploring","ready_to_test","in_progress","completed","on_hold","rejected"].map(s=>'<option value="'+s+'" '+(i.status===s?"selected":"")+'>'+esc(label(s))+'</option>').join("")+'</select><label class="visually-hidden" for="growth-idea-approval-'+i.id+'">Executive approval</label><select id="growth-idea-approval-'+i.id+'" data-idea-approval="'+i.id+'">'+["pending","approved","declined","deferred"].map(s=>'<option value="'+s+'" '+((i.approval_status||"pending")===s?"selected":"")+'>'+esc(label(s))+'</option>').join("")+'</select><button class="button quiet" data-idea-edit="'+i.id+'">Edit</button><button class="button danger" data-idea-delete="'+i.id+'">Delete</button></div></article>').join("");
}
function reportText(r){return [
 "CROWRULES ENTERTAINMENT · "+r.year+" Q"+r.quarter+" GROWTH REVIEW",
 "Status: "+label(r.status),
 "",
 "EXECUTIVE SUMMARY",
 r.summary||"Not provided.",
 "",
 "WINS & PROGRESS",
 r.wins||"Not provided.",
 "",
 "CHALLENGES & LESSONS",
 r.challenges||"Not provided.",
 "",
 "NEXT-QUARTER PRIORITIES",
 r.next_steps||"Not provided.",
 "",
 "METRICS SNAPSHOT",
 JSON.stringify(r.metrics_snapshot||{},null,2)
].join("\n");}
function renderReports(){
 const host=$("#growthReportsList");if(!host)return;
 if(!reports.length){host.innerHTML='<p class="empty">No quarterly reports saved yet.</p>';return;}
 host.innerHTML=reports.map(r=>'<article class="growth-report-card"><div class="growth-record-top"><h3>'+esc(r.title)+'</h3><span class="growth-chip">'+esc(label(r.status))+'</span></div><p>'+esc(r.year+" · Q"+r.quarter+" · Updated "+fmtDate(r.updated_at))+'</p>'+(r.summary?'<p>'+esc(r.summary.slice(0,280))+'</p>':'')+'<div class="growth-record-actions"><button class="button quiet" data-report-edit="'+r.id+'">Edit</button><button class="button quiet" data-report-download="'+r.id+'">Download .txt</button></div></article>').join("");
}
function renderSnapshots(){
 const host=$("#growthSnapshotsList");if(!host)return;
 if(!snapshots.length){host.innerHTML='<p class="empty">No snapshots captured yet. Capture one after refreshing the live metrics.</p>';return;}
 host.innerHTML=snapshots.slice(0,30).map(s=>'<div class="growth-snapshot-row"><span><strong>'+esc(divName(s.division))+'</strong><br>'+esc(label(s.metric_key))+' · '+esc(s.period_start+' → '+s.period_end)+'</span><strong>'+num(s.metric_value)+' '+esc(s.unit||"")+'</strong></div>').join("");
}
async function loadAll(){
 const since=sinceValue();
 const results=await Promise.all([
 db.rpc("cr_growth_performance_summary",{p_since:since}),
 db.from("cr_growth_goals").select("*").order("year",{ascending:false}).order("quarter").order("created_at",{ascending:false}).limit(300),
 db.from("cr_growth_ideas").select("*").order("updated_at",{ascending:false}).limit(500),
 db.from("cr_growth_quarterly_reports").select("*").order("year",{ascending:false}).order("quarter",{ascending:false}).limit(40),
 db.from("cr_growth_metric_snapshots").select("*").order("period_end",{ascending:false}).limit(100)
 ]);
 const failed=results.find(x=>x.error);if(failed)throw failed.error;
 summary=results[0].data||{};goals=results[1].data||[];ideas=results[2].data||[];reports=results[3].data||[];snapshots=results[4].data||[];
 renderMetrics();renderMissionPulse();renderGoals();renderIdeas();renderReports();renderSnapshots();
 status("Live metrics refreshed · "+new Date(summary.as_of||Date.now()).toLocaleString());
}
async function gate(session){
 if(!session?.user)return;
 const {data,error}=await db.rpc("cr_platform_is_admin");
 if(error||data!==true){status("Growth workspace access denied. A platform administrator role is required.",true);return;}
 user=session.user;
 try{await loadAll();}catch(e){status(e.message||"Unable to load growth workspace.",true);}
}
function formValues(form){return Object.fromEntries(new FormData(form).entries());}
function numberOrNull(v){return v===""||v==null?null:Number(v);}
function openForm(id,row){
 const f=$("#"+id);if(!f)return;f.reset();f.hidden=false;
 if(row)Object.entries(row).forEach(([k,v])=>{if(f.elements[k]&&v!==null)f.elements[k].value=v;});
 if(f.elements.id)f.elements.id.value=row?.id||"";
 const heading=$(id==="growthGoalForm"?"#growthGoalFormTitle":"#growthIdeaFormTitle");
 if(heading)heading.textContent=row?"Edit record":(id==="growthGoalForm"?"Add growth goal":"Add shared idea");
 f.scrollIntoView({behavior:"smooth",block:"center"});
}
async function saveRecord(e,table,formId,fields){
 e.preventDefault();const f=e.currentTarget,raw=formValues(f),id=raw.id;const payload={};
 fields.forEach(k=>{payload[k]=raw[k]??"";});
 if(table==="cr_growth_goals"){["baseline","target_value","current_value"].forEach(k=>payload[k]=numberOrNull(raw[k]));payload.year=Number(raw.year);payload.quarter=Number(raw.quarter);payload.due_date=raw.due_date||null;}
 if(table==="cr_growth_ideas"){}
 payload.updated_by=user.id;payload.updated_at=new Date().toISOString();
 const query=id?db.from(table).update(payload).eq("id",id):db.from(table).insert({...payload,created_by:user.id});
 const {error}=await query;if(error){status(error.message,true);return;}
 f.hidden=true;await loadAll();status("Saved successfully.");
}
async function saveReport(e){
 e.preventDefault();const raw=formValues(e.currentTarget);
 const payload={year:Number(raw.year),quarter:Number(raw.quarter),title:raw.title,summary:raw.summary,wins:raw.wins,challenges:raw.challenges,next_steps:raw.next_steps,status:raw.status,metrics_snapshot:summary||{},prepared_by:user.id,prepared_by_label:user.email||"Authorized administrator",updated_at:new Date().toISOString()};
 const {error}=await db.from("cr_growth_quarterly_reports").upsert(payload,{onConflict:"year,quarter"});
 if(error){status(error.message,true);return;}
 e.currentTarget.reset();e.currentTarget.elements.title.value="2027 Quarterly Growth Review";e.currentTarget.elements.year.value="2027";
 await loadAll();status("Quarterly report saved with the current live metrics snapshot.");
}
function metricSnapshotRows(){
 const rows=[];
 metrics().forEach(m=>m.items.forEach(([key])=>rows.push({period_start:isoDay(sinceValue()||"2026-01-01T00:00:00Z"),period_end:isoDay(new Date()),division:m.division,metric_key:key,metric_value:Number(m.data[key]||0),unit:key.includes("views")?"views":key==="sessions"?"sessions":"count",source:"cr_growth_performance_summary",metadata:{range:$("#growthRange").value,as_of:summary?.as_of||null}})));
 return rows;
}
async function captureSnapshot(){
 if(!summary){status("Refresh metrics before capturing a snapshot.",true);return;}
 const rows=metricSnapshotRows();
 const {error}=await db.from("cr_growth_metric_snapshots").upsert(rows,{onConflict:"period_start,period_end,division,metric_key"});
 if(error){status(error.message,true);return;}
 await loadAll();status("Saved "+rows.length+" aggregate metric observations.");
}
async function seedGoals(){
 const seeds=[
  {title:"Build an engaged Tacoma Nights fan community",division:"tacoma-nights",metric_key:"engaged_fans",target_value:100,unit:"fans",year:2027,quarter:4,status:"not_started",notes:"Define engagement consistently before setting a baseline."},
  {title:"Grow registered CrowRules Podcasting creators",division:"podcasting",metric_key:"registered_podcasters",target_value:1000,unit:"creators",year:2027,quarter:4,status:"not_started",notes:"Track registered creators separately from active creators and published shows."},
  {title:"Establish meaningful active community partnerships",division:"company",metric_key:"active_partnerships",target_value:12,unit:"partnerships",year:2027,quarter:4,status:"not_started",notes:"Count active mutual collaborations, not outreach messages."},
  {title:"Complete monthly growth and operations reviews",division:"company",metric_key:"monthly_reviews",target_value:12,unit:"reviews",year:2027,quarter:4,status:"not_started",notes:"Record one evidence-based review per month."}
 ];
 const existing=new Set(goals.map(g=>g.metric_key));
 const rows=seeds.filter(g=>!existing.has(g.metric_key)).map(g=>({...g,created_by:user.id,updated_by:user.id}));
 if(!rows.length){status("The recommended 2027 starter goals are already on the board.");return;}
 const {error}=await db.from("cr_growth_goals").insert(rows);if(error){status(error.message,true);return;}
 await loadAll();status("Added "+rows.length+" suggested 2027 starter goals. Baselines remain unset until verified.");
}
function download(name,content,type="text/plain"){
 const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);
}
function wire(){
 $("#refreshGrowth")?.addEventListener("click",()=>loadAll().catch(e=>status(e.message,true)));
 $("#growthRange")?.addEventListener("change",()=>loadAll().catch(e=>status(e.message,true)));
 $("#captureGrowthSnapshot")?.addEventListener("click",captureSnapshot);
 $("#seedGrowthGoals")?.addEventListener("click",seedGoals);
 $("#newGrowthGoal")?.addEventListener("click",()=>openForm("growthGoalForm",null));
 $("#newGrowthIdea")?.addEventListener("click",()=>openForm("growthIdeaForm",null));
 $("#growthGoalForm")?.addEventListener("submit",e=>saveRecord(e,"cr_growth_goals","growthGoalForm",["title","division","metric_key","baseline","target_value","current_value","unit","year","quarter","status","due_date","owner_label","notes"]));
 $("#growthIdeaForm")?.addEventListener("submit",e=>saveRecord(e,"cr_growth_ideas","growthIdeaForm",["title","division","category","details","rationale","priority","status","owner_label"]));
 $("#growthReportForm")?.addEventListener("submit",saveReport);
 $("#growthIdeaFilter")?.addEventListener("change",renderIdeas);$("#growthIdeaSearch")?.addEventListener("input",renderIdeas);
 $$("[data-growth-cancel]").forEach(b=>b.addEventListener("click",()=>$("#"+b.dataset.growthCancel).hidden=true));
 $("#growthGoalsList")?.addEventListener("click",async e=>{
  const edit=e.target.closest("[data-goal-edit]"),del=e.target.closest("[data-goal-delete]");
  if(edit){openForm("growthGoalForm",goals.find(x=>x.id===edit.dataset.goalEdit));return;}
  if(del&&confirm("Delete this growth goal?")){const {error}=await db.from("cr_growth_goals").delete().eq("id",del.dataset.goalDelete);if(error)status(error.message,true);else{await loadAll();status("Goal deleted.");}}
 });
 $("#growthIdeasList")?.addEventListener("click",async e=>{
  const edit=e.target.closest("[data-idea-edit]"),del=e.target.closest("[data-idea-delete]");
  if(edit){openForm("growthIdeaForm",ideas.find(x=>x.id===edit.dataset.ideaEdit));return;}
  if(del&&confirm("Delete this shared idea?")){const {error}=await db.from("cr_growth_ideas").delete().eq("id",del.dataset.ideaDelete);if(error)status(error.message,true);else{await loadAll();status("Idea removed.");}}
 });
 $("#growthIdeasList")?.addEventListener("change",async e=>{
  const id=e.target.dataset.ideaStatus,approvalId=e.target.dataset.ideaApproval;
  if(!id&&!approvalId)return;
  const payload=id?{status:e.target.value}:{approval_status:e.target.value,reviewed_at:new Date().toISOString(),reviewed_by:user.id};
  const {error}=await db.from("cr_growth_ideas").update({...payload,updated_by:user.id,updated_at:new Date().toISOString()}).eq("id",id||approvalId);
  if(error)status(error.message,true);else{await loadAll();status(id?"Implementation stage updated.":"Executive approval decision saved.");}
 });
 $("#growthReportsList")?.addEventListener("click",e=>{
  const edit=e.target.closest("[data-report-edit]"),downloadBtn=e.target.closest("[data-report-download]");
  if(edit){const r=reports.find(x=>x.id===edit.dataset.reportEdit),f=$("#growthReportForm");if(!r||!f)return;Object.entries(r).forEach(([k,v])=>{if(f.elements[k]&&v!==null)f.elements[k].value=v;});f.scrollIntoView({behavior:"smooth",block:"center"});return;}
  if(downloadBtn){const r=reports.find(x=>x.id===downloadBtn.dataset.reportDownload);if(r)download("crowrules-growth-"+r.year+"-q"+r.quarter+".txt",reportText(r));}
 });
}
document.addEventListener("DOMContentLoaded",()=>{
 wire();
 db.auth.getSession().then(({data,error})=>{if(error){status(error.message,true);return;}if(data.session)gate(data.session);});
 db.auth.onAuthStateChange((event,session)=>{if(session&&["SIGNED_IN","TOKEN_REFRESHED","INITIAL_SESSION"].includes(event))setTimeout(()=>gate(session),0);else if(event==="SIGNED_OUT"){user=null;summary=null;goals=[];ideas=[];reports=[];snapshots=[];status("Sign in with an authorized platform administrator account to view private growth data.");}});
});
})();