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

const styles = `
#ncertStoragePanel{margin:14px 0;padding:18px;border:1px solid #34304c;border-radius:16px;background:linear-gradient(145deg,#151629,#10131f);color:#f4f2ff}
#ncertStoragePanel .nsp-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
#ncertStoragePanel h3{margin:0 0 4px;font-size:15px}
#ncertStoragePanel p{margin:0;color:#a7abc0;font-size:11px}
#ncertStoragePanel .nsp-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:13px}
#ncertStoragePanel button{border:1px solid #514276;border-radius:10px;padding:9px 13px;background:#754bd2;color:#fff;font-weight:700;font-size:11px;cursor:pointer}
#ncertStoragePanel button.secondary{background:#171a29;border-color:#34384e;color:#ded9f2}
#ncertStorageFrame{width:100%;height:min(75vh,850px);margin-top:14px;border:1px solid #34384e;border-radius:12px;background:#fff}
#ncertStorageStatus{margin-top:10px;color:#b7b0d1;font-size:11px}
`;
const style = document.createElement("style");
style.textContent = styles;
document.head.append(style);

function init() {
  const select = document.getElementById("learningChapterSelect");
  const host = document.getElementById("learningChapterList");
  if (!select || !host || document.getElementById("ncertStoragePanel")) return false;

  const panel = document.createElement("section");
  panel.id = "ncertStoragePanel";
  panel.innerHTML = `
    <div class="nsp-head">
      <div><h3>NCERT PDF Library</h3><p>Supabase Storage · Chapter-wise PDF reader</p></div>
      <span class="tag" id="ncertStorageBadge">32 PDFs</span>
    </div>
    <div class="nsp-actions">
      <button type="button" id="ncertStorageOpen">Open selected chapter PDF</button>
      <button type="button" class="secondary" id="ncertStorageDownload">Download PDF</button>
      <button type="button" class="secondary" id="ncertStorageClose">Close reader</button>
    </div>
    <div id="ncertStorageStatus" role="status">Select a chapter, then open its PDF.</div>
    <iframe id="ncertStorageFrame" title="NCERT chapter PDF reader" hidden></iframe>`;
  host.parentNode.insertBefore(panel, host);

  const frame = panel.querySelector("#ncertStorageFrame");
  const status = panel.querySelector("#ncertStorageStatus");
  let activeUrl = "";

  function selectedChapter() {
    const option = select.options[select.selectedIndex];
    return (option?.textContent || "")
      .replace(/^\\s*✓\\s*/, "")
      .replace(/^Class\\s+\\d+\\s*·\\s*Ch\\s*\\d+\\s*:\\s*/i, "")
      .trim();
  }

  async function getPdfUrl() {
    if (!isSupabaseConfigured || !supabase) throw new Error("Supabase configuration is missing.");
    const userResult = await supabase.auth.getUser();
    if (userResult.error) throw userResult.error;
    if (!userResult.data.user) throw new Error("Please log in to read NCERT PDFs.");
    const chapter = selectedChapter();
    const filename = PDFS[chapter];
    if (!filename) throw new Error("A PDF mapping was not found for this chapter: " + chapter);
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(filename, 3600);
    if (error) throw error;
    if (!data?.signedUrl) throw new Error("Supabase did not return a PDF URL.");
    return data.signedUrl;
  }

  panel.querySelector("#ncertStorageOpen").addEventListener("click", async () => {
    status.textContent = "Loading secure PDF link…";
    try {
      activeUrl = await getPdfUrl();
      frame.src = activeUrl;
      frame.hidden = false;
      status.textContent = "PDF ready. Secure link expires in 1 hour.";
    } catch (error) {
      status.textContent = error.message || "Could not open this PDF.";
    }
  });

  panel.querySelector("#ncertStorageDownload").addEventListener("click", async () => {
    status.textContent = "Preparing download…";
    try {
      activeUrl = await getPdfUrl();
      const response = await fetch(activeUrl);
      if (!response.ok) throw new Error("PDF download failed (" + response.status + ").");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = selectedChapter().replace(/[^a-z0-9]+/gi, "-").toLowerCase() + ".pdf";
      link.hidden = true;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
      status.textContent = "PDF downloaded without leaving NEET EDGE.";
    } catch (error) {
      status.textContent = error.message || "Could not download this PDF.";
    }
  });

  panel.querySelector("#ncertStorageClose").addEventListener("click", () => {
    frame.removeAttribute("src");
    frame.hidden = true;
    activeUrl = "";
    status.textContent = "Reader closed.";
  });

  select.addEventListener("change", () => {
    frame.removeAttribute("src");
    frame.hidden = true;
    activeUrl = "";
    status.textContent = "Chapter changed. Open the selected chapter PDF.";
  });
  return true;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    if (!init()) {
      const observer = new MutationObserver(() => {
        if (init()) observer.disconnect();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  });
} else if (!init()) {
  const observer = new MutationObserver(() => {
    if (init()) observer.disconnect();
  });
  observer.observe(document.body, { childList: true, subtree: true });
}


// Keep students inside NEET EDGE: block ordinary links that navigate to another website.
// Authentication is handled separately by Supabase and returns to this same app URL.
document.addEventListener("click", (event) => {
  const link = event.target.closest?.("a[href]");
  if (!link) return;
  const href = link.getAttribute("href") || "";
  if (!href || href.startsWith("#") || href.startsWith("blob:") || href.startsWith("data:")) return;
  let destination;
  try { destination = new URL(href, window.location.href); } catch { return; }
  if (destination.origin === window.location.origin) return;
  event.preventDefault();
  event.stopPropagation();
  const status = document.getElementById("ncertStorageStatus");
  if (status) {
    status.textContent = "External navigation is disabled. You can continue studying inside NEET EDGE.";
  } else {
    let notice = document.getElementById("neetEdgeNavigationNotice");
    if (!notice) {
      notice = document.createElement("div");
      notice.id = "neetEdgeNavigationNotice";
      notice.setAttribute("role", "status");
      notice.style.cssText = "position:fixed;z-index:99999;left:50%;bottom:22px;transform:translateX(-50%);max-width:calc(100vw - 28px);padding:12px 16px;border:1px solid #514276;border-radius:12px;background:#171329;color:#f4f0ff;box-shadow:0 12px 35px #0009;font:600 12px/1.5 system-ui;text-align:center";
      document.body.append(notice);
    }
    notice.textContent = "External navigation is disabled. Continue studying inside NEET EDGE.";
    notice.hidden = false;
    window.clearTimeout(window.__neetEdgeNoticeTimer);
    window.__neetEdgeNoticeTimer = window.setTimeout(() => { notice.hidden = true; }, 3200);
  }
}, true);
