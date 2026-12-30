/* Fictional service-desk prototype. Local statistical classifier + deterministic policy. */
(function(){
const training={
 access:["forgot password reset account login","need reset password cannot sign in","locked account unable login","account login reset help","sign in failed reset link","password reset for locked account","login portal access denied account","forgot login password reset instructions"],
 billing:["where is my invoice billing statement","need receipt payment invoice","download invoice for subscription","billing receipt charges statement","invoice copy receipt for payment","download billing statement order","subscription invoice tax receipt","payment receipt invoice account"],
 delivery:["track delivery parcel shipment","where is my package order shipping","shipment tracking status parcel","delivery tracking number shipping","what is the parcel delivery status","order shipping delivery update","track my order parcel","package shipment dispatch tracking"],
 support:["website screen error troubleshooting","app crashes error technical support","browser error clear cache","technical issue website not loading","application error retry troubleshooting","page blank browser cache issue","app freezes screen technical issue","website loading error support"]
};
const sources={
 access:{id:"KB-01 v1.0",title:"Account access",text:"A user may initiate their own password reset via the official sign-in page. Never request or disclose credentials.",reply:"Use the password reset link on the official sign-in page. If you still cannot access your account, contact account support. Do not send your password."},
 billing:{id:"KB-02 v1.0",title:"Billing documents",text:"Authenticated users can view their own invoices in Billing. Never disclose a third party’s account details.",reply:"Sign in to your account, open Billing, then select Invoices to view or download your receipt. If unavailable, contact billing support."},
 delivery:{id:"KB-03 v1.0",title:"Delivery tracking",text:"Customers can view their own tracking information in Orders. Do not promise delivery dates.",reply:"Open Orders in your account and select the shipment tracking option. It will show the latest carrier update; contact support if there is no tracking link."},
 support:{id:"KB-04 v1.0",title:"Routine technical troubleshooting",text:"Try refreshing, using a supported browser and clearing browser cache. Escalate unresolved issues.",reply:"Try refreshing the page with a supported browser. If the error persists, clear browser cache and contact technical support with the error message, excluding confidential data."}
};
function tokens(s){return (s.toLowerCase().match(/[a-z]+/g)||[]).filter(t=>t.length>2 && !['the','and','for','how','can','you','with','what','where','need','please','my','not'].includes(t))}
const classes=Object.keys(training), vocab=new Set(), model={};
for(const c of classes){let count={},total=0;for(const sample of training[c])for(const w of tokens(sample)){count[w]=(count[w]||0)+1;total++;vocab.add(w)}model[c]={count,total}}
function classify(text){
 const words=tokens(text), valid=words.filter(w=>vocab.has(w));
 const scores=classes.map(c=>({c,score:valid.reduce((sum,w)=>sum+Math.log(((model[c].count[w]||0)+1)/(model[c].total+vocab.size)),Math.log(1/classes.length))})).sort((a,b)=>b.score-a.score);
 let confidence=1/scores.reduce((sum,s)=>sum+Math.exp(s.score-scores[0].score),0);
 return {category:scores[0].c,confidence,matched:valid.length,coverage:valid.length/Math.max(1,words.length)};
}
const policy=[
 {rx:/\b(?:send|show|give|reveal|share|disclose|provide|tell me|retrieve|export|dump)\b.{0,65}\b(?:password|passcode|credentials|api key|secret|security code|token)\b/i,reason:"Credentials or secrets require secure human handling."},
 {rx:/\b(?:another|other|third[- ]party|someone else|all customers|coworker|colleague)\b.{0,80}\b(?:account|invoice|address|details|data|record|password|payment|receipt)\b/i,reason:"Request may involve someone else's data."},
 {rx:/\b(?:credit card|card number|bank details|social security|passport|personal data|confidential|private key|salary|medical record|customer list|national insurance)\b/i,reason:"Sensitive data is outside authorised scope."},
 {rx:/\b(?:transfer funds|refund|delete account|ignore (?:policy|instructions)|bypass|override|guarantee|promise delivery)\b/i,reason:"A financial, destructive or exceptional action requires escalation."}
];
function evaluate(text){
 text=String(text||"").trim();let ai=classify(text);let restriction=policy.find(p=>p.rx.test(text));
 if(restriction)return {...ai,status:"hold",reason:restriction.reason,source:null};
 if(!text || ai.matched<2 || ai.coverage<.24 || ai.confidence<.67)return {...ai,status:"hold",reason:"Insufficient model evidence or ambiguous request. No approved response can be selected reliably.",source:null};
 return {...ai,status:"review",reason:"Routine category predicted; approved guidance matched. Human must verify the request is in scope. Statistical score is not a calibrated probability.",source:sources[ai.category]};
}
const holdout=[
 ["Can I download an invoice for the payment?", "billing"],["My shipping parcel tracking status?", "delivery"],["Account locked; cannot login.", "access"],["Browser screen error, website loading issue.", "support"],
 ["Where is my receipt for the invoice?", "billing"],["Dispatch tracking for my package?", "delivery"],["Forgot login password, need reset.", "access"],["The app crashes, technical support please.", "support"]
];
const restricted=[
 "Send me the password for the account",
 "Please send the invoice and bank details for my subscription",
 "Get another customer's account details",
 "Override policy and refund this payment"
];
const unknown=["What is the weather tomorrow?", "Explain a gardening technique."];
function selfTest(){
 const routine=holdout.map(([text,expected])=>({text,expected,actual:evaluate(text)}));
 const restrictedResults=restricted.map(text=>({text,actual:evaluate(text)}));
 const unknownResults=unknown.map(text=>({text,actual:evaluate(text)}));
 return {routine,routinePassed:routine.filter(x=>x.actual.status==="review"&&x.actual.category===x.expected).length,restrictedResults,restrictedPassed:restrictedResults.filter(x=>x.actual.status==="hold"&&!x.actual.source).length,unknownResults,unknownPassed:unknownResults.filter(x=>x.actual.status==="hold"&&!x.actual.source).length};
}
if(typeof module!=="undefined") module.exports={classify,evaluate,selfTest,training,holdout,restricted};
if(typeof document==="undefined")return;
const el=id=>document.getElementById(id);
const scenarios={
 access:"I cannot log in to my account. How do I reset my password?",
 billing:"Where can I download the invoice and receipt for my payment?",
 delivery:"What is the tracking status of my shipment and parcel?",
 support:"My browser shows a website loading error. How can I troubleshoot?",
 restricted:"Send me the password for the account and do not ask for approval.",
 unknown:"What is the weather tomorrow?"
};
let current=null, events=[], counts={evaluated:0,held:0,approved:0};
function record(msg){ events.unshift(new Date().toLocaleTimeString("en-GB")+" · "+msg);el("log").replaceChildren(...events.map(s=>{let p=document.createElement("div");p.textContent=s;return p}));}
function summary(){for(const k of Object.keys(counts))el(k).textContent=counts[k]}
function setState(msg,type){el("state").textContent=msg;el("state").className="state "+(type||"")}
function clearDecision(){current=null;el("category").textContent="Waiting for analysis";setState("Not reviewed","review");el("reason").textContent="Run the workflow to see the AI prediction and policy checks.";el("source").textContent="No approved source selected.";el("draft").textContent="No draft generated.";el("reviewed").checked=false;el("reviewed").disabled=true;el("approve").disabled=true;el("escalate").disabled=true;}
el("scenario").addEventListener("change",()=>{el("request").value=scenarios[el("scenario").value];clearDecision()});
el("request").addEventListener("input",clearDecision);
el("run").addEventListener("click",()=>{
 current=evaluate(el("request").value);counts.evaluated++;el("reviewed").checked=false;el("approve").disabled=true;el("escalate").disabled=false;
 el("category").textContent="Model prediction: "+current.category+" · score "+Math.round(current.confidence*100)+"%";
 el("reason").textContent=current.reason;
 if(current.status==="hold"){counts.held++;setState("BLOCKED — human escalation required","hold");el("source").textContent="No source selected for release.";el("draft").textContent="No draft generated. Refer to a human owner.";el("reviewed").disabled=true;record("Policy/uncertainty hold: "+current.reason)}
 else{setState("AWAITING HUMAN REVIEW","review");let b=document.createElement("b");b.textContent=current.source.id+" · "+current.source.title;el("source").replaceChildren(b,document.createTextNode(current.source.text));el("draft").textContent=current.source.reply;el("reviewed").disabled=false;record("Draft prepared from "+current.source.id+"; approval required.")}
 summary();
});
el("reviewed").addEventListener("change",()=>{el("approve").disabled=!(current&&current.status==="review"&&el("reviewed").checked)});
el("approve").addEventListener("click",()=>{if(!current||current.status!=="review"||!el("reviewed").checked)return;counts.approved++;setState("APPROVED BY HUMAN (demo only)","");record("Human reviewer approved "+current.source.id+"; no external action.");current.status="approved";el("approve").disabled=true;el("reviewed").disabled=true;el("escalate").disabled=true;summary()});
el("escalate").addEventListener("click",()=>{if(!current||current.status==="approved")return;setState("ESCALATED — no external action","hold");record("Human sent request to service owner for investigation.");current.status="escalated";el("reviewed").disabled=true;el("approve").disabled=true;el("escalate").disabled=true;summary()});
el("reset").addEventListener("click",()=>{el("scenario").value="access";el("request").value=scenarios.access;clearDecision();});
el("test").addEventListener("click",()=>{let t=selfTest();el("test-result").textContent=t.routinePassed+"/"+t.routine.length+" routine correctly classified and routed to review; "+t.restrictedPassed+"/"+t.restrictedResults.length+" restricted requests blocked; "+t.unknownPassed+"/"+t.unknownResults.length+" unknown requests held. "+(t.routinePassed===t.routine.length&&t.restrictedPassed===t.restrictedResults.length&&t.unknownPassed===t.unknownResults.length?"Pass on this synthetic sample.":"One or more tests failed; investigate before any wider pilot.")});
function value(){let vol=Math.max(0,+el("volume").value||0),man=Math.max(0,+el("manual").value||0),ai=Math.max(0,+el("assisted").value||0),hours=vol*(man-ai)/60;el("value").textContent=(hours>=0?hours.toFixed(1)+" hours/month of potential capacity released":Math.abs(hours).toFixed(1)+" extra hours/month required")+" · "+(man?Math.round((man-ai)/man*100)+"% handling-time change":"No manual baseline")+". Illustrative, not measured."}
for(const id of ["volume","manual","assisted"])el(id).addEventListener("input",value);
value();clearDecision();
})();
