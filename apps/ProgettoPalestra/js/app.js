(() => {
    'use strict';

    const {
        EXERCISE_CATALOG,
        ROUTINE_COLORS,
        uid,
        loadLocalData,
        persistData,
        pullFromSupabase,
        loadActiveSession,
        saveActiveSession,
        getLastExercisePerformance,
        getExerciseHistoryPoints,
        calculateSessionVolume,
        getAllExerciseNames,
        parseNumericReps,
        normalizeExercise,
        parseSnippet,
        applySnippet,
        buildExportSnippet
    } = window.GymStorage;

    let appData = loadLocalData();
    let activeSession = loadActiveSession();
    let currentTab = 'workout';
    let statsSubTab = 'progress'; // 'progress' | 'weight' | 'notes'
    let selectedStatsExercise = '';
    let selectedChartMetric = 'maxWeight'; // 'maxWeight' | 'est1RM' | 'volume'
    let historyFilterRoutine = 'all';
    let historySearch = '';
    let expandedExerciseId = null;

    // Modal drafts
    let editingRoutineDraft = null;
    let exerciseModalContext = null; // { mode: 'routine' | 'live', index: number | null }
    let editingNoteId = null;
    let parsedSnippetDraft = null;
    let liveDurationTimer = null;
    let deferredInstallPrompt = null;

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function toLocalYMD(dateObj = new Date()) {
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, '0');
        const d = String(dateObj.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function formatDateIT(isoStr, withTime = false) {
        if (!isoStr) return '';
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return String(isoStr);
        const datePart = d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });
        if (!withTime) return datePart;
        const timePart = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
        return `${datePart} · ${timePart}`;
    }

    function formatShortDate(isoStr) {
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return String(isoStr).slice(5, 10);
        return d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' });
    }

    function formatDuration(sec) {
        const s = Math.max(0, Math.floor(sec || 0));
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        const r = s % 60;
        if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
        return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }

    function showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;
        let cls = 'bg-slate-900/95 border-white/15 text-white';
        let icon = 'ph-info text-sky-400';
        if (type === 'success') { cls = 'bg-emerald-950/95 border-emerald-500/40 text-emerald-100'; icon = 'ph-check-circle text-emerald-400'; }
        if (type === 'warning') { cls = 'bg-amber-950/95 border-amber-500/40 text-amber-100'; icon = 'ph-warning text-amber-400'; }
        if (type === 'error')   { cls = 'bg-rose-950/95 border-rose-500/40 text-rose-100'; icon = 'ph-warning-circle text-rose-400'; }

        const el = document.createElement('div');
        el.className = `toast-item pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border backdrop-blur-md shadow-2xl text-xs font-semibold ${cls}`;
        el.innerHTML = `<i class="ph-bold ${icon} text-lg shrink-0"></i><span class="flex-1">${escapeHtml(message)}</span>`;
        container.appendChild(el);
        setTimeout(() => {
            el.style.opacity = '0';
            el.style.transition = 'opacity 0.2s ease';
            setTimeout(() => el.remove(), 220);
        }, 3200);
    }
    window.showToast = showToast;

    // --- SYNC & THEME ---
    window.GymStorage.setSyncCallback((status, text) => {
        const dot = document.getElementById('syncDot');
        const label = document.getElementById('syncText');
        const details = document.getElementById('cloudSyncDetails');
        if (dot) {
            dot.className = 'w-2 h-2 rounded-full ' + (
                status === 'synced' ? 'bg-emerald-400' :
                status === 'syncing' || status === 'pending' ? 'bg-amber-400 animate-pulse' :
                'bg-slate-400'
            );
        }
        if (label) label.textContent = text;
        if (details) details.textContent = `Stato attuale: ${text} (${formatDateIT(appData.updatedAt, true)})`;
    });

    async function syncFromCloud(forceToast = false) {
        appData = await pullFromSupabase(appData, forceToast);
        applyThemeFromData();
        window.GymTimer.applySettings(appData.settings);
        renderAll();
    }
    window.syncFromCloud = syncFromCloud;

    function applyThemeFromData() {
        const isLight = appData.settings?.theme === 'light';
        document.body.classList.toggle('light-theme', isLight);
        const icon = document.getElementById('themeIcon');
        if (icon) icon.className = isLight ? 'ph-bold ph-moon text-lg text-indigo-400' : 'ph-bold ph-sun text-lg text-amber-400';
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) metaTheme.setAttribute('content', isLight ? '#f1f5f9' : '#0B0F19');
    }

    function toggleTheme() {
        appData.settings.theme = appData.settings.theme === 'light' ? 'dark' : 'light';
        applyThemeFromData();
        persistData(appData);
        renderStatsTabIfVisible();
    }
    window.toggleTheme = toggleTheme;

    // --- PWA ---
    function registerPWA() {
        if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
            navigator.serviceWorker.register('./sw.js').catch(() => {});
        }
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredInstallPrompt = e;
            const btn = document.getElementById('pwaInstallBtn');
            if (btn) btn.classList.remove('hidden');
        });
        window.addEventListener('appinstalled', () => {
            deferredInstallPrompt = null;
            const btn = document.getElementById('pwaInstallBtn');
            if (btn) btn.classList.add('hidden');
            showToast('GymHub installata come app!', 'success');
        });
    }

    async function triggerPwaInstall() {
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
        if (isStandalone) {
            showToast('App già in esecuzione in modalità installata!', 'info');
            return;
        }
        if (deferredInstallPrompt) {
            deferredInstallPrompt.prompt();
            await deferredInstallPrompt.userChoice;
            deferredInstallPrompt = null;
            return;
        }
        openBackupModal();
        showToast('Usa "Installa app" (Android) o "Aggiungi a Home" (iPhone Safari).', 'info');
    }
    window.triggerPwaInstall = triggerPwaInstall;

    // --- MODALS ---
    function openModal(id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.remove('hidden');
        el.classList.add('flex');
    }

    function closeModal(id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.add('hidden');
        el.classList.remove('flex');
    }
    window.closeModal = closeModal;

    function openTimerModal() {
        syncTimerSettingsUI();
        openModal('timerModal');
    }
    window.openTimerModal = openTimerModal;

    function openBackupModal() {
        const details = document.getElementById('cloudSyncDetails');
        if (details) details.textContent = `Ultimo salvataggio: ${formatDateIT(appData.updatedAt, true)}`;
        openModal('backupModal');
    }
    window.openBackupModal = openBackupModal;

    function syncTimerSettingsUI() {
        const s = appData.settings || {};
        const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = Boolean(val); };
        setChk('cfgAutoStartTimer', s.autoStartTimer !== false);
        setChk('cfgBgKeepAlive', s.backgroundKeepAlive !== false);
        setChk('cfgWakeLock', s.wakeLock !== false);
        setChk('cfgTimerSound', s.soundEnabled !== false);

        const permEl = document.getElementById('notifPermStatus');
        if (permEl) {
            if (!('Notification' in window)) permEl.textContent = 'Non supportate su questo browser';
            else if (Notification.permission === 'granted') permEl.textContent = 'Attive (notifica in background abilitata)';
            else if (Notification.permission === 'denied') permEl.textContent = 'Bloccate dal browser (abilita dalle impostazioni sito)';
            else permEl.textContent = 'Non ancora attivate';
        }
    }

    function updateTimerSetting(key, checked) {
        appData.settings[key] = Boolean(checked);
        window.GymTimer.applySettings(appData.settings);
        persistData(appData);
    }
    window.updateTimerSetting = updateTimerSetting;

    // --- REST TIMER UI SUBSCRIPTION ---
    window.GymTimer.subscribe((snap) => {
        const dock = document.getElementById('restTimerDock');
        const card = document.getElementById('restTimerCard');
        const display = document.getElementById('dockTimerDisplay');
        const statusBadge = document.getElementById('dockTimerStatusBadge');
        const exLabel = document.getElementById('dockTimerExercise');
        const playBtn = document.getElementById('dockPlayPauseBtn');
        const progress = document.getElementById('dockTimerProgress');
        const headerText = document.getElementById('headerTimerText');

        const modalDisplay = document.getElementById('modalTimerDisplay');
        const modalStateText = document.getElementById('modalTimerStateText');
        const modalExName = document.getElementById('modalTimerExName');
        const modalPlayBtn = document.getElementById('modalPlayPauseBtn');
        const modalRing = document.getElementById('modalTimerRing');

        const showDock = Boolean(activeSession) || snap.status !== 'idle' || snap.justFinished;
        if (dock) dock.classList.toggle('hidden', !showDock);

        const shownSec = snap.status === 'idle' ? 0 : snap.remainingSeconds;
        const formatted = window.GymTimer.formatTime(shownSec);
        const modalFormatted = snap.status === 'idle'
            ? (snap.justFinished ? '00:00' : window.GymTimer.formatTime(snap.totalSeconds))
            : formatted;

        if (display) display.textContent = formatted;
        if (modalDisplay) modalDisplay.textContent = modalFormatted;
        if (headerText) headerText.textContent = snap.status === 'running' ? formatted : 'Timer';
        if (exLabel) exLabel.textContent = snap.exerciseName || 'Riposo';
        if (modalExName) modalExName.textContent = snap.exerciseName || 'Riposo personalizzato';

        let stateLabel = 'Azzerato';
        let badgeCls = 'text-[10px] font-bold uppercase tracking-wider text-slate-400';
        if (snap.justFinished) {
            stateLabel = 'Via! Serie!';
            badgeCls = 'text-[10px] font-bold uppercase tracking-wider text-amber-300';
        } else if (snap.status === 'running') {
            stateLabel = 'In corso';
            badgeCls = 'text-[10px] font-bold uppercase tracking-wider text-emerald-300';
        } else if (snap.status === 'paused') {
            stateLabel = 'In pausa';
            badgeCls = 'text-[10px] font-bold uppercase tracking-wider text-amber-300';
        }
        if (statusBadge) { statusBadge.textContent = stateLabel; statusBadge.className = badgeCls; }
        if (modalStateText) { modalStateText.textContent = stateLabel; }

        if (card) {
            card.classList.toggle('timer-pulse', snap.status === 'running');
            card.classList.toggle('timer-finished-flash', snap.justFinished);
        }

        const isRunning = snap.status === 'running';
        if (playBtn) {
            playBtn.innerHTML = isRunning
                ? '<i class="ph-fill ph-pause text-lg"></i>'
                : '<i class="ph-fill ph-play text-lg"></i>';
        }
        if (modalPlayBtn) {
            modalPlayBtn.innerHTML = isRunning
                ? '<i class="ph-fill ph-pause text-lg"></i> Pausa'
                : '<i class="ph-fill ph-play text-lg"></i> Avvia';
        }

        const ratio = snap.status === 'idle'
            ? 0
            : Math.min(1, Math.max(0, snap.remainingMs / (Math.max(1, snap.totalSeconds) * 1000)));
        if (progress) progress.style.width = `${(ratio * 100).toFixed(1)}%`;

        if (modalRing) {
            const circum = 2 * Math.PI * 80;
            const ringRatio = snap.status === 'idle' ? (snap.justFinished ? 0 : 1) : ratio;
            modalRing.style.strokeDashoffset = `${(circum * (1 - ringRatio)).toFixed(2)}`;
        }
    });

    // --- TAB SWITCHING ---
    function switchTab(tab) {
        currentTab = tab;
        document.querySelectorAll('.tab-view').forEach(el => el.classList.add('hidden'));
        const activeView = document.getElementById(`tab-${tab}`);
        if (activeView) activeView.classList.remove('hidden');

        document.querySelectorAll('.nav-tab-btn, .desktop-tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tab);
        });

        renderCurrentTab();
    }
    window.switchTab = switchTab;

    function renderCurrentTab() {
        updateHeaderLivePill();
        if (currentTab === 'workout') renderWorkoutTab();
        else if (currentTab === 'routines') renderRoutinesTab();
        else if (currentTab === 'history') renderHistoryTab();
        else if (currentTab === 'stats') renderStatsTab();
    }

    function renderAll() {
        renderExerciseCatalogDatalist();
        renderCurrentTab();
    }

    function renderStatsTabIfVisible() {
        if (currentTab === 'stats') renderStatsTab();
    }

    function renderExerciseCatalogDatalist() {
        const dl = document.getElementById('exerciseCatalogList');
        if (!dl) return;
        const allNames = new Set(EXERCISE_CATALOG.map(e => e.name));
        getAllExerciseNames(appData).forEach(n => allNames.add(n));
        dl.innerHTML = Array.from(allNames).sort((a, b) => a.localeCompare(b))
            .map(n => `<option value="${escapeHtml(n)}"></option>`).join('');
    }

    function updateHeaderLivePill() {
        const pill = document.getElementById('liveSessionPill');
        if (pill) {
            pill.classList.toggle('hidden', !activeSession);
            pill.classList.toggle('inline-flex', Boolean(activeSession));
        }
    }

    // =========================================================================
    // TAB 1: ALLENA (Dashboard Avvio Rapido + Sessione Live)
    // =========================================================================
    function startLiveTimerTick() {
        stopLiveTimerTick();
        if (!activeSession) return;
        liveDurationTimer = setInterval(() => {
            const el = document.getElementById('liveElapsedClock');
            if (el && activeSession) {
                const sec = Math.floor((Date.now() - activeSession.startedAtMs) / 1000);
                el.textContent = formatDuration(sec);
            }
        }, 1000);
    }

    function stopLiveTimerTick() {
        if (liveDurationTimer) {
            clearInterval(liveDurationTimer);
            liveDurationTimer = null;
        }
    }

    function startWorkoutFromRoutine(routineId) {
        if (activeSession) {
            if (!confirm('Hai già una sessione attiva in corso. Vuoi sostituirla con una nuova?')) return;
        }
        const routine = appData.routines.find(r => r.id === routineId);
        if (!routine) return;

        const exercises = routine.exercises.map(ex => {
            const lastPerf = getLastExercisePerformance(appData.sessions, ex.name);
            const setsCount = Math.max(1, ex.sets || 3);
            const sets = [];
            for (let i = 0; i < setsCount; i++) {
                const prevSet = lastPerf?.sets?.[i] || lastPerf?.sets?.[0];
                const defaultWeight = prevSet ? prevSet.weight : (ex.weight || 0);
                sets.push({
                    weight: defaultWeight,
                    reps: ex.reps || '10',
                    done: false
                });
            }
            return {
                id: uid('wex'),
                templateExerciseId: ex.id,
                name: ex.name,
                muscle: ex.muscle,
                type: ex.type,
                restSeconds: ex.restSeconds ?? 90,
                targetReps: ex.reps || '10',
                targetWeight: ex.weight || 0,
                notes: ex.notes || '',
                completed: false,
                sets
            };
        });

        activeSession = {
            id: uid('ses'),
            routineId: routine.id,
            routineName: routine.name,
            color: routine.color || 'emerald',
            startedAtMs: Date.now(),
            date: new Date().toISOString(),
            notes: '',
            exercises
        };

        expandedExerciseId = exercises[0]?.id || null;
        saveActiveSession(activeSession);
        if (appData.settings.wakeLock) window.GymTimer.acquireWakeLock();
        startLiveTimerTick();
        switchTab('workout');
        showToast(`Allenamento avviato: ${routine.name}`, 'success');
    }
    window.startWorkoutFromRoutine = startWorkoutFromRoutine;

    function startFreeWorkout() {
        if (activeSession) {
            if (!confirm('Hai già una sessione attiva in corso. Vuoi sostituirla?')) return;
        }
        activeSession = {
            id: uid('ses'),
            routineId: null,
            routineName: 'Sessione Libera',
            color: 'indigo',
            startedAtMs: Date.now(),
            date: new Date().toISOString(),
            notes: '',
            exercises: []
        };
        expandedExerciseId = null;
        saveActiveSession(activeSession);
        startLiveTimerTick();
        switchTab('workout');
        openExerciseModal('live', null);
    }
    window.startFreeWorkout = startFreeWorkout;

    function renderWorkoutTab() {
        const container = document.getElementById('tab-workout');
        if (!container) return;

        if (activeSession) {
            renderActiveSessionView(container);
            startLiveTimerTick();
            return;
        }

        stopLiveTimerTick();

        // Dashboard pre-allenamento
        const totalSessions = appData.sessions.length;
        const now = new Date();
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const weekSessions = appData.sessions.filter(s => new Date(s.date) >= weekAgo).length;
        const lastSession = [...appData.sessions].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
        const latestBW = appData.bodyWeights.length > 0 ? appData.bodyWeights[appData.bodyWeights.length - 1] : null;

        const routinesCards = appData.routines.map(rt => {
            const c = ROUTINE_COLORS[rt.color] || ROUTINE_COLORS.emerald;
            const exPreview = rt.exercises.slice(0, 3).map(e => e.name).join(' · ');
            const extraCount = Math.max(0, rt.exercises.length - 3);
            return `
                <div class="surface-card surface-card-interactive rounded-2xl p-4 flex flex-col justify-between gap-3">
                    <div>
                        <div class="flex items-start justify-between gap-2 mb-1.5">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${c.badge}">
                                <span class="w-1.5 h-1.5 rounded-full" style="background:${c.dot}"></span>
                                ${rt.exercises.length} esercizi
                            </span>
                            ${rt.scheduleNote ? `<span class="text-[11px] text-faint-theme truncate">${escapeHtml(rt.scheduleNote)}</span>` : ''}
                        </div>
                        <h3 class="text-base font-bold leading-snug">${escapeHtml(rt.name)}</h3>
                        <p class="text-xs text-muted-theme mt-1 line-clamp-2">${escapeHtml(exPreview || 'Nessun esercizio ancora')}${extraCount > 0 ? ` +${extraCount}` : ''}</p>
                    </div>
                    <div class="flex items-center gap-2 pt-1">
                        <button type="button" onclick="startWorkoutFromRoutine('${escapeHtml(rt.id)}')" class="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5 transition-colors">
                            <i class="ph-fill ph-play"></i> Inizia Allenamento
                        </button>
                        <button type="button" onclick="openRoutineModal('${escapeHtml(rt.id)}')" class="p-2.5 rounded-xl surface-card hover:bg-white/10 text-muted-theme hover:text-white" title="Modifica scheda">
                            <i class="ph-bold ph-pencil-simple text-base"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <!-- Sleek Summary Strip -->
            <div class="surface-panel rounded-2xl p-3 sm:p-4 grid grid-cols-3 divide-x divide-white/10 text-center">
                <div class="px-2">
                    <p class="text-[10px] font-semibold text-faint-theme uppercase tracking-wider">Settimana</p>
                    <p class="text-xl sm:text-2xl font-extrabold tabular-nums text-emerald-400 mt-0.5">${weekSessions}</p>
                </div>
                <div class="px-2">
                    <p class="text-[10px] font-semibold text-faint-theme uppercase tracking-wider">Sessioni</p>
                    <p class="text-xl sm:text-2xl font-extrabold tabular-nums mt-0.5">${totalSessions}</p>
                </div>
                <button type="button" onclick="openWeightModal()" class="px-2 hover:bg-white/5 rounded-r-xl transition-colors">
                    <p class="text-[10px] font-semibold text-faint-theme uppercase tracking-wider">Peso <span class="text-emerald-400">+</span></p>
                    <p class="text-xl sm:text-2xl font-extrabold tabular-nums mt-0.5">${latestBW ? `${latestBW.weight}<span class="text-xs font-medium text-muted-theme ml-0.5">kg</span>` : '—'}</p>
                </button>
            </div>

            ${lastSession ? `
                <div class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl surface-card text-xs">
                    <span class="text-muted-theme truncate">Ultimo: <strong class="text-white">${escapeHtml(lastSession.routineName)}</strong></span>
                    <span class="text-faint-theme shrink-0">${formatShortDate(lastSession.date)}</span>
                </div>
            ` : ''}

            <!-- Start Workout Section -->
            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                <h2 class="text-base sm:text-lg font-extrabold tracking-tight">Le tue schede</h2>
                <div class="flex items-center gap-2">
                    <button type="button" onclick="openRoutineModal()" class="px-3 py-2 rounded-xl surface-card hover:bg-white/10 text-xs font-bold flex items-center gap-1.5">
                        <i class="ph-bold ph-plus"></i> Scheda
                    </button>
                    <button type="button" onclick="startFreeWorkout()" class="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-500/20">
                        <i class="ph-bold ph-lightning"></i> Libera
                    </button>
                </div>
            </div>

            ${appData.routines.length > 0 ? `
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    ${routinesCards}
                </div>
            ` : `
                <div class="surface-panel rounded-2xl p-8 text-center space-y-3">
                    <i class="ph-bold ph-clipboard-text text-3xl text-emerald-400"></i>
                    <p class="font-bold">Nessuna scheda ancora creata</p>
                    <div class="flex justify-center gap-2">
                        <button type="button" onclick="openRoutineModal()" class="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">+ Crea scheda</button>
                        <button type="button" onclick="openSnippetModal()" class="px-4 py-2.5 rounded-xl surface-card text-xs font-bold">Incolla Snippet</button>
                    </div>
                </div>
            `}
        `;
    }

    function renderActiveSessionView(container) {
        const stats = calculateSessionVolume(activeSession);
        const elapsedSec = Math.floor((Date.now() - activeSession.startedAtMs) / 1000);
        const pct = stats.totalSets > 0 ? Math.round((stats.doneSets / stats.totalSets) * 100) : 0;

        const exercisesHtml = activeSession.exercises.map((ex, exIdx) => {
            const isExpanded = expandedExerciseId === ex.id || (expandedExerciseId === null && exIdx === 0);
            const lastPerf = getLastExercisePerformance(appData.sessions, ex.name);
            const doneCount = ex.sets.filter(s => s.done).length;
            const allSetsDone = ex.sets.length > 0 && doneCount === ex.sets.length;

            let lastSummaryHtml = '<span class="text-faint-theme">Prima volta registrata</span>';
            if (lastPerf) {
                const previewSets = lastPerf.sets.slice(0, 4).map(s => `${s.weight}kg×${s.reps || '?'}`).join(', ');
                lastSummaryHtml = `
                    <span class="text-amber-300 font-semibold">Ultima (${formatShortDate(lastPerf.date)}):</span>
                    <span class="text-slate-200">${escapeHtml(previewSets)}</span>
                    ${lastPerf.maxWeight > 0 ? `<span class="ml-1 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-bold">Max ${lastPerf.maxWeight}kg</span>` : ''}
                `;
            }

            const setsHtml = ex.sets.map((st, sIdx) => {
                const prevSet = lastPerf?.sets?.[sIdx] || lastPerf?.sets?.[0];
                const prevHint = prevSet ? `${prevSet.weight}×${prevSet.reps || '-'}` : '—';
                return `
                    <div class="set-row ${st.done ? 'set-done' : ''} py-2.5 px-1 space-y-1.5">
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2 text-[11px]">
                                <span class="font-extrabold text-muted-theme tabular-nums">SERIE ${sIdx + 1}</span>
                                <span class="text-faint-theme">· Prec: <strong class="text-amber-300/90 tabular-nums">${escapeHtml(prevHint)}</strong></span>
                            </div>
                            <div class="flex items-center gap-1.5">
                                ${sIdx === 0 && ex.sets.length > 1 ? `
                                    <button type="button" onclick="propagateFirstSetWeight('${escapeHtml(ex.id)}')" class="px-2 py-0.5 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] font-semibold text-muted-theme">
                                        Copia peso ↓
                                    </button>
                                ` : ''}
                                ${ex.sets.length > 1 ? `
                                    <button type="button" onclick="removeLiveSet('${escapeHtml(ex.id)}', ${sIdx})" class="p-1 text-faint-theme hover:text-rose-400" title="Elimina serie">
                                        <i class="ph ph-trash text-xs"></i>
                                    </button>
                                ` : ''}
                            </div>
                        </div>

                        <div class="flex items-center gap-2">
                            <div class="flex-1 min-w-0 flex items-center gap-1">
                                <button type="button" onclick="stepSetWeight('${escapeHtml(ex.id)}', ${sIdx}, -2.5)" class="stepper-btn bg-white/5 hover:bg-white/15 text-[11px] px-2">-2.5</button>
                                <div class="relative flex-1 min-w-[56px]">
                                    <input type="number" step="0.5" min="0" inputmode="decimal"
                                           value="${st.weight}"
                                           oninput="updateLiveSetField('${escapeHtml(ex.id)}', ${sIdx}, 'weight', this.value, false)"
                                           onchange="updateLiveSetField('${escapeHtml(ex.id)}', ${sIdx}, 'weight', this.value, true)"
                                           class="field-input w-full text-center py-2 pr-6 pl-1.5 rounded-xl text-sm font-bold tabular-nums">
                                    <span class="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-faint-theme pointer-events-none">kg</span>
                                </div>
                                <button type="button" onclick="stepSetWeight('${escapeHtml(ex.id)}', ${sIdx}, 2.5)" class="stepper-btn bg-white/5 hover:bg-white/15 text-[11px] px-2">+2.5</button>
                            </div>

                            <div class="relative w-20 sm:w-24 shrink-0">
                                <input type="text" inputmode="numeric"
                                       value="${escapeHtml(st.reps)}"
                                       oninput="updateLiveSetField('${escapeHtml(ex.id)}', ${sIdx}, 'reps', this.value, false)"
                                       onchange="updateLiveSetField('${escapeHtml(ex.id)}', ${sIdx}, 'reps', this.value, true)"
                                       placeholder="${escapeHtml(ex.targetReps)}"
                                       class="field-input w-full text-center py-2 pr-7 pl-2 rounded-xl text-sm font-bold tabular-nums">
                                <span class="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-faint-theme pointer-events-none">rep</span>
                            </div>

                            <button type="button" onclick="toggleLiveSetDone('${escapeHtml(ex.id)}', ${sIdx})"
                                    class="set-check-btn shrink-0 ${st.done ? 'done' : 'bg-white/5 border border-white/15 text-muted-theme hover:border-emerald-400/60'} rounded-xl flex items-center justify-center"
                                    title="Segna serie completata">
                                <i class="ph-bold ph-check text-lg"></i>
                            </button>
                        </div>
                    </div>
                `;
            }).join('');

            return `
                <div class="surface-panel rounded-2xl overflow-hidden border ${allSetsDone ? 'border-emerald-500/45' : 'border-white/10'}">
                    <!-- Exercise Card Header -->
                    <div class="p-3.5 sm:p-4 flex items-start justify-between gap-3 cursor-pointer" onclick="toggleExpandExercise('${escapeHtml(ex.id)}')">
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-2 flex-wrap">
                                <span class="w-6 h-6 rounded-lg ${allSetsDone ? 'bg-emerald-500 text-white' : 'bg-emerald-500/15 text-emerald-300'} text-xs font-extrabold flex items-center justify-center shrink-0">
                                    ${allSetsDone ? '<i class="ph-bold ph-check"></i>' : exIdx + 1}
                                </span>
                                <h3 class="text-base font-extrabold truncate">${escapeHtml(ex.name)}</h3>
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/5 text-muted-theme border border-white/10">${escapeHtml(ex.type)}</span>
                            </div>

                            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-theme mt-1.5">
                                <span>Target: <strong class="text-white">${ex.sets.length}×${escapeHtml(ex.targetReps)}</strong></span>
                                <span>Riposo: <strong class="text-emerald-300 tabular-nums">${ex.restSeconds}s</strong></span>
                                <span class="tabular-nums font-semibold ${allSetsDone ? 'text-emerald-400' : 'text-indigo-300'}">${doneCount}/${ex.sets.length} serie</span>
                            </div>

                            <div class="text-[11px] mt-1.5 leading-snug">
                                ${lastSummaryHtml}
                            </div>
                        </div>

                        <div class="flex items-center gap-1.5 shrink-0" onclick="event.stopPropagation()">
                            <button type="button" onclick="startRestForLiveExercise('${escapeHtml(ex.id)}')"
                                    class="px-2.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-400/30 text-xs font-bold flex items-center gap-1"
                                    title="Avvia riposo ${ex.restSeconds}s per questo esercizio">
                                <i class="ph-bold ph-timer text-sm"></i>
                                <span class="tabular-nums">${ex.restSeconds}s</span>
                            </button>
                            <button type="button" onclick="toggleExpandExercise('${escapeHtml(ex.id)}')" class="p-2 rounded-xl surface-card text-muted-theme">
                                <i class="ph-bold ${isExpanded ? 'ph-caret-up' : 'ph-caret-down'}"></i>
                            </button>
                        </div>
                    </div>

                    <!-- Expanded Body -->
                    ${isExpanded ? `
                        <div class="px-3.5 sm:px-4 pb-4 pt-1 border-t border-white/10 space-y-2.5">
                            <div class="divide-y divide-white/5">${setsHtml}</div>

                            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <div class="flex items-center gap-2">
                                    <button type="button" onclick="addLiveSet('${escapeHtml(ex.id)}')" class="px-3 py-2 rounded-xl surface-card hover:bg-white/10 text-xs font-bold flex items-center gap-1">
                                        <i class="ph-bold ph-plus"></i> Serie
                                    </button>
                                    <button type="button" onclick="openExerciseModal('live', ${exIdx})" class="px-3 py-2 rounded-xl surface-card hover:bg-white/10 text-xs font-semibold text-muted-theme">
                                        <i class="ph-bold ph-sliders-horizontal"></i> Parametri
                                    </button>
                                </div>
                                <div class="flex items-center gap-2">
                                    <button type="button" onclick="markAllExerciseSets('${escapeHtml(ex.id)}')" class="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-bold">
                                        ${allSetsDone ? 'Deseleziona' : 'Completa tutte'}
                                    </button>
                                    <button type="button" onclick="removeLiveExercise('${escapeHtml(ex.id)}')" class="p-2 rounded-xl text-faint-theme hover:text-rose-400" title="Rimuovi esercizio">
                                        <i class="ph-bold ph-trash"></i>
                                    </button>
                                </div>
                            </div>

                            <!-- Per-exercise quick notes -->
                            <div>
                                <input type="text" value="${escapeHtml(ex.notes)}"
                                       onchange="updateLiveExerciseNotes('${escapeHtml(ex.id)}', this.value)"
                                       placeholder="Appunto su questo esercizio (es. spalla ok, aumentare prossima volta)..."
                                       class="field-input w-full px-3 py-2 rounded-xl text-xs">
                            </div>
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <!-- Active Workout Sticky Summary Banner -->
            <div class="surface-panel rounded-2xl p-4 border border-emerald-500/35 space-y-3">
                <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0">
                        <div class="flex items-center gap-2">
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">SESSIONE IN CORSO</span>
                            <span id="liveElapsedClock" class="text-xs font-bold tabular-nums text-muted-theme">${formatDuration(elapsedSec)}</span>
                        </div>
                        <h2 class="text-lg sm:text-xl font-extrabold mt-1 truncate">${escapeHtml(activeSession.routineName)}</h2>
                    </div>

                    <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" onclick="cancelActiveWorkout()" class="p-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-400/25 text-xs font-bold" title="Annulla sessione">
                            <i class="ph-bold ph-x text-base"></i>
                        </button>
                        <button type="button" onclick="openFinishWorkoutModal()" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-emerald-500/25 flex items-center gap-1.5">
                            <i class="ph-bold ph-flag-checkered"></i> Concludi
                        </button>
                    </div>
                </div>

                <!-- Live Stats & Progress -->
                <div class="grid grid-cols-3 gap-2 text-center bg-black/25 rounded-xl p-2 border border-white/5">
                    <div>
                        <div class="text-[10px] text-faint-theme uppercase font-semibold">Serie</div>
                        <div class="text-sm font-extrabold tabular-nums text-emerald-300">${stats.doneSets}/${stats.totalSets}</div>
                    </div>
                    <div>
                        <div class="text-[10px] text-faint-theme uppercase font-semibold">Volume</div>
                        <div class="text-sm font-extrabold tabular-nums">${stats.volume.toLocaleString('it-IT')} kg</div>
                    </div>
                    <div>
                        <div class="text-[10px] text-faint-theme uppercase font-semibold">Avanzamento</div>
                        <div class="text-sm font-extrabold tabular-nums">${pct}%</div>
                    </div>
                </div>

                <div class="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                    <div class="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-300 rounded-full" style="width: ${pct}%"></div>
                </div>
            </div>

            <!-- Exercises List -->
            <div class="space-y-3">
                ${exercisesHtml || `
                    <div class="surface-panel rounded-2xl p-8 text-center text-sm text-muted-theme">
                        Nessun esercizio nella sessione. Aggiungine uno qui sotto!
                    </div>
                `}
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 pb-16">
                <button type="button" onclick="openExerciseModal('live', null)" class="w-full sm:w-auto px-4 py-3 rounded-2xl surface-card hover:bg-white/10 text-sm font-bold flex items-center justify-center gap-2 border border-dashed border-white/20">
                    <i class="ph-bold ph-plus-circle text-emerald-400 text-lg"></i> Aggiungi Esercizio alla Sessione
                </button>
            </div>
        `;
    }

    function toggleExpandExercise(exId) {
        expandedExerciseId = expandedExerciseId === exId ? '__none__' : exId;
        renderWorkoutTab();
    }
    window.toggleExpandExercise = toggleExpandExercise;

    function stepSetWeight(exId, setIdx, delta) {
        if (!activeSession) return;
        const ex = activeSession.exercises.find(e => e.id === exId);
        if (!ex || !ex.sets[setIdx]) return;
        const cur = parseFloat(ex.sets[setIdx].weight) || 0;
        ex.sets[setIdx].weight = Math.max(0, Math.round((cur + delta) * 10) / 10);
        saveActiveSession(activeSession);
        renderWorkoutTab();
    }
    window.stepSetWeight = stepSetWeight;

    function startRestForLiveExercise(exId) {
        if (!activeSession) return;
        const ex = activeSession.exercises.find(e => e.id === exId);
        if (!ex) return;
        window.GymTimer.startForExercise(ex.name, ex.restSeconds);
    }
    window.startRestForLiveExercise = startRestForLiveExercise;

    function updateLiveSetField(exId, setIdx, field, value, allowRerender = true) {
        if (!activeSession) return;
        const ex = activeSession.exercises.find(e => e.id === exId);
        if (!ex || !ex.sets[setIdx]) return;
        if (field === 'weight') {
            ex.sets[setIdx].weight = Math.max(0, parseFloat(value) || 0);
        } else {
            ex.sets[setIdx].reps = String(value ?? '').trim();
        }
        saveActiveSession(activeSession);
        if (allowRerender && ex.sets[setIdx].done) renderWorkoutTab();
    }
    window.updateLiveSetField = updateLiveSetField;

    function propagateFirstSetWeight(exId) {
        if (!activeSession) return;
        const ex = activeSession.exercises.find(e => e.id === exId);
        if (!ex || ex.sets.length < 2) return;
        const firstW = ex.sets[0].weight;
        for (let i = 1; i < ex.sets.length; i++) {
            ex.sets[i].weight = firstW;
        }
        saveActiveSession(activeSession);
        renderWorkoutTab();
        showToast(`Peso ${firstW} kg applicato a tutte le serie`, 'info');
    }
    window.propagateFirstSetWeight = propagateFirstSetWeight;

    function toggleLiveSetDone(exId, setIdx) {
        if (!activeSession) return;
        const ex = activeSession.exercises.find(e => e.id === exId);
        if (!ex || !ex.sets[setIdx]) return;
        const nextDone = !ex.sets[setIdx].done;
        ex.sets[setIdx].done = nextDone;
        ex.completed = ex.sets.every(s => s.done);
        saveActiveSession(activeSession);

        if (nextDone && appData.settings.autoStartTimer !== false && ex.restSeconds > 0) {
            window.GymTimer.startForExercise(ex.name, ex.restSeconds);
        }

        // Auto-advance expand if exercise finished
        if (ex.completed) {
            const idx = activeSession.exercises.findIndex(e => e.id === exId);
            const nextUndone = activeSession.exercises.find((e, i) => i > idx && !e.completed);
            if (nextUndone) expandedExerciseId = nextUndone.id;
        }

        renderWorkoutTab();
    }
    window.toggleLiveSetDone = toggleLiveSetDone;

    function markAllExerciseSets(exId) {
        if (!activeSession) return;
        const ex = activeSession.exercises.find(e => e.id === exId);
        if (!ex) return;
        const target = !ex.sets.every(s => s.done);
        ex.sets.forEach(s => { s.done = target; });
        ex.completed = target;
        saveActiveSession(activeSession);
        if (target && appData.settings.autoStartTimer !== false && ex.restSeconds > 0) {
            window.GymTimer.startForExercise(ex.name, ex.restSeconds);
        }
        renderWorkoutTab();
    }
    window.markAllExerciseSets = markAllExerciseSets;

    function addLiveSet(exId) {
        if (!activeSession) return;
        const ex = activeSession.exercises.find(e => e.id === exId);
        if (!ex) return;
        const last = ex.sets[ex.sets.length - 1] || { weight: ex.targetWeight || 0, reps: ex.targetReps || '10' };
        ex.sets.push({ weight: last.weight, reps: last.reps, done: false });
        ex.completed = false;
        saveActiveSession(activeSession);
        renderWorkoutTab();
    }
    window.addLiveSet = addLiveSet;

    function removeLiveSet(exId, setIdx) {
        if (!activeSession) return;
        const ex = activeSession.exercises.find(e => e.id === exId);
        if (!ex || ex.sets.length <= 1) return;
        ex.sets.splice(setIdx, 1);
        ex.completed = ex.sets.every(s => s.done);
        saveActiveSession(activeSession);
        renderWorkoutTab();
    }
    window.removeLiveSet = removeLiveSet;

    function removeLiveExercise(exId) {
        if (!activeSession) return;
        if (!confirm('Rimuovere questo esercizio dalla sessione in corso?')) return;
        activeSession.exercises = activeSession.exercises.filter(e => e.id !== exId);
        saveActiveSession(activeSession);
        renderWorkoutTab();
    }
    window.removeLiveExercise = removeLiveExercise;

    function updateLiveExerciseNotes(exId, val) {
        if (!activeSession) return;
        const ex = activeSession.exercises.find(e => e.id === exId);
        if (!ex) return;
        ex.notes = val;
        saveActiveSession(activeSession);
    }
    window.updateLiveExerciseNotes = updateLiveExerciseNotes;

    function cancelActiveWorkout() {
        if (!confirm('Annullare l\'allenamento in corso senza salvarlo?')) return;
        activeSession = null;
        expandedExerciseId = null;
        saveActiveSession(null);
        window.GymTimer.stopAndReset();
        window.GymTimer.releaseWakeLock();
        stopLiveTimerTick();
        renderWorkoutTab();
        updateHeaderLivePill();
    }
    window.cancelActiveWorkout = cancelActiveWorkout;

    function openFinishWorkoutModal() {
        if (!activeSession) return;
        const body = document.getElementById('finishWorkoutBody');
        if (!body) return;
        const stats = calculateSessionVolume(activeSession);
        const durationSec = Math.max(60, Math.floor((Date.now() - activeSession.startedAtMs) / 1000));

        // Check PRs achieved in this session
        const prs = [];
        for (const ex of activeSession.exercises) {
            const doneSets = ex.sets.filter(s => s.done);
            if (doneSets.length === 0) continue;
            const todayMax = Math.max(...doneSets.map(s => parseFloat(s.weight) || 0));
            if (todayMax <= 0) continue;
            const prevPoints = getExerciseHistoryPoints(appData.sessions, ex.name);
            const prevMax = prevPoints.length > 0 ? Math.max(...prevPoints.map(p => p.maxWeight)) : 0;
            if (todayMax > prevMax && prevMax > 0) {
                prs.push({ name: ex.name, weight: todayMax, prev: prevMax });
            }
        }

        body.innerHTML = `
            <div class="grid grid-cols-3 gap-2 text-center surface-card rounded-2xl p-3">
                <div>
                    <div class="text-[11px] text-faint-theme">Durata</div>
                    <div class="text-base font-extrabold tabular-nums">${formatDuration(durationSec)}</div>
                </div>
                <div>
                    <div class="text-[11px] text-faint-theme">Serie Fatte</div>
                    <div class="text-base font-extrabold tabular-nums text-emerald-400">${stats.doneSets}/${stats.totalSets}</div>
                </div>
                <div>
                    <div class="text-[11px] text-faint-theme">Volume</div>
                    <div class="text-base font-extrabold tabular-nums">${stats.volume.toLocaleString('it-IT')} kg</div>
                </div>
            </div>

            ${prs.length > 0 ? `
                <div class="rounded-2xl bg-amber-500/15 border border-amber-400/30 p-3 space-y-1">
                    <div class="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                        <i class="ph-fill ph-trophy"></i> Nuovi Record Personali!
                    </div>
                    ${prs.map(p => `<div class="text-xs text-amber-100">${escapeHtml(p.name)}: <strong>${p.weight} kg</strong> (prec. ${p.prev} kg)</div>`).join('')}
                </div>
            ` : ''}

            <div>
                <label class="block text-xs font-semibold text-muted-theme mb-1">Appunti sulla sessione</label>
                <textarea id="finishSessionNotes" rows="3" placeholder="Sensazioni, energia, note per la prossima volta..." class="field-input w-full px-3.5 py-2.5 rounded-xl text-sm resize-y">${escapeHtml(activeSession.notes || '')}</textarea>
            </div>

            ${activeSession.routineId ? `
                <label class="flex items-center gap-2.5 surface-card rounded-xl p-3 cursor-pointer">
                    <input type="checkbox" id="updateRoutineTargetsChk" checked class="w-4 h-4 accent-emerald-500 rounded">
                    <span class="text-xs text-muted-theme">Aggiorna i carichi di riferimento nella scheda con i pesi usati oggi</span>
                </label>
            ` : ''}

            <div class="flex justify-end gap-2 pt-1">
                <button type="button" onclick="closeModal('finishWorkoutModal')" class="px-4 py-2.5 rounded-xl surface-card text-sm font-semibold">Continua</button>
                <button type="button" onclick="confirmFinishWorkout()" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold shadow-lg shadow-emerald-500/25">Salva Sessione</button>
            </div>
        `;
        openModal('finishWorkoutModal');
    }
    window.openFinishWorkoutModal = openFinishWorkoutModal;

    function confirmFinishWorkout() {
        if (!activeSession) return;
        const notesEl = document.getElementById('finishSessionNotes');
        const updateRoutineChk = document.getElementById('updateRoutineTargetsChk');
        const durationSeconds = Math.max(60, Math.floor((Date.now() - activeSession.startedAtMs) / 1000));

        const savedSession = {
            id: activeSession.id,
            routineId: activeSession.routineId,
            routineName: activeSession.routineName,
            date: new Date().toISOString(),
            durationSeconds,
            notes: notesEl ? notesEl.value.trim() : '',
            exercises: activeSession.exercises.map(ex => ({
                id: ex.id,
                templateExerciseId: ex.templateExerciseId,
                name: ex.name,
                muscle: ex.muscle,
                type: ex.type,
                restSeconds: ex.restSeconds,
                targetReps: ex.targetReps,
                targetWeight: ex.targetWeight,
                notes: ex.notes,
                completed: ex.sets.some(s => s.done),
                sets: ex.sets.map(s => ({ ...s }))
            }))
        };

        appData.sessions.unshift(savedSession);

        // Optionally update routine target weights
        if (updateRoutineChk && updateRoutineChk.checked && activeSession.routineId) {
            const routine = appData.routines.find(r => r.id === activeSession.routineId);
            if (routine) {
                activeSession.exercises.forEach(liveEx => {
                    const doneSets = liveEx.sets.filter(s => s.done);
                    if (doneSets.length === 0) return;
                    const maxToday = Math.max(...doneSets.map(s => parseFloat(s.weight) || 0));
                    const targetEx = routine.exercises.find(re => re.id === liveEx.templateExerciseId || re.name.toLowerCase() === liveEx.name.toLowerCase());
                    if (targetEx && maxToday > 0) {
                        targetEx.weight = maxToday;
                    }
                });
            }
        }

        activeSession = null;
        expandedExerciseId = null;
        saveActiveSession(null);
        window.GymTimer.stopAndReset();
        window.GymTimer.releaseWakeLock();
        stopLiveTimerTick();
        persistData(appData, true);
        closeModal('finishWorkoutModal');
        updateHeaderLivePill();
        switchTab('history');
        showToast('Sessione salvata nello storico! Ottimo lavoro!', 'success');
    }
    window.confirmFinishWorkout = confirmFinishWorkout;

    // =========================================================================
    // TAB 2: SCHEDE DI ALLENAMENTO
    // =========================================================================
    function renderRoutinesTab() {
        const container = document.getElementById('tab-routines');
        if (!container) return;

        const listHtml = appData.routines.map(rt => {
            const c = ROUTINE_COLORS[rt.color] || ROUTINE_COLORS.emerald;
            const exRows = rt.exercises.map((ex, i) => {
                const lastPerf = getLastExercisePerformance(appData.sessions, ex.name);
                return `
                    <div class="flex items-center justify-between gap-3 py-2 border-b border-white/5 last:border-b-0 text-xs">
                        <div class="min-w-0 flex-1">
                            <div class="font-bold truncate">${i + 1}. ${escapeHtml(ex.name)}</div>
                            <div class="text-[11px] text-faint-theme flex flex-wrap gap-x-2">
                                <span>${escapeHtml(ex.muscle)} · ${escapeHtml(ex.type)}</span>
                                ${lastPerf ? `<span class="text-amber-300/90">Ultima: ${lastPerf.maxWeight} kg</span>` : ''}
                            </div>
                        </div>
                        <div class="text-right shrink-0 tabular-nums">
                            <div class="font-bold">${ex.sets}×${escapeHtml(ex.reps)} · ${ex.weight > 0 ? `${ex.weight} kg` : 'Corpo lib.'}</div>
                            <div class="text-[11px] text-emerald-300">Riposo ${ex.restSeconds}s</div>
                        </div>
                    </div>
                `;
            }).join('');

            return `
                <div class="surface-panel rounded-2xl p-4 space-y-3">
                    <div class="flex flex-wrap items-start justify-between gap-2">
                        <div class="flex items-center gap-3 min-w-0">
                            <div class="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg shrink-0" style="background:${c.grad}">
                                <i class="ph-bold ph-barbell text-lg"></i>
                            </div>
                            <div class="min-w-0">
                                <h3 class="text-base font-extrabold truncate">${escapeHtml(rt.name)}</h3>
                                <p class="text-xs text-muted-theme truncate">${escapeHtml(rt.scheduleNote || `${rt.exercises.length} esercizi`)}</p>
                            </div>
                        </div>

                        <div class="flex items-center gap-1.5">
                            <button type="button" onclick="startWorkoutFromRoutine('${escapeHtml(rt.id)}')" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1">
                                <i class="ph-fill ph-play"></i> Allena
                            </button>
                            <button type="button" onclick="openRoutineModal('${escapeHtml(rt.id)}')" class="p-2 rounded-xl surface-card hover:bg-white/10 text-muted-theme hover:text-white" title="Modifica scheda">
                                <i class="ph-bold ph-pencil-simple"></i>
                            </button>
                            <button type="button" onclick="duplicateRoutine('${escapeHtml(rt.id)}')" class="p-2 rounded-xl surface-card hover:bg-white/10 text-muted-theme hover:text-white" title="Duplica scheda">
                                <i class="ph-bold ph-copy"></i>
                            </button>
                            <button type="button" onclick="deleteRoutine('${escapeHtml(rt.id)}')" class="p-2 rounded-xl surface-card hover:bg-rose-500/20 text-muted-theme hover:text-rose-400" title="Elimina scheda">
                                <i class="ph-bold ph-trash"></i>
                            </button>
                        </div>
                    </div>

                    ${rt.notes ? `<p class="text-xs text-muted-theme bg-black/20 rounded-xl px-3 py-2 border border-white/5">${escapeHtml(rt.notes)}</p>` : ''}

                    <div class="bg-black/15 rounded-xl px-3 py-1 border border-white/5">
                        ${exRows || '<p class="text-xs text-faint-theme py-3 text-center">Nessun esercizio in questa scheda.</p>'}
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 class="text-lg sm:text-xl font-extrabold tracking-tight">Le Tue Schede</h2>
                    <p class="text-xs text-muted-theme">Gestisci esercizi o aggiorna al volo con uno snippet di codice</p>
                </div>
                <div class="flex items-center gap-2">
                    <button type="button" onclick="openSnippetModal()" class="px-3.5 py-2.5 rounded-xl surface-card hover:bg-white/10 text-xs font-bold flex items-center gap-1.5">
                        <i class="ph-bold ph-code text-emerald-400"></i> Snippet
                    </button>
                    <button type="button" onclick="openRoutineModal()" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-emerald-500/20">
                        <i class="ph-bold ph-plus"></i> Nuova Scheda
                    </button>
                </div>
            </div>
            <div class="space-y-3.5">
                ${listHtml || '<div class="surface-panel rounded-2xl p-8 text-center text-sm text-muted-theme">Crea la tua prima scheda o incolla uno snippet!</div>'}
            </div>
        `;
    }

    function openRoutineModal(routineId = null) {
        if (routineId) {
            const existing = appData.routines.find(r => r.id === routineId);
            if (!existing) return;
            editingRoutineDraft = JSON.parse(JSON.stringify(existing));
            document.getElementById('routineModalTitle').textContent = 'Modifica Scheda';
        } else {
            editingRoutineDraft = {
                id: null,
                name: '',
                color: 'emerald',
                scheduleNote: '',
                notes: '',
                exercises: []
            };
            document.getElementById('routineModalTitle').textContent = 'Nuova Scheda';
        }
        renderRoutineModalBody();
        openModal('routineModal');
    }
    window.openRoutineModal = openRoutineModal;

    function renderRoutineModalBody() {
        const body = document.getElementById('routineModalBody');
        if (!body || !editingRoutineDraft) return;

        const colorOptions = Object.entries(ROUTINE_COLORS).map(([k, v]) => `
            <button type="button" onclick="setRoutineDraftColor('${k}')"
                    class="w-7 h-7 rounded-full border-2 ${editingRoutineDraft.color === k ? 'border-white scale-110' : 'border-transparent opacity-60'}"
                    style="background:${v.grad}" title="${v.label}"></button>
        `).join('');

        const exList = editingRoutineDraft.exercises.map((ex, idx) => `
            <div class="flex items-center justify-between gap-2 p-3 rounded-xl surface-card">
                <div class="min-w-0 flex-1">
                    <div class="font-bold text-sm truncate">${idx + 1}. ${escapeHtml(ex.name)}</div>
                    <div class="text-xs text-muted-theme mt-0.5 tabular-nums">
                        ${ex.sets}×${escapeHtml(ex.reps)} · ${ex.weight > 0 ? `${ex.weight} kg` : 'Corpo libero'} · <span class="text-emerald-300">Riposo ${ex.restSeconds}s</span>
                    </div>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                    <button type="button" onclick="moveRoutineDraftExercise(${idx}, -1)" ${idx === 0 ? 'disabled' : ''} class="p-1.5 rounded-lg surface-card disabled:opacity-30"><i class="ph-bold ph-arrow-up text-xs"></i></button>
                    <button type="button" onclick="moveRoutineDraftExercise(${idx}, 1)" ${idx === editingRoutineDraft.exercises.length - 1 ? 'disabled' : ''} class="p-1.5 rounded-lg surface-card disabled:opacity-30"><i class="ph-bold ph-arrow-down text-xs"></i></button>
                    <button type="button" onclick="openExerciseModal('routine', ${idx})" class="p-1.5 rounded-lg surface-card text-sky-300"><i class="ph-bold ph-pencil-simple text-xs"></i></button>
                    <button type="button" onclick="removeRoutineDraftExercise(${idx})" class="p-1.5 rounded-lg surface-card text-rose-400"><i class="ph-bold ph-trash text-xs"></i></button>
                </div>
            </div>
        `).join('');

        body.innerHTML = `
            <div class="space-y-4">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-semibold text-muted-theme mb-1">Nome Scheda *</label>
                        <input type="text" id="rtNameInput" value="${escapeHtml(editingRoutineDraft.name)}" oninput="editingRoutineDraftName(this.value)" placeholder="es. Scheda A — Spinta" class="field-input w-full px-3.5 py-2.5 rounded-xl text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-muted-theme mb-1">Giorno / Sottotitolo</label>
                        <input type="text" id="rtSchedInput" value="${escapeHtml(editingRoutineDraft.scheduleNote)}" oninput="editingRoutineDraftSched(this.value)" placeholder="es. Lunedì · Petto & Spalle" class="field-input w-full px-3.5 py-2.5 rounded-xl text-sm">
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-semibold text-muted-theme mb-1.5">Colore Scheda</label>
                    <div class="flex items-center gap-2.5">${colorOptions}</div>
                </div>

                <div>
                    <label class="block text-xs font-semibold text-muted-theme mb-1">Note Scheda</label>
                    <textarea rows="2" oninput="editingRoutineDraftNotes(this.value)" placeholder="Indicazioni generali, riscaldamento..." class="field-input w-full px-3.5 py-2 rounded-xl text-sm resize-y">${escapeHtml(editingRoutineDraft.notes)}</textarea>
                </div>

                <div class="space-y-2">
                    <div class="flex items-center justify-between">
                        <h3 class="text-sm font-bold">Esercizi (${editingRoutineDraft.exercises.length})</h3>
                        <button type="button" onclick="openExerciseModal('routine', null)" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1">
                            <i class="ph-bold ph-plus"></i> Aggiungi Esercizio
                        </button>
                    </div>
                    <div class="space-y-2 max-h-60 overflow-y-auto pr-1">
                        ${exList || '<div class="text-xs text-faint-theme text-center py-5 surface-card rounded-xl">Nessun esercizio ancora. Clicca "+ Aggiungi Esercizio".</div>'}
                    </div>
                </div>

                <div class="flex justify-end gap-2 pt-2 border-t border-white/10">
                    <button type="button" onclick="closeModal('routineModal')" class="px-4 py-2.5 rounded-xl surface-card text-sm font-semibold">Annulla</button>
                    <button type="button" onclick="saveRoutineDraft()" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold shadow-lg shadow-emerald-500/25">Salva Scheda</button>
                </div>
            </div>
        `;
    }

    window.editingRoutineDraftName = (v) => { if (editingRoutineDraft) editingRoutineDraft.name = v; };
    window.editingRoutineDraftSched = (v) => { if (editingRoutineDraft) editingRoutineDraft.scheduleNote = v; };
    window.editingRoutineDraftNotes = (v) => { if (editingRoutineDraft) editingRoutineDraft.notes = v; };
    window.setRoutineDraftColor = (c) => { if (editingRoutineDraft) { editingRoutineDraft.color = c; renderRoutineModalBody(); } };

    window.moveRoutineDraftExercise = (idx, dir) => {
        if (!editingRoutineDraft) return;
        const next = idx + dir;
        if (next < 0 || next >= editingRoutineDraft.exercises.length) return;
        const arr = editingRoutineDraft.exercises;
        [arr[idx], arr[next]] = [arr[next], arr[idx]];
        renderRoutineModalBody();
    };

    window.removeRoutineDraftExercise = (idx) => {
        if (!editingRoutineDraft) return;
        editingRoutineDraft.exercises.splice(idx, 1);
        renderRoutineModalBody();
    };

    function saveRoutineDraft() {
        if (!editingRoutineDraft) return;
        const name = (editingRoutineDraft.name || '').trim();
        if (!name) {
            showToast('Inserisci un nome per la scheda.', 'warning');
            return;
        }
        editingRoutineDraft.name = name;

        if (editingRoutineDraft.id) {
            appData.routines = appData.routines.map(r => r.id === editingRoutineDraft.id ? editingRoutineDraft : r);
        } else {
            editingRoutineDraft.id = uid('rt');
            appData.routines.push(editingRoutineDraft);
        }
        persistData(appData, true);
        closeModal('routineModal');
        renderAll();
        showToast('Scheda salvata!', 'success');
    }
    window.saveRoutineDraft = saveRoutineDraft;

    function duplicateRoutine(routineId) {
        const orig = appData.routines.find(r => r.id === routineId);
        if (!orig) return;
        const copy = JSON.parse(JSON.stringify(orig));
        copy.id = uid('rt');
        copy.name = `${orig.name} (Copia)`;
        copy.exercises = copy.exercises.map(e => ({ ...e, id: uid('ex') }));
        appData.routines.push(copy);
        persistData(appData, true);
        renderRoutinesTab();
        showToast('Scheda duplicata!', 'success');
    }
    window.duplicateRoutine = duplicateRoutine;

    function deleteRoutine(routineId) {
        if (!confirm('Eliminare definitivamente questa scheda? Lo storico delle sessioni passate resterà salvato.')) return;
        appData.routines = appData.routines.filter(r => r.id !== routineId);
        persistData(appData, true);
        renderAll();
        showToast('Scheda eliminata.', 'info');
    }
    window.deleteRoutine = deleteRoutine;

    // --- EXERCISE MODAL (used both for Routine Editor & Live Session) ---
    function openExerciseModal(mode, index = null) {
        exerciseModalContext = { mode, index };
        let ex = null;
        if (mode === 'routine' && editingRoutineDraft && index !== null) {
            ex = editingRoutineDraft.exercises[index];
        } else if (mode === 'live' && activeSession && index !== null) {
            const liveEx = activeSession.exercises[index];
            ex = {
                name: liveEx.name,
                muscle: liveEx.muscle,
                type: liveEx.type,
                sets: liveEx.sets.length,
                reps: liveEx.targetReps,
                weight: liveEx.sets[0]?.weight ?? liveEx.targetWeight,
                restSeconds: liveEx.restSeconds,
                notes: liveEx.notes
            };
        }

        document.getElementById('exerciseModalTitle').textContent = ex ? 'Modifica Esercizio' : 'Aggiungi Esercizio';
        document.getElementById('exNameInput').value = ex?.name || '';
        document.getElementById('exMuscleInput').value = ex?.muscle || 'Petto';
        document.getElementById('exTypeInput').value = ex?.type || 'Bilanciere';
        document.getElementById('exSetsInput').value = ex?.sets ?? 4;
        document.getElementById('exRepsInput').value = ex?.reps || '8-10';
        document.getElementById('exWeightInput').value = ex?.weight ?? 0;
        document.getElementById('exRestInput').value = ex?.restSeconds ?? 90;
        document.getElementById('exNotesInput').value = ex?.notes || '';

        openModal('exerciseModal');
        setTimeout(() => document.getElementById('exNameInput')?.focus(), 80);
    }
    window.openExerciseModal = openExerciseModal;

    document.getElementById('exNameInput')?.addEventListener('change', (e) => {
        const val = e.target.value.trim().toLowerCase();
        const match = EXERCISE_CATALOG.find(item => item.name.toLowerCase() === val);
        if (match) {
            document.getElementById('exMuscleInput').value = match.muscle;
            document.getElementById('exTypeInput').value = match.type;
        }
        const lastPerf = getLastExercisePerformance(appData.sessions, e.target.value);
        if (lastPerf && parseFloat(document.getElementById('exWeightInput').value) === 0 && lastPerf.maxWeight > 0) {
            document.getElementById('exWeightInput').value = lastPerf.maxWeight;
        }
    });

    document.getElementById('exerciseForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!exerciseModalContext) return;

        const payload = normalizeExercise({
            name: document.getElementById('exNameInput').value,
            muscle: document.getElementById('exMuscleInput').value,
            type: document.getElementById('exTypeInput').value,
            sets: document.getElementById('exSetsInput').value,
            reps: document.getElementById('exRepsInput').value,
            weight: document.getElementById('exWeightInput').value,
            restSeconds: document.getElementById('exRestInput').value,
            notes: document.getElementById('exNotesInput').value
        });

        if (exerciseModalContext.mode === 'routine' && editingRoutineDraft) {
            if (exerciseModalContext.index !== null) {
                const oldId = editingRoutineDraft.exercises[exerciseModalContext.index]?.id;
                editingRoutineDraft.exercises[exerciseModalContext.index] = { ...payload, id: oldId || payload.id };
            } else {
                editingRoutineDraft.exercises.push(payload);
            }
            closeModal('exerciseModal');
            renderRoutineModalBody();
        } else if (exerciseModalContext.mode === 'live' && activeSession) {
            if (exerciseModalContext.index !== null) {
                const target = activeSession.exercises[exerciseModalContext.index];
                target.name = payload.name;
                target.muscle = payload.muscle;
                target.type = payload.type;
                target.restSeconds = payload.restSeconds;
                target.targetReps = payload.reps;
                target.targetWeight = payload.weight;
                target.notes = payload.notes;
                while (target.sets.length < payload.sets) {
                    target.sets.push({ weight: payload.weight, reps: payload.reps, done: false });
                }
            } else {
                const lastPerf = getLastExercisePerformance(appData.sessions, payload.name);
                const sets = [];
                for (let i = 0; i < payload.sets; i++) {
                    const prevW = lastPerf?.sets?.[i]?.weight ?? lastPerf?.sets?.[0]?.weight;
                    sets.push({
                        weight: payload.weight > 0 ? payload.weight : (prevW || 0),
                        reps: payload.reps,
                        done: false
                    });
                }
                const newLiveEx = {
                    id: uid('wex'),
                    templateExerciseId: null,
                    name: payload.name,
                    muscle: payload.muscle,
                    type: payload.type,
                    restSeconds: payload.restSeconds,
                    targetReps: payload.reps,
                    targetWeight: payload.weight,
                    notes: payload.notes,
                    completed: false,
                    sets
                };
                activeSession.exercises.push(newLiveEx);
                expandedExerciseId = newLiveEx.id;
            }
            saveActiveSession(activeSession);
            closeModal('exerciseModal');
            renderWorkoutTab();
        }
    });

    // =========================================================================
    // TAB 3: STORICO SESSIONI
    // =========================================================================
    function renderHistoryTab() {
        const container = document.getElementById('tab-history');
        if (!container) return;

        // Current Week Mon-Sun strip
        const today = new Date();
        const dayIdx = (today.getDay() + 6) % 7; // Mon=0..Sun=6
        const monday = new Date(today);
        monday.setDate(today.getDate() - dayIdx);
        monday.setHours(0, 0, 0, 0);

        const weekDays = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map((lbl, i) => {
            const d = new Date(monday);
            d.setDate(monday.getDate() + i);
            const ymd = toLocalYMD(d);
            const hasSes = appData.sessions.some(s => toLocalYMD(new Date(s.date)) === ymd);
            const isToday = ymd === toLocalYMD(today);
            return `
                <div class="flex flex-col items-center py-2 rounded-xl ${hasSes ? 'bg-emerald-500/20 border border-emerald-400/35 text-emerald-300' : 'surface-card text-muted-theme'} ${isToday ? 'ring-2 ring-indigo-400/50' : ''}">
                    <span class="text-[10px] font-semibold">${lbl}</span>
                    <span class="text-xs font-extrabold mt-0.5">${d.getDate()}</span>
                    <span class="mt-1 w-1.5 h-1.5 rounded-full ${hasSes ? 'bg-emerald-400' : 'bg-transparent'}"></span>
                </div>
            `;
        }).join('');

        const sorted = [...appData.sessions].sort((a, b) => new Date(b.date) - new Date(a.date));
        const filtered = sorted.filter(ses => {
            if (historyFilterRoutine !== 'all' && ses.routineName !== historyFilterRoutine) return false;
            if (historySearch.trim()) {
                const q = historySearch.trim().toLowerCase();
                const inName = (ses.routineName || '').toLowerCase().includes(q);
                const inNotes = (ses.notes || '').toLowerCase().includes(q);
                const inEx = (ses.exercises || []).some(e => (e.name || '').toLowerCase().includes(q));
                return inName || inNotes || inEx;
            }
            return true;
        });

        const uniqueRoutineNames = Array.from(new Set(appData.sessions.map(s => s.routineName).filter(Boolean)));

        const sessionCards = filtered.map(ses => {
            const st = calculateSessionVolume(ses);
            return `
                <div onclick="openSessionDetail('${escapeHtml(ses.id)}')" class="surface-panel surface-card-interactive rounded-2xl p-4 cursor-pointer space-y-2.5">
                    <div class="flex items-start justify-between gap-2">
                        <div class="min-w-0">
                            <div class="text-[11px] font-semibold text-emerald-400">${formatDateIT(ses.date, true)}</div>
                            <h3 class="text-base font-extrabold truncate mt-0.5">${escapeHtml(ses.routineName)}</h3>
                        </div>
                        <span class="px-2.5 py-1 rounded-xl surface-card text-xs font-bold tabular-nums shrink-0">${formatDuration(ses.durationSeconds)}</span>
                    </div>

                    <div class="flex flex-wrap items-center gap-2 text-xs text-muted-theme">
                        <span><strong class="text-white">${ses.exercises.length}</strong> esercizi</span>
                        <span>·</span>
                        <span><strong class="text-emerald-300 tabular-nums">${st.doneSets}</strong> serie</span>
                        <span>·</span>
                        <span>Volume <strong class="text-white tabular-nums">${st.volume.toLocaleString('it-IT')} kg</strong></span>
                    </div>

                    ${ses.notes ? `<p class="text-xs text-muted-theme italic line-clamp-2">"${escapeHtml(ses.notes)}"</p>` : ''}
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <div class="surface-panel rounded-2xl p-4 space-y-2.5">
                <div class="flex items-center justify-between">
                    <h2 class="text-sm font-bold">Questa Settimana</h2>
                    <span class="text-xs text-muted-theme">${appData.sessions.length} sessioni totali</span>
                </div>
                <div class="grid grid-cols-7 gap-1.5">${weekDays}</div>
            </div>

            <div class="flex flex-col sm:flex-row gap-2.5">
                <div class="relative flex-1">
                    <i class="ph ph-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-faint-theme"></i>
                    <input type="text" value="${escapeHtml(historySearch)}" oninput="setHistorySearch(this.value)" placeholder="Cerca esercizio, scheda o appunti..." class="field-input w-full pl-9 pr-3 py-2.5 rounded-xl text-xs">
                </div>
                <select onchange="setHistoryRoutineFilter(this.value)" class="field-input px-3 py-2.5 rounded-xl text-xs font-semibold">
                    <option value="all" ${historyFilterRoutine === 'all' ? 'selected' : ''}>Tutte le schede</option>
                    ${uniqueRoutineNames.map(n => `<option value="${escapeHtml(n)}" ${historyFilterRoutine === n ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('')}
                </select>
            </div>

            <div class="space-y-3">
                ${sessionCards || `
                    <div class="surface-panel rounded-2xl p-8 text-center space-y-2">
                        <i class="ph-bold ph-calendar-blank text-3xl text-faint-theme"></i>
                        <p class="text-sm font-bold">Nessuna sessione registrata</p>
                        <p class="text-xs text-muted-theme">Avvia una scheda dalla tab "Allena" per iniziare a tracciare i tuoi progressi.</p>
                    </div>
                `}
            </div>
        `;
    }

    window.setHistorySearch = (v) => { historySearch = v; renderHistoryTab(); };
    window.setHistoryRoutineFilter = (v) => { historyFilterRoutine = v; renderHistoryTab(); };

    function openSessionDetail(sessionId) {
        const ses = appData.sessions.find(s => s.id === sessionId);
        if (!ses) return;
        const st = calculateSessionVolume(ses);
        document.getElementById('sessionDetailTitle').textContent = ses.routineName;

        const exHtml = (ses.exercises || []).map(ex => {
            const setsText = (ex.sets || []).map((s, idx) =>
                `<span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg ${s.done ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25' : 'bg-white/5 text-faint-theme'} text-xs tabular-nums">
                    #${idx + 1}: <strong>${s.weight}kg</strong>×${escapeHtml(s.reps || '-')}
                </span>`
            ).join('');
            return `
                <div class="surface-card rounded-xl p-3 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-bold text-sm">${escapeHtml(ex.name)}</span>
                        <span class="text-[11px] text-faint-theme">${escapeHtml(ex.muscle)}</span>
                    </div>
                    <div class="flex flex-wrap gap-1.5">${setsText}</div>
                    ${ex.notes ? `<p class="text-xs text-muted-theme italic">${escapeHtml(ex.notes)}</p>` : ''}
                </div>
            `;
        }).join('');

        document.getElementById('sessionDetailBody').innerHTML = `
            <div class="space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-theme">
                    <span><i class="ph-bold ph-calendar"></i> ${formatDateIT(ses.date, true)}</span>
                    <span>Durata: <strong class="text-white">${formatDuration(ses.durationSeconds)}</strong> · Volume: <strong class="text-emerald-300">${st.volume.toLocaleString('it-IT')} kg</strong></span>
                </div>

                <div class="space-y-2.5 max-h-72 overflow-y-auto pr-1">${exHtml}</div>

                <div>
                    <label class="block text-xs font-semibold text-muted-theme mb-1">Appunti sessione</label>
                    <textarea id="detailSessionNotesInput" rows="2" class="field-input w-full px-3 py-2 rounded-xl text-xs resize-y">${escapeHtml(ses.notes || '')}</textarea>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                    <button type="button" onclick="deleteHistorySession('${escapeHtml(ses.id)}')" class="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white text-xs font-bold">
                        <i class="ph-bold ph-trash"></i> Elimina
                    </button>
                    <div class="flex items-center gap-2">
                        <button type="button" onclick="saveHistorySessionNotes('${escapeHtml(ses.id)}')" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">Salva Appunti</button>
                    </div>
                </div>
            </div>
        `;
        openModal('sessionDetailModal');
    }
    window.openSessionDetail = openSessionDetail;

    window.saveHistorySessionNotes = (id) => {
        const ses = appData.sessions.find(s => s.id === id);
        if (!ses) return;
        const val = document.getElementById('detailSessionNotesInput')?.value || '';
        ses.notes = val.trim();
        persistData(appData, true);
        closeModal('sessionDetailModal');
        renderHistoryTab();
        showToast('Appunti aggiornati!', 'success');
    };

    window.deleteHistorySession = (id) => {
        if (!confirm('Eliminare questa sessione dallo storico?')) return;
        appData.sessions = appData.sessions.filter(s => s.id !== id);
        persistData(appData, true);
        closeModal('sessionDetailModal');
        renderHistoryTab();
        showToast('Sessione eliminata.', 'info');
    };

    // =========================================================================
    // TAB 4: STATISTICHE, GRAFICI, PESO CORPOREO & APPUNTI
    // =========================================================================
    function renderStatsTab() {
        const container = document.getElementById('tab-stats');
        if (!container) return;

        const allExercises = getAllExerciseNames(appData);
        if (!selectedStatsExercise || !allExercises.includes(selectedStatsExercise)) {
            // Prefer first exercise that has history
            const withHistory = allExercises.find(n => getExerciseHistoryPoints(appData.sessions, n).length > 0);
            selectedStatsExercise = withHistory || allExercises[0] || '';
        }

        const exPoints = selectedStatsExercise ? getExerciseHistoryPoints(appData.sessions, selectedStatsExercise) : [];
        const prMaxWeight = exPoints.length > 0 ? Math.max(...exPoints.map(p => p.maxWeight)) : 0;
        const pr1RM = exPoints.length > 0 ? Math.max(...exPoints.map(p => p.est1RM)) : 0;
        const prVol = exPoints.length > 0 ? Math.max(...exPoints.map(p => p.volume)) : 0;

        // Body weight stats
        const bws = [...appData.bodyWeights].sort((a, b) => a.date.localeCompare(b.date));
        const latestBw = bws[bws.length - 1] || null;
        const firstBw = bws[0] || null;
        const bwDiff = (latestBw && firstBw && bws.length > 1) ? Math.round((latestBw.weight - firstBw.weight) * 10) / 10 : null;

        // Weekly workouts last 8 weeks
        const weeklyBars = [];
        const now = new Date();
        const currDay = (now.getDay() + 6) % 7;
        const thisMonday = new Date(now);
        thisMonday.setDate(now.getDate() - currDay);
        thisMonday.setHours(0, 0, 0, 0);

        for (let w = 7; w >= 0; w--) {
            const start = new Date(thisMonday);
            start.setDate(thisMonday.getDate() - w * 7);
            const end = new Date(start);
            end.setDate(start.getDate() + 7);
            const count = appData.sessions.filter(s => {
                const d = new Date(s.date);
                return d >= start && d < end;
            }).length;
            weeklyBars.push({
                label: `${start.getDate()}/${start.getMonth() + 1}`,
                value: count,
                color: w === 0 ? '#10b981' : '#6366f1'
            });
        }

        const bwRowsHtml = [...bws].reverse().slice(0, 8).map(b => `
            <div class="flex items-center justify-between gap-2 py-2 border-b border-white/5 last:border-b-0 text-xs">
                <div>
                    <span class="font-bold tabular-nums">${b.weight} kg</span>
                    ${b.bodyFat ? `<span class="text-muted-theme ml-1.5">${b.bodyFat}% BF</span>` : ''}
                    <span class="text-faint-theme ml-2">${formatDateIT(b.date)}</span>
                    ${b.note ? `<span class="block text-[11px] text-muted-theme">${escapeHtml(b.note)}</span>` : ''}
                </div>
                <button type="button" onclick="deleteBodyWeight('${escapeHtml(b.id)}')" class="p-1.5 text-faint-theme hover:text-rose-400" title="Elimina misura">
                    <i class="ph-bold ph-trash"></i>
                </button>
            </div>
        `).join('');

        const notesHtml = appData.gymNotes.map(n => `
            <div class="surface-card rounded-xl p-3 space-y-1.5">
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <span class="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-400/25 mb-1">${escapeHtml(n.tag)}</span>
                        <h4 class="font-bold text-sm">${escapeHtml(n.title)}</h4>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                        <button type="button" onclick="openGymNoteModal('${escapeHtml(n.id)}')" class="p-1.5 text-muted-theme hover:text-white"><i class="ph-bold ph-pencil-simple text-sm"></i></button>
                        <button type="button" onclick="deleteGymNote('${escapeHtml(n.id)}')" class="p-1.5 text-faint-theme hover:text-rose-400"><i class="ph-bold ph-trash text-sm"></i></button>
                    </div>
                </div>
                <p class="text-xs text-muted-theme whitespace-pre-line leading-relaxed">${escapeHtml(n.content)}</p>
            </div>
        `).join('');

        const subTabsNav = `
            <div class="grid grid-cols-3 gap-1.5 p-1 rounded-2xl surface-card max-w-md">
                <button type="button" onclick="setStatsSubTab('progress')" class="sub-pill-btn ${statsSubTab === 'progress' ? 'active' : 'text-muted-theme'} py-2 px-3 rounded-xl border border-transparent text-xs font-bold transition-all">
                    Progressi
                </button>
                <button type="button" onclick="setStatsSubTab('weight')" class="sub-pill-btn ${statsSubTab === 'weight' ? 'active' : 'text-muted-theme'} py-2 px-3 rounded-xl border border-transparent text-xs font-bold transition-all">
                    Peso Corporeo
                </button>
                <button type="button" onclick="setStatsSubTab('notes')" class="sub-pill-btn ${statsSubTab === 'notes' ? 'active' : 'text-muted-theme'} py-2 px-3 rounded-xl border border-transparent text-xs font-bold transition-all">
                    Appunti (${appData.gymNotes.length})
                </button>
            </div>
        `;

        if (statsSubTab === 'progress') {
            container.innerHTML = `
                ${subTabsNav}
                <div class="surface-panel rounded-2xl p-4 sm:p-5 space-y-4">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 class="text-base sm:text-lg font-extrabold flex items-center gap-2">
                                <i class="ph-bold ph-chart-line-up text-emerald-400"></i> Progressione Carichi
                            </h2>
                            <p class="text-xs text-muted-theme">Peso massimo, 1RM stimato e volume per esercizio</p>
                        </div>
                        <select onchange="setStatsExercise(this.value)" class="field-input px-3 py-2 rounded-xl text-xs font-bold max-w-full sm:max-w-xs">
                            ${allExercises.map(n => `<option value="${escapeHtml(n)}" ${n === selectedStatsExercise ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('')}
                        </select>
                    </div>

                    <div class="grid grid-cols-3 gap-2 text-center">
                        <div class="surface-card rounded-xl p-2.5">
                            <div class="text-[10px] text-faint-theme uppercase font-semibold">Record Max</div>
                            <div class="text-base font-extrabold tabular-nums text-emerald-400">${prMaxWeight > 0 ? `${prMaxWeight} kg` : '—'}</div>
                        </div>
                        <div class="surface-card rounded-xl p-2.5">
                            <div class="text-[10px] text-faint-theme uppercase font-semibold">1RM Stimato</div>
                            <div class="text-base font-extrabold tabular-nums text-indigo-300">${pr1RM > 0 ? `${pr1RM} kg` : '—'}</div>
                        </div>
                        <div class="surface-card rounded-xl p-2.5">
                            <div class="text-[10px] text-faint-theme uppercase font-semibold">Best Volume</div>
                            <div class="text-base font-extrabold tabular-nums text-amber-300">${prVol > 0 ? `${prVol} kg` : '—'}</div>
                        </div>
                    </div>

                    <div class="flex items-center gap-1.5">
                        <button type="button" onclick="setChartMetric('maxWeight')" class="px-3 py-1.5 rounded-xl text-xs font-bold ${selectedChartMetric === 'maxWeight' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35' : 'surface-card text-muted-theme'}">Peso Max</button>
                        <button type="button" onclick="setChartMetric('est1RM')" class="px-3 py-1.5 rounded-xl text-xs font-bold ${selectedChartMetric === 'est1RM' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/35' : 'surface-card text-muted-theme'}">1RM Stimato</button>
                        <button type="button" onclick="setChartMetric('volume')" class="px-3 py-1.5 rounded-xl text-xs font-bold ${selectedChartMetric === 'volume' ? 'bg-amber-500/20 text-amber-300 border border-amber-400/35' : 'surface-card text-muted-theme'}">Volume</button>
                    </div>

                    <div id="exerciseChartBox" class="pt-1"></div>
                </div>

                <div class="surface-panel rounded-2xl p-4 sm:p-5 space-y-3">
                    <div>
                        <h2 class="text-base font-extrabold flex items-center gap-2">
                            <i class="ph-bold ph-fire text-amber-400"></i> Frequenza Settimanale
                        </h2>
                        <p class="text-xs text-muted-theme">Sessioni completate nelle ultime 8 settimane</p>
                    </div>
                    <div id="weeklyFreqChartBox"></div>
                </div>
            `;

            const exChartPts = exPoints.map(p => ({
                label: formatShortDate(p.date),
                value: selectedChartMetric === 'est1RM' ? p.est1RM : (selectedChartMetric === 'volume' ? p.volume : p.maxWeight),
                sub: `${p.setsCount} serie`
            }));
            const exColor = selectedChartMetric === 'est1RM' ? '#6366f1' : (selectedChartMetric === 'volume' ? '#f59e0b' : '#10b981');
            window.GymCharts.renderLineChart(document.getElementById('exerciseChartBox'), exChartPts, {
                unit: 'kg',
                color: exColor,
                emptyText: 'Completa almeno una sessione con questo esercizio per vedere il grafico.'
            });
            window.GymCharts.renderBarChart(document.getElementById('weeklyFreqChartBox'), weeklyBars, {
                color: '#6366f1'
            });
        } else if (statsSubTab === 'weight') {
            container.innerHTML = `
                ${subTabsNav}
                <div class="surface-panel rounded-2xl p-4 sm:p-5 space-y-4">
                    <div class="flex items-center justify-between gap-2">
                        <div>
                            <h2 class="text-base sm:text-lg font-extrabold flex items-center gap-2">
                                <i class="ph-bold ph-scales text-sky-400"></i> Peso Corporeo
                            </h2>
                            <p class="text-xs text-muted-theme">
                                ${latestBw ? `Attuale: <strong class="text-white">${latestBw.weight} kg</strong>` : 'Nessun peso registrato'}
                                ${bwDiff !== null ? ` · Variazione: <strong class="${bwDiff >= 0 ? 'text-emerald-300' : 'text-sky-300'}">${bwDiff > 0 ? '+' : ''}${bwDiff} kg</strong>` : ''}
                            </p>
                        </div>
                        <button type="button" onclick="openWeightModal()" class="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1">
                            <i class="ph-bold ph-plus"></i> Registra Peso
                        </button>
                    </div>

                    <div id="bodyWeightChartBox"></div>

                    ${bws.length > 0 ? `<div class="max-h-72 overflow-y-auto pr-1 divide-y divide-white/5">${bwRowsHtml}</div>` : ''}
                </div>
            `;
            const bwPts = bws.map(b => ({
                label: formatShortDate(b.date),
                value: b.weight,
                sub: b.bodyFat ? `${b.bodyFat}% BF` : ''
            }));
            window.GymCharts.renderLineChart(document.getElementById('bodyWeightChartBox'), bwPts, {
                unit: 'kg',
                color: '#38bdf8',
                goalValue: appData.bodyWeightGoal,
                emptyText: 'Registra il tuo peso corporeo per visualizzare l\'andamento.'
            });
        } else {
            container.innerHTML = `
                ${subTabsNav}
                <div class="surface-panel rounded-2xl p-4 sm:p-5 space-y-3.5">
                    <div class="flex items-center justify-between gap-2">
                        <div>
                            <h2 class="text-base sm:text-lg font-extrabold flex items-center gap-2">
                                <i class="ph-bold ph-notebook text-indigo-400"></i> Appunti &amp; Diario Palestra
                            </h2>
                            <p class="text-xs text-muted-theme">Obiettivi, note tecniche, alimentazione o recupero</p>
                        </div>
                        <button type="button" onclick="openGymNoteModal()" class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1">
                            <i class="ph-bold ph-plus"></i> Nuovo Appunto
                        </button>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        ${notesHtml || '<div class="col-span-full text-xs text-faint-theme text-center py-8">Nessun appunto salvato.</div>'}
                    </div>
                </div>
            `;
        }
    }

    window.setStatsSubTab = (t) => { statsSubTab = t; renderStatsTab(); };
    window.setStatsExercise = (val) => { selectedStatsExercise = val; renderStatsTab(); };
    window.setChartMetric = (m) => { selectedChartMetric = m; renderStatsTab(); };

    // --- BODY WEIGHT MODAL ---
    function openWeightModal() {
        const todayStr = toLocalYMD(new Date());
        document.getElementById('bwDateInput').value = todayStr;
        const last = appData.bodyWeights[appData.bodyWeights.length - 1];
        document.getElementById('bwWeightInput').value = last ? last.weight : '';
        document.getElementById('bwBodyFatInput').value = last?.bodyFat ?? '';
        document.getElementById('bwGoalInput').value = appData.bodyWeightGoal ?? '';
        document.getElementById('bwNoteInput').value = '';
        openModal('weightModal');
        setTimeout(() => document.getElementById('bwWeightInput')?.focus(), 80);
    }
    window.openWeightModal = openWeightModal;

    document.getElementById('weightForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const date = document.getElementById('bwDateInput').value;
        const weight = parseFloat(document.getElementById('bwWeightInput').value);
        const bfRaw = document.getElementById('bwBodyFatInput').value;
        const goalRaw = document.getElementById('bwGoalInput').value;
        const note = document.getElementById('bwNoteInput').value.trim();

        if (!date || isNaN(weight)) return;

        // Replace entry on same date if exists
        const existingIdx = appData.bodyWeights.findIndex(b => b.date === date);
        const entry = {
            id: existingIdx >= 0 ? appData.bodyWeights[existingIdx].id : uid('bw'),
            date,
            weight: Math.round(weight * 10) / 10,
            bodyFat: bfRaw !== '' ? Math.round(parseFloat(bfRaw) * 10) / 10 : null,
            note
        };
        if (existingIdx >= 0) appData.bodyWeights[existingIdx] = entry;
        else appData.bodyWeights.push(entry);

        appData.bodyWeights.sort((a, b) => a.date.localeCompare(b.date));
        appData.bodyWeightGoal = goalRaw !== '' ? Math.round(parseFloat(goalRaw) * 10) / 10 : null;

        persistData(appData, true);
        closeModal('weightModal');
        renderCurrentTab();
        showToast(`Peso registrato: ${entry.weight} kg`, 'success');
    });

    window.deleteBodyWeight = (id) => {
        if (!confirm('Eliminare questa misurazione?')) return;
        appData.bodyWeights = appData.bodyWeights.filter(b => b.id !== id);
        persistData(appData, true);
        renderStatsTab();
    };

    // --- GYM NOTES MODAL ---
    function openGymNoteModal(noteId = null) {
        editingNoteId = noteId;
        const existing = noteId ? appData.gymNotes.find(n => n.id === noteId) : null;
        document.getElementById('gymNoteModalTitle').textContent = existing ? 'Modifica Appunto' : 'Nuovo Appunto';
        document.getElementById('gnTitleInput').value = existing?.title || '';
        document.getElementById('gnTagInput').value = existing?.tag || 'Generale';
        document.getElementById('gnContentInput').value = existing?.content || '';
        openModal('gymNoteModal');
    }
    window.openGymNoteModal = openGymNoteModal;

    document.getElementById('gymNoteForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('gnTitleInput').value.trim();
        const tag = document.getElementById('gnTagInput').value;
        const content = document.getElementById('gnContentInput').value.trim();
        if (!title || !content) return;

        if (editingNoteId) {
            appData.gymNotes = appData.gymNotes.map(n => n.id === editingNoteId ? {
                ...n, title, tag, content, updatedAt: new Date().toISOString()
            } : n);
        } else {
            appData.gymNotes.unshift({
                id: uid('gn'),
                title,
                tag,
                content,
                updatedAt: new Date().toISOString()
            });
        }
        persistData(appData, true);
        closeModal('gymNoteModal');
        renderStatsTab();
        showToast('Appunto salvato!', 'success');
    });

    window.deleteGymNote = (id) => {
        if (!confirm('Eliminare questo appunto?')) return;
        appData.gymNotes = appData.gymNotes.filter(n => n.id !== id);
        persistData(appData, true);
        renderStatsTab();
    };

    // --- BACKUP JSON ---
    function exportBackupJson() {
        const blob = new Blob([JSON.stringify(appData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `gymhub_backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Backup esportato!', 'success');
    }
    window.exportBackupJson = exportBackupJson;

    function importBackupJson(event) {
        const file = event.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(reader.result);
                appData = window.GymStorage.normalizeData(parsed);
                persistData(appData, true);
                applyThemeFromData();
                window.GymTimer.applySettings(appData.settings);
                renderAll();
                closeModal('backupModal');
                showToast('Backup importato con successo!', 'success');
            } catch {
                showToast('File JSON non valido.', 'error');
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    }
    window.importBackupJson = importBackupJson;

    // --- CODE SNIPPET MODAL ---
    function openSnippetModal() {
        parsedSnippetDraft = null;
        const input = document.getElementById('snippetCodeInput');
        if (input && !input.value.trim()) {
            previewSnippetInput();
        } else {
            previewSnippetInput();
        }
        openModal('snippetModal');
        setTimeout(() => input?.focus(), 80);
    }
    window.openSnippetModal = openSnippetModal;

    function previewSnippetInput() {
        const input = document.getElementById('snippetCodeInput');
        const box = document.getElementById('snippetPreviewBox');
        const btn = document.getElementById('applySnippetBtn');
        if (!input || !box || !btn) return;

        const raw = input.value.trim();
        if (!raw) {
            parsedSnippetDraft = null;
            btn.disabled = true;
            box.innerHTML = `<span class="text-faint-theme">Incolla uno snippet qui sopra per vedere l'anteprima delle modifiche prima di applicarle.</span>`;
            return;
        }

        const res = parseSnippet(raw);
        if (!res.ok) {
            parsedSnippetDraft = null;
            btn.disabled = true;
            box.innerHTML = `<div class="text-rose-300 font-semibold flex items-start gap-2"><i class="ph-bold ph-warning-circle text-base shrink-0 mt-0.5"></i><span>${escapeHtml(res.error)}</span></div>`;
            return;
        }

        parsedSnippetDraft = res.snippet;
        btn.disabled = false;
        box.innerHTML = `
            <div class="text-emerald-300 font-bold flex items-center gap-1.5 mb-1">
                <i class="ph-bold ph-check-circle text-base"></i> Snippet valido — pronto da applicare
            </div>
            <ul class="space-y-0.5 text-muted-theme list-disc list-inside">
                ${res.summary.map(line => `<li>${escapeHtml(line)}</li>`).join('')}
            </ul>
        `;
    }
    window.previewSnippetInput = previewSnippetInput;

    function applyPastedSnippet() {
        if (!parsedSnippetDraft) return;
        appData = applySnippet(appData, parsedSnippetDraft);
        persistData(appData, true);
        applyThemeFromData();
        renderAll();
        closeModal('snippetModal');
        showToast('Snippet applicato e sincronizzato!', 'success');
    }
    window.applyPastedSnippet = applyPastedSnippet;

    async function pasteSnippetFromClipboard() {
        try {
            const text = await navigator.clipboard.readText();
            const input = document.getElementById('snippetCodeInput');
            if (input) {
                input.value = text;
                previewSnippetInput();
            }
        } catch {
            showToast('Usa Incolla (Ctrl+V / tocco lungo) nel campo di testo.', 'info');
        }
    }
    window.pasteSnippetFromClipboard = pasteSnippetFromClipboard;

    async function loadCurrentRoutinesIntoSnippet() {
        const txt = buildExportSnippet(appData);
        const input = document.getElementById('snippetCodeInput');
        if (input) {
            input.value = txt;
            previewSnippetInput();
        }
        try {
            await navigator.clipboard.writeText(txt);
            showToast('Schede attuali caricate e copiate negli appunti!', 'success');
        } catch {
            showToast('Schede attuali caricate nell\'editor.', 'info');
        }
    }
    window.loadCurrentRoutinesIntoSnippet = loadCurrentRoutinesIntoSnippet;

    function fillSnippetExample() {
        const example = {
            mode: 'merge',
            routines: [
                {
                    name: 'Scheda Petto & Tricipiti',
                    color: 'emerald',
                    scheduleNote: 'Lunedì',
                    exercises: [
                        { name: 'Panca Piana Bilanciere', muscle: 'Petto', type: 'Bilanciere', sets: 4, reps: '6-8', weight: 65, restSeconds: 120, notes: 'Fermo al petto' },
                        { name: 'Pushdown Cavi Corda', muscle: 'Tricipiti', type: 'Cavi', sets: 3, reps: '12', weight: 22.5, restSeconds: 60 }
                    ]
                }
            ]
        };
        const input = document.getElementById('snippetCodeInput');
        if (input) {
            input.value = JSON.stringify(example, null, 2);
            previewSnippetInput();
        }
    }
    window.fillSnippetExample = fillSnippetExample;

    function clearSnippetInput() {
        const input = document.getElementById('snippetCodeInput');
        if (input) {
            input.value = '';
            previewSnippetInput();
            input.focus();
        }
    }
    window.clearSnippetInput = clearSnippetInput;

    // --- INIT ---
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            ['timerModal', 'routineModal', 'exerciseModal', 'finishWorkoutModal', 'sessionDetailModal', 'weightModal', 'gymNoteModal', 'backupModal', 'snippetModal']
                .forEach(closeModal);
        }
    });

    registerPWA();
    applyThemeFromData();
    window.GymTimer.applySettings(appData.settings);
    renderAll();
    switchTab('workout');
    syncFromCloud(false);
})();
