(() => {
"use strict";
const URL="https://cevylpnoexugwgygvtgu.supabase.co",KEY="sb_publishable_AdfM5y6RqvF3tbvEVzDZSg_JuGTQLD-",STORE="sb-cevylpnoexugwgygvtgu-auth-token";
const db=window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:window.localStorage,storageKey:STORE}});
const $=s=>document.querySelector(s),esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),n=v=>Number(v||0).toLocaleString();
let user=null,campaigns=[],monthly=[],retention=[],plans=[];
function msg(t,bad=false){const e=$("#growthStatus");if(e){e.textContent=t;e.className="growth-status show"+(bad?" error":"");}}
function inject(){
 const root=$("#view-growth");if(!root||$("#growthIntelligence"))return;
 const node=document.createElement("section");node.id="growthIntelligence";node.innerHTML=`
 <div class="growth-intel-heading"><p class="eyebrow">05 / GROWTH INTELLIGENCE</p><h2>From activity to outcomes</h2><p class="muted">Track attributable promotion, retention evidence, historical goal movement and the next annual strategy.</p></div>
 <div class="growth-intel-grid">
 <article class="panel growth-panel"><div class="panel-head"><div><p class="eyebrow">PROMOTION PERFORMANCE</p><h2>Social campaign tracker</h2></div><button class="button primary" id="crNewCampaign">＋ Campaign</button></div>
 <p class="muted">Create a unique UTM link for each promotion. Visits and sessions are counted only when the tagged URL is used. Record verified signups, plays and conversions separately.</p>
 <form id="crCampaignForm" class="editor growth-editor" hidden><div class="form-grid">
 <label>Campaign name<input name="name" required maxlength="180"></label><label>Division<select name="division"><option value="company">Company-wide</option><option value="tacoma-nights">Tacoma Nights</option><option value="back-deck-live">Back Deck Live</option><option value="podcasting">CrowRules Podcasting</option></select></label>
 <label>Platform<select name="platform"><option>Facebook</option><option>YouTube</option><option>Instagram</option><option>TikTok</option><option>Discord</option><option>Email</option><option>Other</option></select></label><label>Channel<input name="channel" value="social" required maxlength="80"></label>
 <label>UTM source<input name="utm_source" placeholder="facebook" required maxlength="120"></label><label>UTM medium<input name="utm_medium" value="social" required maxlength="120"></label>
 <label>UTM campaign slug<input name="utm_campaign" placeholder="tn-winter-launch-2027" required maxlength="160" pattern="[A-Za-z0-9_-]+"></label>
 <label>Destination URL<input name="destination_url" type="url" placeholder="https://..." required></label>
 <label>Start date<input name="starts_at" type="date" required></label><label>End date<input name="ends_at" type="date"></label>
 <label>Verified signups<input name="attributed_signups" type="number" min="0" value="0"></label><label>Verified conversions<input name="attributed_conversions" type="number" min="0" value="0"></label>
 <label>Attributed plays<input name="attributed_plays" type="number" min="0" value="0"></label><label>Spend ($)<input name="spend" type="number" min="0" step=".01" value="0"></label>
 <label class="wide">Objective / notes<textarea name="objective" rows="2" maxlength="2000"></textarea></label></div>
 <div class="form-actions"><button class="button primary" type="submit">Save campaign + create tracking link</button><button class="button quiet" type="button" id="crCancelCampaign">Cancel</button></div></form>
 <div id="crCampaignList" class="growth-record-list">Loading campaigns…</div></article>
 <article class="panel growth-panel"><div class="panel-head"><div><p class="eyebrow">COHORT HEALTH</p><h2>Membership retention</h2></div></div>
 <p class="muted">Tacoma Nights cohort retention is calculated from membership start month and current active status. Monthly snapshots begin now; older historical status cannot be reconstructed. Podcast creator retention is not reported until reliable creator join-date history is available.</p>
 <div id="crRetentionList" class="growth-record-list">Loading cohort evidence…</div></article>
 <article class="panel growth-panel"><div class="panel-head"><div><p class="eyebrow">HISTORICAL TREND</p><h2>Goal progress history</h2></div></div>
 <p class="muted">Trend lines use saved metric snapshots. A chart appears as repeated monthly snapshots accumulate; no missing periods are interpolated.</p>
 <div id="crTrendList" class="growth-record-list">Loading historical evidence…</div></article>
 <article class="panel growth-panel"><div class="panel-head"><div><p class="eyebrow">06 / AUTOMATED REVIEWS</p><h2>Monthly & quarterly reports</h2></div></div>
 <p class="muted">Monthly drafts are scheduled for the first day of each month at 03:15 UTC. Quarterly drafts are generated at quarter boundaries. Automated drafts do not overwrite reports already created by an administrator.</p>
 <form id="crMonthlyReviewForm" class="editor growth-editor" hidden>
 <h3 id="crMonthlyReviewHeading">Review monthly report</h3><input type="hidden" name="id">
 <p id="crMonthlyReviewPeriod" class="muted"></p>
 <label>Executive summary<textarea name="executive_summary" rows="3" maxlength="8000" required></textarea></label>
 <label>Wins &amp; progress<textarea name="wins" rows="2" maxlength="6000"></textarea></label>
 <label>Risks &amp; lessons<textarea name="risks" rows="2" maxlength="6000"></textarea></label>
 <label>Next-month actions<textarea name="next_actions" rows="2" maxlength="6000"></textarea></label>
 <label>Review status<select name="status"><option value="auto_draft">Draft — not reviewed</option><option value="reviewed">Reviewed</option><option value="approved">Approved</option></select></label>
 <div class="form-actions"><button class="button primary" type="submit">Save monthly review</button><button class="button quiet" type="button" id="crCancelMonthlyReview">Cancel</button></div>
 </form>
 <div id="crMonthlyList" class="growth-record-list">Loading reports…</div></article>
 <article class="panel growth-panel growth-plan-panel"><div class="panel-head"><div><p class="eyebrow">07 / NEXT HORIZON</p><h2>2028 planning workspace</h2></div><button class="button primary" id="crGenerate2028">Generate 2028 draft</button></div>
 <p class="muted">Creates an editable planning draft from saved 2027 goal progress and current division performance. It will label gaps and assumptions rather than invent missing results.</p>
 <div id="crPlanList" class="growth-record-list">Loading annual plans…</div></article>
 </div>`;
 const privacy=root.querySelector(".growth-privacy-note");root.insertBefore(node,privacy||null);
}
function trackingUrl(c){try{const u=new URL(c.destination_url);u.searchParams.set("utm_source",c.utm_source);u.searchParams.set("utm_medium",c.utm_medium);u.searchParams.set("utm_campaign",c.utm_campaign);return u.toString()}catch{return c.destination_url}}
function renderCampaigns(){
 const host=$("#crCampaignList");if(!host)return;
 host.innerHTML=campaigns.length?campaigns.map(c=>{const url=trackingUrl(c);return '<article class="growth-record"><div class="growth-record-top"><div><h3>'+esc(c.name)+'</h3><span class="growth-chip">'+esc(c.platform)+' · '+esc(c.division)+'</span> <span class="growth-chip">'+esc(c.status)+'</span></div></div><p>Tagged page views: <b>'+n(c.tracked_page_views)+'</b> · Sessions: <b>'+n(c.tracked_sessions)+'</b> · Verified signups: <b>'+n(c.attributed_signups)+'</b> · Conversions: <b>'+n(c.attributed_conversions)+'</b> · Plays: <b>'+n(c.attributed_plays)+'</b></p><p class="growth-tracking-url">'+esc(url)+'</p><div class="growth-record-actions"><button class="button quiet" data-cr-copy="'+esc(url)+'">Copy tracked link</button></div></article>'}).join(""):'<p class="empty">No campaigns yet. Create one to start measuring which promotions drive traffic and outcomes.</p>';
}
function renderRetention(){
 const host=$("#crRetentionList");if(!host)return;
 host.innerHTML=retention.length?retention.slice(0,36).map(r=>'<div class="growth-snapshot-row"><span><strong>'+esc(new Date(r.cohort_month+"T00:00:00").toLocaleDateString(undefined,{month:"short",year:"numeric"}))+'</strong><br>Cohort size '+n(r.cohort_size)+' · Active '+n(r.active_count)+'</span><strong>'+Number(r.retention_rate||0).toFixed(1)+'%</strong></div>').join(""):'<p class="empty">No cohort snapshots yet. The first scheduled monthly snapshot establishes the retention baseline.</p>';
}
function renderTrends(){
 const host=$("#crTrendList");if(!host)return;
 const grouped={};(window.__crGrowthSnapshots||[]).forEach(s=>{if(!["page_views","sessions","active_members","new_members","plays"].includes(s.metric_key))return;const k=s.division+" · "+s.metric_key;(grouped[k]??=[]).push(s)});
 const entries=Object.entries(grouped).slice(0,8);
 host.innerHTML=entries.length?entries.map(([key,rows])=>{rows.sort((a,b)=>a.period_end.localeCompare(b.period_end));const vals=rows.slice(-8),max=Math.max(1,...vals.map(x=>Number(x.metric_value)));return '<div class="growth-trend"><strong>'+esc(key)+'</strong><div class="growth-trend-bars">'+vals.map(x=>'<span title="'+esc(x.period_end+': '+x.metric_value)+'" style="height:'+Math.max(4,Number(x.metric_value)/max*100)+'%"></span>').join("")+'</div><small>'+esc(vals[0].period_end)+' → '+esc(vals.at(-1).period_end)+' · '+vals.length+' observations</small></div>'}).join(""):'<p class="empty">Capture monthly snapshots to build historical comparisons. No trend is inferred from a single observation.</p>';
}
function renderMonthly(){

 const host=$("#crMonthlyList");if(!host)return;
 host.innerHTML=monthly.length?monthly.slice(0,12).map(r=>'<article class="growth-record"><div class="growth-record-top"><h3>'+esc(r.title)+'</h3><span class="growth-chip '+(r.status==="approved"?"high":"")+'">'+esc(r.status.replaceAll("_"," "))+'</span></div><p>'+esc(r.year+' · Month '+r.month+' · Generated '+new Date(r.generated_at).toLocaleDateString())+'</p><p>'+esc(r.executive_summary||"Automated draft — executive interpretation still needed.")+'</p><p><b>Next actions:</b> '+esc(r.next_actions||"Not yet recorded.")+'</p><div class="growth-record-actions"><button class="button quiet" data-monthly-edit="'+esc(r.id)+'">Review / edit</button></div></article>').join(""):'<p class="empty">No automated monthly reports have been generated yet. The first scheduled run is on the next month boundary.</p>';
}
function openMonthlyReview(row){
 const f=$("#crMonthlyReviewForm");if(!f||!row)return;
 f.reset();f.hidden=false;
 Object.entries(row).forEach(([k,v])=>{if(f.elements[k]&&v!==null)f.elements[k].value=v;});
 f.elements.id.value=row.id;
 $("#crMonthlyReviewHeading").textContent="Review "+row.year+" · "+new Date(row.year,row.month-1,1).toLocaleDateString(undefined,{month:"long",year:"numeric"});
 $("#crMonthlyReviewPeriod").textContent="Review the automatically captured metrics, add executive context and record next-month priorities.";
 f.scrollIntoView({behavior:"smooth",block:"center"});
}
async function saveMonthlyReview(e){
 e.preventDefault();const raw=Object.fromEntries(new FormData(e.currentTarget).entries());
 const payload={executive_summary:raw.executive_summary,wins:raw.wins,risks:raw.risks,next_actions:raw.next_actions,status:raw.status,updated_at:new Date().toISOString()};
 const {error}=await db.from("cr_growth_monthly_reports").update(payload).eq("id",raw.id);
 if(error){msg("Monthly review could not be saved: "+error.message,true);return;}
 e.currentTarget.hidden=true;await load();msg("Monthly review saved. The original automated metrics snapshot was preserved.");
}
function renderPlans(){
 const host=$("#crPlanList");if(!host)return;
 host.innerHTML=plans.length?plans.map(p=>'<article class="growth-record"><div class="growth-record-top"><h3>'+esc(p.title)+'</h3><span class="growth-chip">'+esc(p.status)+'</span></div><p>Based on '+esc(p.based_on_year)+' performance evidence · Updated '+new Date(p.updated_at).toLocaleDateString()+'</p><p>'+esc((p.strategic_priorities||[]).map(x=>x.priority).join(" · "))+'</p></article>').join(""):'<p class="empty">No annual planning draft yet. Generate a 2028 draft when the 2027 evidence is ready for review.</p>';
}
async function load(){
 const results=await Promise.all([
 db.rpc("cr_growth_campaign_performance"),
 db.from("cr_growth_retention_snapshots").select("*").order("snapshot_month",{ascending:false}).order("cohort_month",{ascending:false}).limit(120),
 db.from("cr_growth_monthly_reports").select("*").order("year",{ascending:false}).order("month",{ascending:false}).limit(24),
 db.from("cr_growth_strategy_plans").select("*").order("year",{ascending:false}).limit(10),
 db.from("cr_growth_metric_snapshots").select("*").order("period_end",{ascending:true}).limit(500)
 ]);
 const err=results.find(x=>x.error);if(err)throw err.error;
 campaigns=results[0].data||[];retention=results[1].data||[];monthly=results[2].data||[];plans=results[3].data||[];
 window.__crGrowthSnapshots=results[4].data||[];
 renderCampaigns();renderRetention();renderMonthly();renderPlans();renderTrends();
}
async function gate(session){
 if(!session?.user)return;
 const {data,error}=await db.rpc("cr_platform_is_admin");
 if(error||data!==true)return;
 user=session.user;
 try{inject();await load()}catch(e){msg("Growth intelligence: "+(e.message||"Unable to load records."),true)}
}
async function saveCampaign(e){
 e.preventDefault();const raw=Object.fromEntries(new FormData(e.currentTarget).entries());
 raw.starts_at=raw.starts_at||new Date().toISOString().slice(0,10);raw.ends_at=raw.ends_at||null;
 ["attributed_signups","attributed_conversions","attributed_plays"].forEach(k=>raw[k]=Number(raw[k]||0));raw.spend=Number(raw.spend||0);
 raw.status="active";raw.created_by=user.id;raw.updated_at=new Date().toISOString();
 const {error}=await db.from("cr_growth_campaigns").insert(raw);if(error){msg(error.message,true);return}
 e.currentTarget.reset();e.currentTarget.hidden=true;await load();msg("Campaign saved. Copy and use its tagged link; attributed traffic will appear when analytics records tagged visits.");
}
async function generate2028(){
 if(new Date().getFullYear()<2027){msg("The 2028 strategy draft will unlock once 2027 begins and there is performance evidence to evaluate. No future-year results will be represented as zero.");return}
 const {data:summary,error}=await db.rpc("cr_growth_performance_summary",{p_since:"2027-01-01T00:00:00Z"});
 if(error){msg(error.message,true);return}
 const {data:goals,error:gerror}=await db.from("cr_growth_goals").select("*").eq("year",2027);
 if(gerror){msg(gerror.message,true);return}
 const priorities=(goals||[]).map(g=>({division:g.division,goal:g.title,baseline:g.baseline,current:g.current_value,target:g.target_value,status:g.status,priority:g.status==="off_track"||g.status==="needs_attention"?"Investigate performance gap":"Validate and scale what works"}));
 const evidence={generated_at:new Date().toISOString(),source:"cr_growth_performance_summary",year_2027_coverage:new Date().getFullYear()>2027?"complete":"year_to_date",year_2027_summary:summary,goals_2027:goals||[],data_limitations:["Only available analytics events and existing records are included.","No social campaign attribution is assumed without UTM-tagged visits.","Retention snapshots begin when scheduled capture starts."]};
 const payload={year:2028,based_on_year:2027,title:"CrowRules Entertainment · 2028 Growth Strategy Draft",evidence,strategic_priorities:priorities,risks:"Review data coverage, retention history and campaign attribution before approving targets.",assumptions:"Targets must be set after reviewing complete 2027 performance; no missing baseline is treated as zero.",status:"draft",created_by:user.id,updated_at:new Date().toISOString()};
 const {error:saveError}=await db.from("cr_growth_strategy_plans").upsert(payload,{onConflict:"year"});if(saveError){msg(saveError.message,true);return}
 await load();msg("2028 planning draft generated from available 2027 performance and goal records. Review assumptions before approval.");
}
function wire(){
 $("#crNewCampaign")?.addEventListener("click",()=>{$("#crCampaignForm").hidden=false;$("#crCampaignForm").scrollIntoView({behavior:"smooth",block:"center"})});
 $("#crCancelCampaign")?.addEventListener("click",()=>$("#crCampaignForm").hidden=true);
 $("#crCampaignForm")?.addEventListener("submit",saveCampaign);
 $("#crGenerate2028")?.addEventListener("click",generate2028);\n $("#crMonthlyReviewForm")?.addEventListener("submit",saveMonthlyReview);\n $("#crCancelMonthlyReview")?.addEventListener("click",()=>$("#crMonthlyReviewForm").hidden=true);\n $("#crMonthlyList")?.addEventListener("click",e=>{const b=e.target.closest("[data-monthly-edit]");if(b)openMonthlyReview(monthly.find(r=>r.id===b.dataset.monthlyEdit));});
 $("#crCampaignList")?.addEventListener("click",e=>{const b=e.target.closest("[data-cr-copy]");if(b){navigator.clipboard.writeText(b.dataset.crCopy).then(()=>msg("Tracking link copied."),()=>msg("Copy was blocked by the browser.",true))}});
}
document.addEventListener("DOMContentLoaded",()=>{
 inject();wire();
 db.auth.getSession().then(({data})=>{if(data.session)gate(data.session)});
 db.auth.onAuthStateChange((event,session)=>{if(session&&["SIGNED_IN","TOKEN_REFRESHED","INITIAL_SESSION"].includes(event))setTimeout(()=>gate(session),0);else if(event==="SIGNED_OUT"){user=null;$("#growthIntelligence")?.remove()}});
});
})();