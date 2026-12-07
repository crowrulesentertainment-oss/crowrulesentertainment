(() => {
"use strict";
const SUPABASE_URL="https://cevylpnoexugwgygvtgu.supabase.co";
const SUPABASE_KEY="sb_publishable_AdfM5y6RqvF3tbvEVzDZSg_JuGTQLD-";
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const STATUS_LABELS={new:"New",reviewing:"Reviewing",intro_requested:"Intro requested",conversation_scheduled:"Conversation scheduled",follow_up:"Follow-up",funding_pipeline:"Future funding pipeline",closed:"Closed",spam:"Spam"};
const MEETING_LABELS={scheduled:"Scheduled",completed:"Completed",cancelled:"Cancelled",no_show:"No show"};
let db=null,currentUser=null,visionVideo=null,sitewideRows=[],editingSitewideId=null,editingAnnouncementId=null,dashboardAnalytics=[],dashboardEvents=[],dashboardRealtime=[],dashboardActivityRows=[],dashboardAnnouncements=[],dashboardOperations={},teamUserDirectory=[],companyCalendarEvents=[],calendarSourceEvents=[],calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1),calendarDivisionFilter="",editingCalendarId=null,applications=[],interviews=[],positions=[],team=[],assignments=[],selectedApplication=null,editingTeamId=null,editingInterviewId=null,editingPositionId=null,editingAssignmentId=null,accessAssignments=[],accessDivisions=[],accessSearchResults=[],selectedAccessUser=null;
function client(){if(!window.supabase?.createClient)throw Error("Supabase library did not load.");if(!db)db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});return db}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function date(v,withTime=true){if(!v)return "—";const d=new Date(v);return Number.isNaN(d.getTime())?"—":new Intl.DateTimeFormat(undefined,withTime?{dateStyle:"medium",timeStyle:"short"}:{dateStyle:"medium"}).format(d)}
function notify(msg,error=false){const el=$("#globalStatus");el.textContent=msg;el.className="global-status show"+(error?" error":"");}
function clearNotify(){const el=$("#globalStatus");el.textContent="";el.className="global-status"}
function setBusy(form,busy){const b=form.querySelector('[type="submit"]');if(b){b.disabled=busy;b.dataset.original??=b.textContent;b.textContent=busy?"Saving…":b.dataset.original}}
function formObject(form){return Object.fromEntries(new FormData(form).entries())}
function isChecked(form,name){return !!form.querySelector('[name="'+name+'"]')?.checked}
async function loadAll(){
 clearNotify();
 const results=await Promise.all([
  client().from("recruitment_applications").select("*").order("created_at",{ascending:false}).limit(500),
  client().from("recruitment_interviews").select("*").order("scheduled_at",{ascending:true}).limit(500),
  client().from("recruitment_positions").select("*").order("sort_order",{ascending:true}).order("title"),
  client().from("recruitment_team_members").select("*").order("sort_order",{ascending:true}).order("full_name"),
  client().from("recruitment_assignments").select("*").order("created_at",{ascending:false}).limit(500)
 ]);
 const labels=["applications","interviews","positions","team profiles","assignments"];
 for(let i=0;i<results.length;i++){if(results[i].error)throw Error("Could not load "+labels[i]+": "+results[i].error.message)}
 [applications,interviews,positions,team,assignments]=results.map(r=>r.data||[]);
 const directory=await client().rpc("company_calendar_user_directory");teamUserDirectory=directory.error?[]:(directory.data||[]);
 renderAll();
 await loadVisionVideo();
 await loadVisionStudio();
}
function renderAll(){renderMetrics();renderRecent();renderApplications();renderInterviews();renderPositions();renderTeam();renderAssignments();renderOrgChart();populateSelects();renderPeople();loadSitewide().catch(e=>notify("Sitewide content: "+e.message,true));loadDashboard().catch(e=>notify("Dashboard: "+e.message,true));window.CrowRulesCommandCenter?.refreshAll?.()}
function renderMetrics(){
 const values={
  metricTotal:applications.length,
  metricNew:applications.filter(a=>a.status==="new").length,
  metricConversations:applications.filter(a=>["intro_requested","conversation_scheduled","follow_up"].includes(a.status)).length,
  metricTeam:team.length,
  applicantCount:applications.length
 };
 Object.entries(values).forEach(([id,value])=>{const el=document.getElementById(id);if(el)el.textContent=String(value)});
}
function renderRecent(){
 const list=$("#recentApplicants");
 if(!list)return;
 list.innerHTML=applications.slice(0,6).map(a=>'<button class="compact-item" data-open-app="'+esc(a.id)+'"><span class="mini-avatar">'+esc(initials(a.name))+'</span><span class="item-main"><strong>'+esc(a.name)+'</strong><small>'+esc(a.role_title)+' · '+date(a.created_at,false)+'</small></span><span class="pill '+esc(a.status)+'">'+esc(STATUS_LABELS[a.status]||a.status)+'</span></button>').join("")||'<div class="empty">No applications received yet.</div>';
 list.querySelectorAll("[data-open-app]").forEach(b=>b.addEventListener("click",()=>{openApplication(b.dataset.openApp);showTab("applications")}));
}
function initials(name){return String(name||"CR").trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()||"").join("")}
function renderApplications(){
 const q=$("#appSearch").value.trim().toLowerCase(),st=$("#appStatusFilter").value;
 const rows=applications.filter(a=>(!st||a.status===st)&&(!q||[a.name,a.email,a.role_title,a.role_slug,a.location].join(" ").toLowerCase().includes(q)));
 $("#applicationList").innerHTML=rows.map(a=>'<button class="app-row '+(selectedApplication===a.id?"selected":"")+'" data-app-id="'+esc(a.id)+'"><span class="mini-avatar">'+esc(initials(a.name))+'</span><span class="item-main"><strong>'+esc(a.name)+'</strong><small>'+esc(a.role_title)+'<br>'+esc(a.email)+'</small></span><span class="app-row-meta"><span class="pill '+esc(a.status)+'">'+esc(STATUS_LABELS[a.status]||a.status)+'</span><small>'+date(a.created_at,false)+'</small></span></button>').join("")||'<div class="empty">No applicants match these filters.</div>';
 $$("#applicationList [data-app-id]").forEach(b=>b.addEventListener("click",()=>openApplication(b.dataset.appId)));
}
async function openApplication(id){
 selectedApplication=id;renderApplications();
 const a=applications.find(x=>x.id===id);if(!a)return;
 const detail=$("#applicationDetail");
 detail.innerHTML='<div class="detail-top"><div><p class="eyebrow">CANDIDATE RECORD</p><h3>'+esc(a.name)+'</h3><a href="mailto:'+esc(a.email)+'">'+esc(a.email)+'</a></div><span class="pill '+esc(a.status)+'">'+esc(STATUS_LABELS[a.status]||a.status)+'</span></div>'+
 '<div class="detail-facts"><div><small>Position interest</small><strong>'+esc(a.role_title)+'</strong></div><div><small>Location</small><strong>'+esc(a.location)+'</strong></div><div><small>Submitted</small><strong>'+date(a.created_at)+'</strong></div><div><small>Last contacted</small><strong>'+date(a.last_contacted_at)+'</strong></div></div>'+
 '<div class="detail-block"><small>Skills & experience</small><p>'+esc(a.skills).replace(/\n/g,"<br>")+'</p></div>'+
 (a.portfolio_url?'<div class="detail-block"><small>Portfolio</small><p><a href="'+esc(a.portfolio_url)+'" target="_blank" rel="noopener noreferrer">'+esc(a.portfolio_url)+'</a></p></div>':'')+
 (a.message?'<div class="detail-block"><small>Additional information</small><p>'+esc(a.message).replace(/\n/g,"<br>")+'</p></div>':'')+
 '<form id="candidateUpdateForm" class="detail-edit"><h4>Candidate management</h4><label>Pipeline status<select name="status">'+Object.entries(STATUS_LABELS).map(([v,l])=>'<option value="'+v+'" '+(a.status===v?"selected":"")+'>'+l+'</option>').join("")+'</select></label><label>Private admin notes<textarea name="admin_notes" rows="4" maxlength="5000">'+esc(a.admin_notes||"")+'</textarea></label><label class="check-label"><input type="checkbox" name="mark_contacted"> Mark as contacted now</label><button class="btn btn-primary full" type="submit">Save candidate record</button></form>'+
 '<div class="detail-edit"><h4>Private communication log</h4><form id="messageForm"><label>Type<select name="channel"><option value="internal">Internal note</option><option value="email">Email (log only)</option><option value="phone">Phone call</option><option value="meeting">Meeting</option></select></label><label>Direction<select name="direction"><option value="internal">Internal</option><option value="outbound">Outbound</option><option value="inbound">Inbound</option></select></label><label>Subject<input name="subject" maxlength="180"></label><label>Summary / notes<textarea name="body" rows="3" required maxlength="4000"></textarea></label><button class="btn btn-outline full" type="submit">Add to communication history</button></form><div id="messageHistory" class="message-history">Loading history…</div></div>'+
 '<div class="detail-edit email-composer"><h4>Send candidate email</h4><p class="muted small">Sends directly to the email address on this application through Brevo. The sent message is added to the private communication history.</p><form id="candidateEmailForm"><label>Subject<input name="subject" maxlength="180" required placeholder="CrowRules Entertainment — application update"></label><label>Message<textarea name="body" rows="5" maxlength="8000" required placeholder="Write your message to the candidate…"></textarea></label><button class="btn btn-primary full" type="submit">Send email to candidate</button></form><p class="muted small">Sender: crowrulesentertainment@gmail.com · Replies go to this address.</p></div><div class="detail-actions"><button class="btn btn-outline" id="createInterviewFromDetail">Schedule conversation</button><button class="btn btn-danger btn-small" id="deleteApplication">Delete application</button></div>';
 $("#candidateUpdateForm").addEventListener("submit",saveCandidate);
 $("#messageForm").addEventListener("submit",saveMessage);
 $("#candidateEmailForm").addEventListener("submit",sendCandidateEmail);
 $("#createInterviewFromDetail").addEventListener("click",()=>{showTab("interviews");$("#interviewApplicant").value=id;$("#interviewForm").scrollIntoView({behavior:"smooth",block:"center"})});$("#deleteApplication").addEventListener("click",()=>deleteRow("recruitment_applications",id,"Delete this application? This cannot be undone."));
 loadMessages(id);
}
async function loadMessages(id){
 const box=$("#messageHistory");if(!box)return;
 const {data,error}=await client().from("recruitment_internal_messages").select("*").eq("application_id",id).order("occurred_at",{ascending:false});
 if(error){box.textContent="Could not load private history.";return}
 box.innerHTML=(data||[]).map(m=>'<div class="message-entry"><div><strong>'+esc(m.subject||m.channel)+'</strong><small>'+esc(m.direction)+' · '+date(m.occurred_at)+'</small></div><p>'+esc(m.body).replace(/\n/g,"<br>")+'</p></div>').join("")||'<div class="empty">No communication notes recorded.</div>';
}
async function saveCandidate(e){
 e.preventDefault();const f=e.currentTarget,a=applications.find(x=>x.id===selectedApplication);if(!a)return;setBusy(f,true);
 const v=formObject(f),payload={status:v.status,admin_notes:v.admin_notes||null,updated_at:new Date().toISOString()};
 if(isChecked(f,"mark_contacted"))payload.last_contacted_at=new Date().toISOString();
 const {error}=await client().from("recruitment_applications").update(payload).eq("id",a.id);
 setBusy(f,false);if(error){notify("Could not update applicant: "+error.message,true);return}
 notify("Candidate record updated.");await loadAll();await openApplication(a.id);
}
async function sendCandidateEmail(e){
 e.preventDefault();
 const f=e.currentTarget,a=applications.find(x=>x.id===selectedApplication);if(!a)return;
 const v=formObject(f);setBusy(f,true);
 try{
  const {data,error}=await client().functions.invoke("recruitment-send-email",{body:{application_id:a.id,subject:v.subject,body:v.body}});
  if(error)throw error;
  if(!data?.sent)throw Error(data?.error||"Brevo did not confirm the email.");
  f.reset();
  notify(data.logged===false?"Email sent, but the history log needs attention.":"Email sent through Brevo and saved to candidate history.");
  await loadMessages(a.id);
 }catch(err){
  const message=err?.context?.json?.error||err?.message||"Email delivery failed.";
  notify(message,true);
 }finally{setBusy(f,false)}
}
async function saveMessage(e){
 e.preventDefault();const f=e.currentTarget,a=applications.find(x=>x.id===selectedApplication);if(!a)return;const v=formObject(f);setBusy(f,true);
 const {error}=await client().from("recruitment_internal_messages").insert({application_id:a.id,channel:v.channel,direction:v.direction,subject:v.subject||null,body:v.body,created_by:currentUser.id});
 setBusy(f,false);if(error){notify("Could not save communication note: "+error.message,true);return}
 f.reset();notify("Private communication entry saved.");loadMessages(a.id);
}
function populateSelects(){
 const app=$("#interviewApplicant"),mem=$("#assignmentMember"),reports=$("#reportsTo"),authLink=$("#teamAuthUser");
 const appVal=app.value,memVal=mem.value,repVal=reports.value,authVal=authLink?.value;
 app.innerHTML='<option value="">Select an applicant</option>'+applications.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+' — '+esc(a.role_title)+'</option>').join("");
 mem.innerHTML='<option value="">Select a team member</option>'+team.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.full_name)+' — '+esc(m.title)+'</option>').join("");
 reports.innerHTML='<option value="">No reporting parent / owner</option>'+team.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.full_name)+' — '+esc(m.title)+'</option>').join("");
 if(appVal)app.value=appVal;if(memVal)mem.value=memVal;if(repVal)reports.value=repVal;
 if(authLink){authLink.innerHTML='<option value="">No linked account</option>'+teamUserDirectory.map(u=>'<option value="'+esc(u.user_id)+'">'+esc(u.email)+'</option>').join("");if(authVal)authLink.value=authVal;}
}
function renderInterviews(){
 $("#interviewList").innerHTML=interviews.map(i=>{const a=applications.find(x=>x.id===i.application_id);return '<article class="list-card"><div class="list-card-head"><strong>'+esc(a?.name||"Applicant record")+'</strong><span class="pill '+esc(i.status)+'">'+esc(MEETING_LABELS[i.status]||i.status)+'</span></div><p>'+date(i.scheduled_at)+' · '+esc(i.duration_minutes)+' min · '+esc(i.meeting_type.replace("_"," "))+'</p>'+(i.location_or_link?'<p>'+esc(i.location_or_link)+'</p>':'')+(i.notes?'<small>'+esc(i.notes)+'</small>':'')+'<div class="inline-actions"><select data-interview-status="'+esc(i.id)+'">'+Object.entries(MEETING_LABELS).map(([v,l])=>'<option value="'+v+'" '+(i.status===v?"selected":"")+'>'+l+'</option>').join("")+'</select><button class="btn btn-outline btn-small" data-edit-interview="'+esc(i.id)+'">Edit</button><button class="text-button" data-delete-interview="'+esc(i.id)+'">Delete</button></div></article>'}).join("")||'<div class="empty">No conversations scheduled yet.</div>';
 $$("[data-interview-status]").forEach(s=>s.addEventListener("change",()=>updateRow("recruitment_interviews",s.dataset.interviewStatus,{status:s.value,updated_at:new Date().toISOString()},"Interview status updated.")));
  $$("[data-edit-interview]").forEach(b=>b.addEventListener("click",()=>startInterviewEdit(b.dataset.editInterview)));$$("[data-delete-interview]").forEach(b=>b.addEventListener("click",()=>deleteRow("recruitment_interviews",b.dataset.deleteInterview,"Delete this scheduled conversation?")));
}
function renderPositions(){
 $("#positionCount").textContent=positions.length;
 $("#positionList").innerHTML=positions.map(p=>'<article class="list-card"><div class="list-card-head"><strong>'+esc(p.title)+'</strong><span class="pill">'+esc(p.compensation_status.replace("_"," "))+'</span></div><small>'+esc(p.department)+' · '+esc(p.division||"Company-wide")+'</small><p>'+esc(p.description||"No description yet.")+'</p><div class="inline-actions"><label class="compact-label">Funding<select data-position-funding="'+esc(p.id)+'"><option value="unfunded">Unfunded</option><option value="funding_planned">Funding explored</option><option value="funded">Funding identified</option><option value="paid">Paid approved</option></select></label><label class="compact-label">Listing<select data-position-active="'+esc(p.id)+'"><option value="true">Active plan</option><option value="false">Archived</option></select></label><button class="btn btn-outline btn-small" data-edit-position="'+esc(p.id)+'">Edit</button><button class="text-button" data-delete-position="'+esc(p.id)+'">Delete</button></div><small class="muted">Planning record only · not an open vacancy</small></article>').join("")||'<div class="empty">No future positions in the planner.</div>';
 $$("[data-position-funding]").forEach(s=>{const p=positions.find(x=>x.id===s.dataset.positionFunding);s.value=p?.compensation_status||"unfunded";s.addEventListener("change",()=>updateRow("recruitment_positions",s.dataset.positionFunding,{compensation_status:s.value,updated_at:new Date().toISOString()},"Funding status updated."))});
 $$("[data-position-active]").forEach(s=>{const p=positions.find(x=>x.id===s.dataset.positionActive);s.value=String(p?.is_active??true);s.addEventListener("change",()=>updateRow("recruitment_positions",s.dataset.positionActive,{is_active:s.value==="true",updated_at:new Date().toISOString()},"Position plan updated."))});
  $$("[data-edit-position]").forEach(b=>b.addEventListener("click",()=>startPositionEdit(b.dataset.editPosition)));
  $$("[data-delete-position]").forEach(b=>b.addEventListener("click",()=>deleteRow("recruitment_positions",b.dataset.deletePosition,"Delete this position plan?")));
}
function renderTeam(){
 $("#teamCount").textContent=team.length;
 $("#teamList").innerHTML=team.map(m=>'<article class="list-card team-member-card"><div class="list-card-head"><strong>'+esc(m.full_name)+'</strong><span class="pill">'+esc(m.status)+'</span></div><small>'+esc(m.title)+' · '+esc(m.division||m.department||"Company-wide")+'</small><p>'+esc(m.bio||"No bio added.")+'</p><div class="team-record-meta"><span>'+esc(m.department||"No department")+'</span><span>Order: '+esc(m.sort_order??0)+'</span><span>'+(m.is_public?"Public profile approved":"Private profile")+'</span></div><div class="inline-actions"><button class="btn btn-outline btn-small" type="button" data-edit-team="'+esc(m.id)+'">Edit profile</button><button class="text-button" data-delete-team="'+esc(m.id)+'">Delete</button><label class="compact-label">Status<select data-team-status="'+esc(m.id)+'"><option value="planned">Planned</option><option value="active">Active</option><option value="paused">Paused</option><option value="former">Former</option></select></label><label class="check-label"><input type="checkbox" data-team-public="'+esc(m.id)+'" '+(m.is_public?"checked":"")+'> Public profile</label></div></article>').join("")||'<div class="empty">No team profiles yet. Create initial leadership profiles to begin the chart.</div>';
 $$("[data-edit-team]").forEach(b=>b.addEventListener("click",()=>startTeamEdit(b.dataset.editTeam)));
 $$("[data-team-status]").forEach(s=>{const m=team.find(x=>x.id===s.dataset.teamStatus);s.value=m?.status||"planned";s.addEventListener("change",()=>updateRow("recruitment_team_members",s.dataset.teamStatus,{status:s.value,updated_at:new Date().toISOString()},"Team status updated."))});
 $$("[data-team-public]").forEach(c=>c.addEventListener("change",()=>updateRow("recruitment_team_members",c.dataset.teamPublic,{is_public:c.checked,updated_at:new Date().toISOString()},"Profile visibility updated.")));
  $$("[data-delete-team]").forEach(b=>b.addEventListener("click",()=>deleteRow("recruitment_team_members",b.dataset.deleteTeam,"Delete this team profile? Related assignments may prevent deletion.")));
}
function startTeamEdit(id){
 const m=team.find(x=>x.id===id);if(!m)return;
 editingTeamId=id;
 const f=$("#teamForm");
 f.elements.full_name.value=m.full_name||"";
 f.elements.title.value=m.title||"";
 f.elements.department.value=m.department||"";
 f.elements.division.value=m.division||"";
 f.elements.bio.value=m.bio||"";
 f.elements.profile_url.value=m.profile_url||"";
 f.elements.avatar_url.value=m.avatar_url||"";
 $("#teamAuthUser").value=m.auth_user_id||"";
 f.elements.status.value=m.status||"planned";
 f.elements.is_public.checked=!!m.is_public;
 f.elements.sort_order.value=m.sort_order??0;
 const reports=$("#reportsTo");
 reports.innerHTML='<option value="">No reporting parent / owner</option>'+team.filter(x=>x.id!==id).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.full_name)+' — '+esc(x.title)+'</option>').join("");
 reports.value=m.reports_to_member_id||"";
 $("#teamFormHeading").textContent="Edit team profile";
 $("#teamSubmitButton").textContent="Save team changes";
 $("#cancelTeamEdit").classList.remove("hidden");
 f.scrollIntoView({behavior:"smooth",block:"start"});
}
function cancelTeamEdit(){
 editingTeamId=null;
 const f=$("#teamForm");f.reset();
 $("#teamFormHeading").textContent="Add a team profile";
 $("#teamSubmitButton").textContent="Create team profile";
 $("#cancelTeamEdit").classList.add("hidden");
 populateSelects();
}
function renderAssignments(){
 $("#assignmentList").innerHTML=assignments.map(a=>{const m=team.find(x=>x.id===a.team_member_id);return '<article class="list-card"><div class="list-card-head"><strong>'+esc(a.title)+'</strong><span class="pill">'+esc(a.status.replace("_"," "))+'</span></div><small>'+esc(m?.full_name||"Team member")+' · '+esc(a.division||"Company-wide")+'</small><p>'+esc(a.description||"No description.")+'</p><div class="inline-actions"><select data-assignment-status="'+esc(a.id)+'"><option value="planned">Planned</option><option value="active">Active</option><option value="on_hold">On hold</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select><button class="btn btn-outline btn-small" data-edit-assignment="'+esc(a.id)+'">Edit</button><button class="text-button" data-delete-assignment="'+esc(a.id)+'">Delete</button></div></article>'}).join("")||'<div class="empty">No assignment plans yet.</div>';
 $$("[data-assignment-status]").forEach(s=>{const a=assignments.find(x=>x.id===s.dataset.assignmentStatus);s.value=a?.status||"planned";s.addEventListener("change",()=>updateRow("recruitment_assignments",s.dataset.assignmentStatus,{status:s.value,updated_at:new Date().toISOString()},"Assignment plan updated."))});
  $$("[data-edit-assignment]").forEach(b=>b.addEventListener("click",()=>startAssignmentEdit(b.dataset.editAssignment)));$$("[data-delete-assignment]").forEach(b=>b.addEventListener("click",()=>deleteRow("recruitment_assignments",b.dataset.deleteAssignment,"Delete this assignment plan?")));
}
function renderOrgChart(){
 const owner=team.find(m=>m.title==="Founder & Owner"&&m.full_name==="Jonathan Riehle");
 const roots=team.filter(m=>m.id!==owner?.id&&(!m.reports_to_member_id||m.reports_to_member_id===owner?.id));
 function node(m,depth=0,seen=new Set()){
  if(seen.has(m.id))return "";const next=new Set(seen);next.add(m.id);
  const children=team.filter(x=>x.reports_to_member_id===m.id);
  return '<div class="org-node"><div class="org-person"><div class="avatar">'+esc(initials(m.full_name))+'</div><div><strong>'+esc(m.full_name)+'</strong><small>'+esc(m.title)+' · '+esc(m.status)+'</small></div></div>'+(children.length?'<div class="org-children">'+children.map(c=>node(c,depth+1,next)).join("")+'</div>':'')+'</div>';
 }
 $("#orgChart").innerHTML=roots.map(m=>node(m)).join("")||'<div class="empty">No team profiles created yet. Add a team profile and set its reporting relationship.</div>';
}
function startInterviewEdit(id){const x=interviews.find(v=>v.id===id);if(!x)return;editingInterviewId=id;const f=$("#interviewForm");f.elements.application_id.value=x.application_id;f.elements.scheduled_at.value=x.scheduled_at?new Date(x.scheduled_at).toISOString().slice(0,16):"";f.elements.duration_minutes.value=x.duration_minutes;f.elements.meeting_type.value=x.meeting_type;f.elements.location_or_link.value=x.location_or_link||"";f.elements.notes.value=x.notes||"";f.querySelector("[type=submit]").textContent="Save meeting changes";f.scrollIntoView({behavior:"smooth",block:"start"})}
function startPositionEdit(id){const x=positions.find(v=>v.id===id);if(!x)return;editingPositionId=id;const f=$("#positionForm");for(const k of ["title","department","division","role_slug","description","position_type","compensation_status","compensation_notes"])if(f.elements[k])f.elements[k].value=x[k]??"";f.querySelector("[type=submit]").textContent="Save position changes";f.scrollIntoView({behavior:"smooth",block:"start"})}
function startAssignmentEdit(id){const x=assignments.find(v=>v.id===id);if(!x)return;editingAssignmentId=id;const f=$("#assignmentForm");for(const k of ["team_member_id","title","description","division","status","start_date","end_date"])if(f.elements[k])f.elements[k].value=x[k]??"";f.querySelector("[type=submit]").textContent="Save assignment changes";f.scrollIntoView({behavior:"smooth",block:"start"})}
async function updateRow(table,id,patch,msg){const {error}=await client().from(table).update(patch).eq("id",id);if(error){notify("Update failed: "+error.message,true);return}notify(msg);await loadAll();if(selectedApplication)renderApplications()}
async function deleteRow(table,id,confirmText){if(!window.confirm(confirmText))return;const {error}=await client().from(table).delete().eq("id",id);if(error){notify("Delete failed: "+error.message,true);return}notify("Record deleted.");await loadAll()}

const ACCESS_PERMISSION_KEYS=["view_dashboard","view_reports","manage_content","publish_content","manage_production","manage_people","manage_schedule","manage_settings","manage_access","manage_finance"];
function accessRoleAllows(role,key){
 if(role==="read_only_auditor")return false;
 if(["manage_access","manage_settings","manage_finance"].includes(key))return role==="division_admin";
 if(key==="manage_people")return ["division_admin","division_manager"].includes(role);
 if(["manage_content","publish_content","manage_production","manage_schedule"].includes(key))return ["division_admin","division_manager","editor_producer"].includes(role);
 return true;
}
function syncAccessPermissionControls(){
 const role=$("#accessRole")?.value||"read_only_auditor";
 $("[data-access-permission]").forEach(el=>{const allowed=accessRoleAllows(role,el.dataset.accessPermission);el.disabled=!allowed;if(!allowed)el.checked=false;});
}
function resetAccessForm(){
 const f=$("#accessAssignmentForm");if(!f)return;f.reset();f.elements.user_id.value="";f.elements.is_active.checked=true;
 selectedAccessUser=null;$("#accessSelectedUser").textContent="No account selected.";
 $("#accessFormStatus").textContent="";syncAccessPermissionControls();
}
function selectAccessUser(user){
 selectedAccessUser=user;$("#accessUserId").value=user.user_id;
 $("#accessSelectedUser").textContent="Selected: "+user.email+" · "+user.user_id;
}
async function searchAccessUsers(e){
 e.preventDefault();const query=$("#accessSearchQuery").value.trim(),target=$("#accessSearchResults");
 if(query.length<3){target.textContent="Enter at least 3 characters.";return}
 target.innerHTML='<div class="empty">Searching authenticated accounts…</div>';
 try{
  const {data,error}=await client().rpc("cr_admin_search_users",{p_query:query});
  if(error)throw error;accessSearchResults=data||[];
  target.innerHTML=accessSearchResults.map((u,i)=>'<button type="button" class="access-search-result" data-access-user="'+i+'"><strong>'+esc(u.email||"Email unavailable")+'</strong><small>'+esc(u.user_id)+'</small></button>').join("")||'<div class="empty">No matching authenticated accounts found.</div>';
  target.querySelectorAll("[data-access-user]").forEach(b=>b.addEventListener("click",()=>selectAccessUser(accessSearchResults[Number(b.dataset.accessUser)])));
 }catch(err){target.innerHTML='<div class="empty">Account search unavailable: '+esc(err.message)+'<br>Confirm the reviewed database migration has been applied.</div>'}
}
function renderAccessAssignments(){
 const target=$("#accessAssignmentList");if(!target)return;
 $("#accessAssignmentCount").textContent=String(accessAssignments.length)+" assignments";
 target.innerHTML=accessAssignments.map((a,i)=>'<article class="access-assignment"><div><strong>'+esc(a.email||"Unknown account")+'</strong><small>'+esc(a.division_name)+' · '+esc(a.division_slug)+'</small><small>'+esc(a.role.replaceAll("_"," "))+' · '+(a.is_active?"Active":"Inactive")+'</small></div><button type="button" class="btn btn-outline btn-small" data-edit-access="'+i+'">Edit</button></article>').join("")||'<div class="empty">No division access assignments exist yet.</div>';
 target.querySelectorAll("[data-edit-access]").forEach(b=>b.addEventListener("click",()=>editAccessAssignment(accessAssignments[Number(b.dataset.editAccess)])));
}
function editAccessAssignment(a){
 const f=$("#accessAssignmentForm");if(!f)return;
 selectAccessUser({user_id:a.user_id,email:a.email});
 f.elements.division_id.value=a.division_id;f.elements.role.value=a.role;f.elements.is_active.checked=!!a.is_active;
 syncAccessPermissionControls();
 $("[data-access-permission]").forEach(el=>{el.checked=!!a.permissions?.[el.dataset.accessPermission]&&!el.disabled;});
 $("#accessFormStatus").textContent="Editing existing assignment for "+a.email+".";
 f.scrollIntoView({behavior:"smooth",block:"start"});
}
async function loadAccessManager(){
 const list=$("#accessAssignmentList");if(!list)return;
 list.innerHTML='<div class="empty">Loading protected access directory…</div>';
 try{
  const [assignments,divisions]=await Promise.all([
   client().rpc("cr_admin_list_access_assignments"),
   client().from("corporate_divisions").select("id,name,slug").order("sort_order").order("division_number")
  ]);
  if(assignments.error)throw assignments.error;if(divisions.error)throw divisions.error;
  accessAssignments=assignments.data||[];accessDivisions=divisions.data||[];
  const select=$("#accessDivision"),current=select.value;
  select.innerHTML='<option value="">Select a division</option>'+accessDivisions.map(d=>'<option value="'+esc(d.id)+'">'+esc(d.name)+'</option>').join("");
  if(current)select.value=current;
  renderAccessAssignments();syncAccessPermissionControls();
  $("#accessFormStatus").textContent="Access directory refreshed.";
 }catch(err){
  list.innerHTML='<div class="empty">The protected access directory is not available: '+esc(err.message)+'<br>The Phase 2.2 database migration must be reviewed and applied before assignments can be managed.</div>';
  $("#accessAssignmentCount").textContent="Unavailable";
 }
}
async function saveAccessAssignment(e){
 e.preventDefault();const f=e.currentTarget,status=$("#accessFormStatus");
 const userId=f.elements.user_id.value,divisionId=f.elements.division_id.value,role=f.elements.role.value;
 if(!userId||!divisionId){status.textContent="Select an account and a division first.";return}
 const permissions={};$("[data-access-permission]").forEach(el=>{if(el.checked)permissions[el.dataset.accessPermission]=true});
 const button=f.querySelector('[type="submit"]');button.disabled=true;button.textContent="Saving…";status.textContent="";
 try{
  const {error}=await client().rpc("cr_admin_set_division_access",{p_user_id:userId,p_division_id:divisionId,p_role:role,p_permissions:permissions,p_is_active:f.elements.is_active.checked});
  if(error)throw error;
  status.textContent="Division access saved and audit event recorded.";
  await loadAccessManager();
 }catch(err){status.textContent="Access change was not saved: "+err.message}
 finally{button.disabled=false;button.textContent="Save division access"}
}
\nfunction showTab(name){if(["analytics","live","divisions","roadmap","systems"].includes(name))window.CrowRulesCommandCenter?.activate(name);$$("#"+ "no-such-selector");$$(".tab").forEach(t=>{const active=t.dataset.tab===name;t.classList.toggle("active",active);t.setAttribute("aria-selected",String(active))});$$("#").forEach(()=>{});$$(".panel-section").forEach(p=>p.classList.toggle("active",p.id==="panel-"+name));if(name==="applications")renderApplications();if(name==="visionstudio")loadVisionStudio().catch(e=>notify(e.message,true));if(name==="people")renderPeople();if(name==="sitewide")loadSitewide().catch(e=>notify(e.message,true));if(name==="access")loadAccessManager()}\nasync function handleLogin(e){
 e.preventDefault();const f=e.currentTarget,v=formObject(f);const status=$("#loginStatus"),button=f.querySelector("button");button.disabled=true;button.textContent="Checking access…";status.textContent="";
 try{
  const {data,error}=await client().auth.signInWithPassword({email:v.email,password:v.password});
  if(error)throw error;
  const {data:userData,error:userError}=await client().auth.getUser();
  if(userError||!userData.user)throw Error("Could not verify this sign-in.");
  currentUser=userData.user;
  // The admin-only RLS policies are the actual gate. A successful signed-in session
  // alone is not enough to read or modify any recruitment records.
  const {data:isAdmin,error:accessError}=await client().rpc("recruitment_admin_access_check");
  if(accessError||isAdmin!==true)throw Error("This account is signed in but is not authorized for CrowRules recruitment administration.");
  $("#loginView").classList.add("hidden");$("#adminView").classList.remove("hidden");$("#logoutButton").classList.remove("hidden");
  $("#signedInLabel").textContent="Signed in as "+(currentUser.email||"verified administrator");
  publishAdminContext();
  await loadAll();
 }catch(err){
  try{await client().auth.signOut()}catch(_){}
  status.textContent=err.message||"Sign-in failed. Check your credentials and administrator access.";
 }finally{button.disabled=false;button.textContent="Sign in securely ↗"}
}
async function handleLogout(){await client().auth.signOut();window.CrowRulesAdminContext=null;window.dispatchEvent(new CustomEvent("crowrules-admin-logout"));currentUser=null;applications=[];interviews=[];positions=[];team=[];assignments=[];selectedApplication=null;$("#adminView").classList.add("hidden");$("#loginView").classList.remove("hidden");$("#logoutButton").classList.add("hidden");$("#loginForm").reset();$("#loginStatus").textContent="You have signed out."}

function youtubeId(value){
 try{
  const u=new URL(value);
  const host=u.hostname.toLowerCase().replace(/^www\./,"");
  if(host==="youtu.be")return u.pathname.split("/").filter(Boolean)[0]||"";
  if(host==="youtube.com"||host==="m.youtube.com"||host==="youtube-nocookie.com"){
   if(u.pathname==="/watch")return u.searchParams.get("v")||"";
   const parts=u.pathname.split("/").filter(Boolean);
   if(["embed","live","shorts","v"].includes(parts[0]))return parts[1]||"";
  }
 }catch(_){}
 return "";
}
function youtubeUrl(id){return "https://www.youtube.com/watch?v="+encodeURIComponent(id)}
function updateVisionPreview(){
 const f=$("#visionVideoForm");if(!f)return;
 const id=youtubeId(f.elements.video_url.value.trim());
 $("#visionVideoPreview").src=id?"https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id):"about:blank";
 $("#visionVideoPreviewTitle").textContent=f.elements.video_title.value.trim()||"Featured video preview";
}
async function loadVisionVideo(){
 const status=$("#visionVideoStatus");
 try{
  const {data,error}=await client().from("crowrules_vision_video_settings").select("*").eq("id",1).single();
  if(error)throw error;
  visionVideo=data;
  const f=$("#visionVideoForm");
  f.elements.video_url.value=youtubeUrl(data.youtube_video_id);
  f.elements.video_title.value=data.video_title||"";
  f.elements.video_description.value=data.video_description||"";
  updateVisionPreview();
  if(status)status.textContent="Saved video loaded.";
 }catch(err){if(status)status.textContent="Could not load the saved Vision video: "+(err.message||"Unknown error");}
}
async function saveVisionVideo(e){
 e.preventDefault();const f=e.currentTarget,status=$("#visionVideoStatus");
 const id=youtubeId(f.elements.video_url.value.trim());
 if(!/^[A-Za-z0-9_-]{11}$/.test(id)){status.textContent="Enter a valid YouTube video, livestream or Shorts URL.";return}
 const title=f.elements.video_title.value.trim();
 if(!title){status.textContent="Enter a title for the featured video.";return}
 const button=f.querySelector('[type="submit"]');button.disabled=true;button.textContent="Publishing…";status.textContent="";
 try{
  const {data,error}=await client().from("crowrules_vision_video_settings").update({
   youtube_video_id:id,video_title:title,video_description:f.elements.video_description.value.trim(),
   updated_at:new Date().toISOString(),updated_by:currentUser.id
  }).eq("id",1).select().single();
  if(error)throw error;
  visionVideo=data;status.textContent="Published. The public Vision page will now show this video.";
  notify("CrowRules Vision featured video updated.");
  updateVisionPreview();
 }catch(err){status.textContent="Could not publish the video: "+(err.message||"Unknown error");notify("Vision video update failed: "+(err.message||"Unknown error"),true)}
 finally{button.disabled=false;button.textContent="Save and publish video"}
}


async function loadVisionStudio(){
 const status=$("#visionContentStatus");
 try{
  const {data,error}=await client().from("crowrules_vision_content").select("content").eq("id",1).single();
  if(error)throw error;
  $("#visionContentJson").value=JSON.stringify(data.content||{},null,2);
  if(status)status.textContent="Saved Vision content loaded.";
  await loadVisionLeads();
 }catch(err){if(status)status.textContent="Could not load Vision content: "+(err.message||"Unknown error")}
}
async function saveVisionStudio(e){
 e.preventDefault();const status=$("#visionContentStatus"),button=e.currentTarget.querySelector('[type="submit"]');
 let content;try{content=JSON.parse($("#visionContentJson").value)}catch(err){status.textContent="JSON error: "+err.message;return}
 if(!content||typeof content!=="object"||Array.isArray(content)){status.textContent="Content must be a JSON object.";return}
 button.disabled=true;status.textContent="Publishing…";
 try{
  const {error}=await client().from("crowrules_vision_content").update({content,updated_at:new Date().toISOString(),updated_by:currentUser.id}).eq("id",1);
  if(error)throw error;status.textContent="Vision page content published.";notify("CrowRules Vision content updated.");
 }catch(err){status.textContent="Publish failed: "+(err.message||"Unknown error")}
 finally{button.disabled=false}
}
async function loadVisionLeads(){
 const host=$("#visionLeadList");if(!host)return;host.innerHTML='<div class="empty">Loading…</div>';
 const {data,error}=await client().from("crowrules_vision_leads").select("*").order("created_at",{ascending:false}).limit(150);
 if(error){host.innerHTML='<div class="empty">Could not load inquiries: '+esc(error.message)+'</div>';return}
 host.innerHTML=data.length?data.map(x=>'<article class="list-item"><div class="surface-head"><strong>'+esc(x.name)+' · '+esc(x.lead_type)+'</strong><small>'+date(x.created_at)+'</small></div><p><a href="mailto:'+esc(x.email)+'">'+esc(x.email)+'</a></p>'+(x.organization?'<p>'+esc(x.organization)+'</p>':'')+(x.message?'<p>'+esc(x.message)+'</p>':'')+'<button class="text-button" data-delete-vision-lead="'+esc(x.id)+'">Delete inquiry</button></article>').join(""):'<div class="empty">No Vision inquiries yet.</div>';
  $$("[data-delete-vision-lead]").forEach(b=>b.addEventListener("click",()=>deleteVisionLead(b.dataset.deleteVisionLead)));
}

async function deleteVisionLead(id){if(!window.confirm("Permanently delete this Vision inquiry?"))return;const {error}=await client().from("crowrules_vision_leads").delete().eq("id",id);if(error){notify("Could not delete inquiry: "+error.message,true);return}notify("Vision inquiry deleted.");await loadVisionLeads()}



function localDateTimeValue(d=new Date()){const offset=d.getTimezoneOffset()*60000;return new Date(d.getTime()-offset).toISOString().slice(0,16)}
function setHealth(id,textId,ok,text){const dot=$(id),label=$(textId);if(dot)dot.classList.toggle("warning",!ok);if(label)label.textContent=text}
async function fetchAnalyticsEventWindow(since,pageSize=1000,maxRows=50000){
 const rows=[];
 for(let start=0;start<maxRows;start+=pageSize){
  const result=await client().from("analytics_events").select("session_id,property,page_url,event_name,created_at").gte("created_at",since).order("created_at",{ascending:true}).range(start,start+pageSize-1);
  if(result.error)return {data:null,error:result.error};
  rows.push(...(result.data||[]));
  if((result.data||[]).length<pageSize)break;
 }
 return {data:rows,error:null};
}
async function loadDashboard(){
 const since=new Date(Date.now()-30*86400000).toISOString().slice(0,10),liveSince=new Date(Date.now()-75*1000).toISOString();
 const [analytics,events,realtime,activityRows,announcements,podcastShows,podcastEpisodes,tacomaEpisodes,backDeckEpisodes,backDeckBroadcasts,backDeckSchedule]=await Promise.all([
  client().from("analytics_daily").select("day,property,visitors,page_views").gte("day",since).order("day",{ascending:true}).limit(1000),
  fetchAnalyticsEventWindow(new Date(Date.now()-30*86400000).toISOString()),
  client().from("analytics_realtime").select("session_id,property,page_url,activity_type,last_seen_at,metadata").gte("last_seen_at",liveSince).limit(500),
  client().from("activity").select("*").order("created_at",{ascending:false}).limit(30),
  client().from("crowrules_universe_announcements").select("*").order("created_at",{ascending:false}).limit(30),
  client().from("podcasts").select("id,status"),
  client().from("podcast_episodes").select("id,is_published"),
  client().from("tn_production_episodes").select("id,status"),
  client().from("back_deck_episodes").select("id,is_published"),
  client().from("back_deck_live_broadcasts").select("id,status,title,updated_at"),
  client().from("back_deck_broadcast_schedule").select("id,status,starts_at").gte("starts_at",new Date().toISOString())
 ]);
 dashboardAnalytics=analytics.data||[];dashboardEvents=events.data||[];dashboardRealtime=realtime.data||[];dashboardActivityRows=activityRows.data||[];dashboardAnnouncements=announcements.data||[];
 dashboardOperations={
  podcastShows:{rows:podcastShows.data||[],error:podcastShows.error},
  podcastEpisodes:{rows:podcastEpisodes.data||[],error:podcastEpisodes.error},
  tacomaEpisodes:{rows:tacomaEpisodes.data||[],error:tacomaEpisodes.error},
  backDeckEpisodes:{rows:backDeckEpisodes.data||[],error:backDeckEpisodes.error},
  backDeckBroadcasts:{rows:backDeckBroadcasts.data||[],error:backDeckBroadcasts.error},
  backDeckSchedule:{rows:backDeckSchedule.data||[],error:backDeckSchedule.error}
 };
 setHealth("#healthAnalyticsDot","#healthAnalyticsText",!analytics.error&&!events.error,(analytics.error||events.error)?"Analytics unavailable":dashboardAnalytics.length?"Connected · daily rollups available":dashboardEvents.length?"Connected · event tracking fallback":"Connected · awaiting traffic");
 setHealth("#healthRealtimeDot","#healthRealtimeText",!realtime.error,realtime.error?"Live presence unavailable":new Set(dashboardRealtime.map(x=>x.metadata?.visitor_id||x.session_id).filter(Boolean)).size+" active visitors");
 setHealth("#healthContentDot","#healthContentText",!announcements.error,announcements.error?"Announcement service unavailable":"Company announcements connected");
 renderDashboard();
 await loadCalendar();
 loadDeploymentHealth().catch(()=>setHealth("#healthDeployDot","#healthDeployText",false,"Deployment status unavailable"));
}
async function loadDeploymentHealth(){
 const response=await fetch("https://api.github.com/repos/crowrulesentertainment-oss/crowrulesentertainment/pages",{headers:{"Accept":"application/vnd.github+json"},cache:"no-store"});
 if(!response.ok)throw Error("GitHub Pages status request failed ("+response.status+")");
 const page=await response.json(),status=String(page.status||"unknown").toLowerCase();
 const ok=status==="built";
 setHealth("#healthDeployDot","#healthDeployText",ok,ok?"Published · "+(page.html_url||"GitHub Pages"):"Deployment: "+status);
}
const CALENDAR_DIVISIONS={"company":"Company-wide","podcasting":"Podcasting","tacoma-nights":"Tacoma Nights","back-deck-live":"Back Deck Live","productions":"CrowRules Productions"};
const CALENDAR_TYPES={"recording":"Recording","deadline":"Deadline","premiere":"Premiere","livestream":"Livestream","meeting":"Meeting","milestone":"Milestone"};
function localDateTime(value){if(!value)return "";const d=new Date(value);if(Number.isNaN(d.getTime()))return "";const pad=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+"T"+pad(d.getHours())+":"+pad(d.getMinutes())}
function calendarEvent(id,title,division,type,when,source,status,notes){if(!when)return null;const d=new Date(when);if(Number.isNaN(d.getTime()))return null;return {id,title:title||"Untitled event",division,type,starts_at:d.toISOString(),source,status:status||"scheduled",notes:notes||"",manual:false}}
async function loadCalendar(){
 const from=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1).toISOString();
 const to=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+2,1).toISOString();
 const queries=await Promise.all([
  client().from("company_calendar_events").select("*").gte("starts_at",from).lt("starts_at",to).order("starts_at"),
  client().from("podcast_episodes").select("id,title,scheduled_at,release_date,status,production_stage").or("scheduled_at.not.is.null,release_date.not.is.null").limit(1000),
  client().from("tn_production_episodes").select("id,title,premiere_at,status").not("premiere_at","is",null).limit(500),
  client().from("back_deck_production_episodes").select("id,title,status,target_recording_at,target_publish_at").limit(500),
  client().from("back_deck_broadcast_schedule").select("id,title,status,starts_at,ends_at,notes").gte("starts_at",from).lt("starts_at",to).limit(500),
  client().from("back_deck_production_tasks").select("id,title,status,due_at,description").not("due_at","is",null).gte("due_at",from).lt("due_at",to).limit(500)
 ]);
 const manual=queries[0].error?[]:queries[0].data||[];
 const sources=[];
 if(!queries[1].error)(queries[1].data||[]).forEach(x=>{const ev=calendarEvent("podcast-"+x.id,x.title,"podcasting","premiere",x.scheduled_at||x.release_date,"podcasting",x.status,x.production_stage);if(ev)sources.push(ev)});
 if(!queries[2].error)(queries[2].data||[]).forEach(x=>{const ev=calendarEvent("tacoma-"+x.id,x.title,"tacoma-nights","premiere",x.premiere_at,"tacoma-nights",x.status);if(ev)sources.push(ev)});
 if(!queries[3].error)(queries[3].data||[]).forEach(x=>{const rec=calendarEvent("bd-rec-"+x.id,(x.title||"Episode")+" · Recording","back-deck-live","recording",x.target_recording_at,"back-deck-live",x.status);const pub=calendarEvent("bd-pub-"+x.id,(x.title||"Episode")+" · Publish","back-deck-live","premiere",x.target_publish_at,"back-deck-live",x.status);if(rec)sources.push(rec);if(pub)sources.push(pub)});
 if(!queries[4].error)(queries[4].data||[]).forEach(x=>{const ev=calendarEvent("bd-live-"+x.id,x.title,"back-deck-live","livestream",x.starts_at,"back-deck-live",x.status,x.notes);if(ev)ev.ends_at=x.ends_at;if(ev)sources.push(ev)});
 if(!queries[5].error)(queries[5].data||[]).forEach(x=>{const ev=calendarEvent("bd-task-"+x.id,x.title,"back-deck-live","deadline",x.due_at,"back-deck-live",x.status,x.description);if(ev)sources.push(ev)});
 companyCalendarEvents=manual.map(x=>({...x,manual:true}));calendarSourceEvents=sources;
 renderCompanyCalendar();
}
function calendarFilteredEvents(){const all=companyCalendarEvents.concat(calendarSourceEvents);return all.filter(x=>!calendarDivisionFilter||x.division===calendarDivisionFilter).filter(x=>x.status!=="cancelled")}
function renderCompanyCalendar(){
 const grid=$("#companyCalendarGrid");if(!grid)return;
 const y=calendarMonth.getFullYear(),m=calendarMonth.getMonth(),first=new Date(y,m,1),start=new Date(y,m,1-first.getDay()),today=new Date();today.setHours(0,0,0,0);
 $("#calendarMonthLabel").textContent=calendarMonth.toLocaleDateString(undefined,{month:"long",year:"numeric"});
 const events=calendarFilteredEvents(),days=[];
 for(let i=0;i<42;i++){const d=new Date(start);d.setDate(start.getDate()+i);const key=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");const items=events.filter(e=>localDateTime(e.starts_at).slice(0,10)===key);days.push('<div class="calendar-day '+(d.getMonth()!==m?"outside":"")+' '+(d.getTime()===today.getTime()?"today":"")+'"><span class="calendar-day-number">'+d.getDate()+'</span><div class="calendar-day-events">'+items.slice(0,3).map(e=>'<button type="button" class="calendar-event-chip type-'+esc(e.event_type)+'" data-calendar-focus="'+esc(e.id)+'" title="'+esc(e.title)+'">'+esc(e.title)+'</button>').join("")+(items.length>3?'<small>+'+(items.length-3)+' more</small>':"")+'</div></div>')}
 grid.innerHTML=days.join("");
 const monthEvents=events.filter(e=>{const d=new Date(e.starts_at);return d.getFullYear()===y&&d.getMonth()===m}).sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at));
 $("#companyCalendarAgenda").innerHTML=monthEvents.map(e=>'<div class="calendar-agenda-row"><div class="calendar-agenda-date"><strong>'+new Date(e.starts_at).toLocaleDateString(undefined,{day:"2-digit"})+'</strong><small>'+new Date(e.starts_at).toLocaleDateString(undefined,{month:"short"})+'</small></div><div class="calendar-agenda-main"><strong>'+esc(e.title)+'</strong><small>'+esc(CALENDAR_DIVISIONS[e.division]||e.division)+' · '+esc(CALENDAR_TYPES[e.event_type]||e.event_type)+' · '+date(e.starts_at)+'</small>'+(e.notes?'<small>'+esc(e.notes)+'</small>':"")+'</div>'+(e.manual?'<div class="calendar-agenda-actions"><button type="button" class="btn btn-quiet btn-small" data-calendar-edit="'+esc(e.id)+'">Edit</button><button type="button" class="btn btn-quiet btn-small" data-calendar-delete="'+esc(e.id)+'">Delete</button></div>':'<span class="pill">Linked</span>')+'</div>').join("")||'<div class="empty">No events scheduled for this month. Add a milestone or production date below.</div>';
}
function resetCalendarForm(){const f=$("#companyCalendarForm");if(!f)return;f.reset();editingCalendarId=null;$("#calendarFormTitle").textContent="Create calendar event";$("#calendarCancelEdit").classList.add("hidden");f.elements.event_type.value="milestone";f.querySelectorAll('[name="reminder_offsets"]').forEach(c=>c.checked=true);$("#calendarFormStatus").textContent=""}
function editCalendarEvent(id){const e=companyCalendarEvents.find(x=>x.id===id);if(!e)return;const f=$("#companyCalendarForm");editingCalendarId=id;f.elements.title.value=e.title;f.elements.division.value=e.division;f.elements.event_type.value=e.event_type;f.elements.starts_at.value=localDateTime(e.starts_at);f.elements.ends_at.value=localDateTime(e.ends_at);f.elements.location.value=e.location||"";f.elements.notes.value=e.notes||"";f.querySelectorAll('[name="reminder_offsets"]').forEach(c=>c.checked=(e.reminder_offsets_minutes||[1440,60,15]).includes(Number(c.value)));$("#calendarFormTitle").textContent="Edit calendar event";$("#calendarCancelEdit").classList.remove("hidden");f.scrollIntoView({behavior:"smooth",block:"center"})}
async function saveCalendarEvent(e){e.preventDefault();const f=e.currentTarget,v=formObject(f),start=new Date(v.starts_at),end=v.ends_at?new Date(v.ends_at):null;if(end&&end<start){notify("The event end must be after its start.",true);return}const payload={title:v.title.trim(),division:v.division,event_type:v.event_type,starts_at:start.toISOString(),ends_at:end?end.toISOString():null,location:v.location||null,notes:v.notes||null,reminder_offsets_minutes:Array.from(f.querySelectorAll('[name="reminder_offsets"]:checked')).map(c=>Number(c.value)),updated_at:new Date().toISOString()};const result=editingCalendarId?await client().from("company_calendar_events").update(payload).eq("id",editingCalendarId):await client().from("company_calendar_events").insert({...payload,created_by:currentUser.id});if(result.error){notify("Could not save calendar event: "+result.error.message,true);return}const wasEditing=!!editingCalendarId;resetCalendarForm();notify(wasEditing?"Calendar event updated.":"Calendar event added.");await loadCalendar()}
async function deleteCalendarEvent(id){if(!confirm("Delete this company calendar event?"))return;const {error}=await client().from("company_calendar_events").delete().eq("id",id);if(error){notify("Could not delete event: "+error.message,true);return}notify("Calendar event deleted.");await loadCalendar()}
function dedupeCompanyPageViews(rows){
 const seen=new Map(),out=[];
 rows.filter(x=>/^(page_view|pageview)$/i.test(x.event_name||"")).slice().sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)).forEach(x=>{
  const key=[x.session_id||"no-session",x.property||"",x.page_url||"/"].join("|"),t=new Date(x.created_at).getTime(),prior=seen.get(key);
  if(prior==null||t-prior>30000){out.push(x);seen.set(key,t)}
 });
 return out;
}
function renderDashboard(){
 const cutoff=new Date(Date.now()-7*86400000).toISOString(),cutoffDay=cutoff.slice(0,10);
 const recentEvents=dashboardEvents.filter(x=>x.created_at>=cutoff),recentViews=dedupeCompanyPageViews(recentEvents);
 const visitors=new Set(recentViews.map(x=>x.session_id).filter(Boolean)).size;
 const views=recentViews.length;
 const liveVisitors=new Set(dashboardRealtime.map(x=>x.metadata?.visitor_id||x.session_id).filter(Boolean)).size;
 $("#dashVisitors").textContent=visitors.toLocaleString();$("#dashPageViews").textContent=views.toLocaleString();$("#dashLiveVisitors").textContent=liveVisitors.toLocaleString();
 $("#dashVisitorsNote").textContent="Unique anonymous sessions · deduplicated views";
 $("#dashPending").textContent=applications.filter(a=>a.status==="new").length.toLocaleString();
 const active=team.filter(m=>m.status==="active"),staff=team.filter(m=>(m.member_type||"staff")==="staff"),vols=team.filter(m=>m.member_type==="volunteer");
 $("#dashInterviews").textContent=interviews.filter(i=>i.status==="scheduled"&&new Date(i.scheduled_at)>=new Date()).length;
 $("#dashPositions").textContent=positions.filter(p=>p.is_active).length;
 $("#dashStaff").textContent=staff.length;$("#dashVolunteers").textContent=vols.length;$("#dashActivePeople").textContent=active.length;$("#dashAssignments").textContent=assignments.filter(a=>a.status==="active"||a.status==="in_progress").length;
 const statuses=[["New","new"],["Reviewing","reviewing"],["In conversation","intro_requested","conversation_scheduled","follow_up"],["Future pipeline","funding_pipeline"]];
 $("#dashboardPipeline").innerHTML=statuses.map(([label,...keys])=>{const n=applications.filter(a=>keys.includes(a.status)).length;return '<div class="pipeline-row"><span>'+esc(label)+'</span><strong>'+n+'</strong><i><b style="width:'+Math.min(100,applications.length?n/applications.length*100:0)+'%"></b></i></div>'}).join("");
 const days=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const key=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);const ev=dedupeCompanyPageViews(dashboardEvents.filter(x=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(x.created_at))===key));days.push({key,label:d.toLocaleDateString("en-US",{timeZone:"America/Los_Angeles",month:"short",day:"numeric"}),value:new Set(ev.map(x=>x.session_id).filter(Boolean)).size})}
 const divisionDefs=[["Podcasting","podcasting"],["Tacoma Nights","tacoma-nights"],["Back Deck Live","back-deck-live"],["CrowRules Productions","productions"],["Company website","company"]];
 const divisionRows=divisionDefs.map(([label,key])=>{const rows=dedupeCompanyPageViews(dashboardEvents.filter(x=>String(x.property||"").toLowerCase()===key));const sessions=new Set(rows.map(x=>x.session_id).filter(Boolean)).size;const views=rows.length;const latest=rows.reduce((v,x)=>!v||x.created_at>v?x.created_at:v,null);return {label,key,sessions,views,latest}});
 $("#companyDivisionStats").innerHTML=divisionRows.map(x=>'<div class="division-stat"><div><strong>'+esc(x.label)+'</strong><small>'+esc(x.latest?("Latest activity "+date(x.latest)):"Waiting for first event")+'</small></div><div class="division-stat-numbers"><strong>'+x.sessions.toLocaleString()+'</strong><small>sessions</small><strong>'+x.views.toLocaleString()+'</strong><small>views</small></div></div>').join("");

 const ops=dashboardOperations||{};
 const count=(key)=>ops[key]&&!ops[key].error?ops[key].rows.length:null;
 const published=(key,field)=>ops[key]&&!ops[key].error?ops[key].rows.filter(x=>x[field]===true).length:null;
 const activeCount=(key,valid)=>ops[key]&&!ops[key].error?ops[key].rows.filter(x=>valid.includes(String(x.status||"").toLowerCase())).length:null;
 const bdRows=dedupeCompanyPageViews(dashboardEvents.filter(x=>String(x.property||"").toLowerCase()==="back-deck-live"));const bdViews=bdRows.length;
 const bdSessions=new Set(bdRows.map(x=>x.session_id).filter(Boolean)).size;
 const opCards=[
  {name:"Podcasting",metrics:[["Shows",count("podcastShows")],["Episodes",count("podcastEpisodes")],["Published episodes",published("podcastEpisodes","is_published")]],note:"Creator podcast catalog"},
  {name:"Tacoma Nights",metrics:[["Production episodes",count("tacomaEpisodes")],["Completed / published",activeCount("tacomaEpisodes",["published","complete","completed"])],["In progress",activeCount("tacomaEpisodes",["idea","planning","planned","in_progress","recording","editing"]) ]],note:"Production pipeline"},
  {name:"Back Deck Live",metrics:[["Published episodes",published("backDeckEpisodes","is_published")],["Live broadcasts",activeCount("backDeckBroadcasts",["live","active"])],["Upcoming broadcasts",count("backDeckSchedule")],["30-day views",bdViews],["30-day sessions",bdSessions]],note:"Broadcast and audience activity"}
 ];
 $("#companyOperationalStats").innerHTML=opCards.map(card=>'<section class="operational-card"><h3>'+esc(card.name)+'</h3><div class="operational-metrics">'+card.metrics.map(([label,value])=>'<div><strong>'+(value===null?"—":Number(value).toLocaleString())+'</strong><small>'+esc(label)+'</small></div>').join("")+'</div><small class="operational-note">'+esc(card.note)+'</small></section>').join("");
 const max=Math.max(1,...days.map(x=>x.value));
 $("#dashboardTraffic").innerHTML=days.map(x=>'<div class="traffic-bar"><span>'+esc(x.label)+'</span><i><b style="width:'+Math.max(x.value?2:0,x.value/max*100)+'%"></b></i><strong>'+x.value.toLocaleString()+'</strong></div>').join("")||'<div class="empty">No traffic data recorded yet.</div>';
 const freshest=dashboardAnalytics.length?dashboardAnalytics.reduce((a,b)=>a.day>b.day?a:b).day:dashboardEvents.length?new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(dashboardEvents[dashboardEvents.length-1].created_at)):null;$("#trafficFreshness").textContent=(dashboardAnalytics.length?"Latest rollup: ":"Latest event: ")+(freshest||"No data");
 $("#dashboardPeopleActivity").innerHTML=active.slice().sort((a,b)=>new Date(b.updated_at||b.created_at)-new Date(a.updated_at||a.created_at)).slice(0,4).map(m=>'<div class="compact-item"><span class="mini-avatar">'+esc(initials(m.full_name))+'</span><span class="item-main"><strong>'+esc(m.full_name)+'</strong><small>'+esc(m.title)+' · '+esc(m.member_type||"staff")+'</small></span><span class="pill">Active</span></div>').join("")||'<div class="empty">No active people records yet.</div>';
 renderDashboardAnnouncements();renderDashboardActivity();
}
function renderDashboardAnnouncements(){
 $("#announcementCount").textContent=dashboardAnnouncements.length+" records";
 $("#dashboardAnnouncements").innerHTML=dashboardAnnouncements.slice(0,8).map(a=>'<article class="list-card"><div class="list-card-head"><strong>'+esc(a.title)+'</strong><span class="pill '+(a.is_active?"completed":"")+'">'+(a.is_active?"Active":"Draft")+'</span></div><small>'+esc(a.division||"company")+" · "+date(a.starts_at)+'</small><p>'+esc(a.body)+'</p><div class="inline-actions"><button class="btn btn-outline btn-small" data-ann-edit="'+esc(a.id)+'">Edit</button><button class="text-button" data-ann-delete="'+esc(a.id)+'">Delete</button></div></article>').join("")||'<div class="empty">No company announcements yet.</div>';
 $$("[data-ann-edit]").forEach(b=>b.addEventListener("click",()=>editAnnouncement(b.dataset.annEdit)));
 $$("[data-ann-delete]").forEach(b=>b.addEventListener("click",()=>deleteAnnouncement(b.dataset.annDelete)));
}
function renderDashboardActivity(){
 const events=[];
 dashboardActivityRows.forEach(x=>events.push({at:x.created_at,title:x.title||x.event_type||"Company activity",detail:x.description||x.source||"System activity",kind:x.source||"System"}));
 applications.slice(0,12).forEach(x=>events.push({at:x.created_at,title:"New recruitment interest: "+x.name,detail:x.role_title||"General interest",kind:"Recruitment"}));
 interviews.slice(0,12).forEach(x=>events.push({at:x.created_at,title:"Conversation "+(x.status||"updated"),detail:applications.find(a=>a.id===x.application_id)?.name||"Applicant",kind:"Interviews"}));
 team.slice(0,12).forEach(x=>events.push({at:x.updated_at||x.created_at,title:"People record: "+x.full_name,detail:(x.member_type||"staff")+" · "+(x.status||"planned"),kind:"People"}));
 assignments.slice(0,12).forEach(x=>events.push({at:x.updated_at||x.created_at,title:"Assignment plan: "+x.title,detail:x.status||"planned",kind:"Operations"}));
 events.sort((a,b)=>new Date(b.at||0)-new Date(a.at||0));
 $("#dashboardActivity").innerHTML=events.slice(0,18).map(x=>'<div class="activity-item"><span class="activity-mark"></span><div><strong>'+esc(x.title)+'</strong><p>'+esc(x.detail)+'</p><small>'+esc(x.kind)+' · '+date(x.at)+'</small></div></div>').join("")||'<div class="empty">Company activity will appear here as records are created and updated.</div>';
}
function editAnnouncement(id){
 const a=dashboardAnnouncements.find(x=>x.id===id);if(!a)return;editingAnnouncementId=id;const f=$("#announcementForm");
 f.elements.id.value=id;f.elements.title.value=a.title||"";f.elements.body.value=a.body||"";f.elements.division.value=a.division||"company";f.elements.priority.value=String(a.priority??0);f.elements.starts_at.value=a.starts_at?localDateTimeValue(new Date(a.starts_at)):"";f.elements.ends_at.value=a.ends_at?localDateTimeValue(new Date(a.ends_at)):"";f.elements.target_url.value=a.target_url||"";f.elements.is_featured.checked=!!a.is_featured;f.elements.is_active.checked=!!a.is_active;
 $("#announcementSave").textContent="Save announcement";$("#announcementCancel").classList.remove("hidden");f.scrollIntoView({behavior:"smooth",block:"center"});
}
function resetAnnouncementForm(){editingAnnouncementId=null;const f=$("#announcementForm");f.reset();f.elements.id.value="";f.elements.starts_at.value=localDateTimeValue();f.elements.is_active.checked=true;$("#announcementSave").textContent="Publish announcement";$("#announcementCancel").classList.add("hidden");$("#announcementStatus").textContent=""}
async function saveAnnouncement(e){
 e.preventDefault();const f=e.currentTarget,v=formObject(f),status=$("#announcementStatus");setBusy(f,true);
 const payload={title:v.title.trim(),body:v.body.trim(),division:v.division,priority:Number(v.priority)||0,starts_at:new Date(v.starts_at).toISOString(),ends_at:v.ends_at?new Date(v.ends_at).toISOString():null,target_url:v.target_url||null,is_featured:isChecked(f,"is_featured"),is_active:isChecked(f,"is_active"),updated_at:new Date().toISOString()};
 const result=editingAnnouncementId?await client().from("crowrules_universe_announcements").update(payload).eq("id",editingAnnouncementId):await client().from("crowrules_universe_announcements").insert({...payload,created_by:currentUser.id});
 setBusy(f,false);if(result.error){status.textContent="Could not save announcement: "+result.error.message;return}
 status.textContent="Announcement saved.";notify("Company announcement saved.");resetAnnouncementForm();await loadDashboard();
}
async function deleteAnnouncement(id){if(!confirm("Permanently delete this company announcement?"))return;const {error}=await client().from("crowrules_universe_announcements").delete().eq("id",id);if(error){notify("Could not delete announcement: "+error.message,true);return}notify("Announcement deleted.");await loadDashboard()}

function renderPeople(){
 const q=($("#peopleSearch")?.value||"").trim().toLowerCase(),type=$("#peopleTypeFilter")?.value||"",status=$("#peopleStatusFilter")?.value||"";
 const rows=team.filter(m=>(!type||(m.member_type||"staff")===type)&&(!status||m.status===status)&&(!q||[m.full_name,m.title,m.department,m.division,m.bio].join(" ").toLowerCase().includes(q)));
 const count=t=>team.filter(m=>(m.member_type||"staff")===t).length;
 $("#peopleStaffCount").textContent=count("staff");$("#peopleVolunteerCount").textContent=count("volunteer");$("#peopleActiveCount").textContent=team.filter(m=>m.status==="active").length;$("#peoplePrivateCount").textContent=team.filter(m=>!m.is_public).length;
 $("#peopleDirectory").innerHTML=rows.map(m=>'<article class="list-card"><div class="list-card-head"><strong>'+esc(m.full_name)+'</strong><span class="pill">'+esc((m.member_type||"staff").replace("_"," "))+'</span></div><small>'+esc(m.title)+' · '+esc(m.department||m.division||"Company-wide")+'</small><p>'+esc(m.bio||"No bio added.")+'</p><div class="team-record-meta"><span>Status: '+esc(m.status)+'</span><span>'+(m.is_public?"Public approved":"Private")+'</span></div><div class="inline-actions"><button class="btn btn-outline btn-small" data-person-edit="'+esc(m.id)+'">Edit record</button><button class="text-button" data-person-delete="'+esc(m.id)+'">Delete</button></div></article>').join("")||'<div class="empty">No people match these filters.</div>';
 $$("[data-person-edit]").forEach(b=>b.addEventListener("click",()=>{showTab("team");startTeamEdit(b.dataset.personEdit)}));
 $$("[data-person-delete]").forEach(b=>b.addEventListener("click",()=>deleteRow("recruitment_team_members",b.dataset.personDelete,"Permanently delete this person record? Related assignment records may prevent deletion.")));
}
function toLocalInput(value){
 if(!value)return "";
 const d=new Date(value);if(Number.isNaN(d.getTime()))return "";
 return localDateTimeValue(d);
}
function setUniversalNoticeForm(row){
 const f=$("#universalNoticeForm");if(!f)return;
 const content=row?.content||{};
 f.elements.title.value=content.title||"";
 f.elements.message.value=content.message||"";
 f.elements.severity.value=["info","warning","important"].includes(content.severity)?content.severity:"info";
 f.elements.publishTarget.value=["banner","inbox","both"].includes(content.publishTarget)?content.publishTarget:"banner";
 f.elements.actionLabel.value=content.actionLabel||"";
 f.elements.actionUrl.value=content.actionUrl||"";
 f.elements.startAt.value=toLocalInput(content.startAt);
 f.elements.endAt.value=toLocalInput(content.endAt);
 f.elements.enabled.checked=content.enabled===true;
 f.elements.is_published.checked=row?.is_published===true;
 f.elements.dismissible.checked=content.dismissible!==false;
 f.elements.rememberDismissal.checked=content.rememberDismissal!==false;
 const badge=$("#universalNoticeStatusBadge");
 if(badge)badge.textContent=row?.is_published&&content.enabled?"Published · Enabled":row?.is_published?"Published · Disabled":"Draft · Unpublished";
}
async function loadUniversalNotice(){
 const {data,error}=await client().from("crowrules_sitewide_content").select("*").eq("page_key","universal-notification").maybeSingle();
 if(error)throw error;
 const row=data||null;
 setUniversalNoticeForm(row);
 $("#universalNoticeFormStatus").textContent=row?"Loaded saved universal notification settings.":"No universal notification record found yet. Saving will create one.";
 return row;
}
async function saveUniversalNotice(e){
 e.preventDefault();
 const f=e.currentTarget,status=$("#universalNoticeFormStatus"),v=formObject(f);
 const title=(v.title||"").trim(),message=(v.message||"").trim(),actionLabel=(v.actionLabel||"").trim(),actionUrl=(v.actionUrl||"").trim();
 if((actionLabel&&!actionUrl)||(!actionLabel&&actionUrl)){status.textContent="Enter both an action label and URL, or leave both blank.";return}
 if(actionUrl){try{const u=new URL(actionUrl);if(!["http:","https:"].includes(u.protocol))throw Error();}catch(_){status.textContent="The action URL must be a valid HTTP or HTTPS link.";return}}
 if(v.startAt&&v.endAt&&new Date(v.endAt)<=new Date(v.startAt)){status.textContent="The end time must be later than the start time.";return}
 if(isChecked(f,"enabled")&&isChecked(f,"is_published")&&!message){status.textContent="Add a message before enabling and publishing the notification.";return}
 setBusy(f,true);
 const {data:existing,error:lookupError}=await client().from("crowrules_sitewide_content").select("id,meta_title,meta_description").eq("page_key","universal-notification").maybeSingle();
 if(lookupError){setBusy(f,false);status.textContent="Could not load existing notification: "+lookupError.message;return}
 const content={
  type:"universal_notification",enabled:isChecked(f,"enabled"),status:isChecked(f,"is_published")?"published":"draft",
  scope:"all_crowrules_websites",publishTarget:v.publishTarget||"banner",display:(v.publishTarget||"banner")==="inbox"?"notification_inbox":"sitewide_banner",position:"top",
  dismissible:isChecked(f,"dismissible"),rememberDismissal:isChecked(f,"rememberDismissal"),
  startAt:v.startAt?new Date(v.startAt).toISOString():null,endAt:v.endAt?new Date(v.endAt).toISOString():null,
  severity:v.severity||"info",title,message,actionLabel,actionUrl,
  notes:"Managed from the CrowRules Company Administration Center."
 };
 const patch={page_title:"CrowRules Universal Notification",meta_title:"CrowRules Universal Notification",meta_description:"Central sitewide announcement settings for the CrowRules network.",content,is_published:isChecked(f,"is_published"),updated_at:new Date().toISOString(),updated_by:currentUser.id};
 const result=existing
  ? await client().from("crowrules_sitewide_content").update(patch).eq("id",existing.id)
  : await client().from("crowrules_sitewide_content").insert({...patch,page_key:"universal-notification"});
 setBusy(f,false);
 if(result.error){status.textContent="Save failed: "+result.error.message;return}
 const inboxEnabled=isChecked(f,"enabled")&&isChecked(f,"is_published")&&["inbox","both"].includes(v.publishTarget||"banner");
 const priority=({info:35,warning:65,important:85})[v.severity||"info"]||50;
 const broadcast={source_key:"admin-universal-notice",title:title||"CrowRules Announcement",body:message||"A CrowRules network update is available.",severity:v.severity||"info",priority,division:"CrowRules Network",action_url:actionUrl||null,is_published:inboxEnabled,starts_at:v.startAt?new Date(v.startAt).toISOString():null,ends_at:v.endAt?new Date(v.endAt).toISOString():null,created_by:currentUser.id,updated_at:new Date().toISOString()};
 const {error:broadcastError}=await client().from("crowrules_notification_broadcasts").upsert(broadcast,{onConflict:"source_key"});
 if(broadcastError){status.textContent="Settings saved, but inbox publishing failed: "+broadcastError.message;return}
 status.textContent=inboxEnabled?"Universal notification saved and published to the inbox.":(isChecked(f,"is_published")&&isChecked(f,"enabled")?"Universal banner published.":"Universal notification settings saved.");
 notify(isChecked(f,"is_published")&&isChecked(f,"enabled")?"Universal notification published and enabled.":"Universal notification settings saved.");
 await loadSitewide();await loadUniversalNotice();
}
async function disableUniversalNotice(){
 if(!confirm("Disable and unpublish the universal notification across CrowRules websites?"))return;
 const status=$("#universalNoticeFormStatus");
 const {data:row,error:readError}=await client().from("crowrules_sitewide_content").select("id,content").eq("page_key","universal-notification").maybeSingle();
 if(readError){status.textContent="Could not load notification: "+readError.message;return}
 if(!row){status.textContent="No notification record exists.";return}
 const content={...(row.content||{}),enabled:false,status:"draft"};
 const {error}=await client().from("crowrules_sitewide_content").update({content,is_published:false,updated_at:new Date().toISOString(),updated_by:currentUser.id}).eq("id",row.id);
 if(error){status.textContent="Could not disable notification: "+error.message;return}
 const {error:broadcastError}=await client().from("crowrules_notification_broadcasts").update({is_published:false,updated_at:new Date().toISOString()}).eq("source_key","admin-universal-notice");
 if(broadcastError){status.textContent="Banner disabled, but inbox unpublish failed: "+broadcastError.message;return}
 status.textContent="Notification disabled and unpublished across the network.";
 notify("Universal notification disabled and unpublished.");await loadSitewide();await loadUniversalNotice();
}
async function loadSitewide(){
 const host=$("#sitewideList");if(!host)return;
 const {data,error}=await client().from("crowrules_sitewide_content").select("*").order("page_key");
 if(error)throw error;sitewideRows=data||[];const notice=sitewideRows.find(x=>x.page_key==="universal-notification");if(notice)setUniversalNoticeForm(notice);
 host.innerHTML=sitewideRows.map(x=>'<article class="list-card"><div class="list-card-head"><strong>'+esc(x.page_title)+'</strong><span class="pill">'+(x.is_published?"Published":"Draft")+'</span></div><small>'+esc(x.page_key)+' · Updated '+date(x.updated_at,false)+'</small><p>'+esc(x.meta_description||"No meta description")+'</p><div class="inline-actions"><button class="btn btn-outline btn-small" data-sitewide-edit="'+esc(x.id)+'">Edit</button><button class="text-button" data-sitewide-delete="'+esc(x.id)+'">Delete</button></div></article>').join("")||'<div class="empty">No sitewide content records yet. Create your first page record.</div>';
 $$("[data-sitewide-edit]").forEach(b=>b.addEventListener("click",()=>editSitewide(b.dataset.sitewideEdit)));
 $$("[data-sitewide-delete]").forEach(b=>b.addEventListener("click",()=>deleteSitewide(b.dataset.sitewideDelete)));
}
function editSitewide(id){
 const x=sitewideRows.find(v=>v.id===id);if(!x)return;editingSitewideId=id;const f=$("#sitewideForm");
 f.elements.page_key.value=x.page_key;f.elements.page_key.readOnly=true;f.elements.page_title.value=x.page_title;f.elements.meta_title.value=x.meta_title||"";f.elements.meta_description.value=x.meta_description||"";f.elements.content.value=JSON.stringify(x.content||{},null,2);f.elements.is_published.checked=!!x.is_published;
 $("#sitewideFormHeading").textContent="Edit content record";$("#sitewideCancel").classList.remove("hidden");f.scrollIntoView({behavior:"smooth",block:"start"});
}
function resetSitewideForm(){editingSitewideId=null;const f=$("#sitewideForm");f.reset();f.elements.page_key.readOnly=false;f.elements.content.value='{}';$("#sitewideFormHeading").textContent="Create a page content record";$("#sitewideCancel").classList.add("hidden");}
async function saveSitewide(e){
 e.preventDefault();const f=e.currentTarget,v=formObject(f),status=$("#sitewideStatus");let content;
 try{content=JSON.parse(v.content)}catch(err){status.textContent="JSON error: "+err.message;return}
 if(!content||typeof content!=="object"||Array.isArray(content)){status.textContent="Content must be a JSON object.";return}
 setBusy(f,true);
 const patch={page_title:v.page_title.trim(),meta_title:v.meta_title||null,meta_description:v.meta_description||null,content,is_published:isChecked(f,"is_published"),updated_at:new Date().toISOString(),updated_by:currentUser.id};
 const result=editingSitewideId?await client().from("crowrules_sitewide_content").update(patch).eq("id",editingSitewideId):await client().from("crowrules_sitewide_content").insert({...patch,page_key:v.page_key.trim()});
 setBusy(f,false);if(result.error){status.textContent="Save failed: "+result.error.message;return}
 status.textContent="Content record saved.";notify("Sitewide content record saved.");resetSitewideForm();await loadSitewide();
}
async function deleteSitewide(id){if(!confirm("Delete this sitewide content record? This cannot be undone."))return;const {error}=await client().from("crowrules_sitewide_content").delete().eq("id",id);if(error){notify("Delete failed: "+error.message,true);return}notify("Sitewide content record deleted.");await loadSitewide()}

function wireCalendar(){
 $("#companyCalendarForm").addEventListener("submit",saveCalendarEvent);
 $("#calendarCancelEdit").addEventListener("click",resetCalendarForm);
 $("#calendarPrev").addEventListener("click",()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1);loadCalendar().catch(e=>notify("Calendar: "+e.message,true))});
 $("#calendarNext").addEventListener("click",()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,1);loadCalendar().catch(e=>notify("Calendar: "+e.message,true))});
 $("#calendarToday").addEventListener("click",()=>{calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);loadCalendar().catch(e=>notify("Calendar: "+e.message,true))});
 $("#calendarRefresh").addEventListener("click",()=>loadCalendar().then(()=>notify("Production calendar refreshed.")).catch(e=>notify("Calendar: "+e.message,true)));
 $("#calendarDivisionFilter").addEventListener("change",e=>{calendarDivisionFilter=e.target.value;renderCompanyCalendar()});
 $("#companyCalendarGrid").addEventListener("click",e=>{const b=e.target.closest("[data-calendar-focus]");if(b){const row=companyCalendarEvents.find(x=>x.id===b.dataset.calendarFocus);if(row)editCalendarEvent(row.id);else notify("This item is linked to a division schedule. Edit it in that division's production tools.")}});
 $("#companyCalendarAgenda").addEventListener("click",e=>{const edit=e.target.closest("[data-calendar-edit]"),del=e.target.closest("[data-calendar-delete]");if(edit)editCalendarEvent(edit.dataset.calendarEdit);if(del)deleteCalendarEvent(del.dataset.calendarDelete)});
}
function wireForms(){
 wireCalendar();$("#announcementForm").addEventListener("submit",saveAnnouncement);$("#announcementCancel").addEventListener("click",resetAnnouncementForm);$("#refreshDashboard").addEventListener("click",()=>loadDashboard().then(()=>notify("Company dashboard refreshed.")).catch(e=>notify(e.message,true)));resetAnnouncementForm();$("#sitewideForm").addEventListener("submit",saveSitewide);$("#universalNoticeForm").addEventListener("submit",saveUniversalNotice);$("#universalNoticeReload").addEventListener("click",()=>loadUniversalNotice().catch(e=>$("#universalNoticeFormStatus").textContent="Load failed: "+e.message));$("#universalNoticeDisable").addEventListener("click",disableUniversalNotice);$("#sitewideCancel").addEventListener("click",resetSitewideForm);$("#sitewideRefresh").addEventListener("click",()=>loadSitewide().catch(e=>notify(e.message,true)));$("#peopleRefresh").addEventListener("click",()=>loadAll().then(()=>notify("People directory refreshed.")).catch(e=>notify(e.message,true)));$("#peopleSearch").addEventListener("input",renderPeople);$("#peopleTypeFilter").addEventListener("change",renderPeople);$("#peopleStatusFilter").addEventListener("change",renderPeople);
 $("#accessSearchForm").addEventListener("submit",searchAccessUsers);$("#accessAssignmentForm").addEventListener("submit",saveAccessAssignment);$("#accessRole").addEventListener("change",syncAccessPermissionControls);$("#accessRefresh").addEventListener("click",loadAccessManager);$("#accessReset").addEventListener("click",resetAccessForm);
 $("#visionContentForm").addEventListener("submit",saveVisionStudio);$("#visionContentReload").addEventListener("click",loadVisionStudio);$("#refreshVisionLeads").addEventListener("click",loadVisionLeads);
 $("#visionVideoForm").addEventListener("submit",saveVisionVideo);$("#visionVideoUrl").addEventListener("input",updateVisionPreview);$("#visionVideoTitle").addEventListener("input",updateVisionPreview);$("#visionVideoReset").addEventListener("click",loadVisionVideo);
 $("#loginForm").addEventListener("submit",handleLogin);$("#logoutButton").addEventListener("click",handleLogout);$("#cancelTeamEdit").addEventListener("click",cancelTeamEdit);
 $$(".tab").forEach(t=>t.addEventListener("click",()=>showTab(t.dataset.tab)));
 $$("[data-go]").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.go)));
 $("#appSearch").addEventListener("input",renderApplications);$("#appStatusFilter").addEventListener("change",renderApplications);
 $("#refreshApplications").addEventListener("click",()=>loadAll().then(()=>notify("Recruitment data refreshed.")).catch(e=>notify(e.message,true)));
 $("#refreshAllData").addEventListener("click",async e=>{const b=e.currentTarget;b.disabled=true;const label=b.textContent;b.textContent="Refreshing…";try{await loadAll();notify("All Control Room data refreshed.")}catch(err){notify(err.message,true)}finally{b.disabled=false;b.textContent=label}});
 $("#interviewForm").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.currentTarget,v=formObject(f);setBusy(f,true);
  const payload={application_id:v.application_id,scheduled_at:new Date(v.scheduled_at).toISOString(),duration_minutes:Number(v.duration_minutes),meeting_type:v.meeting_type,location_or_link:v.location_or_link||null,notes:v.notes||null,updated_at:new Date().toISOString()};const result=editingInterviewId?await client().from("recruitment_interviews").update(payload).eq("id",editingInterviewId):await client().from("recruitment_interviews").insert({...payload,created_by:currentUser.id});
  setBusy(f,false);if(result.error){notify("Could not save conversation: "+result.error.message,true);return}editingInterviewId=null;f.reset();f.querySelector("[type=submit]").textContent="Save meeting";notify("Conversation saved.");await loadAll();
 });
 $("#positionForm").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.currentTarget,v=formObject(f);setBusy(f,true);
  const payload={title:v.title,department:v.department,division:v.division||null,role_slug:v.role_slug,description:v.description||null,position_type:v.position_type,compensation_status:v.compensation_status,compensation_notes:v.compensation_notes||null,updated_at:new Date().toISOString()};const result=editingPositionId?await client().from("recruitment_positions").update(payload).eq("id",editingPositionId):await client().from("recruitment_positions").insert({...payload,created_by:currentUser.id});
  setBusy(f,false);if(result.error){notify("Could not save position: "+result.error.message,true);return}editingPositionId=null;f.reset();f.querySelector("[type=submit]").textContent="Add position";notify("Position plan saved.");await loadAll();
 });
 $("#teamForm").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.currentTarget,v=formObject(f);setBusy(f,true);
  const patch={full_name:v.full_name.trim(),member_type:v.member_type||"staff",title:v.title.trim(),department:v.department||null,division:v.division||null,bio:v.bio||null,profile_url:v.profile_url||null,avatar_url:v.avatar_url||null,auth_user_id:v.auth_user_id||null,reports_to_member_id:v.reports_to_member_id||null,status:v.status,is_public:isChecked(f,"is_public"),sort_order:Number(v.sort_order)||0,updated_at:new Date().toISOString()};
  const result=editingTeamId
   ? await client().from("recruitment_team_members").update(patch).eq("id",editingTeamId)
   : await client().from("recruitment_team_members").insert({...patch,created_by:currentUser.id});
  setBusy(f,false);
  if(result.error){notify("Could not "+(editingTeamId?"update":"create")+" team profile: "+result.error.message,true);return}
  const wasEditing=!!editingTeamId;cancelTeamEdit();notify(wasEditing?"Team profile updated.":"Team profile created.");await loadAll();
 });
 $("#assignmentForm").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.currentTarget,v=formObject(f);setBusy(f,true);
  const payload={team_member_id:v.team_member_id,title:v.title,description:v.description||null,division:v.division||null,status:v.status,start_date:v.start_date||null,end_date:v.end_date||null,updated_at:new Date().toISOString()};const result=editingAssignmentId?await client().from("recruitment_assignments").update(payload).eq("id",editingAssignmentId):await client().from("recruitment_assignments").insert({...payload,created_by:currentUser.id});
  setBusy(f,false);if(result.error){notify("Could not save assignment plan: "+result.error.message,true);return}editingAssignmentId=null;f.reset();f.querySelector("[type=submit]").textContent="Save assignment plan";notify("Assignment plan saved.");await loadAll();
 });
}
function publishAdminContext(){window.CrowRulesAdminContext={client:client(),user:currentUser};window.dispatchEvent(new CustomEvent("crowrules-admin-ready"));}
async function init(){
 wireForms();
 try{
  const {data,error}=await client().auth.getSession();if(error)throw error;
  if(data.session){
   const {data:userData,error:userError}=await client().auth.getUser();
   if(!userError&&userData.user){
    currentUser=userData.user;
    const {data:isAdmin,error:accessError}=await client().rpc("recruitment_admin_access_check");
    if(!accessError&&isAdmin===true){publishAdminContext();$("#loginView").classList.add("hidden");$("#adminView").classList.remove("hidden");$("#logoutButton").classList.remove("hidden");$("#signedInLabel").textContent="Signed in as "+(currentUser.email||"verified administrator");await loadAll();}
    else await client().auth.signOut();
   }
  }
 }catch(err){console.error("Recruitment admin initialization:",err)}
}
document.addEventListener("DOMContentLoaded",init);
})();