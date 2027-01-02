import { supabase, isSupabaseConfigured } from "./supabase-client.js";

const BUCKET = "ncert-pdfs";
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
.ne-pdf-panel{margin:16px 0;padding:16px;border:1px solid #39334f;border-radius:16px;background:linear-gradient(145deg,#151629,#10131f);color:#f4f2ff}
.ne-pdf-panel .ne-head,.ne-pdf-panel .ne-actions,.ne-pdf-panel .ne-nav{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap}
.ne-pdf-panel h3{margin:0 0 4px;font-size:15px}.ne-pdf-panel p{margin:0;color:#a7abc0;font-size:11px}
.ne-pdf-panel select,.ne-pdf-panel button{min-height:40px;border:1px solid #514276;border-radius:10px;padding:9px 12px;background:#171a29;color:#f5f2ff;font:600 12px system-ui}
.ne-pdf-panel button{background:#754bd2;cursor:pointer}.ne-pdf-panel button:disabled{opacity:.45;cursor:not-allowed}
.ne-pdf-panel .ne-actions{justify-content:flex-start;margin-top:13px}.ne-pdf-status{margin:10px 0;color:#b7b0d1;font-size:11px}
.ne-pdf-wrap{display:none;margin-top:12px;overflow:auto;max-height:72vh;padding:8px;border:1px solid #34384e;border-radius:12px;background:#252638;text-align:center}
.ne-pdf-wrap canvas{display:block;max-width:100%;height:auto;margin:0 auto;background:#fff}
.ne-pdf-nav{justify-content:center;margin-top:10px}.ne-pdf-nav span{min-width:90px;text-align:center;color:#c8c2dc;font-size:11px}
@media(max-width:600px){.ne-pdf-panel{padding:12px}.ne-pdf-panel select{width:100%}.ne-pdf-wrap{max-height:65vh}}
`;
document.head.append(style);

let pdfjsPromise;
function loadPdfJs(){
  if(!pdfjsPromise) pdfjsPromise=import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs").then(pdfjs=>{pdfjs.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";return pdfjs;}).catch(error=>{pdfjsPromise=null;throw new Error("PDF reader library could not load. Check internet/CDN access. "+error.message);});
  return pdfjsPromise;
}
function cleanChapter(label){return (label||"").replace(/^\\s*✓\\s*/,"").replace(/^Class\\s+\\d+\\s*·\\s*Ch\\s*\\d+\\s*:\\s*/i,"").trim();}
function createReader(host, sourceSelect, title){
  if(!host || host.querySelector(":scope > .ne-pdf-panel")) return;
  const panel=document.createElement("section");panel.className="ne-pdf-panel";
  panel.innerHTML=`<div class="ne-head"><div><h3>${title}</h3><p>32 Biology chapter PDFs · Open and read inside NEET EDGE</p></div><span class="tag">32 PDFs</span></div>
  <div class="ne-actions"><select aria-label="Select NCERT PDF chapter"></select><button type="button" data-open>Open PDF</button><button type="button" data-download>Download</button><button type="button" data-close>Close</button></div>
  <div class="ne-pdf-status" role="status" aria-live="polite">Choose a chapter and tap Open PDF.</div>
  <div class="ne-pdf-wrap"><canvas aria-label="NCERT PDF page"></canvas><div class="ne-pdf-nav ne-nav"><button type="button" data-prev>Previous</button><span>Page 0 / 0</span><button type="button" data-next>Next</button></div></div>`;
  host.append(panel);
  const pick=panel.querySelector("select"),status=panel.querySelector(".ne-pdf-status"),wrap=panel.querySelector(".ne-pdf-wrap"),canvas=panel.querySelector("canvas"),ctx=canvas.getContext("2d",{alpha:false});
  let doc=null,pageNo=1,renderTask=null,busy=false;
  function sync(){const prior=pick.value;pick.replaceChildren();[...(sourceSelect?.options||[])].forEach(o=>{const name=cleanChapter(o.textContent);if(!PDFS[name])return;const op=document.createElement("option");op.value=name;op.textContent=o.textContent.trim();pick.append(op);});if(PDFS[prior])pick.value=prior;if(!pick.value&&pick.options.length)pick.selectedIndex=0;if(!pick.options.length)status.textContent="Chapter list is loading. Wait a moment and reopen this tab.";}
  async function getUrl(){if(!isSupabaseConfigured||!supabase)throw Error("Secure PDF storage is not configured.");const {data:userData,error:userError}=await supabase.auth.getUser();if(userError)throw userError;if(!userData.user)throw Error("Log in to access the private NCERT PDF library.");const filename=PDFS[pick.value];if(!filename)throw Error("No PDF is mapped to this chapter.");const {data,error}=await supabase.storage.from(BUCKET).createSignedUrl(filename,3600);if(error)throw error;if(!data?.signedUrl)throw Error("Could not create a secure PDF link.");return data.signedUrl;}
  async function draw(){if(!doc)return;if(renderTask){try{renderTask.cancel();}catch{}}const page=await doc.getPage(pageNo);const base=page.getViewport({scale:1});const width=Math.max(260,Math.min((wrap.clientWidth||innerWidth)-18,1000));const scale=Math.min(1.8,width/base.width)*Math.min(devicePixelRatio||1,1.5);const vp=page.getViewport({scale});canvas.width=Math.floor(vp.width);canvas.height=Math.floor(vp.height);canvas.style.width=Math.floor(vp.width)+"px";canvas.style.height=Math.floor(vp.height)+"px";renderTask=page.render({canvasContext:ctx,viewport:vp});await renderTask.promise;panel.querySelector(".ne-pdf-nav span").textContent=`Page ${pageNo} / ${doc.numPages}`;panel.querySelector("[data-prev]").disabled=pageNo<=1;panel.querySelector("[data-next]").disabled=pageNo>=doc.numPages;}
  panel.querySelector("[data-open]").addEventListener("click",async()=>{if(busy)return;busy=true;panel.querySelector("[data-open]").disabled=true;status.textContent="Loading secure chapter PDF…";try{doc?.destroy?.();doc=null;const url=await getUrl();const pdfjs=await loadPdfJs();doc=await pdfjs.getDocument({url,disableRange:true,disableStream:true}).promise;pageNo=1;wrap.style.display="block";await draw();status.textContent="PDF opened inside NEET EDGE. Use Previous / Next to read."; }catch(e){doc=null;wrap.style.display="none";status.textContent="PDF open failed: "+(e?.message||"Unknown error");}finally{busy=false;panel.querySelector("[data-open]").disabled=false;}});
  panel.querySelector("[data-download]").addEventListener("click",async()=>{try{status.textContent="Preparing download…";const response=await fetch(await getUrl());if(!response.ok)throw Error("Download HTTP "+response.status);const blob=await response.blob();const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=pick.value.toLowerCase().replace(/[^a-z0-9]+/g,"-")+".pdf";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);status.textContent="Download started."; }catch(e){status.textContent="Download failed: "+e.message;}});
  panel.querySelector("[data-close]").addEventListener("click",()=>{try{renderTask?.cancel();}catch{}doc?.destroy?.();doc=null;wrap.style.display="none";status.textContent="Reader closed.";});
  panel.querySelector("[data-prev]").addEventListener("click",async()=>{if(doc&&pageNo>1){pageNo--;try{await draw();}catch(e){status.textContent=e.message;}}});
  panel.querySelector("[data-next]").addEventListener("click",async()=>{if(doc&&pageNo<doc.numPages){pageNo++;try{await draw();}catch(e){status.textContent=e.message;}}});
  sourceSelect?.addEventListener("change",()=>{sync();doc?.destroy?.();doc=null;wrap.style.display="none";status.textContent="Chapter changed. Tap Open PDF.";});
  sync();if(sourceSelect){new MutationObserver(sync).observe(sourceSelect,{childList:true,subtree:true});}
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
