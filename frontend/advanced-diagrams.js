(() => {
  const root = document.getElementById("chapterDiagramLab");
  if (!root) return;
  const $ = id => root.querySelector("#" + id);
  const diagrams = {
    "Class 11 · Ch 15": {
      title: "Human heart · Four chambers and double circulation",
      labels: ["Right atrium","Right ventricle","Pulmonary artery","Lungs","Pulmonary veins","Left atrium","Left ventricle","Aorta"],
      notes: [
        "Receives deoxygenated blood from the venae cavae.",
        "Pumps deoxygenated blood to the lungs through the pulmonary artery.",
        "Carries deoxygenated blood from the right ventricle to the lungs.",
        "Gas exchange occurs in pulmonary capillaries; blood becomes oxygenated.",
        "Return oxygenated blood from the lungs to the left atrium.",
        "Receives oxygenated blood from pulmonary veins.",
        "Pumps oxygenated blood into systemic circulation.",
        "Carries oxygenated blood from the left ventricle to the body."
      ],
      svg: '<path d="M450 78 C370 20 275 78 300 165 C320 235 400 255 450 285 C500 255 580 235 600 165 C625 78 530 20 450 78Z" fill="#13243a" stroke="#8aa6d6" stroke-width="4"/><path d="M450 82V270 M310 160H590" stroke="#8aa6d6" stroke-width="3"/><rect x="330" y="105" width="105" height="48" rx="12" fill="#183d57" stroke="#38bdf8" stroke-width="2"/><rect x="465" y="105" width="105" height="48" rx="12" fill="#4a2638" stroke="#fb7185" stroke-width="2"/><rect x="330" y="175" width="105" height="48" rx="12" fill="#183d57" stroke="#38bdf8" stroke-width="2"/><rect x="465" y="175" width="105" height="48" rx="12" fill="#4a2638" stroke="#fb7185" stroke-width="2"/><g fill="#f1f5ff" font-size="13" text-anchor="middle"><text x="382" y="134">Right atrium</text><text x="517" y="134">Left atrium</text><text x="382" y="204">Right ventricle</text><text x="517" y="204">Left ventricle</text></g><path d="M382 175V153 M517 175V153" stroke="#dbeafe" stroke-width="3"/><text x="450" y="24" fill="#cbd5e1" font-size="14" text-anchor="middle">Deoxygenated blood → lungs → oxygenated blood</text>'
    },
    "Class 11 · Ch 16": {
      title: "Nephron · Functional unit of kidney",
      labels: ["Afferent arteriole","Glomerulus","Bowman's capsule","PCT","Descending limb","Ascending limb","DCT","Collecting duct"],
      notes: [
        "Brings blood into the glomerular capillary tuft.",
        "Ultrafiltration of blood occurs across the glomerular filtration barrier.",
        "Cup-shaped structure that receives the filtrate.",
        "Major site of selective reabsorption.",
        "Water leaves the filtrate as it descends into the medulla.",
        "Relatively impermeable to water; salts move out of the tubular fluid.",
        "Further selective reabsorption and tubular secretion occur here.",
        "Receives fluid from nephrons and carries it towards the renal pelvis."
      ],
      svg: '<ellipse cx="300" cy="135" rx="66" ry="48" fill="#17364a" stroke="#38bdf8" stroke-width="4"/><path d="M300 135 C355 60 430 65 475 95 C520 125 475 160 445 175 C400 198 420 245 465 250 C505 255 530 230 545 205" fill="none" stroke="#fbbf24" stroke-width="12" stroke-linecap="round"/><path d="M465 250 C420 275 410 300 450 308 C495 318 535 285 545 205" fill="none" stroke="#38bdf8" stroke-width="12" stroke-linecap="round"/><path d="M545 205 C585 175 610 205 610 245 V285" fill="none" stroke="#a78bfa" stroke-width="12" stroke-linecap="round"/><path d="M240 135 C205 100 185 92 160 98" fill="none" stroke="#fb7185" stroke-width="7"/><text x="300" y="140" fill="#f1f5ff" font-size="14" text-anchor="middle">Glomerulus</text><text x="450" y="55" fill="#cbd5e1" font-size="14">PCT</text><text x="475" y="295" fill="#cbd5e1" font-size="14">Loop of Henle</text><text x="620" y="290" fill="#cbd5e1" font-size="14">DCT / Collecting</text>'
    },
    "Class 11 · Ch 11": {
      title: "Chloroplast · Membrane system and stroma",
      labels: ["Outer membrane","Inner membrane","Stroma","Granum","Thylakoid","Stroma lamella","Starch granule","Ribosomes"],
      notes: [
        "Outermost membrane of the chloroplast envelope.",
        "Inner envelope membrane surrounding the stroma.",
        "Fluid matrix; Calvin-cycle enzymes, DNA and ribosomes are present here.",
        "A stack of flattened thylakoids.",
        "Membrane sac containing photosynthetic pigments and electron carriers.",
        "Membrane connecting grana.",
        "Storage inclusion within the chloroplast.",
        "Small particles present in the stroma."
      ],
      svg: '<ellipse cx="450" cy="165" rx="330" ry="112" fill="#173b34" stroke="#a3e635" stroke-width="5"/><ellipse cx="450" cy="165" rx="315" ry="98" fill="#1b493d" stroke="#bef264" stroke-width="3"/><g fill="#4ade80" stroke="#bbf7d0" stroke-width="2"><rect x="250" y="105" width="24" height="105" rx="10"/><rect x="262" y="105" width="24" height="105" rx="10"/><rect x="274" y="105" width="24" height="105" rx="10"/><rect x="540" y="105" width="24" height="105" rx="10"/><rect x="552" y="105" width="24" height="105" rx="10"/><rect x="564" y="105" width="24" height="105" rx="10"/></g><path d="M286 160 C360 75 465 85 540 160 M286 180 C360 255 465 245 540 180" fill="none" stroke="#86efac" stroke-width="5"/><ellipse cx="420" cy="120" rx="25" ry="13" fill="#d97706"/><g fill="#d1fae5"><circle cx="360" cy="175" r="4"/><circle cx="390" cy="205" r="4"/><circle cx="470" cy="190" r="4"/><circle cx="490" cy="115" r="4"/></g><text x="450" y="165" fill="#f1f5ff" font-size="18" text-anchor="middle">Stroma</text>'
    },
    "Class 12 · Ch 1": {
      title: "Angiosperm embryo sac · Typical 7-celled, 8-nucleate organisation",
      labels: ["Antipodals (3)","Central cell","Two polar nuclei","Egg cell","Synergids (2)","Micropylar end","Chalazal end","Pollen tube"],
      notes: [
        "Three cells at the chalazal end of the typical mature embryo sac.",
        "One large central cell occupies most of the embryo sac.",
        "The central cell contains two polar nuclei before triple fusion.",
        "Female gamete positioned at the micropylar end.",
        "Two synergids flank the egg; the filiform apparatus helps guide pollen tube entry.",
        "Opening through which the pollen tube usually enters.",
        "End opposite the micropyle, bearing antipodals.",
        "Delivers two male gametes into the embryo sac."
      ],
      svg: '<path d="M450 55 C330 55 300 115 310 185 C320 255 375 278 450 278 C525 278 580 255 590 185 C600 115 570 55 450 55Z" fill="#1b3b31" stroke="#86efac" stroke-width="4"/><g fill="#244d3e" stroke="#bbf7d0" stroke-width="2"><ellipse cx="450" cy="115" rx="34" ry="22"/><ellipse cx="405" cy="160" rx="26" ry="18"/><ellipse cx="495" cy="160" rx="26" ry="18"/><ellipse cx="450" cy="205" rx="55" ry="42"/><ellipse cx="450" cy="252" rx="23" ry="13"/><ellipse cx="400" cy="252" rx="20" ry="12"/><ellipse cx="500" cy="252" rx="20" ry="12"/></g><g fill="#fbbf24"><circle cx="440" cy="205" r="7"/><circle cx="460" cy="205" r="7"/><circle cx="450" cy="252" r="6"/></g><path d="M450 10V75" stroke="#f472b6" stroke-width="5" stroke-linecap="round"/><circle cx="450" cy="75" r="6" fill="#f472b6"/><text x="450" y="35" fill="#cbd5e1" font-size="14" text-anchor="middle">Pollen tube enters at micropyle</text><text x="450" y="300" fill="#cbd5e1" font-size="14" text-anchor="middle">Chalazal end</text>'
    }
  };
  const render = () => {
    const chapter = $("cdChapter");
    if (!chapter || !chapter.options.length) return;
    const selected = chapter.options[chapter.selectedIndex]?.textContent || "";
    const key = selected.match(/Class (11|12) · Ch (\\d+)/);
    if (!key) return;
    const d = diagrams["Class " + key[1] + " · Ch " + key[2]];
    if (!d) return;
    const palette = '<defs><marker id="advArrow" markerWidth="10" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0 0 L9 4 L0 8" fill="#8aa6d6"/></marker></defs>';
    let svg = '<svg viewBox="0 0 900 340" role="img" aria-label="' + d.title + '" style="display:block;width:100%;min-width:620px;height:auto"><rect x="8" y="8" width="884" height="324" rx="16" fill="#0d1728" stroke="#2e4568"/>' + palette + '<text x="450" y="25" fill="#a9c7f4" font-size="13" text-anchor="middle">NEET EDGE · ' + d.title + '</text>' + d.svg;
    d.labels.forEach((label, i) => {
      const x = 18 + (i % 4) * 220, y = 42 + Math.floor(i / 4) * 132;
      svg += '<g class="cd-node" data-adv-index="' + i + '" tabindex="0" role="button" style="cursor:pointer"><rect x="' + x + '" y="' + y + '" width="202" height="34" rx="8" fill="#172a43" fill-opacity=".96" stroke="#6385b6"/><text x="' + (x + 101) + '" y="' + (y + 22) + '" fill="#f1f5ff" font-size="12" text-anchor="middle">' + label + '</text></g>';
    });
    svg += '</svg>';
    $("cdDiagram").innerHTML = svg;
    $("cdTitle").textContent = d.title;
    $("cdFact").textContent = "NCERT-aligned schematic. Compare each label with the source figure before treating it as a scale drawing.";
    const nodes = $("cdDiagram").querySelectorAll("[data-adv-index]");
    const select = i => {
      nodes.forEach(n => n.classList.toggle("active", Number(n.dataset.advIndex) === i));
      $("cdFocus").textContent = d.labels[i] + ": " + d.notes[i];
    };
    nodes.forEach((node, i) => {
      node.addEventListener("click", () => select(i));
      node.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(i); } });
    });
    select(0);
  };
  const classSelect = $("cdClass"), chapterSelect = $("cdChapter");
  if (chapterSelect) {
    new MutationObserver(render).observe(chapterSelect, { childList: true });
    chapterSelect.addEventListener("change", render);
  }
  if (classSelect) classSelect.addEventListener("change", () => setTimeout(render, 0));
  ["cdPrev","cdNext"].forEach(id => { const el = $(id); if (el) el.addEventListener("click", () => setTimeout(render, 0)); });
  setTimeout(render, 0);
  setTimeout(render, 150);
})();