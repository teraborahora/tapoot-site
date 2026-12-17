const langButton=document.getElementById('lang');
function setLang(lang){
  document.documentElement.lang=lang;
  document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  document.querySelectorAll('[data-ar]').forEach(el=>{el.textContent=el.dataset[lang];});
  langButton.textContent=lang==='ar'?'English':'العربية';
  localStorage.setItem('tapoot-lang',lang);
}
langButton.addEventListener('click',()=>setLang(document.documentElement.lang==='ar'?'en':'ar'));
setLang(localStorage.getItem('tapoot-lang')||'ar');
const connect=document.getElementById('connect');
if(window.TAPOOT_API_BASE){connect.href=window.TAPOOT_API_BASE.replace(/\/$/,'')+'/auth/tiktok/start';}
