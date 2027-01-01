const chapters = [
[11,1,"The Living World","Taxonomic hierarchy","Species → Genus → Family → Order → Class → Phylum / Division → Kingdom","Species is the basic unit; each higher taxon contains related lower taxa."],
[11,2,"Biological Classification","Five-kingdom classification","Monera · Protista · Fungi · Plantae · Animalia","Whittaker (1969); compare cell type, organisation, nutrition, reproduction and phylogeny."],
[11,3,"Plant Kingdom","Plant life-cycle patterns","Haplontic · Diplontic · Haplo-diplontic","Track dominant phase and the position of meiosis in each life cycle."],
[11,4,"Animal Kingdom","Chordate body plan","Notochord · Dorsal hollow nerve cord · Pharyngeal gill slits · Post-anal tail","Chordate characters occur at least during some stage of development."],
[11,5,"Morphology of Flowering Plants","Flower parts and floral formula","Calyx → Corolla → Androecium → Gynoecium","Identify whorls from outside to inside; connect ovary position with flower type."],
[11,6,"Anatomy of Flowering Plants","Root and stem tissue organisation","Epidermis → Cortex → Endodermis → Pericycle → Vascular tissues","Compare dicot and monocot root/stem sections; note vascular bundle arrangement."],
[11,7,"Structural Organisation in Animals","Animal tissues overview","Epithelial · Connective · Muscular · Neural","Relate tissue structure to function and typical location."],
[11,8,"Cell: The Unit of Life","Eukaryotic cell and organelles","Plasma membrane · Nucleus · ER · Golgi · Mitochondria · Plastids","Compare prokaryotic/eukaryotic cells and plant/animal cells."],
[11,9,"Biomolecules","Protein structure and enzyme action","Amino acids → Polypeptide → Protein; Enzyme + Substrate → Product","Peptide bonds join amino acids; enzymes lower activation energy."],
[11,10,"Cell Cycle and Cell Division","Mitosis and meiosis sequence","Interphase → Prophase → Metaphase → Anaphase → Telophase","Meiosis I is reductional; meiosis II is equational."],
[11,11,"Photosynthesis in Higher Plants","Light reaction and Calvin cycle","Light → ATP + NADPH; CO₂ → 3-PGA → G3P → Carbohydrate","Light reactions occur in thylakoids; Calvin cycle in stroma."],
[11,12,"Respiration in Plants","Aerobic respiration pathway","Glycolysis → Pyruvate oxidation → Krebs cycle → ETS","Glycolysis occurs in cytosol; Krebs cycle in matrix; ETS on inner mitochondrial membrane."],
[11,13,"Plant Growth and Development","Plant growth regulators","Auxin · Gibberellin · Cytokinin · ABA · Ethylene","Compare major physiological effects and classic examples."],
[11,14,"Breathing and Exchange of Gases","Human respiratory pathway","Nostrils → Pharynx → Larynx → Trachea → Bronchi → Bronchioles → Alveoli","Gas exchange occurs across the thin respiratory membrane of alveoli."],
[11,15,"Body Fluids and Circulation","Human heart blood-flow route","Venae cavae → RA → RV → Pulmonary artery → Lungs → LA → LV → Aorta","Trace deoxygenated and oxygenated blood separately; valves prevent backflow."],
[11,16,"Excretory Products and Their Elimination","Nephron and urine formation","Glomerulus → PCT → Loop of Henle → DCT → Collecting duct","Filtration, selective reabsorption and tubular secretion form urine."],
[11,17,"Locomotion and Movement","Sarcomere organisation","Z-line | I-band | A-band (H-zone, M-line) | I-band | Z-line","During contraction I-band and H-zone shorten; A-band remains constant."],
[11,18,"Neural Control and Coordination","Neuron and impulse direction","Dendrites → Cell body → Axon → Axon terminals","At a chemical synapse, neurotransmitter crosses the synaptic cleft."],
[11,19,"Chemical Coordination and Integration","Endocrine control map","Hypothalamus → Pituitary → Target endocrine glands","Hormones act on target cells with appropriate receptors; feedback regulates secretion."],
[12,1,"Sexual Reproduction in Flowering Plants","Embryo sac and double fertilisation","Egg + one male gamete → Zygote; Polar nuclei + second male gamete → PEN","Mature embryo sac is typically 7-celled and 8-nucleate."],
[12,2,"Human Reproduction","Spermatogenesis and menstrual cycle","Spermatogonia → Primary spermatocyte → Secondary spermatocyte → Spermatid → Spermatozoa","Relate FSH, LH, testosterone, estrogen and progesterone to reproductive events."],
[12,3,"Reproductive Health","Assisted reproductive technologies","IVF-ET · ZIFT · IUT · GIFT · ICSI · AI / IUI","Know what is transferred and the site of transfer in each technique."],
[12,4,"Principles of Inheritance and Variation","Monohybrid and dihybrid crosses","P: Aa × Aa → F₂ genotypes 1:2:1; phenotype 3:1","Use a Punnett square; independent assortment gives 9:3:3:1 under stated conditions."],
[12,5,"Molecular Basis of Inheritance","DNA replication and central dogma","DNA → DNA; DNA → RNA → Protein","Replication is semiconservative; transcription makes RNA; translation makes polypeptide."],
[12,6,"Evolution","Hardy–Weinberg equilibrium","p² + 2pq + q² = 1; p + q = 1","Allele and genotype frequencies remain constant in an ideal population."],
[12,7,"Human Health and Disease","Immune response overview","Antigen → B cell / T cell response → Antibodies / Cell-mediated response","Distinguish innate and acquired immunity; primary and secondary responses."],
[12,8,"Microbes in Human Welfare","Sewage treatment and biogas","Primary treatment → Secondary treatment → Activated sludge → Anaerobic digester","Microbes reduce organic load; methanogens produce biogas."],
[12,9,"Biotechnology: Principles and Processes","Recombinant DNA workflow","Isolation → Restriction digestion → Ligation → Host transfer → Selection → Expression","Restriction enzymes cut DNA; ligase joins fragments; vectors carry inserts."],
[12,10,"Biotechnology and its Applications","Bt crop and RNA interference","Gene / dsRNA → Target-specific effect → Pest control","Bt toxin is produced as inactive protoxin and activated in the insect gut."],
[12,11,"Organisms and Populations","Population growth curves","Exponential: J-curve; Logistic: S-curve","Logistic growth approaches carrying capacity (K)."],
[12,12,"Ecosystem","Energy flow and ecological pyramids","Producers → Primary consumers → Secondary consumers → Tertiary consumers","Energy flow is unidirectional; only a fraction passes to the next trophic level."],
[12,13,"Biodiversity and Conservation","Species-area relationship and conservation","In-situ: national parks / sanctuaries; Ex-situ: zoos / botanical gardens","Species richness generally increases with area; conservation protects biodiversity."]
];

const root = document.getElementById("chapterDiagramLab");
if (root) {
  root.innerHTML = `
  <style>
  .cd-shell{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
  .cd-toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .cd-toolbar select{flex:1;min-width:210px;background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:9px;padding:10px}
  .cd-stage{border:1px solid var(--line);border-radius:14px;background:linear-gradient(145deg,#111827,#101323);padding:16px;overflow:hidden}
  .cd-flow{display:flex;align-items:stretch;justify-content:center;gap:8px;flex-wrap:wrap;margin:16px 0}
  .cd-node{flex:1 1 120px;min-width:105px;max-width:220px;padding:13px 10px;text-align:center;border:1px solid #526080;border-radius:11px;background:#19243a;color:#e5edff;font-weight:750;font-size:13px;display:flex;align-items:center;justify-content:center;min-height:64px}
  .cd-arrow{align-self:center;color:#93a4c8;font-size:20px;font-weight:900}
  .cd-node.active{border-color:#60a5fa;background:#1e3a5f;box-shadow:0 0 0 2px #60a5fa22}
  .cd-notes{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:9px}
  .cd-note{background:var(--panel2);border:1px solid var(--line);padding:12px;border-radius:10px;font-size:13px;color:var(--muted)}
  .cd-note b{display:block;color:var(--text);margin-bottom:5px}
  .cd-foot{font-size:11px;color:var(--muted);margin-top:10px}
  @media(max-width:520px){.cd-stage{padding:11px}.cd-node{flex-basis:42%;font-size:12px}.cd-arrow{display:none}}
  </style>
  <div class="cd-shell">
    <div class="cd-toolbar">
      <select id="cdClass" aria-label="Filter diagrams by class"><option value="all">Class 11 + 12</option><option value="11">Class 11</option><option value="12">Class 12</option></select>
      <select id="cdChapter" aria-label="Select chapter diagram"></select>
    </div>
    <div class="cd-stage">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b id="cdTitle">Chapter diagram</b><span class="tag" id="cdCount">1 / 32</span></div>
      <div id="cdDiagram" class="cd-flow"></div>
      <div class="cd-notes">
        <div class="cd-note"><b>Diagram focus</b><span id="cdFocus"></span></div>
        <div class="cd-note"><b>NEET checkpoint</b><span id="cdFact"></span></div>
      </div>
      <div class="cd-foot">Schematic revision diagrams based on core NCERT concepts. Use the NCERT textbook figure for exact anatomical proportions and fine labels.</div>
    </div>
    <div class="cd-toolbar"><button class="ghost sm-btn" id="cdPrev">← Previous</button><button class="ghost sm-btn" id="cdNext">Next diagram →</button></div>
  </div>`;
  const $ = id => root.querySelector("#"+id);
  let current = 0;
  const filtered = () => chapters.map((c,i)=>({c,i})).filter(x=>$("cdClass").value==="all"||String(x.c[0])===$("cdClass").value);
  function render(){
    const list=filtered(); if(current>=list.length) current=0;
    const {c,i}=list[current]; $("cdCount").textContent=`${current+1} / ${list.length}`;
    $("cdTitle").textContent=`Class ${c[0]} · Chapter ${c[1]}: ${c[2]} — ${c[3]}`;
    $("cdFocus").textContent=c[5]; $("cdFact").textContent=c[4];
    const parts=c[4].split(/\s*(?:→|·|\|)\s*/).filter(Boolean);
    $("cdDiagram").replaceChildren();
    parts.forEach((part,n)=>{
      const node=document.createElement("div"); node.className="cd-node"; node.textContent=part; node.title=c[5];
      node.addEventListener("click",()=>{root.querySelectorAll(".cd-node").forEach(x=>x.classList.remove("active"));node.classList.add("active");$("cdFocus").textContent=part+" — "+c[5];});
      $("cdDiagram").append(node);
      if(n<parts.length-1){const arrow=document.createElement("span");arrow.className="cd-arrow";arrow.textContent="→";$("cdDiagram").append(arrow);}
    });
    $("cdChapter").replaceChildren(...list.map((x,n)=>{const o=document.createElement("option");o.value=n;o.textContent=`Class ${x.c[0]} · Ch ${x.c[1]} · ${x.c[2]}`;return o;}));
    $("cdChapter").value=String(current);
  }
  $("cdClass").addEventListener("change",()=>{current=0;render();});
  $("cdChapter").addEventListener("change",()=>{current=Number($("cdChapter").value);render();});
  $("cdPrev").addEventListener("click",()=>{current=(current-1+filtered().length)%filtered().length;render();});
  $("cdNext").addEventListener("click",()=>{current=(current+1)%filtered().length;render();});
  render();
}
