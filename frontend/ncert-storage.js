// All 32 NCERT Biology chapter PDFs are stored in the private Supabase bucket. Download-first reader with native-viewer fallback.
await import("./config.js");
const { supabase } = await import("./supabase-client.js");
const NCERT_BUCKET = "ncert-pdfs";
const AVAILABLE_PDFS = new Set([
  "1.The-Living-World.pdf","2.Biological-Classification.pdf","3.Plant-Kingdom.pdf",
  "4.Animal-Kingdom.pdf","5.Morphology-of-Flowering-Plants.pdf","6.Anatomy-of-Flowering-Plants.pdf",
  "7.Structural-Organisation-in-Animals.pdf","8.Cell-The-Unit-of-Life.pdf","9.Biomolecules.pdf",
  "10.Cell-Cycle-and-Cell-Division.pdf","11.Photosynthesis-in-Higher-Plants.pdf","12.Respiration-in-Plants.pdf",
  "13.Plant-Growth-and-Development.pdf","14.Breathing-and-Exchange-of-Gases.pdf","15.Body-Fluids-and-Circulation.pdf",
  "16.Excretory-Products-and-their-Elimination.pdf","17.Locomotion-and-Movement.pdf",
  "18.Neural-Control-and-Coordination.pdf","19.Chemical-Coordination-and-Integration.pdf",
  "1.-SEXUAL-REPRODUCTION-IN-FLOWERING-PLANTS.pdf",
  "class-12-biology-ncert-book-chapter-2-human-reproduction-1779570556.pdf",
  "3.REPRODUCTIVE-HEALTH.pdf","4.PRINCIPLES-OF-INHERITANCE-AND-VARIATION.pdf",
  "5.MOLECULAR-BASIS-OF-INHERITANCE.pdf","6.EVOLUTION.pdf","7.HUMAN-HEALTH-AND-DISEASE.pdf",
  "8.MICROBES-IN-HUMAN-WELFARE.pdf","9.BIOTECHNOLOGY-PRINCIPLES-AND-PROCESSES.pdf",
  "10.BIOTECHNOLOGY-AND-ITS-APPLICATIONS.pdf","11.ORGANISMS-AND-POPULATIONS.pdf",
  "12.ECOSYSTEM.pdf","13.BIODIVERSITY-AND-CONSERVATION.pdf"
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

const CHAPTER_CATALOG = [{"cls":"11","num":1,"name":"The Living World"},{"cls":"11","num":2,"name":"Biological Classification"},{"cls":"11","num":3,"name":"Plant Kingdom"},{"cls":"11","num":4,"name":"Animal Kingdom"},{"cls":"11","num":5,"name":"Morphology of Flowering Plants"},{"cls":"11","num":6,"name":"Anatomy of Flowering Plants"},{"cls":"11","num":7,"name":"Structural Organisation in Animals"},{"cls":"11","num":8,"name":"Cell: The Unit of Life"},{"cls":"11","num":9,"name":"Biomolecules"},{"cls":"11","num":10,"name":"Cell Cycle and Cell Division"},{"cls":"11","num":11,"name":"Photosynthesis in Higher Plants"},{"cls":"11","num":12,"name":"Respiration in Plants"},{"cls":"11","num":13,"name":"Plant Growth and Development"},{"cls":"11","num":14,"name":"Breathing and Exchange of Gases"},{"cls":"11","num":15,"name":"Body Fluids and Circulation"},{"cls":"11","num":16,"name":"Excretory Products and Their Elimination"},{"cls":"11","num":17,"name":"Locomotion and Movement"},{"cls":"11","num":18,"name":"Neural Control and Coordination"},{"cls":"11","num":19,"name":"Chemical Coordination and Integration"},{"cls":"12","num":1,"name":"Sexual Reproduction in Flowering Plants"},{"cls":"12","num":2,"name":"Human Reproduction"},{"cls":"12","num":3,"name":"Reproductive Health"},{"cls":"12","num":4,"name":"Principles of Inheritance and Variation"},{"cls":"12","num":5,"name":"Molecular Basis of Inheritance"},{"cls":"12","num":6,"name":"Evolution"},{"cls":"12","num":7,"name":"Human Health and Disease"},{"cls":"12","num":8,"name":"Microbes in Human Welfare"},{"cls":"12","num":9,"name":"Biotechnology: Principles and Processes"},{"cls":"12","num":10,"name":"Biotechnology and Its Applications"},{"cls":"12","num":11,"name":"Organisms and Populations"},{"cls":"12","num":12,"name":"Ecosystem"},{"cls":"12","num":13,"name":"Biodiversity and Conservation"}];

const style = document.createElement("style");
style.textContent = `
#ncert .ncert-pdf-library-card{width:100%;max-width:1180px;margin:0 auto;padding:0;border:0;background:transparent;box-shadow:none}
.ne-pdf-panel.ne-pdf-fullscreen{position:fixed!important;inset:0!important;top:0!important;left:0!important;right:0!important;bottom:0!important;transform:none!important;z-index:2147483000!important;width:100vw!important;height:100dvh!important;max-width:none!important;margin:0!important;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)!important;border:0!important;border-radius:0!important;display:flex!important;flex-direction:column!important;overflow:hidden!important;background:#0b0e18!important}
.ne-pdf-panel.ne-pdf-fullscreen .ne-pdf-head,.ne-pdf-panel.ne-pdf-fullscreen>.ne-pdf-switch,.ne-pdf-panel.ne-pdf-fullscreen>.ne-pdf-search,.ne-pdf-panel.ne-pdf-fullscreen>.ne-pdf-list-head,.ne-pdf-panel.ne-pdf-fullscreen>.ne-pdf-grid{display:none!important}
.ne-pdf-panel.ne-pdf-fullscreen .ne-pdf-reader{display:flex!important;flex:1!important;min-height:0!important;flex-direction:column!important;margin:0!important;padding:8px!important;border:0!important;overflow:hidden!important}
.ne-pdf-panel.ne-pdf-fullscreen .ne-pdf-reader-head{position:relative;z-index:3;flex:0 0 auto;display:flex;flex-direction:column;align-items:stretch;gap:9px;margin:0;padding:8px 10px 10px;background:#111421;border-bottom:1px solid #30334a}
.ne-pdf-panel.ne-pdf-fullscreen .ne-pdf-reader-head strong{font-size:14px}
.ne-pdf-panel.ne-pdf-fullscreen .ne-pdf-actions{display:flex;flex-wrap:wrap;gap:6px}
.ne-pdf-panel.ne-pdf-fullscreen .ne-pdf-actions button{min-height:38px;flex:1 1 auto}
.ne-pdf-panel.ne-pdf-fullscreen .ne-pdf-actions [data-back]{display:block!important;flex:1 0 100%;background:#29223f;border-color:#9a7be9;color:#fff;font-size:13px}
.ne-pdf-panel.ne-pdf-fullscreen .ne-pdf-status{flex:0 0 auto;margin:5px 10px;font-size:10px}
.ne-pdf-panel.ne-pdf-fullscreen .ne-pdf-wrap{display:block!important;flex:1!important;min-height:0!important;max-height:none!important;height:auto!important;overflow-y:auto!important;overflow-x:hidden!important;padding:8px 5px 18px;border:0;border-radius:0;background:#242638;touch-action:pan-y pinch-zoom}
.ne-pdf-panel.ne-pdf-fullscreen .ne-pdf-pages{gap:10px}
.ne-pdf-panel.ne-pdf-fullscreen .ne-pdf-page{flex-shrink:0}
.ne-pdf-panel.ne-pdf-fullscreen .ne-pdf-nav{position:sticky;bottom:0;z-index:4;justify-content:space-between;gap:8px;margin:8px -5px -18px;padding:10px max(10px,env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));background:rgba(17,19,33,.97);border-top:1px solid #34364d}
.ne-pdf-swipe-hint{color:#a9a2c2;font-size:10px}
body.ne-pdf-lock{overflow:hidden!important}
.ne-hl-btn[data-hl-mode="yellow"]{background:rgba(250,204,21,.22)!important;border-color:#facc15!important;color:#fef08a!important}
.ne-hl-btn[data-hl-mode="red"]{background:rgba(248,113,113,.22)!important;border-color:#f87171!important;color:#fecaca!important}
.ne-pdf-page{position:relative}
.ne-hl-layer{position:absolute;inset:0;pointer-events:none;z-index:2}
.ne-hl-layer.active{pointer-events:auto;cursor:crosshair}
.ne-hl-box{position:absolute;border-radius:3px;pointer-events:auto}
.ne-hl-box.yellow{background:rgba(250,204,21,.34);outline:1px solid rgba(250,204,21,.7)}
.ne-hl-box.red{background:rgba(248,113,113,.32);outline:1px solid rgba(248,113,113,.75)}
.ne-hl-del{position:absolute;top:-9px;right:-9px;width:18px;height:18px;border:0;border-radius:999px;background:#111827;color:#fff;font-size:11px;line-height:18px;padding:0;cursor:pointer;display:none}
.ne-hl-box:hover .ne-hl-del,.ne-hl-box:focus-within .ne-hl-del{display:block}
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
.ne-pdf-pages{display:flex;flex-direction:column;align-items:center;gap:14px;width:100%}.ne-pdf-page{position:relative;display:flex;align-items:center;justify-content:center;width:100%;overflow:hidden;background:#fff;box-shadow:0 3px 18px rgba(0,0,0,.24)}.ne-pdf-page canvas{display:block;max-width:none;background:#fff}.ne-pdf-page-error{position:absolute;left:8px;bottom:5px;padding:3px 6px;border-radius:5px;background:rgba(15,18,30,.72);color:#fff;font-size:9px;opacity:.65}.ne-pdf-page.has-error{outline:2px solid #e56b82}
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
  if(!pdfjsPromise) pdfjsPromise=(async()=>{
    const builds=[
      {entry:"https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.mjs",worker:"https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.mjs"},
      {entry:"https://unpkg.com/pdfjs-dist@4.10.38/build/pdf.mjs",worker:"https://unpkg.com/pdfjs-dist@4.10.38/build/pdf.worker.mjs"},
      {entry:"https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.mjs",worker:"https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.mjs"},
      {entry:"https://esm.sh/pdfjs-dist@3.11.174/build/pdf.js?bundle",worker:"https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"}
    ];
    const failures=[];
    for(const build of builds){
      try{
        const mod=await import(build.entry);
        const pdfjs=mod.getDocument?mod:(mod.default||mod);
        if(!pdfjs?.getDocument)throw new Error("PDF.js loaded without getDocument().");
        pdfjs.GlobalWorkerOptions.workerSrc=build.worker;
        return pdfjs;
      }catch(error){failures.push(error?.message||String(error));}
    }
    throw new Error("PDF reader library could not load from the available CDNs. "+failures.join(" | "));
  })().catch(error=>{pdfjsPromise=null;throw error;});
  return pdfjsPromise;
}
function cleanChapter(label){return (label||"").replace(/^\s*✓\s*/,"").replace(/^Class\s+\d+\s*·\s*Ch\s*\d+\s*:\s*/i,"").trim();}
function createReader(host, sourceSelect, title){
  if(!host || host.querySelector(":scope > .ne-pdf-panel")) return;
  const panel=document.createElement("section");
  panel.className="ne-pdf-panel";
  panel.innerHTML=[
  '<div class="ne-pdf-head"><div><div class="ne-pdf-eyebrow">NEET EDGE 2027 · DIGITAL TEXTBOOKS</div><h2 class="ne-pdf-title">'+(title.startsWith("Learning Hub")?"Learning Hub":"NCERT Biology")+'</h2><p class="ne-pdf-subtitle">Class 11 &amp; Class 12 · Chapter-wise textbook PDFs</p></div><span class="ne-pdf-count">32 CHAPTERS</span></div>',
  '<div class="ne-pdf-switch" role="group" aria-label="Select class"><button type="button" data-class="11" aria-pressed="true">Class 11</button><button type="button" data-class="12" aria-pressed="false">Class 12</button></div>',
  '<label class="ne-pdf-search"><input type="search" placeholder="Search chapter..." aria-label="Search NCERT chapters"></label>',
  '<div class="ne-pdf-list-head"><span data-list-title>Class 11 Biology</span><small data-list-count></small></div><div class="ne-pdf-grid" role="list" aria-label="NCERT chapter PDFs"></div>',
  '<section class="ne-pdf-reader" aria-label="PDF reader"><div class="ne-pdf-reader-head"><strong data-reader-title>Select a chapter PDF</strong><div class="ne-pdf-actions">',
  '<button type="button" data-open>Open PDF</button><button type="button" data-back hidden aria-label="Back to NCERT library">← Back</button><button type="button" data-retry hidden>Retry</button><button type="button" class="ne-hl-btn" data-hl-toggle data-hl-mode="off" title="Toggle 2-color highlight mode (Key Line / NEET Trap)">Highlight: Off</button><button type="button" data-download>Download</button>',
  '</div></div><div class="ne-pdf-status" role="status" aria-live="polite">Select a chapter to view its PDF.</div><div class="ne-pdf-wrap"><div class="ne-pdf-pages" aria-label="PDF pages"></div><div class="ne-pdf-nav"><span class="ne-pdf-swipe-hint">Swipe ← next page · swipe → previous page</span><label>Page <input data-page-input type="number" min="1" value="0" aria-label="Page number"> / <span data-page-total>0</span></label></div></div></section>'
  ].join("");
  host.append(panel);
  const pick=sourceSelect,grid=panel.querySelector(".ne-pdf-grid"),search=panel.querySelector("input"),status=panel.querySelector(".ne-pdf-status"),wrap=panel.querySelector(".ne-pdf-wrap"),pagesHost=panel.querySelector(".ne-pdf-pages"),reader=panel.querySelector(".ne-pdf-reader");
  let doc=null,busy=false,activeClass="11",selectedName="",zoom=1,pageNo=1,observer=null,renderGeneration=0,selectionGeneration=0,activePdfObjectUrl=null;
  const rendered=new Map(),tasks=new Map(),pageShells=new Map(),classButtons=[...panel.querySelectorAll("[data-class]")];
  function chapterInfo(option){const m=(option.textContent||"").match(/^Class\s+(11|12)\s*·\s*Ch\s*(\d+)\s*:\s*(.*)$/i);return m?{cls:m[1],num:m[2],name:m[3].trim()}:null;}
  function setStatus(message,state){status.textContent=message;status.dataset.state=state||"";}
  const HL_KEY="ne_pdf_highlights_v1";
  let hlMode="off";
  const hlBtn=panel.querySelector("[data-hl-toggle]");
  function readHighlights(){try{return JSON.parse(localStorage.getItem(HL_KEY)||"{}");}catch{return {};}}
  function writeHighlights(all){try{localStorage.setItem(HL_KEY,JSON.stringify(all));}catch{}}
  function hlChapterKey(){return selectedName||panel.querySelector("[data-reader-title]")?.textContent?.trim()||"chapter";}
  function renderPageHighlights(pageEl,pNum){if(!pageEl)return;let layer=pageEl.querySelector(".ne-hl-layer");if(!layer){layer=document.createElement("div");layer.className="ne-hl-layer";layer.dataset.page=String(pNum);pageEl.appendChild(layer);let start=null,ghost=null;layer.addEventListener("pointerdown",e=>{if(hlMode==="off"||e.target!==layer)return;const r=layer.getBoundingClientRect();start={x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};ghost=document.createElement("div");ghost.className="ne-hl-box "+hlMode;layer.appendChild(ghost);layer.setPointerCapture(e.pointerId);});layer.addEventListener("pointermove",e=>{if(!start||!ghost)return;const r=layer.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));ghost.style.left=Math.min(start.x,x)*100+"%";ghost.style.top=Math.min(start.y,y)*100+"%";ghost.style.width=Math.abs(x-start.x)*100+"%";ghost.style.height=Math.abs(y-start.y)*100+"%";});layer.addEventListener("pointerup",e=>{if(!start||!ghost)return;const r=layer.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)),left=Math.min(start.x,x),top=Math.min(start.y,y),w=Math.abs(x-start.x),h=Math.abs(y-start.y);ghost.remove();ghost=null;start=null;if(w<.02||h<.01)return;const all=readHighlights(),key=hlChapterKey();all[key]??={};all[key][pNum]??=[];all[key][pNum].push({id:Date.now().toString(36),x:+left.toFixed(4),y:+top.toFixed(4),w:+w.toFixed(4),h:+h.toFixed(4),color:hlMode});writeHighlights(all);renderPageHighlights(pageEl,pNum);});}
    layer.classList.toggle("active",hlMode!=="off");layer.replaceChildren();(readHighlights()?.[hlChapterKey()]?.[pNum]||[]).forEach(item=>{const box=document.createElement("div");box.className="ne-hl-box "+(item.color==="red"?"red":"yellow");box.style.left=item.x*100+"%";box.style.top=item.y*100+"%";box.style.width=item.w*100+"%";box.style.height=item.h*100+"%";const del=document.createElement("button");del.type="button";del.className="ne-hl-del";del.textContent="×";del.setAttribute("aria-label","Delete highlight");del.addEventListener("click",e=>{e.stopPropagation();const all=readHighlights(),key=hlChapterKey();all[key][pNum]=all[key][pNum].filter(v=>v.id!==item.id);writeHighlights(all);renderPageHighlights(pageEl,pNum);});box.appendChild(del);layer.appendChild(box);});}
  function refreshAllHighlights(){pagesHost.querySelectorAll(".ne-pdf-page").forEach((el,i)=>renderPageHighlights(el,Number(el.dataset.page||i+1)));}
  if(hlBtn)hlBtn.addEventListener("click",()=>{hlMode=hlMode==="off"?"yellow":hlMode==="yellow"?"red":"off";hlBtn.dataset.hlMode=hlMode;hlBtn.textContent=hlMode==="off"?"Highlight: Off":hlMode==="yellow"?"Highlight: Key Line":"Highlight: Trap";refreshAllHighlights();});
  const hlObs=new MutationObserver(refreshAllHighlights);hlObs.observe(pagesHost,{childList:true});
  let fsAnchor=null;
  function leaveFullscreen(){
    panel.classList.remove("ne-pdf-fullscreen");
    const backBtn=panel.querySelector("[data-back]");
    if(backBtn)backBtn.hidden=true;
    document.body.classList.remove("ne-pdf-lock");
    if(fsAnchor&&fsAnchor.parentNode){fsAnchor.parentNode.insertBefore(panel,fsAnchor);fsAnchor.remove();fsAnchor=null;}
  }
  function enterFullscreen(){
    if(panel.parentElement!==document.body){
      fsAnchor=document.createComment("ne-pdf-anchor");
      panel.parentNode?.insertBefore(fsAnchor,panel);
      document.body.appendChild(panel);
    }
    panel.classList.add("ne-pdf-fullscreen");
    const backBtn=panel.querySelector("[data-back]");
    if(backBtn)backBtn.hidden=false;
    document.body.classList.add("ne-pdf-lock");
  }
  window.addEventListener("keydown",e=>{if(e.key==="Escape"&&panel.classList.contains("ne-pdf-fullscreen"))leaveFullscreen();});
  window.addEventListener("popstate",()=>{if(panel.classList.contains("ne-pdf-fullscreen"))leaveFullscreen();});
  window.addEventListener("pagehide",()=>{document.body.classList.remove("ne-pdf-lock");});
  function goToPage(next,behavior="smooth"){if(!doc)return;pageNo=Math.max(1,Math.min(doc.numPages,next));pageShells.get(pageNo)?.scrollIntoView({behavior,block:"start"});updatePageControls();}
  function stopDocument(){
    leaveFullscreen();
    renderGeneration++;
    if(observer){observer.disconnect();observer=null;}
    tasks.forEach(task=>{try{task.cancel();}catch{}});
    tasks.clear();rendered.clear();pageShells.clear();
    const old=doc;doc=null;
    pagesHost.replaceChildren();
    const nativeFrame=wrap.querySelector(".ne-pdf-native-frame");if(nativeFrame)nativeFrame.remove();
    const nav=wrap.querySelector(".ne-pdf-nav");if(nav)nav.style.display="";
    if(activePdfObjectUrl){URL.revokeObjectURL(activePdfObjectUrl);activePdfObjectUrl=null;}
    wrap.style.display="none";
    if(old){try{old.destroy();}catch{}}
  }
  function renderList(){
    const term=search.value.trim().toLowerCase();grid.replaceChildren();let shown=0,available=0;
    CHAPTER_CATALOG.forEach(info=>{
      if(info.cls!==activeClass||!info.name.toLowerCase().includes(term))return;
      shown++;
      const filename=PDFS[info.name],isAvailable=Boolean(filename&&AVAILABLE_PDFS.has(filename));
      if(isAvailable)available++;
      const item=document.createElement("button");
      item.type="button";item.className="ne-pdf-item";item.setAttribute("role","listitem");
      item.disabled=!isAvailable;item.setAttribute("aria-pressed",selectedName===info.name?"true":"false");
      const ico=document.createElement("span");ico.className="ne-pdf-fileicon";ico.textContent="PDF";
      const copy=document.createElement("span");copy.className="ne-pdf-item-copy";
      const name=document.createElement("b");name.textContent=info.name;
      const meta=document.createElement("small");meta.textContent="Chapter "+info.num+" · "+(isAvailable?"PDF available":"PDF upload pending");
      copy.append(name,meta);
      const state=document.createElement("span");state.className="ne-pdf-item-state";state.textContent=isAvailable?"OPEN ↗":"PENDING";
      item.append(ico,copy,state);
      if(isAvailable)item.addEventListener("click",()=>{
        const option=[...(pick?.options||[])].find(o=>chapterInfo(o)?.name===info.name);
        if(option)pick.value=option.value;
        selectionGeneration++;
        selectedName=info.name;
        panel.querySelector("[data-reader-title]").textContent=info.name;
        reader.classList.add("is-open");
        renderList();
        openPdf();
      });
      grid.append(item);
    });
    panel.querySelector("[data-list-title]").textContent="Class "+activeClass+" Biology";
    panel.querySelector("[data-list-count]").textContent=shown+" chapters · "+available+" PDFs available";
    if(!shown){const empty=document.createElement("div");empty.className="ne-pdf-empty";empty.textContent="No chapters match your search.";grid.append(empty);}
  }
  async function getPdfSource(){
    const filename=PDFS[selectedName];
    if(!filename)throw Error("No PDF is mapped to this chapter.");
    if(!AVAILABLE_PDFS.has(filename))throw Error("This chapter PDF is not uploaded yet.");
    if(!supabase)throw Error("Secure NCERT Storage is not configured. Check the Supabase URL and publishable key.");
    const bucket=supabase.storage.from(NCERT_BUCKET);
    let downloadError=null;
    // Prefer authenticated Storage download to avoid PDF.js range/CORS failures.
    try{
      const {data,error}=await bucket.download(filename);
      if(error)throw error;
      if(!(data instanceof Blob))throw new Error("Storage returned an invalid PDF file.");
      const bytes=new Uint8Array(await data.arrayBuffer());
      if(bytes.length<8)throw new Error("The stored PDF is empty or incomplete.");
      const header=new TextDecoder().decode(bytes.subarray(0,1024));
      if(!header.includes("%PDF-"))throw new Error("The stored file does not contain a valid PDF header.");
      return {data:bytes};
    }catch(error){downloadError=error;}
    // Signed URL is a fallback for browsers where Blob download is blocked.
    try{
      const {data,error}=await bucket.createSignedUrl(filename,3600);
      if(error)throw error;
      if(data?.signedUrl)return {url:data.signedUrl};
      throw new Error("Storage did not return a signed URL.");
    }catch(signedError){
      try{const {data}=bucket.getPublicUrl(filename);if(data?.publicUrl)return {url:data.publicUrl};}catch(publicUrlError){}
      throw new Error("Could not load this NCERT PDF from Supabase Storage. Confirm that the file exists in the ncert-pdfs bucket and student read access is allowed. Download: "+(downloadError?.message||"failed")+"; signed URL: "+(signedError?.message||"failed"));
    }
  }
  function updatePageControls(){
    panel.querySelector("[data-page-input]").value=String(pageNo);
    panel.querySelector("[data-page-input]").max=String(doc?.numPages||1);
    panel.querySelector("[data-page-total]").textContent=String(doc?.numPages||0);
  }
  async function renderPage(number){
    if(!doc)return;
    const shell=pageShells.get(number),canvas=shell?.querySelector("canvas");
    if(!canvas||rendered.has(number)||tasks.has(number))return;
    const generation=renderGeneration,currentDoc=doc;
    let task=null;
    try{
      const page=await currentDoc.getPage(number);
      if(generation!==renderGeneration||currentDoc!==doc)return;
      const base=page.getViewport({scale:1});
      const availableWidth=Math.max(240,Math.min((wrap.clientWidth||window.innerWidth)-24,1400));
      const scale=Math.min(2.8,Math.max(.45,(availableWidth/base.width)*zoom));
      const cssViewport=page.getViewport({scale});
      const ratio=Math.min(window.devicePixelRatio||1,2);
      const viewport=page.getViewport({scale:scale*ratio});
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      canvas.style.width=Math.floor(cssViewport.width)+"px";canvas.style.height=Math.floor(cssViewport.height)+"px";
      task=page.render({canvasContext:canvas.getContext("2d",{alpha:false}),viewport});
      tasks.set(number,task);
      await task.promise;
      if(generation===renderGeneration&&currentDoc===doc){rendered.set(number,true);shell.style.minHeight="0";}
    }catch(error){
      if(error?.name!=="RenderingCancelledException"&&generation===renderGeneration&&currentDoc===doc){
        shell?.classList.add("has-error");
        const note=shell?.querySelector(".ne-pdf-page-error");if(note)note.textContent="Page "+number+" failed to render. Scroll away and back, or tap Retry.";
        setStatus("Page "+number+" could not render. Use Retry to try again.","error");
      }
    }finally{
      if(task&&tasks.get(number)===task)tasks.delete(number);
    }
  }
  function observePages(){
    if(observer)observer.disconnect();
    observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        const number=Number(entry.target.dataset.page);
        if(entry.isIntersecting){
          pageNo=number;updatePageControls();saveProgress();
          renderPage(number);renderPage(number-1);renderPage(number+1);
        }else if(Math.abs(number-pageNo)>1){
          const canvas=entry.target.querySelector("canvas");
          const task=tasks.get(number);
          if(task){try{task.cancel();}catch{}}
          if(canvas){canvas.width=0;canvas.height=0;canvas.style.width="";canvas.style.height="";}
          rendered.delete(number);
        }
      });
    },{root:wrap,rootMargin:"80px 0px",threshold:.01});
    pageShells.forEach(shell=>observer.observe(shell));
  }
  async function drawAll(){
    if(!doc)return;
    const currentDoc=doc,generation=++renderGeneration;
    if(observer){observer.disconnect();observer=null;}
    const pending=[...tasks.values()];
    pending.forEach(task=>{try{task.cancel();}catch{}});
    await Promise.allSettled(pending.map(task=>task.promise));
    if(doc!==currentDoc||generation!==renderGeneration)return;
    tasks.clear();rendered.clear();
    pageShells.forEach(shell=>{const canvas=shell.querySelector("canvas");canvas.width=0;canvas.height=0;canvas.style.width="";canvas.style.height="";shell.classList.remove("has-error");const note=shell.querySelector(".ne-pdf-page-error");if(note)note.textContent="";});
    observePages();
    const current=pageShells.get(pageNo);if(current)current.scrollIntoView({block:"start",behavior:"auto"});
  }
  function progressKey(){return "neet-edge:ncert-progress:"+selectedName;}
  function saveProgress(){
    if(!doc||!selectedName)return;
    try{localStorage.setItem(progressKey(),JSON.stringify({page:pageNo,zoom,updatedAt:Date.now()}));}catch{}
  }
  function buildPageShells(){
    pagesHost.replaceChildren();pageShells.clear();
    for(let number=1;number<=doc.numPages;number++){
      const shell=document.createElement("article");
      shell.className="ne-pdf-page";shell.dataset.page=String(number);
      shell.style.minHeight="min(125vw,1100px)";
      const canvas=document.createElement("canvas");
      canvas.setAttribute("aria-label","NCERT PDF page "+number);
      const note=document.createElement("span");note.className="ne-pdf-page-error";
      shell.append(canvas,note);pagesHost.append(shell);pageShells.set(number,shell);
    }
  }
  async function loadPdfDocument(source,pdfjs){
    if(source?.data){
      setStatus("PDF downloaded from secure storage · preparing pages…");
      try{return await pdfjs.getDocument({data:source.data,isEvalSupported:false,disableFontFace:false,stopAtErrors:false}).promise;}
      catch(error){throw new Error("PDF.js could not parse the stored file: "+(error?.message||"unknown error"));}
    }
    const url=source?.url;
    if(!url)throw new Error("Supabase did not return a usable PDF source.");
    let streamingError=null;
    try{
      setStatus("Opening PDF stream from secure storage…");
      const task=pdfjs.getDocument({
        url,
        rangeChunkSize:65536,
        disableAutoFetch:false,
        stopAtErrors:false,
        disableStream:false,
        isEvalSupported:false
      });
      task.onProgress=progress=>{
        if(progress?.total){
          const pct=Math.min(99,Math.round(progress.loaded/progress.total*100));
          setStatus("Loading PDF… "+pct+"%");
        }
      };
      return await task.promise;
    }catch(error){
      streamingError=error;
      setStatus("Stream reader failed. Switching to direct PDF loading…");
    }
    const response=await fetch(url,{method:"GET",cache:"no-store",credentials:"omit",headers:{Accept:"application/pdf,application/octet-stream;q=0.9,*/*;q=0.8"}});
    if(!response.ok)throw Error("PDF download returned HTTP "+response.status+" after stream error: "+(streamingError?.message||"unknown")+". Verify the Supabase Storage object and read policy.");
    const type=(response.headers.get("content-type")||"").toLowerCase();
    if(type&&!type.includes("pdf")&&!type.includes("octet-stream"))throw Error("Storage returned "+type+" instead of a PDF.");
    const buffer=await response.arrayBuffer();
    if(buffer.byteLength<8)throw Error("The downloaded PDF is empty or incomplete.");
    const bytes=new Uint8Array(buffer);
    const signature=new TextDecoder().decode(bytes.subarray(0,Math.min(1024,bytes.length)));
    if(!signature.includes("%PDF-"))throw Error("The downloaded file does not contain a valid PDF header.");
    setStatus("PDF downloaded · preparing pages…");
    try{
      const task=pdfjs.getDocument({data:bytes,isEvalSupported:false,disableFontFace:false,stopAtErrors:false});
      return await task.promise;
    }catch(parseError){
      throw Error("PDF.js could not parse the file. Stream: "+(streamingError?.message||"failed")+"; direct load: "+(parseError?.message||"failed"));
    }
  }
  async function openPdf(){
    if(busy||!selectedName)return;
    const openingName=selectedName;
    const openingGeneration=selectionGeneration;
    busy=true;
    const open=panel.querySelector("[data-open]");
    open.disabled=true;
    panel.querySelector("[data-retry]").hidden=true;
    enterFullscreen();wrap.style.display="block";
    pagesHost.replaceChildren();
    setStatus("Connecting to secure NCERT storage…");
    try{
      const source=await getPdfSource();
      if(openingGeneration!==selectionGeneration||openingName!==selectedName)return;
      if(source.url&&!/^https:\/\//i.test(source.url))throw Error("Supabase did not return a valid secure PDF URL.");
      stopDocument();
      enterFullscreen();wrap.style.display="block";
      let pdfjs=null;
      try{pdfjs=await loadPdfJs();}catch(libraryError){
        const pdfBlob=source.data?new Blob([source.data],{type:"application/pdf"}):null;
        const frameUrl=source.url||(pdfBlob?(activePdfObjectUrl=URL.createObjectURL(pdfBlob)):null);
        if(!frameUrl)throw libraryError;
        const frame=document.createElement("iframe");frame.className="ne-pdf-native-frame";
        frame.title="NCERT PDF: "+openingName;frame.src=frameUrl;
        frame.style.cssText="display:block;width:100%;height:calc(100dvh - 220px);min-height:420px;border:0;border-radius:9px;background:#fff";
        pagesHost.replaceChildren(frame);
        const nav=wrap.querySelector(".ne-pdf-nav");if(nav)nav.style.display="none";
        setStatus("PDF opened in the device built-in reader. PDF.js was unavailable.","success");
        return;
      }
      let loadedDoc=null;
      try{loadedDoc=await loadPdfDocument(source,pdfjs);}catch(readerError){
        const pdfBlob=source.data?new Blob([source.data],{type:"application/pdf"}):null;
        const frameUrl=source.url||(pdfBlob?(activePdfObjectUrl=URL.createObjectURL(pdfBlob)):null);
        if(!frameUrl)throw readerError;
        const frame=document.createElement("iframe");frame.className="ne-pdf-native-frame";
        frame.title="NCERT PDF: "+openingName;frame.src=frameUrl;
        frame.style.cssText="display:block;width:100%;height:calc(100dvh - 220px);min-height:420px;border:0;border-radius:9px;background:#fff";
        pagesHost.replaceChildren(frame);
        const nav=wrap.querySelector(".ne-pdf-nav");if(nav)nav.style.display="none";
        setStatus("PDF opened in the device built-in reader. Advanced reader fallback was used.","success");
        return;
      }
      if(openingGeneration!==selectionGeneration||openingName!==selectedName){try{await loadedDoc.destroy();}catch{}return;}
      doc=loadedDoc;
      const saved=(()=>{try{return JSON.parse(localStorage.getItem(progressKey())||"null");}catch{return null;}})();
      pageNo=Math.max(1,Math.min(doc.numPages,Number(saved?.page)||1));
      zoom=Math.max(.5,Math.min(2.5,Number(saved?.zoom)||1));
      buildPageShells();updatePageControls();observePages();
      setStatus("PDF opened successfully · "+doc.numPages+" pages.","success");
      pageShells.get(pageNo)?.scrollIntoView({block:"start",behavior:"auto"});
      renderPage(pageNo);renderPage(pageNo-1);renderPage(pageNo+1);
    }catch(error){
      if(doc){try{await doc.destroy();}catch{}doc=null;}
      setStatus("PDF open failed: "+(error?.message||"Unknown error"),"error");
      panel.querySelector("[data-retry]").hidden=false;
    }finally{
      busy=false;
      open.disabled=false;
      if(openingGeneration!==selectionGeneration&&selectedName&&reader.classList.contains("is-open"))openPdf();
    }
  }
  panel.querySelector("[data-open]").addEventListener("click",openPdf);
  panel.querySelector("[data-back]").addEventListener("click",()=>{selectionGeneration++;stopDocument();reader.classList.remove("is-open");setStatus("Returned to NCERT Library.");});
  panel.querySelector("[data-retry]").addEventListener("click",()=>{if(doc){const shell=pageShells.get(pageNo);if(shell){shell.classList.remove("has-error");const note=shell.querySelector(".ne-pdf-page-error");if(note)note.textContent="";rendered.delete(pageNo);renderPage(pageNo);}}else openPdf();});
  panel.querySelector("[data-page-input]").addEventListener("change",event=>{if(!doc)return;goToPage(Number(event.target.value)||1);saveProgress();});

  panel.querySelector("[data-download]").addEventListener("click",async()=>{try{const source=await getPdfSource();let blob;if(source.data)blob=new Blob([source.data],{type:"application/pdf"});else{const response=await fetch(source.url,{method:"GET",cache:"no-store",credentials:"omit"});if(!response.ok)throw Error("Download HTTP "+response.status);blob=await response.blob();}const objectUrl=URL.createObjectURL(blob),link=document.createElement("a");link.href=objectUrl;link.download=selectedName.toLowerCase().replace(/[^a-z0-9]+/g,"-")+".pdf";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);setStatus("Download started.","success");}catch(e){setStatus("Download failed: "+e.message,"error");}});
  classButtons.forEach(button=>button.addEventListener("click",()=>{selectionGeneration++;activeClass=button.dataset.class;classButtons.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));selectedName="";zoom=1;stopDocument();reader.classList.remove("is-open");renderList();}));
  search.addEventListener("input",renderList);
  let pinchStart=0,pinchZoom=1,touchX=0,touchY=0;
  wrap.addEventListener("touchstart",event=>{if(event.touches.length===1){touchX=event.touches[0].clientX;touchY=event.touches[0].clientY;}if(event.touches.length===2){pinchStart=Math.hypot(event.touches[0].clientX-event.touches[1].clientX,event.touches[0].clientY-event.touches[1].clientY);pinchZoom=zoom;}},{passive:true});
  wrap.addEventListener("touchmove",event=>{if(event.touches.length!==2||!doc||!pinchStart)return;event.preventDefault();const distance=Math.hypot(event.touches[0].clientX-event.touches[1].clientX,event.touches[0].clientY-event.touches[1].clientY);const next=Math.max(.5,Math.min(2.5,pinchZoom*(distance/pinchStart)));if(Math.abs(next-zoom)>.12){zoom=next;saveProgress();drawAll().catch(e=>setStatus("Zoom failed: "+e.message,"error"));}},{passive:false});
  wrap.addEventListener("touchend",event=>{if(pinchStart){pinchStart=0;return;}if(event.changedTouches.length===1&&doc){const dx=event.changedTouches[0].clientX-touchX,dy=event.changedTouches[0].clientY-touchY;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.25)goToPage(pageNo+(dx<0?1:-1));}},{passive:true});
  window.addEventListener("resize",()=>{if(doc){clearTimeout(window.__neetNcertResize);window.__neetNcertResize=setTimeout(()=>drawAll().catch(e=>setStatus(e.message,"error")),150);}});
  if(pick)new MutationObserver(()=>renderList()).observe(pick,{childList:true,subtree:true});
  renderList();
}
function init(){
 const ncert=document.getElementById("ncert"),ncertSelect=document.getElementById("ncertReaderChapterSelect"),chapterList=document.getElementById("chapterList");
 // The Learning Hub has its own chapter summaries, diagrams and practice tools.
 // Keep the NCERT PDF library exclusively in the dedicated NCERT tab.
 if(ncert&&ncertSelect&&chapterList)createReader(chapterList.parentElement,ncertSelect,"NCERT PDF Library · Class 11 & 12");
 return Boolean(ncert&&ncertSelect&&chapterList);
}
function boot(){if(init())return;const observer=new MutationObserver(()=>{if(init())observer.disconnect();});observer.observe(document.body,{childList:true,subtree:true});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
