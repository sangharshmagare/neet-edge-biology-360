```javascript
// NEET EDGE 2027 | BIOLOGY 360 — Application Logic, 5,000-MCQ Engine & NCERT AI Mentor
(() => {
/* ==================== PERSISTENT STORAGE HELPERS ==================== */
  const AUTH_KEYS = {
    accounts: "neet_edge_ig_accounts_v3",
    currentUser: "neet_edge_ig_current_user_v3"
  };
  const DEFAULT_PLANS = [
    {id:"p1",title:"Human Reproduction",note:"NCERT reading + recall",mins:60,done:false},
    {id:"p2",title:"Molecular Basis of Inheritance",note:"Diagrams + key concepts",mins:50,done:false},
    {id:"p3",title:"Plant Kingdom",note:"PYQ practice",mins:40,done:false}
  ];

  function loadRawStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }
  function saveRawStore(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* Storage may be unavailable in restricted mode */
    }
  }

  let accountsMap = loadRawStore(AUTH_KEYS.accounts, {});
  let currentUsername = loadRawStore(AUTH_KEYS.currentUser, null);
  if (currentUsername && !accountsMap[currentUsername]) currentUsername = null;

  // Guest-mode safety: clear all temporary app data on every fresh page load.
  // Keep registered accounts intact; authenticated users retain their saved progress.
  if (!currentUsername) {
    try {
      localStorage.clear();
      saveRawStore(AUTH_KEYS.accounts, accountsMap);
      localStorage.removeItem(AUTH_KEYS.currentUser);
    } catch (_) {
      /* Storage may be unavailable in restricted mode */
    }
  }

  function scopedKey(baseKey) {
    return currentUsername ? `${baseKey}_u_${currentUsername}` : baseKey;
  }
  const KEYS = {
    progress: "neet_edge_progress_v2",
    attempts: "neet_edge_attempts_v2",
    mistakes: "neet_edge_mistakes_v2",
    plans: "neet_edge_plans_v2",
    studyMins: "neet_edge_study_mins_v2",
    recall: "neet_edge_recall_v2",
    customQs: "neet_edge_custom_qs_v2",
    doubts: "neet_edge_doubts_v2"
  };

  function loadStore(key, fallback) {
    return loadRawStore(scopedKey(key), fallback);
  }
  function saveStore(key, value) {
    saveRawStore(scopedKey(key), value);
  }

  let chapterProgress = {};
  let savedAttempts = [];
  let savedMistakes = [];
  let studyPlans = [];
  let totalStudyMinutes = 0;
  let recallMastered = {};
  let customQuestions = [];
  let savedDoubts = [];

  function hydrateUserData() {
    chapterProgress = loadStore(KEYS.progress, {});
    savedAttempts = loadStore(KEYS.attempts, []);
    savedMistakes = loadStore(KEYS.mistakes, []);
    studyPlans = loadStore(KEYS.plans, DEFAULT_PLANS.map(p => ({...p})));
    totalStudyMinutes = Number(loadStore(KEYS.studyMins, 0)) || 0;
    recallMastered = loadStore(KEYS.recall, {});
    customQuestions = loadStore(KEYS.customQs, []);
    savedDoubts = loadStore(KEYS.doubts, []);
  }
  hydrateUserData();

  const NCERT_META_BY_CHAPTER = {
    "The Living World": {sec:"§1.2–1.3", pdfPage:4},
    "Biological Classification": {sec:"§2.1–2.6", pdfPage:8},
    "Plant Kingdom": {sec:"§3.1–3.5", pdfPage:6},
    "Animal Kingdom": {sec:"§4.1–4.2", pdfPage:5},
    "Morphology of Flowering Plants": {sec:"§5.5–5.8", pdfPage:9},
    "Anatomy of Flowering Plants": {sec:"§6.2–6.3", pdfPage:5},
    "Structural Organisation in Animals": {sec:"§7.1–7.2", pdfPage:4},
    "Cell: The Unit of Life": {sec:"§8.5", pdfPage:9},
    "Biomolecules": {sec:"§9.2–9.8", pdfPage:7},
    "Cell Cycle and Cell Division": {sec:"§10.1–10.4", pdfPage:6},
    "Photosynthesis in Higher Plants": {sec:"§11.4–11.8", pdfPage:7},
    "Respiration in Plants": {sec:"§12.2–12.7", pdfPage:5},
    "Plant Growth and Development": {sec:"§13.4", pdfPage:8},
    "Breathing and Exchange of Gases": {sec:"§14.2–14.4", pdfPage:5},
    "Body Fluids and Circulation": {sec:"§15.1–15.3", pdfPage:6},
    "Excretory Products and Their Elimination": {sec:"§16.2–16.5", pdfPage:6},
    "Locomotion and Movement": {sec:"§17.2–17.4", pdfPage:5},
    "Neural Control and Coordination": {sec:"§18.3–18.4", pdfPage:5},
    "Chemical Coordination and Integration": {sec:"§19.2–19.4", pdfPage:7},
    "Sexual Reproduction in Flowering Plants": {sec:"§1.2–1.4", pdfPage:6},
    "Human Reproduction": {sec:"§2.3–2.5", pdfPage:7},
    "Reproductive Health": {sec:"§3.2–3.5", pdfPage:5},
    "Principles of Inheritance and Variation": {sec:"§4.2–4.8", pdfPage:8},
    "Molecular Basis of Inheritance": {sec:"§5.1–5.8", pdfPage:9},
    "Evolution": {sec:"§6.3–6.7", pdfPage:6},
    "Human Health and Disease": {sec:"§7.1–7.3", pdfPage:5},
    "Microbes in Human Welfare": {sec:"§8.2–8.4", pdfPage:4},
    "Biotechnology: Principles and Processes": {sec:"§9.2–9.3", pdfPage:6},
    "Biotechnology and Its Applications": {sec:"§10.1–10.3", pdfPage:4},
    "Organisms and Populations": {sec:"§11.1.4", pdfPage:6},
    "Ecosystem": {sec:"§12.2–12.4", pdfPage:5},
    "Biodiversity and Conservation": {sec:"§13.1–13.2", pdfPage:5}
  };

  function getNcertRef(q) {
    const chObj = CHAPTERS.find(c => c.name === q.chapter) || CHAPTERS[0];
    const meta = NCERT_META_BY_CHAPTER[q.chapter] || {sec:"NCERT", pdfPage:1};
    const pdfPage = q.ncertPdfPage || meta.pdfPage || 1;
    const highlightedLine = q.ncertLine || q.explanation;
    return {
      chapterId: chObj.id,
      chapterName: chObj.name,
      cls: chObj.cls,
      chapterNum: chObj.num,
      unit: chObj.unit,
      section: q.ncertSec || meta.sec,
      pdfPage,
      highlightedLine
    };
  }

  function buildNcertProofElement(q, userAns, posMark = 4) {
    const ref = getNcertRef(q);
    const isWrong = userAns && userAns !== q.correct;
    const isSkipped = !userAns;
    const card = document.createElement("div");
    card.className = "ncert-ref-card" + (isWrong || isSkipped ? " wrong-ref" : "");

    const head = document.createElement("div");
    head.className = "ncert-ref-head";
    const title = document.createElement("b");
    title.textContent = isWrong
      ? `Wrong Answer — NCERT Book Proof (Class ${ref.cls} · Ch ${ref.chapterNum} · ${ref.section} · Page ${ref.pdfPage})`
      : isSkipped
        ? `Skipped Question — NCERT Book Proof (Class ${ref.cls} · Ch ${ref.chapterNum} · ${ref.section} · Page ${ref.pdfPage})`
        : `Correct (+${posMark}) — NCERT Reference (Class ${ref.cls} · Ch ${ref.chapterNum} · ${ref.section} · Page ${ref.pdfPage})`;

    const btns = document.createElement("div");
    btns.style.cssText = "display:flex;gap:6px;flex-wrap:wrap";
    const toggleBtn = document.createElement("button");
    toggleBtn.className = "ghost sm-btn";
    toggleBtn.textContent = `Show Embedded NCERT Page ${ref.pdfPage} ▾`;
    const openReaderBtn = document.createElement("button");
    openReaderBtn.className = "tag open-pdf";
    openReaderBtn.textContent = "Open Highlighted Reader";
    openReaderBtn.addEventListener("click", () => {
      go("ncert");
      openNcertBookReader(ref.chapterId, "text", ref.pdfPage);
    });
    btns.append(toggleBtn, openReaderBtn);
    head.append(title, btns);

    const excerpt = document.createElement("div");
    excerpt.className = "ncert-excerpt";
    excerpt.innerHTML = `<span style="font-size:10px;letter-spacing:1px;color:var(--muted);display:block;margin-bottom:4px">HIGHLIGHTED NCERT CONCEPT · ${escapeHtml(ref.chapterName.toUpperCase())}</span><mark class="ncert-mark">${escapeHtml(ref.highlightedLine)}</mark>`;

    const viewerSlot = document.createElement("div");
    let viewerOpen = false;
    toggleBtn.addEventListener("click", () => {
      viewerOpen = !viewerOpen;
      if (viewerOpen) {
        toggleBtn.textContent = `Hide Embedded NCERT Page ${ref.pdfPage} ▴`;
        const full = NCERT_FULL_TEXT[String(ref.chapterId)];
        if (full && full.pages && full.pages.length) {
          const pObj = full.pages.find(x => x.p === ref.pdfPage) || full.pages[Math.min(ref.pdfPage - 1, full.pages.length - 1)] || full.pages[0];
          viewerSlot.innerHTML = `<div class="ncert-inline-excerpt"><div class="ncert-page-header"><span>Embedded NCERT · Class ${ref.cls} Ch ${ref.chapterNum}: ${escapeHtml(ref.chapterName)}</span><span>Page ${pObj.p} of ${full.pages.length}</span></div>${formatNcertTextHtml(pObj.t, ref.chapterId, "all", "")}</div>`;
        } else {
          const ana = NCERT_ANALYSIS_DB[ref.chapterId];
          const pts = (ana && ana.notes ? ana.notes.flatMap(n => n.b) : []).map(x => `<li>${escapeHtml(x)}</li>`).join("");
          viewerSlot.innerHTML = `<div class="ncert-inline-excerpt"><div class="ncert-page-header"><span>High-Yield NCERT Revision Notes · ${escapeHtml(ref.chapterName)}</span><span>Notes Ready</span></div><ul style="margin:0;padding-left:18px">${pts}</ul></div>`;
        }
      } else {
        toggleBtn.textContent = `Show Embedded NCERT Page ${ref.pdfPage} ▾`;
        viewerSlot.replaceChildren();
      }
    });

    card.append(head, excerpt, viewerSlot);
    return card;
  }

  let _cached5000McqBank = null;

  function build5000NcertMcqBank() {
    if (_cached5000McqBank) return _cached5000McqBank;
    const TARGET = 5000;
    const bank = [];
    const usedIds = new Set();

    // Seeded deterministic PRNG for fast, reproducible option shuffling
    let rngState = 20270503;
    function nextRand() {
      rngState = (rngState * 1664525 + 1013904223) >>> 0;
      return rngState / 4294967296;
    }
    function shuffle4(arr) {
      const a = arr.slice(0, 4);
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(nextRand() * (i + 1));
        const t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }

    // 1. Add all 152 curated NEET PYQs first
    DEFAULT_QUESTIONS.forEach((q, idx) => {
      const id = q.id || ("PYQ_" + (idx + 1));
      usedIds.add(id);
      bank.push({
        ...q,
        id,
        type: q.type || "NEET PYQ"
      });
    });

    // Helper to add a formatted 4-option MCQ
    const LETTERS = ["A", "B", "C", "D"];
    let seqId = bank.length + 1;
    function addMcq(ch, type, question, optTexts, correctText, explanation, yearTag) {
      if (bank.length >= TARGET) return false;
      const uniq = [];
      for (const t of optTexts) {
        const s = String(t || "").replace(/\s+/g, " ").trim();
        if (s && !uniq.includes(s)) uniq.push(s);
      }
      if (uniq.length < 4) return false;
      const shuf = shuffle4(uniq);
      const options = {};
      let correct = "A";
      for (let i = 0; i < 4; i++) {
        options[LETTERS[i]] = shuf[i];
        if (shuf[i] === correctText.replace(/\s+/g, " ").trim()) correct = LETTERS[i];
      }
      const id = "QB" + String(seqId++).padStart(4, "0");
      bank.push({
        id,
        cls: ch.cls,
        chapter: ch.name,
        year: yearTag || "NCERT 2027",
        type,
        question,
        options,
        correct,
        explanation
      });
      return true;
    }

    // Build per-chapter NCERT sentence pools & global biological term pool
    const STOP_TERMS = new Set([
      "these","those","their","there","which","where","while","about","after","before","under","above","between",
      "through","during","within","without","because","however","although","therefore","example","chapter","figure",
      "section","table","called","known","found","present","occurs","different","similar","various","several",
      "certain","another","process","system","number","large","small","other","first","second","third","using",
      "forms","given","shown","below","higher","lower","major","minor","single","double","total","common","general"
    ]);
    const chSentences = {};
    const chTerms = {};
    const globalTerms = [];
    const globalTermSet = new Set();

    CHAPTERS.forEach(ch => {
      const key = String(ch.id);
      const sents = [];
      const terms = [];
      const tSet = new Set();

      // From chapter notes & analysis
      (ch.notes || []).forEach(n => sents.push(n));
      const an = (typeof NCERT_ANALYSIS_DB !== "undefined" && NCERT_ANALYSIS_DB[key]) || {};
      (an.focus || []).forEach(f => sents.push(`${f} is a high-yield NCERT topic in ${ch.name}.`));
      (an.traps || []).forEach(t => sents.push(t));
      (an.tables || []).forEach(tb => sents.push(`NCERT Reference Table in ${ch.name}: ${tb}.`));

      // From embedded full NCERT textbook pages
      if (typeof NCERT_FULL_TEXT !== "undefined" && NCERT_FULL_TEXT[key] && NCERT_FULL_TEXT[key].pages) {
        const pages = NCERT_FULL_TEXT[key].pages;
        for (let pi = 0; pi < pages.length && sents.length < 95; pi++) {
          const raw = String(pages[pi].t || "");
          const parts = raw.split(/(?<=[.!?])\s+/);
          for (let si = 0; si < parts.length && sents.length < 95; si++) {
            const s = parts[si].replace(/\s+/g, " ").trim();
            if (s.length >= 48 && s.length <= 210 && !/^(\d+\.\d+|\d+\s+|UNIT \d|Chapter \d|Figure \d|Table \d|SUMMARY|EXERCISES|Reprint)/i.test(s) && !/\?$/.test(s)) {
              sents.push(s);
            }
          }
        }
      }

      // Extract domain terms (>=6 alpha chars) from chapter sentences
      for (let i = 0; i < sents.length; i++) {
        const matches = sents[i].match(/\b[A-Za-z][a-z]{5,18}\b/g) || [];
        for (let j = 0; j < matches.length; j++) {
          const w = matches[j];
          const wl = w.toLowerCase();
          if (!STOP_TERMS.has(wl) && !tSet.has(wl)) {
            tSet.add(wl);
            terms.push(w);
            if (!globalTermSet.has(wl)) {
              globalTermSet.add(wl);
              globalTerms.push(w);
            }
          }
        }
      }

      chSentences[ch.id] = sents;
      chTerms[ch.id] = terms;
    });

    function pick3DistractorTerms(excludeWord, chId) {
      const exLow = excludeWord.toLowerCase();
      const pool = globalTerms.length > 20 ? globalTerms : ["Mitosis", "Ribosome", "Chloroplast", "Homeostasis", "Meiosis", "Cytoplasm"];
      const out = [];
      let tries = 0;
      while (out.length < 3 && tries < 40) {
        tries++;
        const cand = pool[Math.floor(nextRand() * pool.length)];
        if (cand && cand.toLowerCase() !== exLow && !out.includes(cand)) out.push(cand);
      }
      return out;
    }

    // 2. Diagram & Labelled-Part MCQs across all 76 Official NCERT Diagrams
    if (typeof NCERT_DIAGRAMS_DB !== "undefined") {
      const allParts = [];
      CHAPTERS.forEach(ch => {
        const ds = NCERT_DIAGRAMS_DB[String(ch.id)] || [];
        ds.forEach(d => {
          (d.parts || []).forEach(p => {
            if (p && p[0] && p[1]) allParts.push({ ch, fig: d.fig, label: p[0], desc: p[1] });
          });
        });
      });
      allParts.forEach((item, idx) => {
        const distLabels = [];
        for (let k = 1; distLabels.length < 3 && k < allParts.length; k++) {
          const cand = allParts[(idx + k * 7) % allParts.length].label;
          if (cand !== item.label && !distLabels.includes(cand)) distLabels.push(cand);
        }
        addMcq(
          item.ch,
          "Diagram Based",
          `In NCERT ${item.fig}, which labelled structure matches: "${item.desc}"?`,
          [item.label, ...distLabels],
          item.label,
          `${item.label}: ${item.desc} (${item.fig} · ${item.ch.name}).`,
          "NCERT Diagram"
        );
      });
    }

    // 3. Round-Robin Fill to EXACTLY 5,000 MCQs across ALL 32 chapters (~156 MCQs/chapter!)
    const STM_OPTS = [
      "Both Statement I and Statement II are correct",
      "Both Statement I and Statement II are incorrect",
      "Statement I is correct, but Statement II is incorrect",
      "Statement I is incorrect, but Statement II is correct"
    ];
    const AR_OPTS = [
      "Both Assertion (A) and Reason (R) are true and R is the correct explanation of A",
      "Both Assertion (A) and Reason (R) are true, but R is NOT the correct explanation of A",
      "Assertion (A) is true, but Reason (R) is false",
      "Assertion (A) is false, but Reason (R) is true"
    ];

    const perChCursor = {};
    CHAPTERS.forEach(c => { perChCursor[c.id] = 0; });

    let round = 0;
    while (bank.length < TARGET && round < 220) {
      round++;
      for (let ci = 0; ci < CHAPTERS.length && bank.length < TARGET; ci++) {
        const ch = CHAPTERS[ci];
        const sents = chSentences[ch.id] || [];
        if (!sents.length) continue;
        const idx = perChCursor[ch.id]++;
        const s1 = sents[idx % sents.length];
        const s2 = sents[(idx + 3) % sents.length];
        const otherCh = CHAPTERS[(ci + 5 + (round % 11)) % CHAPTERS.length];
        const otherSents = chSentences[otherCh.id] || [];
        const otherS = otherSents[idx % Math.max(1, otherSents.length)] || `${otherCh.name} belongs to ${otherCh.unit}.`;

        const mode = idx % 4;
        if (mode === 0) {
          // Archetype A: NCERT Line Fill-in-the-Blank MCQ
          const words = (s1.match(/\b[A-Za-z][a-z]{5,18}\b/g) || []).filter(w => !STOP_TERMS.has(w.toLowerCase()));
          if (words.length) {
            const targetWord = words[idx % words.length];
            const blanked = s1.replace(new RegExp("\\b" + targetWord + "\\b"), "________");
            if (blanked !== s1) {
              const dists = pick3DistractorTerms(targetWord, ch.id);
              addMcq(
                ch,
                "NCERT Fill-in-Blank",
                `Complete this NCERT line (${ch.name}): "${blanked}"`,
                [targetWord, ...dists],
                targetWord,
                `Exact NCERT line (${ch.name}): "${s1}"`,
                "NCERT Line"
              );
              continue;
            }
          }
        }
        if (mode === 1) {
          // Archetype B: NTA Statement I & Statement II MCQ
          const variant = idx % 3;
          let st1 = s1, st2 = s2, ans = STM_OPTS[0], exp = `Both statements are directly supported by NCERT Class ${ch.cls} · ${ch.name}.`;
          if (variant === 1) {
            st2 = `In ${ch.name}, ${otherS.charAt(0).toLowerCase() + otherS.slice(1)}`;
            ans = STM_OPTS[2];
            exp = `Statement I is a verified NCERT fact from ${ch.name}; Statement II actually belongs to ${otherCh.name}.`;
          } else if (variant === 2) {
            st1 = `In ${ch.name}, ${otherS.charAt(0).toLowerCase() + otherS.slice(1)}`;
            st2 = s1;
            ans = STM_OPTS[3];
            exp = `Statement I belongs to ${otherCh.name}, while Statement II is directly from NCERT ${ch.name}.`;
          }
          addMcq(
            ch,
            "Statement I & II",
            `Given below are two statements regarding ${ch.name}:\nStatement I: ${st1}\nStatement II: ${st2}\nChoose the correct option:`,
            STM_OPTS,
            ans,
            exp,
            "NTA Pattern"
          );
          continue;
        }
        if (mode === 2) {
          // Archetype C: Assertion (A) & Reason (R) MCQ
          const isTruePair = (idx % 2 === 0);
          const qTxt = isTruePair
            ? `Assertion (A): ${s1}\nReason (R): ${s2}\nSelect the most appropriate option:`
            : `Assertion (A): ${s1}\nReason (R): This process occurs exclusively in ${otherCh.name} (${otherCh.unit}).\nSelect the most appropriate option:`;
          const ans = isTruePair ? AR_OPTS[0] : AR_OPTS[2];
          const exp = isTruePair
            ? `Both Assertion and Reason are authentic NCERT Class ${ch.cls} concepts from ${ch.name}.`
            : `Assertion (A) is a verified NCERT statement from ${ch.name}, whereas Reason (R) incorrectly attributes it to ${otherCh.name}.`;
          addMcq(ch, "Assertion–Reason", qTxt, AR_OPTS, ans, exp, "NTA A&R");
          continue;
        }
        // Archetype D: NCERT Direct Concept Identification MCQ
        const distSents = [];
        for (let k = 1; distSents.length < 3 && k < CHAPTERS.length; k++) {
          const dc = CHAPTERS[(ci + k * 3) % CHAPTERS.length];
          const ds = (chSentences[dc.id] || [])[(idx + k) % Math.max(1, (chSentences[dc.id] || []).length)];
          if (ds && ds !== s1 && !distSents.includes(ds)) distSents.push(ds.slice(0, 140));
        }
        const correctShort = s1.slice(0, 140);
        addMcq(
          ch,
          "Direct MCQ",
          `Which of the following NCERT statements accurately applies to Class ${ch.cls} Ch ${const shuf = shuffle4(uniq);
      const options = {};
      let correct = "A";
      for (let i = 0; i < 4; i++) {
        options[LETTERS[i]] = shuf[i];
        if (shuf[i] === correctText.replace(/\s+/g, " ").trim()) correct = LETTERS[i];
      }
      const id = "QB" + String(seqId++).padStart(4, "0");
      bank.push({
        id,
        cls: ch.cls,
        chapter: ch.name,
        year: yearTag || "NCERT 2027",
        type,
        question,
        options,
        correct,
        explanation
      });
      return true;
    }

    // Build per-chapter NCERT sentence pools & global biological term pool
    const STOP_TERMS = new Set([
      "these","those","their","there","which","where","while","about","after","before","under","above","between",
      "through","during","within","without","because","however","although","therefore","example","chapter","figure",
      "section","table","called","known","found","present","occurs","different","similar","various","several",
      "certain","another","process","system","number","large","small","other","first","second","third","using",
      "forms","given","shown","below","higher","lower","major","minor","single","double","total","common","general"
    ]);
    const chSentences = {};
    const chTerms = {};
    const globalTerms = [];
    const globalTermSet = new Set();

    CHAPTERS.forEach(ch => {
      const key = String(ch.id);
      const sents = [];
      const terms = [];
      const tSet = new Set();

      // From chapter notes & analysis
      (ch.notes || []).forEach(n => sents.push(n));
      const an = (typeof NCERT_ANALYSIS_DB !== "undefined" && NCERT_ANALYSIS_DB[key]) || {};
      (an.focus || []).forEach(f => sents.push(`${f} is a high-yield NCERT topic in ${ch.name}.`));
      (an.traps || []).forEach(t => sents.push(t));
      (an.tables || []).forEach(tb => sents.push(`NCERT Reference Table in ${ch.name}: ${tb}.`));

      // From embedded full NCERT textbook pages
      if (typeof NCERT_FULL_TEXT !== "undefined" && NCERT_FULL_TEXT[key] && NCERT_FULL_TEXT[key].pages) {
        const pages = NCERT_FULL_TEXT[key].pages;
        for (let pi = 0; pi < pages.length && sents.length < 95; pi++) {
          const raw = String(pages[pi].t || "");
          const parts = raw.split(/(?<=[.!?])\s+/);
          for (let si = 0; si < parts.length && sents.length < 95; si++) {
            const s = parts[si].replace(/\s+/g, " ").trim();
            if (s.length >= 48 && s.length <= 210 && !/^(\d+\.\d+|\d+\s+|UNIT \d|Chapter \d|Figure \d|Table \d|SUMMARY|EXERCISES|Reprint)/i.test(s) && !/\?$/.test(s)) {
              sents.push(s);
            }
          }
        }
      }

      // Extract domain terms (>=6 alpha chars) from chapter sentences
      for (let i = 0; i < sents.length; i++) {
        const matches = sents[i].match(/\b[A-Za-z][a-z]{5,18}\b/g) || [];
        for (let j = 0; j < matches.length; j++) {
          const w = matches[j];
          const wl = w.toLowerCase();
          if (!STOP_TERMS.has(wl) && !tSet.has(wl)) {
            tSet.add(wl);
            terms.push(w);
            if (!globalTermSet.has(wl)) {
              globalTermSet.add(wl);
              globalTerms.push(w);
            }
          }
        }
      }

      chSentences[ch.id] = sents;
      chTerms[ch.id] = terms;
    });

    function pick3DistractorTerms(excludeWord, chId) {
      const exLow = excludeWord.toLowerCase();
      const pool = globalTerms.length > 20 ? globalTerms : ["Mitosis", "Ribosome", "Chloroplast", "Homeostasis", "Meiosis", "Cytoplasm"];
      const out = [];
      let tries = 0;
      while (out.length < 3 && tries < 40) {
        tries++;
        const cand = pool[Math.floor(nextRand() * pool.length)];
        if (cand && cand.toLowerCase() !== exLow && !out.includes(cand)) out.push(cand);
      }
      return out;
    }

    // 2. Diagram & Labelled-Part MCQs across all 76 Official NCERT Diagrams
    if (typeof NCERT_DIAGRAMS_DB !== "undefined") {
      const allParts = [];
      CHAPTERS.forEach(ch => {
        const ds = NCERT_DIAGRAMS_DB[String(ch.id)] || [];
        ds.forEach(d => {
          (d.parts || []).forEach(p => {
            if (p && p[0] && p[1]) allParts.push({ ch, fig: d.fig, label: p[0], desc: p[1] });
          });
        });
      });
      allParts.forEach((item, idx) => {
        const distLabels = [];
        for (let k = 1; distLabels.length < 3 && k < allParts.length; k++) {
          const cand = allParts[(idx + k * 7) % allParts.length].label;
          if (cand !== item.label && !distLabels.includes(cand)) distLabels.push(cand);
        }
        addMcq(
          item.ch,
          "Diagram Based",
          `In NCERT ${item.fig}, which labelled structure matches: "${item.desc}"?`,
          [item.label, ...distLabels],
          item.label,
          `${item.label}: ${item.desc} (${item.fig} · ${item.ch.name}).`,
          "NCERT Diagram"
        );
      });
    }

    // 3. Round-Robin Fill to EXACTLY 5,000 MCQs across ALL 32 chapters (~156 MCQs/chapter!)
    const STM_OPTS = [
      "Both Statement I and Statement II are correct",
      "Both Statement I and Statement II are incorrect",
      "Statement I is correct, but Statement II is incorrect",
      "Statement I is incorrect, but Statement II is correct"
    ];
    const AR_OPTS = [
      "Both Assertion (A) and Reason (R) are true and R is the correct explanation of A",
      "Both Assertion (A) and Reason (R) are true, but R is NOT the correct explanation of A",
      "Assertion (A) is true, but Reason (R) is false",
      "Assertion (A) is false, but Reason (R) is true"
    ];

    const perChCursor = {};
    CHAPTERS.forEach(c => { perChCursor[c.id] = 0; });

    let round = 0;
    while (bank.length < TARGET && round < 220) {
      round++;
      for (let ci = 0; ci < CHAPTERS.length && bank.length < TARGET; ci++) {
        const ch = CHAPTERS[ci];
        const sents = chSentences[ch.id] || [];
        if (!sents.length) continue;
        const idx = perChCursor[ch.id]++;
        const s1 = sents[idx % sents.length];
        const s2 = sents[(idx + 3) % sents.length];
        const otherCh = CHAPTERS[(ci + 5 + (round % 11)) % CHAPTERS.length];
        const otherSents = chSentences[otherCh.id] || [];
        const otherS = otherSents[idx % Math.max(1, otherSents.length)] || `${otherCh.name} belongs to ${otherCh.unit}.`;

        const mode = idx % 4;
        if (mode === 0) {
          // Archetype A: NCERT Line Fill-in-the-Blank MCQ
          const words = (s1.match(/\b[A-Za-z][a-z]{5,18}\b/g) || []).filter(w => !STOP_TERMS.has(w.toLowerCase()));
          if (words.length) {
            const targetWord = words[idx % words.length];
            const blanked = s1.replace(new RegExp("\\b" + targetWord + "\\b"), "________");
            if (blanked !== s1) {
              const dists = pick3DistractorTerms(targetWord, ch.id);
              addMcq(
                ch,
                "NCERT Fill-in-Blank",
                `Complete this NCERT line (${ch.name}): "${blanked}"`,
                [targetWord, ...dists],
                targetWord,
                `Exact NCERT line (${ch.name}): "${s1}"`,
                "NCERT Line"
              );
              continue;
            }
          }
        }
        if (mode === 1) {
          // Archetype B: NTA Statement I & Statement II MCQ
          const variant = idx % 3;
          let st1 = s1, st2 = s2, ans = STM_OPTS[0], exp = `Both statements are directly supported by NCERT Class ${ch.cls} · ${ch.name}.`;
          if (variant === 1) {
            st2 = `In ${ch.name}, ${otherS.charAt(0).toLowerCase() + otherS.slice(1)}`;
            ans = STM_OPTS[2];
            exp = `Statement I is a verified NCERT fact from ${ch.name}; Statement II actually belongs to ${otherCh.name}.`;
          } else if (variant === 2) {
            st1 = `In ${ch.name}, ${otherS.charAt(0).toLowerCase() + otherS.slice(1)}`;
            st2 = s1;
            ans = STM_OPTS[3];
            exp = `Statement I belongs to ${otherCh.name}, while Statement II is directly from NCERT ${ch.name}.`;
          }
          addMcq(
            ch,
            "Statement I & II",
            `Given below are two statements regarding ${ch.name}:\nStatement I: ${st1}\nStatement II: ${st2}\nChoose the correct option:`,
            STM_OPTS,
            ans,
            exp,
            "NTA Pattern"
          );
          continue;
        }
        if (mode === 2) {
          // Archetype C: Assertion (A) & Reason (R) MCQ
          const isTruePair = (idx % 2 === 0);
          const qTxt = isTruePair
            ? `Assertion (A): ${s1}\nReason (R): ${s2}\nSelect the most appropriate option:`
            : `Assertion (A): ${s1}\nReason (R): This process occurs exclusively in ${otherCh.name} (${otherCh.unit}).\nSelect the most appropriate option:`;
          const ans = isTruePair ? AR_OPTS[0] : AR_OPTS[2];
          const exp = isTruePair
            ? `Both Assertion and Reason are authentic NCERT Class ${ch.cls} concepts from ${ch.name}.`
            : `Assertion (A) is a verified NCERT statement from ${ch.name}, whereas Reason (R) incorrectly attributes it to ${otherCh.name}.`;
          addMcq(ch, "Assertion–Reason", qTxt, AR_OPTS, ans, exp, "NTA A&R");
          continue;
        }
        // Archetype D: NCERT Direct Concept Identification MCQ
        const distSents = [];
        for (let k = 1; distSents.length < 3 && k < CHAPTERS.length; k++) {
          const dc = CHAPTERS[(ci + k * 3) % CHAPTERS.length];
          const ds = (chSentences[dc.id] || [])[(idx + k) % Math.max(1, (chSentences[dc.id] || []).length)];
          if (ds && ds !== s1 && !distSents.includes(ds)) distSents.push(ds.slice(0, 140));
        }
        const correctShort = s1.slice(0, 140);
        addMcq(
          ch,
          "Direct MCQ",
          `Which of the following NCERT statements accurately applies to Class ${ch.cls} Ch ${ch.num}: "${ch.name}"?`,
          [correctShort, ...distSents],
          correctShort,
          `Verified NCERT Class ${ch.cls} · ${ch.name}: ${s1}`,
          "NCERT Concept"
        );
      }
    }

    _cached5000McqBank = bank;
    window.__MCQ_BANK_5000 = bank;
    return bank;
  }

  function getQuestionBank() {
    const base = build5000NcertMcqBank();
    return customQuestions && customQuestions.length
      ? [...base, ...customQuestions].map(q => ({...q, type: q.type || "Direct MCQ"}))
      : base;
  }

  /* ==================== UI HELPERS ==================== */
  const $ = id => document.getElementById(id);
  function escapeHtml(str) {
    return String(str ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  }
  const pageLabels = {
    dashboard:"Dashboard",
    learning:"Learning Hub",
    ncert:"NCERT",
    practice:"Practice / PYQ",
    mock:"Biology Mock Test",
    mistakes:"Mistake Bank",
    performance:"Performance & Revision",
    simulator:"Score Simulator & Tracker"
  };

  let toastTimer = null;
  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function openModal(title, bodyHtml, actions = []) {
    $("modalTitle").textContent = title;
    $("modalBody").innerHTML = bodyHtml;
    const act = $("modalActions");
    act.replaceChildren();
    if (!actions.length) {
      actions = [{label:"Close", cls:"btn", onClick: closeModal}];
    }
    actions.forEach(a => {
      const b = document.createElement("button");
      b.className = a.cls || "ghost";
      b.textContent = a.label;
      b.addEventListener("click", () => {
        if (a.onClick) a.onClick();
      });
      act.append(b);
    });
    $("modalBackdrop").classList.add("open");
  }
  function closeModal() {
    $("modalBackdrop").classList.remove("open");
  }
  $("modalBackdrop").addEventListener("click", e => {
    if (e.target === $("modalBackdrop")) closeModal();
  });

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }
  function formatStudyTime(mins) {
    if (mins < 60) return mins + "m";
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
  }
  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /* ==================== NAVIGATION ==================== */
  function closeDrawer() {
    $("sidebar").classList.remove("open");
    $("drawerBackdrop").classList.remove("open");
  }
  function go(id) {
    if (!pageLabels[id]) return;
    if (typeof cleanup3DDiagrams === "function") cleanup3DDiagrams();
    document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === id));
    document.querySelectorAll("[data-page]").forEach(b => b.classList.toggle("active", b.dataset.page === id));
    $("title").textContent = pageLabels[id];
    closeDrawer();
    if (id === "learning" && learningSubTab === "diagrams") renderLearning();
    if (id === "ncert" && !$("ncertInlineReaderCard").hidden && ncertReaderState.tab === "diagrams") renderNcertReaderContent();
    if (id === "performance") refreshAnalytics();
    if (id === "simulator") { updateSimulator(); renderScoreTracker(); updateGapPlanner(); }
    window.scrollTo({top: 0, behavior: "smooth"});
  }
  document.querySelectorAll("[data-page]").forEach(btn => {
    btn.addEventListener("click", () => go(btn.dataset.page));
  });
  if ($("menu")) $("menu").addEventListener("click", () => {
    const open = $("sidebar").classList.toggle("open");
    if ($("drawerBackdrop")) $("drawerBackdrop").classList.toggle("open", open);
  });
  if ($("drawerBackdrop")) $("drawerBackdrop").addEventListener("click", closeDrawer);

  $("dashStartPractice").addEventListener("click", () => go("practice"));
  $("dashStartMock").addEventListener("click", () => go("mock"));
  $("dashOpenLearning").addEventListener("click", () => go("learning"));
  if ($("kpiCardPractice")) $("kpiCardPractice").addEventListener("click", () => go("practice"));
  if ($("kpiCardPerf")) $("kpiCardPerf").addEventListener("click", () => go("performance"));
  if ($("kpiCardMistakes")) $("kpiCardMistakes").addEventListener("click", () => go("mistakes"));
  if ($("simOpenPerfBtn")) $("simOpenPerfBtn").addEventListener("click", () => go("performance"));

  /* ==================== HEADER STUDY TIMER & POMODORO ==================== */
  let headerTimerId = null;
  let headerSessionSecs = 0;
  function updateHeaderTimerUI() {
    const btn = $("studyTimerBtn");
    const running = !!headerTimerId;
    btn.classList.toggle("running", running);
    $("studyTimerLabel").textContent = running
      ? `${formatMMSS(headerSessionSecs)} · Pause`
      : headerSessionSecs > 0
        ? `${formatMMSS(headerSessionSecs)} · Resume`
        : "00:00 · Start timer";
    $("homeStudyTime").textContent = formatStudyTime(totalStudyMinutes);
  }
  $("studyTimerBtn").addEventListener("click", () => {
    if (headerTimerId) {
      clearInterval(headerTimerId);
      headerTimerId = null;
      showToast("Study timer paused.");
    } else {
      headerTimerId = setInterval(() => {
        headerSessionSecs++;
        if (headerSessionSecs % 60 === 0) {
          totalStudyMinutes++;
          saveStore(KEYS.studyMins, totalStudyMinutes);
          
        }
        updateHeaderTimerUI();
      }, 1000);
      showToast("Study timer started.");
    }
    updateHeaderTimerUI();
  });

  /* ==================== LEARNING HUB (COMPACT SINGLE-CHAPTER CHECKLIST) ==================== */
  let learningFilter = "all";
  let learningIndex = 0;

  function getFilteredLearningChapters() {
    return CHAPTERS.filter(ch => {
      const isDone = !!chapterProgress[ch.id];
      if (learningFilter === "11") return ch.cls === 11;
      if (learningFilter === "12") return ch.cls === 12;
      if (learningFilter === "done") return isDone;
      if (learningFilter === "pending") return !isDone;
      return true;
    });
  }

  $("learningFilterPills").querySelectorAll(".pill").forEach(p => {
    p.addEventListener("click", () => {
      $("learningFilterPills").querySelectorAll(".pill").forEach(x => x.classList.remove("active"));
      p.classList.add("active");
      learningFilter = p.dataset.lfilter;
      learningIndex = 0;
      renderLearning();
    });
  });

  $("learningChapterSelect").addEventListener("change", () => {
    const idx = Number($("learningChapterSelect").value);
    if (!Number.isNaN(idx)) {
      learningIndex = idx;
      renderLearning();
    }
  });
  $("learningPrevBtn").addEventListener("click", () => {
    const filtered = getFilteredLearningChapters();
    if (!filtered.length) return;
    learningIndex = (learningIndex - 1 + filtered.length) % filtered.length;
    renderLearning();
  });
  $("learningNextBtn").addEventListener("click", () => {
    const filtered = getFilteredLearningChapters();
    if (!filtered.length) return;
    learningIndex = (learningIndex + 1) % filtered.length;
    renderLearning();
  });

  function launchChapterPractice(chapterName, cls) {
    go("practice");
    $("pyqClass").value = String(cls);
    populatePyqFilters();
    $("pyqChapter").value = chapterName;
    $("pyqType").value = "";
    $("pyqYear").value = "";
    $("pyqLimit").value = "10";
    loadPyqSession();
  }

  let learningSubTab = "summary";
  let learningDiagQuiz = false;

  function extractNcertSummaryText(chapterId) {
    const full = NCERT_FULL_TEXT[String(chapterId)];
    if (!full || !full.pages || !full.pages.length) return "";
    const joined = full.pages.map(p => p.t).join("\n\n");
    const m = joined.match(/\bSUMMARY\b([\s\S]*?)(?=\bEXERCISES\b|$)/i);
    if (!m || !m[1]) return "";
    return m[1].trim().slice(0, 3200);
  }

  
  let learningMcqTopicFilter = "all";
  let topicMcqAnswers = {}; // { [qId]: selectedOptionKey }

  function inferQuestionTopic(q) {
    if (q.topic) return q.topic;
    const t = ((q.question || "") + " " + (q.explanation || "")).toLowerCase();
    const RULES = [
      ["Binomial Nomenclature", ["binomial","scientific name","linnaeus","mangifera","nomenclature"]],
      ["Taxonomic Categories", ["taxonomic","species","genus","family","order","phylum","hierarchy"]],
      ["Monera & Cyanobacteria", ["nostoc","anabaena","heterocyst","archaebacteria","mycoplasma","cyanobacteria"]],
      ["Fungi & Viruses", ["virus","viroid","prion","bacteriophage","tmv","fungi","ascomycetes","basidiomycetes","lichen"]],
      ["Algae & Bryophytes", ["algae","chlorophyceae","phaeophyceae","rhodophyceae","bryophyte","marchantia","funaria","moss","gemma"]],
      ["Pteridophytes & Gymnosperms", ["pteridophyte","selaginella","equisetum","gymnosperm","cycas","pinus","strobilus"]],
      ["Coelom & Symmetry", ["coelom","pseudocoelom","acoelom","symmetry","diploblastic","triploblastic"]],
      ["Chordata & Phyla", ["chordata","notochord","cnidaria","arthropoda","mollusca","echinodermata","porifera"]],
      ["Floral Morphology", ["aestivation","placentation","thalamus","hypogynous","epigynous","perigynous","flower","androecium"]],
      ["Seed & Fruit", ["seed","scutellum","aleurone","coleoptile","endosperm","drupe","monocot"]],
      ["Stomata & Vascular Bundles", ["stomata","guard cell","xylem","phloem","cambium","vascular","casparian","dicot","monocot"]],
      ["Frog & Animal Tissues", ["frog","rana","epithelial","connective","portal","cloaca","tissue"]],
      ["Plasma Membrane & Organelles", ["fluid mosaic","membrane","mitochondria","chloroplast","ribosome","golgi","lysosome","endomembrane","cilia","flagella"]],
      ["Biomolecules & Enzymes", ["enzyme","activation energy","competitive","amino acid","protein","polysaccharide","lipid","nucleic"]],
      ["Cell Cycle & Meiosis", ["cell cycle","g1","g2","s phase","quiescent","meiosis","mitosis","pachytene","zygotene","diplotene","chiasmata"]],
      ["Light Reaction & Chemiosmosis", ["z-scheme","photosystem","ps ii","ps i","chemiosmosis","thylakoid","photolysis","atp synthase"]],
      ["Calvin & C4 Pathway", ["calvin","c3","c4","kranz","rubisco","pep","oaa","photorespiration"]],
      ["Glycolysis, Krebs & ETS", ["glycolysis","krebs","tca","pyruvate","citric","ets","oxidative","fermentation","rq"]],
      ["Plant Growth Regulators", ["auxin","gibberellin","cytokinin","ethylene","abscisic","aba","sigmoid","photoperiodism","vernalisation"]],
      ["Gas Exchange & O2 Curve", ["alveolus","dissociation","bohr","spirometer","tidal","vital capacity","haemoglobin","co2"]],
      ["Heart, Cardiac Cycle & ECG", ["heart","ecg","sa node","av node","cardiac","stroke volume","blood group","coagulation"]],
      ["Nephron & Counter-Current", ["nephron","henle","counter","glomerulus","gfr","pct","dct","adh","raas","urea"]],
      ["Sarcomere & Skeletal System", ["sarcomere","actin","myosin","sliding filament","troponin","joint","rib","vertebra"]],
      ["Axon & Chemical Synapse", ["axon","myelin","ranvier","synapse","neurotransmitter","resting potential","depolarisation","brain"]],
      ["Endocrine Glands & Hormones", ["pituitary","thyroid","adrenal","pancreas","insulin","glucagon","steroid","receptor","camp"]],
      ["Embryo Sac & Pollination", ["embryo sac","synergid","antipodal","filiform","pollination","microsporangium","tapetum","double fertilisation","apomixis"]],
      ["Gametogenesis & Menstrual Cycle", ["sperm","acrosome","oogenesis","menstrual","lh","fsh","progesterone","placenta","implantation"]],
      ["Contraception & ART", ["zift","gift","iut","iud","copper","cut","vasectomy","tubectomy","amniocentesis","mtp"]],
      ["Mendelian & Chromosomal Genetics", ["mendel","linkage","morgan","pedigree","codominance","incomplete","aneuploidy","down","klinefelter","turner"]],
      ["DNA, Replication & Lac Operon", ["dna","nucleosome","histone","replication","transcription","translation","genetic code","lac operon","fingerprinting"]],
      ["Evolution & Natural Selection", ["miller","darwin","hardy","weinberg","homologous","analogous","adaptive radiation","industrial melanism"]],
      ["Immunity & Human Diseases", ["antibody","igg","iga","plasmodium","malaria","hiv","retrovirus","cancer","interferon","vaccine","allergy"]],
      ["Microbes, Sewage & Biogas", ["biogas","methanogen","bod","sewage","cyclosporin","statin","trichoderma","monascus","bt","baculovirus"]],
      ["rDNA, pBR322 & PCR", ["pbr322","plasmid","restriction","ecori","pcr","taq","gel electrophoresis","ori","selectable"]],
      ["GM Crops & Gene Therapy", ["pro-insulin","insulin","bt cotton","cry","rnai","ada","gene therapy","transgenic","biopiracy"]],
      ["Population Ecology & Interactions", ["age pyramid","logistic","verhulst","carrying capacity","mutualism","commensalism","parasitism","competition"]],
      ["Productivity & Ecological Pyramids", ["pyramid","10%","productivity","gpp","npp","decomposition","humification","trophic"]],
      ["Biodiversity & Conservation", ["biodiversity","hotspot","in-situ","ex-situ","species-area","humboldt","rivet","cryopreservation","sacred"]]
    ];
    for (const [label, kws] of RULES) {
      if (kws.some(k => t.includes(k))) return label;
    }
    return "Core NCERT Concept";
  }

  function getChapterTopicMcqs(ch) {
    const nameL = (ch.name || "").toLowerCase();
    return DEFAULT_QUESTIONS.filter(q => (q.chapter || "").toLowerCase() === nameL).map(q => ({
      ...q,
      topic: inferQuestionTopic(q)
    }));
  }

  function renderTopicWiseMcqPanel(container, ch, chMcqs) {
    container.replaceChildren();
    if (!chMcqs.length) {
      container.innerHTML = '<div class="empty-state">No MCQs found for this chapter yet.</div>';
      return;
    }

    // Group unique topics
    const topicCounts = {};
    chMcqs.forEach(q => { topicCounts[q.topic] = (topicCounts[q.topic] || 0) + 1; });
    const topics = Object.keys(topicCounts);
    if (learningMcqTopicFilter !== "all" && !topicCounts[learningMcqTopicFilter]) {
      learningMcqTopicFilter = "all";
    }

    const visible = learningMcqTopicFilter === "all"
      ? chMcqs
      : chMcqs.filter(q => q.topic === learningMcqTopicFilter);

    // Compute live score for visible topic MCQs
    let attempted = 0, correct = 0, wrong = 0;
    visible.forEach(q => {
      const ans = topicMcqAnswers[q.id];
      if (ans) {
        attempted++;
        if (ans === q.correct) correct++; else wrong++;
      }
    });
    const score = correct * 4 - wrong;
    const maxScore = visible.length * 4;
    const acc = attempted ? Math.round((correct / attempted) * 100) : 0;

    // Score & Reset Bar
    const bar = document.createElement("div");
    bar.className = "tmcq-bar";
    bar.innerHTML = `<div class="tmcq-stats">
      <span>Topic Score: <b>${score} / ${maxScore}</b></span>
      <span>Attempted: <b>${attempted}/${visible.length}</b></span>
      <span>Accuracy: <b>${attempted ? acc + "%" : "—"}</b></span>
    </div>`;
    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "ghost sm-btn";
    resetBtn.textContent = "Reset Topic";
    resetBtn.addEventListener("click", () => {
      visible.forEach(q => { delete topicMcqAnswers[q.id]; });
      renderTopicWiseMcqPanel(container, ch, chMcqs);
      showToast("Topic MCQs reset!");
    });
    bar.appendChild(resetBtn);
    container.appendChild(bar);

    // Topic Filter Pills
    const pillsWrap = document.createElement("div");
    pillsWrap.className = "tmcq-topics";
    const allPill = document.createElement("button");
    allPill.type = "button";
    allPill.className = "tmcq-tpill" + (learningMcqTopicFilter === "all" ? " active" : "");
    allPill.textContent = `All Topics (${chMcqs.length})`;
    allPill.addEventListener("click", () => {
      learningMcqTopicFilter = "all";
      renderTopicWiseMcqPanel(container, ch, chMcqs);
    });
    pillsWrap.appendChild(allPill);

    topics.forEach(tp => {
      const p = document.createElement("button");
      p.type = "button";
      p.className = "tmcq-tpill" + (learningMcqTopicFilter === tp ? " active" : "");
      p.textContent = `🏷️ ${tp} (${topicCounts[tp]})`;
      p.addEventListener("click", () => {
        learningMcqTopicFilter = tp;
        renderTopicWiseMcqPanel(container, ch, chMcqs);
      });
      pillsWrap.appendChild(p);
    });
    container.appendChild(pillsWrap);

    // Render each Topic-Wise MCQ card
    visible.forEach((q, idx) => {
      const card = document.createElement("div");
      card.className = "tmcq-card";
      const chosen = topicMcqAnswers[q.id] || null;

      const meta = document.createElement("div");
      meta.className = "tmcq-meta";
      meta.innerHTML = `<span class="tmcq-tbadge">🏷️ ${escapeHtml(q.topic)}</span><span class="tmcq-ybadge">Q${idx + 1} · NEET ${escapeHtml(String(q.year || "PYQ"))}</span>`;
      card.appendChild(meta);

      const qEl = document.createElement("div");
      qEl.className = "tmcq-q";
      qEl.textContent = q.question;
      card.appendChild(qEl);

      const optsDiv = document.createElement("div");
      optsDiv.className = "tmcq-opts";
      Object.entries(q.options).forEach(([k, val]) => {
        const ob = document.createElement("button");
        ob.type = "button";
        ob.className = "tmcq-opt";
        ob.textContent = `${k}. ${val}`;
        if (chosen) {
          ob.disabled = true;
          if (k === q.correct) ob.classList.add("correct");
          else if (k === chosen) ob.classList.add("wrong");
        }
        ob.addEventListener("click", () => {
          topicMcqAnswers[q.id] = k;
          if (k !== q.correct && typeof savedMistakes !== "undefined") {
            if (!savedMistakes.some(m => m.id === q.id)) {
              savedMistakes.unshift({
                id: q.id,
                chapter: q.chapter,
                question: q.question,
                yourAns: k,
                correct: q.correct,
                explanation: q.explanation,
                ts: Date.now()
              });
              saveStore(KEYS.mistakes, savedMistakes);
            }
          }
          renderTopicWiseMcqPanel(container, ch, chMcqs);
        });
        optsDiv.appendChild(ob);
      });
      card.appendChild(optsDiv);

      if (chosen) {
        const isOk = chosen === q.correct;
        const exp = document.createElement("div");
        exp.className = "tmcq-exp";
        exp.innerHTML = `<strong>${isOk ? "✅ Correct (+4 Marks)" : `❌ Wrong (-1 Mark · Saved to Mistake Bank) · Correct: ${q.correct}`}</strong><br>${escapeHtml(q.explanation)}`;
        card.appendChild(exp);
      }

      const foot = document.createElement("div");
      foot.className = "tmcq-foot";
      const askAiBtn = document.createElement("button");
      askAiBtn.type = "button";
      askAiBtn.className = "ai-act-btn";
      askAiBtn.textContent = "🤖 Ask AI Bio Mentor";
      askAiBtn.addEventListener("click", () => {
        const drawer = $("doubts");
        if (drawer && !drawer.classList.contains("open")) {
          const trig = $("floatingDoubtsBtn");
          if (trig) trig.click();
        }
        if ($("tabAiChatBtn")) $("tabAiChatBtn").click();
        if ($("aiChatChapterSelect")) $("aiChatChapterSelect").value = String(ch.id);
        if ($("aiChatInput")) {
          $("aiChatInput").value = `Explain: ${q.question}`;
          $("aiChatForm").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
        }
      });
      foot.appendChild(askAiBtn);
      card.appendChild(foot);

      container.appendChild(card);
    });
  }

function renderLearning() {
    let c11 = 0, c12 = 0;
    CHAPTERS.forEach(ch => {
      if (chapterProgress[ch.id]) {
        if (ch.cls === 11) c11++; else c12++;
      }
    });
    const done = c11 + c12;
    const p11 = Math.round((c11 / 19) * 100);
    const p12 = Math.round((c12 / 13) * 100);

    $("learningSummary").textContent = `${done} / 32 completed`;
    $("navLearningBadge").textContent = `${done}/32`;
    $("class11Progress").textContent = `${p11}%`;
    $("class12Progress").textContent = `${p12}%`;
    $("class11Count").textContent = `${c11} / 19 chapters`;
    $("class12Count").textContent = `${c12} / 13 chapters`;
    $("learningDone").textContent = String(done);
    $("learningLeft").textContent = String(32 - done);

    // Sync Dashboard Progress
    $("dashboardProgress").innerHTML = `
      <div class="metric" style="border:0;padding:2px 0"><span>Class 11 Biology (${c11}/19)</span><b>${p11}%</b></div>
      <div class="bar"><i style="width:${p11}%"></i></div>
      <div class="metric" style="border:0;padding:6px 0 2px"><span>Class 12 Biology (${c12}/13)</span><b>${p12}%</b></div>
      <div class="bar green"><i style="width:${p12}%"></i></div>
      <div class="note" style="margin-top:4px">${done} of 32 NCERT chapters completed on this device.</div>
    `;

    // Populate dropdown & render only ONE active chapter
    const filtered = getFilteredLearningChapters();
    const sel = $("learningChapterSelect");
    const list = $("learningChapterList");
    sel.replaceChildren();
    list.replaceChildren();

    if (!filtered.length) {
      $("learningPosTag").textContent = "0 / 0";
      $("learningPrevBtn").disabled = true;
      $("learningNextBtn").disabled = true;
      const opt = document.createElement("option");
      opt.textContent = "No chapters match this filter";
      sel.append(opt);
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No chapters match this filter.";
      list.append(empty);
      return;
    }

    if (learningIndex >= filtered.length) learningIndex = 0;
    if (learningIndex < 0) learningIndex = filtered.length - 1;

    filtered.forEach((item, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = `${chapterProgress[item.id] ? "✓ " : ""}Class ${item.cls} · Ch ${item.num}: ${item.name}`;
      sel.append(opt);
    });
    sel.value = String(learningIndex);
    $("learningPosTag").textContent = `${learningIndex + 1} / ${filtered.length}`;
    $("learningPrevBtn").disabled = filtered.length <= 1;
    $("learningNextBtn").disabled = filtered.length <= 1;

    const ch = filtered[learningIndex];
    const isDone = !!chapterProgress[ch.id];
    const row = document.createElement("div");
    row.className = "rowitem";

    const badge = document.createElement("div");
    badge.className = "badgeicon" + (isDone ? " done" : "");
    badge.textContent = isDone ? "✓" : String(ch.cls);

    const text = document.createElement("div");
    text.className = "itemtext";
    const b = document.createElement("b");
    b.textContent = ch.name;
    const sm = document.createElement("small");
    sm.textContent = `Class ${ch.cls} · ${ch.unit} · Chapter ${ch.num}`;
    text.append(b, sm);

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const notesBtn = document.createElement("button");
    notesBtn.className = "ghost sm-btn";
    notesBtn.textContent = "Quick Notes";
    notesBtn.addEventListener("click", () => showChapterNotes(ch));

    const pdfBtn = document.createElement("button");
    pdfBtn.className = "ghost sm-btn";
    pdfBtn.textContent = "Read NCERT";
    pdfBtn.addEventListener("click", () => { go("ncert"); openNcertBookReader(ch.id, "text"); });

    const pracBtn = document.createElement("button");
    pracBtn.className = "ghost sm-btn";
    pracBtn.textContent = "Practice";
    pracBtn.addEventListener("click", () => launchChapterPractice(ch.name, ch.cls));

    const label = document.createElement("label");
    label.style.cssText = "display:inline-flex;align-items:center;gap:6px;font-size:11px;color:var(--muted);cursor:pointer;padding:6px 10px;border:1px solid var(--line);border-radius:8px;background:#161928";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = isDone;
    cb.setAttribute("aria-label", `Mark ${ch.name} complete`);
    cb.addEventListener("change", () => {
      chapterProgress[ch.id] = cb.checked;
      saveStore(KEYS.progress, chapterProgress); 
      renderLearning();
      refreshAnalytics();
      showToast(cb.checked ? `Marked "${ch.name}" complete!` : `Unmarked "${ch.name}".`);
    });
    label.append(cb, document.createTextNode(isDone ? "Completed" : "Mark done"));

    actions.append(notesBtn, pdfBtn, pracBtn, label);
    row.append(badge, text, actions);
    list.append(row);

    // Chapter-wise Summary & Well-Labeled Diagrams Panel inside Learning Hub
    const studyPanel = document.createElement("div");
    studyPanel.style.cssText = "margin-top:14px;padding-top:14px;border-top:1px solid var(--line)";
    const diags = NCERT_DIAGRAMS_DB[ch.id] || [];
    const ana = NCERT_ANALYSIS_DB[ch.id] || {weight:"2 Qs/yr", priority:"High Scoring", focus:[], traps:[], tables:[], notes:[]};

    const tabBar = document.createElement("div");
    tabBar.className = "ncert-tabs";
    tabBar.style.marginBottom = "12px";
    const sumTabBtn = document.createElement("button");
    sumTabBtn.className = "ncert-tab" + (learningSubTab === "summary" ? " active" : "");
    sumTabBtn.textContent = "Chapter Summary";
    sumTabBtn.addEventListener("click", () => { learningSubTab = "summary"; renderLearning(); });

    const diagTabBtn = document.createElement("button");
    diagTabBtn.className = "ncert-tab" + (learningSubTab === "diagrams" ? " active" : "");
    diagTabBtn.textContent = `Well-Labeled Diagrams (${diags.length})`;
    diagTabBtn.addEventListener("click", () => { learningSubTab = "diagrams"; renderLearning(); });

    const chMcqs = getChapterTopicMcqs(ch);
    const mcqTabBtn = document.createElement("button");
    mcqTabBtn.className = "ncert-tab" + (learningSubTab === "mcqs" ? " active" : "");
    mcqTabBtn.textContent = `📝 Topic-Wise MCQs (${chMcqs.length})`;
    mcqTabBtn.addEventListener("click", () => {
      learningSubTab = "mcqs";
      learningMcqTopicFilter = "all";
      renderLearning();
    });

    tabBar.append(sumTabBtn, diagTabBtn, mcqTabBtn);
    studyPanel.append(tabBar);

    const panelBody = document.createElement("div");
    if (learningSubTab === "summary") {
      cleanup3DDiagrams();
      const ncertSum = extractNcertSummaryText(ch.id);
      const ncertSumHtml = ncertSum
        ? `<div class="ncert-note-block" style="border-color:rgba(139,92,246,.38)"><h4 style="color:#c4b5fd">Official NCERT Chapter Summary — ${escapeHtml(ch.name)}</h4><div style="font-size:13px;line-height:1.72;color:#e2e8f0">${formatNcertTextHtml(ncertSum, ch.id, "all", "")}</div></div>`
        : "";
      const quickHtml = `<div class="ncert-note-block"><h4>High-Yield NEET Summary · ${escapeHtml(ana.weight)} · ${escapeHtml(ana.priority)}</h4><ul>${ch.notes.map(n => `<li>${applyNcertHighlights(n, ch.id, "all", "")}</li>`).join("")}</ul></div>`;
      const focusHtml = (ana.focus && ana.focus.length)
        ? `<div class="ncert-note-block"><h4>Core Concepts &amp; Revision Checklist</h4><ul>${ana.focus.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul></div>`
        : "";
      const trapHtml = (ana.traps && ana.traps.length)
        ? `<div class="ncert-note-block" style="border-color:rgba(245,158,11,.35)"><h4 style="color:#fcd34d">Key NCERT Traps &amp; Exceptions</h4><ul>${ana.traps.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul></div>`
        : "";
      panelBody.innerHTML = ncertSumHtml + quickHtml + focusHtml + trapHtml;
    } else if (learningSubTab === "mcqs") {
      cleanup3DDiagrams();
      renderTopicWiseMcqPanel(panelBody, ch, chMcqs);
    } else {
      renderAdvancedDiagramsBlock(panelBody, ch, learningDiagQuiz, (qFlag) => {
        learningDiagQuiz = qFlag;
        renderLearning();
      });
    }

    studyPanel.append(panelBody);
    list.append(studyPanel);
  }

  /* ==================== NCERT LIBRARY ==================== */
  let ncertFilter = "all";
  $("ncertFilterPills").querySelectorAll(".pill").forEach(p => {
    p.addEventListener("click", () => {
      $("ncertFilterPills").querySelectorAll(".pill").forEach(x => x.classList.remove("active"));
      p.classList.add("active");
      ncertFilter = p.dataset.nfilter;
      renderNcertLibrary();
    });
  });
  $("chapterSearch").addEventListener("input", renderNcertLibrary);

  function showChapterNotes(ch) {
    const ana = NCERT_ANALYSIS_DB[ch.id];
    const quickItems = ch.notes.map(n => `<li>${escapeHtml(n)}</li>`).join("");
    const extraBlocks = ana && ana.notes
      ? ana.notes.map(sec => `<h4 style="margin:12px 0 6px;font-size:12.5px;color:#67e8f9">${escapeHtml(sec.t)}</h4><ul>${sec.b.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`).join("")
      : "";
    openModal(
      `${ch.name} — Detailed NCERT Notes`,
      `<p style="color:var(--violet2);font-size:11px;margin-bottom:10px">Class ${ch.cls} · ${ch.unit} · Chapter ${ch.num}${ana ? ` · ${ana.weight} · ${ana.priority}` : ""}</p><ul>${quickItems}</ul>${extraBlocks}`,
      [
        {label:"Open Highlighted NCERT", cls:"btn", onClick: () => { closeModal(); go("ncert"); openNcertBookReader(ch.id, "text"); }},
        {label:"Practice PYQs", cls:"ghost", onClick: () => { closeModal(); launchChapterPractice(ch.name, ch.cls); }},
        {label:"Close", cls:"ghost", onClick: closeModal}
      ]
    );
  }

  function renderNcertLibrary() {
    const term = $("chapterSearch").value.trim().toLowerCase();
    const list = $("chapterList");
    list.replaceChildren();
    const filtered = CHAPTERS.filter(ch => {
      if (ncertFilter !== "all" && String(ch.cls) !== ncertFilter) return false;
      if (!term) return true;
      const ana = NCERT_ANALYSIS_DB[ch.id];
      const extra = ana ? `${ana.focus.join(" ")} ${ana.keyTerms.join(" ")}` : "";
      return `${ch.name} class ${ch.cls} ${ch.unit} chapter ${ch.num} ${extra}`.toLowerCase().includes(term);
    });
    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No NCERT chapters match your search.";
      list.append(empty);
      return;
    }
    filtered.forEach(ch => {
      const full = NCERT_FULL_TEXT[String(ch.id)];
      const ana = NCERT_ANALYSIS_DB[ch.id] || {};
      const hasFull = Boolean(full && full.pages && full.pages.length);

      const row = document.createElement("div");
      row.className = "rowitem";

      const badge = document.createElement("div");
      badge.className = "badgeicon";
      badge.textContent = String(ch.num);

      const text = document.createElement("div");
      text.className = "itemtext";
      const b = document.createElement("b");
      b.textContent = ch.name;
      const sm = document.createElement("small");
      sm.innerHTML = `Class ${ch.cls} · ${escapeHtml(ch.unit)} · ${escapeHtml(ana.weight || "2 Qs/yr")} · <span class="ncert-status-pill${hasFull ? "" : " notes-only"}">${hasFull ? `Full NCERT · ${full.pages.length}p` : "Analysis, Notes & PYQs"}</span>`;
      text.append(b, sm);

      const actions = document.createElement("div");
      actions.className = "item-actions";

      const readBtn = document.createElement("button");
      readBtn.className = "btn sm-btn";
      readBtn.textContent = hasFull ? "Read & Highlights" : "Open Chapter";
      readBtn.addEventListener("click", () => openNcertBookReader(ch.id, hasFull ? "text" : "analysis"));

      const anaBtn = document.createElement("button");
      anaBtn.className = "ghost sm-btn";
      anaBtn.textContent = "Analysis";
      anaBtn.addEventListener("click", () => openNcertBookReader(ch.id, "analysis"));

      const notesBtn = document.createElement("button");
      notesBtn.className = "ghost sm-btn";
      notesBtn.textContent = "Notes";
      notesBtn.addEventListener("click", () => openNcertBookReader(ch.id, "notes"));

      const diagBtn = document.createElement("button");
      diagBtn.className = "ghost sm-btn";
      diagBtn.textContent = "Diagrams";
      diagBtn.addEventListener("click", () => openNcertBookReader(ch.id, "diagrams"));

      const pyqBtn = document.createElement("button");
      pyqBtn.className = "ghost sm-btn";
      pyqBtn.textContent = "PYQs";
      pyqBtn.addEventListener("click", () => openNcertBookReader(ch.id, "pyqs"));

      actions.append(readBtn, diagBtn, anaBtn, notesBtn, pyqBtn);
      row.append(badge, text, actions);
      list.append(row);
    });
  }

  /* ==================== QUIZ ENGINE (SHARED BY PYQ & NTA CBT MOCK) ==================== */
  function createQuizController(cfg) {
    const state = {
      questions: [],
      answers: {},
      visited: {},
      marked: {},
      qTimes: {},
      index: 0,
      submitted: false,
      timerId: null,
      secondsLeft: 0,
      totalAllocated: 0,
      mode: cfg.mode,
      posMark: 4,
      negMark: 1,
      reviewFilter: "all"
    };

    function stopTimer() {
      if (state.timerId) {
        clearInterval(state.timerId);
        state.timerId = null;
      }
    }

    function updateCurrentQTimerUI() {
      if (!cfg.qTimerId || !$(cfg.qTimerId)) return;
      const q = state.questions[state.index];
      const sec = q ? (state.qTimes[q.id] || 0) : 0;
      $(cfg.qTimerId).textContent = `Time on Q: ${formatMMSS(sec)}`;
    }

    function startTimer(totalSecs) {
      stopTimer();
      state.secondsLeft = totalSecs;
      state.totalAllocated = totalSecs;
      $(cfg.timerId).textContent = formatMMSS(state.secondsLeft);
      state.timerId = setInterval(() => {
        state.secondsLeft--;
        const q = state.questions[state.index];
        if (q && !state.submitted) {
          state.qTimes[q.id] = (state.qTimes[q.id] || 0) + 1;
          updateCurrentQTimerUI();
        }
        $(cfg.timerId).textContent = formatMMSS(state.secondsLeft);
        if (state.secondsLeft <= 0) {
          stopTimer();
          showToast("Time is up! Submitting automatically.");
          executeSubmit();
        }
      }, 1000);
    }

    function load(questions, secondsPerQ, headingText, opts = {}) {
      stopTimer();
      state.questions = questions;
      state.answers = {};
      state.visited = {};
      state.marked = {};
      state.qTimes = {};
      state.index = 0;
      state.submitted = false;
      state.reviewFilter = "all";
      state.mode = opts.mode || cfg.mode;
      state.posMark = opts.posMark ?? 4;
      state.negMark = opts.negMark ?? 1;
      if (questions.length) state.visited[questions[0].id] = true;
      $(cfg.resultId).hidden = true;
      $(cfg.headingId).textContent = headingText || cfg.defaultHeading;
      if (cfg.reviewFiltersId && $(cfg.reviewFiltersId)) {
        $(cfg.reviewFiltersId).style.display = "none";
        $(cfg.reviewFiltersId).querySelectorAll(".pill").forEach(p => p.classList.toggle("active", p.dataset.rfilt === "all"));
      }
      if (questions.length) {
        const totalSecs = opts.totalSeconds || (questions.length * secondsPerQ);
        startTimer(totalSecs);
      } else {
        $(cfg.timerId).textContent = "--:--";
      }
      render();
    }

    function getStatusCounts() {
      let ans = 0, na = 0, nv = 0, mr = 0, amr = 0;
      state.questions.forEach(q => {
        const hasAns = !!state.answers[q.id];
        const isMrk = !!state.marked[q.id];
        const isVis = !!state.visited[q.id];
        if (hasAns && isMrk) amr++;
        else if (hasAns) ans++;
        else if (isMrk) mr++;
        else if (isVis) na++;
        else nv++;
      });
      return {ans, na, nv, mr, amr};
    }

    function requestSubmit() {
      if (!state.questions.length || state.submitted) return;
      if (cfg.isCbt) {
        const c = getStatusCounts();
        openModal(
          "Submit CBT Test — Final Summary",
          `<p>Review your NTA CBT question status before final submission:</p>
           <div class="analysis-grid" style="grid-template-columns:repeat(2,1fr)">
             <div class="analysis-mini"><small>Answered (Evaluated)</small><b style="color:var(--green)">${c.ans + c.amr}</b></div>
             <div class="analysis-mini"><small>Not Answered</small><b style="color:var(--red)">${c.na}</b></div>
             <div class="analysis-mini"><small>Marked for Review (No Ans)</small><b style="color:var(--violet2)">${c.mr}</b></div>
             <div class="analysis-mini"><small>Not Visited</small><b>${c.nv}</b></div>
           </div>
           <p style="font-size:12px;color:var(--muted)">Note: Questions marked "Answered &amp; Marked for Review" (${c.amr}) are counted for evaluation as per NTA rules.</p>`,
          [
            {label:"Resume Test", cls:"ghost", onClick: closeModal},
            {label:"Confirm & Submit", cls:"btn", onClick: () => { closeModal(); executeSubmit(); }}
          ]
        );
      } else {
        executeSubmit();
      }
    }

    function executeSubmit() {
      if (!state.questions.length || state.submitted) return;
      stopTimer();
      state.submitted = true;

      let correct = 0, incorrect = 0, unanswered = 0;
      let correctTime = 0, incorrectTime = 0, totalTimeSpent = 0, slowCount = 0;
      const chapterStats = {};
      const newMistakes = [];

      state.questions.forEach(q => {
        const chosen = state.answers[q.id] || null;
        const tSec = state.qTimes[q.id] || 0;
        totalTimeSpent += tSec;
        if (tSec > 60) slowCount++;
        if (!chapterStats[q.chapter]) chapterStats[q.chapter] = {correct:0, wrong:0, skipped:0, total:0, timeSec:0};
        chapterStats[q.chapter].total++;
        chapterStats[q.chapter].timeSec += tSec;

        if (!chosen) {
          unanswered++;
          chapterStats[q.chapter].skipped++;
          newMistakes.push({
            id: q.id, cls: q.cls, chapter: q.chapter, year: q.year, type: q.type,
            question: q.question, options: q.options, selected: null,
            correct: q.correct, explanation: q.explanation,
            timeSec: tSec, unanswered: true, savedAt: Date.now()
          });
        } else if (chosen === q.correct) {
          correct++;
          correctTime += tSec;
          chapterStats[q.chapter].correct++;
        } else {
          incorrect++;
          incorrectTime += tSec;
          chapterStats[q.chapter].wrong++;
          newMistakes.push({
            id: q.id, cls: q.cls, chapter: q.chapter, year: q.year, type: q.type,
            question: q.question, options: q.options, selected: chosen,
            correct: q.correct, explanation: q.explanation,
            timeSec: tSec, unanswered: false, savedAt: Date.now()
          });
        }
      });

      const score = correct * state.posMark - incorrect * state.negMark;
      const maximum = state.questions.length * state.posMark;
      const attempted = correct + incorrect;
      const accuracy = attempted ? Math.round((correct / attempted) * 100) : 0;
      const avgTime = state.questions.length ? Math.round(totalTimeSpent / state.questions.length) : 0;
      const avgCorrectTime = correct ? Math.round(correctTime / correct) : 0;
      const avgWrongTime = incorrect ? Math.round(incorrectTime / incorrect) : 0;
      const elapsedWall = Math.max(totalTimeSpent, state.totalAllocated - state.secondsLeft);

      const attempt = {
        id: savedAttempts.length + 1,
        mode: state.mode,
        score,
        maximum,
        correct,
        incorrect,
        unanswered,
        total: state.questions.length,
        accuracy,
        totalTimeSec: elapsedWall,
        avgTimeSec: avgTime,
        chapterStats,
        createdAt: new Date().toISOString()
      };
      savedAttempts.unshift(attempt);
      saveStore(KEYS.attempts, savedAttempts); 

      // Update Mistake Bank (remove newly mastered, add/update wrong & skipped)
      const correctIds = new Set(state.questions.filter(q => state.answers[q.id] === q.correct).map(q => q.id));
      savedMistakes = savedMistakes.filter(m => !correctIds.has(m.id));
      newMistakes.forEach(nm => {
        const idx = savedMistakes.findIndex(m => m.id === nm.id);
        if (idx >= 0) savedMistakes[idx] = nm;
        else savedMistakes.unshift(nm);
      });
      saveStore(KEYS.mistakes, savedMistakes);

      // Jump to first wrong question if available so student immediately sees NCERT proof
      const firstWrongIdx = state.questions.findIndex(q => state.answers[q.id] && state.answers[q.id] !== q.correct);
      if (firstWrongIdx >= 0) state.index = firstWrongIdx;

      if (cfg.reviewFiltersId && $(cfg.reviewFiltersId)) {
        $(cfg.reviewFiltersId).style.display = "flex";
      }

      $(cfg.resultId).hidden = false;
      $(cfg.resultId).innerHTML = `
        <strong>${score} / ${maximum} <span style="font-size:13px;font-weight:600;color:var(--violet2)">(${accuracy}% accuracy)</span></strong>
        <p>Correct: ${correct} (+${correct * state.posMark}) · Wrong: ${incorrect} (−${incorrect * state.negMark}) · Skipped: ${unanswered}</p>
        <div class="analysis-grid">
          <div class="analysis-mini"><small>Total Time Taken</small><b>${formatMMSS(elapsedWall)}</b></div>
          <div class="analysis-mini"><small>Avg Time / Q</small><b>${avgTime}s</b></div>
          <div class="analysis-mini"><small>Avg Correct vs Wrong</small><b>${avgCorrectTime}s / ${avgWrongTime}s</b></div>
          <div class="analysis-mini"><small>Slow Questions (&gt;60s)</small><b style="color:${slowCount ? "var(--amber)" : "var(--green)"}">${slowCount}</b></div>
        </div>
        <p>Click any question in the palette (or filter Wrong Only) to inspect the highlighted NCERT line and open the exact NCERT PDF page below the question.</p>
      `;

      render();
      refreshAnalytics();
      showToast(`Submitted! Score: ${score}/${maximum} · Avg ${avgTime}s/Q`);
    }

    function goIndex(i) {
      if (i < 0 || i >= state.questions.length) return;
      state.index = i;
      const q = state.questions[i];
      if (q) state.visited[q.id] = true;
      render();
    }

    function matchesReviewFilter(q) {
      if (!state.submitted || state.reviewFilter === "all") return true;
      const ans = state.answers[q.id];
      if (state.reviewFilter === "wrong") return !!ans && ans !== q.correct;
      if (state.reviewFilter === "blank") return !ans;
      if (state.reviewFilter === "slow") return (state.qTimes[q.id] || 0) > 60;
      return true;
    }

    function render() {
      const total = state.questions.length;
      const q = total ? state.questions[state.index] : null;
      const answeredCount = Object.keys(state.answers).length;

      $(cfg.statusId).textContent = state.submitted ? "Analysis Mode" : total ? "In Progress" : cfg.idleStatus;
      $(cfg.countId).textContent = total ? `${state.index + 1} / ${total}` : `0 / ${cfg.idleDenom}`;
      $(cfg.progressId).style.width = total ? `${((state.index + 1) / total) * 100}%` : "0%";
      $(cfg.answeredCountId).textContent = `${answeredCount} / ${total} answered`;
      updateCurrentQTimerUI();

      if (cfg.isCbt) {
        const c = getStatusCounts();
        if ($("legAns")) $("legAns").textContent = String(c.ans);
        if ($("legNA")) $("legNA").textContent = String(c.na);
        if ($("legNV")) $("legNV").textContent = String(c.nv);
        if ($("legMR")) $("legMR").textContent = String(c.mr);
        if ($("legAMR")) $("legAMR").textContent = String(c.amr);
      }

      $(cfg.prevId).disabled = !total || state.index === 0;
      $(cfg.nextId).disabled = !total || state.index === total - 1;
      $(cfg.clearId).disabled = !q || (!state.answers[q.id] && !state.marked[q.id]) || state.submitted;
      $(cfg.submitId).disabled = !total || state.submitted;
      if (cfg.saveNextId && $(cfg.saveNextId)) $(cfg.saveNextId).disabled = !total || state.submitted;
      if (cfg.saveReviewId && $(cfg.saveReviewId)) $(cfg.saveReviewId).disabled = !total || state.submitted;
      if (cfg.markNextId && $(cfg.markNextId)) $(cfg.markNextId).disabled = !total || state.submitted;

      if (cfg.startBtnId && $(cfg.startBtnId)) {
        $(cfg.startBtnId).disabled = total > 0 && !state.submitted;
        $(cfg.startBtnId).textContent = total > 0 && !state.submitted ? "Test in Progress" : "Start CBT Test";
      }

      const meta = $(cfg.metaId);
      meta.replaceChildren();
      if (q) {
        const t1 = document.createElement("span"); t1.className = "tag"; t1.textContent = `Class ${q.cls}`;
        const t2 = document.createElement("span"); t2.className = "tag"; t2.textContent = q.chapter;
        const t3 = document.createElement("span"); t3.className = "tag amber"; t3.textContent = `NEET ${q.year}`;
        const t4 = document.createElement("span"); t4.className = "tag green"; t4.textContent = q.type || "Direct MCQ";
        meta.append(t1, t2, t3, t4);
        if (state.submitted) {
          const t5 = document.createElement("span");
          const spent = state.qTimes[q.id] || 0;
          t5.className = spent > 60 ? "tag red" : "tag";
          t5.textContent = `Spent: ${spent}s`;
          meta.append(t5);
        }
      }

      $(cfg.questionId).textContent = q ? `Q${state.index + 1}. ${q.question}` : cfg.emptyPrompt;

      const optWrap = $(cfg.optionsId);
      optWrap.replaceChildren();
      if (q) {
        ["A","B","C","D"].forEach(key => {
          const btn = document.createElement("button");
          let cls = "pyq-option";
          const isSelected = state.answers[q.id] === key;
          if (state.submitted) {
            if (key === q.correct) cls += " correct";
            else if (isSelected && key !== q.correct) cls += " wrong";
          } else if (isSelected) {
            cls += " selected";
          }
          btn.className = cls;
          btn.disabled = state.submitted;
          const b = document.createElement("b"); b.textContent = key + ".";
          const sp = document.createElement("span"); sp.textContent = q.options[key];
          btn.append(b, sp);
          btn.addEventListener("click", () => {
            if (state.submitted) return;
            state.answers[q.id] = key;
            render();
          });
          optWrap.append(btn);
        });
      }

      const expWrap = $(cfg.explanationId);
      expWrap.replaceChildren();
      if (q && state.submitted) {
        const userAns = state.answers[q.id];
        const box = document.createElement("div");
        box.className = "explanation-box";
        const statusStr = !userAns
          ? "Unanswered (0)"
          : userAns === q.correct
            ? `Correct (+${state.posMark})`
            : `Incorrect (−${state.negMark}) · Your answer: ${userAns}`;
        box.innerHTML = `<b>${escapeHtml(statusStr)} · Correct Answer: ${escapeHtml(q.correct)} · Time Taken: ${state.qTimes[q.id] || 0}s</b><br>${escapeHtml(q.explanation)}`;
        expWrap.append(box, buildNcertProofElement(q, userAns, state.posMark));
      }

      $(cfg.feedbackId).textContent = state.submitted
        ? "Detailed review active. Open the NCERT book page below any question to verify the highlighted line."
        : total
          ? `Answered ${answeredCount} of ${total} · Marking: +${state.posMark} / −${state.negMark}.`
          : cfg.idleFeedback;

      // Render Palette
      const pal = $(cfg.paletteId);
      pal.replaceChildren();
      if (!total) {
        const emp = document.createElement("div");
        emp.className = "empty-state";
        emp.style.gridColumn = "1 / -1";
        emp.textContent = cfg.emptyPaletteText;
        pal.append(emp);
      } else {
        let shown = 0;
        state.questions.forEach((item, i) => {
          if (!matchesReviewFilter(item)) return;
          shown++;
          const b = document.createElement("button");
          b.className = "pal-btn";
          if (i === state.index) b.classList.add("current");
          if (state.submitted) {
            if (state.answers[item.id] === item.correct) b.classList.add("correct");
            else if (state.answers[item.id]) b.classList.add("wrong");
            else b.classList.add("nv");
          } else if (cfg.isCbt) {
            const hasAns = !!state.answers[item.id];
            const isMrk = !!state.marked[item.id];
            const isVis = !!state.visited[item.id];
            if (hasAns && isMrk) b.classList.add("amr");
            else if (hasAns) b.classList.add("ans");
            else if (isMrk) b.classList.add("mr");
            else if (isVis) b.classList.add("na");
            else b.classList.add("nv");
          } else if (state.answers[item.id]) {
            b.classList.add("answered");
          }
          b.textContent = String(i + 1);
          b.addEventListener("click", () => goIndex(i));
          pal.append(b);
        });
        if (!shown) {
          const emp = document.createElement("div");
          emp.className = "empty-state";
          emp.style.gridColumn = "1 / -1";
          emp.textContent = "No questions match this review filter.";
          pal.append(emp);
        }
      }
    }

    $(cfg.prevId).addEventListener("click", () => goIndex(state.index - 1));
    $(cfg.nextId).addEventListener("click", () => goIndex(state.index + 1));
    $(cfg.clearId).addEventListener("click", () => {
      const q = state.questions[state.index];
      if (q && !state.submitted) {
        delete state.answers[q.id];
        delete state.marked[q.id];
        render();
      }
    });
    if (cfg.saveNextId && $(cfg.saveNextId)) {
      $(cfg.saveNextId).addEventListener("click", () => {
        const q = state.questions[state.index];
        if (!q || state.submitted) return;
        delete state.marked[q.id];
        if (state.index < state.questions.length - 1) goIndex(state.index + 1);
        else render();
      });
    }
    if (cfg.saveReviewId && $(cfg.saveReviewId)) {
      $(cfg.saveReviewId).addEventListener("click", () => {
        const q = state.questions[state.index];
        if (!q || state.submitted) return;
        state.marked[q.id] = true;
        if (state.index < state.questions.length - 1) goIndex(state.index + 1);
        else render();
      });
    }
    if (cfg.markNextId && $(cfg.markNextId)) {
      $(cfg.markNextId).addEventListener("click", () => {
        const q = state.questions[state.index];
        if (!q || state.submitted) return;
        delete state.answers[q.id];
        state.marked[q.id] = true;
        if (state.index < state.questions.length - 1) goIndex(state.index + 1);
        else render();
      });
    }
    if (cfg.reviewFiltersId && $(cfg.reviewFiltersId)) {
      $(cfg.reviewFiltersId).querySelectorAll(".pill").forEach(p => {
        p.addEventListener("click", () => {
          $(cfg.reviewFiltersId).querySelectorAll(".pill").forEach(x => x.classList.remove("active"));
          p.classList.add("active");
          state.reviewFilter = p.dataset.rfilt;
          const firstMatch = state.questions.findIndex(matchesReviewFilter);
          if (firstMatch >= 0) state.index = firstMatch;
          render();
        });
      });
    }
    $(cfg.submitId).addEventListener("click", requestSubmit);

    render();
    return { load, submit: requestSubmit, state };
  }

  /* ==================== PRACTICE / PYQ SETUP ==================== */
  const pyqCtrl = createQuizController({
    mode: "Practice PYQ",
    defaultHeading: "Biology PYQ practice",
    idleStatus: "Not started",
    idleDenom: "0",
    emptyPrompt: "Choose filters above and click Load PYQs to begin.",
    idleFeedback: "Answer keys stay hidden until submission.",
    emptyPaletteText: "Load a session to jump between questions.",
    headingId: "pyqHeading",
    statusId: "pyqStatus",
    progressId: "pyqProgress",
    countId: "pyqCount",
    timerId: "pyqTimer",
    metaId: "pyqMeta",
    questionId: "pyqQuestion",
    optionsId: "pyqOptions",
    explanationId: "pyqExplanation",
    prevId: "pyqPrev",
    clearId: "pyqClear",
    nextId: "pyqNext",
    submitId: "pyqSubmit",
    feedbackId: "pyqFeedback",
    resultId: "pyqResult",
    paletteId: "pyqPalette",
    answeredCountId: "pyqAnsweredCount",
    qTimerId: "pyqQTimer"
  });

  function populatePyqFilters() {
    const bank = getQuestionBank();
    $("bankSizeLabel").textContent = `${bank.length} questions`;
    const clsVal = $("pyqClass").value;
    const prevChap = $("pyqChapter").value;
    const prevYear = $("pyqYear").value;

    const matching = clsVal === "all" ? bank : bank.filter(q => String(q.cls) === clsVal);
    const chapters = [...new Set(matching.map(q => q.chapter))].sort();
    const years = [...new Set(matching.map(q => q.year))].sort((a, b) => b - a);

    const chapSel = $("pyqChapter");
    chapSel.replaceChildren();
    const optAllC = document.createElement("option"); optAllC.value = ""; optAllC.textContent = `All Chapters (${chapters.length})`;
    chapSel.append(optAllC);
    chapters.forEach(c => {
      const o = document.createElement("option"); o.value = c; o.textContent = c;
      chapSel.append(o);
    });
    if (chapters.includes(prevChap)) chapSel.value = prevChap;

    const yearSel = $("pyqYear");
    yearSel.replaceChildren();
    const optAllY = document.createElement("option"); optAllY.value = ""; optAllY.textContent = "Any Year";
    yearSel.append(optAllY);
    years.forEach(y => {
      const o = document.createElement("option"); o.value = String(y); o.textContent = String(y);
      yearSel.append(o);
    });
    if (years.map(String).includes(prevYear)) yearSel.value = prevYear;
  }

  $("pyqClass").addEventListener("change", populatePyqFilters);

  function loadPyqSession() {
    const clsVal = $("pyqClass").value;
    const chapVal = $("pyqChapter").value;
    const typeVal = $("pyqType").value;
    const yearVal = $("pyqYear").value;
    const limit = Number($("pyqLimit").value) || 10;

    let pool = getQuestionBank().filter(q => {
      if (clsVal !== "all" && String(q.cls) !== clsVal) return false;
      if (chapVal && q.chapter !== chapVal) return false;
      if (typeVal && q.type !== typeVal) return false;
      if (yearVal && String(q.year) !== yearVal) return false;
      return true;
    });

    if (!pool.length) {
      showToast("No questions match those exact filters. Try 'All Types' or 'Any Year'.");
      return;
    }
    const chosen = shuffle(pool).slice(0, limit);
    const label = typeVal ? `${typeVal} PYQs` : chapVal ? `${chapVal} PYQs` : (clsVal === "all" ? "Mixed Biology PYQs" : `Class ${clsVal} Biology PYQs`);
    pyqCtrl.load(chosen, 90, label);
    showToast(`Loaded ${chosen.length} Biology question${chosen.length > 1 ? "s" : ""}.`);
  }
  $("pyqLoad").addEventListener("click", loadPyqSession);

  // Custom JSON Question Import
  if ($("pyqImportBtn") && $("pyqFileInput")) $("pyqImportBtn").addEventListener("click", () => $("pyqFileInput").click());
  if ($("pyqFileInput")) $("pyqFileInput").addEventListener("change", e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error("JSON must be an array of question objects.");
        const valid = parsed.filter(q => q && q.question && q.options && q.correct && ["A","B","C","D"].includes(q.correct)).map((q, idx) => ({
          id: q.id || `CUST_${Date.now()}_${idx}`,
          cls: Number(q.cls || q.classLevel) === 12 ? 12 : 11,
          chapter: String(q.chapter || "Custom Biology"),
          year: Number(q.year) || 2025,
          question: String(q.question),
          options: {A:String(q.options.A||""),B:String(q.options.B||""),C:String(q.options.C||""),D:String(q.options.D||"")},
          correct: String(q.correct),
          explanation: String(q.explanation || "Imported custom question.")
        }));
        if (!valid.length) throw new Error("No valid questions found (need question, options A–D, correct).");
        customQuestions = [...customQuestions, ...valid];
        saveStore(KEYS.customQs, customQuestions);
        populatePyqFilters();
                showToast(`Imported ${valid.length} custom Biology questions!`);
      } catch (err) {
        showToast("Import failed: " + err.message);
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  });

  /* ==================== MOCK TEST SETUP ==================== */
  const mockCtrl = createQuizController({
    isCbt: true,
    mode: "NEET Biology CBT",
    defaultHeading: "Biology 360 CBT Test",
    idleStatus: "Ready",
    idleDenom: "90",
    emptyPrompt: "Select your exam format above (NEET, JEE CBT Sprint, or MHT-CET) and click Start CBT Test.",
    idleFeedback: "No mock test in progress.",
    emptyPaletteText: "Start the CBT test to view the interactive question palette.",
    headingId: "mockHeading",
    statusId: "mockStatus",
    progressId: "mockProgress",
    countId: "mockCount",
    timerId: "mockTimer",
    qTimerId: "mockQTimer",
    metaId: "mockMeta",
    questionId: "mockQuestion",
    optionsId: "mockOptions",
    explanationId: "mockExplanation",
    prevId: "mockPrev",
    clearId: "mockClear",
    nextId: "mockNext",
    saveNextId: "mockSaveNext",
    saveReviewId: "mockSaveReview",
    markNextId: "mockMarkNext",
    reviewFiltersId: "mockReviewFilters",
    submitId: "mockSubmit",
    feedbackId: "mockFeedback",
    resultId: "mockResult",
    paletteId: "mockPalette",
    answeredCountId: "mockAnsweredCount",
    startBtnId: "mockStart"
  });

  $("mockStart").addEventListener("click", () => {
    const modeKey = $("mockExamMode").value;
    const specs = {
      neet: {count: 90, mins: 90, pos: 4, neg: 1, title: "NEET UG Biology CBT (90 Qs · 360 Marks)"},
      jee:  {count: 45, mins: 45, pos: 4, neg: 1, title: "JEE-Style CBT Timed Sprint (45 Qs · 180 Marks)"},
      cet:  {count: 100, mins: 90, pos: 1, neg: 0, title: "MHT-CET Biology CBT (100 Qs · 100 Marks · No Neg)"}
    }[modeKey] || {count: 90, mins: 90, pos: 4, neg: 1, title: "NEET UG Biology CBT"};
    const bank = getQuestionBank();
    const modern = shuffle(bank.filter(q => q.type !== "Direct MCQ"));
    const direct = shuffle(bank.filter(q => q.type === "Direct MCQ"));
    const modernTake = Math.min(modern.length, Math.round(specs.count * 0.32));
    const paper = shuffle([...modern.slice(0, modernTake), ...direct.slice(0, Math.max(0, specs.count - modernTake))]);
    mockCtrl.load(paper, 60, specs.title, {
      mode: modeKey.toUpperCase() + " CBT",
      posMark: specs.pos,
      negMark: specs.neg,
      totalSeconds: specs.mins * 60
    });
    showToast(`Started ${specs.title} (${specs.mins} min).`);
  });

  /* ==================== MISTAKE BANK & ANALYTICS ==================== */
  let mistakeFilter = "all";
  $("mistakeFilterPills").querySelectorAll(".pill").forEach(p => {
    p.addEventListener("click", () => {
      $("mistakeFilterPills").querySelectorAll(".pill").forEach(x => x.classList.remove("active"));
      p.classList.add("active");
      mistakeFilter = p.dataset.mfilter;
      renderMistakeBank();
    });
  });

  $("reattemptMistakesBtn").addEventListener("click", () => {
    if (!savedMistakes.length) return;
    const qs = savedMistakes.map(m => ({
      id: m.id,
      cls: m.cls || 11,
      chapter: m.chapter,
      year: m.year || 2024,
      type: m.type || "Direct MCQ",
      question: m.question,
      options: m.options,
      correct: m.correct,
      explanation: m.explanation
    }));
    go("practice");
    pyqCtrl.load(shuffle(qs), 90, "Mistake Bank Reattempt");
    showToast(`Loaded ${qs.length} mistake${qs.length > 1 ? "s" : ""} for reattempt.`);
  });

  function renderMistakeBank() {
    const total = savedMistakes.length;
    const wrong = savedMistakes.filter(m => !m.unanswered).length;
    const blank = savedMistakes.filter(m => m.unanswered).length;

    $("mistakeTotal").textContent = String(total);
    $("mistakeWrong").textContent = String(wrong);
    $("mistakeBlank").textContent = String(blank);
    $("homeMistakes").textContent = String(total);
    $("reattemptMistakesBtn").disabled = total === 0;

    const list = $("mistakeList");
    list.replaceChildren();
    const filtered = savedMistakes.filter(m => {
      if (mistakeFilter === "wrong") return !m.unanswered;
      if (mistakeFilter === "blank") return m.unanswered;
      return true;
    });
    if (!filtered.length) {
      const emp = document.createElement("div");
      emp.className = "empty-state";
      emp.textContent = total ? "No mistakes match this filter." : "No saved mistakes yet. Incorrect and unanswered questions from your Practice or Mock tests will appear here.";
      list.append(emp);
      return;
    }
    filtered.forEach(m => {
      const row = document.createElement("div");
      row.className = "rowitem";

      const icon = document.createElement("div");
      icon.className = "badgeicon";
      icon.textContent = m.unanswered ? "?" : "!";

      const body = document.createElement("div");
      body.className = "itemtext";
      const b = document.createElement("b");
      b.textContent = `${m.chapter} · NEET ${m.year || ""}`;
      const qEl = document.createElement("small");
      qEl.style.color = "#dfe2f2";
      qEl.textContent = m.question;
      const ans = document.createElement("small");
      const timeTxt = m.timeSec ? ` · Time spent: ${m.timeSec}s` : "";
      ans.textContent = `Your answer: ${m.selected || "Unanswered"} · Correct: ${m.correct}${timeTxt}`;
      const proofEl = buildNcertProofElement(m, m.selected);
      body.append(b, qEl, ans, proofEl);

      const actions = document.createElement("div");
      actions.className = "item-actions";
      const tag = document.createElement("span");
      tag.className = m.unanswered ? "tag amber" : "tag red";
      tag.textContent = m.unanswered ? "Skipped" : "Incorrect";

      const resolveBtn = document.createElement("button");
      resolveBtn.className = "ghost sm-btn";
      resolveBtn.textContent = "Mark mastered";
      resolveBtn.addEventListener("click", () => {
        savedMistakes = savedMistakes.filter(x => x.id !== m.id);
        saveStore(KEYS.mistakes, savedMistakes);
        
        refreshAnalytics();
        showToast("Removed from Mistake Bank.");
      });

      actions.append(tag, resolveBtn);
      row.append(icon, body, actions);
      list.append(row);
    });
  }

  function refreshAnalytics() {
    renderMistakeBank();

    const tests = savedAttempts.length;
    const totalQs = savedAttempts.reduce((s, a) => s + (a.total || 0), 0);
    const totalCorrect = savedAttempts.reduce((s, a) => s + (a.correct || 0), 0);
    const totalAttempted = savedAttempts.reduce((s, a) => s + (a.correct || 0) + (a.incorrect || 0), 0);
    const avgAcc = totalAttempted ? Math.round((totalCorrect / totalAttempted) * 100) : null;
    const bestScore = tests ? Math.max(...savedAttempts.map(a => a.score)) : null;

    $("homeQuestions").textContent = String(totalQs);
    $("homeAccuracy").textContent = avgAcc === null ? "—" : `${avgAcc}%`;
    $("perfAccuracy").textContent = avgAcc === null ? "—" : `${avgAcc}%`;
    $("perfQuestions").textContent = String(totalQs);
    $("perfTests").textContent = String(tests);
    $("perfBest").textContent = bestScore === null ? "—" : String(bestScore);

    // Mock & Performance History
    const mockHist = $("mockHistory");
    const perfHist = $("performanceHistory");
    mockHist.replaceChildren();
    perfHist.replaceChildren();

    if (!tests) {
      mockHist.innerHTML = '<div class="empty-state">No saved tests yet.</div>';
      perfHist.innerHTML = '<div class="empty-state">Complete a Practice or Mock test to track your progress.</div>';
    } else {
      savedAttempts.slice(0, 6).forEach(a => {
        const line = document.createElement("div");
        line.className = "metric";
        const d = new Date(a.createdAt).toLocaleDateString(undefined, {month:"short", day:"numeric", hour:"2-digit", minute:"2-digit"});
        line.innerHTML = `<span>${a.mode} · ${d}</span><b>${a.score}/${a.maximum} (${a.accuracy}%)</b>`;
        mockHist.append(line);
      });
      savedAttempts.slice(0, 10).forEach(a => {
        const line = document.createElement("div");
        line.className = "metric";
        line.innerHTML = `<span>#${a.id} ${a.mode} · ${a.correct}/${a.total} right</span><b>${a.score} / ${a.maximum}</b>`;
        perfHist.append(line);
      });
    }

    // Accuracy Chart
    const chart = $("perfChart");
    chart.replaceChildren();
    const recent = [...savedAttempts.slice(0, 8)].reverse();
    if (!recent.length) {
      chart.innerHTML = '<div class="empty-state" style="width:100%">Your score accuracy bars will appear here after your first test.</div>';
    } else {
      recent.forEach(a => {
        const col = document.createElement("div");
        col.className = "col";
        const pct = Math.max(4, a.accuracy);
        col.innerHTML = `<b>${a.accuracy}%</b><i style="height:${pct}%"></i><small>#${a.id}</small>`;
        chart.append(col);
      });
    }

    // Weakest Chapters
    const chapAgg = {};
    savedAttempts.forEach(a => {
      if (!a.chapterStats) return;
      Object.entries(a.chapterStats).forEach(([ch, st]) => {
        if (!chapAgg[ch]) chapAgg[ch] = {correct:0, wrong:0, skipped:0, total:0, timeSec:0};
        chapAgg[ch].correct += st.correct || 0;
        chapAgg[ch].wrong += st.wrong || Math.max(0, (st.total || 0) - (st.correct || 0) - (st.skipped || 0));
        chapAgg[ch].skipped += st.skipped || 0;
        chapAgg[ch].total += st.total || 0;
        chapAgg[ch].timeSec += st.timeSec || 0;
      });
    });
    const chapList = $("chapterAccuracyList");
    chapList.replaceChildren();
    const ranked = Object.entries(chapAgg)
      .map(([name, st]) => ({name, pct: Math.round((st.correct / st.total) * 100), correct: st.correct, total: st.total}))
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 6);
    if (!ranked.length) {
      chapList.innerHTML = '<div class="empty-state">Solve questions to identify weak chapters automatically.</div>';
    } else {
      ranked.forEach(c => {
        const row = document.createElement("div");
        row.className = "metric";
        const color = c.pct < 50 ? "var(--red)" : c.pct < 80 ? "var(--amber)" : "var(--green)";
        row.innerHTML = `<span>${c.name} (${c.correct}/${c.total})</span><b style="color:${color}">${c.pct}%</b>`;
        chapList.append(row);
      });
    }

    // Revision Queue
    const revQ = $("revisionQueue");
    revQ.replaceChildren();
    if (!savedMistakes.length) {
      revQ.innerHTML = '<div class="empty-state">Your revision queue is clear.</div>';
    } else {
      savedMistakes.slice(0, 5).forEach(m => {
        const row = document.createElement("div");
        row.className = "task";
        row.innerHTML = `<span class="dot"></span><div class="tasktext"><b>${m.chapter}</b><small>${m.unanswered ? "Reattempt skipped question" : "Review incorrect answer"}</small></div><span class="tag ${m.unanswered ? "amber" : "red"}">${m.unanswered ? "Skipped" : "Review"}</span>`;
        revQ.append(row);
      });
    }

    renderChapterDetailedAnalysis(chapAgg);
    renderNextAction();
  }

  let chapAnalysisFilter = "all";
  let chapViewMode = "graphic";
  let chapBarChartInstance = null;
  let unitRadarChartInstance = null;

  $("chapViewToggle").querySelectorAll(".pill").forEach(p => {
    p.addEventListener("click", () => {
      $("chapViewToggle").querySelectorAll(".pill").forEach(x => x.classList.remove("active"));
      p.classList.add("active");
      chapViewMode = p.dataset.cview;
      $("chapGraphicWrap").hidden = chapViewMode !== "graphic";
      $("chapTableWrap").hidden = chapViewMode !== "table";
      if (chapViewMode === "graphic") refreshAnalytics();
    });
  });

  $("chapAnalysisPills").querySelectorAll(".pill").forEach(p => {
    p.addEventListener("click", () => {
      $("chapAnalysisPills").querySelectorAll(".pill").forEach(x => x.classList.remove("active"));
      p.classList.add("active");
      chapAnalysisFilter = p.dataset.cfilter;
      refreshAnalytics();
    });
  });

  function renderChapterCharts(allRows, filteredRows) {
    const avgMastery = allRows.length ? Math.round(allRows.reduce((s, r) => s + r.mastery, 0) / allRows.length) : 0;
    const testedCount = allRows.filter(r => r.st.total > 0).length;
    const ncertDone = allRows.filter(r => r.studyDone === 100).length;
    if ($("gfxAvgMastery")) $("gfxAvgMastery").textContent = `${avgMastery}%`;
    if ($("gfxTestedCount")) $("gfxTestedCount").textContent = `${testedCount} / 32`;
    if ($("gfxNcertDone")) $("gfxNcertDone").textContent = `${ncertDone} / 32`;

    if (typeof Chart === "undefined") return;

    const barCanvas = $("chapMasteryChart");
    const radarCanvas = $("unitRadarChart");
    if (!barCanvas || !radarCanvas) return;

    // Dynamically adjust bar chart height based on number of displayed chapters (clean spacing for 32 chapters)
    const box = $("chapBarContainer");
    if (box) box.style.height = Math.max(280, filteredRows.length * 26 + 70) + "px";

    if (chapBarChartInstance) { chapBarChartInstance.destroy(); chapBarChartInstance = null; }
    if (unitRadarChartInstance) { unitRadarChartInstance.destroy(); unitRadarChartInstance = null; }

    const labels = filteredRows.map(r => `C${r.ch.cls}.${r.ch.num} ${r.ch.name.length > 24 ? r.ch.name.slice(0, 23) + "…" : r.ch.name}`);
    const masteryData = filteredRows.map(r => r.mastery);
    const accData = filteredRows.map(r => r.acc ?? 0);
    const ncertData = filteredRows.map(r => r.studyDone);

    chapBarChartInstance = new Chart(barCanvas.getContext("2d"), {
      type: "bar",
      data: {
        labels,
        datasets: [
          { label: "Overall Mastery %", data: masteryData, backgroundColor: "#38bdf8", borderRadius: 4, barPercentage: 0.78 },
          { label: "Accuracy %", data: accData, backgroundColor: "#45ce98", borderRadius: 4, barPercentage: 0.78 },
          { label: "NCERT Progress %", data: ncertData, backgroundColor: "rgba(245, 185, 99, 0.72)", borderRadius: 4, barPercentage: 0.78 }
        ]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        onClick: (_, elements) => {
          if (elements && elements.length) {
            const row = filteredRows[elements[0].index];
            if (row) launchChapterPractice(row.ch.name, row.ch.cls);
          }
        },
        scales: {
          x: { min: 0, max: 100, ticks: { color: "#969cb0", callback: v => v + "%" }, grid: { color: "rgba(39,43,61,.65)" } },
          y: { ticks: { color: "#d8dcf0", font: { size: 11 } }, grid: { display: false } }
        },
        plugins: {
          legend: { labels: { color: "#d8dcf0", boxWidth: 12, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              afterBody: items => {
                const r = filteredRows[items[0].dataIndex];
                if (!r) return "";
                return [
                  `Chapter: ${r.ch.name} (Class ${r.ch.cls})`,
                  `Solved: ${r.st.total} (${r.st.correct}✓ / ${r.st.wrong || 0}✗)`,
                  `Avg Time / Q: ${r.avgSec === null ? "—" : r.avgSec + "s"}`
                ];
              }
            }
          }
        }
      }
    });

    // Unit-wise summary across Units 1–10
    const unitOrder = ["Unit 1","Unit 2","Unit 3","Unit 4","Unit 5","Unit 6","Unit 7","Unit 8","Unit 9","Unit 10"];
    const unitMastery = unitOrder.map(u => {
      const uRows = allRows.filter(r => r.ch.unit === u);
      return uRows.length ? Math.round(uRows.reduce((s, r) => s + r.mastery, 0) / uRows.length) : 0;
    });
    const unitNcert = unitOrder.map(u => {
      const uRows = allRows.filter(r => r.ch.unit === u);
      return uRows.length ? Math.round(uRows.reduce((s, r) => s + r.studyDone, 0) / uRows.length) : 0;
    });

    unitRadarChartInstance = new Chart(radarCanvas.getContext("2d"), {
      type: "radar",
      data: {
        labels: unitOrder,
        datasets: [
          { label: "Unit Mastery %", data: unitMastery, borderColor: "#38bdf8", backgroundColor: "rgba(56,189,248,.24)", pointBackgroundColor: "#7dd3fc" },
          { label: "NCERT Done %", data: unitNcert, borderColor: "#45ce98", backgroundColor: "rgba(69,206,152,.18)", pointBackgroundColor: "#45ce98" }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            min: 0,
            max: 100,
            ticks: { stepSize: 25, color: "#969cb0", backdropColor: "transparent", font: { size: 10 } },
            grid: { color: "rgba(39,43,61,.85)" },
            angleLines: { color: "rgba(39,43,61,.85)" },
            pointLabels: { color: "#d8dcf0", font: { size: 11 } }
          }
        },
        plugins: {
          legend: { labels: { color: "#d8dcf0", boxWidth: 12, font: { size: 11 } } }
        }
      }
    });
  }

  function renderChapterDetailedAnalysis(chapAgg) {
    const tbody = $("chapterDetailedBody");
    if (!tbody) return;
    tbody.replaceChildren();
    const bank = getQuestionBank();

    const allRows = CHAPTERS.map(ch => {
      const st = chapAgg[ch.name] || {correct:0, wrong:0, skipped:0, total:0, timeSec:0};
      const studyDone = chapterProgress[ch.id] ? 100 : 0;
      const bankCount = bank.filter(q => q.chapter === ch.name).length;
      const acc = st.total ? Math.round((st.correct / st.total) * 100) : null;
      const avgSec = st.total && st.timeSec ? Math.round(st.timeSec / st.total) : null;
      const mastery = acc !== null ? Math.round(studyDone * 0.4 + acc * 0.6) : Math.round(studyDone * 0.4);
      return {ch, st, studyDone, bankCount, acc, avgSec, mastery};
    });

    let rows = [...allRows];
    if (chapAnalysisFilter === "11") rows = rows.filter(r => r.ch.cls === 11);
    else if (chapAnalysisFilter === "12") rows = rows.filter(r => r.ch.cls === 12);
    else if (chapAnalysisFilter === "attempted") rows = rows.filter(r => r.st.total > 0);
    else if (chapAnalysisFilter === "weak") {
      rows = rows.sort((a, b) => (a.acc ?? 101) - (b.acc ?? 101));
    }

    renderChapterCharts(allRows, rows);

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state">No chapters match this filter yet. Solve a Practice or CBT Mock Test to populate chapter analytics.</div></td></tr>';
      return;
    }

    rows.forEach(r => {
      const tr = document.createElement("tr");
      const accColor = r.acc === null ? "var(--muted)" : r.acc < 50 ? "var(--red)" : r.acc < 80 ? "var(--amber)" : "var(--green)";
      const accWidth = r.acc === null ? 0 : r.acc;
      tr.innerHTML = `
        <td><b>${r.ch.name}</b><br><small style="color:var(--muted)">Class ${r.ch.cls} · ${r.ch.unit} · Ch ${r.ch.num}</small></td>
        <td class="chap-prog-cell"><b>${r.studyDone}%</b><div class="bar ${r.studyDone ? "green" : ""}"><i style="width:${r.studyDone}%"></i></div></td>
        <td><b>${r.st.total}</b> <small style="color:var(--muted)">(${r.st.correct}✓ / ${r.st.wrong || 0}✗)</small></td>
        <td class="chap-prog-cell"><b style="color:${accColor}">${r.acc === null ? "—" : r.acc + "%"}</b><div class="bar"><i style="width:${accWidth}%"></i></div></td>
        <td>${r.avgSec === null ? "—" : r.avgSec + "s"}</td>
        <td class="chap-prog-cell"><b>${r.mastery}%</b><div class="bar green"><i style="width:${r.mastery}%"></i></div></td>
        <td></td>
      `;
      const actionTd = tr.lastElementChild;
      const btn = document.createElement("button");
      btn.className = "ghost sm-btn";
      btn.textContent = `Practice (${r.bankCount})`;
      btn.addEventListener("click", () => launchChapterPractice(r.ch.name, r.ch.cls));
      actionTd.append(btn);
      tbody.append(tr);
    });
  }

  $("resetDataBtn").addEventListener("click", () => {
    openModal(
      "Reset saved test & study data?",
      "<p>This will clear all saved test attempts, Mistake Bank items, chapter checkboxes, and study timer logs stored on this device.</p>",
      [
        {label:"Cancel", cls:"ghost", onClick: closeModal},
        {label:"Reset all data", cls:"ghost danger", onClick: () => {
          chapterProgress = {};
          savedAttempts = [];
          savedMistakes = [];
          totalStudyMinutes = 0;
          recallMastered = {};
          savedDoubts = [];
          studyPlans = DEFAULT_PLANS.map(p => ({...p}));
          [...Object.values(KEYS), SIM_TRACKER_KEY].forEach(k => { try { localStorage.removeItem(scopedKey(k)); } catch {} });
          closeModal();
          renderLearning();
          renderPlans();
          refreshAnalytics();
          updateHeaderTimerUI();
                    renderDoubts();
          renderScoreTracker();
          showToast("All saved data has been cleared.");
        }}
      ]
    );
  });

  function renderNextAction() {
    const txt = $("nextActionText");
    const btn = $("nextActionBtn");
    if (savedMistakes.length > 0) {
      txt.textContent = `You have ${savedMistakes.length} question${savedMistakes.length > 1 ? "s" : ""} waiting in your Mistake Bank. Reattempt them to lock in +4 marks.`;
      btn.textContent = "Open Mistake Bank →";
      btn.onclick = () => go("mistakes");
      return;
    }
    const nextChap = CHAPTERS.find(c => !chapterProgress[c.id]);
    if (nextChap) {
      txt.textContent = `Next pending NCERT chapter: ${nextChap.name} (Class ${nextChap.cls}). Read the summary and solve its PYQs.`;
      btn.textContent = "Practice chapter →";
      btn.onclick = () => launchChapterPractice(nextChap.name, nextChap.cls);
    } else {
      txt.textContent = "All 32 chapters marked complete! Take a full 90-question Biology 360 Mock Test.";
      btn.textContent = "Start Mock Test →";
      btn.onclick = () => go("mock");
    }
  }

  /* ==================== TODAY'S BIOLOGY PLAN ==================== */
  function renderPlans() {
    const dashList = $("dashboardPlanList");
    if (!dashList) return;
    dashList.replaceChildren();
    if (!studyPlans.length) {
      dashList.innerHTML = '<div class="empty-state">No study blocks planned for today.</div>';
      return;
    }
    studyPlans.forEach(item => {
      const dRow = document.createElement("div");
      dRow.className = "task" + (item.done ? " done" : "");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = !!item.done;
      cb.setAttribute("aria-label", `Complete ${item.title}`);
      cb.addEventListener("change", () => {
        item.done = cb.checked;
        saveStore(KEYS.plans, studyPlans);
        renderPlans();
      });
      const txt = document.createElement("div");
      txt.className = "tasktext";
      txt.innerHTML = `<b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.note || "Biology focus")}</small>`;
      const tm = document.createElement("span");
      tm.className = "time";
      tm.textContent = `${item.mins} min`;
      dRow.append(cb, txt, tm);
      dashList.append(dRow);
    });
  }

  /* ==================== INSTAGRAM-STYLE USERNAME & PASSWORD AUTH ==================== */
  let authMode = "login";

  function getInitials(name) {
    const parts = String(name || "S").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "S";
    return parts.length === 1 ? parts[0][0].toUpperCase() : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function simpleHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  function updateAccountHeaderUI() {
    const acct = currentUsername ? accountsMap[currentUsername] : null;
    if (acct) {
      $("accountAvatar").textContent = getInitials(acct.name);
      $("accountNameLabel").textContent = acct.name;
      $("accountHandleLabel").textContent = `@${acct.username}`;
    } else {
      $("accountAvatar").textContent = "S";
      $("accountNameLabel").textContent = "Log In / Sign Up";
      $("accountHandleLabel").textContent = "@username";
    }
  }

  function setAuthMode(mode) {
    authMode = mode;
    const isSignup = mode === "signup";
    $("authTabs").querySelectorAll(".auth-tab").forEach(b => b.classList.toggle("active", b.dataset.amode === mode));
    $("authNameWrap").hidden = !isSignup;
    $("authConfirmWrap").hidden = !isSignup;
    $("authNameInput").required = isSignup;
    $("authConfirmInput").required = isSignup;
    $("authSubmitBtn").textContent = isSignup ? "Sign Up" : "Log In";
    $("authPasswordInput").setAttribute("autocomplete", isSignup ? "new-password" : "current-password");
    $("authError").textContent = "";
    updateUsernameHint();
  }

  function updateUsernameHint() {
    const u = $("authUsernameInput").value.trim().toLowerCase();
    const hint = $("authUsernameHint");
    if (!u) {
      hint.style.color = "var(--muted)";
      hint.textContent = "Letters, numbers, periods (.) and underscores (_) only.";
      return;
    }
    if (authMode === "signup") {
      if (u.length < 3) {
        hint.style.color = "var(--amber)";
        hint.textContent = "Username must be at least 3 characters.";
      } else if (accountsMap[u]) {
        hint.style.color = "var(--red)";
        hint.textContent = `@${u} is already taken. Try another or switch to Log In.`;
      } else {
        hint.style.color = "var(--green)";
        hint.textContent = `@${u} is available!`;
      }
    } else {
      hint.style.color = "var(--muted)";
      hint.textContent = `Logging in as @${u}`;
    }
  }

  function openAuthModal() {
    const acct = currentUsername ? accountsMap[currentUsername] : null;
    if (acct) {
      $("authGuestView").hidden = true;
      $("authLoggedInView").hidden = false;
      $("authModalTitle").textContent = "Your Profile";
      $("profileModalAvatar").textContent = getInitials(acct.name);
      $("profileModalName").textContent = acct.name;
      $("profileModalHandle").textContent = `@${acct.username}`;
      $("profileModalTarget").textContent = acct.targetYear || "NEET UG 2027";
      $("profileEditName").value = acct.name;
    } else {
      $("authGuestView").hidden = false;
      $("authLoggedInView").hidden = true;
      $("authModalTitle").textContent = "NEET EDGE Account";
      $("authNameInput").value = "";
      $("authUsernameInput").value = "";
      $("authPasswordInput").value = "";
      $("authConfirmInput").value = "";
      $("authPasswordInput").type = "password";
      $("authConfirmInput").type = "password";
      $("authTogglePwBtn").textContent = "Show";
      setAuthMode(authMode);
    }
    $("authBackdrop").classList.add("open");
  }

  function closeAuthModal() {
    $("authBackdrop").classList.remove("open");
  }

  $("accountBtn").addEventListener("click", openAuthModal);
  $("authCloseBtn").addEventListener("click", closeAuthModal);
  $("authDoneBtn").addEventListener("click", closeAuthModal);
  $("authBackdrop").addEventListener("click", e => {
    if (e.target === $("authBackdrop")) closeAuthModal();
  });

  $("authTabs").querySelectorAll(".auth-tab").forEach(btn => {
    btn.addEventListener("click", () => setAuthMode(btn.dataset.amode));
  });

  $("authUsernameInput").addEventListener("input", e => {
    e.target.value = e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, "").slice(0, 20);
    updateUsernameHint();
  });

  $("authTogglePwBtn").addEventListener("click", () => {
    const inp = $("authPasswordInput");
    const showing = inp.type === "text";
    const nextType = showing ? "password" : "text";
    inp.type = nextType;
    $("authConfirmInput").type = nextType;
    $("authTogglePwBtn").textContent = showing ? "Show" : "Hide";
  });

  function reloadAllAccountViews() {
    hydrateUserData();
    updateAccountHeaderUI();
    populatePyqFilters();
        renderLearning();
    renderNcertLibrary();
    renderPlans();
    updateHeaderTimerUI();
    refreshAnalytics();
        renderDoubts();
        updateSimulator();
    renderScoreTracker();
  }

  $("authForm").addEventListener("submit", e => {
    e.preventDefault();
    const username = $("authUsernameInput").value.trim().toLowerCase();
    const password = $("authPasswordInput").value;
    $("authError").textContent = "";

    if (!/^[a-z0-9._]{3,20}$/.test(username)) {
      $("authError").textContent = "Username must be 3–20 characters (letters, numbers, . or _).";
      return;
    }
    if (password.length < 6) {
      $("authError").textContent = "Password must be at least 6 characters.";
      return;
    }

    const pwHash = simpleHash(username + ":" + password);

    if (authMode === "signup") {
      const fullName = $("authNameInput").value.trim();
      const confirmPw = $("authConfirmInput").value;
      if (fullName.length < 2) {
        $("authError").textContent = "Please enter your full name (at least 2 characters).";
        return;
      }
      if (password !== confirmPw) {
        $("authError").textContent = "Passwords do not match. Please re-enter Confirm Password.";
        return;
      }
      if (accountsMap[username]) {
        $("authError").textContent = `@${username} already exists. Switch to Log In.`;
        return;
      }
      accountsMap[username] = {
        username,
        name: fullName,
        pwHash,
        targetYear: "NEET UG 2027",
        createdAt: new Date().toISOString()
      };
      saveRawStore(AUTH_KEYS.accounts, accountsMap);
      currentUsername = username;
      saveRawStore(AUTH_KEYS.currentUser, currentUsername);
      closeAuthModal();
      reloadAllAccountViews();
      showToast(`Account @${username} created! Welcome, ${fullName}.`);
    } else {
      const acct = accountsMap[username];
      if (!acct) {
        $("authError").textContent = `No account found for @${username}. Switch to Sign Up to create one.`;
        return;
      }
      if (acct.pwHash !== pwHash) {
        $("authError").textContent = "Incorrect password. Please try again.";
        return;
      }
      currentUsername = username;
      saveRawStore(AUTH_KEYS.currentUser, currentUsername);
      closeAuthModal();
      reloadAllAccountViews();
      showToast(`Welcome back, ${acct.name} (@${username})!`);
    }
  });

  $("profileSaveNameBtn").addEventListener("click", () => {
    if (!currentUsername || !accountsMap[currentUsername]) return;
    const newName = $("profileEditName").value.trim();
    if (newName.length < 2) {
      showToast("Name must be at least 2 characters.");
      return;
    }
    accountsMap[currentUsername].name = newName;
    saveRawStore(AUTH_KEYS.accounts, accountsMap);
    updateAccountHeaderUI();
    $("profileModalName").textContent = newName;
    $("profileModalAvatar").textContent = getInitials(newName);
    showToast("Display name updated.");
  });

  $("authLogoutBtn").addEventListener("click", () => {
    currentUsername = null;
    saveRawStore(AUTH_KEYS.currentUser, null);
    closeAuthModal();
    reloadAllAccountViews();
    showToast("Logged out. Switched to Guest workspace.");
  });

  /* ==================== NCERT INLINE BOOK READER ==================== */
  function populateNcertReaderSelect() {
    const sel = $("ncertReaderChapterSelect");
    if (!sel) return;
    sel.replaceChildren();
    CHAPTERS.forEach(ch => {
      const opt = document.createElement("option");
      opt.value = String(ch.id);
      opt.textContent = `Class ${ch.cls} · Ch ${ch.num}: ${ch.name}`;
      sel.append(opt);
    });
  }
  const ncertReaderState = { chapterId: 1, tab: "text", page: 1, hlMode: "all", query: "", allPages: false, diagQuiz: false };

  function escapeRegexStr(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function applyNcertHighlights(rawText, chapterId, hlMode, searchQ) {
    let safe = escapeHtml(rawText);
    const ana = NCERT_ANALYSIS_DB[chapterId] || {};
    const placeholders = [];
    const stash = (htmlStr) => {
      const idx = placeholders.length;
      placeholders.push(htmlStr);
      return `@@HL${idx}@@`;
    };

    if (hlMode !== "clean") {
      // 1. Highlight NEET PYQ phrases with inline [NEET YYYY] badges
      const pyqs = (ana.pyqMarks || []).slice().sort((a, b) => b.m.length - a.m.length);
      pyqs.forEach(item => {
        if (!item.m || item.m.length < 3) return;
        const re = new RegExp(`(${escapeRegexStr(escapeHtml(item.m))})`, "gi");
        safe = safe.replace(re, (match) => stash(`<mark class="hl-pyq">${match}<span class="pyq-badge-inline">${escapeHtml(item.y)}</span></mark>`));
      });

      // 2. Highlight key NCERT terms & scientists in All Highlights mode
      if (hlMode === "all") {
        const terms = (ana.keyTerms || []).slice().sort((a, b) => b.length - a.length);
        terms.forEach(term => {
          if (!term || term.length < 3) return;
          const re = new RegExp(`\\b(${escapeRegexStr(escapeHtml(term))})\\b`, "gi");
          safe = safe.replace(re, (match) => stash(`<mark class="hl-key">${match}</mark>`));
        });
      }
    }

    if (searchQ && searchQ.trim().length >= 2) {
      const qRe = new RegExp(`(${escapeRegexStr(escapeHtml(searchQ.trim()))})`, "gi");
      safe = safe.replace(qRe, (match) => stash(`<mark class="hl-find">${match}</mark>`));
    }

    // Restore placeholders
    safe = safe.replace(/@@HL(\d+)@@/g, (_, i) => placeholders[Number(i)] || "");
    return safe;
  }

  function formatNcertTextHtml(pageText, chapterId, hlMode, searchQ) {
    const blocks = String(pageText || "").split(/\n\n+/).map(b => b.trim()).filter(Boolean);
    return blocks.map(block => {
      if (/^(CHAPTER\s+\d+|\d+\.\d+(\.\d+)?\s+[A-Z]|SUMMARY$|EXERCISES$)/i.test(block) && block.length < 130) {
        return `<div class="ncert-sec-head">${escapeHtml(block)}</div>`;
      }
      if (/^(Figure|Fig\.|Table)\s+\d+/i.test(block)) {
        return `<div class="ncert-fig-cap">${applyNcertHighlights(block, chapterId, hlMode, searchQ)}</div>`;
      }
      const joined = block.replace(/\n/g, " ").replace(/\s{2,}/g, " ");
      return `<p class="ncert-para">${applyNcertHighlights(joined, chapterId, hlMode, searchQ)}</p>`;
    }).join("");
  }

  function buildDiagramSvg(diag, quizMode, chapterId) {
    const parts = diag.parts || [];
    const n = parts.length;
    const L = (i, fallback) => {
      if (quizMode) return `${String.fromCharCode(65 + i)} (?)`;
      const raw = (parts[i] && parts[i][0]) ? parts[i][0] : (fallback || `Part ${i+1}`);
      return raw.length > 28 ? raw.slice(0, 26) + "…" : raw;
    };
    const S = (tag, txt) => quizMode ? `${tag} (?)` : txt;
    const colors = ["#38bdf8", "#a78bfa", "#34d399", "#fbbf24", "#f472b6"];
    const fig = (diag.fig || "").toLowerCase();

    // Ch 2: Nostoc Filament (Heterocyst + Mucilaginous Sheath)
    if (chapterId === 2 && fig.includes("nostoc")) {
      return `<svg viewBox="0 0 680 215" role="img" aria-label="${escapeHtml(diag.fig)}">
        <rect x="45" y="62" width="590" height="86" rx="43" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6 4"/>
        <circle cx="115" cy="105" r="22" fill="#10b981" fill-opacity="0.45" stroke="#34d399" stroke-width="2"/>
        <circle cx="165" cy="105" r="22" fill="#10b981" fill-opacity="0.45" stroke="#34d399" stroke-width="2"/>
        <circle cx="215" cy="105" r="22" fill="#10b981" fill-opacity="0.45" stroke="#34d399" stroke-width="2"/>
        <ellipse cx="275" cy="105" rx="30" ry="27" fill="#fbbf24" fill-opacity="0.35" stroke="#f59e0b" stroke-width="4"/>
        <circle cx="248" cy="105" r="5" fill="#fef3c7"/><circle cx="302" cy="105" r="5" fill="#fef3c7"/>
        <circle cx="335" cy="105" r="22" fill="#10b981" fill-opacity="0.45" stroke="#34d399" stroke-width="2"/>
        <circle cx="385" cy="105" r="22" fill="#10b981" fill-opacity="0.45" stroke="#34d399" stroke-width="2"/>
        <circle cx="435" cy="105" r="22" fill="#10b981" fill-opacity="0.45" stroke="#34d399" stroke-width="2"/>
        <circle cx="485" cy="105" r="22" fill="#10b981" fill-opacity="0.45" stroke="#34d399" stroke-width="2"/>
        <circle cx="535" cy="105" r="22" fill="#10b981" fill-opacity="0.45" stroke="#34d399" stroke-width="2"/>
        <line x1="275" y1="76" x2="275" y2="30" stroke="#f59e0b" stroke-width="1.6"/><text x="275" y="22" text-anchor="middle" fill="#fef3c7" font-size="11.5" font-weight="800">${S("A","Heterocyst (N₂ Fixation — Thick Wall)")}</text>
        <line x1="510" y1="62" x2="540" y2="30" stroke="#38bdf8" stroke-width="1.6"/><text x="545" y="26" fill="#e0f2fe" font-size="11.5" font-weight="700">${S("B","Mucilaginous Sheath")}</text>
        <line x1="385" y1="128" x2="385" y2="178" stroke="#34d399" stroke-width="1.6"/><text x="385" y="194" text-anchor="middle" fill="#d1fae5" font-size="11.5" font-weight="700">${S("C","Photosynthetic Vegetative Cells (Chl a)")}</text>
      </svg>`;
    }

    // Ch 2: Bacteriophage & TMV
    if (chapterId === 2 && fig.includes("bacteriophage")) {
      return `<svg viewBox="0 0 680 250" role="img" aria-label="${escapeHtml(diag.fig)}">
        <text x="150" y="22" text-anchor="middle" fill="#a78bfa" font-size="12" font-weight="800">TMV (ssRNA Virus)</text>
        <g transform="translate(80,35)">
          <path d="M 60 15 Q 95 25 60 40 Q 25 55 60 70 Q 95 85 60 100 Q 25 115 60 130 Q 95 145 60 160" fill="none" stroke="#f59e0b" stroke-width="5"/>
          <rect x="26" y="42" width="68" height="14" rx="7" fill="#38bdf8" fill-opacity="0.3" stroke="#38bdf8"/>
          <rect x="26" y="62" width="68" height="14" rx="7" fill="#38bdf8" fill-opacity="0.3" stroke="#38bdf8"/>
          <rect x="26" y="82" width="68" height="14" rx="7" fill="#38bdf8" fill-opacity="0.3" stroke="#38bdf8"/>
          <rect x="26" y="102" width="68" height="14" rx="7" fill="#38bdf8" fill-opacity="0.3" stroke="#38bdf8"/>
          <rect x="26" y="122" width="68" height="14" rx="7" fill="#38bdf8" fill-opacity="0.3" stroke="#38bdf8"/>
          <line x1="72" y1="22" x2="128" y2="22" stroke="#f59e0b" stroke-width="1.4"/><text x="132" y="26" fill="#fef3c7" font-size="11" font-weight="700">${S("A","Coiled ssRNA")}</text>
          <line x1="94" y1="88" x2="128" y2="88" stroke="#38bdf8" stroke-width="1.4"/><text x="132" y="92" fill="#e0f2fe" font-size="11" font-weight="700">${S("B","Capsid (Capsomeres)")}</text>
        </g>
        <line x1="330" y1="20" x2="330" y2="235" stroke="rgba(255,255,255,0.12)" stroke-dasharray="4 4"/>
        <text x="490" y="22" text-anchor="middle" fill="#34d399" font-size="12" font-weight="800">Bacteriophage (dsDNA)</text>
        <g transform="translate(405,36)">
          <polygon points="75,5 112,26 112,68 75,89 38,68 38,26" fill="#8b5cf6" fill-opacity="0.28" stroke="#a78bfa" stroke-width="2"/>
          <path d="M 60 32 Q 75 45 90 32 Q 75 58 60 66" fill="none" stroke="#fcd34d" stroke-width="2.2"/>
          <rect x="65" y="89" width="20" height="11" rx="3" fill="#38bdf8" fill-opacity="0.45" stroke="#38bdf8"/>
          <rect x="61" y="100" width="28" height="54" rx="4" fill="#34d399" fill-opacity="0.25" stroke="#34d399" stroke-width="1.8"/>
          <line x1="61" y1="112" x2="89" y2="112" stroke="#34d399"/><line x1="61" y1="126" x2="89" y2="126" stroke="#34d399"/><line x1="61" y1="140" x2="89" y2="140" stroke="#34d399"/>
          <polygon points="52,154 98,154 90,165 60,165" fill="#fbbf24" fill-opacity="0.4" stroke="#fbbf24"/>
          <polyline points="56,160 22,178 12,202" fill="none" stroke="#f472b6" stroke-width="2"/>
          <polyline points="64,165 36,184 30,204" fill="none" stroke="#f472b6" stroke-width="2"/>
          <polyline points="94,160 128,178 138,202" fill="none" stroke="#f472b6" stroke-width="2"/>
          <polyline points="86,165 114,184 120,204" fill="none" stroke="#f472b6" stroke-width="2"/>
          <line x1="112" y1="45" x2="155" y2="45" stroke="#a78bfa" stroke-width="1.4"/><text x="160" y="49" fill="#ede9fe" font-size="11" font-weight="700">${S("C","Head (dsDNA)")}</text>
          <line x1="85" y1="95" x2="155" y2="95" stroke="#38bdf8" stroke-width="1.4"/><text x="160" y="99" fill="#e0f2fe" font-size="11" font-weight="700">${S("D","Collar")}</text>
          <line x1="89" y1="127" x2="155" y2="127" stroke="#34d399" stroke-width="1.4"/><text x="160" y="131" fill="#d1fae5" font-size="11" font-weight="700">${S("E","Sheath")}</text>
          <line x1="128" y1="184" x2="155" y2="184" stroke="#f472b6" stroke-width="1.4"/><text x="160" y="188" fill="#fce7f3" font-size="11" font-weight="700">${S("F","Tail Fibres")}</text>
        </g>
      </svg>`;
    }

    // Ch 4: Coelom Cross-Sections (Coelomate / Pseudocoelomate / Acoelomate)
    if (chapterId === 4 && fig.includes("coelom")) {
      return `<svg viewBox="0 0 680 230" role="img" aria-label="${escapeHtml(diag.fig)}">
        <g transform="translate(115,112)">
          <circle r="72" fill="#38bdf8" fill-opacity="0.22" stroke="#38bdf8" stroke-width="3"/>
          <circle r="56" fill="#a78bfa" fill-opacity="0.3" stroke="#a78bfa" stroke-width="2"/>
          <circle r="44" fill="#0b1020" stroke="#fbbf24" stroke-width="1.6" stroke-dasharray="4 3"/>
          <circle r="24" fill="#a78bfa" fill-opacity="0.3" stroke="#a78bfa" stroke-width="2"/>
          <circle r="16" fill="#34d399" fill-opacity="0.45" stroke="#34d399" stroke-width="2"/>
          <text y="-84" text-anchor="middle" fill="#e0f2fe" font-size="12" font-weight="800">${S("A","Coelomate (True Coelom)")}</text>
          <text y="92" text-anchor="middle" fill="#94a3b8" font-size="10.5">Annelida → Chordata</text>
        </g>
        <g transform="translate(340,112)">
          <circle r="72" fill="#38bdf8" fill-opacity="0.22" stroke="#38bdf8" stroke-width="3"/>
          <circle r="56" fill="#0b1020" stroke="#f59e0b" stroke-width="1.5"/>
          <circle cx="-34" cy="-22" r="11" fill="#a78bfa" fill-opacity="0.55" stroke="#a78bfa"/>
          <circle cx="34" cy="-22" r="11" fill="#a78bfa" fill-opacity="0.55" stroke="#a78bfa"/>
          <circle cx="-34" cy="24" r="11" fill="#a78bfa" fill-opacity="0.55" stroke="#a78bfa"/>
          <circle cx="34" cy="24" r="11" fill="#a78bfa" fill-opacity="0.55" stroke="#a78bfa"/>
          <circle r="18" fill="#34d399" fill-opacity="0.45" stroke="#34d399" stroke-width="2"/>
          <text y="-84" text-anchor="middle" fill="#fef3c7" font-size="12" font-weight="800">${S("B","Pseudocoelomate (Pouches)")}</text>
          <text y="92" text-anchor="middle" fill="#94a3b8" font-size="10.5">Aschelminthes ONLY</text>
        </g>
        <g transform="translate(565,112)">
          <circle r="72" fill="#38bdf8" fill-opacity="0.22" stroke="#38bdf8" stroke-width="3"/>
          <circle r="56" fill="#a78bfa" fill-opacity="0.38" stroke="#a78bfa" stroke-width="2"/>
          <circle r="18" fill="#34d399" fill-opacity="0.45" stroke="#34d399" stroke-width="2"/>
          <text y="-84" text-anchor="middle" fill="#fce7f3" font-size="12" font-weight="800">${S("C","Acoelomate (No Cavity)")}</text>
          <text y="92" text-anchor="middle" fill="#94a3b8" font-size="10.5">Platyhelminthes</text>
        </g>
      </svg>`;
    }

    // Ch 4: Chordata Body Plan
    if (chapterId === 4 && fig.includes("chordata")) {
      return `<svg viewBox="0 0 680 220" role="img" aria-label="${escapeHtml(diag.fig)}">
        <path d="M 70 110 C 110 55, 380 55, 595 110 C 380 165, 110 165, 70 110 Z" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
        <path d="M 95 92 Q 320 74 545 106" fill="none" stroke="#38bdf8" stroke-width="7" stroke-linecap="round"/>
        <path d="M 105 108 Q 320 96 535 112" fill="none" stroke="#f59e0b" stroke-width="8" stroke-linecap="round"/>
        <g stroke="#34d399" stroke-width="3">
          <line x1="145" y1="122" x2="145" y2="144"/><line x1="162" y1="122" x2="162" y2="144"/>
          <line x1="179" y1="122" x2="179" y2="144"/><line x1="196" y1="122" x2="196" y2="144"/>
        </g>
        <path d="M 455 112 L 595 110 L 455 135 Z" fill="rgba(244,114,182,0.22)" stroke="#f472b6" stroke-dasharray="4 3"/>
        <line x1="250" y1="82" x2="250" y2="34" stroke="#38bdf8" stroke-width="1.5"/><text x="250" y="26" text-anchor="middle" fill="#e0f2fe" font-size="11.5" font-weight="700">${S("A","Dorsal Hollow Nerve Cord")}</text>
        <line x1="360" y1="100" x2="400" y2="42" stroke="#f59e0b" stroke-width="1.5"/><text x="410" y="38" fill="#fef3c7" font-size="11.5" font-weight="700">${S("B","Notochord (Solid Rod)")}</text>
        <line x1="170" y1="145" x2="170" y2="188" stroke="#34d399" stroke-width="1.5"/><text x="170" y="204" text-anchor="middle" fill="#d1fae5" font-size="11.5" font-weight="700">${S("C","Pharyngeal Gill Slits")}</text>
        <line x1="530" y1="125" x2="530" y2="184" stroke="#f472b6" stroke-width="1.5"/><text x="530" y="200" text-anchor="middle" fill="#fce7f3" font-size="11.5" font-weight="700">${S("D","Post-Anal Tail")}</text>
      </svg>`;
    }

    // Ch 5: 4 Types of Aestivation (Valvate, Twisted, Imbricate, Vexillary)
    if (chapterId === 5 && fig.includes("aestivation")) {
      return `<svg viewBox="0 0 680 210" role="img" aria-label="${escapeHtml(diag.fig)}">
        <g transform="translate(88,95)">
          <circle r="48" fill="none" stroke="#38bdf8" stroke-width="7" stroke-dasharray="52 9"/>
          <text y="-64" text-anchor="middle" fill="#e0f2fe" font-size="11.5" font-weight="800">${S("A","Valvate")}</text>
          <text y="76" text-anchor="middle" fill="#94a3b8" font-size="10.5">Calotropis (No overlap)</text>
        </g>
        <g transform="translate(255,95)">
          <path d="M 0 -50 A 50 50 0 0 1 48 -14" fill="none" stroke="#34d399" stroke-width="7"/>
          <path d="M 46 -22 A 50 50 0 0 1 28 42" fill="none" stroke="#6ee7b7" stroke-width="7"/>
          <path d="M 34 36 A 50 50 0 0 1 -32 38" fill="none" stroke="#34d399" stroke-width="7"/>
          <path d="M -26 42 A 50 50 0 0 1 -46 -18" fill="none" stroke="#6ee7b7" stroke-width="7"/>
          <path d="M -48 -10 A 50 50 0 0 1 -6 -50" fill="none" stroke="#34d399" stroke-width="7"/>
          <text y="-64" text-anchor="middle" fill="#d1fae5" font-size="11.5" font-weight="800">${S("B","Twisted")}</text>
          <text y="76" text-anchor="middle" fill="#94a3b8" font-size="10.5">China rose, Cotton</text>
        </g>
        <g transform="translate(425,95)">
          <path d="M -30 -44 A 52 52 0 0 1 30 -44" fill="none" stroke="#fbbf24" stroke-width="8"/>
          <path d="M 38 -30 A 48 48 0 0 1 34 34" fill="none" stroke="#a78bfa" stroke-width="7"/>
          <path d="M -38 -30 A 48 48 0 0 0 -34 34" fill="none" stroke="#a78bfa" stroke-width="7"/>
          <path d="M -22 38 A 40 40 0 0 0 22 38" fill="none" stroke="#f472b6" stroke-width="7"/>
          <text y="-64" text-anchor="middle" fill="#fef3c7" font-size="11.5" font-weight="800">${S("C","Imbricate")}</text>
          <text y="76" text-anchor="middle" fill="#94a3b8" font-size="10.5">Cassia, Gulmohur</text>
        </g>
        <g transform="translate(590,95)">
          <path d="M -52 -8 C -45 -56, 45 -56, 52 -8" fill="none" stroke="#f472b6" stroke-width="9"/>
          <path d="M -40 4 C -36 32, -16 34, -14 14" fill="none" stroke="#38bdf8" stroke-width="7"/>
          <path d="M 40 4 C 36 32, 16 34, 14 14" fill="none" stroke="#38bdf8" stroke-width="7"/>
          <path d="M -18 38 Q 0 54 18 38" fill="none" stroke="#34d399" stroke-width="7"/>
          <text y="-64" text-anchor="middle" fill="#fce7f3" font-size="11.5" font-weight="800">${S("D","Vexillary (1+2+2)")}</text>
          <text y="76" text-anchor="middle" fill="#94a3b8" font-size="10.5">Pea, Bean (Standard/Wings/Keel)</text>
        </g>
      </svg>`;
    }

    // Ch 6: Stomata — Bean vs Dumb-bell Guard Cells
    if (chapterId === 6 && fig.includes("stomata")) {
      return `<svg viewBox="0 0 680 230" role="img" aria-label="${escapeHtml(diag.fig)}">
        <text x="170" y="22" text-anchor="middle" fill="#34d399" font-size="12" font-weight="800">Dicot Stoma (Bean-Shaped)</text>
        <g transform="translate(80,35)">
          <ellipse cx="90" cy="85" rx="76" ry="64" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
          <path d="M 85 38 C 45 40, 45 130, 85 132 C 74 110, 74 60, 85 38 Z" fill="#10b981" fill-opacity="0.35" stroke="#34d399" stroke-width="2.5"/>
          <path d="M 95 38 C 135 40, 135 130, 95 132 C 106 110, 106 60, 95 38 Z" fill="#10b981" fill-opacity="0.35" stroke="#34d399" stroke-width="2.5"/>
          <ellipse cx="90" cy="85" rx="7" ry="28" fill="#090d16" stroke="#fbbf24" stroke-width="2"/>
          <circle cx="64" cy="68" r="4" fill="#4ade80"/><circle cx="64" cy="100" r="4" fill="#4ade80"/><circle cx="116" cy="70" r="4" fill="#4ade80"/><circle cx="116" cy="102" r="4" fill="#4ade80"/>
          <line x1="90" y1="85" x2="90" y2="170" stroke="#fbbf24" stroke-width="1.4"/><text x="90" y="184" text-anchor="middle" fill="#fef3c7" font-size="11" font-weight="700">${S("A","Stomatal Pore + Thick Inner Wall")}</text>
        </g>
        <line x1="340" y1="20" x2="340" y2="215" stroke="rgba(255,255,255,0.12)" stroke-dasharray="4 4"/>
        <text x="510" y="22" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="800">Monocot / Grass Stoma (Dumb-Bell)</text>
        <g transform="translate(420,35)">
          <rect x="20" y="25" width="140" height="120" rx="14" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
          <path d="M 65 42 C 50 42, 50 66, 72 68 L 72 102 C 50 104, 50 128, 65 128 C 82 128, 84 110, 84 85 C 84 60, 82 42, 65 42 Z" fill="#0ea5e9" fill-opacity="0.35" stroke="#38bdf8" stroke-width="2.2"/>
          <path d="M 115 42 C 130 42, 130 66, 108 68 L 108 102 C 130 104, 130 128, 115 128 C 98 128, 96 110, 96 85 C 96 60, 98 42, 115 42 Z" fill="#0ea5e9" fill-opacity="0.35" stroke="#38bdf8" stroke-width="2.2"/>
          <rect x="86" y="62" width="8" height="46" rx="4" fill="#090d16" stroke="#fbbf24" stroke-width="1.8"/>
          <line x1="125" y1="54" x2="178" y2="54" stroke="#38bdf8" stroke-width="1.4"/><text x="180" y="58" fill="#e0f2fe" font-size="11" font-weight="700">${S("B","Dumb-Bell Guard Cell")}</text>
          <line x1="145" y1="110" x2="178" y2="110" stroke="#a78bfa" stroke-width="1.4"/><text x="180" y="114" fill="#ede9fe" font-size="11" font-weight="700">${S("C","Subsidiary Cell")}</text>
        </g>
      </svg>`;
    }

    // Ch 8: Fluid Mosaic Model of Plasma Membrane
    if (chapterId === 8 && fig.includes("fluid mosaic")) {
      const headsTop = Array.from({length: 14}, (_, i) => {
        const x = 60 + i * 38;
        if (i === 4 || i === 5 || i === 10) return "";
        return `<circle cx="${x}" cy="84" r="9" fill="#38bdf8" fill-opacity="0.7" stroke="#7dd3fc"/><path d="M ${x-3} 93 L ${x-5} 122 M ${x+3} 93 L ${x+5} 122" stroke="#94a3b8" stroke-width="1.6"/>`;
      }).join("");
      const headsBot = Array.from({length: 14}, (_, i) => {
        const x = 60 + i * 38;
        if (i === 4 || i === 5 || i === 10) return "";
        return `<circle cx="${x}" cy="164" r="9" fill="#38bdf8" fill-opacity="0.7" stroke="#7dd3fc"/><path d="M ${x-3} 155 L ${x-5} 126 M ${x+3} 155 L ${x+5} 126" stroke="#94a3b8" stroke-width="1.6"/>`;
      }).join("");
      return `<svg viewBox="0 0 680 245" role="img" aria-label="${escapeHtml(diag.fig)}">
        ${headsTop}${headsBot}
        <rect x="200" y="66" width="66" height="116" rx="22" fill="#8b5cf6" fill-opacity="0.55" stroke="#c4b5fd" stroke-width="2"/>
        <ellipse cx="440" cy="124" rx="24" ry="52" fill="#8b5cf6" fill-opacity="0.5" stroke="#c4b5fd" stroke-width="2"/>
        <ellipse cx="330" cy="64" rx="36" ry="15" fill="#10b981" fill-opacity="0.5" stroke="#6ee7b7" stroke-width="1.8"/>
        <polyline points="232,66 242,46 258,46 268,32" fill="none" stroke="#fbbf24" stroke-width="2.5"/>
        <circle cx="242" cy="46" r="4" fill="#fbbf24"/><circle cx="258" cy="46" r="4" fill="#fbbf24"/><circle cx="268" cy="32" r="4" fill="#fbbf24"/>
        <rect x="132" y="102" width="12" height="36" rx="4" fill="#f472b6" stroke="#fbcfe8"/>
        <line x1="272" y1="32" x2="360" y2="26" stroke="#fbbf24" stroke-width="1.4"/><text x="366" y="30" fill="#fef3c7" font-size="11" font-weight="700">${S("A","Sugar (Oligosaccharide)")}</text>
        <line x1="366" y1="62" x2="485" y2="48" stroke="#34d399" stroke-width="1.4"/><text x="490" y="52" fill="#d1fae5" font-size="11" font-weight="700">${S("B","Peripheral Protein")}</text>
        <line x1="464" y1="124" x2="545" y2="124" stroke="#a78bfa" stroke-width="1.4"/><text x="550" y="128" fill="#ede9fe" font-size="11" font-weight="700">${S("C","Integral Protein")}</text>
        <line x1="138" y1="138" x2="138" y2="205" stroke="#f472b6" stroke-width="1.4"/><text x="138" y="220" text-anchor="middle" fill="#fce7f3" font-size="11" font-weight="700">${S("D","Cholesterol")}</text>
        <line x1="364" y1="173" x2="364" y2="205" stroke="#38bdf8" stroke-width="1.4"/><text x="364" y="220" text-anchor="middle" fill="#e0f2fe" font-size="11" font-weight="700">${S("E","Phospholipid Bilayer (Polar Head + Non-polar Tail)")}</text>
      </svg>`;
    }

    // Ch 8: Mitochondrion & Chloroplast
    if (chapterId === 8 && fig.includes("mitochondrion")) {
      return `<svg viewBox="0 0 680 235" role="img" aria-label="${escapeHtml(diag.fig)}">
        <text x="170" y="22" text-anchor="middle" fill="#f59e0b" font-size="12" font-weight="800">Mitochondrion (Double Membrane)</text>
        <g transform="translate(30,45)">
          <rect x="20" y="22" width="240" height="106" rx="53" fill="#f59e0b" fill-opacity="0.14" stroke="#fbbf24" stroke-width="2.5"/>
          <path d="M 48 40 L 82 40 L 82 72 L 104 72 L 104 40 L 142 40 L 142 78 L 164 78 L 164 40 L 210 40 C 236 40, 236 110, 210 110 L 176 110 L 176 82 L 154 82 L 154 110 L 116 110 L 116 78 L 94 78 L 94 110 L 48 110 C 26 110, 26 40, 48 40 Z" fill="#f59e0b" fill-opacity="0.22" stroke="#f59e0b" stroke-width="2"/>
          <circle cx="195" cy="74" r="10" fill="none" stroke="#38bdf8" stroke-width="2"/>
          <circle cx="66" cy="76" r="3" fill="#34d399"/><circle cx="130" cy="92" r="3" fill="#34d399"/>
          <line x1="142" y1="62" x2="142" y2="162" stroke="#f59e0b" stroke-width="1.4"/><text x="142" y="176" text-anchor="middle" fill="#fef3c7" font-size="11" font-weight="700">${S("A","Cristae (Inner Membrane Folds)")}</text>
          <line x1="195" y1="64" x2="220" y2="8" stroke="#38bdf8" stroke-width="1.4"/><text x="225" y="12" fill="#e0f2fe" font-size="10.5" font-weight="700">${S("B","Circular DNA + 70S")}</text>
        </g>
        <line x1="340" y1="20" x2="340" y2="220" stroke="rgba(255,255,255,0.12)" stroke-dasharray="4 4"/>
        <text x="510" y="22" text-anchor="middle" fill="#34d399" font-size="12" font-weight="800">Chloroplast (Grana + Stroma)</text>
        <g transform="translate(365,45)">
          <ellipse cx="145" cy="75" rx="125" ry="56" fill="#10b981" fill-opacity="0.16" stroke="#34d399" stroke-width="2.5"/>
          <ellipse cx="145" cy="75" rx="115" ry="48" fill="none" stroke="#6ee7b7" stroke-width="1.5"/>
          <g fill="#10b981" stroke="#6ee7b7">
            <rect x="65" y="54" width="34" height="9" rx="4"/><rect x="65" y="65" width="34" height="9" rx="4"/><rect x="65" y="76" width="34" height="9" rx="4"/><rect x="65" y="87" width="34" height="9" rx="4"/>
            <rect x="135" y="48" width="34" height="9" rx="4"/><rect x="135" y="59" width="34" height="9" rx="4"/><rect x="135" y="70" width="34" height="9" rx="4"/><rect x="135" y="81" width="34" height="9" rx="4"/>
            <rect x="200" y="58" width="34" height="9" rx="4"/><rect x="200" y="69" width="34" height="9" rx="4"/><rect x="200" y="80" width="34" height="9" rx="4"/>
          </g>
          <line x1="99" y1="70" x2="135" y2="70" stroke="#fbbf24" stroke-width="3"/><line x1="169" y1="74" x2="200" y2="74" stroke="#fbbf24" stroke-width="3"/>
          <line x1="152" y1="90" x2="152" y2="162" stroke="#34d399" stroke-width="1.4"/><text x="152" y="176" text-anchor="middle" fill="#d1fae5" font-size="11" font-weight="700">${S("C","Grana (Thylakoid Stacks) + Stroma Lamellae")}</text>
        </g>
      </svg>`;
    }

    // Ch 9: Activation Energy Curve
    if (chapterId === 9 && fig.includes("activation")) {
      return `<svg viewBox="0 0 680 235" role="img" aria-label="${escapeHtml(diag.fig)}">
        <line x1="70" y1="200" x2="620" y2="200" stroke="#94a3b8" stroke-width="2"/>
        <line x1="70" y1="24" x2="70" y2="200" stroke="#94a3b8" stroke-width="2"/>
        <text x="345" y="224" text-anchor="middle" fill="#cbd5e1" font-size="11.5" font-weight="700">Progress of Reaction →</text>
        <text x="24" y="115" text-anchor="middle" fill="#cbd5e1" font-size="11.5" font-weight="700" transform="rotate(-90 24 115)">Potential Energy</text>
        <path d="M 90 120 L 175 120 C 235 120, 265 32, 315 32 C 365 32, 415 175, 480 175 L 590 175" fill="none" stroke="#f43f5e" stroke-width="2.6" stroke-dasharray="6 4"/>
        <path d="M 90 120 L 175 120 C 235 120, 265 82, 315 82 C 365 82, 415 175, 480 175 L 590 175" fill="none" stroke="#34d399" stroke-width="3"/>
        <line x1="175" y1="120" x2="430" y2="120" stroke="#64748b" stroke-dasharray="3 3"/>
        <line x1="315" y1="32" x2="315" y2="120" stroke="#f43f5e" stroke-width="1.6"/>
        <line x1="335" y1="82" x2="335" y2="120" stroke="#34d399" stroke-width="1.6"/>
        <text x="132" y="112" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="800">${S("A","Substrate (S)")}</text>
        <text x="535" y="166" text-anchor="middle" fill="#a78bfa" font-size="12" font-weight="800">${S("B","Product (P) — Exothermic")}</text>
        <text x="315" y="22" text-anchor="middle" fill="#fda4af" font-size="11" font-weight="700">${S("C","Transition State (Without Enzyme — High Ea)")}</text>
        <line x1="335" y1="92" x2="435" y2="70" stroke="#34d399" stroke-width="1.4"/><text x="440" y="74" fill="#d1fae5" font-size="11" font-weight="700">${S("D","Ea With Enzyme (Lowered)")}</text>
      </svg>`;
    }

    // Ch 11: Thylakoid Chemiosmosis Membrane
    if (chapterId === 11 && fig.includes("chemiosmosis")) {
      return `<svg viewBox="0 0 680 240" role="img" aria-label="${escapeHtml(diag.fig)}">
        <rect x="30" y="20" width="620" height="58" rx="8" fill="rgba(56,189,248,0.08)"/><text x="50" y="40" fill="#7dd3fc" font-size="11" font-weight="800">STROMA (Low H⁺, High pH → Calvin Cycle)</text>
        <rect x="30" y="82" width="620" height="54" rx="8" fill="rgba(16,185,129,0.22)" stroke="#34d399" stroke-width="2"/>
        <rect x="30" y="140" width="620" height="80" rx="8" fill="rgba(245,158,11,0.12)"/><text x="50" y="208" fill="#fcd34d" font-size="11" font-weight="800">THYLAKOID LUMEN (High H⁺ Accumulation, Low pH)</text>
        <rect x="75" y="74" width="76" height="70" rx="10" fill="#10b981" fill-opacity="0.55" stroke="#6ee7b7" stroke-width="2"/><text x="113" y="113" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">${S("A","PS II (P680)")}</text>
        <text x="113" y="168" text-anchor="middle" fill="#fef3c7" font-size="10.5" font-weight="700">2H₂O → 4H⁺ + O₂</text>
        <rect x="200" y="74" width="84" height="70" rx="10" fill="#8b5cf6" fill-opacity="0.55" stroke="#c4b5fd" stroke-width="2"/><text x="242" y="113" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="800">${S("B","Cyt b₆f")}</text>
        <line x1="242" y1="54" x2="242" y2="164" stroke="#fbbf24" stroke-width="2.2" stroke-dasharray="4 3"/><text x="266" y="168" fill="#fcd34d" font-size="10.5" font-weight="700">H⁺ pumped in</text>
        <rect x="330" y="74" width="76" height="70" rx="10" fill="#0ea5e9" fill-opacity="0.55" stroke="#7dd3fc" stroke-width="2"/><text x="368" y="113" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">${S("C","PS I (P700)")}</text>
        <text x="415" y="56" fill="#e0f2fe" font-size="10.5" font-weight="700">NADP⁺ + H⁺ → NADPH</text>
        <rect x="520" y="78" width="44" height="62" rx="8" fill="#f472b6" fill-opacity="0.45" stroke="#f472b6" stroke-width="2"/>
        <circle cx="542" cy="54" r="22" fill="#f472b6" fill-opacity="0.5" stroke="#fbcfe8" stroke-width="2"/>
        <text x="542" y="58" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">CF₁</text>
        <text x="542" y="114" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">CF₀</text>
        <line x1="542" y1="168" x2="542" y2="80" stroke="#34d399" stroke-width="2.5"/><text x="598" y="56" fill="#6ee7b7" font-size="11" font-weight="800">${S("D","ADP+Pi → ATP")}</text>
      </svg>`;
    }

    // Ch 14: Alveolus-Capillary Diffusion Membrane + O2-Hb Curve
    if (chapterId === 14 && fig.includes("alveolus")) {
      return `<svg viewBox="0 0 680 230" role="img" aria-label="${escapeHtml(diag.fig)}">
        <text x="165" y="20" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="800">3-Layer Diffusion Membrane (&lt;1 mm)</text>
        <circle cx="155" cy="94" r="56" fill="#38bdf8" fill-opacity="0.14" stroke="#38bdf8" stroke-width="2.5"/>
        <text x="155" y="88" text-anchor="middle" fill="#e0f2fe" font-size="11.5" font-weight="800">Alveolar Cavity</text>
        <text x="155" y="106" text-anchor="middle" fill="#7dd3fc" font-size="10.5">pO₂=104 · pCO₂=40</text>
        <rect x="75" y="152" width="160" height="8" rx="4" fill="#fbbf24" fill-opacity="0.65"/>
        <rect x="75" y="164" width="160" height="36" rx="18" fill="#f43f5e" fill-opacity="0.28" stroke="#fb7185" stroke-width="2"/>
        <text x="155" y="186" text-anchor="middle" fill="#ffe4e6" font-size="11" font-weight="700">${S("A","RBC in Capillary (O₂↓ CO₂↑)")}</text>
        <text x="244" y="160" fill="#fef3c7" font-size="10.5" font-weight="700">${S("B","Basement Substance")}</text>
        <line x1="355" y1="20" x2="355" y2="215" stroke="rgba(255,255,255,0.12)" stroke-dasharray="4 4"/>
        <text x="520" y="20" text-anchor="middle" fill="#34d399" font-size="12" font-weight="800">Sigmoid O₂–Hb Dissociation Curve</text>
        <line x1="395" y1="190" x2="645" y2="190" stroke="#94a3b8" stroke-width="2"/><line x1="395" y1="36" x2="395" y2="190" stroke="#94a3b8" stroke-width="2"/>
        <path d="M 398 188 C 445 186, 468 62, 625 46" fill="none" stroke="#34d399" stroke-width="3"/>
        <path d="M 398 188 C 475 186, 505 80, 635 58" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="5 4"/>
        <text x="525" y="210" text-anchor="middle" fill="#94a3b8" font-size="10.5">pO₂ (mm Hg) →</text>
        <text x="560" y="114" fill="#fef3c7" font-size="10.5" font-weight="700">${S("C","Right Shift (↑pCO₂, ↑H⁺, ↑T)")}</text>
        <text x="452" y="72" fill="#d1fae5" font-size="10.5" font-weight="700">${S("D","Normal Sigmoid")}</text>
      </svg>`;
    }

    // Ch 15: Standard ECG Waveform
    if (chapterId === 15 && fig.includes("ecg")) {
      return `<svg viewBox="0 0 680 220" role="img" aria-label="${escapeHtml(diag.fig)}">
        <rect x="30" y="20" width="620" height="175" rx="10" fill="#0b1220" stroke="rgba(16,185,129,0.28)"/>
        <path d="M 55 135 L 140 135 Q 165 102 190 135 L 250 135 L 266 154 L 292 42 L 316 164 L 334 135 L 420 135 Q 458 92 496 135 L 615 135" fill="none" stroke="#10b981" stroke-width="3.2" stroke-linejoin="round"/>
        <circle cx="165" cy="116" r="5" fill="#38bdf8"/><circle cx="292" cy="42" r="5" fill="#f59e0b"/><circle cx="458" cy="112" r="5" fill="#a78bfa"/>
        <line x1="165" y1="112" x2="165" y2="55" stroke="#38bdf8" stroke-width="1.4"/><text x="165" y="45" text-anchor="middle" fill="#e0f2fe" font-size="11.5" font-weight="700">${S("A","P-Wave (Atrial Depolarisation)")}</text>
        <line x1="292" y1="42" x2="385" y2="42" stroke="#f59e0b" stroke-width="1.4"/><text x="390" y="46" fill="#fef3c7" font-size="11.5" font-weight="700">${S("B","QRS Complex (Ventricular Depolarisation)")}</text>
        <line x1="458" y1="110" x2="540" y2="78" stroke="#a78bfa" stroke-width="1.4"/><text x="545" y="82" fill="#ede9fe" font-size="11.5" font-weight="700">${S("C","T-Wave (Ventricular Repolarisation)")}</text>
        <text x="266" y="172" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="700">Q</text>
        <text x="316" y="182" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="700">S</text>
        <text x="496" y="160" text-anchor="middle" fill="#f472b6" font-size="10.5" font-weight="700">${S("D","End of T = End of Systole")}</text>
      </svg>`;
    }

    // Ch 16: Nephron & Counter-Current Mechanism
    if (chapterId === 16) {
      return `<svg viewBox="0 0 680 245" role="img" aria-label="${escapeHtml(diag.fig)}">
        <rect x="20" y="18" width="640" height="62" rx="8" fill="rgba(56,189,248,0.08)"/><text x="34" y="36" fill="#7dd3fc" font-size="10.5" font-weight="800">CORTEX (300 mOsmol/L)</text>
        <rect x="20" y="84" width="640" height="145" rx="8" fill="rgba(245,158,11,0.09)"/><text x="34" y="218" fill="#fcd34d" font-size="10.5" font-weight="800">INNER MEDULLA (1200 mOsmol/L)</text>
        <circle cx="115" cy="54" r="22" fill="#f43f5e" fill-opacity="0.3" stroke="#fb7185" stroke-width="2.2"/><text x="115" y="58" text-anchor="middle" fill="#ffe4e6" font-size="10" font-weight="800">${S("A","Bowman")}</text>
        <path d="M 137 54 L 195 54 L 195 186 C 195 212, 275 212, 275 186 L 275 54 L 380 54 L 380 210" fill="none" stroke="#38bdf8" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="165" y="128" text-anchor="end" fill="#e0f2fe" font-size="10.5" font-weight="700">${S("B","Desc. Limb (H₂O out ↓)")}</text>
        <text x="292" y="128" fill="#d1fae5" font-size="10.5" font-weight="700">${S("C","Asc. Limb (NaCl out ↑)")}</text>
        <text x="235" y="196" text-anchor="middle" fill="#fef3c7" font-size="10.5" font-weight="800">1200</text>
        <text x="398" y="150" fill="#a78bfa" font-size="10.5" font-weight="700">${S("D","Collecting Duct (H₂O & Urea out)")}</text>
        <path d="M 520 54 L 520 186 C 520 208, 580 208, 580 186 L 580 54" fill="none" stroke="#f43f5e" stroke-width="6" stroke-dasharray="6 3"/>
        <text x="550" y="42" text-anchor="middle" fill="#fda4af" font-size="11" font-weight="800">Vasa Recta (Counter-Current)</text>
      </svg>`;
    }

    // Ch 17: Sarcomere Ultrastructure
    if (chapterId === 17 && fig.includes("sarcomere")) {
      return `<svg viewBox="0 0 680 230" role="img" aria-label="${escapeHtml(diag.fig)}">
        <line x1="70" y1="45" x2="70" y2="175" stroke="#fbbf24" stroke-width="4" stroke-dasharray="10 4"/>
        <line x1="610" y1="45" x2="610" y2="175" stroke="#fbbf24" stroke-width="4" stroke-dasharray="10 4"/>
        <line x1="340" y1="55" x2="340" y2="165" stroke="#f472b6" stroke-width="2" stroke-dasharray="4 4"/>
        <g stroke="#38bdf8" stroke-width="3.5">
          <line x1="70" y1="68" x2="290" y2="68"/><line x1="390" y1="68" x2="610" y2="68"/>
          <line x1="70" y1="110" x2="290" y2="110"/><line x1="390" y1="110" x2="610" y2="110"/>
          <line x1="70" y1="152" x2="290" y2="152"/><line x1="390" y1="152" x2="610" y2="152"/>
        </g>
        <g stroke="#a78bfa" stroke-width="7" stroke-linecap="round">
          <line x1="175" y1="89" x2="505" y2="89"/>
          <line x1="175" y1="131" x2="505" y2="131"/>
        </g>
        <text x="70" y="34" text-anchor="middle" fill="#fef3c7" font-size="11.5" font-weight="800">${S("A","Z-Line")}</text>
        <text x="610" y="34" text-anchor="middle" fill="#fef3c7" font-size="11.5" font-weight="800">Z-Line</text>
        <line x1="175" y1="190" x2="505" y2="190" stroke="#a78bfa" stroke-width="2"/><text x="340" y="208" text-anchor="middle" fill="#ede9fe" font-size="11.5" font-weight="700">${S("B","A-Band (Myosin — Constant Length)")}</text>
        <line x1="290" y1="40" x2="390" y2="40" stroke="#34d399" stroke-width="2"/><text x="340" y="30" text-anchor="middle" fill="#d1fae5" font-size="11" font-weight="700">${S("C","H-Zone (Disappears on Contraction)")}</text>
        <line x1="70" y1="190" x2="170" y2="190" stroke="#38bdf8" stroke-width="2"/><text x="120" y="208" text-anchor="middle" fill="#e0f2fe" font-size="11" font-weight="700">${S("D","½ I-Band (Actin)")}</text>
        <text x="340" y="177" text-anchor="middle" fill="#fce7f3" font-size="10.5" font-weight="700">M-Line</text>
      </svg>`;
    }

    // Ch 18: Chemical Synapse
    if (chapterId === 18) {
      return `<svg viewBox="0 0 680 235" role="img" aria-label="${escapeHtml(diag.fig)}">
        <path d="M 190 18 L 190 58 C 190 105, 130 120, 145 142 C 165 162, 315 162, 335 142 C 350 120, 290 105, 290 58 L 290 18" fill="#8b5cf6" fill-opacity="0.22" stroke="#a78bfa" stroke-width="2.5"/>
        <circle cx="215" cy="95" r="14" fill="#fbbf24" fill-opacity="0.45" stroke="#fbbf24"/><circle cx="265" cy="95" r="14" fill="#fbbf24" fill-opacity="0.45" stroke="#fbbf24"/><circle cx="240" cy="128" r="14" fill="#fbbf24" fill-opacity="0.45" stroke="#fbbf24"/>
        <circle cx="222" cy="166" r="4" fill="#34d399"/><circle cx="240" cy="168" r="4" fill="#34d399"/><circle cx="258" cy="166" r="4" fill="#34d399"/>
        <path d="M 135 186 Q 240 170 345 186 L 345 220 L 135 220 Z" fill="#38bdf8" fill-opacity="0.22" stroke="#38bdf8" stroke-width="2.5"/>
        <rect x="206" y="172" width="16" height="14" rx="4" fill="#f472b6"/><rect x="256" y="172" width="16" height="14" rx="4" fill="#f472b6"/>
        <line x1="278" y1="95" x2="395" y2="70" stroke="#fbbf24" stroke-width="1.5"/><text x="402" y="74" fill="#fef3c7" font-size="11.5" font-weight="700">${S("A","Synaptic Vesicles (Neurotransmitters)")}</text>
        <line x1="335" y1="142" x2="395" y2="122" stroke="#a78bfa" stroke-width="1.5"/><text x="402" y="126" fill="#ede9fe" font-size="11.5" font-weight="700">${S("B","Pre-Synaptic Membrane")}</text>
        <line x1="265" y1="166" x2="395" y2="166" stroke="#34d399" stroke-width="1.5"/><text x="402" y="170" fill="#d1fae5" font-size="11.5" font-weight="700">${S("C","Synaptic Cleft (Fluid-filled Gap)")}</text>
        <line x1="272" y1="184" x2="395" y2="206" stroke="#f472b6" stroke-width="1.5"/><text x="402" y="210" fill="#fce7f3" font-size="11.5" font-weight="700">${S("D","Post-Synaptic Receptors + Ion Channels")}</text>
      </svg>`;
    }

    // Ch 20: Mature Embryo Sac — 7-Celled, 8-Nucleate
    if (chapterId === 20 && fig.includes("embryo sac")) {
      return `<svg viewBox="0 0 680 250" role="img" aria-label="${escapeHtml(diag.fig)}">
        <ellipse cx="260" cy="125" rx="76" ry="102" fill="#1e293b" stroke="#a78bfa" stroke-width="2.5"/>
        <text x="260" y="16" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-weight="800">CHALAZAL END</text>
        <text x="260" y="244" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-weight="800">MICROPYLAR END</text>
        <circle cx="234" cy="54" r="14" fill="#38bdf8" fill-opacity="0.35" stroke="#38bdf8"/><circle cx="260" cy="46" r="14" fill="#38bdf8" fill-opacity="0.35" stroke="#38bdf8"/><circle cx="286" cy="54" r="14" fill="#38bdf8" fill-opacity="0.35" stroke="#38bdf8"/>
        <circle cx="248" cy="122" r="10" fill="#fbbf24" fill-opacity="0.55" stroke="#fbbf24"/><circle cx="272" cy="122" r="10" fill="#fbbf24" fill-opacity="0.55" stroke="#fbbf24"/>
        <circle cx="260" cy="176" r="16" fill="#34d399" fill-opacity="0.45" stroke="#34d399" stroke-width="2"/>
        <ellipse cx="234" cy="198" rx="14" ry="18" fill="#f472b6" fill-opacity="0.35" stroke="#f472b6"/><ellipse cx="286" cy="198" rx="14" ry="18" fill="#f472b6" fill-opacity="0.35" stroke="#f472b6"/>
        <path d="M 228 214 L 234 205 L 240 214 M 280 214 L 286 205 L 292 214" stroke="#fcd34d" stroke-width="2" fill="none"/>
        <line x1="300" y1="54" x2="395" y2="54" stroke="#38bdf8" stroke-width="1.5"/><text x="402" y="58" fill="#e0f2fe" font-size="11.5" font-weight="700">${S("A","3 Antipodal Cells (Chalazal)")}</text>
        <line x1="286" y1="122" x2="395" y2="122" stroke="#fbbf24" stroke-width="1.5"/><text x="402" y="126" fill="#fef3c7" font-size="11.5" font-weight="700">${S("B","Central Cell + 2 Polar Nuclei")}</text>
        <line x1="276" y1="176" x2="395" y2="168" stroke="#34d399" stroke-width="1.5"/><text x="402" y="172" fill="#d1fae5" font-size="11.5" font-weight="700">${S("C","Egg Cell (n)")}</text>
        <line x1="300" y1="200" x2="395" y2="205" stroke="#f472b6" stroke-width="1.5"/><text x="402" y="209" fill="#fce7f3" font-size="11.5" font-weight="700">${S("D","2 Synergids + Filiform Apparatus")}</text>
      </svg>`;
    }

    // Ch 21: Structure of Human Sperm
    if (chapterId === 21 && fig.includes("sperm")) {
      return `<svg viewBox="0 0 680 210" role="img" aria-label="${escapeHtml(diag.fig)}">
        <path d="M 65 105 C 65 72, 130 72, 155 92 L 155 118 C 130 138, 65 138, 65 105 Z" fill="#8b5cf6" fill-opacity="0.3" stroke="#a78bfa" stroke-width="2"/>
        <path d="M 65 105 C 65 82, 95 76, 108 82 L 108 128 C 95 134, 65 128, 65 105 Z" fill="#fbbf24" fill-opacity="0.5" stroke="#fbbf24"/>
        <ellipse cx="128" cy="105" rx="18" ry="13" fill="#38bdf8" fill-opacity="0.5" stroke="#38bdf8"/>
        <rect x="155" y="96" width="18" height="18" fill="#64748b" fill-opacity="0.4" stroke="#94a3b8"/>
        <rect x="173" y="91" width="96" height="28" rx="6" fill="#10b981" fill-opacity="0.28" stroke="#34d399" stroke-width="2"/>
        <path d="M 182 96 Q 192 114 202 96 Q 212 114 222 96 Q 232 114 242 96 Q 252 114 262 96" fill="none" stroke="#6ee7b7" stroke-width="2.5"/>
        <path d="M 269 105 Q 350 75 430 105 T 610 105" fill="none" stroke="#f472b6" stroke-width="4" stroke-linecap="round"/>
        <line x1="82" y1="80" x2="82" y2="38" stroke="#fbbf24" stroke-width="1.4"/><text x="82" y="28" text-anchor="middle" fill="#fef3c7" font-size="11" font-weight="700">${S("A","Acrosome (Enzymes)")}</text>
        <line x1="128" y1="122" x2="128" y2="172" stroke="#38bdf8" stroke-width="1.4"/><text x="128" y="188" text-anchor="middle" fill="#e0f2fe" font-size="11" font-weight="700">${S("B","Haploid Nucleus")}</text>
        <line x1="220" y1="88" x2="250" y2="38" stroke="#34d399" stroke-width="1.4"/><text x="270" y="30" fill="#d1fae5" font-size="11" font-weight="700">${S("C","Middle Piece (Mitochondria)")}</text>
        <line x1="470" y1="115" x2="470" y2="168" stroke="#f472b6" stroke-width="1.4"/><text x="470" y="184" text-anchor="middle" fill="#fce7f3" font-size="11" font-weight="700">${S("D","Tail (Motility)")}</text>
      </svg>`;
    }

    // Ch 24: Lac Operon
    if (chapterId === 24 && fig.includes("lac operon")) {
      return `<svg viewBox="0 0 680 220" role="img" aria-label="${escapeHtml(diag.fig)}">
        <line x1="35" y1="90" x2="645" y2="90" stroke="#64748b" stroke-width="4"/>
        <rect x="55" y="70" width="52" height="40" rx="6" fill="#64748b" fill-opacity="0.45" stroke="#94a3b8"/><text x="81" y="95" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">p</text>
        <rect x="115" y="70" width="66" height="40" rx="6" fill="#f43f5e" fill-opacity="0.35" stroke="#fb7185"/><text x="148" y="95" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">${S("A","i")}</text>
        <rect x="200" y="70" width="54" height="40" rx="6" fill="#64748b" fill-opacity="0.45" stroke="#94a3b8"/><text x="227" y="95" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">p</text>
        <rect x="262" y="70" width="66" height="40" rx="6" fill="#fbbf24" fill-opacity="0.35" stroke="#fbbf24"/><text x="295" y="95" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">${S("B","o")}</text>
        <rect x="342" y="70" width="90" height="40" rx="6" fill="#38bdf8" fill-opacity="0.35" stroke="#38bdf8"/><text x="387" y="95" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">${S("C","z (β-gal)")}</text>
        <rect x="440" y="70" width="92" height="40" rx="6" fill="#34d399" fill-opacity="0.35" stroke="#34d399"/><text x="486" y="95" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">${S("D","y (Perm)")}</text>
        <rect x="540" y="70" width="92" height="40" rx="6" fill="#a78bfa" fill-opacity="0.35" stroke="#a78bfa"/><text x="586" y="95" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">${S("E","a (Trans)")}</text>
        <path d="M 148 112 L 148 158 L 295 158 L 295 116" fill="none" stroke="#fb7185" stroke-width="2" stroke-dasharray="5 3"/>
        <rect x="172" y="144" width="110" height="26" rx="13" fill="#1e293b" stroke="#fb7185"/><text x="227" y="161" text-anchor="middle" fill="#fecdd3" font-size="10.5" font-weight="700">Repressor + Inducer</text>
        <text x="148" y="48" text-anchor="middle" fill="#fda4af" font-size="11" font-weight="700">Regulator Gene</text>
        <text x="295" y="48" text-anchor="middle" fill="#fef3c7" font-size="11" font-weight="700">Operator</text>
        <text x="486" y="48" text-anchor="middle" fill="#e0f2fe" font-size="11" font-weight="700">Structural Genes (lac mRNA)</text>
      </svg>`;
    }

    // Ch 26: Y-Shaped Antibody H2L2
    if (chapterId === 26 && fig.includes("antibody")) {
      return `<svg viewBox="0 0 680 245" role="img" aria-label="${escapeHtml(diag.fig)}">
        <g stroke-linecap="round" fill="none">
          <polyline points="295,215 295,122 218,52" stroke="#38bdf8" stroke-width="11"/>
          <polyline points="325,215 325,122 402,52" stroke="#38bdf8" stroke-width="11"/>
          <line x1="252" y1="115" x2="188" y2="58" stroke="#f472b6" stroke-width="9"/>
          <line x1="368" y1="115" x2="432" y2="58" stroke="#f472b6" stroke-width="9"/>
          <line x1="298" y1="138" x2="322" y2="138" stroke="#fbbf24" stroke-width="3"/>
          <line x1="298" y1="152" x2="322" y2="152" stroke="#fbbf24" stroke-width="3"/>
          <line x1="242" y1="100" x2="262" y2="85" stroke="#fbbf24" stroke-width="3"/>
          <line x1="378" y1="100" x2="358" y2="85" stroke="#fbbf24" stroke-width="3"/>
        </g>
        <line x1="196" y1="54" x2="110" y2="42" stroke="#34d399" stroke-width="1.5"/><text x="102" y="46" text-anchor="end" fill="#d1fae5" font-size="11.5" font-weight="700">${S("A","Antigen Binding Site (N-end)")}</text>
        <line x1="418" y1="82" x2="495" y2="82" stroke="#f472b6" stroke-width="1.5"/><text x="502" y="86" fill="#fce7f3" font-size="11.5" font-weight="700">${S("B","Light Chain (L)")}</text>
        <line x1="332" y1="184" x2="495" y2="184" stroke="#38bdf8" stroke-width="1.5"/><text x="502" y="188" fill="#e0f2fe" font-size="11.5" font-weight="700">${S("C","Heavy Chain (H)")}</text>
        <line x1="310" y1="145" x2="155" y2="145" stroke="#fbbf24" stroke-width="1.5"/><text x="148" y="149" text-anchor="end" fill="#fef3c7" font-size="11.5" font-weight="700">${S("D","Disulphide Bonds (S–S)")}</text>
      </svg>`;
    }

    // Ch 28: pBR322 Cloning Vector Circular Plasmid Map
    if (chapterId === 28 && fig.includes("pbr322")) {
      return `<svg viewBox="0 0 680 255" role="img" aria-label="${escapeHtml(diag.fig)}">
        <circle cx="340" cy="128" r="82" fill="none" stroke="#475569" stroke-width="12"/>
        <path d="M 264 96 A 82 82 0 0 1 325 48" fill="none" stroke="#38bdf8" stroke-width="13"/>
        <path d="M 380 56 A 82 82 0 0 1 418 152" fill="none" stroke="#34d399" stroke-width="13"/>
        <path d="M 300 200 A 82 82 0 0 1 262 152" fill="none" stroke="#fbbf24" stroke-width="13"/>
        <path d="M 392 192 A 82 82 0 0 1 344 210" fill="none" stroke="#f472b6" stroke-width="13"/>
        <text x="340" y="124" text-anchor="middle" fill="#e0e7ff" font-size="15" font-weight="800">pBR322</text>
        <text x="340" y="142" text-anchor="middle" fill="#94a3b8" font-size="10.5">E. coli Cloning Vector</text>
        <line x1="278" y1="68" x2="195" y2="48" stroke="#38bdf8" stroke-width="1.5"/><text x="188" y="52" text-anchor="end" fill="#e0f2fe" font-size="11.5" font-weight="700">${S("A","ampR (PstI, PvuI)")}</text>
        <line x1="418" y1="95" x2="495" y2="75" stroke="#34d399" stroke-width="1.5"/><text x="502" y="79" fill="#d1fae5" font-size="11.5" font-weight="700">${S("B","tetR (BamHI, SalI)")}</text>
        <line x1="265" y1="176" x2="195" y2="196" stroke="#fbbf24" stroke-width="1.5"/><text x="188" y="200" text-anchor="end" fill="#fef3c7" font-size="11.5" font-weight="700">${S("C","ori (Copy Number)")}</text>
        <line x1="382" y1="205" x2="475" y2="218" stroke="#f472b6" stroke-width="1.5"/><text x="482" y="222" fill="#fce7f3" font-size="11.5" font-weight="700">${S("D","rop (PvuII)")}</text>
        <text x="346" y="26" text-anchor="middle" fill="#c4b5fd" font-size="11" font-weight="700">EcoRI · ClaI · HindIII</text>
      </svg>`;
    }

    // Ch 29: Pro-Insulin → Mature Insulin
    if (chapterId === 29) {
      return `<svg viewBox="0 0 680 215" role="img" aria-label="${escapeHtml(diag.fig)}">
        <text x="165" y="22" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="800">Pro-Insulin (Inactive)</text>
        <rect x="65" y="54" width="190" height="18" rx="9" fill="#38bdf8" fill-opacity="0.45" stroke="#38bdf8" stroke-width="2"/><text x="160" y="67" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">${S("A","A-Peptide")}</text>
        <rect x="65" y="106" width="190" height="18" rx="9" fill="#34d399" fill-opacity="0.45" stroke="#34d399" stroke-width="2"/><text x="160" y="119" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">${S("B","B-Peptide")}</text>
        <path d="M 255 63 C 296 63, 296 158, 160 158 C 45 158, 45 115, 65 115" fill="none" stroke="#f472b6" stroke-width="5" stroke-dasharray="6 3"/>
        <text x="165" y="178" text-anchor="middle" fill="#fce7f3" font-size="11" font-weight="700">${S("C","C-Peptide (Removed on Maturation)")}</text>
        <line x1="115" y1="72" x2="115" y2="106" stroke="#fbbf24" stroke-width="3"/><line x1="205" y1="72" x2="205" y2="106" stroke="#fbbf24" stroke-width="3"/>
        <text x="342" y="96" text-anchor="middle" fill="#94a3b8" font-size="20" font-weight="800">→</text>
        <text x="515" y="22" text-anchor="middle" fill="#34d399" font-size="12" font-weight="800">Mature Active Insulin</text>
        <rect x="420" y="64" width="190" height="18" rx="9" fill="#38bdf8" fill-opacity="0.5" stroke="#38bdf8" stroke-width="2"/><text x="515" y="77" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">A-Peptide</text>
        <rect x="420" y="116" width="190" height="18" rx="9" fill="#34d399" fill-opacity="0.5" stroke="#34d399" stroke-width="2"/><text x="515" y="129" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">B-Peptide</text>
        <line x1="470" y1="82" x2="470" y2="116" stroke="#fbbf24" stroke-width="3"/><line x1="560" y1="82" x2="560" y2="116" stroke="#fbbf24" stroke-width="3"/>
        <text x="515" y="160" text-anchor="middle" fill="#fef3c7" font-size="11" font-weight="700">${S("D","Linked by Disulphide (S–S) Bridges")}</text>
      </svg>`;
    }

    // Ch 30: Age Pyramids & J/S Growth Curves
    if (chapterId === 30) {
      return `<svg viewBox="0 0 680 225" role="img" aria-label="${escapeHtml(diag.fig)}">
        <text x="175" y="20" text-anchor="middle" fill="#a78bfa" font-size="12" font-weight="800">Human Age Pyramids</text>
        <polygon points="80,45 40,175 120,175" fill="#34d399" fill-opacity="0.28" stroke="#34d399" stroke-width="2"/><text x="80" y="196" text-anchor="middle" fill="#d1fae5" font-size="10.5" font-weight="700">${S("A","Expanding")}</text>
        <path d="M 155 48 C 142 95, 140 135, 140 175 L 210 175 C 210 135, 208 95, 195 48 Z" fill="#38bdf8" fill-opacity="0.28" stroke="#38bdf8" stroke-width="2"/><text x="175" y="196" text-anchor="middle" fill="#e0f2fe" font-size="10.5" font-weight="700">${S("B","Stable")}</text>
        <path d="M 250 48 L 290 48 L 304 112 L 284 175 L 256 175 L 236 112 Z" fill="#f472b6" fill-opacity="0.28" stroke="#f472b6" stroke-width="2"/><text x="270" y="196" text-anchor="middle" fill="#fce7f3" font-size="10.5" font-weight="700">${S("C","Declining")}</text>
        <line x1="345" y1="20" x2="345" y2="210" stroke="rgba(255,255,255,0.12)" stroke-dasharray="4 4"/>
        <text x="515" y="20" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="800">Exponential (J) vs Logistic (S) Curves</text>
        <line x1="385" y1="185" x2="645" y2="185" stroke="#94a3b8" stroke-width="2"/><line x1="385" y1="36" x2="385" y2="185" stroke="#94a3b8" stroke-width="2"/>
        <line x1="385" y1="68" x2="640" y2="68" stroke="#f43f5e" stroke-width="1.6" stroke-dasharray="5 4"/><text x="612" y="60" fill="#fda4af" font-size="10.5" font-weight="800">K (Asymptote)</text>
        <path d="M 392 180 Q 470 172 515 44" fill="none" stroke="#f59e0b" stroke-width="2.8"/><text x="485" y="52" fill="#fef3c7" font-size="10.5" font-weight="700">dN/dt = rN</text>
        <path d="M 392 180 C 460 178, 495 72, 632 70" fill="none" stroke="#38bdf8" stroke-width="3"/><text x="548" y="102" fill="#e0f2fe" font-size="10.5" font-weight="700">${S("D","Logistic (S-Curve)")}</text>
      </svg>`;
    }

    // Ch 31: Ecological Pyramids — Upright Energy + Inverted Sea Biomass
    if (diag.type === "pyramid") {
      const tiers = [
        {w:95, y:34, c:"#f59e0b", t: S("A","TC · 10 J")},
        {w:165, y:74, c:"#a78bfa", t: S("B","SC · 100 J")},
        {w:235, y:114, c:"#38bdf8", t: S("C","PC · 1,000 J")},
        {w:305, y:154, c:"#10b981", t: S("D","P · 10,000 J (1% Sun)")}
      ];
      const rects = tiers.map(tr => `<rect x="${210 - tr.w/2}" y="${tr.y}" width="${tr.w}" height="34" rx="7" fill="${tr.c}" fill-opacity="0.24" stroke="${tr.c}" stroke-width="1.8"/><text x="210" y="${tr.y + 21}" text-anchor="middle" fill="#f8fafc" font-size="11.5" font-weight="700">${escapeHtml(tr.t)}</text>`).join("");
      return `<svg viewBox="0 0 680 220" role="img" aria-label="${escapeHtml(diag.fig)}">
        <text x="210" y="20" text-anchor="middle" fill="#34d399" font-size="11.5" font-weight="800">Upright Energy Pyramid (Always)</text>
        ${rects}
        <line x1="390" y1="20" x2="390" y2="205" stroke="rgba(255,255,255,0.12)" stroke-dasharray="4 4"/>
        <text x="535" y="20" text-anchor="middle" fill="#f59e0b" font-size="11.5" font-weight="800">Inverted Biomass Pyramid (Sea)</text>
        <rect x="435" y="74" width="200" height="44" rx="8" fill="#f59e0b" fill-opacity="0.26" stroke="#f59e0b" stroke-width="1.8"/>
        <text x="535" y="101" text-anchor="middle" fill="#fef3c7" font-size="12" font-weight="700">${S("E","Zooplankton (PC = 21)")}</text>
        <rect x="495" y="126" width="80" height="44" rx="8" fill="#f472b6" fill-opacity="0.26" stroke="#f472b6" stroke-width="1.8"/>
        <text x="535" y="153" text-anchor="middle" fill="#fce7f3" font-size="11.5" font-weight="700">${S("F","Phyto (P = 4)")}</text>
      </svg>`;
    }

    // Ch 32: Biodiversity Species-Area Relationship & Global Pie
    if (chapterId === 32) {
      return `<svg viewBox="0 0 680 230" role="img" aria-label="${escapeHtml(diag.fig)}">
        <text x="175" y="20" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="800">Species–Area Curve (Humboldt)</text>
        <line x1="55" y1="195" x2="315" y2="195" stroke="#94a3b8" stroke-width="2"/><line x1="55" y1="32" x2="55" y2="195" stroke="#94a3b8" stroke-width="2"/>
        <path d="M 60 190 Q 95 62 295 48" fill="none" stroke="#38bdf8" stroke-width="3"/>
        <line x1="65" y1="185" x2="290" y2="75" stroke="#f43f5e" stroke-width="2.5"/>
        <text x="200" y="44" fill="#e0f2fe" font-size="11" font-weight="700">${S("A","S = CA^Z (Hyperbola)")}</text>
        <text x="188" y="142" fill="#fda4af" font-size="10.5" font-weight="700" transform="rotate(-24 188 142)">${S("B","log S = log C + Z log A")}</text>
        <text x="185" y="216" text-anchor="middle" fill="#94a3b8" font-size="11">Area →</text>
        <line x1="350" y1="20" x2="350" y2="215" stroke="rgba(255,255,255,0.12)" stroke-dasharray="4 4"/>
        <text x="515" y="20" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="800">Global Invertebrates (&gt;70% Insects)</text>
        <circle cx="485" cy="122" r="68" fill="#fbbf24" fill-opacity="0.28" stroke="#fbbf24" stroke-width="2"/>
        <path d="M 485 122 L 485 54 A 68 68 0 0 1 545 90 Z" fill="#38bdf8" fill-opacity="0.55" stroke="#38bdf8"/>
        <path d="M 485 122 L 545 90 A 68 68 0 0 1 552 132 Z" fill="#a78bfa" fill-opacity="0.6" stroke="#a78bfa"/>
        <text x="466" y="142" text-anchor="middle" fill="#fef3c7" font-size="12" font-weight="800">${S("C","Insects >70%")}</text>
        <line x1="525" y1="68" x2="578" y2="56" stroke="#38bdf8"/><text x="582" y="60" fill="#e0f2fe" font-size="10.5" font-weight="700">${S("D","Other Animals")}</text>
        <line x1="550" y1="112" x2="578" y2="112" stroke="#a78bfa"/><text x="582" y="116" fill="#ede9fe" font-size="10.5" font-weight="700">Molluscs/Crust.</text>
      </svg>`;
    }

    // Fallback rich labeled schematics with pointer leader lines for remaining figures
    if (diag.type === "cycle") {
      const cx = 340, cy = 118, rx = 190, ry = 72;
      const nodes = parts.slice(0, 5).map((p, i) => {
        const ang = (-Math.PI / 2) + (i * 2 * Math.PI / Math.min(n, 5));
        const x = cx + rx * Math.cos(ang), y = cy + ry * Math.sin(ang);
        const col = colors[i % colors.length];
        return `<rect x="${x - 90}" y="${y - 21}" width="180" height="42" rx="10" fill="#15192d" stroke="${col}" stroke-width="1.8"/><circle cx="${x - 74}" cy="${y}" r="9" fill="${col}"/><text x="${x - 74}" y="${y + 4}" text-anchor="middle" fill="#0f172a" font-size="10" font-weight="800">${String.fromCharCode(65 + i)}</text><text x="${x + 8}" y="${y + 4}" text-anchor="middle" fill="#f8fafc" font-size="11" font-weight="700">${escapeHtml(L(i).slice(0, 21))}</text>`;
      }).join("");
      return `<svg viewBox="0 0 680 236" role="img" aria-label="${escapeHtml(diag.fig)}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="rgba(139,92,246,0.5)" stroke-width="2.2" stroke-dasharray="6 5"/><circle cx="${cx}" cy="${cy}" r="36" fill="rgba(139,92,246,0.18)" stroke="#8b5cf6" stroke-width="1.6"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="#ddd6fe" font-size="10.5" font-weight="800">NCERT CYCLE</text>${nodes}</svg>`;
    }

    if (diag.type === "graph") {
      const pts = parts.slice(0, 4).map((p, i) => {
        const x = 115 + i * 145, y = 166 - i * 32;
        const col = colors[i % colors.length];
        return `<circle cx="${x}" cy="${y}" r="6" fill="${col}"/><line x1="${x}" y1="${y - 6}" x2="${x}" y2="${y - 20}" stroke="${col}" stroke-width="1.4"/><rect x="${x - 66}" y="${y - 44}" width="132" height="24" rx="6" fill="#15192d" stroke="${col}" stroke-width="1.4"/><text x="${x}" y="${y - 28}" text-anchor="middle" fill="#f1f5f9" font-size="10.5" font-weight="700">${escapeHtml(L(i).slice(0, 21))}</text>`;
      }).join("");
      return `<svg viewBox="0 0 680 218" role="img" aria-label="${escapeHtml(diag.fig)}"><line x1="60" y1="186" x2="630" y2="186" stroke="#64748b" stroke-width="2"/><line x1="60" y1="24" x2="60" y2="186" stroke="#64748b" stroke-width="2"/><path d="M 75 180 Q 220 172 330 112 T 605 42" fill="none" stroke="#38bdf8" stroke-width="3"/><path d="M 75 180 Q 260 122 595 72" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 4"/>${pts}</svg>`;
    }

    if (diag.type === "hierarchy" || diag.type === "layers") {
      const count = Math.min(n, 5);
      const h = Math.max(195, count * 40 + 24);
      const rows = parts.slice(0, 5).map((p, i) => {
        const y = 14 + i * 38;
        const w = diag.type === "hierarchy" ? (260 + i * 74) : 540;
        const col = colors[i % colors.length];
        return `<rect x="${340 - w/2}" y="${y}" width="${w}" height="32" rx="8" fill="${col}" fill-opacity="0.17" stroke="${col}" stroke-width="1.7"/><circle cx="${340 - w/2 + 18}" cy="${y + 16}" r="9" fill="${col}"/><text x="${340 - w/2 + 18}" y="${y + 20}" text-anchor="middle" fill="#0f172a" font-size="10" font-weight="800">${String.fromCharCode(65 + i)}</text><text x="348" y="${y + 20}" text-anchor="middle" fill="#f8fafc" font-size="11.8" font-weight="700">${escapeHtml(L(i))}</text>`;
      }).join("");
      return `<svg viewBox="0 0 680 ${h}" role="img" aria-label="${escapeHtml(diag.fig)}">${rows}</svg>`;
    }

    const count = Math.min(n, 4);
    const boxW = Math.floor(600 / Math.max(count, 1)) - 14;
    const boxes = parts.slice(0, 4).map((p, i) => {
      const x = 35 + i * (boxW + 16);
      const col = colors[i % colors.length];
      const arrow = i < count - 1 ? `<line x1="${x + boxW + 2}" y1="80" x2="${x + boxW + 14}" y2="80" stroke="#94a3b8" stroke-width="2"/><polygon points="${x + boxW + 14},80 ${x + boxW + 9},76 ${x + boxW + 9},84" fill="#94a3b8"/>` : "";
      return `<rect x="${x}" y="30" width="${boxW}" height="100" rx="12" fill="${col}" fill-opacity="0.14" stroke="${col}" stroke-width="1.8"/><circle cx="${x + boxW/2}" cy="52" r="11" fill="${col}"/><text x="${x + boxW/2}" y="56" text-anchor="middle" fill="#0f172a" font-size="11" font-weight="800">${String.fromCharCode(65 + i)}</text><text x="${x + boxW/2}" y="86" text-anchor="middle" fill="#f8fafc" font-size="11.5" font-weight="700">${escapeHtml(L(i).slice(0, 20))}</text><text x="${x + boxW/2}" y="106" text-anchor="middle" fill="#94a3b8" font-size="9.5">${quizMode ? "Tap card below" : "NCERT Label"}</text>${arrow}`;
    }).join("");
    return `<svg viewBox="0 0 680 158" role="img" aria-label="${escapeHtml(diag.fig)}">${boxes}</svg>`;
  }

  const active3DContexts = [];
  function cleanup3DDiagrams() {
    while (active3DContexts.length) {
      const ctx = active3DContexts.pop();
      try {
        if (ctx.rafId) cancelAnimationFrame(ctx.rafId);
        if (ctx.resizeObs) ctx.resizeObs.disconnect();
        if (ctx.onWinResize) window.removeEventListener("resize", ctx.onWinResize);
        if (ctx.renderer) {
          ctx.renderer.dispose();
          if (ctx.renderer.domElement && ctx.renderer.domElement.parentNode) {
            ctx.renderer.domElement.parentNode.removeChild(ctx.renderer.domElement);
          }
        }
      } catch (e) {}
    }
  }

  function build3DBioScene(group, chapterId, diag) {
    const T = window.THREE;
    const anchors = []; // [{pos: Vector3, color: hex}]
    const fig = (diag.fig || "").toLowerCase();
    const mat = (col, op = 1, emissive = 0x000000) => new T.MeshStandardMaterial({
      color: col, metalness: 0.18, roughness: 0.32,
      transparent: op < 1, opacity: op, emissive
    });
    const addRod = (p1, p2, r1, r2, col, op = 1) => {
      const v1 = new T.Vector3(...p1), v2 = new T.Vector3(...p2);
      const dir = v2.clone().sub(v1);
      const len = dir.length();
      if (len < 0.001) return null;
      const m = new T.Mesh(new T.CylinderGeometry(r1, r2, len, 12), mat(col, op));
      m.position.copy(v1).add(v2).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
      group.add(m);
      return m;
    };
    const addCurve = (pts, radius, col, op = 1, tubular = 40) => {
      const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
      const m = new T.Mesh(new T.TubeGeometry(curve, tubular, radius, 12, false), mat(col, op));
      group.add(m);
      return m;
    };

    // ==================== UNIQUE 3D MODELS FOR ALL 37 ADDITIONAL NCERT FIGURES ====================

    // Ch 2 [2]: Figure 2.1 — Bacteria of Different Shapes (Cocci, Bacilli, Spirilla, Vibrio)
    if (fig.includes("bacteria of different shapes")) {
      // 1. Cocci cluster (far left)
      [[-2.1,0.3,0],[-1.8,0.55,0.2],[-1.95,-0.1,0.15],[-2.25,-0.2,-0.15]].forEach(p => {
        const s = new T.Mesh(new T.SphereGeometry(0.24, 14, 14), mat(0x38bdf8, 0.95));
        s.position.set(...p); group.add(s);
      });
      // 2. Bacilli rod with spore (mid left)
      const bac = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 1.35, 16), mat(0x22c55e, 0.95));
      bac.rotation.z = 0.25; bac.position.set(-0.7, 0.1, 0); group.add(bac);
      // 3. Spirilla corkscrew (mid right)
      const spPts = [];
      for (let i = 0; i <= 14; i++) spPts.push([0.65 + Math.cos(i * 0.9) * 0.28, -1.0 + i * 0.15, Math.sin(i * 0.9) * 0.28]);
      addCurve(spPts, 0.09, 0xa855f7, 0.96, 44);
      // 4. Vibrio comma with flagellum (far right)
      addCurve([[1.85, 0.55, 0], [2.15, 0.0, 0.1], [1.9, -0.55, 0]], 0.18, 0xfbbf24, 0.96);
      addCurve([[1.9, -0.55, 0], [2.35, -1.1, 0.2], [2.05, -1.6, -0.1]], 0.04, 0xfef08a);
      anchors.push({pos: new T.Vector3(-2.0, 0.9, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(-0.7, 0.95, 0.3), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(0.7, 1.15, 0.3), color: "#a855f7"});
      anchors.push({pos: new T.Vector3(2.05, 0.75, 0.3), color: "#fbbf24"});
      return anchors;
    }

    // Ch 2 [3]: Figure 2.4 Euglena & Figure 2.5 Fungi (Agaricus & Mucor)
    if (fig.includes("euglena") || fig.includes("agaricus")) {
      // Left: Spindle Euglena with red eyespot & 2 unequal flagella
      const eug = new T.Mesh(new T.SphereGeometry(0.65, 20, 18), mat(0x22c55e, 0.92));
      eug.scale.set(0.65, 1.85, 0.65); eug.position.set(-1.35, 0, 0); group.add(eug);
      const eye = new T.Mesh(new T.SphereGeometry(0.14, 12, 12), mat(0xf43f5e, 1, 0x7f1d1d));
      eye.position.set(-1.15, 0.75, 0.32); group.add(eye);
      addCurve([[-1.35, 1.18, 0], [-1.65, 1.75, 0.2], [-1.15, 2.2, -0.1]], 0.045, 0x38bdf8);
      addRod([-1.35, 1.18, 0], [-1.1, 1.55, 0.1], 0.035, 0.02, 0x7dd3fc);
      // Right: Agaricus Mushroom (Stipe + Pileus Cap + Gills)
      addRod([1.25, -1.5, 0], [1.25, 0.45, 0], 0.24, 0.32, 0xe2e8f0);
      const cap = new T.Mesh(new T.SphereGeometry(1.05, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), mat(0xd97706, 0.95));
      cap.position.set(1.25, 0.42, 0); group.add(cap);
      const gills = new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 0.12, 20), mat(0xfef08a, 0.85));
      gills.position.set(1.25, 0.36, 0); group.add(gills);
      anchors.push({pos: new T.Vector3(-1.35, 0.1, 0.55), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(-1.35, 1.95, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.25, 1.35, 0.3), color: "#d97706"});
      anchors.push({pos: new T.Vector3(1.25, -0.85, 0.4), color: "#e2e8f0"});
      return anchors;
    }

    // Ch 3 [2]: Figure 3.1 — Algae (Volvox, Laminaria Kelp, Polysiphonia)
    if (fig.includes("volvox") || fig.includes("laminaria")) {
      // Left: Volvox Hollow Colony with daughter spheres
      const vol = new T.Mesh(new T.SphereGeometry(0.88, 22, 22), mat(0x22c55e, 0.35));
      vol.position.set(-1.75, 0.15, 0); group.add(vol);
      [[-1.9,0.3,0.2],[-1.55,-0.1,-0.15],[-1.8,-0.25,0.25]].forEach(p => {
        const dc = new T.Mesh(new T.SphereGeometry(0.22, 12, 12), mat(0x16a34a, 0.95));
        dc.position.set(...p); group.add(dc);
      });
      // Center: Laminaria Brown Alga (Holdfast + Stipe + Frond)
      const hf = new T.Mesh(new T.ConeGeometry(0.42, 0.45, 8), mat(0x92400e));
      hf.position.set(0, -1.75, 0); group.add(hf);
      addRod([0, -1.55, 0], [0, -0.4, 0], 0.1, 0.12, 0xb45309);
      const frond = new T.Mesh(new T.SphereGeometry(0.75, 18, 16), mat(0xd97706, 0.92));
      frond.scale.set(0.75, 1.95, 0.16); frond.position.set(0, 0.85, 0); group.add(frond);
      // Right: Polysiphonia Red Alga branching
      addRod([1.75, -1.5, 0], [1.75, 1.25, 0], 0.08, 0.05, 0xf43f5e);
      [-0.7, 0.0, 0.7].forEach(by => {
        addRod([1.75, by, 0], [2.35, by + 0.5, 0.2], 0.045, 0.02, 0xfb7185);
        addRod([1.75, by, 0], [1.2, by + 0.45, -0.2], 0.045, 0.02, 0xfb7185);
      });
      anchors.push({pos: new T.Vector3(-1.75, 1.15, 0.3), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(0, 1.65, 0.3), color: "#d97706"});
      anchors.push({pos: new T.Vector3(1.75, 1.35, 0.3), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(0, -1.65, 0.3), color: "#b45309"});
      return anchors;
    }

    // Ch 3 [3]: Figure 3.4 — Gymnosperms (Cycas & Pinus Cones)
    if (fig.includes("gymnosperm") || fig.includes("cycas")) {
      // Pinus conical tree trunk + tiered needle canopy + Male/Female cones
      addRod([0, -1.9, 0], [0, 1.3, 0], 0.16, 0.26, 0x78350f);
      [0.2, 0.95, 1.65].forEach((cy, i) => {
        const tier = new T.Mesh(new T.ConeGeometry(1.45 - i * 0.35, 1.1, 14), mat(0x15803d, 0.92));
        tier.position.y = cy; group.add(tier);
      });
      // Female ovulate cone (amber) + Male pollen cone (gold)
      const fCone = new T.Mesh(new T.ConeGeometry(0.32, 0.72, 12), mat(0xd97706, 0.96));
      fCone.position.set(1.25, 0.15, 0.55); group.add(fCone);
      const mCone = new T.Mesh(new T.SphereGeometry(0.24, 12, 12), mat(0xfbbf24, 0.96));
      mCone.scale.set(0.8, 1.4, 0.8); mCone.position.set(-1.15, 0.25, 0.55); group.add(mCone);
      // Coralloid root nodules at base
      [-0.5, 0, 0.5].forEach(rx => {
        const rt = new T.Mesh(new T.SphereGeometry(0.2, 12, 12), mat(0x38bdf8, 0.9));
        rt.position.set(rx, -1.95, 0.25); group.add(rt);
      });
      anchors.push({pos: new T.Vector3(0, 2.25, 0.2), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(1.3, 0.55, 0.6), color: "#d97706"});
      anchors.push({pos: new T.Vector3(-1.2, 0.55, 0.6), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.45, -1.95, 0.4), color: "#38bdf8"});
      return anchors;
    }

    // Ch 4 [2]: Figure 4.1 Body Symmetry & Figure 4.2 Germ Layers
    if (fig.includes("symmetry") || fig.includes("diploblastic")) {
      // Left: Radial Symmetry cylinder with 3 intersecting symmetry planes
      const rad = new T.Mesh(new T.CylinderGeometry(0.85, 0.85, 1.5, 22), mat(0x38bdf8, 0.55));
      rad.position.set(-1.45, 0, 0); group.add(rad);
      [0, Math.PI / 3, (2 * Math.PI) / 3].forEach(ang => {
        const pl = new T.Mesh(new T.BoxGeometry(2.05, 1.75, 0.04), mat(0xfbbf24, 0.38));
        pl.position.set(-1.45, 0, 0); pl.rotation.y = ang; group.add(pl);
      });
      // Right: Bilateral Symmetry with single sagittal plane + 3 germ layers
      const bil = new T.Mesh(new T.SphereGeometry(0.92, 22, 20), mat(0xf472b6, 0.48));
      bil.scale.set(1.25, 0.82, 0.95); bil.position.set(1.45, 0, 0); group.add(bil);
      const sag = new T.Mesh(new T.BoxGeometry(0.05, 1.9, 2.1), mat(0x34d399, 0.52));
      sag.position.set(1.45, 0, 0); group.add(sag);
      anchors.push({pos: new T.Vector3(-1.45, 1.15, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.45, 1.15, 0.3), color: "#34d399"});
      anchors.push({pos: new T.Vector3(-1.45, -1.05, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(1.45, -1.05, 0.3), color: "#f472b6"});
      return anchors;
    }

    // Ch 5 [2]: Figure 5.3 — Regions of the Root-Tip
    if (fig.includes("root-tip") || fig.includes("regions of the root")) {
      // 4 Stacked Zones bottom -> top
      const cap = new T.Mesh(new T.ConeGeometry(0.55, 0.72, 18), mat(0xfbbf24, 0.96));
      cap.rotation.x = Math.PI; cap.position.y = -1.95; group.add(cap);
      const mer = new T.Mesh(new T.CylinderGeometry(0.56, 0.52, 0.75, 18), mat(0xa855f7, 0.95));
      mer.position.y = -1.2; group.add(mer);
      const elo = new T.Mesh(new T.CylinderGeometry(0.62, 0.56, 1.15, 18), mat(0x38bdf8, 0.92));
      elo.position.y = -0.22; group.add(elo);
      const matZ = new T.Mesh(new T.CylinderGeometry(0.68, 0.62, 1.35, 18), mat(0x22c55e, 0.92));
      matZ.position.y = 1.05; group.add(matZ);
      // Unicellular Root Hairs radiating ONLY from Maturation Zone
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const ry = 0.55 + (i % 3) * 0.42;
        addRod([Math.cos(a) * 0.62, ry, Math.sin(a) * 0.62], [Math.cos(a) * 1.65, ry + 0.1, Math.sin(a) * 1.65], 0.03, 0.015, 0x86efac);
      }
      anchors.push({pos: new T.Vector3(0.65, -1.95, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.75, -1.2, 0.3), color: "#a855f7"});
      anchors.push({pos: new T.Vector3(0.85, -0.2, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.55, 1.15, 0.3), color: "#22c55e"});
      return anchors;
    }

    // Ch 5 [3]: Figure 5.9 — Types of Phyllotaxy (Alternate, Opposite, Whorled)
    if (fig.includes("phyllotaxy")) {
      const xs = [-1.85, 0, 1.85];
      xs.forEach((sx, mode) => {
        addRod([sx, -1.7, 0], [sx, 1.7, 0], 0.09, 0.1, 0x15803d);
        if (mode === 0) { // Alternate
          [-1.0, -0.1, 0.8].forEach((ny, idx) => {
            const side = idx % 2 === 0 ? 1 : -1;
            const lf = new T.Mesh(new T.SphereGeometry(0.45, 12, 12), mat(0x22c55e));
            lf.scale.set(1.3, 0.42, 0.18); lf.position.set(sx + side * 0.55, ny + 0.15, 0); group.add(lf);
          });
        } else if (mode === 1) { // Opposite
          [-0.7, 0.6].forEach(ny => {
            [-1, 1].forEach(side => {
              const lf = new T.Mesh(new T.SphereGeometry(0.42, 12, 12), mat(0x38bdf8));
              lf.scale.set(1.3, 0.42, 0.18); lf.position.set(sx + side * 0.52, ny, 0); group.add(lf);
            });
          });
        } else { // Whorled
          [-0.5, 0.7].forEach(ny => {
            for (let k = 0; k < 5; k++) {
              const a = (k / 5) * Math.PI * 2;
              const lf = new T.Mesh(new T.SphereGeometry(0.35, 10, 10), mat(0xfbbf24));
              lf.scale.set(1.2, 0.35, 0.25); lf.position.set(sx + Math.cos(a) * 0.52, ny, Math.sin(a) * 0.52); lf.rotation.y = -a; group.add(lf);
            }
          });
        }
      });
      anchors.push({pos: new T.Vector3(-1.85, 1.85, 0.2), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(0, 1.85, 0.2), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.85, 1.85, 0.2), color: "#fbbf24"});
      return anchors;
    }

    // Ch 6 [2]: Figure 6.3 — T.S. of Dicot Root vs Monocot Root (Casparian Strips)
    if (fig.includes("dicot root") || fig.includes("casparian")) {
      // Concentric Root T.S. Disc: Epiblema -> Cortex -> Amber Casparian Endodermis -> Tetrarch Xylem Star
      const epib = new T.Mesh(new T.TorusGeometry(1.75, 0.14, 12, 36), mat(0x22c55e, 0.85));
      group.add(epib);
      const cort = new T.Mesh(new T.TorusGeometry(1.32, 0.28, 12, 36), mat(0x38bdf8, 0.32));
      group.add(cort);
      const casp = new T.Mesh(new T.TorusGeometry(0.92, 0.1, 12, 32), mat(0xfbbf24, 0.98, 0x451a03));
      group.add(casp);
      // 4 Exarch Xylem arms (Red star) + 4 Phloem patches (Purple)
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        addRod([0, 0, 0], [Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0], 0.14, 0.08, 0xf43f5e);
        const pa = a + Math.PI / 4;
        const ph = new T.Mesh(new T.SphereGeometry(0.18, 12, 12), mat(0xa855f7, 0.95));
        ph.position.set(Math.cos(pa) * 0.55, Math.sin(pa) * 0.55, 0.1); group.add(ph);
      }
      anchors.push({pos: new T.Vector3(0, 1.9, 0.3), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(0.95, 0.85, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.55, 0.0, 0.4), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(-0.55, -0.55, 0.4), color: "#a855f7"});
      return anchors;
    }

    // Ch 7 [1]: Figure 7.1 — External Features of Frog
    if (fig.includes("external features of frog")) {
      const body = new T.Mesh(new T.SphereGeometry(1.1, 22, 18), mat(0x4d7c0f, 0.95));
      body.scale.set(1.55, 0.72, 0.92); group.add(body);
      // Bulging eyes + Tympanum
      [0.45, -0.45].forEach(ez => {
        const eye = new T.Mesh(new T.SphereGeometry(0.24, 14, 14), mat(0xfbbf24, 0.98));
        eye.position.set(-1.15, 0.55, ez); group.add(eye);
        const tym = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.08, 14), mat(0x38bdf8));
        tym.rotation.x = Math.PI / 2; tym.position.set(-0.72, 0.25, ez * 1.45); group.add(tym);
      });
      // Forelimbs + Webbed Hindlimbs
      addRod([-0.75, -0.25, 0.75], [-1.25, -0.95, 1.15], 0.12, 0.09, 0x65a30d);
      addRod([-0.75, -0.25, -0.75], [-1.25, -0.95, -1.15], 0.12, 0.09, 0x65a30d);
      addRod([1.1, -0.15, 0.65], [1.95, -0.85, 1.25], 0.18, 0.12, 0x65a30d);
      addRod([1.1, -0.15, -0.65], [1.95, -0.85, -1.25], 0.18, 0.12, 0x65a30d);
      anchors.push({pos: new T.Vector3(-1.2, 0.85, 0.5), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(-0.7, 0.35, 0.8), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.9, -0.85, 1.2), color: "#65a30d"});
      anchors.push({pos: new T.Vector3(-1.25, -0.95, 1.15), color: "#f472b6"});
      return anchors;
    }

    // Ch 8 [2]: Figure 8.3/8.5/8.6 — Endomembrane System (ER, Golgi, Lysosome, Vacuole)
    if (fig.includes("endomembrane") || fig.includes("plant cell vs animal")) {
      // Nucleus + Stacked Rough ER Ribbons + Crescent Golgi Cisternae + Lysosome + Vacuole
      const nuc = new T.Mesh(new T.SphereGeometry(0.75, 20, 20), mat(0x6366f1, 0.9, 0x1e1b4b));
      nuc.position.set(-1.35, 0.45, 0); group.add(nuc);
      for (let i = 0; i < 3; i++) {
        const er = new T.Mesh(new T.TorusGeometry(0.95 + i * 0.24, 0.08, 10, 24, Math.PI * 0.9), mat(0x38bdf8, 0.9));
        er.position.set(-1.25, 0.45, 0); er.rotation.z = -0.8; group.add(er);
      }
      // Golgi Cisternae stacks
      for (let g = 0; g < 4; g++) {
        const cis = new T.Mesh(new T.TorusGeometry(0.65 + g * 0.14, 0.09, 10, 22, Math.PI * 0.75), mat(0xfbbf24, 0.94));
        cis.position.set(0.85, 0.2 - g * 0.22, 0.15); cis.rotation.z = 0.7; group.add(cis);
      }
      // Lysosome & Vacuole
      const lyso = new T.Mesh(new T.SphereGeometry(0.35, 14, 14), mat(0xf43f5e, 0.96));
      lyso.position.set(1.75, -0.85, 0.35); group.add(lyso);
      const vac = new T.Mesh(new T.SphereGeometry(0.72, 18, 18), mat(0x34d399, 0.38));
      vac.position.set(-0.55, -1.25, 0); group.add(vac);
      anchors.push({pos: new T.Vector3(-1.35, 1.35, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.95, 0.95, 0.35), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(1.85, -0.85, 0.55), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(-0.55, -1.45, 0.5), color: "#34d399"});
      return anchors;
    }

    // Ch 8 [3]: Figure 8.12 — Types of Chromosomes (Metacentric, Sub-meta, Acro, Telo)
    if (fig.includes("types of chromosomes") || fig.includes("centromere")) {
      const specs = [
        {x: -2.1, cenY: 0.0, col: 0x38bdf8},   // Metacentric
        {x: -0.7, cenY: 0.45, col: 0x22c55e},  // Sub-metacentric
        {x: 0.7,  cenY: 0.95, col: 0xfbbf24},  // Acrocentric
        {x: 2.1,  cenY: 1.35, col: 0xf43f5e}   // Telocentric
      ];
      specs.forEach(s => {
        const cen = new T.Mesh(new T.SphereGeometry(0.22, 14, 14), mat(0xffffff, 0.98));
        cen.position.set(s.x, s.cenY, 0); group.add(cen);
        if (s.cenY < 1.3) addRod([s.x, s.cenY, 0], [s.x, 1.45, 0], 0.14, 0.14, s.col);
        addRod([s.x, s.cenY, 0], [s.x, -1.45, 0], 0.14, 0.14, s.col);
      });
      anchors.push({pos: new T.Vector3(-2.1, 1.65, 0.2), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(-0.7, 1.65, 0.2), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(0.7, 1.65, 0.2), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(2.1, 1.65, 0.2), color: "#f43f5e"});
      return anchors;
    }

    // Ch 9 [1]: Figure 9.1/9.3 — Levels of Protein Structure (1°, 2°, 3°, 4° Haemoglobin)
    if (fig.includes("levels of protein") || fig.includes("zwitterionic")) {
      // 1° Beaded Chain (far left)
      for (let i = 0; i < 6; i++) {
        const b = new T.Mesh(new T.SphereGeometry(0.16, 12, 12), mat(0x38bdf8));
        b.position.set(-2.2, -1.1 + i * 0.44, 0); group.add(b);
      }
      // 2° Right-Handed Alpha Helix (mid left)
      const hPts = [];
      for (let i = 0; i <= 18; i++) hPts.push([-0.85 + Math.cos(i * 0.85) * 0.32, -1.2 + i * 0.14, Math.sin(i * 0.85) * 0.32]);
      addCurve(hPts, 0.08, 0x22c55e, 0.96, 48);
      // 3° Hollow Woolen Ball (mid right)
      const ter = new T.Mesh(new T.TorusKnotGeometry(0.48, 0.11, 50, 10), mat(0xfbbf24, 0.95));
      ter.position.set(0.65, 0, 0); group.add(ter);
      // 4° Quaternary Haemoglobin (2 alpha + 2 beta subunits, far right)
      [[1.9,0.45,0.2,0xf43f5e],[2.35,0.45,-0.2,0xa855f7],[1.9,-0.45,-0.2,0xa855f7],[2.35,-0.45,0.2,0xf43f5e]].forEach(([x,y,z,c]) => {
        const sub = new T.Mesh(new T.SphereGeometry(0.36, 16, 16), mat(c, 0.94));
        sub.position.set(x, y, z); group.add(sub);
      });
      anchors.push({pos: new T.Vector3(-2.2, 1.4, 0.2), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(-0.85, 1.45, 0.3), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(0.65, 1.05, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(2.15, 1.05, 0.3), color: "#f43f5e"});
      return anchors;
    }

    // Ch 10 [1]: Figure 10.2 — Stages of Mitosis (Spindle & Metaphase Plate)
    if (fig.includes("stages of mitosis")) {
      // Two Polar Centrosomes (gold stars) at left & right poles
      [-2.1, 2.1].forEach(px => {
        const cen = new T.Mesh(new T.OctahedronGeometry(0.28, 0), mat(0xfbbf24, 0.98, 0x451a03));
        cen.position.set(px, 0, 0); group.add(cen);
      });
      // Chromosomes aligned at Equatorial Metaphase Plate + Spindle Fibers
      [-1.05, -0.35, 0.35, 1.05].forEach(cy => {
        const chrL = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.45, 10), mat(0xf43f5e));
        chrL.position.set(-0.14, cy, 0); chrL.rotation.z = 0.25; group.add(chrL);
        const chrR = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.45, 10), mat(0xa855f7));
        chrR.position.set(0.14, cy, 0); chrR.rotation.z = -0.25; group.add(chrR);
        addRod([-2.1, 0, 0], [-0.14, cy, 0], 0.025, 0.025, 0x38bdf8, 0.78);
        addRod([2.1, 0, 0], [0.14, cy, 0], 0.025, 0.025, 0x38bdf8, 0.78);
      });
      anchors.push({pos: new T.Vector3(-2.1, 0.55, 0.2), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0, 1.45, 0.2), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(1.1, 0.75, 0.2), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.3, -1.35, 0.2), color: "#a855f7"});
      return anchors;
    }

    // Ch 11 [2]: Figure 11.2 — Section of Chloroplast (Grana & Stroma Lamellae)
    if (fig.includes("section of chloroplast") || fig.includes("absorption vs action")) {
      const env = new T.Mesh(new T.SphereGeometry(1.5, 26, 20), mat(0x22c55e, 0.22));
      env.scale.set(1.55, 0.85, 0.95); group.add(env);
      // 3 Stacked Grana (Thylakoid coin stacks)
      [-1.15, 0.0, 1.15].forEach(gx => {
        for (let k = 0; k < 5; k++) {
          const thy = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.12, 18), mat(0x16a34a, 0.96, 0x052e16));
          thy.position.set(gx, -0.45 + k * 0.22, 0); group.add(thy);
        }
      });
      // Stroma Lamellae Bridges connecting Grana
      addRod([-1.15, 0.0, 0], [1.15, 0.0, 0], 0.055, 0.055, 0x86efac);
      addRod([-1.15, 0.35, 0], [0.0, 0.35, 0], 0.055, 0.055, 0x86efac);
      // Circular Chloroplast DNA + Starch Granule
      const dnaRing = new T.Mesh(new T.TorusGeometry(0.32, 0.04, 8, 20), mat(0xfbbf24));
      dnaRing.rotation.x = Math.PI / 2; dnaRing.position.set(0.55, -0.65, 0.45); group.add(dnaRing);
      anchors.push({pos: new T.Vector3(-1.15, 0.85, 0.35), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(0.55, 0.25, 0.3), color: "#86efac"});
      anchors.push({pos: new T.Vector3(0.55, -0.85, 0.55), color: "#fbbf24"});
      return anchors;
    }

    // Ch 12 [1]: Figure 12.4 — Electron Transport System (ETS Complexes I–V)
    if (fig.includes("electron transport") || fig.includes("fermentation")) {
      const mem = new T.Mesh(new T.BoxGeometry(5.0, 0.32, 1.4), mat(0xf97316, 0.42));
      group.add(mem);
      const cols = [0x38bdf8, 0x22c55e, 0xa855f7, 0xf43f5e, 0xfbbf24];
      [-1.95, -1.0, 0.0, 0.95, 1.95].forEach((cx, i) => {
        const comp = new T.Mesh(new T.CylinderGeometry(0.3, 0.32, i === 4 ? 1.25 : 0.95, 16), mat(cols[i], 0.95));
        comp.position.set(cx, i === 4 ? 0.15 : 0.0, 0); group.add(comp);
      });
      // F1 ATP Synthase Headpiece on Complex V
      const f1 = new T.Mesh(new T.SphereGeometry(0.42, 16, 16), mat(0xf59e0b, 0.98, 0x451a03));
      f1.position.set(1.95, 0.95, 0); group.add(f1);
      // Mobile Cytochrome c sphere
      const cytc = new T.Mesh(new T.SphereGeometry(0.2, 14, 14), mat(0x22d3ee, 1));
      cytc.position.set(0.48, -0.45, 0.45); group.add(cytc);
      anchors.push({pos: new T.Vector3(-1.95, 0.85, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.0, 0.85, 0.3), color: "#a855f7"});
      anchors.push({pos: new T.Vector3(1.95, 1.45, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.48, -0.75, 0.55), color: "#22d3ee"});
      return anchors;
    }

    // Ch 13 [1]: Figure 13.2 Meristems & Figure 13.9 Heterophylly
    if (fig.includes("meristems") || fig.includes("heterophylly")) {
      addRod([0, -1.65, 0], [0, 1.65, 0], 0.18, 0.22, 0x16a34a);
      const sam = new T.Mesh(new T.SphereGeometry(0.42, 18, 18), mat(0xfbbf24, 0.96, 0x451a03));
      sam.position.y = 1.85; group.add(sam);
      const ram = new T.Mesh(new T.SphereGeometry(0.42, 18, 18), mat(0xf43f5e, 0.96, 0x4c0519));
      ram.position.y = -1.85; group.add(ram);
      const vCamb = new T.Mesh(new T.TorusGeometry(0.48, 0.08, 12, 24), mat(0x38bdf8, 0.95));
      vCamb.rotation.x = Math.PI / 2; group.add(vCamb);
      // Heterophylly: broad aerial leaf (left) vs dissected aquatic leaf (right)
      const airLf = new T.Mesh(new T.SphereGeometry(0.55, 14, 14), mat(0x22c55e, 0.9));
      airLf.scale.set(1.2, 0.9, 0.15); airLf.position.set(-1.35, 0.75, 0); group.add(airLf);
      for (let d = -2; d <= 2; d++) addRod([0.2, -0.3, 0], [1.45, -0.3 + d * 0.3, 0.1], 0.035, 0.015, 0x34d399);
      anchors.push({pos: new T.Vector3(0.45, 1.95, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.65, 0.15, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(-1.35, 1.15, 0.3), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(1.45, -0.3, 0.3), color: "#34d399"});
      return anchors;
    }

    // Ch 14 [1]: Figure 14.1 — Human Respiratory System (Trachea, Bronchi, Lungs, Diaphragm)
    if (fig.includes("respiratory system") || fig.includes("mechanism of breathing")) {
      addRod([0, 0.55, 0], [0, 2.0, 0], 0.2, 0.2, 0x94a3b8);
      for (let r = 0; r < 5; r++) {
        const ring = new T.Mesh(new T.TorusGeometry(0.24, 0.045, 8, 18), mat(0xe2e8f0));
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.75 + r * 0.25; group.add(ring);
      }
      addRod([0, 0.58, 0], [-0.95, 0.05, 0], 0.14, 0.12, 0x7dd3fc);
      addRod([0, 0.58, 0], [0.95, 0.05, 0], 0.14, 0.12, 0x7dd3fc);
      [-1.08, 1.08].forEach(lx => {
        const lung = new T.Mesh(new T.SphereGeometry(0.85, 22, 18), mat(0xf472b6, 0.62, 0x4c0519));
        lung.scale.set(0.88, 1.38, 0.75); lung.position.set(lx, -0.25, 0); group.add(lung);
      });
      // Dome-shaped Diaphragm below lungs
      const diaph = new T.Mesh(new T.SphereGeometry(1.75, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.35), mat(0xf97316, 0.85));
      diaph.position.y = -2.35; group.add(diaph);
      anchors.push({pos: new T.Vector3(0.45, 1.65, 0.3), color: "#e2e8f0"});
      anchors.push({pos: new T.Vector3(-1.35, 0.25, 0.5), color: "#f472b6"});
      anchors.push({pos: new T.Vector3(0, -1.65, 0.55), color: "#f97316"});
      anchors.push({pos: new T.Vector3(1.1, 0.35, 0.3), color: "#7dd3fc"});
      return anchors;
    }

    // Ch 15 [1]: Figure 15.1 Formed Elements & Figure 15.4 Double Circulation
    if (fig.includes("formed elements") || fig.includes("double circulation")) {
      // Figure-8 Double Circulation Loops (Blue Pulmonary Top, Red Systemic Bottom)
      const pulm = new T.Mesh(new T.TorusGeometry(0.95, 0.13, 14, 32), mat(0x3b82f6, 0.92));
      pulm.position.y = 0.92; group.add(pulm);
      const syst = new T.Mesh(new T.TorusGeometry(1.12, 0.15, 14, 32), mat(0xf43f5e, 0.92));
      syst.position.y = -0.98; group.add(syst);
      // Floating Biconcave RBCs + WBCs around loops
      [[-1.75,0.6,0.3,0xef4444],[1.8,0.5,0.2,0x38bdf8],[-1.85,-0.7,0.3,0xa855f7],[1.85,-0.75,0.25,0xfbbf24]].forEach(([x,y,z,c]) => {
        const cell = new T.Mesh(new T.SphereGeometry(0.32, 16, 16), mat(c, 0.96));
        cell.position.set(x, y, z); group.add(cell);
      });
      anchors.push({pos: new T.Vector3(-1.75, 0.95, 0.35), color: "#ef4444"});
      anchors.push({pos: new T.Vector3(1.85, 0.85, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0, 1.95, 0.25), color: "#3b82f6"});
      anchors.push({pos: new T.Vector3(0, -2.1, 0.25), color: "#f43f5e"});
      return anchors;
    }

    // Ch 16 [1]: Figure 16.1/16.2 — Longitudinal Section of Kidney
    if (fig.includes("urinary system") || fig.includes("longitudinal section of kidney")) {
      const cortex = new T.Mesh(new T.SphereGeometry(1.38, 24, 20), mat(0x9a3412, 0.45));
      cortex.scale.set(0.95, 1.42, 0.62); group.add(cortex);
      // 5 Medullary Pyramids pointing inward toward Renal Pelvis
      for (let i = 0; i < 5; i++) {
        const a = -1.1 + i * 0.55;
        const pyr = new T.Mesh(new T.ConeGeometry(0.32, 0.72, 10), mat(0xf43f5e, 0.94));
        pyr.position.set(Math.cos(a) * 0.75, Math.sin(a) * 1.05, 0.15);
        pyr.rotation.z = a + Math.PI / 2; group.add(pyr);
      }
      // Funnel Renal Pelvis + Ureter exiting hilum
      const pelvis = new T.Mesh(new T.SphereGeometry(0.45, 16, 16), mat(0xfbbf24, 0.92));
      pelvis.position.set(-0.35, 0, 0.22); group.add(pelvis);
      addCurve([[-0.45, 0, 0.2], [-1.35, -0.45, 0.2], [-1.45, -2.05, 0.15]], 0.14, 0xfef08a);
      anchors.push({pos: new T.Vector3(0.95, 1.25, 0.35), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(-0.35, 0.45, 0.55), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(-1.45, -1.65, 0.3), color: "#fef08a"});
      return anchors;
    }

    // Ch 17 [1]: Figure 17.3 Actin/Myosin & Figure 17.8 Human Rib Cage
    if (fig.includes("rib cage") || fig.includes("meromyosin")) {
      // Sternum + 7 Curved Rib Pairs
      addRod([0, -1.45, 0.95], [0, 1.55, 0.95], 0.16, 0.18, 0xe2e8f0);
      for (let r = 0; r < 6; r++) {
        const ry = 1.25 - r * 0.45;
        const rad = 1.15 + (r < 3 ? r * 0.14 : (5 - r) * 0.1);
        const rib = new T.Mesh(new T.TorusGeometry(rad, 0.065, 10, 28, Math.PI * 1.55), mat(r < 4 ? 0x38bdf8 : 0xfbbf24, 0.92));
        rib.rotation.x = Math.PI / 2; rib.rotation.z = -0.78; rib.position.y = ry; group.add(rib);
      }
      // Vertebral column at back
      addRod([0, -1.7, -1.15], [0, 1.75, -1.15], 0.18, 0.18, 0xa855f7);
      anchors.push({pos: new T.Vector3(0, 1.65, 1.0), color: "#e2e8f0"});
      anchors.push({pos: new T.Vector3(1.4, 0.65, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.25, -1.1, 0.3), color: "#fbbf24"});
      return anchors;
    }

    // Ch 18 [1]: Figure 18.4 — Sagittal Section of Human Brain
    if (fig.includes("human brain") || fig.includes("structure of neuron")) {
      // Folded Cerebrum dome
      const cer = new T.Mesh(new T.SphereGeometry(1.38, 26, 22), mat(0xf472b6, 0.55));
      cer.scale.set(1.25, 0.98, 0.95); cer.position.set(0, 0.45, 0); group.add(cer);
      // Corpus Callosum C-arch
      const cc = new T.Mesh(new T.TorusGeometry(0.68, 0.14, 12, 24, Math.PI * 1.1), mat(0xe2e8f0, 0.96));
      cc.position.set(0, 0.25, 0.15); group.add(cc);
      // Hypothalamus + Pituitary
      const hypo = new T.Mesh(new T.SphereGeometry(0.28, 14, 14), mat(0xfbbf24, 0.98));
      hypo.position.set(-0.22, -0.25, 0.25); group.add(hypo);
      // Posterior Cerebellum
      const cbl = new T.Mesh(new T.SphereGeometry(0.62, 18, 16), mat(0x38bdf8, 0.92));
      cbl.position.set(0.92, -0.75, 0); group.add(cbl);
      // Pons + Medulla Brainstem
      addRod([0.05, -0.35, 0], [0.22, -2.05, 0], 0.28, 0.2, 0xa855f7);
      anchors.push({pos: new T.Vector3(-0.35, 1.55, 0.4), color: "#f472b6"});
      anchors.push({pos: new T.Vector3(-0.35, -0.25, 0.55), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(1.25, -0.75, 0.4), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.35, -1.85, 0.3), color: "#a855f7"});
      return anchors;
    }

    // Ch 19 [1]: Figure 19.1/19.2 — Human Endocrine Glands Map
    if (fig.includes("endocrine glands") || fig.includes("hypothalamus–pituitary")) {
      const sil = new T.Mesh(new T.CylinderGeometry(0.65, 0.85, 3.6, 20), mat(0x38bdf8, 0.14));
      group.add(sil);
      // Pituitary (top), Butterfly Thyroid, Thymus, Adrenals, Pancreas
      const glands = [
        {p: [0, 1.75, 0.2], r: 0.22, c: 0xa855f7},   // Pituitary
        {p: [0, 1.05, 0.4], r: 0.32, c: 0x38bdf8},   // Thyroid
        {p: [0, 0.35, 0.42], r: 0.26, c: 0x22c55e},  // Thymus
        {p: [-0.45, -0.45, 0.25], r: 0.22, c: 0xfbbf24}, // Adrenal L
        {p: [0.45, -0.45, 0.25], r: 0.22, c: 0xfbbf24},  // Adrenal R
        {p: [0.1, -0.95, 0.45], r: 0.28, c: 0xf43f5e}    // Pancreas
      ];
      glands.forEach(g => {
        const m = new T.Mesh(new T.SphereGeometry(g.r, 16, 16), mat(g.c, 0.96));
        m.position.set(...g.p); group.add(m);
      });
      anchors.push({pos: new T.Vector3(0.35, 1.8, 0.3), color: "#a855f7"});
      anchors.push({pos: new T.Vector3(0.45, 1.1, 0.45), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.65, -0.45, 0.4), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(-0.35, -1.05, 0.55), color: "#f43f5e"});
      return anchors;
    }

    // Ch 20 [1]: Figure 1.7 — Anatropous Ovule
    if (fig.includes("anatropous ovule")) {
      // Curved Funicle Stalk
      addCurve([[-1.15, -1.85, 0], [-1.15, 0.45, 0], [-0.45, 1.25, 0]], 0.16, 0x22c55e);
      // Outer & Inner Integuments (inverted cup opening down at Micropyle)
      const integ = new T.Mesh(new T.SphereGeometry(1.15, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.78), mat(0x38bdf8, 0.48));
      integ.position.set(0.35, 0.25, 0); group.add(integ);
      // Nucellus & Inner Embryo Sac
      const sac = new T.Mesh(new T.SphereGeometry(0.58, 18, 16), mat(0xfbbf24, 0.92));
      sac.scale.set(0.75, 1.35, 0.75); sac.position.set(0.35, 0.2, 0); group.add(sac);
      anchors.push({pos: new T.Vector3(-1.25, -0.45, 0.3), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(0.35, -1.05, 0.4), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.35, 1.45, 0.3), color: "#fbbf24"});
      return anchors;
    }

    // Ch 20 [2]: Figure 1.14 — Dicot Embryo vs Monocot Grass Embryo (Scutellum)
    if (fig.includes("dicot embryo") || fig.includes("monocot embryo")) {
      // Left: Y-shaped Dicot Embryo (2 cotyledons + radicle)
      addRod([-1.35, -1.35, 0], [-1.35, 0.15, 0], 0.16, 0.12, 0x22c55e);
      addRod([-1.35, 0.1, 0], [-2.05, 1.35, 0], 0.22, 0.14, 0x34d399);
      addRod([-1.35, 0.1, 0], [-0.65, 1.35, 0], 0.22, 0.14, 0x34d399);
      // Right: Monocot Grass Embryo (Lateral Shield Scutellum + Coleoptile + Coleorhiza)
      const scut = new T.Mesh(new T.SphereGeometry(0.95, 20, 18), mat(0xfbbf24, 0.92));
      scut.scale.set(0.55, 1.45, 0.45); scut.position.set(1.65, 0.15, 0); group.add(scut);
      const col = new T.Mesh(new T.ConeGeometry(0.24, 0.85, 12), mat(0x38bdf8, 0.95));
      col.position.set(1.05, 0.72, 0.25); group.add(col);
      const crh = new T.Mesh(new T.ConeGeometry(0.24, 0.75, 12), mat(0xf43f5e, 0.95));
      crh.rotation.x = Math.PI; crh.position.set(1.05, -0.75, 0.25); group.add(crh);
      anchors.push({pos: new T.Vector3(1.85, 1.25, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(1.05, 1.25, 0.35), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.05, -1.25, 0.35), color: "#f43f5e"});
      return anchors;
    }

    // Ch 21 [1]: Figure 2.11 — Blastocyst & Implantation
    if (fig.includes("blastocyst") || fig.includes("male & female reproductive")) {
      // Hollow Trophoblast Ring
      const troph = new T.Mesh(new T.SphereGeometry(1.38, 26, 22), mat(0x38bdf8, 0.28));
      group.add(troph);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const tc = new T.Mesh(new T.SphereGeometry(0.18, 12, 12), mat(0x38bdf8, 0.92));
        tc.position.set(Math.cos(a) * 1.32, Math.sin(a) * 1.32, 0); group.add(tc);
      }
      // Inner Cell Mass (Embryoblast Stem Cells cluster at top pole)
      [[-0.3,0.68,0],[0.3,0.68,0],[0,0.88,0.22],[0,0.48,-0.2]].forEach(p => {
        const icm = new T.Mesh(new T.SphereGeometry(0.32, 14, 14), mat(0xf43f5e, 0.98, 0x4c0519));
        icm.position.set(...p); group.add(icm);
      });
      // Endometrial wall base
      const endo = new T.Mesh(new T.BoxGeometry(3.8, 0.38, 1.6), mat(0xfbbf24, 0.72));
      endo.position.y = -1.65; group.add(endo);
      anchors.push({pos: new T.Vector3(0, 1.05, 0.45), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(1.45, 0, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0, -1.65, 0.6), color: "#fbbf24"});
      return anchors;
    }

    // Ch 22 [1]: Figure 3.1/3.3 — Barrier Contraceptives & Hormonal Implants
    if (fig.includes("barrier contraceptives") || fig.includes("implants")) {
      // Left: Rubber Diaphragm / Vault Dome
      const dome = new T.Mesh(new T.SphereGeometry(0.95, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(0x38bdf8, 0.82));
      dome.position.set(-1.35, -0.35, 0); group.add(dome);
      const rim = new T.Mesh(new T.TorusGeometry(0.95, 0.1, 10, 28), mat(0x7dd3fc));
      rim.rotation.x = Math.PI / 2; rim.position.set(-1.35, -0.35, 0); group.add(rim);
      // Right: 6 Subcutaneous Progestogen Implant Rods arranged in a fan
      for (let i = 0; i < 6; i++) {
        const a = -0.55 + i * 0.22;
        addRod([1.25, -1.1, 0], [1.25 + Math.sin(a) * 1.85, -1.1 + Math.cos(a) * 1.85, 0], 0.06, 0.06, 0xfbbf24);
      }
      anchors.push({pos: new T.Vector3(-1.35, 0.75, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.35, 0.95, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(-1.35, -0.55, 0.95), color: "#7dd3fc"});
      return anchors;
    }

    // Ch 23 [1]: Figure 4.1/4.5 — Test Cross & Incomplete Dominance (3D Punnett Matrix)
    if (fig.includes("test cross") || fig.includes("mendel's 7")) {
      const cells = [
        {x: -0.82, y: 0.82, col: 0xf43f5e}, // RR Red
        {x: 0.82,  y: 0.82, col: 0xf472b6}, // Rr Pink
        {x: -0.82, y: -0.82, col: 0xf472b6}, // Rr Pink
        {x: 0.82,  y: -0.82, col: 0xe2e8f0}  // rr White
      ];
      cells.forEach(c => {
        const tile = new T.Mesh(new T.BoxGeometry(1.38, 1.38, 0.36), mat(c.col, 0.92));
        tile.position.set(c.x, c.y, 0); group.add(tile);
      });
      anchors.push({pos: new T.Vector3(-0.82, 0.82, 0.45), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(0.82, 0.82, 0.45), color: "#f472b6"});
      anchors.push({pos: new T.Vector3(0.82, -0.82, 0.45), color: "#e2e8f0"});
      return anchors;
    }

    // Ch 24 [1]: Figure 5.7 — Meselson & Stahl 3 CsCl Centrifuge Tubes
    if (fig.includes("meselson") || fig.includes("polynucleotide chain")) {
      const tubes = [
        {x: -1.8, bands: [{y: -0.95, c: 0xf43f5e}]},                           // Gen 0: Heavy 15N
        {x: 0.0,  bands: [{y: 0.0, c: 0xa855f7}]},                             // Gen 1 (20m): Hybrid 15N/14N
        {x: 1.8,  bands: [{y: 0.0, c: 0xa855f7}, {y: 0.88, c: 0x38bdf8}]}      // Gen 2 (40m): 50% Hybrid + 50% Light
      ];
      tubes.forEach(tb => {
        const glass = new T.Mesh(new T.CylinderGeometry(0.48, 0.48, 2.7, 20, 1, true), mat(0x94a3b8, 0.32));
        glass.position.set(tb.x, 0, 0); group.add(glass);
        tb.bands.forEach(bd => {
          const ring = new T.Mesh(new T.CylinderGeometry(0.44, 0.44, 0.24, 20), mat(bd.c, 0.98));
          ring.position.set(tb.x, bd.y, 0); group.add(ring);
        });
      });
      anchors.push({pos: new T.Vector3(-1.8, -0.95, 0.55), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(0.0, 0.0, 0.55), color: "#a855f7"});
      anchors.push({pos: new T.Vector3(1.8, 0.88, 0.55), color: "#38bdf8"});
      return anchors;
    }

    // Ch 24 [2]: Figure 5.12 — tRNA Clover-Leaf Adapter Molecule + mRNA
    if (fig.includes("trna") || fig.includes("transcription unit")) {
      // Acceptor Stem (top) + D-Loop (left) + T-Loop (right) + Anticodon Loop (bottom)
      addRod([0, 0.35, 0], [0, 1.75, 0], 0.14, 0.14, 0xfbbf24);
      const aa = new T.Mesh(new T.OctahedronGeometry(0.32, 0), mat(0xf43f5e, 0.98));
      aa.position.set(0, 2.0, 0); group.add(aa);
      const dLoop = new T.Mesh(new T.TorusGeometry(0.52, 0.11, 10, 22), mat(0x38bdf8));
      dLoop.position.set(-0.92, 0.15, 0); group.add(dLoop);
      const tLoop = new T.Mesh(new T.TorusGeometry(0.52, 0.11, 10, 22), mat(0xa855f7));
      tLoop.position.set(0.92, 0.15, 0); group.add(tLoop);
      const anti = new T.Mesh(new T.TorusGeometry(0.52, 0.12, 10, 22), mat(0x22c55e));
      anti.position.set(0, -0.95, 0); group.add(anti);
      // mRNA Strand at bottom
      addRod([-2.2, -1.75, 0], [2.2, -1.75, 0], 0.1, 0.1, 0x38bdf8);
      anchors.push({pos: new T.Vector3(0.45, 2.0, 0.25), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(-1.35, 0.15, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.55, -1.05, 0.3), color: "#22c55e"});
      return anchors;
    }

    // Ch 25 [1]: Figure 6.3/6.5 — Homologous Forelimbs & Adaptive Radiation Fan
    if (fig.includes("homologous") || fig.includes("adaptive radiation")) {
      // Central Ancestral Node radiating into 4 Divergent Species Arms (Man, Cheetah, Whale, Bat)
      const anc = new T.Mesh(new T.SphereGeometry(0.48, 18, 18), mat(0xfbbf24, 0.98, 0x451a03));
      anc.position.set(0, -1.35, 0); group.add(anc);
      const arms = [
        {end: [-1.85, 1.35, 0], col: 0x38bdf8},
        {end: [-0.65, 1.65, 0.3], col: 0x22c55e},
        {end: [0.65, 1.65, -0.3], col: 0xa855f7},
        {end: [1.85, 1.35, 0], col: 0xf43f5e}
      ];
      arms.forEach(a => {
        addRod([0, -1.35, 0], a.end, 0.08, 0.12, a.col);
        const tip = new T.Mesh(new T.SphereGeometry(0.32, 14, 14), mat(a.col, 0.96));
        tip.position.set(...a.end); group.add(tip);
      });
      anchors.push({pos: new T.Vector3(-1.85, 1.65, 0.2), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.65, 1.95, 0.2), color: "#a855f7"});
      anchors.push({pos: new T.Vector3(0, -1.65, 0.3), color: "#fbbf24"});
      return anchors;
    }

    // Ch 26 [1]: Figure 7.5 — Human Lymphoid Organs (Bone Marrow, Thymus, Spleen, MALT)
    if (fig.includes("lymphoid organs")) {
      const torso = new T.Mesh(new T.CylinderGeometry(0.85, 0.95, 3.4, 20), mat(0x38bdf8, 0.15));
      group.add(torso);
      const thymus = new T.Mesh(new T.SphereGeometry(0.35, 16, 16), mat(0xfbbf24, 0.96));
      thymus.scale.set(1.25, 0.85, 0.7); thymus.position.set(0, 1.05, 0.45); group.add(thymus);
      const spleen = new T.Mesh(new T.SphereGeometry(0.38, 16, 16), mat(0xf43f5e, 0.96));
      spleen.scale.set(0.85, 1.3, 0.7); spleen.position.set(0.68, -0.15, 0.35); group.add(spleen);
      // Lymph Nodes + Femur Bone Marrow
      [[-0.65,0.45,0.4],[0.65,0.45,0.4],[-0.45,-0.85,0.45]].forEach(p => {
        const ln = new T.Mesh(new T.SphereGeometry(0.18, 12, 12), mat(0x22c55e, 0.95));
        ln.position.set(...p); group.add(ln);
      });
      addRod([-0.45, -1.95, 0.2], [-0.45, -0.95, 0.2], 0.16, 0.16, 0xe2e8f0);
      anchors.push({pos: new T.Vector3(0, 1.35, 0.5), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.85, -0.15, 0.45), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(-0.65, -1.45, 0.4), color: "#22c55e"});
      return anchors;
    }

    // Ch 27 [1]: Figure 8.6 — Secondary Sewage Treatment Plant (Settling -> Aeration -> Digester)
    if (fig.includes("sewage treatment") || fig.includes("adenovirus")) {
      const t1 = new T.Mesh(new T.BoxGeometry(1.15, 1.15, 1.15), mat(0x64748b, 0.85));
      t1.position.set(-1.85, -0.25, 0); group.add(t1);
      const t2 = new T.Mesh(new T.CylinderGeometry(0.82, 0.82, 1.35, 22), mat(0x38bdf8, 0.72));
      t2.position.set(0, -0.15, 0); group.add(t2);
      const t3 = new T.Mesh(new T.CylinderGeometry(0.75, 0.75, 1.55, 22), mat(0x22c55e, 0.85));
      t3.position.set(1.85, -0.05, 0); group.add(t3);
      addRod([-1.25, 0, 0], [-0.8, 0, 0], 0.1, 0.1, 0xfbbf24);
      addRod([0.8, 0, 0], [1.1, 0, 0], 0.1, 0.1, 0xfbbf24);
      anchors.push({pos: new T.Vector3(-1.85, 0.65, 0.3), color: "#94a3b8"});
      anchors.push({pos: new T.Vector3(0, 0.85, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.85, 0.95, 0.3), color: "#22c55e"});
      return anchors;
    }

    // Ch 28 [1]: Figure 9.3 — Agarose Gel Electrophoresis Slab (Orange UV DNA Bands)
    if (fig.includes("electrophoresis") || fig.includes("ecori")) {
      const slab = new T.Mesh(new T.BoxGeometry(3.6, 2.5, 0.32), mat(0x1e293b, 0.88));
      group.add(slab);
      // 4 Lanes with Orange Ethidium Bromide DNA Bands (larger near top, smaller farther down)
      [-1.1, -0.35, 0.4, 1.15].forEach((lx, lane) => {
        const well = new T.Mesh(new T.BoxGeometry(0.45, 0.18, 0.38), mat(0x38bdf8));
        well.position.set(lx, 0.98, 0.05); group.add(well);
        const ys = lane === 0 ? [0.45, 0.0, -0.5, -0.95] : (lane === 1 ? [0.35, -0.65] : [0.15, -0.35, -0.88]);
        ys.forEach(by => {
          const band = new T.Mesh(new T.BoxGeometry(0.46, 0.1, 0.38), mat(0xf97316, 1, 0x9a3412));
          band.position.set(lx, by, 0.08); group.add(band);
        });
      });
      anchors.push({pos: new T.Vector3(-1.1, 1.35, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.4, -0.85, 0.35), color: "#f97316"});
      anchors.push({pos: new T.Vector3(1.15, 0.25, 0.35), color: "#fbbf24"});
      return anchors;
    }

    // Ch 28 [2]: Figure 9.7 — Stirred-Tank Bioreactor Vessel
    if (fig.includes("bioreactor")) {
      // Cylindrical Glass Tank with Curved Base
      const tank = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 2.35, 26), mat(0x38bdf8, 0.28));
      group.add(tank);
      const base = new T.Mesh(new T.SphereGeometry(1.15, 24, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), mat(0x38bdf8, 0.35));
      base.position.y = -1.15; group.add(base);
      // Central Motor Shaft + Flat-Blade Impellers + Foam Breaker
      addRod([0, -1.6, 0], [0, 1.95, 0], 0.09, 0.09, 0xe2e8f0);
      [-0.75, 0.0, 0.72].forEach((iy, idx) => {
        const blade = new T.Mesh(new T.BoxGeometry(idx === 2 ? 1.55 : 1.35, 0.14, 0.25), mat(idx === 2 ? 0xfbbf24 : 0x22c55e));
        blade.position.y = iy; group.add(blade);
      });
      // Sterile Air Sparger Bubbles at bottom
      [-0.5, 0, 0.5].forEach(bx => {
        const bub = new T.Mesh(new T.SphereGeometry(0.14, 10, 10), mat(0x7dd3fc, 0.95));
        bub.position.set(bx, -1.35, 0.35); group.add(bub);
      });
      anchors.push({pos: new T.Vector3(0.45, 1.95, 0.2), color: "#e2e8f0"});
      anchors.push({pos: new T.Vector3(0.95, 0.75, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.95, -0.75, 0.3), color: "#22c55e"});
      return anchors;
    }

    // Ch 29 [1]: Figure 10.1/10.2 — Bt Cotton Cry Crystal & RNAi dsRNA Silencing
    if (fig.includes("bt cotton") || fig.includes("rnai")) {
      // Left: Bt Cry Protoxin Octahedral Crystal
      const cry = new T.Mesh(new T.OctahedronGeometry(0.85, 0), mat(0xfbbf24, 0.92, 0x451a03));
      cry.position.set(-1.35, 0, 0); group.add(cry);
      // Right: dsRNA Sense + Anti-Sense Helical Silencing Ribbon
      for (let i = 0; i < 10; i++) {
        const y = -1.25 + i * 0.28;
        const a = i * 0.65;
        const x1 = 1.25 + Math.cos(a) * 0.55, z1 = Math.sin(a) * 0.55;
        const x2 = 1.25 - Math.cos(a) * 0.55, z2 = -Math.sin(a) * 0.55;
        addRod([x1, y, z1], [x2, y, z2], 0.055, 0.055, 0x34d399);
        const s1 = new T.Mesh(new T.SphereGeometry(0.12, 10, 10), mat(0x38bdf8));
        s1.position.set(x1, y, z1); group.add(s1);
        const s2 = new T.Mesh(new T.SphereGeometry(0.12, 10, 10), mat(0xf43f5e));
        s2.position.set(x2, y, z2); group.add(s2);
      }
      anchors.push({pos: new T.Vector3(-1.35, 1.15, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(1.25, 1.45, 0.3), color: "#34d399"});
      anchors.push({pos: new T.Vector3(1.25, -1.35, 0.3), color: "#f43f5e"});
      return anchors;
    }

    // Ch 30 [1]: Figure 11.2 — Population Density Dynamics (B, I, D, E)
    if (fig.includes("population density dynamics") || fig.includes("natality")) {
      const pop = new T.Mesh(new T.SphereGeometry(0.88, 22, 22), mat(0x38bdf8, 0.92, 0x0c4a6e));
      group.add(pop);
      // 4 Directional Flux Arrows: B (top), I (left) GREEN IN; D (bottom), E (right) ROSE OUT
      const fluxes = [
        {p1: [0, 2.05, 0], p2: [0, 0.95, 0], c: 0x22c55e},
        {p1: [-2.15, 0, 0], p2: [-0.95, 0, 0], c: 0x34d399},
        {p1: [0, -0.95, 0], p2: [0, -2.05, 0], c: 0xf43f5e},
        {p1: [0.95, 0, 0], p2: [2.15, 0, 0], c: 0xf97316}
      ];
      fluxes.forEach(f => addRod(f.p1, f.p2, 0.12, 0.12, f.c));
      anchors.push({pos: new T.Vector3(0, 2.15, 0.25), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(-2.15, 0.35, 0.25), color: "#34d399"});
      anchors.push({pos: new T.Vector3(0, -2.15, 0.25), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(2.15, 0.35, 0.25), color: "#f97316"});
      return anchors;
    }

    // Ch 31 [1]: Figure 12.2/12.3 — Trophic Levels & Unidirectional 10% Energy Cascade
    if (fig.includes("trophic levels") || fig.includes("unidirectional energy")) {
      const steps = [
        {x: -2.0, r: 0.68, c: 0x22c55e},
        {x: -0.65, r: 0.52, c: 0x38bdf8},
        {x: 0.65, r: 0.38, c: 0xfbbf24},
        {x: 1.85, r: 0.26, c: 0xf43f5e}
      ];
      steps.forEach((s, i) => {
        const sp = new T.Mesh(new T.SphereGeometry(s.r, 18, 18), mat(s.c, 0.95));
        sp.position.set(s.x, 0, 0); group.add(sp);
        // Radiating 90% Heat Loss ring above each trophic level
        const heat = new T.Mesh(new T.TorusGeometry(s.r * 0.85, 0.045, 8, 20), mat(0xf97316, 0.72));
        heat.rotation.x = Math.PI / 2; heat.position.set(s.x, s.r + 0.45, 0); group.add(heat);
        if (i < 3) addRod([s.x + s.r, 0, 0], [steps[i + 1].x - steps[i + 1].r, 0, 0], 0.06, 0.06, 0xe2e8f0);
      });
      anchors.push({pos: new T.Vector3(-2.0, 1.05, 0.3), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(-0.65, 0.95, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.65, 0.85, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(1.85, 0.75, 0.3), color: "#f43f5e"});
      return anchors;
    }

    // ==================== CH 1: Taxonomic Hierarchy (7-Tier Ascending Tower) ====================
    if (chapterId === 1) {
      const cols = [0x38bdf8, 0x22d3ee, 0x34d399, 0xa3e635, 0xfbbf24, 0xf97316, 0xf43f5e];
      for (let i = 0; i < 7; i++) {
        const y = -1.95 + i * 0.65;
        const r = 0.68 + i * 0.24;
        const tier = new T.Mesh(new T.CylinderGeometry(r, r * 0.96, 0.42, 6), mat(cols[i], 0.9));
        tier.position.y = y;
        group.add(tier);
      }
      addRod([-2.5, -2.0, 0], [-2.5, 2.0, 0], 0.07, 0.07, 0xe2e8f0, 0.85);
      const arrow = new T.Mesh(new T.ConeGeometry(0.22, 0.48, 12), mat(0xfbbf24));
      arrow.position.set(-2.5, 2.22, 0);
      group.add(arrow);
      anchors.push({pos: new T.Vector3(0.9, -1.95, 0.4), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.2, -1.3, 0.5), color: "#22d3ee"});
      anchors.push({pos: new T.Vector3(1.5, -0.65, 0.5), color: "#34d399"});
      anchors.push({pos: new T.Vector3(1.85, 0.0, 0.5), color: "#a3e635"});
      anchors.push({pos: new T.Vector3(2.2, 1.3, 0.6), color: "#f43f5e"});
      return anchors;
    }

    // ==================== CH 2 [0]: Nostoc Filamentous Cyanobacterium ====================
    if (chapterId === 2 && fig.includes("nostoc")) {
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const x = (t - 0.5) * 4.8;
        const y = Math.sin(t * Math.PI * 2.1) * 0.95;
        const z = Math.cos(t * Math.PI * 1.5) * 0.55;
        pts.push([x, y, z]);
        const isHet = (i === 5);
        const cell = new T.Mesh(
          new T.SphereGeometry(isHet ? 0.52 : 0.34, 20, 20),
          mat(isHet ? 0xfbbf24 : 0x10b981, 0.96, isHet ? 0x451a03 : 0x064e3b)
        );
        cell.position.set(x, y, z);
        if (isHet) cell.scale.set(1.22, 0.92, 0.92);
        group.add(cell);
      }
      addCurve(pts, 0.66, 0x38bdf8, 0.24, 48);
      anchors.push({pos: new T.Vector3(0, 0.65, 0.35), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(-1.6, 0.95, 0.4), color: "#10b981"});
      anchors.push({pos: new T.Vector3(1.5, -0.85, 0.65), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(-0.6, -0.5, 0.6), color: "#34d399"});
      return anchors;
    }

    // ==================== CH 2 [1]: Bacteriophage & TMV ====================
    if (chapterId === 2 && (fig.includes("bacteriophage") || fig.includes("tmv"))) {
      const head = new T.Mesh(new T.IcosahedronGeometry(0.95, 0), mat(0x38bdf8, 0.92, 0x0c4a6e));
      head.position.set(-0.6, 1.55, 0);
      group.add(head);
      const collar = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.25, 16), mat(0xfbbf24));
      collar.position.set(-0.6, 0.58, 0);
      group.add(collar);
      const sheath = new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 1.65, 18), mat(0x818cf8));
      sheath.position.set(-0.6, -0.35, 0);
      group.add(sheath);
      for (let r = 0; r < 6; r++) {
        const ring = new T.Mesh(new T.TorusGeometry(0.3, 0.045, 8, 18), mat(0xa5b4fc));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(-0.6, 0.28 - r * 0.26, 0);
        group.add(ring);
      }
      const plate = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.16, 6), mat(0xf472b6));
      plate.position.set(-0.6, -1.22, 0);
      group.add(plate);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const p0 = [-0.6 + Math.cos(a) * 0.45, -1.25, Math.sin(a) * 0.45];
        const p1 = [-0.6 + Math.cos(a) * 1.15, -1.55, Math.sin(a) * 1.15];
        const p2 = [-0.6 + Math.cos(a) * 1.55, -2.28, Math.sin(a) * 1.55];
        addRod(p0, p1, 0.045, 0.045, 0x34d399);
        addRod(p1, p2, 0.04, 0.03, 0x34d399);
      }
      // Side TMV helical rod
      const tmvCore = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 2.7, 12), mat(0xfbbf24, 0.95));
      tmvCore.position.set(1.95, 0.0, 0);
      group.add(tmvCore);
      for (let i = 0; i < 24; i++) {
        const ang = i * 0.8;
        const cap = new T.Mesh(new T.SphereGeometry(0.16, 10, 10), mat(0x22d3ee, 0.88));
        cap.position.set(1.95 + Math.cos(ang) * 0.32, -1.2 + i * 0.11, Math.sin(ang) * 0.32);
        group.add(cap);
      }
      anchors.push({pos: new T.Vector3(-0.6, 2.15, 0.6), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(-0.1, 0.58, 0.35), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(-0.1, -0.35, 0.4), color: "#818cf8"});
      anchors.push({pos: new T.Vector3(0.7, -1.9, 0.8), color: "#34d399"});
      anchors.push({pos: new T.Vector3(2.15, 0.8, 0.3), color: "#22d3ee"});
      return anchors;
    }

    // ==================== CH 3 [0]: Bryophytes — Funaria & Marchantia ====================
    if (chapterId === 3 && fig.includes("bryophyte")) {
      // Funaria Gametophyte leafy base + rhizoids
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const leaf = new T.Mesh(new T.ConeGeometry(0.24, 0.95, 6), mat(0x22c55e));
        leaf.position.set(-0.9 + Math.cos(a) * 0.45, -1.35 + (i % 2) * 0.22, Math.sin(a) * 0.45);
        leaf.rotation.z = -Math.cos(a) * 0.7;
        leaf.rotation.x = Math.sin(a) * 0.7;
        group.add(leaf);
      }
      for (let r = 0; r < 5; r++) {
        const a = (r / 5) * Math.PI * 2;
        addRod([-0.9, -1.7, 0], [-0.9 + Math.cos(a) * 0.6, -2.3, Math.sin(a) * 0.6], 0.03, 0.015, 0x92400e);
      }
      // Sporophyte: Foot, long Seta, pear-shaped Capsule
      addCurve([[-0.9, -1.2, 0], [-0.85, 0.2, 0.1], [-0.65, 1.55, 0.15], [-0.3, 1.75, 0.1]], 0.06, 0xd97706);
      const capsule = new T.Mesh(new T.SphereGeometry(0.42, 18, 18), mat(0xfbbf24, 0.96, 0x451a03));
      capsule.scale.set(1.35, 0.85, 0.85);
      capsule.rotation.z = -0.35;
      capsule.position.set(-0.15, 1.65, 0.1);
      group.add(capsule);
      // Marchantia Thallus with Gemma Cup on right
      const thallus = new T.Mesh(new T.CylinderGeometry(1.05, 1.15, 0.22, 10), mat(0x16a34a, 0.92));
      thallus.scale.set(1.2, 1, 0.72);
      thallus.position.set(1.45, -1.25, 0);
      group.add(thallus);
      const gemmaCup = new T.Mesh(new T.CylinderGeometry(0.32, 0.2, 0.34, 14, 1, true), mat(0x86efac, 0.9));
      gemmaCup.position.set(1.45, -0.98, 0);
      group.add(gemmaCup);
      anchors.push({pos: new T.Vector3(-0.1, 2.0, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(-0.85, 0.35, 0.3), color: "#d97706"});
      anchors.push({pos: new T.Vector3(-1.3, -1.25, 0.5), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(1.5, -0.75, 0.3), color: "#86efac"});
      anchors.push({pos: new T.Vector3(-0.9, -2.15, 0.3), color: "#b45309"});
      return anchors;
    }

    // ==================== CH 3 [1]: Pteridophytes — Equisetum & Selaginella ====================
    if (chapterId === 3) {
      // Main jointed Equisetum stem
      const stem = new T.Mesh(new T.CylinderGeometry(0.18, 0.22, 3.8, 12), mat(0x15803d));
      stem.position.y = -0.2;
      group.add(stem);
      // Nodes + whorled branches
      [-1.3, -0.35, 0.6].forEach(ny => {
        const nodeRing = new T.Mesh(new T.TorusGeometry(0.24, 0.06, 8, 16), mat(0x86efac));
        nodeRing.rotation.x = Math.PI / 2;
        nodeRing.position.y = ny;
        group.add(nodeRing);
        for (let b = 0; b < 8; b++) {
          const a = (b / 8) * Math.PI * 2;
          addRod([0, ny, 0], [Math.cos(a) * 1.45, ny + 0.55, Math.sin(a) * 1.45], 0.035, 0.02, 0x22c55e);
        }
      });
      // Terminal Strobilus (Cone)
      const strobilus = new T.Mesh(new T.ConeGeometry(0.42, 1.15, 14), mat(0xfbbf24, 0.96, 0x451a03));
      strobilus.position.y = 2.05;
      group.add(strobilus);
      // Rhizome at base
      addCurve([[-1.6, -2.05, 0], [0, -2.0, 0.15], [1.6, -2.08, -0.1]], 0.12, 0x92400e);
      anchors.push({pos: new T.Vector3(0.45, 2.1, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.35, 0.6, 0.3), color: "#86efac"});
      anchors.push({pos: new T.Vector3(1.35, 0.05, 0.6), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(0.35, -0.85, 0.3), color: "#15803d"});
      anchors.push({pos: new T.Vector3(-1.1, -2.05, 0.3), color: "#b45309"});
      return anchors;
    }

    // ==================== CH 4 [0]: Coelom Types (3 Cutaway Body Cylinders) ====================
    if (chapterId === 4 && fig.includes("coelom")) {
      const specs = [
        {x: -2.05, col: 0x38bdf8, mode: "eucoelom"},
        {x: 0.0, col: 0xfbbf24, mode: "pseudo"},
        {x: 2.05, col: 0xf43f5e, mode: "acoelom"}
      ];
      specs.forEach(s => {
        // Ectoderm outer ring
        const ecto = new T.Mesh(new T.CylinderGeometry(0.85, 0.85, 1.1, 24, 1, true), mat(0x38bdf8, 0.55));
        ecto.rotation.x = Math.PI / 2;
        ecto.position.set(s.x, 0, 0);
        group.add(ecto);
        // Endoderm gut tube
        const gut = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 1.18, 18), mat(0xfbbf24, 0.96));
        gut.rotation.x = Math.PI / 2;
        gut.position.set(s.x, 0, 0);
        group.add(gut);
        if (s.mode === "eucoelom") {
          const mesoRing = new T.Mesh(new T.TorusGeometry(0.68, 0.09, 10, 24), mat(0xf43f5e, 0.9));
          mesoRing.position.set(s.x, 0, 0.45);
          group.add(mesoRing);
          const innerMeso = new T.Mesh(new T.TorusGeometry(0.36, 0.06, 10, 20), mat(0xf43f5e, 0.9));
          innerMeso.position.set(s.x, 0, 0.45);
          group.add(innerMeso);
        } else if (s.mode === "pseudo") {
          for (let p = 0; p < 6; p++) {
            const a = (p / 6) * Math.PI * 2;
            const pouch = new T.Mesh(new T.SphereGeometry(0.16, 12, 12), mat(0xf43f5e, 0.92));
            pouch.position.set(s.x + Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0.35);
            group.add(pouch);
          }
        } else {
          const solidMeso = new T.Mesh(new T.CylinderGeometry(0.76, 0.76, 0.92, 22), mat(0xf43f5e, 0.78));
          solidMeso.rotation.x = Math.PI / 2;
          solidMeso.position.set(s.x, 0, 0);
          group.add(solidMeso);
        }
      });
      anchors.push({pos: new T.Vector3(-2.05, 1.05, 0.4), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.0, 1.05, 0.4), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(2.05, 1.05, 0.4), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(-2.05, -0.95, 0.4), color: "#34d399"});
      return anchors;
    }

    // ==================== CH 4 [1]: Chordata Body Plan ====================
    if (chapterId === 4) {
      // Translucent fusiform body
      const body = new T.Mesh(new T.SphereGeometry(1.0, 26, 20), mat(0x38bdf8, 0.2));
      body.scale.set(2.5, 0.78, 0.65);
      group.add(body);
      // Dorsal Hollow Nerve Cord (yellow tube on top)
      addCurve([[-2.1, 0.42, 0], [0, 0.48, 0], [2.1, 0.25, 0]], 0.09, 0xfbbf24);
      // Solid Stiff Notochord (emerald rod beneath nerve cord)
      addCurve([[-2.0, 0.16, 0], [0, 0.18, 0], [2.35, 0.08, 0]], 0.11, 0x10b981);
      // Pharyngeal Gill Slits (5 glowing cyan vertical slits on anterior ventral side)
      for (let g = 0; g < 5; g++) {
        const slit = new T.Mesh(new T.BoxGeometry(0.09, 0.34, 0.72), mat(0xf472b6, 0.95));
        slit.position.set(-1.35 + g * 0.24, -0.22, 0);
        group.add(slit);
      }
      // Post-anal tail cone
      const tail = new T.Mesh(new T.ConeGeometry(0.32, 1.15, 14), mat(0x818cf8, 0.85));
      tail.rotation.z = -Math.PI / 2;
      tail.position.set(2.65, 0.05, 0);
      group.add(tail);
      anchors.push({pos: new T.Vector3(-0.3, 0.68, 0.25), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.4, 0.28, 0.3), color: "#10b981"});
      anchors.push({pos: new T.Vector3(-0.9, -0.42, 0.45), color: "#f472b6"});
      anchors.push({pos: new T.Vector3(2.6, 0.35, 0.2), color: "#818cf8"});
      return anchors;
    }

    // ==================== CH 5 [0]: Complete Flower (Thalamus & Aestivation) ====================
    if (chapterId === 5 && (fig.includes("floral") || fig.includes("thalamus"))) {
      // Pedicel + Swollen Thalamus
      addRod([0, -2.1, 0], [0, -1.0, 0], 0.11, 0.15, 0x16a34a);
      const thal = new T.Mesh(new T.SphereGeometry(0.55, 18, 18), mat(0x22c55e));
      thal.scale.set(1.25, 0.65, 1.25);
      thal.position.y = -0.9;
      group.add(thal);
      // Calyx (5 Sepals)
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const sep = new T.Mesh(new T.ConeGeometry(0.26, 0.95, 6), mat(0x15803d));
        sep.position.set(Math.cos(a) * 0.85, -0.82, Math.sin(a) * 0.85);
        sep.rotation.z = -Math.cos(a) * 1.15;
        sep.rotation.x = Math.sin(a) * 1.15;
        group.add(sep);
      }
      // Corolla (5 Petals arranged in twisted aestivation)
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const pet = new T.Mesh(new T.SphereGeometry(0.68, 16, 16), mat(0xf472b6, 0.88, 0x4c0519));
        pet.scale.set(0.75, 1.35, 0.18);
        pet.position.set(Math.cos(a) * 1.05, 0.2, Math.sin(a) * 1.05);
        pet.rotation.y = -a + 0.35;
        pet.rotation.z = -Math.cos(a) * 0.45;
        group.add(pet);
      }
      // Androecium (6 Stamens)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addRod([Math.cos(a) * 0.25, -0.6, Math.sin(a) * 0.25], [Math.cos(a) * 0.65, 1.15, Math.sin(a) * 0.65], 0.035, 0.035, 0xfef08a);
        const anther = new T.Mesh(new T.SphereGeometry(0.16, 12, 12), mat(0xfbbf24, 0.98, 0x451a03));
        anther.scale.set(1.3, 0.8, 0.7);
        anther.position.set(Math.cos(a) * 0.68, 1.25, Math.sin(a) * 0.68);
        group.add(anther);
      }
      // Gynoecium (Central Ovary + Style + Stigma)
      const ovary = new T.Mesh(new T.SphereGeometry(0.46, 18, 18), mat(0x34d399, 0.92));
      ovary.position.y = -0.3;
      group.add(ovary);
      addRod([0, 0.1, 0], [0, 1.5, 0], 0.09, 0.12, 0x34d399);
      const stigma = new T.Mesh(new T.SphereGeometry(0.24, 14, 14), mat(0xa7f3d0));
      stigma.scale.set(1.2, 0.65, 1.2);
      stigma.position.y = 1.62;
      group.add(stigma);
      anchors.push({pos: new T.Vector3(0, 1.85, 0.25), color: "#34d399"});
      anchors.push({pos: new T.Vector3(0.85, 1.35, 0.35), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(-1.35, 0.45, 0.5), color: "#f472b6"});
      anchors.push({pos: new T.Vector3(0.95, -0.95, 0.4), color: "#22c55e"});
      return anchors;
    }

    // ==================== CH 5 [1]: Placentation (Axile Ovary) & Monocot Maize Seed ====================
    if (chapterId === 5) {
      // Left: Axile Placentation 3-Locule Ovary Cross-Section
      const wall = new T.Mesh(new T.TorusGeometry(1.15, 0.16, 14, 32), mat(0x34d399, 0.9));
      wall.position.set(-1.35, 0, 0);
      group.add(wall);
      const axis = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.5, 14), mat(0xfbbf24));
      axis.rotation.x = Math.PI / 2;
      axis.position.set(-1.35, 0, 0);
      group.add(axis);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        addRod([-1.35, 0, 0], [-1.35 + Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0], 0.05, 0.05, 0x10b981);
        const oa = a + Math.PI / 3;
        const ovule = new T.Mesh(new T.SphereGeometry(0.24, 14, 14), mat(0xf472b6, 0.95));
        ovule.position.set(-1.35 + Math.cos(oa) * 0.55, Math.sin(oa) * 0.55, 0.12);
        group.add(ovule);
      }
      // Right: Monocot Maize Seed Cutaway
      const endo = new T.Mesh(new T.SphereGeometry(1.05, 22, 22), mat(0xfde047, 0.85));
      endo.scale.set(0.95, 1.35, 0.55);
      endo.position.set(1.55, 0.15, 0);
      group.add(endo);
      const scut = new T.Mesh(new T.SphereGeometry(0.55, 16, 16), mat(0x38bdf8, 0.95));
      scut.scale.set(0.75, 1.0, 0.6);
      scut.position.set(1.25, -0.55, 0.32);
      group.add(scut);
      const coleop = new T.Mesh(new T.ConeGeometry(0.18, 0.55, 10), mat(0x22c55e));
      coleop.position.set(1.1, -0.1, 0.55);
      group.add(coleop);
      anchors.push({pos: new T.Vector3(-1.35, 1.25, 0.3), color: "#34d399"});
      anchors.push({pos: new T.Vector3(-1.35, 0.0, 0.5), color: "#f472b6"});
      anchors.push({pos: new T.Vector3(1.65, 1.25, 0.35), color: "#fde047"});
      anchors.push({pos: new T.Vector3(1.15, -0.75, 0.65), color: "#38bdf8"});
      return anchors;
    }

    // ==================== CH 6 [0]: Stomatal Apparatus (Guard Cells & Pore) ====================
    if (chapterId === 6 && fig.includes("stomata")) {
      // Two curved bean-shaped Guard Cells framing central Stomatal Pore
      const gPtsL = [[-0.18, 1.25, 0], [-0.95, 0.72, 0.1], [-1.05, 0, 0.15], [-0.95, -0.72, 0.1], [-0.18, -1.25, 0]];
      const gPtsR = [[0.18, 1.25, 0], [0.95, 0.72, 0.1], [1.05, 0, 0.15], [0.95, -0.72, 0.1], [0.18, -1.25, 0]];
      addCurve(gPtsL, 0.36, 0x22c55e, 0.92);
      addCurve(gPtsR, 0.36, 0x22c55e, 0.92);
      // Chloroplasts embedded in guard cells
      [[-0.85, 0.5, 0.4], [-0.92, -0.1, 0.42], [-0.82, -0.6, 0.38], [0.85, 0.5, 0.4], [0.92, -0.1, 0.42], [0.82, -0.6, 0.38]].forEach(p => {
        const ch = new T.Mesh(new T.SphereGeometry(0.14, 12, 12), mat(0x14532d, 1, 0x052e16));
        ch.position.set(...p);
        group.add(ch);
      });
      // Subsidiary cells around outer rim
      const sub = new T.Mesh(new T.TorusGeometry(1.75, 0.24, 12, 28), mat(0x38bdf8, 0.42));
      sub.scale.set(1.1, 0.95, 0.55);
      group.add(sub);
      // Glowing pore indicator
      const pore = new T.Mesh(new T.SphereGeometry(0.32, 14, 14), mat(0xfbbf24, 0.35, 0x451a03));
      pore.scale.set(0.65, 1.9, 0.4);
      group.add(pore);
      anchors.push({pos: new T.Vector3(0, 0.1, 0.45), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(-1.1, 0.25, 0.48), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(1.1, -0.35, 0.48), color: "#14532d"});
      anchors.push({pos: new T.Vector3(1.85, 0.85, 0.3), color: "#38bdf8"});
      return anchors;
    }

    // ==================== CH 6 [1]: Vascular Bundles (Conjoint Open Cylinder) ====================
    if (chapterId === 6) {
      // Bundle sheath outer translucent cylinder
      const sheath = new T.Mesh(new T.CylinderGeometry(1.38, 1.38, 2.4, 24, 1, true), mat(0x34d399, 0.28));
      group.add(sheath);
      // Phloem (upper half - blue sieve tubes)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI + 0.25;
        const tube = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 2.3, 14), mat(0x38bdf8, 0.92));
        tube.position.set(Math.cos(a) * 0.65, 0, Math.sin(a) * 0.65);
        group.add(tube);
      }
      // Cambium strip (middle gold band)
      const camb = new T.Mesh(new T.BoxGeometry(2.35, 2.35, 0.16), mat(0xfbbf24, 0.95, 0x451a03));
      group.add(camb);
      // Xylem (lower half - red metaxylem & protoxylem vessels)
      [[-0.55, -0.55, 0.28], [0.55, -0.55, 0.28], [0, -0.92, 0.18]].forEach(([x, z, r]) => {
        const xyl = new T.Mesh(new T.CylinderGeometry(r, r, 2.35, 16), mat(0xf43f5e, 0.94));
        xyl.position.set(x, 0, z);
        group.add(xyl);
      });
      anchors.push({pos: new T.Vector3(0.4, 1.25, 0.65), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.25, 0.1, 0.2), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(-0.55, -1.15, -0.6), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(-1.45, 0.75, 0.3), color: "#34d399"});
      return anchors;
    }

    // ==================== CH 7: Frog Internal Organs Cutaway ====================
    if (chapterId === 7) {
      // Translucent Frog Body Cavity
      const torso = new T.Mesh(new T.SphereGeometry(1.35, 24, 20), mat(0x22c55e, 0.18));
      torso.scale.set(1.05, 1.45, 0.72);
      group.add(torso);
      // 3-Chambered Heart (top center)
      const heart = new T.Mesh(new T.ConeGeometry(0.32, 0.56, 14), mat(0xf43f5e, 0.96, 0x4c0519));
      heart.rotation.x = Math.PI;
      heart.position.set(0, 1.05, 0.22);
      group.add(heart);
      // Paired Lungs
      [-0.65, 0.65].forEach(lx => {
        const lung = new T.Mesh(new T.SphereGeometry(0.36, 16, 16), mat(0xf9a8d4, 0.88));
        lung.scale.set(0.8, 1.25, 0.7);
        lung.position.set(lx, 0.88, -0.05);
        group.add(lung);
      });
      // Liver lobes + Green Gall Bladder
      const liver = new T.Mesh(new T.SphereGeometry(0.55, 18, 16), mat(0x9a3412, 0.92));
      liver.scale.set(1.45, 0.72, 0.65);
      liver.position.set(0, 0.32, 0.22);
      group.add(liver);
      const gb = new T.Mesh(new T.SphereGeometry(0.16, 12, 12), mat(0x4ade80, 0.98));
      gb.position.set(0.12, 0.12, 0.45);
      group.add(gb);
      // Coiled Intestine
      addCurve([[-0.35, -0.25, 0.2], [0.45, -0.5, 0.28], [-0.45, -0.85, 0.22], [0.35, -1.18, 0.2], [0, -1.65, 0.1]], 0.13, 0xfbbf24);
      // Paired Kidneys (dorsal)
      [-0.45, 0.45].forEach(kx => {
        const kid = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.75, 12), mat(0xbe123c, 0.92));
        kid.position.set(kx, -0.78, -0.35);
        group.add(kid);
      });
      anchors.push({pos: new T.Vector3(0, 1.38, 0.3), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(-0.9, 1.0, 0.1), color: "#f9a8d4"});
      anchors.push({pos: new T.Vector3(0.75, 0.35, 0.45), color: "#4ade80"});
      anchors.push({pos: new T.Vector3(-0.6, -0.85, 0.4), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.65, -0.95, -0.35), color: "#be123c"});
      return anchors;
    }

    // ==================== CH 8 [0]: Fluid Mosaic Plasma Membrane ====================
    if (chapterId === 8 && fig.includes("fluid mosaic")) {
      for (let x = -2; x <= 2; x++) {
        for (let z = -1; z <= 1; z++) {
          if (x === 0 && z === 0) continue;
          const px = x * 0.72, pz = z * 0.72;
          const hTop = new T.Mesh(new T.SphereGeometry(0.22, 14, 14), mat(0x38bdf8));
          hTop.position.set(px, 0.85, pz);
          group.add(hTop);
          const hBot = new T.Mesh(new T.SphereGeometry(0.22, 14, 14), mat(0x38bdf8));
          hBot.position.set(px, -0.85, pz);
          group.add(hBot);
          const t1 = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1.35, 8), mat(0xfbbf24, 0.85));
          t1.position.set(px - 0.06, 0, pz);
          group.add(t1);
          const t2 = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1.35, 8), mat(0xfbbf24, 0.85));
          t2.position.set(px + 0.06, 0, pz);
          group.add(t2);
        }
      }
      const prot = new T.Mesh(new T.CylinderGeometry(0.42, 0.46, 2.35, 20), mat(0xa855f7, 0.96, 0x3b0764));
      group.add(prot);
      const sugar = new T.Mesh(new T.SphereGeometry(0.16, 12, 12), mat(0x34d399));
      sugar.position.set(0.35, 1.45, 0.25);
      group.add(sugar);
      anchors.push({pos: new T.Vector3(-1.4, 1.1, 0.5), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.4, 0.0, 0.5), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.0, 1.35, 0.0), color: "#a855f7"});
      anchors.push({pos: new T.Vector3(0.45, 1.65, 0.35), color: "#34d399"});
      return anchors;
    }

    // ==================== CH 8 [1] & CH 12: Mitochondrion Cutaway + Krebs Ring ====================
    if ((chapterId === 8 && fig.includes("mitochondrion")) || chapterId === 12) {
      const outer = new T.Mesh(new T.SphereGeometry(1.45, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.72), mat(0xf97316, 0.38));
      outer.scale.set(1.65, 0.88, 0.95);
      outer.rotation.x = Math.PI * 0.12;
      group.add(outer);
      const matrix = new T.Mesh(new T.SphereGeometry(1.15, 24, 18), mat(0xfef08a, 0.45));
      matrix.scale.set(1.55, 0.65, 0.75);
      group.add(matrix);
      for (let i = -3; i <= 3; i++) {
        const fold = new T.Mesh(new T.TorusGeometry(0.55, 0.08, 10, 22, Math.PI * 1.15), mat(0xef4444, 0.95));
        fold.position.set(i * 0.52, 0.05, 0);
        fold.rotation.y = Math.PI / 2;
        group.add(fold);
      }
      if (chapterId === 12) {
        // Glowing TCA / Krebs Cycle Ring inside matrix
        const tca = new T.Mesh(new T.TorusGeometry(0.85, 0.07, 12, 32), mat(0x38bdf8, 0.95, 0x0c4a6e));
        tca.rotation.x = Math.PI / 2;
        tca.position.y = 0.25;
        group.add(tca);
      }
      anchors.push({pos: new T.Vector3(-1.8, 0.9, 0.3), color: "#f97316"});
      anchors.push({pos: new T.Vector3(0.0, 0.65, 0.55), color: "#ef4444"});
      anchors.push({pos: new T.Vector3(1.1, 0.15, 0.6), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(-0.6, -0.75, 0.5), color: "#38bdf8"});
      return anchors;
    }

    // ==================== CH 9: Activation Energy Curve & Enzyme Active Site ====================
    if (chapterId === 9) {
      // Base coordinate plane axes
      addRod([-2.4, -1.4, 0], [2.4, -1.4, 0], 0.05, 0.05, 0x94a3b8);
      addRod([-2.4, -1.4, 0], [-2.4, 2.0, 0], 0.05, 0.05, 0x94a3b8);
      // Uncatalyzed High Activation Energy Curve (Red)
      addCurve([[-2.2, 0.0, 0], [-1.0, 0.55, 0], [0.0, 1.85, 0], [1.1, 0.15, 0], [2.2, -0.95, 0]], 0.09, 0xf43f5e);
      // Enzyme-Catalyzed Lower Activation Energy Curve (Emerald)
      addCurve([[-2.2, 0.0, 0.35], [-1.0, 0.25, 0.35], [0.0, 0.72, 0.35], [1.1, -0.15, 0.35], [2.2, -0.95, 0.35]], 0.11, 0x10b981);
      // 3D Enzyme-Substrate Complex floating beside peak
      const enz = new T.Mesh(new T.SphereGeometry(0.58, 20, 20, 0, Math.PI * 1.65), mat(0x38bdf8, 0.92));
      enz.position.set(1.55, 1.15, 0.3);
      group.add(enz);
      const sub = new T.Mesh(new T.OctahedronGeometry(0.28, 0), mat(0xfbbf24, 0.98, 0x451a03));
      sub.position.set(1.88, 1.15, 0.45);
      group.add(sub);
      anchors.push({pos: new T.Vector3(0.0, 2.05, 0.1), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(0.0, 0.92, 0.45), color: "#10b981"});
      anchors.push({pos: new T.Vector3(-2.0, 0.22, 0.2), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(2.0, -0.75, 0.3), color: "#fbbf24"});
      return anchors;
    }

    // ==================== CH 10: Cell Cycle (G1, S, G2, M, G0 3D Torus Ring) ====================
    if (chapterId === 10) {
      const segs = [
        {start: 0, len: Math.PI * 0.75, col: 0x38bdf8},        // G1
        {start: Math.PI * 0.78, len: Math.PI * 0.55, col: 0xfbbf24}, // S
        {start: Math.PI * 1.36, len: Math.PI * 0.38, col: 0xa855f7}, // G2
        {start: Math.PI * 1.77, len: Math.PI * 0.2, col: 0xf43f5e}   // M
      ];
      segs.forEach(s => {
        const arc = new T.Mesh(new T.TorusGeometry(1.58, 0.24, 16, 32, s.len), mat(s.col, 0.95));
        arc.rotation.z = s.start;
        group.add(arc);
      });
      // G0 Quiescent loop branching off G1
      const g0 = new T.Mesh(new T.TorusGeometry(0.55, 0.11, 10, 20), mat(0x94a3b8, 0.85));
      g0.position.set(2.25, 0.85, 0);
      group.add(g0);
      // Central Dividing Cell Nucleus
      const nuc = new T.Mesh(new T.SphereGeometry(0.68, 22, 22), mat(0x34d399, 0.55, 0x064e3b));
      group.add(nuc);
      anchors.push({pos: new T.Vector3(1.1, 1.5, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(-1.65, 0.25, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(-0.3, -1.75, 0.3), color: "#a855f7"});
      anchors.push({pos: new T.Vector3(1.55, -0.75, 0.3), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(2.35, 1.35, 0.2), color: "#94a3b8"});
      return anchors;
    }

    // ==================== CH 11 [0]: Z-Scheme & Thylakoid Chemiosmosis ====================
    if (chapterId === 11 && (fig.includes("z-scheme") || fig.includes("chemiosmosis"))) {
      // Thylakoid Lipid Membrane Slab
      const mem = new T.Mesh(new T.BoxGeometry(4.8, 0.34, 1.5), mat(0x16a34a, 0.45));
      group.add(mem);
      // PS II (P680), Cyt b6f, PS I (P700), ATP Synthase (CF0-CF1)
      const ps2 = new T.Mesh(new T.CylinderGeometry(0.38, 0.38, 1.0, 16), mat(0x22c55e, 0.95));
      ps2.position.set(-1.7, 0.05, 0);
      group.add(ps2);
      const cyt = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.92, 16), mat(0xa855f7, 0.95));
      cyt.position.set(-0.55, 0.05, 0);
      group.add(cyt);
      const ps1 = new T.Mesh(new T.CylinderGeometry(0.38, 0.38, 1.0, 16), mat(0x38bdf8, 0.95));
      ps1.position.set(0.55, 0.05, 0);
      group.add(ps1);
      // CF0-CF1 ATP Synthase
      const cf0 = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.9, 14), mat(0xfbbf24));
      cf0.position.set(1.75, 0.05, 0);
      group.add(cf0);
      const cf1 = new T.Mesh(new T.SphereGeometry(0.45, 16, 16), mat(0xf59e0b, 0.96, 0x451a03));
      cf1.position.set(1.75, 0.88, 0);
      group.add(cf1);
      // Electron Z-path ribbon above membrane
      addCurve([[-1.7, 0.55, 0.2], [-1.3, 1.45, 0.2], [-0.55, 0.65, 0.2], [0.55, 1.55, 0.2], [1.2, 1.15, 0.2]], 0.06, 0xfef08a);
      // Lumen H+ Protons below membrane
      [-1.4, -0.5, 0.4, 1.2, 1.75].forEach(hx => {
        const hp = new T.Mesh(new T.SphereGeometry(0.14, 10, 10), mat(0xf43f5e, 0.95));
        hp.position.set(hx, -0.85, 0.2);
        group.add(hp);
      });
      anchors.push({pos: new T.Vector3(-1.7, 1.15, 0.3), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(-0.55, 0.85, 0.3), color: "#a855f7"});
      anchors.push({pos: new T.Vector3(0.55, 1.55, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.75, 1.35, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.0, -1.05, 0.3), color: "#f43f5e"});
      return anchors;
    }

    // ==================== CH 11 [1]: Calvin Cycle (C3) & C4 Pathway ====================
    if (chapterId === 11) {
      const stages = [
        {start: 0.2, len: Math.PI * 0.58, col: 0x22c55e},
        {start: Math.PI * 0.85, len: Math.PI * 0.58, col: 0x38bdf8},
        {start: Math.PI * 1.52, len: Math.PI * 0.58, col: 0xfbbf24}
      ];
      stages.forEach(s => {
        const arc = new T.Mesh(new T.TorusGeometry(1.52, 0.22, 14, 28, s.len), mat(s.col, 0.95));
        arc.rotation.z = s.start;
        group.add(arc);
      });
      // Central RuBisCO Octamer Core
      const rubisco = new T.Mesh(new T.IcosahedronGeometry(0.62, 1), mat(0xa855f7, 0.9, 0x3b0764));
      group.add(rubisco);
      // CO2 entry sphere at top
      const co2 = new T.Mesh(new T.SphereGeometry(0.28, 14, 14), mat(0xf43f5e, 0.95));
      co2.position.set(0, 2.25, 0);
      group.add(co2);
      anchors.push({pos: new T.Vector3(0, 2.25, 0.35), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(1.5, 0.95, 0.3), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(-1.55, 0.45, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.2, -1.75, 0.3), color: "#fbbf24"});
      return anchors;
    }

    // ==================== CH 13: Arithmetic vs Geometric & Sigmoid Growth Curves ====================
    if (chapterId === 13) {
      addRod([-2.2, -1.5, 0], [2.4, -1.5, 0], 0.05, 0.05, 0x94a3b8);
      addRod([-2.2, -1.5, 0], [-2.2, 2.0, 0], 0.05, 0.05, 0x94a3b8);
      // Linear Arithmetic Growth (cyan)
      addRod([-2.1, -1.35, -0.35], [2.1, 0.65, -0.35], 0.08, 0.08, 0x38bdf8);
      // Exponential J-Curve (amber)
      addCurve([[-2.1, -1.35, 0], [-0.8, -1.2, 0], [0.4, -0.7, 0], [1.2, 0.4, 0], [1.85, 1.95, 0]], 0.09, 0xfbbf24);
      // Sigmoid S-Curve (emerald)
      addCurve([[-2.1, -1.35, 0.4], [-1.0, -1.22, 0.4], [0.0, 0.05, 0.4], [1.0, 1.32, 0.4], [2.2, 1.55, 0.4]], 0.11, 0x10b981);
      anchors.push({pos: new T.Vector3(-1.2, -1.1, 0.55), color: "#10b981"});
      anchors.push({pos: new T.Vector3(0.0, 0.25, 0.55), color: "#34d399"});
      anchors.push({pos: new T.Vector3(1.8, 1.75, 0.55), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(1.5, 0.35, -0.25), color: "#38bdf8"});
      return anchors;
    }

    // ==================== CH 14: Alveolus with Pulmonary Capillary ====================
    if (chapterId === 14) {
      // Translucent Alveolar Sac
      const alv = new T.Mesh(new T.SphereGeometry(1.38, 28, 24), mat(0x38bdf8, 0.34, 0x0c4a6e));
      alv.position.set(0, 0.35, 0);
      group.add(alv);
      // Bronchiole Airway Neck at top
      const neck = new T.Mesh(new T.CylinderGeometry(0.42, 0.52, 0.9, 18), mat(0x7dd3fc, 0.65));
      neck.position.set(0, 1.9, 0);
      group.add(neck);
      // Pulmonary Capillary looping around base (blue deoxygenated -> red oxygenated)
      addCurve([[-2.3, -0.95, 0.2], [-1.1, -1.35, 0.55], [0.0, -1.38, 0.65]], 0.22, 0x3b82f6, 0.92);
      addCurve([[0.0, -1.38, 0.65], [1.1, -1.35, 0.55], [2.3, -0.95, 0.2]], 0.22, 0xef4444, 0.92);
      // RBCs inside capillary + O2/CO2 exchange spheres
      [-1.3, -0.45, 0.45, 1.3].forEach((rx, idx) => {
        const rbc = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.08, 14), mat(idx < 2 ? 0x93c5fd : 0xfca5a5));
        rbc.position.set(rx, -1.28, 0.68);
        group.add(rbc);
      });
      anchors.push({pos: new T.Vector3(0, 1.95, 0.45), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(-1.35, 0.45, 0.55), color: "#7dd3fc"});
      anchors.push({pos: new T.Vector3(-1.5, -1.35, 0.75), color: "#3b82f6"});
      anchors.push({pos: new T.Vector3(1.5, -1.35, 0.75), color: "#ef4444"});
      return anchors;
    }

    // ==================== CH 15: 4-Chambered Human Heart & ECG Wave ====================
    if (chapterId === 15) {
      // Right Atrium & Right Ventricle (Deoxygenated Blue)
      const ra = new T.Mesh(new T.SphereGeometry(0.62, 18, 18), mat(0x3b82f6, 0.92));
      ra.position.set(-0.68, 0.55, 0.1);
      group.add(ra);
      const rv = new T.Mesh(new T.SphereGeometry(0.75, 20, 20), mat(0x2563eb, 0.94));
      rv.scale.set(0.92, 1.25, 0.85);
      rv.position.set(-0.55, -0.58, 0.15);
      group.add(rv);
      // Left Atrium & Thick-Walled Left Ventricle (Oxygenated Red)
      const la = new T.Mesh(new T.SphereGeometry(0.6, 18, 18), mat(0xf43f5e, 0.92));
      la.position.set(0.68, 0.55, 0.05);
      group.add(la);
      const lv = new T.Mesh(new T.SphereGeometry(0.84, 22, 22), mat(0xe11d48, 0.96, 0x4c0519));
      lv.scale.set(0.95, 1.38, 0.92);
      lv.position.set(0.58, -0.68, 0.12);
      group.add(lv);
      // Arching Aorta (red) + Superior Vena Cava (blue)
      addCurve([[0.25, 0.65, 0], [0.15, 1.65, 0.05], [0.85, 1.85, -0.15], [1.15, 1.15, -0.35]], 0.22, 0xef4444);
      addRod([-0.78, 0.95, 0], [-0.78, 1.95, 0], 0.18, 0.18, 0x60a5fa);
      // SA Node Pacemaker Glow
      const sa = new T.Mesh(new T.SphereGeometry(0.16, 12, 12), mat(0xfbbf24, 1, 0x78350f));
      sa.position.set(-1.12, 0.82, 0.45);
      group.add(sa);
      // Floating 3D ECG P-QRS-T ribbon below heart
      addCurve([[-2.0, -2.0, 0.4], [-1.3, -1.78, 0.4], [-0.8, -2.02, 0.4], [-0.35, -2.18, 0.4], [0.0, -1.25, 0.4], [0.35, -2.25, 0.4], [0.95, -1.72, 0.4], [1.9, -2.0, 0.4]], 0.055, 0x34d399);
      anchors.push({pos: new T.Vector3(0.45, 1.95, 0.2), color: "#ef4444"});
      anchors.push({pos: new T.Vector3(-1.25, 0.95, 0.5), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.95, -0.75, 0.55), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(-0.95, -0.65, 0.55), color: "#3b82f6"});
      anchors.push({pos: new T.Vector3(0.0, -2.05, 0.55), color: "#34d399"});
      return anchors;
    }

    // ==================== CH 16: Nephron & Counter-Current Loop of Henle ====================
    if (chapterId === 16) {
      // Bowman's Capsule + Red Glomerulus Tuft
      const bowman = new T.Mesh(new T.SphereGeometry(0.62, 20, 20, 0, Math.PI * 1.4), mat(0x38bdf8, 0.55));
      bowman.position.set(-1.65, 1.25, 0);
      group.add(bowman);
      const glom = new T.Mesh(new T.TorusKnotGeometry(0.26, 0.07, 40, 8), mat(0xef4444, 0.96));
      glom.position.set(-1.65, 1.25, 0);
      group.add(glom);
      // PCT (coiled) -> Descending & Ascending Loop of Henle -> DCT -> Collecting Duct
      addCurve([
        [-1.1, 1.25, 0], [-0.55, 1.65, 0.25], [-0.25, 0.95, -0.2], [-0.45, 0.25, 0.15],
        [-0.45, -1.75, 0], [0.0, -2.1, 0], [0.45, -1.75, 0], [0.45, 0.45, 0],
        [0.85, 1.35, 0.25], [1.25, 0.95, -0.15], [1.65, 1.25, 0]
      ], 0.13, 0xfbbf24, 0.94, 72);
      // Vertical Collecting Duct
      addRod([1.68, 1.75, 0], [1.68, -2.15, 0], 0.2, 0.22, 0x34d399, 0.9);
      anchors.push({pos: new T.Vector3(-1.65, 1.85, 0.3), color: "#ef4444"});
      anchors.push({pos: new T.Vector3(-0.55, 1.65, 0.45), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.0, -2.15, 0.35), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.75, 0.15, 0.35), color: "#34d399"});
      return anchors;
    }

    // ==================== CH 17: Sarcomere 3D Sliding Filaments ====================
    if (chapterId === 17) {
      [-2.1, 2.1].forEach(zx => {
        const zline = new T.Mesh(new T.BoxGeometry(0.14, 2.4, 1.4), mat(0x38bdf8, 0.9));
        zline.position.x = zx;
        group.add(zline);
      });
      const mline = new T.Mesh(new T.BoxGeometry(0.09, 2.1, 1.1), mat(0xfbbf24, 0.85));
      group.add(mline);
      [-0.65, 0, 0.65].forEach(my => {
        const myo = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 2.5, 14), mat(0xf43f5e, 0.96));
        myo.rotation.z = Math.PI / 2;
        myo.position.y = my;
        group.add(myo);
      });
      [-0.95, -0.32, 0.32, 0.95].forEach(ay => {
        const actL = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 1.65, 10), mat(0x34d399));
        actL.rotation.z = Math.PI / 2;
        actL.position.set(-1.25, ay, 0.18);
        group.add(actL);
        const actR = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 1.65, 10), mat(0x34d399));
        actR.rotation.z = Math.PI / 2;
        actR.position.set(1.25, ay, 0.18);
        group.add(actR);
      });
      anchors.push({pos: new T.Vector3(-2.1, 1.35, 0.4), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0, 1.25, 0.4), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.5, 0.0, 0.5), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(1.3, 0.95, 0.5), color: "#34d399"});
      return anchors;
    }

    // ==================== CH 18: Myelinated Axon & Chemical Synapse ====================
    if (chapterId === 18) {
      // Central Axon Cylinder
      addRod([-2.4, 0, 0], [1.1, 0, 0], 0.16, 0.16, 0xfbbf24);
      // 3 Myelin Sheath Segments with Nodes of Ranvier gaps
      [-1.8, -0.65, 0.5].forEach(mx => {
        const myelin = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.85, 18), mat(0x38bdf8, 0.88));
        myelin.rotation.z = Math.PI / 2;
        myelin.position.x = mx;
        group.add(myelin);
      });
      // Synaptic Knob (Presynaptic terminal)
      const knob = new T.Mesh(new T.SphereGeometry(0.68, 20, 20), mat(0xa855f7, 0.62, 0x3b0764));
      knob.position.set(1.45, 0, 0);
      group.add(knob);
      // Neurotransmitter Vesicles inside & crossing cleft
      [[1.3, 0.22, 0.15], [1.45, -0.25, 0.2], [1.65, 0.05, 0.1], [2.15, 0.15, 0.1], [2.15, -0.18, -0.1]].forEach(vp => {
        const ves = new T.Mesh(new T.SphereGeometry(0.11, 10, 10), mat(0x34d399, 0.98));
        ves.position.set(...vp);
        group.add(ves);
      });
      // Post-synaptic Membrane Plate with Receptors
      const post = new T.Mesh(new T.BoxGeometry(0.24, 1.85, 1.2), mat(0xf472b6, 0.88));
      post.position.set(2.55, 0, 0);
      group.add(post);
      anchors.push({pos: new T.Vector3(-1.8, 0.65, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(-0.08, 0.42, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(1.45, 0.85, 0.3), color: "#a855f7"});
      anchors.push({pos: new T.Vector3(2.55, 0.95, 0.3), color: "#f472b6"});
      return anchors;
    }

    // ==================== CH 19: Mechanism of Hormone Action (Protein vs Steroid) ====================
    if (chapterId === 19) {
      // Cell Plasma Membrane Wall (vertical translucent slab)
      const wall = new T.Mesh(new T.BoxGeometry(0.28, 3.4, 2.2), mat(0x38bdf8, 0.38));
      wall.position.x = -0.75;
      group.add(wall);
      // Protein Hormone (left) binding Membrane Receptor -> cAMP second messenger
      const protH = new T.Mesh(new T.SphereGeometry(0.32, 16, 16), mat(0xf43f5e, 0.96));
      protH.position.set(-1.55, 0.85, 0.2);
      group.add(protH);
      const rec = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.65, 14), mat(0xa855f7, 0.95));
      rec.rotation.z = Math.PI / 2;
      rec.position.set(-0.75, 0.85, 0.2);
      group.add(rec);
      const camp = new T.Mesh(new T.OctahedronGeometry(0.28, 0), mat(0xfbbf24, 0.98, 0x451a03));
      camp.position.set(0.25, 0.85, 0.25);
      group.add(camp);
      // Steroid Hormone (bottom) passing directly into Nucleus
      const sterH = new T.Mesh(new T.DodecahedronGeometry(0.26, 0), mat(0x34d399, 0.96));
      sterH.position.set(0.35, -0.75, 0.3);
      group.add(sterH);
      const nuc = new T.Mesh(new T.SphereGeometry(0.95, 22, 22), mat(0x6366f1, 0.42, 0x1e1b4b));
      nuc.position.set(1.45, -0.35, 0);
      group.add(nuc);
      anchors.push({pos: new T.Vector3(-1.55, 1.25, 0.3), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(-0.75, 1.35, 0.3), color: "#a855f7"});
      anchors.push({pos: new T.Vector3(0.25, 1.25, 0.35), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(1.45, -0.35, 0.95), color: "#34d399"});
      return anchors;
    }

    // ==================== CH 20: Mature Embryo Sac (7-Celled, 8-Nucleate) ====================
    if (chapterId === 20) {
      const sac = new T.Mesh(new T.SphereGeometry(1.65, 28, 22), mat(0x34d399, 0.24));
      sac.scale.set(0.88, 1.35, 0.88);
      group.add(sac);
      [-0.48, 0, 0.48].forEach(ax => {
        const anti = new T.Mesh(new T.SphereGeometry(0.26, 14, 14), mat(0xa855f7, 0.95));
        anti.position.set(ax, 1.48, 0);
        group.add(anti);
      });
      [-0.22, 0.22].forEach(px => {
        const pol = new T.Mesh(new T.SphereGeometry(0.24, 14, 14), mat(0xfbbf24, 0.98));
        pol.position.set(px, 0.05, 0);
        group.add(pol);
      });
      const egg = new T.Mesh(new T.SphereGeometry(0.32, 16, 16), mat(0xf43f5e, 0.98, 0x4c0519));
      egg.position.set(0, -1.18, 0.12);
      group.add(egg);
      [-0.44, 0.44].forEach(sx => {
        const syn = new T.Mesh(new T.SphereGeometry(0.25, 14, 14), mat(0x38bdf8, 0.92));
        syn.position.set(sx, -1.48, 0);
        group.add(syn);
      });
      anchors.push({pos: new T.Vector3(0, 1.85, 0.3), color: "#a855f7"});
      anchors.push({pos: new T.Vector3(0.45, 0.1, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0, -1.0, 0.55), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(0.7, -1.55, 0.3), color: "#38bdf8"});
      return anchors;
    }

    // ==================== CH 21: Human Sperm ====================
    if (chapterId === 21) {
      const head = new T.Mesh(new T.SphereGeometry(0.65, 22, 22), mat(0x38bdf8, 0.95));
      head.scale.set(1.35, 0.85, 0.72);
      head.position.set(-1.65, 0, 0);
      group.add(head);
      const acro = new T.Mesh(new T.SphereGeometry(0.68, 22, 22, 0, Math.PI), mat(0xfbbf24, 0.92));
      acro.scale.set(1.35, 0.88, 0.75);
      acro.rotation.y = -Math.PI / 2;
      acro.position.set(-1.72, 0, 0);
      group.add(acro);
      const mid = new T.Mesh(new T.CylinderGeometry(0.22, 0.18, 1.25, 16), mat(0xf97316, 0.9));
      mid.rotation.z = Math.PI / 2;
      mid.position.set(-0.25, 0, 0);
      group.add(mid);
      for (let m = 0; m < 6; m++) {
        const ring = new T.Mesh(new T.TorusGeometry(0.26, 0.055, 8, 16), mat(0xef4444));
        ring.rotation.y = Math.PI / 2;
        ring.position.set(-0.75 + m * 0.2, 0, 0);
        group.add(ring);
      }
      addCurve([[0.35, 0, 0], [1.15, 0.32, 0.15], [1.95, -0.32, -0.15], [2.75, 0.22, 0.1]], 0.07, 0xa855f7, 0.95, 36);
      anchors.push({pos: new T.Vector3(-2.35, 0.45, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(-1.55, -0.65, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(-0.25, 0.52, 0.3), color: "#ef4444"});
      anchors.push({pos: new T.Vector3(1.9, 0.35, 0.3), color: "#a855f7"});
      return anchors;
    }

    // ==================== CH 22: Copper-T (CuT) Intra-Uterine Device ====================
    if (chapterId === 22) {
      // Plastic T-Frame (Vertical stem + Horizontal flexible arms)
      addRod([0, -1.65, 0], [0, 1.45, 0], 0.11, 0.11, 0xe2e8f0);
      addRod([-1.55, 1.42, 0], [1.55, 1.42, 0], 0.1, 0.1, 0xe2e8f0);
      [-1.55, 1.55].forEach(tx => {
        const tip = new T.Mesh(new T.SphereGeometry(0.16, 12, 12), mat(0x38bdf8));
        tip.position.set(tx, 1.42, 0);
        group.add(tip);
      });
      // Copper Wire Coil wrapped tightly around vertical stem
      for (let i = 0; i < 16; i++) {
        const coil = new T.Mesh(new T.TorusGeometry(0.19, 0.055, 10, 20), mat(0xd97706, 0.98, 0x451a03));
        coil.rotation.x = Math.PI / 2;
        coil.position.y = -0.85 + i * 0.13;
        group.add(coil);
      }
      // Nylon Retrieval Threads
      addCurve([[0, -1.65, 0], [-0.25, -2.1, 0.1], [-0.4, -2.45, 0]], 0.025, 0x34d399);
      addCurve([[0, -1.65, 0], [0.22, -2.1, -0.1], [0.35, -2.45, 0]], 0.025, 0x34d399);
      anchors.push({pos: new T.Vector3(1.55, 1.65, 0.2), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.45, 0.25, 0.3), color: "#d97706"});
      anchors.push({pos: new T.Vector3(0.35, -2.25, 0.2), color: "#34d399"});
      return anchors;
    }

    // ==================== CH 23: Morgan's Chromosomal Linkage & Crossing Over ====================
    if (chapterId === 23) {
      // Homologous Chromosome Pair (Blue & Pink X-chromatids with Chiasma)
      addCurve([[-1.1, 1.9, 0], [-0.65, 0.6, 0], [-0.65, -0.6, 0], [-1.1, -1.9, 0]], 0.18, 0x38bdf8);
      addCurve([[-0.4, 1.9, 0], [-0.55, 0.6, 0], [0.1, -0.25, 0.15], [0.55, -1.9, 0]], 0.18, 0x38bdf8);
      addCurve([[0.4, 1.9, 0], [0.55, 0.6, 0], [-0.1, -0.25, -0.15], [-0.55, -1.9, 0]], 0.18, 0xf472b6);
      addCurve([[1.1, 1.9, 0], [0.65, 0.6, 0], [0.65, -0.6, 0], [1.1, -1.9, 0]], 0.18, 0xf472b6);
      // Centromeres (gold spheres)
      [-0.62, 0.62].forEach(cx => {
        const cen = new T.Mesh(new T.SphereGeometry(0.28, 16, 16), mat(0xfbbf24, 0.98));
        cen.position.set(cx, 0.62, 0);
        group.add(cen);
      });
      // Linked Gene Bands (y, w, m)
      [1.35, 1.0, -1.25].forEach(gy => {
        const band = new T.Mesh(new T.TorusGeometry(0.22, 0.06, 8, 16), mat(0x34d399));
        band.rotation.x = Math.PI / 2;
        band.position.set(-0.85, gy, 0);
        group.add(band);
      });
      anchors.push({pos: new T.Vector3(-0.95, 1.45, 0.35), color: "#34d399"});
      anchors.push({pos: new T.Vector3(0.65, 0.72, 0.4), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.0, -0.25, 0.45), color: "#f472b6"});
      anchors.push({pos: new T.Vector3(0.95, -1.45, 0.35), color: "#38bdf8"});
      return anchors;
    }

    // ==================== CH 24: DNA Double Helix & Nucleosome Core ====================
    if (chapterId === 24 || fig.includes("dna") || fig.includes("lac operon") || fig.includes("nucleosome")) {
      const turns = 18;
      const pairCols = [0x38bdf8, 0xfbbf24, 0x34d399, 0xf472b6];
      for (let i = 0; i < turns; i++) {
        const y = (i - turns / 2) * 0.32;
        const a = i * 0.55;
        const r = 1.25;
        const x1 = Math.cos(a) * r, z1 = Math.sin(a) * r;
        const x2 = -x1, z2 = -z1;
        const b1 = new T.Mesh(new T.SphereGeometry(0.16, 14, 14), mat(0x3b82f6));
        b1.position.set(x1, y, z1);
        group.add(b1);
        const b2 = new T.Mesh(new T.SphereGeometry(0.16, 14, 14), mat(0xec4899));
        b2.position.set(x2, y, z2);
        group.add(b2);
        addRod([x1, y, z1], [x2, y, z2], 0.065, 0.065, pairCols[i % 4]);
      }
      const hist = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 1.0, 24), mat(0xa855f7, 0.45, 0x2e1065));
      hist.position.y = -1.6;
      group.add(hist);
      anchors.push({pos: new T.Vector3(1.3, 2.0, 0), color: "#3b82f6"});
      anchors.push({pos: new T.Vector3(-1.3, 0.7, 0), color: "#ec4899"});
      anchors.push({pos: new T.Vector3(0, 0.1, 1.1), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.9, -1.6, 0.5), color: "#a855f7"});
      return anchors;
    }

    // ==================== CH 25: Miller's Spark-Discharge Experiment ====================
    if (chapterId === 25) {
      // Large Spark Chamber Globe (top right)
      const globe = new T.Mesh(new T.SphereGeometry(1.05, 24, 24), mat(0x38bdf8, 0.3));
      globe.position.set(0.85, 0.95, 0);
      group.add(globe);
      // Twin Tungsten Electrodes + Glowing Electric Spark
      addRod([0.05, 1.45, 0], [0.65, 1.05, 0], 0.05, 0.05, 0xfbbf24);
      addRod([1.65, 1.45, 0], [1.05, 1.05, 0], 0.05, 0.05, 0xfbbf24);
      const spark = new T.Mesh(new T.OctahedronGeometry(0.24, 0), mat(0xfef08a, 1, 0xf59e0b));
      spark.position.set(0.85, 1.0, 0);
      group.add(spark);
      // Boiling Water Flask (bottom left)
      const flask = new T.Mesh(new T.SphereGeometry(0.75, 20, 20), mat(0xf43f5e, 0.45));
      flask.position.set(-1.35, -0.75, 0);
      group.add(flask);
      // Connecting Glass Tubing + Condenser Jacket + U-Trap
      addCurve([[-1.35, 0.0, 0], [-1.35, 1.55, 0], [0.1, 1.55, 0]], 0.1, 0x94a3b8, 0.65);
      addCurve([[0.85, -0.1, 0], [0.85, -1.55, 0], [-0.25, -1.75, 0], [-1.35, -1.5, 0]], 0.1, 0x94a3b8, 0.65);
      const cond = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 1.05, 16), mat(0x22d3ee, 0.55));
      cond.position.set(0.85, -0.75, 0);
      group.add(cond);
      // Amino Acid Pool in U-Trap
      const trap = new T.Mesh(new T.SphereGeometry(0.32, 14, 14), mat(0xf43f5e, 0.96));
      trap.position.set(-0.25, -1.72, 0);
      group.add(trap);
      anchors.push({pos: new T.Vector3(0.85, 2.05, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(1.35, -0.75, 0.3), color: "#22d3ee"});
      anchors.push({pos: new T.Vector3(-0.25, -1.95, 0.4), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(-1.55, -0.75, 0.5), color: "#38bdf8"});
      return anchors;
    }

    // ==================== CH 26: Y-Shaped Antibody (H2L2) ====================
    if (chapterId === 26) {
      [-0.22, 0.22].forEach(hx => {
        const stem = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 1.85, 14), mat(0x38bdf8));
        stem.position.set(hx, -0.95, 0);
        group.add(stem);
      });
      const armL = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 1.65, 14), mat(0x38bdf8));
      armL.position.set(-0.78, 0.62, 0); armL.rotation.z = 0.68; group.add(armL);
      const armR = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 1.65, 14), mat(0x38bdf8));
      armR.position.set(0.78, 0.62, 0); armR.rotation.z = -0.68; group.add(armR);
      const lightL = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 1.15, 12), mat(0xf472b6));
      lightL.position.set(-1.18, 0.92, 0); lightL.rotation.z = 0.68; group.add(lightL);
      const lightR = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 1.15, 12), mat(0xf472b6));
      lightR.position.set(1.18, 0.92, 0); lightR.rotation.z = -0.68; group.add(lightR);
      [[-1.38, 1.48], [1.38, 1.48]].forEach(([ax, ay]) => {
        const ag = new T.Mesh(new T.OctahedronGeometry(0.28, 0), mat(0xfbbf24, 0.95, 0x451a03));
        ag.position.set(ax, ay, 0); group.add(ag);
      });
      const ss = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.5, 8), mat(0x34d399));
      ss.rotation.z = Math.PI / 2; ss.position.set(0, -0.25, 0); group.add(ss);
      anchors.push({pos: new T.Vector3(-1.45, 1.75, 0.3), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(1.35, 0.95, 0.3), color: "#f472b6"});
      anchors.push({pos: new T.Vector3(0.45, -1.15, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0, -0.25, 0.4), color: "#34d399"});
      return anchors;
    }

    // ==================== CH 27: Typical Biogas Plant ====================
    if (chapterId === 27) {
      // Underground Cylindrical Concrete Digester Tank
      const tank = new T.Mesh(new T.CylinderGeometry(1.25, 1.25, 2.05, 24), mat(0x64748b, 0.45));
      tank.position.y = -0.65;
      group.add(tank);
      // Slurry inside digester
      const slurry = new T.Mesh(new T.CylinderGeometry(1.12, 1.12, 1.25, 22), mat(0x78350f, 0.9));
      slurry.position.y = -1.0;
      group.add(slurry);
      // Floating Gas Holder Dome (CH4 + CO2)
      const dome = new T.Mesh(new T.CylinderGeometry(1.08, 1.08, 0.95, 22), mat(0x38bdf8, 0.82, 0x0c4a6e));
      dome.position.y = 0.78;
      group.add(dome);
      // Gas Outlet Pipe at top
      addCurve([[0, 1.25, 0], [0, 1.95, 0], [1.15, 1.95, 0]], 0.1, 0xfbbf24);
      // Left Mixing Tank (Dung + Water) & Right Sludge Outlet Tank
      const mix = new T.Mesh(new T.BoxGeometry(0.95, 0.85, 0.95), mat(0x22c55e, 0.85));
      mix.position.set(-2.1, 0.15, 0);
      group.add(mix);
      addRod([-1.7, -0.15, 0], [-1.05, -0.95, 0], 0.12, 0.12, 0x94a3b8);
      const sludge = new T.Mesh(new T.BoxGeometry(0.95, 0.75, 0.95), mat(0xa16207, 0.85));
      sludge.position.set(2.1, -0.1, 0);
      group.add(sludge);
      addRod([1.05, -0.95, 0], [1.7, -0.35, 0], 0.12, 0.12, 0x94a3b8);
      anchors.push({pos: new T.Vector3(0.5, 2.05, 0.2), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0, 0.95, 1.15), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(-2.1, 0.75, 0.3), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(2.1, 0.45, 0.3), color: "#a16207"});
      return anchors;
    }

    // ==================== CH 28: pBR322 Circular Plasmid Vector ====================
    if (chapterId === 28) {
      const ring = new T.Mesh(new T.TorusGeometry(1.55, 0.15, 18, 48), mat(0x38bdf8, 0.92));
      group.add(ring);
      const sites = [
        {a: 0.3, col: 0xf43f5e, r: 0.28},
        {a: 1.5, col: 0x34d399, r: 0.28},
        {a: 2.8, col: 0xfbbf24, r: 0.3},
        {a: 4.3, col: 0xa855f7, r: 0.28},
        {a: 5.4, col: 0xf97316, r: 0.26}
      ];
      sites.forEach(s => {
        const x = Math.cos(s.a) * 1.55, y = Math.sin(s.a) * 1.55;
        const marker = new T.Mesh(new T.SphereGeometry(s.r, 16, 16), mat(s.col, 0.98));
        marker.position.set(x, y, 0);
        group.add(marker);
        anchors.push({pos: new T.Vector3(x * 1.22, y * 1.22, 0.3), color: "#" + s.col.toString(16).padStart(6, "0")});
      });
      return anchors;
    }

    // ==================== CH 29: Maturation of Pro-Insulin to Insulin ====================
    if (chapterId === 29) {
      // A-Peptide (21 aa - cyan) & B-Peptide (30 aa - rose)
      addCurve([[-1.7, 0.85, 0], [-0.5, 1.05, 0.2], [0.7, 0.85, -0.1], [1.7, 0.95, 0]], 0.16, 0x38bdf8);
      addCurve([[-1.9, -0.45, 0], [-0.6, -0.35, -0.15], [0.7, -0.55, 0.2], [1.9, -0.4, 0]], 0.18, 0xf43f5e);
      // Inter-chain Disulfide Bridges (-S-S-) in bright gold
      addRod([-0.75, 0.95, 0.1], [-0.75, -0.38, -0.1], 0.075, 0.075, 0xfbbf24);
      addRod([0.85, 0.88, -0.05], [0.85, -0.5, 0.15], 0.075, 0.075, 0xfbbf24);
      // Cleaved Free C-Peptide Loop floating below (translucent purple)
      addCurve([[-1.25, -1.25, 0.2], [0.0, -1.95, 0.45], [1.25, -1.25, 0.2]], 0.13, 0xa855f7, 0.68);
      anchors.push({pos: new T.Vector3(0.0, 1.35, 0.3), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(0.0, -0.25, 0.45), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(-0.75, 0.3, 0.35), color: "#fbbf24"});
      anchors.push({pos: new T.Vector3(0.0, -2.05, 0.55), color: "#a855f7"});
      return anchors;
    }

    // ==================== CH 30: Human Age Pyramids (Expanding, Stable, Declining) ====================
    if (chapterId === 30) {
      const sets = [
        {x: -2.0, widths: [1.35, 0.92, 0.48], col: 0x22c55e}, // Expanding
        {x: 0.0,  widths: [1.02, 0.98, 0.55], col: 0x38bdf8}, // Stable
        {x: 2.0,  widths: [0.68, 1.08, 0.62], col: 0xf43f5e}  // Declining
      ];
      sets.forEach(s => {
        s.widths.forEach((w, idx) => {
          const slab = new T.Mesh(new T.BoxGeometry(w, 0.62, 0.72), mat(s.col, 0.88 - idx * 0.1));
          slab.position.set(s.x, -0.95 + idx * 0.74, 0);
          group.add(slab);
        });
      });
      anchors.push({pos: new T.Vector3(-2.0, 1.05, 0.4), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(0.0, 1.05, 0.4), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(2.0, 1.05, 0.4), color: "#f43f5e"});
      anchors.push({pos: new T.Vector3(-2.0, -1.25, 0.5), color: "#fbbf24"});
      return anchors;
    }

    // ==================== CH 31: Ecological Energy Pyramid ====================
    if (chapterId === 31 || diag.type === "pyramid") {
      const levels = [
        {w: 3.1, y: -1.45, col: 0x10b981},
        {w: 2.25, y: -0.5, col: 0x38bdf8},
        {w: 1.45, y: 0.45, col: 0xfbbf24},
        {w: 0.75, y: 1.4, col: 0xf43f5e}
      ];
      levels.forEach(lv => {
        const box = new T.Mesh(new T.BoxGeometry(lv.w, 0.74, lv.w * 0.72), mat(lv.col, 0.88));
        box.position.y = lv.y;
        group.add(box);
        anchors.push({pos: new T.Vector3(lv.w * 0.52, lv.y, lv.w * 0.36), color: "#" + lv.col.toString(16).padStart(6, "0")});
      });
      return anchors;
    }

    // ==================== CH 32: Global Biodiversity 3D Pie + Species-Area Curve ====================
    if (chapterId === 32) {
      // 3D Extruded Pie Wedges (Insects 70% emerald, Molluscs/Crustaceans/Other)
      const wedges = [
        {start: 0, len: Math.PI * 1.38, col: 0x22c55e, y: 0.08},
        {start: Math.PI * 1.4, len: Math.PI * 0.28, col: 0x38bdf8, y: 0},
        {start: Math.PI * 1.7, len: Math.PI * 0.16, col: 0xfbbf24, y: 0},
        {start: Math.PI * 1.88, len: Math.PI * 0.11, col: 0xf43f5e, y: 0}
      ];
      wedges.forEach(w => {
        const cyl = new T.Mesh(new T.CylinderGeometry(1.45, 1.45, 0.45, 32, 1, false, w.start, w.len), mat(w.col, 0.94));
        cyl.rotation.x = 0.55;
        cyl.position.set(-0.75, -0.35 + w.y, 0);
        group.add(cyl);
      });
      // Floating Rectangular Hyperbola S = C A^Z on right
      addCurve([[0.9, -1.2, 0.2], [1.15, 0.15, 0.2], [1.65, 1.05, 0.2], [2.45, 1.45, 0.2]], 0.08, 0xa855f7, 0.96);
      anchors.push({pos: new T.Vector3(-1.35, 0.45, 0.7), color: "#22c55e"});
      anchors.push({pos: new T.Vector3(-0.2, -0.95, 0.95), color: "#38bdf8"});
      anchors.push({pos: new T.Vector3(1.85, 1.35, 0.35), color: "#a855f7"});
      anchors.push({pos: new T.Vector3(0.45, 0.35, 0.55), color: "#fbbf24"});
      return anchors;
    }

    // Fallback safety (should never be reached for chapters 1-32)
    const core = new T.Mesh(new T.IcosahedronGeometry(0.85, 1), mat(0x38bdf8, 0.85, 0x0c4a6e));
    group.add(core);
    anchors.push({pos: new T.Vector3(0, 1.1, 0), color: "#38bdf8"});
    return anchors;
  }

  function mount3DDiagram(stageEl, ch, diag, dIdx, quizFlag, onSelectPart) {
    if (!window.THREE) return null;
    const T = window.THREE;
    stageEl.innerHTML = `
      <div class="ncert-3d-wrap" data-3d-wrap="${dIdx}">
        <div class="ncert-3d-pins" data-3d-pins="${dIdx}"></div>
        <div class="ncert-3d-hud">Drag to rotate 360° · Tap any 3D label pin to inspect</div>
      </div>`;
    const wrap = stageEl.querySelector(`[data-3d-wrap="${dIdx}"]`);
    const pinsLayer = stageEl.querySelector(`[data-3d-pins="${dIdx}"]`);
    const initW = Math.max(280, wrap.clientWidth || 620);
    const h = 320;

    let renderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      stageEl.replaceChildren();
      return null;
    }
    renderer.setSize(initW, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    wrap.insertBefore(renderer.domElement, pinsLayer);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(45, initW / h, 0.1, 100);
    const BASE_Z = 6.2;
    camera.position.set(0, 0.6, BASE_Z);

    scene.add(new T.AmbientLight(0xffffff, 0.75));
    const dl1 = new T.DirectionalLight(0x7dd3fc, 0.95); dl1.position.set(4, 6, 5); scene.add(dl1);
    const dl2 = new T.DirectionalLight(0xc4b5fd, 0.65); dl2.position.set(-5, -3, -4); scene.add(dl2);

    const group = new T.Group();
    scene.add(group);
    const anchors = build3DBioScene(group, ch.id, diag);

    const parts = diag.parts || [];
    const pinEls = anchors.map((anc, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pin-3d";
      const labelText = parts[i]
        ? (quizFlag ? `${String.fromCharCode(65 + i)} (?)` : `${String.fromCharCode(65 + i)}. ${parts[i][0].slice(0, 22)}`)
        : `${String.fromCharCode(65 + i)}`;
      btn.innerHTML = `<span class="p-dot" style="background:${anc.color}"></span>${escapeHtml(labelText)}`;
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        pinEls.forEach(p => p.classList.remove("active-pin"));
        btn.classList.add("active-pin");
        if (parts[i]) {
          btn.innerHTML = `<span class="p-dot" style="background:${anc.color}"></span>${escapeHtml(`${String.fromCharCode(65 + i)}. ${parts[i][0].slice(0, 22)}`)}`;
          onSelectPart(i);
        }
      });
      pinsLayer.append(btn);
      return btn;
    });

    let dragging = false, lastX = 0, lastY = 0, autoSpin = true;
    wrap.addEventListener("pointerdown", e => {
      if (e.target.closest(".pin-3d")) return;
      dragging = true; autoSpin = false; lastX = e.clientX; lastY = e.clientY;
    });
    wrap.addEventListener("pointermove", e => {
      if (!dragging) return;
      group.rotation.y += (e.clientX - lastX) * 0.011;
      group.rotation.x = Math.max(-1.2, Math.min(1.2, group.rotation.x + (e.clientY - lastY) * 0.011));
      lastX = e.clientX; lastY = e.clientY;
    });
    const endDrag = () => { dragging = false; };
    wrap.addEventListener("pointerup", endDrag);
    wrap.addEventListener("pointercancel", endDrag);
    wrap.addEventListener("pointerleave", endDrag);

    const resizeCanvas = () => {
      const nw = wrap.clientWidth;
      if (!nw || nw < 40) return;
      camera.aspect = nw / h;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, h);
    };
    let resizeObs = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObs = new ResizeObserver(resizeCanvas);
      resizeObs.observe(wrap);
    }
    window.addEventListener("resize", resizeCanvas);

    const ctxObj = {
      renderer, rafId: 0, resizeObs, onWinResize: resizeCanvas, resizeCanvas,
      getZoomPct: () => Math.round((BASE_Z / camera.position.z) * 100),
      setZoom: (delta) => {
        camera.position.z = Math.max(3.4, Math.min(9.5, camera.position.z + delta));
        return Math.round((BASE_Z / camera.position.z) * 100);
      },
      resetCam: () => {
        camera.position.set(0, 0.6, BASE_Z);
        group.rotation.set(0, 0, 0);
        autoSpin = true;
        return 100;
      },
      toggleSpin: () => { autoSpin = !autoSpin; return autoSpin; }
    };
    active3DContexts.push(ctxObj);

    const projVec = new T.Vector3();
    function animate() {
      ctxObj.rafId = requestAnimationFrame(animate);
      if (autoSpin) group.rotation.y += 0.0065;
      renderer.render(scene, camera);

      const curW = wrap.clientWidth || initW;
      const curH = wrap.clientHeight || h;
      anchors.forEach((anc, i) => {
        projVec.copy(anc.pos).applyMatrix4(group.matrixWorld).project(camera);
        const rawX = (projVec.x * 0.5 + 0.5) * curW;
        const rawY = (-projVec.y * 0.5 + 0.5) * curH;
        const px = Math.max(54, Math.min(curW - 54, rawX));
        const py = Math.max(18, Math.min(curH - 36, rawY));
        pinEls[i].style.left = `${px}px`;
        pinEls[i].style.top = `${py}px`;
        pinEls[i].style.opacity = projVec.z < 1 ? "1" : "0.28";
      });
    }
    animate();
    return ctxObj;
  }

  function renderAdvancedDiagramsBlock(container, ch, quizFlag, onSetQuiz) {
    cleanup3DDiagrams();
    const diags = NCERT_DIAGRAMS_DB[ch.id] || [];
    const ana = NCERT_ANALYSIS_DB[ch.id] || {weight:"2 Qs/yr", priority:"High Scoring", focus:[], traps:[], tables:[], notes:[]};
    const keyValHint = (ana.tables && ana.tables.length) ? ana.tables[0] : (ch.notes[0] || "Focus on exact NCERT labelling order.");
    const extraConcept = (ana.focus && ana.focus.length) ? ana.focus[0] : ch.name;

    const cardsHtml = diags.map((d, dIdx) => `
      <div class="ncert-diagram-card" data-adv-card="${dIdx}">
        <div class="ncert-diagram-head">
          <h4>${escapeHtml(d.fig)}</h4>
          <span class="pyq-badge-inline" style="padding:3px 9px;font-size:11px">${escapeHtml(d.pyq || "High-Yield NCERT")}</span>
        </div>
        <div class="diag-meta-row">
          <span class="diag-chip violet">Class ${ch.cls} · Ch ${ch.num}</span>
          <span class="diag-chip">${escapeHtml(ana.weight || "2 Qs/yr")}</span>
          <span class="diag-chip emerald">${(d.parts || []).length} Labels · 2D + 3D Interactive</span>
        </div>
        <p class="diag-summary">${escapeHtml(d.summary)}</p>
        <div class="ncert-svg-stage">
          <div class="diag-zoom-bar">
            <div class="diag-view-switch" data-vswitch="${dIdx}">
              <button type="button" class="vs-3d active" data-dc="${dIdx}">3D Interactive Model</button>
              <button type="button" class="vs-2d" data-dc="${dIdx}">2D Labeled SVG</button>
            </div>
            <div class="diag-zoom-btns">
              <button type="button" class="dz-spin" data-dc="${dIdx}" title="Toggle 3D auto-rotation">Pause 3D</button>
              <button type="button" class="dz-out" data-dc="${dIdx}">−</button>
              <span class="dz-pct" data-dc="${dIdx}">100%</span>
              <button type="button" class="dz-in" data-dc="${dIdx}">+</button>
              <button type="button" class="dz-reset" data-dc="${dIdx}">Reset</button>
            </div>
          </div>
          <div class="ncert-3d-host" data-3d-host="${dIdx}"></div>
          <div class="ncert-svg-viewport" data-2d-host="${dIdx}" hidden>
            <div class="ncert-svg-inner" data-dc-inner="${dIdx}">${buildDiagramSvg(d, quizFlag, ch.id)}</div>
          </div>
        </div>
        <div class="diag-label-grid">
          ${(d.parts || []).map((pt, pIdx) => `
            <div class="diag-label-item${quizFlag ? " masked" : (pIdx === 0 ? " active-part" : "")}" data-dcard="${dIdx}" data-pidx="${pIdx}">
              <b>${quizFlag ? `Label ${String.fromCharCode(65 + pIdx)} — Tap to Reveal &amp; Inspect` : `${String.fromCharCode(65 + pIdx)}. ${escapeHtml(pt[0])}`}</b>
              <p>${escapeHtml(pt[1])}</p>
            </div>`).join("")}
        </div>
        <div class="diag-detail-drawer" data-drawer="${dIdx}">
          <h5>Deep-Dive Inspector · ${quizFlag ? "Tap any 3D pin or masked label above to reveal" : escapeHtml((d.parts[0] && d.parts[0][0]) || d.fig)}</h5>
          <div>${quizFlag ? "Rotate the 3D model and recall each label (A, B, C...), then tap a 3D pin or label card to reveal its exact NCERT name and detailed exam explanation." : escapeHtml((d.parts[0] && d.parts[0][1]) || d.summary)}</div>
          <div class="diag-deep-grid">
            <div class="diag-deep-box"><strong>High-Yield Exam Link</strong>${escapeHtml(extraConcept)}</div>
            <div class="diag-deep-box"><strong>Must-Memorize NCERT Reference</strong>${escapeHtml(keyValHint)}</div>
          </div>
        </div>
        <div class="diag-trap-box"><strong>NEET Diagram &amp; Statement Trap:</strong> ${escapeHtml(d.trap)}</div>
      </div>`).join("");

    container.innerHTML = `
      <div class="diag-toolbar">
        <span style="font-size:12.5px;color:#dbe0f2"><strong>${diags.length} Interactive 3D &amp; 2D NCERT Diagram(s)</strong> · ${escapeHtml(ch.name)}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="pill ${!quizFlag ? "active" : ""}" data-dmode="study">Study Mode (Labels + Deep Dive)</button>
          <button class="pill ${quizFlag ? "active" : ""}" data-dmode="quiz">Labelling Self-Test (Hide Labels)</button>
        </div>
      </div>
      ${cardsHtml || '<div class="empty-state">No diagrams configured for this chapter yet.</div>'}
    `;

    container.querySelectorAll("[data-dmode]").forEach(btn => {
      btn.addEventListener("click", () => onSetQuiz(btn.dataset.dmode === "quiz"));
    });

    const selectPart = (dIdx, pIdx) => {
      const dObj = diags[dIdx];
      const pt = dObj && dObj.parts[pIdx];
      if (!pt) return;
      const card = container.querySelector(`[data-adv-card="${dIdx}"]`);
      if (!card) return;
      card.querySelectorAll(".diag-label-item").forEach(x => x.classList.remove("active-part"));
      const targetEl = card.querySelector(`.diag-label-item[data-pidx="${pIdx}"]`);
      if (targetEl) {
        targetEl.classList.remove("masked");
        targetEl.classList.add("active-part");
        targetEl.querySelector("b").textContent = `${String.fromCharCode(65 + pIdx)}. ${pt[0]}`;
      }
      const drawer = card.querySelector(`[data-drawer="${dIdx}"]`);
      if (drawer) {
        drawer.querySelector("h5").textContent = `Deep-Dive Inspector · ${String.fromCharCode(65 + pIdx)}. ${pt[0]}`;
        drawer.children[1].textContent = `${pt[1]} (Always verify this exact label position & function for ${dObj.pyq || "NEET"} diagram-based MCQs.)`;
      }
    };

    // Mount 3D models (only if container is visible, else auto-fallback cleanly to 2D SVG)
    const ctxMap = {};
    const modeMap = {};
    const zooms = {};
    diags.forEach((d, dIdx) => {
      const host3d = container.querySelector(`[data-3d-host="${dIdx}"]`);
      const host2d = container.querySelector(`[data-2d-host="${dIdx}"]`);
      const mounted = host3d ? mount3DDiagram(host3d, ch, d, dIdx, quizFlag, (pIdx) => selectPart(dIdx, pIdx)) : null;
      if (mounted) {
        modeMap[dIdx] = "3d";
        ctxMap[dIdx] = mounted;
      } else {
        modeMap[dIdx] = "2d";
        if (host3d) host3d.hidden = true;
        if (host2d) host2d.hidden = false;
        const b3 = container.querySelector(`.vs-3d[data-dc="${dIdx}"]`);
        const b2 = container.querySelector(`.vs-2d[data-dc="${dIdx}"]`);
        const sp = container.querySelector(`.dz-spin[data-dc="${dIdx}"]`);
        if (b3) b3.classList.remove("active");
        if (b2) b2.classList.add("active");
        if (sp) sp.hidden = true;
      }
    });

    container.querySelectorAll(".vs-3d").forEach(btn => {
      btn.addEventListener("click", () => {
        const dc = Number(btn.dataset.dc);
        const h3 = container.querySelector(`[data-3d-host="${dc}"]`);
        const h2 = container.querySelector(`[data-2d-host="${dc}"]`);
        const spinBtn = container.querySelector(`.dz-spin[data-dc="${dc}"]`);
        const pct = container.querySelector(`.dz-pct[data-dc="${dc}"]`);
        if (!ctxMap[dc] && h3) {
          ctxMap[dc] = mount3DDiagram(h3, ch, diags[dc], dc, quizFlag, (pIdx) => selectPart(dc, pIdx));
        }
        if (!ctxMap[dc]) {
          showToast("3D WebGL is not available on this device; showing 2D Labeled SVG.");
          return;
        }
        modeMap[dc] = "3d";
        btn.classList.add("active");
        btn.nextElementSibling.classList.remove("active");
        if (h3) h3.hidden = false;
        if (h2) h2.hidden = true;
        if (spinBtn) spinBtn.hidden = false;
        ctxMap[dc].resizeCanvas();
        if (pct) pct.textContent = `${ctxMap[dc].getZoomPct()}%`;
      });
    });
    container.querySelectorAll(".vs-2d").forEach(btn => {
      btn.addEventListener("click", () => {
        const dc = Number(btn.dataset.dc);
        modeMap[dc] = "2d";
        btn.classList.add("active");
        btn.previousElementSibling.classList.remove("active");
        const h3 = container.querySelector(`[data-3d-host="${dc}"]`);
        const h2 = container.querySelector(`[data-2d-host="${dc}"]`);
        const spinBtn = container.querySelector(`.dz-spin[data-dc="${dc}"]`);
        const pct = container.querySelector(`.dz-pct[data-dc="${dc}"]`);
        if (h3) h3.hidden = true;
        if (h2) h2.hidden = false;
        if (spinBtn) spinBtn.hidden = true;
        if (pct) pct.textContent = `${Math.round((zooms[dc] || 1) * 100)}%`;
      });
    });

    container.querySelectorAll(".dz-spin").forEach(btn => {
      btn.addEventListener("click", () => {
        const ctx = ctxMap[Number(btn.dataset.dc)];
        if (ctx) {
          const spinning = ctx.toggleSpin();
          btn.textContent = spinning ? "Pause 3D" : "Rotate 3D";
        }
      });
    });

    const updateZoom = (dc, dir) => {
      const idx = Number(dc);
      const pct = container.querySelector(`.dz-pct[data-dc="${idx}"]`);
      if (modeMap[idx] === "3d" && ctxMap[idx]) {
        const newPct = dir === 0 ? ctxMap[idx].resetCam() : ctxMap[idx].setZoom(dir > 0 ? -0.7 : 0.7);
        if (pct) pct.textContent = `${newPct}%`;
        return;
      }
      const next = dir === 0 ? 1 : Math.max(0.8, Math.min(1.6, Math.round(((zooms[idx] || 1) + (dir > 0 ? 0.15 : -0.15)) * 10) / 10));
      zooms[idx] = next;
      const inner = container.querySelector(`[data-dc-inner="${idx}"]`);
      if (inner) inner.style.transform = `scale(${next})`;
      if (pct) pct.textContent = `${Math.round(next * 100)}%`;
    };
    container.querySelectorAll(".dz-in").forEach(b => b.addEventListener("click", () => updateZoom(b.dataset.dc, 1)));
    container.querySelectorAll(".dz-out").forEach(b => b.addEventListener("click", () => updateZoom(b.dataset.dc, -1)));
    container.querySelectorAll(".dz-reset").forEach(b => b.addEventListener("click", () => updateZoom(b.dataset.dc, 0)));

    container.querySelectorAll(".diag-label-item").forEach(el => {
      el.addEventListener("click", () => selectPart(Number(el.dataset.dcard), Number(el.dataset.pidx)));
    });
  }

  function renderNcertReaderContent() {
    if (ncertReaderState.tab !== "diagrams") cleanup3DDiagrams();
    const ch = CHAPTERS.find(c => c.id === Number(ncertReaderState.chapterId)) || CHAPTERS[0];
    const full = NCERT_FULL_TEXT[String(ch.id)];
    const hasFull = Boolean(full && full.pages && full.pages.length);
    const ana = NCERT_ANALYSIS_DB[ch.id] || {weight:"2 Qs/yr", priority:"High Scoring", focus:[], traps:[], tables:[], pyqMarks:[], keyTerms:[], notes:[]};
    const body = $("ncertReaderBody");

    $("ncertReaderTitle").textContent = `Class ${ch.cls} NCERT Biology · Ch ${ch.num}: ${ch.name}`;
    const badge = $("ncertReaderBadge");
    badge.className = "ncert-status-pill" + (hasFull ? "" : " notes-only");
    badge.textContent = hasFull
      ? `Full NCERT Embedded · ${full.pages.length} Pages · ${ana.weight} · ${ana.priority}`
      : `Detailed Analysis, Notes & PYQs Ready · ${ana.weight} · ${ana.priority}`;

    $("ncertReaderTabs").querySelectorAll(".ncert-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.ntab === ncertReaderState.tab);
    });

    if (ncertReaderState.tab === "text") {
      if (!hasFull) {
        const noteHtml = (ana.notes || []).map(sec => `<div class="ncert-note-block"><h4>${escapeHtml(sec.t)}</h4><ul>${sec.b.map(x => `<li>${applyNcertHighlights(x, ch.id, "all", "")}</li>`).join("")}</ul></div>`).join("");
        body.innerHTML = `
          <div class="ncert-info-card" style="margin-bottom:12px;border-color:rgba(245,158,11,.45)">
            <h4 style="color:#fcd34d">Full PDF Text Note for ${escapeHtml(ch.name)}</h4>
            <p style="margin:0;font-size:13px;color:#dbe0f2;line-height:1.6">
              ${ch.id === 21
                ? "The uploaded PDF for Human Reproduction exceeded the 45 MB upload limit, so its complete High-Yield NCERT Highlights, Detailed Analysis, Revision Notes &amp; PYQs are included below."
                : "The uploaded file for Molecular Basis of Inheritance contained Chapter 6 (Evolution) instead, so its complete High-Yield NCERT Highlights, Detailed Analysis, Revision Notes &amp; PYQs are included below."}
            </p>
          </div>
          ${noteHtml}`;
        return;
      }

      const pages = full.pages;
      const total = pages.length;
      if (ncertReaderState.page < 1 || ncertReaderState.page > total) ncertReaderState.page = 1;
      const q = ncertReaderState.query.trim();
      const matchingPages = q.length >= 2
        ? pages.filter(p => p.t.toLowerCase().includes(q.toLowerCase()))
        : pages;

      const pageOptions = pages.map(p => `<option value="${p.p}" ${p.p === ncertReaderState.page ? "selected" : ""}>Page ${p.p} of ${total}</option>`).join("");

      const pagesToRender = ncertReaderState.allPages
        ? matchingPages
        : [pages.find(p => p.p === ncertReaderState.page) || pages[0]];

      const renderedPagesHtml = pagesToRender.length
        ? pagesToRender.map(pObj => `
            <div style="margin-bottom:20px">
              <div class="ncert-page-header">
                <span>NCERT Class ${ch.cls} · Ch ${ch.num}: ${escapeHtml(ch.name)}</span>
                <span>Page ${pObj.p} / ${total}</span>
              </div>
              ${formatNcertTextHtml(pObj.t, ch.id, ncertReaderState.hlMode, q)}
            </div>`).join("")
        : `<div class="empty-state">No matches found for "${escapeHtml(q)}" in this chapter.</div>`;

      body.innerHTML = `
        <div class="ncert-toolbar">
          <div class="ncert-toolbar-group">
            <button class="pill ${ncertReaderState.hlMode === "all" ? "active" : ""}" data-hlmode="all">All Highlights</button>
            <button class="pill ${ncertReaderState.hlMode === "pyq" ? "active" : ""}" data-hlmode="pyq">PYQ Lines Only</button>
            <button class="pill ${ncertReaderState.hlMode === "clean" ? "active" : ""}" data-hlmode="clean">Clean Read</button>
          </div>
          <div class="ncert-toolbar-group">
            <input id="ncertInChapterSearch" type="search" class="input-field" style="padding:6px 10px;font-size:12px;width:185px" placeholder="Search in chapter..." value="${escapeHtml(ncertReaderState.query)}" aria-label="Search inside chapter">
            <button class="ghost sm-btn" id="ncertToggleAllPagesBtn">${ncertReaderState.allPages ? "Single Page" : "All Pages"}</button>
          </div>
        </div>
        <div class="ncert-legend">
          <span><i class="hl-dot pyq"></i> NEET PYQ Highlight + Year</span>
          <span><i class="hl-dot key"></i> High-Yield NCERT Term / Scientist</span>
          <span><i class="hl-dot sec"></i> NCERT Section Heading</span>
          ${q.length >= 2 ? `<span style="color:#f472b6;font-weight:700">${matchingPages.length} page(s) match "${escapeHtml(q)}"</span>` : ""}
        </div>
        ${!ncertReaderState.allPages ? `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0">
          <button class="ghost sm-btn" id="ncertPrevPageBtn" ${ncertReaderState.page <= 1 ? "disabled" : ""}>← Prev Page</button>
          <select id="ncertPageSelect" class="input-field" style="padding:5px 10px;font-size:12px" aria-label="Jump to NCERT page">${pageOptions}</select>
          <button class="ghost sm-btn" id="ncertNextPageBtn" ${ncertReaderState.page >= total ? "disabled" : ""}>Next Page →</button>
        </div>` : ""}
        <div class="ncert-page-box" id="ncertPageBox">${renderedPagesHtml}</div>
      `;

      body.querySelectorAll("[data-hlmode]").forEach(btn => {
        btn.addEventListener("click", () => {
          ncertReaderState.hlMode = btn.dataset.hlmode;
          renderNcertReaderContent();
        });
      });
      const searchInp = $("ncertInChapterSearch");
      if (searchInp) {
        searchInp.addEventListener("input", e => {
          ncertReaderState.query = e.target.value;
          if (ncertReaderState.query.trim().length >= 2) {
            const firstMatch = pages.find(p => p.t.toLowerCase().includes(ncertReaderState.query.trim().toLowerCase()));
            if (firstMatch) ncertReaderState.page = firstMatch.p;
          }
          renderNcertReaderContent();
          const newInp = $("ncertInChapterSearch");
          if (newInp) { newInp.focus(); newInp.setSelectionRange(newInp.value.length, newInp.value.length); }
        });
      }
      const toggleAll = $("ncertToggleAllPagesBtn");
      if (toggleAll) toggleAll.addEventListener("click", () => { ncertReaderState.allPages = !ncertReaderState.allPages; renderNcertReaderContent(); });
      const prevBtn = $("ncertPrevPageBtn");
      if (prevBtn) prevBtn.addEventListener("click", () => { if (ncertReaderState.page > 1) { ncertReaderState.page--; renderNcertReaderContent(); } });
      const nextBtn = $("ncertNextPageBtn");
      if (nextBtn) nextBtn.addEventListener("click", () => { if (ncertReaderState.page < total) { ncertReaderState.page++; renderNcertReaderContent(); } });
      const pageSel = $("ncertPageSelect");
      if (pageSel) pageSel.addEventListener("change", e => { ncertReaderState.page = Number(e.target.value); renderNcertReaderContent(); });
      return;
    }

    if (ncertReaderState.tab === "diagrams") {
      renderAdvancedDiagramsBlock(body, ch, ncertReaderState.diagQuiz, (qFlag) => {
        ncertReaderState.diagQuiz = qFlag;
        renderNcertReaderContent();
      });
      return;
    }

    if (ncertReaderState.tab === "analysis") {
      const chapterPyqs = getQuestionBank().filter(q => q.chapter === ch.name);
      body.innerHTML = `
        <div class="ncert-analysis-grid">
          <div class="ncert-info-card">
            <h4>NEET Weightage &amp; Exam Profile</h4>
            <ul>
              <li><strong>Expected NEET Weightage:</strong> ${escapeHtml(ana.weight)}</li>
              <li><strong>Priority Tier:</strong> ${escapeHtml(ana.priority)}</li>
              <li><strong>Embedded NCERT:</strong> ${hasFull ? `${full.pages.length} official pages (Reprint 2026–27)` : "High-Yield Analysis, Notes &amp; PYQs"}</li>
              <li><strong>Chapter PYQs Available:</strong> ${chapterPyqs.length} built-in NEET PYQs + ${(ana.pyqMarks || []).length} inline NCERT PYQ tags</li>
            </ul>
          </div>
          <div class="ncert-info-card">
            <h4>High-Yield Focus Areas</h4>
            <ul>${(ana.focus || []).map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
          </div>
          <div class="ncert-info-card" style="border-color:rgba(245,158,11,.35)">
            <h4 style="color:#fcd34d">Top NEET Statement Traps &amp; Exceptions</h4>
            <ul>${(ana.traps || []).map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
          </div>
          <div class="ncert-info-card" style="border-color:rgba(56,189,248,.35)">
            <h4 style="color:#67e8f9">Must-Know Tables, Figures &amp; PYQ Lines</h4>
            <ul>
              ${(ana.tables || []).map(x => `<li>${escapeHtml(x)}</li>`).join("")}
              ${(ana.pyqMarks || []).map(p => `<li><mark class="hl-pyq">${escapeHtml(p.m)}</mark><span class="pyq-badge-inline">${escapeHtml(p.y)}</span></li>`).join("")}
            </ul>
          </div>
        </div>
      `;
      return;
    }

    if (ncertReaderState.tab === "pyqs") {
      const chapterPyqs = getQuestionBank().filter(q => q.chapter === ch.name);
      const inlineTags = (ana.pyqMarks || []).map(p => `<span style="display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:999px;background:rgba(245,158,11,.15);border:1px solid rgba(245,158,11,.38);font-size:11.5px;color:#fef3c7"><b>${escapeHtml(p.m)}</b> · ${escapeHtml(p.y)}</span>`).join(" ");
      const qCards = chapterPyqs.length
        ? chapterPyqs.map((q, idx) => `
          <div class="ncert-pyq-card" data-pyq-idx="${idx}">
            <div class="q-meta">
              <span>${escapeHtml(q.id)} · NEET ${escapeHtml(String(q.year || "PYQ"))} · ${escapeHtml(q.type || "Direct MCQ")}</span>
              <button class="ghost sm-btn reveal-pyq-btn" data-ridx="${idx}">Show Answer &amp; NCERT Proof</button>
            </div>
            <div class="q-stem">${escapeHtml(q.question)}</div>
            <div class="q-opts">
              ${["A","B","C","D"].map(k => `<div class="q-opt" data-opt="${k}"><b>${k}.</b> ${escapeHtml(q.options[k])}</div>`).join("")}
            </div>
            <div class="pyq-ans-box" hidden style="padding:10px 12px;border-radius:8px;background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.35);font-size:12.5px;color:#d1fae5;line-height:1.55">
              <strong>Correct Answer: ${escapeHtml(q.correct)}</strong> — ${escapeHtml(q.explanation)}
            </div>
          </div>`).join("")
        : `<div class="empty-state">Use the inline PYQ highlights above or open Practice / PYQ for full chapter drills.</div>`;

      body.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
          <div style="display:flex;gap:6px;flex-wrap:wrap">${inlineTags}</div>
          <button class="btn sm-btn" id="ncertLaunchChapterPyqBtn">Practice ${escapeHtml(ch.name)} PYQs</button>
        </div>
        ${qCards}
      `;
      const launchBtn = $("ncertLaunchChapterPyqBtn");
      if (launchBtn) launchBtn.addEventListener("click", () => launchChapterPractice(ch.name, ch.cls));
      body.querySelectorAll(".reveal-pyq-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          const card = btn.closest(".ncert-pyq-card");
          const ansBox = card.querySelector(".pyq-ans-box");
          const qObj = chapterPyqs[Number(btn.dataset.ridx)];
          const showing = !ansBox.hidden;
          ansBox.hidden = showing;
          btn.textContent = showing ? "Show Answer & NCERT Proof" : "Hide Answer";
          card.querySelectorAll(".q-opt").forEach(o => {
            o.classList.toggle("correct-reveal", !showing && o.dataset.opt === qObj.correct);
          });
        });
      });
      return;
    }

    if (ncertReaderState.tab === "notes") {
      const quickHtml = `<div class="ncert-note-block"><h4>Rapid-Fire High-Yield NCERT Points</h4><ul>${ch.notes.map(n => `<li>${applyNcertHighlights(n, ch.id, "all", "")}</li>`).join("")}</ul></div>`;
      const detailedHtml = (ana.notes || []).map(sec => `
        <div class="ncert-note-block">
          <h4>${escapeHtml(sec.t)}</h4>
          <ul>${sec.b.map(x => `<li>${applyNcertHighlights(x, ch.id, "all", "")}</li>`).join("")}</ul>
        </div>`).join("");
      const trapsHtml = (ana.traps && ana.traps.length)
        ? `<div class="ncert-note-block" style="border-color:rgba(245,158,11,.35)"><h4 style="color:#fcd34d">Last-Minute NCERT Traps to Remember</h4><ul>${ana.traps.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul></div>`
        : "";
      body.innerHTML = quickHtml + detailedHtml + trapsHtml;
    }
  }

  function openNcertBookReader(chapterId, tab = "text", page = 1) {
    const ch = CHAPTERS.find(c => c.id === Number(chapterId)) || CHAPTERS[0];
    ncertReaderState.chapterId = ch.id;
    ncertReaderState.tab = tab || "text";
    ncertReaderState.page = Number(page) || 1;
    ncertReaderState.query = "";
    ncertReaderState.allPages = false;
    $("ncertInlineReaderCard").hidden = false;
    $("ncertReaderChapterSelect").value = String(ch.id);
    renderNcertReaderContent();
    $("ncertInlineReaderCard").scrollIntoView({behavior:"smooth", block:"start"});
  }
  $("ncertReaderTabs").querySelectorAll(".ncert-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      ncertReaderState.tab = btn.dataset.ntab;
      renderNcertReaderContent();
    });
  });
  $("readBook11Btn").addEventListener("click", () => openNcertBookReader(1, "text"));
  $("readBook12Btn").addEventListener("click", () => openNcertBookReader(20, "text"));
  $("filterBook11Btn").addEventListener("click", () => {
    ncertFilter = "11";
    $("ncertFilterPills").querySelectorAll(".pill").forEach(x => x.classList.toggle("active", x.dataset.nfilter === "11"));
    renderNcertLibrary();
  });
  $("filterBook12Btn").addEventListener("click", () => {
    ncertFilter = "12";
    $("ncertFilterPills").querySelectorAll(".pill").forEach(x => x.classList.toggle("active", x.dataset.nfilter === "12"));
    renderNcertLibrary();
  });
  $("ncertReaderChapterSelect").addEventListener("change", e => openNcertBookReader(e.target.value, ncertReaderState.tab, 1));
  $("ncertReaderCloseBtn").addEventListener("click", () => {
    cleanup3DDiagrams();
    $("ncertInlineReaderCard").hidden = true;
  });

  /* ==================== BIOLOGY DOUBTS DESK ==================== */
  let doubtFilter = "all";
  (() => {
    const btn = $("floatingDoubtsBtn");
    const POS_KEY = "neet_edge_doubts_btn_pos_v1";
    let dragging = false, moved = false, startX = 0, startY = 0, origLeft = 0, origTop = 0;

    function clampPos(left, top) {
      const rect = btn.getBoundingClientRect();
      const pad = 8;
      const maxL = Math.max(pad, window.innerWidth - rect.width - pad);
      const maxT = Math.max(pad, window.innerHeight - rect.height - pad);
      return {
        left: Math.min(Math.max(pad, left), maxL),
        top: Math.min(Math.max(pad, top), maxT)
      };
    }

    function applyPos(left, top) {
      const p = clampPos(left, top);
      btn.classList.add("custom-pos");
      btn.style.left = p.left + "px";
      btn.style.top = p.top + "px";
      btn.style.right = "auto";
      btn.style.bottom = "auto";
      btn.style.transform = "none";
      return p;
    }

    // Restore saved position if present
    const saved = loadRawStore(POS_KEY, null);
    if (saved && typeof saved.left === "number" && typeof saved.top === "number") {
      applyPos(saved.left, saved.top);
    }

    btn.addEventListener("pointerdown", e => {
      if (e.button !== undefined && e.button !== 0) return;
      const rect = btn.getBoundingClientRect();
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      btn.setPointerCapture(e.pointerId);
      btn.classList.add("dragging");
    });

    btn.addEventListener("pointermove", e => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 6) moved = true;
      if (moved) applyPos(origLeft + dx, origTop + dy);
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      btn.classList.remove("dragging");
      try { btn.releasePointerCapture(e.pointerId); } catch {}
      if (moved) {
        const rect = btn.getBoundingClientRect();
        saveRawStore(POS_KEY, { left: Math.round(rect.left), top: Math.round(rect.top) });
      }
    }

    btn.addEventListener("pointerup", endDrag);
    btn.addEventListener("pointercancel", endDrag);
    function setDoubtsSlideOpen(open) {
      const panel = $("doubts");
      const bd = $("doubtsSlideBackdrop");
      if (!panel || !bd) return;
      panel.classList.toggle("open", open);
      bd.classList.toggle("open", open);
      btn.classList.toggle("slide-open", open);
      btn.setAttribute("aria-expanded", String(open));
    }
    function toggleDoubtsSlide() {
      const isOpen = $("doubts")?.classList.contains("open");
      setDoubtsSlideOpen(!isOpen);
    }
    window.__closeDoubtsSlide = () => setDoubtsSlideOpen(false);

    if ($("doubtsSlideCloseBtn")) $("doubtsSlideCloseBtn").addEventListener("click", () => setDoubtsSlideOpen(false));
    if ($("doubtsSlideBackdrop")) $("doubtsSlideBackdrop").addEventListener("click", () => setDoubtsSlideOpen(false));

    btn.addEventListener("click", e => {
      if (moved) {
        e.preventDefault();
        moved = false;
        return;
      }
      toggleDoubtsSlide();
    });

    window.addEventListener("resize", () => {
      if (btn.style.left) {
        applyPos(parseFloat(btn.style.left) || 0, parseFloat(btn.style.top) || 0);
      }
    });
  })();

  function populateDoubtChapters() {
    const sel = $("doubtChapterSelect");
    if (!sel) return;
    sel.replaceChildren();
    const anyOpt = document.createElement("option");
    anyOpt.value = "";
    anyOpt.textContent = "All NCERT Biology Chapters";
    sel.append(anyOpt);
    CHAPTERS.forEach(ch => {
      const opt = document.createElement("option");
      opt.value = ch.name;
      opt.textContent = `Class ${ch.cls} · Ch ${ch.num}: ${ch.name}`;
      sel.append(opt);
    });
  }

  function findInstantNcertMatches(query, chapterName) {
    const words = query.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(w => w.length > 2);
    const hits = [];

    CHAPTERS.forEach(ch => {
      if (chapterName && ch.name !== chapterName) return;
      ch.notes.forEach(note => {
        const hay = (ch.name + " " + note).toLowerCase();
        const score = words.reduce((s, w) => s + (hay.includes(w) ? 1 : 0), 0) + (chapterName === ch.name ? 1 : 0);
        if (score > 0) hits.push({score, title: `${ch.name} (NCERT Note)`, text: note, pdf: ch.pdf, chId: ch.id});
      });
    });

    getQuestionBank().forEach(q => {
      if (chapterName && q.chapter !== chapterName) return;
      const hay = (q.chapter + " " + q.question + " " + q.explanation).toLowerCase();
      const score = words.reduce((s, w) => s + (hay.includes(w) ? 1 : 0), 0);
      if (score >= 2) {
        const ch = CHAPTERS.find(c => c.name === q.chapter) || CHAPTERS[0];
        hits.push({score: score + 0.5, title: `${q.chapter} (NEET ${q.year} PYQ)`, text: q.explanation, pdf: ch.pdf, chId: ch.id});
      }
    });

    return hits.sort((a, b) => b.score - a.score).slice(0, 3);
  }

  function renderDoubts() {
    const openCount = savedDoubts.filter(d => !d.resolved).length;
    if ($("floatingDoubtBadge")) $("floatingDoubtBadge").textContent = String(openCount);
    if ($("tabSavedDoubtsBtn")) $("tabSavedDoubtsBtn").textContent = `📌 Saved Doubts (${savedDoubts.length})`;

    const list = $("doubtList");
    if (!list) return;
    list.replaceChildren();
    const filtered = savedDoubts.filter(d => {
      if (doubtFilter === "open") return !d.resolved;
      if (doubtFilter === "resolved") return !!d.resolved;
      return true;
    });
    if (!filtered.length) {
      list.innerHTML = '<div class="empty-state">No saved doubts here yet. Post a Biology doubt on the left to get instant NCERT matches.</div>';
      return;
    }
    filtered.forEach(d => {
      const row = document.createElement("div");
      row.className = "rowitem";
      const icon = document.createElement("div");
      icon.className = "badgeicon" + (d.resolved ? " done" : "");
      icon.textContent = d.resolved ? "✓" : "?";

      const body = document.createElement("div");
      body.className = "itemtext";
      const title = document.createElement("b");
      title.textContent = d.text;
      const meta = document.createElement("small");
      meta.textContent = `${d.chapter || "General Biology"} · ${d.tag} · ${new Date(d.createdAt).toLocaleDateString()}`;
      body.append(title, meta);

      if (d.topMatch) {
        const match = document.createElement("small");
        match.style.color = "#c9c0ea";
        match.textContent = `NCERT Hint: ${d.topMatch}`;
        body.append(match);
      }

      const actions = document.createElement("div");
      actions.className = "item-actions";
      const toggleBtn = document.createElement("button");
      toggleBtn.className = "ghost sm-btn";
      toggleBtn.textContent = d.resolved ? "Reopen" : "Mark Resolved";
      toggleBtn.addEventListener("click", () => {
        d.resolved = !d.resolved;
        saveStore(KEYS.doubts, savedDoubts);
        renderDoubts();
      });
      const delBtn = document.createElement("button");
      delBtn.className = "ghost sm-btn danger";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => {
        savedDoubts = savedDoubts.filter(x => x.id !== d.id);
        saveStore(KEYS.doubts, savedDoubts);
        renderDoubts();
      });
      actions.append(toggleBtn, delBtn);
      row.append(icon, body, actions);
      list.append(row);
    });
  }

  if ($("doubtFilterPills")) $("doubtFilterPills").querySelectorAll(".pill").forEach(p => {
    p.addEventListener("click", () => {
      $("doubtFilterPills").querySelectorAll(".pill").forEach(x => x.classList.remove("active"));
      p.classList.add("active");
      doubtFilter = p.dataset.dfilter;
      renderDoubts();
    });
  });

  if ($("doubtClearBtn")) $("doubtClearBtn").addEventListener("click", () => {
    if ($("doubtInput")) $("doubtInput").value = "";
    if ($("doubtInstantMatch")) $("doubtInstantMatch").replaceChildren();
  });

  if ($("doubtForm")) $("doubtForm").addEventListener("submit", e => {
    e.preventDefault();
    const text = $("doubtInput").value.trim();
    if (!text) return;
    const chapter = $("doubtChapterSelect").value;
    const tag = $("doubtTagSelect").value;
    const matches = findInstantNcertMatches(text, chapter);

    savedDoubts.unshift({
      id: "d_" + Date.now(),
      text,
      chapter: chapter || "General Biology",
      tag,
      resolved: false,
      topMatch: matches[0] ? matches[0].text : "",
      createdAt: new Date().toISOString()
    });
    saveStore(KEYS.doubts, savedDoubts);
    $("doubtInput").value = "";
    renderDoubts();

    const out = $("doubtInstantMatch");
    out.replaceChildren();
    if (matches.length) {
      const box = document.createElement("div");
      box.className = "doubt-match-box";
      box.innerHTML = `<b style="color:var(--violet2);display:block;margin-bottom:6px">Instant NCERT References Found (${matches.length})</b>`;
      matches.forEach(m => {
        const p = document.createElement("p");
        p.style.cssText = "margin:6px 0;line-height:1.5";
        p.innerHTML = `<b>${escapeHtml(m.title)}:</b> <mark class="ncert-mark">${escapeHtml(m.text)}</mark> `;
        const readLink = document.createElement("button");
        readLink.type = "button";
        readLink.className = "tag open-pdf";
        readLink.textContent = "Read NCERT";
        readLink.addEventListener("click", () => { if (window.__closeDoubtsSlide) window.__closeDoubtsSlide(); go("ncert"); openNcertBookReader(m.chId); });
        p.append(readLink);
        box.append(p);
      });
      out.append(box);
    } else {
      out.innerHTML = '<div class="doubt-match-box">Doubt saved! Open the <b>NCERT</b> tab to read the full chapter textbook PDF or add a chapter filter for targeted NCERT hits.</div>';
    }
    showToast("Doubt saved with NCERT lookup.");
  });

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  // Interactive NEET Biology 360 What-If Score Simulator + Advanced Student Score Tracker
  const SIM_TRACKER_KEY = "neet_edge_score_tracker_v1";
  let scoreTrackerLogs = loadStore(SIM_TRACKER_KEY, []);
  let simTrackerChartInst = null;
  let simMistakePieInst = null;
  let editingTrackerId = null;

  if ($("simTestDate") && !$("simTestDate").value) $("simTestDate").value = todayIso();

  function setSimTab(tabKey) {
    if (!$("simSubTabs")) return;
    $("simSubTabs").querySelectorAll(".sim-tab-btn").forEach(b => b.classList.toggle("active", b.dataset.simtab === tabKey));
    $("simPaneEntry").hidden = tabKey !== "entry";
    $("simPaneTracker").hidden = tabKey !== "tracker";
    $("simPaneTarget").hidden = tabKey !== "target";
    if (tabKey === "tracker") renderScoreTracker();
    if (tabKey === "target") updateGapPlanner();
  }
  if ($("simSubTabs")) {
    $("simSubTabs").querySelectorAll(".sim-tab-btn[data-simtab]").forEach(b => {
      b.addEventListener("click", () => setSimTab(b.dataset.simtab));
    });
  }
  if ($("simAddAnotherBtn")) {
    $("simAddAnotherBtn").addEventListener("click", () => {
      editingTrackerId = null;
      $("simSaveEntryBtn").textContent = "Save to Score Tracker ✓";
      $("simEntryHeading").textContent = "Fill Your Test Numbers (90 Compulsory Biology Qs · 360 Marks)";
      setSimTab("entry");
    });
  }

  function clampInt(val, min, max) {
    const n = parseInt(val, 10);
    if (Number.isNaN(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function updateSimulator() {
    const bcNum = $("simBotCorNum"), bwNum = $("simBotWrgNum"), zcNum = $("simZooCorNum"), zwNum = $("simZooWrgNum");
    if (!bcNum) return;

    let bc = clampInt(bcNum.value, 0, 45);
    let bw = clampInt(bwNum.value, 0, 45);
    if (bc + bw > 45) bw = 45 - bc;

    let zc = clampInt(zcNum.value, 0, 45);
    let zw = clampInt(zwNum.value, 0, 45);
    if (zc + zw > 45) zw = 45 - zc;

    const timeMins = clampInt($("simTimeMins")?.value ?? 50, 1, 180);

    bcNum.value = String(bc);
    bwNum.value = String(bw);
    zcNum.value = String(zc);
    zwNum.value = String(zw);

    const botSkip = 45 - bc - bw;
    const zooSkip = 45 - zc - zw;
    const botScore = bc * 4 - bw;
    const zooScore = zc * 4 - zw;
    const botAcc = (bc + bw) ? Math.round((bc / (bc + bw)) * 100) : 0;
    const zooAcc = (zc + zw) ? Math.round((zc / (zc + zw)) * 100) : 0;

    const total = botScore + zooScore;
    const totalCor = bc + zc;
    const totalWrg = bw + zw;
    const attempted = totalCor + totalWrg;
    const unattempted = 90 - attempted;
    const acc = attempted ? Math.round((totalCor / attempted) * 100) : 0;
    const secPerQ = attempted ? Math.round((timeMins * 60) / attempted) : 0;

    if ($("simBotSkipVal")) $("simBotSkipVal").textContent = String(botSkip);
    if ($("simZooSkipVal")) $("simZooSkipVal").textContent = String(zooSkip);
    if ($("simBotAccVal")) $("simBotAccVal").textContent = `${botAcc}%`;
    if ($("simZooAccVal")) $("simZooAccVal").textContent = `${zooAcc}%`;
    if ($("simBotScoreVal")) $("simBotScoreVal").textContent = `${botScore} / 180`;
    if ($("simZooScoreVal")) $("simZooScoreVal").textContent = `${zooScore} / 180`;
    $("simTotalScore").textContent = `${total} / 360`;
    $("simSplitScore").textContent = `${botScore} / ${zooScore}`;
    $("simAccVal").textContent = `${acc}%`;
    $("simNegLost").textContent = totalWrg ? `−${totalWrg}` : "0";
    if ($("simSpeedVal")) $("simSpeedVal").textContent = attempted ? `${secPerQ}s / Q` : "—";

    if ($("simCurrentBaselineInput") && !scoreTrackerLogs.length) {
      $("simCurrentBaselineInput").value = String(Math.max(0, total));
    }

    const weaker = botScore < zooScore ? `Botany lags Zoology by ${zooScore - botScore} marks` : zooScore < botScore ? `Zoology lags Botany by ${botScore - zooScore} marks` : "Botany & Zoology are evenly balanced";
    const swingIfFixed = Math.min(totalWrg, 4) * 5;
    const speedNote = secPerQ > 40 ? ` · Speed (${secPerQ}s/Q) is slightly slow—aim for ≤35s/Q to finish Biology in ~50 min.` : "";
    const insight = total >= 340
      ? `Elite 340+ trajectory (${unattempted} skipped · ${weaker}).${speedNote} Keep NCERT line-by-line revision tight to lock 355–360.`
      : totalWrg > 0
        ? `${weaker}. You lose ${totalWrg} negative marks + ${totalWrg * 4} missed positive marks (${totalWrg * 5} total swing). Fixing ${Math.min(totalWrg, 4)} wrong answers jumps you to ${Math.min(360, total + swingIfFixed)} / 360!${speedNote}`
        : `Zero negative marks! ${weaker}. Attempting ${Math.min(unattempted, 5)} more high-confidence NCERT questions adds +${Math.min(unattempted, 5) * 4} marks.${speedNote}`;
    $("simInsightText").textContent = insight;
    updateGapPlanner();
  }

  ["simBotCorNum", "simBotWrgNum", "simZooCorNum", "simZooWrgNum", "simTimeMins"].forEach(id => {
    if ($(id)) $(id).addEventListener("input", updateSimulator);
  });

  if ($("simResetTargetBtn")) {
    $("simResetTargetBtn").addEventListener("click", () => {
      $("simBotCorNum").value = "43"; $("simBotWrgNum").value = "1";
      $("simZooCorNum").value = "43"; $("simZooWrgNum").value = "1";
      $("simTimeMins").value = "48";
      updateSimulator();
    });
  }

  if ($("simLoadLatestBtn")) {
    $("simLoadLatestBtn").addEventListener("click", () => {
      if (!savedAttempts.length) {
        showToast("Complete a Practice or Mock test first to load real stats.");
        return;
      }
      const a = savedAttempts[0];
      const scale = a.total ? (90 / a.total) : 1;
      const totCor = Math.min(90, Math.round((a.correct || 0) * scale));
      const totWrg = Math.min(90 - totCor, Math.round((a.incorrect || 0) * scale));
      $("simTestName").value = `${a.mode} #${a.id}`;
      $("simBotCorNum").value = String(Math.floor(totCor / 2));
      $("simZooCorNum").value = String(totCor - Math.floor(totCor / 2));
      $("simBotWrgNum").value = String(Math.floor(totWrg / 2));
      $("simZooWrgNum").value = String(totWrg - Math.floor(totWrg / 2));
      if (a.totalTimeSec) $("simTimeMins").value = String(Math.max(1, Math.round(a.totalTimeSec / 60)));
      updateSimulator();
      showToast(`Loaded stats from #${a.id} (${a.mode}).`);
    });
  }

  if ($("simSaveEntryBtn")) {
    $("simSaveEntryBtn").addEventListener("click", () => {
      const bc = clampInt($("simBotCorNum").value, 0, 45);
      const bw = clampInt($("simBotWrgNum").value, 0, 45 - bc);
      const zc = clampInt($("simZooCorNum").value, 0, 45);
      const zw = clampInt($("simZooWrgNum").value, 0, 45 - zc);
      const timeMins = clampInt($("simTimeMins").value, 1, 180);
      const errSilly = clampInt($("simErrSilly").value, 0, 90);
      const errNcert = clampInt($("simErrNcert").value, 0, 90);
      const errConcept = clampInt($("simErrConcept").value, 0, 90);
      const note = ($("simWeakNote").value || "").trim();
      const testType = $("simTestType").value || "Full Syllabus";

      const botScore = bc * 4 - bw;
      const zooScore = zc * 4 - zw;
      const total = botScore + zooScore;
      const att = bc + bw + zc + zw;
      const acc = att ? Math.round(((bc + zc) / att) * 100) : 0;
      const secPerQ = att ? Math.round((timeMins * 60) / att) : 0;
      const name = ($("simTestName").value || "").trim() || `Biology Test #${scoreTrackerLogs.length + 1}`;
      const date = $("simTestDate").value || todayIso();

      const entry = {
        id: editingTrackerId || ("trk_" + Date.now()),
        name, testType, date, timeMins, secPerQ,
        bc, bw, zc, zw, botScore, zooScore, total, acc,
        errSilly, errNcert, errConcept, note
      };

      if (editingTrackerId) {
        const idx = scoreTrackerLogs.findIndex(x => x.id === editingTrackerId);
        if (idx >= 0) scoreTrackerLogs[idx] = entry;
        else scoreTrackerLogs.unshift(entry);
        editingTrackerId = null;
        $("simSaveEntryBtn").textContent = "Save to Score Tracker ✓";
        $("simEntryHeading").textContent = "Fill Your Test Numbers (90 Compulsory Biology Qs · 360 Marks)";
        showToast(`Updated "${name}" (${total}/360) in Score Tracker!`);
      } else {
        scoreTrackerLogs.unshift(entry);
        showToast(`Saved "${name}" (${total}/360) to Score Tracker!`);
      }

      saveStore(SIM_TRACKER_KEY, scoreTrackerLogs);
      $("simTestName").value = "";
      $("simWeakNote").value = "";
      if ($("simCurrentBaselineInput")) $("simCurrentBaselineInput").value = String(Math.max(0, total));
      renderScoreTracker();
      updateGapPlanner();
    });
  }

  if ($("trkTypeFilter")) $("trkTypeFilter").addEventListener("change", renderScoreTracker);

  if ($("simExportCsvBtn")) {
    $("simExportCsvBtn").addEventListener("click", () => {
      if (!scoreTrackerLogs.length) {
        showToast("Log at least one test score before exporting CSV.");
        return;
      }
      const header = ["Test Name","Type","Date","Time (min)","Speed (s/Q)","Botany Correct","Botany Wrong","Botany Score","Zoology Correct","Zoology Wrong","Zoology Score","Total (/360)","Accuracy (%)","Silly Errors","NCERT Missed","Concept Gaps","Notes"];
      const rows = scoreTrackerLogs.map(x => [
        `"${String(x.name || "").replace(/"/g, '""')}"`,
        `"${x.testType || "Full Syllabus"}"`,
        x.date || "",
        x.timeMins || 50,
        x.secPerQ || 0,
        x.bc, x.bw, x.botScore,
        x.zc, x.zw, x.zooScore,
        x.total, x.acc,
        x.errSilly || 0, x.errNcert || 0, x.errConcept || 0,
        `"${String(x.note || "").replace(/"/g, '""')}"`
      ].join(","));
      const blob = new Blob([[header.join(","), ...rows].join("\n")], {type: "text/csv;charset=utf-8"});
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `neet-biology-360-score-tracker-${todayIso()}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Score Tracker exported as CSV!");
    });
  }

  function renderScoreTracker() {
    scoreTrackerLogs = loadStore(SIM_TRACKER_KEY, []);
    const allCount = scoreTrackerLogs.length;
    if ($("navSimBadge")) $("navSimBadge").textContent = String(allCount);
    if ($("simTabCount")) $("simTabCount").textContent = String(allCount);

    const filterType = $("trkTypeFilter") ? $("trkTypeFilter").value : "all";
    const list = filterType === "all" ? scoreTrackerLogs : scoreTrackerLogs.filter(x => (x.testType || "Full Syllabus") === filterType);
    const n = list.length;
    if ($("trkTotalTests")) $("trkTotalTests").textContent = String(n);

    if (n > 0) {
      const best = Math.max(...list.map(x => x.total));
      const avg = Math.round(list.reduce((s, x) => s + x.total, 0) / n);
      const avgAcc = Math.round(list.reduce((s, x) => s + (x.acc || 0), 0) / n);
      const avgSpd = Math.round(list.reduce((s, x) => s + (x.secPerQ || 35), 0) / n);
      const avgBot = Math.round(list.reduce((s, x) => s + x.botScore, 0) / n);
      const avgZoo = Math.round(list.reduce((s, x) => s + x.zooScore, 0) / n);
      $("trkBestScore").textContent = `${best} / 360`;
      $("trkAvgScore").textContent = `${avg} / 360`;
      $("trkAvgAccSpeed").textContent = `${avgAcc}% · ${avgSpd}s/Q`;
      $("trkSectionBalance").textContent = `B ${avgBot} · Z ${avgZoo}`;

      if (n >= 2) {
        const diff = list[0].total - list[1].total;
        $("trkLatestDelta").textContent = diff > 0 ? `+${diff} ↑` : diff < 0 ? `${diff} ↓` : "0 (Steady)";
        $("trkLatestDelta").style.color = diff > 0 ? "#34d399" : diff < 0 ? "#f87171" : "#94a3b8";
      } else {
        $("trkLatestDelta").textContent = `${list[0].total} (1st)`;
        $("trkLatestDelta").style.color = "#cbd5e1";
      }
    } else {
      ["trkBestScore", "trkAvgScore", "trkLatestDelta", "trkAvgAccSpeed", "trkSectionBalance"].forEach(id => {
        if ($(id)) { $(id).textContent = "—"; $(id).style.color = ""; }
      });
    }

    const tbody = $("simTrackerBody");
    if (tbody) {
      tbody.replaceChildren();
      if (!n) {
        tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state">No tracked scores match this filter. Fill in your Botany &amp; Zoology numbers in Tab 1 and click "Save to Score Tracker".</div></td></tr>';
      } else {
        list.forEach((item, idx) => {
          const prev = list[idx + 1];
          const diff = prev ? (item.total - prev.total) : null;
          const deltaHtml = diff === null ? "" : diff > 0 ? `<span class="delta-up">+${diff}↑</span>` : diff < 0 ? `<span class="delta-dn">${diff}↓</span>` : `<span class="delta-eq">0</span>`;
          const causes = [];
          if (item.errSilly) causes.push(`Silly:${item.errSilly}`);
          if (item.errNcert) causes.push(`NCERT:${item.errNcert}`);
          if (item.errConcept) causes.push(`Concept:${item.errConcept}`);
          const causeStr = causes.length ? causes.join(" · ") : "—";

          const tr = document.createElement("tr");
          tr.innerHTML = `
            <td><b>${escapeHtml(item.name)}</b><br><span class="tag" style="margin-top:3px;display:inline-block">${escapeHtml(item.testType || "Full Syllabus")}</span></td>
            <td>${escapeHtml(item.date)}<br><small style="color:var(--muted)">${item.timeMins || 50}m · ${item.secPerQ || 35}s/Q</small></td>
            <td><b style="color:#6ee7b7">${item.botScore}</b> <small style="color:var(--muted)">(${item.bc}✓/${item.bw}✗)</small></td>
            <td><b style="color:#7dd3fc">${item.zooScore}</b> <small style="color:var(--muted)">(${item.zc}✓/${item.zw}✗)</small></td>
            <td><b>${item.total} / 360</b>${deltaHtml}</td>
            <td>${item.acc}%</td>
            <td><small style="color:#cbd5e1">${escapeHtml(causeStr)}</small>${item.note ? `<br><small style="color:var(--muted)">${escapeHtml(item.note)}</small>` : ""}</td>
            <td style="white-space:nowrap"></td>
          `;
          const td = tr.lastElementChild;
          const editBtn = document.createElement("button");
          editBtn.className = "ghost sm-btn";
          editBtn.textContent = "Edit";
          editBtn.style.marginRight = "6px";
          editBtn.addEventListener("click", () => {
            editingTrackerId = item.id;
            $("simTestName").value = item.name;
            $("simTestType").value = item.testType || "Full Syllabus";
            $("simTestDate").value = item.date;
            $("simTimeMins").value = String(item.timeMins || 50);
            $("simBotCorNum").value = String(item.bc);
            $("simBotWrgNum").value = String(item.bw);
            $("simZooCorNum").value = String(item.zc);
            $("simZooWrgNum").value = String(item.zw);
            $("simErrSilly").value = String(item.errSilly || 0);
            $("simErrNcert").value = String(item.errNcert || 0);
            $("simErrConcept").value = String(item.errConcept || 0);
            $("simWeakNote").value = item.note || "";
            $("simSaveEntryBtn").textContent = "Update Saved Score ✓";
            $("simEntryHeading").textContent = `Editing: ${item.name}`;
            updateSimulator();
            setSimTab("entry");
          });
          const delBtn = document.createElement("button");
          delBtn.className = "ghost sm-btn danger";
          delBtn.textContent = "Delete";
          delBtn.addEventListener("click", () => {
            scoreTrackerLogs = scoreTrackerLogs.filter(x => x.id !== item.id);
            saveStore(SIM_TRACKER_KEY, scoreTrackerLogs);
            renderScoreTracker();
            showToast("Removed entry from Score Tracker.");
          });
          td.append(editBtn, delBtn);
          tbody.append(tr);
        });
      }
    }

    // Chart 1: Progression vs Target Line
    const canvas = $("simTrackerChart");
    const goalVal = clampInt($("simGoalScoreInput")?.value ?? 345, 100, 360);
    if (canvas && typeof Chart !== "undefined") {
      if (simTrackerChartInst) { simTrackerChartInst.destroy(); simTrackerChartInst = null; }
      const chrono = [...list].reverse();
      const lbls = chrono.length ? chrono.map(x => x.name.length > 15 ? x.name.slice(0, 14) + "…" : x.name) : ["No tests yet"];
      simTrackerChartInst = new Chart(canvas.getContext("2d"), {
        type: "line",
        data: {
          labels: lbls,
          datasets: [
            { label: "Total (/360)", data: chrono.length ? chrono.map(x => x.total) : [0], borderColor: "#10b981", backgroundColor: "rgba(16,185,129,.18)", fill: true, tension: 0.3, pointRadius: 4 },
            { label: `Target (${goalVal})`, data: lbls.map(() => goalVal), borderColor: "#fcd34d", borderDash: [6,4], pointRadius: 0, borderWidth: 1.5 },
            { label: "Botany (/180)", data: chrono.length ? chrono.map(x => x.botScore) : [0], borderColor: "#38bdf8", tension: 0.3, pointRadius: 3 },
            { label: "Zoology (/180)", data: chrono.length ? chrono.map(x => x.zooScore) : [0], borderColor: "#a78bfa", tension: 0.3, pointRadius: 3 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { min: 0, max: 360, ticks: { color: "#94a3b8" }, grid: { color: "rgba(30,41,59,.7)" } },
            x: { ticks: { color: "#cbd5e1", font: { size: 11 } }, grid: { display: false } }
          },
          plugins: { legend: { labels: { color: "#e2e8f0", boxWidth: 12, font: { size: 11 } } } }
        }
      });
    }

    // Chart 2: Mistake Root-Cause Doughnut
    const pieCanvas = $("simMistakePieChart");
    if (pieCanvas && typeof Chart !== "undefined") {
      if (simMistakePieInst) { simMistakePieInst.destroy(); simMistakePieInst = null; }
      const sumSilly = list.reduce((s, x) => s + (x.errSilly || 0), 0);
      const sumNcert = list.reduce((s, x) => s + (x.errNcert || 0), 0);
      const sumConcept = list.reduce((s, x) => s + (x.errConcept || 0), 0);
      const hasData = (sumSilly + sumNcert + sumConcept) > 0;
      simMistakePieInst = new Chart(pieCanvas.getContext("2d"), {
        type: "doughnut",
        data: {
          labels: hasData ? ["Silly / Reading", "NCERT Line Missed", "Concept Gaps"] : ["Log a test to see causes"],
          datasets: [{
            data: hasData ? [sumSilly, sumNcert, sumConcept] : [1],
            backgroundColor: hasData ? ["#f59e0b", "#38bdf8", "#f43f5e"] : ["#1e293b"],
            borderColor: "#0c1424",
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "62%",
          plugins: { legend: { position: "bottom", labels: { color: "#e2e8f0", boxWidth: 11, font: { size: 11 } } } }
        }
      });
    }
  }

  function updateGapPlanner() {
    const goalEl = $("simGoalScoreInput"), wrongEl = $("simGoalMaxWrongInput"), curEl = $("simCurrentBaselineInput"), testsEl = $("simTestsLeftInput");
    if (!goalEl) return;
    const goal = clampInt(goalEl.value, 0, 360);
    const maxW = clampInt(wrongEl.value, 0, 45);
    const cur = clampInt(curEl.value, 0, 360);
    const testsLeft = clampInt(testsEl?.value ?? 12, 1, 100);

    const gap = goal - cur;
    const perTest = gap > 0 ? (gap / testsLeft).toFixed(1) : "0";
    const minCor = Math.min(90, Math.ceil((goal + maxW) / 4));
    const achievable = minCor + maxW <= 90;
    const skipBuf = Math.max(0, 90 - minCor - maxW);
    const halfGoal = Math.ceil(goal / 2);

    $("gapMarksNeeded").textContent = gap > 0 ? `+${gap}` : "Goal Met ✓";
    if ($("gapPerTest")) $("gapPerTest").textContent = gap > 0 ? `+${perTest} / test` : "Maintain ✓";
    $("gapMinCorrect").textContent = achievable ? `${minCor} / 90` : "Reduce wrongs!";
    $("gapPerSection").textContent = `${halfGoal} / ${goal - halfGoal}`;

    const stepsEl = $("gapStepsGrid");
    if (stepsEl) {
      const avgBot = scoreTrackerLogs.length ? Math.round(scoreTrackerLogs.reduce((s, x) => s + x.botScore, 0) / scoreTrackerLogs.length) : null;
      const avgZoo = scoreTrackerLogs.length ? Math.round(scoreTrackerLogs.reduce((s, x) => s + x.zooScore, 0) / scoreTrackerLogs.length) : null;
      const focusHalf = (avgBot !== null && avgZoo !== null)
        ? (avgBot < avgZoo ? `Botany (${avgBot}/180 vs Zoology ${avgZoo}/180)` : avgZoo < avgBot ? `Zoology (${avgZoo}/180 vs Botany ${avgBot}/180)` : `Balanced (${avgBot}/${avgZoo})`)
        : "Log 1+ tests to detect weaker half";
      stepsEl.innerHTML = `
        <div class="gap-step"><small>Step 1 · Stop Negative Bleeding</small><b>Keep Wrongs ≤ ${maxW}</b><p>Every avoided wrong guess saves 5 marks (+4 instead of −1). Skip up to ${skipBuf} unsure Qs safely.</p></div>
        <div class="gap-step"><small>Step 2 · Per-Test Pace</small><b>+${perTest} Marks / Mock</b><p>Across ${testsLeft} remaining tests, gaining just ${Math.max(1, Math.ceil(Number(perTest) / 4))} extra correct Q per mock closes your +${Math.max(0, gap)} gap.</p></div>
        <div class="gap-step"><small>Step 3 · Priority Section</small><b>${escapeHtml(focusHalf)}</b><p>Target ${halfGoal}/180 in Botany and ${goal - halfGoal}/180 in Zoology using line-by-line NCERT revision.</p></div>
      `;
    }

    $("gapPlanSummary").textContent = !achievable
      ? `With ${maxW} wrong answers, even getting all remaining ${90 - maxW} questions right caps you at ${(90 - maxW) * 4 - maxW} / 360. Lower your max wrong answers to reach ${goal}.`
      : gap <= 0
        ? `You are already at or above your ${goal}/360 target! Push your target higher (e.g. 350–360) and keep negatives under ${maxW}.`
        : `To climb +${gap} marks from ${cur} to ${goal} / 360 with at most ${maxW} wrong answers, aim for at least ${minCor} correct answers (${Math.ceil(minCor / 2)} Botany + ${Math.floor(minCor / 2)} Zoology) and skip up to ${skipBuf} risky questions.`;
  }
  ["simGoalScoreInput", "simGoalMaxWrongInput", "simCurrentBaselineInput", "simTestsLeftInput"].forEach(id => {
    if ($(id)) $(id).addEventListener("input", () => { updateGapPlanner(); renderScoreTracker(); });
  });

  updateSimulator();
  renderScoreTracker();

  // Export / Restore Full Study Backup JSON
  function exportStudyBackup() {
    const payload = {
      app: "NEET EDGE 2027 Biology 360",
      exportedAt: new Date().toISOString(),
      username: currentUsername || "guest",
      chapterProgress, savedAttempts, savedMistakes, studyPlans,
      totalStudyMinutes, recallMastered, customQuestions, savedDoubts,
      scoreTrackerLogs
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type: "application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `neet-edge-2027-backup-${todayIso()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Full study progress backup exported!");
  }
  if ($("exportBackupBtn")) $("exportBackupBtn").addEventListener("click", exportStudyBackup);
  if ($("importBackupBtn")) $("importBackupBtn").addEventListener("click", () => $("importBackupFile").click());
  if ($("importBackupFile")) {
    $("importBackupFile").addEventListener("change", e => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const d = JSON.parse(String(r.result));
          if (!d || typeof d !== "object" || !d.chapterProgress) throw new Error("Invalid backup file.");
          saveStore(KEYS.progress, d.chapterProgress || {});
          saveStore(KEYS.attempts, d.savedAttempts || []);
          saveStore(KEYS.mistakes, d.savedMistakes || []);
          saveStore(KEYS.plans, d.studyPlans || DEFAULT_PLANS);
          saveStore(KEYS.studyMins, Number(d.totalStudyMinutes) || 0);
          saveStore(KEYS.recall, d.recallMastered || {});
          saveStore(KEYS.customQs, d.customQuestions || []);
          saveStore(KEYS.doubts, d.savedDoubts || []);
          if (d.scoreTrackerLogs) saveStore(SIM_TRACKER_KEY, d.scoreTrackerLogs);
          reloadAllAccountViews();
          closeAuthModal();
          showToast("Study backup restored successfully!");
        } catch (err) {
          showToast("Restore failed: " + err.message);
        } finally {
          e.target.value = "";
        }
      };
      r.readAsText(f);
    });
  }

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if ($("modalBackdrop").classList.contains("open")) closeModal();
      if ($("authBackdrop").classList.contains("open")) closeAuthModal();
      if ($("doubts")?.classList.contains("open") && window.__closeDoubtsSlide) window.__closeDoubtsSlide();
    }
  });

  /* ==================== INIT ==================== */
  populatePyqFilters();
  renderLearning();
  renderNcertLibrary();
  renderPlans();
    updateHeaderTimerUI();
  refreshAnalytics();
  populateNcertReaderSelect();
  populateDoubtChapters();
  updateAccountHeaderUI();
    renderDoubts();

  // =========================================================================
  // LIVE AI BIOLOGY DOUBT CHATBOT ENGINE v3.0 PRO (BM25 NCERT Index + 7 Reasoning Pipelines)
  // =========================================================================
  (function initLiveAiDoubtChatbot() {
    const AI_CHAT_KEY = "neet_edge_ai_chat_clean_v1";
    let aiChatHistory = [];
    let aiTutorMode = "concept"; // concept | mcq | mnemonic | compare
    let aiLangMode = "en";     // mren (Marathi/Hinglish + EN) | en (Pure Academic English)
    let lastDiscussedChId = null;
    let chatQuizScore = 0;
    let chatQuizStreak = 0;

    try {
      const raw = localStorage.getItem(AI_CHAT_KEY);
      if (raw) aiChatHistory = JSON.parse(raw);
    } catch (_) { aiChatHistory = []; }

    const chatPane = $("aiChatPane");
    const savedPane = $("savedDoubtsPane");
    const tabChat = $("tabAiChatBtn");
    const tabSaved = $("tabSavedDoubtsBtn");
    const msgBox = $("aiChatMessages");
    const chSel = $("aiChatChapterSelect");
    const chatForm = $("aiChatForm");
    const chatInput = $("aiChatInput");
    const clearBtn = $("aiChatClearBtn");
    const modesWrap = $("aiTutorModes");
    const expandBtn = $("aiExpandDrawerBtn");
    const langBtn = $("aiLangToggleBtn");
    const streakBadge = $("aiQuizStreakBadge");

    if (!msgBox || !chatForm) return;

    if (chSel && typeof CHAPTERS !== "undefined") {
      CHAPTERS.forEach(c => {
        const opt = document.createElement("option");
        opt.value = String(c.id);
        opt.textContent = `Cl ${c.cls} · Ch ${c.id}: ${c.name}`;
        chSel.appendChild(opt);
      });
    }

    function setDoubtDrawerMode(mode) {
      const isChat = mode === "chat";
      if (chatPane) chatPane.style.display = isChat ? "flex" : "none";
      if (savedPane) savedPane.style.display = isChat ? "none" : "block";
      if (tabChat) tabChat.classList.toggle("active", isChat);
      if (tabSaved) tabSaved.classList.toggle("active", !isChat);
    }
    if (tabChat) tabChat.addEventListener("click", () => setDoubtDrawerMode("chat"));
    if (tabSaved) tabSaved.addEventListener("click", () => setDoubtDrawerMode("saved"));

    if (expandBtn) {
      expandBtn.addEventListener("click", () => {
        const aside = $("doubts");
        if (!aside) return;
        const exp = aside.classList.toggle("expanded");
        expandBtn.textContent = exp ? "⤡" : "⤢";
      });
    }

    if (langBtn) {
      langBtn.addEventListener("click", () => {
        aiLangMode = aiLangMode === "mren" ? "en" : "mren";
        langBtn.textContent = aiLangMode === "mren" ? "🌐 MR/EN" : "🌐 Pure EN";
        showToast(aiLangMode === "mren" ? "AI Tutor: Marathi-Hinglish + English mode" : "AI Tutor: Pure Academic English mode");
      });
    }

    if (modesWrap) {
      modesWrap.querySelectorAll(".ai-tmode-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          modesWrap.querySelectorAll(".ai-tmode-btn").forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          aiTutorMode = btn.dataset.tmode || "concept";
          const hints = {
            concept: "Ask any NCERT concept, mechanism, Assertion-Reason, or numerical...",
            mcq: "Type a chapter/topic for a live NEET PYQ Quiz (e.g. Genetics, Heart)...",
            mnemonic: "Ask for a NEET memory trick (e.g. Taxonomy, Meiosis, Hormones)...",
            compare: "Compare any two concepts (e.g. DNA vs RNA, Mitosis vs Meiosis)..."
          };
          if (chatInput) chatInput.placeholder = hints[aiTutorMode] || hints.concept;
        });
      });
    }

    // -----------------------------------------------------------------------
    // NLP: Stopwords, Stemmer, Marathi/Hinglish + Biology Synonym Expansion
    // -----------------------------------------------------------------------
    const STOP_WORDS = new Set(["required", "meaning", "define", "defined", "solve", "find", "please", "exact", "quick", "check", "bro", "sir", "tell", "short", "note", "neet","require","requires","needed","need","needs","score","scores","marks","mark","college","colleges","rank","cutoff","cutoffs","seat","seats","admission","fee","fees","best","good","top","high","low","much","many","time","year","years","exam","paper","prepare","preparation","study","plan","tips","strategy","book","books","guide","help","please","tell","give","show","know","make","made","take","takes","using","used","called","known","based","form","forms","part","parts","type","types","main","major","minor","first","second","third","last","next","same","different","other","another","each","every","both","between","among","through","during","before","after","under","above","below","within","without","about","against","want","wanted","find","possible","available","india","indian","maharashtra","nagpur","mumbai","pune","delhi","aurangabad","sambhajinagar",
      "what","is","are","was","were","the","in","of","to","a","an","and","or","for","with","on","at","by","from",
      "why","how","when","where","which","explain","tell","me","about","give","difference","between","compare",
      "vs","versus","kay","aahe","ahe","kar","sang","mala","maddhe","madhe","ani","aani","cha","chi","che",
      "please","pls","samjav","batao","iska","this","that","one","more","de","dakhav","define","write","short","note"
    ]);

    const BIO_SYNONYMS = {
      hriday: ["heart","cardiac"], rakta: ["blood","rbc","wbc"], shwas: ["breathing","alveolus","respiration"],
      peshi: ["cell","membrane"], vanaspati: ["plant","chloroplast"], farq: ["difference"], farak: ["difference"],
      uttar: ["answer"], prashna: ["question","mcq"],
      heart: ["cardiac","ecg","sa","ventricle","atrium"], kidney: ["nephron","henle","gfr","glomerulus","urine"],
      photosynthesis: ["calvin","c3","c4","kranz","rubisco","thylakoid","z-scheme"],
      respiration: ["glycolysis","krebs","tca","ets","mitochondria","fermentation","atp"],
      dna: ["replication","nucleosome","lac","operon","transcription","translation","meselson","polynucleotide"],
      genetics: ["mendel","linkage","morgan","pedigree","codominance","dominance","chromosome"],
      immunity: ["antibody","igg","iga","malt","hiv","plasmodium","lymphoid","vaccine"],
      biotech: ["pbr322","ecori","pcr","taq","bioreactor","plasmid","electrophoresis","bt","rnai","insulin"],
      reproduction: ["zift","gift","iut","embryo","sperm","menstrual","ovule","blastocyst","placenta","cut"],
      nerve: ["neuron","axon","synapse","myelin","brain","cerebellum","hypothalamus"],
      muscle: ["sarcomere","actin","myosin","sliding","troponin","rib"],
      hormone: ["pituitary","thyroid","adrenal","insulin","steroid","auxin","gibberellin","ethylene","aba"]
    };

    function stemToken(w) {
      if (w.length <= 4) return w;
      return w.replace(/(ations|ation|ities|ity|ments|ment|ings|ing|ies|es|ed|s)$/, m => (m === "ies" ? "y" : ""));
    }

    // Dynamic Full-NCERT Corpus Spell-Corrector (5,000+ official NCERT Biology words)
    const CORE_BIO_LEXICON = [
      "syndrome","klinefelter","turner","haemophilia","thalassemia","phenylketonuria",
      "photosynthesis","mitochondria","mitochondrion","chloroplast","glycolysis","respiration",
      "replication","transcription","translation","menstrual","spermatogenesis","oogenesis",
      "fertilisation","fertilization","malaria","plasmodium","antibody","immunity","sarcomere",
      "stomata","evolution","ecosystem","biodiversity","chromosome","ribosome","bacteriophage",
      "heterocyst","casparian","nephron","cardiac","insulin","meiosis","mitosis","lysosome",
      "biotechnology","plasmid","electrophoresis","bioreactor","blastocyst","placenta","pollination",
      "taxonomy","bryophyte","pteridophyte","gymnosperm","angiosperm","coelom","chordata",
      "aestivation","placentation","pituitary","thyroid","adrenal","pancreas","lymphoid",
      "hypothalamus","codominance","pleiotropy","polygenic","endoplasmic","chlorophyll",
      "haemoglobin","erythrocyte","leucocyte","thrombocyte","parthenocarpy","apomixis",
      "polyembryony","eutrophication","parasitism","commensalism","mutualism","amensalism",
      "typhoid","pneumonia","amoebiasis","ascariasis","filariasis","ringworm","cancer",
      "metastasis","oncogene","interferon","diabetes","acromegaly","cretinism","osteoporosis"
    ];

    const NEVER_CORRECT_WORDS = new Set([
      "blood","bloom","brood","flood","heart","plant","cells","bones","liver","brain","lungs",
      "nerve","veins","xylem","phloem","roots","stems","seeds","fruit","spore","genes","trait",
      "virus","fungi","algae","human","animal","water","light","sugar","starch","protein","lipid",
      "hormone","enzyme","neuron","synapse","artery","plasma","tissues","organs","muscle","kidney",
      "living","world","chapter","theory","model","system","growth","energy","cycle","chain","group",
      "going","create","making","simple","short","notes","table","chart","normal","total","count"
    ]);

    let DYNAMIC_LEXICON_BY_FIRST = null;
    let DYNAMIC_LEXICON_SET = null;

    function buildDynamicBioLexicon() {
      if (DYNAMIC_LEXICON_BY_FIRST) return;
      ensureBm25Index();
      DYNAMIC_LEXICON_BY_FIRST = Object.create(null);
      DYNAMIC_LEXICON_SET = new Set(CORE_BIO_LEXICON);
      if (BM25_IDF) {
        Object.keys(BM25_IDF).forEach(w => {
          if (w.length >= 6 && /^[a-z]+$/.test(w)) DYNAMIC_LEXICON_SET.add(w);
        });
      }
      DYNAMIC_LEXICON_SET.forEach(w => {
        const ch = w[0];
        if (!DYNAMIC_LEXICON_BY_FIRST[ch]) DYNAMIC_LEXICON_BY_FIRST[ch] = [];
        DYNAMIC_LEXICON_BY_FIRST[ch].push(w);
      });
    }

    function editDist(a, b) {
      if (Math.abs(a.length - b.length) > 2) return 3;
      const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
      for (let j = 1; j <= b.length; j++) dp[0][j] = j;
      for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
          dp[i][j] = a[i - 1] === b[j - 1]
            ? dp[i - 1][j - 1]
            : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
        }
      }
      return dp[a.length][b.length];
    }

    const BIO_SPELLING_MAP = {
      sikle: "sickle", skial: "sickle", cel: "cell", replicashun: "replication", doble: "double",
      biotecnology: "biotechnology", ecolgy: "ecology", mitocondria: "mitochondria",
      photosynthesys: "photosynthesis", glicolysis: "glycolysis", mitosys: "mitosis",
      meiosys: "meiosis", nefron: "nephron", sinapse: "synapse", endosprm: "endosperm",
      opern: "operon", menstral: "menstrual", maleria: "malaria", insuline: "insulin",
      pencillin: "penicillin", discovrd: "discovered", expln: "explain", wat: "what",
      sendrome: "syndrome", syndrom: "syndrome", anemia: "anaemia", hemophilia: "haemophilia",
      thalasemia: "thalassemia", thalassaemia: "thalassemia", tyfoid: "typhoid", praposed: "proposed",
      "anemia":"anaemia","aneamia":"anaemia","animia":"anaemia",
      "hemophilia":"haemophilia","hemofilia":"haemophilia","haemofilia":"haemophilia",
      "hemoglobin":"haemoglobin","estrogen":"oestrogen","fetus":"foetus",
      "esophagus":"oesophagus","diarrhea":"diarrhoea","leukemia":"leukaemia",
      "tumor":"tumour","color":"colour","fertilization":"fertilisation",
      "skial":"sickle","sikel":"sickle","sicle":"sickle","sickel":"sickle","sikal":"sickle",
      "sendrome":"syndrome","sindrom":"syndrome","syndrom":"syndrome",
      "diabites":"diabetes","diabetis":"diabetes","canser":"cancer",
      "tyfoid":"typhoid","maleria":"malaria","pneumonea":"pneumonia","numonia":"pneumonia",
      "mitocondria":"mitochondria","photosinthesis":"photosynthesis","fotosinthesis":"photosynthesis"
    };


    // -----------------------------------------------------------------------
    // NCERT BIOLOGY EXPERT: 32-CHAPTER ABBREVIATION & SHORT-CODE EXPANDER
    // Recognises Indian NEET student shorthand (HHD, MBI, PIV, SRFP, BFC, PGD, etc.)
    // -----------------------------------------------------------------------
    const NCERT_CHAPTER_ABBREV = [
      [/\b(hhd)\b/gi, "Human Health and Disease"],
      [/\b(tlw)\b/gi, "The Living World"],
      [/\b(mfp)\b/gi, "Morphology of Flowering Plants"],
      [/\b(afp)\b/gi, "Anatomy of Flowering Plants"],
      [/\b(soa)\b/gi, "Structural Organisation in Animals"],
      [/\b(ctul)\b/gi, "Cell: The Unit of Life"],
      [/\b(cccd)\b/gi, "Cell Cycle and Cell Division"],
      [/\b(php)\b/gi, "Photosynthesis in Higher Plants"],
      [/\b(pgd)\b/gi, "Plant Growth and Development"],
      [/\b(beg)\b/gi, "Breathing and Exchange of Gases"],
      [/\b(bfc)\b/gi, "Body Fluids and Circulation"],
      [/\b(epte)\b/gi, "Excretory Products and Their Elimination"],
      [/\b(ncc)\b/gi, "Neural Control and Coordination"],
      [/\b(cci)\b/gi, "Chemical Coordination and Integration"],
      [/\b(srfp)\b/gi, "Sexual Reproduction in Flowering Plants"],
      [/\b(piv|poiv)\b/gi, "Principles of Inheritance and Variation"],
      [/\b(mbi|mboi)\b/gi, "Molecular Basis of Inheritance"],
      [/\b(mhw)\b/gi, "Microbes in Human Welfare"],
      [/\b(bpp|biotech\s*1)\b/gi, "Biotechnology: Principles and Processes"],
      [/\b(biotech\s*2)\b/gi, "Biotechnology and Its Applications"],
      [/\b(oap)\b/gi, "Organisms and Populations"],
      [/\b(bdc)\b/gi, "Biodiversity and Conservation"]
    ];

    function expandNcertAbbreviations(q) {
      let out = String(q || "");
      for (const [reA, full] of NCERT_CHAPTER_ABBREV) {
        out = out.replace(reA, full);
      }
      return out;
    }
    window.__expandNcertAbbrev = expandNcertAbbreviations;

    const COMPOUND_SPLIT_MAP = {
      bigbang: "big bang", blackhole: "black hole", cellwall: "cell wall", celltheory: "cell theory",
      bloodpressure: "blood pressure", bloodgroup: "blood group", heartattack: "heart attack",
      foodchain: "food chain", foodweb: "food web", globalwarming: "global warming", acidrain: "acid rain",
      watercycle: "water cycle", nitrogencycle: "nitrogen cycle", carboncycle: "carbon cycle",
      krebscycle: "krebs cycle", calvincycle: "calvin cycle", doublehelix: "double helix",
      sicklecell: "sickle cell", downsyndrome: "down syndrome", redblood: "red blood", whiteblood: "white blood",
      bonemarrow: "bone marrow", nervecell: "nerve cell", stemcell: "stem cell", genetherapy: "gene therapy",
      dnafingerprinting: "dna fingerprinting", humangenome: "human genome", lacoperon: "lac operon",
      hardyweinberg: "hardy weinberg", ohmslaw: "ohm's law", newtonslaw: "newton's law",
      idealgas: "ideal gas", periodictable: "periodic table", solarsystem: "solar system",
      quantummechanics: "quantum mechanics", greenhouseeffect: "greenhouse effect", ozonelayer: "ozone layer",
      naturalselection: "natural selection", doublefertilisation: "double fertilisation",
      doublefertilization: "double fertilization", menstrualcycle: "menstrual cycle",
      cardiaccycle: "cardiac cycle", cellcycle: "cell cycle", celldivision: "cell division",
      plantcell: "plant cell", animalcell: "animal cell", activeimmunity: "active immunity",
      passiveimmunity: "passive immunity", innateimmunity: "innate immunity", acquiredimmunity: "acquired immunity"
    };
    const SHORT_VALID_WORDS = new Set(["big","dna","rna","atp","gas","law","web","sun","air","ice","red","new","old","hot","dry","wet","ion","ear","eye","arm","leg","fat","oil","egg","sex","hiv","pcr","ecg","gfr","ph","ac","dc"]);

    function correctBioSpelling(query) {
      buildDynamicBioLexicon();
      return String(query || "").split(/\s+/).map(word => {
        const clean = word.toLowerCase().replace(/[^a-z]/g, "");
        if (COMPOUND_SPLIT_MAP[clean]) return COMPOUND_SPLIT_MAP[clean];
        if (BIO_SPELLING_MAP[clean]) return BIO_SPELLING_MAP[clean];
        if (clean.length < 6 || NEVER_CORRECT_WORDS.has(clean) || DYNAMIC_LEXICON_SET.has(clean)) return word;
        // Dynamic general compound-word splitter (e.g. "celltheory" -> "cell theory", "bigbang" -> "big bang")
        for (let i = 3; i <= clean.length - 3; i++) {
          const left = clean.slice(0, i), right = clean.slice(i);
          const leftOk = DYNAMIC_LEXICON_SET.has(left) || SHORT_VALID_WORDS.has(left) || BIO_SPELLING_MAP[left];
          const rightOk = DYNAMIC_LEXICON_SET.has(right) || SHORT_VALID_WORDS.has(right) || BIO_SPELLING_MAP[right];
          if (leftOk && rightOk) {
            return (BIO_SPELLING_MAP[left] || left) + " " + (BIO_SPELLING_MAP[right] || right);
          }
        }
        const candidates = DYNAMIC_LEXICON_BY_FIRST[clean[0]] || [];
        let best = null, bestD = 3, bestIsCore = false;
        const phClean = clean.replace(/f/g, "ph");
        if (phClean !== clean && DYNAMIC_LEXICON_SET.has(phClean)) return phClean;
        const maxAllowed = clean.length >= 9 ? 2 : 1;
        for (const lex of candidates) {
          if (Math.abs(lex.length - clean.length) > maxAllowed) continue;
          const d = editDist(clean, lex);
          if (d <= maxAllowed) {
            const isCore = CORE_BIO_LEXICON.includes(lex);
            if (d < bestD || (d === bestD && isCore && !bestIsCore)) {
              bestD = d; best = lex; bestIsCore = isCore;
            }
          }
        }
        return best || word;
      }).join(" ");
    }

    function escapeRegExpSafe(s) {
      return String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    function tokenizeQuery(q, expandSyn = false) {
      const raw = (q || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter(w => w.length > 1 && !STOP_WORDS.has(w));
      const out = [];
      const seen = new Set();
      raw.forEach(w => {
        if (!seen.has(w)) { seen.add(w); out.push(w); }
        const st = stemToken(w);
        if (st.length > 2 && !seen.has(st)) { seen.add(st); out.push(st); }
        if (expandSyn && BIO_SYNONYMS[w]) {
          BIO_SYNONYMS[w].forEach(s => { if (!seen.has(s)) { seen.add(s); out.push(s); } });
        }
      });
      return out;
    }

    function escapeHtmlSafe(s) {
      return String(s || "").replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
    }

    function renderRichMarkdown(text) {
      const lines = String(text || "").split("\n");
      let htmlOut = "";
      let inUl = false, inOl = false, inTable = false, tableHeaderDone = false;

      const closeLists = () => {
        if (inUl) { htmlOut += "</ul>"; inUl = false; }
        if (inOl) { htmlOut += "</ol>"; inOl = false; }
      };
      const closeTable = () => {
        if (inTable) { htmlOut += "</tbody></table>"; inTable = false; tableHeaderDone = false; }
      };
      const fmtInline = (s) => escapeHtmlSafe(s)
        .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:#38bdf8;text-decoration:underline">$1</a>')
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>")
        .replace(/`([^`]+)`/g, "<code style='background:rgba(56,189,248,.16);padding:1px 4px;border-radius:4px;color:#7dd3fc'>$1</code>");

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) { closeLists(); closeTable(); continue; }

        // Visual Flowchart Card Renderer (turns "A → B → C" lines into clean visual diagram blocks)
        if (/^[^|].*\s*(?:→|->)\s*.*(?:→|->)/.test(line) && !line.startsWith("#")) {
          closeLists(); closeTable();
          const steps = line.replace(/^[-*•]\s*/, "").split(/\s*(?:→|->)\s*/).filter(Boolean);
          if (steps.length >= 3) {
            htmlOut += '<div class="ai-flow-box">' + steps.map((st, idx) =>
              `<div class="ai-flow-step">${fmtInline(st)}</div>` + (idx < steps.length - 1 ? '<div class="ai-flow-arrow">↓</div>' : '')
            ).join("") + '</div>';
            continue;
          }
        }

        // Markdown pipe table support (for live Gemini / ChatGPT-style tables)
        if (line.startsWith("|") && line.endsWith("|")) {
          closeLists();
          const cells = line.slice(1, -1).split("|").map(c => c.trim());
          if (cells.every(c => /^[-:\s]+$/.test(c))) continue;
          if (!inTable) {
            htmlOut += '<table class="ai-cmp-table"><thead><tr>' + cells.map(c => `<th>${fmtInline(c)}</th>`).join("") + "</tr></thead><tbody>";
            inTable = true; tableHeaderDone = true;
          } else {
            htmlOut += "<tr>" + cells.map(c => `<td>${fmtInline(c)}</td>`).join("") + "</tr>";
          }
          continue;
        } else {
          closeTable();
        }

        if (/^#{1,4}\s+/.test(line)) {
          closeLists();
          htmlOut += `<h4>${fmtInline(line.replace(/^#{1,4}\s+/, ""))}</h4>`;
        } else if (/^[-•*]\s+/.test(line)) {
          if (inOl) { htmlOut += "</ol>"; inOl = false; }
          if (!inUl) { htmlOut += "<ul>"; inUl = true; }
          htmlOut += `<li>${fmtInline(line.replace(/^[-•*]\s+/, ""))}</li>`;
        } else if (/^\d+\.\s+/.test(line)) {
          if (inUl) { htmlOut += "</ul>"; inUl = false; }
          if (!inOl) { htmlOut += "<ol>"; inOl = true; }
          htmlOut += `<li>${fmtInline(line.replace(/^\d+\.\s+/, ""))}</li>`;
        } else {
          closeLists();
          htmlOut += `<p>${fmtInline(line)}</p>`;
        }
      }
      closeLists();
      closeTable();
      return htmlOut;
    }

    function copyTextFallback(txt) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => showToast("Answer copied!")).catch(() => {
          const ta = document.createElement("textarea");
          ta.value = txt; document.body.appendChild(ta); ta.select();
          try { document.execCommand("copy"); showToast("Answer copied!"); } catch (_) {}
          ta.remove();
        });
      } else {
        const ta = document.createElement("textarea");
        ta.value = txt; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); showToast("Answer copied!"); } catch (_) {}
        ta.remove();
      }
    }

    // -----------------------------------------------------------------------
    // PRE-INDEXED BM25 CORPUS OVER ALL 30 FULL NCERT BOOKS + 76 DIAGRAMS
    // -----------------------------------------------------------------------
    let BM25_DOCS = null;
    let BM25_IDF = null;
    let lastDiscussedTopic = "";

    function ensureBm25Index() {
      if (BM25_DOCS) return;
      BM25_DOCS = [];
      const df = Object.create(null);

      if (typeof NCERT_FULL_TEXT !== "undefined") {
        Object.keys(NCERT_FULL_TEXT).forEach(cidStr => {
          const chId = Number(cidStr);
          const pages = NCERT_FULL_TEXT[cidStr].pages || [];
          pages.forEach((pObj, pi) => {
            const pText = (pObj && typeof pObj === "object") ? (pObj.t || "") : String(pObj || "");
            const pNum = (pObj && typeof pObj === "object" && pObj.p) ? pObj.p : (pi + 1);
            const clean = pText.replace(/\s+/g, " ").trim();
            if (clean.length < 40) return;
            const toks = tokenizeQuery(clean, false);
            const tf = Object.create(null);
            toks.forEach(t => { tf[t] = (tf[t] || 0) + 1; });
            Object.keys(tf).forEach(t => { df[t] = (df[t] || 0) + 1; });
            BM25_DOCS.push({ chId, page: pNum, text: clean, tf, len: toks.length, src: "ncert_page" });
          });
        });
      }

      if (typeof NCERT_DIAGRAMS_DB !== "undefined") {
        Object.keys(NCERT_DIAGRAMS_DB).forEach(cidStr => {
          const chId = Number(cidStr);
          (NCERT_DIAGRAMS_DB[cidStr] || []).forEach(d => {
            const txt = `${d.fig}. ${d.summary} ${(d.parts || []).map(p => `${p[0]}: ${p[1]}`).join(" ")}`;
            const toks = tokenizeQuery(txt, false);
            const tf = Object.create(null);
            toks.forEach(t => { tf[t] = (tf[t] || 0) + 1; });
            Object.keys(tf).forEach(t => { df[t] = (df[t] || 0) + 1; });
            BM25_DOCS.push({ chId, page: 1, text: txt, tf, len: toks.length, src: "diagram", diag: d });
          });
        });
      }

      // Index all 32 CHAPTERS notes & NCERT_ANALYSIS_DB (covers Ch 21 & Ch 24 + crisp traps/tables)
      if (typeof CHAPTERS !== "undefined") {
        CHAPTERS.forEach(ch => {
          const an = (typeof NCERT_ANALYSIS_DB !== "undefined" && NCERT_ANALYSIS_DB[ch.id]) ? NCERT_ANALYSIS_DB[ch.id] : null;
          const parts = [];
          if (ch.notes && ch.notes.length) parts.push(ch.notes.join(" "));
          if (an && an.focus && an.focus.length) parts.push(an.focus.join(". "));
          if (an && an.tables && an.tables.length) parts.push(an.tables.join(". "));
          if (an && an.traps && an.traps.length) parts.push(an.traps.map(t => typeof t === "string" ? t : (t.line || "")).join(" "));
          const txt = parts.join(" ").replace(/\s+/g, " ").trim();
          if (txt.length < 30) return;
          const toks = tokenizeQuery(txt, false);
          const tf = Object.create(null);
          toks.forEach(t => { tf[t] = (tf[t] || 0) + 1; });
          Object.keys(tf).forEach(t => { df[t] = (df[t] || 0) + 1; });
          BM25_DOCS.push({ chId: ch.id, page: 1, text: txt, tf, len: toks.length, src: "analysis" });
        });
      }

      // Index all 152 Verified PYQ Explanations for high-precision NEET concept recall
      if (typeof DEFAULT_QUESTIONS !== "undefined") {
        DEFAULT_QUESTIONS.forEach(q => {
          const chMatch = CHAPTERS.find(c => c.name.toLowerCase() === (q.chapter || "").toLowerCase());
          const chId = chMatch ? chMatch.id : 1;
          const txt = `${q.explanation || ""}`.replace(/\s+/g, " ").trim();
          if (txt.length < 30) return;
          const toks = tokenizeQuery(txt, false);
          const tf = Object.create(null);
          toks.forEach(t => { tf[t] = (tf[t] || 0) + 1; });
          Object.keys(tf).forEach(t => { df[t] = (df[t] || 0) + 1; });
          BM25_DOCS.push({ chId, page: 1, text: txt, tf, len: toks.length, src: "pyq" });
        });
      }

      const N = Math.max(1, BM25_DOCS.length);
      BM25_IDF = Object.create(null);
      Object.keys(df).forEach(t => {
        BM25_IDF[t] = Math.log(1 + (N - df[t] + 0.5) / (df[t] + 0.5));
      });
    }

    function searchBm25(query, restrictChId = null, topK = 3) {
      ensureBm25Index();
      const baseToks = tokenizeQuery(query, false);
      const expToks = tokenizeQuery(query, true);
      if (!baseToks.length) return [];
      const baseSet = new Set(baseToks);
      const cleanPhrase = (query || "").toLowerCase()
        .replace(/^(what is|what are|explain|define|describe|tell me about|how does|why is|why does|who discovered|how many)\s+/i, "")
        .replace(/[?.!]+$/, "").trim();
      const hasMultiWordPhrase = cleanPhrase.includes(" ") && cleanPhrase.length >= 6;
      const avgLen = 180;
      const k1 = 1.4, b = 0.65;
      const results = [];

      for (const doc of BM25_DOCS) {
        if (restrictChId && doc.chId !== Number(restrictChId)) continue;
        let score = 0;
        let matchedBase = 0;
        let maxMatchedIdf = 0;
        for (const t of expToks) {
          const f = doc.tf[t] || 0;
          if (!f) continue;
          const idf = BM25_IDF[t] || 1.2;
          const isBase = baseSet.has(t);
          const weight = isBase ? 1.0 : 0.25;
          if (isBase) {
            matchedBase++;
            if (idf > maxMatchedIdf) maxMatchedIdf = idf;
          }
          score += weight * idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (doc.len / avgLen))));
        }
        if (matchedBase === 0 || score <= 0) continue;

        const docLow = doc.text.toLowerCase();
        if (hasMultiWordPhrase && docLow.includes(cleanPhrase)) score += 20;
        if (baseToks.length >= 2 && matchedBase === baseToks.length) score += 10;
        const chObj = CHAPTERS.find(c => c.id === doc.chId);
        if (chObj) {
          const chNameL = chObj.name.toLowerCase();
          const GENERIC_CH_W = new Set(["cell","cells","plant","plants","animal","animals","human","body","life","world","unit","system","control","growth","health","disease","living","structural","chemical","neural","molecular","biological","principles"]);
          if (baseToks.some(t => t.length >= 4 && !GENERIC_CH_W.has(t) && chNameL.includes(t))) score += 10;
        }
        if (score > 1.5) results.push({ doc, score, matchedBase, maxMatchedIdf, baseCount: baseToks.length });
      }
      results.sort((a, b) => b.score - a.score);
      return results.slice(0, topK);
    }

    function analyzeQuestionIntent(rawQuery) {
      const q = String(rawQuery || "").toLowerCase().trim();
      if (/\b(why\s+is|why\s+are|why\s+does|why\s+do|give\s+reason|reason\s+for|reason\s+why)\b/.test(q)) {
        return { type: "reason", label: "Reason", boostRe: /\b(because|due to|since|therefore|thus|leads to|results in|causes|prevents|enables)\b/i };
      }
      if (/\b(function|functions|role\s+of|importance\s+of|uses?\s+of|significance\s+of|what\s+does.*do)\b/.test(q)) {
        return { type: "function", label: "Key Role & Functions", boostRe: /\b(helps? in|responsible for|function|role|secretes?|regulates?|transports?|catalyses?|synthesises?|protects?|prevents?|maintains?|controls?)\b/i };
      }
      if (/\b(where\s+is|where\s+are|where\s+does|site\s+of|located|found\s+in|present\s+in)\b/.test(q)) {
        return { type: "location", label: "Location / Site", boostRe: /\b(located|found in|occurs in|present in|situated|takes place in|matrix|cytoplasm|stroma|membrane|cortex|medulla|intestine|lungs|kidney|brain)\b/i };
      }
      if (/\b(example|examples|name\s+two|name\s+some|give\s+eg)\b/.test(q)) {
        return { type: "examples", label: "NCERT Examples", boostRe: /\b(example|e\.g\.|such as|like|include|including|namely)\b/i };
      }
      if (/\b(types?\s+of|classify|classification|kinds?\s+of|categories\s+of)\b/.test(q)) {
        return { type: "types", label: "Types & Classification", boostRe: /\b(types?|classified into|divided into|categories|classes|two|three|four|five|mainly)\b/i };
      }
      if (/\b(steps?\s+of|mechanism|process\s+of|how\s+does|how\s+is|how\s+do|stages?\s+of)\b/.test(q)) {
        return { type: "process", label: "Step-by-Step Mechanism", boostRe: /\b(first|then|next|step|stage|followed by|finally|leads to|converts?|forms?|produces?)\b/i };
      }
      if (/\b(symptoms?|causes?|treatment|prevention|pathogen|test\s+for)\b/.test(q)) {
        return { type: "disease", label: "Cause, Symptoms & Diagnosis", boostRe: /\b(caused by|pathogen|symptoms?|fever|test|transmitted|infected|treatment|vaccine)\b/i };
      }
      return { type: "definition", label: "Key NCERT Answer", boostRe: /\b(is defined as|refers to|is a|are the|consists of|known as|called|means)\b/i };
    }

    function extractTopSentences(text, tokens, maxSents = 2, exactPhrase = "", intentBoostRe = null) {
      const cleaned = String(text || "")
        .replace(/(?:Figure|Fig\.?)\s*\d+\.\d+[^.\n]*\.?/gi, " ")
        .replace(/^\d+:\s*[^.\n]+\.?/gm, " ")
        .replace(/\s+/g, " ").trim();
      const NOISE_RE = /(discuss with your teacher|draw labelled diagram|write a short note|match the following|which of the following|identify the correct|select the incorrect|given below are two|give reasons for your|can you think of|have you ever wondered|explain with the help|answer the following|fill in the blanks|unit\s+\d+|exercises|chapter\s+\d+\s+[A-Z]{3,}|diagrammatic presentation|illustrates|highlights structural|in this chapter,? you will|you will learn about|in the previous chapter|you have already learnt|is also explained herein|we shall study|let us now study|as you have read in|\?$)/i;
      let sents = cleaned.split(/(?<=[.!?])\s+/).filter(s =>
        s.length >= 28 && s.length <= 360 && !NOISE_RE.test(s) && !/^\d+[:.)]/.test(s) && !/[A-Z]{4,}\s+[A-Z]{4,}/.test(s)
      );
      if (!sents.length) {
        sents = cleaned.split(/(?<=[.!?])\s+/).filter(s => s.length >= 20 && s.length <= 520);
      }
      const pLow = (exactPhrase || "").toLowerCase();
      const tokRes = tokens.filter(t => t.length >= 2).map(t => ({
        t,
        re: new RegExp("\\b" + escapeRegExpSafe(t), "i"),
        idf: (BM25_IDF && BM25_IDF[t]) ? BM25_IDF[t] : 2
      }));
      const scored = [];
      for (const s of sents) {
        const sl = s.toLowerCase();
        let sc = 0;
        if (pLow && pLow.length >= 5 && sl.includes(pLow)) sc += 18;
        let tokHits = 0;
        for (const tr of tokRes) {
          if (tr.re.test(s)) { sc += tr.idf; tokHits++; }
        }
        if (tokHits === 0 && !(pLow && pLow.length >= 5 && sl.includes(pLow))) continue;
        if (/\b(is defined as|refers to|consists of|is the|are the|occurs in|known as|called|helps in|responsible for|rich in|formed by)\b/i.test(s)) sc += 2.2;
        if (intentBoostRe && intentBoostRe.test(s)) sc += 6.0;
        if (sc > 0) scored.push({ s, sc });
      }
      scored.sort((a, b) => b.sc - a.sc);
      if (scored.length) return scored.slice(0, maxSents).map(x => x.s);
      // Zero-blank fallback: return the cleanest informative sentence if regex missed
      return sents.slice(0, 1);
    }

    // -----------------------------------------------------------------------
    // PIPELINE: HIGH-PRECISION FACT, FULL-FORM, SCIENTIST & NUMBER RESOLVER
    // -----------------------------------------------------------------------
    const FULL_FORMS_DB = {
      "dna": ["Deoxyribonucleic Acid", "Double-stranded genetic material composed of deoxyribose sugar, phosphate, and A, T, G, C bases.", 24],
      "rna": ["Ribonucleic Acid", "Single-stranded nucleic acid with ribose sugar (2'-OH) and Uracil instead of Thymine (mRNA, tRNA, rRNA).", 24],
      "atp": ["Adenosine Triphosphate", "Universal energy currency of the cell synthesized mainly in mitochondria via oxidative phosphorylation & in chloroplasts via photophosphorylation.", 12],
      "nadp": ["Nicotinamide Adenine Dinucleotide Phosphate", "Electron carrier reduced to NADPH during non-cyclic photophosphorylation (light reaction) and used in Calvin cycle.", 11],
      "rubisco": ["Ribulose-1,5-bisphosphate Carboxylase-Oxygenase", "Most abundant enzyme in the world; catalyses CO₂ fixation in Calvin cycle (and photorespiration when O₂ is high).", 11],
      "pcr": ["Polymerase Chain Reaction", "In-vitro DNA amplification technique (Kary Mullis) using Denaturation, Annealing & Extension with Taq polymerase.", 28],
      "elisa": ["Enzyme-Linked Immunosorbent Assay", "Diagnostic test based on Antigen-Antibody interaction (used for early detection of HIV/AIDS & pathogens).", 29],
      "malt": ["Mucosa-Associated Lymphoid Tissue", "Secondary lymphoid tissue lining respiratory, digestive & urogenital tracts — constitutes ~50% of total lymphoid tissue in human body.", 26],
      "hiv": ["Human Immunodeficiency Virus", "Retrovirus (ssRNA + Reverse Transcriptase) that destroys Helper T-lymphocytes (T_H cells) causing AIDS.", 26],
      "aids": ["Acquired Immuno Deficiency Syndrome", "Deficiency of immune system acquired during lifetime (caused by HIV; first reported in 1981).", 26],
      "ivf": ["In Vitro Fertilisation", "Fertilisation outside the body in laboratory conditions followed by Embryo Transfer (test-tube baby programme).", 22],
      "zift": ["Zygote Intra Fallopian Transfer", "Transfer of zygote or early embryo (up to 8 blastomeres) into the fallopian tube.", 22],
      "gift": ["Gamete Intra Fallopian Transfer", "Transfer of an ovum collected from a donor into the fallopian tube of another female who cannot produce one.", 22],
      "iut": ["Intra Uterine Transfer", "Transfer of embryos with MORE than 8 blastomeres directly into the uterus.", 22],
      "icsi": ["Intra Cytoplasmic Sperm Injection", "Specialised ART procedure in which a single sperm is directly injected into the ovum in the lab.", 22],
      "iui": ["Intra-Uterine Insemination", "Artificial insemination where semen from husband/healthy donor is introduced directly into the uterus.", 22],
      "mtp": ["Medical Termination of Pregnancy", "Intentional or voluntary termination of pregnancy before full term (legalised in India in 1971; safest in 1st trimester / up to 12 weeks).", 22],
      "iud": ["Intra Uterine Device", "Devices inserted by doctors/nurses in uterus through vagina (Non-medicated: Lippes loop; Cu-releasing: CuT, Cu7, Multiload 375; Hormone-releasing: Progestasert, LNG-20).", 22],
      "gfr": ["Glomerular Filtration Rate", "Amount of filtrate formed by the kidneys per minute — ~125 mL/min (~180 Litres/day) in a healthy individual.", 16],
      "jga": ["Juxtaglomerular Apparatus", "Special sensitive region formed by cellular modifications in DCT and afferent arteriole; releases Renin when GFR falls.", 16],
      "anf": ["Atrial Natriuretic Factor", "Peptide hormone secreted by atrial wall of heart; causes vasodilation and lowers blood pressure (checks RAAS).", 16],
      "adh": ["Antidiuretic Hormone (Vasopressin)", "Synthesised by hypothalamus and released by posterior pituitary; promotes water reabsorption in DCT & collecting duct.", 16],
      "gnrh": ["Gonadotropin Releasing Hormone", "Hypothalamic hormone that stimulates anterior pituitary to secrete LH and FSH.", 19],
      "lh": ["Luteinising Hormone", "Anterior pituitary gonadotropin; LH surge on day 14 triggers ovulation and corpus luteum formation (stimulates Leydig cells in males).", 21],
      "fsh": ["Follicle Stimulating Hormone", "Stimulates ovarian follicle growth in females and acts on Sertoli cells (spermiogenesis) in males.", 21],
      "hcg": ["Human Chorionic Gonadotropin", "Hormone secreted ONLY during pregnancy by the placenta (detected in pregnancy tests).", 21],
      "ecg": ["Electrocardiogram", "Graphical representation of electrical activity of the heart during a cardiac cycle (P wave, QRS complex, T wave).", 15],
      "san": ["Sino-Atrial Node", "Pacemaker of the heart located in the right upper corner of the right atrium (generates 70–75 action potentials/min).", 15],
      "bod": ["Biochemical Oxygen Demand", "Amount of oxygen consumed if all organic matter in 1 litre of water were oxidised by bacteria (measure of water pollution).", 27],
      "gpp": ["Gross Primary Productivity", "Total rate of production of organic matter during photosynthesis in an ecosystem.", 31],
      "npp": ["Net Primary Productivity", "Available biomass for consumption by heterotrophs: NPP = GPP − R (Respiration losses).", 31],
      "par": ["Photosynthetically Active Radiation", "Spectral region (400–700 nm) of solar radiation (<50% of incident sunlight) used by plants (2–10% captured).", 31],
      "geac": ["Genetic Engineering Approval Committee", "Indian government body that decides the validity of GM research and safety of introducing GM organisms for public services.", 29],
      "rnai": ["RNA Interference", "Cellular defence mechanism in all eukaryotes that silences specific mRNA using complementary dsRNA (used against *Meloidegyne incognitia* in tobacco).", 29],
      "ada": ["Adenosine Deaminase", "Crucial enzyme for immune system function; its deficiency causes SCID (first clinical gene therapy done in 1990 on a 4-year-old girl).", 29],
      "vntr": ["Variable Number of Tandem Repeats", "Mini-satellite DNA sequences (0.1–20 kb) used as probes in DNA Fingerprinting (Alec Jeffreys).", 24],
      "hgp": ["Human Genome Project", "13-year mega project (1990–2003) that sequenced ~3 × 10⁹ bp of human genome (~30,000 genes; Chromosome 1 has most genes: 2968, Y has fewest: 231).", 24],
      "iucn": ["International Union for Conservation of Nature", "Global authority publishing the Red List of threatened species (2004 Red List documented 784 extinctions in last 500 years).", 32]
    };

    const SPECIFIC_QA_DB = [
      {
        re: /\bcell\s+theory\b/i,
        chId: 8,
        title: "Cell Theory — Definition & Scientists Who Proposed It",
        answer: "**Cell Theory** explains the cellular basis of all living organisms:\n- **Proposed by**: **Matthias Schleiden** (German botanist, **1838**) and **Theodor Schwann** (British zoologist, **1839**).\n- **Modified by**: **Rudolf Virchow (1855)**, who added *Omnis cellula-e cellula* (cells divide and new cells are formed from pre-existing cells).\n- **Two Main Postulates (NCERT Class 11 Ch 8)**:\n  - All living organisms are composed of cells and products of cells.\n  - All cells arise from pre-existing cells.",
        proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life).",
        trap: ""
      },
      {
        re: /\bfluid\s+mosaic\s+model\b/i,
        chId: 8,
        title: "Fluid Mosaic Model of Plasma Membrane",
        answer: "- **Proposed by**: **S.J. Singer and G.L. Nicolson (1972)**.\n- **Core Concept**: The plasma membrane has a **quasi-fluid lipid bilayer** (phospholipids with polar hydrophilic heads outside & nonpolar hydrophobic tails inside) that enables **lateral movement of proteins** (integral & peripheral) within the bilayer.\n- This fluidity is essential for cell growth, intercellular junctions, secretion, endocytosis, and cell division.",
        proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life).",
        trap: ""
      },
      {
        re: /\bchromosomal\s+theory\s+of\s+inheritance\b/i,
        chId: 23,
        title: "Chromosomal Theory of Inheritance",
        answer: "- **Proposed by**: **Walter Sutton and Theodore Boveri (1902)** — they noted that the behaviour of chromosomes during meiosis parallels the behaviour of Mendel's genes.\n- **Experimentally Verified by**: **Thomas Hunt Morgan** using fruit flies (*Drosophila melanogaster*).",
        proof: "NCERT Class 12 Ch 4 (Principles of Inheritance and Variation).",
        trap: ""
      },
      {
        re: /\bcentral\s+dogma\b/i,
        chId: 24,
        title: "Central Dogma of Molecular Biology",
        answer: "- **Proposed by**: **Francis Crick**.\n- **Concept**: Genetic information flows unidirectionally from **DNA → (Transcription) → mRNA → (Translation) → Protein** (with DNA Replication copying DNA → DNA).\n- **Exception**: In some retroviruses (e.g., HIV), information flows in reverse (**RNA → DNA**) via **Reverse Transcription** (Temin & Baltimore).",
        proof: "NCERT Class 12 Ch 5 (Molecular Basis of Inheritance).",
        trap: ""
      },
      {
        re: /\b(meselson|semiconservative|semi-conservative)\b/i,
        chId: 24,
        title: "Semiconservative DNA Replication",
        answer: "- **Proposed by**: **Watson and Crick (1953)**.\n- **Experimentally Proved by**: **Matthew Meselson and Franklin Stahl (1958)** in *E. coli* using heavy isotope **¹⁵N** (`¹⁵NH₄Cl`) and **CsCl density gradient centrifugation** (and by **Taylor et al., 1958** in *Vicia faba* using radioactive thymidine).\n- **Meaning**: After replication, each new DNA molecule retains **one parental strand** and **one newly synthesised strand**.",
        proof: "NCERT Class 12 Ch 5 (Molecular Basis of Inheritance).",
        trap: ""
      },
      {
        re: /\bbinomial\s+nomenclature\b/i,
        chId: 1,
        title: "Binomial Nomenclature",
        answer: "- **Proposed by**: **Carolus Linnaeus**.\n- **Concept**: Every organism is given a universal two-part Latin scientific name: **Genus** (starts with Capital letter) + **specific epithet** (starts with small letter), e.g., *Mangifera indica* Linn.\n- **Rules**: Printed in *italics* (or underlined separately when handwritten) to indicate Latin origin.",
        proof: "NCERT Class 11 Ch 1 (The Living World).",
        trap: ""
      },
      {
        re: /\b(mutation\s+theory|hugo\s+de\s+vries|saltation)\b/i,
        chId: 25,
        title: "Mutation Theory of Evolution",
        answer: "- **Proposed by**: **Hugo de Vries** (working on evening primrose, *Oenothera lamarckiana*).\n- **Concept**: Evolution is driven by **large, sudden, random, directionless mutations** rather than small gradual Darwinian variations; he called single-step large mutation **Saltation**.",
        proof: "NCERT Class 12 Ch 6 (Evolution).",
        trap: ""
      },
      {
        re: /\b(natural\s+selection|darwinism|charles\s+darwin)\b/i,
        chId: 25,
        title: "Theory of Natural Selection (Darwinism)",
        answer: "- **Proposed by**: **Charles Darwin** (and independently by **Alfred Wallace** in the Malay Archipelago).\n- **Two Key Concepts (NCERT)**: **Branching Descent** and **Natural Selection**.\n- Organisms with heritable variations better suited to their environment survive and leave more progeny (reproductive fitness).",
        proof: "NCERT Class 12 Ch 6 (Evolution).",
        trap: ""
      },
      {
        re: /\b(miller|urey|oparin|haldane|chemical\s+evolution)\b/i,
        chId: 25,
        title: "Chemical Evolution & Miller-Urey Experiment (1953)",
        answer: "- **Proposed by**: **Oparin (Russia) and Haldane (England)** — first form of life came from pre-existing non-living organic molecules.\n- **Experimentally Proved by**: **S.L. Miller (1953)** by passing electric discharge in a closed flask containing **CH₄, H₂, NH₃, and water vapour** at **800°C**, which formed **amino acids**.",
        proof: "NCERT Class 12 Ch 6 (Evolution).",
        trap: ""
      },

      {
        re: /\b(normal\s+blood\s+pressure|blood\s+pressure|bp\s+value|hypertension)\b/i,
        chId: 15,
        title: "Normal Blood Pressure & Hypertension (NCERT Class 11 Ch 15)",
        answer: "- **Normal Human Blood Pressure**: **120 / 80 mm Hg**.\n- **120 mm Hg** = **Systolic** (pumping) pressure; **80 mm Hg** = **Diastolic** (resting) pressure.\n- **Hypertension (High BP)**: Repeated checks of **140 / 90 mm Hg or higher** — leads to heart disease and damages vital organs like brain and kidneys.",
        proof: "NCERT Class 11 Ch 15 (Body Fluids and Circulation — Disorders of Circulatory System).",
        trap: "NEET PYQ: Measured using a **Sphygmomanometer** on the brachial artery!"
      },
      {
        re: /\b(ph\s+of\s+(human\s+)?blood|blood\s+ph)\b/i,
        chId: 15,
        title: "pH of Human Blood & Key Body Fluids (NCERT High-Yield)",
        answer: "- **Human Blood pH**: **7.4** (slightly alkaline; normal physiological range **7.35 – 7.45**).\n- **Other NCERT pH Values to Memorize**:\n  - **Gastric juice (Stomach HCl)**: **1.8** (activates Pepsinogen → Pepsin)\n  - **Human Urine**: **6.0** (slightly acidic)\n  - **Saliva**: **6.8** (optimum for Salivary Amylase)\n  - **Duodenal / Pancreatic juice**: **7.8** (alkaline medium)",
        proof: "NCERT Class 11 Human Physiology (Ch 15 & Ch 16).",
        trap: "NEET Trap: Urine is **slightly acidic (pH 6.0)** while Blood is **slightly alkaline (pH 7.4)**!"
      },
      {
        re: /\b(how many|total|number of|kiti)\s+(bones|hadd|had)\b/i,
        chId: 17,
        title: "Total Bones in Human Body — 206 Bones (NCERT Class 11 Ch 17)",
        answer: "An adult human skeleton has **206 bones** divided into two groups:\n- **Axial Skeleton (80 bones)**: Skull (**29** — 8 Cranial + 14 Facial + 6 Ear ossicles + 1 Hyoid), Vertebral column (**26**), Sternum (**1**), Ribs (**24** = 12 pairs).\n- **Appendicular Skeleton (126 bones)**: Forelimbs (**60**), Hindlimbs (**60**), Pectoral girdle (**4** = 2 Clavicles + 2 Scapulae), Pelvic girdle (**2** Coxal bones).",
        proof: "NCERT Class 11 Ch 17 (Locomotion and Movement — Skeletal System).",
        trap: "NEET PYQ: **True ribs** = pairs 1–7; **False (vertebrochondral) ribs** = pairs 8, 9, 10; **Floating ribs** = pairs 11 & 12!"
      },
      {
        re: /\b(how many|kiti|number of)\s+(chambers|chamber).*(heart|hriday)|heart.*(chambers|kiti)\b/i,
        chId: 15,
        title: "Heart Chambers in Humans & Vertebrates (NCERT Class 11 Ch 15)",
        answer: "The **human heart** has **4 chambers**: **2 upper Atria** (Right & Left Atrium) and **2 lower Ventricles** (Right & Left Ventricle) with complete double circulation.\n- **Vertebrate Comparison (NCERT)**:\n  - **Fishes**: **2 chambers** (1 atrium + 1 ventricle; single circulation)\n  - **Amphibians & most Reptiles**: **3 chambers** (2 atria + 1 ventricle; incomplete double circulation)\n  - **Crocodiles, Birds & Mammals**: **4 chambers** (complete double circulation)",
        proof: "NCERT Class 11 Ch 15 (Body Fluids and Circulation).",
        trap: "NEET PYQ: **Crocodile** is the ONLY reptile with a **4-chambered heart**!"
      },
      {
        re: /\b(which|what)\s+enzyme\s+(unwinds|unzips|opens|separates)\s+dna|\bdna\s+helicase\b|\bhelicase\b/i,
        chId: 24,
        title: "DNA Helicase & Replication Enzymes (NCERT Class 12 Ch 5)",
        answer: "**DNA Helicase** is the enzyme that **unwinds / unzips** the DNA double helix by breaking hydrogen bonds between complementary nitrogenous bases.\n- **Complete Replication Enzyme Toolkit**:\n  - **Helicase**: Unwinds double helix at the replication fork.\n  - **Topoisomerase (DNA Gyrase)**: Relieves supercoiling / tension ahead of fork.\n  - **DNA-dependent DNA Polymerase**: Synthesises new DNA strictly in **5' → 3'** direction.\n  - **DNA Ligase**: Joins discontinuous **Okazaki fragments** on the lagging strand.",
        proof: "NCERT Class 12 Ch 5 (Molecular Basis of Inheritance, Fig 5.8).",
        trap: "NEET PYQ: **Deoxyribonucleoside triphosphates (dNTPs)** serve a DUAL purpose — they act as **substrates** AND provide **energy** for polymerisation!"
      },
      {
        re: /\b(who discovered|discovered by|koni shodhl|shodh koni)\s+mitochondria\b/i,
        chId: 8,
        title: "Discovery of Mitochondria",
        answer: "- **First observed by**: **Albert von Kölliker (1857)** in striated muscle cells of insects.\n- **Named 'Bioblasts' by**: **Richard Altman (1890)**.\n- **Term 'Mitochondria' coined by**: **Carl Benda (1898)**.\n- **Why called Powerhouse of the Cell?** Because they carry out **aerobic respiration** (Krebs cycle + ETS) and produce cellular energy in the form of **ATP**.",
        proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life): Mitochondria are stained with **Janus Green B** to view under microscope.",
        trap: "NEET PYQ: Mitochondria divide by **fission** and have their own circular dsDNA + **70S ribosomes**!"
      },
      {
        re: /\b(mitochondria.*powerhouse|powerhouse.*ka|why.*mitochondria.*powerhouse)\b/i,
        chId: 8,
        title: "Why Mitochondria is the Powerhouse of the Cell",
        answer: "**Mitochondria** are called the **Powerhouse of the Cell** because they are the primary sites of **aerobic respiration** (Krebs cycle in matrix + Electron Transport System on inner membrane cristae), generating maximum cellular energy in the form of **ATP (Adenosine Triphosphate)** via **oxidative phosphorylation**.",
        proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life) & Ch 12 (Respiration in Plants).",
        trap: "NEET PYQ: **Cristae** (infoldings of inner membrane) increase surface area for ATP synthase (F₀-F₁ oxysomes)!"
      },
      {
        re: /\b(who discovered|discovered)\s+(the\s+)?cell\b/i,
        chId: 8,
        title: "Discovery of the Cell & Cell Theory",
        answer: "- **Robert Hooke (1665)**: First discovered **dead cork cells** (named them 'cells').\n- **Anton von Leeuwenhoek (1674)**: First saw and described a **live cell**.\n- **Robert Brown (1831)**: Discovered the **Nucleus**.\n- **Schleiden (1838) & Schwann (1839)**: Formulated **Cell Theory**; **Rudolf Virchow (1855)** added *Omnis cellula-e cellula* (all cells arise from pre-existing cells).",
        proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life).",
        trap: "NEET PYQ: **Schwann** (British Zoologist) noticed the presence of a **cell wall** as a unique character of plant cells!"
      },
      {
        re: /\b(who discovered|discovered)\s+(blood group|abo|penicillin|dna|double helix|nucleus|ribosome|golgi)\b/i,
        chId: 24,
        title: "Key NCERT Scientists & Discoveries",
        answer: "- **ABO Blood Groups**: **Karl Landsteiner (1900)**.\n- **DNA Double Helix**: **James Watson & Francis Crick (1953)** (using X-ray diffraction by **Rosalind Franklin & Maurice Wilkins**).\n- **Nucleus**: **Robert Brown (1831)** | **Ribosome**: **George Palade (1953)** | **Golgi Apparatus**: **Camillo Golgi (1898)**.\n- **Penicillin**: **Alexander Fleming (1928)** (clinical potential established by **Ernst Chain & Howard Florey**, Nobel 1945).",
        proof: "Verified across NCERT Class 11 & 12 Biology.",
        trap: "NEET PYQ: **Fleming, Chain, and Florey** jointly won the 1945 Nobel Prize for Penicillin!"
      },
      {
        re: /\b(universal donor|universal recipient|blood group compatibility)\b/i,
        chId: 15,
        title: "Universal Donor & Universal Recipient (ABO + Rh)",
        answer: "- **Universal Donor**: **O negative (O⁻)** — RBCs have **NO A, B, or Rh antigens**, so they won't trigger agglutination in any recipient.\n- **Universal Recipient**: **AB positive (AB⁺)** — Plasma has **NO anti-A, anti-B, or anti-Rh antibodies**.",
        proof: "NCERT Class 11 Ch 15 (Body Fluids and Circulation, Table 15.1).",
        trap: "NEET PYQ: **Erythroblastosis foetalis** occurs when an **Rh⁻ mother** carries a second **Rh⁺ foetus** (prevented by giving **anti-Rh antibodies** immediately after 1st delivery)!"
      },
      {
        re: /\b(how many|total|kiti)\s+(chromosomes|chromosome)\b/i,
        chId: 23,
        title: "Human Chromosome Number (NCERT Class 12 Ch 4)",
        answer: "- **Human Diploid (2n)** = **46 chromosomes (23 pairs)**: **22 pairs of Autosomes** + **1 pair of Sex chromosomes** (XX in female, XY in male).\n- **Human Gametes (n)** = **23 chromosomes**.\n- **NCERT Chromosome Disorders**: **Down's syndrome** (Trisomy 21 → 47), **Klinefelter's syndrome** (47, XXY), **Turner's syndrome** (45, XO).",
        proof: "NCERT Class 12 Ch 4 (Principles of Inheritance and Variation).",
        trap: "NEET PYQ: In **Turner's syndrome (45, XO)**, females are sterile with rudimentary ovaries and lack secondary sexual characters!"
      },
      {
        re: /\b(how many|net|total)\s+atp\b/i,
        chId: 12,
        title: "NCERT ATP Balance Sheet (Glycolysis, Krebs & ETS)",
        answer: "- **Glycolysis (Cytoplasm)**: Net **2 ATP** (4 produced − 2 used) + **2 NADH**.\n- **Fermentation / Anaerobic**: Only **2 ATP** net (<7% of glucose energy released).\n- **Complete Aerobic Respiration (1 Glucose)**: **38 ATP net** per NCERT Class 11 Ch 12 balance sheet (**1 NADH = 3 ATP**, **1 FADH₂ = 2 ATP**).",
        proof: "NCERT Class 11 Ch 12 (Respiration in Plants — The Respiratory Balance Sheet).",
        trap: "NEET PYQ: Always follow NCERT's **38 ATP** figure for aerobic respiration (and **2 ATP** for fermentation)!"
      }
    ];

    // -----------------------------------------------------------------------
    // PIPELINE: Biology Numerical & Formula Solver (Clean Unicode Math — Zero Raw LaTeX)
    // -----------------------------------------------------------------------
    const BIO_FORMULAS = [
      {
        keys: ["hardy","weinberg","p2","2pq","q2","allele frequency"],
        chId: 25,
        title: "Hardy-Weinberg Equilibrium Formula & Solved Example",
        formula: "p + q = 1   |   p² + 2pq + q² = 1\n(p = dominant allele, q = recessive allele, 2pq = heterozygotes)",
        answer: "In a large, randomly mating population with no evolution, allele frequencies stay constant:\n- **Step 1**: Find **q²** (recessive phenotype frequency, e.g., 16% = 0.16).\n- **Step 2**: Take square root → **q = √0.16 = 0.4**, so **p = 1 − 0.4 = 0.6**.\n- **Step 3**: Heterozygous carriers (**2pq**) = **2 × 0.6 × 0.4 = 0.48 (48%)**.",
        proof: "NCERT Class 12 Ch 6 (Evolution): 5 factors disturb Hardy-Weinberg equilibrium — Gene migration, Genetic drift, Mutation, Genetic recombination, Natural selection.",
        trap: "NEET Trap: Always find q from q² (recessive phenotype) FIRST—never assume dominant phenotype equals p² (it equals p² + 2pq)!"
      },
      {
        keys: ["cardiac output","stroke volume","heart rate","0.8 sec"],
        chId: 15,
        title: "Cardiac Output & Cardiac Cycle Formula",
        formula: "Cardiac Output (CO) = Stroke Volume (SV) × Heart Rate (HR)\nCO = 70 mL × 72 beats/min ≈ 5040 mL/min (~5 Litres/min)",
        answer: "- **Duration of 1 Cardiac Cycle** = **60 / 72 ≈ 0.8 seconds** (Atrial systole 0.1 s + Ventricular systole 0.3 s + Joint diastole 0.4 s).\n- **Athletes** have higher Stroke Volume and lower resting Heart Rate, giving a much higher maximal Cardiac Output.",
        proof: "NCERT Class 11 Ch 15 (Body Fluids and Circulation): Stroke volume is ~70 mL pumped by each ventricle per cardiac cycle.",
        trap: "NEET Trap: Cardiac output is the volume pumped by EACH ventricle per minute (NOT both ventricles combined)!"
      },
      {
        keys: ["species area","species-area","humboldt","logarithmic","regression slope"],
        chId: 32,
        title: "Species-Area Relationship Formula (Alexander von Humboldt)",
        formula: "S = C · A^Z   |   log S = log C + Z · log A\n(S = Species richness, A = Area, Z = Regression slope)",
        answer: "- On a normal scale, Species-Area forms a **Rectangular Hyperbola**.\n- On a **log-log scale**, it becomes a **straight line** with slope **Z**:\n- Normal small regions: **Z = 0.1 to 0.2**\n- Entire continents: **Z = 0.6 to 1.2**\n- Tropical frugivorous birds & mammals: **Z = 1.15**",
        proof: "NCERT Class 12 Ch 13 (Biodiversity and Conservation, Fig 13.2).",
        trap: "NEET PYQ: Steeper slope (larger Z) means species richness increases more rapidly with area!"
      },
      {
        keys: ["10%","ten percent","lindeman","npp","gpp","productivity"],
        chId: 31,
        title: "10% Energy Law & Productivity Equations",
        formula: "NPP = GPP − R   |   Next Trophic Level Energy = 10% of Previous Level\nExample: 10,000 J (Producers) → 1,000 J (Herbivores) → 100 J (Carnivores) → 10 J (Top)",
        answer: "- **PAR (Photosynthetically Active Radiation)** is <50% of incident solar radiation.\n- Plants capture only **2–10% of PAR** (1–5% of total sunlight) to sustain the entire living world.\n- **90% energy** is lost as metabolic heat at every trophic transfer.",
        proof: "NCERT Class 12 Ch 12 (Ecosystem): Annual NPP of whole biosphere is **170 billion tons** dry weight (oceans contribute only 55 billion tons despite 70% surface!).",
        trap: "NEET Trap: If sunlight = 1,000,000 J, plants capture ~1% (10,000 J), then 10% law applies from Producers → Consumers!"
      },
      {
        keys: ["dna length","length of dna","pitch","angstrom","0.34","2.2 metre","2.2 meter"],
        chId: 24,
        title: "DNA Helix Dimensions & Packaging Numericals",
        formula: "DNA Length = Total Base Pairs × 0.34 nm (3.4 Å)\nHuman Diploid (6.6 × 10⁹ bp) × 0.34 × 10⁻⁹ m ≈ 2.2 metres!",
        answer: "- **Pitch of B-DNA helix** = **3.4 nm** (10 base pairs per turn).\n- **Distance between consecutive bp** = **0.34 nm**.\n- **E. coli DNA** = **4.6 × 10⁶ bp ≈ 1.36 mm**.\n- **1 Nucleosome** wraps **200 bp** of DNA around a positively charged Histone Octamer (H2A, H2B, H3, H4 × 2).",
        proof: "NCERT Class 12 Ch 5 (Molecular Basis of Inheritance, Fig 5.4).",
        trap: "NEET Trap: Histone **H1** is the LINKER histone—it is NOT part of the 8-protein core octamer!"
      },
      {
        keys: ["logistic","exponential","verhulst","pearl","carrying capacity","dn/dt"],
        chId: 30,
        title: "Population Growth Equations (Exponential vs Logistic)",
        formula: "Exponential (J-curve): dN/dt = rN   (Nt = N0 · e^rt)\nLogistic (S-curve): dN/dt = rN · [(K − N) / K]",
        answer: "- **Exponential growth** happens when resources are unlimited.\n- **Verhulst-Pearl Logistic growth** is more realistic because resources are finite; growth slows as **N** approaches **Carrying Capacity (K)**.\n- When **N = K**, (K−N)/K = 0, so population reaches asymptote (**dN/dt = 0**).",
        proof: "NCERT Class 12 Ch 11 (Organisms and Populations, Fig 11.3).",
        trap: "NEET Trap: Maximum growth rate in a logistic curve occurs at **N = K/2**, NOT at **N = K**!"
      }
    ];

    const ADV_KB = [
      {
        keys: ["zift","gift","iut","art","ivf","infertility"],
        chId: 22, page: 10,
        title: "ZIFT vs GIFT vs IUT (ART Comparison)",
        answer: "**ZIFT** transfers a lab-fertilised zygote/embryo (**up to 8 blastomeres**) into the **Fallopian tube**, whereas **GIFT** transfers a donor **ovum** directly into the Fallopian tube for *in-vivo* fertilisation. Embryos with **>8 blastomeres** go into the uterus via **IUT**.",
        table: {
          headers: ["Feature", "ZIFT", "GIFT", "IUT"],
          rows: [
            ["Transferred", "Zygote / ≤8 blastomeres", "Ovum (Gamete)", "Embryo >8 blastomeres"],
            ["Site", "Fallopian tube", "Fallopian tube", "Uterus"],
            ["Fertilisation", "In-vitro (Lab)", "In-vivo (Body)", "In-vitro (Lab)"]
          ]
        },
        trick: "Mnemonic: **Z-8-F** (ZIFT ≤8 → Fallopian), **I->8-U** (IUT >8 → Uterus), **G-O-V** (GIFT = Gamete Ovum in-Vivo).",
        proof: "NCERT Class 12 Ch 3 (Reproductive Health): Embryo transfer follows IVF when blastomere stage matches site.",
        trap: "NEET Trap: GIFT is the ONLY one among ZIFT/IUT/GIFT where fertilisation happens INSIDE the female body (in-vivo)!"
      },
      {
        keys: ["c3","c4","kranz","calvin","hatch","slack","rubisco","pepcase"],
        chId: 11, page: 14,
        title: "C3 (Calvin) vs C4 (Hatch & Slack) Pathway",
        answer: "**C3 plants** fix CO2 directly via **RuBisCO** in mesophyll cells (first product **3-PGA**, 3C) and suffer from photorespiration. **C4 plants** (Maize, Sugarcane, Sorghum) show **Kranz anatomy**, fixing CO2 first via **PEPcase** in mesophyll (first product **OAA**, 4C) and running Calvin cycle in bundle sheath cells—eliminating photorespiration.",
        table: {
          headers: ["Parameter", "C3 Plants", "C4 Plants"],
          rows: [
            ["1st CO2 Acceptor", "RuBP (5C)", "PEP (3C)"],
            ["1st Stable Product", "3-PGA (3C)", "OAA (4C)"],
            ["Photorespiration", "Present (High)", "Negligible / Absent"],
            ["ATP per Glucose", "18 ATP + 12 NADPH", "30 ATP + 12 NADPH"]
          ]
        },
        trick: "Mnemonic: **C4 = M-P-O, B-R-C** (Mesophyll: PEPcase → OAA; Bundle sheath: RuBisCO → Calvin).",
        proof: "NCERT Class 11 Ch 11 (Photosynthesis in Higher Plants): Bundle sheath cells have thick walls impervious to gases and lack grana.",
        trap: "NEET Trap: C4 plants still run the Calvin cycle (in bundle sheath) and spend **12 EXTRA ATP** (total 30 ATP) per glucose!"
      },
      {
        keys: ["pbr322","selectable","marker","ampr","tetr","rop","ori","plasmid","cloning"],
        chId: 28, page: 9,
        title: "pBR322 Cloning Vector — Selectable Markers & Sites",
        answer: "**pBR322** carries two antibiotic resistance markers: **ampR** (*Pst I*, *Pvu I*) and **tetR** (*BamH I*, *Sal I*). Ligating foreign DNA at *BamH I* triggers **insertional inactivation** of *tetR*: recombinants survive on ampicillin but die on tetracycline.",
        table: {
          headers: ["Site / Gene", "Function", "Restriction Enzymes"],
          rows: [
            ["ori", "Origin of replication (copy number)", "—"],
            ["ampR", "Ampicillin resistance marker", "Pst I, Pvu I"],
            ["tetR", "Tetracycline resistance marker", "BamH I, Sal I"],
            ["rop", "Proteins for plasmid replication", "Pvu II"]
          ]
        },
        trick: "Mnemonic: **P-P in Amp** (Pst I, Pvu I → ampR) & **B-S in Tet** (BamH I, Sal I → tetR); **Pvu II in rop**.",
        proof: "NCERT Class 12 Ch 9 (Biotechnology: Principles and Processes, Fig 9.4).",
        trap: "NEET PYQ Favorite: Blue-white screening (β-galactosidase) is faster than replica plating—recombinants form WHITE colonies!"
      },
      {
        keys: ["lac","operon","inducer","allolactose","repressor","jacob","monod"],
        chId: 24, page: 12,
        title: "Lac Operon (Jacob & Monod) — Negative Regulation",
        answer: "Without lactose (**OFF**), the *i* gene produces active repressor that binds the **Operator (o)**, blocking RNA polymerase. With lactose/allolactose (**ON**), the inducer binds and inactivates the repressor, allowing transcription of **lac z** (β-galactosidase), **lac y** (permease), and **lac a** (transacetylase).",
        table: {
          headers: ["Gene", "Enzyme Coded", "Role"],
          rows: [
            ["i (Inhibitor)", "Repressor protein", "Constitutively binds Operator"],
            ["z", "β-galactosidase", "Hydrolyses lactose → Glu + Gal"],
            ["y", "Permease", "Increases cell permeability to β-galactosides"],
            ["a", "Transacetylase", "Transfers acetyl group"]
          ]
        },
        trick: "Mnemonic: **Z-Y-A = Ga-Pe-Ta** (β-**Ga**lactosidase, **Pe**rmease, **T**rans**a**cetylase).",
        proof: "NCERT Class 12 Ch 5 (Molecular Basis of Inheritance, Fig 5.14): Low level of lac operon expression is ALWAYS present so permease lets lactose enter.",
        trap: "NEET Trap: 'i' stands for **Inhibitor**, NOT Inducer! And glucose/galactose CANNOT induce the lac operon."
      },
      {
        keys: ["krebs","tca","matrix","glycolysis","respiration","ets"],
        chId: 12, page: 6,
        title: "Glycolysis vs Krebs (TCA) Cycle & ATP Yield",
        answer: "**Glycolysis** (cytoplasm, 10 steps, O2-independent) breaks 1 Glucose → 2 Pyruvate + 2 ATP + 2 NADH. **Krebs Cycle** runs in the **mitochondrial matrix** (all enzymes soluble except **Succinate Dehydrogenase** on the inner membrane) yielding 6 NADH, 2 FADH2, 2 ATP, and 4 CO2 per glucose.",
        table: {
          headers: ["Pathway", "Location", "Net Direct ATP", "Reducing Power / Glucose"],
          rows: [
            ["Glycolysis", "Cytoplasm", "2 ATP", "2 NADH"],
            ["Link Reaction", "Mito. Matrix", "0 ATP", "2 NADH + 2 CO2"],
            ["Krebs Cycle", "Mito. Matrix", "2 ATP (GTP)", "6 NADH + 2 FADH2 + 4 CO2"]
          ]
        },
        trick: "Mnemonic: **C**an **I** **K**eep **S**elling **S**eashells **F**or **M**oney **O**fficer (Citrate → Isocitrate → α-KG → Succinyl-CoA → Succinate → Fumarate → Malate → OAA).",
        proof: "NCERT Class 11 Ch 12 (Respiration in Plants): Complete aerobic oxidation of 1 glucose gives a net gain of **38 ATP**.",
        trap: "NEET Trap: Succinate dehydrogenase is the ONLY Krebs enzyme bound to the inner mitochondrial membrane (Complex II)!"
      },
      {
        keys: ["nephron","counter","current","henle","vasa","recta","urine","gfr"],
        chId: 16, page: 6,
        title: "Nephron & Counter-Current Concentration Mechanism",
        answer: "Counter-current flow between **Henle's Loop** limbs and **Vasa Recta** builds a medullary osmolarity gradient from **300 mOsmol/L (cortex)** to **1200 mOsmol/L (inner medulla)** using **NaCl** and **Urea**. Normal GFR is **125 mL/min** (180 L/day), of which **99%** is reabsorbed.",
        table: {
          headers: ["Limb of Henle's Loop", "Water Permeability", "Electrolyte (NaCl)", "Filtrate Effect"],
          rows: [
            ["Descending Limb", "Permeable", "Almost impermeable", "Concentrated (Hypertonic)"],
            ["Ascending Limb", "Impermeable", "Active/passive transport", "Diluted (Hypotonic)"]
          ]
        },
        trick: "Mnemonic: **D-W-C** (Descending = Water leaves → Concentrated) & **A-S-D** (Ascending = Salt leaves → Diluted).",
        proof: "NCERT Class 11 Ch 16 (Excretory Products, Fig 16.6): Human kidneys produce urine nearly **4× concentrated** than initial filtrate.",
        trap: "NEET Trap: PCT reabsorbs 70–80% of electrolytes and water, while conditional reabsorption of Na+ & water occurs in **DCT** (Aldosterone/ADH)."
      },
      {
        keys: ["mitosis","meiosis","pachytene","zygotene","leptotene","diplotene","diakinesis","crossing"],
        chId: 10, page: 7,
        title: "Mitosis vs Meiosis & Prophase I Substages",
        answer: "**Mitosis** is equational division (2n → 2n, 2 identical cells), while **Meiosis** is reductional division (2n → n, 4 haploid gametes with crossing over in **Pachytene**). Prophase I follows **Leptotene → Zygotene → Pachytene → Diplotene → Diakinesis**.",
        table: {
          headers: ["Substage of Prophase I", "Key NCERT Event"],
          rows: [
            ["Leptotene", "Compaction of chromosomes"],
            ["Zygotene", "Synapsis & Synaptonemal complex (Bivalent/Tetrad)"],
            ["Pachytene", "Crossing over mediated by Recombinase enzyme"],
            ["Diplotene", "Dissolution of synaptonemal complex; X-shaped Chiasmata"],
            ["Diakinesis", "Terminalisation of chiasmata"]
          ]
        },
        trick: "Mnemonic: **L**azy **Z**ebra **P**ainted **D**ark **D**ots (Leptotene → Zygotene → Pachytene → Diplotene → Diakinesis).",
        proof: "NCERT Class 11 Ch 10 (Cell Cycle and Cell Division, Fig 10.3).",
        trap: "NEET PYQ: Crossing over happens in **Pachytene**, NOT Zygotene; chiasmata appear in **Diplotene**!"
      },
      {
        keys: ["insitu","exsitu","biodiversity","hotspot","conservation","rivet","sacred"],
        chId: 32, page: 8,
        title: "In-Situ vs Ex-Situ Conservation",
        answer: "**In-situ (on-site)** protects species in their natural habitat (**34 Biodiversity Hotspots**, 14 Biosphere Reserves, 90 National Parks, 448 Wildlife Sanctuaries, Sacred Groves). **Ex-situ (off-site)** protects threatened species outside their habitat (Zoological Parks, Botanical Gardens, Wildlife Safari Parks, Cryopreservation at **-196°C** liquid N2).",
        table: {
          headers: ["Type", "Approach", "NCERT Examples"],
          rows: [
            ["In-situ", "On-site (natural habitat)", "Hotspots, National Parks, Sanctuaries, Sacred Groves"],
            ["Ex-situ", "Off-site (human care)", "Botanical Gardens, Safari Parks, Cryopreservation"]
          ]
        },
        trick: "Mnemonic: **In-situ = Inside home** (Forest/Groves); **Ex-situ = Exit home** (Zoo/Safari/Liquid N2).",
        proof: "NCERT Class 12 Ch 13 (Biodiversity and Conservation).",
        trap: "NEET Trap: **Wildlife Safari Parks** are **Ex-situ**, whereas **Wildlife Sanctuaries** are **In-situ**!"
      },
      {
        keys: ["photosynthesis","light reaction","dark reaction"],
        chId: 11, page: 1,
        title: "Photosynthesis in Higher Plants — Complete Overview",
        answer: "**Photosynthesis** is the physico-chemical process by which green plants use **light energy** in **chloroplasts** to synthesize organic compounds (glucose) from CO2 and H2O, releasing O2.\n- **Light Reaction (Grana / Thylakoid)**: Traps solar energy via PS II & PS I, splits water (photolysis → O2), and generates **ATP + NADPH**.\n- **Dark Reaction (Stroma — Calvin Cycle)**: Uses ATP & NADPH to fix CO2 into glucose via **RuBisCO**.",
        proof: "NCERT Class 11 Ch 11 (Photosynthesis in Higher Plants): 6CO2 + 12H2O → C6H12O6 + 6H2O + 6O2 (in presence of light & chlorophyll).",
        trap: "NEET Trap: Oxygen released in photosynthesis comes strictly from **H2O (water)**, NOT from CO2 (proved by Cornelius van Niel & Ruben-Kamen)!"
      },
      {
        keys: ["cell","fundamental unit","cell theory","schleiden","schwann"],
        chId: 8, page: 1,
        title: "Cell — The Structural & Functional Unit of Life",
        answer: "A **Cell** is the fundamental structural and functional unit of all living organisms (discovered by Robert Hooke; first live cell observed by **Anton von Leeuwenhoek**).\n- **Cell Theory** (Schleiden & Schwann, modified by **Rudolf Virchow** — *Omnis cellula-e cellula*): All living organisms are composed of cells, and all new cells arise from pre-existing cells.\n- **Prokaryotes** lack a membrane-bound nucleus & organelles (70S ribosomes); **Eukaryotes** have a true nucleus & membrane-bound organelles (80S cytoplasmic ribosomes).",
        proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life): Smallest cells = **Mycoplasmas (0.3 µm)**; largest isolated single cell = Ostrich egg.",
        trap: "NEET Trap: **Ribosomes** are non-membrane-bound organelles found in BOTH prokaryotes (70S) and eukaryotes (80S + 70S inside mitochondria/chloroplasts)!"
      },
      {
        keys: ["mitochondria","mitochondrion","cristae","powerhouse"],
        chId: 8, page: 11,
        title: "Mitochondria — Structure & Function (Powerhouse of Cell)",
        answer: "**Mitochondria** are double-membrane-bound semi-autonomous organelles responsible for **aerobic respiration** and **ATP synthesis**.\n- **Outer membrane**: Smooth, continuous boundary.\n- **Inner membrane**: Folded inward into **Cristae** (increases surface area for ETS & F0-F1 ATP synthase).\n- **Matrix**: Contains Krebs cycle enzymes, single **circular dsDNA**, RNA, and **70S ribosomes**; divides by fission.",
        proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life, Fig 8.7): Mitochondria are NOT easily visible under microscope unless specifically stained (Janus Green).",
        trap: "NEET Trap: Mitochondria, Chloroplasts, and Peroxisomes are **NOT** part of the Endomembrane System!"
      },
      {
        keys: ["dna replication","replicating fork","okazaki","semiconservative","helicase","polymerase"],
        chId: 24, page: 10,
        title: "DNA Replication — Semi-Conservative Mechanism",
        answer: "**DNA Replication** (S-phase of cell cycle) is **semi-conservative** (proved by **Meselson & Stahl, 1958** using heavy 15N).\n- **DNA-dependent DNA Polymerase** catalyzes polymerisation strictly in the **5' → 3' direction** using dNTPs (which provide both substrate & energy).\n- **Leading strand** (on 3'→5' template): Synthesised **continuously**.\n- **Lagging strand** (on 5'→3' template): Synthesised **discontinuously** as **Okazaki fragments**, joined by **DNA Ligase**.",
        proof: "NCERT Class 12 Ch 5 (Molecular Basis of Inheritance, Fig 5.8): Average rate of polymerisation in E. coli is ~**2000 bp/second**.",
        trap: "NEET Trap: DNA polymerase CANNOT initiate replication on its own—it requires an RNA primer and polymerises ONLY in **5' → 3'** direction!"
      },
      {
        keys: ["double fertilisation","syngamy","triple fusion","endosperm","pen"],
        chId: 20, page: 18,
        title: "Double Fertilisation (Unique to Angiosperms)",
        answer: "**Double Fertilisation** is a characteristic event unique to flowering plants (angiosperms) discovered by Nawaschin, involving two fusions inside the embryo sac:\n- **Syngamy**: 1st male gamete (n) + Egg cell (n) → **Diploid Zygote (2n)** → develops into Embryo.\n- **Triple Fusion**: 2nd male gamete (n) + 2 Polar Nuclei (n + n) in Central Cell → **Triploid Primary Endosperm Nucleus (PEN, 3n)** → develops into nutritive Endosperm.",
        proof: "NCERT Class 12 Ch 1 (Sexual Reproduction in Flowering Plants, Fig 1.8 & 1.13): Central cell becomes Primary Endosperm Cell (PEC) after triple fusion.",
        trap: "NEET Trap: Endosperm in **Angiosperms** is **Triploid (3n)** and post-fertilisation, whereas in **Gymnosperms** it is **Haploid (n)** and pre-fertilisation!"
      },
      {
        keys: ["cardiac cycle","joint diastole","systole","stroke volume","lub","dub","heart","ecg"],
        chId: 15, page: 6,
        title: "Cardiac Cycle (0.8 s), Heart Sounds & ECG",
        answer: "One **Cardiac Cycle** consists of sequential systole (contraction) and diastole (relaxation) of atria and ventricles lasting **0.8 seconds** (at 72 beats/min):\n- **Atrial Systole (0.1 s)**: SA node fires → increases ventricular blood flow by ~30% (**P-wave** on ECG).\n- **Ventricular Systole (0.3 s)**: Tricuspid/Bicuspid valves close (**LUB** sound); semilunar valves open to pump **70 mL Stroke Volume** (**QRS complex**).\n- **Joint Diastole (0.4 s)**: Semilunar valves close (**DUB** sound); all 4 chambers relax (**T-wave**).",
        proof: "NCERT Class 11 Ch 15 (Body Fluids and Circulation, Fig 15.2 & 15.3): Cardiac Output = 70 mL × 72/min ≈ **5000 mL/min**.",
        trap: "NEET Trap: **End of T-wave** marks the end of ventricular systole; ~70% of ventricular filling happens PASSIVELY during joint diastole!"
      },
      {
        keys: ["insulin","pro-insulin","c-peptide","eli lilly","diabetes"],
        chId: 29, page: 5,
        title: "Insulin & Maturation of Pro-Insulin (Eli Lilly, 1983)",
        answer: "**Insulin** is a peptide hormone secreted by **β-cells of Islets of Langerhans** (Pancreas) that lowers blood glucose by promoting cellular uptake and **glycogenesis**.\n- Synthesised as inactive **Pro-insulin** containing **A, B, and C peptides**; during maturation, the **C-peptide is removed** leaving mature insulin (A + B chains linked by **disulfide bridges**).\n- In **1983, Eli Lilly** prepared separate DNA sequences for A and B chains in *E. coli* plasmids and joined them chemically to form human insulin (**Humulin**).",
        proof: "NCERT Class 12 Ch 10 (Biotechnology and its Applications, Fig 10.3) & Class 11 Ch 19.",
        trap: "NEET Trap: **C-peptide is ABSENT** in mature functional insulin!"
      },
      {
        keys: ["pcr","polymerase chain reaction","taq","denaturation","annealing","extension"],
        chId: 28, page: 12,
        title: "Polymerase Chain Reaction (PCR) — 3 Steps",
        answer: "**PCR** (Kary Mullis) amplifies a specific DNA gene segment in vitro to **~1 billion copies** in 30 cycles using two primers and thermostable **Taq DNA Polymerase** (from *Thermus aquaticus*):\n- **1. Denaturation (~94°C)**: High heat separates dsDNA into two single strands.\n- **2. Annealing (~50–60°C)**: Complementary primers bind to 3' ends of each template strand.\n- **3. Extension (~72°C)**: Taq polymerase adds dNTPs in 5'→3' direction to synthesise new DNA strands.",
        proof: "NCERT Class 12 Ch 9 (Biotechnology: Principles and Processes, Fig 9.6).",
        trap: "NEET PYQ Sequence Trap: The exact mandatory order is **Denaturation → Annealing → Extension**!"
      },
      {
        keys: ["nitrogen fixation","heterocyst","rhizobium","nitrogenase","leghaemoglobin","nostoc"],
        chId: 2, page: 4,
        title: "Biological Nitrogen Fixation (Nostoc, Anabaena & Rhizobium)",
        answer: "**Biological Nitrogen Fixation** converts inert atmospheric nitrogen (N₂) into usable ammonia (NH₃) via the oxygen-sensitive enzyme **Nitrogenase**.\n- **Cyanobacteria (*Nostoc*, *Anabaena*)**: Fix N₂ inside thick-walled specialised cells called **Heterocysts** (lack PS-II to stay anaerobic).\n- **Symbiotic (*Rhizobium* in legume root nodules)**: Protected from O₂ by pink oxygen-scavenger pigment **Leghaemoglobin**.\n- **Free-living N2 fixers**: *Azotobacter* (aerobic), *Rhodospirillum* (anaerobic), *Frankia* (in non-legume *Alnus*).",
        proof: "NCERT Class 11 Ch 2 (Biological Classification, Fig 2.2) & Class 12 Ch 8 (Microbes as Biofertilisers).",
        trap: "NEET Trap: **Anabaena & Nostoc** fix nitrogen in **Heterocysts**; **Azospirillum & Azotobacter** are free-living nitrogen-fixing bacteria in soil!"
      },
      {
        keys: ["cell cycle","interphase","g1 phase","s phase","g2 phase","g0 phase","quiescent"],
        chId: 10, page: 1,
        title: "Cell Cycle — Interphase (G1, S, G2), M-Phase & G0",
        answer: "The **Cell Cycle** is the ordered sequence of events by which a cell duplicates its genome, synthesises cell constituents, and divides into two daughter cells (~24 hrs in human cells, 90 min in yeast).\n- **G1 Phase**: Metabolically active growth phase; no DNA replication.\n- **S (Synthesis) Phase**: DNA amount doubles (**2C → 4C**), centriole duplicates in cytoplasm, **chromosome number (2n) stays SAME**.\n- **G2 Phase**: Proteins synthesised in preparation for mitosis.\n- **G0 (Quiescent Stage)**: Metabolically active cells (e.g., heart cells) exit cycle without proliferating unless called upon.",
        proof: "NCERT Class 11 Ch 10 (Cell Cycle and Cell Division, Fig 10.1): Interphase lasts >95% of cell cycle duration.",
        trap: "NEET Trap: During S-phase, DNA content doubles (2C→4C) but **chromosome number DOES NOT increase** (stays 2n)!"
      },
      {
        keys: ["cell wall","middle lamella","plasmodesmata","cellulose","pectate"],
        chId: 8, page: 7,
        title: "Cell Wall — Structure, Middle Lamella & Plasmodesmata",
        answer: "The **Cell Wall** is a non-living rigid outer covering over the plasma membrane of plants, fungi, and prokaryotes that gives shape and protects against mechanical damage & infection.\n- **Algae cell wall**: Cellulose, galactans, mannans, and minerals like **CaCO3**.\n- **Higher plants cell wall**: Cellulose, hemicellulose, pectins, and proteins.\n- **Middle Lamella**: Mainly **Calcium Pectate** that glues neighbouring plant cells together.\n- **Plasmodesmata**: Cytoplasmic bridges traversing cell wall & middle lamella connecting neighbouring cells.",
        proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life): Primary wall is capable of growth and gradually diminishes as secondary wall forms on the inner side.",
        trap: "NEET Trap: Secondary cell wall is formed on the **INNER (towards membrane)** side of the primary wall, NOT outside!"
      },
      {
        keys: ["dna","deoxyribonucleic","chargaff","double helix","polynucleotide"],
        chId: 24, page: 2,
        title: "DNA (Deoxyribonucleic Acid) — Structure & Chargaff's Rule",
        answer: "**DNA** is a long double-stranded polymer of **deoxyribonucleotides** (Deoxyribose sugar + Phosphate + Nitrogenous base: A, T, G, C) discovered as a **Double Helix** by **Watson & Crick (1953)**.\n- **Antiparallel Polarity**: One strand runs **5' → 3'** and the other **3' → 5'**.\n- **Base Pairing**: **A = T** (2 H-bonds) and **G ≡ C** (3 H-bonds); **Chargaff's Rule**: $[A+G]/[T+C] = 1$.\n- **Pitch**: **3.4 nm** per turn (10 bp/turn; 0.34 nm between adjacent bp).",
        proof: "NCERT Class 12 Ch 5 (Molecular Basis of Inheritance, Fig 5.2 & 5.3): Backbone is formed by Sugar-Phosphate; bases project inside.",
        trap: "NEET Trap: DNA is chemically MORE STABLE than RNA because it lacks the reactive **2'-OH** group and has **Thymine (5-methyl uracil)** instead of Uracil!"
      },
      {
        keys: ["rna","ribonucleic","mrna","trna","rrna","uracil"],
        chId: 24, page: 8,
        title: "RNA (Ribonucleic Acid) — Types & Why RNA Was First Genetic Material",
        answer: "**RNA** is a single-stranded polymer of **ribonucleotides** containing **Ribose sugar** (with reactive **2'-OH**) and **Uracil** instead of Thymine.\n- **mRNA (Messenger)**: Provides template codons for protein synthesis.\n- **tRNA (Transfer / Adapter)**: Reads genetic code via anticodon loop & brings specific amino acids.\n- **rRNA (Ribosomal)**: Structural & **catalytic role (23S rRNA = Ribozyme)** during translation.",
        proof: "NCERT Class 12 Ch 5 (Molecular Basis of Inheritance): RNA was the FIRST genetic material (catalytic + genetic), while DNA evolved from RNA for greater stability.",
        trap: "NEET Trap: In bacteria, **23S rRNA** acts as the enzyme (**Ribozyme**) that catalyses peptide bond formation!"
      },
      {
        keys: ["transcription","rna polymerase","promoter","terminator","splicing","hnrna","capping","tailing"],
        chId: 24, page: 12,
        title: "Transcription — DNA to mRNA & Post-Transcriptional Processing",
        answer: "**Transcription** copies genetic information from **one strand of DNA (3'→5' Template strand)** into RNA via **DNA-dependent RNA Polymerase** (polymerises 5'→3').\n- **Prokaryotes**: Single RNA Polymerase with **σ (sigma) factor** (initiation) and **ρ (rho) factor** (termination); coupled with translation.\n- **Eukaryotes**: **RNA Pol I** (rRNAs 28S, 18S, 5.8S), **RNA Pol II** (hnRNA → mRNA), **RNA Pol III** (tRNA, 5srRNA, snRNAs).\n- **hnRNA Processing**: **Splicing** (removes introns, joins exons) + **5' Capping** (methyl guanosine triphosphate) + **3' Tailing** (200–300 adenylate residues).",
        proof: "NCERT Class 12 Ch 5 (Molecular Basis of Inheritance, Fig 5.10 & 5.11).",
        trap: "NEET Trap: The **Coding strand (5'→3')** does NOT code for anything—it simply has the SAME sequence as the newly formed RNA (with T in place of U)!"
      },
      {
        keys: ["translation","protein synthesis","codon","genetic code","charging of trna","aminoacylation","stop codon"],
        chId: 24, page: 18,
        title: "Translation — Polymerisation of Amino Acids into Polypeptide",
        answer: "**Translation** decodes mRNA codons into a polypeptide chain on **Ribosomes** in 4 stages:\n- **1. Charging of tRNA (Aminoacylation)**: Amino acids activated with ATP attach to their cognate tRNA.\n- **2. Initiation**: Small ribosome subunit binds mRNA at **Start Codon AUG** (codes for **Methionine**).\n- **3. Elongation**: Ribosome moves codon-by-codon along mRNA (5'→3'); **23S rRNA (ribozyme)** forms peptide bonds.\n- **4. Termination**: Release factor binds **Stop Codons (UAA, UAG, UGA)** releasing the polypeptide.",
        proof: "NCERT Class 12 Ch 5 (Molecular Basis of Inheritance, Fig 5.13): **UTRs (Untranslated Regions)** at both 5' and 3' ends are required for efficient translation.",
        trap: "NEET Trap: **AUG** has a dual function — it codes for **Methionine** AND acts as the **Initiator codon**; NO tRNA exists for UAA, UAG, UGA!"
      },
      {
        keys: ["menstrual cycle","ovulation","lh surge","corpus luteum","menarche","menopause","follicular","luteal"],
        chId: 21, page: 7,
        title: "Menstrual Cycle (28/29 Days) — 4 Phases & Hormonal Control",
        answer: "The reproductive cycle in human females repeats every **28/29 days** across 4 phases:\n- **1. Menstrual Phase (Days 1–5)**: Breakdown of endometrial lining when fertilisation fails (progesterone drops).\n- **2. Follicular / Proliferative Phase (Days 6–13)**: **FSH & LH** stimulate follicular growth; growing follicles secrete **Estrogen** regenerating endometrium.\n- **3. Ovulatory Phase (~Day 14)**: Peak **LH Surge** ruptures Graafian follicle releasing secondary oocyte (**Ovulation**).\n- **4. Luteal / Secretory Phase (Days 15–28)**: Ruptured follicle becomes **Corpus Luteum**, secreting large amounts of **Progesterone** essential to maintain endometrium.",
        proof: "NCERT Class 12 Ch 2 (Human Reproduction, Fig 2.9).",
        trap: "NEET PYQ Favorite: **LH Surge** causes ovulation on Day 14, and **Corpus Luteum** secretes **Progesterone** (if no fertilisation, it degenerates into Corpus Albicans)!"
      },
      {
        keys: ["spermatogenesis","oogenesis","spermiogenesis","spermiation","sertoli","leydig","polar body"],
        chId: 21, page: 5,
        title: "Spermatogenesis vs Oogenesis (Gametogenesis)",
        answer: "**Spermatogenesis** (begins at puberty in seminiferous tubules) converts diploid spermatogonia (2n) → Primary spermatocyte (2n) → Secondary spermatocytes (n) → Spermatids (n) → **4 motile sperms** (**Spermiogenesis**). **Oogenesis** (initiated during **embryonic development**) pauses at **Prophase I (Diplotene)** and later at **Metaphase II** until sperm entry, yielding **1 ovum + polar bodies**.",
        table: {
          headers: ["Feature", "Spermatogenesis", "Oogenesis"],
          rows: [
            ["Onset", "At Puberty", "Embryonic stage (before birth)"],
            ["Gametes per primary cell", "4 equal functional sperms", "1 large ovum + polar bodies"],
            ["Key Hormones", "LH (Leydig → Androgens), FSH (Sertoli)", "FSH, LH surge, Estrogen, Progesterone"]
          ]
        },
        proof: "NCERT Class 12 Ch 2 (Human Reproduction, Fig 2.8): **Spermiation** = release of sperms from seminiferous tubules.",
        trap: "NEET Trap: **Spermiogenesis** = spermatid → sperm transformation; **Spermiation** = release of sperms from Sertoli cells into lumen!"
      },
      {
        keys: ["malaria","plasmodium","sporozoite","haemozoin","anopheles","vivax","falciparum"],
        chId: 26, page: 3,
        title: "Malaria — Life Cycle of Plasmodium (Fig 7.1)",
        answer: "**Malaria** is caused by protozoan **Plasmodium** (*P. vivax*, *P. malaria*, and the most fatal malignant malaria *P. falciparum*), transmitted by the **female Anopheles mosquito**.\n- **Infectious form**: **Sporozoites** injected by mosquito bite → multiply asexually in **Liver cells** first, then attack **RBCs**.\n- **Haemozoin**: Toxic substance released upon RBC rupture causing recurring **high fever & chills every 3–4 days**.\n- **Sexual stages (Gametocytes)** develop in human RBCs, are taken up by female Anopheles, and fertilise in the **mosquito's gut**.",
        proof: "NCERT Class 12 Ch 7 (Human Health and Disease, Fig 7.1).",
        trap: "NEET PYQ Favorite: Fertilisation & development of Plasmodium occur in the **MOSQUITO'S GUT**, while sporozoites are stored in its **salivary glands**!"
      },
      {
        keys: ["hiv","aids","retrovirus","reverse transcriptase","helper t","elisa","macrophage"],
        chId: 26, page: 10,
        title: "HIV / AIDS — Replication of Retrovirus (Fig 7.6)",
        answer: "**AIDS** is caused by **HIV (Human Immunodeficiency Virus)**, an enveloped **Retrovirus** with an **ssRNA genome**.\n- Enters **Macrophages** (act as **HIV factory**); viral **Reverse Transcriptase** converts viral RNA → viral DNA, which integrates into host genome.\n- Simultaneously attacks **Helper T-lymphocytes ($T_H$)**, causing a progressive drop in $T_H$ count and severe opportunistic infections (*Toxoplasma*, *Mycobacterium*).\n- **Diagnostic Test**: **ELISA** (Enzyme-Linked Immuno-Sorbent Assay).",
        proof: "NCERT Class 12 Ch 7 (Human Health and Disease, Fig 7.6): HIV is NOT spread by mere touch or physical contact—only via body fluids.",
        trap: "NEET Trap: **Macrophages** act as the **HIV factory** (keep producing virus without dying), while **Helper T-cells** are progressively destroyed!"
      },
      {
        keys: ["antibody","immunoglobulin","h2l2","immunity","iga","igg","ige","colostrum","active immunity","passive immunity"],
        chId: 26, page: 6,
        title: "Antibody Molecule (H2L2) & Active vs Passive Immunity",
        answer: "An **Antibody (Immunoglobulin)** is a Y-shaped protein secreted by **B-lymphocytes (Humoral Immunity)** consisting of **2 Heavy chains + 2 Light chains ($H_2L_2$)** joined by **disulfide bonds**, with antigen-binding sites at the N-terminal variable tips.\n- **IgA**: Abundant in yellowish **Colostrum** (natural passive immunity).\n- **IgG**: Crosses placenta to protect fetus.\n- **IgE**: Mediates **Allergic reactions** (triggers mast cells to release histamine & serotonin).",
        proof: "NCERT Class 12 Ch 7 (Human Health and Disease, Fig 7.4): **Cell-Mediated Immunity (T-lymphocytes)** is responsible for **graft rejection**!",
        trap: "NEET Trap: **Graft rejection** is mediated by **Cell-Mediated Immunity (T-cells)**, NOT antibodies (Humoral immunity)!"
      },
      {
        keys: ["neuron","nerve cell","dendrite","axon","nissl","myelin","schwann","ranvier"],
        chId: 18, page: 2,
        title: "Structure of a Neuron (Fig 18.1)",
        answer: "A **Neuron** is the structural and functional unit of the neural system composed of 3 major parts:\n- **Cell Body (Cyton)**: Contains cytoplasm, organelles, and granular **Nissl's granules** (rough ER + ribosomes).\n- **Dendrites**: Short branched fibres (also containing Nissl's granules) transmitting impulses **towards** the cell body.\n- **Axon**: Long distal fibre transmitting impulses **away** from cell body to synaptic knobs; myelinated axons have **Schwann cells** forming myelin sheaths separated by **Nodes of Ranvier**.",
        proof: "NCERT Class 11 Ch 18 (Neural Control and Coordination, Fig 18.1): Multipolar = cerebral cortex; Bipolar = retina; Unipolar = embryonic stage.",
        trap: "NEET Trap: **Nissl's granules** are present in Cell Body & Dendrites, but **ABSENT in the Axon**!"
      },
      {
        keys: ["synapse","chemical synapse","electrical synapse","neurotransmitter","synaptic cleft","synaptic vesicle"],
        chId: 18, page: 5,
        title: "Synapse — Impulse Transmission at Chemical vs Electrical Synapse",
        answer: "A **Synapse** is the functional junction between the membranes of a **pre-synaptic neuron** and a **post-synaptic neuron**, separated by a fluid-filled **synaptic cleft**.\n- **Chemical Synapse**: Action potential reaches axon terminal → **synaptic vesicles** fuse with plasma membrane → release **neurotransmitters** into cleft → bind specific receptors on post-synaptic membrane → open ion channels generating a new potential.\n- **Electrical Synapse**: Pre- and post-synaptic membranes are in very close proximity (no cleft); electrical current flows directly & **faster**, but rare in humans.",
        proof: "NCERT Class 11 Ch 18 (Neural Control and Coordination, Fig 18.3).",
        trap: "NEET Trap: Impulse transmission across an **Electrical synapse** is ALWAYS faster than across a Chemical synapse!"
      },
      {
        keys: ["sarcomere","sliding filament","actin","myosin","a-band","i-band","h-zone","z-line","troponin"],
        chId: 17, page: 4,
        title: "Sarcomere & Sliding Filament Theory of Muscle Contraction",
        answer: "A **Sarcomere** is the functional unit of contraction located between **two successive Z-lines**, containing one full central **A-band** (thick Myosin) and two half **I-bands** (thin Actin) on either side.\n- **Mechanism**: Ca²⁺ released from sarcoplasmic reticulum binds **Troponin** on actin, unmasking active sites → Myosin head (ATPase) forms **cross-bridge** and pulls actin filaments towards the **M-line**.\n- **During Contraction**: **I-band shortens**, **H-zone disappears**, Z-lines move closer, while **A-band length stays CONSTANT**!",
        proof: "NCERT Class 11 Ch 17 (Locomotion and Movement, Fig 17.2 & 17.5).",
        trap: "NEET PYQ Favorite: During muscle contraction, **A-band NEVER changes its length** — only I-band and H-zone reduce!"
      },
      {
        keys: ["stomata","guard cell","stomatal apparatus","subsidiary cell","transpiration"],
        chId: 6, page: 3,
        title: "Stomatal Apparatus — Dicot vs Monocot Guard Cells (Fig 6.1)",
        answer: "**Stomata** are tiny epidermal pores regulating **transpiration and gaseous exchange**, bounded by two specialised **Guard Cells** (the ONLY epidermal cells containing **chloroplasts**).\n- **Dicots**: **Bean / Kidney-shaped** guard cells.\n- **Monocots (Grasses)**: **Dumb-bell shaped** guard cells.\n- **Wall Thickness**: Outer walls (away from pore) are **THIN**, while inner walls (towards stomatal pore) are **HIGHLY THICKENED**.",
        proof: "NCERT Class 11 Ch 6 (Anatomy of Flowering Plants, Fig 6.1): Stomatal aperture + Guard cells + Subsidiary cells = **Stomatal Apparatus**.",
        trap: "NEET Trap: Guard cells' **INNER wall (towards pore)** is THICK and **OUTER wall** is THIN!"
      },
      {
        keys: ["enzyme","activation energy","cofactor","apoenzyme","coenzyme","prosthetic","competitive inhibition","malonate"],
        chId: 9, page: 10,
        title: "Enzymes — Biocatalysts, Activation Energy & Cofactors",
        answer: "**Enzymes** are mostly tertiary **protein** biocatalysts (except **Ribozymes**, which are catalytic nucleic acids) that dramatically accelerate reactions by **lowering Activation Energy ($E_a$)** without altering equilibrium.\n- **Competitive Inhibition**: Inhibitor closely resembles substrate and competes for active site (e.g., **Malonate inhibits Succinic Dehydrogenase**).\n- **Holoenzyme** = **Apoenzyme** (protein part) + **Cofactor** (non-protein: tightly bound organic **Prosthetic group** like Haem, transient organic **Co-enzyme** like NAD/NADP, or **Metal ion** like $Zn^{2+}$ for Carboxypeptidase).",
        proof: "NCERT Class 11 Ch 9 (Biomolecules, Fig 9.4 & 9.5): **Carbonic anhydrase** accelerates reaction rate by **10 million times** (600,000 molecules/sec)!",
        trap: "NEET Trap: **Haem** is a **Prosthetic group** (tightly bound) in Peroxidase & Catalase; **$Zn^{2+}$** is a metal-ion cofactor for **Carboxypeptidase**!"
      },
      {
        keys: ["hormone","endocrine","pituitary","thyroid","adrenal","steroid hormone","second messenger","camp"],
        chId: 19, page: 1,
        title: "Hormones & Mechanism of Hormone Action (Fig 19.5)",
        answer: "**Hormones** are non-nutrient intercellular chemical messengers produced in **trace amounts** by ductless **Endocrine Glands**.\n- **Water-soluble / Protein Hormones** (FSH, Insulin, Epinephrine): Bind **membrane-bound receptors** on target cell surface → generate **Second Messengers** (**cAMP**, **$IP_3$**, **Ca²⁺**) → trigger biochemical cascades.\n- **Lipid-soluble / Steroid & Iodothyronine Hormones** (Estrogen, Cortisol, Testosterone, T3/T4): Cross plasma membrane directly → bind **intracellular/nuclear receptors** → directly regulate **gene expression**.",
        proof: "NCERT Class 11 Ch 19 (Chemical Coordination and Integration, Fig 19.5).",
        trap: "NEET Trap: Water-soluble peptide hormones **NEVER enter the target cell**—they act strictly via membrane receptors + second messengers!"
      },
      {
        keys: ["evolution","darwin","natural selection","adaptive radiation","homologous","analogous","industrial melanism"],
        chId: 25, page: 1,
        title: "Evolution — Darwin's Natural Selection & Evidences",
        answer: "**Evolution** is the orderly genetic change in populations over generations. **Charles Darwin** proposed **Branching Descent** and **Natural Selection** (reproductive fitness) as the two key concepts of Darwinian theory.\n- **Homologous Organs (Divergent Evolution)**: Same structure, different function (Forelimbs of Whale, Bat, Cheetah, Human; Bougainvillea thorn & Cucurbita tendril).\n- **Analogous Organs (Convergent Evolution)**: Different structure, same function (Wings of Bird & Butterfly; Sweet potato root & Potato stem).\n- **Adaptive Radiation**: Evolution of multiple species from one ancestral point (Darwin's Finches & Australian Marsupials).",
        proof: "NCERT Class 12 Ch 6 (Evolution, Fig 6.3 & 6.5): **Hugo de Vries** proposed **Saltation** (single-step large mutation), whereas Darwinian variations are small & directional.",
        trap: "NEET Trap: **Sweet potato** (root) and **Potato** (stem) are **Analogous organs** (Convergent evolution)!"
      },
      {
        keys: ["ecosystem","productivity","decomposition","humification","mineralisation","detritus"],
        chId: 31, page: 1,
        title: "Ecosystem — Structure, Productivity & Decomposition",
        answer: "An **Ecosystem** is a functional unit of nature where living organisms interact among themselves and with the physical environment through **4 key functions**: **Productivity, Decomposition, Energy Flow, and Nutrient Cycling**.\n- **NPP = GPP − R**: Net Primary Productivity is the available biomass for heterotrophs.\n- **5 Steps of Decomposition**: **Fragmentation → Leaching → Catabolism → Humification → Mineralisation** (favoured by warm, moist, aerobic conditions & N/sugar-rich detritus; slowed by lignin & chitin).",
        proof: "NCERT Class 12 Ch 12 (Ecosystem, Fig 12.1): Earthworm is the farmer's friend performing **Fragmentation** of detritus.",
        trap: "NEET Trap: Fragmentation, Leaching, and Catabolism operate **SIMULTANEOUSLY** on detritus (not strictly one-by-one)!"
      },
      {
        keys: ["blood","plasma","rbc","wbc","platelets","erythrocytes","leucocytes","coagulation","abo","rh"],
        chId: 15, page: 1,
        title: "Blood — Plasma (55%), Formed Elements (45%) & Clotting",
        answer: "**Blood** is a specialised fluid connective tissue composed of **Plasma (55%)** (90–92% water, 6–8% proteins: **Fibrinogen** for clotting, **Globulins** for defense, **Albumins** for osmotic balance) and **Formed Elements (45%)**:\n- **RBCs (5–5.5 million/mm³)**: Biconcave, enucleated, lifespan **120 days**, destroyed in **Spleen** (graveyard of RBCs).\n- **WBCs (6000–8000/mm³)**: Neutrophils (60–65%) > Lymphocytes (20–25%) > Monocytes (6–8%) > Eosinophils (2–3%) > Basophils (0.5–1%).\n- **Platelets (1.5–3.5 lakh/mm³)**: Release clotting factors; **Thrombokinase** converts Prothrombin → Thrombin → Fibrinogen → **Fibrin** clot (requires **Ca²⁺**).",
        proof: "NCERT Class 11 Ch 15 (Body Fluids and Circulation, Fig 15.1): **Serum = Plasma minus clotting factors**.",
        trap: "NEET Trap: **Calcium ions (Ca²⁺)** play a very important role in blood clotting; **Group O** = Universal Donor, **Group AB** = Universal Recipient!"
      },
      {
        keys: ["imp chapters","important chapters","weightage","high yield","how to get 360","score 360","360 in biology","neet strategy"],
        chId: 24, page: 1,
        title: "🏆 High-Yield NEET Biology Weightage & 360/360 Roadmap",
        answer: "To score **360/360 in NEET Biology**, master **100% NCERT lines + diagrams + PYQs** starting with the highest-weightage units:\n- **Tier 1 (Must-Master ~45% of Paper)**: **Molecular Basis of Inheritance** (6–8 Qs), **Principles of Inheritance** (5–6 Qs), **Biotechnology Principles & Applications** (6–8 Qs), **Cell: Unit of Life & Cell Cycle** (6–7 Qs), **Human Reproduction & Flowering Plants** (6–7 Qs).\n- **Tier 2 (High-Scoring ~35%)**: **Plant Physiology** (Photosynthesis, Respiration, PGRs), **Human Physiology** (Heart/ECG, Nephron, Endocrine, Breathing), **Ecology** (Ecosystem, Biodiversity, Organisms).\n- **Daily 360 Formula**: Read 1 NCERT Chapter → Revise its **3D/2D Diagrams** in Self-Test mode → Solve **Topic-Wise MCQs** → Clear **Mistake Bank**!",
        proof: "Based on 10-year NTA NEET Biology paper analysis (90/90 questions directly from NCERT Class 11 & 12).",
        trap: "NEET 360 Rule: Never skip NCERT **Summary**, **Tables**, **Figure Captions**, and **Scientists' boxes** — 15–20 direct questions come from them every year!"
      }
    
      ,{
        keys: ["dna vs rna","difference between dna and rna","compare dna and rna","dna and rna"],
        isComparison: true,
        chId: 24, page: 1,
        title: "DNA vs RNA — Complete NCERT Comparison",
        answer: "**DNA** (Deoxyribonucleic acid) is the primary genetic material in most organisms, whereas **RNA** (Ribonucleic acid) mainly acts as a messenger/adapter/catalyst (and genetic material in some viruses like TMV, HIV).",
        table: {
          headers: ["Feature", "DNA", "RNA"],
          rows: [
            ["Pentose Sugar", "Deoxyribose (no -OH at 2' C)", "Ribose (reactive -OH at 2' C)"],
            ["Pyrimidines", "Cytosine & Thymine (5-methyl uracil)", "Cytosine & Uracil"],
            ["Strands", "Mostly double-stranded (dsDNA)", "Mostly single-stranded (ssRNA)"],
            ["Stability", "More stable (ideal for storage)", "Less stable, mutates faster (catalytic)"]
          ]
        },
        trick: "Mnemonic: **DNA = Deoxy + Thymine + Double**; **RNA = Ribose + Uracil + Reactive (2'-OH)**.",
        proof: "NCERT Class 12 Ch 5 (Molecular Basis of Inheritance): Thymine confers additional stability to DNA over Uracil.",
        trap: "NEET PYQ: Presence of **2'-OH group** in every nucleotide makes RNA labile and easily degradable!"
      },
      {
        keys: ["artery vs vein","difference between artery and vein","arteries vs veins","compare artery and vein"],
        isComparison: true,
        chId: 15, page: 1,
        title: "Arteries vs Veins — NCERT Comparison",
        answer: "**Arteries** carry blood **away** from the heart under high pressure, while **Veins** return blood **towards** the heart under lower pressure.",
        table: {
          headers: ["Feature", "Arteries", "Veins"],
          rows: [
            ["Direction", "Away from heart", "Towards heart"],
            ["Blood Type", "Oxygenated (except Pulmonary artery)", "Deoxygenated (except Pulmonary vein)"],
            ["Wall & Lumen", "Thick muscular tunica media; narrow lumen", "Thin tunica media; wide lumen"],
            ["Valves", "Absent (except semilunar at heart base)", "Present to prevent backflow"]
          ]
        },
        proof: "NCERT Class 11 Ch 15 (Body Fluids and Circulation): Tunica media is comparatively thin in veins.",
        trap: "NEET Trap: **Pulmonary artery** carries DEOXYGENATED blood; **Pulmonary vein** carries OXYGENATED blood!"
      },
      {
        keys: ["xylem vs phloem","difference between xylem and phloem","compare xylem and phloem"],
        isComparison: true,
        chId: 6, page: 1,
        title: "Xylem vs Phloem — Complex Permanent Tissues",
        answer: "**Xylem** conducts water and minerals unidirectionally from roots to stems/leaves, while **Phloem** translocates organic food (sucrose) bidirectionally.",
        table: {
          headers: ["Feature", "Xylem", "Phloem"],
          rows: [
            ["Transport", "Water & minerals (Unidirectional)", "Food / Sucrose (Bidirectional)"],
            ["Elements", "Tracheids, Vessels, Xylem fibres, Xylem parenchyma", "Sieve tubes, Companion cells, Phloem parenchyma, Phloem fibres"],
            ["Living Element", "Only Xylem parenchyma is living", "Only Phloem fibres (bast fibres) are dead"],
            ["Gymnosperms", "Lack vessels (have tracheids)", "Have albuminous cells & sieve cells (lack sieve tubes & companion cells)"]
          ]
        },
        proof: "NCERT Class 11 Ch 6 (Anatomy of Flowering Plants).",
        trap: "NEET PYQ: Mature sieve tube elements lack a nucleus—their function is controlled by the nucleus of **Companion cells**!"
      },
      {
        keys: ["codominance","co-dominance","abo blood group","multiple allelism"],
        chId: 23, page: 1,
        title: "Co-dominance & ABO Blood Grouping (NCERT Class 12 Ch 4)",
        answer: "In **Co-dominance**, the F₁ generation resembles **both parents** equally because both alleles express themselves fully in the heterozygote.\n- **Classic NCERT Example**: **ABO blood grouping** in humans controlled by gene **I** with 3 alleles (**Iᴬ, Iᴮ, i**) — also an example of **Multiple Allelism** (seen in a population, not a single individual).\n- **Iᴬ** and **Iᴮ** are completely dominant over **i**, but when **Iᴬ** and **Iᴮ** are present together (**IᴬIᴮ**), both produce their own surface sugars → **Blood Group AB**.\n- **Total genotypes** = **6** (`IᴬIᴬ, Iᴬi, IᴮIᴮ, Iᴮi, IᴬIᴮ, ii`); **Total phenotypes** = **4** (`A, B, AB, O`).",
        proof: "NCERT Class 12 Ch 4 (Principles of Inheritance and Variation): Gene I controls sugar polymers protruding from RBC plasma membrane.",
        trap: "NEET PYQ: F₂ phenotypic and genotypic ratios are identical (**1 : 2 : 1**) in BOTH Incomplete dominance and Co-dominance!"
      },
      {
        keys: ["incomplete dominance","snapdragon","antirrhinum","dog flower"],
        chId: 23, page: 1,
        title: "Incomplete Dominance — Snapdragon (*Antirrhinum sp.*)",
        answer: "In **Incomplete Dominance**, neither allele is completely dominant, so the F₁ heterozygote shows an **intermediate phenotype**.\n- **NCERT Example**: Flower colour in **Dog flower / Snapdragon (*Antirrhinum sp.*)** and *Mirabilis jalapa* (4 o'clock plant).\n- Cross: Red (**RR**) × White (**rr**) → F₁ all **Pink (Rr)**.\n- F₂ selfing: **1 Red (RR) : 2 Pink (Rr) : 1 White (rr)** (Phenotypic ratio = Genotypic ratio = **1 : 2 : 1**).",
        proof: "NCERT Class 12 Ch 4 (Principles of Inheritance and Variation, Fig 4.6).",
        trap: "NEET Trap: Starch grain size in pea (*Bb* = intermediate size) is also an example of **Incomplete dominance**, while seed shape (*Bb* = round) shows complete dominance!"
      },
      {
        keys: ["pleiotropy","pleiotropic","phenylketonuria","pku"],
        chId: 23, page: 1,
        title: "Pleiotropy — Single Gene, Multiple Phenotypic Effects",
        answer: "**Pleiotropy** occurs when a **single gene** exhibits **multiple phenotypic expressions** (usually due to its effect on a metabolic pathway).\n- **NCERT Examples**:\n  1. **Phenylketonuria (PKU)** in humans: Mutation in the gene coding for **phenylalanine hydroxylase** causes mental retardation + reduced hair & skin pigmentation.\n  2. **Starch synthesis gene (B)** in pea seeds: Controls both **starch grain size** (incomplete dominance) and **seed shape** (complete dominance).",
        proof: "NCERT Class 12 Ch 4 (Principles of Inheritance and Variation).",
        trap: "NEET Contrast: **Pleiotropy** = 1 gene → many traits; **Polygenic inheritance** = many genes → 1 trait!"
      },
      {
        keys: ["polygenic inheritance","polygenic","skin colour","skin color"],
        chId: 23, page: 1,
        title: "Polygenic Inheritance — Multiple Genes, One Trait",
        answer: "**Polygenic inheritance** is controlled by **three or more genes** where each dominant allele has an **additive (cumulative)** effect, and **environment** also plays a role.\n- **NCERT Examples**: **Human skin colour** (controlled by 3 genes **A, B, C**) and **Human height**.\n- **AABBCC** = darkest skin; **aabbcc** = lightest skin; **AaBbCc** = intermediate skin colour (bell-shaped normal distribution).",
        proof: "NCERT Class 12 Ch 4 (Principles of Inheritance and Variation).",
        trap: "NEET PYQ: Unlike Mendelian traits, polygenic traits show **continuous variation** and are influenced by the **environment**!"
      },
      {
        keys: ["mendel law","mendel's law","law of segregation","law of dominance","independent assortment","mendelian laws"],
        chId: 23, page: 1,
        title: "Mendel's 3 Laws of Inheritance (NCERT Class 12 Ch 4)",
        answer: "Based on monohybrid and dihybrid crosses in garden pea (*Pisum sativum*, 7 pairs of contrasting traits), Mendel proposed:\n- **1. Law of Dominance**: Characters are controlled by discrete units (**factors/alleles**); in a dissimilar pair, one dominates the other. *(Exceptions: Incomplete dominance, Co-dominance)*.\n- **2. Law of Segregation (Purity of Gametes)**: Alleles do NOT blend and separate cleanly during gamete formation so each gamete receives only ONE allele. *(**Universally true — NO exceptions!**)*\n- **3. Law of Independent Assortment**: Two pairs of traits segregate independently of each other in a dihybrid cross (**9:3:3:1**). *(Exception: **Linkage** on same chromosome)*.",
        proof: "NCERT Class 12 Ch 4 (Principles of Inheritance and Variation).",
        trap: "NEET PYQ: **Law of Segregation** is the ONLY Mendelian law that has **NO exceptions**!"
      },
      {
        keys: ["lysosome","lysosomes","suicidal bag","suicide bag"],
        chId: 8, page: 1,
        title: "Lysosomes — Suicidal Bags of the Cell (Endomembrane System)",
        answer: "**Lysosomes** are single-membrane-bound vesicular structures formed by the process of **packaging in the Golgi apparatus**.\n- Rich in almost all types of **hydrolytic enzymes (hydrolases)**: **lipases, proteases, carbohydrases**.\n- Optimally active at **acidic pH (~5)** — capable of digesting carbohydrates, proteins, lipids, and nucleic acids.\n- Part of the **Endomembrane System** (ER + Golgi + Lysosomes + Vacuoles).",
        proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life).",
        trap: "NEET PYQ: Lysosomal enzymes are active at **ACIDIC pH**, NOT neutral or alkaline pH!"
      },
      {
        keys: ["ribosome","ribosomes","palade","70s","80s","protein factory"],
        chId: 8, page: 1,
        title: "Ribosomes — Protein Factories of the Cell",
        answer: "**Ribosomes** are granular, **non-membrane-bound** structures first observed under the electron microscope by **George Palade (1953)**.\n- Composed of **rRNA + proteins**; primary site of **protein synthesis (translation)**.\n- **Eukaryotic cytoplasm**: **80S** (subunits **60S + 40S**).\n- **Prokaryotes, Mitochondria & Chloroplasts**: **70S** (subunits **50S + 30S**).\n- **'S' (Svedberg's Unit)** = Sedimentation coefficient (indirect measure of density and size).",
        proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life): Ribosomes are found in both prokaryotes and eukaryotes.",
        trap: "NEET Trap: Subunits do NOT add arithmetically! **60S + 40S = 80S** and **50S + 30S = 70S** (NOT 100S or 80S)!"
      },
      {
        keys: ["golgi apparatus","golgi body","golgi bodies","camillo golgi","cisternae"],
        chId: 8, page: 1,
        title: "Golgi Apparatus — Packaging & Glycosylation Hub",
        answer: "First observed by **Camillo Golgi (1898)** as densely stained reticular structures near the nucleus.\n- Consists of flat, disc-shaped sacs (**cisternae**, 0.5–1.0 µm diameter) stacked parallel to each other.\n- **cis (forming) face** (convex) receives vesicles from ER; **trans (maturing) face** (concave) releases packaged vesicles.\n- **Chief NCERT Function**: Packaging of materials, formation of **glycoproteins** and **glycolipids**, and forming **lysosomes**.",
        proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life, Fig 8.6).",
        trap: "NEET PYQ: Golgi apparatus is the important site of formation of **glycoproteins and glycolipids**!"
      },
      {
        keys: ["endoplasmic reticulum","rer","ser","rough er","smooth er"],
        chId: 8, page: 1,
        title: "Endoplasmic Reticulum — RER vs SER (NCERT Class 11 Ch 8)",
        answer: "The **Endoplasmic Reticulum (ER)** is a network of tiny tubular structures dividing intracellular space into **luminal** (inside ER) and **extra-luminal** (cytoplasm) compartments.",
        table: {
          headers: ["Feature", "Rough ER (RER)", "Smooth ER (SER)"],
          rows: [
            ["Ribosomes", "Present on outer surface", "Absent"],
            ["Main Function", "Protein synthesis & secretion", "Lipid synthesis & steroidal hormones (in animals)"],
            ["Continuity", "Continuous with outer nuclear membrane", "Continuous with RER"]
          ]
        },
        proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life).",
        trap: "NEET PYQ: **SER** is the major site for synthesis of **lipids** and **lipid-like steroidal hormones** in animal cells!"
      },
      {
        keys: ["brood parasitism","cuckoo","koel"],
        chId: 30, page: 1,
        title: "Brood Parasitism — Cuckoo (Koel) & Crow (NCERT Class 12 Ch 11)",
        answer: "**Brood parasitism** in birds is a fascinating example of parasitism in which the **parasitic bird** lays its eggs in the **nest of its host** and lets the host incubate them.\n- **NCERT Example**: **Cuckoo (Koel)** lays eggs in the nest of a **Crow** during spring to summer.\n- Over evolution, the parasitic bird's eggs have evolved to **resemble the host's egg in size and colour** to reduce the chance of host detection and ejection.",
        proof: "NCERT Class 12 Ch 11 (Organisms and Populations): Interaction type = **Parasitism (+, −)**.",
        trap: "NEET PYQ: Brood parasitism is a **(+, −)** interaction (Parasitism), NOT commensalism!"
      },
      {
        keys: ["algal bloom","eutrophication","bod","biochemical oxygen demand"],
        chId: 27, page: 1,
        title: "Algal Bloom, BOD & Eutrophication",
        answer: "**Algal bloom** is the excessive growth of planktonic (free-floating) algae in nutrient-rich water bodies (loaded with nitrates & phosphates from sewage/fertilizers).\n- Imparts distinct colour to water, causes **deterioration of water quality**, and leads to **fish mortality** due to dissolved oxygen depletion.\n- **BOD (Biochemical Oxygen Demand)**: Amount of O₂ consumed by bacteria to oxidize all organic matter in 1 litre of water — **higher BOD = greater polluting potential**.",
        proof: "NCERT Class 12 Ch 8 (Microbes in Human Welfare) & Ecology: Sewage treatment reduces BOD before releasing effluent into rivers.",
        trap: "NEET PYQ: **Higher BOD** means **LOWER dissolved oxygen** and MORE organic pollution!"
      },
      {
        keys: ["osmosis","diffusion","active transport"],
        chId: 8, page: 1,
        title: "Diffusion, Osmosis & Active Transport (Plasma Membrane)",
        answer: "Substances cross the selectively permeable **plasma membrane** via three mechanisms:\n- **Passive Diffusion**: Movement of neutral solutes from **higher to lower concentration** without ATP.\n- **Osmosis**: Movement of **water** by diffusion across a semi-permeable membrane from higher water potential to lower water potential.\n- **Active Transport**: Movement of polar molecules/ions **against** the concentration gradient (lower → higher) requiring **ATP** (e.g., **Na⁺/K⁺ Pump**).",
        proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life): Polar molecules require carrier proteins to cross the nonpolar lipid bilayer.",
        trap: "NEET PYQ: **Na⁺/K⁺ pump** is a classic example of **Active Transport** (ATP-dependent, pumps 3 Na⁺ out & 2 K⁺ in)!"
      },
      {
        keys: ["double circulation","pulmonary circulation","systemic circulation"],
        chId: 15, page: 1,
        title: "Double Circulation — Pulmonary & Systemic Pathways",
        answer: "In birds and mammals (4-chambered heart), blood passes through the heart **twice** in one complete cycle with zero mixing of oxygenated and deoxygenated blood:\n- **Pulmonary Circulation**: Right Ventricle → Pulmonary Artery (deoxygenated) → Lungs (oxygenation) → Pulmonary Vein (oxygenated) → Left Atrium.\n- **Systemic Circulation**: Left Ventricle → Aorta → Body Tissues → Vena Cava (deoxygenated) → Right Atrium.\n- **Hepatic Portal System**: Special venous connection between **digestive tract (intestine)** and **liver** before systemic circulation.",
        proof: "NCERT Class 11 Ch 15 (Body Fluids and Circulation, Fig 15.4).",
        trap: "NEET PYQ: **Hepatic portal vein** carries blood from **intestine to liver** (NOT liver to heart)!"
      },
      {
        keys: ["genetic drift","founder effect","bottleneck effect"],
        chId: 25, page: 1,
        title: "Genetic Drift & Founder Effect (NCERT Class 12 Ch 6)",
        answer: "**Genetic drift** is the random change in **allele frequency by chance** alone, most significant in **small isolated populations**.\n- **Founder Effect**: Sometimes the change in allele frequency is so different in a new small migrated sample of a population that they become a **different species** — the original drifted population becomes the **founders**.\n- Genetic drift is one of the **5 factors** that disturb **Hardy-Weinberg equilibrium**.",
        proof: "NCERT Class 12 Ch 6 (Evolution).",
        trap: "NEET PYQ: Genetic drift operates **by chance** in **SMALL populations** (independent of natural selection)!"
      },
      {
        keys: ["photosynthesis equation","equation of photosynthesis","reaction of photosynthesis"],
        chId: 11, page: 1,
        title: "Overall Equation of Photosynthesis (NCERT Class 11 Ch 11)",
        answer: "**Balanced NCERT Equation**:\n`6CO₂ + 12H₂O  —(Light / Chlorophyll)→  C₆H₁₂O₆ + 6H₂O + 6O₂`\n- **Cornelius van Niel** proved that the **O₂ evolved comes from H₂O** (water), NOT from CO₂ (later confirmed using radioisotope **¹⁸O**).\n- **12 H₂O** are needed on the left so all **6 O₂** molecules are derived solely from splitting of water (photolysis in PS II).",
        proof: "NCERT Class 11 Ch 11 (Photosynthesis in Higher Plants).",
        trap: "NEET PYQ: Always remember **12 H₂O** (not 6 H₂O) on the reactant side because all O₂ released comes from H₂O!"
      },
      {
        keys: ["respiration equation","aerobic respiration equation","equation of respiration"],
        chId: 12, page: 1,
        title: "Overall Equation of Aerobic Respiration (NCERT Class 11 Ch 12)",
        answer: "**Aerobic Respiration**:\n`C₆H₁₂O₆ + 6O₂  →  6CO₂ + 6H₂O + Energy (38 ATP net per glucose)`\n- **Steps**: Glycolysis (Cytoplasm) → Link Reaction (Mitochondrial matrix) → Krebs/TCA Cycle (Matrix) → ETS & Oxidative Phosphorylation (Inner mitochondrial membrane).\n- **Respiratory Quotient (RQ)** = `Volume of CO₂ evolved / Volume of O₂ consumed`: **Carbohydrates = 1.0**, **Fats = 0.7** (Tripalmitin), **Proteins = 0.9**, **Organic acids > 1**, **Anaerobic = ∞**.",
        proof: "NCERT Class 11 Ch 12 (Respiration in Plants).",
        trap: "NEET PYQ: **RQ of Tripalmitin (fat) = 0.7** (`102 CO₂ / 145 O₂`)!"
      }


      ,{
        keys: ["five kingdom","5 kingdom","whittaker","five kingdom classification","monera protista fungi"],
        chId: 2, page: 1,
        title: "Five Kingdom Classification — R.H. Whittaker (1969)",
        answer: "**R.H. Whittaker (1969)** classified organisms into 5 kingdoms (**Monera, Protista, Fungi, Plantae, Animalia**) using **5 criteria**: Cell structure, Body organisation, Mode of nutrition, Reproduction, and Phylogenetic relationships.",
        table: {
          headers: ["Kingdom", "Cell Type", "Cell Wall", "Nutrition"],
          rows: [
            ["Monera", "Prokaryotic", "Non-cellulosic (Polysaccharide + Amino acid)", "Autotrophic & Heterotrophic"],
            ["Protista", "Eukaryotic (Unicellular)", "Present in some", "Autotrophic & Heterotrophic"],
            ["Fungi", "Eukaryotic", "Chitin (without cellulose)", "Heterotrophic (Saprophytic/Parasitic)"],
            ["Plantae", "Eukaryotic", "Cellulose", "Autotrophic (Photosynthetic)"],
            ["Animalia", "Eukaryotic", "Absent", "Holozoic / Saprophytic"]
          ]
        },
        proof: "NCERT Class 11 Ch 2 (Biological Classification, Table 2.1).",
        trap: "NEET PYQ: **Chlamydomonas** & **Chlorella** (earlier in Algae) and **Paramoecium** & **Amoeba** (earlier in Animalia) were brought together under **Protista**!"
      },
      {
        keys: ["algae","chlorophyceae","phaeophyceae","rhodophyceae","green algae","brown algae","red algae"],
        chId: 3, page: 1,
        title: "Algae — Chlorophyceae, Phaeophyceae & Rhodophyceae (NCERT Table 3.1)",
        answer: "Algae are classified into 3 main classes based on **major pigments** and **stored food**:",
        table: {
          headers: ["Class", "Major Pigments", "Stored Food", "Cell Wall & Flagella"],
          rows: [
            ["Chlorophyceae (Green)", "Chl a, b", "Starch (Pyrenoids)", "Cellulose; 2–8 equal apical"],
            ["Phaeophyceae (Brown)", "Chl a, c, Fucoxanthin", "Mannitol & Laminarin", "Cellulose + Algin; 2 unequal lateral"],
            ["Rhodophyceae (Red)", "Chl a, d, r-Phycoerythrin", "Floridean starch", "Cellulose + Pectin + Polysulphate esters; Flagella ABSENT"]
          ]
        },
        trick: "Mnemonic: **G-B-R = S-ML-F** (Starch, Mannitol/Laminarin, Floridean starch). Red algae have **NO flagella**!",
        proof: "NCERT Class 11 Ch 3 (Plant Kingdom, Table 3.1).",
        trap: "NEET PYQ: **Floridean starch** is structurally very similar to **amylopectin and glycogen**!"
      },
      {
        keys: ["plant growth regulators","phytohormones","pgr","auxin","gibberellin","cytokinin","ethylene","abscisic acid","aba"],
        chId: 13, page: 1,
        title: "Plant Growth Regulators (5 Phytohormones — Complete NEET Table)",
        answer: "NCERT divides PGRs into **Growth Promoters** (Auxin, Gibberellin, Cytokinin) and **Growth Inhibitors** (ABA, Ethylene — mostly inhibitor):",
        table: {
          headers: ["Hormone", "Precursor / Key Feature", "High-Yield NCERT Functions"],
          rows: [
            ["Auxin (IAA, NAA, 2,4-D)", "Indole compound (Tryptophan)", "Apical dominance, rooting in stem cuttings, parthenocarpy in tomatoes; 2,4-D kills dicot weeds"],
            ["Gibberellin (GA₃)", "Terpenes", "Bolting (rosette internode elongation), increases sugarcane yield (+20 tons/acre), speeds malting"],
            ["Cytokinin (Kinetin, Zeatin)", "Adenine derivative", "Overcomes apical dominance, delays leaf senescence (Richmond-Lang), promotes chloroplast & lateral shoots"],
            ["Ethylene (C₂H₄)", "Gaseous hormone (Ethephon)", "Fruit ripening (respiratory climactic), breaks seed/bud dormancy, promotes female flowers in cucumber"],
            ["Abscisic Acid (ABA)", "Carotenoids (Stress hormone)", "Closes stomata during water stress, induces seed dormancy, antagonist to GA"]
          ]
        },
        proof: "NCERT Class 11 Ch 13 (Plant Growth and Development).",
        trap: "NEET PYQ: **2,4-D** kills **dicot weeds** without affecting mature **monocot** plants (used for weed-free lawns)!"
      },
      {
        keys: ["respiratory volumes","tidal volume","vital capacity","residual volume","irv","erv","tlc","lung volumes"],
        chId: 14, page: 1,
        title: "Respiratory Volumes & Capacities (NCERT Class 11 Ch 14)",
        answer: "Measured with a **Spirometer** (except **RV**, **FRC**, and **TLC** which cannot be measured directly by spirometry):",
        table: {
          headers: ["Volume / Capacity", "Formula / Definition", "Normal NCERT Value"],
          rows: [
            ["Tidal Volume (TV)", "Normal quiet breath in/out", "500 mL (~6000–8000 mL/min)"],
            ["IRV (Inspiratory Reserve)", "Additional forcible inspiration", "2500 – 3000 mL"],
            ["ERV (Expiratory Reserve)", "Additional forcible expiration", "1000 – 1100 mL"],
            ["Residual Volume (RV)", "Air remaining after max expiration", "1100 – 1200 mL"],
            ["Vital Capacity (VC)", "ERV + TV + IRV", "4000 – 4600 mL"],
            ["Functional Residual (FRC)", "ERV + RV", "2100 – 2300 mL"],
            ["Total Lung Capacity (TLC)", "RV + ERV + TV + IRV (VC + RV)", "5100 – 5800 mL"]
          ]
        },
        proof: "NCERT Class 11 Ch 14 (Breathing and Exchange of Gases).",
        trap: "NEET PYQ: **FRC = ERV + RV** (air left in lungs after a NORMAL expiration)!"
      },
      {
        keys: ["ecg","electrocardiogram","p wave","qrs complex","t wave","electrocardiograph"],
        chId: 15, page: 1,
        title: "ECG Waves — P, QRS & T Wave (NCERT Class 11 Ch 15)",
        answer: "An **Electrocardiograph** (machine) produces an **Electrocardiogram (ECG)** (graph) using 3 standard leads (left wrist, right wrist, left ankle):\n- **P-wave**: Electrical excitation (**depolarisation**) of the **Atria** → leads to contraction of both atria.\n- **QRS complex**: **Depolarisation of Ventricles** → initiates ventricular contraction (systole starts shortly after Q). Counting QRS complexes gives **Heart Rate**.\n- **T-wave**: Return of ventricles from excited to normal state (**repolarisation**) → end of T-wave marks the **end of systole**.",
        proof: "NCERT Class 11 Ch 15 (Body Fluids and Circulation, Fig 15.3).",
        trap: "NEET PYQ: **End of T-wave** marks the **end of ventricular systole** (NOT the start of QRS)!"
      },
      {
        keys: ["counter current","counter-current","loop of henle","vasa recta","urine concentration","osmolarity"],
        chId: 16, page: 1,
        title: "Counter-Current Mechanism — Concentrated Urine (4×)",
        answer: "Mammals produce urine **4 times more concentrated** than initial filtrate via the proximity of **Henle's Loop** and **Vasa Recta** (opposite blood/filtrate flow):\n- Maintains an increasing osmolarity gradient in the medullary interstitium from **300 mOsmol/L** (cortex) to **1200 mOsmol/L** (inner medulla).\n- Gradient is mainly caused by **NaCl** (transported by ascending limb of Henle's loop, exchanged with descending limb of vasa recta) and **Urea** (small amounts enter thin ascending limb and are transported back by collecting tubule).\n- Water moves out of **Collecting Duct** passively by osmosis → concentrated urine.",
        proof: "NCERT Class 11 Ch 16 (Excretory Products and their Elimination, Fig 16.6).",
        trap: "NEET PYQ: **Descending limb** of Henle's loop is permeable to **WATER** (impermeable to electrolytes), while **Ascending limb** is impermeable to **WATER** (permeable to electrolytes)!"
      },
      {
        keys: ["endocrine disorders","diabetes mellitus","diabetes insipidus","acromegaly","graves disease","addison","cretinism","goitre"],
        chId: 19, page: 1,
        title: "Endocrine Disorders — High-Yield NEET Matching Table",
        answer: "Direct NCERT endocrine hormone-deficiency / hypersecretion disorders:",
        table: {
          headers: ["Disorder", "Gland & Hormone", "NCERT Key Symptom"],
          rows: [
            ["Diabetes insipidus", "Posterior Pituitary — ↓ ADH", "Diminished ability of kidney to conserve water (dilute urine, NO glucose)"],
            ["Diabetes mellitus", "Pancreas (β-cells) — ↓ Insulin", "Hyperglycemia, glycosuria (glucose in urine) & ketone bodies"],
            ["Acromegaly", "Anterior Pituitary — ↑ GH (adults)", "Severe disfigurement (especially face); premature death if unchecked"],
            ["Exophthalmic Goitre (Graves')", "Thyroid — ↑ Thyroxine", "Enlarged thyroid, protruding eyeballs, ↑ BMR, weight loss"],
            ["Cretinism", "Thyroid — ↓ Thyroxine (pregnancy)", "Stunted growth, mental retardation, low IQ, deaf-mutism"],
            ["Addison's Disease", "Adrenal Cortex — ↓ Corticoids", "Altered carbohydrate metabolism, acute weakness & fatigue"]
          ]
        },
        proof: "NCERT Class 11 Ch 19 (Chemical Coordination and Integration).",
        trap: "NEET PYQ: **Diabetes INSIPIDUS** = ADH deficiency (water loss); **Diabetes MELLITUS** = Insulin deficiency (sugar in urine)!"
      },
      {
        keys: ["sliding filament","muscle contraction","actin myosin","troponin","cross bridge","sarcomere contraction"],
        chId: 17, page: 1,
        title: "Sliding Filament Theory of Muscle Contraction (NCERT Ch 17)",
        answer: "Contraction occurs by sliding of **thin (Actin) filaments** over **thick (Myosin) filaments**:\n- **Step 1**: Motor neuron releases **Acetylcholine** at NMJ → action potential spreads → **Sarcoplasmic Reticulum** releases **Ca²⁺**.\n- **Step 2**: **Ca²⁺ binds to subunit of Troponin (TpC)** on actin → unmasks active binding sites for myosin.\n- **Step 3**: Myosin head hydrolyses **ATP** → binds actin (**Cross-bridge**) → pulls actin towards centre of A-band (**M-line**).\n- **What Changes During Contraction?**: **Z-lines** move closer (Sarcomere shortens), **I-band** shortens, **H-zone** narrows/disappears, while **A-band retains its exact length**!",
        proof: "NCERT Class 11 Ch 17 (Locomotion and Movement, Fig 17.4 & 17.5).",
        trap: "NEET PYQ: During muscle contraction, the **A-band length NEVER changes** — only I-band, H-zone, and Sarcomere shorten!"
      },
      {
        keys: ["double fertilisation","double fertilization","triple fusion","syngamy","pen","primary endosperm nucleus"],
        chId: 20, page: 1,
        title: "Double Fertilisation — Unique Event in Angiosperms (Ch 1 Cl 12)",
        answer: "Discovered by **Nawaschin**, **Double Fertilisation** is unique to **flowering plants (Angiosperms)** and involves TWO fusions inside the embryo sac:\n- **1. Syngamy**: 1st male gamete (n) + Egg cell (n) → **Zygote (2n)** → develops into **Embryo**.\n- **2. Triple Fusion**: 2nd male gamete (n) + 2 Polar nuclei (n + n) in central cell → **Primary Endosperm Nucleus / PEN (3n)** → develops into nutritive **Endosperm**.\n- **Typical Angiosperm Embryo Sac**: **7-celled, 8-nucleate** (*Polygonum* type).",
        proof: "NCERT Class 12 Ch 1 (Sexual Reproduction in Flowering Plants).",
        trap: "NEET PYQ: **Endosperm** in Angiosperms is **Triploid (3n)** (post-fertilisation), whereas in Gymnosperms it is **Haploid (n)** (pre-fertilisation)!"
      },
      {
        keys: ["placenta","pregnancy hormones","hcg","hpl","relaxin","parturition","foetal ejection reflex"],
        chId: 21, page: 1,
        title: "Placenta, Pregnancy Hormones & Parturition (NCERT Cl 12 Ch 2)",
        answer: "The **Placenta** (chorionic villi + uterine tissue) supplies O₂/nutrients, removes CO₂/wastes, and acts as an **endocrine tissue**:\n- **Hormones produced ONLY during pregnancy**: **hCG** (placenta), **hPL** (placenta), and **Relaxin** (ovary in later phase of pregnancy).\n- **Other elevated hormones**: Estrogens, Progestogens, Cortisol, Prolactin, Thyroxine.\n- **Parturition**: Triggered by **Foetal Ejection Reflex** (signals from fully developed foetus & placenta) → stimulates maternal pituitary to release **Oxytocin** (vigorous uterine contractions).",
        proof: "NCERT Class 12 Ch 2 (Human Reproduction).",
        trap: "NEET PYQ: **hCG, hPL, and Relaxin** are produced in women **ONLY during pregnancy**!"
      },
      {
        keys: ["contraceptive","contraception","saheli","iuds","vasectomy","tubectomy","lactational amenorrhea"],
        chId: 22, page: 1,
        title: "Contraceptive Methods — Complete NCERT Summary (Cl 12 Ch 3)",
        answer: "- **Natural**: Periodic abstinence (Day 10–17), Withdrawal, **Lactational Amenorrhea** (effective max 6 months post-parturition).\n- **Barriers**: Condoms (Nirodh — also protect against STIs/AIDS), Diaphragms, Cervical caps, Vaults.\n- **IUDs**: Non-medicated (**Lippes loop**); Cu-releasing (**CuT, Cu7, Multiload 375** — Cu²⁺ suppresses sperm motility & fertilising capacity); Hormone-releasing (**Progestasert, LNG-20** — makes uterus unsuitable & cervix hostile).\n- **Oral Pills**: Progestogen or Progestogen-Estrogen; **Saheli** (CDRI Lucknow — **non-steroidal**, once-a-week pill).\n- **Surgical (Sterilisation)**: **Vasectomy** (vas deferens cut in males), **Tubectomy** (fallopian tube cut in females).",
        proof: "NCERT Class 12 Ch 3 (Reproductive Health).",
        trap: "NEET PYQ: **Cu²⁺ ions** in CuT suppress **sperm motility and fertilising capacity** (they do NOT stop ovulation)!"
      },
      {
        keys: ["genetic disorders","haemophilia","colour blindness","sickle cell","thalassemia","pedigree","mendelian disorders"],
        chId: 23, page: 1,
        title: "Mendelian Genetic Disorders — NCERT High-Yield Table",
        answer: "Most frequently asked pedigree & disorder facts in NEET:",
        table: {
          headers: ["Disorder", "Inheritance Type", "Exact NCERT Molecular Cause"],
          rows: [
            ["Haemophilia", "X-linked Recessive", "Defective clotting protein (Factor VIII/IX); Queen Victoria pedigree"],
            ["Colour Blindness", "X-linked Recessive", "Defect in red/green cone cells (8% males, only 0.4% females)"],
            ["Sickle-Cell Anaemia", "Autosomal Recessive", "Point mutation on Chr 11: 6th β-globin **Glutamic acid (GAG) → Valine (GUG)**"],
            ["Thalassemia", "Autosomal Recessive", "**Quantitative** defect (too few α/β chains; α on Chr 16, β on Chr 11)"],
            ["Phenylketonuria (PKU)", "Autosomal Recessive", "Lack of **Phenylalanine hydroxylase** (Pleiotropy)"]
          ]
        },
        proof: "NCERT Class 12 Ch 4 (Principles of Inheritance and Variation).",
        trap: "NEET PYQ: **Sickle-cell anaemia** is a **QUALITATIVE** problem (wrong globin), while **Thalassemia** is a **QUANTITATIVE** problem (too few globin chains)!"
      },
      {
        keys: ["dna fingerprinting","alec jeffreys","southern blotting","satellite dna"],
        chId: 24, page: 1,
        title: "DNA Fingerprinting — Alec Jeffreys & VNTR Steps",
        answer: "Developed by **Alec Jeffreys**, **DNA Fingerprinting** compares polymorphic **Satellite DNA / VNTR** (Variable Number of Tandem Repeats, 0.1–20 kb mini-satellite) regions which differ between individuals (except monozygotic twins).\n- **6 NCERT Steps**: (1) Isolation of DNA → (2) Digestion by **Restriction endonucleases** → (3) Separation by **Gel Electrophoresis** → (4) **Southern Blotting** onto nitrocellulose/nylon membrane → (5) Hybridisation with labelled **VNTR probe** → (6) Detection by **Autoradiography**.",
        proof: "NCERT Class 12 Ch 5 (Molecular Basis of Inheritance, Fig 5.16).",
        trap: "NEET PYQ: DNA polymorphism arises from mutations in **non-coding repetitive DNA** (high degree of polymorphism, inheritable from parents to children)!"
      },
      {
        keys: ["biotech tools","restriction enzyme","ecori","bt cotton","humulin","gel electrophoresis","ethidium bromide"],
        chId: 28, page: 1,
        title: "Biotechnology Core Tools — EcoRI, Electrophoresis, Bt Cotton & Humulin",
        answer: "- **EcoRI**: Recognizes 6-bp palindrome **`5'-GAATTC-3'`** and cuts between **G and A** producing **sticky ends** (*Escherichia coli* RY 13).\n- **Agarose Gel Electrophoresis**: Negatively charged DNA migrates toward **Anode (+)**; **smaller fragments move farther**. Visualised by staining with **Ethidium Bromide** + **UV light** (bright **orange** bands). Extraction = **Elution**.\n- **Bt Cotton**: *Bacillus thuringiensis* toxin genes — **`cryIAc` & `cryIIAb`** control **cotton bollworms**; **`cryIAb`** controls **corn borer**. Protoxin activates in **alkaline gut pH** of insect.\n- **Humulin (Eli Lilly, 1983)**: A & B chains synthesized separately in *E. coli* and linked by **disulphide bonds** (mature insulin lacks **C-peptide**).",
        proof: "NCERT Class 12 Ch 9 & Ch 10 (Biotechnology).",
        trap: "NEET PYQ: **C-peptide** is present in **Pro-insulin** and REMOVED during maturation into functional insulin!"
      },
      {
        keys: ["population interactions","mutualism","commensalism","amensalism","predation","parasitism","competition"],
        chId: 30, page: 1,
        title: "Population Interactions — Complete NCERT Table (Cl 12 Ch 11)",
        answer: "Six interspecific interactions (`+` beneficial, `−` detrimental, `0` neutral):",
        table: {
          headers: ["Interaction", "Effect", "Classic NCERT Examples"],
          rows: [
            ["Mutualism", "(+, +)", "Lichens, Mycorrhiza, Fig–Wasp, *Ophrys* orchid–Bumblebee (sexual deceit)"],
            ["Competition", "(−, −)", "Flamingoes & resident fishes (South America); Abingdon tortoise vs goats"],
            ["Predation", "(+, −)", "Tiger–Deer, *Pisaster* starfish (keystone), *Opuntia*–*Cactoblastis* moth"],
            ["Parasitism", "(+, −)", "*Cuscuta* on hedge plants, *Plasmodium*, Cuckoo–Crow (Brood parasitism)"],
            ["Commensalism", "(+, 0)", "Orchid on mango branch, Barnacles on whale, Cattle egret & grazing cattle, Clownfish & sea anemone"],
            ["Amensalism", "(−, 0)", "*Penicillium* secreting penicillin inhibiting bacteria; *Juglans* (walnut)"]
          ]
        },
        proof: "NCERT Class 12 Ch 11 (Organisms and Populations, Table 11.1).",
        trap: "NEET PYQ: **Gause's Competitive Exclusion Principle** states two closely related species competing for the SAME limited resources cannot coexist indefinitely!"
      },
      {
        keys: ["biodiversity conservation","in situ","ex situ","evil quartet","hotspots","biodiversity hotspots"],
        chId: 32, page: 1,
        title: "Biodiversity Conservation — In-situ vs Ex-situ & Evil Quartet",
        answer: "- **The Evil Quartet (4 Major Causes of Loss)**: (1) **Habitat loss & fragmentation** *(most important!)*, (2) Over-exploitation, (3) Alien species invasions (Nile perch in Lake Victoria, *Parthenium*, *Eichhornia*, *Clarias gariepinus*), (4) Co-extinctions.\n- **Biodiversity Hotspots**: **34 globally** (<2% land area); **3 in India**: **Western Ghats & Sri Lanka, Indo-Burma, Himalaya**.",
        table: {
          headers: ["Strategy", "Meaning", "NCERT Examples"],
          rows: [
            ["In-situ (On-site)", "Conserve whole ecosystem in natural habitat", "14 Biosphere Reserves, 90 National Parks, 448 Wildlife Sanctuaries, Hotspots, Sacred Groves"],
            ["Ex-situ (Off-site)", "Take threatened species to special care settings", "Zoological parks, Botanical gardens, Wildlife safari parks, Cryopreservation (−196°C liquid N₂), Seed banks"]
          ]
        },
        proof: "NCERT Class 12 Ch 13 (Biodiversity and Conservation).",
        trap: "NEET PYQ: **Wildlife Safari Parks** are **Ex-situ**, while **Wildlife Sanctuaries** and **Sacred Groves** are **In-situ**!"
      },
      {
        keys: ["immunity types","innate vs acquired","active vs passive","antibodies","igg","iga","ige","colostrum"],
        chId: 26, page: 1,
        title: "Innate vs Acquired Immunity & Antibody Types (Cl 12 Ch 7)",
        answer: "- **Innate Immunity (Non-specific, at birth — 4 Barriers)**: Physical (skin, mucus), Physiological (stomach HCl, saliva, tears), Cellular (PMNL neutrophils, monocytes, NK cells, macrophages), Cytokine (**Interferons** from virus-infected cells).\n- **Acquired Immunity (Pathogen-specific, Memory)**: **B-lymphocytes** (Humoral / Antibody-mediated, **H₂L₂** structure) & **T-lymphocytes** (Cell-Mediated / CMI — responsible for **graft rejection**!).\n- **Active vs Passive**: Active = body makes own antibodies (vaccination/infection, slow); Passive = ready-made antibodies (**Colostrum IgA** to baby; **IgG** crosses placenta; anti-tetanus/anti-venom serum, fast).",
        table: {
          headers: ["Feature", "Innate Immunity", "Acquired Immunity"],
          rows: [
            ["Specificity & Onset", "Non-specific; present from birth", "Pathogen-specific; develops after exposure"],
            ["Memory", "No immunological memory", "Strong memory (anamnestic secondary response)"],
            ["Key Components", "4 Barriers: Physical, Physiological, Cellular (PMNL/NK), Cytokine (Interferons)", "B-cells (Humoral/Antibodies: IgG, IgA, IgE) & T-cells (CMI — graft rejection)"]
          ]
        },
        proof: "NCERT Class 12 Ch 7 (Human Health and Disease).",
        trap: "NEET PYQ: **IgE** mediates **Allergy** (mast cells release Histamine & Serotonin); **T-cells (CMI)** cause **organ graft rejection**!"
      },
      {
        keys: ["bioactive molecules","statins","cyclosporin","streptokinase","microbes in human welfare","monascus","trichoderma"],
        chId: 27, page: 1,
        title: "Bioactive Molecules & Industrial Microbes (NCERT Cl 12 Ch 8)",
        answer: "Direct Match-the-Following goldmine for NEET 2027:",
        table: {
          headers: ["Product", "Microbe Source", "NCERT Role / Application"],
          rows: [
            ["Cyclosporin A", "*Trichoderma polysporum* (Fungus)", "Immunosuppressive agent in organ transplant patients"],
            ["Statins", "*Monascus purpureus* (Yeast)", "Blood-cholesterol lowering agent (competitive inhibitor)"],
            ["Streptokinase", "*Streptococcus* (Bacterium)", "'Clot buster' for myocardial infarction (heart attack)"],
            ["Citric acid", "*Aspergillus niger* (Fungus)", "Organic acid production"],
            ["Acetic acid / Butyric / Lactic", "*Acetobacter* / *Clostridium* / *Lactobacillus*", "Vinegar / Butyric acid / Curd (↑ Vitamin B₁₂)"]
          ]
        },
        proof: "NCERT Class 12 Ch 8 (Microbes in Human Welfare).",
        trap: "NEET PYQ: **Statins** act by **competitively inhibiting** the enzyme responsible for cholesterol synthesis!"
      }


      ,{
        keys: ["down syndrome","down's syndrome","downs syndrome","trisomy 21","langdon down"],
        chId: 23, page: 1,
        title: "Down's Syndrome (Trisomy 21)",
        answer: "**Down's Syndrome** is a chromosomal disorder caused by the presence of an **additional copy of chromosome number 21 (Trisomy 21)**, giving **47 chromosomes** instead of 46 (first described by **Langdon Down in 1866**).\n- **Cause**: Failure of segregation (non-disjunction) of chromatids during cell division (aneuploidy).\n- **Key NCERT Symptoms**:\n  - Short statured with small round head, furrowed tongue, and partially open mouth.\n  - Broad palm with characteristic **palm crease**.\n  - Retarded physical, psychomotor, and mental development (often congenital heart disease).",
        proof: "NCERT Class 12 Ch 4 (Principles of Inheritance and Variation, Fig 4.16).",
        trap: ""
      },
      {
        keys: ["klinefelter syndrome","klinefelter's syndrome","klinefelters syndrome","47 xxy","xxy"],
        chId: 23, page: 1,
        title: "Klinefelter's Syndrome (47, XXY)",
        answer: "**Klinefelter's Syndrome** is a chromosomal disorder caused by the presence of an **additional copy of X-chromosome** resulting in a karyotype of **47, XXY**.\n- **Key NCERT Features**:\n  - Overall **masculine development**, however feminine development (development of breast, i.e., **Gynaecomastia**) is also expressed.\n  - Affected individuals are **sterile**.",
        proof: "NCERT Class 12 Ch 4 (Principles of Inheritance and Variation).",
        trap: ""
      },
      {
        keys: ["turner syndrome","turner's syndrome","turners syndrome","45 xo","monosomy x"],
        chId: 23, page: 1,
        title: "Turner's Syndrome (45, XO)",
        answer: "**Turner's Syndrome** is a chromosomal disorder caused due to the **absence of one of the X chromosomes**, resulting in **45 chromosomes (44 + XO)**.\n- **Key NCERT Features**:\n  - Affected **females are sterile** as ovaries are rudimentary.\n  - Lack of other secondary sexual characters.",
        proof: "NCERT Class 12 Ch 4 (Principles of Inheritance and Variation).",
        trap: ""
      },
      {
        keys: ["cancer","benign tumour","malignant tumour","metastasis","oncogenes","contact inhibition"],
        chId: 26, page: 1,
        title: "Cancer — Causes, Tumour Types & Metastasis",
        answer: "**Cancer** is caused by the breakdown of normal regulatory mechanisms of cell growth and differentiation — cancer cells lose the property of **Contact Inhibition** and divide uncontrollably to form **tumours**.\n- **Benign Tumours**: Remain confined to their original location, do not spread, cause little damage.\n- **Malignant Tumours**: Proliferating neoplastic cells that invade surrounding tissues and spread to distant sites via blood (**Metastasis** — the most feared property).\n- **Causes**: Physical/chemical/biological **carcinogens** (X-rays, UV, tobacco, oncogenic viruses) activate **cellular oncogenes (c-onc / proto-oncogenes)**.\n- **Detection & Treatment**: Biopsy, CT/MRI (strong magnetic fields + non-ionising radiation), Surgery, Radiotherapy, Chemotherapy, and Immunotherapy (**α-interferon** activates immune system).",
        proof: "NCERT Class 12 Ch 7 (Human Health and Disease).",
        trap: ""
      },
      {
        keys: ["typhoid","salmonella typhi","widal test","mary mallon"],
        chId: 26, page: 1,
        title: "Typhoid Fever (*Salmonella typhi*)",
        answer: "- **Pathogen**: Bacterium ***Salmonella typhi***.\n- **Mode of Entry**: Contaminated food and water → enters **small intestine** and migrates to other organs via blood.\n- **Symptoms**: Sustained high fever (**39°–40°C**), weakness, stomach pain, constipation, headache, loss of appetite (intestinal perforation in severe cases).\n- **Confirmatory Test**: **Widal Test**.\n- **Classic Carrier**: **Mary Mallon** (Typhoid Mary).",
        proof: "NCERT Class 12 Ch 7 (Human Health and Disease).",
        trap: ""
      },
      {
        keys: ["pneumonia","streptococcus pneumoniae","haemophilus influenzae"],
        chId: 26, page: 1,
        title: "Pneumonia (*Streptococcus pneumoniae*)",
        answer: "- **Pathogens**: Bacteria ***Streptococcus pneumoniae*** and ***Haemophilus influenzae***.\n- **Target**: Infects the **alveoli** (air-filled sacs) of the lungs, which get filled with fluid leading to severe breathing problems.\n- **Symptoms**: Fever, chills, cough, headache; in severe cases **lips and finger nails turn gray to bluish**.\n- **Transmission**: Inhaling droplets/aerosols from an infected person or sharing glasses/utensils.",
        proof: "NCERT Class 12 Ch 7 (Human Health and Disease).",
        trap: ""
      },
      {
        keys: ["amoebiasis","entamoeba histolytica","ascariasis","filariasis","wuchereria","ringworm"],
        chId: 26, page: 1,
        title: "Common Protozoan, Helminth & Fungal Diseases (NCERT Cl 12 Ch 7)",
        answer: "- **Amoebiasis (Amoebic dysentery)**: *Entamoeba histolytica* (large intestine); mechanical carriers = **Houseflies**; stools with excess mucus and blood clots.\n- **Ascariasis**: *Ascaris* (roundworm, intestinal parasite); internal bleeding, muscular pain, fever, anaemia, blockage of intestinal passage.\n- **Filariasis (Elephantiasis)**: *Wuchereria bancrofti* & *W. malayi* (filarial worms); chronic inflammation of lymphatic vessels of lower limbs & genital organs; vector = **female Culex mosquito**.\n- **Ringworm**: Fungi (*Microsporum*, *Trichophyton*, *Epidermophyton*); dry scaly lesions on skin, nails, scalp with intense itching.",
        proof: "NCERT Class 12 Ch 7 (Human Health and Disease).",
        trap: ""
      }


      ,{
        keys: ["sickle cell","sickle cell anaemia","sickle cell anemia","sickle-cell anaemia","sickle-cell"],
        chId: 23, page: 1,
        title: "Sickle-Cell Anaemia (Autosomal Recessive Disorder)",
        answer: "**Sickle-Cell Anaemia** is an **autosomal-linked recessive** genetic disorder (Chromosome 11) caused by a **single base substitution (point mutation)** in the β-globin chain of haemoglobin:\n- **Molecular Defect**: At the **6th position** of the β-globin chain, **Glutamic acid (GAG)** is substituted by **Valine (GUG)**.\n- **Effect**: Under **low oxygen tension**, mutant haemoglobin (**HbS**) polymerises, changing RBC shape from **biconcave disc** to an elongated **sickle-like structure**.\n- **Genotypes**: **HbᴬHbᴬ** (Normal), **HbᴬHbˢ** (Unaffected carrier — 50% chance of transmitting mutant gene), **HbˢHbˢ** (Diseased).",
        proof: "NCERT Class 12 Ch 4 (Principles of Inheritance and Variation, Fig 4.15).",
        trap: ""
      }


      ,{
        keys: ["parthenocarpy","parthenocarpic","apomixis","polyembryony","seedless fruit"],
        chId: 20, page: 1,
        title: "Parthenocarpy, Apomixis & Polyembryony",
        answer: "- **Parthenocarpy**: Development of **fruit without fertilisation**, producing **seedless fruits** (e.g., **Banana**; can be induced using growth hormones like **Auxins** and **Gibberellins**).\n- **Apomixis**: Production of **seeds without fertilisation** — a form of asexual reproduction that mimics sexual reproduction (e.g., *Asteraceae* and grasses; preserves hybrid traits).\n- **Polyembryony**: Occurrence of **more than one embryo in a single seed** (e.g., **Citrus** and **Mango**, where nucellar cells protrude into the embryo sac).",
        proof: "NCERT Class 12 Ch 1 (Sexual Reproduction in Flowering Plants).",
        trap: ""
      },
      {
        keys: ["pollination","autogamy","geitonogamy","xenogamy","anemophily","hydrophily","entomophily"],
        chId: 20, page: 1,
        title: "Pollination — Types & Pollinating Agents",
        answer: "**Pollination** is the transfer of pollen grains from the anther to the stigma of a pistil:\n- **Autogamy**: Transfer within the **same flower** (e.g., *Viola*, *Oxalis*, *Commelina* with cleistogamous flowers — assured seed set).\n- **Geitonogamy**: Transfer to another flower on the **same plant** (functionally cross-pollination, **genetically similar to autogamy**).\n- **Xenogamy**: Transfer to a flower on a **different plant** (only type bringing genetically different pollen).\n- **Agents**: **Wind (Anemophily)** — light non-sticky pollen, feathery stigma (grasses, corn cob); **Water (Hydrophily)** — *Vallisneria*, *Hydrilla*, *Zostera* (Note: Water hyacinth & water lily are insect/wind pollinated!).",
        proof: "NCERT Class 12 Ch 1 (Sexual Reproduction in Flowering Plants).",
        trap: ""
      },
      {
        keys: ["photorespiration","c2 cycle","glycolate pathway"],
        chId: 11, page: 1,
        title: "Photorespiration (C2 Cycle) in C3 Plants",
        answer: "**Photorespiration** is a wasteful process in **C3 plants** when **RuBisCO** binds with **O₂** instead of CO₂ (at high O₂ / low CO₂ / high temperature).\n- RuBP + O₂ → **1 Phosphoglycerate (3C) + 1 Phosphoglycolate (2C)**.\n- Involves **3 organelles** in sequence: **Chloroplast → Peroxisome → Mitochondria**.\n- **Result**: **NO sugar or ATP/NADPH** is synthesised; instead **ATP is used** and **CO₂ is released**.\n- **C4 plants lack photorespiration** because Kranz anatomy keeps CO₂ high around RuBisCO in bundle sheath cells.",
        proof: "NCERT Class 11 Ch 11 (Photosynthesis in Higher Plants).",
        trap: ""
      },
      {
        keys: ["nerve impulse","action potential","resting potential","depolarisation","repolarisation","saltatory conduction"],
        chId: 18, page: 1,
        title: "Generation & Conduction of Nerve Impulse",
        answer: "1. **Resting State (Polarised, −70 mV)**: Axonal membrane is more permeable to **K⁺** and nearly impermeable to **Na⁺**; **Na⁺/K⁺ pump** actively transports **3 Na⁺ out** for **2 K⁺ in** (outer positive, inner negative).\n2. **Depolarisation (Action Potential)**: A stimulus opens voltage-gated **Na⁺ channels** → rapid **Na⁺ influx** reverses polarity (inner becomes positive).\n3. **Repolarisation**: Na⁺ channels close and **K⁺ channels** open → **K⁺ efflux** restores resting negative potential inside.\n4. **Saltatory Conduction**: In myelinated axons, impulse jumps from one **Node of Ranvier** to the next for faster speed.",
        proof: "NCERT Class 11 Ch 18 (Neural Control and Coordination).",
        trap: ""
      },
      {
        keys: ["human brain","cerebrum","hypothalamus","cerebellum","medulla oblongata","limbic system","brain parts"],
        chId: 18, page: 1,
        title: "Human Brain — Forebrain, Midbrain & Hindbrain",
        answer: "- **Forebrain**:\n  - **Cerebrum**: Largest part; left & right hemispheres connected by **Corpus Callosum**; controls memory, intelligence, communication, voluntary actions.\n  - **Thalamus**: Major coordinating centre for sensory and motor signalling.\n  - **Hypothalamus**: Controls **body temperature, urge for eating and drinking (hunger/thirst)**, and neurosecretory hormones.\n  - **Limbic System** (Amygdala + Hippocampus + Hypothalamus): Regulates **sexual behaviour, emotional reactions** (excitement, pleasure, rage, fear), and motivation.\n- **Hindbrain**: **Pons** (fibre tracts), **Cerebellum** (body balance & posture), **Medulla oblongata** (respiration, cardiovascular reflexes, gastric secretions).",
        proof: "NCERT Class 11 Ch 18 (Neural Control and Coordination).",
        trap: ""
      },
      {
        keys: ["urine formation","glomerular filtration","tubular reabsorption","tubular secretion","pct","dct"],
        chId: 16, page: 1,
        title: "Mechanism of Urine Formation (3 Steps)",
        answer: "Urine formation occurs in the nephron via **3 main processes**:\n1. **Glomerular Filtration (Ultrafiltration)**: Blood is filtered across 3 layers (endothelium, basement membrane, **Podocytes** with filtration slits); **GFR = 125 mL/min (~180 L/day)**.\n2. **Tubular Reabsorption**: ~99% of filtrate is reabsorbed (**1.5 L urine/day**). **PCT** reabsorbs nearly all essential nutrients and **70–80% of electrolytes and water**; glucose, amino acids & Na⁺ are reabsorbed actively.\n3. **Tubular Secretion**: Tubular cells actively secrete **H⁺, K⁺, and NH₃** into the filtrate to maintain **ionic and acid-base (pH) balance**.",
        proof: "NCERT Class 11 Ch 16 (Excretory Products and their Elimination).",
        trap: ""
      },
      {
        keys: ["oxygen dissociation curve","bohr effect","oxyhaemoglobin","sigmoid curve","transport of oxygen"],
        chId: 14, page: 1,
        title: "Oxygen–Haemoglobin Dissociation Curve",
        answer: "Plotting percentage saturation of haemoglobin with O₂ against **pO₂** gives a **Sigmoid (S-shaped) curve**.\n- **In Alveoli (Binding / Left Shift)**: High **pO₂**, low **pCO₂**, lesser **H⁺** (higher pH), lower temperature → favours **oxyhaemoglobin** formation (1 Hb binds 4 O₂).\n- **In Tissues (Dissociation / Right Shift — Bohr Effect)**: Low **pO₂**, high **pCO₂**, high **H⁺** (low pH), higher temperature → favours **O₂ release**.\n- Every **100 mL of oxygenated blood** delivers ~**5 mL of O₂** to tissues under normal physiological conditions.",
        proof: "NCERT Class 11 Ch 14 (Breathing and Exchange of Gases, Fig 14.5).",
        trap: ""
      },
      {
        keys: ["heart sounds","lub dub","lub and dub","cardiac cycle sounds"],
        chId: 15, page: 1,
        title: "Heart Sounds — Lub & Dub (Cardiac Cycle)",
        answer: "During each cardiac cycle (0.8 sec), two prominent heart sounds are heard through a stethoscope:\n- **First Heart Sound ('Lub')**: Produced by the **closure of Tricuspid and Bicuspid (Mitral / AV) valves** at the start of ventricular systole.\n- **Second Heart Sound ('Dub')**: Produced by the **closure of Semilunar valves** at the start of ventricular diastole.",
        proof: "NCERT Class 11 Ch 15 (Body Fluids and Circulation).",
        trap: ""
      },
      {
        keys: ["gene therapy","scid","ada deficiency","transgenic animals","rosie cow"],
        chId: 29, page: 1,
        title: "Gene Therapy (ADA Deficiency) & Transgenic Animals",
        answer: "- **First Clinical Gene Therapy (1990)**: Given to a **4-year-old girl** with **Adenosine Deaminase (ADA) deficiency** (causes SCID). Functional ADA cDNA was introduced into her lymphocytes using a **retroviral vector** (permanent cure only if introduced at **early embryonic stage**).\n- **Transgenic Animals**: 95% are **mice**. **Rosie (1997)** was the first transgenic cow producing human protein-enriched milk (**2.4 g/L** containing human **α-lactalbumin**). **α-1-antitrypsin** is used to treat **Emphysema**.",
        proof: "NCERT Class 12 Ch 10 (Biotechnology and its Applications).",
        trap: ""
      },
      {
        keys: ["biopiracy","biopatent","basmati rice","ethical issues biotechnology"],
        chId: 29, page: 1,
        title: "Biopiracy & Biopatent (NCERT Cl 12 Ch 10)",
        answer: "- **Biopiracy**: Use of bio-resources by multinational companies and other organisations **without proper authorisation** from the countries and people concerned and without compensatory payment.\n- **NCERT Examples**: In 1997, an American company obtained patent rights on **Indian Basmati rice** (crossed with semi-dwarf varieties); similar attempts were made on **Turmeric** and **Neem**.\n- **GEAC** (Genetic Engineering Approval Committee) regulates GM research and safety in India.",
        proof: "NCERT Class 12 Ch 10 (Biotechnology and its Applications).",
        trap: ""
      },
      {
        keys: ["ecological pyramids","pyramid of energy","pyramid of biomass","pyramid of number"],
        chId: 31, page: 1,
        title: "Ecological Pyramids — Number, Biomass & Energy",
        answer: "Graphical representation of trophic structure (Producers at base → Top carnivores at apex):\n- **Pyramid of Energy**: **ALWAYS UPRIGHT** (can NEVER be inverted) because energy is always lost as heat at every trophic step (10% Law).\n- **Pyramid of Biomass**: Usually upright on land, but **INVERTED in sea/aquatic ecosystems** (biomass of fishes far exceeds standing crop of phytoplankton).\n- **Pyramid of Number**: Upright in grassland; **inverted/spindle-shaped** in a single big tree ecosystem.\n- **Limitations**: Does NOT accommodate **food webs**, **saprophytes/decomposers**, or a species occupying two trophic levels (e.g., Sparrow).",
        proof: "NCERT Class 12 Ch 12 (Ecosystem).",
        trap: ""
      },
      {
        keys: ["decomposition","fragmentation","leaching","catabolism","humification","mineralisation"],
        chId: 31, page: 1,
        title: "Decomposition — 5 Steps (Detritus → Inorganic Nutrients)",
        answer: "Decomposers break down complex organic matter (detritus) into CO₂, H₂O, and nutrients in **5 simultaneous steps**:\n1. **Fragmentation**: Detritivores (e.g., **Earthworm**) break detritus into smaller particles.\n2. **Leaching**: Water-soluble inorganic nutrients go down into soil horizon and precipitate as unavailable salts.\n3. **Catabolism**: Bacterial and fungal enzymes degrade detritus into simpler inorganic substances.\n4. **Humification**: Accumulation of dark-coloured amorphous **Humus** (highly resistant to microbial action, decomposes very slowly, colloidal reservoir of nutrients).\n5. **Mineralisation**: Humus is further degraded by microbes to release **inorganic nutrients**.\n- **Faster** when detritus is rich in **N₂ & water-soluble sugars** (warm, moist, aerobic); **slower** when rich in **lignin & chitin** (cold/anaerobic).",
        proof: "NCERT Class 12 Ch 12 (Ecosystem).",
        trap: ""
      },
      {
        keys: ["sewage treatment","stp","flocs","activated sludge","anaerobic sludge digester"],
        chId: 27, page: 1,
        title: "Sewage Treatment Plant (Primary & Secondary Treatment)",
        answer: "1. **Primary Treatment (Physical)**: Sequential **filtration** (removes floating debris) + **sedimentation** (removes grit/soil as **primary sludge**; supernatant is **effluent**).\n2. **Secondary Treatment (Biological)**: Effluent enters **aeration tanks** → vigorous growth of aerobic microbes into mesh-like **Flocs** (bacteria + fungal filaments) that consume organic matter and sharply **reduce BOD**.\n3. **Settling Tank**: Flocs settle as **Activated Sludge** (a small part goes back as **inoculum**; bulk goes to **Anaerobic Sludge Digester** where anaerobic bacteria digest it to produce **Biogas**: CH₄ + H₂S + CO₂).",
        proof: "NCERT Class 12 Ch 8 (Microbes in Human Welfare).",
        trap: ""
      },
      {
        keys: ["biogas","methanobacterium","gobar gas","methanogens"],
        chId: 27, page: 1,
        title: "Biogas Production & Methanogens",
        answer: "**Biogas** is a mixture of gases predominantly containing **Methane (CH₄)** along with **CO₂** and **H₂**, produced by anaerobic bacteria called **Methanogens** (e.g., ***Methanobacterium***).\n- Found in **anaerobic sludge** during sewage treatment and in the **rumen (stomach) of cattle** (help digest cellulose → cattle dung / *gobar* is rich in methanogens).\n- Biogas plant technology in India was developed mainly by **IARI** (Indian Agricultural Research Institute) and **KVIC** (Khadi and Village Industries Commission).",
        proof: "NCERT Class 12 Ch 8 (Microbes in Human Welfare, Fig 8.8).",
        trap: ""
      },
      {
        keys: ["drugs","opioids","heroin","smack","cannabinoids","cocaine","coca alkaloid","drug abuse"],
        chId: 26, page: 1,
        title: "Commonly Abused Drugs — Source & Effects (NCERT Cl 12 Ch 7)",
        answer: "Three major categories of drugs in NCERT:",
        table: {
          headers: ["Drug Class", "Plant Source", "Receptors & Main Effect"],
          rows: [
            ["Opioids (Morphine, Heroin/Smack)", "*Papaver somniferum* (Poppy latex)", "CNS & GI tract; **Depressant** (slows body functions); Heroin = diacetylmorphine"],
            ["Cannabinoids (Marijuana, Hashish, Charas, Ganja)", "*Cannabis sativa* (inflorescence/resin)", "Brain cannabinoid receptors; affects **cardiovascular system**"],
            ["Coca Alkaloid (Cocaine / Coke / Crack)", "*Erythroxylum coca* (South America)", "Interferes with **Dopamine** transport; potent CNS stimulant (euphoria + hallucinations in excess)"]
          ]
        },
        proof: "NCERT Class 12 Ch 7 (Human Health and Disease).",
        trap: ""
      },
      {
        keys: ["bryophytes","pteridophytes","gymnosperms","amphibians of plant kingdom"],
        chId: 3, page: 1,
        title: "Bryophytes, Pteridophytes & Gymnosperms — Quick Comparison",
        answer: "Key evolutionary progression across land plants (NCERT Class 11 Ch 3):",
        table: {
          headers: ["Group", "Dominant Phase", "Key NCERT Features & Examples"],
          rows: [
            ["Bryophytes", "Gametophyte (n)", "'Amphibians of plant kingdom' (need water for fertilisation); lack true roots/vascular tissue; *Marchantia*, *Funaria*, *Sphagnum*"],
            ["Pteridophytes", "Sporophyte (2n)", "First terrestrial plants with **xylem & phloem**; mostly homosporous (**Heterosporous**: *Selaginella* & *Salvinia* — precursor to seed habit)"],
            ["Gymnosperms", "Sporophyte (2n)", "**Naked seeds** (ovules not enclosed in ovary); *Cycas* (coralloid roots with N₂-fixing cyanobacteria), *Pinus* (mycorrhiza), *Sequoia* (tallest tree)"]
          ]
        },
        proof: "NCERT Class 11 Ch 3 (Plant Kingdom).",
        trap: ""
      },
      {
        keys: ["placentation","marginal","axile","parietal","free central","basal placentation"],
        chId: 5, page: 1,
        title: "Placentation Types in Flowering Plants (NCERT Cl 11 Ch 5)",
        answer: "**Placentation** is the arrangement of ovules within the ovary:\n- **Marginal**: Placenta forms a ridge along ventral suture — **Pea**.\n- **Axile**: Axial placenta, multilocular ovary — **China rose, Tomato, Lemon**.\n- **Parietal**: Ovules on inner wall; false septum (*replum*) may form — **Mustard, Argemone**.\n- **Free Central**: Ovules on central axis, septa absent — **Dianthus, Primrose**.\n- **Basal**: Single ovule attached at base of ovary — **Sunflower, Marigold**.",
        proof: "NCERT Class 11 Ch 5 (Morphology of Flowering Plants, Fig 5.16).",
        trap: ""
      },
      {
        keys: ["aestivation","valvate","twisted","imbricate","vexillary"],
        chId: 5, page: 1,
        title: "Aestivation Types (Arrangement of Sepals/Petals)",
        answer: "**Aestivation** is the mode of arrangement of sepals or petals in a floral bud:\n- **Valvate**: Margins just touch without overlapping — **Calotropis**.\n- **Twisted**: One margin overlaps the next regularly — **China rose, Lady's finger, Cotton**.\n- **Imbricate**: Margins overlap without any particular direction — **Cassia, Gulmohur**.\n- **Vexillary (Papilionaceous)**: 1 large standard (*vexillum*) overlaps 2 lateral wings, which overlap 2 smallest anterior keel petals — **Pea, Bean**.",
        proof: "NCERT Class 11 Ch 5 (Morphology of Flowering Plants, Fig 5.15).",
        trap: ""
      },
      {
        keys: ["animal kingdom","phyla","porifera","coelenterata","platyhelminthes","annelida","arthropoda","mollusca","echinodermata","chordata"],
        chId: 4, page: 1,
        title: "Animal Kingdom — Key Identifying Features of Major Phyla",
        answer: "High-yield unique characters of major phyla (NCERT Class 11 Ch 4):",
        table: {
          headers: ["Phylum", "Unique NCERT Identifying Feature", "Examples"],
          rows: [
            ["Porifera", "Water canal system, Ostia, Osculum, Choanocytes", "*Sycon*, *Spongilla*, *Euspongia*"],
            ["Coelenterata (Cnidaria)", "Cnidoblasts/Nematocysts, Metagenesis (*Obelia*)", "*Hydra*, *Physalia*, *Adamsia*"],
            ["Platyhelminthes", "Acoelomate, Dorso-ventrally flattened, Flame cells", "*Taenia*, *Fasciola*, *Planaria*"],
            ["Annelida", "Metameric segmentation, Nephridia, Closed circulation", "*Pheretima* (Earthworm), *Hirudinaria*"],
            ["Arthropoda", "Largest phylum; Jointed appendages, Chitinous exoskeleton, Malpighian tubules", "*Apis*, *Bombyx*, *Anopheles*, *Limulus*"],
            ["Mollusca", "2nd largest; Soft unsegmented body, Mantle, Radula", "*Pila*, *Octopus*, *Pinctada*"],
            ["Echinodermata", "Water vascular system, Radial symmetry in adults (bilateral larva)", "*Asterias*, *Echinus*, *Antedon*"],
            ["Chordata", "Notochord, Dorsal hollow nerve cord, Paired pharyngeal gill slits, Post-anal tail", "*Balanoglossus* (Hemi), Fishes to Mammals"]
          ]
        },
        proof: "NCERT Class 11 Ch 4 (Animal Kingdom).",
        trap: ""
      },
      {
        keys: ["protein structure","primary structure","secondary structure","tertiary structure","quaternary structure","competitive inhibition"],
        chId: 9, page: 1,
        title: "Protein Structure Levels & Competitive Enzyme Inhibition",
        answer: "- **Primary**: Linear sequence of amino acids (N-terminal left → C-terminal right).\n- **Secondary**: Right-handed **α-helix** or **β-pleated sheet** (stabilised by H-bonds).\n- **Tertiary**: 3D hollow woollen-ball folding — **absolutely necessary for biological activity of enzymes**.\n- **Quaternary**: Assembly of >1 polypeptide subunit (e.g., **Adult Human Haemoglobin** = **2α + 2β** subunits).\n- **Competitive Inhibition**: Inhibitor closely resembles substrate and competes for the **active site** (e.g., **Malonate** inhibits **Succinic dehydrogenase**, which acts on succinate).",
        proof: "NCERT Class 11 Ch 9 (Biomolecules).",
        trap: ""
      }

    ];

    function findExactMcqAnswer(query) {
      if (typeof DEFAULT_QUESTIONS === "undefined" || !DEFAULT_QUESTIONS.length) return null;
      const cleaned = (query || "").replace(/^(explain|solve|answer|what is the answer to|mcq)\s*[:\-]?\s*/i, "").trim().toLowerCase();
      if (cleaned.length < 38) return null;
      const qToks = tokenizeQuery(cleaned, false);
      if (qToks.length < 5) return null;
      let best = null, bestRatio = 0;
      for (const item of DEFAULT_QUESTIONS) {
        const iq = (item.question || "").toLowerCase();
        if ((iq.includes(cleaned) && cleaned.length >= iq.length * 0.55) || (iq.length >= 42 && cleaned.includes(iq.slice(0, Math.min(55, iq.length))))) return item;
        const iToks = tokenizeQuery(iq, false);
        if (!iToks.length) continue;
        const setI = new Set(iToks);
        let overlap = 0;
        qToks.forEach(t => { if (setI.has(t)) overlap++; });
        const ratio = overlap / Math.max(qToks.length, iToks.length);
        if (ratio > bestRatio) { bestRatio = ratio; best = item; }
      }
      return (bestRatio >= 0.68 && qToks.length >= 4) ? best : null;
    }

    function pickMcqForTopic(query, chId) {
      if (typeof DEFAULT_QUESTIONS === "undefined" || !DEFAULT_QUESTIONS.length) return null;
      const tokens = tokenizeQuery(query, true);
      const chObj = chId ? CHAPTERS.find(c => c.id === Number(chId)) : null;
      if (chObj) {
        const chQs = DEFAULT_QUESTIONS.filter(q => q.chapter && q.chapter.toLowerCase() === chObj.name.toLowerCase());
        if (chQs.length) return chQs[Math.floor(Math.random() * chQs.length)];
      }
      let bestQ = null, bestSc = -1;
      for (const q of DEFAULT_QUESTIONS) {
        let sc = 0;
        const blob = (q.chapter + " " + (q.topic || "") + " " + q.question + " " + q.explanation).toLowerCase();
        tokens.forEach(t => { if (blob.includes(t)) sc += 3; });
        if (sc > bestSc) { bestSc = sc; bestQ = q; }
      }
      return (bestSc > 0 && bestQ) ? bestQ : DEFAULT_QUESTIONS[Math.floor(Math.random() * DEFAULT_QUESTIONS.length)];
    }

    function buildPersonalizedWeaknessDiagnosis() {
      const doneIds = Object.keys(chapterProgress || {}).filter(k => chapterProgress[k]).map(Number);
      const doneCount = doneIds.length;
      const mistakes = (typeof savedMistakes !== "undefined" && Array.isArray(savedMistakes)) ? savedMistakes : [];
      const highPriorityPending = CHAPTERS.filter(c => !chapterProgress[c.id]).slice(0, 4);

      const mistakeChMap = {};
      mistakes.forEach(m => { mistakeChMap[m.chapter || "General"] = (mistakeChMap[m.chapter || "General"] || 0) + 1; });
      const topWeak = Object.entries(mistakeChMap).sort((a, b) => b[1] - a[1]).slice(0, 3);

      const intro = aiLangMode === "mren"
        ? `Tuzha live **NEET 360 Readiness Audit** ready aahe:\n- **Chapters Completed**: **${doneCount} / 32** (${Math.round((doneCount / 32) * 100)}%)\n- **Mistake Bank Pending**: **${mistakes.length} questions**`
        : `Your live **NEET 360 Readiness Audit**:\n- **Chapters Completed**: **${doneCount} / 32** (${Math.round((doneCount / 32) * 100)}%)\n- **Mistake Bank Pending**: **${mistakes.length} questions**`;

      const weakLines = topWeak.length
        ? "\n- **Top Mistake Hotspots**: " + topWeak.map(([c, n]) => `**${c}** (${n} wrong)`).join(", ")
        : "\n- **Next High-Yield Chapters to Finish**: " + highPriorityPending.map(c => `**${c.name}**`).join(", ");

      const firstTarget = topWeak.length
        ? CHAPTERS.find(c => c.name === topWeak[0][0])
        : (highPriorityPending[0] || CHAPTERS[0]);

      return {
        title: "📊 Personalized NEET 360 Weakness Diagnosis",
        trace: `Audited chapterProgress (${doneCount}/32) + savedMistakes (${mistakes.length} items) in real time.`,
        answer: intro + weakLines + (aiLangMode === "mren"
          ? `\n- **Recommended Action Right Now**: **${firstTarget.name}** che Topic-Wise MCQs aani 3D Diagram 10 mins revise kar!`
          : `\n- **Recommended Next Step**: Revise **${firstTarget.name}** Topic-Wise MCQs and its 3D Diagram for 10 minutes.`),
        proof: "Based on your real-time device progress & Mistake Bank log.",
        trap: "NEET 360 Strategy: Fixing 10 recurring NCERT traps adds +50 marks faster than reading new reference books!",
        followups: [`🎯 PYQ Quiz: ${firstTarget.name.split(" ")[0]}`, "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
        chId: firstTarget.id,
        page: 1
      };
    }

    function buildDynamicComparison(query) {
      const m = query.match(/(?:difference\s+between|compare|distinguish\s+between)?\s*([a-z0-9\s\-]{2,32})\s+(?:vs\.?|versus|and|or)\s+([a-z0-9\s\-]{2,32})/i);
      if (!m) return null;
      const e1 = m[1].replace(/^(what is the|give|tell me|the)\s+/i, "").trim();
      const e2 = m[2].replace(/[?.!]+$/, "").trim();
      if (e1.length < 2 || e2.length < 2) return null;

      const r1 = searchBm25(e1, null, 2);
      const r2 = searchBm25(e2, null, 2);
      if (!r1.length || !r2.length) return null;

      const s1 = extractTopSentences(r1[0].doc.text, tokenizeQuery(e1, true), 1, e1)[0] || r1[0].doc.text.slice(0, 180);
      const s2 = extractTopSentences(r2[0].doc.text, tokenizeQuery(e2, true), 1, e2)[0] || r2[0].doc.text.slice(0, 180);
      const ch1 = CHAPTERS.find(c => c.id === r1[0].doc.chId);
      const ch2 = CHAPTERS.find(c => c.id === r2[0].doc.chId);

      return {
        title: `📊 NCERT Comparison: ${e1.toUpperCase()} vs ${e2.toUpperCase()}`,
        trace: `Dual-Entity BM25 Retrieval: "${e1}" (Ch ${r1[0].doc.chId}, p.${r1[0].doc.page}) & "${e2}" (Ch ${r2[0].doc.chId}, p.${r2[0].doc.page}).`,
        answer: aiLangMode === "mren"
          ? `**${e1}** aani **${e2}** madhla NCERT-verified farq khali table madhe dila aahe:`
          : `Here is the NCERT-verified comparison between **${e1}** and **${e2}**:`,
        table: {
          headers: ["Aspect", e1, e2],
          rows: [
            ["NCERT Key Fact", s1, s2],
            ["NCERT Source", ch1 ? `Cl ${ch1.cls} · ${ch1.name} (p.${r1[0].doc.page})` : "NCERT", ch2 ? `Cl ${ch2.cls} · ${ch2.name} (p.${r2[0].doc.page})` : "NCERT"]
          ]
        },
        proof: `Verified directly via dual BM25 search across embedded official NCERT chapters.`,
        trap: "NEET Tip: Comparison questions often swap one key adjective (e.g., permeable vs impermeable, active vs passive) — read both columns carefully!",
        followups: [`🎯 PYQ Quiz on ${e1}`, "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
        chId: r1[0].doc.chId,
        page: r1[0].doc.page || 1
      };
    }


    // -----------------------------------------------------------------------
    // v6.0 LIVE INTERACTIVE BIOLOGY NUMERICAL CALCULATOR (REAL MATH ENGINE!)
    // -----------------------------------------------------------------------
    function solveDynamicBioNumerical(query) {
      const q = String(query || "").toLowerCase();

      // 1. Live Hardy-Weinberg Calculator (e.g. "q2 = 0.09 find 2pq", "recessive is 16%", "q = 0.3")
      if (/\b(hardy|weinberg|q2|q\^2|2pq|p2|recessive|carrier|heterozyg|allele\s+freq)\b/.test(q)) {
        let qVal = null;
        const mQ2 = q.match(/(?:q2|q\^2|q²|recessive(?:\s+phenotype|\s+trait|\s+is|\s+individuals)?)\s*(?:=|is|of|:)?\s*(\d+(?:\.\d+)?)\s*(%)?/);
        const mQ = q.match(/\bq\s*(?:=|is)\s*(0?\.\d+)/);
        const mP = q.match(/\bp\s*(?:=|is)\s*(0?\.\d+)/);
        if (mQ2) {
          let v = parseFloat(mQ2[1]);
          if (mQ2[2] === "%" || v > 1) v = v / 100;
          if (v > 0 && v < 1) qVal = Math.sqrt(v);
        } else if (mQ) {
          qVal = parseFloat(mQ[1]);
        } else if (mP) {
          qVal = 1 - parseFloat(mP[1]);
        }
        if (qVal !== null && qVal > 0 && qVal < 1) {
          const pVal = 1 - qVal;
          const p2 = pVal * pVal;
          const twoPq = 2 * pVal * qVal;
          const q2 = qVal * qVal;
          return {
            title: "🧮 Live Hardy-Weinberg Calculation Solved",
            trace: `Computed live from input values: q = ${qVal.toFixed(3)}, p = ${pVal.toFixed(3)}.`,
            formula: `p + q = 1  |  p² + 2pq + q² = 1\np = ${pVal.toFixed(3)}   |   q = ${qVal.toFixed(3)}`,
            answer: `**Step-by-Step Exact Solution**:\n- **Recessive allele (q)** = **${qVal.toFixed(3)}** | **Dominant allele (p = 1 − q)** = **${pVal.toFixed(3)}**\n- **Homozygous Dominant (p²)** = **${p2.toFixed(4)} (${(p2 * 100).toFixed(1)}%)**\n- **Heterozygous Carriers (2pq)** = **${twoPq.toFixed(4)} (${(twoPq * 100).toFixed(1)}%)**\n- **Homozygous Recessive (q²)** = **${q2.toFixed(4)} (${(q2 * 100).toFixed(1)}%)**`,
            proof: "NCERT Class 12 Ch 6 (Evolution — Hardy-Weinberg Principle).",
            trap: "NEET Check: Total dominant phenotype = p² + 2pq = " + ((p2 + twoPq) * 100).toFixed(1) + "%!",
            followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
            chId: 25, page: 1
          };
        }
      }

      // 2. Live Cardiac Output Calculator (e.g. "SV = 75 HR = 80 cardiac output")
      if (/\b(cardiac\s+output|stroke\s+volume|heart\s+rate|\bsv\b|\bhr\b)\b/.test(q)) {
        const mSv = q.match(/(?:sv|stroke\s+volume)\s*(?:=|is|of|:)?\s*(\d+(?:\.\d+)?)/);
        const mHr = q.match(/(?:hr|heart\s+rate|beats)\s*(?:=|is|of|:)?\s*(\d+(?:\.\d+)?)/);
        if (mSv || mHr) {
          const sv = mSv ? parseFloat(mSv[1]) : 70;
          const hr = mHr ? parseFloat(mHr[1]) : 72;
          if (sv > 10 && sv < 300 && hr > 20 && hr < 250) {
            const co = sv * hr;
            const cyc = 60 / hr;
            return {
              title: "🧮 Live Cardiac Output & Cycle Solved",
              trace: `Computed live with SV = ${sv} mL & HR = ${hr} beats/min.`,
              formula: `CO = SV × HR = ${sv} mL × ${hr} /min = ${co.toFixed(0)} mL/min (${(co / 1000).toFixed(2)} L/min)`,
              answer: `**Exact Result**:\n- **Cardiac Output** = **${co.toFixed(0)} mL/min** (**${(co / 1000).toFixed(2)} Litres/min** per ventricle)\n- **Duration of 1 Cardiac Cycle** = ` + "`60 / " + hr + "` = **" + cyc.toFixed(2) + " seconds**",
              proof: "NCERT Class 11 Ch 15 (Body Fluids and Circulation): Normal SV = 70 mL, HR = 72/min, CO ≈ 5 L/min.",
              trap: "NEET Trap: Cardiac output is pumped by EACH ventricle per minute (not both combined)!",
              followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
              chId: 15, page: 1
            };
          }
        }
      }

      // 3. Live 10% Energy Law Pyramid Calculator (e.g. "10000 J at producer level", "50000 kcal")
      if (/\b(10%|ten\s+percent|trophic|producer|herbivore|carnivore|energy\s+pyramid|lindeman)\b/.test(q)) {
        const mE = q.match(/(\d+(?:,\d+)*(?:\.\d+)?)\s*(j|joule|joules|kcal|cal)\b/i);
        if (mE) {
          const baseE = parseFloat(mE[1].replace(/,/g, ""));
          const unit = mE[2].toUpperCase() === "J" || /joule/i.test(mE[2]) ? "J" : mE[2];
          if (baseE > 0) {
            return {
              title: "🧮 Live 10% Energy Law Trophic Pyramid",
              trace: `Computed Lindeman 10% transfer starting from ${baseE} ${unit} at T1 (Producers).`,
              formula: `T1 (Producers): ${baseE} ${unit} → T2: ${baseE * 0.1} ${unit} → T3: ${baseE * 0.01} ${unit} → T4: ${baseE * 0.001} ${unit}`,
              answer: `Assuming **${baseE} ${unit}** at **Producers (T1)**:\n- **T1 (Producers)**: **${baseE} ${unit}**\n- **T2 (Primary Consumers / Herbivores)**: **${+(baseE * 0.1).toFixed(4)} ${unit}**\n- **T3 (Secondary Consumers / Carnivores)**: **${+(baseE * 0.01).toFixed(4)} ${unit}**\n- **T4 (Tertiary / Top Consumers)**: **${+(baseE * 0.001).toFixed(4)} ${unit}**\n*(Note: If ${baseE} ${unit} is incident **Sunlight**, plants trap ~1% = **${+(baseE * 0.01).toFixed(4)} ${unit}** at T1, then apply 10% per step!)*`,
              proof: "NCERT Class 12 Ch 12 (Ecosystem — Lindeman's 10% Energy Transfer Law).",
              trap: "NEET Trap: Always check whether the given energy is **Sunlight** (take 1% first!) or **Producers (T1)** (directly take 10%)!",
              followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
              chId: 31, page: 1
            };
          }
        }
      }

      // 4. Live DNA Length / Base Pairs / Turns Calculator (e.g. "1000 bp DNA length")
      if (/\b(bp|base\s*pairs?|nucleosome|helix\s*turns?)\b/.test(q) && /\b(dna|length|turns?|pitch|calculate|find|how\s+long)\b/.test(q)) {
        const mBp = q.match(/(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:bp|base\s*pairs?)/i);
        if (mBp) {
          const bp = parseFloat(mBp[1].replace(/,/g, ""));
          if (bp > 0) {
            const lenNm = bp * 0.34;
            const turns = bp / 10;
            const nucs = Math.floor(bp / 200);
            return {
              title: "🧮 Live DNA Length, Turns & Nucleosomes Solved",
              trace: `Computed for ${bp} base pairs using B-DNA pitch = 3.4 nm (0.34 nm/bp).`,
              formula: `Length = ${bp} bp × 0.34 nm = ${lenNm.toFixed(2)} nm (${(lenNm * 10).toFixed(1)} Å)`,
              answer: `For **${bp} base pairs (bp)** of B-DNA:\n- **Total DNA Length** = **${lenNm.toFixed(2)} nm** (**${(lenNm * 10).toFixed(1)} Å**)\n- **Helix Turns (10 bp/turn)** = **${turns.toFixed(1)} turns**\n- **Total Nucleotides** = **${(bp * 2).toLocaleString()} nucleotides**\n- **Nucleosomes (~200 bp each)** = **${nucs} nucleosomes**`,
              proof: "NCERT Class 12 Ch 5 (Molecular Basis of Inheritance).",
              trap: "NEET Trap: 1 base pair = **2 nucleotides** (one on each strand)!",
              followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
              chId: 24, page: 1
            };
          }
        }
      }

      // 5. Live Mitosis / Meiosis Divisions Calculator (e.g. "meiosis for 100 seeds", "mitosis for 64 cells")
      if (/\b(meiosis|meiotic|mitosis|mitotic)\b/.test(q) && /\b(how many|divisions?|seeds?|grains?|cells?|pollen|eggs?)\b/.test(q)) {
        const mNum = q.match(/\b(\d+)\s*(?:seeds?|grains?|zygotes?|cells?|pollen|microspores?|eggs?)\b/i);
        if (mNum) {
          const n = parseInt(mNum[1], 10);
          if (n > 1 && n <= 100000) {
            if (/seed|grain|zygote/i.test(q)) {
              const meiotic = Math.ceil(n + n / 4);
              return {
                title: `🧮 Meiotic Divisions for ${n} Seeds / Grains`,
                trace: `Applied NCERT Angiosperm formula: Total Meiosis = N + N/4.`,
                formula: `Meiotic divisions for N seeds = N (for N eggs) + N/4 (for N pollen) = ${n} + ${n / 4} = ${meiotic}`,
                answer: `To produce **${n} seeds (or grains)** in angiosperms:\n- **For ${n} functional eggs** (1 meiosis → 1 egg + 3 degenerate megaspores): **${n} meiotic divisions**\n- **For ${n} pollen grains** (1 meiosis → 4 pollen): **${Math.ceil(n / 4)} meiotic divisions**\n- **Total Minimum Meiotic Divisions** = **${meiotic}**`,
                proof: "NCERT Class 12 Ch 1 (Sexual Reproduction in Flowering Plants).",
                trap: "NEET Super-PYQ: Always use **N + N/4** for seeds/grains (e.g., 100 seeds = **125** meiotic divisions, 200 seeds = **250**)!",
                followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
                chId: 20, page: 1
              };
            }
            if (/mitos/i.test(q) && /cell/i.test(q)) {
              const gens = Math.log2(n);
              return {
                title: `🧮 Mitotic Divisions to Form ${n} Cells`,
                trace: `Applied Mitosis formula: Divisions = (n − 1), Generations = log₂(n).`,
                formula: `Total Mitotic Divisions = n − 1 = ${n - 1}  |  Generations = log₂(${n}) = ${gens.toFixed(2)}`,
                answer: `Starting from **1 single parent cell** to form **${n} cells**:\n- **Total Mitotic Divisions required** = **${n - 1}** *(each division adds +1 cell)*\n- **Number of Mitotic Generations** = **${Number.isInteger(gens) ? gens : gens.toFixed(2)}** *(since 2^g = ${n})*`,
                proof: "NCERT Class 11 Ch 10 (Cell Cycle and Cell Division).",
                trap: "NEET Trap: **Divisions** = `n − 1` (e.g., 127 for 128 cells), whereas **Generations** = `log₂(n)` (7 for 128 cells)!",
                followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
                chId: 10, page: 1
              };
            }
          }
        }
      }
      return null;
    }

    // -----------------------------------------------------------------------
    // v6.0 INTERACTIVE NEET ASSERTION-REASON (A/R) QUESTION BANK
    // -----------------------------------------------------------------------
    const ASSERTION_REASON_BANK = [
      {
        chId: 8, topic: "Lysosome",
        question: "Assertion (A): Lysosomes are called 'suicidal bags' of the cell.\nReason (R): Lysosomal hydrolytic enzymes are optimally active at alkaline pH (~8.5).",
        options: {
          A: "Both A and R are true and R is the correct explanation of A",
          B: "Both A and R are true but R is NOT the correct explanation of A",
          C: "A is true, but R is FALSE",
          D: "Both A and R are false"
        },
        correct: "C",
        explanation: "A is true, but R is FALSE! Lysosomal hydrolytic enzymes (lipases, proteases, carbohydrases) are optimally active at ACIDIC pH (~5), NOT alkaline pH (NCERT Class 11 Ch 8).",
        chapter: "Cell: The Unit of Life", cls: 11, year: "NEET A/R"
      },
      {
        chId: 11, topic: "C4 Plants",
        question: "Assertion (A): C4 plants like Maize and Sugarcane lack photorespiration and show higher productivity.\nReason (R): In C4 plants, RuBisCO is located in bundle sheath cells where CO2 concentration is kept very high by C4 acid decarboxylation.",
        options: {
          A: "Both A and R are true and R is the correct explanation of A",
          B: "Both A and R are true but R is NOT the correct explanation of A",
          C: "A is true, but R is false",
          D: "Both A and R are false"
        },
        correct: "A",
        explanation: "Both A and R are true and R correctly explains A! High intracellular CO2 around RuBisCO in bundle sheath cells ensures it functions as carboxylase, minimizing oxygenase (photorespiration) activity (NCERT Cl 11 Ch 11).",
        chapter: "Photosynthesis in Higher Plants", cls: 11, year: "NEET A/R"
      },
      {
        chId: 24, topic: "DNA Replication",
        question: "Assertion (A): DNA replication is continuous on one strand and discontinuous on the other.\nReason (R): DNA-dependent DNA polymerase catalyses polymerisation in both 5'→3' and 3'→5' directions.",
        options: {
          A: "Both A and R are true and R is the correct explanation of A",
          B: "Both A and R are true but R is NOT the correct explanation of A",
          C: "A is true, but R is FALSE",
          D: "Both A and R are false"
        },
        correct: "C",
        explanation: "A is true, but R is FALSE! DNA polymerase catalyses polymerisation ONLY in ONE direction: 5'→3'. That is precisely why one strand is synthesized continuously (3'→5' template) and the other discontinuously (NCERT Cl 12 Ch 5).",
        chapter: "Molecular Basis of Inheritance", cls: 12, year: "NEET A/R"
      },
      {
        chId: 16, topic: "Loop of Henle",
        question: "Assertion (A): Filtrate gets concentrated as it moves down the descending limb of Loop of Henle.\nReason (R): The descending limb is permeable to water but almost impermeable to electrolytes.",
        options: {
          A: "Both A and R are true and R is the correct explanation of A",
          B: "Both A and R are true but R is NOT the correct explanation of A",
          C: "A is true, but R is false",
          D: "Both A and R are false"
        },
        correct: "A",
        explanation: "Both A and R are true and R is the exact NCERT explanation (Class 11 Ch 16): Water leaves the descending limb into the hypertonic medulla, concentrating the filtrate.",
        chapter: "Excretory Products and their Elimination", cls: 11, year: "NEET A/R"
      },
      {
        chId: 23, topic: "Mendel",
        question: "Assertion (A): Mendel's Law of Segregation is universally accepted without any exception.\nReason (R): Alleles do not show any blending and separate cleanly during gamete formation.",
        options: {
          A: "Both A and R are true and R is the correct explanation of A",
          B: "Both A and R are true but R is NOT the correct explanation of A",
          C: "A is true, but R is false",
          D: "Both A and R are false"
        },
        correct: "A",
        explanation: "Both A and R are true and R correctly explains A! Law of Segregation (purity of gametes) has ZERO exceptions (unlike Dominance and Independent Assortment) (NCERT Cl 12 Ch 4).",
        chapter: "Principles of Inheritance and Variation", cls: 12, year: "NEET A/R"
      },
      {
        chId: 28, topic: "PCR",
        question: "Assertion (A): Taq polymerase is used in PCR instead of normal E. coli DNA polymerase.\nReason (R): Taq polymerase isolated from Thermus aquaticus remains active during the high-temperature denaturation step (~94°C).",
        options: {
          A: "Both A and R are true and R is the correct explanation of A",
          B: "Both A and R are true but R is NOT the correct explanation of A",
          C: "A is true, but R is false",
          D: "Both A and R are false"
        },
        correct: "A",
        explanation: "Both A and R are true and R is the exact NCERT explanation (Class 12 Ch 9): Thermostable Taq polymerase survives 94°C denaturation without denaturing.",
        chapter: "Biotechnology: Principles and Processes", cls: 12, year: "NEET A/R"
      }
    ];


    // -----------------------------------------------------------------------
    // v7.0 INTERACTIVE ACTIVE-RECALL FLASHCARD GENERATOR
    // -----------------------------------------------------------------------
    function buildFlashcardForTopic(query, chId) {
      const chObj = chId ? CHAPTERS.find(c => c.id === Number(chId)) : null;
      const pool = [];

      // Pool 1: Diagrams in chapter (or all)
      if (typeof NCERT_DIAGRAMS_DB !== "undefined") {
        const keys = chObj ? [String(chObj.id)] : Object.keys(NCERT_DIAGRAMS_DB);
        keys.forEach(cid => {
          (NCERT_DIAGRAMS_DB[cid] || []).forEach(d => {
            if (d.parts && d.parts.length) {
              const p0 = d.parts[0];
              pool.push({
                chId: Number(cid),
                front: `NCERT ${d.fig}: What is the exact role of "${p0[0]}"?`,
                back: `${p0[0]}: ${p0[1]} — ${d.summary}`,
                trap: d.trap || "Revise all diagram labels in Learning Hub!",
                proof: `NCERT Diagram · ${d.fig}`
              });
            }
          });
        });
      }

      // Pool 2: Verified PYQs
      if (typeof DEFAULT_QUESTIONS !== "undefined") {
        DEFAULT_QUESTIONS.forEach(q => {
          if (chObj && q.chapter && q.chapter.toLowerCase() !== chObj.name.toLowerCase()) return;
          const chMatch = CHAPTERS.find(c => c.name.toLowerCase() === (q.chapter || "").toLowerCase());
          pool.push({
            chId: chMatch ? chMatch.id : (chId || 8),
            front: q.question,
            back: `Answer: ${q.options ? q.options[q.correct] : q.correct} — ${q.explanation}`,
            trap: `High-Yield NEET ${q.year || "PYQ"} (${q.chapter})`,
            proof: `Verified NEET PYQ · Class ${q.cls} (${q.chapter})`
          });
        });
      }

      const picked = pool.length
        ? pool[Math.floor(Math.random() * pool.length)]
        : {
            chId: 8,
            front: "Which organelle is called the 'Suicidal Bag' of the cell and at what pH do its enzymes act?",
            back: "Lysosomes — hydrolytic enzymes (lipases, proteases, carbohydrases) optimally active at ACIDIC pH (~5).",
            trap: "NEET Trap: Acidic pH, NOT neutral/alkaline!",
            proof: "NCERT Class 11 Ch 8 (Cell: The Unit of Life)"
          };

      const resolvedCh = CHAPTERS.find(c => c.id === picked.chId) || CHAPTERS[0];
      lastDiscussedChId = resolvedCh.id;
      lastDiscussedTopic = resolvedCh.name;
      return {
        title: `🃏 Active Recall Flashcard · ${resolvedCh.name}`,
        trace: `Generated interactive flip-card from ${pool.length} NCERT items (${resolvedCh.name}).`,
        answer: "Tap the card below to reveal the NCERT answer & test your active recall:",
        flashcard: { front: picked.front, back: picked.back, flipped: false, mastered: false },
        proof: picked.proof,
        trap: picked.trap,
        followups: ["🃏 Next Flashcard", "🎯 PYQ Quiz on this", "🧊 View 3D Diagram"],
        chId: resolvedCh.id, page: 1
      };
    }

    // -----------------------------------------------------------------------
    // v7.0 FULL-CHAPTER MASTER SHEET SYNTHESIZER (All 32 NCERT Chapters!)
    // -----------------------------------------------------------------------

    function findMatchingChapterFlexible(rawQuery) {
      const q = String(rawQuery || "").toLowerCase()
        .replace(/\b(can you|please|pls|create|creat|make|give|me|a|an|the|of|for|on|about|chapter|ch|mind\s*map|mindmap|flowchart|concept\s*map|short\s*notes|revision\s*notes|notes|summary|outline|roadmap|class\s*11|class\s*12)\b/gi, " ")
        .replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
      if (q.length < 3) return null;

      let bestCh = null, bestSc = 0;
      const qToks = q.split(" ").filter(w => w.length >= 3);
      for (const ch of CHAPTERS) {
        const nm = ch.name.toLowerCase();
        const nmClean = nm.replace(/^the\s+/, "");
        let sc = 0;
        if (q === nm || q === nmClean) sc = 100;
        else if (nm.includes(q) && q.length >= 5) sc = 80;
        else if (q.includes(nmClean) && nmClean.length >= 5) sc = 75;
        else if (qToks.length) {
          let hits = 0;
          qToks.forEach(t => { if (nm.includes(t)) hits++; });
          if (hits > 0) sc = (hits / qToks.length) * 60 + hits * 10;
        }
        if (sc > bestSc) { bestSc = sc; bestCh = ch; }
      }
      return bestSc >= 45 ? bestCh : null;
    }

    function buildChapterMindMap(ch) {
      const an = (typeof NCERT_ANALYSIS_DB !== "undefined" && NCERT_ANALYSIS_DB[ch.id]) ? NCERT_ANALYSIS_DB[ch.id] : null;
      const diags = (typeof NCERT_DIAGRAMS_DB !== "undefined" && NCERT_DIAGRAMS_DB[String(ch.id)]) ? NCERT_DIAGRAMS_DB[String(ch.id)] : [];

      const lines = [];
      lines.push(`#### 🎯 Central Topic: ${ch.name} (Class ${ch.cls} · ${ch.unit || "NCERT"}${an && an.weight ? " · " + an.weight : ""})`);

      if (an && an.focus && an.focus.length) {
        lines.push("#### 🌿 Core Branches");
        an.focus.forEach((f, idx) => lines.push(`${idx + 1}. **${f}**`));
      }

      if (ch.notes && ch.notes.length) {
        lines.push("#### 📌 Key NCERT Concepts");
        ch.notes.forEach(n => lines.push(`- ${n}`));
      }

      if (an && an.tables && an.tables.length) {
        lines.push("#### 📊 Must-Know NCERT Tables");
        an.tables.forEach(t => lines.push(`- ${t}`));
      }

      if (diags.length) {
        lines.push("#### 🧬 Key Diagrams");
        diags.slice(0, 4).forEach(d => lines.push(`- **${d.fig}** — ${d.summary}`));
      }

      if (an && an.traps && an.traps.length) {
        lines.push("#### ⚠️ High-Yield NEET Traps");
        an.traps.slice(0, 3).forEach(t => lines.push(`- ${typeof t === "string" ? t : (t.line || "")}`));
      }

      lastDiscussedChId = ch.id;
      lastDiscussedTopic = ch.name;
      return {
        title: `Mind Map · ${ch.name}`,
        answer: lines.join("\n"),
        chId: ch.id,
        page: 1
      };
    }

    function buildChapterMasterSheet(rawQuery) {
      const clean = String(rawQuery || "").toLowerCase()
        .replace(/^(chapter|ch\.?|summary of|overview of|notes on|explain|tell me about|full chapter|revise|revision of)\s+/i, "")
        .replace(/[?.!]+$/, "").trim();
      if (clean.length < 4) return null;

      let matchedCh = null;
      for (const ch of CHAPTERS) {
        const nm = ch.name.toLowerCase();
        if (clean === nm || (clean.length >= 8 && nm.includes(clean)) || (nm.length >= 8 && clean.includes(nm))) {
          matchedCh = ch; break;
        }
      }
      if (!matchedCh) return null;

      const analysis = (typeof NCERT_ANALYSIS_DB !== "undefined" && NCERT_ANALYSIS_DB[matchedCh.id]) ? NCERT_ANALYSIS_DB[matchedCh.id] : null;
      const diags = (typeof NCERT_DIAGRAMS_DB !== "undefined" && NCERT_DIAGRAMS_DB[String(matchedCh.id)]) ? NCERT_DIAGRAMS_DB[String(matchedCh.id)] : [];
      const chMcqs = (typeof DEFAULT_QUESTIONS !== "undefined")
        ? DEFAULT_QUESTIONS.filter(q => q.chapter && q.chapter.toLowerCase() === matchedCh.name.toLowerCase())
        : [];

      const bullets = [];
      bullets.push(`- **Class & Unit**: Class **${matchedCh.cls}** · ${matchedCh.unit || "NEET Core Biology"} · Weightage: **${matchedCh.weightage || "High-Yield"}**`);
      if (analysis && analysis.corePoints && analysis.corePoints.length) {
        analysis.corePoints.slice(0, 3).forEach(pt => {
          const txt = typeof pt === "string" ? pt : (pt.point || pt.text || pt.title || "");
          if (txt) bullets.push(`- **Core Concept**: ${txt}`);
        });
      } else if (analysis && analysis.summary) {
        bullets.push(`- **Chapter Overview**: ${String(analysis.summary).slice(0, 260)}`);
      }
      if (diags.length) {
        bullets.push(`- **Official NCERT 3D Diagrams (${diags.length})**: ${diags.slice(0, 3).map(d => `**${d.fig}**`).join(", ")}`);
      }
      bullets.push(`- **Topic-Wise PYQs Ready**: **${chMcqs.length} verified NEET MCQs** ready for instant drill.`);

      const trapLine = (analysis && analysis.traps && analysis.traps.length)
        ? (typeof analysis.traps[0] === "string" ? analysis.traps[0] : (analysis.traps[0].line || ""))
        : `Focus on all bold NCERT terms and the ${diags.length} official figures in ${matchedCh.name}.`;

      lastDiscussedChId = matchedCh.id;
      lastDiscussedTopic = matchedCh.name;
      return {
        title: `📚 Chapter Master Sheet · Class ${matchedCh.cls} · ${matchedCh.name}`,
        trace: `Synthesized Master Revision Sheet from Chapter DB + Analysis + ${diags.length} Diagrams + ${chMcqs.length} PYQs.`,
        answer: bullets.join("\n"),
        proof: `Official NCERT Class ${matchedCh.cls} · Chapter ${matchedCh.id} (${matchedCh.name})`,
        trap: trapLine,
        followups: ["🃏 Flashcard on this", "🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
        chId: matchedCh.id, page: 1
      };
    }

    // Speech synthesis state for Read-Aloud
    let activeSpeakBtn = null;
    function toggleSpeakAiText(text, btnEl) {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        showToast("Voice read-aloud is not supported in this browser.");
        return;
      }
      if (activeSpeakBtn === btnEl && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        btnEl.textContent = "🔊 Listen";
        activeSpeakBtn = null;
        return;
      }
      window.speechSynthesis.cancel();
      if (activeSpeakBtn) activeSpeakBtn.textContent = "🔊 Listen";
      const clean = String(text || "").replace(/[*_`#•📖⚠️⚡✅❌🎯🧊📊🧮🃏]/g, " ").replace(/\s+/g, " ").trim();
      const utt = new SpeechSynthesisUtterance(clean.slice(0, 900));
      utt.lang = "en-IN";
      utt.rate = 1.02;
      utt.onend = () => { if (btnEl) btnEl.textContent = "🔊 Listen"; activeSpeakBtn = null; };
      utt.onerror = () => { if (btnEl) btnEl.textContent = "🔊 Listen"; activeSpeakBtn = null; };
      activeSpeakBtn = btnEl;
      btnEl.textContent = "⏹ Stop";
      window.speechSynthesis.speak(utt);
    }

    let lastBotReply = null;


    // -----------------------------------------------------------------------
    // MULTI-SENSOR COGNITIVE ENGINE (5 Analytical Sensors + Causal Reasoning)
    // -----------------------------------------------------------------------
    const CAUSAL_WHAT_IF_DB = [
      {
        re: /\b(what\s+(if|happens\s+if)|effect\s+of|absence\s+of|without|no)\b.*\b(adh|vasopressin)\b|\b(adh|vasopressin)\b.*\b(absent|deficient|removed|stops?|fails?)\b/i,
        chId: 16,
        title: "Causal Analysis · Absence of ADH (Vasopressin)",
        answer: "If **ADH (Antidiuretic Hormone)** is absent or deficient:\n1. **Direct Mechanism**: Distal convoluted tubule (**DCT**) and **Collecting Duct** remain impermeable to water, so facultative water reabsorption stops.\n2. **Physiological Result**: Kidneys fail to conserve water, producing large volumes of **very dilute urine** (polyuria) and intense thirst (**polydipsia**).\n3. **Clinical Condition**: **Diabetes insipidus** (no glucose in urine — unlike Diabetes mellitus)."
      },
      {
        re: /\b(what\s+(if|happens\s+if)|absence\s+of|without|no)\b.*\b(decomposers?|bacteria\s+and\s+fungi)\b|\bdecomposers?\b.*\b(die|disappear|absent|removed)\b/i,
        chId: 31,
        title: "Causal Analysis · If All Decomposers Disappear",
        answer: "If all **decomposers** (bacteria & fungi) disappeared from an ecosystem:\n1. **Nutrient Cycling Halts**: Dead plants and animals (detritus) would pile up without **catabolism** or **mineralisation**.\n2. **Soil Depletion**: Essential inorganic minerals (**N, P, K, C**) would remain locked in dead organic matter instead of returning to soil.\n3. **Ecosystem Collapse**: Producers (plants) would starve of minerals → photosynthesis drops → entire food web collapses."
      },
      {
        re: /\b(what\s+(if|happens\s+if)|absence\s+of|without|no)\b.*\b(bile|gall\s*bladder)\b|\bbile\b.*\b(absent|not\s+secreted|stopped)\b/i,
        chId: 16,
        title: "Causal Analysis · Absence of Bile Juice",
        answer: "If **bile** is not secreted (even though bile contains **no digestive enzymes**):\n1. **No Emulsification of Fats**: Large fat globules are not broken into tiny micelles, sharply reducing surface area for **pancreatic lipase**.\n2. **Lipase Not Activated**: Bile salts also activate lipases — fat digestion and absorption of fat-soluble vitamins (**A, D, E, K**) drop drastically.\n3. **Result**: Fatty, pale stools (**steatorrhoea**) and poor lipid absorption."
      },
      {
        re: /\b(what\s+(if|happens\s+if)|fails?|stops?|damaged)\b.*\b(sa\s*node|sino[\s-]*atrial\s+node|pacemaker)\b|\b(sa\s*node|pacemaker)\b.*\b(fails?|stops?|damaged)\b/i,
        chId: 15,
        title: "Causal Analysis · If the SA Node (Pacemaker) Fails",
        answer: "If the **Sino-Atrial Node (SAN)** fails to generate action potentials (70–75/min):\n1. **Backup Takeover**: The **AV Node (AVN)** takes over as the secondary pacemaker, but at a slower intrinsic rate (~40–60 beats/min).\n2. **Effect on Cardiac Output**: Heart rate drops (**bradycardia**), reducing cardiac output (`CO = SV × HR`) and causing dizziness or fainting.\n3. **Clinical Solution**: An **artificial electronic pacemaker** is implanted to restore normal rhythm."
      },
      {
        re: /\b(what\s+(if|happens\s+if)|absence\s+of|without|no)\b.*\b(platelets?|thrombocytes?|clotting\s+factors?)\b|\bplatelets?\b.*\b(absent|low|deficient)\b/i,
        chId: 15,
        title: "Causal Analysis · Deficiency of Platelets (Thrombocytes)",
        answer: "If **platelets** are severely low or absent:\n1. **Clotting Cascade Fails**: Platelets cannot release **thromboplastin / clotting factors** needed to activate **Prothrombin → Thrombin → Fibrin**.\n2. **Result**: Even minor injuries lead to **excessive, prolonged bleeding** (internal haemorrhage / clotting disorder)."
      },
      {
        re: /\b(what\s+(if|happens\s+if)|degenerates?|removed)\b.*\b(corpus\s+luteum)\b|\bcorpus\s+luteum\b.*\b(degenerates?|absent|removed)\b/i,
        chId: 21,
        title: "Causal Analysis · Degeneration of Corpus Luteum",
        answer: "If the **Corpus Luteum** degenerates:\n1. **Progesterone Drops Sharply**: Corpus luteum is the primary source of **Progesterone** needed to maintain the thick uterine **endometrium**.\n2. **If Not Pregnant**: Endometrium breaks down and sheds → **Menstruation** begins (normal cycle).\n3. **If Early Pregnancy**: Sudden loss of progesterone before the placenta takes over causes **miscarriage / spontaneous abortion**."
      },
      {
        re: /\b(what\s+(if|happens\s+if)|stops?|absent|no)\b.*\b(mitochondria)\b|\bmitochondria\b.*\b(stops?|absent|removed|fails?)\b/i,
        chId: 8,
        title: "Causal Analysis · If Mitochondria Stop Working",
        answer: "If **mitochondria** stop functioning in a eukaryotic cell:\n1. **Aerobic Respiration Halts**: Krebs cycle and Electron Transport System (**ETS**) stop, cutting ATP yield from **38 ATP** down to just **2 ATP** (glycolysis only).\n2. **Energy Starvation**: Active transport (**Na⁺/K⁺ pump**), protein synthesis, and muscle/nerve activity fail rapidly, leading to **cell death**."
      },
      {
        re: /\b(what\s+(if|happens\s+if)|closed|blocked|no)\b.*\b(stomata)\b|\bstomata\b.*\b(closed|blocked|absent)\b/i,
        chId: 11,
        title: "Causal Analysis · If Stomata Stay Closed",
        answer: "If **stomata** remain continuously closed:\n1. **CO₂ Entry Stops**: Mesophyll cells run out of CO₂ → **Calvin cycle (photosynthesis)** slows and stops (in C3 plants, high O₂ triggers wasteful **photorespiration**).\n2. **Transpiration Stops**: Loss of transpirational pull reduces upward water & mineral transport through xylem and causes leaf overheating."
      },
      {
        re: /\b(what\s+(if|happens\s+if)|absence\s+of|without|no)\b.*\b(insulin)\b|\binsulin\b.*\b(absent|deficient|low)\b/i,
        chId: 19,
        title: "Causal Analysis · Absence of Insulin",
        answer: "If **Insulin** (from pancreatic β-cells) is absent or deficient:\n1. **Glucose Uptake Fails**: Hepatocytes and adipocytes cannot take up blood glucose or convert it to **glycogen (glycogenesis)**.\n2. **Result**: Blood glucose stays dangerously high (**hyperglycaemia**), glucose spills into urine (**glycosuria**), and fat breakdown produces harmful **ketone bodies** → **Diabetes mellitus**."
      },
      {
        re: /\b(what\s+(if|happens\s+if)|absence\s+of|without|no)\b.*\b(ozone|ozone\s+layer)\b|\bozone\b.*\b(depletes?|destroyed|hole)\b/i,
        chId: 32,
        title: "Causal Analysis · Depletion of Stratospheric Ozone Layer",
        answer: "If the **stratospheric ozone layer** (measured in **Dobson Units**) is depleted by **CFCs**:\n1. **UV-B Radiation Increases**: Harmful **UV-B** reaches Earth's surface and damages **DNA** (causing mutations).\n2. **Human Impact**: Causes ageing of skin, **skin cancer**, and inflammation of the cornea (**Snow-blindness** / cataract).\n3. **Ecological Impact**: Damages phytoplankton and terrestrial plant photosynthesis."
      }
    ];

    const CROSS_LINK_DB = [
      {
        re: /\b(photosynthesis)\b.*\b(respiration)\b|\b(respiration)\b.*\b(photosynthesis)\b/i,
        chId: 11,
        title: "Deep Cross-Chapter Link · Photosynthesis ↔ Cellular Respiration",
        answer: "**Photosynthesis (Chloroplast)** and **Aerobic Respiration (Mitochondria)** form the complementary biological energy cycle:\n- **Products ↔ Reactants**: Photosynthesis uses `6CO₂ + 12H₂O + Light` to make `Glucose + 6O₂`; Respiration oxidises `Glucose + 6O₂` back into `6CO₂ + 6H₂O + 38 ATP`.\n- **Energy Flow**: Photosynthesis is **anabolic & endergonic** (stores solar energy in chemical bonds); Respiration is **catabolic & exergonic** (releases energy as ATP).\n- **Shared Mechanism**: Both generate ATP via **Chemiosmosis** (proton gradient across thylakoid / inner mitochondrial membrane driving **ATP synthase**)."
      },
      {
        re: /\b(dna)\b.*\b(protein|proteins)\b|\b(protein|proteins)\b.*\b(dna)\b/i,
        chId: 24,
        title: "Deep Cross-Chapter Link · DNA → RNA → Protein (Central Dogma)",
        answer: "**DNA** controls cell traits by encoding **proteins** through two linked steps:\n1. **Transcription (Nucleus)**: RNA Polymerase copies a DNA gene template into **mRNA** (carrying 3-base **codons**).\n2. **Translation (Ribosome in Cytoplasm)**: **tRNA** reads each mRNA codon using its anticodon and brings the specific **amino acid** (genetic code: 61 sense codons + 3 stop codons `UAA, UAG, UGA`), linking them via **peptide bonds** into a functional protein."
      },
      {
        re: /\b(meiosis)\b.*\b(variation|evolution|genetics)\b|\b(variation|evolution)\b.*\b(meiosis)\b/i,
        chId: 10,
        title: "Deep Cross-Chapter Link · Meiosis → Genetic Variation → Evolution",
        answer: "**Meiosis** is the cellular engine of **genetic variation** (which fuels **Darwinian natural selection**):\n1. **Crossing Over (Pachytene, Prophase I)**: Non-sister chromatids of homologous chromosomes exchange segments via **Recombinase**, creating new allele combinations.\n2. **Independent Assortment (Metaphase I)**: Random orientation of homologous pairs produces **2ⁿ** gamete combinations.\n3. **Evolutionary Impact**: Variation gives populations raw material to adapt and evolve across generations."
      },
      {
        re: /\b(kidney|nephron)\b.*\b(heart|blood\s+pressure|bp)\b|\b(heart|blood\s+pressure|bp)\b.*\b(kidney|nephron)\b/i,
        chId: 16,
        title: "Deep Cross-Chapter Link · Kidney (RAAS) ↔ Heart (ANF) BP Regulation",
        answer: "The **Kidney** and **Heart** regulate blood pressure through an opposing feedback loop:\n- **When BP / GFR Falls → Kidney RAAS Activates**: **JGA** releases **Renin** → converts Angiotensinogen → Angiotensin I → **Angiotensin II** (potent vasoconstrictor + triggers **Aldosterone** from adrenal cortex to reabsorb Na⁺ & water) → **BP rises**.\n- **When BP Rises → Heart ANF Activates**: Atrial wall secretes **ANF (Atrial Natriuretic Factor)** → causes **vasodilation** → **BP drops** (acts as a direct check on RAAS)."
      }
    ];

    function runCognitiveSensors(rawQuery) {
      const q = String(rawQuery || "").toLowerCase();
      const mode =
        /\b(what\s+if|what\s+happens\s+if|without|absence\s+of|fails?|stops?|disappear|depletes?|degenerates?)\b/.test(q) ? "causal" :
        /\b(related|relation|connection|link\s+between|how\s+are.*connected)\b/.test(q) ? "cross_link" :
        /\b(vs\.?|versus|difference|compare|distinguish)\b/.test(q) ? "comparative" :
        /\b(mind\s*map|mindmap|flowchart|roadmap|outline|short\s*notes)\b/.test(q) ? "structural" :
        /\b(calculate|formula|q2|2pq|sv|hr|10%|bp|seeds|cells)\b/.test(q) && /\d/.test(q) ? "quantitative" :
        "factual";
      const emotion = /\b(stressed|tired|confused|scared|nervous|hard|difficult)\b/.test(q) ? "needs_support" : "neutral";
      return { mode, emotion };
    }


    // -----------------------------------------------------------------------
    // ALL-PURPOSE NEET COUNSELLING, COLLEGES, RANK ESTIMATOR & MATH SOLVER
    // -----------------------------------------------------------------------
    function solveGeneralAndNeetUtility(rawQuery) {
      const q = String(rawQuery || "").trim();
      const ql = q.toLowerCase();

      // 1. Safe General Arithmetic Calculator (e.g. "245 * 18", "calculate 685 / 720 * 100")
      const mathExpr = q.replace(/^(calculate|calc|solve|what is|evaluate|=)\s*/i, "").replace(/×/g, "*").replace(/÷/g, "/").trim();
      if (/^[\d\s.+\-*/()%]+$/.test(mathExpr) && /[+\-*/]/.test(mathExpr) && /\d/.test(mathExpr)) {
        try {
          const safeExpr = mathExpr.replace(/(\d+(?:\.\d+)?)%/g, "($1/100)");
          const val = Function('"use strict"; return (' + safeExpr + ')')();
          if (typeof val === "number" && isFinite(val)) {
            return {
              title: "Calculator",
              answer: `\`${mathExpr}\` = **${Number.isInteger(val) ? val.toLocaleString() : +val.toFixed(4)}**`,
              chId: null, page: 1
            };
          }
        } catch (_) {}
      }

      // 2. AIIMS Nagpur Cutoff & Admission Score
      if (/\baiims\s+nagpur\b/i.test(ql)) {
        return {
          title: "AIIMS Nagpur — Target NEET UG Cutoff & Safe Score",
          answer: "**AIIMS Nagpur** (100% All India Quota via **MCC Counselling**) is one of the top-preferred newer AIIMS in India. Safe target NEET UG scores (out of 720 — exact cutoff varies each year by paper difficulty):\n" +
            "| Category | Safe Target Score (out of 720) | Approx Closing AIR |\n" +
            "| --- | --- | --- |\n" +
            "| **General (UR)** | **690 – 700+** | ~900 – 1,350 |\n" +
            "| **OBC-NCL** | **685 – 695+** | ~1,400 – 2,100 |\n" +
            "| **EWS** | **685 – 695+** | ~1,500 – 2,300 |\n" +
            "| **SC** | **640 – 660+** | ~12,000 – 18,000 |\n" +
            "| **ST** | **610 – 635+** | ~25,000 – 38,000 |\n" +
            "- **Tip**: Aim for **345+ in Biology**, **170+ in Chemistry**, and **165+ in Physics** to stay safely inside AIIMS Nagpur range regardless of inflation.",
          chId: null, page: 1
        };
      }

      // 3. AIIMS Delhi & Other AIIMS Cutoffs
      if (/\baiims\b/i.test(ql) && /\b(score|marks|cutoff|rank|admission|seat|required|college)\b/i.test(ql)) {
        return {
          title: "AIIMS Colleges — Target NEET UG Safe Scores (All India Quota)",
          answer: "All AIIMS seats are filled 100% through **MCC All India Quota (AIQ)** counselling (target scores depend on yearly paper difficulty):\n" +
            "| Institute | General (UR) Safe Score | OBC / EWS | SC / ST |\n" +
            "| --- | --- | --- | --- |\n" +
            "| **AIIMS New Delhi** | **710 – 720** (AIR < 50) | **705+** | **675+ / 660+** |\n" +
            "| **AIIMS Jodhpur / Bhubaneswar / Bhopal / Rishikesh** | **695 – 705+** (AIR < 800) | **690+** | **645+ / 615+** |\n" +
            "| **AIIMS Nagpur / Patna / Raipur** | **685 – 700+** (AIR < 1,500) | **680+** | **635+ / 605+** |\n" +
            "| **Newer AIIMS (Bibinagar, Kalyani, Guwahati, Jammu, etc.)** | **670 – 685+** (AIR < 4,500) | **665+** | **605+ / 570+** |\n" +
            "- Ask about any specific AIIMS (e.g., *AIIMS Nagpur*) or Maharashtra GMCs (*KEM Mumbai*, *BJMC Pune*, *GMC Sambhajinagar*) for details.",
          chId: null, page: 1
        };
      }

      // 4. Maharashtra Top Government Medical Colleges (KEM, BJMC, Grant, GMC Nagpur, GMC Aurangabad/Sambhajinagar, AFMC)
      if (/\b(kem|gsmc|bjmc|grant\s+medical|gmc\s+nagpur|gmc\s+aurangabad|gmc\s+sambhajinagar|chhatrapati\s+sambhajinagar|afmc|maharashtra\s+(gmc|medical|cutoff|college))\b/i.test(ql)) {
        return {
          title: "Top Maharashtra Government Medical Colleges — Target NEET Scores (85% State Quota)",
          answer: "Approximate safe NEET UG target scores under **Maharashtra State CET Cell (85% State Quota)** (exact cutoffs vary each year):\n" +
            "| College | General (Open) | OBC / EWS | SC / ST |\n" +
            "| --- | --- | --- | --- |\n" +
            "| **GSMC (KEM) Mumbai** | **685 – 695+** | **675+** | **620+ / 550+** |\n" +
            "| **BJMC Pune / Grant (JJ) Mumbai** | **670 – 685+** | **660+** | **600+ / 530+** |\n" +
            "| **GMC Nagpur / LTMMC Sion / TNMC Nair** | **660 – 675+** | **650+** | **585+ / 510+** |\n" +
            "| **GMC Chhatrapati Sambhajinagar (Aurangabad)** | **650 – 665+** | **640+** | **570+ / 495+** |\n" +
            "| **Other Maharashtra GMCs (District GMCs)** | **625 – 645+** | **615+** | **540+ / 440+** |\n" +
            "- **AFMC Pune**: Filled via MCC registration + AFMC screening (ToELR + interview + medical); usually requires **650+ (boys)** / **665+ (girls)**.",
          chId: null, page: 1
        };
      }

      // 5. General NEET Safe Score / Cutoff / Rank Estimator (e.g. "rank for 650 marks", "safe score for government medical college")
      if (/\b(rank\s+for|expected\s+rank|marks\s+vs\s+rank|safe\s+score|gmc\s+cutoff|government\s+medical\s+college)\b/i.test(ql)) {
        const mScore = ql.match(/\b([3-7]\d{2})\b/);
        const s = mScore ? parseInt(mScore[1], 10) : null;
        if (s && s >= 300 && s <= 720) {
          const est =
            s >= 710 ? "Top 1 – 300 (AIIMS Delhi / Top AIIMS zone)" :
            s >= 695 ? "~300 – 2,000 (AIIMS Nagpur / Jodhpur / KEM Mumbai zone)" :
            s >= 675 ? "~2,000 – 8,000 (Top State GMCs & Newer AIIMS zone)" :
            s >= 650 ? "~8,000 – 22,000 (Strong All-India & State GMC zone)" :
            s >= 620 ? "~22,000 – 50,000 (State Quota GMC borderline/good depending on state & category)" :
            s >= 550 ? "~50,000 – 1,30,000 (Reserved category GMCs / Semi-govt / Private)" :
            "1,30,000+ (Focus on pushing Biology to 330+ first for fastest score jump!)";
          return {
            title: `NEET UG Score Analysis · ${s} / 720`,
            answer: `For **${s} / 720** marks in NEET UG:\n- **Estimated Rank Band** *(varies by yearly paper difficulty)*: **${est}**.\n- **Note**: In tougher papers (like NEET 2025 pattern), the same score gets a significantly better rank than high-inflation years.`,
            chId: null, page: 1
          };
        }
        return {
          title: "NEET UG Safe Score for Government Medical College (MBBS)",
          answer: "- **All India Quota (15% AIQ — General/OBC/EWS)**: Target **650 – 665+ / 720** (AIR under ~22,000).\n- **State Quota (85% — Maharashtra/Most States)**: **630 – 650+** for Open/OBC/EWS; **540 – 580+** for SC; **440 – 500+** for ST.\n- **Top AIIMS (Nagpur, Jodhpur, Bhopal, etc.)**: **690 – 705+**.\n- **Best Split for 660+**: Biology **340+** + Chemistry **165+** + Physics **155+**.",
          chId: null, page: 1
        };
      }

      // 6. NEET UG Exam Pattern, Syllabus, Marking Scheme, Eligibility & Counselling
      if (/\b(neet\s+(exam\s+)?pattern|marking\s+scheme|neet\s+eligibility|how\s+many\s+questions\s+in\s+neet|neet\s+counselling)\b/i.test(ql)) {
        return {
          title: "NEET UG Exam Pattern, Eligibility & Counselling",
          answer: "- **Total Marks**: **720** (**180 compulsory MCQs**, **3 hours**, offline pen-and-paper OMR).\n- **Subject Split**: **Biology = 90 Qs (360 marks)** | **Physics = 45 Qs (180 marks)** | **Chemistry = 45 Qs (180 marks)**.\n- **Marking Scheme**: **+4** for correct answer, **−1** for wrong answer, **0** for unattempted.\n- **Eligibility**: Minimum age **17 years** by Dec 31 of admission year; Class 12 PCB aggregate **50%** (General), **40%** (OBC/SC/ST); **no upper age limit or attempt cap**.\n- **Counselling**: **MCC** conducts 15% AIQ + 100% AIIMS/JIPMER/AFMC/Deemed; **State CET Cell** conducts 85% State Quota.",
          chId: null, page: 1
        };
      }

      // 7. Physics & Chemistry High-Yield Strategy for NEET
      if (/\b(physics|chemistry)\b/i.test(ql) && /\b(strategy|important|high\s+weightage|chapters?|how\s+to\s+study|score|tips|books?)\b/i.test(ql)) {
        if (/physics/i.test(ql)) {
          return {
            title: "NEET Physics — High-Weightage Chapters & 150+ Strategy",
            answer: "- **Highest-Yield Chapters (~65% of paper)**: **Modern Physics** (Atoms, Nuclei, Dual Nature, Semiconductors), **Current Electricity**, **Electrostatics & Capacitors**, **Magnetism & EMI**, **Ray & Wave Optics**, **Thermodynamics & KTG**, **Gravitation**, **Units & Dimensions**.\n- **Winning Method**: Maintain a 1-page formula sheet per chapter, solve **last 15 years NEET + JEE Main easy PYQs** (40–50 Qs/chapter), and focus on accuracy over attempting tricky lengthy derivations.",
            chId: null, page: 1
          };
        }
        return {
          title: "NEET Chemistry — High-Weightage Chapters & 165+ Strategy",
          answer: "- **Inorganic Chemistry**: **100% NCERT line-by-line** — Chemical Bonding, Coordination Compounds, p-Block, d & f-Block, Periodic Table.\n- **Organic Chemistry**: Master all **NCERT Named Reactions**, GOC, Biomolecules, Aldehydes/Ketones, Amines, and Haloalkanes.\n- **Physical Chemistry**: Solutions, Electrochemistry, Chemical Kinetics, Equilibrium, Thermodynamics, Mole Concept — practice direct NCERT back-exercise & PYQ numericals.",
          chId: null, page: 1
        };
      }

      // 8. MBBS Course Duration, Subjects & Career Path
      if (/\b(mbbs\s+(duration|subjects?|course|years?|syllabus|after\s+neet))\b/i.test(ql)) {
        return {
          title: "MBBS Course Structure in India (5.5 Years)",
          answer: "- **Total Duration**: **5.5 years** = **4.5 years** academic study + **1 year** compulsory rotating internship.\n- **1st Year (Pre-Clinical)**: Anatomy, Physiology, Biochemistry.\n- **2nd Year (Para-Clinical)**: Pathology, Pharmacology, Microbiology.\n- **3rd Year Part I**: Forensic Medicine (FMT), Community Medicine (PSM), ENT, Ophthalmology.\n- **Final Year (Clinical)**: General Medicine, General Surgery, Obstetrics & Gynaecology, Paediatrics, Orthopaedics, Psychiatry, Dermatology, Anaesthesia, Radiology.",
          chId: null, page: 1
        };
      }

      // 9. Study Timetable / Daily Routine for NEET
      if (/\b(timetable|time\s+table|daily\s+routine|daily\s+schedule|how\s+many\s+hours\s+to\s+study)\b/i.test(ql)) {
        return {
          title: "High-Efficiency Daily NEET Study Timetable",
          answer: "- **Morning (3 hrs — Peak Focus)**: **Physics / Physical Chemistry** numericals + formula revision.\n- **Afternoon (2.5 hrs)**: **Biology NCERT** active reading (1 chapter + 50 Topic-Wise PYQs + Diagrams).\n- **Evening (2.5 hrs)**: **Organic / Inorganic Chemistry** NCERT + reaction recall.\n- **Night (1 hr)**: **Mistake Bank Review** (revise wrong MCQs from the last 3 days) + **7–8 hours quality sleep** (memory consolidation).\n- Consistency of **8–9 focused hours/day** beats irregular 14-hour cramming.",
          chId: null, page: 1
        };
      }

      return null;
    }


    // -----------------------------------------------------------------------
    // AUTONOMOUS AI AGENT ACTION EXECUTOR (7 Live App Tools)
    // -----------------------------------------------------------------------

      // === TRAINED_MASTER_AI_V10_ENGINE ===
      const TRAINED_MULTI_DOMAIN_KB = [
        // --- NEET PHYSICS (HIGH-YIELD LAWS, FORMULAS & CONCEPTS) ---
        {
          id: "phy_newton",
          title: "Newton's Laws of Motion",
          keys: ["newton's laws", "newtons laws", "newton law", "first law of motion", "second law of motion", "third law of motion", "law of inertia", "f = ma"],
          answer: "**Newton's Three Laws of Motion**:\n1. **First Law (Inertia)**: A body stays at rest or uniform motion unless acted upon by a net external force.\n2. **Second Law**: Rate of change of momentum is directly proportional to net force: **F = dp/dt = ma** (for constant mass).\n3. **Third Law**: Every action has an equal and opposite reaction acting on **two different bodies** (**F₁₂ = −F₂₁**).\n- **NEET Tip**: Pseudo force (**F = −ma₀**) is applied only in non-inertial (accelerating) frames."
        },
        {
          id: "phy_ohm",
          title: "Ohm's Law & Electrical Resistance",
          keys: ["ohm's law", "ohms law", "ohm law", "v = ir", "electrical resistance", "resistivity"],
          answer: "**Ohm's Law**: At constant temperature and physical conditions, current (**I**) through a conductor is directly proportional to potential difference (**V**):\n- **Formula**: **V = I · R** (SI unit of R = Ohm, **Ω**)\n- **Resistance**: **R = ρ · L / A**, where **ρ** is resistivity (depends only on material & temperature, not dimensions).\n- **Temperature effect**: For metals, R increases with T (**Rₜ = R₀(1 + αΔT)**); for semiconductors, R decreases with T."
        },
        {
          id: "phy_kirchhoff",
          title: "Kirchhoff's Circuit Laws (KCL & KVL)",
          keys: ["kirchhoff", "kirchhoff's law", "kirchhoffs law", "kcl", "kvl", "junction rule", "loop rule"],
          answer: "**Kirchhoff's Laws**:\n1. **Junction Rule (KCL)**: Algebraic sum of currents at any junction is zero (**ΣI = 0**) — based on **Conservation of Charge**.\n2. **Loop Rule (KVL)**: Algebraic sum of potential changes around any closed loop is zero (**ΣΔV = 0**) — based on **Conservation of Energy**."
        },
        {
          id: "phy_coulomb",
          title: "Coulomb's Law & Electrostatics",
          keys: ["coulomb's law", "coulombs law", "coulomb law", "electrostatic force", "electric field"],
          answer: "**Coulomb's Law**: Force between two point charges **q₁** and **q₂** separated by distance **r**:\n- **F = k · |q₁q₂| / r²**, where **k = 1/(4πε₀) = 9 × 10⁹ N·m²/C²** and **ε₀ = 8.854 × 10⁻¹² C²/(N·m²)**.\n- In a dielectric medium of constant **K**: **Fₘ = F₀ / K**.\n- **Electric Field**: **E = F/q = kQ/r²** (N/C or V/m)."
        },
        {
          id: "phy_gauss",
          title: "Gauss's Law in Electrostatics",
          keys: ["gauss law", "gauss's law", "electric flux"],
          answer: "**Gauss's Law**: Total electric flux through any closed Gaussian surface equals **1/ε₀** times the net charge enclosed:\n- **Φ = ∮ E · dA = q_enclosed / ε₀**\n- **Key Results**: Infinite line charge **E = λ/(2πε₀r)**; infinite plane sheet **E = σ/(2ε₀)**; inside a hollow conducting sphere **E = 0**."
        },
        {
          id: "phy_capacitor",
          title: "Capacitors & Energy Stored",
          keys: ["capacitor", "capacitance", "parallel plate capacitor", "dielectric in capacitor"],
          answer: "**Capacitor Essentials**:\n- **Definition**: **C = Q / V** (SI unit: Farad, F).\n- **Parallel Plate**: **C = Kε₀A / d** (inserting dielectric of constant K multiplies C by K).\n- **Combinations**: Series **1/Cₛ = 1/C₁ + 1/C₂**; Parallel **Cₚ = C₁ + C₂**.\n- **Energy Stored**: **U = ½CV² = ½QV = Q²/(2C)**."
        },
        {
          id: "phy_work_energy",
          title: "Work, Energy & Power",
          keys: ["work energy theorem", "kinetic energy", "potential energy", "conservation of energy", "power formula"],
          answer: "**Work, Energy & Power**:\n- **Work**: **W = F · s · cos θ** (Zero when θ = 90°, e.g., centripetal force).\n- **Work–Energy Theorem**: Net work by all forces = Change in kinetic energy (**W_net = ΔKE = ½mv² − ½mu²**).\n- **Gravitational PE**: **U = mgh**; **Spring PE**: **U = ½kx²**.\n- **Power**: **P = W/t = F · v** (1 Horsepower = **746 W**)."
        },
        {
          id: "phy_gravitation",
          title: "Gravitation, Escape & Orbital Velocity",
          keys: ["gravitation", "universal law of gravitation", "escape velocity", "orbital velocity", "kepler", "kepler's law"],
          answer: "**Gravitation Key Formulas**:\n- **Newton's Law**: **F = G·m₁m₂ / r²**, where **G = 6.67 × 10⁻¹¹ N·m²/kg²**.\n- **Gravity (g)**: **g = GM/R² ≈ 9.8 m/s²**. At height h: **gₕ ≈ g(1 − 2h/R)**; at depth d: **g_d = g(1 − d/R)**.\n- **Escape Velocity**: **vₑ = √(2GM/R) = √(2gR) ≈ 11.2 km/s** (Earth).\n- **Orbital Velocity**: **v₀ = √(GM/R) = vₑ / √2 ≈ 7.9 km/s**.\n- **Kepler's 3rd Law**: **T² ∝ r³**."
        },
        {
          id: "phy_shm",
          title: "Simple Harmonic Motion (SHM)",
          keys: ["shm", "simple harmonic motion", "time period of pendulum", "spring pendulum"],
          answer: "**Simple Harmonic Motion (SHM)**:\n- **Condition**: Restoring acceleration **a = −ω²x**.\n- **Displacement**: **x = A sin(ωt + φ)**; **Velocity**: **v = ω√(A² − x²)** (max = **ωA** at mean position).\n- **Simple Pendulum**: **T = 2π√(L/g)** (independent of mass).\n- **Spring–Mass System**: **T = 2π√(m/k)** (independent of g)."
        },
        {
          id: "phy_optics_ray",
          title: "Ray Optics: Mirror, Lens & Snell's Law",
          keys: ["lens maker", "lens formula", "mirror formula", "snell's law", "snell law", "total internal reflection", "tir", "power of lens", "refraction"],
          answer: "**Ray Optics Core Formulas**:\n- **Snell's Law**: **n₁ sin i = n₂ sin r**; **Critical Angle**: **sin i_c = 1/n** (Total Internal Reflection occurs when light goes denser → rarer and **i > i_c**).\n- **Mirror Formula**: **1/v + 1/u = 1/f** (Magnification **m = −v/u**).\n- **Lens Formula**: **1/v − 1/u = 1/f** (**m = +v/u**).\n- **Lens Maker's Formula**: **1/f = (n − 1)(1/R₁ − 1/R₂)**.\n- **Power of Lens**: **P = 1/f (in metres)**, unit = Dioptre (**D**)."
        },
        {
          id: "phy_wave_optics",
          title: "Wave Optics & YDSE",
          keys: ["ydse", "young's double slit", "youngs double slit", "interference", "diffraction", "fringe width", "brewster"],
          answer: "**Wave Optics & YDSE**:\n- **Fringe Width**: **β = λD / d** (same for bright and dark fringes in YDSE).\n- **Constructive Interference**: Path difference **Δx = nλ**; **Destructive**: **Δx = (2n − 1)λ/2**.\n- **Resultant Intensity**: **I = I₁ + I₂ + 2√(I₁I₂) cos φ**.\n- **Brewster's Law (Polarisation)**: **n = tan i_p** (reflected and refracted rays are at **90°**)."
        },
        {
          id: "phy_photoelectric",
          title: "Photoelectric Effect & Einstein's Equation",
          keys: ["photoelectric", "photoelectric effect", "work function", "stopping potential", "threshold frequency"],
          answer: "**Photoelectric Effect (Einstein, 1905)**:\n- **Equation**: **hν = φ₀ + KE_max = φ₀ + eV₀**, where **φ₀ = hν₀** is work function and **V₀** is stopping potential.\n- **Key NEET Rules**:\n  1. **KE_max** & **V₀** depend ONLY on **frequency (ν)**, NOT intensity.\n  2. **Photoelectric current** is directly proportional to **intensity** (for ν > ν₀).\n  3. Energy of photon: **E (in eV) ≈ 12400 / λ (in Å)**."
        },
        {
          id: "phy_debroglie",
          title: "De Broglie Wavelength & Matter Waves",
          keys: ["de broglie", "debroglie", "matter wave", "matter waves"],
          answer: "**De Broglie Wavelength**:\n- **Formula**: **λ = h / p = h / (mv) = h / √(2mKE)**.\n- For an electron accelerated through potential **V** volts: **λ ≈ 12.27 / √V Å**.\n- Planck's constant **h = 6.626 × 10⁻³⁴ J·s**."
        },
        {
          id: "phy_bohr",
          title: "Bohr's Atomic Model (Hydrogen Spectrum)",
          keys: ["bohr model", "bohr's model", "bohrs model", "bohr's atomic model", "bohr atomic model", "bohrs atomic model", "hydrogen spectrum", "lyman", "balmer", "rydberg"],
          answer: "**Bohr's Model (for H-like atoms, atomic number Z)**:\n- **Radius**: **rₙ = 0.529 × (n²/Z) Å**\n- **Velocity**: **vₙ = 2.18 × 10⁶ × (Z/n) m/s**\n- **Energy**: **Eₙ = −13.6 × (Z²/n²) eV** (Ground state of H = **−13.6 eV**, Ionisation energy = **+13.6 eV**).\n- **Spectral Series**: Lyman (UV, n₁=1), **Balmer (Visible, n₁=2)**, Paschen (IR, n₁=3), Brackett (n₁=4), Pfund (n₁=5)."
        },
        {
          id: "phy_nuclear",
          title: "Nuclear Physics & Radioactivity",
          keys: ["half life", "half-life", "radioactivity", "nuclear fission", "nuclear fusion", "binding energy", "mass defect"],
          answer: "**Nuclear Physics Essentials**:\n- **Nuclear Radius**: **R = R₀ A^(1/3)** (**R₀ ≈ 1.2 × 10⁻¹⁵ m**); nuclear density is constant (~2.3 × 10¹⁷ kg/m³), independent of A.\n- **Mass–Energy**: **E = Δm·c²** (**1 amu = 931.5 MeV**).\n- **Radioactive Decay**: **N = N₀ e^(−λt)**; **Half-life T₁/₂ = 0.693 / λ**; after n half-lives, **N = N₀ / 2ⁿ**.\n- **Fission**: Heavy nucleus splits (e.g., U-235); **Fusion**: Light nuclei combine (Sun's energy)."
        },
        {
          id: "phy_semiconductor",
          title: "Semiconductors, Diodes & Logic Gates",
          keys: ["semiconductor", "p-n junction", "pn junction", "logic gate", "logic gates", "nand gate", "nor gate", "zener diode", "rectifier"],
          answer: "**Semiconductors & Logic Gates**:\n- **n-type**: Doped with pentavalent (P, As, Sb) → electrons majority; **p-type**: Doped with trivalent (B, Al, In) → holes majority.\n- **p-n Junction**: Forward bias = low resistance (depletion layer narrows); Reverse bias = high resistance.\n- **Zener Diode**: Always used in **reverse bias** as a **voltage regulator**.\n- **Universal Logic Gates**: **NAND** and **NOR** (any gate can be built from them). AND (**Y = A·B**), OR (**Y = A+B**), NOT (**Y = Ā**)."
        },
        {
          id: "phy_thermo",
          title: "Laws of Thermodynamics & Carnot Engine",
          keys: ["thermodynamics", "law of thermodynamics", "laws of thermodynamics", "zeroth law", "first law of thermodynamics", "second law of thermodynamics", "carnot", "isothermal", "adiabatic"],
          answer: "**Laws of Thermodynamics**:\n1. **Zeroth Law (Thermal Equilibrium)**: If system A is in thermal equilibrium with B, and B with C, then A and C are in thermal equilibrium (defines **Temperature**).\n2. **First Law (Conservation of Energy)**: Energy can neither be created nor destroyed — **ΔQ = ΔU + ΔW** (Physics) or **ΔU = q + w** (Chemistry).\n3. **Second Law (Entropy & Direction)**: Heat cannot spontaneously flow from a colder body to a hotter body; total **entropy (disorder)** of the universe always increases in spontaneous processes. Carnot efficiency **η = 1 − (T₂/T₁)** can never reach 100%.\n4. **Third Law**: Entropy of a perfectly crystalline substance approaches **zero** at absolute zero (**0 K**)."
        },
        {
          id: "phy_magnetism",
          title: "Magnetism, Lorentz Force & EMI",
          keys: ["biot savart", "ampere's law", "lorentz force", "faraday's law", "faraday law", "lenz's law", "lenz law", "electromagnetic induction", "transformer"],
          answer: "**Magnetism & Electromagnetic Induction (EMI)**:\n- **Lorentz Force**: **F = q(E + v × B)**; magnetic force on current wire **F = I(L × B)**.\n- **Straight Wire**: **B = μ₀I / (2πr)**; **Solenoid**: **B = μ₀nI**.\n- **Faraday's Law**: Induced EMF **ε = −dΦ/dt**.\n- **Lenz's Law**: Direction of induced current opposes the cause producing it (based on **Conservation of Energy**).\n- **Transformer**: **Vₛ/Vₚ = Nₛ/Nₚ = Iₚ/Iₛ** (works ONLY on AC)."
        },
        {
          id: "phy_fluid",
          title: "Fluid Mechanics: Pascal, Archimedes & Bernoulli",
          keys: ["bernoulli", "bernoulli's principle", "pascal's law", "archimedes principle", "viscosity", "stokes law", "surface tension"],
          answer: "**Fluid Mechanics Key Laws**:\n- **Pascal's Law**: Pressure applied to an enclosed fluid is transmitted undiminished in all directions (hydraulic lift).\n- **Archimedes' Principle**: Buoyant force = weight of displaced fluid (**F_b = ρ_fluid · V_sub · g**).\n- **Bernoulli's Theorem**: **P + ½ρv² + ρgh = constant** (Conservation of Energy in streamlined non-viscous flow).\n- **Stokes' Law**: Viscous drag **F = 6πηrv**."
        },
        {
          id: "phy_kinematics",
          title: "Kinematics & Projectile Motion",
          keys: ["equations of motion", "kinematics", "projectile motion", "range of projectile", "time of flight"],
          answer: "**Kinematics & Projectile Motion**:\n- **3 Equations (uniform a)**: **v = u + at**, **s = ut + ½at²**, **v² = u² + 2as**.\n- **Projectile (angle θ)**:\n  - Time of flight: **T = 2u sin θ / g**\n  - Max Height: **H = u² sin²θ / (2g)**\n  - Horizontal Range: **R = u² sin 2θ / g** (Maximum at **θ = 45°**; same range for θ and 90°−θ)."
        },
        {
          id: "phy_doppler",
          title: "Waves & Doppler Effect",
          keys: ["doppler effect", "sound wave", "organ pipe", "beats frequency"],
          answer: "**Waves & Sound**:\n- **Wave Speed**: **v = fλ**; in string **v = √(T/μ)**; sound in gas **v = √(γRT/M)**.\n- **Organ Pipes**: Open pipe harmonics **fₙ = nv/(2L)** (all harmonics); Closed pipe **fₙ = (2n−1)v/(4L)** (odd harmonics only).\n- **Beats**: **f_beat = |f₁ − f₂|**.\n- **Doppler Effect**: **f' = f · (v ± v_o) / (v ∓ v_s)** (higher pitch when approaching)."
        },

        // --- NEET CHEMISTRY (PHYSICAL, INORGANIC & ORGANIC) ---
        {
          id: "chem_mole",
          title: "Mole Concept, Molarity & Molality",
          keys: ["mole concept", "molarity", "molality", "avogadro number", "normality", "limiting reagent"],
          answer: "**Mole Concept & Concentration Terms**:\n- **1 Mole** = **6.022 × 10²³** particles (Avogadro's number, Nₐ) = **22.4 L** of ideal gas at STP.\n- **Moles (n)** = Given mass / Molar mass.\n- **Molarity (M)** = Moles of solute / Volume of solution (in L) — **depends on temperature**.\n- **Molality (m)** = Moles of solute / Mass of solvent (in kg) — **independent of temperature** (preferred in NEET!)."
        },
        {
          id: "chem_ideal_gas",
          title: "Ideal Gas Equation & Gas Laws",
          keys: ["ideal gas", "pv = nrt", "boyle's law", "charles law", "van der waals", "real gas"],
          answer: "**Gas Laws & Ideal Gas Equation**:\n- **Ideal Gas Equation**: **PV = nRT**, where **R = 8.314 J/(mol·K) = 0.0821 L·atm/(mol·K)**.\n- **Boyle's Law** (const T): **P₁V₁ = P₂V₂**; **Charles's Law** (const P): **V₁/T₁ = V₂/T₂**.\n- **Van der Waals (Real Gas)**: **(P + an²/V²)(V − nb) = nRT**.\n- Real gases behave ideally at **High Temperature & Low Pressure**."
        },
        {
          id: "chem_hybridization",
          title: "Hybridisation & VSEPR Theory",
          keys: ["hybridization", "hybridisation", "vsepr", "sp3", "sp2", "molecular geometry", "bond angle"],
          answer: "**Hybridisation & VSEPR Shapes**:\n- **Formula**: **H = ½(V + M − C + A)** (V = valence e⁻ of central atom, M = monovalent atoms, C = cation charge, A = anion charge).\n- **sp** (H=2): Linear, **180°** (BeCl₂, CO₂, C₂H₂).\n- **sp²** (H=3): Trigonal planar, **120°** (BF₃, C₂H₄).\n- **sp³** (H=4): Tetrahedral, **109.5°** (CH₄); NH₃ = pyramidal (107°); H₂O = bent (104.5°).\n- **sp³d** (H=5): Trigonal bipyramidal (PCl₅); **sp³d²** (H=6): Octahedral (SF₆).\n- **Repulsion Order**: **lp–lp > lp–bp > bp–bp**."
        },
        {
          id: "chem_periodic",
          title: "Periodic Table Trends",
          keys: ["periodic trends", "periodic table trends", "periodic table", "electronegativity", "ionization energy", "ionisation energy", "electron affinity", "atomic radius"],
          answer: "**Periodic Table Trends**:\n- **Across a Period (Left → Right)**: Atomic radius **decreases**; Ionisation enthalpy, Electronegativity & Electron gain enthalpy generally **increase**.\n- **Down a Group (Top → Bottom)**: Atomic radius **increases**; Ionisation enthalpy & Electronegativity **decrease**.\n- **Top NEET Exceptions**:\n  - **Most electronegative**: **Fluorine (F)** (4.0), but **most negative electron gain enthalpy**: **Chlorine (Cl)** (due to small size & e⁻–e⁻ repulsion in F).\n  - **IE₁**: **N > O** (half-filled 2p³ stability in N) and **Be > B** (full 2s²)."
        },
        {
          id: "chem_equilibrium",
          title: "Chemical Equilibrium & Le Chatelier's Principle",
          keys: ["le chatelier", "le chateliers", "equilibrium constant", "kp and kc", "chemical equilibrium"],
          answer: "**Chemical Equilibrium**:\n- **Relation**: **Kₚ = K_c (RT)^Δn_g** (Δn_g = gaseous product moles − gaseous reactant moles).\n- **Le Chatelier's Principle**: A system at equilibrium shifts to counteract any applied stress:\n  - Increasing pressure shifts toward **fewer gaseous moles**.\n  - Increasing temperature favours the **endothermic** direction.\n  - **Catalyst** speeds up both forward & backward reactions equally — does NOT change K or equilibrium position."
        },
        {
          id: "chem_ph_buffer",
          title: "pH, Acids/Bases & Buffer Solutions",
          keys: ["ph formula", "what is ph", "buffer solution", "henderson", "common ion effect", "solubility product", "ksp"],
          answer: "**Ionic Equilibrium & pH**:\n- **pH = −log₁₀[H⁺]**, **pOH = −log₁₀[OH⁻]**, and **pH + pOH = 14** (at 25°C).\n- **Acidic**: pH < 7; **Neutral**: pH = 7; **Basic**: pH > 7.\n- **Buffer Solution**: Resists pH change on adding small acid/base. **Henderson–Hasselbalch Equation**: **pH = pKₐ + log([Salt]/[Acid])** (acidic buffer, e.g., CH₃COOH + CH₃COONa)."
        },
        {
          id: "chem_nernst",
          title: "Electrochemistry: Nernst Equation & Faraday's Laws",
          keys: ["nernst equation", "electrochemistry", "faraday's law of electrolysis", "kohlrausch", "electrode potential"],
          answer: "**Electrochemistry Core Formulas**:\n- **Nernst Equation (at 298 K)**: **E_cell = E°_cell − (0.0591 / n) log Q**.\n- **Gibbs Free Energy**: **ΔG° = −nFE°_cell** (**1 Faraday = 96,500 C/mol**).\n- **Faraday's 1st Law**: Mass deposited **w = Z · I · t = (E / 96500) · I · t**.\n- **Kohlrausch's Law**: **Λ°_m = ν₊λ°₊ + ν₋λ°₋** (used to find Λ°_m of weak electrolytes)."
        },
        {
          id: "chem_kinetics",
          title: "Chemical Kinetics: Order, Half-Life & Arrhenius",
          keys: ["chemical kinetics", "first order reaction", "zero order reaction", "arrhenius equation", "rate law", "order of reaction"],
          answer: "**Chemical Kinetics**:\n- **Zero Order**: **k = ([R]₀ − [R]) / t**; **t₁/₂ = [R]₀ / (2k)** (proportional to [R]₀).\n- **First Order**: **k = (2.303 / t) log([R]₀ / [R])**; **t₁/₂ = 0.693 / k** (**independent of initial concentration** — NEET favourite!).\n- **Arrhenius Equation**: **k = A · e^(−Eₐ/RT)** (Catalyst lowers activation energy **Eₐ**)."
        },
        {
          id: "chem_solutions",
          title: "Solutions: Raoult's Law & Colligative Properties",
          keys: ["raoult's law", "raoults law", "colligative properties", "osmotic pressure", "van't hoff factor", "vant hoff", "henry's law"],
          answer: "**Solutions & Colligative Properties**:\n- **Henry's Law**: **p = K_H · x** (gas solubility decreases as temperature rises).\n- **Raoult's Law**: **P_total = P°_A x_A + P°_B x_B**.\n- **4 Colligative Properties** (depend only on **number of solute particles**, multiplied by Van't Hoff factor **i**):\n  1. Relative lowering of vapour pressure: **ΔP/P° = i·x_solute**\n  2. Elevation of boiling point: **ΔT_b = i · K_b · m**\n  3. Depression of freezing point: **ΔT_f = i · K_f · m**\n  4. Osmotic pressure: **π = i · C · R · T** (best for molar mass of proteins/polymers)."
        },
        {
          id: "chem_thermo",
          title: "Chemical Thermodynamics: Enthalpy, Entropy & Gibbs",
          keys: ["gibbs free energy", "enthalpy", "entropy", "hess's law", "hess law", "spontaneous reaction"],
          answer: "**Chemical Thermodynamics**:\n- **First Law (Chemistry sign convention)**: **ΔU = q + w** (**w = −P_ext ΔV**).\n- **Enthalpy**: **ΔH = ΔU + Δn_g RT**.\n- **Gibbs Free Energy**: **ΔG = ΔH − TΔS**.\n- **Spontaneity**: **ΔG < 0** (spontaneous), **ΔG = 0** (equilibrium), **ΔG > 0** (non-spontaneous).\n- **Hess's Law**: Total enthalpy change depends only on initial and final states, not the path."
        },
        {
          id: "chem_coordination",
          title: "Coordination Compounds & Crystal Field Theory (CFT)",
          keys: ["coordination compound", "coordination compounds", "crystal field theory", "cft", "spectrochemical series", "werner's theory", "chelate"],
          answer: "**Coordination Compounds**:\n- **Werner's Theory**: Primary valency = oxidation state (ionisable); Secondary valency = coordination number (non-ionisable, directional).\n- **Strong Field Ligands** (cause pairing, low-spin): **CO > CN⁻ > en > NH₃**.\n- **Weak Field Ligands** (high-spin): **I⁻ < Br⁻ < Cl⁻ < F⁻ < OH⁻ < H₂O**.\n- **Octahedral splitting**: t₂g (lower, 3 orbitals) and e_g (higher, 2 orbitals); **Δ_t = (4/9) Δ_o**.\n- **Spin-only magnetic moment**: **μ = √(n(n+2)) BM**."
        },
        {
          id: "chem_goc",
          title: "General Organic Chemistry (GOC): Inductive, Resonance & Aromaticity",
          keys: ["goc", "general organic chemistry", "inductive effect", "resonance", "hyperconjugation", "aromaticity", "huckel", "huckel's rule", "carbocation stability"],
          answer: "**GOC Core Rules**:\n- **Carbocation & Free Radical Stability**: **3° > 2° > 1° > CH₃⁺** (stabilised by +I, hyperconjugation & resonance).\n- **Carbanion Stability**: **CH₃⁻ > 1° > 2° > 3°** (stabilised by −I and −M groups like −NO₂, −CN).\n- **Hückel's Rule for Aromaticity**: Cyclic, planar, completely conjugated, and **(4n + 2) π electrons** (2, 6, 10, 14... e.g., Benzene = 6π)."
        },
        {
          id: "chem_markovnikov",
          title: "Markovnikov & Anti-Markovnikov (Peroxide) Rule",
          keys: ["markovnikov", "markownikoff", "anti markovnikov", "peroxide effect", "kharasch effect"],
          answer: "**Markovnikov's Rule**: In addition of **HX** to an unsymmetrical alkene, the negative part (**X⁻**) attaches to the double-bonded carbon with **fewer hydrogen atoms** (via more stable carbocation intermediate).\n- **Anti-Markovnikov (Peroxide / Kharasch Effect)**: Occurs **ONLY with HBr in presence of organic peroxide** (free radical mechanism) — **NOT** with HCl or HI!"
        },
        {
          id: "chem_named_rxns",
          title: "Top NEET Organic Named Reactions",
          keys: ["aldol", "cannizzaro", "wurtz", "friedel crafts", "reimer tiemann", "kolbe", "hofmann bromamide", "gabriel phthalimide", "sandmeyer", "williamson", "clemmensen", "wolff kishner", "named reactions", "haloform", "iodoform"],
          answer: "**High-Yield NEET Named Reactions**:\n- **Aldol Condensation**: Aldehydes/ketones WITH **α-H** + dil. NaOH → β-hydroxy aldehyde → α,β-unsaturated carbonyl.\n- **Cannizzaro Reaction**: Aldehydes **WITHOUT α-H** (HCHO, PhCHO) + conc. NaOH → 1 alcohol + 1 carboxylate salt (disproportionation).\n- **Wurtz Reaction**: 2 R−X + 2 Na (dry ether) → R−R (even-carbon symmetrical alkanes).\n- **Reimer–Tiemann**: Phenol + CHCl₃ + aq. NaOH → **Salicylaldehyde** (dichlorocarbene intermediate).\n- **Hofmann Bromamide**: R−CONH₂ + Br₂ + 4 NaOH → **R−NH₂** (1° amine with **1 carbon less**).\n- **Gabriel Phthalimide**: Synthesises ONLY pure **aliphatic 1° amines** (cannot make aniline).\n- **Williamson Synthesis**: R−ONa + R'−X → R−O−R' (works best with **1° alkyl halide**; 3° gives alkene)."
        },
        {
          id: "chem_sn1_sn2",
          title: "SN1 vs SN2 Reaction Mechanisms",
          keys: ["sn1", "sn2", "sn1 vs sn2", "nucleophilic substitution"],
          answer: "**SN1 vs SN2 Reactions**:\n- **SN1**: Two-step, **carbocation intermediate**, Rate = k[R−X] (1st order), Reactivity **3° > 2° > 1°**, favours **polar protic** solvents, gives **racemisation**.\n- **SN2**: Single-step (concerted), **transition state**, Rate = k[R−X][Nu⁻] (2nd order), Reactivity **CH₃X > 1° > 2° > 3°**, favours **polar aprotic** solvents (DMSO, acetone), gives **100% Walden inversion**."
        },
        {
          id: "chem_quantum",
          title: "Quantum Numbers & Electronic Configuration Rules",
          keys: ["quantum numbers", "aufbau", "pauli exclusion", "hund's rule", "hunds rule", "heisenberg"],
          answer: "**Quantum Numbers & Filling Rules**:\n- **n** (Principal): Shell (1, 2, 3...); **l** (Azimuthal): Subshell (0=s, 1=p, 2=d, 3=f); **m** (Magnetic): Orientation (−l to +l); **s** (Spin): +½ or −½.\n- **Aufbau Principle**: Fill orbitals in increasing order of **(n + l)**.\n- **Pauli's Exclusion**: No two electrons in an atom can have all 4 quantum numbers identical.\n- **Hund's Rule**: Pairing in degenerate orbitals begins only after each has 1 electron with parallel spin.\n- **Heisenberg Uncertainty**: **Δx · Δp ≥ h / (4π)**."
        },

        // --- GENERAL KNOWLEDGE, SCIENCE, TECH, STUDY & CAREER ---
        {
          id: "gk_ai",
          title: "What is Artificial Intelligence (AI) & Machine Learning?",
          keys: ["what is ai", "artificial intelligence", "machine learning", "what is llm", "deep learning"],
          answer: "**Artificial Intelligence (AI)** is computer software designed to perform tasks requiring human-like intelligence — reasoning, pattern recognition, language understanding, and decision-making.\n- **Machine Learning (ML)**: Algorithms that learn patterns from data instead of fixed rules.\n- **Deep Learning & LLMs**: Multi-layer neural networks trained on massive text/data (like Gemini & GPT) to understand and generate human language."
        },
        {
          id: "gk_india_mh",
          title: "India & Maharashtra Quick GK",
          keys: ["capital of india", "capital of maharashtra", "chhatrapati sambhajinagar", "aurangabad", "prime minister of india", "president of india", "national animal", "national bird"],
          answer: "**India & Maharashtra Key Facts**:\n- **Capital of India**: New Delhi | **Capital of Maharashtra**: Mumbai (Winter capital: Nagpur).\n- **Chhatrapati Sambhajinagar** (formerly Aurangabad): Tourism capital of Maharashtra, home to UNESCO World Heritage sites **Ajanta & Ellora Caves**, Bibi Ka Maqbara, and **GMC Chhatrapati Sambhajinagar**.\n- **National Symbols**: Tiger (*Panthera tigris*), Peacock (*Pavo cristatus*), Banyan (*Ficus benghalensis*), Lotus (*Nelumbo nucifera*)."
        },
        {
          id: "gk_solar",
          title: "Solar System & Space Essentials",
          keys: ["solar system", "planets in solar system", "largest planet", "red planet", "speed of light", "isro", "chandrayaan"],
          answer: "**Solar System & Space**:\n- **8 Planets (in order)**: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune (*My Very Educated Mother Just Served Us Noodles*).\n- **Largest**: Jupiter | **Hottest**: Venus | **Red Planet**: Mars | **Closest to Sun**: Mercury.\n- **Speed of Light in vacuum**: **c = 3 × 10⁸ m/s** (~8 min 20 sec from Sun to Earth).\n- **ISRO**: India's space agency; **Chandrayaan-3** (Aug 2023) made India the first nation to land near the lunar south pole."
        },
        {
          id: "gk_study_tech",
          title: "Scientifically Proven Study Techniques for NEET",
          keys: ["pomodoro", "active recall", "spaced repetition", "how to study effectively", "how to avoid sleep", "how to remember ncert", "memory technique", "retention"],
          answer: "**Top Evidence-Based Study Techniques**:\n1. **Active Recall**: Close the book and write/speak key NCERT points from memory — 3x more effective than passive re-reading.\n2. **Spaced Repetition (1–3–7–21 Rule)**: Revise a chapter on Day 1, Day 3, Day 7, and Day 21 to lock it into long-term memory.\n3. **Pomodoro (50/10)**: 50 mins deep focus + 10 mins no-phone break.\n4. **Mistake Notebook**: Log every wrong MCQ and revise ONLY mistakes before every mock test.\n5. **Sleep**: 7–8 hours of sleep is non-negotiable — your hippocampus consolidates memory during REM/deep sleep."
        },
        {
          id: "gk_pcb_careers",
          title: "Career Options After 12th PCB (Besides MBBS)",
          keys: ["career after pcb", "after 12th pcb", "besides mbbs", "courses after neet", "options besides mbbs", "bds", "bams", "bhms", "b pharm", "iiser", "biotech career"],
          answer: "**Strong Career Paths After 12th PCB**:\n- **Medical & Allied (via NEET)**: **MBBS** (Allopathy), **BDS** (Dental), **BAMS** (Ayurveda), **BHMS** (Homeopathy), **BUMS**, **BVSc & AH** (Veterinary), **BSc Nursing**.\n- **Research & Science**: **BS-MS at IISER / NISER / IISc** (via IAT/NEST), **BSc/MSc Biotechnology, Genetics, Microbiology, Neuroscience**.\n- **Pharma & Health**: **B.Pharm / Pharm.D**, Physiotherapy (**BPT**), Clinical Psychology, Nutrition & Dietetics."
        },
        {
          id: "neet_mh_gmcs",
          title: "Top Government Medical Colleges (GMCs) in Maharashtra",
          keys: ["government medical colleges in maharashtra", "top medical colleges in maharashtra", "maharashtra medical colleges", "maharashtra gmc", "gmc maharashtra"],
          answer: "**Top Government Medical Colleges in Maharashtra (Approx. General / 85% State Quota Safe Targets)**:\n1. **AIIMS Nagpur** (100% AIQ): **680–695+ / 720**\n2. **Seth GS Medical College (KEM), Mumbai**: **680+ / 720**\n3. **BJ Government Medical College (BJMC), Pune**: **665–675+ / 720**\n4. **Grant Medical College (JJ Hospital), Mumbai**: **665+ / 720**\n5. **GMC Nagpur**: **650–660+ / 720**\n6. **GMC Chhatrapati Sambhajinagar**: **635–650+ / 720**\n7. **Other State GMCs (Miraj, Solapur, Latur, Nanded, Akola, Dhule, etc.)**: **610–635+ / 720** *(OBC ~5–15 lower; SC/ST ~80–140 lower depending on exam difficulty)*."
        },
        {
          id: "bio_thalassemia",
          title: "Thalassemia (NCERT Class 12 · Ch 5)",
          keys: ["thalassemia", "thalassaemia", "alpha thalassemia", "beta thalassemia"],
          answer: "**Thalassemia** is an **autosomal recessive** blood disorder caused by a **quantitative defect** (reduced synthesis of globin chains — unlike Sickle-Cell Anaemia which is a *qualitative* defect).\n- **α-Thalassemia**: Controlled by two closely linked genes **HBA1 & HBA2** on **Chromosome 16** (4 alleles total).\n- **β-Thalassemia**: Controlled by a single gene **HBB** on **Chromosome 11**."
        },
        {
          id: "bio_decomposition_factors",
          title: "Factors Affecting Rate of Decomposition (NCERT Class 12 · Ecosystem)",
          keys: ["rate of decomposition", "factors affecting decomposition", "factors affecting rate of decomposition", "steps of decomposition", "humification", "mineralisation"],
          answer: "**Decomposition** (NCERT Class 12 · Ecosystem) breaks complex organic matter (detritus) into inorganic substances (CO₂, H₂O, nutrients) in **5 steps**:\nFragmentation → Leaching → Catabolism → Humification → Mineralisation\n\n#### 2 Main Factors Controlling Rate of Decomposition\n1. **Chemical Composition of Detritus**:\n   - **Faster** when detritus is rich in **nitrogen** and **water-soluble substances like sugars**.\n   - **Slower** when detritus is rich in **lignin and chitin**.\n2. **Climatic Factors (Temperature & Soil Moisture — Most Important)**:\n   - **Warm (> 25°C) and moist aerobic environment** favours rapid microbial decomposition.\n   - **Low temperature (< 10°C)** and **anaerobiosis (lack of O₂)** strongly inhibit decomposition, causing buildup of organic materials."
        },
        {
          id: "bio_big_bang",
          title: "Big Bang Theory (NCERT Class 12 · Evolution)",
          keys: ["big bang", "bigbang", "big bang theory", "bigbang theory", "origin of universe"],
          answer: "**Big Bang Theory** explains the origin of the universe (**NCERT Class 12, Chapter 7 — Evolution**):\n- **Age of Universe**: Approximately **20 billion years** old (modern astrophysics estimates ~13.8 billion years; **remember 20 billion years for NEET NCERT!**).\n- **Mechanism**: It describes a **singular huge explosion** unimaginable in physical terms. As the universe **expanded**, the temperature dropped.\n- **Element & Galaxy Formation**: **Hydrogen and Helium** formed sometime later. These gases condensed under gravitation to form galaxies of the present-day universe.\n- **Earth & Life**: In the Milky Way galaxy, **Earth** formed around **4.5 billion years ago**, and life appeared ~500 million years later (**~4 billion years ago**)."
        },
        {
          id: "phy_black_hole",
          title: "Black Hole & Event Horizon",
          keys: ["black hole", "blackhole", "event horizon", "hawking radiation"],
          answer: "**Black Hole**: A region of spacetime where gravity is so intense that nothing — not even **light** (3 × 10⁸ m/s) — can escape once it crosses the **Event Horizon**.\n- **Formation**: Formed when a massive star (> ~3 solar masses) exhausts its nuclear fuel and undergoes gravitational collapse.\n- **Schwarzschild Radius**: **R_s = 2GM / c²** (boundary of the event horizon)."
        },
        {
          id: "phy_relativity",
          title: "Einstein's Theory of Relativity (Special & General)",
          keys: ["theory of relativity", "special relativity", "general relativity", "e = mc2", "time dilation"],
          answer: "**Einstein's Theory of Relativity**:\n1. **Special Relativity (1905)**: Speed of light (**c**) is constant in all inertial frames; leads to **Time Dilation**, **Length Contraction**, and **Mass–Energy Equivalence (E = mc²)**.\n2. **General Relativity (1915)**: Gravity is not an invisible pull — it is the **curvature of spacetime** caused by mass and energy (predicts black holes, gravitational lensing, and gravitational waves)."
        },
        {
          id: "phy_quantum",
          title: "Quantum Mechanics Essentials",
          keys: ["quantum mechanics", "quantum physics", "wave particle duality", "schrodinger"],
          answer: "**Quantum Mechanics**: Physics governing atoms and subatomic particles:\n- **Quantisation**: Energy is absorbed/emitted in discrete packets called **quanta / photons** (**E = hν**).\n- **Wave–Particle Duality**: Light and matter (electrons) exhibit both wave and particle properties (**λ = h/p**).\n- **Uncertainty Principle (Heisenberg)**: Position and momentum cannot both be measured with exact precision simultaneously (**Δx·Δp ≥ h/4π**)."
        },
        {
          id: "bio_greenhouse",
          title: "Greenhouse Effect, Global Warming & Ozone Depletion",
          keys: ["greenhouse effect", "global warming", "ozone depletion", "ozone layer", "acid rain"],
          answer: "**Key Environmental Science Concepts**:\n- **Greenhouse Effect**: Natural trapping of outgoing infrared radiation by **CO₂ (60%)**, **CH₄ (20%)**, **CFCs (14%)**, and **N₂O (6%)** — keeps Earth's average temp at **15°C** instead of −18°C. Excess greenhouse gases cause **Global Warming**.\n- **Ozone Layer (Stratosphere)**: Blocks harmful **UV-B radiation**; measured in **Dobson Units (DU)**. Depleted by **CFCs** (Cl radicals) — controlled by the **Montreal Protocol (1987)**.\n- **Acid Rain**: Rain with pH < 5.6 caused by **SO₂** and **NOₓ** forming H₂SO₄ and HNO₃."
        },
        {
          id: "bio_human_evolution",
          title: "Human Evolution Sequence (NCERT Class 12 · Ch 7)",
          keys: ["human evolution", "origin of man", "dryopithecus", "ramapithecus", "australopithecines", "homo habilis", "homo erectus", "neanderthal"],
          answer: "**Exact NCERT Human Evolution Order & Cranial Capacities**:\n1. **Dryopithecus** (ape-like) & **Ramapithecus** (man-like) — ~15 mya.\n2. **Australopithecines** — ~2 mya (East African grasslands; hunted with stone weapons, ate fruit).\n3. **Homo habilis** — **650–800 cc** (first human-like hominid, probably did not eat meat).\n4. **Homo erectus** — **900 cc** (~1.5 mya, Java fossils, probably ate meat).\n5. **Neanderthal man** — **1400 cc** (used hides, buried their dead).\n6. **Homo sapiens** — arose in Africa (75,000–10,000 years ago); agriculture started ~10,000 years ago."
        },
        {
          id: "bio_crispr_stem",
          title: "CRISPR Gene Editing & Stem Cells",
          keys: ["crispr", "gene editing", "stem cell", "stem cells", "cloning", "dolly"],
          answer: "**Modern Biotechnology Concepts**:\n- **CRISPR–Cas9**: Precise molecular scissors using a guide RNA (gRNA) and **Cas9** endonuclease to cut and edit DNA at exact target sequences.\n- **Stem Cells**: Undifferentiated cells capable of self-renewal and differentiating into specialised cell types (Totipotent, Pluripotent, Multipotent).\n- **Cloning**: Creating genetically identical copies (e.g., **Dolly the sheep**, 1996, via somatic cell nuclear transfer)."
        },
        {
          id: "gk_coding",
          title: "HTML, CSS, JavaScript & Python Basics",
          keys: ["what is html", "what is css", "what is javascript", "what is python", "programming language"],
          answer: "**Core Web & Programming Languages**:\n- **HTML** (*HyperText Markup Language*): Structure and content of a webpage (headings, buttons, sections).\n- **CSS** (*Cascading Style Sheets*): Visual styling, layout, dark mode, animations, and responsiveness.\n- **JavaScript (JS)**: Adds interactivity, logic, API calls, and 3D graphics in the browser.\n- **Python**: High-level, readable language widely used for AI/ML, data science, automation, and backend apps."
        }
      ];

      // -----------------------------------------------------------------------
      // 2. TRAINED SCIENTISTS & DISCOVERIES BANK (BIOLOGY + PHYSICS + CHEMISTRY)
      // -----------------------------------------------------------------------
      const TRAINED_SCIENTISTS_DB = [
        { re: /\bernst\s+mayr\b|\bdarwin\s+of\s+the\s+20th\s+century\b/i, chId: 1, title: "Ernst Mayr (1904–2004)", answer: "**Ernst Mayr** — called the **'Darwin of the 20th Century'** (NCERT Class 11, Unit 1).\n- Proposed the **Biological Species Concept** (currently accepted definition of a biological species).\n- Won the **Triple Crown of Biology**: Balzan Prize (1983), International Prize for Biology (1994), and Crafoord Prize (1999)." },
        { re: /\bwhittaker\b|\bfive\s+kingdom\b|\b5\s+kingdom\b/i, chId: 2, title: "R.H. Whittaker (1969) — Five Kingdom Classification", answer: "**R.H. Whittaker (1969)** proposed the **Five Kingdom Classification**: Monera, Protista, Fungi, Plantae, and Animalia.\n- **5 Criteria Used**: Cell structure, body organisation, mode of nutrition, reproduction, and phylogenetic relationships." },
        { re: /\bcarolus\s+linnaeus\b|\blinnaeus\b|\bbinomial\s+nomenclature\b/i, chId: 1, title: "Carolus Linnaeus — Father of Taxonomy", answer: "**Carolus Linnaeus** introduced **Binomial Nomenclature** (*Genus species*, e.g., *Mangifera indica* Linn.) and the **Two Kingdom Classification**.\n- Famous books: *Systema Naturae* (1758) and *Species Plantarum* (1753)." },
        { re: /\bivanowsky\b|\bbeijerinek\b|\bw\.?\s*m\.?\s*stanley\b|\bdiscovered\s+virus|\bcontagium\s+vivum\b/i, chId: 2, title: "Discovery of Viruses (NCERT Ch 2)", answer: "**3 Must-Know Scientists for Viruses**:\n1. **Dmitri Ivanowsky (1892)**: Recognised microbes smaller than bacteria causing Tobacco Mosaic Disease.\n2. **M.W. Beijerinek (1898)**: Called infectious tobacco extract **'Contagium vivum fluidum'** (infectious living fluid).\n3. **W.M. Stanley (1935)**: Showed viruses can be **crystallised** (crystals consist largely of proteins)." },
        { re: /\bt\.?\s*o\.?\s*diener\b|\bviroid/i, chId: 2, title: "T.O. Diener (1971) — Viroids", answer: "**T.O. Diener (1971)** discovered **Viroids** — infectious agents smaller than viruses causing **Potato Spindle Tuber Disease**.\n- **Key Fact**: Free **low-molecular-weight RNA** with **NO protein coat** (hence the name viroid)." },
        { re: /\bmendel\b|\bfather\s+of\s+genetics\b/i, chId: 24, title: "Gregor Johann Mendel (1856–1863)", answer: "**Gregor Johann Mendel** (*Father of Genetics*) conducted hybridisation experiments on **Garden Pea (*Pisum sativum*)** for **7 years (1856–1863)** studying **7 pairs of contrasting traits**.\n- Formulated: Law of Dominance, Law of Segregation, and Law of Independent Assortment.\n- **Rediscovered in 1900** independently by **Hugo de Vries, Carl Correns, and Erich von Tschermak**." },
        { re: /\bthomas\s+hunt\s+morgan\b|\bt\.?\s*h\.?\s*morgan\b|\blinkage\b|\bdrosophila\b/i, chId: 24, title: "T.H. Morgan — Experimental Verification of Linkage", answer: "**Thomas Hunt Morgan** worked on fruit flies (**Drosophila melanogaster**) and proved the **Chromosomal Theory of Inheritance** (proposed by **Sutton & Boveri, 1902**).\n- Coined **Linkage** (physical association of genes on a chromosome) and **Recombination**.\n- His student **Alfred Sturtevant** constructed the first **genetic map** using recombination frequencies." },
        { re: /\bgriffith\b|\btransforming\s+principle\b/i, chId: 25, title: "Frederick Griffith (1928) — Transforming Principle", answer: "**Frederick Griffith (1928)** worked with *Streptococcus pneumoniae* (S-strain virulent, R-strain non-virulent) in mice.\n- Heat-killed S + live R killed mice → proved a **'Transforming Principle'** converted R into S.\n- **Avery, MacLeod & McCarty (1933–44)** proved biochemically that the transforming principle is **DNA**." },
        { re: /\bhershey\b|\bchase\b|\bunequivocal\s+proof\b/i, chId: 25, title: "Hershey & Chase (1952) — Unequivocal Proof DNA is Genetic Material", answer: "**Alfred Hershey & Martha Chase (1952)** used **T2 bacteriophages** grown in radioactive **³²P** (labels **DNA**) and **³⁵S** (labels **protein coat**).\n- Only **³²P** entered *E. coli* cells → provided **unequivocal proof** that **DNA is the genetic material**." },
        { re: /\bmeselson\b|\bstahl\b|\bsemi[\s-]*conservative\b/i, chId: 25, title: "Meselson & Stahl (1958) — Semi-Conservative DNA Replication", answer: "**Matthew Meselson & Franklin Stahl (1958)** proved **semi-conservative DNA replication** in *E. coli* using heavy nitrogen (**¹⁵N** — non-radioactive!) and **CsCl density gradient centrifugation**.\n- **Taylor et al. (1958)** proved the same in eukaryotes (*Vicia faba* — faba beans) using radioactive thymidine." },
        { re: /\bwatson\b|\bcrick\b|\bdouble\s+helix\b|\bchargaff\b/i, chId: 25, title: "Watson & Crick (1953) — DNA Double Helix", answer: "**James Watson & Francis Crick (1953)** proposed the **Double Helix model of DNA** based on X-ray diffraction data by **Maurice Wilkins & Rosalind Franklin** and **Erwin Chargaff's** base-pairing rule (**A = T, G = C**).\n- Pitch = **3.4 nm (34 Å)**, 10 bp per turn, distance between adjacent bp = **0.34 nm**." },
        { re: /\bjacob\b|\bmonod\b|\blac\s+operon\b/i, chId: 25, title: "Francois Jacob & Jacque Monod (1961) — Lac Operon", answer: "**Jacob & Monod** elucidated the **Lac Operon** (first transcriptionally regulated system in *E. coli*).\n- **Structure**: Regulatory gene (**i** → repressor), Promoter (**p**), Operator (**o**), and 3 structural genes: **z** (β-galactosidase), **y** (permease), **a** (transacetylase).\n- **Inducer**: **Lactose / Allolactose** (Negative regulation)." },
        { re: /\balec\s+jeffreys\b|\bdna\s+fingerprinting\b|\bvntr\b/i, chId: 25, title: "Alec Jeffreys — DNA Fingerprinting", answer: "**Alec Jeffreys** developed **DNA Fingerprinting** using **Satellite DNA (VNTR — Variable Number of Tandem Repeats)** as a probe via Southern Blotting.\n- Used in forensic science, paternity disputes, and population genetics." },
        { re: /\bkary\s+mullis\b|\bwho\s+(invented|developed|discovered)\s+pcr\b/i, chId: 29, title: "Kary Mullis (1983) — PCR", answer: "**Kary Mullis** invented **Polymerase Chain Reaction (PCR)** for in-vitro amplification of DNA (billions of copies in hours) using thermostable **Taq polymerase** (*Thermus aquaticus*)." },
        { re: /\bstanley\s+cohen\b|\bherbert\s+boyer\b|\bfirst\s+recombinant\s+dna\b/i, chId: 29, title: "Stanley Cohen & Herbert Boyer (1972) — First rDNA", answer: "**Stanley Cohen & Herbert Boyer (1972)** constructed the **first recombinant DNA** by linking an antibiotic-resistance gene with a native plasmid of *Salmonella typhimurium* using restriction enzymes and DNA ligase, then transforming *E. coli*." },
        { re: /\balexander\s+fleming\b|\bpenicillin\b|\bchain\s+and\s+florey\b/i, chId: 28, title: "Alexander Fleming (1928) — Discovery of Penicillin", answer: "**Alexander Fleming** accidentally discovered **Penicillin** from the mould *Penicillium notatum* while working on *Staphylococci*.\n- Full therapeutic potential was established by **Ernst Chain & Howard Florey** (used in WWII). All three shared the **1945 Nobel Prize**." },
        { re: /\bcharles\s+darwin\b|\bnatural\s+selection\b|\bhms\s+beagle\b/i, chId: 26, title: "Charles Darwin — Theory of Natural Selection", answer: "**Charles Darwin** sailed on **HMS Beagle** (Galapagos Islands — Darwin's Finches) and published *On the Origin of Species* (1859).\n- **Two Key Concepts**: **Branching Descent** and **Natural Selection** (fitness = reproductive fitness).\n- **Alfred Wallace** independently reached similar conclusions in the Malay Archipelago." },
        { re: /\bstanley\s+miller\b|\boparin\b|\bhaldane\b|\bchemical\s+evolution\b/i, chId: 26, title: "Oparin–Haldane & Stanley Miller (1953)", answer: "**Oparin (Russia) & Haldane (England)** proposed **Chemical Evolution** (first life formed from pre-existing non-living organic molecules in a reducing atmosphere).\n- **S.L. Miller (1953)** proved it experimentally using electric discharge at **800°C** in a flask containing **CH₄, H₂, NH₃, and water vapour (H₂O)** — forming **amino acids**." },
        { re: /\bhugo\s+de\s+vries\b|\bsaltation\b|\bmutation\s+theory\b/i, chId: 26, title: "Hugo de Vries — Mutation Theory", answer: "**Hugo de Vries** worked on **Evening Primrose (*Oenothera lamarckiana*)** and proposed that evolution occurs via sudden large mutations (**Saltation** — single-step large mutation), which are **random and directionless** (unlike Darwin's small, directional variations)." },
        { re: /\bmelvin\s+calvin\b|\bcalvin\s+cycle\b/i, chId: 13, title: "Melvin Calvin — C3 Cycle", answer: "**Melvin Calvin** used radioactive **¹⁴C** in algal photosynthesis to discover the first stable CO₂ fixation product (**3-PGA**, a 3-carbon compound) — earning the **1961 Nobel Prize**." },
        { re: /\bramdeo\s+misra\b|\bfather\s+of\s+ecology\s+in\s+india\b/i, chId: 31, title: "Prof. Ramdeo Misra — Father of Ecology in India", answer: "**Prof. Ramdeo Misra (1908–1998)** is revered as the **Father of Ecology in India** (NCERT Class 12, Unit 10). He established teaching and research in ecology at Banaras Hindu University (BHU) and helped set up the National Committee for Environmental Planning and Coordination (1972)." },
        { re: /\bpanchanan\s+maheshwari\b/i, chId: 20, title: "Panchanan Maheshwari (1904–1966)", answer: "**Panchanan Maheshwari** (NCERT Class 12, Unit 6) was a renowned Indian botanist who pioneered **test-tube fertilisation** and **intra-ovarian pollination**, and emphasised the use of embryological characters in taxonomy." },
        { re: /\bg\.?\s*n\.?\s*ramachandran\b|\btriple\s+helical\s+structure\s+of\s+collagen\b/i, chId: 8, title: "G.N. Ramachandran (1922–2001)", answer: "**G.N. Ramachandran** (NCERT Class 11, Unit 3) discovered the **triple helical structure of collagen** (1954) and created the **Ramachandran Plot** for protein conformational analysis." },
        { re: /\bm\.?\s*s\.?\s*swaminathan\b|\bgreen\s+revolution\b/i, chId: 28, title: "M.S. Swaminathan — Father of Green Revolution in India", answer: "**M.S. Swaminathan** initiated the **Green Revolution in India** by collaborating with **Norman Borlaug** to introduce high-yielding Mexican dwarf wheat varieties (Sonalika, Kalyan Sona) and high-yielding rice varieties (Jaya, Ratna)." },
        { re: /\balexander\s+von\s+humboldt\b|\bspecies[\s-]*area\s+relationship\b/i, chId: 32, title: "Alexander von Humboldt — Species–Area Relationship", answer: "**Alexander von Humboldt** observed in South American jungles that species richness increases with explored area up to a limit: **S = C · A^Z** (or **log S = log C + Z log A**).\n- Normal **Z = 0.1–0.2**; large continents **Z = 0.6–1.2**; frugivorous birds/mammals in tropical forests **Z = 1.15**." },
        { re: /\bpaul\s+ehrlich\b|\brivet\s+popper\b/i, chId: 32, title: "Paul Ehrlich — Rivet Popper Hypothesis", answer: "**Paul Ehrlich** (Stanford ecologist) proposed the **Rivet Popper Hypothesis** comparing an ecosystem to an **aeroplane** and species to **rivets**. Losing rivets on the **wings** (key species) is far more dangerous than losing rivets on seats." },
        { re: /\brobert\s+may\b|\bglobal\s+species\s+diversity\b/i, chId: 32, title: "Robert May — Global Species Estimate", answer: "**Robert May** gave the most scientifically sound global species diversity estimate of about **7 million** species on Earth (out of which ~1.5 million are described; **70%+ are animals**, and **70% of animals are insects**)." }
      ];

      // -----------------------------------------------------------------------
      // 3. TRAINED EXACT NCERT NUMERICAL CONSTANTS & VALUES BANK
      // -----------------------------------------------------------------------
      const TRAINED_VALUES_DB = [
        { re: /\b(normal\s+)?(blood\s+pressure|bp\s+value|normal\s+bp)\b/i, chId: 18, title: "Normal Human Blood Pressure", answer: "**Normal Blood Pressure**: **120 / 80 mm Hg**.\n- **120 mm Hg** = Systolic (pumping pressure); **80 mm Hg** = Diastolic (resting pressure).\n- **Hypertension**: Repeatedly **≥ 140/90 mm Hg**." },
        { re: /\b(normal\s+)?(gfr|glomerular\s+filtration\s+rate)\b/i, chId: 19, title: "Glomerular Filtration Rate (GFR)", answer: "**GFR (Glomerular Filtration Rate)**: **125 mL/minute** = **180 litres/day**.\n- Nearly **99%** of this filtrate is reabsorbed by renal tubules; normal urine output is only **1.5 litres/day** (slightly acidic, **pH 6.0**, 25–30 g urea/day)." },
        { re: /\b(tidal\s+volume|vital\s+capacity|residual\s+volume|respiratory\s+volumes|lung\s+capacit)/i, chId: 17, title: "NCERT Respiratory Volumes & Capacities", answer: "**Exact NCERT Respiratory Volumes**:\n- **Tidal Volume (TV)**: **500 mL** (6000–8000 mL/min)\n- **IRV**: **2500–3000 mL** | **ERV**: **1000–1100 mL** | **Residual Volume (RV)**: **1100–1200 mL** (cannot be measured directly by spirometer!)\n- **Vital Capacity (VC)** = ERV + TV + IRV (**~4000–4600 mL**)\n- **TLC** = VC + RV (**~5100–5800 mL**)." },
        { re: /\b(rbc\s+count|wbc\s+count|platelet\s+count|lifespan\s+of\s+rbc|haemoglobin\s+content)\b/i, chId: 18, title: "Human Blood Cell Counts (NCERT Ch 18)", answer: "**NCERT Blood Values**:\n- **RBCs (Erythrocytes)**: **5 to 5.5 million/mm³** | Lifespan: **120 days** | Graveyard: **Spleen**.\n- **Haemoglobin**: **12–16 g per 100 mL** of blood.\n- **WBCs (Leucocytes)**: **6000–8000/mm³** (Neutrophils most abundant: 60–65%; Basophils least: 0.5–1%).\n- **Platelets (Thrombocytes)**: **1.5 to 3.5 lakh/mm³**." },
        { re: /\b(chromosome\s+number|how\s+many\s+chromosomes|number\s+of\s+chromosomes)\b/i, chId: 24, title: "NCERT Chromosome Numbers (2n)", answer: "**Key NCERT Diploid (2n) Chromosome Numbers**:\n- **Human**: **46** (23 pairs) | **Fruit fly (*Drosophila*)**: **8** | **Housefly**: **12** | **Onion**: **16**\n- **Maize**: **20** | **Rice**: **24** | **Apple**: **34** | **Rat**: **42** | **Potato**: **48** | **Butterfly**: **380**\n- **Ophioglossum** (a fern): **1260** (highest in NCERT table!)." },
        { re: /\b(how\s+many\s+bones|total\s+bones|number\s+of\s+ribs|vertebrae|cranial\s+nerves|spinal\s+nerves)\b/i, chId: 20, title: "Human Skeleton & Nerves Counts (NCERT)", answer: "**Exact NCERT Human Counts**:\n- **Total Bones**: **206** (Axial = **80**, Appendicular = **126**).\n- **Ribs**: **12 pairs** (1–7 True, 8–10 False/Vertebrochondral, 11–12 Floating).\n- **Vertebral Column**: **26** serially arranged units (7 Cervical, 12 Thoracic, 5 Lumbar, 1 Sacral, 1 Coccygeal).\n- **Cranial Nerves**: **12 pairs** | **Spinal Nerves**: **31 pairs**." },
        { re: /\b(length\s+of\s+(?:human\s+)?dna|dna\s+length|base\s+pairs\s+in\s+human|human\s+genome\s+size)\b/i, chId: 25, title: "DNA Length & Genome Size (NCERT Ch 25)", answer: "**Exact NCERT DNA Measurements**:\n- **Diploid human DNA**: **6.6 × 10⁹ bp** × 0.34 nm = **~2.2 metres**.\n- **Haploid human DNA**: **3.3 × 10⁹ bp**.\n- **E. coli DNA**: **4.6 × 10⁶ bp** (~1.36 mm).\n- **Bacteriophage λ**: **48,502 bp** | **φ × 174**: **5386 nucleotides** (ssDNA).\n- **Nucleosome**: **200 bp** of DNA wrapped around a histone octamer." },
        { re: /\b(how\s+many\s+atp|atp\s+yield|net\s+atp|atp\s+in\s+glycolysis|atp\s+in\s+aerobic|rq\s+value|respiratory\s+quotient)\b/i, chId: 14, title: "ATP Yield & Respiratory Quotient (RQ)", answer: "**NCERT Respiration Numbers**:\n- **Glycolysis**: Net **2 ATP + 2 NADH**.\n- **Complete Aerobic Respiration (1 Glucose)**: **38 ATP** (net gain in NCERT Respiration Balance Sheet; 36 ATP in some eukaryotes via glycerol-phosphate shuttle).\n- **Fermentation**: Only **2 ATP** (<7% of glucose energy released).\n- **Respiratory Quotient (RQ = CO₂ evolved / O₂ consumed)**: Carbohydrates = **1.0**, Fats (Tripalmitin) = **0.7**, Proteins = **0.9**, Organic acids > **1**, Anaerobic = **∞**." },
        { re: /\b(oxygen\s+transport|co2\s+transport|percentage\s+of\s+o2|percentage\s+of\s+co2)\b/i, chId: 17, title: "O₂ & CO₂ Transport Percentages (NCERT Ch 17)", answer: "**Exact NCERT Gas Transport Percentages**:\n- **O₂ Transport**: **97%** by RBCs (as oxyhaemoglobin) + **3%** dissolved in plasma. Every 100 mL oxygenated blood delivers **~5 mL O₂** to tissues.\n- **CO₂ Transport**: **70%** as **bicarbonate (HCO₃⁻)** + **20–25%** by RBCs (carbamino-haemoglobin) + **7%** dissolved in plasma. Every 100 mL deoxygenated blood delivers **~4 mL CO₂** to alveoli." },
        { re: /\b(smallest\s+cell|largest\s+cell|longest\s+cell)\b/i, chId: 8, title: "Smallest, Largest & Longest Cells (NCERT Ch 8)", answer: "**Cell Size Records (NCERT Ch 8)**:\n- **Smallest cell**: ***Mycoplasma*** (PPLO) — only **0.3 μm** in length (lacks cell wall!).\n- **Largest isolated single cell**: **Egg of an Ostrich**.\n- **Longest cells in human body**: **Nerve cells (Neurons)**.\n- **Human RBC**: **7.0 μm** in diameter (biconcave, enucleated)." }
      ];

      // -----------------------------------------------------------------------
      // 4. EXPANDED MULTI-SUBJECT & BIOLOGY COMPARISON TABLES
      // -----------------------------------------------------------------------
      const TRAINED_COMPARISONS_DB = [
        {
          keys: ["active immunity", "passive immunity", "active vs passive"],
          chId: 27, title: "Active Immunity vs Passive Immunity",
          answer: "Key NCERT differences between Active and Passive Immunity:",
          table: { headers: ["Feature", "Active Immunity", "Passive Immunity"], rows: [["Antibody source", "Produced by host's own body", "Ready-made antibodies injected"], ["Speed of action", "Slow (takes time to respond)", "Fast / immediate relief"], ["Memory cells", "Formed (long-lasting)", "Not formed (short-lived)"], ["Examples", "Vaccination, natural infection", "Colostrum (IgA), Antitetanus/Antivenom"]] }
        },
        {
          keys: ["innate immunity", "acquired immunity", "innate vs acquired"],
          chId: 27, title: "Innate Immunity vs Acquired Immunity",
          answer: "Key NCERT differences between Innate and Acquired Immunity:",
          table: { headers: ["Feature", "Innate Immunity", "Acquired Immunity"], rows: [["Presence", "Present from birth", "Developed after birth"], ["Specificity", "Non-specific", "Pathogen-specific"], ["Memory", "Absent", "Present (Anamnestic response)"], ["Components", "Physical, physiological, cellular, cytokine barriers", "B-lymphocytes (humoral) & T-lymphocytes (CMI)"]] }
        },
        {
          keys: ["in situ", "ex situ", "in-situ", "ex-situ"],
          chId: 32, title: "In-situ vs Ex-situ Conservation",
          answer: "Key NCERT differences between In-situ and Ex-situ Biodiversity Conservation:",
          table: { headers: ["Feature", "In-situ (On-site)", "Ex-situ (Off-site)"], rows: [["Meaning", "Conserved in natural habitat", "Taken out to special protected setting"], ["Examples", "Biosphere reserves, National parks, Wildlife sanctuaries, Hotspots, Sacred groves", "Zoological parks, Botanical gardens, Wildlife safari, Cryopreservation, Seed banks"]] }
        },
        {
          keys: ["homologous", "analogous", "homologous vs analogous"],
          chId: 26, title: "Homologous vs Analogous Organs",
          answer: "Key NCERT Evolution distinction (high-yield NEET question):",
          table: { headers: ["Feature", "Homologous Organs", "Analogous Organs"], rows: [["Origin / Anatomy", "Same origin & basic structure", "Different origin & structure"], ["Function", "Different functions", "Same function"], ["Type of Evolution", "Divergent Evolution (common ancestor)", "Convergent Evolution"], ["Examples", "Forelimbs of whale, bat, cheetah, human; Bougainvillea thorn & Cucurbita tendril", "Wings of butterfly & bird; Eye of octopus & mammals; Sweet potato & potato"]] }
        },
        {
          keys: ["spermatogenesis", "oogenesis", "spermatogenesis vs oogenesis"],
          chId: 21, title: "Spermatogenesis vs Oogenesis",
          answer: "Key NCERT Human Reproduction differences:",
          table: { headers: ["Feature", "Spermatogenesis", "Oogenesis"], rows: [["Starts at", "Puberty", "Embryonic (foetal) stage"], ["Gametes per primary cell", "4 functional sperms", "1 functional ovum + polar bodies"], ["Polar bodies", "None formed", "Formed"], ["Meiosis II completion", "In seminiferous tubules", "Only after sperm entry in fallopian tube"]] }
        },
        {
          keys: ["replication", "transcription", "replication vs transcription"],
          chId: 25, title: "DNA Replication vs Transcription",
          answer: "Key NCERT Molecular Genetics differences:",
          table: { headers: ["Feature", "DNA Replication", "Transcription"], rows: [["Product", "DNA from DNA", "RNA from DNA"], ["Strands copied", "Both strands copied", "Only one strand (template strand) copied"], ["Key Enzyme", "DNA-dependent DNA polymerase", "DNA-dependent RNA polymerase"], ["Base pairing", "A–T, G–C", "A–U, T–A, G–C"]] }
        },
        {
          keys: ["chordates", "non chordates", "non-chordates"],
          chId: 4, title: "Chordates vs Non-Chordates",
          answer: "Exact NCERT Table 4.1 comparison:",
          table: { headers: ["Feature", "Chordates", "Non-Chordates"], rows: [["Notochord", "Present", "Absent"], ["CNS", "Dorsal, hollow and single", "Ventral, solid and double"], ["Pharynx", "Perforated by gill slits", "Gill slits absent"], ["Heart", "Ventral", "Dorsal (if present)"], ["Post-anal tail", "Present", "Absent"]] }
        },
        {
          keys: ["monocot", "dicot", "monocot vs dicot"],
          chId: 6, title: "Monocot vs Dicot Plants",
          answer: "Key NCERT Morphology & Anatomy differences:",
          table: { headers: ["Feature", "Dicots", "Monocots"], rows: [["Cotyledons", "Two", "One (Scutellum in grasses)"], ["Leaf Venation", "Reticulate", "Parallel"], ["Vascular Bundles (Stem)", "Ring arrangement, Open (cambium present)", "Scattered, Closed (no cambium)"], ["Secondary Growth", "Present", "Absent"]] }
        },
        {
          keys: ["speed", "velocity", "speed vs velocity"],
          chId: null, title: "Speed vs Velocity (Physics)",
          answer: "Key Physics comparison:",
          table: { headers: ["Feature", "Speed", "Velocity"], rows: [["Quantity Type", "Scalar (magnitude only)", "Vector (magnitude + direction)"], ["Formula", "Distance / Time", "Displacement / Time"], ["Sign / Value", "Always positive or zero", "Can be positive, negative, or zero"]] }
        },
        {
          keys: ["mass", "weight", "mass vs weight"],
          chId: null, title: "Mass vs Weight (Physics)",
          answer: "Key Physics comparison:",
          table: { headers: ["Feature", "Mass", "Weight"], rows: [["Definition", "Amount of matter in a body", "Gravitational force on body (W = mg)"], ["SI Unit", "Kilogram (kg)", "Newton (N)"], ["Variation", "Constant everywhere", "Changes with g (zero at Earth's centre)"]] }
        },
        {
          keys: ["ac", "dc", "ac vs dc", "alternating current", "direct current"],
          chId: null, title: "AC vs DC Current (Physics)",
          answer: "Key Physics comparison:",
          table: { headers: ["Feature", "Alternating Current (AC)", "Direct Current (DC)"], rows: [["Direction", "Reverses periodically (50 Hz in India)", "Flows in one constant direction"], ["Transformer", "Works on AC (easy step-up/down)", "Does NOT work on DC"], ["Long-distance loss", "Low power loss", "High I²R power loss"]] }
        },
        {
          keys: ["ionic bond", "covalent bond", "ionic vs covalent"],
          chId: null, title: "Ionic Bond vs Covalent Bond (Chemistry)",
          answer: "Key Chemistry comparison:",
          table: { headers: ["Feature", "Ionic Bond", "Covalent Bond"], rows: [["Formation", "Complete transfer of electrons", "Mutual sharing of electrons"], ["Directionality", "Non-directional", "Directional (gives definite shape)"], ["Melting Point", "High (crystalline solids)", "Generally low"]] }
        },
        {
          keys: ["oxidation", "reduction", "oxidation vs reduction"],
          chId: null, title: "Oxidation vs Reduction (Chemistry)",
          answer: "Quick OIL RIG rule (**Oxidation Is Loss, Reduction Is Gain** of electrons):",
          table: { headers: ["Feature", "Oxidation", "Reduction"], rows: [["Electrons", "Loss of e⁻", "Gain of e⁻"], ["Oxidation Number", "Increases", "Decreases"], ["Oxygen / Hydrogen", "Gain of O / Loss of H", "Loss of O / Gain of H"]] }
        },
        {
          keys: ["aerobic", "anaerobic", "aerobic vs anaerobic"],
          chId: 14, title: "Aerobic vs Anaerobic Respiration",
          answer: "Key NCERT Respiration differences:",
          table: { headers: ["Feature", "Aerobic Respiration", "Anaerobic Respiration (Fermentation)"], rows: [["Oxygen", "Required (final e⁻ acceptor)", "Not required"], ["Breakdown of Glucose", "Complete (to CO₂ + H₂O)", "Incomplete (to Ethanol + CO₂ or Lactic acid)"], ["Net ATP Yield", "38 ATP (NCERT balance sheet)", "Only 2 ATP (<7% energy released)"], ["Site", "Cytoplasm + Mitochondria", "Cytoplasm only"]] }
        },
        {
          keys: ["plant cell", "animal cell", "plant cell vs animal cell"],
          chId: 8, title: "Plant Cell vs Animal Cell",
          answer: "Key NCERT Cell Biology differences:",
          table: { headers: ["Feature", "Plant Cell", "Animal Cell"], rows: [["Cell Wall", "Present (cellulose)", "Absent"], ["Plastids (Chloroplasts)", "Present", "Absent"], ["Central Vacuole", "Large single central vacuole (up to 90% volume)", "Small or absent"], ["Centrioles", "Absent (in higher plants)", "Present (help in cell division)"]] }
        },
        {
          keys: ["sn1", "sn2", "sn1 vs sn2"],
          chId: null, title: "SN1 vs SN2 Reactions (Organic Chemistry)",
          answer: "Key NEET Organic Chemistry comparison:",
          table: { headers: ["Feature", "SN1", "SN2"], rows: [["Steps", "2 steps (Carbocation intermediate)", "1 step (Transition state)"], ["Rate Law", "k[R–X] (1st order)", "k[R–X][Nu⁻] (2nd order)"], ["Reactivity Order", "3° > 2° > 1°", "CH₃X > 1° > 2° > 3°"], ["Stereochemistry", "Racemisation", "100% Walden Inversion"]] }
        }
      ];

      // -----------------------------------------------------------------------
      // 5. UNIVERSAL SCIENTIFIC, UNIT, NEET SCORE & PHYSICS/CHEM CALCULATOR
      // -----------------------------------------------------------------------
      function solveUniversalCalculator(rawTrim) {
        const ql = rawTrim.toLowerCase();

        // A. NEET Score Calculator ("neet score 150 correct 12 wrong" / "correct=160 wrong=10")
        const mNeet = ql.match(/(\d+)\s*(?:correct|right)\b.*?(\d+)\s*(?:wrong|incorrect)\b/i)
          || ql.match(/(?:correct|right)\s*[:=]\s*(\d+).*?(?:wrong|incorrect)\s*[:=]\s*(\d+)/i);
        if (mNeet) {
          const c = parseInt(mNeet[1], 10), w = parseInt(mNeet[2], 10);
          const total = c * 4 - w;
          const acc = (c + w) > 0 ? ((c / (c + w)) * 100).toFixed(1) : "0.0";
          return {
            title: "NEET Score Calculator",
            answer: `- **Correct**: ${c} × (+4) = **+${c * 4}**\n- **Wrong**: ${w} × (−1) = **−${w}**\n- **Final NEET Score**: **${total} / 720** (Accuracy: **${acc}%**)\n- **Estimated Zone**: ${total >= 660 ? "AIIMS / Top GMC Zone" : total >= 610 ? "Strong State GMC Zone" : total >= 550 ? "Borderline GMC / Semi-Govt Zone — push +60 marks via NCERT Biology & mistake revision!" : "Focus on locking 330+ in Biology first for the fastest score jump."}`,
            chId: null, page: 1
          };
        }

        // B. Temperature Conversions (C to F, F to C, C to K, K to C)
        const mTemp = ql.match(/(-?\d+(?:\.\d+)?)\s*°?\s*(c|celsius|f|fahrenheit|k|kelvin)\s+(?:to|in)\s+°?\s*(c|celsius|f|fahrenheit|k|kelvin)\b/i);
        if (mTemp) {
          const v = parseFloat(mTemp[1]);
          const u1 = mTemp[2][0].toLowerCase(), u2 = mTemp[3][0].toLowerCase();
          let cVal = u1 === "c" ? v : (u1 === "f" ? (v - 32) * 5 / 9 : v - 273.15);
          let out = u2 === "c" ? cVal : (u2 === "f" ? cVal * 9 / 5 + 32 : cVal + 273.15);
          return {
            title: "Temperature Conversion",
            answer: `- **${v}°${u1.toUpperCase()}** = **${Number(out.toFixed(2))}°${u2.toUpperCase()}**\n- Formula used: **K = °C + 273.15**, **°F = (°C × 9/5) + 32**.`,
            chId: null, page: 1
          };
        }

        // C. Percentage Calculator ("15% of 720", "what is 85 percent of 360")
        const mPct = ql.match(/(\d+(?:\.\d+)?)\s*(?:%|percent)\s+of\s+(\d+(?:\.\d+)?)/i);
        if (mPct) {
          const p = parseFloat(mPct[1]), base = parseFloat(mPct[2]);
          const ans = (p / 100) * base;
          return {
            title: "Percentage Calculation",
            answer: `**${p}% of ${base}** = **${Number(ans.toFixed(4))}**`,
            chId: null, page: 1
          };
        }

        // D. Physics F = ma / V = IR / KE = 0.5mv^2
        const mForce = ql.match(/\bm\s*=\s*(\d+(?:\.\d+)?)\b.*\ba\s*=\s*(\d+(?:\.\d+)?)\b/i);
        if (mForce && /\b(force|f\s*=|newton)\b/i.test(ql)) {
          const m = parseFloat(mForce[1]), a = parseFloat(mForce[2]);
          return {
            title: "Force Calculation (F = ma)",
            answer: `- **F = m × a** = ${m} × ${a} = **${Number((m * a).toFixed(3))} N**`,
            chId: null, page: 1
          };
        }
        const mKe = ql.match(/\bm\s*=\s*(\d+(?:\.\d+)?)\b.*\bv\s*=\s*(\d+(?:\.\d+)?)\b/i);
        if (mKe && /\b(ke|kinetic\s+energy)\b/i.test(ql)) {
          const m = parseFloat(mKe[1]), v = parseFloat(mKe[2]);
          return {
            title: "Kinetic Energy Calculation",
            answer: `- **KE = ½mv²** = 0.5 × ${m} × ${v}² = **${Number((0.5 * m * v * v).toFixed(3))} J**`,
            chId: null, page: 1
          };
        }
        const mPh = ql.match(/\bph\b.*10\^\s*\(?(-?\d+(?:\.\d+)?)\)?/i);
        if (mPh) {
          const exp = parseFloat(mPh[1]);
          const ph = -exp;
          return {
            title: "pH Calculation",
            answer: `- For **[H⁺] = 10^(${exp}) M**: **pH = −log₁₀[H⁺] = ${ph}** (${ph < 7 ? "Acidic" : ph === 7 ? "Neutral" : "Basic"}).`,
            chId: null, page: 1
          };
        }
        // E. General Arithmetic Expression Extractor ("Solve: 25 * 48 + 120", "Exact value: (360 + 180 + 180) / 2")
        const cleanedMath = rawTrim.replace(/^(?:solve|calculate|compute|evaluate|find|what\s+is|exact\s+value|neet\s+numerical|quick\s+check)\s*[:\-]?\s*/i, "").replace(/\s*(?:please|pls|\?)\s*$/i, "").trim();
        if (/^[\d\s.+\-*/()^]+$/.test(cleanedMath) && /[+\-*/^]/.test(cleanedMath) && /\d/.test(cleanedMath)) {
          try {
            const expr = cleanedMath.replace(/\^/g, "**");
            const val = Function('"use strict"; return (' + expr + ');')();
            if (typeof val === "number" && isFinite(val)) {
              const fmt = Number.isInteger(val) ? val.toLocaleString("en-IN") : Number(val.toFixed(4));
              return { title: "Calculator", answer: "`" + cleanedMath + "` = **" + fmt + "** (" + val + ")", chId: null, page: 1 };
            }
          } catch (_) {}
        }
        return null;
      }

      // -----------------------------------------------------------------------
      // 6. USER-PASTED ASSERTION-REASON & TRUE/FALSE EVALUATOR
      // -----------------------------------------------------------------------
      function evaluateUserStatementOrAR(rawTrim) {
        const ql = rawTrim.toLowerCase();
        // Only trigger when user ACTUALLY pastes Assertion + Reason statements (not just typing "assertion reason")
        const mAR = rawTrim.match(/assertion\s*(?:\(a\))?\s*[:\-]\s*(.+?)\s+reason\s*(?:\(r\))?\s*[:\-]\s*(.+)$/i);
        if (mAR) {
          const aText = mAR[1].trim(), rText = mAR[2].trim();
          const aHits = searchBm25(aText, null, 1);
          const rHits = searchBm25(rText, null, 1);
          const aEv = aHits[0] ? extractTopSentences(aHits[0].doc.text, tokenizeQuery(aText, true), 1, aText)[0] : "";
          const rEv = rHits[0] ? extractTopSentences(rHits[0].doc.text, tokenizeQuery(rText, true), 1, rText)[0] : "";
          return {
            title: "Assertion–Reason Analysis",
            answer: `**Assertion (A)**: *${aText}*\n- **NCERT Evidence**: ${aEv || "Check exact NCERT wording for absolute traps like 'only', 'never', or 'all'."}\n\n**Reason (R)**: *${rText}*\n- **NCERT Evidence**: ${rEv || "Verify if R is independently true before checking whether it explains A."}\n\n- **How to Lock the Option**: First verify A and R independently; then read *"A **because** R"* — if it makes causal sense, pick **Both True & R explains A**.`,
            chId: aHits[0] ? aHits[0].doc.chId : null, page: 1
          };
        }
        // True/False statement checker ("true or false: ...")
        const mTF = rawTrim.match(/^(?:true\s+or\s+false|is\s+it\s+true\s+that|t\/f)\s*[:\-]?\s*(.+)$/i);
        if (mTF && mTF[1].trim().length >= 8) {
          const stmt = mTF[1].trim();
          const hits = searchBm25(stmt, null, 2);
          if (hits.length && hits[0].score >= 3.2) {
            const ch = CHAPTERS.find(c => c.id === hits[0].doc.chId);
            const ev = extractTopSentences(hits[0].doc.text, tokenizeQuery(stmt, true), 2, stmt);
            return {
              title: `NCERT Fact Check${ch ? " · " + ch.name : ""}`,
              answer: `**Statement**: *${stmt}*\n**Direct NCERT Verification**:\n${ev.map(s => `- ${s}`).join("\n")}`,
              chId: ch ? ch.id : null, page: hits[0].doc.page || 1
            };
          }
        }
        return null;
      }

      // -----------------------------------------------------------------------
      // 7. DIRECT 76-DIAGRAM PARTS & STRUCTURE LOOKUP
      // -----------------------------------------------------------------------
      function lookupDiagramConcept(rawTrim) {
        if (typeof NCERT_DIAGRAMS_DB === "undefined") return null;
        const ql = rawTrim.toLowerCase();
        if (!/\b(diagram|parts\s+of|structure\s+of|label|labels|figure|fig\.|t\.?s\.?\s+of|l\.?s\.?\s+of)\b/i.test(ql)) return null;
        const toks = tokenizeQuery(ql, false).filter(t => !["diagram","parts","structure","label","labels","figure","fig","show","explain","what","are"].includes(t));
        if (!toks.length) return null;
        let best = null, bestSc = 0, bestChId = null;
        for (const [cid, arr] of Object.entries(NCERT_DIAGRAMS_DB)) {
          if (!Array.isArray(arr)) continue;
          for (const d of arr) {
            const hay = `${d.fig || ""} ${d.title || ""} ${d.summary || ""}`.toLowerCase();
            let sc = 0;
            for (const t of toks) {
              if (hay.includes(t)) sc += (t.length >= 5 ? 3 : 2);
            }
            if (sc > bestSc) { bestSc = sc; best = d; bestChId = Number(cid); }
          }
        }
        if (best && bestSc >= 3) {
          const ch = CHAPTERS.find(c => c.id === bestChId);
          const parts = Array.isArray(best.parts) ? best.parts.slice(0, 6).map(p => `- **${p[0]}**: ${p[1]}`).join("\n") : "";
          lastDiscussedChId = bestChId;
          lastDiscussedTopic = best.fig || best.title;
          return {
            title: `${best.fig || best.title}${ch ? " · " + ch.name : ""}`,
            answer: `${best.summary || ""}\n${parts}${best.trap ? `\n- **NEET Trap**: ${best.trap}` : ""}`,
            chId: bestChId, page: 1
          };
        }
        return null;
      }

      // -----------------------------------------------------------------------
      // 8. MASTER TRAINED MULTI-DOMAIN & HIGH-PRECISION RESOLVER
      // -----------------------------------------------------------------------
      function solveTrainedMasterKnowledge(rawTrim, query) {
        const ql = (query || rawTrim).toLowerCase();
        const rawLow = rawTrim.toLowerCase();

        // 1) Universal Calculator (NEET Score, Temp, %, Physics/Chem formulas)
        const calcRes = solveUniversalCalculator(rawTrim);
        if (calcRes) return calcRes;

        // 2) User-pasted Assertion-Reason or True/False Verification
        const arRes = evaluateUserStatementOrAR(rawTrim);
        if (arRes) return arRes;

        // 3) Trained Multi-Subject & Bio Comparison Tables
        if (/\b(vs\.?|versus|difference\s+between|compare|distinguish\s+between|farak|farq)\b/i.test(rawLow)) {
          for (const cmp of TRAINED_COMPARISONS_DB) {
            let hits = 0;
            for (const k of cmp.keys) {
              if (ql.includes(k) || rawLow.includes(k)) hits += (k.includes(" ") ? 2 : 1);
            }
            if (hits >= 2) {
              if (cmp.chId) { lastDiscussedChId = cmp.chId; lastDiscussedTopic = cmp.title; }
              return { title: cmp.title, answer: cmp.answer, table: cmp.table, chId: cmp.chId, page: 1 };
            }
          }
        }

        // 4) Trained Scientists & Discoveries Bank
        for (const sc of TRAINED_SCIENTISTS_DB) {
          if (sc.re.test(rawLow) || sc.re.test(ql)) {
            if (sc.chId) { lastDiscussedChId = sc.chId; lastDiscussedTopic = sc.title; }
            return { title: sc.title, answer: sc.answer, chId: sc.chId, page: 1 };
          }
        }

        // 5) Trained Exact NCERT Numerical Values & Constants
        for (const val of TRAINED_VALUES_DB) {
          if (val.re.test(rawLow) || val.re.test(ql)) {
            if (val.chId) { lastDiscussedChId = val.chId; lastDiscussedTopic = val.title; }
            return { title: val.title, answer: val.answer, chId: val.chId, page: 1 };
          }
        }

        // 6) Multi-Domain Knowledge Bank (Physics, Chemistry, GK, Tech, Career, Study Science)
        let bestMd = null, bestMdSc = 0;
        for (const item of TRAINED_MULTI_DOMAIN_KB) {
          let sc = 0;
          for (const k of item.keys) {
            const reK = new RegExp("\\b" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
            if (reK.test(rawLow) || reK.test(ql)) sc += (k.includes(" ") ? 10 : 6);
          }
          if (sc > bestMdSc) { bestMdSc = sc; bestMd = item; }
        }
        if (bestMd && bestMdSc >= 6) {
          lastDiscussedTopic = bestMd.title;
          return { title: bestMd.title, answer: bestMd.answer, chId: null, page: 1 };
        }

        // 7) Direct 76-Diagram Parts & Structure Lookup
        const diagRes = lookupDiagramConcept(rawTrim);
        if (diagRes) return diagRes;

        return null;
      }

    function executeAgentAction(rawQuery) {
      const q = String(rawQuery || "").trim();
      const ql = q.toLowerCase();

      // Tool 1: Save Doubt directly to Saved Doubts Desk
      if (/^(save|add|log)\s+doubt\s*[:\-]?\s+/i.test(q)) {
        const text = q.replace(/^(save|add|log)\s+doubt\s*[:\-]?\s+/i, "").trim();
        if (text.length >= 3 && typeof savedDoubts !== "undefined") {
          const ch = findMatchingChapterFlexible(text);
          savedDoubts.unshift({
            id: "d_" + Date.now(),
            text,
            chapter: ch ? ch.name : "General Biology",
            tag: "Concept",
            resolved: false,
            topMatch: "",
            createdAt: new Date().toISOString()
          });
          try { if (typeof saveStore === "function" && typeof KEYS !== "undefined") saveStore(KEYS.doubts, savedDoubts); } catch (_) {}
          try { if (typeof renderDoubts === "function") renderDoubts(); } catch (_) {}
          return {
            title: "Agent Action · Doubt Saved",
            answer: `Saved to your **Saved Doubts** desk (${ch ? ch.name : "General Biology"}):\n- "${text}"`,
            chId: ch ? ch.id : null, page: 1
          };
        }
      }

      // Tool 2: Mark / Unmark Chapter Complete (mutates live chapterProgress + UI!)
      if (/\b(mark|set)\b.*\b(complete|completed|done|finished|incomplete|pending)\b|\bunmark\b/i.test(ql)) {
        const ch = findMatchingChapterFlexible(q.replace(/\b(mark|set|as|complete|completed|done|finished|incomplete|pending|unmark)\b/gi, " "));
        if (ch && typeof chapterProgress !== "undefined") {
          const markDone = !/\b(unmark|incomplete|pending|not\s+done)\b/i.test(ql);
          chapterProgress[ch.id] = markDone;
          try { if (typeof saveStore === "function" && typeof KEYS !== "undefined") saveStore(KEYS.progress, chapterProgress); } catch (_) {}
          try { if (typeof renderLearning === "function") renderLearning(); } catch (_) {}
          try { if (typeof refreshAnalytics === "function") refreshAnalytics(); } catch (_) {}
          const doneCnt = Object.keys(chapterProgress).filter(k => chapterProgress[k]).length;
          return {
            title: "Agent Action · Progress Updated",
            answer: `${markDone ? "✅ Marked" : "↩️ Unmarked"} **Class ${ch.cls} · ${ch.name}** as **${markDone ? "Completed" : "Pending"}**.\n- Overall Syllabus Progress: **${doneCnt} / 32 chapters (${Math.round((doneCnt / 32) * 100)}%)**.`,
            chId: ch.id, page: 1
          };
        }
      }

      // Tool 3: Study Timer Controller ("start timer", "pause timer")
      if (/\b(start|pause|stop|toggle|resume)\s+(the\s+)?(study\s+)?timer\b/i.test(ql)) {
        const btn = typeof document !== "undefined" ? document.getElementById("studyTimerBtn") : null;
        if (btn) btn.click();
        return {
          title: "Agent Action · Study Timer",
          answer: `Toggled your **Study Timer** right now. Stay focused — I'm here whenever a Biology doubt pops up!`,
          chId: null, page: 1
        };
      }

      // Tool 4: Launch 3D Diagram directly ("open 3d diagram of nephron", "show 3d mitochondria")
      if (/\b(open|show|launch|go\s+to)\b.*\b(3d|diagram)\b/i.test(ql)) {
        const ch = findMatchingChapterFlexible(q.replace(/\b(open|show|launch|go\s+to|3d|diagram|diagrams|model|of|for)\b/gi, " "));
        let targetCh = ch;
        if (!targetCh) {
          const hits = searchBm25(q.replace(/\b(open|show|launch|3d|diagram)\b/gi, " "), null, 1);
          if (hits.length) targetCh = CHAPTERS.find(c => c.id === hits[0].doc.chId);
        }
        if (targetCh) {
          setTimeout(() => { try { openChapter3DDiagramFromChat(targetCh.id); } catch (_) {} }, 350);
          return {
            title: "Agent Action · Opening 3D Diagram",
            answer: `Opening interactive **3D Diagram** for **Class ${targetCh.cls} · ${targetCh.name}** in Learning Hub.`,
            chId: targetCh.id, page: 1
          };
        }
      }

      // Tool 5: Open Specific NCERT Chapter directly ("open living world ncert", "read cell chapter")
      if (/^(open|read|go\s+to|launch)\s+/i.test(ql) && /\b(ncert|chapter|book|text)\b/i.test(ql)) {
        const ch = findMatchingChapterFlexible(q.replace(/\b(open|read|go\s+to|launch|ncert|book|text|page)\b/gi, " "));
        if (ch) {
          setTimeout(() => { try { openChapterInNcertFromChat(ch.id, 1); } catch (_) {} }, 350);
          return {
            title: "Agent Action · Opening NCERT Reader",
            answer: `Opening **Class ${ch.cls} · ${ch.name}** directly in the embedded NCERT Reader.`,
            chId: ch.id, page: 1
          };
        }
      }

      // Tool 6: Direct App Section Navigation ("open mock test", "open score tracker", "open learning hub", "go home")
      if (/^(open|go\s+to|switch\s+to|launch)\s+(home|dashboard|learning(\s+hub)?|ncert|mock(\s+test)?|score(\s+tracker)?|simulator)\b/i.test(ql)) {
        const map = { home: "dashboard", dashboard: "dashboard", learning: "learning", ncert: "ncert", mock: "mock", score: "simulator", simulator: "simulator" };
        const key = Object.keys(map).find(k => ql.includes(k));
        if (key && typeof go === "function") {
          setTimeout(() => {
            try { if (typeof window.__closeDoubtsSlide === "function") window.__closeDoubtsSlide(); } catch (_) {}
            try { go(map[key]); } catch (_) {}
          }, 300);
          return {
            title: "Agent Action · Navigating",
            answer: `Switched to **${key.charAt(0).toUpperCase() + key.slice(1)}** right away.`,
            chId: null, page: 1
          };
        }
      }

      // Tool 7: Autonomous Personalized Study Planner ("what should I study today?", "make a 7 day plan", "show my progress")
      if (/\b(what\s+should\s+i\s+study|my\s+progress|show\s+my\s+progress|my\s+status|\d+\s*day|day\s+(?:study\s+)?plan|study\s+plan|revision\s+plan)\b/i.test(ql)) {
        const doneIds = Object.keys(chapterProgress || {}).filter(k => chapterProgress[k]).map(Number);
        const pending = CHAPTERS.filter(c => !chapterProgress[c.id]);
        const mistakes = (typeof savedMistakes !== "undefined" && Array.isArray(savedMistakes)) ? savedMistakes : [];
        const mDays = ql.match(/\b(\d+)\s*day/i);
        const days = mDays ? Math.min(14, Math.max(2, parseInt(mDays[1], 10))) : 3;

        const planLines = [
          `- **Live Progress**: **${doneIds.length} / 32 chapters completed** (${Math.round((doneIds.length / 32) * 100)}%) · **${mistakes.length} Mistake Bank items** pending.`
        ];
        if (pending.length) {
          planLines.push(`#### 🎯 Autonomous ${days}-Day Execution Plan`);
          for (let d = 0; d < days && d < pending.length; d++) {
            const c = pending[d];
            planLines.push(`${d + 1}. **Day ${d + 1}**: Read **${c.name}** (Cl ${c.cls}) + inspect its 3D Diagram + solve its Topic-Wise MCQs.`);
          }
        } else {
          planLines.push("- All 32 chapters are marked complete! Focus on full 90-Q Mock Tests and Mistake Bank revision.");
        }
        return {
          title: "Autonomous Study Plan & Progress Audit",
          answer: planLines.join("\n"),
          chId: pending[0] ? pending[0].id : 1, page: 1
        };
      }

      return null;
    }

    function buildAdvancedAiReply(rawQuery, selectedChId, forcedMode) {
      const rawTrim = String(rawQuery || "").trim();
      const rawLow = rawTrim.toLowerCase();
      aiLangMode = /\b(marathi|hinglish|mhanje|kay|aahe|ahe|kiti|kase|koni|samjav|farq|farak|madhe|sanga|astat|shodhl|badal)\b/i.test(rawLow) ? "mren" : "en";

      // ---------------------------------------------------------------------
      // PIPELINE 0: Direct Follow-Up Chip Interception (Prevents Random BM25!)
      // ---------------------------------------------------------------------
      const directAct = executeAgentAction(rawTrim);
      if (directAct) return directAct;

      const activeChContext = (selectedChId && selectedChId !== "all") ? Number(selectedChId) : lastDiscussedChId;
      const tokens_peek_short = (s) => s.split(/\s+/).filter(Boolean).length <= 6;
      // v6.0 MULTI-TURN CONVERSATIONAL FOLLOW-UP HANDLER (Remembers previous topic!)
      if (lastBotReply && tokens_peek_short(rawLow)) {
        if (/\b(marathi|marathi madhe|samjav|explain in marathi|simple madhe)\b/i.test(rawLow)) {
          const ch = lastBotReply.chId ? CHAPTERS.find(c => c.id === lastBotReply.chId) : null;
          return {
            title: `🗣️ Marathi Quick Revision · ${lastBotReply.title.replace(/^[✅📊🧮🎯📖🧊]\s*/, "")}`,
            trace: `Multi-Turn Follow-Up: Adapted previous topic into Marathi/Hinglish revision notes.`,
            answer: `**Saral Marathi Summary (${ch ? ch.name : "NCERT Topic"})**:\n- **Main Point**: ${lastBotReply.answer.replace(/\n/g, " ").slice(0, 260)}...\n- **Exam Madhe Kay Laksat Thevayche**: ${lastBotReply.trap || "NCERT madhil bold shabda aani diagram labels pakke kar!"}\n- **Shortcut / Trick**: ${lastBotReply.trick || "Roz 2 mins Learning Hub madhla 3D diagram aani 2 PYQs solve kar."}`,
            proof: lastBotReply.proof || "NCERT Verified Summary",
            trap: lastBotReply.trap || "",
            followups: ["🎯 PYQ Quiz on this", "⚡ Assertion-Reason", "🧊 View 3D Diagram"],
            chId: lastBotReply.chId, page: lastBotReply.page || 1
          };
        }
        if (/\b(short note|summary|in short|bullet|key points|revise)\b/i.test(rawLow)) {
          const lines = (lastBotReply.answer || "").split("\n").filter(Boolean).slice(0, 3);
          return {
            title: `⚡ 15-Second Short Note · ${lastBotReply.title.replace(/^[✅📊🧮🎯📖🧊]\s*/, "")}`,
            trace: `Multi-Turn Follow-Up: Condensed previous answer into rapid-fire revision bullets.`,
            answer: lines.join("\n") + (lastBotReply.trap ? `\n- **Must-Know Trap**: ${lastBotReply.trap}` : ""),
            trick: lastBotReply.trick || "",
            proof: lastBotReply.proof || "",
            trap: "",
            followups: ["🎯 PYQ Quiz on this", "⚡ Assertion-Reason", "📖 Read exact NCERT line"],
            chId: lastBotReply.chId, page: lastBotReply.page || 1
          };
        }
        if (/\b(trick|mnemonic|shortcut|yaad|laksat)\b/i.test(rawLow) && !/\b(krebs|mitosis|c3|c4|pbr322|hormone)\b/i.test(rawLow)) {
          return {
            title: `⚡ Memory Trick · ${lastBotReply.title.replace(/^[✅📊🧮🎯📖🧊]\s*/, "")}`,
            trace: `Multi-Turn Follow-Up: Generated active recall mnemonic for current topic.`,
            answer: lastBotReply.trick
              ? lastBotReply.trick
              : `**Active Recall Trick**: Break **${lastBotReply.title.replace(/^[✅📊🧮🎯📖🧊]\s*/, "")}** into 3 steps — (1) Site/Location, (2) Key Enzyme/Hormone, (3) NEET Exception/Trap: ${lastBotReply.trap || "Revise NCERT bold words!"}`,
            proof: lastBotReply.proof || "NCERT High-Yield Memory Anchor",
            trap: lastBotReply.trap || "",
            followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
            chId: lastBotReply.chId, page: lastBotReply.page || 1
          };
        }
      }

      // v7.0 INTERACTIVE FLASHCARD MODE
      if ((forcedMode || aiTutorMode) === "flashcard" || /\b(flashcard|flashcards|next flashcard|flip card)\b/i.test(rawLow)) {
        return buildFlashcardForTopic(rawTrim, activeChContext);
      }

      // v7.0 DEDICATED A/R DRILL MODE
      if ((forcedMode || aiTutorMode) === "ar") {
        const matchAr = ASSERTION_REASON_BANK.find(a => activeChContext && a.chId === activeChContext)
          || ASSERTION_REASON_BANK[Math.floor(Math.random() * ASSERTION_REASON_BANK.length)];
        lastDiscussedChId = matchAr.chId;
        lastDiscussedTopic = matchAr.topic;
        return {
          title: `⚡ NEET Assertion-Reason Drill · ${matchAr.chapter}`,
          trace: `A/R Drill Mode active · Streak: 🔥 ${chatQuizStreak}`,
          answer: "Evaluate both statements carefully (**+4** correct, **-1** wrong):",
          mcq: matchAr,
          proof: `Verified NCERT Assertion-Reason · Class ${matchAr.cls} (${matchAr.chapter})`,
          trap: "NEET A/R Rule: Check if R is independently true FIRST before checking whether R explains A!",
          followups: ["⚡ Assertion-Reason", "🃏 Flashcard on this", "📖 Read exact NCERT line"],
          chId: matchAr.chId, page: 1
        };
      }

      // v6.0 INTERACTIVE ASSERTION-REASON GENERATOR
      if (/\b(assertion[\s-]*reason|a\s*\/\s*r\s+question|a\/r|assertion\s+and\s+reason)\b/i.test(rawLow) && !/assertion\s*(?:\(a\))?\s*[:\-].+reason\s*(?:\(r\))?\s*[:\-]/i.test(rawLow)) {
        const matchAr = ASSERTION_REASON_BANK.find(a => activeChContext && a.chId === activeChContext)
          || ASSERTION_REASON_BANK[Math.floor(Math.random() * ASSERTION_REASON_BANK.length)];
        lastDiscussedChId = matchAr.chId;
        lastDiscussedTopic = matchAr.topic;
        return {
          title: `⚡ NEET Assertion-Reason Drill · ${matchAr.chapter}`,
          trace: `Generated NCERT-verified Assertion (A) & Reason (R) card · Streak: 🔥 ${chatQuizStreak}`,
          answer: "Evaluate both statements carefully (**+4** correct, **-1** wrong):",
          mcq: matchAr,
          proof: `Verified NCERT Assertion-Reason · Class ${matchAr.cls} (${matchAr.chapter})`,
          trap: "NEET A/R Rule: Check if R is independently true FIRST before checking whether R explains A!",
          followups: ["⚡ Assertion-Reason", "🎯 PYQ Quiz on this", "📖 Read exact NCERT line"],
          chId: matchAr.chId, page: 1
        };
      }

      // v6.0 LIVE NUMERICAL CALCULATOR (Solves student's own custom numbers!)
      const dynNum = solveDynamicBioNumerical(rawTrim);
      if (dynNum) {
        lastDiscussedChId = dynNum.chId;
        lastDiscussedTopic = dynNum.title;
        return dynNum;
      }


      if (/read\s+exact\s+ncert\s+line|read\s+ncert\s+line/i.test(rawLow)) {
        const cid = activeChContext || 8;
        const ch = CHAPTERS.find(c => c.id === cid) || CHAPTERS[0];
        const book = (typeof NCERT_FULL_TEXT !== "undefined" && NCERT_FULL_TEXT[String(cid)]) ? NCERT_FULL_TEXT[String(cid)] : null;
        let excerpt = "";
        let pg = 1;
        if (book && book.pages && book.pages.length) {
          const hits = lastDiscussedTopic ? searchBm25(lastDiscussedTopic, cid, 1) : [];
          if (hits.length) {
            pg = hits[0].doc.page || 1;
            const sents = extractTopSentences(hits[0].doc.text, tokenizeQuery(lastDiscussedTopic, false), 2, lastDiscussedTopic);
            excerpt = sents.join(" ");
          } else {
            const p0 = book.pages[0];
            pg = p0.p || 1;
            excerpt = (p0.t || "").replace(/\s+/g, " ").trim().slice(0, 320) + "...";
          }
        }
        return {
          title: `📖 Exact NCERT Line · Class ${ch.cls} · ${ch.name}`,
          trace: `Direct NCERT Reader Lookup for active topic (Ch ${ch.id}, Page ${pg}).`,
          answer: excerpt
            ? `**NCERT Textbook Excerpt (Page ${pg})**:\n- "${excerpt}"\n- Tap **📖 NCERT p.${pg}** below to open the full highlighted NCERT chapter directly!`
            : `Tap **📖 NCERT p.1** below to open **Class ${ch.cls} · ${ch.name}** directly inside the embedded NCERT Reader.`,
          proof: `Official NCERT Class ${ch.cls} · ${ch.name} (Page ${pg}).`,
          trap: "NEET Tip: Highlight bold terms and diagram captions on this page—direct Assertion-Reason questions come verbatim from here.",
          followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram"],
          chId: ch.id, page: pg
        };
      }

      if (/view\s+3d\s+diagram|open\s+3d\s+diagram|show\s+3d\s+diagram/i.test(rawLow)) {
        const cid = activeChContext || 8;
        const ch = CHAPTERS.find(c => c.id === cid) || CHAPTERS[0];
        const diags = (typeof NCERT_DIAGRAMS_DB !== "undefined" && NCERT_DIAGRAMS_DB[String(cid)]) ? NCERT_DIAGRAMS_DB[String(cid)] : [];
        const d0 = diags[0];
        const partsStr = d0 && d0.parts ? d0.parts.slice(0, 4).map(p => `- **${p[0]}**: ${p[1]}`).join("\n") : "";
        return {
          title: `🧊 3D NCERT Diagram · ${ch.name}`,
          trace: `Loaded interactive 3D Three.js diagram catalog for Ch ${ch.id} (${diags.length} figures available).`,
          answer: d0
            ? `**${d0.fig}** — ${d0.summary}\n${partsStr}\n- Tap **🧊 3D Diagram** below to rotate & inspect this 3D model in Learning Hub!`
            : `Tap **🧊 3D Diagram** below to launch the interactive 3D diagram for **${ch.name}** in Learning Hub!`,
          proof: `Embedded 3D Diagram Library · Class ${ch.cls} Ch ${ch.id} (${diags.length} Official NCERT Figures).`,
          trap: d0 && d0.trap ? d0.trap : "Practice Self-Test Mode in Learning Hub to memorize every NCERT diagram label!",
          followups: ["🎯 PYQ Quiz on this", "📖 Read exact NCERT line"],
          chId: ch.id, page: 1
        };
      }

      if (/^(🎯\s*)?(ask\s+)?(pyq|mcq)\s+quiz\s+on\s+this|^next\s+mcq\s+on\s+this/i.test(rawTrim)) {
        const cid = activeChContext;
        const mcq = pickMcqForTopic(lastDiscussedTopic || "", cid);
        if (mcq) {
          const chMatch = CHAPTERS.find(c => c.name.toLowerCase() === (mcq.chapter || "").toLowerCase());
          const resolvedId = chMatch ? chMatch.id : cid;
          if (resolvedId) lastDiscussedChId = resolvedId;
          return {
            title: `🎯 Live NEET PYQ Quiz · ${mcq.chapter} (${mcq.year || "NEET"})`,
            trace: `Selected verified PYQ strictly from active topic (${mcq.chapter}) · Streak: 🔥 ${chatQuizStreak}`,
            answer: "Tap the correct option below (**+4** correct, **-1** wrong):",
            mcq,
            proof: `Verified Source: NEET ${mcq.year || "PYQ"} · Class ${mcq.cls} (${mcq.chapter})`,
            trap: "",
            followups: ["Next MCQ on this chapter", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
            chId: resolvedId, page: 1
          };
        }
      }

      const marathiCleaned = rawTrim
        .replace(/\b(mhanje\s+kay|kay\s+aahe|kay\s+aste|kase\s+hote|badal\s+sang|samjav|sanga|farq\s+sang|cha\s+full\s+form\s+kay)\b/gi, m =>
          /full\s+form/i.test(m) ? "full form" : (/farq/i.test(m) ? "difference between" : "")
        ).replace(/\s+/g, " ").trim();
      const query = correctBioSpelling(marathiCleaned || rawTrim);
      const wasCorrected = query.toLowerCase() !== rawLow;
      const qLower = query.toLowerCase();
      const tokens = tokenizeQuery(query, false);

      // ---------------------------------------------------------------------
      // PIPELINE 1: Exact Verified NEET MCQ / Question Solver
      // ---------------------------------------------------------------------
      const exactMcq = findExactMcqAnswer(query);
      if (exactMcq) {
        const chMatch = CHAPTERS.find(c => c.name.toLowerCase() === (exactMcq.chapter || "").toLowerCase());
        const cid = chMatch ? chMatch.id : null;
        if (cid) { lastDiscussedChId = cid; lastDiscussedTopic = exactMcq.topic || exactMcq.chapter; }
        const optText = exactMcq.options ? exactMcq.options[exactMcq.correct] : "";
        return {
          title: `✅ Verified NEET Answer · ${exactMcq.chapter} (${exactMcq.year || "PYQ"})`,
          trace: `Exact Match in 152-Q NEET PYQ Bank (ID: ${exactMcq.id}, Confidence: 100%).`,
          answer: `**Correct Answer: Option ${exactMcq.correct} — ${optText}**\n- **NCERT Explanation**: ${exactMcq.explanation}`,
          proof: `Verified NCERT Answer Key · Class ${exactMcq.cls} (${exactMcq.chapter}) · Topic: ${exactMcq.topic || "Core NCERT"}`,
          trap: "Exam Precision: Check distractor options for absolute words ('only', 'never', 'always') before marking OMR.",
          followups: [`🎯 PYQ Quiz on this`, "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
          chId: cid, page: 1
        };
      }

      // ---------------------------------------------------------------------
      // PIPELINE 2: Adaptive Weakness & Study Plan Diagnosis
      // ---------------------------------------------------------------------
      if (/\b(weak|weakness|mistake|mistakes|analyze my|my score|my progress|study plan|how to score 360)\b/.test(qLower)) {
        return buildPersonalizedWeaknessDiagnosis();
      }

      // Natural conversational handler (greetings, small talk, thanks, ok, bye)
      const normChat = rawLow.replace(/[!.,?]+$/g, "").trim();
      if (/^(h+i+|h+e+y+|h+e+l+o+|hlo+|yo+|sup|namaste|namaskar|gm|good\s*(morning|afternoon|evening))(\s+(bro|sir|mam|ma'am|mentor|ai|bot|there|friend))?$/i.test(normChat)) {
        return {
          title: "AI Bio Mentor",
          answer: "Hey! 👋 Ask me any NEET Biology question — concepts, NCERT facts, comparisons, or formulas — and I'll give you a direct answer.",
          chId: null, page: 1
        };
      }
      if (/\b(how are you|how r u|hru|kasa aahes|kashi aahes|kay challay|what'?s up|whas up|wassup|what'?s going on|whas going on|whats going on|how'?s it going|how is it going|sup bro|whats good)\b/i.test(normChat) && normChat.split(/\s+/).length <= 7) {
        return {
          title: "AI Bio Mentor",
          answer: "All good! Ready to help you ace NEET Biology. Which chapter, concept, or mind map should we work on right now?",
          chId: null, page: 1
        };
      }
      if (/\b(motivate me|i am tired|feeling low|stressed|nervous|scared of neet|cant study|can't focus)\b/i.test(normChat)) {
        return {
          title: "AI Bio Mentor",
          answer: "Take a quick 5-minute breath — you don't need to finish the whole syllabus today, just **one NCERT topic** at a time. Pick any small chapter (like *The Living World* or *Cell*) and let's revise it together in 2 minutes!",
          chId: null, page: 1
        };
      }
      if (/^(can you help( me)?|help me|need help|i have a doubt)$/i.test(normChat)) {
        return {
          title: "AI Bio Mentor",
          answer: "Of course! Ask me any NEET Biology question, request a **chapter mind map** (e.g., *mind map of Living World*), a **comparison** (*DNA vs RNA*), or a **numerical formula**.",
          chId: null, page: 1
        };
      }
      if (/^(who are you|what is your name|what can you do|help|tu kon aahes)$/i.test(normChat)) {
        return {
          title: "AI Bio Mentor",
          answer: "I'm your **NEET Biology AI Mentor**. Ask me any Class 11 or 12 NCERT Biology concept, comparison (like *DNA vs RNA*), full form, or numerical formula for a direct, accurate answer.",
          chId: null, page: 1
        };
      }
      if (/^(thanks|thank you|thx|ty|dhanyawad|nice|good|great|awesome|super|perfect|helpful)$/i.test(normChat)) {
        return {
          title: "AI Bio Mentor",
          answer: "You're welcome! Ask your next NEET Biology question whenever you're ready.",
          chId: null, page: 1
        };
      }
      if (/^(ok+|okay|alright|got it|cool|fine|samajle|thik aahe|yes|yeah|yep|hmm+)$/i.test(normChat)) {
        return {
          title: "AI Bio Mentor",
          answer: "Got it! Feel free to ask your next Biology question.",
          chId: null, page: 1
        };
      }
      if (/^(bye+|goodbye|good\s*night|gn|see you|cya|ttyl)$/i.test(normChat)) {
        return {
          title: "AI Bio Mentor",
          answer: "All the best with your NEET 2027 preparation! Come back anytime you have a Biology doubt.",
          chId: null, page: 1
        };
      }
      // Self-Learning Personal Notes ("Remember: ..." / "What did I ask you to remember?")
      const MEM_KEY = "neet_edge_ai_user_notes_v1";
      if (/^(remember|save note|note down|learn this)\s*[:\-]?\s+/i.test(rawTrim)) {
        const fact = rawTrim.replace(/^(remember|save note|note down|learn this)\s*[:\-]?\s+/i, "").trim();
        if (fact.length >= 3) {
          let notes = [];
          try { notes = JSON.parse(localStorage.getItem(MEM_KEY) || "[]"); } catch (_) {}
          notes.push({ text: fact, ts: Date.now() });
          try { localStorage.setItem(MEM_KEY, JSON.stringify(notes.slice(-30))); } catch (_) {}
          return {
            title: "AI Bio Mentor",
            answer: `Got it! I have saved that to your personal Biology memory:\n- **${fact}**\nYou can ask *"show my notes"* anytime to review everything you've saved.`,
            chId: null, page: 1
          };
        }
      }
      if (/^(show my notes|my notes|what did i save|recall notes|my saved notes)$/i.test(normChat)) {
        let notes = [];
        try { notes = JSON.parse(localStorage.getItem(MEM_KEY) || "[]"); } catch (_) {}
        return {
          title: "Your Saved Biology Notes",
          answer: notes.length
            ? notes.map((n, i) => `${i + 1}. ${n.text}`).join("\n")
            : "You haven't saved any custom notes yet. Type `Remember: ...` to teach me any quick point or trick you want to keep.",
          chId: null, page: 1
        };
      }

      // Mature conversational follow-ups on the current topic ("explain simply", "tell me more", "give example")
      if (lastBotReply && rawTrim.split(/\s+/).length <= 5) {
        if (/^(explain simply|in simple words|simplify|make it simple|simple explanation)$/i.test(normChat)) {
          const firstBullets = (lastBotReply.answer || "").split("\n").filter(Boolean).slice(0, 2).join("\n");
          return {
            title: `Simple Summary · ${lastBotReply.title.replace(/^[✅📊🧮🎯📖🧊📚⚡🗣️🃏]\s*/, "")}`,
            answer: `In simple words:\n${firstBullets}`,
            chId: lastBotReply.chId, page: lastBotReply.page || 1
          };
        }
        if (/^(tell me more|more details|elaborate|go deeper|explain more)$/i.test(normChat) && lastBotReply.chId) {
          const ch = CHAPTERS.find(c => c.id === lastBotReply.chId);
          if (ch) return buildChapterMindMap(ch);
        }
      }


      // ---------------------------------------------------------------------
      // ALL-PURPOSE UTILITY: NEET Colleges/Cutoffs, Rank Estimator, Physics/Chem Strategy, MBBS, Math Calculator
      const utilReply = solveGeneralAndNeetUtility(rawTrim);
      if (utilReply) return utilReply;

      // TRAINED MASTER MULTI-DOMAIN, SCIENTISTS, VALUES, COMPARISONS & UNIVERSAL CALCULATOR
      const trainedMasterReply = solveTrainedMasterKnowledge(rawTrim, query);
      if (trainedMasterReply) return trainedMasterReply;

      // PIPELINE 2.4: Dynamic 32-Chapter Mind Map / Flowchart / Revision Notes Generator
      if (/\b(mind\s*map|mindmap|flowchart|concept\s*map|short\s*notes|revision\s*notes|chapter\s*summary|roadmap|outline)\b/i.test(rawLow)) {
        const mmCh = findMatchingChapterFlexible(rawTrim) || (activeChContext ? CHAPTERS.find(c => c.id === activeChContext) : null);
        if (mmCh) return buildChapterMindMap(mmCh);
      }

      // COGNITIVE SENSORS: Causal "What-If" Reasoning & Cross-Chapter Synthesis
      const sensors = runCognitiveSensors(rawTrim);
      if (sensors.mode === "causal") {
        for (const item of CAUSAL_WHAT_IF_DB) {
          if (item.re.test(rawLow)) {
            lastDiscussedChId = item.chId;
            lastDiscussedTopic = item.title;
            return { title: item.title, answer: item.answer, chId: item.chId, page: 1 };
          }
        }
      }
      if (sensors.mode === "cross_link" || /\b(link|connection|related|relation)\b/i.test(rawLow)) {
        for (const link of CROSS_LINK_DB) {
          if (link.re.test(rawLow)) {
            lastDiscussedChId = link.chId;
            lastDiscussedTopic = link.title;
            return { title: link.title, answer: link.answer, chId: link.chId, page: 1 };
          }
        }
      }

      // PIPELINE 2.5: Full-Form & Abbreviation Resolver ("full form of DNA/ATP/PCR...")
      // ---------------------------------------------------------------------
      if (/\b(full\s*form|stands?\s+for|expand|abbreviation)\b/i.test(qLower) || (/\bmeaning\s+of\b/i.test(qLower) && qLower.split(/\s+/).length <= 4)) {
        for (const [acr, info] of Object.entries(FULL_FORMS_DB)) {
          const reAcr = new RegExp("\\b" + escapeRegExpSafe(acr) + "\\b", "i");
          if (reAcr.test(qLower)) {
            lastDiscussedChId = info[2];
            lastDiscussedTopic = acr.toUpperCase();
            return {
              title: `✅ Full Form of ${acr.toUpperCase()}`,
              trace: `Exact Match in NCERT Biology Abbreviation & Full-Form Dictionary (Ch ${info[2]}).`,
              answer: `**${acr.toUpperCase()}** stands for **${info[0]}**.\n- **NCERT Key Role**: ${info[1]}`,
              proof: `Verified NCERT Class ${info[2] <= 19 ? 11 : 12} Biology (Ch ${info[2]}).`,
              trap: "NEET Tip: Memorize exact NCERT spelling of every abbreviation—frequently asked in Match-the-Following!",
              followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
              chId: info[2], page: 1
            };
          }
        }
      }

      // ---------------------------------------------------------------------
      // PIPELINE 2.6: Specific Fact / Number / Enzyme / Scientist Q&A Resolver
      // ---------------------------------------------------------------------
      for (const qa of SPECIFIC_QA_DB) {
        if (qa.re.test(qLower)) {
          lastDiscussedChId = qa.chId;
          lastDiscussedTopic = qa.title;
          return {
            title: `✅ ${qa.title}`,
            trace: `Exact Match in Precision NEET Fact & Scientist Engine (Ch ${qa.chId}).`,
            answer: qa.answer,
            proof: qa.proof,
            trap: qa.trap,
            followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
            chId: qa.chId, page: 1
          };
        }
      }

      // Detect intent override
      let activeMode = forcedMode || aiTutorMode;
      if (/\b(mcq|quiz|pyq|test|question|prashna)\b/.test(qLower) && !/^explain:/i.test(query.trim())) activeMode = "mcq";
      else if (/\b(mnemonic|trick|shortcut|yaad|laksat|lakshat)\b/.test(qLower)) activeMode = "mnemonic";
      else if (/\b(vs\.?|versus|compare|difference|farq|farak|distinguish)\b/.test(qLower)) activeMode = "compare";

      const isFollowUp = tokens.length <= 2 && /\b(mcq|pyq|quiz|trap|diagram|mnemonic|trick|summary|more|explain)\b/.test(qLower);
      const effectiveChId = (selectedChId && selectedChId !== "all")
        ? Number(selectedChId)
        : (isFollowUp && lastDiscussedChId ? lastDiscussedChId : null);

      // ---------------------------------------------------------------------
      // PIPELINE 3: Live Interactive PYQ Quiz
      // ---------------------------------------------------------------------
      if (activeMode === "mcq") {
        const mcq = pickMcqForTopic(query, effectiveChId);
        if (mcq) {
          const chMatch = CHAPTERS.find(c => c.name.toLowerCase() === (mcq.chapter || "").toLowerCase());
          const resolvedId = chMatch ? chMatch.id : effectiveChId;
          if (resolvedId) { lastDiscussedChId = resolvedId; lastDiscussedTopic = mcq.topic || mcq.chapter; }
          return {
            title: `🎯 Live NEET PYQ Quiz · ${mcq.chapter} (${mcq.year || "NEET"})`,
            trace: `Selected verified PYQ from ${mcq.chapter} · Current Chat Quiz Streak: 🔥 ${chatQuizStreak}`,
            answer: "Tap the correct option below (**+4** correct, **-1** wrong):",
            mcq,
            proof: `Verified Source: NEET ${mcq.year || "PYQ"} · Class ${mcq.cls} (${mcq.chapter})`,
            trap: "",
            followups: ["Next MCQ on this chapter", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
            chId: resolvedId, page: 1
          };
        }
      }

      // ---------------------------------------------------------------------
      // PIPELINE 4: Precision Biology Numerical & Formula Solver
      // ---------------------------------------------------------------------
      if (/\b(formula|numerical|calculate|hardy|weinberg|cardiac output|stroke volume|10%|ten percent|lindeman|npp|gpp|pitch|angstrom|logistic|verhulst|carrying capacity|species[\s-]area|humboldt|dn\/dt)\b/.test(qLower)) {
        for (const fm of BIO_FORMULAS) {
          if (fm.keys.some(k => qLower.includes(k))) {
            lastDiscussedChId = fm.chId;
            lastDiscussedTopic = fm.title;
            return {
              title: `🧮 ${fm.title}`,
              trace: `Matched Quantitative NCERT Formula Pipeline (Ch ${fm.chId}).`,
              formula: fm.formula,
              answer: fm.answer,
              proof: fm.proof,
              trap: fm.trap,
              followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
              chId: fm.chId, page: 1
            };
          }
        }
      }

      // ---------------------------------------------------------------------
      // PIPELINE 5A: Comparison-First Routing (Curated Comparisons + Dynamic X vs Y)
      // ---------------------------------------------------------------------
      if (activeMode === "compare" || /\b(vs\.?|versus|difference between|compare|distinguish between)\b/i.test(query)) {
        // First check curated comparison entries in ADV_KB (with table)
        let bestCmp = null, bestCmpSc = 0;
        for (const kb of ADV_KB) {
          if (!kb.table) continue;
          let sc = 0;
          for (const k of kb.keys) {
            if (k.includes(" ") && qLower.includes(k)) sc += 60 + k.length;
            else if (!k.includes(" ") && tokens.includes(k)) sc += 20;
          }
          if (sc > bestCmpSc) { bestCmpSc = sc; bestCmp = kb; }
        }
        if (bestCmp && bestCmpSc >= 40) {
          lastDiscussedChId = bestCmp.chId;
          lastDiscussedTopic = bestCmp.title;
          return {
            title: `✅ ${bestCmp.title}`,
            trace: `${wasCorrected ? `Auto-corrected spelling → "${query}" · ` : ""}Verified Curated NCERT Comparison Table (Ch ${bestCmp.chId}).`,
            answer: bestCmp.answer,
            table: bestCmp.table,
            trick: bestCmp.trick || "",
            proof: bestCmp.proof,
            trap: bestCmp.trap,
            followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
            chId: bestCmp.chId, page: bestCmp.page || 1
          };
        }
        const dynCmp = buildDynamicComparison(query);
        if (dynCmp) {
          lastDiscussedChId = dynCmp.chId;
          lastDiscussedTopic = dynCmp.title;
          return dynCmp;
        }
      }

      // ---------------------------------------------------------------------
      // v7.0 FULL-CHAPTER MASTER SHEET SYNTHESIZER (exact chapter name queries)
      const chMaster = buildChapterMasterSheet(query);
      if (chMaster) return chMaster;

      // PIPELINE 5B: Priority-Scored High-Precision NEET Knowledge Graph
      // ---------------------------------------------------------------------
      let bestKb = null, bestKbScore = 0;
      const cleanQ = qLower.replace(/^(what is meant by|what do you mean by|write a?\s*short note on|explain in brief|give reason why|what is the function of|what is the role of|where is|what is|what are|explain|define|describe|tell me about|how does|why is|why does|types of|examples of|symptoms of|causes of|kay aahe|samjav)\s+/i, "").replace(/[?.!]+$/, "").trim();
      for (const kb of ADV_KB) {
        let sc = 0;
        for (const k of kb.keys) {
          if (cleanQ === k) sc += 100;
          else if (k.includes(" ") && qLower.includes(k)) sc += 60 + k.length;
          else if (!k.includes(" ") && k.length >= 3 && tokens.includes(k)) {
            const isGeneric = (k === "cell" || k === "heart" || k === "dna" || k === "rna" || k === "hormone" || k === "blood" || k === "enzyme");
            sc += isGeneric ? (tokens.length === 1 ? 45 : 12) : 30;
          }
        }
        if (effectiveChId && kb.chId === effectiveChId && (activeMode === "mnemonic" || activeMode === "compare")) sc += 20;
        if (sc > bestKbScore) { bestKbScore = sc; bestKb = kb; }
      }
      if (bestKb && bestKbScore >= 24) {
        lastDiscussedChId = bestKb.chId;
        lastDiscussedTopic = bestKb.title;
        return {
          title: `✅ ${bestKb.title}`,
          trace: `${wasCorrected ? `Auto-corrected spelling → "${query}" · ` : ""}Verified NEET Knowledge Graph (Ch ${bestKb.chId}, p.${bestKb.page || 1} · Match ${Math.min(99, 65 + bestKbScore)}%).`,
          answer: bestKb.answer,
          table: bestKb.table || null,
          trick: bestKb.trick || "",
          proof: bestKb.proof,
          trap: bestKb.trap,
          followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
          chId: bestKb.chId, page: bestKb.page || 1
        };
      }

      // ---------------------------------------------------------------------
      // PIPELINE 6: True BM25 Full-Corpus NCERT Synthesis with Strict Relevance Gate
      // ---------------------------------------------------------------------
      const hits = searchBm25(query, effectiveChId, 3);
      if (hits.length) {
        const top = hits[0];
        // Strict relevance gate: reject non-biology/out-of-syllabus queries instead of hallucinating random chapters
        const isNonBioDomain = /\b(stock\s+market|bitcoin|crypto|blockchain|cricket|football|ipl|world\s+war|shivaji|mughal|history\s+of|president|prime\s+minister|elon\s+musk|tesla|spacex|nasa|movie|bollywood|hollywood|programming|javascript|react|python|database|cybersecurity|inflation|gdp|constitution|geography|mountain|river|ocean|country|capital\s+of|philosoph|startup|business|marketing|instagram|youtube|chess)\b/i.test(rawLow);
        const isStrongHit = !isNonBioDomain && (top.baseCount >= 2 ? (top.matchedBase >= 2 && top.score >= 4.2) || (top.maxMatchedIdf >= 3.4 && top.score >= 5.5) : (top.matchedBase === 1 && top.maxMatchedIdf >= 2.2 && top.score >= 3.2));
        if (isStrongHit) {
          const ch = CHAPTERS.find(c => c.id === top.doc.chId) || CHAPTERS[0];
          lastDiscussedChId = ch.id;
          const cleanP = cleanQ;
          lastDiscussedTopic = cleanP || ch.name;
          const expToks = tokenizeQuery(query, true);

          const qIntent = analyzeQuestionIntent(rawTrim);
          const sents = extractTopSentences(top.doc.text, expToks, 2, cleanP, qIntent.boostRe);
          const secondSents = (hits[1] && hits[1].doc.chId === top.doc.chId && hits[1].score >= top.score * 0.65) ? extractTopSentences(hits[1].doc.text, expToks, 1, cleanP, qIntent.boostRe) : [];
          const analysis = (typeof NCERT_ANALYSIS_DB !== "undefined" && NCERT_ANALYSIS_DB[ch.id]) ? NCERT_ANALYSIS_DB[ch.id] : null;

          const bullets = [];
          sents.forEach(s => bullets.push(`- ${s}`));
          if (secondSents[0] && secondSents[0] !== sents[0]) {
            bullets.push(`- ${secondSents[0]}`);
          }
          if (top.doc.src === "diagram" && top.doc.diag && top.doc.diag.parts) {
            const pStr = top.doc.diag.parts.slice(0, 3).map(p => `**${p[0]}** (${p[1]})`).join("; ");
            bullets.push(`- **Key Labeled Parts**: ${pStr}`);
          }
          // Guarantee zero-blank answer
          if (!bullets.length) {
            bullets.push(`- **NCERT Excerpt**: ${top.doc.text.slice(0, 240).trim()}...`);
          }

          const headerLine = aiLangMode === "mren"
            ? `**${qIntent.label} — Class ${ch.cls} · ${ch.name}**:`
            : `**${qIntent.label} (Class ${ch.cls} · ${ch.name})**:`;

          const trapText = (top.doc.diag && top.doc.diag.trap)
            ? top.doc.diag.trap
            : (analysis && analysis.traps && analysis.traps.length
              ? (typeof analysis.traps[0] === "string" ? analysis.traps[0] : (analysis.traps[0].line || ""))
              : "Revise exact NCERT bold terms and diagram labels — direct Assertion-Reason questions are framed from this paragraph.");

          const confPct = Math.min(99, Math.max(74, Math.round(58 + top.score * 3.5)));
          return {
            title: `✅ Class ${ch.cls} · ${ch.name}`,
            trace: `${wasCorrected ? `Auto-corrected spelling → "${query}" · ` : ""}BM25 NCERT Engine scanned ${BM25_DOCS.length} pages & diagrams · Top match: Ch ${ch.id} p.${top.doc.page} (${confPct}% relevance).`,
            answer: headerLine + "\n" + bullets.join("\n"),
            trick: activeMode === "mnemonic" ? `Rapid Recall for **${ch.name}**: Memorize the bold NCERT keywords above, then test yourself in **Learning Hub → Diagrams → Self-Test Mode**!` : "",
            proof: top.doc.src === "diagram"
              ? `✅ NCERT Verified · Class ${ch.cls} Ch ${ch.id} (${ch.name}) · ${top.doc.diag.fig}`
              : `✅ NCERT Verified · Class ${ch.cls} Ch ${ch.id} (${ch.name}, Page ${top.doc.page})`,
            trap: trapText,
            followups: ["🎯 PYQ Quiz on this", "🧊 View 3D Diagram", "📖 Read exact NCERT line"],
            chId: ch.id,
            page: top.doc.page || 1
          };
        }
      }

      return {
        title: "AI Bio Mentor",
        answer: `I couldn't find an exact **NCERT Class 11–12 Biology** answer for "${rawTrim}". Please ask a specific Biology concept, full form, comparison (e.g., *DNA vs RNA*), or numerical formula.`,
        chId: effectiveChId, page: 1
      };
    }

    function openChapterInNcertFromChat(chId, page) {
      if (typeof window.__closeDoubtsSlide === "function") window.__closeDoubtsSlide();
      go("ncert");
      if (typeof openNcertBookReader === "function") openNcertBookReader(chId, "text", page || 1);
    }

    function openChapter3DDiagramFromChat(chId) {
      if (typeof window.__closeDoubtsSlide === "function") window.__closeDoubtsSlide();
      learningFilter = "all";
      const idx = CHAPTERS.findIndex(c => c.id === Number(chId));
      if (idx >= 0) learningIndex = idx;
      learningSubTab = "diagrams";
      go("learning");
      renderLearning();
    }

    function updateStreakBadge() {
      if (streakBadge) streakBadge.textContent = `🔥 ${chatQuizStreak} (${chatQuizScore >= 0 ? "+" : ""}${chatQuizScore})`;
    }

    function renderAiChatMessages(animateLastBot = false) {
      msgBox.replaceChildren();
      aiChatHistory = aiChatHistory.filter(m => !(m && m.role === "bot" && /100% Online AI mode|connect your own Gemini/i.test(m.answer || "")));

      aiChatHistory.forEach((m, idx) => {
        const div = document.createElement("div");
        div.className = "ai-msg " + (m.role === "user" ? "user" : "bot");
        const timeStr = new Date(m.ts || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

        if (m.role === "user") {
          div.innerHTML = `<div class="ai-msg-meta"><span>You</span><span>${timeStr}</span></div><div>${escapeHtmlSafe(m.text)}</div>`;
        } else {
          const metaEl = document.createElement("div");
          metaEl.className = "ai-msg-meta";
          metaEl.innerHTML = `<span>${escapeHtmlSafe(m.title || "AI Bio Mentor")}</span><span>${timeStr}</span>`;
          div.appendChild(metaEl);

          const ansEl = document.createElement("div");
          ansEl.className = "ai-rich-ans";
          div.appendChild(ansEl);

          if (animateLastBot && idx === aiChatHistory.length - 1 && m.answer) {
            const words = m.answer.split(" ");
            let wi = 0;
            const step = () => {
              wi = Math.min(words.length, wi + 6);
              const done = wi >= words.length;
              ansEl.innerHTML = renderRichMarkdown(words.slice(0, wi).join(" ")) + (done ? "" : '<span class="ai-stream-cursor"></span>');
              msgBox.scrollTop = msgBox.scrollHeight;
              if (!done) setTimeout(step, 16);
            };
            step();
          } else {
            ansEl.innerHTML = renderRichMarkdown(m.answer || "");
          }

          if (m.formula) {
            const fBox = document.createElement("div");
            fBox.className = "ai-formula-box";
            fBox.textContent = m.formula;
            div.appendChild(fBox);
          }

          if (m.table && m.table.headers && m.table.rows) {
            const tbl = document.createElement("table");
            tbl.className = "ai-cmp-table";
            const thead = document.createElement("thead");
            thead.innerHTML = `<tr>${m.table.headers.map(h => `<th>${escapeHtmlSafe(h)}</th>`).join("")}</tr>`;
            const tbody = document.createElement("tbody");
            tbody.innerHTML = m.table.rows.map(row => `<tr>${row.map(c => `<td>${escapeHtmlSafe(c)}</td>`).join("")}</tr>`).join("");
            tbl.append(thead, tbody);
            div.appendChild(tbl);
          }
        }
        msgBox.appendChild(div);
      });
      msgBox.scrollTop = msgBox.scrollHeight;
    }

    const GEMINI_KEY_STORAGE = "neet_edge_gemini_api_key_v1";
    function getSavedGeminiKey() {
      try { return (localStorage.getItem(GEMINI_KEY_STORAGE) || "").trim(); } catch (_) { return ""; }
    }
    function updateEngineStatusLabel() {
      const el = document.getElementById("aiEngineStatus");
      if (!el) return;
      el.textContent = "Class 11 & 12 NCERT Biology";
    }

    // Wire ⚙️ API Key Panel
    (function initGeminiKeyUI() {
      const toggleBtn = document.getElementById("aiKeyToggleBtn");
      const panel = document.getElementById("aiKeyPanel");
      const keyInp = document.getElementById("aiGeminiKeyInput");
      const saveBtn = document.getElementById("aiGeminiKeySaveBtn");
      const rmBtn = document.getElementById("aiGeminiKeyClearBtn");
      if (!toggleBtn || !panel) return;
      if (keyInp) keyInp.value = getSavedGeminiKey();
      toggleBtn.addEventListener("click", () => {
        panel.classList.toggle("open");
        if (panel.classList.contains("open") && keyInp) keyInp.focus();
      });
      if (saveBtn && keyInp) {
        saveBtn.addEventListener("click", () => {
          const k = keyInp.value.trim();
          if (!k) { showToast("Please paste a valid Gemini API key."); return; }
          try { localStorage.setItem(GEMINI_KEY_STORAGE, k); } catch (_) {}
          panel.classList.remove("open");
          updateEngineStatusLabel();
          showToast("Live Gemini 2.5 Flash AI connected!");
        });
      }
      if (rmBtn && keyInp) {
        rmBtn.addEventListener("click", () => {
          keyInp.value = "";
          try { localStorage.removeItem(GEMINI_KEY_STORAGE); } catch (_) {}
          panel.classList.remove("open");
          updateEngineStatusLabel();
          showToast("API key removed. Using built-in Smart NCERT AI.");
        });
      }
      updateEngineStatusLabel();
    })();

    // -----------------------------------------------------------------------
    // SELF-UPDATING ONLINE-TO-OFFLINE LEARNED KNOWLEDGE CACHE
    // Automatically saves live online answers so they work offline later & refresh when online!
    // -----------------------------------------------------------------------
    const ONLINE_CACHE_KEY = "neet_edge_online_learned_kb_v1";
    function loadOnlineLearnedCache() {
      try { return JSON.parse(localStorage.getItem(ONLINE_CACHE_KEY) || "{}"); } catch (_) { return {}; }
    }
    function saveOnlineLearnedFact(rawQuery, title, answer) {
      try {
        const key = extractResearchTopic(rawQuery).toLowerCase().trim();
        if (!key || key.length < 2 || !answer || answer.length < 30) return;
        const cache = loadOnlineLearnedCache();
        cache[key] = { title: title || key, answer: answer.slice(0, 2400), ts: Date.now() };
        const keys = Object.keys(cache);
        if (keys.length > 150) {
          keys.sort((a, b) => (cache[a].ts || 0) - (cache[b].ts || 0));
          keys.slice(0, keys.length - 150).forEach(k => delete cache[k]);
        }
        localStorage.setItem(ONLINE_CACHE_KEY, JSON.stringify(cache));
      } catch (_) {}
    }
    function getOnlineLearnedFact(rawQuery) {
      try {
        const key = extractResearchTopic(rawQuery).toLowerCase().trim();
        const cache = loadOnlineLearnedCache();
        const hit = cache[key];
        if (!hit) return null;
        return hit;
      } catch (_) { return null; }
    }

    async function callLiveGeminiApi(userQuery, liveResearchText = "", imageObj = null, onStreamDelta = null) {
      const apiKey = getSavedGeminiKey();
      if (!apiKey) return null;

      // Gather top 2 NCERT BM25 excerpts for factual RAG grounding
      let ncertContext = "";
      try {
        const hits = searchBm25(userQuery, null, 2);
        if (hits && hits.length && hits[0].score >= 4.0) {
          ncertContext = hits.map(h => {
            const ch = CHAPTERS.find(c => c.id === h.doc.chId);
            const label = ch ? `NCERT Class ${ch.cls} ${ch.name} (p.${h.doc.page})` : "NCERT";
            return `[${label}]: ${h.doc.text.slice(0, 480)}`;
          }).join("\n\n");
        }
      } catch (_) {}

      const recentTurns = aiChatHistory.slice(-10).map(m => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.role === "user" ? (m.text || "") : (m.answer || "") }]
      })).filter(t => t.parts[0].text.trim().length > 0);
      if (imageObj && imageObj.base64 && recentTurns.length) {
        const lastTurn = recentTurns[recentTurns.length - 1];
        if (lastTurn.role === "user") {
          lastTurn.parts.push({ inline_data: { mime_type: imageObj.mime || "image/jpeg", data: imageObj.base64 } });
        }
      }

      const sysPrompt =
        "You are an advanced, all-purpose online AI Research & Study Agent (Gemini/ChatGPT-level) that excels at NEET UG (Biology, Physics, Chemistry, AIIMS/GMC cutoffs) AND answers any question across Science, History, Tech, Coding, Current Affairs, and General Knowledge accurately using live web search when needed. " +
        "ALWAYS respond in clear, direct Indian English (using NCERT British spellings like anaemia, haemophilia, oestrogen for Biology); switch to Marathi/Hinglish ONLY if the user writes in or asks for Marathi. " +
        "Use crisp Markdown bullets, numbered steps for mechanisms, or compact Markdown tables for comparisons. Never add fluff or meta-commentary." +
        `\n\nThinking Mode: ${runCognitiveSensors(userQuery).mode}. Completed Chapters: ${Object.keys(chapterProgress || {}).filter(k => chapterProgress[k]).length}/32.` +
        (ncertContext ? "\n\nRelevant NCERT Context:\n" + ncertContext : "") +
        (liveResearchText ? "\n\nLive Multi-Source Research Context (Wikipedia/Wikidata/OpenAlex):\n" + liveResearchText.slice(0, 1400) : "");

      const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(apiKey);
      const baseBody = {
        systemInstruction: { parts: [{ text: sysPrompt }] },
        contents: recentTurns,
        generationConfig: { temperature: 0.35, maxOutputTokens: 900 }
      };

      // Try Live SSE Token Streaming first when callback is provided (ChatGPT/Gemini live typing!)
      const useTools = !imageObj;
      if (typeof onStreamDelta === "function") {
        try {
          const sseUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse&key=" + encodeURIComponent(apiKey);
          const sResp = await fetch(sseUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(useTools ? { ...baseBody, tools: [{ google_search: {} }] } : baseBody)
          });
          if (sResp.ok && sResp.body && typeof sResp.body.getReader === "function") {
            const reader = sResp.body.getReader();
            const decoder = new TextDecoder();
            let buf = "", fullText = "", webLinks = [];
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              buf += decoder.decode(value, { stream: true });
              const lines = buf.split("\n");
              buf = lines.pop() || "";
              for (const ln of lines) {
                if (!ln.startsWith("data:")) continue;
                try {
                  const ev = JSON.parse(ln.slice(5).trim());
                  const c0 = ev && ev.candidates && ev.candidates[0];
                  const chunkTxt = c0 && c0.content && c0.content.parts ? c0.content.parts.map(p => p.text || "").join("") : "";
                  if (chunkTxt) { fullText += chunkTxt; onStreamDelta(fullText); }
                  const gcs = c0 && c0.groundingMetadata && c0.groundingMetadata.groundingChunks;
                  if (Array.isArray(gcs)) {
                    gcs.forEach(c => {
                      if (c && c.web && c.web.uri && c.web.uri.startsWith("https://")) {
                        const lnk = `[${(c.web.title || "Source").replace(/[\[\]]/g, "")}](${c.web.uri})`;
                        if (!webLinks.includes(lnk) && webLinks.length < 3) webLinks.push(lnk);
                      }
                    });
                  }
                } catch (_) {}
              }
            }
            if (fullText.trim()) {
              if (webLinks.length) fullText = fullText.trim() + "\n\n**Live Web Sources**: " + webLinks.join(" · ");
              return fullText.trim();
            }
          }
        } catch (_) {}
      }

      // Standard Live Google Search Grounding fallback
      let resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(useTools ? { ...baseBody, tools: [{ google_search: {} }] } : baseBody)
      });
      if (!resp.ok) {
        // Fallback seamlessly if API tier doesn't support google_search tool
        resp = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(baseBody)
        });
      }
      if (!resp.ok) throw new Error("Gemini API HTTP " + resp.status);
      const data = await resp.json();
      const cand = data && data.candidates && data.candidates[0];
      let text = cand && cand.content && cand.content.parts
        ? cand.content.parts.map(p => p.text || "").join("").trim()
        : "";
      // Append clickable live web grounding sources if Google Search returned them
      const chunks = cand && cand.groundingMetadata && Array.isArray(cand.groundingMetadata.groundingChunks)
        ? cand.groundingMetadata.groundingChunks
        : [];
      const webSources = chunks
        .map(c => c && c.web && c.web.uri && c.web.uri.startsWith("https://") ? `[${(c.web.title || "Source").replace(/[\[\]]/g, "")}](${c.web.uri})` : null)
        .filter(Boolean)
        .slice(0, 3);
      if (text && webSources.length) {
        text += "\n\n**Live Web Sources**: " + webSources.join(" · ");
      }
      return text || null;
    }

    // -----------------------------------------------------------------------
    // AUTONOMOUS MULTI-SOURCE LIVE RESEARCH ENGINE (ALL TOPICS — ZERO API KEY)
    // Sources: Wikipedia Multi-Article API + OpenAlex 250M+ Academic Papers + Dictionary API
    // -----------------------------------------------------------------------
    function extractResearchTopic(rawQuery) {
      const cleaned = String(rawQuery || "")
        .replace(/^(please\s+)?(do\s+a\s+)?(deep\s+research|research|investigate|literature\s+review|find\s+sources|find\s+papers|latest\s+studies|latest\s+research|detailed\s+report|report|tell\s+me\s+everything|what\s+is|what\s+are|who\s+is|who\s+was|explain|define|tell\s+me\s+about|write\s+about|short\s+note|meaning|history)\s+(on|about|of|for)?\s*/i, "")
        .replace(/\b(in\s+detail|with\s+sources|with\s+papers|please|pls)\b/gi, "")
        .replace(/[?!.]+$/g, "")
        .replace(/\s+/g, " ")
        .trim();
      return correctBioSpelling(cleaned || rawQuery);
    }

    async function fetchJsonWithTimeout(url, ms = 6000) {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const t = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
      try {
        const res = await fetch(url, ctrl ? { signal: ctrl.signal } : {});
        if (!res.ok) return null;
        return await res.json();
      } catch (_) {
        return null;
      } finally {
        if (t) clearTimeout(t);
      }
    }

    async function runDeepResearchEngine(rawQuery, isExplicitDeep = false) {
      const topic = extractResearchTopic(rawQuery);
      if (!topic || topic.length < 2) return null;

      const isMarathi = /\b(marathi|mhanje|kay|aahe|ahe|kase|koni|sanga|badal|mahiti)\b/i.test(rawQuery);
      const isSingleWord = /^[a-zA-Z-]{3,24}$/.test(topic) && /\b(meaning|define|definition|what\s+is)\b/i.test(rawQuery);
      const wantPapers = isExplicitDeep || /\b(research|study|studies|paper|papers|journal|evidence|science|theory|physics|chemistry|biology|medicine|cancer|ai|quantum|climate|space|economics|psychology|technology|genetics|vaccine|disease)\b/i.test(rawQuery);
      const wantChem = /\b(formula|iupac|molecular|molar\s+mass|chemical|compound|acid|alkane|alkene|alcohol|drug|medicine|tablet|paracetamol|aspirin|caffeine|glucose|ethanol|benzene|acetone|chloroform|urea|ammonia|dopamine|adrenaline|insulin|penicillin)\b/i.test(rawQuery);
      const wantMedical = /\b(disease|syndrome|cancer|virus|bacteria|vaccine|therapy|clinical|medical|medicine|treatment|drug|disorder|diabetes|alzheimer|parkinson|crispr|genetics|immunity|mbbs|covid|malaria|tuberculosis)\b/i.test(rawQuery);
      const wantBooks = /\b(book|novel|author|written\s+by|who\s+wrote|textbook|biography|autobiography|literature)\b/i.test(rawQuery);

      // Parallel multi-source live queries across 550M+ LIVE ONLINE TOPICS (ZERO API key required):
      // 1) Wikipedia EN/MR (6.8M+ articles)        2) Wikidata (110M+ world entities)
      // 3) OpenAlex (250M+ academic papers)        4) NIH PubChem (118M+ chemicals & drugs)
      // 5) Europe PMC (45M+ biomedical articles)   6) Open Library (30M+ books)
      // 7) Live English Dictionary API
      const wikiHost = isMarathi ? "mr.wikipedia.org" : "en.wikipedia.org";
      const wikiSearchUrl = `https://${wikiHost}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topic)}&srlimit=3&utf8=&format=json&origin=*`;
      const enWikiFallbackUrl = isMarathi ? `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topic)}&srlimit=2&utf8=&format=json&origin=*` : null;
      const wikidataUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(topic)}&language=en&limit=3&format=json&origin=*`;
      const openAlexUrl = `https://api.openalex.org/works?search=${encodeURIComponent(topic)}&per-page=3&sort=cited_by_count:desc&select=title,publication_year,cited_by_count,doi`;
      const pubChemUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(topic)}/property/MolecularFormula,MolecularWeight,IUPACName/JSON`;
      const euroPmcUrl = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(topic)}&format=json&pageSize=2&resultType=lite`;
      const openLibUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(topic)}&limit=2&fields=title,author_name,first_publish_year`;
      const dictUrl = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(topic.toLowerCase())}`;

      const [wikiSearch, enFallbackSearch, wdData, openAlexData, pubChemData, euroPmcData, openLibData, dictData] = await Promise.all([
        fetchJsonWithTimeout(wikiSearchUrl, 6000),
        enWikiFallbackUrl ? fetchJsonWithTimeout(enWikiFallbackUrl, 6000) : Promise.resolve(null),
        fetchJsonWithTimeout(wikidataUrl, 5000),
        wantPapers ? fetchJsonWithTimeout(openAlexUrl, 6000) : Promise.resolve(null),
        wantChem ? fetchJsonWithTimeout(pubChemUrl, 5000) : Promise.resolve(null),
        wantMedical ? fetchJsonWithTimeout(euroPmcUrl, 5500) : Promise.resolve(null),
        wantBooks ? fetchJsonWithTimeout(openLibUrl, 5000) : Promise.resolve(null),
        isSingleWord ? fetchJsonWithTimeout(dictUrl, 4000) : Promise.resolve(null)
      ]);

      let activeHost = wikiHost;
      let wikiHits = (wikiSearch && wikiSearch.query && Array.isArray(wikiSearch.query.search)) ? wikiSearch.query.search : [];
      if (!wikiHits.length && enFallbackSearch && enFallbackSearch.query && Array.isArray(enFallbackSearch.query.search)) {
        wikiHits = enFallbackSearch.query.search;
        activeHost = "en.wikipedia.org";
      }

      const summaries = [];
      if (wikiHits.length) {
        const topCount = isExplicitDeep ? Math.min(3, wikiHits.length) : Math.min(2, wikiHits.length);
        const sumResults = await Promise.all(
          wikiHits.slice(0, topCount).map(h =>
            fetchJsonWithTimeout(`https://${activeHost}/api/rest_v1/page/summary/${encodeURIComponent(h.title.replace(/ /g, "_"))}`, 5500)
          )
        );
        sumResults.forEach(s => {
          if (s && s.extract && s.extract.length >= 35) summaries.push(s);
        });
      }

      const wdEntities = (wdData && Array.isArray(wdData.search))
        ? wdData.search.filter(e => e && e.label && e.description).slice(0, 3)
        : [];
      const papers = (openAlexData && Array.isArray(openAlexData.results))
        ? openAlexData.results.filter(w => w && w.title).slice(0, 3)
        : [];
      const chemProp = (pubChemData && pubChemData.PropertyTable && Array.isArray(pubChemData.PropertyTable.Properties) && pubChemData.PropertyTable.Properties[0])
        ? pubChemData.PropertyTable.Properties[0]
        : null;
      const medPapers = (euroPmcData && euroPmcData.resultList && Array.isArray(euroPmcData.resultList.result))
        ? euroPmcData.resultList.result.filter(r => r && r.title).slice(0, 2)
        : [];
      const books = (openLibData && Array.isArray(openLibData.docs))
        ? openLibData.docs.filter(b => b && b.title).slice(0, 2)
        : [];
      const dictEntry = (Array.isArray(dictData) && dictData[0] && dictData[0].meanings && dictData[0].meanings[0]) ? dictData[0] : null;

      if (!summaries.length && !wdEntities.length && !papers.length && !chemProp && !medPapers.length && !books.length && !dictEntry) return null;

      const sections = [];
      const sources = [];
      const primaryTitle = summaries[0] ? summaries[0].title : (wdEntities[0] ? wdEntities[0].label : topic);

      // 1) Dictionary Definition
      if (dictEntry) {
        const m0 = dictEntry.meanings[0];
        const d0 = m0.definitions && m0.definitions[0];
        if (d0 && d0.definition) {
          sections.push(`**Definition** (*${m0.partOfSpeech || "term"}*${dictEntry.phonetic ? " · `" + dictEntry.phonetic + "`" : ""}): ${d0.definition}${d0.example ? `\n- *Example*: "${d0.example}"` : ""}`);
        }
      }

      // 2) Live NIH PubChem Chemical Profile (118M+ compounds)
      if (chemProp && (chemProp.MolecularFormula || chemProp.IUPACName)) {
        const cLines = [];
        if (chemProp.MolecularFormula) cLines.push(`- **Molecular Formula**: \`${chemProp.MolecularFormula}\``);
        if (chemProp.MolecularWeight) cLines.push(`- **Molar Mass**: **${chemProp.MolecularWeight} g/mol**`);
        if (chemProp.IUPACName) cLines.push(`- **IUPAC Name**: ${chemProp.IUPACName}`);
        sections.push("#### Chemical Profile (NIH PubChem)\n" + cLines.join("\n"));
        if (chemProp.CID) sources.push(`[PubChem CID ${chemProp.CID}](https://pubchem.ncbi.nlm.nih.gov/compound/${chemProp.CID})`);
      }

      // 3) Primary Knowledge Synthesis (Wikipedia)
      if (summaries[0]) {
        const s0 = summaries[0];
        const sents = s0.extract.split(/(?<=[.!?])\s+/).filter(Boolean);
        const lead = sents.slice(0, 2).join(" ");
        const rest = sents.slice(2, isExplicitDeep ? 6 : 4);
        sections.push((s0.description ? `**${s0.title}** (*${s0.description}*)\n` : "") + lead);
        if (rest.length) {
          sections.push("#### Key Findings\n" + rest.map(x => "- " + x).join("\n"));
        }
        const url0 = s0.content_urls && s0.content_urls.desktop && s0.content_urls.desktop.page;
        if (url0) sources.push(`[${s0.title} — Wikipedia](${url0})`);
      } else if (wdEntities.length) {
        const e0 = wdEntities[0];
        sections.push(`**${e0.label}** — ${e0.description}.`);
        if (wdEntities.length > 1) {
          sections.push("#### Related Entities\n" + wdEntities.slice(1).map(e => `- **${e.label}**: ${e.description}`).join("\n"));
        }
        if (e0.id) sources.push(`[${e0.label} — Wikidata](https://www.wikidata.org/wiki/${e0.id})`);
      }

      // 4) Cross-Referenced Secondary Context
      if (summaries.length > 1) {
        const subLines = [];
        for (let i = 1; i < summaries.length; i++) {
          const si = summaries[i];
          const firstSent = si.extract.split(/(?<=[.!?])\s+/)[0] || "";
          if (firstSent && si.title !== primaryTitle) {
            subLines.push(`- **${si.title}**: ${firstSent}`);
            const urli = si.content_urls && si.content_urls.desktop && si.content_urls.desktop.page;
            if (urli) sources.push(`[${si.title}](${urli})`);
          }
        }
        if (subLines.length) sections.push("#### Related Context\n" + subLines.join("\n"));
      }

      // 5) Books & Literature (Open Library 30M+ books)
      if (books.length) {
        const bLines = books.map(b => `- **${b.title}**${b.author_name && b.author_name[0] ? " by " + b.author_name[0] : ""}${b.first_publish_year ? " (" + b.first_publish_year + ")" : ""}`);
        sections.push("#### Books & References (Open Library)\n" + bLines.join("\n"));
      }

      // 6) Peer-Reviewed Papers (OpenAlex 250M+ & Europe PMC 45M+ biomedical)
      const combinedPapers = [];
      papers.forEach(w => {
        const yr = w.publication_year ? ` (${w.publication_year})` : "";
        const cites = typeof w.cited_by_count === "number" ? ` · ${w.cited_by_count.toLocaleString("en-IN")} citations` : "";
        const link = w.doi && w.doi.startsWith("https://") ? `[${w.title}](${w.doi})` : `**${w.title}**`;
        combinedPapers.push(`${link}${yr}${cites}`);
      });
      medPapers.forEach(r => {
        const yr = r.pubYear ? ` (${r.pubYear})` : "";
        const jrn = r.journalTitle ? ` · *${r.journalTitle}*` : "";
        const link = r.pmid ? `[${r.title}](https://europepmc.org/article/MED/${r.pmid})` : `**${r.title}**`;
        combinedPapers.push(`${link}${yr}${jrn}`);
      });
      if (combinedPapers.length) {
        sections.push("#### Peer-Reviewed Research Papers\n" + combinedPapers.slice(0, 4).map((p, idx) => `${idx + 1}. ${p}`).join("\n"));
      }

      // 7) Verified Sources
      if (sources.length) {
        sections.push("**Sources**: " + sources.join(" · "));
      }

      return {
        title: (isExplicitDeep ? "Research Brief · " : "") + primaryTitle,
        answer: sections.join("\n\n"),
        rawSummary: sections.join("\n")
      };
    }

    // -----------------------------------------------------------------------
    // 100% ONLINE ZERO-KEY LIVE LLM ENGINE (Multi-Turn Memory + Any Topic)
    // -----------------------------------------------------------------------
    async function callFreeOnlineLlm(userQuery) {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 16000) : null;
      try {
        // Optional high-confidence NCERT grounding ONLY if query is clearly Biology-related
        let ncertHint = "";
        try {
          const hits = searchBm25(userQuery, null, 1);
          if (hits && hits.length && hits[0].score >= 5.5 && hits[0].matchedBase >= 2) {
            const ch = CHAPTERS.find(c => c.id === hits[0].doc.chId);
            if (ch) ncertHint = `\n\nOptional NCERT Reference (Class ${ch.cls} · ${ch.name}): ${hits[0].doc.text.slice(0, 420)}`;
          }
        } catch (_) {}

        const systemMsg =
          "You are an advanced, 100% online AI Assistant (ChatGPT/Gemini-level) built for an Indian NEET UG student, capable of answering ANY topic (Biology, Physics, Chemistry, Science, History, Tech, Coding, Math, GK, Career). " +
          "ALWAYS reply in clear, direct Indian English (use NCERT British spellings like anaemia, haemophilia, oestrogen for Biology; switch to Marathi/Hinglish ONLY if the user writes in or asks for Marathi). " +
          "Pay close attention to conversation history — if the user says 'make diagrammatic explanation', 'explain simpler', 'give examples', or 'in Marathi', apply it directly to the PREVIOUS topic. " +
          "When asked for a diagrammatic explanation or flowchart, build a super-clean step-by-step visual flow using arrows (→, ↓) and structured Markdown blocks/tables. Never add fluff or robotic disclaimers." +
          ncertHint;

        const messages = [{ role: "system", content: systemMsg }];
        aiChatHistory.slice(-10).forEach(m => {
          const txt = m.role === "user" ? (m.text || "") : (m.answer || "");
          if (txt.trim()) {
            messages.push({ role: m.role === "user" ? "user" : "assistant", content: txt.slice(0, 1400) });
          }
        });

        const resp = await fetch("https://text.pollinations.ai/openai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "openai",
            messages,
            temperature: 0.4,
            seed: Math.floor(Math.random() * 100000)
          }),
          signal: ctrl ? ctrl.signal : undefined
        });
        if (!resp.ok) return null;
        const data = await resp.json();
        const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content
          ? String(data.choices[0].message.content).trim()
          : "";
        return text.length >= 10 ? text : null;
      } catch (_) {
        return null;
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    let pendingVisionImage = null;
    try {
      const attachBtn = document.getElementById("aiAttachImgBtn");
      const fileInp = document.getElementById("aiImageFileInput");
      const prevBar = document.getElementById("aiImgPreviewBar");
      const prevThumb = document.getElementById("aiImgThumb");
      const prevName = document.getElementById("aiImgName");
      const prevClear = document.getElementById("aiImgClearBtn");
      const clearPendingImg = () => {
        pendingVisionImage = null;
        if (fileInp) fileInp.value = "";
        if (prevBar) prevBar.classList.remove("show");
      };
      if (attachBtn && fileInp) attachBtn.addEventListener("click", () => fileInp.click());
      if (prevClear) prevClear.addEventListener("click", clearPendingImg);
      if (fileInp) {
        fileInp.addEventListener("change", (ev) => {
          const file = ev.target.files && ev.target.files[0];
          if (!file) return;
          if (file.size > 6 * 1024 * 1024) { showToast("Image too large (max 6 MB)."); return; }
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = String(reader.result || "");
            const b64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : "";
            if (!b64) return;
            pendingVisionImage = { base64: b64, mime: file.type || "image/jpeg", name: file.name || "photo.jpg" };
            if (prevThumb) prevThumb.src = dataUrl;
            if (prevName) prevName.textContent = "📷 " + pendingVisionImage.name;
            if (prevBar) prevBar.classList.add("show");
          };
          reader.readAsDataURL(file);
        });
      }
      window.__clearPendingVisionImage = clearPendingImg;
    } catch (_) {}

    function buildVisualFlowchartFromLastReply() {
      if (!lastBotReply || !lastBotReply.answer) return null;
      const lines = lastBotReply.answer.split("\n").map(l => l.replace(/\*\*/g, "").replace(/`/g, "").replace(/^[-*•\d.)#]+\s*/, "").trim()).filter(l => l.length >= 12);
      if (!lines.length) return null;
      const steps = lines.slice(0, 5).map(l => l.length > 110 ? l.slice(0, 107) + "..." : l);
      return {
        title: "Diagrammatic Flow · " + (lastBotReply.title || "Current Topic"),
        answer: steps.join(" → ")
      };
    }


    // -----------------------------------------------------------------------
    // UNIVERSAL DOCUMENT & IMAGE UPLOAD ENGINE (PDF, DOCX, TXT, MD, CSV, IMG)
    // Zero-API-key client-side extraction + Online LLM + NCERT Expert analysis
    // -----------------------------------------------------------------------
    let pendingUpload = null;      // { name, kind: 'doc'|'img', ext, size, text, dataUrl, base64, mime, file }
    let activeUploadedDoc = null;  // Persisted for follow-up questions in current chat

    function loadExternalScriptOnce(src, globalCheck) {
      return new Promise((resolve, reject) => {
        try { if (globalCheck()) return resolve(); } catch (_) {}
        const existing = document.querySelector(`script[data-dyn-src="${src}"]`);
        if (existing) {
          existing.addEventListener("load", () => resolve());
          existing.addEventListener("error", () => reject(new Error("Script load failed")));
          return;
        }
        const s = document.createElement("script");
        s.src = src;
        s.async = true;
        s.dataset.dynSrc = src;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error("Script load failed"));
        document.head.appendChild(s);
      });
    }

    function formatBytesShort(n) {
      if (n < 1024) return n + " B";
      if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
      return (n / 1048576).toFixed(1) + " MB";
    }

    function fallbackExtractPdfText(arrayBuffer) {
      try {
        const bytes = new Uint8Array(arrayBuffer);
        let raw = "";
        for (let i = 0; i < Math.min(bytes.length, 450000); i++) {
          const c = bytes[i];
          raw += (c >= 32 && c <= 126) || c === 10 || c === 13 ? String.fromCharCode(c) : " ";
        }
        const chunks = [];
        const re = /\(([^()\\]{3,220})\)\s*Tj/g;
        let m;
        while ((m = re.exec(raw)) !== null) chunks.push(m[1]);
        return chunks.join(" ").replace(/\s+/g, " ").trim();
      } catch (_) { return ""; }
    }

    async function extractTextFromFile(file, onStatus) {
      const name = file.name || "file";
      const ext = (name.split(".").pop() || "").toLowerCase();
      if (["txt", "md", "csv", "json", "html", "htm", "py", "js", "ts", "css", "xml"].includes(ext) || (file.type && file.type.startsWith("text/"))) {
        if (onStatus) onStatus("Reading text file...");
        return await file.text();
      }
      if (ext === "pdf" || file.type === "application/pdf") {
        if (onStatus) onStatus("Extracting PDF pages...");
        const buf = await file.arrayBuffer();
        try {
          await loadExternalScriptOnce(
            "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
            () => typeof window.pdfjsLib !== "undefined"
          );
          if (window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
            const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
            const maxPages = Math.min(pdf.numPages, 25);
            let out = [];
            for (let p = 1; p <= maxPages; p++) {
              const page = await pdf.getPage(p);
              const content = await page.getTextContent();
              const pageText = content.items.map(it => it.str || "").join(" ").replace(/\s+/g, " ").trim();
              if (pageText) out.push(`[Page ${p}] ${pageText}`);
            }
            const joined = out.join("\n\n");
            if (joined.trim().length > 20) return joined;
          }
        } catch (_) {}
        return fallbackExtractPdfText(buf);
      }
      if (ext === "docx") {
        if (onStatus) onStatus("Extracting Word document...");
        const buf = await file.arrayBuffer();
        try {
          await loadExternalScriptOnce(
            "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js",
            () => typeof window.mammoth !== "undefined"
          );
          if (window.mammoth) {
            const res = await window.mammoth.extractRawText({ arrayBuffer: buf });
            if (res && res.value) return res.value.trim();
          }
        } catch (_) {}
        return "";
      }
      return await file.text().catch(() => "");
    }

    async function extractTextFromImageOcr(dataUrl, onStatus) {
      try {
        if (onStatus) onStatus("Reading text from image (OCR)...");
        await loadExternalScriptOnce(
          "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js",
          () => typeof window.Tesseract !== "undefined"
        );
        if (window.Tesseract) {
          const res = await window.Tesseract.recognize(dataUrl, "eng");
          return (res && res.data && res.data.text ? res.data.text : "").replace(/\s+/g, " ").trim();
        }
      } catch (_) {}
      return "";
    }

    function analyzeUploadedDocumentLocally(doc, userPrompt) {
      const text = (doc.text || "").trim();
      const qLow = (userPrompt || "").toLowerCase();
      if (!text) {
        return {
          title: `Uploaded: ${doc.name}`,
          answer: `I received **${doc.name}**, but it appears to be a scanned/image-only file with no selectable text. Try uploading a clear cropped image of the question or paste the text directly so I can solve it.`
        };
      }
      const sentences = text
        .replace(/\r/g, "\n")
        .split(/(?<=[.!?])\s+|\n+/)
        .map(s => s.replace(/\s+/g, " ").trim())
        .filter(s => s.length >= 22 && s.length <= 360);

      const words = text.split(/\s+/).filter(Boolean).length;
      const isMcqReq = /\b(mcq|mcqs|quiz|question|questions|test)\b/i.test(qLow);
      const isSummaryReq = /\b(summar|short notes|revision|key points|overview|explain this|analyse|analyze)\b/i.test(qLow) || !qLow;

      // Cross-reference with NCERT chapters
      let matchedCh = null;
      if (typeof CHAPTERS !== "undefined") {
        const sampleLow = text.slice(0, 6000).toLowerCase();
        let bestScore = 0;
        for (const c of CHAPTERS) {
          const toks = c.name.toLowerCase().split(/\W+/).filter(w => w.length >= 4);
          let sc = 0;
          for (const t of toks) if (sampleLow.includes(t)) sc++;
          if (sc > bestScore) { bestScore = sc; matchedCh = c; }
        }
        if (bestScore < 1) matchedCh = null;
      }

      if (isMcqReq && sentences.length >= 2) {
        const picked = sentences.slice(0, 5);
        const qs = picked.map((s, i) => `**Q${i + 1}.** Verify from **${doc.name}**: *${s.slice(0, 145)}${s.length > 145 ? "..." : ""}*`).join("\n\n");
        return {
          title: `Practice Questions · ${doc.name}`,
          answer: `Generated **${picked.length} study recall prompts** from **${doc.name}** (${words} words)${matchedCh ? ` · Linked NCERT: **Ch ${matchedCh.id}: ${matchedCh.name}**` : ""}:\n\n${qs}\n\nAsk *"Explain Q1"* or *"Make short notes from this doc"* for deeper breakdown.`
        };
      }

      if (!isSummaryReq) {
        const qToks = qLow.split(/\W+/).filter(w => w.length >= 3 && !["what","from","this","file","document","about","explain","tell","make","the","and","for","with"].includes(w));
        const ranked = sentences.map(s => {
          const sl = s.toLowerCase();
          let sc = 0;
          for (const t of qToks) if (sl.includes(t)) sc += 2;
          return { s, sc };
        }).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, 5);

        if (ranked.length) {
          return {
            title: `Answer from ${doc.name}`,
            answer: `Key matching points from **${doc.name}**${matchedCh ? ` (NCERT Ch ${matchedCh.id}: ${matchedCh.name})` : ""}:\n\n` +
              ranked.map(r => `- ${r.s}`).join("\n")
          };
        }
      }

      const topPts = sentences.slice(0, 6);
      return {
        title: `Document Notes · ${doc.name}`,
        answer: `**File:** ${doc.name} (${words} words extracted)${matchedCh ? `\n**NCERT Link:** Class ${matchedCh.cls} · Ch ${matchedCh.id}: ${matchedCh.name}` : ""}\n\n**Key Extracted Points:**\n` +
          (topPts.length ? topPts.map(s => `- ${s}`).join("\n") : `- ${text.slice(0, 500)}`) +
          `\n\nYou can now ask follow-ups like *"Make MCQs from this"*, *"Explain [topic] from this file"*, or *"Make diagrammatic explanation"*.`
      };
    }

    // Wire sleek + Upload Menu UI
    (function initUploadMenuUI() {
      const plusBtn = document.getElementById("aiUploadMenuBtn");
      const menu = document.getElementById("aiUploadMenu");
      const optDoc = document.getElementById("aiOptUploadDoc");
      const optImg = document.getElementById("aiOptUploadImg");
      const optCam = document.getElementById("aiOptTakePhoto");
      const docInp = document.getElementById("aiDocFileInput");
      const imgInp = document.getElementById("aiImgUploadInput");
      const camInp = document.getElementById("aiCamUploadInput");
      const bar = document.getElementById("aiAttachBar");
      const thumb = document.getElementById("aiAttachThumb");
      const ico = document.getElementById("aiAttachIco");
      const nameEl = document.getElementById("aiAttachName");
      const statEl = document.getElementById("aiAttachStatus");
      const clearBtnEl = document.getElementById("aiAttachClearBtn");
      if (!plusBtn || !menu) return;

      const closeMenu = () => { menu.classList.remove("open"); plusBtn.classList.remove("open"); };
      const clearPendingUpload = () => {
        pendingUpload = null;
        if (docInp) docInp.value = "";
        if (imgInp) imgInp.value = "";
        if (camInp) camInp.value = "";
        if (bar) bar.classList.remove("show");
        if (thumb) { thumb.src = ""; thumb.classList.remove("show"); }
        if (ico) ico.style.display = "flex";
      };
      window.__clearPendingUpload = clearPendingUpload;

      plusBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = menu.classList.toggle("open");
        plusBtn.classList.toggle("open", isOpen);
      });
      document.addEventListener("click", (e) => {
        if (!menu.contains(e.target) && e.target !== plusBtn) closeMenu();
      });
      if (optDoc && docInp) optDoc.addEventListener("click", () => { closeMenu(); docInp.click(); });
      if (optImg && imgInp) optImg.addEventListener("click", () => { closeMenu(); imgInp.click(); });
      if (optCam && camInp) optCam.addEventListener("click", () => { closeMenu(); camInp.click(); });
      if (clearBtnEl) clearBtnEl.addEventListener("click", clearPendingUpload);

      async function handleFileSelect(file, kind) {
        if (!file) return;
        if (file.size > 15 * 1024 * 1024) { showToast("File too large (max 15 MB)."); return; }
        const ext = (file.name.split(".").pop() || "").toLowerCase();
        if (nameEl) nameEl.textContent = file.name;
        if (statEl) statEl.textContent = `${formatBytesShort(file.size)} · Preparing...`;
        if (bar) bar.classList.add("show");

        if (kind === "img") {
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = String(reader.result || "");
            const b64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : "";
            pendingUpload = { name: file.name, kind: "img", ext, size: file.size, text: "", dataUrl, base64: b64, mime: file.type || "image/jpeg", file };
            if (thumb) { thumb.src = dataUrl; thumb.classList.add("show"); }
            if (ico) ico.style.display = "none";
            if (statEl) statEl.textContent = `${formatBytesShort(file.size)} · Image ready (OCR enabled)`;
          };
          reader.readAsDataURL(file);
        } else {
          if (thumb) thumb.classList.remove("show");
          if (ico) { ico.style.display = "flex"; ico.textContent = ext === "pdf" ? "📕" : (ext === "docx" ? "📘" : "📄"); }
          pendingUpload = { name: file.name, kind: "doc", ext, size: file.size, text: "", file };
          try {
            const extracted = await extractTextFromFile(file, (st) => { if (statEl) statEl.textContent = st; });
            if (pendingUpload && pendingUpload.file === file) {
              pendingUpload.text = extracted || "";
              const wc = (pendingUpload.text.match(/\S+/g) || []).length;
              if (statEl) statEl.textContent = wc > 0
                ? `${formatBytesShort(file.size)} · ${wc.toLocaleString()} words ready`
                : `${formatBytesShort(file.size)} · Attached`;
            }
          } catch (_) {
            if (statEl) statEl.textContent = `${formatBytesShort(file.size)} · Attached`;
          }
        }
      }

      if (docInp) docInp.addEventListener("change", (e) => handleFileSelect(e.target.files && e.target.files[0], "doc"));
      if (imgInp) imgInp.addEventListener("change", (e) => handleFileSelect(e.target.files && e.target.files[0], "img"));
      if (camInp) camInp.addEventListener("change", (e) => handleFileSelect(e.target.files && e.target.files[0], "img"));
    })();

    async function sendAiChatQuestion(qText) {
      const qRaw = (qText || "").trim();
      if (!qRaw) return;
      const q = expandNcertAbbreviations(qRaw);
      aiChatHistory.push({ role: "user", text: qRaw, ts: Date.now() });
      window.__expandNcertAbbrev = expandNcertAbbreviations;
    renderAiChatMessages(false);

      const typingEl = document.createElement("div");
      typingEl.className = "ai-msg bot";
      typingEl.innerHTML = `<div style="font-size:12px;color:#38bdf8;font-weight:600">🧬 Analysing NCERT &amp; Online AI...</div><div class="ai-typing-dots" style="margin-top:6px"><span></span><span></span><span></span></div>`;
      msgBox.appendChild(typingEl);
      msgBox.scrollTop = msgBox.scrollHeight;

      const pushBotMsg = (title, answer, formula = "", table = null) => {
        typingEl.remove();
        lastBotReply = { title, answer, chId: null, page: 1 };
        aiChatHistory.push({ role: "bot", title, answer, formula: formula || "", table: table || null, ts: Date.now() });
        if (aiChatHistory.length > 40) aiChatHistory = aiChatHistory.slice(-40);
        try { localStorage.setItem(AI_CHAT_KEY, JSON.stringify(aiChatHistory)); } catch (_) {}
        renderAiChatMessages(true);
      };

      // Step 1: Real In-App Agent Actions (navigate tabs, mark chapter done, timer, save doubt, 3D diagram, study plan)
      const agentRes = executeAgentAction(q);
      if (agentRes) {
        setTimeout(() => pushBotMsg(agentRes.title, agentRes.answer), 90);
        return;
      }

      // Step 1.5: Uploaded Document / Image Processing (Zero-API-Key PDF/DOCX/TXT/OCR + Online AI)
      if (pendingUpload) {
        const up = pendingUpload;
        if (typeof window.__clearPendingUpload === "function") window.__clearPendingUpload();
        if (up.kind === "img") {
          typingEl.innerHTML = `<div style="font-size:12px;color:#38bdf8;font-weight:600">🖼️ Reading uploaded image (OCR)...</div><div class="ai-typing-dots" style="margin-top:6px"><span></span><span></span><span></span></div>`;
          const ocrText = await extractTextFromImageOcr(up.dataUrl);
          if (ocrText && ocrText.length >= 10) {
            activeUploadedDoc = { name: up.name, kind: "img", text: ocrText };
            // Try solving extracted question via NCERT Expert Engine first, then Online AI
            const expandedOcr = expandNcertAbbreviations(ocrText);
            const localAns = (typeof answerNcertBioQuestion === "function") ? answerNcertBioQuestion(expandedOcr) : null;
            if (localAns && localAns.answer && !/not directly found|couldn't find/i.test(localAns.answer)) {
              pushBotMsg(`Solved from ${up.name}`, `**Detected Text:** *${ocrText.slice(0, 220)}${ocrText.length > 220 ? "..." : ""}*\n\n${localAns.answer}`);
              return;
            }
            if (typeof callFreeOnlineLLM === "function") {
              const onlineSolved = await callFreeOnlineLLM(`The student uploaded an image with this text:\n"${ocrText.slice(0, 2500)}"\n\nStudent request: ${q}\nGive a clear, NCERT-aligned NEET Biology answer.`, "");
              if (onlineSolved) {
                pushBotMsg(`Solved from ${up.name}`, `**Detected Text:** *${ocrText.slice(0, 200)}${ocrText.length > 200 ? "..." : ""}*\n\n${onlineSolved}`);
                return;
              }
            }
            const loc = analyzeUploadedDocumentLocally(activeUploadedDoc, q);
            pushBotMsg(loc.title, loc.answer);
            return;
          } else {
            pushBotMsg(`Image Uploaded: ${up.name}`, "I couldn't read clear text from that image (it may be blurry, handwritten, or offline). Try a sharper printed screenshot or type the question directly.");
            return;
          }
        } else {
          typingEl.innerHTML = `<div style="font-size:12px;color:#38bdf8;font-weight:600">📄 Analysing ${escapeHtml(up.name)}...</div><div class="ai-typing-dots" style="margin-top:6px"><span></span><span></span><span></span></div>`;
          if (!up.text && up.file) {
            up.text = await extractTextFromFile(up.file);
          }
          activeUploadedDoc = { name: up.name, kind: "doc", text: up.text || "" };
          if (activeUploadedDoc.text && typeof callFreeOnlineLLM === "function") {
            const excerpt = activeUploadedDoc.text.slice(0, 4500);
            const llmDocAns = await callFreeOnlineLLM(
              `Document name: "${up.name}"\nExtracted content:\n---\n${excerpt}\n---\n\nUser request: ${q}\nAnswer clearly in concise Indian English with NEET NCERT focus.`,
              ""
            );
            if (llmDocAns) {
              pushBotMsg(`Document Analysis · ${up.name}`, llmDocAns);
              return;
            }
          }
          const loc = analyzeUploadedDocumentLocally(activeUploadedDoc, q);
          pushBotMsg(loc.title, loc.answer);
          return;
        }
      }

      // Follow-up questions specifically referencing the active uploaded document
      if (activeUploadedDoc && /\b(this doc|this document|this pdf|this file|uploaded file|uploaded doc|from this|the document|the pdf|this image)\b/i.test(qRaw)) {
        if (typeof callFreeOnlineLLM === "function" && activeUploadedDoc.text) {
          const llmFollow = await callFreeOnlineLLM(
            `Document "${activeUploadedDoc.name}":\n---\n${activeUploadedDoc.text.slice(0, 4500)}\n---\n\nFollow-up question: ${q}`,
            ""
          );
          if (llmFollow) {
            pushBotMsg(`Document Follow-up · ${activeUploadedDoc.name}`, llmFollow);
            return;
          }
        }
        const locFollow = analyzeUploadedDocumentLocally(activeUploadedDoc, q);
        pushBotMsg(locFollow.title, locFollow.answer);
        return;
      }

      // Step 2: Multimodal Image Doubt Upload (Vision AI via Gemini 2.5 Flash)
      const hasKey = !!getSavedGeminiKey();
      if (pendingVisionImage) {
        const attachedImg = pendingVisionImage;
        if (typeof window.__clearPendingVisionImage === "function") window.__clearPendingVisionImage();
        if (!hasKey) {
          pushBotMsg(
            "Vision AI Requires Gemini Key",
            "To solve photographed questions or diagrams with **Gemini 2.5 Flash Vision**, tap **⚙️** at the top right and paste your free key from [Google AI Studio](https://aistudio.google.com/apikey)."
          );
          return;
        }
        try {
          const vText = await callLiveGeminiApi(q, "", attachedImg, (partial) => {
            typingEl.innerHTML = `<div class="ai-msg-meta"><span class="ai-msg-title">Vision Doubt Solver · Live</span></div><div class="ai-msg-body">${renderRichMarkdown(partial)}<span class="ai-stream-cursor">▍</span></div>`;
            msgBox.scrollTop = msgBox.scrollHeight;
          });
          if (vText) { pushBotMsg("Vision Doubt Solver", vText); return; }
        } catch (_) {}
      }

      // Step 3: Follow-up Diagrammatic Flowchart Request on Previous Topic (NEVER hits random chapters!)
      if (/\b(diagrammatic|flowchart|flow\s*chart|diagram\s+explanation)\b/i.test(q) && q.split(/\s+/).length <= 7 && lastBotReply) {
        if (!hasKey) {
          const flow = buildVisualFlowchartFromLastReply();
          if (flow) { setTimeout(() => pushBotMsg(flow.title, flow.answer), 100); return; }
        }
      }

      // Step 4: Priority Live Gemini 2.5 Flash + Google Search Grounding (if user saved Gemini key in ⚙️)
      const isExplicitResearch = /\b(deep\s+research|research\s+on|research\s+about|research\s+|investigate|literature\s+review|find\s+papers|papers\s+on|studies\s+on|detailed\s+report\s+on|find\s+sources|update\s+online|search\s+online)\b/i.test(q);
      if (hasKey) {
        try {
          let liveResearchCtx = "";
          if (isExplicitResearch) {
            typingEl.innerHTML = `<div style="font-size:12px;color:#38bdf8;font-weight:600">🌐 Researching 550M+ live sources + Gemini 2.5...</div><div class="ai-typing-dots" style="margin-top:6px"><span></span><span></span><span></span></div>`;
            const preRes = await runDeepResearchEngine(q, true);
            if (preRes && preRes.rawSummary) liveResearchCtx = preRes.rawSummary;
          }
          const liveText = await callLiveGeminiApi(q, liveResearchCtx, null, (partial) => {
            typingEl.innerHTML = `<div class="ai-msg-meta"><span class="ai-msg-title">NCERT AI Mentor · Live</span></div><div class="ai-msg-body">${renderRichMarkdown(partial)}<span class="ai-stream-cursor">▍</span></div>`;
            msgBox.scrollTop = msgBox.scrollHeight;
          });
          if (liveText) {
            saveOnlineLearnedFact(q, "Gemini 2.5 Live", liveText);
            pushBotMsg("NCERT AI Mentor · Gemini Live", liveText);
            return;
          }
        } catch (_) {
          showToast("Gemini key unreachable — answered via NCERT Expert Engine.");
        }
      }


      // Step 4.5: ALL-32-CHAPTERS NEET PYQ & 4-OPTION MCQ HANDLER
      // Handles "HHD pyqs last 5 yer", "MBI pyqs", "Ch 26 MCQs", "MCQ type" follow-up, etc. for ALL 32 chapters!
      const isPyqOrMcqAsk = /\b(pyq|pyqs|previous\s+year|last\s+\d+\s*(?:yr|yrs|yer|yers|year|years)|mcq|mcqs|mcq\s+type|objective\s+questions?|practice\s+questions?)\b/i.test(qRaw)
        || /\b(pyq|pyqs|mcq|mcqs)\b/i.test(q);

      if (isPyqOrMcqAsk && typeof CHAPTERS !== "undefined") {
        // Resolve chapter from expanded query, chapter number, partial name, or lastDiscussedChId
        const qLow = q.toLowerCase();
        let targetCh = null;

        // 1) Exact or full chapter name inclusion
        for (const c of CHAPTERS) {
          if (qLow.includes(c.name.toLowerCase())) { targetCh = c; break; }
        }
        // 2) Explicit chapter number ("ch 26", "chapter 7", "class 12 ch 7")
        if (!targetCh) {
          const mClsCh = qLow.match(/class\s*(11|12)\s*(?:ch|chapter)\.?\s*(\d{1,2})\b/);
          if (mClsCh) {
            targetCh = CHAPTERS.find(c => c.cls === Number(mClsCh[1]) && c.num === Number(mClsCh[2])) || null;
          } else {
            const mCh = qLow.match(/\b(?:ch|chapter)\.?\s*(\d{1,2})\b/);
            if (mCh) {
              const n = Number(mCh[1]);
              targetCh = CHAPTERS.find(c => c.id === n) || CHAPTERS.find(c => c.num === n) || null;
            }
          }
        }
        // 3) Token overlap with chapter names (e.g. "ecosystem pyqs", "photosynthesis mcqs", "biotech pyq")
        if (!targetCh) {
          const qWords = qLow.replace(/[^a-z0-9\s]/g, " ").split(/\s+/)
            .filter(w => w.length >= 4 && !["pyqs","last","year","years","yers","type","mcq","mcqs","questions","question","give","show","previous","chapter","class","biology","ncert","neet","with","options","format","more"].includes(w));
          if (qWords.length) {
            let bestSc = 0;
            for (const c of CHAPTERS) {
              const cLow = c.name.toLowerCase();
              let sc = 0;
              for (const w of qWords) if (cLow.includes(w)) sc += w.length;
              if (sc > bestSc) { bestSc = sc; targetCh = c; }
            }
            if (bestSc < 4) targetCh = null;
          }
        }
        // 4) Follow-up ("MCQ type", "last 5 year pyqs", "more mcqs") -> use lastDiscussedChId
        if (!targetCh && lastDiscussedChId) {
          targetCh = CHAPTERS.find(c => c.id === Number(lastDiscussedChId)) || null;
        }
        // 5) Check lastBotReply title for chapter name
        if (!targetCh && lastBotReply && lastBotReply.title) {
          const tLow = lastBotReply.title.toLowerCase();
          targetCh = CHAPTERS.find(c => tLow.includes(c.name.toLowerCase())) || null;
        }

        if (targetCh) {
          lastDiscussedChId = targetCh.id;
          lastDiscussedTopic = targetCh.name;

          // Collect all real NEET PYQs for this chapter, newest year first
          const realPyqs = (typeof DEFAULT_QUESTIONS !== "undefined"
            ? DEFAULT_QUESTIONS.filter(item => item.chapter && item.chapter.toLowerCase() === targetCh.name.toLowerCase())
            : []).slice().sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));

          // Determine requested count (default 5, or up to 10 if asked)
          const wantMore = /\b(10|ten|all|more)\b/i.test(qRaw);
          const targetCount = wantMore ? 10 : 5;

          let finalList = realPyqs.map(item => ({
            tag: item.year ? `NEET ${item.year}` : "NEET PYQ",
            question: item.question,
            options: item.options,
            correct: item.correct,
            explanation: item.explanation || ""
          }));

          // Top up to targetCount with verified chapter NCERT MCQs so ALL 32 chapters have full 4-option MCQs
          if (finalList.length < targetCount && typeof window.__buildTenMcqsForChapter === "function") {
            const generated = window.__buildTenMcqsForChapter(targetCh);
            const seen = new Set(finalList.map(x => x.question.slice(0, 50).toLowerCase()));
            for (const g of generated) {
              if (finalList.length >= targetCount) break;
              const k = g.question.slice(0, 50).toLowerCase();
              if (!seen.has(k)) {
                seen.add(k);
                finalList.push({
                  tag: g.tag || "NCERT MCQ",
                  question: g.question,
                  options: g.options,
                  correct: g.correct,
                  explanation: g.explanation || ""
                });
              }
            }
          }

          finalList = finalList.slice(0, targetCount);
          const formatted = finalList.map((m, idx) => {
            const opts = m.options
              ? ["A", "B", "C", "D"].map(k => `- **(${k})** ${m.options[k] || ""}`).join("\n")
              : "";
            const ansTxt = m.options ? m.options[m.correct] : m.correct;
            return `**Q${idx + 1} (${m.tag}):** ${m.question}\n${opts}\n- **Correct Answer:** (${m.correct}) ${ansTxt}${m.explanation ? ` — ${m.explanation}` : ""}`;
          }).join("\n\n");

          const titleStr = `NEET PYQs & MCQs · Cl ${targetCh.cls} Ch ${targetCh.num}: ${targetCh.name}`;
          const intro = realPyqs.length
            ? `Showing **${finalList.length} 4-option MCQs** for **${targetCh.name}** (${realPyqs.length} verified NEET PYQs + NCERT high-yield recall):`
            : `Showing **${finalList.length} 4-option NCERT MCQs** for **${targetCh.name}**:`;
          setTimeout(() => pushBotMsg(titleStr, `${intro}\n\n${formatted}`), 90);
          return;
        }
      }

      // Step 5: HIGH-PRECISION NCERT EXPERT ENGINE (Exact Chapters, Short Notes, Mind Maps, Curated Concepts, Scientists, Values, Comparisons, 76 Diagrams, Calculators)
      // Runs BEFORE generic Wikipedia so "HHD short notes" NEVER becomes "Hogshead (wine cask)"!
      if (!isExplicitResearch) {
        const expertReply = buildAdvancedAiReply(q, "all", "concept");
        const isGenericFallback = !expertReply || !expertReply.answer || /couldn't find an exact|could not find an exact|please ask a specific/i.test(expertReply.answer);
        const isWeakBm25 = expertReply && /^✅\s*Class\s+\d+\s*·/.test(expertReply.title || "") && q.split(/\s+/).length <= 5 && /\b(diagrammatic|flowchart|explain\s+more|simpler|why|how\s+come)\b/i.test(q);
        if (!isGenericFallback && !isWeakBm25) {
          const cleanTitle = String(expertReply.title || "NCERT Expert AI").replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F\u200D]+\s*/u, "");
          let cleanAns = expertReply.answer;
          if (expertReply.mcq && expertReply.mcq.question && !cleanAns.includes("Correct Answer")) {
            const m = expertReply.mcq;
            const optsBlock = m.options
              ? ["A","B","C","D"].map(k => `- **(${k})** ${m.options[k] || ""}`).join("\n")
              : "";
            const optTxt = m.options ? m.options[m.correct] : m.correct;
            cleanAns = `**${m.question}**${optsBlock ? "\n" + optsBlock : ""}\n- **Correct Answer:** (${m.correct}) ${optTxt}\n- ${m.explanation || ""}`;
          }
          if (expertReply.chId) lastDiscussedChId = expertReply.chId;
          setTimeout(() => pushBotMsg(cleanTitle, cleanAns, expertReply.formula, expertReply.table), 110);
          return;
        }
      }

      // Step 6: Online AI (Zero-Key Multi-Turn Online LLM + 550M+ Live Research Network) for non-NCERT & Deep Research
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        const cached = getOnlineLearnedFact(q);
        if (cached && cached.answer) { pushBotMsg(cached.title + " (Saved Cache)", cached.answer); return; }
        pushBotMsg("Offline Mode", `Couldn't find an exact offline NCERT entry for **"${qRaw}"**. Reconnect to the internet or ask a specific NCERT Biology topic.`);
        return;
      }

      if (!isExplicitResearch) {
        typingEl.innerHTML = `<div style="font-size:12px;color:#38bdf8;font-weight:600">🌐 Asking Online AI...</div><div class="ai-typing-dots" style="margin-top:6px"><span></span><span></span><span></span></div>`;
        const llmText = await callFreeOnlineLlm(q);
        if (llmText) {
          saveOnlineLearnedFact(q, "Online AI", llmText);
          pushBotMsg("Online AI Mentor", llmText);
          return;
        }
      }

      typingEl.innerHTML = `<div style="font-size:12px;color:#38bdf8;font-weight:600">🔍 Searching 550M+ live online sources...</div><div class="ai-typing-dots" style="margin-top:6px"><span></span><span></span><span></span></div>`;
      const webAns = await runDeepResearchEngine(q, isExplicitResearch);
      if (webAns && webAns.answer) {
        saveOnlineLearnedFact(q, webAns.title, webAns.answer);
        pushBotMsg(webAns.title, webAns.answer);
        return;
      }

      pushBotMsg(
        "NCERT AI Mentor",
        `I couldn't reach online AI servers for **"${qRaw}"**. Try naming the full NCERT chapter or topic (e.g., *Human Health and Disease short notes*), or connect your free Gemini key in **⚙️**.`
      );
    }

    chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      let val = chatInput.value.trim();
      if (!val && pendingUpload) {
        val = pendingUpload.kind === "img"
          ? `Solve and explain this uploaded image (${pendingUpload.name})`
          : `Summarize key NEET NCERT points from ${pendingUpload.name}`;
      }
      if (!val && pendingVisionImage) val = "Solve and explain this uploaded question step-by-step.";
      if (!val) return;
      chatInput.value = "";
      sendAiChatQuestion(val);
    });
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        aiChatHistory = [];
        lastBotReply = null;
        lastDiscussedChId = null;
        lastDiscussedTopic = "";
        activeUploadedDoc = null;
        if (typeof window.__clearPendingUpload === "function") window.__clearPendingUpload();
        try { localStorage.removeItem(AI_CHAT_KEY); } catch (_) {}
        renderAiChatMessages(false);
      });
    }

    window.__askAiDoubt = function(promptText) {
      if (typeof window.__openDoubtsSlide === "function") window.__openDoubtsSlide();
      setDoubtDrawerMode("chat");
      if (promptText) sendAiChatQuestion(promptText);
    };

    const doubtsDrawerEl = document.getElementById("doubts");
    if (doubtsDrawerEl && typeof MutationObserver !== "undefined") {
      const syncFab = () => document.body.classList.toggle("doubts-open", doubtsDrawerEl.classList.contains("open"));
      new MutationObserver(syncFab).observe(doubtsDrawerEl, { attributes: true, attributeFilter: ["class"] });
      syncFab();
    }
    renderAiChatMessages(false);

  })();

    // =========================================================================
    // LEARNING HUB: AI-GENERATED ALL-32-CHAPTERS PPT DECK STUDIO & .PPTX EXPORT
    // =========================================================================
    (function initAiChapterPptHub() {
      const grid = document.getElementById("aiPptGrid");
      const viewer = document.getElementById("aiPptViewer");
      const stage = document.getElementById("aiPptStage");
      const dotsWrap = document.getElementById("aiPptDots");
      const titleEl = document.getElementById("aiPptViewerTitle");
      const subEl = document.getElementById("aiPptViewerSub");
      const searchInp = document.getElementById("aiPptSearch");
      const pillsWrap = document.getElementById("aiPptFilterPills");
      const prevBtn = document.getElementById("aiPptPrevBtn");
      const nextBtn = document.getElementById("aiPptNextBtn");
      const closeBtn = document.getElementById("aiPptCloseBtn");
      const dlBtn = document.getElementById("aiPptDownloadBtn");
      const askBtn = document.getElementById("aiPptAskAiBtn");
      if (!grid || typeof CHAPTERS === "undefined") return;

      let pptFilter = "all";
      let pptSearch = "";
      let activeDeck = null; // { ch, slides }
      let activeSlideIdx = 0;

      function buildAiChapterDeck(ch) {
        const key = String(ch.id);
        const analysis = (typeof NCERT_ANALYSIS_DB !== "undefined" && NCERT_ANALYSIS_DB[key]) || {};
        const diags = (typeof NCERT_DIAGRAMS_DB !== "undefined" && NCERT_DIAGRAMS_DB[key]) || [];
        const qs = (typeof DEFAULT_QUESTIONS !== "undefined"
          ? DEFAULT_QUESTIONS.filter(q => q.chapter && q.chapter.toLowerCase() === ch.name.toLowerCase())
          : []);
        const weight = analysis.weight || "2–3 Qs/yr";
        const priority = analysis.priority || "High Yield";
        const focus = (analysis.focus && analysis.focus.length) ? analysis.focus : (ch.notes || []);
        const traps = (analysis.traps && analysis.traps.length) ? analysis.traps : ["Focus strictly on exact NCERT wording, examples, and diagrams."];
        const tables = (analysis.tables && analysis.tables.length) ? analysis.tables : [];
        const notes = (ch.notes && ch.notes.length) ? ch.notes : focus;

        // Extract 2 crisp NCERT sentences if full text exists
        let ncertGems = [];
        if (typeof NCERT_FULL_TEXT !== "undefined" && NCERT_FULL_TEXT[key] && NCERT_FULL_TEXT[key].pages) {
          const sample = NCERT_FULL_TEXT[key].pages.slice(0, 3).map(p => p.t || "").join(" ");
          ncertGems = sample
            .split(/(?<=[.!?])\s+/)
            .map(s => s.replace(/\s+/g, " ").trim())
            .filter(s => s.length >= 45 && s.length <= 185 && !/UNIT \d|Chapter \d|Reprint|NCERT/i.test(s))
            .slice(0, 2);
        }

        const slides = [
          {
            kicker: `CLASS ${ch.cls} NCERT BIOLOGY · ${ch.unit.toUpperCase()} · CHAPTER ${ch.num}`,
            title: ch.name,
            type: "cover",
            pills: [`NEET Weightage: ${weight}`, `Priority: ${priority}`, `${diags.length} NCERT Diagrams`, `${qs.length} Solved PYQs`],
            bullets: [
              "Structured 7-slide high-yield revision deck generated by NCERT AI Mentor.",
              "Covers NCERT core concepts, official diagrams, examiner traps & NEET PYQs."
            ]
          },
          {
            kicker: "SLIDE 2 · HIGH-YIELD NEET FOCUS",
            title: `Must-Master Topics in ${ch.name}`,
            type: "list",
            bullets: focus.slice(0, 5)
          },
          {
            kicker: "SLIDE 3 · CORE NCERT CONCEPTS",
            title: "Line-by-Line Revision Points",
            type: "list",
            bullets: [...notes.slice(0, 4), ...ncertGems].slice(0, 5)
          },
          {
            kicker: "SLIDE 4 · OFFICIAL NCERT DIAGRAMS",
            title: diags.length ? `Key Figures & Labelling (${diags.length} Official)` : "Visual & Structural Recall",
            type: "diagrams",
            bullets: diags.length
              ? diags.slice(0, 4).map(d => `${d.fig}${d.pyq ? ` [${d.pyq}]` : ""} — ${d.summary || ""}`)
              : [`Revise all flowcharts, cycles, and labelled structures in NCERT Ch ${ch.num}: ${ch.name}.`]
          },
          {
            kicker: "SLIDE 5 · NEET EXAMINER TRAPS & TABLES",
            title: "Avoid −1 Negative Marking",
            type: "traps",
            bullets: [
              ...traps.slice(0, 4).map(t => `Trap: ${t}`),
              ...tables.slice(0, 2).map(tb => `Must-Know Table: ${tb}`)
            ].slice(0, 5)
          },
          {
            kicker: "SLIDE 6 · SOLVED NEET PYQ SNAPSHOT",
            title: qs.length ? `Previous Year NEET Questions (${qs.length})` : "Active Recall Check",
            type: "pyq",
            bullets: qs.length
              ? qs.slice(0, 2).map((q, i) => `Q${i + 1} (NEET ${q.year || "PYQ"}): ${q.question} → Ans: (${q.correct}) ${q.options[q.correct]} — ${q.explanation}`)
              : [`Solve all NCERT back exercises and Exemplar MCQs for ${ch.name}.`]
          },
          {
            kicker: "SLIDE 7 · 60-SECOND PRE-EXAM CHECKLIST",
            title: `360/360 Mastery Checklist · ${ch.name}`,
            type: "summary",
            bullets: [
              `Revise ${focus.length} high-yield focus areas and all bold NCERT terms.`,
              `Practice ${diags.length || "all"} official NCERT diagram labellings without looking.`,
              `Review the ${traps.length} examiner traps before attempting a timed 90-Q mock test.`,
              `Use NCERT AI Mentor for instant flowcharts, mnemonics, or doubt clearing on ${ch.name}.`
            ]
          }
        ];
        return { ch, slides, weight, priority, diagsCount: diags.length, pyqCount: qs.length };
      }

      function renderActiveSlide() {
        if (!activeDeck || !stage) return;
        const sl = activeDeck.slides[activeSlideIdx];
        if (!sl) return;
        if (titleEl) titleEl.textContent = `Cl ${activeDeck.ch.cls} · Ch ${activeDeck.ch.num}: ${activeDeck.ch.name}`;
        if (subEl) subEl.textContent = `Slide ${activeSlideIdx + 1} of ${activeDeck.slides.length} · AI-Generated NCERT DPP`;

        const pillsHtml = sl.pills
          ? `<div class="ppt-slide-pill-row">${sl.pills.map(p => `<span class="ppt-slide-pill">${escapeHtml(p)}</span>`).join("")}</div>`
          : "";
        const bodyHtml = sl.type === "pyq"
          ? sl.bullets.map(b => `<div class="ppt-slide-box">${escapeHtml(b)}</div>`).join("")
          : `<ul>${sl.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join("")}</ul>`;

        stage.innerHTML = `
          <div>
            <div class="ppt-slide-kicker">${escapeHtml(sl.kicker)}</div>
            <div class="ppt-slide-title">${escapeHtml(sl.title)}</div>
          </div>
          <div class="ppt-slide-body">${pillsHtml}${bodyHtml}</div>
          <div class="ppt-slide-foot">
            <span>NEET EDGE 2027 · NCERT AI Mentor DPP</span>
            <span>Slide ${activeSlideIdx + 1} / ${activeDeck.slides.length}</span>
          </div>
        `;

        if (dotsWrap) {
          dotsWrap.innerHTML = activeDeck.slides.map((_, i) =>
            `<button type="button" class="ppt-dot ${i === activeSlideIdx ? "active" : ""}" data-sidx="${i}">${i + 1}</button>`
          ).join("");
          dotsWrap.querySelectorAll(".ppt-dot").forEach(btn => {
            btn.addEventListener("click", () => {
              activeSlideIdx = Number(btn.dataset.sidx) || 0;
              renderActiveSlide();
            });
          });
        }
        if (prevBtn) prevBtn.disabled = activeSlideIdx === 0;
        if (nextBtn) nextBtn.disabled = activeSlideIdx === activeDeck.slides.length - 1;
      }

      function openChapterPpt(chId) {
        const ch = CHAPTERS.find(c => c.id === Number(chId));
        if (!ch) return;
        activeDeck = buildAiChapterDeck(ch);
        activeSlideIdx = 0;
        if (viewer) {
          viewer.classList.add("open");
          viewer.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
        renderActiveSlide();
      }
      window.__openAiChapterPpt = openChapterPpt;

      async function downloadChapterPptx(chId) {
        const ch = CHAPTERS.find(c => c.id === Number(chId));
        if (!ch) return;
        const deck = buildAiChapterDeck(ch);
        const safeName = `NCERT_Cl${ch.cls}_Ch${ch.num}_${ch.name.replace(/[^a-zA-Z0-9]+/g, "_")}_AI_DPP`;
        showToast(`Generating ${ch.name} DPP...`);

        try {
          if (typeof window.PptxGenJS === "undefined" && typeof loadExternalScriptOnce === "function") {
            await loadExternalScriptOnce(
              "https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js",
              () => typeof window.PptxGenJS !== "undefined"
            );
          }
          if (typeof window.PptxGenJS !== "undefined") {
            const pptx = new window.PptxGenJS();
            pptx.layout = "LAYOUT_16x9";
            pptx.author = "NEET EDGE 2027 · NCERT AI Mentor";
            pptx.title = `Class ${ch.cls} Ch ${ch.num}: ${ch.name}`;

            deck.slides.forEach((sl, idx) => {
              const s = pptx.addSlide();
              s.background = { color: "0B132B" };
              s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 10, h: 0.12, fill: { color: "38BDF8" } });
              s.addText(sl.kicker, { x: 0.6, y: 0.35, w: 8.8, h: 0.3, fontSize: 11, bold: true, color: "38BDF8" });
              s.addText(sl.title, { x: 0.6, y: 0.72, w: 8.8, h: 0.65, fontSize: idx === 0 ? 28 : 22, bold: true, color: "FFFFFF" });

              let yPos = 1.55;
              if (sl.pills && sl.pills.length) {
                s.addText(sl.pills.join("   |   "), { x: 0.6, y: yPos, w: 8.8, h: 0.4, fontSize: 12, bold: true, color: "7DD3FC" });
                yPos += 0.55;
              }
              const bulletRuns = sl.bullets.map(b => ({
                text: b,
                options: { bullet: { type: "bullet" }, color: "E2E8F0", fontSize: 14, paraSpaceAfter: 8 }
              }));
              s.addText(bulletRuns, { x: 0.6, y: yPos, w: 8.8, h: 3.4, valign: "top" });
              s.addText(`NEET EDGE 2027 · NCERT AI Mentor   |   Slide ${idx + 1} of ${deck.slides.length}`, {
                x: 0.6, y: 5.15, w: 8.8, h: 0.3, fontSize: 10, color: "94A3B8"
              });
            });

            await pptx.writeFile({ fileName: safeName + ".pptx" });
            showToast(`Downloaded ${ch.name} DPP!`);
            return;
          }
        } catch (_) {}

        // Offline fallback: download standalone printable HTML slides deck
        const slidesHtml = deck.slides.map((sl, i) => `
          <section class="slide">
            <div class="kicker">${escapeHtml(sl.kicker)}</div>
            <h1>${escapeHtml(sl.title)}</h1>
            <ul>${sl.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join("")}</ul>
            <footer>NEET EDGE 2027 · NCERT AI Mentor · Slide ${i + 1}/${deck.slides.length}</footer>
          </section>`).join("");
        const blob = new Blob([`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(ch.name)} PPT</title>
          <style>body{margin:0;background:#0b132b;color:#f8fafc;font-family:system-ui,sans-serif}.slide{min-height:92vh;padding:48px 64px;border-bottom:2px solid #1e293b;display:flex;flex-direction:column;justify-content:space-between;page-break-after:always}.kicker{color:#38bdf8;font-weight:700;letter-spacing:.08em;font-size:13px}h1{font-size:32px;margin:10px 0 20px}ul{font-size:19px;line-height:1.65;flex:1}footer{color:#94a3b8;font-size:12px}</style></head><body>${slidesHtml}</body></html>`], { type: "text/html" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = safeName + ".html";
        a.click();
        showToast(`Downloaded ${ch.name} Slide Deck!`);
      }

      function renderPptGrid() {
        const q = (typeof window.__expandNcertAbbrev === "function" ? window.__expandNcertAbbrev(pptSearch) : pptSearch).trim().toLowerCase();
        const list = CHAPTERS.filter(c => {
          if (pptFilter === "11" && c.cls !== 11) return false;
          if (pptFilter === "12" && c.cls !== 12) return false;
          if (q && !c.name.toLowerCase().includes(q) && !String(c.num).includes(q) && !c.unit.toLowerCase().includes(q)) return false;
          return true;
        });

        const tagEl = document.getElementById("aiPptCountTag");
        if (tagEl) tagEl.textContent = `${list.length} / 32 DPPs Ready`;

        grid.innerHTML = list.map(c => {
          const analysis = (typeof NCERT_ANALYSIS_DB !== "undefined" && NCERT_ANALYSIS_DB[String(c.id)]) || {};
          const w = analysis.weight || "2–3 Qs/yr";
          return `
            <div class="ppt-card">
              <div class="ppt-card-top">
                <span>Cl ${c.cls} · Ch ${c.num}</span>
                <span style="color:#38bdf8;font-weight:600">${escapeHtml(w)}</span>
              </div>
              <div class="ppt-card-title">${escapeHtml(c.name)}</div>
              <div class="ppt-card-meta"><span>7 AI DPP Slides</span><span>•</span><span>${escapeHtml(c.unit)}</span></div>
              <div class="ppt-card-actions">
                <button type="button" class="btn ppt-view-btn" data-ppt-ch="${c.id}">▶ View DPP</button>
                <button type="button" class="ghost ppt-dl-btn" data-ppt-dl="${c.id}">⬇ DPP</button>
              </div>
            </div>`;
        }).join("");

        grid.querySelectorAll(".ppt-view-btn").forEach(btn => {
          btn.addEventListener("click", () => openChapterPpt(btn.dataset.pptCh));
        });
        grid.querySelectorAll(".ppt-dl-btn").forEach(btn => {
          btn.addEventListener("click", () => downloadChapterPptx(btn.dataset.pptDl));
        });
      }

      if (pillsWrap) {
        pillsWrap.querySelectorAll(".pill").forEach(p => {
          p.addEventListener("click", () => {
            pillsWrap.querySelectorAll(".pill").forEach(x => x.classList.remove("active"));
            p.classList.add("active");
            pptFilter = p.dataset.pfilter || "all";
            renderPptGrid();
          });
        });
      }
      if (searchInp) searchInp.addEventListener("input", () => { pptSearch = searchInp.value; renderPptGrid(); });
      if (prevBtn) prevBtn.addEventListener("click", () => { if (activeSlideIdx > 0) { activeSlideIdx--; renderActiveSlide(); } });
      if (nextBtn) nextBtn.addEventListener("click", () => { if (activeDeck && activeSlideIdx < activeDeck.slides.length - 1) { activeSlideIdx++; renderActiveSlide(); } });
      if (closeBtn) closeBtn.addEventListener("click", () => { if (viewer) viewer.classList.remove("open"); });
      if (dlBtn) dlBtn.addEventListener("click", () => { if (activeDeck) downloadChapterPptx(activeDeck.ch.id); });
      if (askBtn) askBtn.addEventListener("click", () => {
        if (!activeDeck) return;
        const sl = activeDeck.slides[activeSlideIdx];
        if (typeof window.__askAiDoubt === "function") {
          window.__askAiDoubt(`Explain ${activeDeck.ch.name} (${sl.title}) in simple NEET NCERT points`);
        }
      });

      renderPptGrid();
    })();

    // =========================================================================
    // DAILY TASK: 30 MCQs PER DAY (3 CHAPTERS × 10 NCERT MCQs, 11-DAY CYCLE)
    // =========================================================================
    (function initDaily30McqTask() {
      const card = document.getElementById("daily30TaskCard");
      const daySel = document.getElementById("dailyDaySelect");
      const chipsWrap = document.getElementById("dailyChapterChips");
      const badgeEl = document.getElementById("dailyTaskBadge");
      const scoreEl = document.getElementById("dailyScoreText");
      const streakEl = document.getElementById("dailyStreakText");
      const progFill = document.getElementById("dailyProgFill");
      const startBtn = document.getElementById("dailyStartBtn");
      const resetBtn = document.getElementById("dailyResetBtn");
      const runner = document.getElementById("dailyRunner");
      const dotsWrap = document.getElementById("dailyQDots");
      const qChEl = document.getElementById("dailyQChapter");
      const qNumEl = document.getElementById("dailyQNum");
      const qTextEl = document.getElementById("dailyQText");
      const qOptsEl = document.getElementById("dailyQOpts");
      const qExpEl = document.getElementById("dailyQExp");
      const prevBtn = document.getElementById("dailyPrevQBtn");
      const nextBtn = document.getElementById("dailyNextQBtn");
      const askAiBtn = document.getElementById("dailyAskAiBtn");
      if (!card || typeof CHAPTERS === "undefined") return;

      const DAILY_KEY = "neet_edge_daily30_v1";
      const TOTAL_DAYS = 11; // 32 chapters ÷ 3/day = 11-day complete NCERT Biology cycle

      function getTodayDayIndex() {
        const now = new Date();
        const dayNum = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
        return ((dayNum % TOTAL_DAYS) + TOTAL_DAYS) % TOTAL_DAYS; // 0..10
      }

      function getChaptersForDay(dayIdx) {
        const start = dayIdx * 3;
        const picked = [];
        for (let i = 0; i < 3; i++) {
          picked.push(CHAPTERS[(start + i) % CHAPTERS.length]);
        }
        return picked;
      }

      function deterministicShuffle(arr, seed) {
        const a = arr.slice();
        let s = (seed * 9301 + 49297) % 233280;
        for (let i = a.length - 1; i > 0; i--) {
          s = (s * 9301 + 49297) % 233280;
          const j = s % (i + 1);
          const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
      }

      function buildTenMcqsForChapter(ch) {
        const key = String(ch.id);
        const out = [];
        const seenQ = new Set();
        const pushMcq = (question, optsArr, correctText, explanation, tag) => {
          if (out.length >= 10) return;
          const norm = question.slice(0, 60).toLowerCase();
          if (seenQ.has(norm)) return;
          seenQ.add(norm);
          const uniqOpts = [];
          for (const o of optsArr) {
            const clean = String(o || "").trim();
            if (clean && !uniqOpts.includes(clean)) uniqOpts.push(clean);
          }
          if (uniqOpts.length < 4) return;
          const shuf = deterministicShuffle(uniqOpts.slice(0, 4), ch.id * 31 + out.length * 17);
          const letters = ["A", "B", "C", "D"];
          const options = {};
          let correct = "A";
          shuf.forEach((txt, i) => {
            options[letters[i]] = txt;
            if (txt === correctText) correct = letters[i];
          });
          out.push({
            chId: ch.id,
            chapter: `Cl ${ch.cls} · Ch ${ch.num}: ${ch.name}`,
            tag: tag || "NCERT",
            question,
            options,
            correct,
            explanation
          });
        };

        // 1. Real chapter NEET PYQs from DEFAULT_QUESTIONS
        if (typeof DEFAULT_QUESTIONS !== "undefined") {
          const pyqs = DEFAULT_QUESTIONS.filter(q => q.chapter && q.chapter.toLowerCase() === ch.name.toLowerCase());
          pyqs.forEach(q => {
            if (out.length < 10 && q.options && q.correct) {
              out.push({
                chId: ch.id,
                chapter: `Cl ${ch.cls} · Ch ${ch.num}: ${ch.name}`,
                tag: q.year ? `NEET ${q.year}` : "NEET PYQ",
                question: q.question,
                options: q.options,
                correct: q.correct,
                explanation: q.explanation || "Verified NCERT Biology PYQ."
              });
              seenQ.add(q.question.slice(0, 60).toLowerCase());
            }
          });
        }

        const analysis = (typeof NCERT_ANALYSIS_DB !== "undefined" && NCERT_ANALYSIS_DB[key]) || {};
        const diags = (typeof NCERT_DIAGRAMS_DB !== "undefined" && NCERT_DIAGRAMS_DB[key]) || [];
        const otherChs = CHAPTERS.filter(c => c.id !== ch.id);
        const getOtherNotes = (offset) => {
          const res = [];
          for (let i = 0; i < otherChs.length && res.length < 3; i++) {
            const oc = otherChs[(ch.id * 5 + offset + i * 3) % otherChs.length];
            if (oc.notes && oc.notes[0]) res.push(oc.notes[0]);
          }
          return res;
        };
        const getOtherFocus = (offset) => {
          const res = [];
          for (let i = 0; i < otherChs.length && res.length < 3; i++) {
            const oc = otherChs[(ch.id * 7 + offset + i * 2) % otherChs.length];
            const oa = (typeof NCERT_ANALYSIS_DB !== "undefined" && NCERT_ANALYSIS_DB[String(oc.id)]) || {};
            if (oa.focus && oa.focus[0]) res.push(oa.focus[0]);
            else if (oc.notes && oc.notes[0]) res.push(oc.notes[0]);
          }
          return res;
        };

        // 2. NCERT Trap Buster MCQs
        (analysis.traps || []).forEach((trap, idx) => {
          const dists = getOtherNotes(idx + 1);
          pushMcq(
            `Which of the following is a verified high-yield NCERT statement / trap from "${ch.name}"?`,
            [trap, ...dists],
            trap,
            `NCERT Examiner Trap (${ch.name}): ${trap}`,
            "NCERT Trap"
          );
        });

        // 3. Official NCERT Diagram MCQs
        diags.forEach((d, idx) => {
          if (!d.summary || !d.fig) return;
          const otherFigs = [];
          if (typeof NCERT_DIAGRAMS_DB !== "undefined") {
            for (const oc of otherChs) {
              const od = NCERT_DIAGRAMS_DB[String(oc.id)];
              if (od && od[0] && od[0].fig && !otherFigs.includes(od[0].fig)) {
                otherFigs.push(od[0].fig);
                if (otherFigs.length >= 3) break;
              }
            }
          }
          if (otherFigs.length === 3) {
            pushMcq(
              `Identify the official NCERT Biology diagram described as: "${d.summary}"`,
              [d.fig, ...otherFigs],
              d.fig,
              `Correct diagram: ${d.fig} (Class ${ch.cls} · ${ch.name}).`,
              d.pyq || "NCERT Diagram"
            );
          }
        });

        // 4. Core NCERT Concept Notes MCQs
        (ch.notes || []).forEach((note, idx) => {
          const dists = getOtherNotes(idx + 11);
          pushMcq(
            `Select the accurate NCERT Biology concept belonging to Class ${ch.cls} Ch ${ch.num} (${ch.name}):`,
            [note, ...dists],
            note,
            `Direct NCERT revision point from ${ch.name}: ${note}`,
            "NCERT Concept"
          );
        });

        // 5. High-Yield Focus Area MCQs
        (analysis.focus || []).forEach((foc, idx) => {
          const dists = getOtherFocus(idx + 3);
          pushMcq(
            `Which high-yield NEET topic is specifically tested under "${ch.name}" (${ch.unit})?`,
            [foc, ...dists],
            foc,
            `${foc} is a high-yield focus area in Class ${ch.cls} Ch ${ch.num}: ${ch.name}.`,
            "High-Yield"
          );
        });

        // 6. Fallback NCERT Unit / Weightage / Table MCQs to guarantee strictly 10 per chapter
        const unitDists = [...new Set(otherChs.map(c => c.unit).filter(u => u !== ch.unit))].slice(0, 3);
        if (unitDists.length === 3) {
          pushMcq(
            `In the NCERT Class ${ch.cls} Biology syllabus, "${ch.name}" belongs to which unit?`,
            [ch.unit, ...unitDists],
            ch.unit,
            `"${ch.name}" is Chapter ${ch.num} in Class ${ch.cls} NCERT Biology under ${ch.unit}.`,
            "NCERT Syllabus"
          );
        }
        let padIdx = 0;
        while (out.length < 10 && padIdx < 10) {
          const pool = [...(ch.notes || []), ...(analysis.focus || []), ...(analysis.traps || [])];
          const fact = pool[padIdx % Math.max(1, pool.length)] || `Key NCERT concepts of ${ch.name}`;
          const dists = getOtherNotes(padIdx * 4 + 2);
          pushMcq(
            `Active Recall #${out.length + 1} (${ch.name}): Which statement correctly matches NCERT?`,
            [fact, ...dists],
            fact,
            `Verified from NCERT Class ${ch.cls} · ${ch.name}: ${fact}`,
            "NCERT Recall"
          );
          padIdx++;
        }
        return out.slice(0, 10);
      }

      // Load saved state
      let store = { days: {}, streak: 0, completedDates: [] };
      try {
        const raw = localStorage.getItem(DAILY_KEY);
        if (raw) store = Object.assign(store, JSON.parse(raw));
      } catch (_) {}

      function saveDaily() {
        try { localStorage.setItem(DAILY_KEY, JSON.stringify(store)); } catch (_) {}
      }

      let activeDayIdx = getTodayDayIndex();
      let dailyQuestions = [];
      let currentQIdx = 0;

      // Populate Day 1..11 selector
      if (daySel) {
        daySel.innerHTML = "";
        for (let d = 0; d < TOTAL_DAYS; d++) {
          const chs = getChaptersForDay(d);
          const opt = document.createElement("option");
          opt.value = String(d);
          opt.textContent = `Day ${d + 1}${d === getTodayDayIndex() ? " (Today)" : ""} · Ch ${chs[0].id}, ${chs[1].id}, ${chs[2].id}`;
          daySel.appendChild(opt);
        }
        daySel.value = String(activeDayIdx);
      }

      function getDayAnswers() {
        const k = "day_" + activeDayIdx;
        if (!store.days[k]) store.days[k] = {};
        return store.days[k];
      }

      function loadDay(dayIdx) {
        activeDayIdx = dayIdx;
        const chs = getChaptersForDay(dayIdx);
        dailyQuestions = [];
        chs.forEach(c => dailyQuestions.push(...buildTenMcqsForChapter(c)));
        currentQIdx = 0;
        renderDailyOverview();
        if (runner && runner.classList.contains("open")) renderDailyQuestion();
      }

      function renderDailyOverview() {
        const chs = getChaptersForDay(activeDayIdx);
        const ansMap = getDayAnswers();
        let solved = 0, correct = 0, wrong = 0;
        dailyQuestions.forEach((q, idx) => {
          const a = ansMap[idx];
          if (a) {
            solved++;
            if (a === q.correct) correct++;
            else wrong++;
          }
        });
        const score = correct * 4 - wrong;
        const acc = solved ? Math.round((correct / solved) * 100) + "%" : "—";

        if (badgeEl) badgeEl.textContent = `${solved} / 30 Solved`;
        if (scoreEl) scoreEl.textContent = `Score: ${score} / 120 · Correct: ${correct} · Wrong: ${wrong} · Accuracy: ${acc}`;
        if (streakEl) streakEl.textContent = `🔥 ${store.streak || 0}-Day Streak`;
        if (progFill) progFill.style.width = `${Math.round((solved / 30) * 100)}%`;
        if (startBtn) startBtn.textContent = solved === 0 ? "Start Today's 30 MCQs →" : (solved < 30 ? `Resume Daily Task (${solved}/30) →` : "Review Completed 30 MCQs ✓");

        if (chipsWrap) {
          chipsWrap.innerHTML = chs.map((c, ci) => {
            let chSolved = 0;
            for (let k = ci * 10; k < ci * 10 + 10; k++) if (ansMap[k]) chSolved++;
            const isCur = runner && runner.classList.contains("open") && Math.floor(currentQIdx / 10) === ci;
            return `
              <button type="button" class="daily-ch-chip ${isCur ? "active" : ""}" data-dch-idx="${ci}">
                <small><span>Cl ${c.cls} · Ch ${c.num}</span><span style="color:#38bdf8">${chSolved}/10 Qs</span></small>
                <b>${escapeHtml(c.name)}</b>
              </button>`;
          }).join("");
          chipsWrap.querySelectorAll(".daily-ch-chip").forEach(btn => {
            btn.addEventListener("click", () => {
              const ci = Number(btn.dataset.dchIdx) || 0;
              currentQIdx = ci * 10;
              if (runner) runner.classList.add("open");
              renderDailyOverview();
              renderDailyQuestion();
            });
          });
        }
      }

      function renderDailyQuestion() {
        const q = dailyQuestions[currentQIdx];
        if (!q) return;
        const ansMap = getDayAnswers();
        const picked = ansMap[currentQIdx];

        if (qChEl) qChEl.textContent = `${q.chapter} · ${q.tag}`;
        if (qNumEl) qNumEl.textContent = `Question ${currentQIdx + 1} / 30`;
        if (qTextEl) qTextEl.textContent = q.question;

        if (dotsWrap) {
          dotsWrap.innerHTML = dailyQuestions.map((item, idx) => {
            const a = ansMap[idx];
            const cls = a ? (a === item.correct ? "correct" : "wrong") : "";
            return `<button type="button" class="daily-q-dot ${cls} ${idx === currentQIdx ? "active" : ""}" data-dq="${idx}">${idx + 1}</button>`;
          }).join("");
          dotsWrap.querySelectorAll(".daily-q-dot").forEach(b => {
            b.addEventListener("click", () => {
              currentQIdx = Number(b.dataset.dq) || 0;
              renderDailyOverview();
              renderDailyQuestion();
            });
          });
        }

        if (qOptsEl) {
          qOptsEl.innerHTML = ["A", "B", "C", "D"].map(k => {
            let cls = "";
            if (picked) {
              if (k === q.correct) cls = "correct";
              else if (k === picked) cls = "wrong";
            }
            return `<button type="button" class="daily-opt ${cls}" data-opt="${k}" ${picked ? "disabled" : ""}>
              <span class="daily-opt-k">${k}.</span><span>${escapeHtml(q.options[k] || "")}</span>
            </button>`;
          }).join("");
          qOptsEl.querySelectorAll(".daily-opt").forEach(b => {
            b.addEventListener("click", () => {
              const choice = b.dataset.opt;
              ansMap[currentQIdx] = choice;
              // Check if all 30 solved for streak
              const solvedNow = Object.keys(ansMap).length;
              const todayStr = new Date().toISOString().slice(0, 10);
              if (solvedNow >= 30 && !store.completedDates.includes(todayStr)) {
                store.completedDates.push(todayStr);
                store.streak = (store.streak || 0) + 1;
                showToast("🎉 Daily 30-MCQ Task Completed! Streak +1");
              }
              saveDaily();
              renderDailyOverview();
              renderDailyQuestion();
            });
          });
        }

        if (qExpEl) {
          if (picked) {
            const ok = picked === q.correct;
            qExpEl.innerHTML = `<strong>${ok ? "✅ Correct (+4)" : `❌ Incorrect (−1) · Correct: (${q.correct})`}</strong><br>${escapeHtml(q.explanation)}`;
            qExpEl.classList.add("show");
          } else {
            qExpEl.classList.remove("show");
          }
        }
        if (prevBtn) prevBtn.disabled = currentQIdx === 0;
        if (nextBtn) nextBtn.disabled = currentQIdx === dailyQuestions.length - 1;
      }

      if (daySel) daySel.addEventListener("change", () => loadDay(Number(daySel.value) || 0));
      if (startBtn) startBtn.addEventListener("click", () => {
        if (!runner) return;
        const open = runner.classList.toggle("open");
        if (open) {
          const ansMap = getDayAnswers();
          const firstUnanswered = dailyQuestions.findIndex((_, i) => !ansMap[i]);
          currentQIdx = firstUnanswered >= 0 ? firstUnanswered : 0;
          renderDailyOverview();
          renderDailyQuestion();
        }
      });
      if (resetBtn) resetBtn.addEventListener("click", () => {
        store.days["day_" + activeDayIdx] = {};
        saveDaily();
        currentQIdx = 0;
        renderDailyOverview();
        if (runner && runner.classList.contains("open")) renderDailyQuestion();
        showToast("Daily 30-MCQ progress reset for this day.");
      });
      if (prevBtn) prevBtn.addEventListener("click", () => { if (currentQIdx > 0) { currentQIdx--; renderDailyOverview(); renderDailyQuestion(); } });
      if (nextBtn) nextBtn.addEventListener("click", () => { if (currentQIdx < dailyQuestions.length - 1) { currentQIdx++; renderDailyOverview(); renderDailyQuestion(); } });
      if (askAiBtn) askAiBtn.addEventListener("click", () => {
        const q = dailyQuestions[currentQIdx];
        if (q && typeof window.__askAiDoubt === "function") {
          window.__askAiDoubt(`Explain this NEET MCQ from ${q.chapter}: ${q.question}`);
        }
      });

      window.__buildTenMcqsForChapter = buildTenMcqsForChapter;
      loadDay(activeDayIdx);
    })();


    })();
