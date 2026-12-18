const ISSUES = {
  '2026-11-07': 'https://www.dropbox.com/scl/fi/yapsti1gmiz0s2idssr4n/07.pdf?rlkey=339ya5tbhtsglyt4uf53sp15e&dl=0',
  '2026-11-14': 'https://www.dropbox.com/scl/fi/gqcmpc3dxq0modh98m8x9/14.pdf?rlkey=pdh26x2bzc6sijxwo2cdcnxiu&dl=0',
  '2026-11-21': 'https://www.dropbox.com/scl/fi/f7u66104i17lzst0ha6xu/21.pdf?rlkey=fn5im4ctia1ue1oq3w8px6zhx&dl=0',
  '2026-11-28': 'https://www.dropbox.com/scl/fi/j18w3nk30dxa9fkjq5gjn/28.pdf?rlkey=1fzum0gvbodhuuhrxfdtrx1wu&dl=0',
  '2026-12-05': 'https://www.dropbox.com/scl/fi/ees44899ueltcc7y461n2/05.pdf?rlkey=1m9zffukcxrs8wfnpq7bmwkox&dl=0',
  '2026-12-12': 'https://www.dropbox.com/scl/fi/ik0k3lq9vlor3328r7d87/12.pdf?rlkey=adm4pchf6k5562a7qe4sknu3j&dl=0'
};
const UPCOMING=['2026-12-19','2026-12-26'];
const MONTHS=['जनवरी','फरवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];
const WEEKDAYS=['रवि','सोम','मंगल','बुध','गुरु','शुक्र','शनि'];
let year=2026,month=11,selected='2026-12-05';
const $=id=>document.getElementById(id);
const dateKey=(y,m,d)=>`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const dateLabel=k=>{const [y,m,d]=k.split('-').map(Number);return `${d} ${MONTHS[m-1]} ${y}`;};
function renderCalendar(){
  $('yearSelect').value=String(year);$('monthSelect').value=String(month+1);$('monthTitle').textContent=`${MONTHS[month]} ${year}`;
  const cal=$('calendar');cal.innerHTML='';
  WEEKDAYS.forEach(day=>{const el=document.createElement('div');el.className='weekday';el.textContent=day;cal.append(el);});
  const first=new Date(year,month,1).getDay(),total=new Date(year,month+1,0).getDate();
  for(let i=0;i<first;i++){const e=document.createElement('div');e.className='day empty';cal.append(e);}
  for(let d=1;d<=total;d++){
    const k=dateKey(year,month,d),available=Object.prototype.hasOwnProperty.call(ISSUES,k),upcoming=UPCOMING.includes(k);
    const b=document.createElement('button');b.type='button';b.className='day'+(available?' issue':upcoming?' upcoming':'')+(selected===k?' selected':'');
    b.disabled=!available&&!upcoming;b.innerHTML=`<span>${d}</span>${available?'<small>PDF उपलब्ध</small>':upcoming?'<small>आगामी</small>':''}`;
    if(available)b.addEventListener('click',()=>openReader(k));
    else if(upcoming)b.addEventListener('click',()=>{selected=k;renderCalendar();});
    cal.append(b);
  }
}

function openReader(k) {
  selected = k;

  const original = ISSUES[k];
  const inline = original.replace('dl=0', 'raw=1');
  const download = original.replace('dl=0', 'dl=1');

  // Mobile: PDF सीधे उसी टैब में खोलें
  const isMobile =
    window.matchMedia('(max-width: 768px)').matches ||
    window.matchMedia('(pointer: coarse)').matches;

  if (isMobile) {
    window.location.href = inline;
    return;
  }

  // Desktop: वेबसाइट के अंदर PDF Reader
  $('readerTitle').textContent = dateLabel(k) + ' का अंक';
  $('pdfFrame').src = inline;
  $('downloadBtn').href = download;
  $('openOriginalBtn').href = original;

  $('archiveHome').hidden = true;
  $('pdfReader').hidden = false;

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function backToCalendar(){
  $('pdfFrame').src='about:blank';$('pdfReader').hidden=true;$('archiveHome').hidden=false;renderCalendar();window.scrollTo({top:0,behavior:'smooth'});
}
$('backBtn').addEventListener('click',backToCalendar);
$('yearSelect').addEventListener('change',e=>{year=Number(e.target.value);renderCalendar();});
$('monthSelect').addEventListener('change',e=>{month=Number(e.target.value)-1;renderCalendar();});
$('prevMonth').addEventListener('click',()=>{month--;if(month<0){month=11;year--;}renderCalendar();});
$('nextMonth').addEventListener('click',()=>{month++;if(month>11){month=0;year++;}renderCalendar();});
renderCalendar();
