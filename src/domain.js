export const COORDINATORS = [
  {trackId:'prayer',name:'Sister Ameerah',title:'Prayer and Purification Coordinator',teacherId:null},
  {trackId:'recitation',name:'Sister Samar',title:'Recitation Coordinator',teacherId:null},
  {trackId:'seerah',name:'Sister Manar',title:'Seerah Coordinator',teacherId:null},
];
export const coordinatorsFor = state => COORDINATORS.map(c=>({...c,...state.coordinators?.find(x=>x.trackId===c.trackId)}));
export const TRAINING_STATUSES = ['Trained','Recommended','In training','Not recorded'];
export const TRACKS = [
  { id: 'prayer', name: 'Purification & Prayer', short: 'Purification & Prayer', hours: 4, description: 'Build confidence in purification and daily worship.', objectives: ['Explain the purpose of purification', 'Demonstrate the steps of wudu', 'Practise the daily prayer'] },
  { id: 'recitation', name: 'Recitation', short: 'Recitation', hours: 4, description: 'Listen, practise and receive individual recitation feedback.', objectives: ['Practise clear pronunciation', 'Recite with teacher guidance', 'Apply feedback independently'] },
  { id: 'seerah', name: 'Seerah', short: 'Seerah', hours: 4, description: 'Learn about the life of Prophet Muhammad (peace be upon him).', objectives: ['Recall key events', 'Explain a lesson from his life', 'Connect the lesson to daily practice'] },
];
export const TIME_ZONE = 'Asia/Riyadh';
export function staffZoomLink(value) {
  if(value===undefined||value===null||value==='')return '';
  if(typeof value!=='string'||value.length>2048||/[\x00-\x1f\x7f]/.test(value))throw new Error('Use a full https:// Zoom invitation link.');
  const link=value.trim();if(!link)return '';
  let url;try{url=new URL(link);}catch{throw new Error('Use a full https:// Zoom invitation link.');}
  if(url.protocol!=='https:'||!url.hostname||url.username||url.password)throw new Error('Use a full https:// Zoom invitation link.');
  return url.href;
}
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const shiftDay = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86400000).toISOString().slice(0,10);
export const daysBetween = (a, b) => Math.floor((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
export const validDate = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(`${x}T12:00:00Z`)) && new Date(`${x}T12:00:00Z`).toISOString().slice(0,10) === x;
export const trackName = id => TRACKS.find(t => t.id === id)?.name || id;
export function progress(state, studentId) {
  const byTrack = Object.fromEntries(TRACKS.map(t => [t.id, Math.min(t.hours, state.sessions.filter(s => s.studentId === studentId && s.trackId === t.id && s.attendance === 'Attended').reduce((n,s) => n + s.hours, 0))]));
  const hours = Object.values(byTrack).reduce((a,b) => a+b,0);
  return { byTrack, hours, percent: Math.round(hours / 12 * 100), status: hours >= 12 ? 'Hours complete' : hours > 0 ? 'In progress' : 'Not started' };
}
export function lastSession(state, type, id) {
  return state.sessions.filter(s=>s[type] === id && s.attendance === 'Attended').map(s=>s.date).sort().at(-1) || null;
}
export function studentNeeds(state, student, day = today()) {
  const last = lastSession(state, 'studentId', student.id);
  if (student.status !== 'Learning' || progress(state,student.id).hours >= 12) return [];
  const needs = [];
  if (TRACKS.some(t=>!state.assignments.some(a=>a.studentId===student.id && a.trackId===t.id))) needs.push('Teacher needed');
  if (!last) needs.push('First lesson to arrange');
  else if (daysBetween(last, day)>7) needs.push('Check-in due');
  if (state.sessions.some(s=>s.studentId===student.id && s.reviewDate && s.reviewDate<=day && s.attendance==='Attended' && !state.sessions.some(n=>n.studentId===s.studentId && n.trackId===s.trackId && n.date>s.date))) needs.push('Practice review due');
  return needs;
}
export function nextId(records, prefix, digits=3) {
  return `${prefix}${String(Math.max(0,...records.map(x=>Number(x.id.startsWith(prefix)?x.id.slice(prefix.length):0)).filter(Number.isFinite))+1).padStart(digits,'0')}`;
}
function assert(ok,msg) { if (!ok) throw new Error(msg); }
function text(v,label,max=200) { assert(typeof v==='string' && v.trim().length>0 && v.length<=max,`${label} is required (up to ${max} characters).`); return v.trim(); }
export function applyAction(state, actor, action, day=today()) {
  assert(actor && ['admin','teacher'].includes(actor.role),'Sign in required.');
  const d = structuredClone(state), p = action.payload || {};
  const admin = () => assert(actor.role==='admin','Administrator access required.');
  const teacher = d.teachers.find(t=>t.id===actor.teacherId);
  if (actor.role==='teacher') assert(teacher?.active,'Your teaching account is inactive. Contact the administrator.');
  switch(action.type) {
    case 'askQuestion': {
      assert(TRACKS.some(t=>t.id===p.trackId),'Choose a valid learning track.');
      const question=text(p.question,'Question',1000),coordinator=coordinatorsFor(d).find(c=>c.trackId===p.trackId);
      d.questions??=[];
      d.questions.push({id:crypto.randomUUID(),trackId:p.trackId,question,askedBy:actor.name,askedById:actor.teacherId||'admin',askedAt:new Date().toISOString(),status:'Pending',answer:'',answeredBy:'',answeredAt:null,coordinator:coordinator.name});
      break;
    }
    case 'answerQuestion': {
      const question=d.questions?.find(q=>q.id===p.id);assert(question,'Question not found.');
      const coordinator=coordinatorsFor(d).find(c=>c.trackId===question.trackId);
      assert(actor.role==='admin'||coordinator.teacherId===actor.teacherId,'Only the designated coordinator or administrator can answer this question.');
      question.answer=text(p.answer,'Answer',2000);question.status='Answered';question.answeredBy=coordinator.name;question.answeredByActor=actor.name;question.answeredAt=new Date().toISOString();break;
    }
    case 'setCoordinatorAccount': {
      admin();assert(TRACKS.some(t=>t.id===p.trackId),'Choose a valid learning track.');
      assert(!p.teacherId||d.teachers.some(t=>t.id===p.teacherId&&t.active&&t.tracks.includes(p.trackId)),'Choose an active teacher for this track.');
      d.coordinators=coordinatorsFor(d).map(c=>c.trackId===p.trackId?{...c,teacherId:p.teacherId||null}:c);break;
    }
    case 'addStudent': {
      admin(); const name=text(p.name,'Student name',100);
      assert(validDate(p.registered) && p.registered<=day,'Choose a valid registration date, today or earlier.');
      const student={id:nextId(d.students,'MS-'),name,registered:p.registered,status:'Learning',city:String(p.city||'').trim().slice(0,80),email:String(p.email||'').trim().slice(0,160),phone:String(p.phone||'').trim().slice(0,50)};
      d.students.push(student); break;
    }
    case 'updateStudent': { admin(); const s=d.students.find(s=>s.id===p.id); assert(s,'Student not found.'); assert(['Learning','Paused','Archived'].includes(p.status),'Invalid student status.'); s.status=p.status; break; }
    case 'addTeacher': {
      admin(); const name=text(p.name,'Teacher name',100); assert(Array.isArray(p.tracks)&&p.tracks.length>0&&p.tracks.every(x=>TRACKS.some(t=>t.id===x)),'Select at least one teaching track.');
      const capacity=Number(p.capacity); assert(Number.isInteger(capacity)&&capacity>=1&&capacity<=100,'Capacity must be between 1 and 100 students.');
      const trainingStatus=p.trainingStatus||'Not recorded'; assert(TRAINING_STATUSES.includes(trainingStatus),'Choose a valid training status.');
      d.teachers.push({trainingStatus,id:nextId(d.teachers,'T-',2),name,tracks:[...new Set(p.tracks)],active:true,available:true,capacity,availability:String(p.availability||'To be confirmed').slice(0,200),email:String(p.email||'').trim().slice(0,160)}); break;
    }
    case 'updateTeacher': {
      assert(actor.role==='admin'||p.id===actor.teacherId,'You can only update your own availability.');
      const t=d.teachers.find(t=>t.id===p.id); assert(t,'Teacher not found.');
      if ('trainingStatus' in p) { admin(); assert(TRAINING_STATUSES.includes(p.trainingStatus),'Choose a valid training status.'); t.trainingStatus=p.trainingStatus; }
      if ('active' in p) { admin(); assert(typeof p.active==='boolean','Invalid active status.'); t.active=p.active; }
      if ('available' in p) { assert(typeof p.available==='boolean','Invalid availability.'); t.available=p.available; }
      if ('availability' in p) t.availability=String(p.availability).slice(0,200);
      break;
    }
    case 'assign': {
      admin(); assert(d.students.some(s=>s.id===p.studentId && s.status==='Learning'),'Choose a learning student.');
      assert(TRACKS.some(t=>t.id===p.trackId),'Choose a learning track.');
      const old=d.assignments.find(a=>a.studentId===p.studentId&&a.trackId===p.trackId);
      if (!p.teacherId) { d.assignments=d.assignments.filter(a=>a!==old); break; }
      const t=d.teachers.find(t=>t.id===p.teacherId);
      assert(t?.active && t.tracks.includes(p.trackId),'Teacher must be active and teach this track.');
      if (old?.teacherId===t.id) break;
      const assigned=new Set(d.assignments.filter(a=>a.teacherId===t.id && d.students.some(s=>s.id===a.studentId && s.status==='Learning')).map(a=>a.studentId));
      assert(t.available,'Teacher is not accepting new students.');
      assert(assigned.has(p.studentId)||assigned.size<t.capacity,'Teacher has reached their student capacity.');
      d.assignments=d.assignments.filter(a=>a!==old); d.assignments.push({studentId:p.studentId,trackId:p.trackId,teacherId:t.id}); break;
    }
    case 'logSession': {
      const s=d.students.find(s=>s.id===p.studentId); assert(s?.status==='Learning','Choose a learning student.');
      const t=d.teachers.find(t=>t.id===p.teacherId); assert(t?.active,'Choose an active teacher.');
      assert(actor.role==='admin'||p.teacherId===actor.teacherId,'Teachers can record only their own sessions.');
      assert(d.assignments.some(a=>a.studentId===s.id&&a.teacherId===t.id&&a.trackId===p.trackId),'Assign this teacher to this student and track first.');
      assert(validDate(p.date)&&p.date<=day&&p.date>=s.registered,'Session date must be on or after registration and no later than today.');
      assert(['Attended','Absent','Cancelled'].includes(p.attendance),'Choose attendance.');
      const hours=Number(p.hours); assert(p.attendance!=='Attended'||(Number.isFinite(hours)&&hours>=0.25&&hours<=4&&hours*4===Math.trunc(hours*4)),'Hours must be 0.25–4 in quarter-hour steps.');
      assert(['Introduced','Practising','Demonstrated independently'].includes(p.understanding),'Choose an observation.');
      assert(!p.reviewDate||(validDate(p.reviewDate)&&p.reviewDate>p.date),'Practice review must be after the lesson.');
      const topic=text(p.topic,'Lesson topic',200), nextStep=text(p.nextStep,'Next step',500);
      d.sessions.push({id:globalThis.crypto.randomUUID(),studentId:s.id,teacherId:t.id,trackId:p.trackId,date:p.date,hours:p.attendance==='Attended'?hours:0,attendance:p.attendance,topic,understanding:p.understanding,nextStep,reviewDate:p.reviewDate||'',recordedAt:new Date().toISOString()}); break;
    }
    case 'schedule': {
      assert(actor.role==='admin'||p.teacherId===actor.teacherId,'You can schedule only your own lessons.');
      assert(d.assignments.some(a=>a.studentId===p.studentId&&a.teacherId===p.teacherId&&a.trackId===p.trackId),'Choose an assigned student, teacher and track.');
      assert(d.students.some(s=>s.id===p.studentId&&s.status==='Learning')&&d.teachers.some(t=>t.id===p.teacherId&&t.active),'Student and teacher must be active.');
      assert(validDate(p.date)&&p.date>=day&&/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time),'Choose a future lesson date and valid time.');
      const minutes=Number(p.minutes); assert([30,45,60,90,120].includes(minutes),'Choose a lesson duration.');
      const start=Date.parse(`${p.date}T${p.time}:00+03:00`), end=start+minutes*60000;
      assert(!d.schedule.some(x=>{const a=Date.parse(`${x.date}T${x.time}:00+03:00`); return (x.teacherId===p.teacherId||x.studentId===p.studentId)&&start<a+x.minutes*60000&&end>a;}),'This teacher or student already has a lesson at that time.');
      d.schedule.push({id:crypto.randomUUID(),studentId:p.studentId,teacherId:p.teacherId,trackId:p.trackId,date:p.date,time:p.time,minutes}); break;
    }
    case 'saveStaffLink': {
      admin();
      const label=text(p.label,'Link name',100),url=staffZoomLink(p.url);assert(url,'Zoom link is required.');
      assert(p.audience==='all'||p.audience==='admin'||d.teachers.some(t=>t.id===p.audience),'Choose a teacher or admin audience.');
      const note=String(p.note||'').trim();assert(note.length<=300,'Note must be 300 characters or fewer.');
      d.staffLinks??=[];
      if(p.id){const link=d.staffLinks.find(l=>l.id===p.id);assert(link,'Zoom link not found.');Object.assign(link,{label,url,audience:p.audience,note,updatedBy:actor.name,updatedAt:new Date().toISOString()});}
      else d.staffLinks.push({id:crypto.randomUUID(),label,url,audience:p.audience,note,updatedBy:actor.name,updatedAt:new Date().toISOString()});
      break;
    }
    default: throw new Error('Unsupported action.');
  }
  d.audit.unshift({id:crypto.randomUUID(),at:new Date().toISOString(),actor:actor.name,type:action.type,subject:p.studentId||p.id||p.name||p.trackId||''});
  d.version=(d.version||0)+1;
  return d;
}
export function projectState(state, actor) {
  if (actor.role==='admin') return structuredClone(state);
  const assignments=state.assignments.filter(a=>a.teacherId===actor.teacherId);
  const ids=new Set(assignments.map(a=>a.studentId));
  return {version:state.version,staffLinks:(state.staffLinks||[]).filter(l=>l.audience==='all'||l.audience===actor.teacherId),coordinators:coordinatorsFor(state),questions:(state.questions||[]).filter(q=>q.askedById===actor.teacherId||coordinatorsFor(state).some(c=>c.trackId===q.trackId&&c.teacherId===actor.teacherId)), summaries:Object.fromEntries(state.students.filter(s=>ids.has(s.id)).map(s=>[s.id,{progress:progress(state,s.id),needs:studentNeeds(state,s),lastSession:lastSession(state,'studentId',s.id)}])), students:state.students.filter(s=>ids.has(s.id)).map(({id,name,status,registered,city})=>({id,name,status,registered,city})), teachers:state.teachers.filter(t=>t.id===actor.teacherId), assignments, sessions:state.sessions.filter(s=>s.teacherId===actor.teacherId&&ids.has(s.studentId)),schedule:state.schedule.filter(s=>s.teacherId===actor.teacherId&&ids.has(s.studentId)),audit:[]};
}
export function csv(rows) { return rows.map(row=>row.map(v=>{let s=String(v??'');if (/^[\s]*[=+\-@\t\r\n]/.test(s)) s="'"+s;return `"${s.replaceAll('"','""')}"`;}).join(',')).join('\r\n'); }
