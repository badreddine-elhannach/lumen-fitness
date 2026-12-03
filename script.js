const W = {
  full:{name:"Full body",moves:["Squat jumps","Push-ups","Reverse lunges","Plank shoulder taps","Glute bridges","Mountain climbers"]},
  core:{name:"Core",moves:["Dead bugs","Forearm plank","Bicycle crunches","Leg raises","Side plank, left","Side plank, right"]},
  cardio:{name:"Cardio",moves:["High knees","Jumping jacks","Skaters","Burpees","Fast feet","Butt kicks"]}
};
const WORK=40000, REST=20000, PREP=5000, C=2*Math.PI*118;
const $=s=>document.querySelector(s);
let key="full", rounds=1, phases=[], i=0, left=0, running=false, done=false, last=0, timer=null;

let logged=new Set();
try{ logged=new Set(JSON.parse(localStorage.getItem("lumen-log")||"[]")); }catch(e){}
const save=()=>{ try{ localStorage.setItem("lumen-log",JSON.stringify([...logged])); }catch(e){} };
const iso=d=>d.toLocaleDateString("en-CA");

function build(){
  phases=[{t:"Ready",l:"Get set",d:PREP,m:-1}];
  for(let r=0;r<rounds;r++) W[key].moves.forEach((m,k)=>{
    phases.push({t:"Work",l:m,d:WORK,m:k});
    if(!(r===rounds-1&&k===5)) phases.push({t:"Rest",l:"Breathe",d:REST,m:k});
  });
  i=0; left=phases[0].d; running=false; done=false; clearInterval(timer); render();
}
function tick(){
  const n=performance.now(); left-=n-last; last=n;
  if(left<=0){
    i++;
    if(i>=phases.length){ finish(); return; }
    left=phases[i].d;
    try{ navigator.vibrate&&navigator.vibrate(120); }catch(e){}
  }
  render();
}
function finish(){
  running=false; done=true; clearInterval(timer);
  logged.add(iso(new Date())); save(); renderWeek(); render();
}
function render(){
  const p=phases[i]||phases[phases.length-1];
  const card=$("#card");
  card.dataset.phase=done?"Done":p.t;
  $("#phase").textContent=done?"Done":p.t;
  $("#time").textContent=done?"✓":Math.max(0,Math.ceil(left/1000));
  $("#arc").style.strokeDasharray=C;
  $("#arc").style.strokeDashoffset=done?0:C*(1-Math.max(0,left)/p.d);
  let nx=phases.slice(i+1).find(x=>x.t==="Work");
  $("#move").textContent=done?"Well done. Today is logged.":p.l;
  $("#next").textContent=done?"":(nx?"Next: "+nx.l:"Last move");
  const moves=W[key].moves;
  const cur=p.t==="Ready"?-1:p.m;
  $("#dots").innerHTML=moves.map((_,k)=>`<span class="${done||k<cur||(k<=cur&&p.t==="Rest")?"done":k===cur?"cur":""}"></span>`).join("");
  $("#go").textContent=done?"Go again":running?"Pause":(i===0&&left===PREP?"Start":"Resume");
}
function toggle(){
  if(done){ build(); }
  if(running){ running=false; clearInterval(timer); }
  else{ running=true; last=performance.now(); timer=setInterval(tick,100); }
  render();
}
function renderChips(){
  $("#chips").innerHTML=Object.entries(W).map(([k,v])=>`<button class="chip" data-k="${k}" aria-pressed="${k===key}">${v.name}</button>`).join("");
  $("#rbtns").innerHTML=[1,2,3].map(n=>`<button data-r="${n}" aria-pressed="${n===rounds}" aria-label="${n} round${n>1?"s":""}">${n}</button>`).join("");
}
function renderWeek(){
  const today=new Date(), out=[];
  for(let k=6;k>=0;k--){
    const d=new Date(today); d.setDate(today.getDate()-k);
    const id=iso(d), on=logged.has(id);
    out.push(`<button class="day${on?" on":""}${k===0?" today":""}" data-d="${id}" aria-pressed="${on}" aria-label="${d.toLocaleDateString("en",{weekday:"long"})}${on?", done":""}"><i>✓</i>${d.toLocaleDateString("en",{weekday:"narrow"})}</button>`);
  }
  $("#days").innerHTML=out.join("");
  let s=0, d=new Date();
  if(!logged.has(iso(d))) d.setDate(d.getDate()-1);
  while(logged.has(iso(d))){ s++; d.setDate(d.getDate()-1); }
  $("#streak").textContent=s?`${s}-day streak`:"Start your streak";
}
$("#chips").addEventListener("click",e=>{ const b=e.target.closest("[data-k]"); if(b){ key=b.dataset.k; renderChips(); build(); }});
$("#rbtns").addEventListener("click",e=>{ const b=e.target.closest("[data-r]"); if(b){ rounds=+b.dataset.r; renderChips(); build(); }});
$("#days").addEventListener("click",e=>{ const b=e.target.closest("[data-d]"); if(!b) return; const id=b.dataset.d; logged.has(id)?logged.delete(id):logged.add(id); save(); renderWeek(); });
$("#go").addEventListener("click",toggle);
$("#reset").addEventListener("click",build);
renderChips(); renderWeek(); build();
