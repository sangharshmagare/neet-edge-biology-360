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


/* Original NCERT-aligned diagrams, redrawn as teaching schematics (not copied artwork).
   Factual reference: NCERT Biology XI 2026-27, chapters 10 and 14-18; XII, chapters 1 and 5.
   Official catalogue: https://ncert.nic.in/textbook.php */
const detailedDiagram = c => {
 const key=c[0]+"-"+c[1], esc=s=>String(s).replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
 const defs={
 "11-15":{names:["Right atrium","Right ventricle","Pulmonary artery","Lung capillaries","Left atrium","Left ventricle","Aorta"],notes:["Receives deoxygenated blood from venae cavae.","Pumps blood to lungs through pulmonary artery.","Carries deoxygenated blood from right ventricle to lungs.","Gas exchange oxygenates blood.","Receives oxygenated blood from pulmonary veins.","Pumps oxygenated blood into aorta.","Distributes oxygenated blood to systemic tissues."],svg:'<path d="M450 55 C360 5 270 100 315 190 C350 265 450 325 450 325 C450 325 550 265 585 190 C630 100 540 5 450 55Z" fill="#152b45" stroke="#9bb7d8" stroke-width="3"/><path d="M450 70 V305 M330 185 H570" stroke="#8ba4c7" stroke-width="5"/><path d="M345 132 H440 M345 235 H440 M460 132 H555 M460 235 H555" stroke="#fb7185" stroke-width="5" fill="none"/>'},
 "11-16":{names:["Afferent arteriole","Glomerulus","Bowman’s capsule","PCT","Descending limb","Ascending limb","DCT","Collecting duct"],notes:["Blood enters glomerular capillaries.","Capillary tuft; pressure drives ultrafiltration.","Cup-shaped start of nephron; receives filtrate.","Major site of selective reabsorption.","Water leaves filtrate; permeable to water.","Salts move out; relatively impermeable to water.","Further reabsorption and secretion.","Receives fluid and drains towards renal pelvis."],svg:'<path d="M180 125 C205 65 300 65 315 130 C330 190 245 185 240 245 C235 310 350 320 390 255 C425 195 380 155 405 115 C430 65 530 75 535 140 L545 330" fill="none" stroke="#38bdf8" stroke-width="17" stroke-linecap="round"/><ellipse cx="245" cy="112" rx="64" ry="47" fill="#7c3556" stroke="#fda4af" stroke-width="3"/><path d="M210 110 Q245 65 280 110 Q245 155 210 110" fill="none" stroke="#fecdd3" stroke-width="4"/>'},
 "11-17":{names:["Z-line","I-band","A-band","H-zone","M-line","I-band","Z-line"],notes:["Sarcomere boundary; anchors thin filaments.","Thin filaments only; shortens on contraction.","Length of thick filaments; remains constant.","Central thick-filament-only region; narrows on contraction.","Centre of sarcomere.","Thin filaments only; shortens on contraction.","Sarcomere boundary; anchors thin filaments."],svg:'<rect x="85" y="115" width="730" height="130" rx="12" fill="#172b45" stroke="#8aa6d6" stroke-width="2"/><path d="M100 125 V235 M800 125 V235 M250 130 V230 M650 130 V230 M450 120 V240" stroke="#fb7185" stroke-width="5"/><path d="M250 145 H650 M250 215 H650" stroke="#fbbf24" stroke-width="8"/>'},
 "11-18":{names:["Dendrites","Cell body (soma)","Axon hillock","Myelinated axon","Nodes of Ranvier","Axon terminals","Synaptic knobs"],notes:["Receive signals and carry them towards soma.","Contains nucleus and Nissl granules; integrates signals.","Impulse initiation region.","Conducts impulses away from soma; myelin insulates.","Gaps in myelin where action potentials regenerate.","Terminal branches communicate with target cells.","Contain synaptic vesicles with neurotransmitter."],svg:'<g stroke="#67d6ee" stroke-width="5" fill="none" stroke-linecap="round"><path d="M205 190 Q150 130 95 95 M205 190 Q135 190 75 205 M205 190 Q150 250 95 290 M205 190 Q210 110 195 70"/></g><ellipse cx="240" cy="190" rx="65" ry="55" fill="#17415a" stroke="#67d6ee" stroke-width="3"/><circle cx="245" cy="190" r="18" fill="#a78bfa"/><path d="M305 190 H810" stroke="#67d6ee" stroke-width="12" stroke-linecap="round"/><g fill="#365a85" stroke="#a5c8f5" stroke-width="3"><rect x="380" y="166" width="82" height="48" rx="22"/><rect x="500" y="166" width="82" height="48" rx="22"/><rect x="620" y="166" width="82" height="48" rx="22"/><rect x="740" y="166" width="70" height="48" rx="22"/></g><g stroke="#67d6ee" stroke-width="5" fill="none"><path d="M810 190 Q845 145 870 125 M810 190 Q850 190 880 190 M810 190 Q845 235 870 255"/></g>'},
 "12-1":{names:["Egg cell","Synergids (2)","Central cell","Polar nuclei (2)","Antipodals (3)","Micropylar end","Chalazal end"],notes:["Haploid female gamete; fuses with one male gamete to form zygote.","Two cells flanking egg; guide pollen tube entry.","Large central cell containing two polar nuclei.","Fuse with second male gamete to form primary endosperm nucleus.","Three cells at chalazal end.","Pollen tube enters embryo sac through micropyle.","End opposite micropyle; antipodals lie here."],svg:'<path d="M450 60 C330 60 300 150 330 250 C350 330 410 350 450 350 C490 350 550 330 570 250 C600 150 570 60 450 60Z" fill="#142f4b" stroke="#8ab4d8" stroke-width="4"/><g fill="#1d6874" stroke="#67e8f9" stroke-width="2"><ellipse cx="395" cy="295" rx="22" ry="35"/><ellipse cx="450" cy="305" rx="22" ry="35"/><ellipse cx="505" cy="295" rx="22" ry="35"/><ellipse cx="420" cy="95" rx="22" ry="28"/><ellipse cx="480" cy="95" rx="22" ry="28"/></g><ellipse cx="450" cy="245" rx="24" ry="34" fill="#a34b72" stroke="#fda4af" stroke-width="3"/><ellipse cx="450" cy="180" rx="48" ry="34" fill="#8b5cf6" stroke="#c4b5fd" stroke-width="2"/><circle cx="450" cy="171" r="9" fill="#fff"/><circle cx="450" cy="190" r="9" fill="#fff"/>'},
 "12-5":{names:["DNA template","Helicase","Replication fork","Leading strand","Lagging strand","RNA primer","DNA ligase"],notes:["Parental strands separate and act as templates.","Unwinds the double helix at replication fork.","Y-shaped region where parental strands separate.","Synthesised continuously towards the fork.","Synthesised discontinuously as Okazaki fragments.","Provides free 3′-OH for DNA polymerase.","Joins adjacent Okazaki fragments by sealing nicks."],svg:'<path d="M80 100 C180 30 280 170 380 100 S580 30 680 100 S780 170 850 100" fill="none" stroke="#38bdf8" stroke-width="6"/><path d="M80 150 C180 220 280 80 380 150 S580 220 680 150 S780 80 850 150" fill="none" stroke="#a78bfa" stroke-width="6"/><path d="M390 100 L510 35 M390 150 L510 215" stroke="#fbbf24" stroke-width="5" fill="none"/><path d="M510 35 L620 35 M510 215 L620 215" stroke="#34d399" stroke-width="8" fill="none"/><path d="M510 215 l25 -18 M550 215 l25 -18 M590 215 l25 -18" stroke="#fb7185" stroke-width="5"/>'}
 };
 const d=defs[key]; if(!d)return null;
 const positions=[[25,28],[205,28],[385,28],[565,28],[745,28],[205,300],[565,300]];
 const nodes=d.names.map((name,i)=>{const p=positions[i];return '<g class="cd-node" data-index="'+i+'" tabindex="0" role="button" aria-label="'+esc(name)+'"><rect x="'+p[0]+'" y="'+p[1]+'" width="130" height="55" rx="10"/><text x="'+(p[0]+65)+'" y="'+(p[1]+32)+'">'+esc(name)+'</text></g>';}).join("");
 const svg='<svg viewBox="0 0 900 410" role="img" aria-label="'+esc(c[3])+' detailed original biology schematic"><rect x="8" y="8" width="884" height="394" rx="16" fill="#0c1728" stroke="#2e4568"/>'+d.svg+nodes+'<text x="450" y="385" fill="#8fa3bf" font-size="11" text-anchor="middle">NEET EDGE · ORIGINAL STUDY SCHEMATIC · NOT TO SCALE</text></svg>';
 return {svg,labels:d.names.map((label,i)=>({label,desc:d.notes[i]}))};
};
const root = document.getElementById("chapterDiagramLab");
if (root) {
  root.innerHTML = `
  <style>
  .cd-shell{display:grid;gap:12px}.cd-toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .cd-toolbar select{flex:1;min-width:210px;background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:9px;padding:10px}
  .cd-stage{border:1px solid var(--line);border-radius:14px;background:linear-gradient(145deg,#111827,#101323);padding:14px;overflow:hidden}
  .cd-svg-wrap{width:100%;overflow-x:auto;border-radius:12px;background:#0c1322;margin:12px 0}
  .cd-svg-wrap svg{display:block;width:100%;min-width:620px;height:auto}
  .cd-notes{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:9px}
  .cd-note{background:var(--panel2);border:1px solid var(--line);padding:12px;border-radius:10px;font-size:13px;color:var(--muted)}
  .cd-note b{display:block;color:var(--text);margin-bottom:5px}.cd-foot{font-size:11px;color:var(--muted);margin-top:10px}
  .cd-node{cursor:pointer}.cd-node rect{fill:#172a43;stroke:#6385b6;stroke-width:2}.cd-node text{fill:#f1f5ff;font-size:13px;font-weight:700;text-anchor:middle}
  .cd-node .num{fill:#7dd3fc;font-size:11px}.cd-node.active rect{fill:#17436a;stroke:#67e8f9;stroke-width:3}
  .cd-line{stroke:#8aa6d6;stroke-width:3;fill:none;marker-end:url(#cdArrow)}
  @media(max-width:520px){.cd-stage{padding:9px}}
  </style>
  <div class="cd-shell">
    <div class="cd-toolbar"><select id="cdClass" aria-label="Filter diagrams by class"><option value="all">Class 11 + 12</option><option value="11">Class 11</option><option value="12">Class 12</option></select><select id="cdChapter" aria-label="Select chapter diagram"></select></div>
    <div class="cd-stage">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b id="cdTitle">Chapter diagram</b><span class="tag" id="cdCount">1 / 32</span></div>
      <div class="cd-svg-wrap" id="cdDiagram"></div>
      <div class="cd-notes"><div class="cd-note"><b>Selected structure / step</b><span id="cdFocus"></span></div><div class="cd-note"><b>NEET checkpoint</b><span id="cdFact"></span></div></div>
      <div class="cd-foot">Vector-based 2D schematic for concept revision. Tap a labelled block to inspect it. For exact textbook-scale anatomy, cross-check the official NCERT figure.</div>
    </div>
    <div class="cd-toolbar"><button class="ghost sm-btn" id="cdPrev">← Previous</button><button class="ghost sm-btn" id="cdNext">Next diagram →</button></div>
  </div>`;
  const $ = id => root.querySelector("#"+id);
  let current=0;
  const filtered=()=>chapters.map(c=>({c})).filter(x=>$("cdClass").value==="all"||String(x.c[0])===$("cdClass").value);
  const esc=s=>String(s).replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
  function render(){
    const list=filtered(); if(current>=list.length)current=0;
    const c=list[current].c,parts=c[4].split(/\\s*(?:→|·|\\|)\\s*/).filter(Boolean).slice(0,8);
    $("cdCount").textContent=`${current+1} / ${list.length}`;
    $("cdTitle").textContent=`Class ${c[0]} · Chapter ${c[1]}: ${c[2]} — ${c[3]}`;
    $("cdFact").textContent=c[5];
    const detailed=detailedDiagram(c);
    let svg,activeLabels;
    if(detailed){svg=detailed.svg;activeLabels=detailed.labels;}
    else {
      const W=900,H=280,n=parts.length,boxW=Math.min(178,Math.floor(790/Math.max(n,1))-12),gap=n>1?(790-n*boxW)/(n-1):0,start=(W-(n*boxW+(n-1)*gap))/2;
      svg=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c[3])} 2D labelled diagram"><defs><marker id="cdArrow" markerWidth="10" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0 0 L9 4 L0 8" fill="#8aa6d6"/></marker></defs><rect x="8" y="8" width="884" height="264" rx="16" fill="#0d1728" stroke="#2e4568"/>`;
      parts.forEach((p,i)=>{const x=start+i*(boxW+gap),y=92;if(i<n-1)svg+=`<path class="cd-line" d="M${x+boxW+3} 146 H${x+boxW+gap-8}"/>`;svg+=`<g class="cd-node" data-index="${i}" tabindex="0" role="button"><rect x="${x}" y="${y}" width="${boxW}" height="108" rx="13"/><text x="${x+boxW/2}" y="${y+58}">${esc(p)}</text></g>`;});
      svg+=`</svg>`;activeLabels=parts.map(label=>({label,desc:c[5]}));
    }
        $("cdDiagram").innerHTML=svg;
    const nodes=$("cdDiagram").querySelectorAll(".cd-node");
    const selectNode=i=>{nodes.forEach(x=>x.classList.toggle("active",Number(x.dataset.index)===i));$("cdFocus").textContent=activeLabels[i].label+": "+activeLabels[i].desc;};
    nodes.forEach((node,i)=>{node.addEventListener("click",()=>selectNode(i));node.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();selectNode(i);}});});
    if(parts.length)selectNode(0);
    $("cdChapter").replaceChildren(...list.map((x,i)=>{const o=document.createElement("option");o.value=i;o.textContent=`Class ${x.c[0]} · Ch ${x.c[1]} · ${x.c[2]}`;return o;}));$("cdChapter").value=String(current);
  }
  $("cdClass").addEventListener("change",()=>{current=0;render();});
  $("cdChapter").addEventListener("change",()=>{current=Number($("cdChapter").value);render();});
  $("cdPrev").addEventListener("click",()=>{current=(current-1+filtered().length)%filtered().length;render();});
  $("cdNext").addEventListener("click",()=>{current=(current+1)%filtered().length;render();});
  render();
}
