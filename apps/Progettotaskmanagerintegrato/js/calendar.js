// --- GESTIONE CALENDARIO & TIME BLOCKING ---

// Giorno predefinito intelligente: su mobile dopo le 20:00 mostra domani (dopo le 00:00 torna oggi)
function getSmartCalendarDefaultDate() {
    const now = new Date();
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    if (isMobile && now.getHours() >= 20) {
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        return getISODate(tomorrow);
    }
    return getISODate(now);
}
window.getSmartCalendarDefaultDate = getSmartCalendarDefaultDate;

// --- NOTE DEL GIORNO (DAILY NOTEPAD) ---

function getDailyNote(dateStr) {
    if (!state.data.dailyNotes) state.data.dailyNotes = {};
    return state.data.dailyNotes[dateStr] || '';
}
window.getDailyNote = getDailyNote;

let dailyNoteSaveTimeout = null;
function saveDailyNote(dateStr, content, showBadge = true) {
    if (!state.data.dailyNotes) state.data.dailyNotes = {};
    state.data.dailyNotes[dateStr] = content;
    
    if (showBadge) {
        const badge = document.getElementById(`dailyNoteBadge_${dateStr}`);
        if (badge) {
            badge.innerHTML = `<span class="text-amber-500 font-medium animate-pulse"><i class="fas fa-spinner fa-spin"></i> Salvataggio...</span>`;
        }
    }

    clearTimeout(dailyNoteSaveTimeout);
    dailyNoteSaveTimeout = setTimeout(() => {
        AppData.triggerSave();
        if (showBadge) {
            const badge = document.getElementById(`dailyNoteBadge_${dateStr}`);
            if (badge) {
                badge.innerHTML = `<span class="text-emerald-500 font-medium flex items-center gap-1"><i class="fas fa-check"></i> Salvato</span>`;
            }
        }
    }, 400);
}
window.saveDailyNote = saveDailyNote;

function toggleDailyNotesPanel() {
    state.ui.showDailyNotes = !(state.ui.showDailyNotes !== false);
    render();
}
window.toggleDailyNotesPanel = toggleDailyNotesPanel;

function setDailyNoteMode(dateStr, mode) {
    if (!state.ui.dailyNoteModes) state.ui.dailyNoteModes = {};
    state.ui.dailyNoteModes[dateStr] = mode;
    render();
}
window.setDailyNoteMode = setDailyNoteMode;

function openDailyNotesForDate(dateStr) {
    state.ui.calSelectedDate = dateStr;
    state.ui.showDailyNotes = true;
    render();
    setTimeout(() => {
        const el = document.getElementById(`dailyNoteText_${dateStr}`) || document.getElementById(`dailyNotesPanel`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
}
window.openDailyNotesForDate = openDailyNotesForDate;

// Spunta o despunta una casella - [ ] / - [x] all'interno della nota del giorno
function toggleDailyNoteCheck(dateStr, lineIdx, isChecked, event) {
    if (event) event.stopPropagation();
    const raw = getDailyNote(dateStr);
    const lines = raw.split('\n');
    if (lines[lineIdx] !== undefined) {
        if (isChecked) {
            lines[lineIdx] = lines[lineIdx].replace(/^(\s*)-\s*\[\s*\]/, '$1- [x]');
        } else {
            lines[lineIdx] = lines[lineIdx].replace(/^(\s*)-\s*\[[xX]\]/, '$1- [ ]');
        }
        const updated = lines.join('\n');
        saveDailyNote(dateStr, updated, false);
        render();
    }
}
window.toggleDailyNoteCheck = toggleDailyNoteCheck;

// Inserisce formattazione nella textarea della nota del giorno attiva
function insertDailyNoteFormatting(dateStr, prefix, suffix = '') {
    const el = document.getElementById(`dailyNoteText_${dateStr}`);
    if (!el) return;
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const text = el.value;
    const selected = text.substring(start, end);
    const replacement = prefix + selected + suffix;
    el.value = text.substring(0, start) + replacement + text.substring(end);
    el.focus();
    el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    saveDailyNote(dateStr, el.value, true);
}
window.insertDailyNoteFormatting = insertDailyNoteFormatting;

// Parser Markdown elegante per la visualizzazione interattiva delle Note del Giorno
function renderDailyNoteInteractiveHtml(dateStr, content) {
    if (!content || !content.trim()) {
        return `
            <div class="py-8 px-4 text-center cursor-pointer group flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700/80 hover:border-amber-400 transition" onclick="setDailyNoteMode('${dateStr}', 'edit')">
                <div class="w-10 h-10 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center mb-2 group-hover:scale-110 transition">
                    <i class="fas fa-pen-to-square text-sm"></i>
                </div>
                <p class="text-xs font-semibold text-slate-600 dark:text-slate-300">Nessuna nota per questo giorno</p>
                <p class="text-[11px] text-slate-400 mt-0.5">Clicca per scrivere appunti, scalette o checklist</p>
            </div>
        `;
    }

    const lines = content.split('\n');
    let html = '<div class="space-y-1.5 leading-relaxed">';
    lines.forEach((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
            html += '<div class="h-2"></div>';
            return;
        }

        // Intestazione ###
        if (trimmed.startsWith('###')) {
            const hText = escapeHtml(trimmed.replace(/^###\s*/, ''));
            html += `<h4 class="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider pt-2 pb-0.5 border-b border-slate-200 dark:border-slate-700/60">${hText}</h4>`;
            return;
        }

        // Checklist: - [ ] o - [x]
        const chkMatch = trimmed.match(/^-\s*\[([ xX])\]\s*(.*)$/);
        if (chkMatch) {
            const isDone = chkMatch[1].toLowerCase() === 'x';
            let lineContent = escapeHtml(chkMatch[2]);
            lineContent = lineContent.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-slate-900 dark:text-white">$1</strong>');
            lineContent = lineContent.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');
            html += `
                <div class="flex items-start gap-2 py-0.5 group">
                    <input type="checkbox" class="task-checkbox task-checkbox-sm task-checkbox-note mt-0.5 shrink-0 cursor-pointer" ${isDone ? 'checked' : ''} onchange="toggleDailyNoteCheck('${dateStr}', ${idx}, this.checked, event)">
                    <span class="text-xs leading-snug break-words flex-1 cursor-pointer select-none ${isDone ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-700 dark:text-slate-200'}" onclick="toggleDailyNoteCheck('${dateStr}', ${idx}, ${!isDone}, event)">${lineContent}</span>
                </div>
            `;
            return;
        }

        // Elenco puntato: - o *
        const bulletMatch = trimmed.match(/^[-*]\s+(.*)$/);
        if (bulletMatch) {
            let lineContent = escapeHtml(bulletMatch[1]);
            lineContent = lineContent.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-slate-900 dark:text-white">$1</strong>');
            lineContent = lineContent.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');
            html += `
                <div class="flex items-start gap-2 py-0.5 text-xs text-slate-700 dark:text-slate-200 leading-snug">
                    <span class="text-amber-500 font-bold select-none">•</span>
                    <span class="break-words flex-1">${lineContent}</span>
                </div>
            `;
            return;
        }

        // Testo normale formattato
        let normalText = escapeHtml(line);
        normalText = normalText.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-slate-900 dark:text-white">$1</strong>');
        normalText = normalText.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');
        html += `<p class="text-xs text-slate-700 dark:text-slate-300 break-words leading-relaxed">${normalText}</p>`;
    });
    html += '</div>';
    return html;
}

// Render del blocco note completo per una specifica data
function renderDailyNotePadComponent(dateStr, isCompact = false) {
    const rawNote = getDailyNote(dateStr);
    const hasNote = !!rawNote.trim();
    const mode = (state.ui.dailyNoteModes && state.ui.dailyNoteModes[dateStr]) || (hasNote ? 'view' : 'edit');
    const displayDate = formatDisplayDate(dateStr);

    return `
        <div class="daily-notepad flex flex-col bg-amber-50/25 dark:bg-slate-900/40 border border-amber-200/60 dark:border-slate-800 rounded-2xl p-3.5 shadow-2xs">
            <div class="flex items-center justify-between pb-2.5 mb-2.5 border-b border-amber-200/50 dark:border-slate-800">
                <div class="flex items-center gap-2">
                    <div class="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-xs">
                        <i class="fas fa-book-open text-xs"></i>
                    </div>
                    <div>
                        <h4 class="font-bold text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                            Note del Giorno
                        </h4>
                        <span class="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">${displayDate}</span>
                    </div>
                </div>
                <div class="flex items-center gap-1.5">
                    ${mode === 'edit' ? `
                        <button onclick="setDailyNoteMode('${dateStr}', 'view')" class="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white shadow-xs transition flex items-center gap-1 active:scale-95" title="Visualizza anteprima formattata e caselle spuntabili">
                            <i class="fas fa-check-double text-[10px]"></i> Anteprima
                        </button>
                    ` : `
                        <button onclick="setDailyNoteMode('${dateStr}', 'edit')" class="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-200/80 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition flex items-center gap-1 active:scale-95" title="Modifica testo">
                            <i class="fas fa-pen text-[10px]"></i> Modifica
                        </button>
                    `}
                </div>
            </div>

            ${mode === 'edit' ? `
                <div class="flex flex-col gap-2">
                    <div class="flex items-center justify-between flex-wrap gap-1 bg-white/70 dark:bg-slate-800/80 p-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                        <div class="flex items-center gap-1">
                            <button type="button" onclick="insertDailyNoteFormatting('${dateStr}', '- [ ] ')" class="px-2 py-1 text-[11px] font-bold rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-slate-700 dark:text-slate-200 hover:text-amber-700 transition flex items-center gap-1" title="Aggiungi casella di spunta">
                                <i class="far fa-check-square text-amber-500"></i> <span class="hidden sm:inline">Checklist</span>
                            </button>
                            <button type="button" onclick="insertDailyNoteFormatting('${dateStr}', '- ')" class="px-2 py-1 text-[11px] font-bold rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-slate-700 dark:text-slate-200 hover:text-amber-700 transition flex items-center gap-1" title="Elenco puntato">
                                <i class="fas fa-list-ul"></i>
                            </button>
                            <button type="button" onclick="insertDailyNoteFormatting('${dateStr}', '**', '**')" class="px-2 py-1 text-[11px] font-bold rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-slate-700 dark:text-slate-200 hover:text-amber-700 transition" title="Grassetto">
                                <strong>B</strong>
                            </button>
                            <button type="button" onclick="insertDailyNoteFormatting('${dateStr}', '*', '*')" class="px-2 py-1 text-[11px] font-bold italic rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-slate-700 dark:text-slate-200 hover:text-amber-700 transition" title="Corsivo">
                                <em>I</em>
                            </button>
                            <button type="button" onclick="insertDailyNoteFormatting('${dateStr}', '### ')" class="px-2 py-1 text-[11px] font-bold rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-slate-700 dark:text-slate-200 hover:text-amber-700 transition" title="Intestazione sezione">
                                <strong>H</strong>
                            </button>
                        </div>
                        <span id="dailyNoteBadge_${dateStr}" class="text-[10px] text-slate-400 font-semibold px-1">Salvato</span>
                    </div>

                    <textarea id="dailyNoteText_${dateStr}"
                              oninput="saveDailyNote('${dateStr}', this.value)"
                              class="w-full p-3 font-sans text-xs md:text-sm leading-relaxed rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 outline-none resize-y min-h-[160px] text-slate-800 dark:text-slate-100 transition placeholder:italic placeholder:text-slate-400"
                              placeholder="Scrivi qui gli appunti del giorno, idee, promemoria o una checklist con - [ ] ...">${escapeHtml(rawNote)}</textarea>
                </div>
            ` : `
                <div class="bg-white/80 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 min-h-[120px] max-h-[350px] overflow-y-auto cursor-pointer" onclick="if(event.target.tagName !== 'INPUT' && event.target.tagName !== 'BUTTON') setDailyNoteMode('${dateStr}', 'edit')" title="Clicca per modificare">
                    ${renderDailyNoteInteractiveHtml(dateStr, rawNote)}
                </div>
            `}
        </div>
    `;
}
window.renderDailyNotePadComponent = renderDailyNotePadComponent;

// Helper per inserimento rapido formattazione markdown nei campi note
function insertNoteFormatting(textareaId, prefix, suffix = '') {
    const el = document.getElementById(textareaId);
    if (!el) return;
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const text = el.value;
    const selected = text.substring(start, end);
    const replacement = prefix + selected + suffix;
    el.value = text.substring(0, start) + replacement + text.substring(end);
    el.focus();
    el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
}
window.insertNoteFormatting = insertNoteFormatting;

// Navigazione a scorrimento giorno per giorno (supporta swipe su mobile)
function stepCalDay(direction) {
    let curr = state.ui.calSelectedDate ? new Date(state.ui.calSelectedDate) : new Date();
    curr.setDate(curr.getDate() + direction);
    state.ui.calSelectedDate = getISODate(curr);
    
    // Controlla se la nuova data è all'interno della finestra di giorni caricata
    let baseDate = state.ui.calAnchorDate ? new Date(state.ui.calAnchorDate) : new Date();
    let minD = new Date(baseDate); minD.setDate(baseDate.getDate() - 1);
    let maxD = new Date(baseDate); maxD.setDate(baseDate.getDate() + 5);
    
    if (curr < minD || curr > maxD) {
        state.ui.calAnchorDate = state.ui.calSelectedDate;
    }
    render();
}

// Dialog modale/bottom-sheet per eventi ciclici (Modifica/Elimina istanza singola vs intera serie)
function openRecurringActionDialog({ title, message, isDelete = false, singleLabel, seriesLabel, onSingle, onSeries }) {
    const modal = document.getElementById('recurringChoiceModal');
    if (!modal) {
        if (confirm(`${title}\n\n${message}\n\nPremi OK per: ${singleLabel}\nPremi ANNULLA per: ${seriesLabel}`)) {
            if (typeof onSingle === 'function') onSingle();
        } else {
            if (typeof onSeries === 'function') onSeries();
        }
        return;
    }
    
    document.getElementById('rcmTitle').innerText = title || "Evento Ricorrente";
    document.getElementById('rcmMessage').innerText = message || "";
    document.getElementById('rcmSingleBtnText').innerText = singleLabel || "Solo per questa data";
    document.getElementById('rcmSeriesBtnText').innerText = seriesLabel || "Per tutta la serie";
    
    const iconEl = document.getElementById('rcmIcon');
    const iconCont = document.getElementById('rcmIconContainer');
    const singleBtn = document.getElementById('rcmSingleBtn');
    
    if (isDelete) {
        if (iconEl) iconEl.className = "fas fa-trash-alt text-base";
        if (iconCont) iconCont.className = "w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0";
        if (singleBtn) singleBtn.className = "w-full py-3 px-4 rounded-xl font-bold text-sm bg-red-600 hover:bg-red-700 text-white shadow-sm transition flex items-center justify-center gap-2 active:scale-98";
    } else {
        if (iconEl) iconEl.className = "fas fa-sync-alt text-base";
        if (iconCont) iconCont.className = "w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0";
        if (singleBtn) singleBtn.className = "w-full py-3 px-4 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition flex items-center justify-center gap-2 active:scale-98";
    }
    
    if (singleBtn) {
        singleBtn.onclick = () => {
            closeRecurringChoiceModal();
            if (typeof onSingle === 'function') onSingle();
        };
    }
    const seriesBtn = document.getElementById('rcmSeriesBtn');
    if (seriesBtn) {
        seriesBtn.onclick = () => {
            closeRecurringChoiceModal();
            if (typeof onSeries === 'function') onSeries();
        };
    }
    
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeRecurringChoiceModal() {
    const modal = document.getElementById('recurringChoiceModal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

// Drag & Drop Calendario tra giorni
let draggedCalBlockId = null;
let draggedCalBlockDate = null;

function onCalBlockDragStart(e, blockId, dateStr) {
    draggedCalBlockId = blockId;
    draggedCalBlockDate = dateStr;
    try {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', blockId);
        e.dataTransfer.setData('sourceDate', dateStr);
        setTimeout(() => {
            if(e.target) e.target.classList.add('opacity-40');
        }, 10);
    } catch(err) {}
}

function onCalBlockDragEnd(e) {
    if(e.target) e.target.classList.remove('opacity-40');
    document.querySelectorAll('.cal-day-over').forEach(el => el.classList.remove('cal-day-over'));
    draggedCalBlockId = null;
    draggedCalBlockDate = null;
}

function onCalDayDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    try {
        e.dataTransfer.dropEffect = 'move';
    } catch(err) {}
    const col = e.currentTarget.closest('.calendar-col') || e.currentTarget;
    if (col && !col.classList.contains('cal-day-over')) {
        col.classList.add('cal-day-over');
    }
}

function onCalDayDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    const col = e.currentTarget.closest('.calendar-col') || e.currentTarget;
    if (col && (!e.relatedTarget || !col.contains(e.relatedTarget))) {
        col.classList.remove('cal-day-over');
    }
}

function onCalDayDrop(e, targetDateStr) {
    e.preventDefault();
    e.stopPropagation();
    document.querySelectorAll('.cal-day-over').forEach(el => el.classList.remove('cal-day-over'));
    
    let blockId = draggedCalBlockId;
    let sourceDate = draggedCalBlockDate;
    try {
        if (!blockId && e.dataTransfer) blockId = e.dataTransfer.getData('text/plain');
        if (!sourceDate && e.dataTransfer) sourceDate = e.dataTransfer.getData('sourceDate');
    } catch(err) {}

    if (!blockId || !targetDateStr) return;
    if (sourceDate === targetDateStr) {
        showToast("Il blocco si trova già in questa data", "info");
        return;
    }

    const b = state.data.calendarBlocks.find(x => x.id === blockId);
    if (!b) return;

    if (b.isRecurring) {
        if (!confirm("Questo blocco è ciclico/ricorrente. Vuoi spostare la data di riferimento a " + formatDisplayDate(targetDateStr) + "?")) {
            return;
        }
    }

    b.date = targetDateStr;
    AppData.triggerSave();
    render();
    showToast("Blocco spostato al " + formatDisplayDate(targetDateStr), "success");
    
    draggedCalBlockId = null;
    draggedCalBlockDate = null;
}

function initBlockResize(e, blockId) {
    e.stopPropagation();
    e.preventDefault();
    const b = state.data.calendarBlocks.find(x => x.id === blockId);
    if (!b) return;

    const startY = e.clientY;
    const [startH, startM] = (b.endTime || b.startTime || '12:00').split(':').map(Number);
    const startTotalMins = (startH * 60) + (startM || 0);
    const [origStartH, origStartM] = (b.startTime || '09:00').split(':').map(Number);
    const origStartTotalMins = (origStartH * 60) + (origStartM || 0);

    const onMouseMove = (moveEv) => {
        const deltaPx = moveEv.clientY - startY;
        let newEndMins = startTotalMins + deltaPx;
        newEndMins = Math.round(newEndMins / 15) * 15;
        if (newEndMins <= origStartTotalMins + 15) newEndMins = origStartTotalMins + 15;
        if (newEndMins > 24 * 60) newEndMins = 24 * 60;

        const h = Math.floor(newEndMins / 60);
        const m = newEndMins % 60;
        b.endTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        render();
    };

    const onMouseUp = () => {
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        AppData.triggerSave();
        showToast(`Durata aggiornata: ${b.startTime} - ${b.endTime}`, "success");
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
}


// Navigazione settimane calendario
function changeCalWeek(offsetDays) {
    let curr = state.ui.calAnchorDate ? new Date(state.ui.calAnchorDate) : new Date();
    curr.setDate(curr.getDate() + offsetDays);
    state.ui.calAnchorDate = getISODate(curr);
    state.ui.calSelectedDate = state.ui.calAnchorDate;
    render();
}

function resetCalWeek() {
    state.ui.calAnchorDate = null;
    state.ui.calSelectedDate = getSmartCalendarDefaultDate();
    render();
}

// Impostazione rapida durata blocco (+15m, +30m, +1h, +2h)
function addBlockDuration(minutes) {
    const startEl = document.getElementById('bmStart');
    const endEl = document.getElementById('bmEnd');
    if (!startEl || !endEl) return;
    let base = startEl.value || '09:00';
    let parts = base.split(':').map(Number);
    let h = isNaN(parts[0]) ? 9 : parts[0];
    let m = isNaN(parts[1]) ? 0 : parts[1];
    let totalMins = h * 60 + m + minutes;
    let newH = Math.min(23, Math.floor(totalMins / 60));
    let newM = totalMins % 60;
    endEl.value = `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
}

// Rilevamento sovrapposizione tra blocchi nello stesso giorno
function getBlockOverlaps(block, dayBlocks) {
    if (!block || !block.startTime || !block.endTime) return [];
    return dayBlocks.filter(other => {
        if (!other || other.id === block.id) return false;
        if (!other.startTime || !other.endTime) return false;
        return (block.startTime < other.endTime && block.endTime > other.startTime);
    });
}

function isBlockOnDate(block, dateStr) {
    if (block.isGcal) return block.date === dateStr; 
    
    // Controlla se questa specifica data è stata esclusa / modificata singolarmente
    if (block.excludedDates && Array.isArray(block.excludedDates) && block.excludedDates.includes(dateStr)) {
        return false;
    }
    
    if (!block.isRecurring) {
        return block.date === dateStr;
    }
    // Recurring logic
    if (dateStr < block.date) return false; 
    
    const targetDate = new Date(dateStr);
    const startDate = new Date(block.date);

    if (block.recurrence.type === 'daily') return true;
    if (block.recurrence.type === 'weekly') {
        return block.recurrence.days.includes(targetDate.getDay());
    }
    if (block.recurrence.type === 'interval') {
        const diffTime = Math.abs(targetDate - startDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
        return diffDays % block.recurrence.interval === 0;
    }
    return false;
}

        function toggleRecurrenceFields() {
            const isRec = document.getElementById('bmIsRecurring').checked;
            const area = document.getElementById('bmRecurrenceArea');
            if(isRec) area.classList.remove('hidden'); else area.classList.add('hidden');
        }

        function toggleRecurrenceDetails() {
            const rType = document.getElementById('bmRecType').value;
            document.getElementById('bmRecWeekly').classList.add('hidden');
            document.getElementById('bmRecInterval').classList.add('hidden');
            if(rType === 'weekly') document.getElementById('bmRecWeekly').classList.remove('hidden');
            if(rType === 'interval') document.getElementById('bmRecInterval').classList.remove('hidden');
        }

let currentBlockModalSelectedIds = new Set();
let currentBlockModalSelectedProjectIds = new Set();
let currentBlockModalLinkerTab = null; // null | 'projects' | 'tasks'

function updateBlockModalSelectedCount() {
    const pBadge = document.getElementById('bmSelectedProjectsBadge');
    const tBadge = document.getElementById('bmSelectedTasksBadge');
    if (pBadge) {
        pBadge.innerText = currentBlockModalSelectedProjectIds.size;
        if (currentBlockModalSelectedProjectIds.size > 0) pBadge.classList.remove('hidden');
        else pBadge.classList.add('hidden');
    }
    if (tBadge) {
        tBadge.innerText = currentBlockModalSelectedIds.size;
        if (currentBlockModalSelectedIds.size > 0) tBadge.classList.remove('hidden');
        else tBadge.classList.add('hidden');
    }
}

function renderBlockLinksPreview() {
    updateBlockModalSelectedCount();
    const container = document.getElementById('bmSelectedLinksPreview');
    if (!container) return;

    const projChips = Array.from(currentBlockModalSelectedProjectIds).map(pid => {
        const ctx = typeof getContextInfo === 'function' ? getContextInfo(pid) : { name: pid, color: '#8b5cf6', icon: 'fa-folder' };
        return `
            <span class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-bold border shadow-2xs" style="color:${ctx.color}; border-color:${ctx.color}45; background-color:${ctx.color}14;">
                <i class="fas ${ctx.icon || 'fa-folder'} text-[10px]"></i>
                <span class="truncate max-w-[150px]">${escapeHtml(ctx.name)}</span>
                <button type="button" onclick="unlinkBlockProject('${pid}')" class="ml-0.5 hover:opacity-70 text-[10px] leading-none px-0.5" title="Scollega">&times;</button>
            </span>`;
    }).join('');

    const taskChips = Array.from(currentBlockModalSelectedIds).map(tid => {
        const t = (state.data.tasks || []).find(x => x.id === tid);
        if (!t) return '';
        return `
            <span class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shadow-2xs">
                <i class="fas fa-check-circle text-[10px] text-blue-500"></i>
                <span class="truncate max-w-[160px] ${t.completed ? 'line-through opacity-60' : ''}">${escapeHtml(t.title)}</span>
                <button type="button" onclick="unlinkBlockTask('${tid}')" class="ml-0.5 hover:opacity-70 text-[10px] leading-none px-0.5" title="Scollega">&times;</button>
            </span>`;
    }).join('');

    if (!projChips && !taskChips) {
        container.innerHTML = `<span class="text-[11px] text-slate-400 dark:text-slate-500 italic">Nessun progetto o task collegato — puoi collegare liberamente uno o più elementi.</span>`;
    } else {
        container.innerHTML = projChips + taskChips;
    }
}

function unlinkBlockProject(pid) {
    currentBlockModalSelectedProjectIds.delete(pid);
    renderBlockLinksPreview();
    if (currentBlockModalLinkerTab === 'projects') {
        renderBlockLinkerList(document.getElementById('bmLinkSearch')?.value || '');
    }
}

function unlinkBlockTask(tid) {
    currentBlockModalSelectedIds.delete(tid);
    renderBlockLinksPreview();
    if (currentBlockModalLinkerTab === 'tasks') {
        renderBlockLinkerList(document.getElementById('bmLinkSearch')?.value || '');
    }
}

function toggleBlockLinkerTab(tab) {
    const body = document.getElementById('bmLinkerBody');
    const btnP = document.getElementById('bmTabBtnProjects');
    const btnT = document.getElementById('bmTabBtnTasks');
    const searchEl = document.getElementById('bmLinkSearch');

    if (currentBlockModalLinkerTab === tab) {
        currentBlockModalLinkerTab = null;
        if (body) body.classList.add('hidden');
    } else {
        currentBlockModalLinkerTab = tab;
        if (body) body.classList.remove('hidden');
        if (searchEl) {
            searchEl.value = '';
            searchEl.placeholder = tab === 'projects'
                ? 'Cerca progetto, sottoprogetto o sfera...'
                : 'Cerca task o premi Invio per crearla...';
            setTimeout(() => searchEl.focus(), 40);
        }
        renderBlockLinkerList('');
    }

    if (btnP) {
        btnP.className = `px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1.5 active:scale-95 ${currentBlockModalLinkerTab === 'projects' ? 'bg-purple-50 dark:bg-purple-950/60 border-purple-400 dark:border-purple-600 text-purple-700 dark:text-purple-200 shadow-2xs' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-purple-400'}`;
    }
    if (btnT) {
        btnT.className = `px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1.5 active:scale-95 ${currentBlockModalLinkerTab === 'tasks' ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-400 dark:border-blue-600 text-blue-700 dark:text-blue-200 shadow-2xs' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400'}`;
    }
}

function handleBlockLinkerSearchKeyDown(e, inputEl) {
    if (e.key === 'Enter' && currentBlockModalLinkerTab === 'tasks') {
        e.preventDefault();
        createAndSelectBlockTask(inputEl.value);
    }
}

function toggleBlockProjectSelection(projectId, isChecked) {
    if (isChecked) currentBlockModalSelectedProjectIds.add(projectId);
    else currentBlockModalSelectedProjectIds.delete(projectId);
    renderBlockLinksPreview();
}

function createAndSelectBlockTask(title) {
    const rawTitle = (title || '').trim();
    if (!rawTitle) {
        showToast("Inserisci un titolo per la task", "warning");
        return;
    }
    const firstSelectedProject = Array.from(currentBlockModalSelectedProjectIds)[0] || null;
    const currentEntityId = firstSelectedProject || state.path.subprojId || state.path.projId || state.path.sphereId || null;
    const newTask = {
        id: 't_' + Date.now(),
        title: rawTitle,
        contextId: currentEntityId,
        priority: 0,
        status: 'todo',
        completed: false,
        dueDate: blockEditDate || '',
        createdAt: getISODate(new Date()),
        subtasks: []
    };
    if (!state.data.tasks) state.data.tasks = [];
    state.data.tasks.push(newTask);
    currentBlockModalSelectedIds.add(newTask.id);
    AppData.triggerSave();

    const searchInput = document.getElementById('bmLinkSearch');
    if (searchInput) searchInput.value = '';
    renderBlockLinksPreview();
    renderBlockLinkerList('');
    showToast(`Task "${rawTitle}" creata e collegata al blocco`, "success");
}
window.createAndSelectBlockTask = createAndSelectBlockTask;

function toggleBlockTaskSelection(taskId, isChecked) {
    if (isChecked) currentBlockModalSelectedIds.add(taskId);
    else currentBlockModalSelectedIds.delete(taskId);
    renderBlockLinksPreview();
}

function renderBlockLinkerList(searchQuery = '') {
    if (currentBlockModalLinkerTab === 'projects') {
        renderBlockModalProjectList(searchQuery);
    } else if (currentBlockModalLinkerTab === 'tasks') {
        renderBlockModalTaskList(searchQuery);
    }
}

function renderBlockModalProjectList(searchQuery = '') {
    const listEl = document.getElementById('bmLinkerList');
    if (!listEl) return;

    const q = (searchQuery || '').toLowerCase().trim();
    const spheres = (state.data.spheres || []).filter(s => !s.archived || currentBlockModalSelectedProjectIds.has(s.id));
    const projects = (state.data.projects || []).filter(p => !p.archived || currentBlockModalSelectedProjectIds.has(p.id));
    const subprojects = (state.data.subprojects || []).filter(sp => !sp.archived || currentBlockModalSelectedProjectIds.has(sp.id));

    let items = [];
    spheres.forEach(s => {
        const sMatch = !q || (s.name || '').toLowerCase().includes(q);
        const sProjects = projects.filter(p => p.sphereId === s.id);
        let sphereAdded = false;

        if (sMatch) {
            items.push({ id: s.id, name: s.name, color: s.color || '#64748b', icon: s.icon || 'fa-layer-group', level: 'Sfera', indent: 0 });
            sphereAdded = true;
        }

        sProjects.forEach(p => {
            const pMatch = !q || (p.name || '').toLowerCase().includes(q) || (s.name || '').toLowerCase().includes(q);
            const pSubs = subprojects.filter(sp => sp.projectId === p.id);
            const matchingSubs = pSubs.filter(sp => !q || (sp.name || '').toLowerCase().includes(q) || (p.name || '').toLowerCase().includes(q));

            if (pMatch || matchingSubs.length > 0) {
                items.push({ id: p.id, name: p.name, color: p.color || s.color || '#3b82f6', icon: p.icon || 'fa-folder', level: s.name, indent: 1 });
                matchingSubs.forEach(sp => {
                    items.push({ id: sp.id, name: sp.name, color: sp.color || p.color || '#6366f1', icon: sp.icon || 'fa-file-alt', level: `${s.name} / ${p.name}`, indent: 2 });
                });
            }
        });
    });

    if (items.length === 0) {
        listEl.innerHTML = `<p class="text-xs text-slate-400 italic p-3 text-center">Nessun progetto trovato${q ? ' per "' + escapeHtml(q) + '"' : ''}.</p>`;
        return;
    }

    listEl.innerHTML = items.map(it => {
        const isChecked = currentBlockModalSelectedProjectIds.has(it.id);
        const padLeft = it.indent === 0 ? 'pl-2' : (it.indent === 1 ? 'pl-4' : 'pl-7');
        return `
            <label class="flex items-center gap-2.5 p-1.5 ${padLeft} pr-2 hover:bg-white dark:hover:bg-slate-800 rounded-lg cursor-pointer transition border ${isChecked ? 'border-purple-300 dark:border-purple-700 bg-purple-50/60 dark:bg-purple-950/30' : 'border-transparent'}">
                <input type="checkbox" class="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500 shrink-0" value="${it.id}" ${isChecked ? 'checked' : ''} onchange="toggleBlockProjectSelection('${it.id}', this.checked)">
                <i class="fas ${it.icon} text-xs shrink-0" style="color:${it.color}"></i>
                <div class="flex-1 min-w-0">
                    <p class="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate leading-tight">${escapeHtml(it.name)}</p>
                    <span class="text-[9px] text-slate-400 truncate block">${escapeHtml(it.level)}</span>
                </div>
            </label>`;
    }).join('');
}

function renderBlockModalTaskList(searchQuery = '') {
    const listEl = document.getElementById('bmLinkerList');
    if (!listEl) return;
    
    const trimmedQuery = (searchQuery || '').trim();
    const createRowHtml = trimmedQuery ? `
        <div onclick="createAndSelectBlockTask(document.getElementById('bmLinkSearch')?.value)" class="p-2 rounded-xl border border-dashed border-blue-400 dark:border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300 transition cursor-pointer flex items-center justify-between gap-2 mb-2 font-bold text-xs group active:scale-95">
            <div class="flex items-center gap-2 min-w-0">
                <i class="fas fa-plus-circle text-blue-500"></i>
                <span class="truncate">Crea "${escapeHtml(trimmedQuery)}" e seleziona</span>
            </div>
            <span class="text-[9px] bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200 px-1.5 py-0.5 rounded font-mono uppercase">Invio / Crea</span>
        </div>
    ` : '';

    // Mostra solo task attive non completate (o quelle già selezionate in precedenza per questo blocco)
    let tasks = (state.data.tasks || []).filter(t => !t.completed || currentBlockModalSelectedIds.has(t.id));
    
    if (trimmedQuery) {
        const q = trimmedQuery.toLowerCase();
        tasks = tasks.filter(t => {
            const titleMatch = t.title && t.title.toLowerCase().includes(q);
            const ctx = getContextInfo(t.contextId);
            const ctxMatch = ctx && ctx.name && ctx.name.toLowerCase().includes(q);
            return titleMatch || ctxMatch;
        });
    }

    if (tasks.length === 0) {
        listEl.innerHTML = createRowHtml + `<p class="text-xs text-slate-400 italic p-3 text-center">Nessuna task attiva trovata ${trimmedQuery ? 'per "' + escapeHtml(trimmedQuery) + '"' : ''}.</p>`;
        renderBlockLinksPreview();
        return;
    }

    // Raggruppa ordinatamente per contesto (dando priorità ai contesti eventualmente collegati al blocco)
    const grouped = {};
    tasks.forEach(t => {
        const key = t.contextId || 'inbox';
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(t);
    });

    const sortedKeys = Object.keys(grouped).sort((a, b) => {
        const aSel = currentBlockModalSelectedProjectIds.has(a) ? 0 : 1;
        const bSel = currentBlockModalSelectedProjectIds.has(b) ? 0 : 1;
        return aSel - bSel;
    });

    let html = createRowHtml;
    for (const key of sortedKeys) {
        const groupTasks = grouped[key];
        const ctx = getContextInfo(key === 'inbox' ? '' : key);
        html += `
            <div class="mb-2">
                <div class="text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1 py-0.5 flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-700 mb-1">
                    <i class="fas ${ctx.icon || 'fa-folder'}" style="color:${ctx.color || '#94a3b8'}"></i>
                    <span>${escapeHtml(ctx.name || 'Posta in arrivo / Senza contesto')}</span>
                </div>
                <div class="space-y-1">`;
        groupTasks.forEach(t => {
            const isChecked = currentBlockModalSelectedIds.has(t.id);
            let priClass = 'border-slate-300 dark:border-slate-600';
            if (t.priority === 3) priClass = '!border-red-400 checked:!bg-red-500 text-red-500';
            else if (t.priority === 2) priClass = '!border-amber-400 checked:!bg-amber-500 text-amber-500';
            else if (t.priority === 1) priClass = '!border-blue-400 checked:!bg-blue-500 text-blue-500';

            html += `
                <label class="flex items-center gap-2.5 p-1.5 px-2 hover:bg-white dark:hover:bg-slate-800 rounded-lg cursor-pointer transition border ${isChecked ? 'border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-950/30' : 'border-transparent'}">
                    <input type="checkbox" class="bm-task-chk w-4 h-4 rounded ${priClass} focus:ring-blue-500 shrink-0" 
                           value="${t.id}" ${isChecked ? 'checked' : ''} 
                           onchange="toggleBlockTaskSelection('${t.id}', this.checked)">
                    <div class="flex-1 min-w-0">
                        <p class="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate leading-tight">${escapeHtml(t.title)}</p>
                        ${t.dueDate ? `<span class="text-[9px] text-slate-400 font-normal"><i class="far fa-calendar-alt text-[8px] mr-0.5"></i>${formatDisplayDate(t.dueDate)}</span>` : ''}
                    </div>
                </label>`;
        });
        html += `</div></div>`;
    }
    listEl.innerHTML = html;
    renderBlockLinksPreview();
    return html;
}

        function openBlockModal(id = null, dateStr = null) {
            blockEditId = id;
            blockEditDate = dateStr || getISODate(new Date());

            const modal = document.getElementById('blockModal');
            modal.classList.remove('hidden'); modal.classList.add('flex');

            const recNotice = document.getElementById('bmRecurringNotice');
            currentBlockModalLinkerTab = null;
            const linkerBody = document.getElementById('bmLinkerBody');
            if (linkerBody) linkerBody.classList.add('hidden');
            const btnP = document.getElementById('bmTabBtnProjects');
            const btnT = document.getElementById('bmTabBtnTasks');
            if (btnP) btnP.className = 'px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1.5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-purple-400 active:scale-95';
            if (btnT) btnT.className = 'px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1.5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400 active:scale-95';

            if (id) {
                const b = state.data.calendarBlocks.find(x => x.id === id);
                if(!b) return;
                currentBlockModalSelectedIds = new Set(b.taskIds || (b.taskId ? [b.taskId] : []));
                currentBlockModalSelectedProjectIds = new Set(b.projectIds || (b.projectId ? [b.projectId] : []));
                document.getElementById('bmTitle').innerHTML = '<i class="fas fa-edit text-blue-500 mr-2"></i> Modifica Blocco';
                document.getElementById('bmCat').value = b.category || 'focus';
                document.getElementById('bmStart').value = b.startTime;
                document.getElementById('bmEnd').value = b.endTime;
                document.getElementById('bmDate').value = b.isRecurring ? blockEditDate : b.date; 
                document.getElementById('bmNotes').value = b.notes || '';
                
                if (typeof b.customTitle === 'string') {
                    document.getElementById('bmTextTitle').value = b.customTitle;
                } else if (b.type === 'simple' || (!b.taskIds?.length && !b.taskId && !b.projectIds?.length)) {
                    document.getElementById('bmTextTitle').value = b.title || '';
                } else {
                    document.getElementById('bmTextTitle').value = '';
                }

                document.getElementById('bmIsRecurring').checked = b.isRecurring;
                if(b.isRecurring && b.recurrence) {
                    document.getElementById('bmRecType').value = b.recurrence.type;
                    if(b.recurrence.type === 'weekly') {
                        document.querySelectorAll('.bm-day-chk').forEach(chk => {
                            chk.checked = b.recurrence.days.includes(parseInt(chk.value));
                        });
                    }
                    if(b.recurrence.type === 'interval') document.getElementById('bmIntervalNum').value = b.recurrence.interval;
                }

                if (recNotice) {
                    if (b.isRecurring) {
                        recNotice.innerHTML = `
                            <div class="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-semibold flex items-center justify-between">
                                <span class="flex items-center gap-1.5"><i class="fas fa-sync-alt text-blue-500"></i> Evento ciclico — Data selezionata: <b>${formatDisplayDate(blockEditDate)}</b></span>
                            </div>`;
                        recNotice.classList.remove('hidden');
                    } else {
                        recNotice.classList.add('hidden');
                    }
                }

                document.getElementById('bmDeleteBtn').classList.remove('hidden');
                const dupBtn = document.getElementById('bmDuplicateBtn'); if (dupBtn) dupBtn.classList.remove('hidden');
            } else {
                currentBlockModalSelectedIds = new Set();
                currentBlockModalSelectedProjectIds = new Set();
                document.getElementById('bmTitle').innerHTML = '<i class="fas fa-plus-circle text-blue-500 mr-2"></i> Nuovo Blocco';
                document.getElementById('bmCat').value = 'focus';
                document.getElementById('bmTextTitle').value = '';
                document.getElementById('bmNotes').value = '';
                document.getElementById('bmStart').value = '09:00';
                document.getElementById('bmEnd').value = '10:00';
                document.getElementById('bmDate').value = blockEditDate;
                
                document.getElementById('bmIsRecurring').checked = false;
                document.getElementById('bmRecType').value = 'daily';
                document.querySelectorAll('.bm-day-chk').forEach(c => c.checked = false);
                document.getElementById('bmIntervalNum').value = '2';
                
                if (recNotice) recNotice.classList.add('hidden');

                document.getElementById('bmDeleteBtn').classList.add('hidden');
                const dupBtn = document.getElementById('bmDuplicateBtn'); if (dupBtn) dupBtn.classList.add('hidden');
            }

            const sInput = document.getElementById('bmLinkSearch');
            if (sInput) sInput.value = '';
            renderBlockLinksPreview();
            toggleRecurrenceFields();
            toggleRecurrenceDetails();
        }

        function closeBlockModal() {
            document.getElementById('blockModal').classList.add('hidden');
            document.getElementById('blockModal').classList.remove('flex');
        }

        function saveBlock() {
            const category = document.getElementById('bmCat').value;
            const start = document.getElementById('bmStart').value;
            const end = document.getElementById('bmEnd').value;
            const date = document.getElementById('bmDate').value;
            const isRec = document.getElementById('bmIsRecurring').checked;
            const notes = document.getElementById('bmNotes').value.trim();
            const customTitle = document.getElementById('bmTextTitle').value.trim();
            
            const taskIds = Array.from(currentBlockModalSelectedIds);
            const projectIds = Array.from(currentBlockModalSelectedProjectIds);

            if (!customTitle && taskIds.length === 0 && projectIds.length === 0) {
                showToast("Inserisci un titolo oppure collega almeno un progetto o una task", "error");
                return;
            }

            let title = customTitle;
            if (!title) {
                if (projectIds.length > 0 && taskIds.length === 0) {
                    if (projectIds.length === 1) {
                        const ctx = getContextInfo(projectIds[0]);
                        title = ctx ? ctx.name : 'Progetto';
                    } else {
                        title = `${projectIds.length} Progetti`;
                    }
                } else if (taskIds.length > 0 && projectIds.length === 0) {
                    if (taskIds.length === 1) {
                        const t = (state.data.tasks || []).find(x => x.id === taskIds[0]);
                        title = t ? t.title : 'Task';
                    } else {
                        title = `${taskIds.length} Task collegate`;
                    }
                } else {
                    const ctx = getContextInfo(projectIds[0]);
                    const pLabel = projectIds.length === 1 ? (ctx ? ctx.name : 'Progetto') : `${projectIds.length} Progetti`;
                    title = `${pLabel} (+${taskIds.length} task)`;
                }
            }

            const type = (taskIds.length > 0 && projectIds.length === 0 && !customTitle)
                ? 'task'
                : (projectIds.length > 0 || taskIds.length > 0 ? 'linked' : 'simple');

            if(!start || !end || !date) { showToast("Compila orari e date", "error"); return; }
            if(start >= end) { showToast("L'orario di fine deve essere dopo l'inizio", "error"); return; }

            let recurrenceObj = null;
            if(isRec) {
                const rType = document.getElementById('bmRecType').value;
                recurrenceObj = { type: rType };
                if(rType === 'weekly') {
                    let days = [];
                    document.querySelectorAll('.bm-day-chk').forEach(c => { if(c.checked) days.push(parseInt(c.value)) });
                    if(days.length === 0) { showToast("Seleziona almeno un giorno per la ripetizione settimanale", "error"); return; }
                    recurrenceObj.days = days;
                } else if(rType === 'interval') {
                    const intv = parseInt(document.getElementById('bmIntervalNum').value);
                    if(intv < 1 || isNaN(intv)) { showToast("Intervallo non valido", "error"); return; }
                    recurrenceObj.interval = intv;
                }
            }

            const payload = { title, customTitle, type, taskId: taskIds[0] || null, taskIds, projectIds, category, startTime: start, endTime: end, date, isRecurring: isRec, recurrence: recurrenceObj, notes };

            if(blockEditId) {
                let b = state.data.calendarBlocks.find(x => x.id === blockEditId);
                if(b) {
                    if (b.isRecurring) {
                        openRecurringActionDialog({
                            title: "Modifica Blocco Ciclico",
                            message: `Questo blocco si ripete nel calendario. Vuoi applicare le modifiche solo alla data del ${formatDisplayDate(blockEditDate)} oppure a tutte le date della serie ciclica?`,
                            singleLabel: `Solo per oggi (${formatDisplayDate(blockEditDate)})`,
                            seriesLabel: `Per tutta la serie ciclica`,
                            isDelete: false,
                            onSingle: () => {
                                if (!b.excludedDates) b.excludedDates = [];
                                if (!b.excludedDates.includes(blockEditDate)) {
                                    b.excludedDates.push(blockEditDate);
                                }
                                const singleBlock = {
                                    id: 'cb_' + Date.now(),
                                    ...payload,
                                    date: blockEditDate,
                                    isRecurring: false,
                                    recurrence: null,
                                    completedDates: [],
                                    excludedDates: []
                                };
                                state.data.calendarBlocks.push(singleBlock);
                                closeBlockModal();
                                AppData.triggerSave();
                                render();
                                showToast(`Occorrenza del ${formatDisplayDate(blockEditDate)} salvata come blocco singolo`, "success");
                            },
                            onSeries: () => {
                                Object.assign(b, payload);
                                closeBlockModal();
                                AppData.triggerSave();
                                render();
                                showToast("Intera serie ciclica modificata con successo", "success");
                            }
                        });
                        return;
                    } else {
                        Object.assign(b, payload);
                        showToast("Blocco modificato", "success");
                    }
                }
            } else {
                state.data.calendarBlocks.push({ id: 'cb_'+Date.now(), ...payload, completedDates: [], excludedDates: [] });
                showToast("Blocco aggiunto", "success");
            }

            closeBlockModal(); AppData.triggerSave(); render();
        }

let lastDeletedBlock = null;
let lastDeletedBlockIndex = -1;

function deleteBlock() {
    if(!blockEditId) return;
    const b = state.data.calendarBlocks.find(x => x.id === blockEditId);
    if (!b) return;

    if (b.isRecurring) {
        openRecurringActionDialog({
            title: "Elimina Blocco Ciclico",
            message: `Questo blocco fa parte di una serie ciclica. Vuoi eliminare solo l'occorrenza del ${formatDisplayDate(blockEditDate)} oppure eliminare l'intera serie ciclica?`,
            singleLabel: `Elimina solo per il ${formatDisplayDate(blockEditDate)}`,
            seriesLabel: `Elimina l'intera serie ciclica`,
            isDelete: true,
            onSingle: () => {
                if (!b.excludedDates) b.excludedDates = [];
                if (!b.excludedDates.includes(blockEditDate)) {
                    b.excludedDates.push(blockEditDate);
                }
                closeBlockModal();
                AppData.triggerSave();
                render();
                showToast(`Occorrenza del ${formatDisplayDate(blockEditDate)} rimossa dalla serie`, "info");
            },
            onSeries: () => {
                const idx = state.data.calendarBlocks.findIndex(x => x.id === blockEditId);
                if (idx !== -1) {
                    lastDeletedBlock = JSON.parse(JSON.stringify(state.data.calendarBlocks[idx]));
                    lastDeletedBlockIndex = idx;
                    if (typeof moveToTrash === 'function') moveToTrash('block', state.data.calendarBlocks[idx]);
                    state.data.calendarBlocks.splice(idx, 1);
                    closeBlockModal();
                    triggerHaptic('medium');
                    AppData.triggerSave();
                    render();
                }
            }
        });
        return;
    }

    const idx = state.data.calendarBlocks.findIndex(b => b.id === blockEditId);
    if (idx === -1) return;
    lastDeletedBlock = JSON.parse(JSON.stringify(state.data.calendarBlocks[idx]));
    lastDeletedBlockIndex = idx;

    if (typeof moveToTrash === 'function') moveToTrash('block', state.data.calendarBlocks[idx]);
    state.data.calendarBlocks.splice(idx, 1);
    closeBlockModal();
    triggerHaptic('medium');
    AppData.triggerSave();
    render();
}

function undoDeleteBlock() {
    if (!lastDeletedBlock) return;
    const blockToRestore = lastDeletedBlock;
    lastDeletedBlock = null;
    const insertAt = (lastDeletedBlockIndex >= 0 && lastDeletedBlockIndex <= state.data.calendarBlocks.length) ? lastDeletedBlockIndex : state.data.calendarBlocks.length;
    state.data.calendarBlocks.splice(insertAt, 0, blockToRestore);
    AppData.triggerSave();
    render();
    showToast("Blocco ripristinato con successo!", "success");
}

function duplicateBlock(id = null) {
    const targetId = id || blockEditId;
    if (!targetId) return;
    const b = state.data.calendarBlocks.find(x => x.id === targetId);
    if (!b) return;
    const clone = JSON.parse(JSON.stringify(b));
    clone.id = 'b_' + Date.now();
    clone.title = clone.title + ' (Copia)';
    state.data.calendarBlocks.push(clone);
    if (blockEditId) closeBlockModal();
    AppData.triggerSave();
    render();
    showToast("Blocco duplicato con successo", "success");
}

        function toggleBlockCompleted(id, dateStr) {
            // Check Google Calendar specifici
            if(id.startsWith('gcal_')) {
                if(!state.data.gcalCompleted) state.data.gcalCompleted = [];
                const key = id + '_' + dateStr;
                const idx = state.data.gcalCompleted.indexOf(key);
                if(idx > -1) state.data.gcalCompleted.splice(idx, 1);
                else state.data.gcalCompleted.push(key);
                AppData.triggerSave(); render();
                return;
            }

            const b = state.data.calendarBlocks.find(x => x.id === id);
            if(!b) return;
            
            if(!b.completedDates) b.completedDates = [];
            const idx = b.completedDates.indexOf(dateStr);
            if(idx > -1) {
                b.completedDates.splice(idx, 1);
            } else {
                b.completedDates.push(dateStr);
                // Completa tutte le task associate se non è ricorrente
                const tIds = b.taskIds || (b.taskId ? [b.taskId] : []);
                if(tIds.length > 0 && !b.isRecurring) {
                    let tasksCompleted = 0;
                    tIds.forEach(tid => {
                        const t = state.data.tasks.find(x => x.id === tid);
                        if(t && !t.completed) { t.completed = true; tasksCompleted++; }
                    });
                    if(tasksCompleted > 0) showToast(`${tasksCompleted} task marcate completate`, "success");
                }
            }
            AppData.triggerSave(); render();
        }

function navigateToCalendarContext(ctxId) {
    if (!ctxId) return;
    const sp = getEntity('subproject', ctxId);
    if (sp) {
        const p = getEntity('project', sp.projectId);
        navigate('subproject', p ? p.sphereId : null, sp.projectId, sp.id);
        return;
    }
    const p = getEntity('project', ctxId);
    if (p) {
        navigate('project', p.sphereId, p.id);
        return;
    }
    const s = getEntity('sphere', ctxId);
    if (s) {
        navigate('sphere', s.id);
    }
}
window.navigateToCalendarContext = navigateToCalendarContext;

function renderBlockLinkedItemsHtml(b, compact = false) {
    const pIds = b.projectIds || (b.projectId ? [b.projectId] : []);
    const tIds = b.taskIds || (b.taskId ? [b.taskId] : []);
    let out = '';

    if (pIds.length > 0) {
        out += `<div class="flex flex-wrap gap-1 ${compact ? 'mt-1' : 'mt-1.5'}">`;
        pIds.forEach(pid => {
            const ctx = typeof getContextInfo === 'function' ? getContextInfo(pid) : null;
            if (!ctx || !ctx.name) return;
            const padCls = compact ? 'text-[8px] px-1.5 py-0.2' : 'text-[9px] px-1.5 py-0.5';
            out += `<span onclick="event.stopPropagation(); navigateToCalendarContext('${pid}')" class="inline-flex items-center gap-1 ${padCls} rounded-md font-bold border hover:opacity-80 transition cursor-pointer" style="color:${ctx.color}; border-color:${ctx.color}40; background-color:${ctx.color}14;" title="Apri ${escapeHtml(ctx.name)}">
                <i class="fas ${ctx.icon || 'fa-folder'} text-[8px]"></i>
                <span class="truncate max-w-[130px]">${escapeHtml(ctx.name)}</span>
            </span>`;
        });
        out += `</div>`;
    }

    if (tIds.length > 0) {
        const wrapCls = compact
            ? 'mt-1 space-y-1 pl-1 border-l border-current opacity-90 overflow-y-auto max-h-full pb-1'
            : 'mt-2 space-y-1.5 pl-1 border-l-2 border-slate-200 dark:border-slate-600/50';
        const rowCls = compact
            ? 'text-[9px] flex items-center gap-1.5 font-medium'
            : 'text-[11px] flex items-center gap-2 opacity-95 text-slate-700 dark:text-slate-200';

        out += `<div class="${wrapCls}">`;
        tIds.forEach(tid => {
            const t = (state.data.tasks || []).find(x => x.id === tid);
            if (!t) return;
            const cbTClass = 'task-checkbox-p' + (t.priority || 0);
            out += `<div class="${rowCls}" onclick="event.stopPropagation()">
                <input type="checkbox" class="task-checkbox task-checkbox-sm ${cbTClass}" ${t.completed ? 'checked' : ''} onchange="toggleTask('${t.id}')">
                <span class="leading-tight ${compact ? 'truncate' : 'font-medium'} ${t.completed ? 'line-through opacity-50' : ''} cursor-pointer" onclick="toggleTask('${t.id}')">${escapeHtml(t.title)}</span>
            </div>`;
        });
        out += `</div>`;
    }
    return out;
}

        function renderCalendar() {
            let daysArr = [];
            let baseDate = state.ui.calAnchorDate ? new Date(state.ui.calAnchorDate) : new Date();
            for(let i = -1; i <= 5; i++) {
                let d = new Date(baseDate);
                d.setDate(baseDate.getDate() + i);
                daysArr.push(getISODate(d));
            }

            if(!state.ui.calSelectedDate || !daysArr.includes(state.ui.calSelectedDate)) {
                const smartDef = getSmartCalendarDefaultDate();
                state.ui.calSelectedDate = daysArr.includes(smartDef) ? smartDef : daysArr[1];
            } 

            const realTodayStr = getISODate(new Date());
            const dStart = new Date(daysArr[0]);
            const dEnd = new Date(daysArr[6]);
            const monthList = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
            const startMonth = monthList[dStart.getMonth()];
            const endMonth = monthList[dEnd.getMonth()];
            const startYear = dStart.getFullYear();
            const endYear = dEnd.getFullYear();

            let weekRangeLabel = '';
            if (startMonth === endMonth && startYear === endYear) {
                weekRangeLabel = `${dStart.getDate()} - ${dEnd.getDate()} ${endMonth} ${endYear}`;
            } else if (startYear === endYear) {
                weekRangeLabel = `${dStart.getDate()} ${startMonth} - ${dEnd.getDate()} ${endMonth} ${endYear}`;
            } else {
                weekRangeLabel = `${dStart.getDate()} ${startMonth} ${startYear} - ${dEnd.getDate()} ${endMonth} ${endYear}`;
            }

            let mobileTabsHtml = `
                <div class="flex items-center justify-between px-3 py-2.5 md:hidden bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-darkborder rounded-t-xl mb-0 shadow-2xs">
                    <div class="flex items-center gap-0.5">
                        <button onclick="changeCalWeek(-7)" class="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition active:scale-95" title="Settimana precedente"><i class="fas fa-angles-left text-xs"></i></button>
                        <button onclick="stepCalDay(-1)" class="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition active:scale-95" title="Giorno precedente"><i class="fas fa-chevron-left text-xs"></i></button>
                    </div>
                    <div class="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                        <span>${weekRangeLabel}</span>
                        ${state.ui.calAnchorDate ? `<button onclick="resetCalWeek()" class="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 ml-1">Oggi</button>` : ''}
                    </div>
                    <div class="flex items-center gap-0.5">
                        <button onclick="stepCalDay(1)" class="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition active:scale-95" title="Giorno successivo"><i class="fas fa-chevron-right text-xs"></i></button>
                        <button onclick="changeCalWeek(7)" class="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition active:scale-95" title="Settimana successiva"><i class="fas fa-angles-right text-xs"></i></button>
                    </div>
                </div>
                <div class="flex overflow-x-auto no-scrollbar gap-2 px-4 py-3 md:hidden border-x border-b border-slate-200 dark:border-darkborder bg-white dark:bg-slate-800 rounded-b-xl mb-3">`;
            daysArr.forEach(dStr => {
                const active = dStr === state.ui.calSelectedDate;
                const dObj = new Date(dStr);
                const dayName = getDayNameShort(dObj);
                const dayNum = dObj.getDate();
                const btnClass = active ? "bg-emerald-500 text-white shadow-md border-emerald-500" : "bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300";
                
                let label = dayName;
                if(dStr === realTodayStr) label = "Oggi";

                mobileTabsHtml += `
                    <button onclick="state.ui.calSelectedDate='${dStr}'; render();" 
                            ondragover="onCalDayDragOver(event)" 
                            ondragleave="onCalDayDragLeave(event)" 
                            ondrop="onCalDayDrop(event, '${dStr}')"
                            class="flex flex-col items-center justify-center min-w-[70px] px-3 py-2 rounded-xl border transition-all ${btnClass}">
                        <span class="text-[10px] font-bold uppercase tracking-wider mb-0.5 opacity-80">${label}</span>
                        <span class="text-lg font-black leading-none">${dayNum}</span>
                    </button>`;
            });
            mobileTabsHtml += `</div>`;

            const renderDayColumn = (dateStr, isMobileTarget = false) => {
                const displayTitle = formatDisplayDate(dateStr);
                const viewMode = state.ui.calViewMode || 'normal';
                
                // Color Coding Gerarchico
                const dObj = new Date(dateStr);
                const isToday = dateStr === realTodayStr;
                const yDate = new Date(); yDate.setDate(yDate.getDate() - 1);
                const isYesterday = dateStr === getISODate(yDate);
                const tDate = new Date(); tDate.setDate(tDate.getDate() + 1);
                const isTomorrow = dateStr === getISODate(tDate);
                const isMonday = dObj.getDay() === 1;

                let colHeaderColor = 'text-slate-600 dark:text-slate-300';
                let colHeaderBg = 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700';
                let colContainerClass = 'calendar-col flex-col h-full pb-4 md:pb-0 transition-all';
                let innerContainerClass = 'flex-1 overflow-y-auto px-1 pb-24 md:pb-2 no-scrollbar';

                if (isToday) {
                    colHeaderColor = 'text-emerald-600 dark:text-emerald-400';
                    colHeaderBg = 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800';
                } else if (isTomorrow) {
                    colHeaderColor = 'text-orange-600 dark:text-orange-400';
                    colHeaderBg = 'bg-orange-50 dark:bg-orange-900/10 border-orange-200 dark:border-orange-800';
                } else if (isYesterday) {
                    colContainerClass += ' border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-2xl opacity-60 p-1.5';
                    colHeaderBg = 'bg-transparent border-b border-dashed border-slate-300 dark:border-slate-600 mb-2';
                    innerContainerClass = 'flex-1 overflow-y-auto px-1 pb-24 md:pb-2 no-scrollbar mt-2';
                } else if (isMonday) {
                    colHeaderColor = 'text-purple-600 dark:text-purple-400';
                    colHeaderBg = 'bg-purple-50 dark:bg-purple-900/10 border-purple-200 dark:border-purple-800';
                }

                let blocks = state.data.calendarBlocks.filter(b => isBlockOnDate(b, dateStr));
                if(AppData.gcalCache && AppData.gcalCache.length > 0) {
                    let gEvents = AppData.gcalCache.filter(e => e.date === dateStr);
                    blocks.push(...gEvents);
                }
                
                // Filtro visualizzazione blocchi (Multi-select)
                blocks = blocks.filter(b => {
                    if (b.isGcal) return state.ui.calFilters.gcal;
                    if (b.type === 'task' && !(b.projectIds && b.projectIds.length > 0)) return state.ui.calFilters.task;
                    if (b.category === 'focus') return state.ui.calFilters.focus;
                    if (b.category === 'routine') return state.ui.calFilters.routine;
                    if (b.category === 'break') return state.ui.calFilters.break;
                    return true;
                });
                
                blocks.sort((a,b) => a.startTime.localeCompare(b.startTime));

                const dueTasksToday = (state.data.tasks || []).filter(t => t.dueDate === dateStr && !t.completed);
                const allDayBlocks = blocks.filter(b => b.isAllDay || b.startTime === "Tutto il giorno");

                let allDayHtml = '';
                if (dueTasksToday.length > 0 || allDayBlocks.length > 0) {
                    allDayHtml = `
                        <div class="all-day-bar mb-3 p-2 bg-slate-100/90 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs shadow-2xs">
                            <div class="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 px-1">
                                <span class="flex items-center gap-1.5"><i class="fas fa-calendar-day text-blue-500"></i> Tutto il Giorno</span>
                                <span class="text-[9px] bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 px-1.5 py-0.2 rounded-full font-bold">${dueTasksToday.length + allDayBlocks.length}</span>
                            </div>
                            <div class="space-y-1">
                                ${allDayBlocks.map(b => {
                                    const isDone = b.isGcal ? (state.data.gcalCompleted && state.data.gcalCompleted.includes(b.id + '_' + dateStr)) : (b.completedDates && b.completedDates.includes(dateStr));
                                    const onClick = b.isGcal ? (b.link ? `window.open('${b.link}', '_blank')` : '') : `openBlockModal('${b.id}', '${dateStr}')`;
                                    const icon = b.isGcal ? 'fab fa-google text-red-500' : 'fas fa-bookmark text-blue-500';
                                    const tag = b.isGcal ? 'Google' : 'Evento';
                                    return `
                                        <div onclick="${onClick}" class="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-darkpanel border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-blue-400 transition text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate ${isDone ? 'opacity-50 line-through' : ''}">
                                            <span class="truncate flex items-center gap-1.5"><i class="${icon} text-[10px]"></i> ${escapeHtml(b.title)}</span>
                                            <span class="text-[9px] text-slate-400 font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 shrink-0">${tag}</span>
                                        </div>
                                    `;
                                }).join('')}
                                ${dueTasksToday.map(t => `
                                    <div class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-darkpanel border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                                        <input type="checkbox" onchange="toggleTask('${t.id}')" class="task-checkbox shrink-0 task-checkbox-p${t.priority || 0}">
                                        <span class="truncate cursor-pointer hover:text-blue-500 transition flex-1" onclick="editTask('${t.id}')">${escapeHtml(t.title)}</span>
                                        <span class="text-[9px] text-slate-400 font-normal shrink-0">Scadenza</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>`;
                }

                let blocksHtml = '';
                if(blocks.length === 0) {
                    blocksHtml = `<div class="text-center py-10 opacity-40 italic text-sm text-slate-500"><i class="fas fa-coffee text-2xl mb-2"></i><br>Niente in programma</div>`;
                } else {
                    if(viewMode === 'proportional') {
                        // Modalità Proporzionale (Inizia alle 7:00)
                        const startHour = 7;
                        const endHour = 24;
                        const hoursCount = endHour - startHour;
                        const containerHeight = hoursCount * 60;
                        const proportionalBlocks = blocks.filter(b => !b.isAllDay && b.startTime !== "Tutto il giorno");
                        
                        blocksHtml = `<div class="relative w-full bg-white dark:bg-darkpanel rounded-xl border border-slate-200 dark:border-darkborder shadow-sm mb-4" style="height: ${containerHeight}px;" ondragover="onCalDayDragOver(event)" ondragleave="onCalDayDragLeave(event)" ondrop="onCalDayDrop(event, '${dateStr}')">`;
                        for(let h = startHour; h < endHour; h++) {
                            blocksHtml += `<div class="absolute w-full border-t border-slate-100 dark:border-slate-700/50 flex" style="top: ${(h-startHour)*60}px; height: 60px;"><span class="text-[9px] text-slate-400 font-bold ml-1 bg-white dark:bg-darkpanel px-1" style="position:relative; top:-7px; height:max-content;">${String(h).padStart(2, '0')}:00</span></div>`;
                        }

                        proportionalBlocks.forEach(b => {
                            let isDone = b.isGcal ? (state.data.gcalCompleted && state.data.gcalCompleted.includes(b.id + '_' + dateStr)) : (b.completedDates && b.completedDates.includes(dateStr));
                            const catClass = b.isGcal ? '' : "block-" + (b.category || 'routine');
                            const gcalStyle = b.isGcal ? `border-left: 4px solid ${b.color}; background-color: ${b.color}15; color: ${b.color};` : '';
                            const hasLinks = !b.isGcal && ((b.taskIds && b.taskIds.length > 0) || !!b.taskId || (b.projectIds && b.projectIds.length > 0) || !!b.projectId);
                            let icon = b.isGcal ? 'fab fa-google' : (hasLinks ? 'fas fa-link' : (b.category === 'focus' ? 'fas fa-laptop-code' : (b.category === 'break' ? 'fas fa-mug-hot' : 'fas fa-list-ul')));
                            const onClickAction = b.isGcal ? (b.link ? `window.open('${b.link}', '_blank')` : '') : `openBlockModal('${b.id}', '${dateStr}')`;

                            const overlaps = getBlockOverlaps(b, blocks);
                            const hasOverlap = overlaps.length > 0;

                            const parseTime = (tStr) => {
                                if(!tStr || tStr === "Tutto il giorno") return null;
                                const [h,m] = tStr.split(':').map(Number);
                                return (h * 60) + (m || 0);
                            };
                            
                            let absStartMins = parseTime(b.startTime);
                            if(absStartMins === null && b.isGcal && b.isAllDay) {
                                 absStartMins = startHour * 60; 
                                 b.endTime = String(startHour+1).padStart(2, '0') + ":00";
                            }
                            
                            let sMins = (absStartMins || 0) - (startHour * 60);
                            let eMins = parseTime(b.endTime);
                            eMins = eMins !== null ? eMins - (startHour * 60) : sMins + 60;
                            
                            if (eMins <= sMins) eMins = sMins + 30; // Altezza minima
                            
                            if(sMins < 0) {
                                if(eMins <= 0) return;
                                sMins = 0; 
                            }

                            const extraHtml = b.isGcal ? '' : renderBlockLinkedItemsHtml(b, true);

                            blocksHtml += `
                                <div class="absolute left-1.5 right-1.5 rounded-lg p-1.5 overflow-hidden border border-l-[4px] shadow-sm transition-all hover:z-20 cursor-pointer ${catClass} ${isDone ? 'opacity-50 grayscale' : ''}"
                                     style="top: ${sMins}px; height: ${eMins - sMins}px; min-height: 25px; ${gcalStyle}; z-index: 10;"
                                     ${b.isGcal ? '' : `draggable="true" ondragstart="onCalBlockDragStart(event, '${b.id}', '${dateStr}')" ondragend="onCalBlockDragEnd(event)"`}
                                     onclick="${onClickAction}">
                                    <div class="flex items-start gap-1.5 h-full flex-col">
                                        <div class="flex items-start gap-1.5 w-full">
                                            <div class="flex-1 min-w-0 flex flex-col justify-start">
                                                <div class="font-bold text-[11px] truncate flex items-center justify-between">
                                                    <span class="truncate"><i class="${icon} text-[9px] mr-1 opacity-80"></i>${escapeHtml(b.title)}</span>
                                                    ${hasOverlap ? `<i class="fas fa-exclamation-triangle text-amber-500 text-[10px] ml-1" title="Sovrapposizione oraria rilevata"></i>` : ''}
                                                </div>
                                                <div class="text-[9px] font-black uppercase tracking-wider opacity-70 mt-0.5 truncate">${b.startTime} - ${b.endTime}</div>
                                            </div>
                                        </div>
                                        ${extraHtml}
                                    </div>
                                    ${b.isGcal ? '' : `
                                        <div class="absolute bottom-0 left-0 right-0 h-2.5 cursor-ns-resize hover:bg-black/20 dark:hover:bg-white/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition z-30"
                                             onmousedown="initBlockResize(event, '${b.id}')"
                                             onclick="event.stopPropagation()"
                                             title="Trascina per ridimensionare durata">
                                            <span class="w-5 h-1 bg-current rounded-full opacity-60"></span>
                                        </div>
                                    `}
                                </div>`;
                        });
                        blocksHtml += `</div>`;
                    } else {
                        // Modalità Normale
                        const normalBlocks = blocks.filter(b => !b.isAllDay && b.startTime !== "Tutto il giorno");
                        blocksHtml += `<div class="space-y-2">`;
                        normalBlocks.forEach(b => {
                            let isDone = b.isGcal ? (state.data.gcalCompleted && state.data.gcalCompleted.includes(b.id + '_' + dateStr)) : (b.completedDates && b.completedDates.includes(dateStr));
                            const catClass = b.isGcal ? '' : "block-" + (b.category || 'routine');
                            const gcalStyle = b.isGcal ? `border-left: 4px solid ${b.color}; background-color: ${b.color}15; color: ${b.color};` : '';
                            const hasLinks = !b.isGcal && ((b.taskIds && b.taskIds.length > 0) || !!b.taskId || (b.projectIds && b.projectIds.length > 0) || !!b.projectId);
                            let icon = b.isGcal ? 'fab fa-google' : (hasLinks ? 'fas fa-link' : (b.category === 'focus' ? 'fas fa-laptop-code' : (b.category === 'break' ? 'fas fa-mug-hot' : 'fas fa-list-ul')));
                            
                            const overlaps = getBlockOverlaps(b, blocks);
                            const hasOverlap = overlaps.length > 0;
                            const conflictGlow = hasOverlap ? 'calendar-conflict-glow ring-2 ring-amber-400 dark:ring-amber-500' : '';

                            const isBreak = !b.isGcal && b.category === 'break';
                            const pClass = isBreak ? 'p-2 py-1.5' : 'p-3';
                            const titleSize = isBreak ? 'text-xs' : 'text-sm';
                            const headSize = isBreak ? 'text-[9px]' : 'text-[10px]';

                            let extraHtml = '';
                            if(!isBreak && !b.isGcal) { 
                                extraHtml += renderBlockLinkedItemsHtml(b, false);
                                if(b.notes && b.notes.trim()) {
                                    extraHtml += `<div class="text-[10px] text-slate-600 dark:text-slate-400 opacity-90 mt-2 bg-slate-100/50 dark:bg-slate-800/30 p-1.5 rounded whitespace-pre-wrap leading-tight max-h-20 overflow-y-auto"><i class="fas fa-align-left mr-1.5 opacity-50"></i>${escapeHtml(b.notes)}</div>`;
                                }
                            }

                            const onClickAction = b.isGcal ? (b.link ? `window.open('${b.link}', '_blank')` : '') : `openBlockModal('${b.id}', '${dateStr}')`;
                            const cursorStyle = b.isGcal ? (b.link ? 'cursor:pointer' : 'cursor:default') : 'cursor:pointer';

                            blocksHtml += `
                                <div class="panel ${pClass} flex items-start transition-all relative group cursor-pointer ${catClass} ${conflictGlow} ${isDone ? 'opacity-50 grayscale' : ''}" 
                                     ${b.isGcal ? '' : `draggable="true" ondragstart="onCalBlockDragStart(event, '${b.id}', '${dateStr}')" ondragend="onCalBlockDragEnd(event)"`}
                                     style="${gcalStyle}"
                                     onclick="${onClickAction}">
                                    <div class="flex-1 min-w-0" style="${cursorStyle}">
                                        <div class="flex justify-between items-center mb-1">
                                            <span class="${headSize} font-black uppercase tracking-wider opacity-80">${b.startTime}${b.endTime ? ' - '+b.endTime : ''}</span>
                                            <div class="flex items-center gap-1.5">
                                                ${hasOverlap ? `<span class="text-[9px] bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 font-bold px-1.5 py-0.5 rounded flex items-center gap-1 border border-amber-200 dark:border-amber-800/60" title="Attenzione: sovrapposizione oraria rilevata"><i class="fas fa-exclamation-triangle"></i> Sovrapposto</span>` : ''}
                                                ${b.isRecurring ? `<i class="fas fa-sync-alt text-[9px] opacity-60"></i>` : ''}
                                            </div>
                                        </div>
                                        <p class="font-bold ${titleSize} leading-tight word-wrap ${isDone ? 'line-through opacity-70' : ''}"><i class="${icon} text-[10px] mr-1.5 opacity-80"></i>${escapeHtml(b.title)}</p>
                                        ${extraHtml}
                                    </div>
                                </div>`;
                        });
                        blocksHtml += `</div>`;
                    }
                }

                const mobileVisibility = isMobileTarget ? 'flex md:flex' : 'hidden md:flex';
                return `
                    <div class="${colContainerClass} ${mobileVisibility}"
                         data-date="${dateStr}"
                         ondragover="onCalDayDragOver(event)" 
                         ondragleave="onCalDayDragLeave(event)" 
                         ondrop="onCalDayDrop(event, '${dateStr}')">
                        <div class="flex justify-between items-center p-3 mb-4 rounded-xl border shadow-sm ${colHeaderBg}">
                            <h3 class="font-bold text-sm ${colHeaderColor}">${displayTitle}</h3>
                            <button onclick="openBlockModal(null, '${dateStr}')" class="text-xs px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs transition flex items-center gap-1 active:scale-95" title="Aggiungi Blocco a ${displayTitle}"><i class="fas fa-plus"></i> <span class="text-[11px] font-semibold">Blocco</span></button>
                        </div>
                        <div class="${innerContainerClass}"
                             data-date="${dateStr}"
                             ondragover="onCalDayDragOver(event)" 
                             ondragleave="onCalDayDragLeave(event)" 
                             ondrop="onCalDayDrop(event, '${dateStr}')">
                            ${allDayHtml}
                            ${blocksHtml}
                            ${blocks.length === 0 ? `
                                <button onclick="openBlockModal(null, '${dateStr}')" class="w-full mt-2 py-3 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-400 dark:text-slate-500 font-semibold text-xs hover:border-blue-500 hover:text-blue-500 transition flex items-center justify-center gap-1.5 active:scale-98">
                                    <i class="fas fa-plus text-[10px]"></i> Aggiungi primo blocco
                                </button>
                            ` : `
                                <button onclick="openBlockModal(null, '${dateStr}')" class="w-full mt-3 py-2.5 px-3 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-bold text-xs hover:border-blue-500 hover:text-blue-600 dark:hover:border-blue-400 dark:hover:text-blue-300 transition flex md:hidden items-center justify-center gap-2 active:scale-98">
                                    <i class="fas fa-plus-circle text-blue-500"></i> Aggiungi blocco
                                </button>
                            `}

                            ${(() => {
                                const dayRawNote = getDailyNote(dateStr);
                                const dayHasNote = !!dayRawNote.trim();
                                const noteSummary = dayHasNote ? (dayRawNote.split('\n')[0].substring(0, 24) || 'Vedi note') : '+ Scrivi';
                                return `
                                    <div class="mt-4 pt-3 border-t border-dashed border-slate-200 dark:border-slate-700/60 hidden md:block">
                                        <button onclick="openDailyNotesForDate('${dateStr}')" class="w-full p-2.5 rounded-xl border ${dayHasNote ? 'border-amber-300 dark:border-amber-800/80 bg-amber-50/40 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300' : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400'} hover:border-amber-400 transition flex items-center justify-between text-xs font-semibold group active:scale-98">
                                            <span class="flex items-center gap-2">
                                                <i class="fas fa-book-open ${dayHasNote ? 'text-amber-500' : 'text-slate-400 group-hover:text-amber-500'}"></i>
                                                <span>Note del Giorno</span>
                                            </span>
                                            <span class="text-[10px] ${dayHasNote ? 'bg-amber-200/70 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 font-bold px-1.5 py-0.2 rounded-full' : 'text-slate-400'}">${noteSummary}</span>
                                        </button>
                                    </div>
                                    <div class="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700/60 md:hidden">
                                        ${renderDailyNotePadComponent(dateStr)}
                                    </div>
                                `;
                            })()}
                        </div>
                    </div>`;
            };

            const activeCalDate = state.ui.calSelectedDate || daysArr[1] || realTodayStr;
            const dailyNotesSidebarHtml = (state.ui.showDailyNotes !== false) ? `
                <div id="dailyNotesPanel" class="hidden md:flex flex-col w-[360px] shrink-0 h-full bg-white dark:bg-darkpanel border border-slate-200 dark:border-darkborder rounded-2xl shadow-sm overflow-hidden p-4">
                    <div class="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-200 dark:border-darkborder">
                        <div class="flex items-center gap-2 min-w-0">
                            <div class="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0">
                                <i class="fas fa-book-open text-xs"></i>
                            </div>
                            <div class="truncate">
                                <h3 class="font-bold text-xs text-slate-800 dark:text-white truncate">Blocco Note del Giorno</h3>
                                <span class="text-[10px] text-slate-400 font-semibold truncate block">${formatDisplayDate(activeCalDate)}</span>
                            </div>
                        </div>
                        <button onclick="toggleDailyNotesPanel()" class="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition" title="Chiudi pannello note"><i class="fas fa-times text-xs"></i></button>
                    </div>
                    <div class="flex-1 overflow-y-auto no-scrollbar">
                        ${renderDailyNotePadComponent(activeCalDate)}
                    </div>
                </div>
            ` : '';

            let desktopColsHtml = `<div class="flex flex-row gap-5 md:gap-6 min-w-max h-full px-4 md:px-0">`;
            daysArr.forEach(d => {
                desktopColsHtml += renderDayColumn(d, d === state.ui.calSelectedDate);
            });
            desktopColsHtml += `</div>`;

            return `
                <div class="flex flex-col h-full">
                    <div class="flex flex-wrap justify-between items-center gap-3 mb-4 md:mb-6 hidden md:flex">
                        <div class="flex items-center gap-4">
                            <h2 class="text-2xl font-bold flex items-center text-slate-800 dark:text-white tracking-tight"><i class="fas fa-calendar-alt text-emerald-500 mr-3"></i> Time Management</h2>
                            <div class="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
                                <button onclick="changeCalWeek(-7)" class="p-1.5 px-2.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 transition active:scale-95" title="Settimana precedente"><i class="fas fa-chevron-left text-xs"></i></button>
                                <button onclick="resetCalWeek()" class="px-3 py-1 text-xs font-bold rounded-lg ${!state.ui.calAnchorDate ? 'bg-emerald-500 text-white shadow-2xs' : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'} transition active:scale-95" title="Torna alla data odierna">Oggi</button>
                                <button onclick="changeCalWeek(7)" class="p-1.5 px-2.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 transition active:scale-95" title="Settimana successiva"><i class="fas fa-chevron-right text-xs"></i></button>
                                <span class="text-xs font-bold text-slate-600 dark:text-slate-300 px-2.5 border-l border-slate-300 dark:border-slate-600">${weekRangeLabel}</span>
                            </div>
                        </div>
                        <div class="flex items-center gap-3 bg-slate-200 dark:bg-slate-800 rounded-lg p-1">
                            <div class="flex flex-wrap items-center gap-1.5 p-1 rounded-lg">
                                <button onclick="toggleCalFilter('task')" class="px-2 py-1 rounded text-[10px] font-bold transition ${state.ui.calFilters.task ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 shadow-sm' : 'text-slate-500 hover:bg-slate-300 dark:hover:bg-slate-700'}"><i class="fas fa-link"></i> Task</button>
                                <button onclick="toggleCalFilter('focus')" class="px-2 py-1 rounded text-[10px] font-bold transition ${state.ui.calFilters.focus ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 shadow-sm' : 'text-slate-500 hover:bg-slate-300 dark:hover:bg-slate-700'}"><i class="fas fa-laptop-code"></i> Focus</button>
                                <button onclick="toggleCalFilter('routine')" class="px-2 py-1 rounded text-[10px] font-bold transition ${state.ui.calFilters.routine ? 'bg-slate-50 text-slate-700 dark:bg-slate-700 dark:text-slate-200 shadow-sm' : 'text-slate-500 hover:bg-slate-300 dark:hover:bg-slate-700'}"><i class="fas fa-redo"></i> Routine</button>
                                <button onclick="toggleCalFilter('break')" class="px-2 py-1 rounded text-[10px] font-bold transition ${state.ui.calFilters.break ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300 shadow-sm' : 'text-slate-500 hover:bg-slate-300 dark:hover:bg-slate-700'}"><i class="fas fa-mug-hot"></i> Pausa</button>
                                <button onclick="toggleCalFilter('gcal')" class="px-2 py-1 rounded text-[10px] font-bold transition ${state.ui.calFilters.gcal ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 shadow-sm' : 'text-slate-500 hover:bg-slate-300 dark:hover:bg-slate-700'}"><i class="fab fa-google"></i> GCal</button>
                            </div>
                            <div class="w-px h-5 bg-slate-300 dark:bg-slate-600"></div>
                            <button onclick="toggleDailyNotesPanel()" class="px-2.5 py-1 rounded text-[10px] font-bold transition flex items-center gap-1.5 ${state.ui.showDailyNotes !== false ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 shadow-sm' : 'text-slate-500 hover:bg-slate-300 dark:hover:bg-slate-700'}" title="Mostra/Nascondi Note del Giorno">
                                <i class="fas fa-book-open text-amber-500"></i> Note del Giorno
                            </button>
                            <div class="w-px h-5 bg-slate-300 dark:bg-slate-600"></div>
                            <div class="flex">
                                <button onclick="state.ui.calViewMode='normal'; render();" class="px-3 py-1.5 text-xs font-bold rounded-md transition ${state.ui.calViewMode !== 'proportional' ? 'bg-white dark:bg-slate-700 shadow text-slate-800 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}"><i class="fas fa-list mr-1"></i> Lista</button>
                                <button onclick="state.ui.calViewMode='proportional'; render();" class="px-3 py-1.5 text-xs font-bold rounded-md transition ${state.ui.calViewMode === 'proportional' ? 'bg-white dark:bg-slate-700 shadow text-slate-800 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}"><i class="fas fa-ruler-vertical mr-1"></i> Proporzionale</button>
                            </div>
                        </div>
                    </div>
                    ${mobileTabsHtml}
                    <div class="mt-4 md:mt-0 flex-1 flex flex-row gap-4 overflow-hidden h-[calc(100vh-14.5rem-env(safe-area-inset-bottom))] md:h-[calc(100vh-160px)]">
                        <div class="flex-1 overflow-x-auto snap-x md:snap-none h-full">
                            ${desktopColsHtml}
                        </div>
                        ${dailyNotesSidebarHtml}
                    </div>
                </div>
            `;
        }
