(() => {
    'use strict';

    const DEFAULT_SUPABASE_URL = 'https://bbskvjxrutsrznwcrlmi.supabase.co';
    const DEFAULT_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJic2t2anhydXRzcnpud2NybG1pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMwMzIwMDIsImV4cCI6MjEwODYwODAwMn0.l_nFrRcMWn6LDzyI8AJEoc1_J33hAePmNbXTDolVvxU';
    const SB_APP_NAME = 'gym_tracker_data';
    const LOCAL_STORAGE_KEY = 'gym_tracker_data_v1';
    const ACTIVE_SESSION_KEY = 'gym_active_session_v1';

    const EXERCISE_CATALOG = [
        { name: 'Panca Piana Bilanciere', muscle: 'Petto', type: 'Bilanciere' },
        { name: 'Panca Inclinata Manubri', muscle: 'Petto', type: 'Manubri' },
        { name: 'Croci ai Cavi', muscle: 'Petto', type: 'Cavi' },
        { name: 'Chest Press', muscle: 'Petto', type: 'Macchina' },
        { name: 'Dip alle Parallele', muscle: 'Petto', type: 'Corpo libero' },
        { name: 'Piegamenti (Push-up)', muscle: 'Petto', type: 'Corpo libero' },
        { name: 'Lat Machine Presa Larga', muscle: 'Dorso', type: 'Cavi' },
        { name: 'Trazioni alla Sbarra', muscle: 'Dorso', type: 'Corpo libero' },
        { name: 'Rematore Bilanciere', muscle: 'Dorso', type: 'Bilanciere' },
        { name: 'Rematore Manubrio', muscle: 'Dorso', type: 'Manubri' },
        { name: 'Pulley Basso', muscle: 'Dorso', type: 'Cavi' },
        { name: 'Military Press Bilanciere', muscle: 'Spalle', type: 'Bilanciere' },
        { name: 'Lento Avanti Manubri', muscle: 'Spalle', type: 'Manubri' },
        { name: 'Alzate Laterali Manubri', muscle: 'Spalle', type: 'Manubri' },
        { name: 'Face Pull ai Cavi', muscle: 'Spalle', type: 'Cavi' },
        { name: 'Squat Bilanciere', muscle: 'Gambe', type: 'Bilanciere' },
        { name: 'Leg Press 45°', muscle: 'Gambe', type: 'Macchina' },
        { name: 'Stacco Rumeno (RDL)', muscle: 'Gambe', type: 'Bilanciere' },
        { name: 'Affondi Manubri', muscle: 'Gambe', type: 'Manubri' },
        { name: 'Leg Extension', muscle: 'Gambe', type: 'Macchina' },
        { name: 'Leg Curl Sdraiato', muscle: 'Gambe', type: 'Macchina' },
        { name: 'Calf Raise in Piedi', muscle: 'Gambe', type: 'Macchina' },
        { name: 'Stacco da Terra (Deadlift)', muscle: 'Dorso', type: 'Bilanciere' },
        { name: 'Curl Bilanciere EZ', muscle: 'Bicipiti', type: 'Bilanciere' },
        { name: 'Curl Manubri Alternato', muscle: 'Bicipiti', type: 'Manubri' },
        { name: 'Hammer Curl', muscle: 'Bicipiti', type: 'Manubri' },
        { name: 'Pushdown Cavi Corda', muscle: 'Tricipiti', type: 'Cavi' },
        { name: 'French Press Bilanciere EZ', muscle: 'Tricipiti', type: 'Bilanciere' },
        { name: 'Plank', muscle: 'Addome / Core', type: 'Corpo libero' },
        { name: 'Crunch ai Cavi', muscle: 'Addome / Core', type: 'Cavi' },
        { name: 'Leg Raise alla Sbarra', muscle: 'Addome / Core', type: 'Corpo libero' }
    ];

    const ROUTINE_COLORS = {
        emerald: { label: 'Smeraldo', grad: 'linear-gradient(135deg, #10b981 0%, #065f46 100%)', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30', dot: '#10b981' },
        indigo:  { label: 'Indaco',   grad: 'linear-gradient(135deg, #6366f1 0%, #312e81 100%)', badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30', dot: '#6366f1' },
        amber:   { label: 'Ambra',    grad: 'linear-gradient(135deg, #f59e0b 0%, #92400e 100%)', badge: 'bg-amber-500/15 text-amber-300 border-amber-400/30', dot: '#f59e0b' },
        rose:    { label: 'Rosso',    grad: 'linear-gradient(135deg, #f43f5e 0%, #881337 100%)', badge: 'bg-rose-500/15 text-rose-300 border-rose-400/30', dot: '#f43f5e' },
        sky:     { label: 'Ciano',    grad: 'linear-gradient(135deg, #0ea5e9 0%, #0c4a6e 100%)', badge: 'bg-sky-500/15 text-sky-300 border-sky-400/30', dot: '#0ea5e9' },
        violet:  { label: 'Viola',    grad: 'linear-gradient(135deg, #8b5cf6 0%, #4c1d95 100%)', badge: 'bg-violet-500/15 text-violet-300 border-violet-400/30', dot: '#8b5cf6' }
    };

    function uid(prefix = 'id') {
        return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    }

    function createStarterData() {
        const now = new Date().toISOString();
        return {
            version: 1,
            updatedAt: now,
            bodyWeightGoal: null,
            settings: {
                autoStartTimer: true,
                soundEnabled: true,
                backgroundKeepAlive: true,
                wakeLock: true,
                theme: 'dark'
            },
            routines: [
                {
                    id: 'rt_push_starter',
                    name: 'Scheda A — Spinta (Petto, Spalle, Tricipiti)',
                    color: 'emerald',
                    scheduleNote: 'Giorno 1 · Forza & Ipertrofia',
                    notes: 'Riscaldamento 5-8 min + 2 serie di avvicinamento sul primo esercizio.',
                    exercises: [
                        { id: 'ex_1', name: 'Panca Piana Bilanciere', muscle: 'Petto', type: 'Bilanciere', sets: 4, reps: '6-8', weight: 60, restSeconds: 120, notes: 'Scapole addotte, fermo leggero al petto' },
                        { id: 'ex_2', name: 'Panca Inclinata Manubri', muscle: 'Petto', type: 'Manubri', sets: 3, reps: '8-10', weight: 22, restSeconds: 90, notes: 'Panca a 30°' },
                        { id: 'ex_3', name: 'Lento Avanti Manubri', muscle: 'Spalle', type: 'Manubri', sets: 3, reps: '8-10', weight: 16, restSeconds: 90, notes: 'Schiena ben appoggiata' },
                        { id: 'ex_4', name: 'Alzate Laterali Manubri', muscle: 'Spalle', type: 'Manubri', sets: 4, reps: '12-15', weight: 8, restSeconds: 60, notes: 'Movimento controllato, no slancio' },
                        { id: 'ex_5', name: 'Pushdown Cavi Corda', muscle: 'Tricipiti', type: 'Cavi', sets: 3, reps: '10-12', weight: 20, restSeconds: 60, notes: 'Apri bene la corda in basso' }
                    ]
                },
                {
                    id: 'rt_pull_starter',
                    name: 'Scheda B — Trazione (Dorso, Bicipiti)',
                    color: 'indigo',
                    scheduleNote: 'Giorno 2 · Tirata',
                    notes: 'Focus sulla contrazione dorsale senza tirare di braccia.',
                    exercises: [
                        { id: 'ex_6', name: 'Lat Machine Presa Larga', muscle: 'Dorso', type: 'Cavi', sets: 4, reps: '8-10', weight: 55, restSeconds: 90, notes: 'Porta la sbarra al petto alto' },
                        { id: 'ex_7', name: 'Rematore Manubrio', muscle: 'Dorso', type: 'Manubri', sets: 3, reps: '8-10', weight: 24, restSeconds: 90, notes: 'Per lato' },
                        { id: 'ex_8', name: 'Pulley Basso', muscle: 'Dorso', type: 'Cavi', sets: 3, reps: '10-12', weight: 45, restSeconds: 75, notes: 'Pausa 1s in contrazione' },
                        { id: 'ex_9', name: 'Face Pull ai Cavi', muscle: 'Spalle', type: 'Cavi', sets: 3, reps: '15', weight: 15, restSeconds: 60, notes: 'Deltoidi posteriori e salute spalle' },
                        { id: 'ex_10', name: 'Curl Manubri Alternato', muscle: 'Bicipiti', type: 'Manubri', sets: 3, reps: '10-12', weight: 12, restSeconds: 60, notes: 'Gomiti fermi ai fianchi' }
                    ]
                },
                {
                    id: 'rt_legs_starter',
                    name: 'Scheda C — Gambe & Core',
                    color: 'amber',
                    scheduleNote: 'Giorno 3 · Lower Body',
                    notes: 'Cura la profondità e il controllo eccentrico.',
                    exercises: [
                        { id: 'ex_11', name: 'Squat Bilanciere', muscle: 'Gambe', type: 'Bilanciere', sets: 4, reps: '6-8', weight: 70, restSeconds: 150, notes: 'Core compatto prima di scendere' },
                        { id: 'ex_12', name: 'Leg Press 45°', muscle: 'Gambe', type: 'Macchina', sets: 3, reps: '10-12', weight: 120, restSeconds: 90, notes: 'Non bloccare le ginocchia in estensione' },
                        { id: 'ex_13', name: 'Stacco Rumeno (RDL)', muscle: 'Gambe', type: 'Bilanciere', sets: 3, reps: '8-10', weight: 60, restSeconds: 120, notes: 'Senti allungamento femorali' },
                        { id: 'ex_14', name: 'Leg Curl Sdraiato', muscle: 'Gambe', type: 'Macchina', sets: 3, reps: '12', weight: 35, restSeconds: 60, notes: '' },
                        { id: 'ex_15', name: 'Plank', muscle: 'Addome / Core', type: 'Corpo libero', sets: 3, reps: '45s', weight: 0, restSeconds: 60, notes: 'Addome e glutei contratti' }
                    ]
                }
            ],
            sessions: [],
            bodyWeights: [],
            gymNotes: [
                {
                    id: 'note_starter_1',
                    title: 'Obiettivi & Regole Progressione',
                    tag: 'Obiettivi',
                    content: 'Quando riesco a completare tutte le serie al limite superiore delle ripetizioni con buona tecnica, aumento il carico di 1-2.5 kg la sessione successiva.',
                    updatedAt: now
                }
            ]
        };
    }

    function normalizeExercise(ex) {
        return {
            id: ex.id || uid('ex'),
            name: String(ex.name || 'Esercizio').trim(),
            muscle: String(ex.muscle || 'Altro'),
            type: String(ex.type || 'Bilanciere'),
            sets: Math.max(1, parseInt(ex.sets, 10) || 3),
            reps: String(ex.reps || '10').trim(),
            weight: Math.max(0, parseFloat(ex.weight) || 0),
            restSeconds: Math.max(0, parseInt(ex.restSeconds, 10) || 90),
            notes: String(ex.notes || '')
        };
    }

    function normalizeData(raw) {
        const base = createStarterData();
        if (!raw || typeof raw !== 'object') return base;

        const settings = {
            ...base.settings,
            ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {})
        };

        const routines = Array.isArray(raw.routines)
            ? raw.routines.map(r => ({
                id: r.id || uid('rt'),
                name: String(r.name || 'Scheda').trim(),
                color: ROUTINE_COLORS[r.color] ? r.color : 'emerald',
                scheduleNote: String(r.scheduleNote || ''),
                notes: String(r.notes || ''),
                exercises: Array.isArray(r.exercises) ? r.exercises.map(normalizeExercise) : []
            }))
            : base.routines;

        const sessions = Array.isArray(raw.sessions)
            ? raw.sessions.map(s => ({
                id: s.id || uid('ses'),
                routineId: s.routineId || null,
                routineName: String(s.routineName || 'Sessione Libera'),
                date: s.date || new Date().toISOString(),
                durationSeconds: Math.max(0, parseInt(s.durationSeconds, 10) || 0),
                notes: String(s.notes || ''),
                exercises: Array.isArray(s.exercises) ? s.exercises.map(ex => ({
                    id: ex.id || uid('wex'),
                    templateExerciseId: ex.templateExerciseId || null,
                    name: String(ex.name || 'Esercizio'),
                    muscle: String(ex.muscle || 'Altro'),
                    type: String(ex.type || 'Bilanciere'),
                    restSeconds: Math.max(0, parseInt(ex.restSeconds, 10) || 90),
                    targetReps: String(ex.targetReps || '10'),
                    targetWeight: Math.max(0, parseFloat(ex.targetWeight) || 0),
                    notes: String(ex.notes || ''),
                    completed: Boolean(ex.completed),
                    sets: Array.isArray(ex.sets) ? ex.sets.map(st => ({
                        weight: Math.max(0, parseFloat(st.weight) || 0),
                        reps: String(st.reps ?? '').trim(),
                        done: Boolean(st.done)
                    })) : []
                })) : []
            }))
            : [];

        const bodyWeights = Array.isArray(raw.bodyWeights)
            ? raw.bodyWeights
                .filter(b => b && b.date && !isNaN(parseFloat(b.weight)))
                .map(b => ({
                    id: b.id || uid('bw'),
                    date: String(b.date).slice(0, 10),
                    weight: parseFloat(b.weight),
                    bodyFat: b.bodyFat !== null && b.bodyFat !== undefined && b.bodyFat !== '' ? parseFloat(b.bodyFat) : null,
                    note: String(b.note || '')
                }))
                .sort((a, b) => a.date.localeCompare(b.date))
            : [];

        const gymNotes = Array.isArray(raw.gymNotes)
            ? raw.gymNotes.map(n => ({
                id: n.id || uid('gn'),
                title: String(n.title || 'Appunto'),
                tag: String(n.tag || 'Generale'),
                content: String(n.content || ''),
                updatedAt: n.updatedAt || new Date().toISOString()
            }))
            : base.gymNotes;

        return {
            version: 1,
            updatedAt: raw.updatedAt || new Date().toISOString(),
            bodyWeightGoal: raw.bodyWeightGoal !== null && raw.bodyWeightGoal !== undefined && raw.bodyWeightGoal !== '' ? parseFloat(raw.bodyWeightGoal) : null,
            settings,
            routines,
            sessions,
            bodyWeights,
            gymNotes
        };
    }

    function getSupabaseCreds() {
        return {
            url: localStorage.getItem('hub_supabase_url') || DEFAULT_SUPABASE_URL,
            key: localStorage.getItem('hub_anon_key') || DEFAULT_ANON_KEY
        };
    }

    function loadLocalData() {
        try {
            const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (!raw) {
                const starter = createStarterData();
                localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(starter));
                return starter;
            }
            return normalizeData(JSON.parse(raw));
        } catch (e) {
            console.warn('Errore caricamento locale GymHub:', e);
            return createStarterData();
        }
    }

    let saveDebounce = null;
    let onSyncStatusChange = null;

    function notifySync(status, text) {
        if (typeof onSyncStatusChange === 'function') {
            onSyncStatusChange(status, text);
        }
    }

    function saveLocalOnly(data) {
        data.updatedAt = new Date().toISOString();
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
    }

    async function pushToSupabase(data, silent = true) {
        const { url, key } = getSupabaseCreds();
        if (!url || !key) {
            notifySync('offline', 'Locale');
            return false;
        }
        notifySync('syncing', 'Salvataggio...');
        try {
            const res = await fetch(`${url}/rest/v1/app_states`, {
                method: 'POST',
                headers: {
                    'apikey': key,
                    'Authorization': `Bearer ${key}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'resolution=merge-duplicates'
                },
                body: JSON.stringify({
                    app_name: SB_APP_NAME,
                    data
                })
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            notifySync('synced', 'Sincronizzato');
            return true;
        } catch (err) {
            console.warn('Supabase push error:', err);
            notifySync('offline', 'Solo locale');
            if (!silent && typeof window.showToast === 'function') {
                window.showToast('Salvato in locale (cloud non raggiungibile).', 'warning');
            }
            return false;
        }
    }

    function persistData(data, immediateCloud = false) {
        saveLocalOnly(data);
        clearTimeout(saveDebounce);
        if (immediateCloud) {
            return pushToSupabase(data, false);
        }
        notifySync('pending', 'In attesa...');
        saveDebounce = setTimeout(() => {
            pushToSupabase(data, true);
        }, 700);
        return Promise.resolve(true);
    }

    async function pullFromSupabase(currentLocal, forceShowToast = false) {
        const { url, key } = getSupabaseCreds();
        if (!url || !key) {
            notifySync('offline', 'Locale');
            return currentLocal;
        }
        notifySync('syncing', 'Sync...');
        try {
            const res = await fetch(`${url}/rest/v1/app_states?app_name=eq.${SB_APP_NAME}&select=data`, {
                headers: {
                    'apikey': key,
                    'Authorization': `Bearer ${key}`
                },
                cache: 'no-store'
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const rows = await res.json();
            if (rows && rows.length > 0 && rows[0].data) {
                const remote = normalizeData(rows[0].data);
                const localTs = Date.parse(currentLocal.updatedAt || 0) || 0;
                const remoteTs = Date.parse(remote.updatedAt || 0) || 0;
                const hasLocalCustomData = (currentLocal.sessions && currentLocal.sessions.length > 0) ||
                    (currentLocal.bodyWeights && currentLocal.bodyWeights.length > 0);

                if (remoteTs >= localTs || !hasLocalCustomData) {
                    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(remote));
                    notifySync('synced', 'Sincronizzato');
                    if (forceShowToast && typeof window.showToast === 'function') {
                        window.showToast('Dati sincronizzati dal cloud!', 'success');
                    }
                    return remote;
                } else {
                    await pushToSupabase(currentLocal, true);
                    if (forceShowToast && typeof window.showToast === 'function') {
                        window.showToast('Dati locali più recenti inviati al cloud!', 'success');
                    }
                    return currentLocal;
                }
            } else {
                await pushToSupabase(currentLocal, true);
                notifySync('synced', 'Sincronizzato');
                return currentLocal;
            }
        } catch (err) {
            console.warn('Supabase pull error:', err);
            notifySync('offline', 'Locale');
            if (forceShowToast && typeof window.showToast === 'function') {
                window.showToast('Cloud non raggiungibile: modalità offline attiva.', 'warning');
            }
            return currentLocal;
        }
    }

    // --- Active Workout Session Draft ---
    function loadActiveSession() {
        try {
            const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }

    function saveActiveSession(session) {
        if (!session) {
            localStorage.removeItem(ACTIVE_SESSION_KEY);
            return;
        }
        localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
    }

    // --- Performance & Analytics Helpers ---
    function normExName(name) {
        return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
    }

    function parseNumericReps(repsStr) {
        const str = String(repsStr || '').trim();
        const match = str.match(/\d+/);
        return match ? parseInt(match[0], 10) : 0;
    }

    function getLastExercisePerformance(sessions, exerciseName, excludeSessionId = null) {
        const target = normExName(exerciseName);
        if (!target) return null;
        const sorted = [...(sessions || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
        for (const ses of sorted) {
            if (excludeSessionId && ses.id === excludeSessionId) continue;
            const found = (ses.exercises || []).find(ex => normExName(ex.name) === target);
            if (!found) continue;
            const doneSets = (found.sets || []).filter(s => s.done);
            const setsToUse = doneSets.length > 0 ? doneSets : (found.sets || []);
            if (setsToUse.length === 0) continue;
            const maxWeight = Math.max(...setsToUse.map(s => parseFloat(s.weight) || 0));
            const bestSet = setsToUse.reduce((best, cur) => {
                const cw = parseFloat(cur.weight) || 0;
                const bw = parseFloat(best.weight) || 0;
                return cw >= bw ? cur : best;
            }, setsToUse[0]);
            return {
                date: ses.date,
                sets: setsToUse,
                maxWeight,
                bestWeight: parseFloat(bestSet.weight) || 0,
                bestReps: bestSet.reps || '',
                notes: found.notes || ''
            };
        }
        return null;
    }

    function getExerciseHistoryPoints(sessions, exerciseName) {
        const target = normExName(exerciseName);
        if (!target) return [];
        const sorted = [...(sessions || [])].sort((a, b) => new Date(a.date) - new Date(b.date));
        const points = [];
        for (const ses of sorted) {
            const found = (ses.exercises || []).find(ex => normExName(ex.name) === target);
            if (!found) continue;
            const doneSets = (found.sets || []).filter(s => s.done);
            const sets = doneSets.length > 0 ? doneSets : (found.sets || []);
            if (sets.length === 0) continue;
            let maxWeight = 0;
            let best1RM = 0;
            let volume = 0;
            for (const st of sets) {
                const w = parseFloat(st.weight) || 0;
                const r = parseNumericReps(st.reps);
                if (w > maxWeight) maxWeight = w;
                if (w > 0 && r > 0) {
                    const est = r === 1 ? w : w * (1 + r / 30);
                    if (est > best1RM) best1RM = est;
                }
                volume += w * r;
            }
            points.push({
                date: ses.date,
                maxWeight,
                est1RM: Math.round(best1RM * 10) / 10,
                volume: Math.round(volume),
                setsCount: sets.length
            });
        }
        return points;
    }

    function calculateSessionVolume(session) {
        let vol = 0;
        let doneSets = 0;
        let totalSets = 0;
        for (const ex of (session.exercises || [])) {
            for (const st of (ex.sets || [])) {
                totalSets++;
                if (st.done) {
                    doneSets++;
                    const w = parseFloat(st.weight) || 0;
                    const r = parseNumericReps(st.reps);
                    vol += w * r;
                }
            }
        }
        return { volume: Math.round(vol), doneSets, totalSets };
    }

    function getAllExerciseNames(data) {
        const set = new Set();
        (data.routines || []).forEach(r => (r.exercises || []).forEach(e => set.add(e.name)));
        (data.sessions || []).forEach(s => (s.exercises || []).forEach(e => set.add(e.name)));
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }

    // --- CODE SNIPPET PARSER & APPLIER ---
    function cleanSnippetText(rawText) {
        let txt = String(rawText || '').trim();
        // Strip markdown code fences if pasted directly from chat
        txt = txt.replace(/^```(?:json|javascript|js|ts)?\s*\r?\n?/i, '').replace(/\r?\n?```\s*$/i, '').trim();
        // Strip optional variable assignment like "const schede = " or "let data = "
        txt = txt.replace(/^(?:const|let|var)\s+[a-zA-Z_$][\w$]*\s*=\s*/i, '').trim();
        // Strip trailing semicolon
        txt = txt.replace(/;\s*$/, '').trim();
        // Remove trailing commas before } or ]
        txt = txt.replace(/,\s*([}\]])/g, '$1');
        return txt;
    }

    function normalizeSnippetExercise(raw) {
        const ex = raw && typeof raw === 'object' ? raw : {};
        return normalizeExercise({
            id: ex.id || uid('ex'),
            name: ex.name || ex.nome || 'Esercizio',
            muscle: ex.muscle || ex.muscolo || ex.gruppo || 'Altro',
            type: ex.type || ex.tipo || ex.attrezzo || 'Bilanciere',
            sets: ex.sets ?? ex.serie ?? 3,
            reps: ex.reps ?? ex.ripetizioni ?? '10',
            weight: ex.weight ?? ex.kg ?? ex.carico ?? 0,
            restSeconds: ex.restSeconds ?? ex.rest ?? ex.riposo ?? 90,
            notes: ex.notes ?? ex.note ?? ''
        });
    }

    function normalizeSnippetRoutine(raw) {
        const r = raw && typeof raw === 'object' ? raw : {};
        const exList = Array.isArray(r.exercises || r.esercizi) ? (r.exercises || r.esercizi) : [];
        return {
            id: r.id || uid('rt'),
            name: String(r.name || r.nome || 'Nuova Scheda').trim(),
            color: ROUTINE_COLORS[r.color] ? r.color : 'emerald',
            scheduleNote: String(r.scheduleNote || r.schedule || r.giorno || '').trim(),
            notes: String(r.notes || r.note || '').trim(),
            exercises: exList.map(normalizeSnippetExercise)
        };
    }

    function parseSnippet(rawText) {
        const cleaned = cleanSnippetText(rawText);
        if (!cleaned) {
            return { ok: false, error: 'Incolla uno snippet JSON valido.' };
        }

        let parsed;
        try {
            parsed = JSON.parse(cleaned);
        } catch (err) {
            return { ok: false, error: `Sintassi JSON non valida: ${err.message}` };
        }

        let snippet;
        if (Array.isArray(parsed)) {
            snippet = { mode: 'merge', routines: parsed.map(normalizeSnippetRoutine) };
        } else if (parsed && typeof parsed === 'object') {
            if (!parsed.mode && !parsed.routines && !parsed.bodyWeights && !parsed.gymNotes && !parsed.sessions && !parsed.deleteRoutines && (parsed.name || parsed.nome) && Array.isArray(parsed.exercises || parsed.esercizi)) {
                snippet = { mode: 'merge', routines: [normalizeSnippetRoutine(parsed)] };
            } else {
                snippet = {
                    mode: ['merge', 'replace_routines', 'add_routines', 'patch_routine', 'full_restore'].includes(parsed.mode)
                        ? parsed.mode
                        : 'merge',
                    targetName: parsed.targetName ? String(parsed.targetName).trim() : null,
                    targetId: parsed.targetId ? String(parsed.targetId).trim() : null,
                    routines: Array.isArray(parsed.routines) ? parsed.routines.map(normalizeSnippetRoutine) : null,
                    deleteRoutines: Array.isArray(parsed.deleteRoutines) ? parsed.deleteRoutines.map(String) : null,
                    bodyWeights: Array.isArray(parsed.bodyWeights) ? parsed.bodyWeights : null,
                    bodyWeightGoal: parsed.bodyWeightGoal !== undefined ? parsed.bodyWeightGoal : undefined,
                    gymNotes: Array.isArray(parsed.gymNotes) ? parsed.gymNotes : null,
                    sessions: Array.isArray(parsed.sessions) ? parsed.sessions : null
                };
            }
        } else {
            return { ok: false, error: 'Lo snippet deve essere un oggetto JSON o una lista di schede.' };
        }

        const summary = [];
        const modeLabels = {
            merge: 'Aggiorna / Aggiungi senza cancellare lo storico',
            replace_routines: 'Sostituisci tutte le schede (storico mantenuto)',
            add_routines: 'Aggiungi nuove schede in coda',
            patch_routine: 'Modifica scheda specifica',
            full_restore: 'Ripristino completo dataset'
        };
        summary.push(`Modalità: ${modeLabels[snippet.mode]}`);

        if (snippet.routines) {
            const totalEx = snippet.routines.reduce((acc, r) => acc + r.exercises.length, 0);
            summary.push(`Schede: ${snippet.routines.length} (${totalEx} esercizi totali) — ${snippet.routines.map(r => r.name).join(', ')}`);
        }
        if (snippet.deleteRoutines?.length) {
            summary.push(`Rimozione schede: ${snippet.deleteRoutines.join(', ')}`);
        }
        if (snippet.bodyWeights?.length) {
            summary.push(`Misure peso corporeo: +${snippet.bodyWeights.length}`);
        }
        if (snippet.bodyWeightGoal !== undefined) {
            summary.push(`Obiettivo peso: ${snippet.bodyWeightGoal === null ? 'rimosso' : snippet.bodyWeightGoal + ' kg'}`);
        }
        if (snippet.gymNotes?.length) {
            summary.push(`Appunti palestra: +${snippet.gymNotes.length}`);
        }
        if (snippet.sessions?.length) {
            summary.push(`Sessioni storico: +${snippet.sessions.length}`);
        }

        return { ok: true, snippet, summary };
    }

    function applySnippet(currentData, snippet) {
        const next = JSON.parse(JSON.stringify(currentData));

        if (snippet.mode === 'full_restore') {
            return normalizeData({ ...next, ...snippet });
        }

        if (snippet.routines) {
            if (snippet.mode === 'replace_routines') {
                next.routines = snippet.routines;
            } else if (snippet.mode === 'add_routines') {
                next.routines = [...(next.routines || []), ...snippet.routines];
            } else if (snippet.mode === 'patch_routine') {
                const incoming = snippet.routines[0];
                if (incoming) {
                    const targetKey = normExName(snippet.targetName || incoming.name);
                    const idx = (next.routines || []).findIndex(r =>
                        (snippet.targetId && r.id === snippet.targetId) || normExName(r.name) === targetKey
                    );
                    if (idx >= 0) {
                        next.routines[idx] = { ...incoming, id: next.routines[idx].id };
                    } else {
                        next.routines.push(incoming);
                    }
                }
            } else {
                // merge by id or normalized name
                next.routines = next.routines || [];
                for (const inc of snippet.routines) {
                    const idx = next.routines.findIndex(r =>
                        (inc.id && r.id === inc.id) || normExName(r.name) === normExName(inc.name)
                    );
                    if (idx >= 0) {
                        next.routines[idx] = { ...inc, id: next.routines[idx].id };
                    } else {
                        next.routines.push(inc);
                    }
                }
            }
        }

        if (snippet.deleteRoutines?.length) {
            const toDel = new Set(snippet.deleteRoutines.map(normExName));
            next.routines = (next.routines || []).filter(r => !toDel.has(normExName(r.name)) && !snippet.deleteRoutines.includes(r.id));
        }

        if (snippet.bodyWeights?.length) {
            next.bodyWeights = next.bodyWeights || [];
            for (const bw of snippet.bodyWeights) {
                if (!bw || !bw.date || isNaN(parseFloat(bw.weight))) continue;
                const d = String(bw.date).slice(0, 10);
                const idx = next.bodyWeights.findIndex(x => x.date === d);
                const entry = {
                    id: idx >= 0 ? next.bodyWeights[idx].id : uid('bw'),
                    date: d,
                    weight: Math.round(parseFloat(bw.weight) * 10) / 10,
                    bodyFat: bw.bodyFat !== undefined && bw.bodyFat !== null && bw.bodyFat !== '' ? parseFloat(bw.bodyFat) : null,
                    note: String(bw.note || '')
                };
                if (idx >= 0) next.bodyWeights[idx] = entry;
                else next.bodyWeights.push(entry);
            }
            next.bodyWeights.sort((a, b) => a.date.localeCompare(b.date));
        }

        if (snippet.bodyWeightGoal !== undefined) {
            next.bodyWeightGoal = snippet.bodyWeightGoal === null || snippet.bodyWeightGoal === ''
                ? null
                : parseFloat(snippet.bodyWeightGoal);
        }

        if (snippet.gymNotes?.length) {
            next.gymNotes = next.gymNotes || [];
            for (const n of snippet.gymNotes) {
                if (!n || !n.title) continue;
                const idx = next.gymNotes.findIndex(x => normExName(x.title) === normExName(n.title));
                const entry = {
                    id: idx >= 0 ? next.gymNotes[idx].id : uid('gn'),
                    title: String(n.title).trim(),
                    tag: String(n.tag || 'Generale'),
                    content: String(n.content || ''),
                    updatedAt: new Date().toISOString()
                };
                if (idx >= 0) next.gymNotes[idx] = entry;
                else next.gymNotes.unshift(entry);
            }
        }

        if (snippet.sessions?.length) {
            const normalized = normalizeData({ sessions: snippet.sessions }).sessions;
            next.sessions = [...normalized, ...(next.sessions || [])];
        }

        next.updatedAt = new Date().toISOString();
        return normalizeData(next);
    }

    function buildExportSnippet(currentData) {
        const cleanRoutines = (currentData.routines || []).map(r => ({
            name: r.name,
            color: r.color,
            scheduleNote: r.scheduleNote,
            notes: r.notes,
            exercises: (r.exercises || []).map(e => ({
                name: e.name,
                muscle: e.muscle,
                type: e.type,
                sets: e.sets,
                reps: e.reps,
                weight: e.weight,
                restSeconds: e.restSeconds,
                notes: e.notes
            }))
        }));
        return JSON.stringify({ mode: 'replace_routines', routines: cleanRoutines }, null, 2);
    }

    window.GymStorage = {
        EXERCISE_CATALOG,
        ROUTINE_COLORS,
        uid,
        createStarterData,
        normalizeData,
        normalizeExercise,
        loadLocalData,
        saveLocalOnly,
        persistData,
        pullFromSupabase,
        loadActiveSession,
        saveActiveSession,
        getLastExercisePerformance,
        getExerciseHistoryPoints,
        calculateSessionVolume,
        getAllExerciseNames,
        parseNumericReps,
        parseSnippet,
        applySnippet,
        buildExportSnippet,
        setSyncCallback(cb) { onSyncStatusChange = cb; }
    };
})();
