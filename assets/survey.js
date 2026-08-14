const { createClient } = supabase;
const db = createClient(APP_CONFIG.SUPABASE_URL, APP_CONFIG.SUPABASE_KEY);

const questions = [
  {text:"Я понимаю, как моя работа влияет на общий результат предприятия.", dim:"engagement"},
  {text:"За последний месяц я чувствовал(а), что моя работа действительно важна.", dim:"engagement"},
  {text:"Если я вижу проблему в своей зоне ответственности, я стараюсь довести ее до решения.", dim:"responsibility"},
  {text:"На меня можно рассчитывать, когда от меня зависит выполнение общей задачи.", dim:"responsibility"},
  {text:"В рабочей ситуации я спокойно взаимодействую с коллегами, даже если наши мнения различаются.", dim:"teamwork"},
  {text:"Я готов(а) помочь коллеге, когда это необходимо для общего результата.", dim:"teamwork"},
  {text:"Если меняются требования или рабочий процесс, я могу достаточно быстро перестроиться.", dim:"adaptability"},
  {text:"Я стараюсь сначала понять новую ситуацию, а затем действовать.", dim:"adaptability"},
  {text:"В последнее время рабочая нагрузка часто мешает мне сохранять спокойствие и концентрацию.", dim:"strain", reverse:true},
  {text:"Из-за усталости или напряжения мне бывает трудно поддерживать привычный уровень качества работы.", dim:"strain", reverse:true}
];
const scale = [
  ["1","Совершенно не согласен(на)"],["2","Скорее не согласен(на)"],["3","Не уверен(а)"],["4","Скорее согласен(на)"],["5","Полностью согласен(на)"]
];

let step=0; const answers={};
const area=document.getElementById("questionArea"), next=document.getElementById("nextBtn"), prev=document.getElementById("prevBtn");

function render(){
  const q=questions[step];
  document.getElementById("progressText").textContent=`Вопрос ${step+1} из ${questions.length}`;
  const pct=Math.round(((step+1)/questions.length)*100);
  document.getElementById("progressPct").textContent=pct+"%";
  document.getElementById("progressBar").style.width=pct+"%";
  area.innerHTML=`<div class="question-kicker">Утверждение ${step+1}</div>
  <h1 class="question-title">${q.text}</h1>
  <div class="options">${scale.map(([v,label])=>`
    <label class="option ${answers[step]===v?'selected':''}">
      <input type="radio" name="answer" value="${v}" ${answers[step]===v?'checked':''}>
      <span><strong>${v}</strong> — ${label}</span>
    </label>`).join("")}</div>`;
  area.querySelectorAll("input").forEach(i=>i.addEventListener("change",e=>{
    answers[step]=e.target.value; render();
  }));
  prev.style.visibility=step===0?"hidden":"visible";
  next.textContent=step===questions.length-1?"Завершить опрос":"Далее →";
}
function score(){
  const out={engagement:0,responsibility:0,teamwork:0,adaptability:0,strain:0};
  const counts={engagement:0,responsibility:0,teamwork:0,adaptability:0,strain:0};
  questions.forEach((q,i)=>{let n=Number(answers[i]); if(q.reverse)n=6-n; out[q.dim]+=n; counts[q.dim]++;});
  for(const k in out) out[k]=Math.round((out[k]/counts[k])*20);
  const overall=Math.round((out.engagement+out.responsibility+out.teamwork+out.adaptability)/4);
  let level=overall>=75?"high":overall>=55?"medium":"low";
  return {...out,overall,level};
}
function showSuccess(){document.querySelector(".survey-card").classList.add("hidden");document.querySelector(".survey-header").classList.add("hidden");document.getElementById("success").classList.remove("hidden");}

next.addEventListener("click",async()=>{
  if(!answers[step]){alert("Пожалуйста, выберите один вариант ответа.");return;}
  if(step<questions.length-1){step++;render();window.scrollTo({top:0,behavior:"smooth"});return;}
  const meta={
    employee_name: prompt("Введите ФИО или табельный номер (можно оставить пустым):") || "Не указано",
    department: prompt("Подразделение / участок (можно оставить пустым):") || "Не указано"
  };
  const result=score();
  const {error}=await db.from("survey_results").insert({
    employee_name:meta.employee_name, department:meta.department,
    answers, engagement:result.engagement,responsibility:result.responsibility,
    teamwork:result.teamwork,adaptability:result.adaptability,strain:result.strain,
    overall:result.overall,level:result.level
  });
  if(error){console.error(error);alert("Не удалось сохранить ответы. Проверьте настройки Supabase.");return;}
  showSuccess();
});
prev.addEventListener("click",()=>{if(step>0){step--;render();window.scrollTo({top:0,behavior:"smooth"});}});
render();