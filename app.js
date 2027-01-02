(() => {
    const EXCEL_PATH = "./planificacion.xlsx";
    const PERIODO_LABEL = "1S2027";
    const MAX_AUTO_CREDITS = 24;
    const SCHEDULE_MEMORY_PREFIX = "horarioEIE_memory_";

    const DAYS = ["LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES"];
    const DAYS_SHORT = ["LU", "MA", "MI", "JU", "VI"];
    const SLOTS = [
        ["1-2", "8:50 - 10:00"],
        ["3-4", "10:10 - 11:20"],
        ["5-6", "11:30 - 12:40"],
        ["7-8", "12:50 - 14:00"],
        ["9-10", "15:00 - 16:10"],
        ["11-12", "16:20 - 17:30"],
        ["13-14", "17:40 - 18:50"]
    ];

    const PALETTE = [
        "#F4C7C3", "#C9DAF0", "#FBE8A6", "#D9D2E9", "#D9EAD3", "#F9CB9C",
        "#CDE8E5", "#F5D0E3", "#DCE9B8", "#F7DDC4", "#C8D3F0", "#E2E2E2"
    ];
    const AYUDANTE_COLOR = "#5FB89A";

    const CODE_ALIASES = {
        FIN10011: "FIN100"
    };

    // Estado global
    let excelData = null;
    let currentCareerId = "";
    let currentProgress = null;
    let selectedOptionIds = new Map(); // courseCode -> optionId
    let selectedAyudantiaIds = new Set(); // Set de ayId (permite varios paralelos)

    // Referencias DOM
    const careerSelect = document.getElementById("career-select");
    const backMallaLink = document.getElementById("back-malla-link");
    const btnAuto = document.getElementById("btn-auto");
    const btnClear = document.getElementById("btn-clear");
    const btnDownloadPng = document.getElementById("btn-download-png");
    const statusBar = document.getElementById("status-bar");
    const alertsContainer = document.getElementById("alerts-container");
    const previewSection = document.getElementById("preview-section");
    const selectionSummary = document.getElementById("selection-summary");
    const coursesSection = document.getElementById("courses-section");
    const quickToggles = document.querySelector(".quick-toggles");
    const toggleOptativos = document.getElementById("toggle-optativos");
    const toggleOptativosLabel = document.getElementById("toggle-optativos-label");
    const optativosPanel = document.getElementById("optativos-panel");
    const optativosHint = document.getElementById("optativos-hint");
    const optativosList = document.getElementById("optativos-list");
    const toggleAyudantias = document.getElementById("toggle-ayudantias");
    const toggleAyudantiasLabel = document.getElementById("toggle-ayudantias-label");
    const ayudantiasPanel = document.getElementById("ayudantias-panel");
    const ayudantiasSearch = document.getElementById("ayudantias-search");
    const ayudantiasList = document.getElementById("ayudantias-list");
    const unlockedList = document.getElementById("unlocked-list");
    const notOfferedBox = document.getElementById("not-offered-box");
    const emptyState = document.getElementById("empty-state");
    const emptyMessage = document.getElementById("empty-message");
    const canvas = document.getElementById("schedule-canvas");

    // ===== UTILIDADES =====
    function normText(s) {
        return String(s ?? "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim()
            .toUpperCase();
    }

    function normCode(raw) {
        const cleaned = normText(raw).replace(/[\s\-_]+/g, "");
        return CODE_ALIASES[cleaned] || cleaned;
    }

    function formatCode(code) {
        return code.replace(/^([A-Z]+)(\d+.*)$/, "$1-$2");
    }

    function titleCaseEs(str) {
        const s = String(str || "").trim();
        if (!s) return "";
        if (s !== s.toUpperCase()) return s;
        const lowerWords = new Set(["DE", "DEL", "LA", "LAS", "EL", "LOS", "Y", "E", "EN", "PARA", "A", "AL", "CON", "POR"]);
        return s.split(/\s+/).map((w, idx) => {
            if (/^\(.*\)$/.test(w) && w.length <= 8) return w;
            if (idx > 0 && lowerWords.has(w)) return w.toLowerCase();
            return w.charAt(0) + w.slice(1).toLowerCase();
        }).join(" ");
    }

    function shortenName(name) {
        const s = titleCaseEs(name);
        return s.length > 34 ? s.slice(0, 32).trim() + "…" : s;
    }

    function courseCssClass(code) {
        if (code.startsWith("ING")) return "ing";
        if (code.startsWith("MAT")) return "mat";
        if (code.startsWith("FIS")) return "fis";
        if (code.startsWith("QUI")) return "qui";
        if (code.startsWith("EII")) return "eii";
        if (code.startsWith("DER")) return "der";
        if (code.startsWith("FIN")) return "fin";
        if (code.startsWith("IER")) return "ier";
        return "eie";
    }

    // ===== MEMORIA DEL HORARIO EN LOCALSTORAGE =====
    function getMallaFingerprint(progress) {
        const sortedApproved = [...progress.approvedSet].sort().join(",");
        return `${PERIODO_LABEL}|S1:${progress.isFirstSemesterOnly ? 1 : 0}|P:${progress.practicaAprobada ? 1 : 0}|A:${sortedApproved}`;
    }

    function saveScheduleMemory() {
        if (!currentCareerId || !currentProgress) return;
        try {
            const payload = {
                fingerprint: getMallaFingerprint(currentProgress),
                selectedOptions: [...selectedOptionIds.entries()],
                selectedAyudantias: [...selectedAyudantiaIds]
            };
            localStorage.setItem(SCHEDULE_MEMORY_PREFIX + currentCareerId, JSON.stringify(payload));
        } catch (_) {
            // Ignorar si localStorage no está disponible
        }
    }

    function loadScheduleMemory(careerId, expectedFingerprint, progress) {
        try {
            const raw = localStorage.getItem(SCHEDULE_MEMORY_PREFIX + careerId);
            if (!raw) return { status: "none" };

            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== "object") return { status: "none" };

            // Si cambió cualquier ramo aprobado o la práctica en la malla, resetear al horario óptimo
            if (parsed.fingerprint !== expectedFingerprint) {
                return { status: "reset" };
            }

            const allowedS1Codes = progress.isFirstSemesterOnly
                ? new Set(progress.unlockedCourses.map(c => c.code))
                : null;

            const restoredOpts = new Map();
            if (Array.isArray(parsed.selectedOptions)) {
                for (const entry of parsed.selectedOptions) {
                    if (!Array.isArray(entry) || entry.length !== 2) continue;
                    const [code, optId] = entry;
                    if (allowedS1Codes && !allowedS1Codes.has(code)) continue;
                    const offer = excelData.byCode.get(code);
                    if (offer && offer.options.some(o => o.id === optId)) {
                        restoredOpts.set(code, optId);
                    }
                }
            }

            const restoredAys = new Set();
            if (!progress.isFirstSemesterOnly && Array.isArray(parsed.selectedAyudantias)) {
                for (const ayId of parsed.selectedAyudantias) {
                    if (excelData.ayudantiasById.has(ayId)) {
                        restoredAys.add(ayId);
                    }
                }
            }

            return {
                status: "restored",
                selectedOptions: restoredOpts,
                selectedAyudantias: restoredAys
            };
        } catch (_) {
            return { status: "none" };
        }
    }

    // ===== 1. LEER Y PARSEAR EL EXCEL =====
    async function loadExcel() {
        const res = await fetch(EXCEL_PATH, { cache: "no-store" });
        if (!res.ok) {
            throw new Error(`No se encontró ${EXCEL_PATH} (HTTP ${res.status}). Verifica que planificacion.xlsx esté en la raíz del repo.`);
        }
        const buf = await res.arrayBuffer();
        const wb = XLSX.read(buf, { type: "array" });
        return parseWorkbook(wb);
    }

    function findCol(headers, aliases) {
        for (const a of aliases) {
            const idx = headers.indexOf(a);
            if (idx !== -1) return idx;
        }
        return -1;
    }

    function parseWorkbook(wb) {
        const rawByCode = new Map();

        for (const sheetName of wb.SheetNames) {
            const ws = wb.Sheets[sheetName];
            if (!ws || !ws["!ref"]) continue;
            const range = XLSX.utils.decode_range(ws["!ref"]);
            const rowsMeta = ws["!rows"] || [];

            let headerRow = -1;
            let colMap = null;
            for (let r = range.s.r; r <= Math.min(range.e.r, range.s.r + 15); r++) {
                const headers = [];
                for (let c = range.s.c; c <= range.e.c; c++) {
                    const cell = ws[XLSX.utils.encode_cell({ r, c })];
                    headers.push(normText(cell ? cell.v : ""));
                }
                const idxAsig = findCol(headers, ["ASIGNATURA", "ASIG"]);
                const idxLuI = findCol(headers, ["LU_I"]);
                if (idxAsig !== -1 && idxLuI !== -1) {
                    headerRow = r;
                    colMap = {
                        tipo: findCol(headers, ["TIPO"]),
                        asig: idxAsig,
                        par: findCol(headers, ["PARALELO", "PAR"]),
                        comp: findCol(headers, ["COMPONENTE"]),
                        nombre: findCol(headers, ["NOMBRE DE LA ASIGNATURA", "NOMBRE ASIGNATURA"]),
                        prof: findCol(headers, ["PROFESOR/A", "NOMBRE DEL PROFESOR", "PROFESOR"]),
                        cat: findCol(headers, ["CATEGORIA"]),
                        days: [
                            [findCol(headers, ["LU_I"]), findCol(headers, ["LU_F"])],
                            [findCol(headers, ["MA_I"]), findCol(headers, ["MA_F"])],
                            [findCol(headers, ["MI_I"]), findCol(headers, ["MI_F"])],
                            [findCol(headers, ["JU_I"]), findCol(headers, ["JU_F"])],
                            [findCol(headers, ["VI_I"]), findCol(headers, ["VI_F"])]
                        ]
                    };
                    break;
                }
            }
            if (headerRow === -1) continue;

            const isOptSheet = normText(sheetName).includes("OPTATIVO");

            for (let r = headerRow + 1; r <= range.e.r; r++) {
                const getVal = (cIdx) => {
                    if (cIdx < 0) return "";
                    const cell = ws[XLSX.utils.encode_cell({ r, c: range.s.c + cIdx })];
                    return cell ? cell.v : "";
                };

                const rawAsig = getVal(colMap.asig);
                if (!rawAsig || !String(rawAsig).trim()) continue;

                const tipo = normText(getVal(colMap.tipo));
                const isHidden = Boolean(rowsMeta[r] && rowsMeta[r].hidden);

                if (tipo === "EIE-PS") continue;
                if (isHidden && tipo !== "PS") continue;

                const code = normCode(rawAsig);
                const par = String(getVal(colMap.par) ?? "1").trim() || "1";
                const comp = String(getVal(colMap.comp) ?? "Catedra").trim();
                const nombre = String(getVal(colMap.nombre) ?? "").trim();
                const prof = String(getVal(colMap.prof) ?? "").trim();
                let cat = normText(getVal(colMap.cat));
                if (!cat && isOptSheet) cat = "OPTATIVO";

                const blocks = [];
                for (let d = 0; d < 5; d++) {
                    const [cI, cF] = colMap.days[d];
                    const sVal = parseInt(getVal(cI), 10);
                    const eVal = parseInt(getVal(cF), 10);
                    if (!isNaN(sVal) && !isNaN(eVal) && sVal > 0 && eVal >= sVal) {
                        for (let k = 1; k <= 13; k += 2) {
                            if (k >= sVal && k <= eVal) {
                                blocks.push({ d, si: Math.floor((k - 1) / 2) });
                            }
                        }
                    }
                }
                if (blocks.length === 0) continue;

                if (!rawByCode.has(code)) {
                    rawByCode.set(code, {
                        code,
                        nombre: nombre || code,
                        categoria: cat || "OBLIGATORIO",
                        tipo,
                        rows: []
                    });
                }
                const entry = rawByCode.get(code);
                if (cat === "OPTATIVO") entry.categoria = "OPTATIVO";
                if (nombre && entry.nombre === code) entry.nombre = nombre;
                entry.rows.push({ par, comp, prof, blocks });
            }
        }

        const byCode = new Map();
        const optativos = [];
        const ayudantiaCourses = [];
        const ayudantiasById = new Map();

        for (const [code, data] of rawByCode.entries()) {
            const byPar = new Map();
            for (const row of data.rows) {
                if (!byPar.has(row.par)) byPar.set(row.par, []);
                byPar.get(row.par).push(row);
            }

            const parsSorted = [...byPar.keys()].sort((a, b) => {
                const na = parseInt(a, 10), nb = parseInt(b, 10);
                if (!isNaN(na) && !isNaN(nb)) return na - nb;
                return a.localeCompare(b);
            });
            const multiPar = parsSorted.length > 1;
            const fmtCode = formatCode(code);
            const options = [];
            const ayOptions = [];

            for (const par of parsSorted) {
                const parRows = byPar.get(par);
                const groupMap = new Map();
                const sharedRows = [];
                const ayRows = [];
                const parProfs = new Set();

                for (const row of parRows) {
                    const compN = normText(row.comp);
                    const isIngAyRow = code.startsWith("ING") && (compN.includes("TALLER") || compN.startsWith("AY"));
                    const isAy = compN.startsWith("AY") || isIngAyRow;
                    if (isAy) ayRows.push(row);
                    if (row.prof && !isAy) parProfs.add(row.prof);

                    const gMatch = compN.match(/\b(G[1-9])\b/);
                    if (gMatch) {
                        const gKey = gMatch[1];
                        if (!groupMap.has(gKey)) groupMap.set(gKey, []);
                        groupMap.get(gKey).push(row);
                    } else {
                        sharedRows.push(row);
                    }
                }

                const baseCodeLabel = multiPar ? `${fmtCode}-${par}` : fmtCode;

                // Construir opción de "Soy ayudante" para este paralelo (filas AY y Taller de Inglés)
                if (ayRows.length > 0) {
                    const aySlotMap = new Map();
                    for (const r of ayRows) {
                        for (const b of r.blocks) {
                            const key = `${b.d}-${b.si}`;
                            if (!aySlotMap.has(key)) {
                                aySlotMap.set(key, {
                                    d: b.d,
                                    si: b.si,
                                    hard: true,
                                    isAyDictada: true,
                                    comp: "Ayudante",
                                    origComp: r.comp,
                                    label: `${baseCodeLabel}-A`
                                });
                            }
                        }
                    }
                    const ayBlocks = [...aySlotMap.values()].sort((a, b) => a.d - b.d || a.si - b.si);
                    if (ayBlocks.length > 0) {
                        const ayObj = {
                            id: `AY__${code}__P${par}`,
                            code,
                            par,
                            displayCode: `${baseCodeLabel}-A`,
                            nombre: data.nombre,
                            profs: [...parProfs],
                            blocks: ayBlocks,
                            hardKeys: new Set(ayBlocks.map(b => `${b.d}-${b.si}`))
                        };
                        ayOptions.push(ayObj);
                        ayudantiasById.set(ayObj.id, ayObj);
                    }
                }

                const buildOption = (groupKey, rowsToUse) => {
                    const slotMap = new Map();
                    const profs = new Set();

                    for (const r of rowsToUse) {
                        const compN = normText(r.comp);
                        const isIngAy = code.startsWith("ING") && (compN.includes("TALLER") || compN.startsWith("AY"));
                        const isAy = compN.startsWith("AY") || isIngAy;
                        const isOptLabAsCatedra = data.categoria === "OPTATIVO" && compN.includes("LAB") && !isAy;
                        const isLab = compN.includes("LAB") && !isAy && !isOptLabAsCatedra;
                        const displayComp = isOptLabAsCatedra ? "Cátedra" : (isIngAy ? "Ay. Inglés" : r.comp);
                        // Ayudantía de inglés es obligatoria (igual que cátedra); las de otros ramos no
                        const hard = !isAy || isIngAy;

                        if (groupKey && isAy && compN.includes("LAB")) continue;
                        if (r.prof && !isAy) profs.add(r.prof);

                        let cellLabel = baseCodeLabel;
                        if (groupKey && isLab) {
                            cellLabel = `${baseCodeLabel}-${groupKey}`;
                        } else if (isAy) {
                            cellLabel = `${baseCodeLabel}-A`;
                        }

                        for (const b of r.blocks) {
                            const key = `${b.d}-${b.si}`;
                            const existing = slotMap.get(key);
                            if (!existing) {
                                slotMap.set(key, {
                                    d: b.d,
                                    si: b.si,
                                    hard,
                                    isLab,
                                    isAy,
                                    isIngAy,
                                    comp: displayComp,
                                    label: cellLabel
                                });
                            } else if (hard && !existing.hard) {
                                slotMap.set(key, {
                                    d: b.d,
                                    si: b.si,
                                    hard: true,
                                    isLab: isLab || existing.isLab,
                                    isAy: isIngAy,
                                    isIngAy,
                                    comp: displayComp,
                                    label: cellLabel
                                });
                            }
                        }
                    }

                    const blocks = [...slotMap.values()].sort((a, b) => a.d - b.d || a.si - b.si);
                    const optDisplay = groupKey ? `${baseCodeLabel}-${groupKey}` : baseCodeLabel;
                    const optId = `${code}__P${par}${groupKey ? `_${groupKey}` : ""}`;

                    return {
                        id: optId,
                        code,
                        par,
                        group: groupKey || null,
                        displayCode: optDisplay,
                        nombre: data.nombre,
                        categoria: data.categoria,
                        profs: [...profs],
                        blocks,
                        hardKeys: new Set(blocks.filter(b => b.hard).map(b => `${b.d}-${b.si}`)),
                        softKeys: new Set(blocks.filter(b => !b.hard).map(b => `${b.d}-${b.si}`))
                    };
                };

                if (groupMap.size > 0) {
                    const groupsSorted = [...groupMap.keys()].sort();
                    for (const gKey of groupsSorted) {
                        options.push(buildOption(gKey, [...sharedRows, ...groupMap.get(gKey)]));
                    }
                } else {
                    options.push(buildOption(null, sharedRows));
                }
            }

            const courseOffer = {
                code,
                fmtCode,
                nombre: data.nombre,
                categoria: data.categoria,
                tipo: data.tipo,
                options
            };
            byCode.set(code, courseOffer);
            if (data.categoria === "OPTATIVO") {
                optativos.push(courseOffer);
            }
            if (ayOptions.length > 0) {
                ayudantiaCourses.push({
                    code,
                    fmtCode,
                    nombre: data.nombre,
                    options: ayOptions
                });
            }
        }

        optativos.sort((a, b) => a.code.localeCompare(b.code));
        ayudantiaCourses.sort((a, b) => a.code.localeCompare(b.code));
        return { byCode, optativos, ayudantiaCourses, ayudantiasById };
    }

    // ===== 2. LEER AVANCE DESDE LOCALSTORAGE =====
    function readLocalProgress(careerId) {
        const malla = MALLAS[careerId];
        let approved = [];
        let foundKey = null;

        for (const k of malla.storageKeys) {
            const raw = localStorage.getItem(k);
            if (raw === null) continue;
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    const normalized = parsed.map(c => normCode(c));
                    if (normalized.length > 0) {
                        approved = normalized;
                        foundKey = k;
                        break;
                    } else if (foundKey === null) {
                        approved = [];
                        foundKey = k;
                    }
                }
            } catch (_) { /* probar siguiente clave */ }
        }

        let practicaAprobada = false;
        for (const pk of malla.practicaKeys) {
            if (localStorage.getItem(pk) === "true") {
                practicaAprobada = true;
                break;
            }
        }

        const approvedSet = new Set(approved);
        const isFirstSemesterOnly = approvedSet.size === 0;
        const allCourses = [];
        const dependentsCount = new Map();

        for (const semStr of Object.keys(malla.semesters)) {
            const sem = parseInt(semStr, 10);
            for (const c of malla.semesters[semStr]) {
                allCourses.push({ ...c, sem });
                for (const req of (c.prereq || [])) {
                    if (!approvedSet.has(c.code)) {
                        dependentsCount.set(req, (dependentsCount.get(req) || 0) + 1);
                    }
                }
            }
        }

        const unlockedCourses = [];
        let hasOptUnlocked = false;

        if (isFirstSemesterOnly) {
            // Sin ramos aprobados en la malla: solo los 5 ramos de 1° semestre
            for (const c of allCourses) {
                if (c.sem === 1) {
                    unlockedCourses.push({
                        ...c,
                        bottleneck: dependentsCount.get(c.code) || 0
                    });
                }
            }
        } else {
            for (const c of allCourses) {
                if (approvedSet.has(c.code)) continue;
                const reqsOk = (c.prereq || []).every(req => approvedSet.has(req));
                const practOk = c.code !== malla.practicaCourse || practicaAprobada;
                if (reqsOk && practOk) {
                    if (c.code.startsWith("OPT")) {
                        hasOptUnlocked = true;
                    } else {
                        unlockedCourses.push({
                            ...c,
                            bottleneck: dependentsCount.get(c.code) || 0
                        });
                    }
                }
            }
        }

        return {
            foundKey,
            approvedSet,
            isFirstSemesterOnly,
            practicaAprobada,
            allCoursesCount: allCourses.length,
            unlockedCourses,
            hasOptUnlocked
        };
    }

    // ===== 3. OPTIMIZADOR AUTOMÁTICO (RESPETA AYUDANTÍAS DICTADAS Y DE INGLÉS COMO BLOQUES FIJOS) =====
    function getSelectedAyudantias() {
        const list = [];
        for (const ayId of selectedAyudantiaIds) {
            const ay = excelData.ayudantiasById.get(ayId);
            if (ay) list.push(ay);
        }
        return list;
    }

    function computeOptimalSchedule() {
        const candidates = currentProgress.unlockedCourses
            .filter(c => !c.code.startsWith("FOFU") && excelData.byCode.has(c.code))
            .map(c => ({
                ...c,
                offer: excelData.byCode.get(c.code)
            }));

        candidates.sort((a, b) => {
            if (a.sem !== b.sem) return a.sem - b.sem;
            const aAux = (a.code.startsWith("ING") || a.code.startsWith("IER")) ? 1 : 0;
            const bAux = (b.code.startsWith("ING") || b.code.startsWith("IER")) ? 1 : 0;
            if (aAux !== bAux) return aAux - bAux;
            if (b.bottleneck !== a.bottleneck) return b.bottleneck - a.bottleneck;
            return a.offer.options.length - b.offer.options.length;
        });

        // Bloquear desde el inicio los bloques donde el estudiante ES ayudante
        const initialHard = new Set();
        for (const ay of getSelectedAyudantias()) {
            ay.hardKeys.forEach(k => initialHard.add(k));
        }

        const BEAM_WIDTH = 80;
        let beam = [{
            chosen: new Map(),
            hardOcc: initialHard,
            softCounts: new Map(),
            softClashes: 0,
            credits: 0
        }];

        for (const cand of candidates) {
            const nextBeam = [];

            for (const state of beam) {
                if (state.credits + (cand.credits || 4) > MAX_AUTO_CREDITS) continue;

                for (const opt of cand.offer.options) {
                    let hasHardClash = false;
                    for (const hk of opt.hardKeys) {
                        if (state.hardOcc.has(hk)) {
                            hasHardClash = true;
                            break;
                        }
                    }
                    if (hasHardClash) continue;

                    let addedSoft = 0;
                    for (const hk of opt.hardKeys) {
                        if (state.softCounts.get(hk) > 0) addedSoft++;
                    }
                    for (const sk of opt.softKeys) {
                        if (state.hardOcc.has(sk) || (state.softCounts.get(sk) > 0)) addedSoft++;
                    }

                    const newHard = new Set(state.hardOcc);
                    opt.hardKeys.forEach(k => newHard.add(k));

                    const newSoft = new Map(state.softCounts);
                    opt.softKeys.forEach(k => newSoft.set(k, (newSoft.get(k) || 0) + 1));

                    const newChosen = new Map(state.chosen);
                    newChosen.set(cand.code, opt);

                    nextBeam.push({
                        chosen: newChosen,
                        hardOcc: newHard,
                        softCounts: newSoft,
                        softClashes: state.softClashes + addedSoft,
                        credits: state.credits + (cand.credits || 4)
                    });
                }
            }

            if (nextBeam.length > 0) {
                nextBeam.sort((a, b) => a.softClashes - b.softClashes);
                beam = nextBeam.slice(0, BEAM_WIDTH);
            }
        }

        const best = beam[0];
        const result = new Map();
        if (best) {
            for (const [code, opt] of best.chosen.entries()) {
                result.set(code, opt.id);
            }
        }
        return result;
    }

    // ===== 4. ARMAR GRILLA Y DETECTAR CHOQUES =====
    function getSelectedOptions() {
        const list = [];
        for (const [code, optId] of selectedOptionIds.entries()) {
            const offer = excelData.byCode.get(code);
            if (!offer) continue;
            const opt = offer.options.find(o => o.id === optId);
            if (opt) list.push(opt);
        }
        return list;
    }

    function buildGridAndClashes(selectedOpts, selectedAys) {
        const colorByCode = new Map();
        selectedOpts.forEach((opt, idx) => {
            colorByCode.set(opt.code, PALETTE[idx % PALETTE.length]);
        });

        const cell = new Map();
        const malla = MALLAS[currentCareerId];
        const mallaNameMap = new Map();
        for (const sem of Object.values(malla.semesters)) {
            sem.forEach(c => mallaNameMap.set(c.code, c.name));
        }

        // Ramos cursados como alumno
        for (const opt of selectedOpts) {
            const niceName = mallaNameMap.get(opt.code) || titleCaseEs(opt.nombre);
            const shortSub = shortenName(niceName);
            const color = colorByCode.get(opt.code);

            for (const b of opt.blocks) {
                const key = `${b.d}-${b.si}`;
                if (!cell.has(key)) cell.set(key, []);
                cell.get(key).push({
                    code: opt.code,
                    label: b.label,
                    sub: shortSub,
                    color,
                    hard: b.hard,
                    comp: b.comp
                });
            }
        }

        // Ayudantías dictadas por el usuario (verde #5FB89A, subtítulo "Ayudante", hard=true)
        for (const ay of selectedAys) {
            for (const b of ay.blocks) {
                const key = `${b.d}-${b.si}`;
                if (!cell.has(key)) cell.set(key, []);
                cell.get(key).push({
                    code: ay.code,
                    label: b.label,
                    sub: "Ayudante",
                    color: AYUDANTE_COLOR,
                    hard: true,
                    comp: "Ayudante"
                });
            }
        }

        const hardClashes = [];
        const softClashes = [];

        for (let d = 0; d < 5; d++) {
            for (let si = 0; si < 7; si++) {
                const entries = cell.get(`${d}-${si}`) || [];
                if (entries.length <= 1) continue;
                const hardEntries = entries.filter(e => e.hard);
                const desc = entries.map(e => `${e.label} (${e.comp})`).join(" vs ");
                if (hardEntries.length >= 2) {
                    hardClashes.push(`⛔ ALTO, tienes este choque horario: ${DAYS[d]} clave ${SLOTS[si][0]} → ${desc}`);
                } else {
                    softClashes.push(`⚠️ Ojo (ayudantía): ${DAYS[d]} clave ${SLOTS[si][0]} → ${desc}`);
                }
            }
        }

        const legend = selectedOpts.map(opt => {
            const niceName = mallaNameMap.get(opt.code) || titleCaseEs(opt.nombre);
            return {
                code: opt.displayCode,
                name: niceName,
                color: colorByCode.get(opt.code)
            };
        });

        for (const ay of selectedAys) {
            const niceName = mallaNameMap.get(ay.code) || titleCaseEs(ay.nombre);
            legend.push({
                code: ay.displayCode,
                name: `Ayudante — ${niceName}`,
                color: AYUDANTE_COLOR
            });
        }

        return { cell, legend, hardClashes, softClashes };
    }

    // ===== 5. DIBUJAR PNG EXACTO EN CANVAS =====
    function wrapText(text, maxChars) {
        const words = String(text || "").split(/\s+/);
        const lines = [];
        let cur = "";
        for (const w of words) {
            if (cur && cur.length + 1 + w.length > maxChars) {
                lines.push(cur);
                cur = w;
            } else {
                cur = cur ? `${cur} ${w}` : w;
            }
        }
        if (cur) lines.push(cur);
        return lines;
    }

    function drawScheduleCanvas(gridData) {
        const { cell, legend } = gridData;
        const malla = MALLAS[currentCareerId];

        const W = 1140;
        const ncolsLeg = legend.length <= 10 ? 5 : 6;
        const legRows = Math.max(1, Math.ceil(legend.length / ncolsLeg));
        const legRowH = 52;
        const footerPad = 24;
        const H = Math.max(760, 50 + 40 + 7 * 74 + 18 + legRowH * legRows + footerPad);

        const scale = 2;
        canvas.width = W * scale;
        canvas.height = H * scale;

        const ctx = canvas.getContext("2d");
        ctx.save();
        ctx.scale(scale, scale);

        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, W, H);

        const x0 = 20;
        const colw0 = 118;
        const colw = (W - 2 * x0 - colw0) / 5;
        const y0 = 52;
        const hdrh = 40;
        const rowh = (H - y0 - hdrh - 18 - legRowH * legRows - footerPad) / 7;

        const drawBox = (x, y, w, h, fc, ec, lw = 1) => {
            if (fc && fc !== "none") {
                ctx.fillStyle = fc;
                ctx.fillRect(x, y, w, h);
            }
            if (ec && lw > 0) {
                ctx.strokeStyle = ec;
                ctx.lineWidth = lw;
                ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
            }
        };

        const selectedOpts = getSelectedOptions();
        const selectedAys = typeof getSelectedAyudantias === "function" ? getSelectedAyudantias() : [];

        const creditsMap = new Map();
        for (const sem of Object.values(malla.semesters)) {
            sem.forEach(c => creditsMap.set(c.code, Number(c.credits) || 4));
        }
        let totalCredits = 0;
        selectedOpts.forEach(o => {
            totalCredits += creditsMap.get(o.code) ?? 4;
        });

        const nRamos = selectedOpts.length;
        const ramosTxt = `${nRamos} ${nRamos === 1 ? "ramo" : "ramos"} (${totalCredits} ${totalCredits === 1 ? "crédito" : "créditos"})`;

        let ayTxt = "";
        if (selectedAys.length > 0) {
            const ayCodes = [...new Set(selectedAys.map(a => formatCode(a.code)))].join(", ");
            ayTxt = ` + ${selectedAys.length} ${selectedAys.length === 1 ? "ayudantía" : "ayudantías"} (${ayCodes})`;
        }

        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = "#1A1A1A";
        ctx.font = 'bold 16px "DejaVu Sans", Arial, sans-serif';
        ctx.fillText(`Horario ${PERIODO_LABEL} — ${malla.nombre} (PUCV)`, W / 2, 11);

        ctx.fillStyle = "#555555";
        ctx.font = '10px "DejaVu Sans", Arial, sans-serif';
        ctx.fillText(`${ramosTxt}${ayTxt}  ·  Borde rojo = choque ALTO  ·  Borde naranjo = choque con ayudantía`, W / 2, 32);

        drawBox(x0, y0, colw0, hdrh, "#F0F3F6", "#3A3A3A", 1.1);
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#333333";
        ctx.font = 'bold 10.5px "DejaVu Sans", Arial, sans-serif';
        ctx.fillText("CLAVE / HORA", x0 + colw0 / 2, y0 + hdrh / 2);

        DAYS.forEach((dn, i) => {
            const x = x0 + colw0 + i * colw;
            drawBox(x, y0, colw, hdrh, "#F0F3F6", "#3A3A3A", 1.1);
            ctx.fillStyle = "#1A1A1A";
            ctx.font = 'bold 12px "DejaVu Sans", Arial, sans-serif';
            ctx.fillText(dn, x + colw / 2, y0 + hdrh / 2);
        });

        SLOTS.forEach(([clave, hora], si) => {
            const y = y0 + hdrh + si * rowh;
            drawBox(x0, y, colw0, rowh, "#FAFAFA", "#3A3A3A", 1.0);

            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = "#1A1A1A";
            ctx.font = 'bold 11.5px "DejaVu Sans", Arial, sans-serif';
            ctx.fillText(clave, x0 + colw0 / 2, y + rowh * 0.36);

            ctx.fillStyle = "#555555";
            ctx.font = '9.5px "DejaVu Sans", Arial, sans-serif';
            ctx.fillText(hora, x0 + colw0 / 2, y + rowh * 0.66);

            for (let d = 0; d < 5; d++) {
                const x = x0 + colw0 + d * colw;
                const es = cell.get(`${d}-${si}`) || [];
                drawBox(x, y, colw, rowh, "#FFFFFF", "#3A3A3A", 1.0);

                const n = es.length;
                es.forEach((e, j) => {
                    const sw = colw / n;
                    const sx = x + j * sw;
                    drawBox(sx, y, sw, rowh, e.color, "#555555", 0.75);

                    const fsL = n === 1 ? 11.5 : (n === 2 ? 9.0 : 7.5);
                    const fsS = n === 1 ? 9.0 : (n === 2 ? 7.3 : 6.2);
                    const wc = n === 1 ? 24 : (n === 2 ? 14 : 9);
                    const yL = n === 1 ? 0.32 : (n === 2 ? 0.28 : 0.26);

                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillStyle = "#111111";
                    ctx.font = `bold ${fsL}px "DejaVu Sans", Arial, sans-serif`;
                    ctx.fillText(e.label, sx + sw / 2, y + rowh * yL);

                    const lines = wrapText(e.sub, wc).slice(0, 3);
                    const lineH = fsS * 1.18;
                    const startY = y + rowh * 0.65 - ((lines.length - 1) * lineH) / 2;
                    ctx.fillStyle = "#222222";
                    ctx.font = `${fsS}px "DejaVu Sans", Arial, sans-serif`;
                    lines.forEach((ln, li) => {
                        ctx.fillText(ln, sx + sw / 2, startY + li * lineH);
                    });
                });

                if (n > 1) {
                    const nhard = es.filter(e => e.hard).length;
                    ctx.strokeStyle = nhard >= 2 ? "#D0021B" : "#E08A00";
                    ctx.lineWidth = 2.6;
                    ctx.strokeRect(x + 1.8, y + 1.8, colw - 3.6, rowh - 3.6);
                }
            }
        });

        const ly = y0 + hdrh + 7 * rowh + 16;
        const lwItem = (W - 2 * x0) / ncolsLeg;
        legend.forEach((item, idx) => {
            const r = Math.floor(idx / ncolsLeg);
            const c = idx % ncolsLeg;
            const lx = x0 + c * lwItem;
            const yy = ly + r * legRowH;

            drawBox(lx + 4, yy + 3, 32, 26, item.color, "#444444", 0.8);
            ctx.textAlign = "left";
            ctx.textBaseline = "top";
            ctx.fillStyle = "#111111";
            ctx.font = 'bold 9.2px "DejaVu Sans", Arial, sans-serif';
            ctx.fillText(item.code, lx + 42, yy + 2);

            const nameLines = wrapText(item.name, 26).slice(0, 2);
            ctx.fillStyle = "#333333";
            ctx.font = '7.8px "DejaVu Sans", Arial, sans-serif';
            nameLines.forEach((ln, li) => {
                ctx.fillText(ln, lx + 42, yy + 15 + li * 10);
            });
        });

        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillStyle = "#666666";
        ctx.font = '8px "DejaVu Sans", Arial, sans-serif';
        ctx.fillText(`mallaspucv.github.io/horarioeie  •  Planificación Docente ${PERIODO_LABEL}`, x0, H - 8);

        ctx.restore();
    }

    // ===== 6. RENDERIZAR INTERFAZ COMPLETA =====
    function formatOptionSlots(opt) {
        const grouped = new Map();
        for (const b of opt.blocks) {
            const tag = b.isAyDictada ? "Ayudante" : (b.isIngAy ? "Ay. oblig." : (b.isAy ? "Ay" : (b.isLab ? "Lab" : "Cát")));
            const k = `${DAYS_SHORT[b.d]} ${SLOTS[b.si][0]}`;
            grouped.set(k, tag);
        }
        return [...grouped.entries()].map(([k, tag]) => `${k} (${tag})`).join(" · ");
    }

    function wouldHardClash(hardKeys, excludeCourseCode = null, excludeAyId = null) {
        for (const [code, selId] of selectedOptionIds.entries()) {
            if (code === excludeCourseCode) continue;
            const other = excelData.byCode.get(code)?.options.find(o => o.id === selId);
            if (!other) continue;
            for (const hk of hardKeys) {
                if (other.hardKeys.has(hk)) return true;
            }
        }
        for (const ayId of selectedAyudantiaIds) {
            if (ayId === excludeAyId) continue;
            const otherAy = excelData.ayudantiasById.get(ayId);
            if (!otherAy) continue;
            for (const hk of hardKeys) {
                if (otherAy.hardKeys.has(hk)) return true;
            }
        }
        return false;
    }

    function createCourseCard(courseMeta, offer, isOptativo = false) {
        const card = document.createElement("div");
        const isSel = selectedOptionIds.has(offer.code);
        card.className = `course-card ${isOptativo ? "opt" : courseCssClass(offer.code)}${isSel ? " has-selected" : ""}`;

        const header = document.createElement("div");
        header.className = "course-card-header";
        const displayName = courseMeta ? courseMeta.name : titleCaseEs(offer.nombre);
        const metaText = isOptativo
            ? "Optativo"
            : `S${courseMeta.sem} · ${courseMeta.credits} cr.`;

        header.innerHTML = `
            <div class="course-card-title">${offer.fmtCode} — ${displayName}</div>
            <div class="course-card-meta">${metaText}</div>
        `;
        card.appendChild(header);

        const list = document.createElement("div");
        list.className = "options-list";

        for (const opt of offer.options) {
            const isChecked = selectedOptionIds.get(offer.code) === opt.id;
            const clashes = wouldHardClash(opt.hardKeys, offer.code, null);

            const row = document.createElement("label");
            row.className = `option-row${isChecked ? " checked" : ""}${clashes ? " clash-warning" : ""}`;

            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.checked = isChecked;
            cb.addEventListener("change", () => {
                if (cb.checked) {
                    selectedOptionIds.set(offer.code, opt.id);
                } else {
                    selectedOptionIds.delete(offer.code);
                }
                saveScheduleMemory();
                renderAll();
            });

            const info = document.createElement("div");
            info.className = "option-info";
            const clashBadge = clashes ? `<span class="badge-clash">Choca</span>` : "";
            const profLine = opt.profs.length ? `<div class="option-prof">${titleCaseEs(opt.profs[0])}</div>` : "";

            info.innerHTML = `
                <div class="option-code">${opt.displayCode}${clashBadge}</div>
                <div class="option-slots">${formatOptionSlots(opt)}</div>
                ${profLine}
            `;

            row.appendChild(cb);
            row.appendChild(info);
            list.appendChild(row);
        }

        card.appendChild(list);
        return card;
    }

    function createAyudantiaCard(courseOffer, isApproved) {
        const card = document.createElement("div");
        const hasAnySelected = courseOffer.options.some(o => selectedAyudantiaIds.has(o.id));
        card.className = `course-card ayudante${hasAnySelected ? " has-selected" : ""}`;

        const malla = MALLAS[currentCareerId];
        let niceName = titleCaseEs(courseOffer.nombre);
        for (const sem of Object.values(malla.semesters)) {
            const found = sem.find(c => c.code === courseOffer.code);
            if (found) { niceName = found.name; break; }
        }

        const header = document.createElement("div");
        header.className = "course-card-header";
        header.innerHTML = `
            <div class="course-card-title">${courseOffer.fmtCode} — ${niceName}</div>
            <div class="course-card-meta">${isApproved ? '<span class="badge-approved">Aprobado</span>' : 'Excel'}</div>
        `;
        card.appendChild(header);

        const list = document.createElement("div");
        list.className = "options-list";

        for (const ay of courseOffer.options) {
            const isChecked = selectedAyudantiaIds.has(ay.id);
            const clashes = wouldHardClash(ay.hardKeys, null, ay.id);

            const row = document.createElement("label");
            row.className = `option-row${isChecked ? " checked-ayudante" : ""}${clashes ? " clash-warning" : ""}`;

            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.checked = isChecked;
            cb.addEventListener("change", () => {
                if (cb.checked) {
                    selectedAyudantiaIds.add(ay.id);
                } else {
                    selectedAyudantiaIds.delete(ay.id);
                }
                saveScheduleMemory();
                renderAll();
            });

            const info = document.createElement("div");
            info.className = "option-info";
            const clashBadge = clashes ? `<span class="badge-clash">Choca</span>` : "";
            const profLine = ay.profs.length ? `<div class="option-prof">Prof: ${titleCaseEs(ay.profs[0])}</div>` : "";

            info.innerHTML = `
                <div class="option-code">${ay.displayCode}${clashBadge}</div>
                <div class="option-slots">${formatOptionSlots(ay)}</div>
                ${profLine}
            `;

            row.appendChild(cb);
            row.appendChild(info);
            list.appendChild(row);
        }

        card.appendChild(list);
        return card;
    }

    function renderAyudantiasList() {
        if (!excelData || !currentProgress) return;
        const query = normText(ayudantiasSearch.value);
        const malla = MALLAS[currentCareerId];
        const mallaNameMap = new Map();
        for (const sem of Object.values(malla.semesters)) {
            sem.forEach(c => mallaNameMap.set(c.code, c.name));
        }

        const filtered = excelData.ayudantiaCourses.filter(c => {
            if (!query) return true;
            const hay = normText(`${c.code} ${c.fmtCode} ${c.nombre} ${mallaNameMap.get(c.code) || ""}`);
            return hay.includes(query);
        });

        filtered.sort((a, b) => {
            const aSel = a.options.some(o => selectedAyudantiaIds.has(o.id)) ? 0 : 1;
            const bSel = b.options.some(o => selectedAyudantiaIds.has(o.id)) ? 0 : 1;
            if (aSel !== bSel) return aSel - bSel;
            const aApp = currentProgress.approvedSet.has(a.code) ? 0 : 1;
            const bApp = currentProgress.approvedSet.has(b.code) ? 0 : 1;
            if (aApp !== bApp) return aApp - bApp;
            return a.code.localeCompare(b.code);
        });

        ayudantiasList.innerHTML = "";
        if (filtered.length === 0) {
            ayudantiasList.innerHTML = `<div class="empty-filter">No se encontraron ayudantías para esa búsqueda.</div>`;
            return;
        }
        for (const c of filtered) {
            ayudantiasList.appendChild(createAyudantiaCard(c, currentProgress.approvedSet.has(c.code)));
        }
    }

    function createOptativoTriggerCard() {
        const card = document.createElement("div");
        const isOpen = toggleOptativos.checked;
        card.className = `course-card opt${isOpen ? " has-selected" : ""}`;

        card.innerHTML = `
            <div class="course-card-header">
                <div class="course-card-title">OPT — Optativos EIE</div>
                <div class="course-card-meta">${excelData.optativos.length} en Excel</div>
            </div>
        `;

        const row = document.createElement("label");
        row.className = `option-row${isOpen ? " checked" : ""}`;

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = isOpen;
        cb.addEventListener("change", () => {
            toggleOptativos.checked = cb.checked;
            optativosPanel.classList.toggle("hidden", !cb.checked);
            if (cb.checked) {
                optativosPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
            renderAll();
        });

        const info = document.createElement("div");
        info.className = "option-info";
        info.innerHTML = `
            <div class="option-code">Ver todos los optativos del Excel</div>
            <div class="option-slots">Marca aquí para desplegar los ${excelData.optativos.length} optativos ofertados este semestre.</div>
        `;

        row.appendChild(cb);
        row.appendChild(info);
        card.appendChild(row);
        return card;
    }

    function renderAll() {
        if (!currentCareerId || !excelData || !currentProgress) return;

        const malla = MALLAS[currentCareerId];
        const selectedOpts = getSelectedOptions();
        const selectedAys = getSelectedAyudantias();
        const gridData = buildGridAndClashes(selectedOpts, selectedAys);

        drawScheduleCanvas(gridData);

        const mallaCourseMap = new Map();
        for (const sem of Object.values(malla.semesters)) {
            sem.forEach(c => mallaCourseMap.set(c.code, c));
        }
        let totalCredits = 0;
        selectedOpts.forEach(o => {
            totalCredits += mallaCourseMap.get(o.code)?.credits || 4;
        });
        const ayText = selectedAys.length > 0 ? ` · ${selectedAys.length} ayudantía(s)` : "";
        selectionSummary.textContent = `${selectedOpts.length} ramos · ${totalCredits} créditos aprox.${ayText}`;

        alertsContainer.innerHTML = "";
        if (gridData.hardClashes.length > 0 || gridData.softClashes.length > 0) {
            alertsContainer.classList.remove("hidden");
            gridData.hardClashes.forEach(msg => {
                const div = document.createElement("div");
                div.className = "alert-hard";
                div.textContent = msg;
                alertsContainer.appendChild(div);
            });
            gridData.softClashes.forEach(msg => {
                const div = document.createElement("div");
                div.className = "alert-soft";
                div.textContent = msg;
                alertsContainer.appendChild(div);
            });
        } else {
            alertsContainer.classList.add("hidden");
        }

        unlockedList.innerHTML = "";
        const offeredUnlocked = [];
        const notOffered = [];

        for (const c of currentProgress.unlockedCourses) {
            if (c.code.startsWith("FOFU")) continue;
            if (excelData.byCode.has(c.code)) {
                offeredUnlocked.push(c);
            } else {
                notOffered.push(c);
            }
        }

        offeredUnlocked.sort((a, b) => a.sem - b.sem || a.code.localeCompare(b.code));
        for (const c of offeredUnlocked) {
            unlockedList.appendChild(createCourseCard(c, excelData.byCode.get(c.code), false));
        }

        if (!currentProgress.isFirstSemesterOnly && excelData.optativos.length > 0) {
            unlockedList.appendChild(createOptativoTriggerCard());
        }

        if (quickToggles) {
            quickToggles.classList.toggle("hidden", currentProgress.isFirstSemesterOnly);
        }

        if (currentProgress.isFirstSemesterOnly) {
            toggleOptativos.checked = false;
            toggleAyudantias.checked = false;
            optativosPanel.classList.add("hidden");
            ayudantiasPanel.classList.add("hidden");
        } else {
            optativosList.innerHTML = "";
            for (const optOffer of excelData.optativos) {
                optativosList.appendChild(createCourseCard(null, optOffer, true));
            }
            toggleOptativosLabel.textContent = `Optativos del Excel (${excelData.optativos.length})`;
            optativosHint.textContent = currentProgress.hasOptUnlocked
                ? "Tienes optativos desbloqueados en tu malla."
                : "Mostrando todos los optativos ofertados este semestre.";

            toggleAyudantiasLabel.textContent = selectedAys.length > 0
                ? `Soy ayudante (${selectedAys.length} marcadas)`
                : "Soy ayudante (bloque verde)";
            renderAyudantiasList();
        }

        if (notOffered.length > 0) {
            notOfferedBox.classList.remove("hidden");
            const txt = notOffered.map(c => `${formatCode(c.code)} (${c.name})`).join(", ");
            notOfferedBox.innerHTML = `<strong>Ramos desbloqueados no ofertados en esta Planificación (${PERIODO_LABEL}):</strong> ${txt}`;
        } else {
            notOfferedBox.classList.add("hidden");
        }
    }

    function selectCareer(careerId) {
        currentCareerId = careerId;

        if (!careerId || !MALLAS[careerId]) {
            backMallaLink.classList.add("hidden");
            statusBar.classList.add("hidden");
            alertsContainer.classList.add("hidden");
            previewSection.classList.add("hidden");
            coursesSection.classList.add("hidden");
            emptyState.classList.remove("hidden");
            emptyMessage.textContent = "Selecciona tu carrera arriba para leer tu avance y generar tu horario automáticamente.";
            btnAuto.disabled = true;
            btnClear.disabled = true;
            btnDownloadPng.disabled = true;
            return;
        }

        const malla = MALLAS[careerId];
        backMallaLink.href = malla.urlMalla;
        backMallaLink.classList.remove("hidden");

        currentProgress = readLocalProgress(careerId);
        const fingerprint = getMallaFingerprint(currentProgress);
        const memory = loadScheduleMemory(careerId, fingerprint, currentProgress);

        let memoryNote = "";
        if (memory.status === "restored") {
            selectedOptionIds = memory.selectedOptions;
            selectedAyudantiaIds = memory.selectedAyudantias;
            memoryNote = " · Horario guardado restaurado";
        } else {
            selectedAyudantiaIds.clear();
            selectedOptionIds = computeOptimalSchedule();
            saveScheduleMemory();
            if (memory.status === "reset") {
                memoryNote = " · Cambios detectados en tu malla: horario recalculado automáticamente";
            }
        }

        const newUrl = new URL(window.location.href);
        newUrl.searchParams.set("carrera", careerId);
        window.history.replaceState({}, "", newUrl);

        statusBar.classList.remove("hidden");
        const avisoSinAvance = currentProgress.isFirstSemesterOnly
            ? " · Sin ramos marcados en tu malla: mostrando solo los 5 ramos de 1° semestre."
            : "";
        statusBar.innerHTML = `
            <div>
                <strong>${malla.nombre}:</strong>
                ${currentProgress.approvedSet.size} / ${currentProgress.allCoursesCount} ramos aprobados ·
                ${currentProgress.unlockedCourses.length} desbloqueados ·
                Práctica: ${currentProgress.practicaAprobada ? "Sí" : "No"}${memoryNote}${avisoSinAvance}
            </div>
        `;

        emptyState.classList.add("hidden");
        previewSection.classList.remove("hidden");
        coursesSection.classList.remove("hidden");
        btnAuto.disabled = false;
        btnClear.disabled = false;
        btnDownloadPng.disabled = false;

        renderAll();
    }

    // ===== EVENTOS =====
    careerSelect.addEventListener("change", () => {
        selectCareer(careerSelect.value);
    });

    btnAuto.addEventListener("click", () => {
        if (!currentCareerId) return;
        selectedOptionIds = computeOptimalSchedule();
        saveScheduleMemory();
        renderAll();
    });

    btnClear.addEventListener("click", () => {
        selectedOptionIds.clear();
        selectedAyudantiaIds.clear();
        saveScheduleMemory();
        renderAll();
    });

    toggleOptativos.addEventListener("change", () => {
        optativosPanel.classList.toggle("hidden", !toggleOptativos.checked);
        renderAll();
    });

    toggleAyudantias.addEventListener("change", () => {
        ayudantiasPanel.classList.toggle("hidden", !toggleAyudantias.checked);
        if (toggleAyudantias.checked) {
            renderAyudantiasList();
        }
    });

    ayudantiasSearch.addEventListener("input", () => {
        renderAyudantiasList();
    });

    btnDownloadPng.addEventListener("click", () => {
        if (!currentCareerId) return;
        const link = document.createElement("a");
        link.download = `horario_${currentCareerId}_${PERIODO_LABEL}.png`;
        link.href = canvas.toDataURL("image/png");
        document.body.appendChild(link);
        link.click();
        link.remove();
    });

    // Si el usuario modifica la malla en otra pestaña, detectar el cambio al instante
    window.addEventListener("storage", (e) => {
        if (!currentCareerId || !e.key) return;
        const malla = MALLAS[currentCareerId];
        if (malla.storageKeys.includes(e.key) || malla.practicaKeys.includes(e.key)) {
            selectCareer(currentCareerId);
        }
    });

    // ===== INICIO =====
    async function init() {
        try {
            excelData = await loadExcel();
            const params = new URLSearchParams(window.location.search);
            const paramCareer = (params.get("carrera") || "").toLowerCase();
            if (MALLAS[paramCareer]) {
                careerSelect.value = paramCareer;
                selectCareer(paramCareer);
            } else {
                emptyMessage.textContent = "Planificación Docente cargada. Selecciona tu carrera arriba para generar tu horario.";
            }
        } catch (err) {
            emptyMessage.textContent = `Error al cargar la Planificación Docente: ${err.message}`;
        }
    }

    init();
})();
