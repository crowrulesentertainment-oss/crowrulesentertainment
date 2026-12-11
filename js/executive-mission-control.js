(() => {
"use strict";
const URL="https://cevylpnoexugwgygvtgu.supabase.co";
const KEY="sb_publishable_AdfM5y6RqvF3tbvEVzDZSg_JuGTQLD-";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let db=null,user=null,projects=[],tasks=[],contacts=[];
const client=()=>db||(db=window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}));
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const label=v=>String(v||"").replaceAll("_"," ").replaceAll("-"," ").replace(/\b\w/g,c=>c.toUpperCase());
const date=v=>v?new Date(v+"T00:00:00").toLocaleDateString():"—";
const today=()=>new Date().toISOString().slice(0,10);
function say(msg,error=false){const e=$("#message");e.textContent=msg;e.className="message show"+(error?" error":"");}
function loginSay(msg,error=false){const e=$("#loginStatus");e.textContent=msg;e.className="status"+(error?" error":"");}
function showWorkspace(){ $("#login").hidden=true;$("#workspace").hidden=false;$("#signOut").hidden=false;$("#identity").textContent="Signed in as "+(user?.email||"authorized administrator"); }
async function authorize(session){
 user=session.user;
 // The existing guarded registry RPC verifies platform-admin status on the server.
 const {data,error}=await client().rpc("cr_platform_is_admin");
 if(error||data!==true)throw new Error("This account does not have platform administrator access.");
 showWorkspace();
 await loadAll();
}
async function loadAll(){
 const names=["cr_exec_projects","cr_exec_tasks","cr_business_contacts"];
 const results=await Promise.all([
 client().from(names[0]).select("*").order("updated_at",{ascending:false}).limit(500),
 client().from(names[1]).select("*").order("due_date",{ascending:true,nullsFirst:false}).limit(1000),
 client().from(names[2]).select("*").order("updated_at",{ascending:false}).limit(500)
 ]);
 const failed=results.findIndex(x=>x.error);
 if(failed>=0){
  const e=results[failed].error;
  if(/does not exist|schema cache|could not find the table/i.test(e.message)){ $("#migrationNotice").hidden=false; projects=[];tasks=[];contacts=[];render();say("Database migration required before records can be loaded.",true);return; }
  throw new Error(e.message);
 }
 $("#migrationNotice").hidden=true;
 [projects,tasks,contacts]=results.map(x=>x.data||[]);
 render();
}
function render(){
 $("#projectCount").textContent=projects.length;
 const open=tasks.filter(t=>!["done","cancelled"].includes(t.status));
 $("#openTaskCount").textContent=open.length;
 $("#overdueCount").textContent=open.filter(t=>t.due_date&&t.due_date<today()).length;
 $("#contactCount").textContent=contacts.length;
 $("#projectSummary").className="rows";
 $("#projectSummary").innerHTML=projects.slice(0,6).map(p=>'<div class="row"><div><strong>'+esc(p.name)+'</strong><small>'+esc(label(p.division))+'</small></div><span class="pill">'+esc(label(p.status))+'</span></div>').join("")||'<p class="empty">No projects yet. Create your first project to begin.</p>';
 const urgent=open.filter(t=>t.priority==="critical"||t.priority==="high"||t.status==="blocked"||(t.due_date&&t.due_date<today())).slice(0,7);
 $("#priorityTasks").className="rows";
 $("#priorityTasks").innerHTML=urgent.map(t=>'<div class="row"><div><strong>'+esc(t.title)+'</strong><small>'+esc(label(t.division))+' · '+(t.due_date?"Due "+date(t.due_date):"No due date")+'</small></div><span class="pill '+(t.status==="blocked"?"warn":"")+'">'+esc(label(t.status))+'</span></div>').join("")||'<p class="empty">No high-priority or overdue tasks.</p>';
 $("#reportingSnapshot").innerHTML=[["Projects",projects.length],["Active projects",projects.filter(p=>p.status==="active").length],["Open tasks",open.length],["Completed tasks",tasks.filter(t=>t.status==="done").length],["Blocked tasks",tasks.filter(t=>t.status==="blocked").length],["Follow-ups due",contacts.filter(c=>c.next_follow_up&&c.next_follow_up<=today()&&!["closed"].includes(c.status)).length]].map(x=>'<div><strong>'+x[1]+'</strong><span>'+x[0]+'</span></div>').join("");
 renderProjects();renderTasks();renderContacts();populateProjects();
}
function renderProjects(){
 $("#projectList").className="record-list";
 $("#projectList").innerHTML=projects.map(p=>'<article class="record"><div class="record-main"><div class="record-top"><span>'+esc(label(p.division))+'</span><span class="pill">'+esc(label(p.status))+'</span></div><h3>'+esc(p.name)+'</h3><p>'+esc(p.summary||"No summary added.")+'</p><small>Priority: '+esc(label(p.priority))+' · Target: '+date(p.target_date)+' · Owner: '+esc(p.owner_label||"Unassigned")+'</small></div><div class="record-actions"><button class="button quiet" data-edit-project="'+p.id+'">Edit</button><button class="button danger" data-delete-project="'+p.id+'">Delete</button></div></article>').join("")||'<p class="empty">No project records yet.</p>';
 $$("[data-edit-project]").forEach(b=>b.onclick=()=>editRecord("projectForm",projects.find(p=>p.id===b.dataset.editProject)));
 $$("[data-delete-project]").forEach(b=>b.onclick=()=>removeRecord("cr_exec_projects",b.dataset.deleteProject,"project"));
}
function renderTasks(){
 const st=$("#taskStatusFilter").value,div=$("#taskDivisionFilter").value;
 const rows=tasks.filter(t=>(!st||t.status===st)&&(!div||t.division===div));
 $("#taskList").className="record-list";
 $("#taskList").innerHTML=rows.map(t=>'<article class="record"><div class="record-main"><div class="record-top"><span>'+esc(label(t.division))+'</span><span class="pill '+(t.status==="blocked"?"warn":"")+'">'+esc(label(t.status))+'</span></div><h3>'+esc(t.title)+'</h3><p>'+esc(t.details||"No details added.")+'</p><small>Priority: '+esc(label(t.priority))+' · Due: '+date(t.due_date)+' · Assignee: '+esc(t.assignee_label||"Unassigned")+'</small></div><div class="record-actions"><button class="button quiet" data-edit-task="'+t.id+'">Edit</button><button class="button danger" data-delete-task="'+t.id+'">Delete</button></div></article>').join("")||'<p class="empty">No tasks match this filter.</p>';
 $$("[data-edit-task]").forEach(b=>b.onclick=()=>editRecord("taskForm",tasks.find(t=>t.id===b.dataset.editTask)));
 $$("[data-delete-task]").forEach(b=>b.onclick=()=>removeRecord("cr_exec_tasks",b.dataset.deleteTask,"task"));
}
function renderContacts(){
 $("#contactList").className="record-list";
 $("#contactList").innerHTML=contacts.map(c=>'<article class="record"><div class="record-main"><div class="record-top"><span>'+esc(label(c.relationship_type))+'</span><span class="pill">'+esc(label(c.status))+'</span></div><h3>'+esc(c.organization)+'</h3><p>'+esc(c.contact_name||"Contact not specified")+' · '+(c.email?'<a href="mailto:'+esc(c.email)+'">'+esc(c.email)+'</a>':"No email recorded")+'</p><small>Next follow-up: '+date(c.next_follow_up)+' · '+esc(c.phone||"No phone")+'</small>'+(c.notes?'<p class="notes">'+esc(c.notes)+'</p>':"")+'</div><div class="record-actions"><button class="button quiet" data-edit-contact="'+c.id+'">Edit</button><button class="button danger" data-delete-contact="'+c.id+'">Delete</button></div></article>').join("")||'<p class="empty">No business contacts yet.</p>';
 $$("[data-edit-contact]").forEach(b=>b.onclick=()=>editRecord("contactForm",contacts.find(c=>c.id===b.dataset.editContact)));
 $$("[data-delete-contact]").forEach(b=>b.onclick=()=>removeRecord("cr_business_contacts",b.dataset.deleteContact,"contact"));
}
function populateProjects(){const s=$("#taskProject"),v=s.value;s.innerHTML='<option value="">No linked project</option>'+projects.filter(p=>p.status!=="archived").map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join("");s.value=v;}
function editRecord(formId,row){const f=$("#"+formId);f.hidden=false;f.reset();Object.entries(row||{}).forEach(([k,v])=>{const el=f.elements[k];if(el&&v!==null)el.value=v});f.elements.id.value=row?.id||"";f.scrollIntoView({behavior:"smooth",block:"center"});}
async function saveForm(e,table){e.preventDefault();const f=e.currentTarget;const obj=Object.fromEntries(new FormData(f).entries());const id=obj.id;delete obj.id;Object.keys(obj).forEach(k=>{if(obj[k]==="")obj[k]=null});if(table==="cr_exec_projects"&&!obj.division)obj.division="company";if(table==="cr_exec_tasks"&&!obj.division)obj.division="company";const b=f.querySelector('[type=submit]');b.disabled=true;try{const q=id?client().from(table).update({...obj,updated_at:new Date().toISOString(),updated_by:user.id}).eq("id",id):client().from(table).insert({...obj,created_by:user.id});const {error}=await q;if(error)throw error;f.hidden=true;f.reset();say(id?"Record updated.":"Record created.");await loadAll();}catch(err){say(err.message,true);}finally{b.disabled=false;}}
async function removeRecord(table,id,what){if(!confirm("Delete this "+what+" record? This cannot be undone."))return;const {error}=await client().from(table).delete().eq("id",id);if(error){say(error.message,true);return;}say(what+" deleted.");await loadAll();}
function setTab(name){$$(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===name));$$(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));}
function wire(){
 $("#loginForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector("button");b.disabled=true;loginSay("Checking administrator access…");try{const {data,error}=await client().auth.signInWithPassword({email:f.email.value.trim(),password:f.password.value});if(error)throw error;await authorize(data.session);}catch(err){loginSay(err.message,true);await client().auth.signOut();}finally{b.disabled=false;}});
 $("#signOut").onclick=async()=>{await client().auth.signOut();location.reload();};
 $("#refresh").onclick=()=>loadAll().then(()=>say("Workspace refreshed.")).catch(e=>say(e.message,true));
 $$("[data-tab]").forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
 $$("[data-goto]").forEach(b=>b.onclick=()=>setTab(b.dataset.goto));
 $("#newProject").onclick=()=>editRecord("projectForm",null);$("#newTask").onclick=()=>editRecord("taskForm",null);$("#newContact").onclick=()=>editRecord("contactForm",null);
 $$("[data-cancel]").forEach(b=>b.onclick=()=>{$("#"+b.dataset.cancel).hidden=true;});
 $("#projectForm").onsubmit=e=>saveForm(e,"cr_exec_projects");
 $("#taskForm").onsubmit=e=>saveForm(e,"cr_exec_tasks");
 $("#contactForm").onsubmit=e=>saveForm(e,"cr_business_contacts");
 $("#taskStatusFilter").onchange=renderTasks;$("#taskDivisionFilter").onchange=renderTasks;
}
async function init(){wire();try{const {data,error}=await client().auth.getSession();if(error)throw error;if(data.session)await authorize(data.session);}catch(e){loginSay(e.message,true);}}
document.addEventListener("DOMContentLoaded",init);
})();