const ISSUES = {
  '2026-11-07': 'https://www.dropbox.com/scl/fi/yapsti1gmiz0s2idssr4n/07.pdf?rlkey=339ya5tbhtsglyt4uf53sp15e&dl=0',
  '2026-11-14': 'https://www.dropbox.com/scl/fi/gqcmpc3dxq0modh98m8x9/14.pdf?rlkey=pdh26x2bzc6sijxwo2cdcnxiu&dl=0',
  '2026-11-21': 'https://www.dropbox.com/scl/fi/f7u66104i17lzst0ha6xu/21.pdf?rlkey=fn5im4ctia1ue1oq3w8px6zhx&dl=0',
  '2026-11-28': 'https://www.dropbox.com/scl/fi/j18w3nk30dxa9fkjq5gjn/28.pdf?rlkey=1fzum0gvbodhuuhrxfdtrx1wu&dl=0',
  '2026-12-05': 'https://www.dropbox.com/scl/fi/ees44899ueltcc7y461n2/05.pdf?rlkey=1m9zffukcxrs8wfnpq7bmwkox&dl=0',
  '2026-12-12': 'https://www.dropbox.com/scl/fi/ik0k3lq9vlor3328r7d87/12.pdf?rlkey=adm4pchf6k5562a7qe4sknu3j&dl=0'
};
const UPCOMING = ['2026-12-19','2026-12-26'];
const MONTHS = ['जनवरी','फरवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];
const WEEKDAYS = ['रवि','सोम','मंगल','बुध','गुरु','शुक्र','शनि'];
let year = 2026, month = 11, selected = '2026-12-05';
const $ = id => document.getElementById(id);
function key(y,m,d){return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;}
function hindiDate(k){const [y,m,d]=k.split('-').map(Number);return `${d} ${MONTHS[m-1]} ${y}`;}
function render(){
  $('yearSelect').value=String(year);$('monthSelect').value=String(month+1);
  $('monthTitle').textContent=`${MONTHS[month]} ${year}`;
  const cal=$('calendar');cal.innerHTML='';
  WEEKDAYS.forEach(w=>{const el=document.createElement('div');el.className='weekday';el.textContent=w;cal.append(el);});
  const first=new Date(year,month,1).getDay(), count=new Date(year,month+1,0).getDate();
  for(let i=0;i<first;i++){const e=document.createElement('div');e.className='day empty';cal.append(e);}
  for(let d=1;d<=count;d++){
    const k=key(year,month,d), available=Object.hasOwn(ISSUES,k), upcoming=UPCOMING.includes(k);
    const b=document.createElement('button');b.type='button';b.className='day'+(available?' issue':upcoming?' upcoming':'')+(selected===k?' selected':'');
    b.disabled=!available&&!upcoming;b.innerHTML=`<span>${d}</span>${available?'<small>PDF उपलब्ध</small>':upcoming?'<small>आगामी</small>':''}`;
    if(available||upcoming)b.addEventListener('click',()=>{selected=k;render();});
    cal.append(b);
  }
  updateSelected();
}
function updateSelected(){
  $('selectedTitle').textContent=hindiDate(selected);
  const available=Object.hasOwn(ISSUES,selected), upcoming=UPCOMING.includes(selected);
  $('selectedStatus').textContent=available?'अंक उपलब्ध है। आप इसे पढ़ या डाउनलोड कर सकते हैं।':upcoming?'यह अंक अभी प्रकाशित नहीं हुआ है।':'इस तारीख का अंक उपलब्ध नहीं है।';
  $('readBtn').hidden=!available;$('downloadBtn').hidden=!available;$('upcomingNote').hidden=!upcoming;
  if(available){
    $('readBtn').href=ISSUES[selected];
    $('downloadBtn').href=ISSUES[selected].replace('dl=0','dl=1');
  }
}
$('yearSelect').addEventListener('change',e=>{year=Number(e.target.value);render();});
$('monthSelect').addEventListener('change',e=>{month=Number(e.target.value)-1;render();});
$('prevMonth').addEventListener('click',()=>{month--;if(month<0){month=11;year--;}render();});
$('nextMonth').addEventListener('click',()=>{month++;if(month>11){month=0;year++;}render();});
render();
