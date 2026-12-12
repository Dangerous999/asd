const $ = s => document.querySelector(s);
let logoClicks = 0, logoTimer;
$("#brandMark").addEventListener("click", () => {
  logoClicks++;
  clearTimeout(logoTimer);
  logoTimer = setTimeout(() => logoClicks = 0, 1800);
  if (logoClicks >= 5) {
    logoClicks = 0;
    fetch("/api/session").then(r=>r.json()).then(s=>{
      if(s.isAdmin) $("#adminTools").classList.remove("hidden");
      $("#adminModal").classList.remove("hidden");
    });
  }
});
$("#closeModal").onclick=()=>$("#adminModal").classList.add("hidden");
$("#adminModal").addEventListener("click",e=>{if(e.target.id==="adminModal")e.currentTarget.classList.add("hidden")});
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function loadFiles(){
  const res=await fetch("/api/files");const files=await res.json();
  $("#fileCount").textContent=String(files.length).padStart(2,"0");
  const q=$("#search").value.trim().toLowerCase();
  const list=files.filter(f=>(f.title+" "+f.description+" "+f.originalName).toLowerCase().includes(q));
  $("#assetList").innerHTML=list.length?list.map(f=>{
    const ext=(f.originalName.split(".").pop()||"FILE").slice(0,5).toUpperCase();
    const size=f.size<1048576?`${Math.max(1,Math.round(f.size/1024))} KB`:`${(f.size/1048576).toFixed(1)} MB`;
    const date=new Date(f.createdAt).toLocaleDateString("en-GB");
    return `<article class="asset"><div class="asset-icon">${esc(ext)}</div><div><div class="asset-title">${esc(f.title)}</div><div class="asset-desc">${esc(f.description||"Roblox community resource.")}</div><div class="asset-meta"><span class="publisher">ASI SCYBER <b class="verified">✓</b></span> &nbsp; / &nbsp; ${size} &nbsp; / &nbsp; ${date}</div></div><a class="download" href="/api/download/${encodeURIComponent(f.id)}">DOWNLOAD ↓</a></article>`;
  }).join(""):'<div class="empty">NO OBJECTS FOUND IN THIS ARCHIVE.</div>';
}
$("#search").addEventListener("input",loadFiles);
$("#loginForm").addEventListener("submit",async e=>{
  e.preventDefault();$("#loginError").textContent="";
  const r=await fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:$("#password").value})});
  const d=await r.json();if(!r.ok){$("#loginError").textContent=d.error||"ACCESS DENIED";return}
  $("#password").value="";$("#adminTools").classList.remove("hidden");
});
$("#uploadForm").addEventListener("submit",async e=>{
  e.preventDefault();$("#uploadError").textContent="";
  const btn=e.submitter;btn.disabled=true;btn.textContent="PUBLISHING...";
  try{const r=await fetch("/api/upload",{method:"POST",body:new FormData(e.target)});const d=await r.json();if(!r.ok)throw Error(d.error||"UPLOAD FAILED");e.target.reset();await loadFiles();btn.textContent="PUBLISHED";}
  catch(err){$("#uploadError").textContent=err.message;btn.textContent="PUBLISH TO ARCHIVE ↗"}
  finally{btn.disabled=false}
});
$("#logout").onclick=async()=>{await fetch("/api/logout",{method:"POST"});$("#adminTools").classList.add("hidden");$("#adminModal").classList.add("hidden")};
loadFiles();