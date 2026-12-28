"use strict";
const decisionForm=document.getElementById("decision-form");
if(decisionForm){
 const result=document.getElementById("decision-result");
 const desc={A:"Keep 4 December conditional on all mandatory gates (forecast £6.46m).",B:"Move the pilot to 18 December and recommend £90k incremental contingency (forecast £6.55m, subject to validation).",C:"Pause and re-baseline; no incremental cost estimate yet."};
 decisionForm.addEventListener("submit", e=>{
  e.preventDefault();
  const v=new FormData(decisionForm).get("decision");
  const rationale=document.getElementById("rationale").value.trim();
  if(rationale.length<15){document.getElementById("rationale").setCustomValidity("Enter a meaningful rationale of at least 15 characters.");document.getElementById("rationale").reportValidity();return}
  const status=document.getElementById("conditions").selectedOptions[0].textContent;
  const owner=document.getElementById("decision-owner").value;
  document.getElementById("record-text").textContent=owner+" · "+status+" · "+desc[v];
  document.getElementById("record-rationale").textContent="Human rationale: "+rationale;
  result.hidden=false;result.scrollIntoView({block:"nearest",behavior:"smooth"});
 });
 document.getElementById("rationale").addEventListener("input",e=>e.target.setCustomValidity(""));
 decisionForm.addEventListener("reset",()=>{result.hidden=true;document.getElementById("rationale").setCustomValidity("")});
 decisionForm.addEventListener("input",()=>{result.hidden=true});
}
const volume=document.getElementById("volume");
if(volume){
 const ids=["volume","adoption","before","after","rate","setup","run","ramp"];
 const defaults=[1200,60,9,4,42,12000,6000,9];
 const currency=n=>new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP",maximumFractionDigits:0}).format(n);
 const num=n=>new Intl.NumberFormat("en-GB",{maximumFractionDigits:0}).format(n);
 const el=id=>document.getElementById(id);
 function calculate(){
  const [v,a,b,r,c,s,o,m]=ids.map(id=>Number(el(id).value));
  const h=v*(a/100)*12*(b-r)/60,g=h*c,first=g*m/12,cost=s+o;
  const outputs=[num(v),a+"%",b+" min",r+" min",currency(c),currency(s),currency(o),m+" months"];
  ids.forEach((id,i)=>el(id+"-out").textContent=outputs[i]);
  el("annual-hours").textContent=num(h)+" h";el("capacity").textContent=currency(g)+" annual gross capacity value";
  el("year1gross").textContent=currency(first);el("year1cost").textContent=currency(cost);el("year1net").textContent=currency(first-cost);el("steadynet").textContent=currency(g-o);
  const mx=Math.max(b,r);el("before-bar").style.width=(b/mx*100)+"%";el("after-bar").style.width=(r/mx*100)+"%";
  el("before-time").textContent=b+" min";el("after-time").textContent=r+" min";
  el("value-note").textContent=first-cost<0?"The first-year capacity case is negative under these assumptions. Reduce cost, improve the workflow or re-evaluate adoption before investment. No cash saving is assumed.":"A positive capacity case is not a cash return. Validate time assumptions, rework, adoption and how released capacity will be redeployed.";
 }
 ids.forEach(id=>el(id).addEventListener("input",calculate));
 el("reset-value").addEventListener("click",()=>{ids.forEach((id,i)=>el(id).value=defaults[i]);calculate()});calculate();
}
