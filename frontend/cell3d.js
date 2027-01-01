const root = document.getElementById("cell3dApp");
if (root) {
  const organelles = [
    {id:"nucleus",name:"Nucleus",part:"Control centre",structure:"Usually the largest cell organelle; bounded by a double membrane called the nuclear envelope. It contains chromatin and a nucleolus.",function:"Stores hereditary information (DNA) and regulates cellular activities. The nucleolus is the site of rRNA synthesis and ribosome assembly.",neet:"The nuclear envelope has pores that regulate exchange between nucleus and cytoplasm."},
    {id:"nucleolus",name:"Nucleolus",part:"Inside nucleus",structure:"A dense, non-membranous region within the nucleus.",function:"Synthesises rRNA and helps assemble ribosomal subunits.",neet:"It disappears during cell division and reappears when the nucleus reforms."},
    {id:"mitochondria",name:"Mitochondrion",part:"Energy production",structure:"A double-membrane organelle. The inner membrane forms folds called cristae; the inner compartment is the matrix.",function:"Site of aerobic respiration and ATP synthesis.",neet:"It contains its own DNA and ribosomes and is semi-autonomous."},
    {id:"rough-er",name:"Rough ER",part:"Protein synthesis",structure:"Membranous cisternae with ribosomes attached to the cytosolic surface.",function:"Synthesises and helps process proteins destined for secretion, membranes or certain organelles.",neet:"Ribosomes make the ER appear rough under an electron microscope."},
    {id:"smooth-er",name:"Smooth ER",part:"Lipid synthesis",structure:"A network of membrane tubules without attached ribosomes.",function:"Involved in lipid synthesis and detoxification; functions vary by cell type.",neet:"Unlike rough ER, its surface lacks ribosomes."},
    {id:"golgi",name:"Golgi apparatus",part:"Packaging centre",structure:"Stacks of flattened, membrane-bound sacs called cisternae, with cis and trans faces.",function:"Modifies, sorts and packages proteins and lipids into vesicles.",neet:"The cis face is generally the receiving face; the trans face dispatches materials."},
    {id:"lysosome",name:"Lysosome",part:"Intracellular digestion",structure:"Single-membrane vesicles containing hydrolytic enzymes that work best at acidic pH.",function:"Digests macromolecules and worn-out cell components.",neet:"Often described as the cell's digestive compartments."},
    {id:"ribosome",name:"Ribosomes",part:"Protein synthesis",structure:"Non-membranous particles made of rRNA and proteins; found free or attached to rough ER.",function:"Translate mRNA to synthesise polypeptides.",neet:"Eukaryotic cytoplasmic ribosomes are 80S; mitochondria contain 70S ribosomes."},
    {id:"membrane",name:"Plasma membrane",part:"Selective boundary",structure:"A selectively permeable phospholipid bilayer with embedded proteins.",function:"Regulates movement of substances and supports cell signalling and recognition.",neet:"The fluid mosaic model describes the dynamic organisation of membrane components."},
    {id:"centrioles",name:"Centrioles",part:"Cell division",structure:"A pair of cylindrical structures in the centrosome of typical animal cells; each has nine peripheral triplet microtubules.",function:"Help organise the spindle apparatus during cell division.",neet:"The 9+0 arrangement is a classic structural feature of centrioles."}
  ];
  const positions = {
    nucleus:[50,49], nucleolus:[50,49], mitochondria:[76,66], "rough-er":[28,37],
    "smooth-er":[27,65], golgi:[70,36], lysosome:[83,48], ribosome:[40,23],
    membrane:[12,52], centrioles:[59,79]
  };
  root.innerHTML = `
    <style>
      .cell-lab{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(250px,.8fr);gap:16px}
      .cell-stage{position:relative;min-height:430px;display:grid;place-items:center;overflow:hidden;border:1px solid #263b54;border-radius:16px;background:radial-gradient(ellipse at 50% 48%,#172d48 0,#0b1423 65%,#08101b 100%)}
      .cell-stage svg{width:min(100%,620px);height:auto;filter:drop-shadow(0 20px 24px #0008)}
      .cell-hotspot{position:absolute;transform:translate(-50%,-50%);border:1px solid #a7f3d0;background:#06251fe8;color:#d1fae5;border-radius:999px;padding:5px 8px;font-size:10px;font-weight:800;box-shadow:0 0 14px #10b98155}
      .cell-hotspot[aria-pressed=true]{background:#10b981;color:#04130d;outline:2px solid #a7f3d0}
      .cell-info{background:#0a1321;border:1px solid #263b54;border-radius:14px;padding:16px}
      .cell-info h3{margin:4px 0 8px;font-size:20px}.cell-info p{color:#c4d4e8;font-size:12px;line-height:1.65}
      .cell-info .cell-kicker{color:#6ee7b7;font-size:10px;letter-spacing:1.5px;font-weight:800;text-transform:uppercase}
      .cell-facts{display:grid;gap:8px}.cell-fact{border:1px solid #24364d;border-radius:10px;padding:10px;background:#101c2d}.cell-fact b{display:block;color:#7dd3fc;font-size:11px;margin-bottom:3px}
      .cell-pick-list{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}.cell-pick-list button{border:1px solid #2a4059;background:#101c2d;color:#cbd5e1;border-radius:8px;padding:7px 9px;font-size:11px}
      .cell-pick-list button[aria-pressed=true]{border-color:#10b981;color:#a7f3d0;background:#103127}
      .cell-note{font-size:11px;color:#8fa3bf;margin-top:12px}
      @media(max-width:760px){.cell-lab{grid-template-columns:1fr}.cell-stage{min-height:320px}.cell-stage svg{width:100%}}
    </style>
    <div class="head"><h3>Animal cell · interactive model</h3><span>Tap a label to explore</span></div>
    <div class="cell-lab">
      <div>
        <div class="cell-stage" aria-label="Interactive schematic of an animal cell">
          <svg viewBox="0 0 600 440" role="img" aria-labelledby="cellTitle cellDesc">
            <title id="cellTitle">Animal cell schematic</title><desc id="cellDesc">Cutaway-style schematic showing nucleus, endoplasmic reticulum, Golgi apparatus, mitochondria and other organelles.</desc>
            <defs>
              <radialGradient id="cellBody"><stop stop-color="#3b7291" stop-opacity=".55"/><stop offset="1" stop-color="#14304a" stop-opacity=".92"/></radialGradient>
              <radialGradient id="nuc"><stop stop-color="#8b5cf6"/><stop offset="1" stop-color="#31245f"/></radialGradient>
              <linearGradient id="mito" x2="1" y2="1"><stop stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></linearGradient>
            </defs>
            <path d="M300 28 C455 20 565 112 560 225 C556 350 451 410 300 412 C145 414 42 340 40 220 C38 100 145 30 300 28Z" fill="url(#cellBody)" stroke="#67e8f9" stroke-width="8"/>
            <path d="M300 43 C444 36 548 120 544 225 C540 337 444 394 300 396 C158 398 56 329 56 220 C56 111 158 43 300 43Z" fill="none" stroke="#a5f3fc" stroke-opacity=".4" stroke-width="2"/>
            <ellipse cx="300" cy="215" rx="102" ry="91" fill="url(#nuc)" stroke="#c4b5fd" stroke-width="5"/>
            <ellipse cx="318" cy="215" rx="28" ry="25" fill="#f0abfc" stroke="#f5d0fe" stroke-width="3"/>
            <g fill="none" stroke="#67e8f9" stroke-width="8" stroke-linecap="round"><path d="M130 130q40 -30 74 0t70 0"/><path d="M122 151q40 -30 74 0t70 0"/><path d="M390 126q45 -26 75 3t48 0"/><path d="M390 147q45 -26 75 3t48 0"/></g>
            <g fill="none" stroke="#38bdf8" stroke-width="5"><path d="M125 290q35 -25 65 0t65 0t65 0"/><path d="M125 307q35 -25 65 0t65 0t65 0"/></g>
            <g fill="none" stroke="#fbbf24" stroke-width="5" stroke-linecap="round"><path d="M390 245q35 -30 66 0t56 0"/><path d="M390 260q35 -30 66 0t56 0"/><path d="M390 275q35 -30 66 0t56 0"/></g>
            <g fill="url(#mito)" stroke="#fde68a" stroke-width="3"><ellipse cx="175" cy="215" rx="43" ry="22" transform="rotate(-25 175 215)"/><ellipse cx="430" cy="330" rx="48" ry="24" transform="rotate(22 430 330)"/></g>
            <g fill="none" stroke="#78350f" stroke-width="3"><path d="M142 211q15 -25 28 0t28 0t20 0"/><path d="M397 328q18 -25 34 0t28 0t20 0"/></g>
            <g fill="#fb7185" stroke="#fecdd3" stroke-width="2"><circle cx="465" cy="205" r="17"/><circle cx="130" cy="350" r="12"/></g>
            <g fill="#a7f3d0"><circle cx="210" cy="105" r="4"/><circle cx="230" cy="115" r="3"/><circle cx="365" cy="95" r="4"/><circle cx="350" cy="315" r="3"/><circle cx="250" cy="350" r="4"/></g>
            <g fill="#c4b5fd" stroke="#ddd6fe" stroke-width="2"><rect x="325" y="330" width="40" height="8" rx="4" transform="rotate(25 345 334)"/><rect x="335" y="345" width="40" height="8" rx="4" transform="rotate(25 355 349)"/></g>
            <text x="300" y="425" fill="#94a3b8" font-size="12" text-anchor="middle">Schematic cutaway · not to scale</text>
          </svg>
          ${organelles.map(o=>{const p=positions[o.id];return `<button class="cell-hotspot" data-organelle="${o.id}" style="left:${p[0]}%;top:${p[1]}%" aria-pressed="false">${o.name}</button>`;}).join("")}
        </div>
        <div class="cell-pick-list" aria-label="Choose an organelle">${organelles.map(o=>`<button data-organelle="${o.id}" aria-pressed="false">${o.name}</button>`).join("")}</div>
        <p class="cell-note">Educational schematic with a 3D-inspired cutaway appearance. It is not a rotatable molecular-scale 3D model and is not drawn to scale.</p>
      </div>
      <aside class="cell-info" aria-live="polite" id="cellInfo"></aside>
    </div>`;
  const info = root.querySelector("#cellInfo");
  function selectOrganelle(id){
    const item=organelles.find(o=>o.id===id)||organelles[0];
    root.querySelectorAll("[data-organelle]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.organelle===item.id)));
    info.innerHTML=`<div class="cell-kicker">${item.part}</div><h3>${item.name}</h3><div class="cell-facts"><div class="cell-fact"><b>STRUCTURE</b>${item.structure}</div><div class="cell-fact"><b>FUNCTION</b>${item.function}</div><div class="cell-fact"><b>NEET EDGE FACT</b>${item.neet}</div></div>`;
  }
  root.addEventListener("click",e=>{const b=e.target.closest("[data-organelle]");if(b)selectOrganelle(b.dataset.organelle);});
  selectOrganelle("nucleus");
}
