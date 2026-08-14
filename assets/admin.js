const { createClient } = supabase;
const db = createClient(APP_CONFIG.SUPABASE_URL, APP_CONFIG.SUPABASE_KEY);
let rows=[];

const loginCard=document.getElementById("loginCard"), dashboard=document.getElementById("dashboard");
const loginError=document.getElementById("loginError");

async function boot(){
  const {data:{session}}=await db.auth.getSession();
  if(session) await openDashboard(session);
}
async function openDashboard(session){
  const {data:admins,error}=await db.from("admin_users").select("email").eq("email",session.user.email).limit(1);
  if(error || !admins?.length){await db.auth.signOut(); loginError.textContent="У этой учетной записи нет прав администратора.";return;}
  loginCard.classList.add("hidden");dashboard.classList.remove("hidden");
  document.getElementById("adminEmail").textContent=session.user.email;
  await loadResults();
}
document.getElementById("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();loginError.textContent="";
  const {data,error}=await db.auth.signInWithPassword({email:email.value,password:password.value});
  if(error){loginError.textContent="Не удалось войти: "+error.message;return;}
  await openDashboard(data.session);
});
document.getElementById("logoutBtn").onclick=async()=>{await db.auth.signOut();location.reload();};
document.getElementById("refreshBtn").onclick=loadResults;
async function loadResults(){
  const {data,error}=await db.from("survey_results").select("*").order("created_at",{ascending:false});
  if(error){alert("Ошибка загрузки: "+error.message);return;}
  rows=data||[];fillDepartments();render();
}
function fillDepartments(){
  const sel=document.getElementById("departmentFilter"), current=sel.value;
  const vals=[...new Set(rows.map(r=>r.department).filter(Boolean))].sort();
  sel.innerHTML='<option value="">Все подразделения</option>'+vals.map(v=>`<option>${escapeHtml(v)}</option>`).join("");
  sel.value=current;
}
function levelLabel(l){return l==="high"?"Высокий":l==="medium"?"Средний":"Требует внимания";}
function render(){
  const q=document.getElementById("searchInput").value.toLowerCase();
  const dep=document.getElementById("departmentFilter").value;
  const lev=document.getElementById("levelFilter").value;
  const filtered=rows.filter(r=>(!q||(`${r.employee_name} ${r.department}`).toLowerCase().includes(q))&&(!dep||r.department===dep)&&(!lev||r.level===lev));
  const body=document.getElementById("resultsBody");
  body.innerHTML=filtered.map(r=>`<tr>
    <td>${new Date(r.created_at).toLocaleString("ru-RU")}</td><td>${escapeHtml(r.employee_name)}</td><td>${escapeHtml(r.department)}</td>
    <td>${r.engagement}</td><td>${r.teamwork}</td><td>${r.responsibility}</td><td>${r.adaptability}</td><td>${r.strain}</td>
    <td><span class="badge ${r.level}">${levelLabel(r.level)}</span> ${r.overall}</td></tr>`).join("");
  document.getElementById("emptyState").classList.toggle("hidden",filtered.length>0);
  const avg=k=>rows.length?Math.round(rows.reduce((s,r)=>s+(Number(r[k])||0),0)/rows.length):0;
  document.getElementById("stats").innerHTML=[
    ["Пройдено",rows.length],["Вовлеченность",avg("engagement")+"%"],["Командность",avg("teamwork")+"%"],
    ["Ответственность",avg("responsibility")+"%"],["Напряжение",avg("strain")+"%"]
  ].map(x=>`<div class="stat"><div class="label">${x[0]}</div><div class="value">${x[1]}</div></div>`).join("");
}
["searchInput","departmentFilter","levelFilter"].forEach(id=>document.getElementById(id).addEventListener("input",render));
document.getElementById("csvBtn").onclick=()=>{
  const header=["Дата","Сотрудник","Подразделение","Вовлеченность","Командность","Ответственность","Адаптивность","Напряжение","Итог"];
  const q=document.getElementById("searchInput").value.toLowerCase(),dep=document.getElementById("departmentFilter").value,lev=document.getElementById("levelFilter").value;
  const data=rows.filter(r=>(!q||(`${r.employee_name} ${r.department}`).toLowerCase().includes(q))&&(!dep||r.department===dep)&&(!lev||r.level===lev));
  const lines=[header,...data.map(r=>[new Date(r.created_at).toLocaleString("ru-RU"),r.employee_name,r.department,r.engagement,r.teamwork,r.responsibility,r.adaptability,r.strain,r.overall])];
  const csv="\uFEFF"+lines.map(a=>a.map(v=>`"${String(v??"").replaceAll('"','""')}"`).join(";")).join("\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="rezultaty_puls_komandy.csv";a.click();URL.revokeObjectURL(url);
};
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));}
boot();