// --- MOTORE DATI & CLOUD SYNC (Supabase + localStorage + Google Calendar) ---
class LifeHubDataManager {
    constructor() {
        this.supabaseUrl = localStorage.getItem('hub_supabase_url') || 'https://bbskvjxrutsrznwcrlmi.supabase.co';
        this.anonKey = localStorage.getItem('hub_anon_key') || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJic2t2anhydXRzcnpud2NybG1pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMwMzIwMDIsImV4cCI6MjEwODYwODAwMn0.l_nFrRcMWn6LDzyI8AJEoc1_J33hAePmNbXTDolVvxU';
        
        // Variabili Google Calendar
        this.gcalId = localStorage.getItem('hub_gcal_id') || '';
        this.gcalApiKey = localStorage.getItem('hub_gcal_apikey') || '';
        this.gcalCache = [];
        this.lastGCalError = null;
        
        this.saveTimeout = null;
        this.retryTimeout = null;
        this.isSyncing = false;
        this.pendingRepush = false;
        this.retryAttempt = 0;
        this.lastToastErrorAt = 0;
        this.deviceId = localStorage.getItem('hub_device_id');
        if (!this.deviceId) {
            this.deviceId = 'dev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
            try { localStorage.setItem('hub_device_id', this.deviceId); } catch(e) {}
        }
        this.lastSyncedAt = parseInt(localStorage.getItem('hub_last_synced_at') || '0', 10) || 0;
        
        this.defaultData = {
            version: "5.1",
            _updatedAt: 0,
            _deviceId: this.deviceId,
            _deletedIds: {},
            spheres: [], projects: [], subprojects: [], tasks: [], contacts: [],
            calendarBlocks: [],
            dailyNotes: {},
            gcalCompleted: [],
            trash: [],
            pages: [],
            savedTaskViews: [],
            documentTypes: [
                { id: 'riunione', name: 'Riunione', color: '#64748b' },
                { id: 'colloquio', name: 'Colloquio', color: '#10b981' },
                { id: 'call', name: 'Call', color: '#0ea5e9' },
                { id: 'appunti', name: 'Appunti', color: '#f59e0b' },
                { id: 'brief', name: 'Brief', color: '#8b5cf6' },
                { id: 'verbale', name: 'Verbale', color: '#14b8a6' },
                { id: 'altro', name: 'Altro', color: '#94a3b8' }
            ],
            pinnedLevels: [{id: 'pl_default', name: 'In Evidenza'}],
            features: {
                dashboardAgenda: true,
                eisenhowerMatrix: true,
                habitsTracker: true,
                contacts: true,
                timeBlocks: true,
                projectTimeline: true
            }
        };
        
        this.data = JSON.parse(JSON.stringify(this.defaultData));
    }

    isConfigured() { return this.supabaseUrl.length > 0 && this.anonKey.length > 0; }

    updateSyncStatusUI(status) {
        const btn = document.getElementById('syncBtn');
        if (btn) {
            if (status === 'syncing') btn.innerHTML = '<i class="fas fa-spinner fa-spin text-base"></i>';
            else if (status === 'synced') btn.innerHTML = '<i class="fas fa-check text-green-500 text-base"></i>';
            else if (status === 'pending') btn.innerHTML = '<i class="fas fa-cloud-upload-alt text-amber-500 text-base" title="Salvataggio cloud in coda"></i>';
            else if (status === 'error') btn.innerHTML = '<i class="fas fa-exclamation-triangle text-red-500 text-base" title="Errore sync cloud - riprovo"></i>';
            else btn.innerHTML = '<i class="fas fa-cloud-sync text-base"></i>';
        }
        const mobileBadge = document.getElementById('mobileSyncStatusDot');
        if (mobileBadge) {
            mobileBadge.className = status === 'error'
                ? 'w-2 h-2 rounded-full bg-red-500 inline-block ml-1 animate-pulse'
                : (status === 'pending' || status === 'syncing'
                    ? 'w-2 h-2 rounded-full bg-amber-400 inline-block ml-1 animate-pulse'
                    : 'hidden');
        }
    }

    markDeleted(id) {
        if (!id) return;
        if (!this.data._deletedIds || typeof this.data._deletedIds !== 'object') this.data._deletedIds = {};
        this.data._deletedIds[id] = Date.now();
        const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
        Object.keys(this.data._deletedIds).forEach(k => {
            if ((this.data._deletedIds[k] || 0) < cutoff) delete this.data._deletedIds[k];
        });
    }

    unmarkDeleted(id) {
        if (!id || !this.data._deletedIds) return;
        delete this.data._deletedIds[id];
    }

    mergeStates(localRaw, remoteRaw, opts = {}) {
        const preferLocal = opts.preferLocal !== false;
        const local = this.migrateData(localRaw || {});
        const remote = this.migrateData(remoteRaw || {});
        const merged = this.migrateData(preferLocal ? local : remote);

        const localDel = local._deletedIds || {};
        const remoteDel = remote._deletedIds || {};
        const mergedDel = {};
        const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
        new Set([...Object.keys(localDel), ...Object.keys(remoteDel)]).forEach(id => {
            const ts = Math.max(localDel[id] || 0, remoteDel[id] || 0);
            if (ts >= cutoff) mergedDel[id] = ts;
        });

        const mergeCollection = (localArr, remoteArr) => {
            const map = new Map();
            const primary = preferLocal ? (localArr || []) : (remoteArr || []);
            const secondary = preferLocal ? (remoteArr || []) : (localArr || []);

            primary.forEach(item => {
                if (item && item.id && !mergedDel[item.id]) {
                    map.set(item.id, JSON.parse(JSON.stringify(item)));
                }
            });
            secondary.forEach(item => {
                if (!item || !item.id || mergedDel[item.id]) return;
                if (!map.has(item.id)) {
                    map.set(item.id, JSON.parse(JSON.stringify(item)));
                }
            });
            return Array.from(map.values());
        };

        merged.spheres = mergeCollection(local.spheres, remote.spheres);
        merged.projects = mergeCollection(local.projects, remote.projects);
        merged.subprojects = mergeCollection(local.subprojects, remote.subprojects);
        merged.tasks = mergeCollection(local.tasks, remote.tasks);
        merged.contacts = mergeCollection(local.contacts, remote.contacts);
        merged.calendarBlocks = mergeCollection(local.calendarBlocks, remote.calendarBlocks);
        merged.pages = mergeCollection(local.pages, remote.pages);
        merged.savedTaskViews = mergeCollection(local.savedTaskViews, remote.savedTaskViews);
        merged.pinnedLevels = mergeCollection(local.pinnedLevels, remote.pinnedLevels);
        if (merged.pinnedLevels.length === 0) merged.pinnedLevels = [{ id: 'pl_default', name: 'In Evidenza' }];

        // Merge dailyNotes preservando tutte le note non vuote
        const notesMerged = { ...(preferLocal ? remote.dailyNotes : local.dailyNotes), ...(preferLocal ? local.dailyNotes : remote.dailyNotes) };
        Object.keys(remote.dailyNotes || {}).forEach(dk => {
            if (!notesMerged[dk] || !String(notesMerged[dk]).trim()) {
                if (remote.dailyNotes[dk] && String(remote.dailyNotes[dk]).trim()) {
                    notesMerged[dk] = remote.dailyNotes[dk];
                }
            }
        });
        Object.keys(local.dailyNotes || {}).forEach(dk => {
            if (!notesMerged[dk] || !String(notesMerged[dk]).trim()) {
                if (local.dailyNotes[dk] && String(local.dailyNotes[dk]).trim()) {
                    notesMerged[dk] = local.dailyNotes[dk];
                }
            }
        });
        merged.dailyNotes = notesMerged;
        merged.gcalCompleted = Array.from(new Set([...(local.gcalCompleted || []), ...(remote.gcalCompleted || [])]));
        merged._deletedIds = mergedDel;
        merged._updatedAt = Math.max(local._updatedAt || 0, remote._updatedAt || 0, Date.now());
        merged._deviceId = this.deviceId;
        return merged;
    }

    async initialize() {
        const isFirstBoot = !window.__appDataInitializedOnce;
        window.__appDataInitializedOnce = true;

        const hasLocalCopy = !!localStorage.getItem('hub_local_data');
        if (hasLocalCopy) {
            this.loadLocal(true);
            if (isFirstBoot && typeof restoreNavigationState === 'function') restoreNavigationState();
            render();
        }

        if (!this.isConfigured()) {
            if (!hasLocalCopy) {
                this.loadLocal(true);
                if (isFirstBoot && typeof restoreNavigationState === 'function') restoreNavigationState();
                render();
            }
            return;
        }

        this.updateSyncStatusUI('syncing');
        const pendingSyncTs = localStorage.getItem('hub_pending_cloud_sync');

        try {
            const res = await fetch(`${this.supabaseUrl}/rest/v1/app_states?app_name=eq.life_hub&select=data`, {
                headers: { 'apikey': this.anonKey, 'Authorization': `Bearer ${this.anonKey}` },
                cache: 'no-store'
            });
            if (!res.ok) throw new Error("Errore API Supabase (" + res.status + ")");

            const rows = await res.json();
            if (!rows || rows.length === 0) {
                await this.pushToCloud({ skipRemoteCheck: true });
            } else {
                const cloudData = this.migrateData(rows[0].data);
                const cloudUpdatedAt = cloudData._updatedAt || 0;
                const localUpdatedAt = this.data._updatedAt || 0;

                if (pendingSyncTs && hasLocalCopy) {
                    // Ci sono modifiche locali non ancora confermate su Supabase: non sovrascriverle mai!
                    // Se anche il cloud è cambiato da un altro dispositivo, unisci i dati in modo sicuro.
                    if (cloudUpdatedAt > this.lastSyncedAt && cloudData._deviceId !== this.deviceId) {
                        this.data = this.mergeStates(this.data, cloudData, { preferLocal: true });
                    }
                    this.saveLocal();
                    render();
                    await this.pushToCloud({ skipRemoteCheck: true });
                } else if (hasLocalCopy && localUpdatedAt > 0 && cloudUpdatedAt > 0 && localUpdatedAt > cloudUpdatedAt) {
                    // Il dato locale è più recente di quello sul cloud (es. push precedente interrotto)
                    this.data = this.mergeStates(this.data, cloudData, { preferLocal: true });
                    this.saveLocal();
                    render();
                    await this.pushToCloud({ skipRemoteCheck: true });
                } else if (hasLocalCopy && cloudUpdatedAt === 0 && localUpdatedAt > 0 && (
                    (this.data.contacts || []).length > (cloudData.contacts || []).length ||
                    (this.data.tasks || []).length > (cloudData.tasks || []).length
                )) {
                    // Cloud privo di _updatedAt e con meno elementi: unisci per non perdere contatti/task locali
                    this.data = this.mergeStates(this.data, cloudData, { preferLocal: true });
                    this.saveLocal();
                    render();
                    await this.pushToCloud({ skipRemoteCheck: true });
                } else {
                    this.data = cloudData;
                    this.lastSyncedAt = cloudUpdatedAt || Date.now();
                    try { localStorage.setItem('hub_last_synced_at', String(this.lastSyncedAt)); } catch(e) {}
                    this.saveLocal();
                    if (isFirstBoot && typeof restoreNavigationState === 'function') restoreNavigationState();
                }
            }
            this.updateSyncStatusUI('synced');
        } catch (error) {
            console.error("Supabase Load Error:", error);
            if (!hasLocalCopy) this.loadLocal(true);
            if (isFirstBoot && !hasLocalCopy && typeof restoreNavigationState === 'function') restoreNavigationState();
            this.updateSyncStatusUI('error');
            if (pendingSyncTs) this.scheduleRetryPush();
        }
        
        // Se Google Calendar è configurato, carica gli eventi all'avvio
        if(this.gcalApiKey && this.gcalId) {
            try {
                await this.fetchGCalEvents();
            } catch(e) { console.error("Error fetching GCal on init:", e); }
        }
        
        setTimeout(() => {
            if (!localStorage.getItem('hub_pending_cloud_sync')) this.updateSyncStatusUI('idle');
        }, 2000);
        render();
    }

    // Funzione asincrona nativa per recuperare gli eventi di Google Calendar
    async fetchGCalEvents() {
        if(!this.gcalApiKey || !this.gcalId) return;
        const cals = this.gcalId.split(',').map(s=>s.trim()).filter(Boolean);
        if(cals.length === 0) return;
        
        let minD = new Date(); minD.setDate(minD.getDate() - 2); minD.setHours(0,0,0,0);
        let maxD = new Date(); maxD.setDate(maxD.getDate() + 7); maxD.setHours(23,59,59,999);
        
        let allEvents = [];
        this.lastGCalError = null;
        const gcalColors = { '1': '#7986cb', '2': '#33b679', '3': '#8e24aa', '4': '#e67c73', '5': '#f6c026', '6': '#f09300', '7': '#039be5', '8': '#616161', '9': '#3f51b5', '10': '#0b8043', '11': '#d60000' };
        
        for(let calEntry of cals) {
            let [calId, calColor] = calEntry.split('|');
            calId = calId.trim();
            calColor = calColor ? calColor.trim() : '#3b82f6';
            
            const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events?key=${this.gcalApiKey}&timeMin=${minD.toISOString()}&timeMax=${maxD.toISOString()}&singleEvents=true&orderBy=startTime`;
            try {
                const res = await fetch(url);
                if(!res.ok) {
                    const errData = await res.json().catch(() => ({}));
                    const errMsg = errData.error?.message || `Errore HTTP ${res.status}`;
                    console.warn(`[GCal] Errore sincronizzazione calendario "${calId}":`, res.status, errMsg);
                    this.lastGCalError = { calId, status: res.status, message: errMsg };
                    continue;
                }
                const data = await res.json();
                if(data.items) {
                    data.items.forEach(item => {
                        let isAllDay = !item.start.dateTime || (item.start.date && !item.start.dateTime);
                        let eventTitle = item.summary;
                        let noteStr = item.description ? item.description.replace(/<[^>]*>?/gm, '').substring(0,250) + (item.description.length > 250 ? '...' : '') : '';
                        
                        if (!eventTitle) {
                            eventTitle = '🔒 Evento Privato';
                            noteStr = 'I dettagli sono nascosti da Google. Vai su Google Calendar > Impostazioni > Clicca il calendario > "Autorizzazioni all\'accesso" e imposta il menu a tendina pubblico su "Vedere tutti i dettagli dell\'evento".';
                        }

                        if (isAllDay) {
                            let curr = new Date(item.start.date);
                            const endLimit = item.end && item.end.date ? new Date(item.end.date) : new Date(curr.getTime() + 86400000);
                            if (endLimit <= curr) endLimit.setDate(curr.getDate() + 1);
                            
                            while (curr < endLimit) {
                                const dStr = getISODate(curr);
                                allEvents.push({
                                    id: 'gcal_' + item.id + '_' + dStr,
                                    origId: item.id,
                                    isGcal: true,
                                    title: eventTitle,
                                    date: dStr,
                                    startTime: "Tutto il giorno",
                                    endTime: "",
                                    category: 'gcal',
                                    isAllDay: true,
                                    link: item.htmlLink,
                                    notes: noteStr,
                                    color: item.colorId ? gcalColors[item.colorId] : calColor
                                });
                                curr.setDate(curr.getDate() + 1);
                            }
                        } else {
                            let start = item.start.dateTime;
                            let end = item.end.dateTime || start;
                            let startDateStr = start.split('T')[0];
                            let startTime = start.split('T')[1].substring(0,5);
                            let endTime = end.split('T')[1].substring(0,5);
                            const isFullDayTimed = (startTime === "00:00" && (endTime === "00:00" || endTime === "23:59" || !endTime));

                            allEvents.push({
                                id: 'gcal_' + item.id,
                                isGcal: true,
                                title: eventTitle,
                                date: startDateStr,
                                startTime: isFullDayTimed ? "Tutto il giorno" : startTime,
                                endTime: isFullDayTimed ? "" : endTime,
                                category: 'gcal',
                                isAllDay: isFullDayTimed,
                                link: item.htmlLink,
                                notes: noteStr,
                                color: item.colorId ? gcalColors[item.colorId] : calColor
                            });
                        }
                    });
                }
            } catch(e) {
                console.error("Gcal sync error for cal:", calId, e);
                this.lastGCalError = { calId, status: 0, message: e.message };
            }
        }
        this.gcalCache = allEvents;
    }

    // Metodo diagnostico per testare la connessione a Google Calendar con report dettagliato
    async testGCalConnection(calIdsParam = null, apiKeyParam = null) {
        const apiKey = (apiKeyParam !== null ? apiKeyParam : this.gcalApiKey).trim();
        const calIdStr = (calIdsParam !== null ? calIdsParam : this.gcalId).trim();
        
        if(!apiKey) return [{ ok: false, calId: 'Generale', error: "Chiave API mancante", hint: "Inserisci la tua API Key di Google Cloud Console." }];
        if(!calIdStr) return [{ ok: false, calId: 'Generale', error: "ID Calendario mancante", hint: "Inserisci l'ID del calendario (es. la tua email gmail)." }];
        
        const cals = calIdStr.split(',').map(s=>s.trim()).filter(Boolean);
        if(cals.length === 0) return [{ ok: false, calId: 'Generale', error: "Nessun calendario valido specificato", hint: "" }];

        let results = [];
        for(let calEntry of cals) {
            let [calId] = calEntry.split('|');
            calId = calId.trim();
            const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events?key=${apiKey}&maxResults=1`;
            try {
                const res = await fetch(url);
                if(res.ok) {
                    const data = await res.json();
                    results.push({ calId, ok: true, count: data.items ? data.items.length : 0 });
                } else {
                    const errData = await res.json().catch(() => ({}));
                    let detail = errData.error?.message || `HTTP ${res.status}`;
                    let hint = "";
                    if(res.status === 403) {
                        hint = "1) Assicurati che 'Google Calendar API' sia ABILITATA nella Google Cloud Console (Libreria API). 2) Se la chiave API ha restrizioni 'Referrer HTTP', rimuovile temporaneamente o consenti tutte le origini.";
                    } else if(res.status === 404) {
                        hint = "Calendario non trovato o NON pubblico! Su calendar.google.com vai su Impostazioni > [Tuo Calendario] > 'Autorizzazioni all\\'accesso' e spunta 'Rendi disponibile pubblicamente' (Vedere tutti i dettagli).";
                    } else if(res.status === 400) {
                        hint = "Richiesta non valida. Controlla il formato dell'ID calendario o della chiave API.";
                    }
                    results.push({ calId, ok: false, error: detail, hint });
                }
            } catch(e) {
                results.push({ calId, ok: false, error: e.message, hint: "Impossibile contattare i server Google. Verifica la connessione di rete." });
            }
        }
        return results;
    }

    triggerSave(urgent = false) {
        const nowTs = Date.now();
        this.data._updatedAt = Math.max((this.data._updatedAt || 0) + 1, nowTs);
        this.data._deviceId = this.deviceId;
        this.saveLocal();
        localStorage.setItem('hub_pending_cloud_sync', String(this.data._updatedAt));
        this.updateSyncStatusUI('pending');

        if (this.retryTimeout) {
            clearTimeout(this.retryTimeout);
            this.retryTimeout = null;
        }
        if (this.saveTimeout) clearTimeout(this.saveTimeout);
        this.saveTimeout = setTimeout(() => {
            this.saveTimeout = null;
            this.pushToCloud();
        }, urgent ? 150 : 650);
    }

    scheduleRetryPush() {
        if (this.retryTimeout) clearTimeout(this.retryTimeout);
        const delays = [5000, 15000, 30000];
        const delay = delays[Math.min(this.retryAttempt, delays.length - 1)];
        this.retryAttempt++;
        this.retryTimeout = setTimeout(() => {
            this.retryTimeout = null;
            if (localStorage.getItem('hub_pending_cloud_sync')) {
                this.pushToCloud();
            }
        }, delay);
    }

    async pushToCloud(opts = {}) {
        if (!this.isConfigured()) return;
        if (this.isSyncing) {
            this.pendingRepush = true;
            return;
        }
        this.isSyncing = true;
        this.updateSyncStatusUI('syncing');

        try {
            // Se riprendiamo dopo errore/offline, controlla il cloud per evitare di sovrascrivere modifiche di altri dispositivi
            if (!opts.skipRemoteCheck && !opts.fromHide && this.retryAttempt > 0) {
                try {
                    const checkRes = await fetch(`${this.supabaseUrl}/rest/v1/app_states?app_name=eq.life_hub&select=data`, {
                        headers: { 'apikey': this.anonKey, 'Authorization': `Bearer ${this.anonKey}` },
                        cache: 'no-store'
                    });
                    if (checkRes.ok) {
                        const rows = await checkRes.json();
                        if (rows && rows.length > 0 && rows[0].data) {
                            const cloudData = this.migrateData(rows[0].data);
                            if ((cloudData._updatedAt || 0) > this.lastSyncedAt && cloudData._deviceId !== this.deviceId) {
                                this.data = this.mergeStates(this.data, cloudData, { preferLocal: true });
                                this.saveLocal();
                            }
                        }
                    }
                } catch (e) {}
            }

            if (!this.data._updatedAt) this.data._updatedAt = Date.now();
            this.data._deviceId = this.deviceId;
            const syncStartTs = localStorage.getItem('hub_pending_cloud_sync') || String(this.data._updatedAt);
            const payloadObj = { app_name: 'life_hub', data: this.data, updated_at: new Date().toISOString() };
            const bodyStr = JSON.stringify(payloadObj);

            const fetchOpts = {
                method: 'POST',
                headers: { 
                    'apikey': this.anonKey, 
                    'Authorization': `Bearer ${this.anonKey}`, 
                    'Content-Type': 'application/json',
                    'Prefer': 'resolution=merge-duplicates'
                },
                body: bodyStr
            };
            if (opts.fromHide && bodyStr.length < 60000) {
                fetchOpts.keepalive = true;
            }

            const res = await fetch(`${this.supabaseUrl}/rest/v1/app_states?on_conflict=app_name`, fetchOpts);
            if (!res.ok) throw new Error("Supabase Push failed (" + res.status + ")");

            this.retryAttempt = 0;
            this.lastSyncedAt = this.data._updatedAt;
            try { localStorage.setItem('hub_last_synced_at', String(this.lastSyncedAt)); } catch(e) {}

            if (!this.pendingRepush && (localStorage.getItem('hub_pending_cloud_sync') === syncStartTs || Number(localStorage.getItem('hub_pending_cloud_sync') || 0) <= this.data._updatedAt)) {
                localStorage.removeItem('hub_pending_cloud_sync');
                this.updateSyncStatusUI('synced');
            } else {
                this.updateSyncStatusUI('pending');
            }
        } catch (error) {
            console.error("Supabase Save Error:", error);
            this.updateSyncStatusUI('error');
            if (!opts.fromHide && typeof showToast === 'function' && (Date.now() - this.lastToastErrorAt > 30000)) {
                this.lastToastErrorAt = Date.now();
                showToast("Salvataggio cloud in sospeso: dati al sicuro in locale, riprovo automaticamente", "error");
            }
            this.scheduleRetryPush();
        } finally {
            this.isSyncing = false;
            if (this.pendingRepush) {
                this.pendingRepush = false;
                this.pushToCloud({ fromHide: opts.fromHide });
            } else {
                setTimeout(() => {
                    if (!localStorage.getItem('hub_pending_cloud_sync') && !this.isSyncing) {
                        this.updateSyncStatusUI('idle');
                    }
                }, 2000);
            }
        }
    }

    loadLocal(skipRender = false) {
        const local = localStorage.getItem('hub_local_data');
        if (local) {
            try {
                this.data = this.migrateData(JSON.parse(local));
            } catch (e) {
                const backup = localStorage.getItem('hub_safety_backup');
                this.data = backup ? this.migrateData(JSON.parse(backup)) : JSON.parse(JSON.stringify(this.defaultData));
            }
        } else {
            this.data = JSON.parse(JSON.stringify(this.defaultData));
        }
        if (!skipRender) render();
    }

    saveLocal() {
        const json = JSON.stringify(this.data);
        localStorage.setItem('hub_local_data', json);
        const totalItems = (this.data.tasks?.length || 0) + (this.data.contacts?.length || 0) + (this.data.projects?.length || 0);
        if (totalItems > 0) {
            try { localStorage.setItem('hub_safety_backup', json); } catch (e) {}
        }
    }

    migrateData(d) {
        if (!d || Object.keys(d).length === 0) return JSON.parse(JSON.stringify(this.defaultData));
        let n = { 
            version: "5.1", 
            _updatedAt: typeof d._updatedAt === 'number' ? d._updatedAt : 0,
            _deviceId: d._deviceId || '',
            _deletedIds: (d._deletedIds && typeof d._deletedIds === 'object') ? { ...d._deletedIds } : {},
            spheres: [], 
            projects: [], 
            subprojects: [], 
            tasks: d.tasks || [], 
            contacts: d.contacts || [], 
            calendarBlocks: (d.calendarBlocks || []).map(b => ({ ...b, excludedDates: b.excludedDates || [] })) 
        };
        n.pinnedLevels = d.pinnedLevels || [{id: 'pl_default', name: 'In Evidenza'}];
        n.dailyNotes = (d.dailyNotes && typeof d.dailyNotes === 'object') ? d.dailyNotes : {};
        n.gcalCompleted = d.gcalCompleted || [];
        n.trash = d.trash || [];
        n.savedTaskViews = Array.isArray(d.savedTaskViews) ? d.savedTaskViews : [];
        
        let savedFeatures = null;
        try {
            const raw = localStorage.getItem('hub_features');
            if (raw) savedFeatures = JSON.parse(raw);
        } catch(e) {}
        let savedDocTypes = null;
        try { const rawT = localStorage.getItem('hub_document_types'); if(rawT) savedDocTypes = JSON.parse(rawT); } catch(e){}
        n.documentTypes = (Array.isArray(d.documentTypes) && d.documentTypes.length > 0) ? d.documentTypes : ((Array.isArray(savedDocTypes) && savedDocTypes.length > 0) ? savedDocTypes : [
                { id: 'riunione', name: 'Riunione', color: '#64748b' },
                { id: 'colloquio', name: 'Colloquio', color: '#10b981' },
                { id: 'call', name: 'Call', color: '#0ea5e9' },
                { id: 'appunti', name: 'Appunti', color: '#f59e0b' },
                { id: 'brief', name: 'Brief', color: '#8b5cf6' },
                { id: 'verbale', name: 'Verbale', color: '#14b8a6' },
                { id: 'altro', name: 'Altro', color: '#94a3b8' }
            ]);
        n.features = Object.assign({
            dashboardAgenda: true,
            eisenhowerMatrix: true,
            habitsTracker: true,
            contacts: true,
            timeBlocks: true,
            projectTimeline: true
        }, d.features || {}, savedFeatures || {});

        const todayIso = new Date().toISOString().split('T')[0];
        n.pages = (d.pages || []).map(p => {
            let sphereId = p.sphereId || null;
            if (!sphereId && p.contextId) {
                const proj = (d.projects || []).find(x => x.id === p.contextId);
                if (proj) sphereId = proj.sphereId;
                else {
                    const sp = (d.subprojects || []).find(x => x.id === p.contextId);
                    if (sp) {
                        const parent = (d.projects || []).find(x => x.id === sp.projectId);
                        if (parent) sphereId = parent.sphereId;
                    }
                }
            }
            return {
                ...p,
                date: p.date || (p.createdAt ? p.createdAt.split('T')[0] : todayIso),
                tipologia: p.tipologia || 'Riunione',
                sphereId: sphereId,
                tags: Array.isArray(p.tags) ? p.tags : []
            };
        });

        // Migra eventuali vecchi aggiornamenti/archivio o note fisse a pagine dedicate se non già presenti
        const migrateUpdatesToPages = (items) => {
            (items || []).forEach(item => {
                if (item.updates && Array.isArray(item.updates)) {
                    item.updates.forEach(u => {
                        if (u.content && !n.pages.some(pg => pg.id === u.id)) {
                            n.pages.push({
                                id: u.id,
                                contextId: item.id,
                                title: `Archivio (${u.date || 'Storico'})`,
                                content: u.content,
                                tags: ['archivio'],
                                createdAt: u.date || '2025-01-01',
                                updatedAt: u.date || '2025-01-01'
                            });
                        }
                    });
                }
                // Migra permanentNotes (vecchie note fisse ridondanti) in una pagina dedicata
                if (item.permanentNotes && item.permanentNotes.trim() && item.permanentNotes !== '<p><br></p>') {
                    const permId = 'page_perm_' + item.id;
                    if (!n.pages.some(pg => pg.id === permId)) {
                        n.pages.push({
                            id: permId,
                            contextId: item.id,
                            title: 'Note Fisse & Riferimenti',
                            content: item.permanentNotes,
                            tags: ['riferimenti'],
                            createdAt: '2025-01-01',
                            updatedAt: '2025-01-01'
                        });
                    }
                }
            });
        };
        
        if (d.version !== "4.5" && d.version !== "5.0" && d.version !== "5.1" && d.spheres && d.spheres.length > 0 && d.spheres[0].projects !== undefined) {
            d.spheres.forEach((s, sIdx) => {
                n.spheres.push({ id: s.id, name: s.name, icon: s.icon || 'fa-folder', color: mapColor(s.color), order: s.order||sIdx, notes: s.notes||'', permanentNotes: s.permanentNotes||'', updates: s.updates||[] });
                if (s.projects) {
                    s.projects.forEach((p, pIdx) => {
                        n.projects.push({ id: p.id, sphereId: s.id, name: p.name, icon: p.icon || 'fa-folder', color: p.color, type: p.type, status: p.status, pinned: p.pinned, pinnedLevelId: p.pinnedLevelId||null, archived: p.archived||false, notes: p.notes, permanentNotes: p.permanentNotes||'', updates: p.updates||[], startDate: p.startDate||'', endDate: p.endDate||'', order: p.order||pIdx, pinnedOrder: p.pinnedOrder||pIdx });
                        if (p.subprojects) {
                            p.subprojects.forEach((sp, spIdx) => {
                                n.subprojects.push({ id: sp.id, projectId: p.id, name: sp.name, icon: sp.icon || 'fa-file-alt', color: sp.color, type: sp.type||'A termine', status: sp.status||'Attivo', pinned: sp.pinned||false, pinnedLevelId: sp.pinnedLevelId||null, archived: sp.archived||false, notes: sp.notes, permanentNotes: sp.permanentNotes||'', updates: sp.updates||[], startDate: sp.startDate||'', endDate: sp.endDate||'', order: sp.order||spIdx, pinnedOrder: sp.pinnedOrder||spIdx });
                            });
                        }
                    });
                }
            });
        } else {
            n.spheres = (d.spheres || []).map(s => ({...s, color: mapColor(s.color)}));
            n.projects = (d.projects || []);
            n.subprojects = (d.subprojects || []);
        }
        migrateUpdatesToPages(n.projects);
        migrateUpdatesToPages(n.subprojects);
        return n;
    }
    
    exportJSON() {
        try {
            const dataStr = JSON.stringify(this.data, null, 2);
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const now = new Date();
            const dateStr = now.toISOString().slice(0, 10);
            const a = document.createElement('a');
            a.href = url;
            a.download = `life_hub_backup_${dateStr}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            if (typeof showToast === 'function') {
                showToast('Backup JSON scaricato con successo!', 'success');
            }
        } catch (e) {
            console.error('Errore exportJSON:', e);
            alert("Errore durante l'esportazione del backup: " + e.message);
        }
    }

    importJSON(jsonText, overwrite = false) {
        const parsed = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
        if (!parsed || typeof parsed !== 'object') throw new Error("Formato JSON non valido");

        if (overwrite) {
            this.data = this.migrateData(parsed);
        } else {
            const mergeArray = (targetArr, sourceArr) => {
                if (!Array.isArray(sourceArr)) return;
                sourceArr.forEach(item => {
                    if (!item) return;
                    const idx = item.id ? targetArr.findIndex(x => x && x.id === item.id) : -1;
                    if (idx >= 0) {
                        targetArr[idx] = { ...targetArr[idx], ...item };
                    } else {
                        targetArr.push(item);
                    }
                });
            };

            mergeArray(this.data.spheres, parsed.spheres);
            mergeArray(this.data.projects, parsed.projects);
            mergeArray(this.data.subprojects, parsed.subprojects);
            mergeArray(this.data.tasks, parsed.tasks);
            mergeArray(this.data.contacts, parsed.contacts);
            mergeArray(this.data.calendarBlocks, parsed.calendarBlocks);

            if (Array.isArray(parsed.gcalCompleted)) {
                parsed.gcalCompleted.forEach(id => {
                    if (!this.data.gcalCompleted.includes(id)) {
                        this.data.gcalCompleted.push(id);
                    }
                });
            }
            if (Array.isArray(parsed.pinnedLevels) && parsed.pinnedLevels.length > 0) {
                mergeArray(this.data.pinnedLevels, parsed.pinnedLevels);
            }
            if (Array.isArray(parsed.savedTaskViews) && parsed.savedTaskViews.length > 0) {
                if (!Array.isArray(this.data.savedTaskViews)) this.data.savedTaskViews = [];
                mergeArray(this.data.savedTaskViews, parsed.savedTaskViews);
            }
        }
        this.triggerSave();
        if (typeof render === 'function') render();
    }
    
    reset() {
        this.data = JSON.parse(JSON.stringify(this.defaultData));
        this.triggerSave();
    }
}

const AppData = new LifeHubDataManager();

async function forceSync() { 
    if(confirm("Vuoi SCARICARE i dati dal cloud (OK) o FORZARE il caricamento dei dati locali sul cloud (Annulla)?")) {
        await AppData.initialize(); 
        if (state.view === 'global_calendar' && AppData.gcalApiKey && AppData.gcalId) {
            await AppData.fetchGCalEvents();
            render();
        }
    } else {
        AppData.pushToCloud(); 
    }
}

// Protezione stato e sincronizzazione automatica quando si esce / si rientra / torna online
if (typeof document !== 'undefined' && !window.__appLifecycleFlushAttached) {
    window.__appLifecycleFlushAttached = true;
    const flushStateAndSync = () => {
        if (typeof saveNavigationState === 'function') saveNavigationState();
        if (AppData.saveTimeout) {
            clearTimeout(AppData.saveTimeout);
            AppData.saveTimeout = null;
        }
        AppData.saveLocal();
        if (localStorage.getItem('hub_pending_cloud_sync')) {
            AppData.pushToCloud({ fromHide: true });
        }
    };
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            flushStateAndSync();
        } else if (document.visibilityState === 'visible') {
            if (localStorage.getItem('hub_pending_cloud_sync')) {
                AppData.pushToCloud();
            }
        }
    });
    window.addEventListener('pagehide', flushStateAndSync);
    window.addEventListener('online', () => {
        if (localStorage.getItem('hub_pending_cloud_sync')) {
            AppData.pushToCloud();
        }
    });
}
