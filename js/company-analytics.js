/* CrowRules Company Analytics Bridge v6
 * Privacy-minimal, inactivity-bounded sessions; no names, emails, IPs or full query strings.
 */
(function(){
 "use strict";
 if(window.__CR_COMPANY_ANALYTICS__)return;
 window.__CR_COMPANY_ANALYTICS__=true;
 var SUPABASE_URL="https://cevylpnoexugwgygvtgu.supabase.co";
 var SUPABASE_KEY="sb_publishable_AdfM5y6RqvF3tbvEVzDZSg_JuGTQLD-";
 var host=location.hostname.toLowerCase(),path=location.pathname.toLowerCase();
 var internalParts=["admin","admin.html","recruitment-admin","recruitment-admin.html","control-room","control-room.html","remote-host-admin.html","remote-host-operations.html","production-center","production-center.html","producer.html","episode-planner.html","crew-chat.html","upload.html","insights.html","vision-studio.html","vision-video.html"];
 if(path.split("/").filter(Boolean).some(function(part){return internalParts.indexOf(part)>=0||/-admin(?:\.html)?$/.test(part)}))return;
 var ua=(navigator.userAgent||"").toLowerCase();
 if(navigator.webdriver||/(bot|crawler|spider|headless|preview|monitoring)/.test(ua))return;
 function getOptOut(){try{return localStorage.getItem("cr_analytics_opt_out")==="1"}catch(e){return false}}
 function makeId(){return window.crypto&&crypto.randomUUID?crypto.randomUUID():"cr-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2)}
 var visitor="",session="",now=Date.now(),lastActivity=0;
 try{
  visitor=localStorage.getItem("cr_company_analytics_visitor")||"";
  if(!visitor){visitor=makeId();localStorage.setItem("cr_company_analytics_visitor",visitor)}
  session=localStorage.getItem("cr_company_analytics_session")||"";
  lastActivity=Number(localStorage.getItem("cr_company_analytics_last_activity")||0);
  if(!session||!lastActivity||now-lastActivity>30*60*1000){session=makeId();localStorage.setItem("cr_company_analytics_session",session)}
  localStorage.setItem("cr_company_analytics_last_activity",String(now));
 }catch(e){visitor=makeId();session=makeId()}
 var division=(document.currentScript&&document.currentScript.dataset.division)||"";
 if(division==="company"){
  var firstPath=(path.split("/").filter(Boolean)[0]||"").toLowerCase();
  var aliases={crowrulesentertainment:"company",podcasting:"podcasting",tacomanights:"tacoma-nights",backdecklive:"back-deck-live",crowrulestv:"crowrules-tv",memorials:"memorials",dreamscapes:"dreamscapes",tacoma:"tacoma-community-hub",studentpodcast:"student-podcast",productions:"productions"};
  if(aliases[firstPath])division=aliases[firstPath];
  if(firstPath==="crowrulesentertainment"&&path.split("/").filter(Boolean)[1]==="tacoma-nights")division="tacoma-nights";
 }
 if(!division){
  if(host.indexOf("podcasting")>=0)division="podcasting";
  else if(host.indexOf("tacomanights")>=0)division="tacoma-nights";
  else if(host.indexOf("backdecklive")>=0)division="back-deck-live";
  else if(/productions/.test(path))division="productions";
  else division="company";
 }
 var endpoint=SUPABASE_URL+"/rest/v1/analytics_events",lastPage="",lastPageAt=0;
 function recordPage(){
  if(getOptOut())return;
  var page=location.pathname.slice(0,300)||"/",now=Date.now();
  if(page===lastPage&&now-lastPageAt<30000)return;
  if(now-lastActivity>30*60*1000){session=makeId();try{localStorage.setItem("cr_company_analytics_session",session)}catch(e){}}
  lastPage=page;lastPageAt=now;lastActivity=now;
  try{localStorage.setItem("cr_company_analytics_last_activity",String(now))}catch(e){}
  var payload={session_id:session,event_name:"page_view",property:division,page_url:page,watch_seconds:0,metadata:{source:"company-analytics-bridge",version:4,visitor_id:visitor,page_title:(document.title||"").slice(0,180)}};
  try{fetch(endpoint,{method:"POST",mode:"cors",keepalive:true,headers:{"apikey":SUPABASE_KEY,"Authorization":"Bearer "+SUPABASE_KEY,"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify(payload)}).catch(function(){});}catch(e){}
 }
 window.CrowRulesAnalytics={setOptOut:function(value){try{if(value)localStorage.setItem("cr_analytics_opt_out","1");else localStorage.removeItem("cr_analytics_opt_out")}catch(e){}},isOptedOut:getOptOut};
 if(!getOptOut())recordPage();
 window.addEventListener("popstate",recordPage);
 ["pushState","replaceState"].forEach(function(method){var original=history[method];history[method]=function(){var result=original.apply(this,arguments);recordPage();return result;};});
})();