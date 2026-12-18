
import * as pdfjsLib from "./pdf.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc = "./pdf.worker.mjs";

const ISSUES = {
  '2026-11-07': 'https://www.dropbox.com/scl/fi/yapsti1gmiz0s2idssr4n/07.pdf?rlkey=339ya5tbhtsglyt4uf53sp15e&dl=0',
  '2026-11-14': 'https://www.dropbox.com/scl/fi/gqcmpc3dxq0modh98m8x9/14.pdf?rlkey=pdh26x2bzc6sijxwo2cdcnxiu&dl=0',
  '2026-11-21': 'https://www.dropbox.com/scl/fi/f7u66104i17lzst0ha6xu/21.pdf?rlkey=fn5im4ctia1ue1oq3w8px6zhx&dl=0',
  '2026-11-28': 'https://www.dropbox.com/scl/fi/j18w3nk30dxa9fkjq5gjn/28.pdf?rlkey=1fzum0gvbodhuuhrxfdtrx1wu&dl=0',
  '2026-12-05': 'https://www.dropbox.com/scl/fi/ees44899ueltcc7y461n2/05.pdf?rlkey=1m9zffukcxrs8wfnpq7bmwkox&dl=0',
  '2026-12-12': 'https://www.dropbox.com/scl/fi/ik0k3lq9vlor3328r7d87/12.pdf?rlkey=adm4pchf6k5562a7qe4sknu3j&dl=0'
};

const UPCOMING = ['2026-12-19', '2026-12-26'];

const MONTHS = [
  'जनवरी','फरवरी','मार्च','अप्रैल','मई','जून',
  'जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'
];

const WEEKDAYS = ['रवि','सोम','मंगल','बुध','गुरु','शुक्र','शनि'];

let year = 2026;
let month = 11;
let selected = '2026-12-05';

let pdfDocument = null;
let currentPage = 1;
let totalPages = 0;
let zoomLevel = 1;
let baseWidth = 0;
let baseHeight = 0;
let renderTask = null;
let loadingTask = null;
let renderToken = 0;
let pinchDistance = 0;
let pinchStartZoom = 1;

const $ = id => document.getElementById(id);

const dateKey = (y,m,d) =>
  `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;

const dateLabel = key => {
  const [y,m,d] = key.split('-').map(Number);
  return `${d} ${MONTHS[m-1]} ${y}`;
};

function renderCalendar() {
  $('yearSelect').value = String(year);
  $('monthSelect').value = String(month+1);
  $('monthTitle').textContent = `${MONTHS[month]} ${year}`;

  const cal = $('calendar');
  cal.innerHTML = '';

  WEEKDAYS.forEach(day => {
    const el = document.createElement('div');
    el.className = 'weekday';
    el.textContent = day;
    cal.append(el);
  });

  const first = new Date(year,month,1).getDay();
  const total = new Date(year,month+1,0).getDate();

  for(let i=0;i<first;i++) {
    const el = document.createElement('div');
    el.className = 'day empty';
    cal.append(el);
  }

  for(let d=1;d<=total;d++) {
    const key = dateKey(year,month,d);
    const available = Object.hasOwn(ISSUES,key);
    const upcoming = UPCOMING.includes(key);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'day' +
      (available ? ' issue' : upcoming ? ' upcoming' : '') +
      (selected===key ? ' selected' : '');

    button.disabled = !available && !upcoming;

    button.innerHTML =
      `<span>${d}</span>` +
      (available ? '<small>PDF उपलब्ध</small>' :
       upcoming ? '<small>आगामी</small>' : '');

    if(available) {
      button.addEventListener('click',()=>openReader(key));
    } else if(upcoming) {
      button.addEventListener('click',()=>{
        selected=key;
        renderCalendar();
      });
    }

    cal.append(button);
  }
}

function showPdfError(message) {
  $('pdfStatus').hidden = true;
  $('pdfError').hidden = false;
  $('pdfError').textContent = message;
}

async function openReader(key) {
  selected = key;

  const fileId = "1RKRY0gu3d6SSc0AfIHvwJ4JhU4R0IGoV";

  const inline =
    `https://drive.google.com/file/d/${fileId}/preview`;

  const download =
    `https://drive.google.com/uc?export=download&id=${fileId}`;

  const original =
    `https://drive.google.com/file/d/${fileId}/view`;

  $('archiveHome').hidden = true;
  $('pdfReader').hidden = false;

  $('readerTitle').textContent = dateLabel(key) + ' का अंक';
  $('readerHint').textContent = 'PDF लोड हो रही है...';

  $('pdfFrame').src = inline;
  $('downloadBtn').href = download;
  $('openOriginalBtn').href = original;

  window.scrollTo({top:0,behavior:'smooth'});
}

async function loadPDF(key) {
  try {
    if(loadingTask) {
      try { await loadingTask.destroy(); } catch(e) {}
    }

    pdfDocument = null;
    currentPage = 1;
    zoomLevel = 1;

    const url = ISSUES[key].replace('dl=0','raw=1');

    loadingTask = pdfjsLib.getDocument({
      url,
      disableRange: true,
      disableStream: true,
      withCredentials: false
    });

    pdfDocument = await loadingTask.promise;
    totalPages = pdfDocument.numPages;

    $('pageTotal').textContent = '/ ' + totalPages;
    $('pageNumber').max = totalPages;
    $('readerHint').textContent = totalPages + ' पेज उपलब्ध';

    await showPage(1);

  } catch(error) {
    console.error('PDF loading error:',error);

    showPdfError(
      'PDF लोड नहीं हो सकी। संभवतः Dropbox की CORS अनुमति उपलब्ध नहीं है। ' +
      'कृपया Dropbox में खोलें विकल्प से लिंक जाँचें। विवरण: ' +
      error.message
    );
  }
}

async function showPage(number) {
  if(!pdfDocument) return;

  const token = ++renderToken;
  if(renderTask) {
    try { renderTask.cancel(); } catch(e) {}
    renderTask = null;
  }

  currentPage = Math.max(1,Math.min(totalPages,number));

  $('pageNumber').value = currentPage;
  $('pdfStatus').hidden = false;
  $('pdfStatus').textContent = 'पेज तैयार हो रहा है...';
  $('pdfError').hidden = true;

  try {
    const page = await pdfDocument.getPage(currentPage);
    if(token !== renderToken) return;

    const availableWidth = Math.max(
      260,
      Math.min($('pdfViewer').clientWidth-24,1000)
    );

    const initialViewport = page.getViewport({scale:1});
    const fitScale = availableWidth / initialViewport.width;

    baseWidth = initialViewport.width * fitScale;
    baseHeight = initialViewport.height * fitScale;

    const renderScale = Math.min(2,window.devicePixelRatio || 1);
    const viewport = page.getViewport({
      scale: fitScale * renderScale
    });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d',{alpha:false});

    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);

    canvas.style.width = baseWidth + 'px';
    canvas.style.height = baseHeight + 'px';

    const pageWrap = document.createElement('div');
    pageWrap.className = 'pdf-page-wrap';
    pageWrap.style.width = baseWidth + 'px';
    pageWrap.style.height = baseHeight + 'px';

    pageWrap.append(canvas);
    $('pdfPages').replaceChildren(pageWrap);

    renderTask = page.render({
      canvasContext:context,
      viewport
    });

    await renderTask.promise;
    if(token !== renderToken) return;

    renderTask = null;

    updateZoom();
    $('pdfStatus').hidden = true;
    $('pdfViewer').scrollTop = 0;
    $('pdfViewer').scrollLeft = 0;

    $('prevPage').disabled = currentPage===1;
    $('nextPage').disabled = currentPage===totalPages;

  } catch(error) {
    if(error.name === 'RenderingCancelledException') return;
    console.error(error);
    showPdfError('पेज Render नहीं हो सका: '+error.message);
  }
}

function updateZoom() {
  const wrap = $('pdfPages').firstElementChild;
  if(!wrap) return;

  wrap.style.width = (baseWidth*zoomLevel) + 'px';
  wrap.style.height = (baseHeight*zoomLevel) + 'px';

  const canvas = wrap.querySelector('canvas');
  canvas.style.width = (baseWidth*zoomLevel) + 'px';
  canvas.style.height = (baseHeight*zoomLevel) + 'px';

  $('zoomLabel').textContent =
    Math.round(zoomLevel*100) + '%';
}

function changeZoom(amount) {
  zoomLevel = Math.max(1,Math.min(8,zoomLevel+amount));
  updateZoom();
}

function backToCalendar() {
  renderToken++;
  if(renderTask) {
    try { renderTask.cancel(); } catch(e) {}
  }

  if(loadingTask) {
    try { loadingTask.destroy(); } catch(e) {}
  }

  pdfDocument = null;
  loadingTask = null;

  $('pdfPages').replaceChildren();
  $('pdfReader').hidden = true;
  $('archiveHome').hidden = false;

  renderCalendar();
  window.scrollTo({top:0,behavior:'smooth'});
}

$('backBtn').addEventListener('click',backToCalendar);

$('yearSelect').addEventListener('change',event=>{
  year=Number(event.target.value);
  renderCalendar();
});

$('monthSelect').addEventListener('change',event=>{
  month=Number(event.target.value)-1;
  renderCalendar();
});

$('prevMonth').addEventListener('click',()=>{
  month--;
  if(month<0){month=11;year--;}
  renderCalendar();
});

$('nextMonth').addEventListener('click',()=>{
  month++;
  if(month>11){month=0;year++;}
  renderCalendar();
});

$('prevPage').addEventListener('click',()=>showPage(currentPage-1));
$('nextPage').addEventListener('click',()=>showPage(currentPage+1));

$('pageNumber').addEventListener('change',()=>{
  showPage(Number($('pageNumber').value));
});

$('zoomIn').addEventListener('click',()=>changeZoom(0.25));
$('zoomOut').addEventListener('click',()=>changeZoom(-0.25));

$('zoomReset').addEventListener('click',()=>{
  zoomLevel=1;
  updateZoom();
});

$('pdfViewer').addEventListener('wheel',event=>{
  if(!pdfDocument || event.ctrlKey) return;

  event.preventDefault();
  changeZoom(event.deltaY<0 ? 0.15 : -0.15);

},{passive:false});

const pointers = new Map();

$('pdfViewer').addEventListener('pointerdown',event=>{
  if(event.pointerType!=='touch') return;

  pointers.set(event.pointerId,{
    x:event.clientX,
    y:event.clientY
  });

  if(pointers.size===2) {
    const points=[...pointers.values()];
    pinchDistance=Math.hypot(
      points[0].x-points[1].x,
      points[0].y-points[1].y
    );
    pinchStartZoom=zoomLevel;
  }
});

$('pdfViewer').addEventListener('pointermove',event=>{
  if(!pointers.has(event.pointerId)) return;

  pointers.set(event.pointerId,{
    x:event.clientX,
    y:event.clientY
  });

  if(pointers.size===2 && pinchDistance>0) {
    const points=[...pointers.values()];
    const distance=Math.hypot(
      points[0].x-points[1].x,
      points[0].y-points[1].y
    );

    zoomLevel=Math.max(
      1,
      Math.min(8,pinchStartZoom*distance/pinchDistance)
    );

    updateZoom();
    event.preventDefault();
  }
},{passive:false});

function releasePointer(event) {
  pointers.delete(event.pointerId);
  if(pointers.size<2) pinchDistance=0;
}

$('pdfViewer').addEventListener('pointerup',releasePointer);
$('pdfViewer').addEventListener('pointercancel',releasePointer);

renderCalendar();
