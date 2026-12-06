// --- GESTIONE TASKS (Creazione, Modifica, Eliminazione, Completamento & Stato Operativo) ---
const TASK_WORK_STATUSES = [
    {
        id: 'in_progress',
        label: 'In corso',
        shortLabel: 'In corso',
        desc: 'Attività già avviata su cui stai lavorando',
        icon: 'fa-play-circle',
        dot: '#3b82f6',
        rank: 0,
        badgeClass: 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-300 border-blue-200 dark:border-blue-800/70 hover:bg-blue-100 dark:hover:bg-blue-900/50'
    },
    {
        id: 'ready',
        label: 'Lavorabile subito',
        shortLabel: 'Pronta',
        desc: 'Tutto pronto: eseguibile immediatamente',
        icon: 'fa-bolt',
        dot: '#10b981',
        rank: 1,
        badgeClass: 'bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/40'
    },
    {
        id: 'waiting',
        label: 'In attesa',
        shortLabel: 'In attesa',
        desc: 'Dipende da una risposta, consegna o terzi',
        icon: 'fa-hourglass-half',
        dot: '#f59e0b',
        rank: 2,
        badgeClass: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/70 hover:bg-amber-100 dark:hover:bg-amber-900/50'
    },
    {
        id: 'blocked',
        label: 'Bloccata',
        shortLabel: 'Bloccata',
        desc: 'Richiede sblocco o decisione preliminare',
        icon: 'fa-ban',
        dot: '#ef4444',
        rank: 3,
        badgeClass: 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-800/70 hover:bg-rose-100 dark:hover:bg-rose-900/50'
    },
    {
        id: 'backlog',
        label: 'Backlog / Parcheggio',
        shortLabel: 'Backlog',
        desc: 'Parcheggiata: fuori dal focus operativo attuale',
        icon: 'fa-archive',
        dot: '#64748b',
        rank: 4,
        badgeClass: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
    }
];

function getTaskWorkStatus(t) {
    const raw = t && t.workStatus;
    return TASK_WORK_STATUSES.some(s => s.id === raw) ? raw : 'ready';
}

function getTaskWorkStatusMeta(statusId) {
    return TASK_WORK_STATUSES.find(s => s.id === statusId) || TASK_WORK_STATUSES[1];
}

function isTaskActionable(t) {
    const st = getTaskWorkStatus(t);
    return st === 'ready' || st === 'in_progress';
}

function generateWorkStatusOpts(selectedId = 'ready') {
    const cur = TASK_WORK_STATUSES.some(s => s.id === selectedId) ? selectedId : 'ready';
    return TASK_WORK_STATUSES.map(s => `<option value="${s.id}" ${s.id === cur ? 'selected' : ''}>${s.label}</option>`).join('');
}

function renderWorkStatusBadge(item, taskId = null, subId = null) {
    if (!item || item.completed) return '';
    const st = getTaskWorkStatus(item);
    const meta = getTaskWorkStatusMeta(st);
    const noteText = ((st === 'waiting' || st === 'blocked') && item.statusNote && item.statusNote.trim())
        ? `: ${item.statusNote.trim()}`
        : '';
    const titleTip = `${meta.label}${noteText ? ' — ' + item.statusNote.trim() : ''} (clicca per cambiare stato)`;
    const escapedNote = noteText ? (typeof escapeNoteHtml === 'function' ? escapeNoteHtml(noteText) : noteText) : '';
    const escapedTip = typeof escapeNoteHtml === 'function' ? escapeNoteHtml(titleTip) : titleTip;
    const tArg = taskId || item.id;
    const sArg = subId ? `'${subId}'` : 'null';
    const sizeCls = subId ? 'text-[9px] px-1.5 py-0.2 max-w-[140px]' : 'text-[10px] px-2 py-0.5 max-w-[180px]';
    return `<button type="button" onclick="openWorkStatusMenu('${tArg}', ${sArg}, event)" class="inline-flex items-center gap-1 font-bold rounded-md border transition active:scale-95 cursor-pointer shrink-0 ${sizeCls} ${meta.badgeClass}" title="${escapedTip}">
        <i class="fas ${meta.icon} ${subId ? 'text-[8px]' : 'text-[9px]'} shrink-0"></i>
        <span class="truncate">${meta.shortLabel}${escapedNote}</span>
    </button>`;
}

function closeTaskQuickStatusMenu() {
    const existing = document.getElementById('taskQuickStatusPopover');
    if (existing) existing.remove();
}

function setWorkStatus(taskId, subId, newStatus, customNote = null) {
    const t = (state.data.tasks || []).find(x => x.id === taskId);
    if (!t) return;
    const target = subId ? (t.subtasks || []).find(s => s.id === subId) : t;
    if (!target) return;

    const valid = TASK_WORK_STATUSES.some(s => s.id === newStatus) ? newStatus : 'ready';
    target.workStatus = valid;
    if (customNote !== null) {
        target.statusNote = String(customNote || '').trim();
    } else if (valid !== 'waiting' && valid !== 'blocked') {
        delete target.statusNote;
    }
    closeTaskQuickStatusMenu();
    AppData.triggerSave(true);
    const meta = getTaskWorkStatusMeta(valid);
    if (typeof showToast === 'function') showToast(`${subId ? 'Sottotask' : 'Stato'}: ${meta.label}`, 'info');

    const modal = document.getElementById('taskEditModal');
    if (modal && !modal.classList.contains('hidden') && document.getElementById('temId')?.value === String(taskId)) {
        if (typeof renderModalSubtasks === 'function') renderModalSubtasks(t);
        if (!subId && typeof selectEditModalWorkStatus === 'function') selectEditModalWorkStatus(valid);
    }
    render();
}

function setTaskWorkStatus(taskId, newStatus, customNote = null) {
    setWorkStatus(taskId, null, newStatus, customNote);
}

function openWorkStatusMenu(taskId, subId = null, e = null) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    const key = subId ? `${taskId}::${subId}` : String(taskId);
    const existing = document.getElementById('taskQuickStatusPopover');
    if (existing && existing.dataset.targetKey === key) {
        existing.remove();
        return;
    }
    closeTaskQuickStatusMenu();

    const t = (state.data.tasks || []).find(x => x.id === taskId);
    if (!t) return;
    const target = subId ? (t.subtasks || []).find(s => s.id === subId) : t;
    if (!target) return;

    const cur = getTaskWorkStatus(target);
    const triggerEl = e && e.currentTarget ? e.currentTarget : null;
    const rect = triggerEl ? triggerEl.getBoundingClientRect() : { left: window.innerWidth / 2 - 120, bottom: window.innerHeight / 2 };

    const pop = document.createElement('div');
    pop.id = 'taskQuickStatusPopover';
    pop.dataset.targetKey = key;
    pop.className = 'fixed z-[10050] w-64 bg-white dark:bg-darkpanel rounded-2xl shadow-2xl border border-slate-200 dark:border-darkborder p-2 space-y-1';
    pop.onclick = (ev) => ev.stopPropagation();

    const left = Math.max(12, Math.min(rect.left, window.innerWidth - 268));
    pop.style.left = left + 'px';
    pop.style.top = Math.max(12, rect.bottom + 6) + 'px';

    const noteVal = typeof escapeNoteHtml === 'function' ? escapeNoteHtml(target.statusNote || '') : (target.statusNote || '');
    const sArg = subId ? `'${subId}'` : 'null';
    pop.innerHTML = `
        <div class="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-700/80 mb-1 flex items-center justify-between">
            <span>${subId ? 'Stato Sottotask' : 'Stato Operativo'}</span>
            <button type="button" onclick="closeTaskQuickStatusMenu()" class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"><i class="fas fa-times text-[10px]"></i></button>
        </div>
        ${TASK_WORK_STATUSES.map(s => `
            <button type="button" onclick="setWorkStatus('${t.id}', ${sArg}, '${s.id}', (document.getElementById('quickStatusNoteIn')?.value ?? null))" class="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-left transition text-xs ${s.id === cur ? 'bg-slate-100 dark:bg-slate-800 font-bold text-slate-900 dark:text-white' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 font-semibold text-slate-700 dark:text-slate-200'}">
                <i class="fas ${s.icon} text-xs shrink-0" style="color:${s.dot}"></i>
                <div class="min-w-0 flex-1">
                    <div class="truncate">${s.label}</div>
                    <div class="text-[10px] font-normal text-slate-400 truncate">${s.desc}</div>
                </div>
                ${s.id === cur ? '<i class="fas fa-check text-[10px] text-blue-500 shrink-0"></i>' : ''}
            </button>
        `).join('')}
        <div class="pt-1.5 mt-1 border-t border-slate-100 dark:border-slate-700/80 px-1">
            <input type="text" id="quickStatusNoteIn" value="${noteVal}" placeholder="Nota attesa/blocco (es. risp. Marco)" class="input-base text-[11px] py-1.5 px-2.5 w-full" onkeydown="if(event.key==='Enter'){ event.preventDefault(); setWorkStatus('${t.id}', ${sArg}, '${cur === 'waiting' || cur === 'blocked' ? cur : 'waiting'}', this.value); }">
        </div>
    `;
    document.body.appendChild(pop);
    const popH = pop.offsetHeight || 340;
    const clampedTop = Math.max(12, Math.min(rect.bottom + 6, window.innerHeight - popH - 12));
    pop.style.top = clampedTop + 'px';
}

function openTaskQuickStatusMenu(taskId, e) {
    openWorkStatusMenu(taskId, null, e);
}

if (typeof document !== 'undefined' && !window.__taskQuickStatusDocListeners) {
    window.__taskQuickStatusDocListeners = true;
    document.addEventListener('click', () => closeTaskQuickStatusMenu());
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTaskQuickStatusMenu(); });
}

window.TASK_WORK_STATUSES = TASK_WORK_STATUSES;
window.getTaskWorkStatus = getTaskWorkStatus;
window.getTaskWorkStatusMeta = getTaskWorkStatusMeta;
window.isTaskActionable = isTaskActionable;
window.generateWorkStatusOpts = generateWorkStatusOpts;
window.renderWorkStatusBadge = renderWorkStatusBadge;
window.openWorkStatusMenu = openWorkStatusMenu;
window.openTaskQuickStatusMenu = openTaskQuickStatusMenu;
window.closeTaskQuickStatusMenu = closeTaskQuickStatusMenu;
window.setWorkStatus = setWorkStatus;
window.setTaskWorkStatus = setTaskWorkStatus;

function openMobileQuickAdd() {
    const ctxValue = state.ui.tmView.startsWith('p_') || state.ui.tmView.startsWith('sp_') || state.ui.tmView.startsWith('s_') ? state.ui.tmView.replace(/^[ps_]+/, '') : '';
    const ctxOpts = generateCtxOpts(ctxValue);
    const ctxContainer = document.getElementById('mobileCtxContainer');
    if (ctxContainer) {
        ctxContainer.innerHTML = `<select id="gtCtxMobile" class="input-base text-xs font-bold py-2.5 w-full bg-slate-50 dark:bg-slate-800/50">${ctxOpts}</select>`;
    }
    
    const startIn = document.getElementById('gtStartDateMobile');
    if (startIn) startIn.value = '';
    const dIn = document.getElementById('gtDateMobile');
    if (dIn) dIn.value = '';
    const pIn = document.getElementById('gtPriMobile');
    if (pIn) pIn.value = '0';
    const stIn = document.getElementById('gtStatusMobile');
    if (stIn) stIn.value = (['in_progress', 'waiting', 'blocked', 'backlog'].includes(state.ui.tmView) ? state.ui.tmView : 'ready');
    
    document.getElementById('mobileQuickAddModal').classList.remove('hidden');
    document.getElementById('mobileQuickAddModal').classList.add('flex');
    setTimeout(() => document.getElementById('gtInMobile')?.focus(), 100);
}
function closeMobileQuickAdd() {
    document.getElementById('mobileQuickAddModal').classList.add('hidden');
    document.getElementById('mobileQuickAddModal').classList.remove('flex');
}

// Inserimento rapido di tag e smart-token da chip touch
function insertMobileChip(token) {
    const el = document.getElementById('gtInMobile');
    if (!el) return;
    let v = el.value.trim();
    if (token === '#') {
        el.value = v ? v + ' #' : '#';
    } else {
        el.value = v ? v + ' ' + token : token;
    }
    el.focus();
    if (typeof handleSmartInput === 'function') {
        handleSmartInput(el, '');
    }
}
function addTaskFromGlobalMobile() {
    if (window._justAppliedAutocomplete) return;
    const tIn = document.getElementById('gtInMobile'), 
          pIn = document.getElementById('gtPriMobile'), 
          dIn = document.getElementById('gtDateMobile'), 
          sdIn = document.getElementById('gtStartDateMobile'),
          cIn = document.getElementById('gtCtxMobile'),
          stIn = document.getElementById('gtStatusMobile');
    let ctxValue = cIn ? cIn.value : '';
    
    if(!tIn || !tIn.value.trim()) return;
    const parsed = parseSmartInput(tIn.value.trim(), ctxValue);
    const finalPri = parsed.priority > 0 ? parsed.priority : parseInt(pIn?.value || 0);
    const finalDate = parsed.date || (dIn ? dIn.value : '');
    const finalStartDate = parsed.startDate || (sdIn ? sdIn.value : '');
    const finalStatus = stIn ? stIn.value : 'ready';
    const maxOrderMobile = (state.data.tasks || []).reduce((max, x) => Math.max(max, x.order || 0), 0);
    state.data.tasks.push({ 
        id: 't_' + Date.now(), 
        title: parsed.title, 
        completed: false, 
        priority: finalPri, 
        workStatus: finalStatus,
        dueDate: finalDate, 
        startDate: finalStartDate,
        contextId: parsed.contextId, 
        order: maxOrderMobile + 10,
        subtasks: [] 
    });
    
    tIn.value = ''; 
    if (dIn) dIn.value = ''; 
    if (sdIn) sdIn.value = '';
    if (pIn) pIn.value = '0';
    if (stIn) stIn.value = 'ready';
    closeMobileQuickAdd();
    showToast("Task creata con successo", "success");
    AppData.triggerSave(true); render();
}

function toggleTmSidebar() {
    const sidebar = document.getElementById('tmSidebar');
    const overlay = document.getElementById('tmOverlayInner');
    
    if (sidebar.classList.contains('open')) {
        sidebar.classList.remove('open');
        if(overlay) overlay.classList.remove('open');
    } else {
        sidebar.classList.add('open');
        if(overlay) overlay.classList.add('open');
    }
}

function setListSetting(key, value) {
    const listId = state.ui.tmView;
    if(!tmListSettings[listId]) tmListSettings[listId] = { groupBy: 'priority', sortBy: 'priority' };
    tmListSettings[listId][key] = value;
    localStorage.setItem('hub_tm_settings', JSON.stringify(tmListSettings));
    render();
}

// Helper di visualizzazione per data di scadenza
function getTaskLockAndDueHtml(t) {
    const dueStatus = getDueDateStatus(t.dueDate);
    let duePill = '';
    if (dueStatus) {
        duePill = `<span class="inline-flex items-center gap-1.5 text-[10px] px-2 py-0.5 rounded-md border shadow-2xs ${dueStatus.colorClass}" title="Scadenza: ${t.dueDate}"><i class="fas ${dueStatus.icon} text-[9px]"></i>${dueStatus.label}</span>`;
    }
    return {
        isBlocked: false,
        blockers: [],
        lockBadge: '',
        unlocksBadge: '',
        duePill
    };
}

function isTaskBlocked(task) {
    return false;
}

function getTaskBlockingReasons(task) {
    return [];
}

function getTaskDependencies(task) {
    return [];
}

function getTasksDependentOn(taskId) {
    return [];
}

function renderTaskDependencySection(t) {
    return '';
}

function addTask(cId) {
    if (window._justAppliedAutocomplete) return;
    const tIn = document.getElementById(`tIn_${cId||'g'}`);
    const ctxSelect = document.getElementById(`tCtx_${cId||'g'}`);
    if(!tIn.value.trim()) return;
    const finalCtx = ctxSelect ? ctxSelect.value : (cId || '');
    
    const parsed = parseSmartInput(tIn.value.trim(), finalCtx);
    const maxOrderCtx = (state.data.tasks || []).reduce((max, x) => Math.max(max, x.order || 0), 0);
    state.data.tasks.push({ 
        id: 't_' + Date.now(), 
        title: parsed.title, 
        completed: false, 
        priority: parsed.priority, 
        dueDate: parsed.date, 
        startDate: parsed.startDate || '',
        contextId: parsed.contextId, 
        order: maxOrderCtx + 10,
        subtasks: [] 
    });
    
    tIn.value = '';
    showToast("Task creata", "success");
    AppData.triggerSave(); render();
}

function addTaskFromGlobal() {
    if (window._justAppliedAutocomplete) return;
    const tIn = document.getElementById('gtIn'), pIn = document.getElementById('gtPri'), dIn = document.getElementById('gtDate'), cIn = document.getElementById('gtCtx'), stIn = document.getElementById('gtStatus'); 
    const fallbackCtx = cIn ? cIn.value : (state.ui.tmView.startsWith('p_') || state.ui.tmView.startsWith('sp_') || state.ui.tmView.startsWith('s_') ? state.ui.tmView.replace(/^[ps_]+/, '') : '');
    
    if(!tIn.value.trim()) return;
    const parsed = parseSmartInput(tIn.value.trim(), fallbackCtx);
    
    const finalPri = parsed.priority > 0 ? parsed.priority : parseInt(pIn.value);
    const finalDate = parsed.date || dIn.value;
    const defaultByView = ['in_progress', 'waiting', 'blocked', 'backlog'].includes(state.ui.tmView) ? state.ui.tmView : 'ready';
    const finalStatus = stIn ? stIn.value : defaultByView;
    
    const maxOrderMobile = (state.data.tasks || []).reduce((max, x) => Math.max(max, x.order || 0), 0);
    state.data.tasks.push({ 
        id: 't_' + Date.now(), 
        title: parsed.title, 
        completed: false, 
        priority: finalPri, 
        workStatus: finalStatus,
        dueDate: finalDate, 
        startDate: parsed.startDate || '',
        contextId: parsed.contextId, 
        order: maxOrderMobile + 10,
        subtasks: [] 
    });
    
    tIn.value = '';
    showToast("Task creata", "success");
    AppData.triggerSave(); render();
}

function toggleTask(id) { 
    const t = state.data.tasks.find(x => x.id === id); 
    if(!t) return; 

    const prevCompleted = t.completed;
    const taskEl = document.getElementById('taskRow_' + id);
    if(taskEl && !t.completed) taskEl.classList.add('task-completing-anim');

    // Applica e salva subito in modo sincrono così un cambio scheda/uscita immediata non perde lo stato
    t.completed = !prevCompleted;
    if (t.completed) {
        triggerHaptic('success');
        if (t.recurrence && t.recurrence.frequency && t.recurrence.frequency !== 'none') {
            const nextDate = calculateNextRecurrenceDate(t.dueDate, t.recurrence);
            const nextTask = {
                id: 't_' + Date.now(),
                title: t.title,
                completed: false,
                priority: t.priority,
                workStatus: 'ready',
                dueDate: nextDate,
                startDate: '',
                contextId: t.contextId,
                recurrence: { ...t.recurrence },
                estimatedMinutes: t.estimatedMinutes || 0,
                spentMinutes: 0,
                subtasks: (t.subtasks || []).map(st => ({ id: 'st_' + Date.now() + '_' + Math.random().toString(36).substr(2, 3), title: st.title, completed: false }))
            };
            state.data.tasks.push(nextTask);
            showToast(`Task completata! Prossima ricorrenza creata per il ${formatDisplayDate(nextDate)}`, "success");
        }
    }

    if (typeof UndoManager !== 'undefined') {
        UndoManager.push({
            label: `${t.completed ? 'Completata' : 'Riaperta'}: ${t.title}`,
            undo: () => {
                t.completed = prevCompleted;
            }
        });
    }

    AppData.triggerSave(true);

    if (taskEl && !prevCompleted) {
        setTimeout(() => { render(); }, 220);
    } else {
        render();
    }
}

function editTask(id) { 
    openTaskModal(id);
}

function openTaskModal(id) {
    try {
        const t = (state.data.tasks || []).find(x => String(x.id) === String(id));
        if (!t) return;
        const modal = document.getElementById('taskEditModal');
        if (!modal) return;

        const idEl = document.getElementById('temId');
        if (idEl) idEl.value = t.id;
        const titleEl = document.getElementById('temTitleInput');
        if (titleEl) titleEl.value = t.title || t.text || '';
        const priEl = document.getElementById('temPriority');
        if (priEl) priEl.value = t.priority !== undefined ? t.priority : 0;
        const dueEl = document.getElementById('temDueDate');
        if (dueEl) dueEl.value = t.dueDate || '';
        const startEl = document.getElementById('temStartDate');
        if (startEl) startEl.value = t.startDate || '';
        
        // Contesto
        const ctxSelect = document.getElementById('temContext');
        if (ctxSelect && typeof generateCtxOpts === 'function') {
            ctxSelect.innerHTML = generateCtxOpts(t.contextId);
        }
        
        // Ricorrenza
        const recEl = document.getElementById('temRecurrence');
        if (recEl) {
            let recVal = 'none';
            if (typeof t.recurrence === 'string') recVal = t.recurrence;
            else if (t.recurrence && t.recurrence.frequency) recVal = t.recurrence.frequency;
            recEl.value = recVal;
        }
        
        const notesEl = document.getElementById('temNotes');
        if (notesEl) notesEl.value = t.notes || '';

        const statusNoteEl = document.getElementById('temStatusNote');
        if (statusNoteEl) statusNoteEl.value = t.statusNote || '';
        if (typeof selectEditModalWorkStatus === 'function') {
            selectEditModalWorkStatus(getTaskWorkStatus(t));
        }
        
        // Subtasks
        if (typeof renderModalSubtasks === 'function') {
            renderModalSubtasks(t);
        }

        modal.classList.remove('hidden');
        modal.style.display = 'flex';
    } catch(err) {
        console.error("Error in openTaskModal:", err);
    }
}

function closeTaskModal() {
    const modal = document.getElementById('taskEditModal');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
    }
}

window.editTask = editTask;
window.openTaskModal = openTaskModal;
window.closeTaskModal = closeTaskModal;

function renderModalSubtasks(task) {
    const list = document.getElementById('temSubtaskList');
    const count = document.getElementById('temSubtaskCount');
    if (!list) return;
    const subtasks = task.subtasks || [];
    if (count) count.innerText = `${subtasks.filter(s => s.completed).length}/${subtasks.length}`;

    if (subtasks.length === 0) {
        list.innerHTML = `<p class="text-xs text-slate-400 italic py-2">Nessuna sotto-attività inserita.</p>`;
        return;
    }

    list.innerHTML = subtasks.map((s, idx) => `
        <div draggable="true"
             ondragstart="onSubtaskDragStart(event, '${task.id}', '${s.id}')"
             ondragend="onSubtaskDragEnd(event)"
             ondragover="onSubtaskDragOver(event)"
             ondragleave="onSubtaskDragLeave(event)"
             ondrop="onSubtaskDrop(event, '${task.id}', '${s.id}', true)"
             class="flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 transition-colors">
            <i class="fas fa-grip-vertical subtask-drag-handle text-[10px] opacity-50 hover:opacity-100 shrink-0" title="Trascina per riordinare"></i>
            <input type="checkbox" class="w-3.5 h-3.5 rounded text-blue-600 cursor-pointer shrink-0" ${s.completed ? 'checked' : ''} onchange="toggleModalSubtask('${task.id}', '${s.id}')">
            <input type="text" value="${escapeNoteHtml(s.title)}" class="bg-transparent text-xs flex-1 min-w-[110px] border-none focus:outline-none ${s.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}" onchange="updateModalSubtaskTitle('${task.id}', '${s.id}', this.value)">
            ${!s.completed ? renderWorkStatusBadge(s, task.id, s.id) : ''}
            <div class="flex items-center gap-0.5 shrink-0">
                <button type="button" onclick="moveSubtask('${task.id}', '${s.id}', -1, true)" ${idx === 0 ? 'disabled' : ''} class="text-slate-400 hover:text-blue-500 disabled:opacity-25 p-1 rounded transition" title="Sposta su"><i class="fas fa-chevron-up text-[9px]"></i></button>
                <button type="button" onclick="moveSubtask('${task.id}', '${s.id}', 1, true)" ${idx === subtasks.length - 1 ? 'disabled' : ''} class="text-slate-400 hover:text-blue-500 disabled:opacity-25 p-1 rounded transition" title="Sposta giù"><i class="fas fa-chevron-down text-[9px]"></i></button>
                <button type="button" onclick="deleteModalSubtask('${task.id}', '${s.id}')" class="text-slate-400 hover:text-rose-500 p-1 rounded transition" title="Elimina sottotask"><i class="fas fa-times text-xs"></i></button>
            </div>
        </div>
    `).join('');
}

function addSubtaskFromModal() {
    const id = document.getElementById('temId').value;
    const input = document.getElementById('temNewSubtask');
    const statusSel = document.getElementById('temNewSubtaskStatus');
    if (!id || !input || !input.value.trim()) return;
    const t = (state.data.tasks || []).find(x => x.id === id);
    if (!t) return;
    if (!t.subtasks) t.subtasks = [];
    t.subtasks.push({
        id: 'st_' + Date.now(),
        title: input.value.trim(),
        completed: false,
        workStatus: statusSel ? statusSel.value : 'ready'
    });
    input.value = '';
    if (statusSel) statusSel.value = 'ready';
    AppData.triggerSave(true);
    renderModalSubtasks(t);
    if (typeof render === 'function') render();
}

function toggleModalSubtask(taskId, subId) {
    const t = (state.data.tasks || []).find(x => x.id === taskId);
    if (!t || !t.subtasks) return;
    const s = t.subtasks.find(x => x.id === subId);
    if (s) {
        s.completed = !s.completed;
        AppData.triggerSave();
        renderModalSubtasks(t);
    }
}

function updateModalSubtaskTitle(taskId, subId, newTitle) {
    const t = (state.data.tasks || []).find(x => x.id === taskId);
    if (!t || !t.subtasks) return;
    const s = t.subtasks.find(x => x.id === subId);
    if (s) {
        s.title = newTitle.trim();
        AppData.triggerSave();
    }
}

function deleteModalSubtask(taskId, subId) {
    const t = (state.data.tasks || []).find(x => x.id === taskId);
    if (!t || !t.subtasks) return;
    t.subtasks = t.subtasks.filter(x => x.id !== subId);
    AppData.triggerSave();
    renderModalSubtasks(t);
}

function saveTaskModal() {
    const id = document.getElementById('temId').value;
    const t = (state.data.tasks || []).find(x => x.id === id);
    if (!t) return;

    let rawTitle = document.getElementById('temTitleInput').value.trim();
    if (!rawTitle) {
        showToast("Inserisci un titolo per la task", "error");
        return;
    }

    // Se l'utente ha inserito tag intelligenti tipo 'Fare spesa p3 @domani #Progetto', pulisci il testo e applica i parametri
    const parsed = parseSmartInput(rawTitle, t.contextId);
    t.title = parsed.title || rawTitle;

    if (parsed.priority > 0) t.priority = parsed.priority;
    else t.priority = parseInt(document.getElementById('temPriority').value) || 0;

    if (parsed.date) t.dueDate = parsed.date;
    else t.dueDate = document.getElementById('temDueDate').value || '';

    if (parsed.contextId) t.contextId = parsed.contextId;
    else t.contextId = document.getElementById('temContext')?.value || t.contextId || null;

    t.startDate = parsed.startDate || document.getElementById('temStartDate')?.value || '';

    const rec = document.getElementById('temRecurrence').value;
    t.recurrence = (rec === 'none') ? { frequency: 'none' } : { frequency: rec, interval: 1 };

    t.notes = document.getElementById('temNotes').value.trim();

    const wsEl = document.getElementById('temWorkStatus');
    if (wsEl) {
        t.workStatus = TASK_WORK_STATUSES.some(s => s.id === wsEl.value) ? wsEl.value : 'ready';
    }
    const wsNoteEl = document.getElementById('temStatusNote');
    if (wsNoteEl && (t.workStatus === 'waiting' || t.workStatus === 'blocked')) {
        t.statusNote = wsNoteEl.value.trim();
    } else {
        delete t.statusNote;
    }

    AppData.triggerSave(true);
    closeTaskModal();
    showToast("Task aggiornata con successo", "success");

    // Aggiorna eventuale pillola presente nel quaderno attivo
    const pill = document.querySelector(`.note-task-pill[data-task-id="${id}"]`);
    if (pill) {
        const titleSpan = pill.querySelector('.note-task-title');
        if (titleSpan) titleSpan.textContent = t.title;
    } else {
        render();
    }
}

function insertEditModalChip(text) {
    const input = document.getElementById('temTitleInput');
    if (!input) return;
    input.value = (input.value ? input.value + ' ' : '') + text + ' ';
    input.focus();
    if (typeof handleSmartInput === 'function') {
        handleSmartInput(input, 'editModal');
    }
}

function selectEditModalWorkStatus(statusId) {
    const valid = TASK_WORK_STATUSES.some(s => s.id === statusId) ? statusId : 'ready';
    const hidden = document.getElementById('temWorkStatus');
    if (hidden) hidden.value = valid;

    document.querySelectorAll('.tem-status-pill').forEach(btn => {
        const isSel = btn.dataset.status === valid;
        btn.classList.toggle('ring-2', isSel);
        btn.classList.toggle('ring-blue-500/40', isSel);
        btn.classList.toggle('bg-white', isSel);
        btn.classList.toggle('dark:bg-slate-700', isSel);
        btn.classList.toggle('text-slate-900', isSel);
        btn.classList.toggle('dark:text-white', isSel);
        btn.classList.toggle('border-blue-400', isSel);
        btn.classList.toggle('shadow-xs', isSel);
        btn.classList.toggle('opacity-65', !isSel);
    });

    const noteWrap = document.getElementById('temStatusNoteWrap');
    if (noteWrap) {
        if (valid === 'waiting' || valid === 'blocked') noteWrap.classList.remove('hidden');
        else noteWrap.classList.add('hidden');
    }
}

window.insertEditModalChip = insertEditModalChip;
window.selectEditModalWorkStatus = selectEditModalWorkStatus;

function deleteTaskFromModal() {
    const id = document.getElementById('temId').value;
    if (!id) return;
    if (!confirm("Eliminare questa task?")) return;

    deleteTask(id);
    closeTaskModal();
}

function toggleTaskFromPill(taskId, chkEl) {
    const task = (state.data.tasks || []).find(t => t.id === taskId);
    if (!task) return;
    task.completed = chkEl ? chkEl.checked : !task.completed;
    if (task.completed) {
        task.completedAt = getISODate(new Date());
    } else {
        delete task.completedAt;
    }
    AppData.triggerSave();

    const pill = chkEl ? chkEl.closest('.note-task-pill') : document.querySelector(`.note-task-pill[data-task-id="${taskId}"]`);
    if (pill) {
        pill.classList.toggle('is-completed', task.completed);
        const titleSpan = pill.querySelector('.note-task-title');
        if (titleSpan) {
            titleSpan.classList.toggle('line-through', task.completed);
            titleSpan.classList.toggle('opacity-60', task.completed);
        }
    }
    showToast(task.completed ? "Task completata! 🎉" : "Task riaperta", "default");
}

function saveTaskEdit(id, contextElementId) {
    const t = state.data.tasks.find(x => x.id === id);
    if(!t) return;
    const titleInput = document.getElementById('etTitle_' + id);
    if(titleInput && titleInput.value.trim()) t.title = titleInput.value.trim();
    const priInput = document.getElementById('etPri_' + id);
    if(priInput) t.priority = parseInt(priInput.value);
    const dateInput = document.getElementById('etDate_' + id);
    if(dateInput) t.dueDate = dateInput.value;
    const startDateInput = document.getElementById('etStartDate_' + id);
    if(startDateInput) t.startDate = startDateInput.value || '';
    if(contextElementId) { 
        const ctxEl = document.getElementById(contextElementId);
        if(ctxEl) t.contextId = ctxEl.value; 
    }
    
    // Ricorrenza
    const recInput = document.getElementById('etRec_' + id);
    if (recInput) {
        if (recInput.value === 'none') {
            t.recurrence = { frequency: 'none' };
        } else {
            t.recurrence = { frequency: recInput.value, interval: 1 };
        }
    }
    
    // Stima e Tempo Impiegato
    const estInput = document.getElementById('etEst_' + id);
    if (estInput) t.estimatedMinutes = Math.max(0, parseInt(estInput.value) || 0);
    const spentInput = document.getElementById('etSpent_' + id);
    if (spentInput) t.spentMinutes = Math.max(0, parseInt(spentInput.value) || 0);

    const statusInput = document.getElementById('etStatus_' + id);
    if (statusInput) {
        t.workStatus = TASK_WORK_STATUSES.some(s => s.id === statusInput.value) ? statusInput.value : 'ready';
    }
    const statusNoteInput = document.getElementById('etStatusNote_' + id);
    if (statusNoteInput && (t.workStatus === 'waiting' || t.workStatus === 'blocked')) {
        t.statusNote = statusNoteInput.value.trim();
    } else if (t.workStatus !== 'waiting' && t.workStatus !== 'blocked') {
        delete t.statusNote;
    }

    editingTaskId = null;
    showToast("Modifiche salvate", "success");
    AppData.triggerSave(); render();
}

// --- SALTO VISIVO INTERATTIVO & DUPLICAZIONE ---
function jumpToTask(taskId) {
    let el = document.getElementById('taskRow_' + taskId);
    if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('task-highlight-glow');
        setTimeout(() => el.classList.remove('task-highlight-glow'), 1800);
        return;
    }
    state.ui.tmView = 'all';
    state.ui.taskSearchQuery = '';
    render();
    setTimeout(() => {
        el = document.getElementById('taskRow_' + taskId);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.classList.add('task-highlight-glow');
            setTimeout(() => el.classList.remove('task-highlight-glow'), 1800);
        }
    }, 150);
}

let lastDeletedTask = null;
let lastDeletedTaskIndex = -1;

function deleteTask(id) { 
    const idx = state.data.tasks.findIndex(x => x.id === id);
    if (idx === -1) return;
    const taskToDelete = state.data.tasks[idx];
    lastDeletedTask = JSON.parse(JSON.stringify(taskToDelete));
    lastDeletedTaskIndex = idx;

    if (typeof moveToTrash === 'function') {
        moveToTrash('task', taskToDelete);
    }

    state.data.tasks.splice(idx, 1);
    triggerHaptic('medium');
    AppData.triggerSave(); 
    render(); 
}

function undoDeleteTask() {
    if (!lastDeletedTask) return;
    const taskToRestore = lastDeletedTask;
    lastDeletedTask = null;
    const insertAt = (lastDeletedTaskIndex >= 0 && lastDeletedTaskIndex <= state.data.tasks.length) ? lastDeletedTaskIndex : state.data.tasks.length;
    state.data.tasks.splice(insertAt, 0, taskToRestore);
    AppData.triggerSave();
    render();
    showToast("Task ripristinata con successo!", "success");
}

function duplicateTask(id) {
    const t = state.data.tasks.find(x => x.id === id);
    if (!t) return;
    const clone = JSON.parse(JSON.stringify(t));
    clone.id = 't_' + Date.now();
    clone.title = clone.title + ' (Copia)';
    clone.completed = false;
    clone.order = (t.order !== undefined ? t.order : 0) + 1;
    if (clone.subtasks) {
        clone.subtasks.forEach(st => {
            st.id = 'st_' + Math.random().toString(36).substr(2, 9);
            st.completed = false;
        });
    }
    state.data.tasks.push(clone);
    AppData.triggerSave();
    render();
    showToast("Task duplicata con successo", "success");
    setTimeout(() => jumpToTask(clone.id), 100);
}

function renderTaskBadges(t) {
    if (!t) return '';
    let badges = renderWorkStatusBadge(t);
    let recFreq = null;
    if (typeof t.recurrence === 'string' && t.recurrence !== 'none') {
        recFreq = t.recurrence;
    } else if (t.recurrence && typeof t.recurrence === 'object') {
        const candidate = t.recurrence.frequency || t.recurrence.type;
        if (typeof candidate === 'string' && candidate !== 'none') {
            recFreq = candidate;
        }
    }
    if (recFreq && typeof recFreq === 'string') {
        const recLabels = { daily: 'Giornaliera', weekdays: 'Lun-Ven', weekly: 'Settimanale', monthly: 'Mensile', yearly: 'Annuale' };
        const recLabel = recLabels[recFreq] || recFreq;
        badges += `<span class="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-purple-50 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300 border border-purple-200 dark:border-purple-800" title="Ricorrenza: ${recLabel}">
            <i class="fas fa-redo-alt text-[8px]"></i>
            <span>${recLabel}</span>
        </span>`;
    }
    if ((t.estimatedMinutes && t.estimatedMinutes > 0) || (t.spentMinutes && t.spentMinutes > 0)) {
        const isOver = t.spentMinutes > (t.estimatedMinutes || 0) && t.estimatedMinutes > 0;
        badges += `<span class="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-md ${isOver ? 'bg-rose-50 dark:bg-rose-900/40 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'}" title="Tempo: ${t.spentMinutes||0}m spesi / ${t.estimatedMinutes||0}m stimati">
            <i class="far fa-clock text-[8px]"></i>
            <span>${t.spentMinutes||0}m/${t.estimatedMinutes||0}m</span>
        </span>`;
    }
    if (t.startDate) {
        const isFuture = t.startDate > getISODate(new Date());
        badges += `<span class="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-md ${isFuture ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'}" title="Attiva dal: ${formatDisplayDate(t.startDate)}">
            <i class="fas fa-hourglass-start text-[8px]"></i>
            <span>${isFuture ? 'Attiva dal ' : 'Dal '}${formatDisplayDate(t.startDate)}</span>
        </span>`;
    }
    return badges;
}

// --- GESTIONE DRAG & DROP E RIORDINAMENTO MANUALE DELLE TASK ---
let draggedTaskId = null;
let draggedTaskGroupName = null;

function onTaskDragStart(e, taskId, groupName) {
    draggedTaskId = taskId;
    draggedTaskGroupName = groupName;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', taskId);
    document.body.classList.add('is-dragging');
    const row = document.getElementById('taskRow_' + taskId);
    if (row) {
        setTimeout(() => row.classList.add('task-row-dragging'), 0);
    }
}

function onTaskDragEnd(e) {
    document.body.classList.remove('is-dragging');
    document.querySelectorAll('.task-drag-over-top, .task-drag-over-bottom').forEach(el => {
        el.classList.remove('task-drag-over-top', 'task-drag-over-bottom');
    });
    if (draggedTaskId) {
        const row = document.getElementById('taskRow_' + draggedTaskId);
        if (row) {
            row.classList.remove('task-row-dragging');
        }
    }
    draggedTaskId = null;
    draggedTaskGroupName = null;
}

function onTaskDragOver(e) {
    if (!draggedTaskId) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';

    const row = e.currentTarget;
    if (row.id === 'taskRow_' + draggedTaskId) return;

    const rect = row.getBoundingClientRect();
    const isTopHalf = (e.clientY - rect.top) < (rect.height / 2);

    if (isTopHalf) {
        row.classList.add('task-drag-over-top');
        row.classList.remove('task-drag-over-bottom');
    } else {
        row.classList.add('task-drag-over-bottom');
        row.classList.remove('task-drag-over-top');
    }
}

function onTaskDragLeave(e) {
    const row = e.currentTarget;
    row.classList.remove('task-drag-over-top', 'task-drag-over-bottom');
}

function onTaskDrop(e, targetTaskId, targetGroupName) {
    e.preventDefault();
    e.stopPropagation();

    const row = e.currentTarget;
    row.classList.remove('task-drag-over-top', 'task-drag-over-bottom');
    document.body.classList.remove('is-dragging');

    if (!draggedTaskId || draggedTaskId === targetTaskId) {
        onTaskDragEnd(e);
        return;
    }

    const rect = row.getBoundingClientRect();
    const dropBefore = (e.clientY - rect.top) < (rect.height / 2);

    const draggedTask = (state.data.tasks || []).find(t => t.id === draggedTaskId);
    const targetTask = (state.data.tasks || []).find(t => t.id === targetTaskId);
    if (!draggedTask || !targetTask) {
        onTaskDragEnd(e);
        return;
    }

    const listConf = tmListSettings[state.ui.tmView] || { groupBy: 'priority', sortBy: 'priority' };

    // Se spostata tra gruppi diversi (es. da P2 a P3, tra contesti o tra stati operativi), adegua la proprietà corrispondente
    if (listConf.groupBy === 'priority') {
        draggedTask.priority = targetTask.priority;
    } else if (listConf.groupBy === 'date') {
        draggedTask.dueDate = targetTask.dueDate;
    } else if (listConf.groupBy === 'context') {
        draggedTask.contextId = targetTask.contextId || '';
    } else if (listConf.groupBy === 'status') {
        draggedTask.workStatus = getTaskWorkStatus(targetTask);
    }

    // Assicura che ogni task abbia un order numerico
    state.data.tasks.forEach((t, i) => {
        if (typeof t.order !== 'number' || isNaN(t.order)) t.order = i * 10;
    });

    // Isola il gruppo di task pertinente
    let groupTasks = [];
    if (listConf.groupBy === 'priority') {
        groupTasks = state.data.tasks.filter(t => t.priority === targetTask.priority && t.completed === targetTask.completed);
    } else if (listConf.groupBy === 'context') {
        const targetCtx = targetTask.contextId || '';
        groupTasks = state.data.tasks.filter(t => (t.contextId || '') === targetCtx && t.completed === targetTask.completed);
    } else if (listConf.groupBy === 'status') {
        const targetSt = getTaskWorkStatus(targetTask);
        groupTasks = state.data.tasks.filter(t => getTaskWorkStatus(t) === targetSt && t.completed === targetTask.completed);
    } else if (listConf.groupBy === 'date') {
        const todayStr = getISODate(new Date());
        if (!targetTask.dueDate) {
            groupTasks = state.data.tasks.filter(t => !t.dueDate && t.completed === targetTask.completed);
        } else if (targetTask.dueDate === todayStr) {
            groupTasks = state.data.tasks.filter(t => t.dueDate === todayStr && t.completed === targetTask.completed);
        } else {
            groupTasks = state.data.tasks.filter(t => t.dueDate && t.dueDate !== todayStr && t.completed === targetTask.completed);
        }
    } else {
        groupTasks = state.data.tasks.filter(t => t.completed === targetTask.completed);
    }

    // Ordina il gruppo secondo il loro ordine attuale
    groupTasks.sort((a, b) => (a.order || 0) - (b.order || 0));

    // Rimuovi draggedTask dal gruppo
    groupTasks = groupTasks.filter(t => t.id !== draggedTaskId);

    // Inserisci draggedTask nella nuova posizione prima o dopo targetTask
    const targetIdx = groupTasks.findIndex(t => t.id === targetTaskId);
    if (targetIdx !== -1) {
        const insertIdx = dropBefore ? targetIdx : targetIdx + 1;
        groupTasks.splice(insertIdx, 0, draggedTask);
    } else {
        groupTasks.push(draggedTask);
    }

    // Riassegna valori di order sequenziali puliti (0, 10, 20...)
    groupTasks.forEach((t, idx) => {
        t.order = idx * 10;
    });

    AppData.triggerSave();
    onTaskDragEnd(e);
    render();
    showToast("Posizione task salvata", "info");
}

function onTaskGroupDragOver(e) {
    if (!draggedTaskId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function onTaskGroupDragLeave(e) {
    // No-op
}

function onTaskGroupDrop(e, groupName) {
    e.preventDefault();
    document.body.classList.remove('is-dragging');

    if (!draggedTaskId) return;
    const draggedTask = (state.data.tasks || []).find(t => t.id === draggedTaskId);
    if (!draggedTask) {
        onTaskDragEnd(e);
        return;
    }

    const listConf = tmListSettings[state.ui.tmView] || { groupBy: 'priority', sortBy: 'priority' };

    // Se rilasciato sullo sfondo del gruppo
    if (listConf.groupBy === 'priority') {
        if (groupName === 'Alta') draggedTask.priority = 3;
        else if (groupName === 'Media') draggedTask.priority = 2;
        else if (groupName === 'Bassa') draggedTask.priority = 1;
        else if (groupName === 'Nessuna') draggedTask.priority = 0;
    } else if (listConf.groupBy === 'context') {
        if (groupName === 'Posta in arrivo') {
            draggedTask.contextId = '';
        } else {
            const matchCtx = (state.data.subprojects || []).find(x => x.name === groupName)
                || (state.data.projects || []).find(x => x.name === groupName)
                || (state.data.spheres || []).find(x => x.name === groupName);
            if (matchCtx) draggedTask.contextId = matchCtx.id;
        }
    } else if (listConf.groupBy === 'date') {
        const todayStr = getISODate(new Date());
        if (groupName === 'Oggi') draggedTask.dueDate = todayStr;
        else if (groupName === 'Senza Data') draggedTask.dueDate = '';
        else if (groupName === 'Prossimamente') {
            if (!draggedTask.dueDate || draggedTask.dueDate === todayStr) {
                const tmr = new Date();
                tmr.setDate(tmr.getDate() + 1);
                draggedTask.dueDate = getISODate(tmr);
            }
        }
    } else if (listConf.groupBy === 'status') {
        const matchedStatus = TASK_WORK_STATUSES.find(s => s.label === groupName);
        if (matchedStatus) draggedTask.workStatus = matchedStatus.id;
    }

    // Posiziona in fondo al gruppo corrispondente
    let groupTasks = [];
    if (listConf.groupBy === 'priority') {
        groupTasks = state.data.tasks.filter(t => t.priority === draggedTask.priority && !t.completed && t.id !== draggedTaskId);
    } else if (listConf.groupBy === 'context') {
        groupTasks = state.data.tasks.filter(t => (t.contextId || '') === (draggedTask.contextId || '') && !t.completed && t.id !== draggedTaskId);
    } else if (listConf.groupBy === 'status') {
        const targetSt = getTaskWorkStatus(draggedTask);
        groupTasks = state.data.tasks.filter(t => getTaskWorkStatus(t) === targetSt && !t.completed && t.id !== draggedTaskId);
    } else if (listConf.groupBy === 'date') {
        const todayStr = getISODate(new Date());
        if (!draggedTask.dueDate) {
            groupTasks = state.data.tasks.filter(t => !t.dueDate && !t.completed && t.id !== draggedTaskId);
        } else if (draggedTask.dueDate === todayStr) {
            groupTasks = state.data.tasks.filter(t => t.dueDate === todayStr && !t.completed && t.id !== draggedTaskId);
        } else {
            groupTasks = state.data.tasks.filter(t => t.dueDate && t.dueDate !== todayStr && !t.completed && t.id !== draggedTaskId);
        }
    } else {
        groupTasks = state.data.tasks.filter(t => !t.completed && t.id !== draggedTaskId);
    }

    const maxOrder = groupTasks.reduce((max, t) => Math.max(max, t.order || 0), 0);
    draggedTask.order = maxOrder + 10;

    AppData.triggerSave();
    onTaskDragEnd(e);
    render();
    showToast("Task spostata", "info");
}

window.onTaskDragStart = onTaskDragStart;
window.onTaskDragEnd = onTaskDragEnd;
window.onTaskDragOver = onTaskDragOver;
window.onTaskDragLeave = onTaskDragLeave;
window.onTaskDrop = onTaskDrop;
window.onTaskGroupDragOver = onTaskGroupDragOver;
window.onTaskGroupDragLeave = onTaskGroupDragLeave;
window.onTaskGroupDrop = onTaskGroupDrop;
