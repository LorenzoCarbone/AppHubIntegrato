// --- TOUCH & DRAG MANAGER (Mobile-First Long Press & Gestures) ---
// Polyfill leggero e robusto per Drag & Drop HTML5 su dispositivi touch
// Risolve:
// 1. Spostamento accidentale delle card durante lo scrolling (richiede pressione di 500ms)
// 2. Click e modifica dei blocchi calendario su mobile
// 3. Swipe orizzontale tra i giorni nel calendario
(function() {
    'use strict';

    class MockDataTransfer {
        constructor() {
            this.data = {};
            this.effectAllowed = 'all';
            this.dropEffect = 'none';
            this.types = [];
        }
        setData(type, val) {
            this.data[type] = String(val);
            if (!this.types.includes(type)) this.types.push(type);
        }
        getData(type) {
            return this.data[type] || '';
        }
        clearData(type) {
            if (type) delete this.data[type];
            else { this.data = {}; this.types = []; }
        }
    }

    let holdTimer = null;
    let touchStartX = 0;
    let touchStartY = 0;
    let activeDraggable = null;
    let isDragging = false;
    let currentDataTransfer = null;
    let currentDropTarget = null;
    const HOLD_DELAY_MS = 550; // 550ms di pressione continua prima di attivare il drag
    const MOVE_THRESHOLD_PX = 7; // Più di 7px prima dei 550ms = normale scroll touch!

    // Swipe calendario
    let calSwipeStartX = 0;
    let calSwipeStartY = 0;

    // Swipe Task Manager da spazio vuoto per aprire sidebar
    let tmSwipeStartX = 0;
    let tmSwipeStartY = 0;
    let tmSwipeStartOnEmpty = false;

    function hasScrolledAncestor(el) {
        let cur = el && el.nodeType === 1 ? el : (el ? el.parentElement : null);
        while (cur && cur !== document.body && cur !== document.documentElement) {
            if (cur.scrollTop > 2) return true;
            cur = cur.parentElement;
        }
        return window.scrollY > 2;
    }

    function getClosestDraggable(el) {
        if (!el || !(el instanceof Element)) return null;
        return el.closest('[draggable="true"], .draggable, [data-drag-card]');
    }

    function dispatchDragEvt(target, eventType, clientX, clientY, dataTransfer) {
        if (!target) return false;
        const evt = new CustomEvent(eventType, { bubbles: true, cancelable: true });
        evt.clientX = clientX;
        evt.clientY = clientY;
        evt.pageX = clientX;
        evt.pageY = clientY;
        evt.dataTransfer = dataTransfer;
        return target.dispatchEvent(evt);
    }

    function onTouchStart(e) {
        if (e.touches.length !== 1) return;
        const touch = e.touches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;

        // Swipe calendario
        const calContainer = e.target.closest('#calDaysContainer, .calendar-col, .calendar-day-box');
        if (calContainer) {
            calSwipeStartX = touch.clientX;
            calSwipeStartY = touch.clientY;
        }

        // Swipe Task Manager da spazio vuoto per aprire filtri/liste
        const tmContainer = e.target.closest('#tmTasksListContainer');
        if (tmContainer && window.innerWidth < 768 && typeof state !== 'undefined' && state && state.view === 'global_tasks') {
            const isInteractive = e.target.closest('[id^="taskRow_"], [id^="taskCard_"], button, input, textarea, select, a, .task-checkbox, .draggable');
            if (!isInteractive) {
                tmSwipeStartX = touch.clientX;
                tmSwipeStartY = touch.clientY;
                tmSwipeStartOnEmpty = true;
            }
        }

        const draggableEl = getClosestDraggable(e.target);
        if (!draggableEl) return;

        // Se il tap è su un bottone, input, checkbox, link o label, escludiamo il drag
        if (e.target.closest('button, input, textarea, select, a, label, .task-checkbox')) {
            return;
        }

        // Su una riga task (#taskRow_), su touch attiviamo il drag SOLO dalla maniglia dedicata (.task-drag-handle)
        if (draggableEl.id && draggableEl.id.startsWith('taskRow_') && !e.target.closest('.task-drag-handle')) {
            return;
        }

        activeDraggable = draggableEl;
        isDragging = false;

        // Avvia il timer di 550ms
        holdTimer = setTimeout(() => {
            if (!activeDraggable) return;
            isDragging = true;
            currentDataTransfer = new MockDataTransfer();

            // Feedback aptico (vibrazione)
            if (navigator.vibrate) {
                try { navigator.vibrate(60); } catch(err) {}
            }

            // Feedback visivo immediato
            activeDraggable.classList.add('touch-drag-active');
            document.body.classList.add('is-dragging');

            dispatchDragEvt(activeDraggable, 'dragstart', touchStartX, touchStartY, currentDataTransfer);
        }, HOLD_DELAY_MS);
    }

    function onTouchMove(e) {
        if (e.touches.length !== 1) return;
        const touch = e.touches[0];
        const dx = Math.abs(touch.clientX - touchStartX);
        const dy = Math.abs(touch.clientY - touchStartY);

        // Se non abbiamo ancora raggiunto i 500ms:
        if (!isDragging) {
            // Se l'utente muove il dito, è uno SCROLL: annulla il timer
            if (dx > MOVE_THRESHOLD_PX || dy > MOVE_THRESHOLD_PX) {
                if (holdTimer) {
                    clearTimeout(holdTimer);
                    holdTimer = null;
                }
                activeDraggable = null;
            }
            return;
        }

        // Se il drag è attivo (dopo i 500ms):
        if (e.cancelable) e.preventDefault();

        const elUnderFinger = document.elementFromPoint(touch.clientX, touch.clientY);
        if (!elUnderFinger) return;

        if (elUnderFinger !== currentDropTarget) {
            if (currentDropTarget) {
                dispatchDragEvt(currentDropTarget, 'dragleave', touch.clientX, touch.clientY, currentDataTransfer);
            }
            currentDropTarget = elUnderFinger;
            dispatchDragEvt(currentDropTarget, 'dragenter', touch.clientX, touch.clientY, currentDataTransfer);
        }

        dispatchDragEvt(currentDropTarget, 'dragover', touch.clientX, touch.clientY, currentDataTransfer);
    }

    function onTouchEnd(e) {
        if (holdTimer) {
            clearTimeout(holdTimer);
            holdTimer = null;
        }

        if (isDragging) {
            isDragging = false;
            document.body.classList.remove('is-dragging');

            if (activeDraggable) {
                activeDraggable.classList.remove('touch-drag-active');
            }

            const touch = e.changedTouches ? e.changedTouches[0] : null;
            const clientX = touch ? touch.clientX : touchStartX;
            const clientY = touch ? touch.clientY : touchStartY;

            const dropTarget = document.elementFromPoint(clientX, clientY);
            if (dropTarget) {
                dispatchDragEvt(dropTarget, 'drop', clientX, clientY, currentDataTransfer);
            }

            if (activeDraggable) {
                dispatchDragEvt(activeDraggable, 'dragend', clientX, clientY, currentDataTransfer);
            }

            if (currentDropTarget) {
                dispatchDragEvt(currentDropTarget, 'dragleave', clientX, clientY, currentDataTransfer);
            }

            currentDropTarget = null;
            activeDraggable = null;
            currentDataTransfer = null;
            tmSwipeStartOnEmpty = false;
            return;
        }

        // Gestione Swipe Task Manager verso destra per aprire il drawer liste/filtri
        if (tmSwipeStartOnEmpty && e.changedTouches && e.changedTouches.length > 0) {
            const touch = e.changedTouches[0];
            const diffX = touch.clientX - tmSwipeStartX;
            const diffY = touch.clientY - tmSwipeStartY;
            if (diffX > 60 && diffX > Math.abs(diffY) * 1.3) {
                const sidebar = document.getElementById('tmSidebar');
                if (sidebar && !sidebar.classList.contains('open')) {
                    if (typeof toggleTmSidebar === 'function') {
                        toggleTmSidebar();
                    }
                }
            }
            tmSwipeStartOnEmpty = false;
            tmSwipeStartX = 0;
            tmSwipeStartY = 0;
        }

        // Gestione Swipe Calendario
        if (calSwipeStartX && e.changedTouches && e.changedTouches.length > 0) {
            const touch = e.changedTouches[0];
            const diffX = touch.clientX - calSwipeStartX;
            const diffY = touch.clientY - calSwipeStartY;
            if (Math.abs(diffX) > 60 && Math.abs(diffX) > Math.abs(diffY) * 1.4) {
                if (typeof stepCalDay === 'function' && window.innerWidth < 768 && state && state.view === 'global_calendar') {
                    if (diffX < 0) {
                        stepCalDay(1); // Swipe sinistra -> giorno successivo
                    } else {
                        stepCalDay(-1); // Swipe destra -> giorno precedente
                    }
                }
            }
            calSwipeStartX = 0;
            calSwipeStartY = 0;
        }

        activeDraggable = null;
    }

    function resetPtrIndicator() {
        const indicator = document.getElementById('pullToRefreshIndicator');
        if (indicator) {
            indicator.style.transform = 'translate(-50%, -64px)';
            indicator.style.opacity = '0';
        }
        ptrPulling = false;
    }

    function onTouchCancel(e) {
        tmSwipeStartOnEmpty = false;
        tmSwipeStartX = 0;
        tmSwipeStartY = 0;
        calSwipeStartX = 0;
        calSwipeStartY = 0;
        resetPtrIndicator();
        if (activeSwipeTaskEl) {
            activeSwipeTaskEl.style.transform = '';
            activeSwipeTaskEl.style.backgroundColor = '';
            activeSwipeTaskEl = null;
        }
        taskSwipeLockedOut = false;
        if (holdTimer) {
            clearTimeout(holdTimer);
            holdTimer = null;
        }
        if (isDragging) {
            isDragging = false;
            document.body.classList.remove('is-dragging');
            if (activeDraggable) activeDraggable.classList.remove('touch-drag-active');
            if (currentDropTarget) {
                dispatchDragEvt(currentDropTarget, 'dragleave', 0, 0, currentDataTransfer);
            }
            if (activeDraggable) {
                dispatchDragEvt(activeDraggable, 'dragend', 0, 0, currentDataTransfer);
            }
        }
        activeDraggable = null;
        currentDropTarget = null;
        currentDataTransfer = null;
    }

    // Pull-to-refresh
    let ptrStartX = 0;
    let ptrStartY = 0;
    let ptrPulling = false;

    // Swipe Task
    let taskSwipeStartX = 0;
    let taskSwipeStartY = 0;
    let activeSwipeTaskEl = null;
    let taskSwipeLockedOut = false;

    function handlePtrStart(e) {
        if (e.touches.length !== 1) {
            ptrPulling = false;
            activeSwipeTaskEl = null;
            return;
        }

        const touch = e.touches[0];
        const targetEl = e.target && e.target.nodeType === 1 ? e.target : null;

        // Disabilita Pull-to-Refresh su task manager, calendario, modali, sidebar, elementi interattivi o container già scrollati
        const inModalOrFixedApp = targetEl && targetEl.closest('.modal-overlay:not(.hidden), #blockModal:not(.hidden), #taskEditModal:not(.hidden), #mobileQuickAddModal:not(.hidden), #tmSidebar, #tmTasksListContainer, #calDaysContainer, [id^="taskRow_"], button, input, textarea, select, a, label, .task-checkbox, .task-drag-handle');
        const inGlobalFixedView = typeof state !== 'undefined' && state && ['global_tasks', 'global_calendar'].includes(state.view);

        if (!inModalOrFixedApp && !inGlobalFixedView && window.scrollY === 0 && !hasScrolledAncestor(targetEl)) {
            ptrStartX = touch.clientX;
            ptrStartY = touch.clientY;
            ptrPulling = true;
        } else {
            ptrPulling = false;
        }

        // Check task swipe (solo se non tocca controlli, handle, bottoni, checkbox o modali)
        taskSwipeLockedOut = false;
        const taskRow = targetEl ? targetEl.closest('[id^="taskRow_"]') : null;
        if (taskRow && !targetEl.closest('button, input, textarea, select, a, label, .task-checkbox, .task-drag-handle, .modal-overlay')) {
            activeSwipeTaskEl = taskRow;
            taskSwipeStartX = touch.clientX;
            taskSwipeStartY = touch.clientY;
        } else {
            activeSwipeTaskEl = null;
        }
    }

    function handlePtrMove(e) {
        if (e.touches.length !== 1) return;
        const touch = e.touches[0];

        if (ptrPulling) {
            const diffY = touch.clientY - ptrStartY;
            const diffX = Math.abs(touch.clientX - ptrStartX);
            if (diffY < 0 || diffX > 25 || window.scrollY > 0 || hasScrolledAncestor(e.target)) {
                resetPtrIndicator();
            } else if (diffY > 36 && diffY > diffX * 2.5) {
                const indicator = document.getElementById('pullToRefreshIndicator');
                const text = document.getElementById('pullToRefreshText');
                if (indicator) {
                    const translateY = Math.min((diffY - 20) * 0.45, 60);
                    indicator.style.transform = `translate(-50%, ${translateY}px)`;
                    indicator.style.opacity = '1';
                    if (diffY > 135 && text) {
                        text.textContent = 'Rilascia per sincronizzare';
                    } else if (text) {
                        text.textContent = 'Trascina per sincronizzare';
                    }
                }
            }
        }

        // Task swipe visual feedback (con blocco immediato se l'utente sta scrollando in verticale)
        if (activeSwipeTaskEl && !isDragging && !taskSwipeLockedOut) {
            const diffX = touch.clientX - taskSwipeStartX;
            const diffY = Math.abs(touch.clientY - taskSwipeStartY);
            if (diffY > 10 && Math.abs(diffX) < 40) {
                taskSwipeLockedOut = true;
                activeSwipeTaskEl.style.transform = '';
                activeSwipeTaskEl.style.backgroundColor = '';
                activeSwipeTaskEl = null;
                return;
            }
            if (Math.abs(diffX) > 40 && Math.abs(diffX) > diffY * 2.2) {
                if (diffX > 0) {
                    activeSwipeTaskEl.style.transform = `translateX(${Math.min((diffX - 40) * 0.55, 70)}px)`;
                    activeSwipeTaskEl.style.backgroundColor = 'rgba(16, 185, 129, 0.12)';
                } else {
                    activeSwipeTaskEl.style.transform = `translateX(${Math.max((diffX + 40) * 0.55, -70)}px)`;
                    activeSwipeTaskEl.style.backgroundColor = 'rgba(59, 130, 246, 0.12)';
                }
            }
        }
    }

    function handlePtrEnd(e) {
        if (ptrPulling) {
            const touch = e.changedTouches ? e.changedTouches[0] : null;
            if (touch) {
                const diffY = touch.clientY - ptrStartY;
                const diffX = Math.abs(touch.clientX - ptrStartX);
                if (diffY > 135 && diffY > diffX * 2.5 && window.scrollY === 0) {
                    const text = document.getElementById('pullToRefreshText');
                    if (text) text.textContent = 'Sincronizzazione in corso...';
                    if (typeof triggerHaptic === 'function') triggerHaptic('medium');
                    if (typeof AppData !== 'undefined' && AppData.initialize) {
                        AppData.initialize().then(() => {
                            if (typeof AppData.fetchGCalEvents === 'function' && AppData.gcalApiKey) {
                                AppData.fetchGCalEvents().then(() => {
                                    if (typeof render === 'function') render();
                                });
                            }
                        });
                    }
                }
            }
            resetPtrIndicator();
        }

        // Complete task swipe (richiede swipe intenzionale netto > 110px)
        if (activeSwipeTaskEl && !isDragging && !taskSwipeLockedOut && e.changedTouches && e.changedTouches.length > 0) {
            const diffX = e.changedTouches[0].clientX - taskSwipeStartX;
            const diffY = Math.abs(e.changedTouches[0].clientY - taskSwipeStartY);
            const taskId = activeSwipeTaskEl.id.replace('taskRow_', '');
            
            if (Math.abs(diffX) > 110 && Math.abs(diffX) > diffY * 2.2) {
                if (diffX > 0) {
                    if (typeof toggleTask === 'function') toggleTask(taskId);
                } else {
                    if (typeof editTask === 'function') editTask(taskId);
                }
            }
        }
        if (activeSwipeTaskEl) {
            activeSwipeTaskEl.style.transform = '';
            activeSwipeTaskEl.style.backgroundColor = '';
            activeSwipeTaskEl = null;
        }
        taskSwipeLockedOut = false;
    }

    document.addEventListener('touchstart', handlePtrStart, { passive: true });
    document.addEventListener('touchmove', handlePtrMove, { passive: true });
    document.addEventListener('touchend', handlePtrEnd, { passive: true });
    document.addEventListener('touchcancel', resetPtrIndicator, { passive: true });

    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('touchend', onTouchEnd, { passive: true });
    document.addEventListener('touchcancel', onTouchCancel, { passive: true });

    window.TouchDragManager = {
        isHolding: () => isDragging
    };
})();
