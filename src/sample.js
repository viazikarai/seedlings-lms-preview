import {today,shiftDay} from './domain.js';
export function sampleState() {
 const day=today();
 const students=['Amina Noor','Maryam Rose','Safiya James','Zainab Grace','Hana Williams','Yasmin Ali','Iman Claire','Layla Thomas','Sara June','Nadia Hope','Sumayya Green','Ruqayya Jane'].map((name,i)=>({id:`MS-${String(i+1).padStart(3,'0')}`,name,registered:shiftDay(day,-28+i),status:i===10?'Paused':'Learning',city:['Nairobi','Mombasa','Dar es Salaam','Online'][i%4],email:`learner${i+1}@example.test`,phone:''}));
 const teachers=[
 {id:'T-01',name:'Ustadha Noura',tracks:['prayer','seerah'],active:true,available:true,capacity:6,availability:'Mon–Thu, 17:00–20:00',email:'noura@example.test'},
 {id:'T-02',name:'Ustadha Hiba',tracks:['recitation'],active:true,available:true,capacity:6,availability:'Tue & Fri, 09:00–12:00',email:'hiba@example.test'},
 {id:'T-03',name:'Ustadha Salma',tracks:['seerah'],active:true,available:false,capacity:4,availability:'Wed & Sat, 17:00–19:00',email:'salma@example.test'},
 {id:'T-04',name:'Ustadha Zahra',tracks:['prayer','recitation'],active:true,available:true,capacity:5,availability:'Mon & Wed, 10:00–13:00',email:'zahra@example.test'},
 {id:'T-05',name:'Ustadha Amal',tracks:['prayer'],active:false,available:false,capacity:4,availability:'On leave',email:'amal@example.test'},
 {id:'T-06',name:'Ustadha Rania',tracks:['seerah','recitation'],active:false,available:false,capacity:5,availability:'Availability to confirm',email:'rania@example.test'},
 ];
 const assignments=[];
 for(let i=0;i<8;i++) for(const [j,trackId] of ['prayer','recitation','seerah'].entries()) if(i<6 || j===0) assignments.push({studentId:students[i].id,trackId,teacherId: i<4?['T-01','T-02','T-03'][j]:['T-04','T-04','T-01'][j]});
 const sessions=[];
 const topics={prayer:['The purpose of purification','Practising wudu','The daily prayer'],recitation:['Listening and pronunciation','Guided recitation','Applying recitation feedback'],seerah:['The early life of the Prophet','Mercy and good character','Lessons for daily life']};
 for(let i=0;i<7;i++) for(const a of assignments.filter(a=>a.studentId===students[i].id)) {
  const count=i===0?3:i<4?2:1;
  for(let j=0;j<count;j++) { const date=shiftDay(day,-(i===5?12:count-j+1)); sessions.push({id:`sample-${i}-${a.trackId}-${j}`,...a,date,hours:i===0?[1,1,2][j]:1,attendance:'Attended',topic:topics[a.trackId][j],understanding:j===2?'Demonstrated independently':j===1?'Practising':'Introduced',nextStep:'Begin with a short recall of the last lesson, then practise together.',reviewDate:shiftDay(date,7),recordedAt:`${date}T14:00:00Z`}); }
 }
 const schedule=[
 {id:'plan-1',studentId:'MS-002',teacherId:'T-01',trackId:'prayer',date:day,time:'17:00',minutes:60},
 {id:'plan-2',studentId:'MS-004',teacherId:'T-02',trackId:'recitation',date:day,time:'18:00',minutes:45},
 {id:'plan-3',studentId:'MS-005',teacherId:'T-01',trackId:'seerah',date:shiftDay(day,1),time:'09:00',minutes:60},
 {id:'plan-4',studentId:'MS-003',teacherId:'T-03',trackId:'seerah',date:shiftDay(day,1),time:'17:30',minutes:60},
 ];
 return {version:1,students,teachers,assignments,sessions,schedule,audit:[]};
}
