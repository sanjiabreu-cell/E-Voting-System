const $=s=>document.querySelector(s);
const storeKey='uep_evote_final_demo_v1';

// UEP academic catalogue (undergraduate programs) based on UEP's published degree-program pages.
// Verify current availability with the Registrar before importing official student records.
const UEP_CATALOG = {
 "UEP Main Campus": {
  "College of Agriculture, Fisheries and Natural Resources": [
   "BS Agribusiness","BS Agriculture - Agricultural Economics","BS Agriculture - Animal Science","BS Agriculture - Crop Protection","BS Fisheries","BS Forestry"
  ],
  "College of Arts and Communication": [
   "BA Literature and Cultural Studies","BA English Language Studies","BA Political Science","BA Public Administration","BA Sociology","BS Community Development","BS Criminology","BS Development Communication"
  ],
  "College of Business Administration": [
   "BS Accountancy","BS Business Administration - Business Economics","BS Business Administration - Human Resources Management","BS Business Administration - Marketing Management","BS Business Economics","BS Entrepreneurship","BS Hospitality Management"
  ],
  "College of Education": [
   "BEEd","BSEd - English","BSEd - Filipino","BSEd - Mathematics","BSEd - Science","BSEd - Social Studies","BSEd - Values Education","Bachelor of Elementary Technology and Livelihood Education - Agri-Fishery Arts","Bachelor of Elementary Technology and Livelihood Education - Home Economics","Bachelor of Elementary Technology and Livelihood Education - Industrial Arts","Bachelor of Physical Education"
  ],
  "College of Engineering": [
   "BS Agricultural and Biosystems Engineering","BS Civil Engineering","BS Electrical Engineering","BS Mechanical Engineering","Bachelor of Engineering Technology - Automotive Technology","Bachelor of Engineering Technology - Electrical Technology"
  ],
  "College of Nursing and Allied Health Sciences": ["BS Nursing","BS Radiologic Technology"],
  "College of Science": ["BS Biology","BS Chemistry","BS Environmental Science","BS Information Technology","BS Marine Biology","BS Mathematics"],
  "College of Veterinary Medicine": ["BS Meat Technology","Doctor of Veterinary Medicine"],
  "College of Law": ["Bachelor of Laws"]
 },
};
const UEP_COLLEGE_NAMES = [...new Set(Object.values(UEP_CATALOG).flatMap(c => Object.keys(c)))].sort();

const seed={
 election:{status:'PAUSED',name:'UEP General Student Election 2026',startAt:'',endAt:'',scheduleSet:false},
 staffAccounts:[{username:'admin',password:'admin123',role:'Admin',name:'System Administrator'},{username:'comelec',password:'vote123',role:'COMELEC',name:'COMELEC Officer'}],
 students:[
 {id:'244828',birthday:'2006-08-22',name:'Sanji D. Abreu',college:'College of Science',course:'BSIT',year:'3',active:true},
 {id:'243412',birthday:'2005-12-19',name:'Student 243412',college:'College of Science',course:'BSIT',year:'3',active:true},
 {id:'246251',birthday:'2006-10-21',name:'Student 246251',college:'College of Science',course:'BSIT',year:'3',active:true},
 {id:'2024-00001',birthday:'2005-06-15',name:'Alex Santos',college:'College of Science',course:'BSIT',year:'3',active:true},
 {id:'2024-00002',birthday:'2004-11-20',name:'Jamie Cruz',college:'College of Science',course:'BSCS',year:'2',active:true},
 {id:'2024-00003',birthday:'2005-02-08',name:'Taylor Reyes',college:'College of Education',course:'BSEd',year:'3',active:true},
 {id:'2024-00004',birthday:'2004-08-12',name:'Morgan Dela Cruz',college:'College of Agriculture',course:'BS Agriculture',year:'4',active:true},
 {id:'2024-00005',birthday:'2005-09-04',name:'Jordan Garcia',college:'College of Science',course:'BSIT',year:'1',active:true},
 {id:'2024-00006',birthday:'2004-04-17',name:'Casey Flores',college:'College of Education',course:'BEEd',year:'4',active:true}
 ],
 candidates:[
 {id:'CAND-001',name:'Alyssa Mendoza',course:'BSIT - 3rd Year',college:'All Colleges',council:'USC',position:'President',party:'UNITY',platform:'Transparent student leadership and accessible campus services.'},
 {id:'CAND-002',name:'Miguel Ramos',course:'BSBA - 3rd Year',college:'All Colleges',council:'USC',position:'President',party:'FORWARD',platform:'Stronger student representation and inclusive programs.'},
 {id:'CAND-003',name:'Bea Villanueva',course:'BSIT - 2nd Year',college:'College of Science',council:'USC',position:'College Representative',party:'UNITY',platform:'More academic support and student-led technology events.'},
 {id:'CAND-004',name:'Noah Lim',course:'BSCS - 2nd Year',college:'College of Science',council:'CSC',position:'Governor',party:'NEXT',platform:'A connected, active, and supportive college community.'},
 {id:'CAND-005',name:'Chloe Garcia',course:'BSEd - 3rd Year',college:'College of Education',council:'CSC',position:'Governor',party:'RISE',platform:'Better learning spaces and stronger student voice.'},
 {id:'CAND-006',name:'Ethan Flores',course:'BS Agriculture - 4th Year',college:'College of Agriculture',council:'CSC',position:'Governor',party:'GREEN',platform:'Sustainable projects and practical student activities.'}
 ],
 ballots:[],logs:[],receipts:[]
};
const candidatePhotos={'CAND-001':'/candidate-photos/alyssa-mendoza.jpg','CAND-002':'/candidate-photos/miguel-ramos.jpg','CAND-003':'/candidate-photos/bea-villanueva.jpg','CAND-004':'/candidate-photos/noah-lim.jpg','CAND-005':'/candidate-photos/chloe-garcia.jpg','CAND-006':'/candidate-photos/ethan-flores.jpg'};
function candidatePhoto(c){return c.photo||candidatePhotos[c.id]||'';}
let db=load(),user=null,screen='home',ballot={},filterRole='All',completedCouncils=[],activeCouncil='USC';
// Add newly supplied demo students to existing browser data without overwriting prior records.
let addedSeedStudents=false;
for(const student of seed.students){if(!db.students.some(existing=>String(existing.id)===String(student.id))){db.students.push({...student});addedSeedStudents=true;}}
if(addedSeedStudents)save();
function load(){try{return JSON.parse(localStorage.getItem(storeKey))||structuredClone(seed)}catch{return JSON.parse(JSON.stringify(seed))}}
function save(){localStorage.setItem(storeKey,JSON.stringify(db))}
function log(action){db.logs.unshift({actor:user?.name||'System',role:user?.role||'System',action,time:new Date().toLocaleString()});save()}
function activeSchedule(){let now=Date.now(),a=Date.parse(db.election.startAt||''),b=Date.parse(db.election.endAt||'');return Number.isFinite(a)&&Number.isFinite(b)&&now>=a&&now<=b}
function refreshSchedule(){if(!db.election.scheduleSet)return;let now=Date.now(),a=Date.parse(db.election.startAt),b=Date.parse(db.election.endAt);if(!Number.isFinite(a)||!Number.isFinite(b))return;if(now<a)db.election.status='PAUSED';else if(now<=b)db.election.status='OPEN VOTING';else db.election.status='CLOSED';save()}
function hashText(value){return crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)).then(buf=>Array.from(new Uint8Array(buf)).map(x=>x.toString(16).padStart(2,'0')).join(''))}
function toast(msg){let t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
function toggleSidebar(){$('#sidebar').classList.toggle('open')}
function setPage(title,html){$('#pageTitle').textContent=title;$('#view').innerHTML=html;$('#sidebar').classList.remove('open')}
function statusTag(s){return `<span class="tag ${s==='CLOSED'?'red':s==='PAUSED'?'gold':''}">${s}</span>`}
function go(p){
  // Always route the Student Dashboard to its own page, never the history view.
  if(p==='dashboard' && user && user.role==='Student') screen='dashboard';
  else screen=p;
  render();
}
function render(){
 refreshSchedule();
 $('#logoutBtn').hidden=!user;$('#topStatus').textContent=db.election.status;
 if(!user){$('#sideUser').innerHTML='<div class="avatar">U</div><div><b>Welcome</b><small>Choose a role to continue</small></div>';$('#nav').innerHTML='';return home()}
 $('#sideUser').innerHTML=`<div class="avatar">${user.name[0]}</div><div><b>${user.name}</b><small>${user.role}</small></div>`;
 const items=user.role==='Student'?[['Dashboard','dashboard'],['Vote Now','vote'],['Voting History','history']]:user.role==='COMELEC'?[['Dashboard','comelec'],['Voting Schedule','schedule'],['Candidates','candidates'],['Voter Records','voters'],['Election Tallies','tallies']]:[['Dashboard','admin'],['Student Masterlist','masterlist'],['Activity Logs','logs']];
 const accountTools=user.role==='Admin'?'<button class="'+(screen==='users'?'active':'')+'" onclick="go(\'users\')">＋ Create Account</button>':'';
 $('#nav').innerHTML='<div class="nav-label">WORKSPACE</div>'+items.map(([n,p])=>`<button class="${screen===p?'active':''}" onclick="go('${p}')">${n}</button>`).join('')+'<div class="nav-label">ACCOUNT</div>'+accountTools+'<button onclick="logout()">↗ Log out</button>';
 if(screen==='dashboard') screen=user.role==='Student'?'dashboard':user.role==='COMELEC'?'comelec':'admin';
 // Explicit route dispatch prevents an accidental route mismatch from showing history on Dashboard.
 if(screen==='dashboard' && user.role==='Student'){ studentDashboard(); return; }
 if(screen==='history' && user.role==='Student'){ historyPage(); return; }
 const routes={vote:votePage,review:reviewPage,receipt:receiptPage,comelec:comelecPage,candidates:candidatesPage,voters:votersPage,admin:adminPage,masterlist:masterlistPage,logs:logsPage,users:usersPage,schedule:schedulePage,tallies:talliesPage};
 if(routes[screen]){routes[screen]();return;}
 if(user.role==='Student'){screen='dashboard';studentDashboard();return;}
 if(user.role==='COMELEC'){screen='comelec';comelecPage();return;}
 screen='admin';adminPage();
}
function uepCrest(){
 return `<div class="uep-crest official-uep-crest"><img src="/uep-official-seal.png" alt="University of Eastern Philippines official seal"></div>`;
}
function home(){
 setPage('Welcome',`<div class="splash-screen">
   <div class="splash-glow splash-glow-one"></div><div class="splash-glow splash-glow-two"></div>
   <div class="splash-content">
     ${uepCrest()}
     <div class="splash-university">UNIVERSITY OF EASTERN PHILIPPINES</div>
     <h1>UEP E-Voting</h1>
     <p class="splash-tagline">Your voice. Our future.</p>
     <p class="splash-description">Secure campus elections, in your hands.</p>
     <button type="button" class="btn splash-start" id="splashStartButton">Get started <span>→</span></button>
     <small class="splash-footnote">A simple and secure campus voting experience</small>
   </div>
 </div>`);
}
function showLogin(){
 setPage('Student & Staff Login',`<div class="login-screen">
   <button class="back-link" onclick="home()">← Back</button>
   <div class="login-brand">${uepCrest()}<div><b>UEP E-Voting</b><small>University of Eastern Philippines</small></div></div>
   <div class="login-card" id="loginCard">
     <h2>Good to see you.</h2><p class="muted">Sign in with your registered student or staff account. Your role is detected automatically.</p>
     <div id="credentials">
       <div class="field"><label>STUDENT ID / STAFF USERNAME</label><input id="identity" placeholder="Enter your Student ID or username" autocomplete="username"></div>
       <div class="field"><label>6-DIGIT PASSWORD / BIRTHDAY (DDMMYY)</label><input id="secret" type="password" inputmode="numeric" maxlength="40" autocomplete="current-password" placeholder="Enter your password"></div>
     </div>
     <button class="btn full" onclick="login()">Log in securely</button>
     <div class="demo-hint" id="demoHint"><b>Presentation demo accounts</b><br>Student: 244828 / 220806<br>COMELEC: comelec / vote123<br>Admin: admin / admin123</div>
     <div class="demo-warning">DEMO MODE: student records are sample data stored locally. This is not connected to the official UEP Student Portal.</div>
     <p class="login-security">◈ Only eligible student demo accounts can vote. Your ballot stays private.</p>
   </div>
 </div>`);
}
function roleFields(){}
function birthdayToDDMMYY(date){if(!date)return '';let [y,m,d]=date.split('-');return `${d}${m}${y.slice(-2)}`}
async function login(){
 const id=$('#identity').value.trim(),pw=$('#secret').value.trim();
 if(!id||!pw)return toast('Enter your username or Student ID and password.');
 const staff=(db.staffAccounts||[]).find(a=>a.username.toLowerCase()===id.toLowerCase()&&a.password===pw);
 if(staff){user={name:staff.name,role:staff.role,username:staff.username};}
 else {
  const st=db.students.find(x=>x.id.toLowerCase()===id.toLowerCase());
  if(!st)return toast('Account not found in the local demo masterlist.');
  if(st.active===false||st.enrollmentStatus==='DROPPED'||st.enrollmentStatus==='INACTIVE')return toast('This student is not eligible to vote because the enrollment record is inactive or dropped.');
  if(birthdayToDDMMYY(st.birthday)!==pw)return toast('Incorrect password. Enter your birthday as DDMMYY.');
  user={id:st.id,voterHash:await hashText(st.id+'|UEP-EVOTE-DEMO'),name:st.name,college:st.college,course:st.course,year:String(st.year),role:'Student'};
 }
 log('Logged in');screen=user.role==='Student'?'dashboard':user.role==='COMELEC'?'comelec':'admin';
 if(user.role==='Student'){ballot={};completedCouncils=[];activeCouncil='USC';}
 render();toast(`Welcome, ${user.name}!`)
}
async function logout(){if(user?.role==='Student'){try{await fetch('/api/auth/logout',{method:'POST',credentials:'include'})}catch{}}if(user)log('Logged out');user=null;screen='home';render();toast('You have been logged out.')}
function stat(label,val,sub){return `<div class="stat"><div class="label">${label}</div><strong>${val}</strong><div class="sub">${sub||''}</div></div>`}
function turnout(){return db.students.length?Math.round(db.ballots.length/db.students.length*100):0}
function studentDashboard(){
 const done=completedCouncils||[];
 const card=(council,title,desc)=>`<div class="election-card"><span class="election-status">VOTING ${db.election.status==='OPEN VOTING'?'IS OPEN':'IS '+db.election.status}</span><div class="election-card-copy"><h3>${title}</h3><p>UEP General Student Election 2026</p><small>${council==='USC'?'University-wide candidates':'Candidates from '+user.college}</small></div><button class="btn election-open" onclick="openCouncil('${council}')" ${db.election.status!=='OPEN VOTING'?'disabled':''}>${done.includes(council)?'Edit ballot':'Open ballot'} →</button><div class="election-done">${done.includes(council)?'✓ Ballot selections saved':'Separate '+council+' ballot'}</div></div>`;
 setPage('Student Dashboard',`<div class="student-profile"><div><div class="profile-kicker">UEP E-Voting</div><h2>${user.name.toUpperCase()}</h2><b>${user.id}</b><p>${user.college} · ${user.year}${user.year==='1'?'st':user.year==='2'?'nd':user.year==='3'?'rd':'th'} year</p></div>${statusTag(db.election.status)}</div>
 <div class="election-card-grid">${card('USC','USC Election 2026','University Student Council')}${card('CSC','CSC Election 2026','College Student Council')}</div>
 <div class="card election-next"><h3>Your ballot progress</h3><p class="muted">Complete the USC and CSC ballots separately. Your selections will be combined for one final review and submission.</p><div class="progress-pills"><span class="${done.includes('USC')?'complete':''}">USC ${done.includes('USC')?'✓':'•'}</span><span class="${done.includes('CSC')?'complete':''}">CSC ${done.includes('CSC')?'✓':'•'}</span></div><button class="btn" onclick="toReview()" ${done.length<2?'disabled':''}>Review both ballots →</button></div>`);
}
function openCouncil(council){activeCouncil=council;screen='vote';render()}
function getPositions(council){return [...new Set(db.candidates.filter(c=>c.council===council&&(c.college==='All Colleges'||c.college===user.college)).map(c=>c.position))]}
function votePage(){
 refreshSchedule();
 if(db.election.status!=='OPEN VOTING'||!activeSchedule()){setPage('Voting unavailable',`<div class="card empty"><h2>Voting is ${db.election.status.toLowerCase()}</h2><p>Please wait for the Election Committee to open voting.</p><button class="btn ghost" onclick="go('dashboard')">Back to dashboard</button></div>`);return}
 const council=activeCouncil||'USC',title=council==='USC'?'University Student Council (USC)':'College Student Council (CSC)';
 let html=getPositions(council).map(pos=>{let list=db.candidates.filter(c=>c.council===council&&c.position===pos&&(c.college==='All Colleges'||c.college===user.college));return `<div class="card ballot-position" style="margin:12px 0"><div class="split"><b>${pos}</b><span class="step">Select one option</span></div><div class="ballot-options">${list.map(c=>`<div class="candidate" id="opt-${c.id}"><img class="photo" src="${candidatePhoto(c)}" alt="Demo portrait of ${c.name}" loading="lazy"><h4>${c.name}</h4><div class="meta">${c.course} · ${c.party}</div><p class="muted" style="font-size:11px">${c.platform}</p><label><input type="radio" name="${council}-${pos}" value="${c.id}" ${ballot[council+'|'+pos]===c.id?'checked':''} onchange="selectCandidate('${council}|${pos}','${c.id}')"> Select candidate</label></div>`).join('')}<div class="candidate"><div class="photo abstain-photo">—</div><h4>Abstain</h4><div class="meta">No candidate selected</div><label><input type="radio" name="${council}-${pos}" value="ABSTAIN" ${ballot[council+'|'+pos]==='ABSTAIN'?'checked':''} onchange="selectCandidate('${council}|${pos}','ABSTAIN')"> Abstain</label></div></div></div>`}).join('');
 setPage(title,`<div class="split"><div><p class="profile-kicker">SEPARATE BALLOT</p><h2>${council} Ballot</h2><p class="muted">${user.name} · ${user.college}</p></div><span class="step">1 COUNCIL AT A TIME</span></div><div class="notice">Choose one candidate or Abstain for every ${council} position. Your choices are saved before opening the other council ballot.</div>${html}<div class="actions"><button class="btn ghost" onclick="go('dashboard')">Back to dashboard</button><button class="btn" onclick="saveCouncil('${council}')">Save ${council} ballot →</button></div>`);
}
function selectCandidate(key,candidateId){ballot[key]=candidateId;}
function saveCouncil(council){
 const positions=getPositions(council);
 const missing=positions.filter(p=>!ballot[council+'|'+p]);
 if(!positions.length)return toast('No eligible '+council+' positions are configured for your college. Please contact COMELEC.');
 if(missing.length)return toast('Please select a candidate or Abstain for every '+council+' position.');
 if(!completedCouncils.includes(council))completedCouncils.push(council);
 if(council==='USC'){activeCouncil='CSC';toast('USC ballot saved. Continue to your CSC ballot.');screen='vote';render();return;}
 if(council==='CSC'){toast('CSC ballot saved. Review both ballots before submitting.');toReview();return;}
 go('dashboard');
}
function toReview(){let positions=['USC','CSC'].flatMap(c=>getPositions(c).map(p=>c+'|'+p));let missing=positions.filter(p=>!ballot[p]);if(missing.length||!(completedCouncils||[]).includes('USC')||!(completedCouncils||[]).includes('CSC'))return toast('Please complete and save both USC and CSC ballots first.');go('review')}
function reviewPage(){let rows=Object.entries(ballot);setPage('Review & Confirmation',`<div class="split"><div><h2>Review your selections</h2><p class="muted">Please check every selection before submitting.</p></div><span class="step">STEP 2 OF 2</span></div><div class="card"><div class="table-wrap"><table><thead><tr><th>Council</th><th>Position</th><th>Your selection</th></tr></thead><tbody>${rows.map(([k,v])=>{let [c,p]=k.split('|'),cand=db.candidates.find(x=>x.id===v);return `<tr><td>${c}</td><td>${p}</td><td>${v==='ABSTAIN'?'Abstain':cand?.name||'Unknown'}</td></tr>`}).join('')}</tbody></table></div><div class="notice warn">After submission, your ballot cannot be changed. Your individual choices will not appear in COMELEC voter records.</div><div class="actions"><button class="btn outline" onclick="go('dashboard')">← Edit ballots</button><button class="btn" onclick="submitBallot()">Confirm & submit ballot</button></div></div>`)}
async function submitBallot(){refreshSchedule();if(db.election.status!=='OPEN VOTING'||!activeSchedule())return toast('Voting is outside the official schedule.');const currentStudent=db.students.find(x=>x.id===user.id);if(!currentStudent||currentStudent.active===false||currentStudent.enrollmentStatus==='DROPPED'||currentStudent.enrollmentStatus==='INACTIVE')return toast('Your enrollment status does not allow voting.');for(const [key,cid] of Object.entries(ballot)){const cand=db.candidates.find(x=>x.id===cid);if(cid!=='ABSTAIN'&&(!cand||(cand.college!=='All Colleges'&&cand.college!==currentStudent.college)))return toast('You can only vote for candidates in your enrolled college branch.');}if(db.ballots.some(b=>b.voterHash===user.voterHash))return toast('Duplicate vote blocked.');let code='UEP-2026-'+Math.random().toString(36).substring(2,8).toUpperCase(),at=new Date().toLocaleString(),voterHash=await hashText(user.id+'|UEP-EVOTE-2026-DEMO');db.ballots.push({voterHash,college:user.college,course:user.course,year:user.year,transactionCode:code,submittedAt:at});db.demoVotes=db.demoVotes||[];Object.entries(ballot).forEach(([position,candidateId])=>{db.demoVotes.push({position,candidateId})});db.receipts.unshift({voterHash,name:user.name,code,submittedAt:at});db.participation=db.participation||{};db.participation[voterHash]={studentId:user.id,submittedAt:at,transactionCode:code};log('Submitted ballot · hashed voter reference '+voterHash.slice(0,12));save();screen='receipt';render()}
function receiptPage(){let r=db.receipts.find(x=>x.voterHash===user.voterHash);setPage('Vote successfully submitted',`<div class="receipt"><div style="font-size:40px;color:#15965c">✓</div><h2>Thank you for voting, ${user.name.split(' ')[0]}!</h2><p class="muted">Your ballot has been submitted successfully.</p><div class="receipt-code">${r?.code||'—'}</div><p><b>${user.name}</b> · ${user.id}</p><p class="muted">Submitted: ${r?.submittedAt||'—'}</p><div class="notice">Present this transaction code and your logged-in screen to the precinct Election Committee for manual attendance verification.</div><button class="btn" onclick="go('history')">View voting history</button></div>`)}
function historyPage(){let r=db.receipts.filter(x=>x.voterHash===user.voterHash);setPage('Voting History',`<h2>Your voting records</h2><p class="muted">Transaction receipts linked to your student account.</p>${r.length?r.map(x=>`<div class="card" style="margin:12px 0"><div class="split"><b>Ballot submitted</b>${statusTag('SUBMITTED')}</div><h2 style="color:var(--green)">${x.code}</h2><p class="muted">${x.submittedAt}</p></div>`).join(''):'<div class="card empty">No voting history yet.</div>'}`)}
function comelecPage(){let colleges=[...new Set(db.students.map(s=>s.college))];setPage('COMELEC Dashboard',`<div class="split"><div><h2>Election control center</h2><p class="muted">Manage election state and monitor voter participation.</p></div>${statusTag(db.election.status)}</div><div class="grid stats">${stat('REGISTERED VOTERS',db.students.length,'Synced student records')}${stat('BALLOTS CAST',db.ballots.length,'Successful submissions')}${stat('OVERALL TURNOUT',turnout()+'%','University-wide participation')}${stat('CANDIDATES',db.candidates.length,'USC and CSC candidates')}</div><div class="card"><h3>Election status controls</h3><p class="muted">Only authorized COMELEC users can change the election state.</p><div class="actions"><button class="btn" onclick="go('schedule')">Set voting schedule</button></div><div class="notice warn">Voting opens and closes automatically based on the saved date and time. Tallies stay locked until voting is closed.</div></div><div class="section-head"><h3>College participation</h3><button class="btn ghost small" onclick="go('voters')">View voter records</button></div><div class="card">${colleges.map(c=>{let total=db.students.filter(s=>s.college===c).length,v=db.ballots.filter(b=>b.college===c).length,p=total?Math.round(v/total*100):0;return `<div style="margin:14px 0"><div class="split"><b>${c}</b><span>${v}/${total} · ${p}%</span></div><div class="progress"><span style="width:${p}%"></span></div></div>`}).join('')}</div>`)}
function setElection(s){return toast('Election status is controlled by the saved voting schedule. Use Voting Schedule to set the dates and times.')}
function candidatesPage(){
 let locked=db.election.status==='OPEN VOTING';
 const cards=db.candidates.map(c=>`<div class="candidate">
   <img class="photo" src="${candidatePhoto(c)}" alt="Demo portrait of ${c.name}" loading="lazy">
   <h4>${c.name}</h4><div class="meta">${c.council} · ${c.position}</div>
   <p class="muted" style="font-size:11px;text-align:center">${c.course||''} · ${c.college||''}</p>
   <p style="font-size:12px"><b>${c.party||''}</b><br>${c.platform||''}</p>
   <button type="button" class="btn outline small" data-candidate-edit="${c.id}" ${locked?'disabled':''}>Edit profile</button>
 </div>`).join('');
 setPage('Candidate Management',`<div class="split"><div><h2>USC & CSC candidates</h2><p class="muted">Manage candidate profiles before voting begins.</p></div>
 <button type="button" class="btn" id="addCandidateButton" ${locked?'disabled':''}>＋ Add candidate</button></div>
 ${locked?'<div class="notice warn">Candidate management is locked while voting is ongoing.</div>':''}
 <div class="grid candidate-grid">${cards||'<div class="card muted">No candidates added yet. Select “Add candidate” to create one.</div>'}</div>`);
}
function candidateForm(id=''){
 const c=db.candidates.find(x=>x.id===id)||{};
 const colleges=['All Colleges',...UEP_COLLEGE_NAMES];
 setPage(id?'Edit candidate':'Add candidate',`<div class="card" style="max-width:650px">
 <h3>${id?'Update':'Create'} candidate profile</h3>
 <div class="field"><label>FULL NAME</label><input id="cname" value="${String(c.name||'').replace(/"/g,'&quot;')}" required></div>
 <div class="grid two-col"><div class="field"><label>COUNCIL</label><select id="ccouncil"><option ${c.council==='USC'?'selected':''}>USC</option><option ${c.council==='CSC'?'selected':''}>CSC</option></select></div>
 <div class="field"><label>POSITION</label><input id="cposition" value="${String(c.position||'').replace(/"/g,'&quot;')}" placeholder="e.g. President" required></div></div>
 <div class="grid two-col"><div class="field"><label>COURSE & YEAR</label><input id="ccourse" value="${String(c.course||'').replace(/"/g,'&quot;')}"></div>
 <div class="field"><label>COLLEGE</label><select id="ccollege">${colleges.map(x=>`<option ${c.college===x?'selected':''}>${x}</option>`).join('')}</select></div></div>
 <div class="field"><label>PARTY LIST</label><input id="cparty" value="${String(c.party||'').replace(/"/g,'&quot;')}"></div>
 <div class="field"><label>PLATFORM</label><textarea id="cplatform">${c.platform||''}</textarea></div>
 <div class="actions"><button type="button" class="btn" id="saveCandidateButton" data-candidate-id="${id}">Save candidate</button>
 <button type="button" class="btn ghost" id="cancelCandidateButton">Cancel</button></div></div>`);
}
function saveCandidate(id=''){
 try{
  const get=id=>document.getElementById(id);
  const name=get('cname')?.value.trim()||'';
  const position=get('cposition')?.value.trim()||'';
  if(!name||!position){toast('Please enter the candidate name and position.');return;}
  const existing=id?db.candidates.find(x=>x.id===id):null;
  if(id&&!existing){toast('Candidate record not found. Please refresh and try again.');return;}
  const obj={
   id:id||'CAND-'+Date.now().toString(36).toUpperCase(),
   name,
   council:get('ccouncil').value,
   position,
   course:get('ccourse').value.trim(),
   college:get('ccollege').value,
   party:get('cparty').value.trim(),
   platform:get('cplatform').value.trim(),
   photo:existing?.photo||''
  };
  if(!Array.isArray(db.candidates)) db.candidates=[];
  if(existing){const index=db.candidates.findIndex(x=>x.id===id);db.candidates[index]=obj;}
  else db.candidates.push(obj);
  try{localStorage.setItem(storeKey,JSON.stringify(db));}
  catch(storageError){
   if(existing) db.candidates[db.candidates.findIndex(x=>x.id===id)]=existing;
   else db.candidates=db.candidates.filter(x=>x.id!==obj.id);
   toast('Could not save: browser storage is full or unavailable.');return;
  }
  log((id?'Edited':'Added')+' candidate '+name);
  render();
  toast('Candidate saved successfully.');
 }catch(error){
  console.error('Candidate save failed:',error);
  toast('Unable to save candidate. Please check the required fields and try again.');
 }
}
document.addEventListener('click',function(event){
 const add=event.target.closest('#addCandidateButton');
 if(add){event.preventDefault();candidateForm();return;}
 const edit=event.target.closest('[data-candidate-edit]');
 if(edit){event.preventDefault();candidateForm(edit.getAttribute('data-candidate-edit'));return;}
 const saveButton=event.target.closest('#saveCandidateButton');
 if(saveButton){event.preventDefault();saveCandidate(saveButton.getAttribute('data-candidate-id')||'');return;}
 const cancel=event.target.closest('#cancelCandidateButton');
 if(cancel){event.preventDefault();go('candidates');}
});

function votersPage(){let q='';setPage('Voter Records',`<div class="split"><div><h2>Voter participation records</h2><p class="muted">Participation details only; individual ballot choices are never displayed.</p></div></div><div class="toolbar"><input id="vsearch" placeholder="Search student name or ID..." oninput="filterVoters()"><select id="vcollege" onchange="filterVoters()"><option value="">All colleges</option>${UEP_COLLEGE_NAMES.map(c=>`<option>${c}</option>`).join('')}</select></div><div class="table-wrap" style="margin-top:14px"><table><thead><tr><th>Student</th><th>Student ID</th><th>College / Course</th><th>Year</th><th>Status</th><th>Transaction</th></tr></thead><tbody id="voterRows">${voterRows()}</tbody></table></div>`)}
function voterRows(){return db.students.map(s=>{let entry=Object.values(db.participation||{}).find(x=>x.studentId===s.id);return `<tr data-search="${(s.name+' '+s.id).toLowerCase()}" data-college="${s.college}"><td>${s.name}</td><td>•••••• (hashed)</td><td>${s.college} · ${s.course}</td><td>${s.year}</td><td>${entry?'<span class="tag">VOTED</span>':'<span class="tag gray">NOT YET VOTED</span>'}</td><td>${entry?entry.transactionCode:'—'}</td></tr>`}).join('')}
function filterVoters(){let q=$('#vsearch').value.toLowerCase(),c=$('#vcollege').value;document.querySelectorAll('#voterRows tr').forEach(r=>r.classList.toggle('hide',!(r.dataset.search.includes(q)&&(!c||r.dataset.college===c))))}
function adminPage(){let colleges=UEP_COLLEGE_NAMES;setPage('Administrator Dashboard',`<h2>System overview</h2><p class="muted">Masterlist synchronization, participation summary, and system governance.</p><div class="grid stats">${stat('SYNCED STUDENTS',db.students.length,'Local masterlist')}${stat('BALLOTS CAST',db.ballots.length,'Submitted ballots')}${stat('TURNOUT',turnout()+'%','Overall participation')}${stat('ACTIVITY EVENTS',db.logs.length,'Audit records')}</div><div class="grid two-col"><div class="card"><h3>College participation</h3>${colleges.map(c=>{let t=db.students.filter(s=>s.college===c).length,v=db.ballots.filter(b=>b.college===c).length,p=t?Math.round(v/t*100):0;return `<div style="margin:15px 0"><div class="split"><b>${c}</b><span>${v}/${t} · ${p}%</span></div><div class="progress"><span style="width:${p}%"></span></div></div>`}).join('')}</div><div class="card"><h3>Masterlist sync</h3><p class="muted">Import the approved student master list before voting begins.</p><p><b>${db.students.length}</b> student records currently available</p><button class="btn" onclick="go('masterlist')" ${db.election.status==='OPEN VOTING'?'disabled':''}>Manage masterlist</button><div class="notice">Sync is locked while voting is OPEN.</div></div></div><div class="section-head"><h3>Recent activity</h3><button class="btn ghost small" onclick="go('logs')">View all logs</button></div><div class="table-wrap"><table><thead><tr><th>Actor</th><th>Role</th><th>Action</th><th>Timestamp</th></tr></thead><tbody>${db.logs.slice(0,5).map(l=>`<tr><td>${l.actor}</td><td>${l.role}</td><td>${l.action}</td><td>${l.time}</td></tr>`).join('')||'<tr><td colspan="4">No activity yet.</td></tr>'}</tbody></table></div>`)}
function masterlistPage(){let locked=db.election.status==='OPEN VOTING';const catalogueHtml=Object.entries(UEP_CATALOG).map(([campus,groups])=>`<details style="margin:10px 0"><summary><b>${campus}</b></summary>${Object.entries(groups).map(([college,courses])=>`<div style="padding:8px 12px;border-bottom:1px solid var(--line,#e5e7eb)"><b>${college}</b><div class="muted" style="font-size:12px;margin-top:4px">${courses.length?courses.join(' · '):'No program list shown for this campus on the current UEP public degree-program page; confirm with Registrar.'}</div></div>`).join('')}</details>`).join('');setPage('Student Masterlist',`<div class="split"><div><h2>Synced student records</h2><p class="muted">Local demo masterlist representing an authorized UEP Student Portal export.</p></div><button class="btn" onclick="document.getElementById('csvFile').click()" ${locked?'disabled':''}>＋ Import CSV</button></div>${locked?'<div class="notice warn">Masterlist syncing is locked while voting is ongoing.</div>':'<div class="notice">CSV columns: studentId,birthday,name,college,course,year. Use the UEP campus/college/course catalogue below; existing student IDs are updated.</div>'}<input class="hide" type="file" id="csvFile" accept=".csv" onchange="importCSV(event)"><div class="card"><h3>Student records</h3><div class="table-wrap"><table><thead><tr><th>Student ID</th><th>Name</th><th>College</th><th>Course</th><th>Year</th><th>Enrollment status</th><th>Action</th></tr></thead><tbody>${db.students.map(s=>`<tr><td>${s.id}</td><td>${s.name}</td><td>${s.college}</td><td>${s.course}</td><td>${s.year}</td><td>${(s.active===false||s.enrollmentStatus==='DROPPED')?'<span class="tag red">DROPPED / INACTIVE</span>':'<span class="tag">ACTIVE / ELIGIBLE</span>'}</td><td><button class="btn outline small" onclick="toggleStudent('${s.id}')" ${locked?'disabled':''}>${s.active===false?'Activate':'Deactivate'}</button></td></tr>`).join('')}</tbody></table></div><p class="muted" style="font-size:11px">${db.students.length} records</p></div><div class="card" style="margin-top:16px"><h3>UEP campuses, colleges & courses</h3><p class="muted">Reference catalogue for student masterlist and candidate assignment. Select the correct campus and college when preparing your CSV records.</p>${catalogueHtml}<p class="muted" style="font-size:11px">Program availability may change. Confirm current offerings with the UEP Registrar.</p></div>`)}
function importCSV(e){if(db.election.status==='OPEN VOTING')return toast('Sync is locked during active voting.');let f=e.target.files[0];if(!f)return;let reader=new FileReader();reader.onload=()=>{let lines=reader.result.trim().split(/\r?\n/),added=0;lines.slice(1).forEach(line=>{let [id,birthday,name,college,course,year,enrollmentStatus]=line.split(',').map(x=>x.trim());if(id&&birthday&&name&&college&&course&&year){let old=db.students.findIndex(s=>s.id===id),obj={id,birthday,name,college,course,year,active:!['DROPPED','INACTIVE'].includes((enrollmentStatus||'ACTIVE').toUpperCase()),enrollmentStatus:(enrollmentStatus||'ACTIVE').toUpperCase()};if(old>=0)db.students[old]=obj;else{db.students.push(obj);added++}}});log('Imported student masterlist CSV');save();render();toast(`CSV imported. ${added} new student(s) added.`)};reader.readAsText(f)}
function logsPage(){setPage('Activity Logs',`<h2>System audit trail</h2><p class="muted">Search and filter significant user and system activities.</p><div class="toolbar"><input id="logSearch" placeholder="Search actor or action..." oninput="filterLogs()"><select id="logRole" onchange="filterLogs()"><option>All</option><option>Student</option><option>COMELEC</option><option>Admin</option><option>System</option></select></div><div class="table-wrap" style="margin-top:14px"><table><thead><tr><th>Actor</th><th>Role</th><th>Action performed</th><th>Timestamp</th></tr></thead><tbody id="logRows">${db.logs.map(l=>`<tr data-search="${(l.actor+' '+l.action).toLowerCase()}" data-role="${l.role}"><td>${l.actor}</td><td>${l.role}</td><td>${l.action}</td><td>${l.time}</td></tr>`).join('')||'<tr><td colspan="4">No activity recorded yet.</td></tr>'}</tbody></table></div>`)}
function filterLogs(){let q=$('#logSearch').value.toLowerCase(),role=$('#logRole').value;document.querySelectorAll('#logRows tr').forEach(r=>r.classList.toggle('hide',!(r.dataset.search?.includes(q)&& (role==='All'||r.dataset.role===role))))}


function usersPage(){
 if(user?.role!=='Admin'){setPage('Access restricted','<div class="card"><h2>Administrator access required</h2><p>Only an Admin account can create or view staff accounts.</p></div>');return;}
 const rows=(db.staffAccounts||[]).map(a=>`<tr><td>${escapeHtml(a.name)}</td><td>${escapeHtml(a.username)}</td><td>${escapeHtml(a.role)}</td></tr>`).join('');
 setPage('Create Account',`<div class="card" style="max-width:760px"><h2>Create staff account</h2><p class="muted">Create an Admin or COMELEC account. The account role is detected automatically when the new user logs in.</p><div class="field"><label>FULL NAME</label><input id="newStaffName" maxlength="100" placeholder="Staff full name" autocomplete="off"></div><div class="field"><label>USERNAME</label><input id="newStaffUser" maxlength="40" placeholder="Unique username" autocomplete="off"></div><div class="field"><label>PASSWORD</label><input id="newStaffPass" type="password" minlength="8" maxlength="72" placeholder="At least 8 characters" autocomplete="new-password"></div><div class="field"><label>ACCOUNT TYPE</label><select id="newStaffRole"><option value="COMELEC">COMELEC</option><option value="Admin">Admin</option></select></div><button class="btn" onclick="createStaff()">＋ Create account</button><div class="notice">After creating an account, log out and sign in using its username and password. COMELEC accounts open the COMELEC dashboard; Admin accounts open the Administrator dashboard.</div></div><div class="card" style="margin-top:18px"><h3>Existing staff accounts</h3><div class="table-wrap"><table><thead><tr><th>Name</th><th>Username</th><th>Role</th></tr></thead><tbody>${rows||'<tr><td colspan="3">No staff accounts found.</td></tr>'}</tbody></table></div></div>`);
}
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function createStaff(){
 if(user?.role!=='Admin')return toast('Only Admin can create staff accounts.');
 const name=$('#newStaffName')?.value.trim(),username=$('#newStaffUser')?.value.trim(),password=$('#newStaffPass')?.value,role=$('#newStaffRole')?.value;
 if(!name||!username||!password||password.length<8)return toast('Enter a name, username, and password of at least 8 characters.');
 if(!/^[A-Za-z0-9._-]{3,40}$/.test(username))return toast('Username must be 3–40 characters using letters, numbers, dot, underscore, or hyphen.');
 if(!['Admin','COMELEC'].includes(role))return toast('Choose Admin or COMELEC.');
 db.staffAccounts=db.staffAccounts||[];
 if(db.staffAccounts.some(a=>a.username.toLowerCase()===username.toLowerCase()))return toast('That username already exists.');
 db.staffAccounts.push({name,username,password,role,createdAt:new Date().toISOString()});
 log('Created '+role+' account '+username);save();render();toast(role+' account created. You can now log in with its credentials.');
}

function toggleStudent(id){if(db.election.status==='OPEN VOTING')return toast('Masterlist changes are locked during voting.');let s=db.students.find(x=>x.id===id);if(!s)return;s.active=s.active===false;log((s.active?'Activated':'Deactivated')+' student masterlist record '+id);save();render();toast('Student status updated.')}
function toLocalDateTime(value){if(!value)return '';let d=new Date(value);if(Number.isNaN(d.getTime()))return '';let offset=d.getTimezoneOffset()*60000;return new Date(d.getTime()-offset).toISOString().slice(0,16)}
function schedulePage(){let e=db.election;setPage('Voting Schedule',`<div class="card" style="max-width:760px"><h2>Election date and time settings</h2><p class="muted">Set opening and closing date/time. Voting is restricted to 7:00 AM–5:00 PM.</p><div class="grid two-col"><div class="field"><label>VOTING START</label><input id="startAt" type="datetime-local" value="${toLocalDateTime(e.startAt)}"></div><div class="field"><label>VOTING END</label><input id="endAt" type="datetime-local" value="${toLocalDateTime(e.endAt)}"></div></div><div class="notice warn">Before the start time, voting is unavailable. After the end time, voting is permanently closed for this election. A new schedule must be configured for a new election.</div><div class="actions"><button class="btn" onclick="saveSchedule()">Save voting schedule</button><button class="btn outline" onclick="clearSchedule()">Clear schedule</button></div><p><b>Current status:</b> ${statusTag(e.status)}</p><p><b>Start:</b> ${e.startAt?new Date(e.startAt).toLocaleString():'Not scheduled'}</p><p><b>End:</b> ${e.endAt?new Date(e.endAt).toLocaleString():'Not scheduled'}</p></div>`)}
function saveSchedule(){let a=$('#startAt').value,b=$('#endAt').value;if(!a||!b||Date.parse(b)<=Date.parse(a))return toast('Set a valid start and end time. End must be after start.');const ah=Number(a.slice(11,13)),am=Number(a.slice(14,16)),bh=Number(b.slice(11,13)),bm=Number(b.slice(14,16));if(ah<7||ah>17||(ah===17&&am>0)||bh<7||bh>17||(bh===17&&bm>0))return toast('Voting hours must be within 7:00 AM to 5:00 PM.');db.election.startAt=new Date(a).toISOString();db.election.endAt=new Date(b).toISOString();db.election.scheduleSet=true;refreshSchedule();log('Configured election voting schedule');save();render();toast('Voting schedule saved.')}
function clearSchedule(){db.election.startAt='';db.election.endAt='';db.election.scheduleSet=false;db.election.status='PAUSED';log('Cleared election voting schedule');save();render();toast('Schedule cleared. Voting is paused.')}
function talliesPage(){if(user?.role!=='COMELEC')return setPage('Access restricted','<div class="card"><h2>Election tallies are restricted</h2><p>Only authorized COMELEC accounts can view election tallies. Administrators can monitor system activity and voter participation but cannot access tallies.</p></div>');if(db.election.status!=='CLOSED')return setPage('Election tallies locked',`<div class="card"><h2>Official tallies are locked</h2><p class="muted">Results remain unavailable while voting is scheduled, ongoing, or paused. Tallies are released only after the election is closed.</p>${statusTag(db.election.status)}</div>`);let counts={};db.candidates.forEach(c=>counts[c.id]=0);let abstainCount=0;(db.demoVotes||[]).forEach(v=>{if(v.candidateId==='ABSTAIN')abstainCount++;else if(counts[v.candidateId]!==undefined)counts[v.candidateId]++});setPage('Election Tallies',`<div class="card"><h2>Official election tallies</h2><p class="muted">Released after voting closes. This demonstration uses sample count data only.</p><div class="notice warn">Demo prototype: vote selections are not stored with voter identity. Result counts shown here are illustrative until a secure ballot tally service is implemented.</div>${db.candidates.map(c=>`<div class="split" style="margin:12px 0"><span>${c.name} · ${c.position}</span><b>${counts[c.id]||0}</b></div>`).join('')}<div class="split"><b>Total abstentions</b><b>${abstainCount}</b></div></div>`)}
render();


// Reliable splash navigation: delegated handler survives page re-renders.
document.addEventListener('click', function(event){
  const startButton = event.target.closest('#splashStartButton');
  if(startButton){
    event.preventDefault();
    showLogin();
  }
});
