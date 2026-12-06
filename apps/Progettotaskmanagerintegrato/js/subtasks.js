// --- GESTIONE SOTTOTASK (Drag & Drop, Toggle, Visibilità tendina & Progress) ---
let draggedSubtaskId = null; 
let draggedSubtaskParentId = null;

function onSubtaskDragStart(e, taskId, stId) { 
    draggedSubtaskId = stId; 
    draggedSubtaskParentId = taskId; 
    e.dataTransfer.effectAllowed = 'move'; 
    setTimeout(() => e.target.classList.add('opacity-40'), 0); 
}

function onSubtaskDragEnd(e) { 
    e.target.classList.remove('opacity-40'); 
    draggedSubtaskId = null; 
    draggedSubtaskParentId = null; 
}

function onSubtaskDragOver(e) { 
    e.preventDefault(); 
    e.currentTarget.classList.add('bg-slate-200', 'dark:bg-slate-700'); 
}

function onSubtaskDragLeave(e) { 
    e.currentTarget.classList.remove('bg-slate-200', 'dark:bg-slate-700'); 
}

function onSubtaskDrop(e, taskId, targetStId, fromModal = false) {
    e.preventDefault(); 
    e.stopPropagation();
    e.currentTarget.classList.remove('bg-slate-200', 'dark:bg-slate-700');
    if (draggedSubtaskId === targetStId || draggedSubtaskParentId !== taskId) return;
    const t = state.data.tasks.find(x => x.id === taskId);
    if (!t || !t.subtasks) return;
    const draggedIdx = t.subtasks.findIndex(x => x.id === draggedSubtaskId);
    const targetIdx = t.subtasks.findIndex(x => x.id === targetStId);
    if(draggedIdx > -1 && targetIdx > -1) {
        const [item] = t.subtasks.splice(draggedIdx, 1);
        t.subtasks.splice(targetIdx, 0, item);
        AppData.triggerSave(true); 
        if (fromModal && typeof renderModalSubtasks === 'function') renderModalSubtasks(t);
        render();
    }
}

function moveSubtask(taskId, stId, delta, fromModal = false) {
    const t = (state.data.tasks || []).find(x => x.id === taskId);
    if (!t || !Array.isArray(t.subtasks)) return;
    const idx = t.subtasks.findIndex(x => x.id === stId);
    const newIdx = idx + delta;
    if (idx === -1 || newIdx < 0 || newIdx >= t.subtasks.length) return;
    const [item] = t.subtasks.splice(idx, 1);
    t.subtasks.splice(newIdx, 0, item);
    AppData.triggerSave(true);
    if (fromModal && typeof renderModalSubtasks === 'function') renderModalSubtasks(t);
    render();
}

function renderExpandedSubtasksHtml(t) {
    if (!t || !Array.isArray(t.subtasks) || t.subtasks.length === 0) return '';
    return `
        <div class="mt-2.5 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 pl-6 sm:pl-8 space-y-1 w-full" onclick="event.stopPropagation()">
            ${t.subtasks.map((st, idx) => `
                <div draggable="true"
                     ondragstart="onSubtaskDragStart(event, '${t.id}', '${st.id}')"
                     ondragend="onSubtaskDragEnd(event)"
                     ondragover="onSubtaskDragOver(event)"
                     ondragleave="onSubtaskDragLeave(event)"
                     ondrop="onSubtaskDrop(event, '${t.id}', '${st.id}')"
                     class="flex items-center gap-2 py-1 px-2 rounded-lg hover:bg-slate-100/70 dark:hover:bg-slate-800/70 transition-colors group/sub">
                    <i class="fas fa-grip-vertical subtask-drag-handle text-[10px] opacity-30 group-hover/sub:opacity-80 shrink-0" title="Trascina per riordinare"></i>
                    <input type="checkbox" ${st.completed ? 'checked' : ''} 
                           onclick="event.stopPropagation()" 
                           onchange="toggleSubtask('${t.id}', '${st.id}')" 
                           class="task-checkbox task-checkbox-sm task-checkbox-sub shrink-0 cursor-pointer">
                    <span class="text-xs ${st.completed ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-700 dark:text-slate-300'} break-words flex-1 min-w-0 select-none">
                        ${typeof escapeNoteHtml === 'function' ? escapeNoteHtml(st.title) : st.title}
                    </span>
                    ${(!st.completed && typeof renderWorkStatusBadge === 'function') ? renderWorkStatusBadge(st, t.id, st.id) : ''}
                    ${t.subtasks.length > 1 ? `
                        <div class="flex items-center gap-0.5 shrink-0 opacity-70 sm:opacity-0 sm:group-hover/sub:opacity-100 transition">
                            <button type="button" onclick="event.stopPropagation(); moveSubtask('${t.id}', '${st.id}', -1)" ${idx === 0 ? 'disabled' : ''} class="text-slate-400 hover:text-blue-500 disabled:opacity-20 p-1 rounded" title="Sposta su"><i class="fas fa-chevron-up text-[9px]"></i></button>
                            <button type="button" onclick="event.stopPropagation(); moveSubtask('${t.id}', '${st.id}', 1)" ${idx === t.subtasks.length - 1 ? 'disabled' : ''} class="text-slate-400 hover:text-blue-500 disabled:opacity-20 p-1 rounded" title="Sposta giù"><i class="fas fa-chevron-down text-[9px]"></i></button>
                        </div>
                    ` : ''}
                </div>
            `).join('')}
        </div>`;
}

window.moveSubtask = moveSubtask;
window.renderExpandedSubtasksHtml = renderExpandedSubtasksHtml;

function toggleSubtasksVisibility(taskId) {
    if (!state.ui.expandedTasks) state.ui.expandedTasks = {};
    state.ui.expandedTasks[taskId] = !state.ui.expandedTasks[taskId];
    render();
}

// Calcola e restituisce la progress bar grafica per le sottotask
function getSubtaskProgressHtml(task) {
    if (!task.subtasks || task.subtasks.length === 0) return '';
    const total = task.subtasks.length;
    const done = task.subtasks.filter(s => s.completed).length;
    const pct = Math.round((done / total) * 100);
    const colorClass = pct === 100 
        ? 'bg-emerald-500' 
        : pct >= 50 
            ? 'bg-blue-500' 
            : 'bg-amber-500';
    
    return `
        <div class="flex items-center gap-2 mt-0.5 w-full max-w-[220px]" title="${done}/${total} sottotask completate (${pct}%)">
            <div class="flex-1 h-1.5 bg-slate-200 dark:bg-slate-800 border border-slate-300/60 dark:border-slate-600/70 rounded-full overflow-hidden">
                <div class="${colorClass} h-full transition-all duration-300 rounded-full" style="width: ${pct}%;"></div>
            </div>
            <span class="text-[9px] font-bold text-slate-500 dark:text-slate-400 shrink-0">${done}/${total} (${pct}%)</span>
        </div>`;
}

// Subtask Togglers
function toggleSubtask(taskId, stId) { 
    const t = state.data.tasks.find(x => x.id === taskId); 
    if(!t || !t.subtasks) return;
    const st = t.subtasks.find(x => x.id === stId); 
    if(st) { 
        st.completed = !st.completed; 
        
        // Verifica se tutte le subtask sono completate e chiedi se completare anche la macro-task
        if (st.completed && t.subtasks.length > 0 && !t.completed) {
            const allDone = t.subtasks.every(s => s.completed);
            if (allDone) {
                if (confirm(`Tutte le ${t.subtasks.length} sottotask sono completate! Vuoi contrassegnare completata anche la macro-task "${t.title}"?`)) {
                    t.completed = true;
                    showToast("Macro-task completata!", "success");
                }
            }
        }
        
        AppData.triggerSave(); 
        render(); 
    } 
}

function updateSubtask(taskId, stId, val) { 
    const t = state.data.tasks.find(x => x.id === taskId); 
    const st = (t.subtasks||[]).find(x => x.id === stId); 
    if(st) { 
        st.title = val; 
        AppData.triggerSave(); 
        render(); 
    } 
}

function deleteSubtask(taskId, stId) { 
    const t = state.data.tasks.find(x => x.id === taskId); 
    if(t) { 
        t.subtasks = t.subtasks.filter(x => x.id !== stId); 
        AppData.triggerSave(); 
        render(); 
    } 
}

function addSubtask(taskId) { 
    const input = document.getElementById('newSt_' + taskId); 
    if(!input || !input.value.trim()) return; 
    const t = state.data.tasks.find(x => x.id === taskId); 
    if(t) { 
        if(!t.subtasks) t.subtasks = []; 
        t.subtasks.push({ id: 'st_'+Date.now(), title: input.value.trim(), completed: false, workStatus: 'ready' }); 
        AppData.triggerSave(); 
        render(); 
    } 
}
