(()=>{'use strict';
const byId=id=>document.getElementById(id);
const create=byId('create-key'),clear=byId('clear-key'),encrypt=byId('encrypt'),decrypt=byId('decrypt');
const plain=byId('plain-text'),cipher=byId('cipher-output'),decoded=byId('decrypted-output');
const keyStatus=byId('key-status'),keyDot=byId('key-dot'),status=byId('demo-status');
let sessionKey=null;
const setStatus=(message,isError=false)=>{status.textContent=message;status.style.color=isError?'#ffccae':'#70e8c4';};
const toBase64=bytes=>{let binary='';for(let i=0;i<bytes.length;i++)binary+=String.fromCharCode(bytes[i]);return btoa(binary);};
const fromBase64=value=>{const binary=atob(value);const bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return bytes;};
function refresh(){const ready=!!sessionKey;keyStatus.textContent=ready?'کلید موقت در حافظه همین صفحه فعال است.':'کلید موقت هنوز ساخته نشده است.';keyDot.classList.toggle('ready',ready);encrypt.disabled=!ready;decrypt.disabled=!ready||!cipher.value.trim();clear.disabled=!ready;}
if(!window.isSecureContext||!window.crypto?.subtle){create.disabled=true;keyStatus.textContent='این مرورگر در بستر امن HTTPS یا با Web Crypto در دسترس نیست.';setStatus('برای اجرای آزمایش از مرورگر به‌روز و اتصال HTTPS استفاده کن.',true);return;}
create.addEventListener('click',async()=>{try{sessionKey=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);cipher.value='';decoded.value='';refresh();setStatus('کلید تصادفی ۲۵۶ بیتی ساخته شد؛ کلید قابل استخراج یا ذخیره‌سازی نیست.');}catch(error){sessionKey=null;refresh();setStatus('ساخت کلید در این مرورگر انجام نشد.',true);}});
clear.addEventListener('click',()=>{sessionKey=null;cipher.value='';decoded.value='';refresh();setStatus('ارجاع برنامه به کلید موقت حذف شد.');});
encrypt.addEventListener('click',async()=>{if(!sessionKey)return;const value=plain.value;if(!value.trim()){setStatus('ابتدا یک متن آزمایشی وارد کن.',true);return;}try{const iv=crypto.getRandomValues(new Uint8Array(12));const data=new TextEncoder().encode(value);const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,tagLength:128},sessionKey,data);const envelope={version:1,algorithm:'AES-256-GCM',iv:toBase64(iv),ciphertext:toBase64(new Uint8Array(encrypted))};cipher.value=JSON.stringify(envelope,null,2);decoded.value='';decrypt.disabled=false;setStatus('رمزنگاری انجام شد. خروجی فقط با همین کلید موقت و در همین نشست قابل رمزگشایی است.');}catch(error){setStatus('رمزنگاری انجام نشد.',true);}});
decrypt.addEventListener('click',async()=>{if(!sessionKey)return;try{const envelope=JSON.parse(cipher.value);if(envelope.version!==1||envelope.algorithm!=='AES-256-GCM'||typeof envelope.iv!=='string'||typeof envelope.ciphertext!=='string')throw new Error('format');const iv=fromBase64(envelope.iv);if(iv.length!==12)throw new Error('iv');const data=fromBase64(envelope.ciphertext);const clearBytes=await crypto.subtle.decrypt({name:'AES-GCM',iv,tagLength:128},sessionKey,data);decoded.value=new TextDecoder('utf-8',{fatal:true}).decode(clearBytes);setStatus('رمزگشایی و بررسی صحت پیام با موفقیت انجام شد.');}catch(error){decoded.value='';setStatus('رمزگشایی ناموفق بود؛ قالب خروجی، کلید یا صحت داده را بررسی کن.',true);}});
cipher.addEventListener('input',()=>{decrypt.disabled=!sessionKey||!cipher.value.trim();});
window.addEventListener('pagehide',()=>{sessionKey=null;});
refresh();
})();