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
#ncertStoragePanel{margin:16px 0;padding:16px;border:1px solid #39334f;border-radius:16px;background:linear-gradient(145deg,#151629,#10131f);color:#f4f2ff}
#ncertStoragePanel .nsp-head,#ncertStoragePanel .nsp-actions,#ncertStoragePanel .nsp-nav{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap}
#ncertStoragePanel h3{margin:0 0 4px;font-size:15px}#ncertStoragePanel p{margin:0;color:#a7abc0;font-size:11px}
#ncertStoragePanel select,#ncertStoragePanel button{min-height:40px;border:1px solid #514276;border-radius:10px;padding:9px 12px;background:#171a29;color:#f5f2ff;font:600 12px system-ui}
#ncertStoragePanel button{background:#754bd2;cursor:pointer}#ncertStoragePanel button:disabled{opacity:.45;cursor:not-allowed}
#ncertStoragePanel .nsp-actions{justify-content:flex-start;margin-top:13px}
#ncertStorageStatus{margin:10px 0;color:#b7b0d1;font-size:11px}
#ncertStorageCanvasWrap{display:none;margin-top:12px;overflow:auto;max-height:78vh;padding:8px;border:1px solid #34384e;border-radius:12px;background:#252638;text-align:center}
#ncertStorageCanvas{display:block;max-width:100%;height:auto;margin:0 auto;background:#fff;box-shadow:0 4px 24px #0008}
#ncertStoragePanel .nsp-nav{justify-content:center;margin-top:10px}
#ncertStoragePanel .nsp-nav span{min-width:90px;text-align:center;color:#c8c2dc;font-size:11px}
@media(max-width:600px){#ncertStoragePanel{padding:12px}#ncertStoragePanel select{width:100%}#ncertStorageCanvasWrap{max-height:70vh}}
`;
document.head.append(style);

let pdfjsPromise;
function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs")
      .then(pdfjs => {
        pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
        return pdfjs;
      });
  }
  return pdfjsPromise;
}

function init() {
  const ncertPage = document.getElementById("ncert");
  const select = document.getElementById("ncertReaderChapterSelect");
  const chapterHost = document.getElementById("chapterList");
  if (!ncertPage || !select || !chapterHost || document.getElementById("ncertStoragePanel")) return false;

  const panel = document.createElement("section");
  panel.id = "ncertStoragePanel";
  panel.innerHTML = `
    <div class="nsp-head">
      <div><h3>NCERT PDF Library · 2026–27</h3><p>All 32 Biology chapter PDFs · Secure in-page reader</p></div>
      <span class="tag">32 PDFs</span>
    </div>
    <div class="nsp-actions">
      <select id="ncertStorageSelect" aria-label="Select NCERT PDF chapter"></select>
      <button type="button" id="ncertStorageOpen">Open PDF</button>
      <button type="button" id="ncertStorageDownload">Download</button>
      <button type="button" id="ncertStorageClose">Close</button>
    </div>
    <div id="ncertStorageStatus" role="status" aria-live="polite">Choose a chapter and tap Open PDF.</div>
    <div id="ncertStorageCanvasWrap">
      <canvas id="ncertStorageCanvas" aria-label="NCERT PDF page"></canvas>
      <div class="nsp-nav">
        <button type="button" id="ncertStoragePrev">Previous</button>
        <span id="ncertStoragePage">Page 0 / 0</span>
        <button type="button" id="ncertStorageNext">Next</button>
      </div>
    </div>`;
  chapterHost.insertAdjacentElement("afterend", panel);

  const pdfSelect = panel.querySelector("#ncertStorageSelect");
  const status = panel.querySelector("#ncertStorageStatus");
  const wrap = panel.querySelector("#ncertStorageCanvasWrap");
  const canvas = panel.querySelector("#ncertStorageCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  let pdfDoc = null, pageNumber = 1, renderTask = null, activeUrl = "", busy = false;

  function chapterName(option) {
    return (option?.textContent || "")
      .replace(/^\s*✓\s*/, "")
      .replace(/^Class\s+\d+\s*·\s*Ch\s*\d+\s*:\s*/i, "")
      .trim();
  }

  function syncChapterOptions() {
    const previous = pdfSelect.value;
    pdfSelect.replaceChildren();
    [...select.options].forEach(option => {
      const name = chapterName(option);
      if (!PDFS[name]) return;
      const item = document.createElement("option");
      item.value = name;
      item.textContent = option.textContent.trim();
      pdfSelect.append(item);
    });
    if (PDFS[previous]) pdfSelect.value = previous;
    if (!pdfSelect.value && pdfSelect.options.length) pdfSelect.selectedIndex = 0;
    if (!pdfSelect.options.length) status.textContent = "Chapter list is loading. Please wait a moment.";
  }

  async function signedPdfUrl() {
    if (!isSupabaseConfigured || !supabase) throw new Error("Secure PDF storage is not configured.");
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error("Log in to access the NCERT PDF library.");
    const name = pdfSelect.value;
    const filename = PDFS[name];
    if (!filename) throw new Error("PDF not mapped for " + (name || "this chapter") + ".");
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(filename, 3600);
    if (error) throw error;
    if (!data?.signedUrl) throw new Error("Secure PDF link was not created.");
    return data.signedUrl;
  }

  async function renderPage() {
    if (!pdfDoc) return;
    if (renderTask) { try { renderTask.cancel(); } catch {} }
    const page = await pdfDoc.getPage(pageNumber);
    const base = page.getViewport({ scale: 1 });
    const maxWidth = Math.max(280, Math.min(wrap.clientWidth - 18, 1100));
    const scale = Math.min(2.2, Math.max(0.7, maxWidth / base.width)) * Math.min(window.devicePixelRatio || 1, 1.6);
    const viewport = page.getViewport({ scale });
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.width = Math.floor(viewport.width) + "px";
    canvas.style.height = Math.floor(viewport.height) + "px";
    renderTask = page.render({ canvasContext: ctx, viewport });
    await renderTask.promise;
    panel.querySelector("#ncertStoragePage").textContent = "Page " + pageNumber + " / " + pdfDoc.numPages;
    panel.querySelector("#ncertStoragePrev").disabled = pageNumber <= 1;
    panel.querySelector("#ncertStorageNext").disabled = pageNumber >= pdfDoc.numPages;
  }

  async function openPdf() {
    if (busy) return;
    busy = true;
    panel.querySelector("#ncertStorageOpen").disabled = true;
    status.textContent = "Checking student session and loading secure PDF…";
    try {
      pdfDoc = null; activeUrl = "";
      const url = await signedPdfUrl();
      activeUrl = url;
      const pdfjs = await loadPdfJs();
      const task = pdfjs.getDocument({ url, withCredentials: false, disableRange: false, disableStream: false });
      pdfDoc = await task.promise;
      pageNumber = 1;
      wrap.style.display = "block";
      await renderPage();
      status.textContent = "PDF opened inside NEET EDGE. Use Previous / Next to turn pages.";
    } catch (error) {
      pdfDoc = null;
      wrap.style.display = "none";
      status.textContent = "Could not open PDF: " + (error?.message || "Unknown error") + ". Check internet and login, then retry.";
    } finally {
      busy = false;
      panel.querySelector("#ncertStorageOpen").disabled = false;
    }
  }

  panel.querySelector("#ncertStorageOpen").addEventListener("click", openPdf);
  panel.querySelector("#ncertStorageDownload").addEventListener("click", async () => {
    try {
      status.textContent = "Preparing secure download…";
      const url = await signedPdfUrl();
      const response = await fetch(url);
      if (!response.ok) throw new Error("Download failed (" + response.status + ").");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = pdfSelect.value.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".pdf";
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
      status.textContent = "PDF downloaded. You are still on NEET EDGE.";
    } catch (error) {
      status.textContent = "Download failed: " + (error?.message || "Please retry.");
    }
  });
  panel.querySelector("#ncertStorageClose").addEventListener("click", () => {
    if (renderTask) { try { renderTask.cancel(); } catch {} }
    pdfDoc?.destroy?.(); pdfDoc = null; activeUrl = "";
    wrap.style.display = "none";
    status.textContent = "PDF reader closed.";
  });
  panel.querySelector("#ncertStoragePrev").addEventListener("click", async () => {
    if (!pdfDoc || pageNumber <= 1) return;
    pageNumber--; try { await renderPage(); } catch (e) { status.textContent = e.message; }
  });
  panel.querySelector("#ncertStorageNext").addEventListener("click", async () => {
    if (!pdfDoc || pageNumber >= pdfDoc.numPages) return;
    pageNumber++; try { await renderPage(); } catch (e) { status.textContent = e.message; }
  });
  select.addEventListener("change", () => {
    syncChapterOptions();
    if (pdfDoc) { pdfDoc.destroy?.(); pdfDoc = null; wrap.style.display = "none"; }
    status.textContent = "Chapter changed. Tap Open PDF.";
  });
  syncChapterOptions();
  const observer = new MutationObserver(() => syncChapterOptions());
  observer.observe(select, { childList: true, subtree: true });
  return true;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    if (!init()) {
      const observer = new MutationObserver(() => { if (init()) observer.disconnect(); });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  });
} else if (!init()) {
  const observer = new MutationObserver(() => { if (init()) observer.disconnect(); });
  observer.observe(document.body, { childList: true, subtree: true });
}

// Prevent ordinary external links from navigating away from the learning app.
document.addEventListener("click", event => {
  const link = event.target.closest?.("a[href]");
  if (!link) return;
  const href = link.getAttribute("href") || "";
  if (!href || href.startsWith("#") || href.startsWith("blob:") || href.startsWith("data:")) return;
  let destination;
  try { destination = new URL(href, location.href); } catch { return; }
  if (destination.origin === location.origin) return;
  event.preventDefault();
  event.stopPropagation();
  const status = document.getElementById("ncertStorageStatus");
  if (status) status.textContent = "External navigation is disabled. Continue studying inside NEET EDGE.";
}, true);
