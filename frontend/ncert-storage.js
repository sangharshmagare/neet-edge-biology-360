// Immutable public copies of the 19 Class 11 PDFs retained in Git history.
// These PDFs were removed from main; use the verified historical commit.
const PDF_SOURCE_COMMIT = "02a987d3fc25b733204bc511f6a54177ef3c0758";
const PDF_SOURCE_BASE = "https://raw.githubusercontent.com/sangharshmagare/neet-edge-biology-360/" + PDF_SOURCE_COMMIT + "/";
const AVAILABLE_PDFS = new Set([
  "1.The-Living-World.pdf","2.Biological-Classification.pdf","3.Plant-Kingdom.pdf",
  "4.Animal-Kingdom.pdf","5.Morphology-of-Flowering-Plants.pdf","6.Anatomy-of-Flowering-Plants.pdf",
  "7.Structural-Organisation-in-Animals.pdf","8.Cell-The-Unit-of-Life.pdf","9.Biomolecules.pdf",
  "10.Cell-Cycle-and-Cell-Division.pdf","11.Photosynthesis-in-Higher-Plants.pdf","12.Respiration-in-Plants.pdf",
  "13.Plant-Growth-and-Development.pdf","14.Breathing-and-Exchange-of-Gases.pdf","15.Body-Fluids-and-Circulation.pdf",
  "16.Excretory-Products-and-their-Elimination.pdf","17.Locomotion-and-Movement.pdf",
  "18.Neural-Control-and-Coordination.pdf","19.Chemical-Coordination-and-Integration.pdf"
]);
const PDFS = {
  "The Living World": "1.The-Living-World.pdf",
  "Biological Classification": "2.Biological-Classification.pdf",
  "Plant Kingdom": "3.Plant-Kingdom.pdf",
  "Animal Kingdom": "4.Animal-Kingdom.pdf",
  "Morphology of Flowering Plants": "5.Morphology-of-Flowering-Plants.pdf",
  "Anatomy of Flowering Plants": "6.Anatomy-of-Flowering-Plants.pdf",
  "Structural Organisation in Animals": "7.Structural-Organisation-in-Animals.pdf",
  "Cell: The Unit of Life": "8.Cell-The-Unit-of-Life.pdf",
  "Biomolecules": "9.Biomolecules.pdf",
  "Cell Cycle and Cell Division": "10.Cell-Cycle-and-Cell-Division.pdf",
  "Photosynthesis in Higher Plants": "11.Photosynthesis-in-Higher-Plants.pdf",
  "Respiration in Plants": "12.Respiration-in-Plants.pdf",
  "Plant Growth and Development": "13.Plant-Growth-and-Development.pdf",
  "Breathing and Exchange of Gases": "14.Breathing-and-Exchange-of-Gases.pdf",
  "Body Fluids and Circulation": "15.Body-Fluids-and-Circulation.pdf",
  "Excretory Products and Their Elimination": "16.Excretory-Products-and-their-Elimination.pdf",
  "Locomotion and Movement": "17.Locomotion-and-Movement.pdf",
  "Neural Control and Coordination": "18.Neural-Control-and-Coordination.pdf",
  "Chemical Coordination and Integration": "19.Chemical-Coordination-and-Integration.pdf",
  "Sexual Reproduction in Flowering Plants": "1.-SEXUAL-REPRODUCTION-IN-FLOWERING-PLANTS.pdf",
  "Human Reproduction": "class-12-biology-ncert-book-chapter-2-human-reproduction-1779570556.pdf",
  "Reproductive Health": "3.REPRODUCTIVE-HEALTH.pdf",
  "Principles of Inheritance and Variation": "4.PRINCIPLES-OF-INHERITANCE-AND-VARIATION.pdf",
  "Molecular Basis of Inheritance": "5.MOLECULAR-BASIS-OF-INHERITANCE.pdf",
  "Evolution": "6.EVOLUTION.pdf",
  "Human Health and Disease": "7.HUMAN-HEALTH-AND-DISEASE.pdf",
  "Microbes in Human Welfare": "8.MICROBES-IN-HUMAN-WELFARE.pdf",
  "Biotechnology: Principles and Processes": "9.BIOTECHNOLOGY-PRINCIPLES-AND-PROCESSES.pdf",
  "Biotechnology and Its Applications": "10.BIOTECHNOLOGY-AND-ITS-APPLICATIONS.pdf",
  "Organisms and Populations": "11.ORGANISMS-AND-POPULATIONS.pdf",
  "Ecosystem": "12.ECOSYSTEM.pdf",
  "Biodiversity and Conservation": "13.BIODIVERSITY-AND-CONSERVATION.pdf"
};

const style = document.createElement("style");
style.textContent = `
#ncert .ncert-pdf-library-card{width:100%;max-width:1180px;margin:0 auto;padding:0;border:0;background:transparent;box-shadow:none}
.ne-pdf-panel{width:100%;margin:0;padding:clamp(16px,2.5vw,28px);border:1px solid rgba(179,154,255,.2);border-radius:22px;background:radial-gradient(ellipse at 92% 0%,rgba(139,92,246,.12),transparent 32%),linear-gradient(145deg,#111421,#0b0e18);color:#f4f2ff;box-shadow:0 18px 48px rgba(0,0,0,.2)}
.ne-pdf-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:20px}
.ne-pdf-eyebrow{color:#b39aff;font-size:10px;font-weight:850;letter-spacing:.16em;text-transform:uppercase}
.ne-pdf-title{margin:6px 0 4px;color:#faf9ff;font:800 clamp(24px,3vw,34px)/1.1 Manrope,system-ui,sans-serif;letter-spacing:-.04em}
.ne-pdf-subtitle{margin:0;color:#9ba3bb;font-size:12px;line-height:1.6}
.ne-pdf-count{flex:0 0 auto;padding:8px 11px;border:1px solid rgba(179,154,255,.24);border-radius:999px;background:rgba(139,92,246,.1);color:#d9ceff;font-size:10px;font-weight:800}
.ne-pdf-switch{display:flex;gap:6px;padding:5px;border:1px solid #292d40;border-radius:13px;background:#0a0d16;width:max-content;max-width:100%;margin:0 0 14px}
.ne-pdf-switch button{min-height:38px;padding:0 17px;border:0;border-radius:9px;background:transparent;color:#a8aec4;font:750 11px system-ui;cursor:pointer}
.ne-pdf-switch button[aria-pressed=true]{background:linear-gradient(135deg,#8b5cf6,#6744c5);color:#fff;box-shadow:0 5px 16px rgba(111,76,205,.24)}
.ne-pdf-search{position:relative;margin:0 0 18px}
.ne-pdf-search input{width:100%;min-height:46px;padding:0 14px 0 42px;border:1px solid #30364b;border-radius:12px;background:#0b0f1b;color:#f5f2ff;font-size:12px;outline:none}
.ne-pdf-search input:focus{border-color:#9b7bf2;box-shadow:0 0 0 3px rgba(139,92,246,.13)}
.ne-pdf-search:before{content:"⌕";position:absolute;left:15px;top:8px;color:#a99ae0;font-size:22px}
.ne-pdf-list-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 0 11px;color:#f2efff;font-size:13px;font-weight:800}
.ne-pdf-list-head small{color:#8992ad;font-size:10px;font-weight:600}
.ne-pdf-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.ne-pdf-item{display:flex;align-items:center;gap:11px;min-width:0;padding:12px;border:1px solid #282d40;border-radius:13px;background:linear-gradient(145deg,rgba(24,28,44,.9),rgba(15,18,30,.95));color:#f5f2ff;text-align:left;cursor:pointer;transition:border-color .16s,background .16s,transform .16s}
.ne-pdf-item:hover:not(:disabled){border-color:rgba(179,154,255,.55);background:#1b1c31;transform:translateY(-1px)}
.ne-pdf-item[aria-pressed=true]{border-color:#9c7af0;background:linear-gradient(120deg,rgba(112,78,201,.22),rgba(25,28,45,.96));box-shadow:inset 0 0 0 1px rgba(179,154,255,.12)}
.ne-pdf-item:disabled{opacity:.62;cursor:not-allowed}
.ne-pdf-fileicon{display:grid;place-items:center;flex:0 0 38px;height:42px;border:1px solid rgba(179,154,255,.2);border-radius:10px;background:rgba(139,92,246,.12);color:#c8b6ff;font-size:17px}
.ne-pdf-item-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:4px}
.ne-pdf-item-copy b{overflow:hidden;color:#f2efff;font-size:11px;line-height:1.4;text-overflow:ellipsis}
.ne-pdf-item-copy small{color:#8f99b4;font-size:9px}
.ne-pdf-item-state{flex:0 0 auto;color:#9b8bc9;font-size:9px;font-weight:800}
.ne-pdf-item:disabled .ne-pdf-item-state{color:#e0b96d}
.ne-pdf-empty{grid-column:1/-1;padding:25px;border:1px dashed #353951;border-radius:13px;color:#aab1c6;text-align:center;font-size:12px}
.ne-pdf-reader{display:none;margin-top:20px;padding-top:18px;border-top:1px solid #292d40}
.ne-pdf-reader.is-open{display:block}
.ne-pdf-reader-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:11px}
.ne-pdf-reader-head strong{color:#f4f1ff;font-size:13px}
.ne-pdf-actions{display:flex;flex-wrap:wrap;align-items:center;gap:7px}
.ne-pdf-actions button,.ne-pdf-nav button{min-height:39px;padding:0 12px;border:1px solid #484064;border-radius:10px;background:#171a2a;color:#eeeaff;font:700 10px system-ui;cursor:pointer}
.ne-pdf-actions button[data-open]{background:linear-gradient(135deg,#8b5cf6,#6744c5);border-color:#9878ef;color:white}
.ne-pdf-actions button:disabled,.ne-pdf-nav button:disabled{opacity:.4;cursor:not-allowed}
.ne-pdf-status{margin:10px 0;color:#aab2ca;font-size:10px;line-height:1.5}
.ne-pdf-status[data-state=error]{color:#ff9eaa}.ne-pdf-status[data-state=success]{color:#8be0b0}
.ne-pdf-wrap{display:none;max-height:calc(100dvh - 205px);overflow:auto;overscroll-behavior:contain;padding:clamp(5px,1vw,12px);border:1px solid #34384d;border-radius:14px;background:#252638;text-align:center}
.ne-pdf-wrap canvas{display:block;width:auto;max-width:100%;height:auto;margin:0 auto;background:#fff;object-fit:contain}
.ne-pdf-frame{display:none;width:100%;height:calc(100dvh - 220px);min-height:400px;border:0;border-radius:9px;background:#fff}
.ne-pdf-nav{position:sticky;bottom:0;display:flex;justify-content:center;align-items:center;gap:10px;margin-top:10px;padding:8px;background:rgba(24,26,41,.96);backdrop-filter:blur(8px)}
.ne-pdf-nav label{display:flex;align-items:center;gap:5px;min-width:95px;color:#d2cbea;font-size:10px}.ne-pdf-nav [data-page-input]{width:48px;min-height:34px;padding:4px 6px;border:1px solid #484064;border-radius:7px;background:#101321;color:#fff;font-size:12px;text-align:center}.ne-pdf-wrap{touch-action:pan-x pan-y}
@media(max-width:680px){.ne-pdf-panel{padding:14px;border-radius:17px}.ne-pdf-head{margin-bottom:16px}.ne-pdf-count{font-size:9px}.ne-pdf-grid{grid-template-columns:1fr;gap:7px}.ne-pdf-item{padding:11px}.ne-pdf-reader-head{align-items:flex-start;flex-direction:column}.ne-pdf-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:100%}.ne-pdf-actions button{padding:0 7px}.ne-pdf-wrap{max-height:calc(100dvh - 190px);padding:4px}.ne-pdf-frame{height:calc(100dvh - 205px);min-height:340px}}
@media(prefers-reduced-motion:reduce){.ne-pdf-item{transition:none}}
`;
document.head.append(style);

let pdfjsPromise;
function loadPdfJs(){
  if(!pdfjsPromise) pdfjsPromise=import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs").then(pdfjs=>{pdfjs.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";return pdfjs;}).catch(error=>{pdfjsPromise=null;throw new Error("PDF reader library could not load. Check internet/CDN access. "+error.message);});
  return pdfjsPromise;
}
function cleanChapter(label){return (label||"").replace(/^\s*✓\s*/,"").replace(/^Class\s+\d+\s*·\s*Ch\s*\d+\s*:\s*/i,"").trim();}
function createReader(host, sourceSelect, title){
  if(!host || host.querySelector(":scope > .ne-pdf-panel")) return;
  const panel=document.createElement("section");
  panel.className="ne-pdf-panel";
  panel.innerHTML=`<div class="ne-pdf-head"><div><div class="ne-pdf-eyebrow">NEET EDGE 2027 · DIGITAL TEXTBOOKS</div><h2 class="ne-pdf-title">${title.startsWith("Learning Hub")?"Learning Hub":"NCERT Biology"}</h2><p class="ne-pdf-subtitle">Class 11 &amp; Class 12 · Chapter-wise textbook PDFs</p></div><span class="ne-pdf-count">32 CHAPTERS</span></div>
  <div class="ne-pdf-switch" role="group" aria-label="Select class"><button type="button" data-class="11" aria-pressed="true">Class 11</button><button type="button" data-class="12" aria-pressed="false">Class 12</button></div>
  <label class="ne-pdf-search"><input type="search" placeholder="Search chapter..." aria-label="Search NCERT chapters"></label>
  <div class="ne-pdf-list-head"><span data-list-title>Class 11 Biology</span><small data-list-count></small></div>
  <div class="ne-pdf-grid" role="list" aria-label="NCERT chapter PDFs"></div>
  <section class="ne-pdf-reader" aria-label="PDF reader">
    <div class="ne-pdf-reader-head"><strong data-reader-title>Select a chapter PDF</strong><div class="ne-pdf-actions"><button type="button" data-open>Open PDF</button><button type="button" data-zoom-out aria-label="Zoom out">− Zoom</button><button type="button" data-zoom-in aria-label="Zoom in">+ Zoom</button><button type="button" data-fit-width>Fit width</button><button type="button" data-fullscreen>Fullscreen</button><button type="button" data-retry hidden>Retry</button><button type="button" data-download>Download</button><button type="button" data-close>Close</button></div></div>
    <div class="ne-pdf-status" role="status" aria-live="polite">Select a chapter to view its PDF.</div>
    <div class="ne-pdf-wrap"><canvas aria-label="NCERT PDF page"></canvas><iframe class="ne-pdf-frame" title="NCERT chapter PDF" loading="lazy"></iframe><div class="ne-pdf-nav"><button type="button" data-prev>← Previous</button><label>Page <input data-page-input type="number" min="1" value="0" aria-label="Page number"> / <span data-page-total>0</span></label><button type="button" data-next>Next →</button></div></div>
  </section>`;
  host.append(panel);
  const pick=sourceSelect,grid=panel.querySelector(".ne-pdf-grid"),search=panel.querySelector("input"),status=panel.querySelector(".ne-pdf-status"),wrap=panel.querySelector(".ne-pdf-wrap"),canvas=panel.querySelector("canvas"),frame=panel.querySelector(".ne-pdf-frame"),ctx=canvas.getContext("2d",{alpha:false}),reader=panel.querySelector(".ne-pdf-reader");
  let doc=null,pageNo=1,renderTask=null,busy=false,activeUrl="",activeClass="11",selectedName="",zoom=1;
  const classButtons=[...panel.querySelectorAll("[data-class]")];
  function chapterInfo(option){const m=(option.textContent||"").match(/^Class\s+(11|12)\s*·\s*Ch\s*(\d+)\s*:\s*(.*)$/i);return m?{cls:m[1],num:m[2],name:m[3].trim()}:null;}
  function clearDocument(){try{renderTask?.cancel();}catch{}try{doc?.destroy?.();}catch{}doc=null;activeUrl="";frame.removeAttribute("src");frame.style.display="none";canvas.style.display="block";panel.querySelector(".ne-pdf-nav").style.display="";wrap.style.display="none";}
  function setStatus(message,state=""){status.textContent=message;status.dataset.state=state;}
  function renderList(){
    const term=search.value.trim().toLowerCase();grid.replaceChildren();let shown=0,available=0;
    [...(pick?.options||[])].forEach(o=>{
      const info=chapterInfo(o);if(!info||info.cls!==activeClass||!info.name.toLowerCase().includes(term))return;
      shown++;const filename=PDFS[info.name];const isAvailable=Boolean(filename&&AVAILABLE_PDFS.has(filename));if(isAvailable)available++;
      const item=document.createElement("button");item.type="button";item.className="ne-pdf-item";item.setAttribute("role","listitem");item.disabled=!isAvailable;item.setAttribute("aria-pressed",selectedName===info.name?"true":"false");
      const ico=document.createElement("span");ico.className="ne-pdf-fileicon";ico.textContent="PDF";
      const copy=document.createElement("span");copy.className="ne-pdf-item-copy";
      const name=document.createElement("b");name.textContent=info.name;
      const meta=document.createElement("small");meta.textContent="Chapter "+info.num+" · "+(isAvailable?"PDF available":"PDF upload pending");
      copy.append(name,meta);
      const state=document.createElement("span");state.className="ne-pdf-item-state";state.textContent=isAvailable?"OPEN ↗":"PENDING";
      item.append(ico,copy,state);
      if(isAvailable)item.addEventListener("click",()=>{pick.value=o.value;selectedName=info.name;panel.querySelector("[data-reader-title]").textContent=info.name;reader.classList.add("is-open");setStatus("Ready to open "+info.name+".");renderList();reader.scrollIntoView({behavior:"smooth",block:"nearest"});});
      grid.append(item);
    });
    panel.querySelector("[data-list-title]").textContent="Class "+activeClass+" Biology";
    panel.querySelector("[data-list-count]").textContent=shown+" chapters · "+available+" PDFs available";
    if(!shown){const empty=document.createElement("div");empty.className="ne-pdf-empty";empty.textContent="No chapters match your search.";grid.append(empty);}
  }
  async function getUrl(){const filename=PDFS[selectedName];if(!filename)throw Error("No PDF is mapped to this chapter.");if(!AVAILABLE_PDFS.has(filename))throw Error("This chapter PDF is not uploaded yet.");return PDF_SOURCE_BASE+encodeURIComponent(filename);}
  async function draw(){
    if(!doc)return;
    if(renderTask){try{renderTask.cancel();}catch{}}
    const page=await doc.getPage(pageNo),base=page.getViewport({scale:1});
    const width=Math.max(240,Math.min((wrap.clientWidth||innerWidth)-18,1200));
    const cssScale=Math.min(2.8,Math.max(.45,(width/base.width)*zoom));
    const cssViewport=page.getViewport({scale:cssScale});
    const renderScale=cssScale*Math.min(window.devicePixelRatio||1,2);
    const renderViewport=page.getViewport({scale:renderScale});
    canvas.width=Math.ceil(renderViewport.width);canvas.height=Math.ceil(renderViewport.height);
    canvas.style.width=Math.floor(cssViewport.width)+"px";canvas.style.height=Math.floor(cssViewport.height)+"px";
    renderTask=page.render({canvasContext:ctx,viewport:renderViewport});await renderTask.promise;
    panel.querySelector("[data-page-input]").value=String(pageNo);panel.querySelector("[data-page-input]").max=String(doc.numPages);panel.querySelector("[data-page-total]").textContent=String(doc.numPages);
    panel.querySelector("[data-prev]").disabled=pageNo<=1;panel.querySelector("[data-next]").disabled=pageNo>=doc.numPages;
  }
  async function openPdf(){
    if(busy||!selectedName)return;busy=true;const open=panel.querySelector("[data-open]");open.disabled=true;clearDocument();setStatus("Loading chapter PDF…");
    try{panel.querySelector("[data-retry]").hidden=true;activeUrl=await getUrl();const pdfjs=await loadPdfJs();doc=await pdfjs.getDocument({url:activeUrl,disableRange:true,disableStream:true}).promise;pageNo=1;wrap.style.display="block";await draw();setStatus("PDF opened inside NEET EDGE. Original page proportions are preserved.","success");}
    catch(e){clearDocument();setStatus("PDF open failed: "+(e?.message||"Unknown error")+". Check connection, then use Retry.","error");panel.querySelector("[data-retry]").hidden=false;}
    finally{busy=false;open.disabled=false;}
  }
  panel.querySelector("[data-open]").addEventListener("click",openPdf);
  panel.querySelector("[data-zoom-in]").addEventListener("click",()=>{zoom=Math.min(2.5,+(zoom+.15).toFixed(2));if(doc)draw().catch(e=>setStatus(e.message,"error"));});
  panel.querySelector("[data-zoom-out]").addEventListener("click",()=>{zoom=Math.max(.5,+(zoom-.15).toFixed(2));if(doc)draw().catch(e=>setStatus(e.message,"error"));});\n  panel.querySelector("[data-fit-width]").addEventListener("click",()=>{zoom=1;if(doc)draw().catch(e=>setStatus(e.message,"error"));});\n  panel.querySelector("[data-retry]").addEventListener("click",openPdf);\n  panel.querySelector("[data-page-input]").addEventListener("change",async event=>{if(!doc)return;const next=Math.max(1,Math.min(doc.numPages,Number(event.target.value)||1));pageNo=next;try{await draw();}catch(e){setStatus("Page render failed: "+e.message,"error");}});
  panel.querySelector("[data-fullscreen]").addEventListener("click",async()=>{try{if(!document.fullscreenElement)await wrap.requestFullscreen?.();else await document.exitFullscreen?.();}catch(e){setStatus("Fullscreen is not available in this browser.","error");}});
  panel.querySelector("[data-download]").addEventListener("click",async()=>{try{const response=await fetch(await getUrl());if(!response.ok)throw Error("Download HTTP "+response.status);const blob=await response.blob(),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=selectedName.toLowerCase().replace(/[^a-z0-9]+/g,"-")+".pdf";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);setStatus("Download started.","success");}catch(e){setStatus("Download failed: "+e.message,"error");}});
  panel.querySelector("[data-close]").addEventListener("click",()=>{clearDocument();reader.classList.remove("is-open");setStatus("Reader closed.");});
  panel.querySelector("[data-prev]").addEventListener("click",async()=>{if(doc&&pageNo>1){pageNo--;try{await draw();}catch(e){setStatus(e.message,"error");}}});
  panel.querySelector("[data-next]").addEventListener("click",async()=>{if(doc&&pageNo<doc.numPages){pageNo++;try{await draw();}catch(e){setStatus(e.message,"error");}}});
  classButtons.forEach(button=>button.addEventListener("click",()=>{activeClass=button.dataset.class;classButtons.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));selectedName="";zoom=1;clearDocument();reader.classList.remove("is-open");renderList();}));
  search.addEventListener("input",renderList);\n  let pinchStart=0,pinchZoom=1;\n  wrap.addEventListener("touchstart",event=>{if(event.touches.length===2){pinchStart=Math.hypot(event.touches[0].clientX-event.touches[1].clientX,event.touches[0].clientY-event.touches[1].clientY);pinchZoom=zoom;}},{passive:true});\n  wrap.addEventListener("touchmove",event=>{if(event.touches.length!==2||!doc||!pinchStart)return;event.preventDefault();const distance=Math.hypot(event.touches[0].clientX-event.touches[1].clientX,event.touches[0].clientY-event.touches[1].clientY);const next=Math.max(.5,Math.min(2.5,pinchZoom*(distance/pinchStart)));if(Math.abs(next-zoom)>.12){zoom=next;draw().catch(e=>setStatus("Zoom failed: "+e.message,"error"));}},{passive:false});\n  wrap.addEventListener("touchend",()=>{pinchStart=0;},{passive:true});
  window.addEventListener("resize",()=>{if(doc){clearTimeout(window.__neetNcertResize);window.__neetNcertResize=setTimeout(()=>draw().catch(e=>setStatus(e.message,"error")),120);}});
  if(pick){new MutationObserver(()=>renderList()).observe(pick,{childList:true,subtree:true});}
  renderList();
}
function init(){
 const ncert=document.getElementById("ncert"),ncertSelect=document.getElementById("ncertReaderChapterSelect"),chapterList=document.getElementById("chapterList");
 const learning=document.getElementById("learning"),learningSelect=document.getElementById("learningChapterSelect"),learningList=document.getElementById("learningChapterList");
 if(ncert&&ncertSelect&&chapterList)createReader(chapterList.parentElement,ncertSelect,"NCERT PDF Library · Class 11 & 12");
 if(learning&&learningSelect&&learningList)createReader(learningList.parentElement,learningSelect,"Learning Hub · Chapter PDF Reader");
 return Boolean(ncert&&learning&&ncertSelect&&learningSelect&&chapterList&&learningList);
}
function boot(){if(init())return;const observer=new MutationObserver(()=>{if(init())observer.disconnect();});observer.observe(document.body,{childList:true,subtree:true});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
