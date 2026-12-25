(() => {
"use strict";
const API="https://idptmiyntxcleikqtswp.supabase.co";
const KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlkcHRtaXludHhjbGVpa3F0c3dwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MDE3ODUsImV4cCI6MjExMzA3Nzc4NX0.RoErIX_MjHPJOKJHJcgdx_gxpMs-Hhu7eKGkv5iuWaw";
let token=null;
const $=id=>document.getElementById(id);
const headers=()=>({apikey:KEY,authorization:"Bearer "+token,"content-type":"application/json"});
function status(id,text,error=false){$(id).textContent=text;$(id).style.color=error?"#ffb5a9":"#e5c987";}
async function rpc(name,body){
 const r=await fetch(API+"/rest/v1/rpc/"+name,{method:"POST",headers:headers(),body:JSON.stringify(body),cache:"no-store"});
 const data=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(r.status===401||r.status===403?"حساب شما مجوز مدیریت این بخش را ندارد.": "درخواست انجام نشد.");
 return data;
}
function makeItem(row){
 const el=document.createElement("article");el.className="item";
 const title=document.createElement("h3");title.textContent=row.request_type==="waitlist"?"ثبت‌نام خبر انتشار":"پیام جامعه";
 const meta=document.createElement("div");meta.className="meta";meta.textContent=[row.category,row.email,row.created_at?new Date(row.created_at).toLocaleString("fa-IR"):""].filter(Boolean).join(" • ");
 const name=document.createElement("p");name.textContent=row.name||"";
 const msg=document.createElement("p");msg.textContent=row.message||"";
 const actions=document.createElement("div");actions.className="actions";
 const select=document.createElement("select");
 const states=row.request_type==="waitlist"?["pending","notified","unsubscribed"]:["new","reviewing","answered","closed"];
 const labels={pending:"در انتظار",notified:"اطلاع‌رسانی شد",unsubscribed:"لغو",new:"جدید",reviewing:"در حال بررسی",answered:"پاسخ داده شد",closed:"بسته"};
 for(const value of states){const opt=document.createElement("option");opt.value=value;opt.textContent=labels[value]||value;select.append(opt);}
 select.value=row.status;
 const save=document.createElement("button");save.className="btn";save.textContent="ذخیره وضعیت";
 save.addEventListener("click",async()=>{save.disabled=true;try{const out=await rpc("admin_update_krovex_site_request",{p_id:row.id,p_request_type:row.request_type,p_status:select.value});if(!out.ok)throw new Error("وضعیت ذخیره نشد.");status("inbox-status","وضعیت ذخیره شد.");}catch(e){status("inbox-status",e.message,true);}finally{save.disabled=false;}});
 actions.append(select,save);el.append(title,meta);if(row.name)el.append(name);if(row.message)el.append(msg);el.append(actions);return el;
}
async function loadInbox(){
 status("inbox-status","در حال دریافت درخواست‌ها…");
 try{const rows=await rpc("admin_list_krovex_site_requests",{p_limit:100});const host=$("inbox");host.replaceChildren();if(!Array.isArray(rows)||rows.length===0){status("inbox-status","هنوز درخواستی ثبت نشده است.");return;}for(const row of rows)host.append(makeItem(row));status("inbox-status",rows.length+" درخواست دریافت شد.");}
 catch(e){status("inbox-status",e.message,true);}
}
$("login-form").addEventListener("submit",async e=>{
 e.preventDefault();status("login-status","در حال بررسی حساب…");
 try{
  const r=await fetch(API+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:KEY,"content-type":"application/json"},body:JSON.stringify({email:$("email").value.trim(),password:$("password").value}),cache:"no-store"});
  const data=await r.json().catch(()=>({}));
  if(!r.ok||!data.access_token)throw new Error("ورود انجام نشد؛ ایمیل و رمز عبور را بررسی کنید.");
  token=data.access_token;$("password").value="";$("login-panel").classList.add("hidden");$("inbox-panel").classList.remove("hidden");await loadInbox();
 }catch(err){status("login-status",err.message,true);}
});
$("result-form").addEventListener("submit",async e=>{
 e.preventDefault();const button=$("result-form").querySelector('button[type="submit"]');button.disabled=true;status("result-status","در حال انتشار نتیجه…");
 try{
  const drawn=$("campaign-date").value;
  const payload={campaign_title:$("campaign-title").value.trim(),prize_label:$("campaign-prize").value.trim(),winner_display_name:$("campaign-winner").value.trim(),drawn_at:new Date(drawn+"T12:00:00Z").toISOString(),result_note:$("campaign-note").value.trim()||null,published:true,published_at:new Date().toISOString()};
  const r=await fetch(API+"/rest/v1/krovex_campaign_results",{method:"POST",headers:{...headers(),prefer:"return=minimal"},body:JSON.stringify(payload),cache:"no-store"});
  if(!r.ok)throw new Error(r.status===401||r.status===403?"مجوز انتشار ندارید.":"نتیجه منتشر نشد.");
  $("result-form").reset();status("result-status","نتیجه با موفقیت در وب‌سایت عمومی منتشر شد.");
 }catch(err){status("result-status",err.message,true);}finally{button.disabled=false;}
});
$("logout").addEventListener("click",async()=>{try{if(token)await fetch(API+"/auth/v1/logout",{method:"POST",headers:{apikey:KEY,authorization:"Bearer "+token}});}catch{}token=null;$("inbox").replaceChildren();$("inbox-panel").classList.add("hidden");$("login-panel").classList.remove("hidden");status("login-status","از حساب خارج شدید.");});
})();