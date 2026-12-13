(() => {
"use strict";
const SUPABASE_URL="https://cevylpnoexugwgygvtgu.supabase.co",KEY="sb_publishable_AdfM5y6RqvF3tbvEVzDZSg_JuGTQLD-";
const db=window.supabase.createClient(SUPABASE_URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let projects=[],tasks=[],contacts=[],events=[],milestones=[],user=null;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const label=v=>String(v||"").replaceAll("_"," ").replaceAll("-"," ").replace(/\b\w/g,c=>c.toUpperCase());
const day=()=>new Date().toISOString().slice(0,10);
const fmt=v=>v?new Date(v+"T00:00:00").toLocaleDateString():"—";
function note(msg,bad=false){const el=$("#message");if(!el)return;el.textContent=msg;el.className="message show"+(bad?" error":"");}
function localInput(v){if(!v)return "";const d=new Date(v);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
async function load(){
 const tables=["cr_exec_projects","cr_exec_tasks","cr_business_contacts","cr_exec_calendar_events","cr_exec_milestones"];
 const q=await Promise.all([
 db.from(tables[0]).select("id,name,status").order("name").limit(500),
 db.from(tables[1]).select("id,title,status,due_date,priority,division,updated_at").limit(1000),
 db.from(tables[2]).select("id,organization,status,next_follow_up").limit(500),
 db.from(tables[3]).select("*").order("starts_at").limit(1000),
 db.from(tables[4]).select("*").order("due_date").limit(1000)
 ]);
 const bad=q.find(x=>x.error);if(bad)throw bad.error;
 [projects,tasks,contacts,events,milestones]=q.map(x=>x.data||[]);
 fillProjects();renderCalendar();renderMilestones();
}
function fillProjects(){["eventProject","milestoneProject"].forEach(id=>{const s=$("#"+id);if(!s)return;const v=s.value;s.innerHTML='<option value="">No linked project</option>'+projects.map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join("");s.value=v;});}
function renderCalendar(){
 const now=new Date(),until=new Date(now.getTime()+30*86400000);
 const upcoming=events.filter(e=>new Date(e.starts_at)>=new Date(now.toDateString())&&new Date(e.starts_at)<=until);
 $("#calendarList").innerHTML=upcoming.map(e=>'<article class="mini-record"><div><span class="pill">'+esc(label(e.event_type))+'</span><h3>'+esc(e.title)+'</h3><p>'+new Date(e.starts_at).toLocaleString()+(e.location?' · '+esc(e.location):'')+'</p></div><div class="record-actions"><button class="button quiet" data-edit-event="'+e.id+'">Edit</button><button class="button danger" data-delete-event="'+e.id+'">Delete</button></div></article>').join("")||'<p class="empty">No upcoming events in the next 30 days.</p>';
 $$("[data-edit-event]").forEach(b=>b.onclick=()=>edit("eventForm",events.find(x=>x.id===b.dataset.editEvent)));
 $$("[data-delete-event]").forEach(b=>b.onclick=()=>remove("cr_exec_calendar_events",b.dataset.deleteEvent,"calendar event"));
 const cutoff=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
 const taskDue=tasks.filter(t=>!["done","cancelled"].includes(t.status)&&t.due_date&&t.due_date<=cutoff);
 const contactDue=contacts.filter(c=>c.next_follow_up&&c.next_follow_up<=cutoff&&c.status!=="closed");
 const milestoneDue=milestones.filter(m=>!["completed","cancelled"].includes(m.status)&&m.due_date<=new Date(Date.now()+14*86400000).toISOString().slice(0,10));
 const list=[...taskDue.map(x=>({kind:"Task",title:x.title,date:x.due_date,state:x.status})),...contactDue.map(x=>({kind:"Follow-up",title:x.organization,date:x.next_follow_up,state:x.status})),...milestoneDue.map(x=>({kind:"Milestone",title:x.title,date:x.due_date,state:x.status}))].sort((a,b)=>a.date.localeCompare(b.date));
 $("#reminderList").innerHTML=list.map(x=>'<article class="mini-record"><div><span class="pill">'+esc(x.kind)+'</span><h3>'+esc(x.title)+'</h3><p>'+fmt(x.date)+' · '+esc(label(x.state))+'</p></div></article>').join("")||'<p class="empty">No upcoming reminders. Add due dates to tasks, milestones or contacts.</p>';
}
function renderMilestones(){
 $("#milestoneList").innerHTML=milestones.map(m=>'<article class="record"><div class="record-main"><div class="record-top"><span>'+esc(projects.find(p=>p.id===m.project_id)?.name||"Company-wide")+'</span><span class="pill '+(m.status==="at_risk"?"warn":"")+'">'+esc(label(m.status))+'</span></div><h3>'+esc(m.title)+'</h3><p>'+esc(m.details||"No details added.")+'</p><small>Due: '+fmt(m.due_date)+' · Owner: '+esc(m.owner_label||"Unassigned")+'</small></div><div class="record-actions"><button class="button quiet" data-edit-milestone="'+m.id+'">Edit</button><button class="button danger" data-delete-milestone="'+m.id+'">Delete</button></div></article>').join("")||'<p class="empty">No milestones yet.</p>';
 $$("[data-edit-milestone]").forEach(b=>b.onclick=()=>edit("milestoneForm",milestones.find(x=>x.id===b.dataset.editMilestone)));
 $$("[data-delete-milestone]").forEach(b=>b.onclick=()=>remove("cr_exec_milestones",b.dataset.deleteMilestone,"milestone"));
}
function edit(id,row){const f=$("#"+id);f.hidden=false;f.reset();Object.entries(row||{}).forEach(([k,v])=>{if(f.elements[k]&&v!==null)f.elements[k].value=(k==="starts_at"||k==="ends_at")?localInput(v):v;});f.elements.id.value=row?.id||"";f.scrollIntoView({behavior:"smooth",block:"center"});}
async function save(e,table){e.preventDefault();const f=e.currentTarget,obj=Object.fromEntries(new FormData(f).entries()),id=obj.id;delete obj.id;Object.keys(obj).forEach(k=>{if(obj[k]==="")obj[k]=null;});if(table==="cr_exec_calendar_events"){if(obj.starts_at)obj.starts_at=new Date(obj.starts_at).toISOString();if(obj.ends_at)obj.ends_at=new Date(obj.ends_at).toISOString();}
 const btn=f.querySelector('[type=submit]');btn.disabled=true;
 try{const query=id?db.from(table).update({...obj,updated_at:new Date().toISOString(),updated_by:user.id}).eq("id",id):db.from(table).insert({...obj,created_by:user.id});const {error}=await query;if(error)throw error;f.hidden=true;f.reset();note(id?"Record updated.":"Record added.");await load();}catch(err){note(err.message,true);}finally{btn.disabled=false;}}
async function remove(table,id,kind){if(!confirm("Delete this "+kind+"? This cannot be undone."))return;const {error}=await db.from(table).delete().eq("id",id);if(error){note(error.message,true);return;}note(kind+" deleted.");await load();}
function report(){
 const now=day(),start=new Date();start.setDate(start.getDate()-6);const from=start.toISOString().slice(0,10);
 const open=tasks.filter(t=>!["done","cancelled"].includes(t.status));
 const overdue=open.filter(t=>t.due_date&&t.due_date<now);
 const completed=tasks.filter(t=>t.status==="done"&&t.updated_at&&t.updated_at.slice(0,10)>=from);
 const follow=contacts.filter(c=>c.next_follow_up&&c.next_follow_up<=now&&c.status!=="closed");
 const atRisk=milestones.filter(m=>m.status==="at_risk");
 const lateMilestones=milestones.filter(m=>!["completed","cancelled"].includes(m.status)&&m.due_date<now);
 const nextEvents=events.filter(e=>e.starts_at.slice(0,10)>=now&&e.starts_at.slice(0,10)<=new Date(Date.now()+7*86400000).toISOString().slice(0,10));
 const lines=["CROWRULES ENTERTAINMENT — WEEKLY EXECUTIVE REPORT","Reporting window: "+from+" through "+now,"Generated: "+new Date().toLocaleString(),"","PORTFOLIO","Projects tracked: "+projects.length,"Active: "+projects.filter(p=>p.status==="active").length,"Planning: "+projects.filter(p=>p.status==="planning").length,"Completed: "+projects.filter(p=>p.status==="completed").length,"","TASK EXECUTION","Open tasks: "+open.length,"Overdue tasks: "+overdue.length,"Blocked tasks: "+tasks.filter(t=>t.status==="blocked").length,"Tasks completed in the last 7 days: "+completed.length,"","MILESTONES","Tracked milestones: "+milestones.length,"At risk: "+atRisk.length,"Overdue: "+lateMilestones.length,"","BUSINESS RELATIONSHIPS","Contacts tracked: "+contacts.length,"Follow-ups due: "+follow.length,"","UPCOMING EVENTS",...(nextEvents.length?nextEvents.map(e=>"- "+new Date(e.starts_at).toLocaleString()+" | "+e.title):["- No events recorded."]),"","OVERDUE TASKS",...(overdue.length?overdue.map(t=>"- "+t.title+" | "+t.due_date):["- None recorded."]),"","FOLLOW-UPS DUE",...(follow.length?follow.map(c=>"- "+c.organization+" | "+c.next_follow_up):["- None recorded."]),"","MILESTONES NEEDING ATTENTION",...(lateMilestones.length?lateMilestones.map(m=>"- "+m.title+" | "+m.due_date):["- None overdue."]),"","This operational report reflects only records entered in Executive Mission Control. It is not financial reporting, revenue reporting or a forecast."];
 return lines.join("\n");
}
function wire(){
 $("#newEvent").onclick=()=>edit("eventForm",null);$("#newMilestone").onclick=()=>edit("milestoneForm",null);
 $("#eventForm").onsubmit=e=>save(e,"cr_exec_calendar_events");$("#milestoneForm").onsubmit=e=>save(e,"cr_exec_milestones");
 $$("[data-cancel]").filter(b=>["eventForm","milestoneForm"].includes(b.dataset.cancel)).forEach(b=>b.onclick=()=>$("#"+b.dataset.cancel).hidden=true);
 $("#generateReport").onclick=()=>{$("#weeklyReport").value=report();$("#copyReport").disabled=false;$("#downloadReport").disabled=false;note("Weekly report generated from live Mission Control records.");};
 $("#copyReport").onclick=async()=>{try{await navigator.clipboard.writeText($("#weeklyReport").value);note("Report copied to clipboard.");}catch(e){note("Clipboard access unavailable. Select and copy the report text.",true);}};
 $("#downloadReport").onclick=()=>{const blob=new Blob([$("#weeklyReport").value],{type:"text/plain;charset=utf-8"}),url=window.URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="crowrules-weekly-report-"+day()+".txt";a.click();window.URL.revokeObjectURL(url);};
}
async function init(){wire();try{const {data,error}=await db.auth.getSession();if(error)throw error;if(data.session){user=data.session.user;const a=await db.rpc("cr_platform_is_admin");if(a.error||a.data!==true)return;await load();}}catch(e){note(e.message,true);}
 db.auth.onAuthStateChange(async(_event,session)=>{if(session&&session.user){user=session.user;try{const a=await db.rpc("cr_platform_is_admin");if(a.data===true)await load();}catch(e){note(e.message,true);}}});
}
document.addEventListener("DOMContentLoaded",init);
})();