/* CrowRules Company Analytics Bridge
 * Privacy-minimal page-view reporting into the shared Supabase analytics_events table.
 * No names, emails, full query strings, or IP addresses are collected by this script.
 */
(function(){
 "use strict";
 if(window.__CR_COMPANY_ANALYTICS__)return;
 window.__CR_COMPANY_ANALYTICS__=true;
 var SUPABASE_URL="https://cevylpnoexugwgygvtgu.supabase.co";
 var SUPABASE_KEY="sb_publishable_AdfM5y6RqvF3tbvEVzDZSg_JuGTQLD-";
 var host=location.hostname.toLowerCase();
 var path=location.pathname.toLowerCase();
 var division=(document.currentScript&&document.currentScript.dataset.division)||"";
 if(division==="company"&&/productions/.test(path))division="productions";
 if(!division){
  if(host.indexOf("podcasting")>=0)division="podcasting";
  else if(host.indexOf("tacomanights")>=0)division="tacoma-nights";
  else if(host.indexOf("backdecklive")>=0)division="back-deck-live";
  else if(/productions/.test(path))division="productions";
  else division="company";
 }
 var key="cr_company_analytics_session";
 var session="";
 try{session=localStorage.getItem(key)||"";if(!session){session=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():"cr-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);localStorage.setItem(key,session)}}catch(e){session="cr-"+Date.now().toString(36)}
 var endpoint=SUPABASE_URL+"/rest/v1/analytics_events",lastPage="";
 function recordPage(){
  var page=location.pathname.slice(0,300)||"/";
  if(page===lastPage)return;lastPage=page;
  var payload={session_id:session,event_name:"page_view",property:division,page_url:page,watch_seconds:0,metadata:{source:"company-analytics-bridge",version:2}};
  try{fetch(endpoint,{method:"POST",mode:"cors",keepalive:true,headers:{"apikey":SUPABASE_KEY,"Authorization":"Bearer "+SUPABASE_KEY,"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify(payload)}).catch(function(){});}catch(e){}
 }
 recordPage();
 window.addEventListener("popstate",recordPage);
 ["pushState","replaceState"].forEach(function(method){var original=history[method];history[method]=function(){var result=original.apply(this,arguments);recordPage();return result;};});
})();