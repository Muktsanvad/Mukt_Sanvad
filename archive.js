
import * as pdfjsLib from "./pdf.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc = "./pdf.worker.mjs";

// ======================================
// SUPABASE STORAGE SETTINGS
// ======================================

const SUPABASE_PDF_BASE =
  "https://iqfupfcbcfybkazuxdlv.supabase.co/storage/v1/object/public/newspaper-archive";

const ISSUES = {
  // NOVEMBER 2026
  "2026-11-07": `${SUPABASE_PDF_BASE}/2026/November/07.pdf`,
  "2026-11-14": `${SUPABASE_PDF_BASE}/2026/November/14.pdf`,
  "2026-11-21": `${SUPABASE_PDF_BASE}/2026/November/21.pdf`,
  "2026-11-28": `${SUPABASE_PDF_BASE}/2026/November/28.pdf`,

  // DECEMBER 2026
  "2026-12-05": `${SUPABASE_PDF_BASE}/2026/December/05.pdf`,
  "2026-12-12": `${SUPABASE_PDF_BASE}/2026/December/12.pdf`
};

const UPCOMING = [
  "2026-12-19",
  "2026-12-26"
];

const MONTHS = [
  "जनवरी","फरवरी","मार्च","अप्रैल",
  "मई","जून","जुलाई","अगस्त",
  "सितंबर","अक्टूबर","नवंबर","दिसंबर"
];

const WEEKDAYS = [
  "रवि","सोम","मंगल","बुध","गुरु","शुक्र","शनि"
];

// ======================================
// READER VARIABLES
// ======================================

let year = 2026;
let month = 11;
let selected = "2026-12-05";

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

// ======================================
// DATE HELPERS
// ======================================

function dateKey(y, m, d) {
  return `${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
}

function dateLabel(key) {
  const [y,m,d] = key.split("-").map(Number);
  return `${d} ${MONTHS[m-1]} ${y}`;
}

// ======================================
// CALENDAR
// ======================================

function renderCalendar() {

  $("yearSelect").value = String(year);
  $("monthSelect").value = String(month+1);

  $("monthTitle").textContent =
    `${MONTHS[month]} ${year}`;

  const cal = $("calendar");
  cal.innerHTML = "";

  WEEKDAYS.forEach(day => {
    const el = document.createElement("div");
    el.className = "weekday";
    el.textContent = day;
    cal.append(el);
  });

  const first = new Date(year,month,1).getDay();
  const total = new Date(year,month+1,0).getDate();

  for(let i=0; i<first; i++) {
    const el = document.createElement("div");
    el.className = "day empty";
    cal.append(el);
  }

  for(let d=1; d<=total; d++) {

    const key = dateKey(year,month,d);

    const available = Object.hasOwn(ISSUES,key);
    const upcoming = UPCOMING.includes(key);

    const button = document.createElement("button");

    button.type = "button";

    button.className =
      "day" +
      (available ? " issue" : upcoming ? " upcoming" : "") +
      (selected===key ? " selected" : "");

    button.disabled = !available && !upcoming;

    button.innerHTML =
      `<span>${d}</span>` +
      (available
        ? "<small>PDF उपलब्ध</small>"
        : upcoming
        ? "<small>आगामी</small>"
        : "");

    if(available) {
      button.addEventListener("click", () => openReader(key));
    }

    else if(upcoming) {
      button.addEventListener("click", () => {
        selected = key;
        renderCalendar();
      });
    }

    cal.append(button);
  }
}

// ======================================
// OPEN READER
// ======================================

async function openReader(key) {

  selected = key;

  $("archiveHome").hidden = true;
  $("pdfReader").hidden = false;

  $("readerTitle").textContent =
    dateLabel(key) + " का अंक";

  $("readerHint").textContent =
    "PDF लोड हो रही है...";

  $("pdfStatus").hidden = false;
  $("pdfStatus").textContent =
    "अखबार लोड हो रहा है...";

  $("pdfError").hidden = true;

  $("pdfPages").replaceChildren();

  $("downloadBtn").href =
    ISSUES[key] + "?download=" + key.slice(-2) + ".pdf";

  $("downloadBtn").removeAttribute("download");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  await loadPDF(key);
}

// ======================================
// LOAD PDF FROM SUPABASE
// ======================================

async function loadPDF(key) {

  try {

    renderToken++;

    if(renderTask) {
      try { renderTask.cancel(); } catch(e) {}
      renderTask = null;
    }

    if(loadingTask) {
      try { await loadingTask.destroy(); } catch(e) {}
      loadingTask = null;
    }

    pdfDocument = null;

    currentPage = 1;
    totalPages = 0;
    zoomLevel = 1;

    $("pdfPages").replaceChildren();

    const url = ISSUES[key];

    loadingTask = pdfjsLib.getDocument({
      url: url,
      withCredentials: false,
      disableRange: true,
      disableStream: true
    });

    pdfDocument = await loadingTask.promise;

    totalPages = pdfDocument.numPages;

    $("pageTotal").textContent =
      "/ " + totalPages;

    $("pageNumber").max = totalPages;
    $("pageNumber").value = 1;

    $("readerHint").textContent =
      totalPages + " पेज उपलब्ध";

    await showPage(1);

  }

  catch(error) {

    console.error("PDF loading error:",error);

    showPdfError(
      "PDF लोड नहीं हो सकी। Supabase में PDF का नाम, Folder और Public Access जाँचें। विवरण: " +
      error.message
    );

  }
}

// ======================================
// PDF ERROR
// ======================================

function showPdfError(message) {

  $("pdfStatus").hidden = true;
  $("pdfError").hidden = false;

  $("pdfError").textContent = message;
}

// ======================================
// DISPLAY PDF PAGE
// ======================================

async function showPage(number) {

  if(!pdfDocument) return;

  const token = ++renderToken;

  if(renderTask) {
    try { renderTask.cancel(); } catch(e) {}
    renderTask = null;
  }

  currentPage = Math.max(
    1,
    Math.min(totalPages,number)
  );

  $("pageNumber").value = currentPage;

  $("pdfStatus").hidden = false;
  $("pdfStatus").textContent = "पेज तैयार हो रहा है...";

  $("pdfError").hidden = true;

  try {

    const page = await pdfDocument.getPage(currentPage);

    if(token !== renderToken) return;

    const viewer = $("pdfViewer");

    const availableWidth = Math.max(
      260,
      Math.min(viewer.clientWidth-24,1000)
    );

    const originalViewport =
      page.getViewport({scale:1});

    const fitScale =
      availableWidth / originalViewport.width;

    baseWidth =
      originalViewport.width * fitScale;

    baseHeight =
      originalViewport.height * fitScale;

    const renderScale = Math.min(
      2,
      window.devicePixelRatio || 1
    );

    const viewport = page.getViewport({
      scale: fitScale * renderScale
    });

    const canvas = document.createElement("canvas");

    const context = canvas.getContext("2d",{
      alpha:false
    });

    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);

    canvas.style.width = baseWidth + "px";
    canvas.style.height = baseHeight + "px";

    const pageWrap = document.createElement("div");

    pageWrap.className = "pdf-page-wrap";

    pageWrap.style.width = baseWidth + "px";
    pageWrap.style.height = baseHeight + "px";

    pageWrap.append(canvas);

    $("pdfPages").replaceChildren(pageWrap);

    renderTask = page.render({
      canvasContext: context,
      viewport: viewport
    });

    await renderTask.promise;

    if(token !== renderToken) return;

    renderTask = null;

    updateZoom();

    $("pdfStatus").hidden = true;

    $("pdfViewer").scrollTop = 0;
    $("pdfViewer").scrollLeft = 0;

    $("prevPage").disabled =
      currentPage === 1;

    $("nextPage").disabled =
      currentPage === totalPages;

  }

  catch(error) {

    if(error.name === "RenderingCancelledException") return;

    console.error("Page render error:",error);

    showPdfError(
      "पेज Render नहीं हो सका: " + error.message
    );

  }
}

// ======================================
// ZOOM
// ======================================

function updateZoom() {

  const wrap = $("pdfPages").firstElementChild;

  if(!wrap) return;

  wrap.style.width =
    (baseWidth * zoomLevel) + "px";

  wrap.style.height =
    (baseHeight * zoomLevel) + "px";

  const canvas = wrap.querySelector("canvas");

  if(!canvas) return;

  canvas.style.width =
    (baseWidth * zoomLevel) + "px";

  canvas.style.height =
    (baseHeight * zoomLevel) + "px";

  $("zoomLabel").textContent =
    Math.round(zoomLevel*100) + "%";
}

function changeZoom(amount) {

  zoomLevel = Math.max(
    1,
    Math.min(8,zoomLevel+amount)
  );

  updateZoom();
}

// ======================================
// BACK TO CALENDAR
// ======================================

async function backToCalendar() {

  renderToken++;

  if(renderTask) {
    try { renderTask.cancel(); } catch(e) {}
    renderTask = null;
  }

  if(loadingTask) {
    try { await loadingTask.destroy(); } catch(e) {}
    loadingTask = null;
  }

  pdfDocument = null;

  $("pdfPages").replaceChildren();

  $("pdfReader").hidden = true;
  $("archiveHome").hidden = false;

  renderCalendar();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// ======================================
// BUTTON EVENTS
// ======================================

$("backBtn").addEventListener(
  "click",
  backToCalendar
);

$("yearSelect").addEventListener("change",event => {

  year = Number(event.target.value);

  renderCalendar();

});

$("monthSelect").addEventListener("change",event => {

  month = Number(event.target.value)-1;

  renderCalendar();

});

$("prevMonth").addEventListener("click",() => {

  month--;

  if(month<0) {
    month=11;
    year--;
  }

  renderCalendar();

});

$("nextMonth").addEventListener("click",() => {

  month++;

  if(month>11) {
    month=0;
    year++;
  }

  renderCalendar();

});

// PAGE NAVIGATION

$("prevPage").addEventListener("click",() => {
  showPage(currentPage-1);
});

$("nextPage").addEventListener("click",() => {
  showPage(currentPage+1);
});

$("pageNumber").addEventListener("change",() => {

  showPage(Number($("pageNumber").value));

});

// ZOOM BUTTONS

$("zoomIn").addEventListener("click",() => {
  changeZoom(0.25);
});

$("zoomOut").addEventListener("click",() => {
  changeZoom(-0.25);
});

$("zoomReset").addEventListener("click",() => {

  zoomLevel = 1;

  updateZoom();

});

// DESKTOP MOUSE WHEEL ZOOM

$("pdfViewer").addEventListener("wheel",event => {

  if(!pdfDocument || event.ctrlKey) return;

  event.preventDefault();

  changeZoom(
    event.deltaY < 0 ? 0.15 : -0.15
  );

},{passive:false});

// ======================================
// MOBILE PINCH ZOOM
// ======================================

const pointers = new Map();

$("pdfViewer").addEventListener("pointerdown",event => {

  if(event.pointerType !== "touch") return;

  pointers.set(event.pointerId,{
    x:event.clientX,
    y:event.clientY
  });

  if(pointers.size === 2) {

    const points = [...pointers.values()];

    pinchDistance = Math.hypot(
      points[0].x-points[1].x,
      points[0].y-points[1].y
    );

    pinchStartZoom = zoomLevel;

  }

});

$("pdfViewer").addEventListener("pointermove",event => {

  if(!pointers.has(event.pointerId)) return;

  pointers.set(event.pointerId,{
    x:event.clientX,
    y:event.clientY
  });

  if(pointers.size === 2 && pinchDistance > 0) {

    const points = [...pointers.values()];

    const distance = Math.hypot(
      points[0].x-points[1].x,
      points[0].y-points[1].y
    );

    zoomLevel = Math.max(
      1,
      Math.min(
        8,
        pinchStartZoom * distance / pinchDistance
      )
    );

    updateZoom();

    event.preventDefault();

  }

},{passive:false});

function releasePointer(event) {

  pointers.delete(event.pointerId);

  if(pointers.size < 2) {
    pinchDistance = 0;
  }

}

$("pdfViewer").addEventListener(
  "pointerup",
  releasePointer
);

$("pdfViewer").addEventListener(
  "pointercancel",
  releasePointer
);

// ======================================
// INITIALIZE
// ======================================

renderCalendar();

console.log("Mukt Sanvad Archive Reader Ready");
