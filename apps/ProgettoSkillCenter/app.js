(() => {
    'use strict';

    // --- SUPABASE & STORAGE CONFIG ---
    const DEFAULT_SUPABASE_URL = 'https://bbskvjxrutsrznwcrlmi.supabase.co';
    const DEFAULT_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJic2t2anhydXRzcnpud2NybG1pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMwMzIwMDIsImV4cCI6MjEwODYwODAwMn0.l_nFrRcMWn6LDzyI8AJEoc1_J33hAePmNbXTDolVvxU';
    const SB_APP_NAME = 'skill_center_data';
    const LOCAL_STORAGE_KEY = 'skill_center_data';
    const THEME_STORAGE_KEY = 'skill_center_theme';
    const IDB_NAME = 'SkillCenterFilesDB';
    const IDB_STORE = 'files';

    const supabaseUrl = localStorage.getItem('hub_supabase_url') || DEFAULT_SUPABASE_URL;
    const anonKey = localStorage.getItem('hub_anon_key') || DEFAULT_ANON_KEY;

    const DEFAULT_CATEGORIES = ['Musica', 'Scrittura & Progetti', 'Tech & Coding', 'Lingue', 'Design & Creatività', 'Sport & Benessere', 'Altro'];
    const DEFAULT_LEVELS = ['Principiante', 'Base', 'Intermedio', 'Avanzato', 'Mastery'];

    // --- VISUAL METADATA ---
    const COLOR_MAP = {
        indigo:  { grad: 'linear-gradient(135deg, #4f46e5 0%, #312e81 100%)', bg: 'bg-indigo-500/15',  border: 'border-indigo-400/30',  text: 'text-indigo-300',  bar: 'bg-indigo-500',  ring: 'ring-indigo-500/40' },
        amber:   { grad: 'linear-gradient(135deg, #d97706 0%, #78350f 100%)', bg: 'bg-amber-500/15',   border: 'border-amber-400/30',   text: 'text-amber-300',   bar: 'bg-amber-500',   ring: 'ring-amber-500/40' },
        emerald: { grad: 'linear-gradient(135deg, #15803d 0%, #064e3b 100%)', bg: 'bg-emerald-500/15', border: 'border-emerald-400/30', text: 'text-emerald-300', bar: 'bg-emerald-500', ring: 'ring-emerald-500/40' },
        rose:    { grad: 'linear-gradient(135deg, #e11d48 0%, #881337 100%)', bg: 'bg-rose-500/15',    border: 'border-rose-400/30',    text: 'text-rose-300',    bar: 'bg-rose-500',    ring: 'ring-rose-500/40' },
        sky:     { grad: 'linear-gradient(135deg, #0891b2 0%, #155e75 100%)', bg: 'bg-sky-500/15',     border: 'border-sky-400/30',     text: 'text-sky-300',     bar: 'bg-sky-500',     ring: 'ring-sky-500/40' },
        violet:  { grad: 'linear-gradient(135deg, #7c3aed 0%, #3b0764 100%)', bg: 'bg-violet-500/15',  border: 'border-violet-400/30',  text: 'text-violet-300',  bar: 'bg-violet-500',  ring: 'ring-violet-500/40' }
    };

    const RESOURCE_FORMATS = {
        link:    { label: 'Link / Web',   icon: 'ph-link',         emoji: '🔗', badge: 'bg-sky-500/15 text-sky-300 border-sky-400/25' },
        video:   { label: 'Video',        icon: 'ph-video-camera', emoji: '🎬', badge: 'bg-rose-500/15 text-rose-300 border-rose-400/25' },
        pdf:     { label: 'PDF / Doc',    icon: 'ph-file-pdf',     emoji: '📄', badge: 'bg-amber-500/15 text-amber-300 border-amber-400/25' },
        audio:   { label: 'Audio',        icon: 'ph-music-notes',  emoji: '🎵', badge: 'bg-purple-500/15 text-purple-300 border-purple-400/25' },
        image:   { label: 'Immagine',     icon: 'ph-image',        emoji: '🖼️', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25' },
        book:    { label: 'Libro',        icon: 'ph-book-open',    emoji: '📚', badge: 'bg-orange-500/15 text-orange-300 border-orange-400/25' },
        snippet: { label: 'Snippet',      icon: 'ph-code',         emoji: '💻', badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/25' },
        other:   { label: 'Altro File',   icon: 'ph-file',         emoji: '📦', badge: 'bg-slate-500/20 text-slate-300 border-slate-400/25' }
    };

    const RESOURCE_STATUSES = {
        todo:        { label: 'Da iniziare',        emoji: '📌', cls: 'bg-slate-500/15 text-slate-300 border-slate-400/25' },
        in_progress: { label: 'In corso',           emoji: '⏳', cls: 'bg-amber-500/15 text-amber-300 border-amber-400/25' },
        paused:      { label: 'In pausa',           emoji: '⏸️', cls: 'bg-orange-500/15 text-orange-300 border-orange-400/30' },
        done:        { label: 'Letta / Completata', emoji: '✅', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25' },
        reference:   { label: 'Riferimento',        emoji: '⭐', cls: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/25' }
    };

    function renderStatusSelectHtml(kind, skillId, itemId, currentStatus) {
        const st = RESOURCE_STATUSES[currentStatus] || RESOURCE_STATUSES.todo;
        const fn = kind === 'collection' ? 'setCollectionStatus' : 'setResourceStatus';
        return `
            <select onclick="event.stopPropagation()"
                    onchange="event.stopPropagation(); ${fn}('${skillId}', '${itemId}', this.value)"
                    class="px-2 py-0.5 rounded-full text-[10px] font-semibold border ${st.cls} bg-transparent cursor-pointer focus:outline-none">
                ${Object.entries(RESOURCE_STATUSES).map(([k, v]) => `<option value="${k}" class="bg-slate-900 text-white" ${currentStatus === k ? 'selected' : ''}>${v.emoji} ${v.label}</option>`).join('')}
            </select>
        `;
    }

    const TOOLKIT_STATUSES = {
        ready:  { label: 'Pronto',       cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25' },
        needed: { label: 'Da procurare', cls: 'bg-amber-500/15 text-amber-300 border-amber-400/25' },
        setup:  { label: 'Da settare',   cls: 'bg-sky-500/15 text-sky-300 border-sky-400/25' }
    };

    // --- STARTER SKILLS ---
    function createStarterData() {
        const now = new Date().toISOString();
        const today = now.slice(0, 10);
        return {
            version: 2,
            categories: [...DEFAULT_CATEGORIES],
            levels: [...DEFAULT_LEVELS],
            skills: [
                {
                    id: 'skill_sax_starter',
                    emoji: '🎷',
                    title: 'Suonare il Sax',
                    category: 'Musica',
                    level: 'Base',
                    color: 'amber',
                    progress: 25,
                    autoProgress: true,
                    goal: 'Padroneggiare suono pulito, respirazione diaframmatica, scale principali e suonare i primi brani a memoria.',
                    focus: 'Note lunghe a 60 BPM + controllo imboccatura',
                    updatedAt: now,
                    milestones: [
                        { id: 'ms_sax_1', title: 'Postura, respirazione diaframmatica e note lunghe', phase: 'Fondamenta', done: true },
                        { id: 'ms_sax_2', title: 'Diteggiatura completa registro medio e basso', phase: 'Fondamenta', done: false },
                        { id: 'ms_sax_3', title: 'Scale maggiori: Do, Sol, Re, Fa, Sib', phase: 'Tecnica', done: false },
                        { id: 'ms_sax_4', title: 'Primo brano completo con backing track', phase: 'Repertorio', done: false }
                    ],
                    notes: [
                        {
                            id: 'note_sax_1',
                            title: 'Imboccatura, Respirazione & Ance',
                            pinned: true,
                            tags: ['tecnica', 'suono'],
                            updatedAt: now,
                            content: '## Routine Riscaldamento (10 min)\n- **Respirazione**: 4 tempi inspiro pancia, 8 tempi espiro costante.\n- **Solo bocchino**: mantenere nota stabile senza mordere.\n- **Note lunghe**: da Sol a Do medio con crescendo e diminuendo.\n\n> Ricorda: labbro inferiore rilassato a cuscinetto, niente tensione sulle spalle.\n\n### Gestione Ance\n- [ ] Inumidire l\'ancia 2 minuti prima di montarla\n- [ ] Ruotare 3-4 ance numerate nella custodia'
                        }
                    ],
                    resources: [
                        {
                            id: 'res_sax_1',
                            title: 'Routine Esercizio Giornaliero (25 min)',
                            format: 'snippet',
                            status: 'reference',
                            pinned: true,
                            tags: ['routine'],
                            url: '',
                            content: '00-05 min: Respirazione + Note lunghe (60 BPM)\n05-12 min: Scale maggiori + arpeggi\n12-20 min: Studio brano lento\n20-25 min: Improvvisazione su 2-3 note',
                            notes: 'Schema rapido quando ho poco tempo.',
                            createdAt: now
                        },
                        {
                            id: 'res_sax_2',
                            title: 'Metronomo Online Interattivo',
                            format: 'link',
                            status: 'reference',
                            pinned: false,
                            tags: ['strumento'],
                            url: 'https://www.imusic-school.com/en/tools/online-metronome/',
                            notes: 'Utile per studiare quando non ho il metronomo fisico.',
                            createdAt: now
                        }
                    ],
                    collections: [
                        {
                            id: 'col_sax_1',
                            title: 'Percorso Quotidiano Base',
                            description: 'Sequenza strutturata per il riscaldamento e lo studio giornaliero.',
                            sections: [
                                { id: 'sec_sax_1', title: 'Riscaldamento & Timing', resourceIds: ['res_sax_1', 'res_sax_2'] }
                            ]
                        }
                    ],
                    sessions: [
                        {
                            id: 'sess_sax_1',
                            date: today,
                            minutes: 25,
                            topic: 'Note lunghe e scala di Do maggiore',
                            rating: 4,
                            notes: 'Suono più stabile sulle note basse.'
                        }
                    ],
                    toolkit: [
                        { id: 'tk_sax_1', name: 'Sax Contralto + Bocchino & Legatura', status: 'ready', note: 'Pulire con panno interno dopo ogni sessione' },
                        { id: 'tk_sax_2', name: 'Ance Vandoren 2.5', status: 'ready', note: 'Tenere almeno 3 ance attive' },
                        { id: 'tk_sax_3', name: 'Leggio pieghevole + Accordatore', status: 'needed', note: 'Comodo per spartiti PDF' }
                    ],
                    quickLinks: [],
                    questions: [
                        { id: 'q_sax_1', text: 'Come evitare il fischio dal Do medio al Re con portavoce?', answer: 'Controllare chiusura tampone portavoce e rilassare il labbro.', resolved: false }
                    ]
                },
                {
                    id: 'skill_proj_starter',
                    emoji: '📝',
                    title: 'Scrivere Progetti',
                    category: 'Scrittura & Progetti',
                    level: 'Intermedio',
                    color: 'violet',
                    progress: 50,
                    autoProgress: true,
                    goal: 'Progettare e redigere proposte progettuali chiare, persuasive e finanziabili (bandi, progetti europei o iniziative personali).',
                    focus: 'Matrice obiettivi-risultati-indicatori (LogFrame) e stima budget',
                    updatedAt: now,
                    milestones: [
                        { id: 'ms_pr_1', title: 'Definire problema, target e obiettivi SMART', phase: 'Ideazione', done: true },
                        { id: 'ms_pr_2', title: 'Strutturare Work Package, timeline e deliverable', phase: 'Pianificazione', done: true },
                        { id: 'ms_pr_3', title: 'Impostare piano rischi, KPI e sostenibilità', phase: 'Qualità', done: false },
                        { id: 'ms_pr_4', title: 'Creare libreria personale di template riutilizzabili', phase: 'Sistema', done: false }
                    ],
                    notes: [
                        {
                            id: 'note_pr_1',
                            title: 'Struttura Standard di un Progetto Solido',
                            pinned: true,
                            tags: ['template', 'metodologia'],
                            updatedAt: now,
                            content: '## Scheletro Universale\n- **Executive Summary**: problema, soluzione, impatto, budget (max 1 pagina)\n- **Analisi del Contesto & Bisogni**: dati concreti e urgenza\n- **Obiettivi Generali & Specifici (SMART)**\n- **Metodologia & Work Packages (WBS)**\n- **Cronoprogramma (Gantt), Budget & KPI**\n\n### Checklist Pre-Consegna\n- [ ] Verificare coerenza tra attività, output e voci di spesa\n- [ ] Far leggere la sintesi a qualcuno esterno per testare la chiarezza'
                        }
                    ],
                    resources: [
                        {
                            id: 'res_pr_1',
                            title: 'Checklist Revisione Finale Proposta',
                            format: 'snippet',
                            status: 'reference',
                            pinned: true,
                            tags: ['checklist'],
                            url: '',
                            content: '- Il bisogno iniziale è dimostrato con evidenze?\n- Ogni obiettivo ha almeno 1 KPI misurabile?\n- Le attività nel Gantt corrispondono ai Work Package?\n- Il budget è coerente con le risorse?',
                            notes: 'Da passare sempre prima di consegnare un progetto.',
                            createdAt: now
                        }
                    ],
                    collections: [],
                    sessions: [],
                    toolkit: [
                        { id: 'tk_pr_1', name: 'Template Documento Progetto (.docx / Notion)', status: 'ready', note: 'Aggiornare con sezione KPI' },
                        { id: 'tk_pr_2', name: 'Foglio Calcolo Budget & Gantt', status: 'setup', note: 'Preparare formule automatiche ore/costi' }
                    ],
                    quickLinks: [],
                    questions: [
                        { id: 'q_pr_1', text: 'Differenza pratica tra Output, Outcome e Impact?', answer: 'Output = prodotto immediato; Outcome = cambiamento nei partecipanti; Impact = effetto a lungo termine.', resolved: true }
                    ]
                }
            ]
        };
    }

    // --- APPLICATION STATE ---
    let appData = { version: 2, categories: [...DEFAULT_CATEGORIES], levels: [...DEFAULT_LEVELS], skills: [] };
    let selectedSkillId = null;
    let activeTab = 'notes'; // 'notes' | 'resources' | 'roadmap' | 'practice'
    let activeCategoryFilter = 'ALL';
    let globalSearchQuery = '';
    let selectedNoteId = null;
    let selectedCollectionId = null;
    let resourceFormatFilter = 'all';
    let resourceStatusFilter = 'all';

    let editingSkillId = null;
    let editingResourceId = null;
    let editingCollectionId = null;
    let targetCollectionSection = null; // { collectionId, sectionId } when creating a resource directly into a collection section
    let pendingFilePayload = null;
    let activeObjectUrl = null;
    let saveCloudTimer = null;
    let noteSaveTimer = null;
    let refTriggerState = null; // { type: '@' | '[[', range, query }

    // Practice Timer State
    let timerState = {
        running: false,
        seconds: 0,
        skillId: null,
        intervalId: null
    };

    // --- UTILITIES ---
    function uid(prefix = 'id') {
        return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function sanitizeUrl(url) {
        const raw = String(url || '').trim();
        if (!raw) return '';
        if (/^(https?:\/\/|mailto:|tel:)/i.test(raw)) return raw;
        if (/^[a-z0-9./_-]+$/i.test(raw)) return raw;
        return '';
    }

    function formatBytes(bytes) {
        if (!bytes || bytes <= 0) return '0 B';
        const units = ['B', 'KB', 'MB', 'GB'];
        const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
        return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
    }

    function formatDuration(totalMinutes) {
        const mins = Math.max(0, Math.round(totalMinutes || 0));
        if (mins < 60) return `${mins}m`;
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }

    function formatTimerClock(totalSeconds) {
        const hrs = Math.floor(totalSeconds / 3600);
        const mins = Math.floor((totalSeconds % 3600) / 60);
        const secs = totalSeconds % 60;
        const pad = n => String(n).padStart(2, '0');
        return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
    }

    function formatDateShort(iso) {
        if (!iso) return '';
        try {
            return new Date(iso).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' });
        } catch {
            return String(iso).slice(0, 10);
        }
    }

    function extractYoutubeId(url) {
        const match = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
        return match ? match[1] : null;
    }

    // --- UNIFIED OBSIDIAN-STYLE CONVERSION & SANITIZATION ---
    function formatInlineMarkdown(escapedLine) {
        return escapedLine
            .replace(/`([^`\n]+)`/g, '<code>$1</code>')
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/\*([^*]+)\*/g, '<em>$1</em>')
            .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
                const safe = sanitizeUrl(url);
                return safe ? `<a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${label}</a>` : label;
            });
    }

    function markdownToObsidianHtml(md) {
        if (!md || !String(md).trim()) return '';
        const lines = String(md).split(/\r?\n/);
        let html = '';
        let inUl = false;
        let inCode = false;
        let codeBuf = [];

        const closeUl = () => {
            if (inUl) {
                html += '</ul>';
                inUl = false;
            }
        };

        for (const line of lines) {
            if (line.trim().startsWith('```')) {
                closeUl();
                if (!inCode) { inCode = true; codeBuf = []; }
                else { html += `<pre><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`; inCode = false; }
                continue;
            }
            if (inCode) { codeBuf.push(line); continue; }

            const trimmed = line.trim();
            if (!trimmed) { closeUl(); continue; }
            if (trimmed === '---') { closeUl(); html += '<hr>'; continue; }

            const taskMatch = trimmed.match(/^- \[( |x|X)\] (.+)$/);
            if (taskMatch) {
                closeUl();
                const done = taskMatch[1].toLowerCase() === 'x';
                html += `<div class="obs-task${done ? ' is-done' : ''}" data-checked="${done}"><input type="checkbox"${done ? ' checked' : ''}><span class="obs-task-text">${formatInlineMarkdown(escapeHtml(taskMatch[2]))}</span></div>`;
                continue;
            }

            const ulMatch = trimmed.match(/^[-*] (.+)$/);
            if (ulMatch) {
                if (!inUl) { html += '<ul>'; inUl = true; }
                html += `<li>${formatInlineMarkdown(escapeHtml(ulMatch[1]))}</li>`;
                continue;
            }

            closeUl();
            if (trimmed.startsWith('### ')) html += `<h3>${formatInlineMarkdown(escapeHtml(trimmed.slice(4)))}</h3>`;
            else if (trimmed.startsWith('## ')) html += `<h2>${formatInlineMarkdown(escapeHtml(trimmed.slice(3)))}</h2>`;
            else if (trimmed.startsWith('# ')) html += `<h1>${formatInlineMarkdown(escapeHtml(trimmed.slice(2)))}</h1>`;
            else if (trimmed.startsWith('> ')) html += `<blockquote>${formatInlineMarkdown(escapeHtml(trimmed.slice(2)))}</blockquote>`;
            else html += `<p>${formatInlineMarkdown(escapeHtml(trimmed))}</p>`;
        }

        if (inCode && codeBuf.length) html += `<pre><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`;
        closeUl();
        return html;
    }

    function sanitizeObsidianHtml(rawHtml) {
        const template = document.createElement('template');
        template.innerHTML = rawHtml || '';
        const allowedTags = new Set(['P', 'DIV', 'BR', 'H1', 'H2', 'H3', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'CODE', 'A', 'HR', 'SPAN', 'INPUT']);

        const walk = (node) => {
            const children = Array.from(node.childNodes);
            for (const child of children) {
                if (child.nodeType === Node.ELEMENT_NODE) {
                    if (!allowedTags.has(child.tagName)) {
                        child.replaceWith(document.createTextNode(child.textContent || ''));
                        continue;
                    }
                    for (const attr of Array.from(child.attributes)) {
                        if (attr.name.toLowerCase().startsWith('on')) child.removeAttribute(attr.name);
                    }
                    if (child.tagName === 'A') {
                        const safe = sanitizeUrl(child.getAttribute('href'));
                        if (!safe) child.removeAttribute('href');
                        else {
                            child.setAttribute('href', safe);
                            child.setAttribute('target', '_blank');
                            child.setAttribute('rel', 'noopener noreferrer');
                        }
                    }
                    if (child.tagName === 'INPUT' && child.getAttribute('type') !== 'checkbox') {
                        child.remove();
                        continue;
                    }
                    walk(child);
                }
            }
        };
        walk(template.content);
        return template.innerHTML;
    }

    function extractPlainText(html) {
        const tmp = document.createElement('div');
        tmp.innerHTML = html || '';
        return (tmp.textContent || '').replace(/\s+/g, ' ').trim();
    }

    // --- DATA NORMALIZATION ---
    function normalizeSkill(raw) {
        const s = raw && typeof raw === 'object' ? raw : {};
        const milestones = Array.isArray(s.milestones) ? s.milestones.map(m => ({
            id: m.id || uid('ms'),
            title: String(m.title || ''),
            phase: String(m.phase || ''),
            done: Boolean(m.done)
        })) : [];

        const resources = Array.isArray(s.resources) ? s.resources.map(r => ({
            id: r.id || uid('res'),
            title: String(r.title || 'Risorsa'),
            format: RESOURCE_FORMATS[r.format] ? r.format : 'other',
            status: RESOURCE_STATUSES[r.status] ? r.status : 'todo',
            pinned: Boolean(r.pinned),
            tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
            url: String(r.url || ''),
            fileId: r.fileId ? String(r.fileId) : '',
            fileName: r.fileName ? String(r.fileName) : '',
            fileType: r.fileType ? String(r.fileType) : '',
            fileSize: Number(r.fileSize) || 0,
            author: String(r.author || ''),
            bookmark: String(r.bookmark || ''),
            content: String(r.content || ''),
            notes: String(r.notes || ''),
            createdAt: r.createdAt || new Date().toISOString()
        })) : [];

        const validResIds = new Set(resources.map(r => r.id));

        const collections = Array.isArray(s.collections) ? s.collections.map(c => ({
            id: c.id || uid('col'),
            title: String(c.title || 'Raccolta'),
            description: String(c.description || ''),
            status: RESOURCE_STATUSES[c.status] ? c.status : 'todo',
            sections: Array.isArray(c.sections) && c.sections.length > 0
                ? c.sections.map(sec => ({
                    id: sec.id || uid('sec'),
                    title: String(sec.title || 'Sezione'),
                    resourceIds: Array.isArray(sec.resourceIds) ? sec.resourceIds.filter(id => validResIds.has(id)) : []
                }))
                : [{ id: uid('sec'), title: 'Risorse', resourceIds: [] }]
        })) : [];

        const skill = {
            id: s.id || uid('skill'),
            emoji: String(s.emoji || '🎯'),
            title: String(s.title || 'Skill senza nome'),
            category: String(s.category || 'Altro').trim() || 'Altro',
            level: String(s.level || 'Principiante').trim() || 'Principiante',
            color: COLOR_MAP[s.color] ? s.color : 'indigo',
            progress: Math.max(0, Math.min(100, Number(s.progress) || 0)),
            autoProgress: s.autoProgress !== undefined ? Boolean(s.autoProgress) : true,
            goal: String(s.goal || ''),
            focus: String(s.focus || ''),
            updatedAt: s.updatedAt || new Date().toISOString(),
            milestones,
            notes: Array.isArray(s.notes) ? s.notes.map(n => {
                const rawContent = String(n.content || '');
                const html = n.contentHtml ? sanitizeObsidianHtml(String(n.contentHtml)) : markdownToObsidianHtml(rawContent);
                return {
                    id: n.id || uid('note'),
                    title: String(n.title || 'Appunto'),
                    content: rawContent || extractPlainText(html),
                    contentHtml: html,
                    tags: Array.isArray(n.tags) ? n.tags.map(String) : [],
                    pinned: Boolean(n.pinned),
                    updatedAt: n.updatedAt || new Date().toISOString()
                };
            }) : [],
            resources,
            collections,
            sessions: Array.isArray(s.sessions) ? s.sessions.map(sess => ({
                id: sess.id || uid('sess'),
                date: String(sess.date || new Date().toISOString().slice(0, 10)),
                minutes: Math.max(1, Number(sess.minutes) || 15),
                topic: String(sess.topic || ''),
                rating: Math.max(1, Math.min(5, Number(sess.rating) || 4)),
                notes: String(sess.notes || '')
            })) : [],
            toolkit: Array.isArray(s.toolkit) ? s.toolkit.map(t => ({
                id: t.id || uid('tk'),
                name: String(t.name || ''),
                status: TOOLKIT_STATUSES[t.status] ? t.status : 'needed',
                note: String(t.note || '')
            })) : [],
            quickLinks: Array.isArray(s.quickLinks) ? s.quickLinks.map(q => ({
                id: q.id || uid('ql'),
                label: String(q.label || ''),
                url: String(q.url || '')
            })) : [],
            questions: Array.isArray(s.questions) ? s.questions.map(q => ({
                id: q.id || uid('q'),
                text: String(q.text || ''),
                answer: String(q.answer || ''),
                resolved: Boolean(q.resolved)
            })) : []
        };

        if (skill.autoProgress && skill.milestones.length > 0) {
            const doneCount = skill.milestones.filter(m => m.done).length;
            skill.progress = Math.round((doneCount / skill.milestones.length) * 100);
        }
        return skill;
    }

    function normalizeData(data) {
        const raw = (data && typeof data === 'object' && Array.isArray(data.skills)) ? data : createStarterData();
        const skills = raw.skills.map(normalizeSkill);

        const cats = Array.isArray(raw.categories) && raw.categories.length > 0
            ? raw.categories.map(c => String(c).trim()).filter(Boolean)
            : [...DEFAULT_CATEGORIES];
        const lvls = Array.isArray(raw.levels) && raw.levels.length > 0
            ? raw.levels.map(l => String(l).trim()).filter(Boolean)
            : [...DEFAULT_LEVELS];

        // Ensure every skill's category/level exists in taxonomy lists
        skills.forEach(s => {
            if (s.category && !cats.includes(s.category)) cats.push(s.category);
            if (s.level && !lvls.includes(s.level)) lvls.push(s.level);
        });

        return {
            version: 2,
            categories: Array.from(new Set(cats)),
            levels: Array.from(new Set(lvls)),
            skills
        };
    }

    // --- INDEXEDDB FOR LOCAL BINARY FILES ---
    function openFilesDB() {
        return new Promise((resolve, reject) => {
            if (!window.indexedDB) { reject(new Error('IndexedDB non supportato')); return; }
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE, { keyPath: 'id' });
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }

    async function saveFileToIDB(fileId, file) {
        const db = await openFilesDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).put({ id: fileId, name: file.name, type: file.type, size: file.size, blob: file, savedAt: Date.now() });
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    }

    async function getFileFromIDB(fileId) {
        const db = await openFilesDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).get(fileId);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => reject(req.error);
        });
    }

    async function deleteFileFromIDB(fileId) {
        if (!fileId) return;
        try {
            const db = await openFilesDB();
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).delete(fileId);
        } catch (err) {
            console.warn('IDB delete warning:', err);
        }
    }

    // --- CLOUD SYNC & PERSISTENCE ---
    function setSyncStatus(state, text) {
        const dot = document.getElementById('syncDot');
        const label = document.getElementById('syncText');
        if (!dot || !label) return;
        label.textContent = text;
        dot.className = 'w-2 h-2 rounded-full ' + (
            state === 'syncing' ? 'bg-indigo-400 animate-pulse' :
            state === 'success' ? 'bg-emerald-400' :
            state === 'warning' ? 'bg-amber-400' : 'bg-rose-400'
        );
    }

    function saveData(immediateCloud = false) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(appData));
        clearTimeout(saveCloudTimer);
        if (immediateCloud) {
            pushToCloud();
        } else {
            setSyncStatus('syncing', 'Salvataggio...');
            saveCloudTimer = setTimeout(pushToCloud, 600);
        }
    }

    async function pushToCloud() {
        try {
            setSyncStatus('syncing', 'Sync Cloud...');
            const res = await fetch(`${supabaseUrl}/rest/v1/app_states`, {
                method: 'POST',
                headers: {
                    'apikey': anonKey,
                    'Authorization': `Bearer ${anonKey}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'resolution=merge-duplicates'
                },
                body: JSON.stringify({ app_name: SB_APP_NAME, data: appData })
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            setSyncStatus('success', 'Supabase Sync');
        } catch (err) {
            console.warn('Supabase push failed:', err);
            setSyncStatus('warning', 'Solo Locale');
        }
    }

    async function syncFromCloud(manual = false) {
        try {
            setSyncStatus('syncing', 'Sincronizzazione...');
            const res = await fetch(`${supabaseUrl}/rest/v1/app_states?app_name=eq.${SB_APP_NAME}&select=data`, {
                headers: { 'apikey': anonKey, 'Authorization': `Bearer ${anonKey}` },
                cache: 'no-store'
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const rows = await res.json();
            if (rows && rows.length > 0 && rows[0].data && Array.isArray(rows[0].data.skills)) {
                appData = normalizeData(rows[0].data);
                localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(appData));
                if (selectedSkillId && !appData.skills.some(s => s.id === selectedSkillId)) {
                    selectedSkillId = null;
                }
                renderAll();
                setSyncStatus('success', 'Supabase Sync');
                if (manual) showToast('Sincronizzato con Supabase!', 'success');
            } else {
                await pushToCloud();
                if (manual) showToast('Dati inizializzati su Supabase!', 'info');
            }
        } catch (err) {
            console.warn('Supabase load error:', err);
            setSyncStatus('warning', 'Modalità Locale');
            if (manual) showToast('Impossibile connettersi a Supabase. Uso dati locali.', 'warning');
        }
    }

    function loadInitialData() {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (raw) {
            try { appData = normalizeData(JSON.parse(raw)); }
            catch { appData = normalizeData(createStarterData()); }
        } else {
            appData = normalizeData(createStarterData());
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(appData));
        }
        renderAll();
        syncFromCloud(false);
    }

    // --- THEME ---
    function initTheme() {
        if (localStorage.getItem(THEME_STORAGE_KEY) === 'light') document.body.classList.add('light-theme');
        updateThemeIcon();
    }

    function updateThemeIcon() {
        const icon = document.getElementById('themeIcon');
        if (!icon) return;
        icon.className = document.body.classList.contains('light-theme') ? 'ph ph-moon text-lg' : 'ph ph-sun text-lg';
    }

    window.toggleTheme = function () {
        document.body.classList.toggle('light-theme');
        localStorage.setItem(THEME_STORAGE_KEY, document.body.classList.contains('light-theme') ? 'light' : 'dark');
        updateThemeIcon();
    };

    // --- TOAST & MODALS ---
    function showToast(msg, type = 'info') {
        const container = document.getElementById('toastContainer');
        const styles = {
            success: 'bg-emerald-950/90 border-emerald-500/40 text-emerald-100',
            error:   'bg-rose-950/90 border-rose-500/40 text-rose-100',
            warning: 'bg-amber-950/90 border-amber-500/40 text-amber-100',
            info:    'bg-slate-900/95 border-indigo-400/30 text-slate-100'
        };
        const icons = {
            success: 'ph-check-circle text-emerald-400',
            error:   'ph-warning-circle text-rose-400',
            warning: 'ph-warning text-amber-400',
            info:    'ph-info text-indigo-400'
        };
        const el = document.createElement('div');
        el.className = `toast-in flex items-center gap-2.5 px-4 py-3 rounded-xl border backdrop-blur-md shadow-2xl text-xs sm:text-sm font-medium ${styles[type] || styles.info}`;
        el.innerHTML = `<i class="ph ${icons[type] || icons.info} text-lg"></i><span>${escapeHtml(msg)}</span>`;
        container.appendChild(el);
        setTimeout(() => el.remove(), 3400);
    }

    function openModal(id) {
        const el = document.getElementById(id);
        if (el) el.classList.remove('modal-hidden');
    }

    window.closeModal = function (id) {
        const el = document.getElementById(id);
        if (el) el.classList.add('modal-hidden');
    };

    window.toggleMobileSidebar = function (force) {
        const sidebar = document.getElementById('skillSidebar');
        const backdrop = document.getElementById('mobileSidebarBackdrop');
        const shouldOpen = force !== undefined ? force : sidebar.classList.contains('-translate-x-full');
        sidebar.classList.toggle('-translate-x-full', !shouldOpen);
        backdrop.classList.toggle('hidden', !shouldOpen);
    };

    let confirmCallback = null;
    function requestConfirm(title, message, onConfirm) {
        document.getElementById('confirmTitle').textContent = title;
        document.getElementById('confirmMessage').textContent = message;
        confirmCallback = onConfirm;
        openModal('confirmModal');
    }

    document.getElementById('confirmActionBtn').addEventListener('click', () => {
        if (typeof confirmCallback === 'function') confirmCallback();
        confirmCallback = null;
        closeModal('confirmModal');
    });

    // --- TAXONOMY MANAGER (CATEGORIES & LEVELS) ---
    function populateSkillTaxonomySelects(selectedCategory = '', selectedLevel = '') {
        const catSel = document.getElementById('skillCategory');
        const lvlSel = document.getElementById('skillLevel');
        if (!catSel || !lvlSel) return;

        const cats = appData.categories.length ? appData.categories : [...DEFAULT_CATEGORIES];
        const lvls = appData.levels.length ? appData.levels : [...DEFAULT_LEVELS];

        catSel.innerHTML = cats.map(c => `<option value="${escapeHtml(c)}" class="bg-slate-900 text-white">${escapeHtml(c)}</option>`).join('');
        lvlSel.innerHTML = lvls.map(l => `<option value="${escapeHtml(l)}" class="bg-slate-900 text-white">${escapeHtml(l)}</option>`).join('');

        if (selectedCategory && cats.includes(selectedCategory)) catSel.value = selectedCategory;
        if (selectedLevel && lvls.includes(selectedLevel)) lvlSel.value = selectedLevel;
    }

    window.quickAddCategory = function () {
        const name = prompt('Nome nuova categoria:');
        const trimmed = (name || '').trim();
        if (!trimmed) return;
        if (!appData.categories.includes(trimmed)) {
            appData.categories.push(trimmed);
            saveData();
            renderSidebar();
        }
        populateSkillTaxonomySelects(trimmed, document.getElementById('skillLevel').value);
    };

    window.quickAddLevel = function () {
        const name = prompt('Nome nuovo livello:');
        const trimmed = (name || '').trim();
        if (!trimmed) return;
        if (!appData.levels.includes(trimmed)) {
            appData.levels.push(trimmed);
            saveData();
        }
        populateSkillTaxonomySelects(document.getElementById('skillCategory').value, trimmed);
    };

    window.openTaxonomyModal = function () {
        renderTaxonomyLists();
        openModal('taxonomyModal');
    };

    function renderTaxonomyLists() {
        const catListEl = document.getElementById('taxonomyCategoriesList');
        const lvlListEl = document.getElementById('taxonomyLevelsList');
        if (!catListEl || !lvlListEl) return;

        catListEl.innerHTML = appData.categories.map((cat, idx) => {
            const count = appData.skills.filter(s => s.category === cat).length;
            return `
                <div class="surface-card rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                    <div class="min-w-0 flex-1">
                        <span class="text-sm font-medium truncate block">${escapeHtml(cat)}</span>
                        <span class="text-[10px] text-faint-theme">${count} skill</span>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                        <button type="button" onclick="renameCategory(${idx})" class="p-1.5 text-faint-theme hover:text-indigo-400" title="Rinomina"><i class="ph ph-pencil-simple text-sm"></i></button>
                        <button type="button" onclick="deleteCategory(${idx})" class="p-1.5 text-faint-theme hover:text-rose-400" title="Elimina"><i class="ph ph-trash text-sm"></i></button>
                    </div>
                </div>
            `;
        }).join('');

        lvlListEl.innerHTML = appData.levels.map((lvl, idx) => {
            const count = appData.skills.filter(s => s.level === lvl).length;
            return `
                <div class="surface-card rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                    <div class="min-w-0 flex-1">
                        <span class="text-sm font-medium truncate block">${escapeHtml(lvl)}</span>
                        <span class="text-[10px] text-faint-theme">${count} skill</span>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                        <button type="button" onclick="moveLevel(${idx}, -1)" ${idx === 0 ? 'disabled' : ''} class="p-1 text-faint-theme hover:text-white disabled:opacity-30" title="Sposta su"><i class="ph ph-arrow-up text-xs"></i></button>
                        <button type="button" onclick="moveLevel(${idx}, 1)" ${idx === appData.levels.length - 1 ? 'disabled' : ''} class="p-1 text-faint-theme hover:text-white disabled:opacity-30" title="Sposta giù"><i class="ph ph-arrow-down text-xs"></i></button>
                        <button type="button" onclick="renameLevel(${idx})" class="p-1.5 text-faint-theme hover:text-indigo-400" title="Rinomina"><i class="ph ph-pencil-simple text-sm"></i></button>
                        <button type="button" onclick="deleteLevel(${idx})" class="p-1.5 text-faint-theme hover:text-rose-400" title="Elimina"><i class="ph ph-trash text-sm"></i></button>
                    </div>
                </div>
            `;
        }).join('');
    }

    window.addCategoryFromManager = function (e) {
        e.preventDefault();
        const input = document.getElementById('newCatNameInput');
        const val = input.value.trim();
        if (!val) return;
        if (appData.categories.includes(val)) {
            showToast('Categoria già esistente.', 'warning');
            return;
        }
        appData.categories.push(val);
        input.value = '';
        saveData();
        renderTaxonomyLists();
        renderAll();
    };

    window.renameCategory = function (idx) {
        const oldName = appData.categories[idx];
        const next = prompt('Nuovo nome categoria:', oldName);
        const trimmed = (next || '').trim();
        if (!trimmed || trimmed === oldName) return;
        if (appData.categories.includes(trimmed)) {
            showToast('Esiste già una categoria con questo nome.', 'warning');
            return;
        }
        appData.categories[idx] = trimmed;
        appData.skills.forEach(s => { if (s.category === oldName) s.category = trimmed; });
        if (activeCategoryFilter === oldName) activeCategoryFilter = trimmed;
        saveData();
        renderTaxonomyLists();
        renderAll();
    };

    window.deleteCategory = function (idx) {
        if (appData.categories.length <= 1) {
            showToast('Deve rimanere almeno una categoria.', 'warning');
            return;
        }
        const target = appData.categories[idx];
        const fallback = appData.categories.find((_, i) => i !== idx) || 'Altro';
        appData.categories.splice(idx, 1);
        appData.skills.forEach(s => { if (s.category === target) s.category = fallback; });
        if (activeCategoryFilter === target) activeCategoryFilter = 'ALL';
        saveData();
        renderTaxonomyLists();
        renderAll();
    };

    window.addLevelFromManager = function (e) {
        e.preventDefault();
        const input = document.getElementById('newLevelNameInput');
        const val = input.value.trim();
        if (!val) return;
        if (appData.levels.includes(val)) {
            showToast('Livello già esistente.', 'warning');
            return;
        }
        appData.levels.push(val);
        input.value = '';
        saveData();
        renderTaxonomyLists();
        renderAll();
    };

    window.renameLevel = function (idx) {
        const oldName = appData.levels[idx];
        const next = prompt('Nuovo nome livello:', oldName);
        const trimmed = (next || '').trim();
        if (!trimmed || trimmed === oldName) return;
        if (appData.levels.includes(trimmed)) {
            showToast('Esiste già un livello con questo nome.', 'warning');
            return;
        }
        appData.levels[idx] = trimmed;
        appData.skills.forEach(s => { if (s.level === oldName) s.level = trimmed; });
        saveData();
        renderTaxonomyLists();
        renderAll();
    };

    window.moveLevel = function (idx, dir) {
        const target = idx + dir;
        if (target < 0 || target >= appData.levels.length) return;
        const copy = [...appData.levels];
        [copy[idx], copy[target]] = [copy[target], copy[idx]];
        appData.levels = copy;
        saveData();
        renderTaxonomyLists();
    };

    window.deleteLevel = function (idx) {
        if (appData.levels.length <= 1) {
            showToast('Deve rimanere almeno un livello.', 'warning');
            return;
        }
        const target = appData.levels[idx];
        const fallback = appData.levels.find((_, i) => i !== idx) || 'Base';
        appData.levels.splice(idx, 1);
        appData.skills.forEach(s => { if (s.level === target) s.level = fallback; });
        saveData();
        renderTaxonomyLists();
        renderAll();
    };

    // --- NAVIGATION ---
    window.selectDashboard = function () {
        selectedSkillId = null;
        selectedCollectionId = null;
        globalSearchQuery = '';
        const searchEl = document.getElementById('globalSearchInput');
        if (searchEl) searchEl.value = '';
        document.getElementById('clearSearchBtn')?.classList.add('hidden');
        toggleMobileSidebar(false);
        renderAll();
    };

    window.selectSkill = function (skillId, tab = 'notes') {
        selectedSkillId = skillId;
        activeTab = tab;
        selectedNoteId = null;
        selectedCollectionId = null;
        resourceFormatFilter = 'all';
        resourceStatusFilter = 'all';
        globalSearchQuery = '';
        const searchEl = document.getElementById('globalSearchInput');
        if (searchEl) searchEl.value = '';
        document.getElementById('clearSearchBtn')?.classList.add('hidden');
        toggleMobileSidebar(false);
        renderAll();
    };

    window.setActiveTab = function (tab) {
        activeTab = tab;
        selectedCollectionId = null;
        renderMainWorkspace();
    };

    window.setCategoryFilter = function (cat) {
        activeCategoryFilter = cat;
        renderSidebar();
        if (!selectedSkillId) renderMainWorkspace();
    };

    window.clearGlobalSearch = function () {
        globalSearchQuery = '';
        document.getElementById('globalSearchInput').value = '';
        document.getElementById('clearSearchBtn').classList.add('hidden');
        renderMainWorkspace();
    };

    document.getElementById('globalSearchInput').addEventListener('input', (e) => {
        globalSearchQuery = e.target.value.trim();
        document.getElementById('clearSearchBtn').classList.toggle('hidden', !globalSearchQuery);
        renderMainWorkspace();
    });

    // --- RENDERING: SIDEBAR ---
    function renderAll() {
        renderSidebar();
        renderMainWorkspace();
    }

    function renderSidebar() {
        const skills = appData.skills;
        document.getElementById('sidebarTotalCount').textContent = skills.length;

        const dashBtn = document.getElementById('navDashboardBtn');
        const onDash = !selectedSkillId && !globalSearchQuery;
        dashBtn.className = onDash
            ? 'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 transition-all'
            : 'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold surface-card text-muted-theme hover:text-indigo-400 transition-all';

        const categories = ['ALL', ...appData.categories];
        document.getElementById('sidebarCategories').innerHTML = categories.map(cat => {
            const active = activeCategoryFilter === cat;
            return `
                <button type="button" onclick="setCategoryFilter('${escapeHtml(cat)}')"
                        class="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${active
                            ? 'bg-indigo-500/25 text-indigo-300 border-indigo-400/40'
                            : 'surface-card text-muted-theme hover:text-indigo-300'}">
                    ${escapeHtml(cat === 'ALL' ? 'Tutte' : cat)}
                </button>
            `;
        }).join('');

        const filtered = activeCategoryFilter === 'ALL' ? skills : skills.filter(s => s.category === activeCategoryFilter);
        const listEl = document.getElementById('sidebarSkillsList');
        if (filtered.length === 0) {
            listEl.innerHTML = `<p class="text-xs text-faint-theme italic px-2 py-4 text-center">Nessuna skill.</p>`;
            return;
        }

        listEl.innerHTML = filtered.map(skill => {
            const isSelected = selectedSkillId === skill.id;
            const col = COLOR_MAP[skill.color] || COLOR_MAP.indigo;
            return `
                <button type="button" onclick="selectSkill('${skill.id}')"
                        class="w-full text-left px-3 py-2.5 rounded-xl border transition-all flex items-center gap-3 ${isSelected
                            ? `${col.bg} ${col.border}`
                            : 'border-transparent hover:bg-white/5'}">
                    <div class="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 border border-white/15" style="background:${col.grad};">
                        ${escapeHtml(skill.emoji)}
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-sm font-semibold truncate">${escapeHtml(skill.title)}</span>
                            <span class="text-[11px] font-bold ${col.text} shrink-0">${skill.progress}%</span>
                        </div>
                        <div class="w-full h-1 rounded-full bg-white/10 mt-1.5 overflow-hidden">
                            <div class="h-full ${col.bar} rounded-full" style="width:${skill.progress}%"></div>
                        </div>
                    </div>
                </button>
            `;
        }).join('');
    }

    // --- RENDERING: MAIN WORKSPACE ---
    function renderMainWorkspace() {
        const container = document.getElementById('mainWorkspace');
        if (globalSearchQuery) { renderSearchResults(container); return; }
        if (!selectedSkillId) { renderDashboard(container); return; }
        const skill = appData.skills.find(s => s.id === selectedSkillId);
        if (!skill) { selectedSkillId = null; renderDashboard(container); return; }
        renderSkillWorkspace(container, skill);
    }

    // --- DASHBOARD VIEW ---
    function renderDashboard(container) {
        const skills = activeCategoryFilter === 'ALL'
            ? appData.skills
            : appData.skills.filter(s => s.category === activeCategoryFilter);

        const allSkills = appData.skills;
        const totalResources = allSkills.reduce((sum, s) => sum + s.resources.length, 0);
        const totalNotes = allSkills.reduce((sum, s) => sum + s.notes.length, 0);
        const totalMinutes = allSkills.reduce((sum, s) => sum + s.sessions.reduce((a, b) => a + b.minutes, 0), 0);

        const skillCardsHtml = skills.length === 0
            ? `<div class="col-span-full surface-panel rounded-3xl p-10 text-center">
                    <div class="text-4xl mb-3">🎯</div>
                    <h3 class="text-lg font-bold mb-1">Nessuna skill ancora</h3>
                    <p class="text-sm text-muted-theme mb-5">Aggiungi la tua prima skill personale per raccogliere appunti e risorse.</p>
                    <button type="button" onclick="openSkillModal()" class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold">+ Crea Prima Skill</button>
               </div>`
            : skills.map(skill => {
                const col = COLOR_MAP[skill.color] || COLOR_MAP.indigo;
                const pracMins = skill.sessions.reduce((a, b) => a + b.minutes, 0);
                return `
                    <div onclick="selectSkill('${skill.id}')" class="surface-card rounded-2xl p-5 cursor-pointer flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-all">
                        <div class="flex items-start gap-4">
                            <div class="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shrink-0 shadow-lg border border-white/20" style="background:${col.grad};">
                                ${escapeHtml(skill.emoji)}
                            </div>
                            <div class="min-w-0 flex-1">
                                <div class="flex items-center justify-between gap-2">
                                    <h3 class="font-bold text-lg truncate">${escapeHtml(skill.title)}</h3>
                                    <span class="text-xs font-bold ${col.text} shrink-0">${skill.progress}%</span>
                                </div>
                                <div class="text-xs text-faint-theme mt-0.5">${escapeHtml(skill.category)} · ${escapeHtml(skill.level)}</div>
                                <p class="text-xs text-muted-theme line-clamp-2 mt-2">${escapeHtml(skill.focus || skill.goal || 'Nessun focus impostato')}</p>
                            </div>
                        </div>

                        <div>
                            <div class="w-full h-1.5 rounded-full bg-white/10 overflow-hidden mb-2.5">
                                <div class="h-full ${col.bar} rounded-full transition-all duration-300" style="width:${skill.progress}%"></div>
                            </div>
                            <div class="flex items-center justify-between text-xs text-faint-theme">
                                <span>${skill.notes.length} appunti · ${skill.resources.length} risorse · ${skill.collections.length} raccolte</span>
                                <span>${formatDuration(pracMins)}</span>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

        container.innerHTML = `
            <div class="space-y-6">
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    <div class="surface-panel rounded-2xl p-4">
                        <div class="text-xs text-faint-theme">Skill Attive</div>
                        <div class="text-2xl font-extrabold mt-1">${allSkills.length}</div>
                    </div>
                    <div class="surface-panel rounded-2xl p-4">
                        <div class="text-xs text-faint-theme">Appunti</div>
                        <div class="text-2xl font-extrabold mt-1">${totalNotes}</div>
                    </div>
                    <div class="surface-panel rounded-2xl p-4">
                        <div class="text-xs text-faint-theme">Risorse</div>
                        <div class="text-2xl font-extrabold mt-1">${totalResources}</div>
                    </div>
                    <div class="surface-panel rounded-2xl p-4">
                        <div class="text-xs text-faint-theme">Tempo di Pratica</div>
                        <div class="text-2xl font-extrabold mt-1">${formatDuration(totalMinutes)}</div>
                    </div>
                </div>

                <div>
                    <div class="flex items-center justify-between mb-3.5">
                        <h2 class="text-lg font-bold">Le Tue Skill ${activeCategoryFilter !== 'ALL' ? `· ${escapeHtml(activeCategoryFilter)}` : ''}</h2>
                        <div class="flex items-center gap-3">
                            <button type="button" onclick="openTaxonomyModal()" class="text-xs font-semibold text-muted-theme hover:text-indigo-300">Categorie &amp; Livelli</button>
                            <button type="button" onclick="openSkillModal()" class="text-xs font-semibold text-indigo-400 hover:text-indigo-300">+ Nuova Skill</button>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        ${skillCardsHtml}
                    </div>
                </div>
            </div>
        `;
    }

    // --- GLOBAL SEARCH ---
    function renderSearchResults(container) {
        const q = globalSearchQuery.toLowerCase();
        const hits = [];

        appData.skills.forEach(skill => {
            if (skill.title.toLowerCase().includes(q) || skill.goal.toLowerCase().includes(q) || skill.focus.toLowerCase().includes(q)) {
                hits.push({ type: 'Skill', skill, tab: 'notes', title: skill.title, sub: skill.focus || skill.goal });
            }
            skill.notes.forEach(n => {
                if (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.tags.some(t => t.toLowerCase().includes(q))) {
                    hits.push({ type: 'Appunto', skill, tab: 'notes', noteId: n.id, title: n.title, sub: `${skill.title} · ${n.content.slice(0, 90)}` });
                }
            });
            skill.collections.forEach(c => {
                if (c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)) {
                    hits.push({ type: 'Raccolta', skill, tab: 'resources', colId: c.id, title: c.title, sub: `${skill.title} · ${c.description || 'Raccolta di risorse'}` });
                }
            });
            skill.resources.forEach(r => {
                if (r.title.toLowerCase().includes(q) || r.notes.toLowerCase().includes(q) || r.content.toLowerCase().includes(q) || r.tags.some(t => t.toLowerCase().includes(q))) {
                    hits.push({ type: 'Risorsa', skill, tab: 'resources', title: r.title, sub: `${skill.title} · ${RESOURCE_FORMATS[r.format]?.label || r.format}` });
                }
            });
            skill.milestones.forEach(m => {
                if (m.title.toLowerCase().includes(q)) hits.push({ type: 'Tappa', skill, tab: 'roadmap', title: m.title, sub: skill.title });
            });
            skill.toolkit.forEach(t => {
                if (t.name.toLowerCase().includes(q)) hits.push({ type: 'Strumento', skill, tab: 'roadmap', title: t.name, sub: skill.title });
            });
        });

        container.innerHTML = `
            <div class="surface-panel rounded-3xl p-6">
                <div class="flex items-center justify-between mb-5">
                    <div>
                        <h2 class="text-lg font-bold">Risultati per "${escapeHtml(globalSearchQuery)}"</h2>
                        <p class="text-xs text-faint-theme">${hits.length} element${hits.length === 1 ? 'o trovato' : 'i trovati'}</p>
                    </div>
                    <button type="button" onclick="clearGlobalSearch()" class="px-3 py-1.5 rounded-xl surface-card text-xs font-semibold">Chiudi</button>
                </div>
                ${hits.length === 0
                    ? `<p class="text-center py-10 text-faint-theme text-sm">Nessun risultato trovato.</p>`
                    : `<div class="space-y-2">
                        ${hits.map(h => `
                            <div onclick="openSearchResult('${h.skill.id}', '${h.tab}', '${h.noteId || ''}', '${h.colId || ''}')"
                                 class="surface-card rounded-2xl p-3.5 cursor-pointer flex items-center justify-between gap-3">
                                <div class="flex items-center gap-3 min-w-0">
                                    <span class="text-xl">${escapeHtml(h.skill.emoji)}</span>
                                    <div class="min-w-0">
                                        <div class="flex items-center gap-2">
                                            <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300">${h.type}</span>
                                            <span class="text-sm font-semibold truncate">${escapeHtml(h.title)}</span>
                                        </div>
                                        <p class="text-xs text-faint-theme truncate mt-0.5">${escapeHtml(h.sub)}</p>
                                    </div>
                                </div>
                                <i class="ph ph-arrow-right text-faint-theme shrink-0"></i>
                            </div>
                        `).join('')}
                    </div>`}
            </div>
        `;
    }

    window.openSearchResult = function (skillId, tab, noteId, colId) {
        selectedSkillId = skillId;
        activeTab = tab;
        if (noteId) selectedNoteId = noteId;
        if (colId) selectedCollectionId = colId;
        globalSearchQuery = '';
        document.getElementById('globalSearchInput').value = '';
        document.getElementById('clearSearchBtn').classList.add('hidden');
        renderAll();
    };

    // --- SKILL WORKSPACE ---
    function renderSkillWorkspace(container, skill) {
        const col = COLOR_MAP[skill.color] || COLOR_MAP.indigo;

        const tabs = [
            { id: 'notes',     label: 'Appunti',              icon: 'ph-notebook',        count: skill.notes.length },
            { id: 'resources', label: 'Risorse & Raccolte',   icon: 'ph-books',           count: skill.resources.length + skill.collections.length },
            { id: 'roadmap',   label: 'Percorso & Strumenti', icon: 'ph-flag-checkered',  count: skill.milestones.length + skill.toolkit.length },
            { id: 'practice',  label: 'Pratica',              icon: 'ph-timer',           count: skill.sessions.length }
        ];

        container.innerHTML = `
            <div class="space-y-5">
                <div class="surface-panel rounded-3xl p-5 sm:p-6">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div class="flex items-center gap-4 min-w-0">
                            <div class="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shrink-0 shadow-lg border border-white/20" style="background:${col.grad};">
                                ${escapeHtml(skill.emoji)}
                            </div>
                            <div class="min-w-0">
                                <div class="flex items-center gap-2 text-xs text-faint-theme mb-0.5 flex-wrap">
                                    <span>${escapeHtml(skill.category)}</span>
                                    <span>·</span>
                                    <span class="${col.text} font-semibold">${escapeHtml(skill.level)}</span>
                                    <span>·</span>
                                    <span class="font-semibold">${skill.progress}%</span>
                                </div>
                                <h2 class="text-2xl font-extrabold tracking-tight truncate">${escapeHtml(skill.title)}</h2>
                            </div>
                        </div>

                        <div class="flex items-center gap-2 shrink-0">
                            <button type="button" onclick="openSkillModal('${skill.id}')" class="px-3 py-1.5 rounded-xl surface-card text-xs font-semibold hover:text-indigo-400 flex items-center gap-1.5">
                                <i class="ph ph-pencil-simple"></i> Modifica
                            </button>
                            <button type="button" onclick="deleteSkill('${skill.id}')" class="p-2 rounded-xl surface-card text-rose-400 hover:bg-rose-500/15" title="Elimina skill">
                                <i class="ph ph-trash"></i>
                            </button>
                        </div>
                    </div>

                    ${skill.goal ? `<p class="text-sm text-muted-theme mt-3">${escapeHtml(skill.goal)}</p>` : ''}

                    <div class="mt-4 pt-3.5 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div class="flex items-center gap-2 flex-1 min-w-0">
                            <i class="ph ph-target text-amber-400 shrink-0"></i>
                            <input type="text" value="${escapeHtml(skill.focus)}" placeholder="Focus attuale..."
                                   onchange="updateSkillFocus('${skill.id}', this.value)"
                                   class="w-full bg-transparent text-xs sm:text-sm text-muted-theme focus:text-white focus:outline-none">
                        </div>
                        <div class="flex items-center gap-3 w-full md:w-52 shrink-0">
                            <div class="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                                <div class="h-full ${col.bar} rounded-full transition-all duration-300" style="width:${skill.progress}%"></div>
                            </div>
                            <span class="text-xs font-bold ${col.text}">${skill.progress}%</span>
                        </div>
                    </div>
                </div>

                <div class="flex items-center gap-2 overflow-x-auto pb-1">
                    ${tabs.map(t => {
                        const isActive = activeTab === t.id;
                        return `
                            <button type="button" onclick="setActiveTab('${t.id}')"
                                    class="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap flex items-center gap-2 transition-all ${isActive
                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                                        : 'surface-card text-muted-theme hover:text-indigo-300'}">
                                <i class="ph ${t.icon} text-base"></i>
                                <span>${t.label}</span>
                                <span class="px-1.5 py-0.5 rounded-full text-[10px] ${isActive ? 'bg-white/20 text-white' : 'bg-white/5 text-faint-theme'}">${t.count}</span>
                            </button>
                        `;
                    }).join('')}
                </div>

                <div id="tabBody"></div>
            </div>
        `;

        const tabBody = document.getElementById('tabBody');
        if (activeTab === 'notes')     renderNotesTab(tabBody, skill);
        if (activeTab === 'resources') renderResourcesTab(tabBody, skill);
        if (activeTab === 'roadmap')   renderRoadmapAndToolkitTab(tabBody, skill);
        if (activeTab === 'practice')  renderPracticeTab(tabBody, skill);
    }

    // --- TAB 1: UNIFIED OBSIDIAN-STYLE NOTES WITH PINNED PAGES & RESOURCE/COLLECTION TAGGING ---
    function renderNoteListItem(skill, n, activeNote) {
        const active = activeNote && n.id === activeNote.id;
        return `
            <div onclick="selectSkillNote('${n.id}')"
                 class="group p-2.5 rounded-xl border cursor-pointer transition-all flex items-start justify-between gap-2 ${active ? 'bg-indigo-500/15 border-indigo-400/40' : 'border-transparent hover:bg-white/5'}">
                <div class="min-w-0 flex-1">
                    <div class="text-xs font-semibold truncate">${escapeHtml(n.title)}</div>
                    <p class="text-[11px] text-faint-theme truncate mt-0.5">${escapeHtml(extractPlainText(n.contentHtml) || 'Nota vuota...')}</p>
                </div>
                <button type="button" onclick="event.stopPropagation(); toggleNotePin('${skill.id}', '${n.id}')"
                        class="p-1 rounded-lg transition-opacity shrink-0 ${n.pinned ? 'text-amber-400 opacity-100' : 'text-faint-theme opacity-0 group-hover:opacity-100 hover:text-amber-300'}"
                        title="${n.pinned ? 'Rimuovi dai fissati' : 'Fissa pagina in alto'}">
                    <i class="ph ph-push-pin${n.pinned ? '-fill' : ''} text-xs"></i>
                </button>
            </div>
        `;
    }

    function renderNotesTab(el, skill) {
        const sortedNotes = [...skill.notes].sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            return (b.updatedAt || '').localeCompare(a.updatedAt || '');
        });

        const pinnedNotes = sortedNotes.filter(n => n.pinned);
        const regularNotes = sortedNotes.filter(n => !n.pinned);

        if (sortedNotes.length > 0 && (!selectedNoteId || !sortedNotes.some(n => n.id === selectedNoteId))) {
            selectedNoteId = sortedNotes[0].id;
        }
        const activeNote = sortedNotes.find(n => n.id === selectedNoteId) || null;

        el.innerHTML = `
            <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <!-- Notes Sidebar with Pinned Group -->
                <div class="xl:col-span-3 surface-panel rounded-3xl p-4 space-y-3">
                    <div class="flex items-center justify-between">
                        <h3 class="text-sm font-bold">Appunti (${sortedNotes.length})</h3>
                        <button type="button" onclick="createNote('${skill.id}')" class="px-2.5 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold">
                            + Nuovo
                        </button>
                    </div>

                    <div class="space-y-3 max-h-[560px] overflow-y-auto pr-1">
                        ${sortedNotes.length === 0 ? `<p class="text-xs text-faint-theme italic py-6 text-center">Nessun appunto ancora.</p>` : ''}
                        ${pinnedNotes.length > 0 ? `
                            <div>
                                <div class="text-[10px] font-bold uppercase tracking-wider text-amber-400/90 px-1 mb-1 flex items-center gap-1">
                                    <i class="ph ph-push-pin-fill"></i> Fissati (${pinnedNotes.length})
                                </div>
                                <div class="space-y-1">
                                    ${pinnedNotes.map(n => renderNoteListItem(skill, n, activeNote)).join('')}
                                </div>
                            </div>
                        ` : ''}
                        ${regularNotes.length > 0 ? `
                            <div>
                                ${pinnedNotes.length > 0 ? `<div class="text-[10px] font-bold uppercase tracking-wider text-faint-theme px-1 mb-1">Tutti gli Appunti</div>` : ''}
                                <div class="space-y-1">
                                    ${regularNotes.map(n => renderNoteListItem(skill, n, activeNote)).join('')}
                                </div>
                            </div>
                        ` : ''}
                    </div>
                </div>

                <!-- Single Unified Obsidian Live Editor -->
                <div class="xl:col-span-9 surface-panel rounded-3xl p-5 sm:p-6 flex flex-col gap-3 relative">
                    ${!activeNote
                        ? `<div class="flex flex-col items-center justify-center text-center py-20">
                                <i class="ph ph-notebook text-4xl text-indigo-400/60 mb-3"></i>
                                <h4 class="font-bold text-base mb-1">Nessun appunto selezionato</h4>
                                <p class="text-xs text-faint-theme mb-4">Scrivi in un'unica vista unificata stile Obsidian e tagga risorse o raccolte con @ o [[.</p>
                                <button type="button" onclick="createNote('${skill.id}')" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">+ Crea Appunto</button>
                           </div>`
                        : `
                            <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                                <input type="text" value="${escapeHtml(activeNote.title)}"
                                       onchange="updateNoteTitle('${skill.id}', '${activeNote.id}', this.value)"
                                       class="flex-1 min-w-[200px] bg-transparent text-xl font-bold focus:outline-none">
                                <div class="flex items-center gap-1.5">
                                    <input type="text" value="${escapeHtml(activeNote.tags.join(', '))}" placeholder="Tag..."
                                           onchange="updateNoteTags('${skill.id}', '${activeNote.id}', this.value)"
                                           class="field-input rounded-lg px-2.5 py-1 text-xs w-28 sm:w-36">
                                    <button type="button" onclick="toggleNotePin('${skill.id}', '${activeNote.id}')"
                                            class="px-2.5 py-1.5 rounded-xl surface-card text-xs font-semibold flex items-center gap-1 ${activeNote.pinned ? 'text-amber-400 border-amber-400/30' : 'text-faint-theme'}" title="Fissa questa pagina">
                                        <i class="ph ph-push-pin${activeNote.pinned ? '-fill' : ''}"></i>
                                        <span class="hidden sm:inline">${activeNote.pinned ? 'Fissata' : 'Fissa'}</span>
                                    </button>
                                    <button type="button" onclick="deleteNote('${skill.id}', '${activeNote.id}')"
                                            class="p-2 rounded-xl surface-card text-rose-400 hover:bg-rose-500/15" title="Elimina appunto">
                                        <i class="ph ph-trash text-base"></i>
                                    </button>
                                </div>
                            </div>

                            <!-- Unified Formatting & Resource Tagging Toolbar -->
                            <div class="flex items-center justify-between flex-wrap gap-2">
                                <div class="flex items-center gap-1 flex-wrap">
                                    <button type="button" onmousedown="event.preventDefault(); obsFormatBlock('H1')" class="obs-toolbar-btn">H1</button>
                                    <button type="button" onmousedown="event.preventDefault(); obsFormatBlock('H2')" class="obs-toolbar-btn">H2</button>
                                    <button type="button" onmousedown="event.preventDefault(); obsFormatBlock('P')" class="obs-toolbar-btn">Testo</button>
                                    <span class="w-px h-4 bg-white/10 mx-1"></span>
                                    <button type="button" onmousedown="event.preventDefault(); obsExec('bold')" class="obs-toolbar-btn font-bold">B</button>
                                    <button type="button" onmousedown="event.preventDefault(); obsExec('italic')" class="obs-toolbar-btn italic">I</button>
                                    <button type="button" onmousedown="event.preventDefault(); obsExec('insertUnorderedList')" class="obs-toolbar-btn">• Lista</button>
                                    <button type="button" onmousedown="event.preventDefault(); obsInsertTask()" class="obs-toolbar-btn">☑ Task</button>
                                    <button type="button" onmousedown="event.preventDefault(); obsFormatBlock('BLOCKQUOTE')" class="obs-toolbar-btn">❝ Nota</button>
                                    <button type="button" onmousedown="event.preventDefault(); obsInsertCode()" class="obs-toolbar-btn font-mono">&lt;/&gt;</button>
                                    <button type="button" onmousedown="event.preventDefault(); obsInsertLink()" class="obs-toolbar-btn">🔗 Link</button>
                                    <span class="w-px h-4 bg-white/10 mx-1"></span>
                                    <button type="button" onmousedown="event.preventDefault(); openRefPickerFromToolbar()" class="obs-toolbar-btn text-indigo-300 border-indigo-400/25 bg-indigo-500/10">@ Tagga Risorsa / Raccolta / Appunto</button>
                                </div>
                                <span class="text-[11px] text-faint-theme hidden md:inline">Digita <code>@</code> o <code>[[</code> per taggare risorse, raccolte o appunti</span>
                            </div>

                            <!-- Unified Live ContentEditable Surface -->
                            <div class="relative">
                                <div id="obsidianNoteEditor"
                                     class="obsidian-editor"
                                     contenteditable="true"
                                     data-skill-id="${skill.id}"
                                     data-note-id="${activeNote.id}"
                                     data-placeholder="Scrivi qui... Usa # per titoli, - per liste, [] per task, @ o [[ per taggare una risorsa, una raccolta o un appunto.">${activeNote.contentHtml || ''}</div>
                                <div id="noteRefDropdown" class="obs-ref-dropdown hidden p-1.5"></div>
                            </div>

                            <!-- Tagged References Strip -->
                            <div id="noteLinkedRefsBar" class="hidden flex flex-wrap items-center gap-2 pt-2 border-t border-white/10 text-xs"></div>
                        `}
                </div>
            </div>
        `;

        if (activeNote) {
            bindObsidianEditor(skill.id, activeNote.id);
            renderNoteLinkedRefs(skill, activeNote.contentHtml);
        }
    }

    function renderNoteLinkedRefs(skill, html) {
        const bar = document.getElementById('noteLinkedRefsBar');
        if (!bar) return;
        const tmp = document.createElement('div');
        tmp.innerHTML = html || '';
        const chips = Array.from(tmp.querySelectorAll('.obs-ref-chip'));
        const seen = new Set();
        const items = [];
        chips.forEach(ch => {
            const type = ch.dataset.refType;
            const id = ch.dataset.refId;
            const key = `${type}:${id}`;
            if (seen.has(key)) return;
            seen.add(key);
            if (type === 'resource') {
                const r = skill.resources.find(item => item.id === id);
                if (r) items.push({ type, id, label: r.title });
            } else if (type === 'collection') {
                const c = skill.collections.find(item => item.id === id);
                if (c) items.push({ type, id, label: c.title });
            } else if (type === 'note') {
                const n = skill.notes.find(item => item.id === id);
                if (n) items.push({ type, id, label: n.title });
            }
        });

        if (items.length === 0) {
            bar.classList.add('hidden');
            bar.innerHTML = '';
            return;
        }
        bar.classList.remove('hidden');
        bar.innerHTML = `<span class="text-[11px] font-semibold text-faint-theme mr-1">Collegati in questo appunto:</span>` + items.map(it => `
            <button type="button" onclick="openTaggedRef('${skill.id}', '${it.type}', '${it.id}')"
                    class="obs-ref-chip" data-ref-type="${it.type}">
                <i class="ph ${it.type === 'collection' ? 'ph-folders' : it.type === 'note' ? 'ph-notebook' : 'ph-bookmark-simple'}"></i>
                ${escapeHtml(it.label)}
            </button>
        `).join('');
    }

    window.openTaggedRef = function (skillId, refType, refId) {
        const skill = appData.skills.find(s => s.id === skillId);
        if (!skill) return;
        if (refType === 'resource') {
            const res = skill.resources.find(r => r.id === refId);
            if (!res) { showToast('Risorsa non più presente.', 'warning'); return; }
            const safeUrl = sanitizeUrl(res.url);
            const ytId = extractYoutubeId(safeUrl);
            if (res.fileId || ytId || res.content || ['image', 'audio', 'video', 'pdf'].includes(res.format)) {
                openResourceViewer(skillId, refId);
            } else if (safeUrl) {
                window.open(safeUrl, '_blank', 'noopener,noreferrer');
            } else {
                activeTab = 'resources';
                renderMainWorkspace();
            }
        } else if (refType === 'collection') {
            const col = skill.collections.find(c => c.id === refId);
            if (!col) { showToast('Raccolta non più presente.', 'warning'); return; }
            activeTab = 'resources';
            selectedCollectionId = refId;
            renderMainWorkspace();
        } else if (refType === 'note') {
            const note = skill.notes.find(n => n.id === refId);
            if (!note) { showToast('Appunto non più presente.', 'warning'); return; }
            activeTab = 'notes';
            selectedNoteId = refId;
            renderMainWorkspace();
        }
    };

    function bindObsidianEditor(skillId, noteId) {
        const editor = document.getElementById('obsidianNoteEditor');
        if (!editor) return;

        const saveEditorContent = () => {
            const s = appData.skills.find(item => item.id === skillId);
            const n = s?.notes.find(item => item.id === noteId);
            if (!n) return;
            n.contentHtml = sanitizeObsidianHtml(editor.innerHTML);
            n.content = extractPlainText(n.contentHtml);
            n.updatedAt = new Date().toISOString();
            renderNoteLinkedRefs(s, n.contentHtml);
            clearTimeout(noteSaveTimer);
            noteSaveTimer = setTimeout(() => saveData(), 400);
        };

        editor.addEventListener('input', () => {
            applyLiveMarkdownShortcuts(editor);
            checkNoteRefTrigger(editor, skillId);
            saveEditorContent();
        });

        editor.addEventListener('change', (e) => {
            if (e.target && e.target.type === 'checkbox') {
                const taskRow = e.target.closest('.obs-task');
                if (taskRow) {
                    const checked = e.target.checked;
                    taskRow.classList.toggle('is-done', checked);
                    taskRow.dataset.checked = String(checked);
                    if (checked) e.target.setAttribute('checked', '');
                    else e.target.removeAttribute('checked');
                }
                saveEditorContent();
            }
        });

        editor.addEventListener('click', (e) => {
            const chip = e.target.closest('.obs-ref-chip');
            if (chip) {
                e.preventDefault();
                openTaggedRef(skillId, chip.dataset.refType, chip.dataset.refId);
                return;
            }
            const link = e.target.closest('a');
            if (link && link.href) {
                e.preventDefault();
                window.open(link.href, '_blank', 'noopener,noreferrer');
            }
        });

        editor.addEventListener('keydown', (e) => {
            const dropdown = document.getElementById('noteRefDropdown');
            if (e.key === 'Escape' && dropdown && !dropdown.classList.contains('hidden')) {
                e.preventDefault();
                hideNoteRefDropdown();
                return;
            }
            if (e.key === 'Enter' && !e.shiftKey) {
                const sel = window.getSelection();
                if (!sel || !sel.rangeCount) return;
                const node = sel.anchorNode;
                const taskRow = (node.nodeType === 1 ? node : node.parentElement)?.closest('.obs-task');
                if (taskRow) {
                    e.preventDefault();
                    const textSpan = taskRow.querySelector('.obs-task-text');
                    const txt = (textSpan?.textContent || '').trim();
                    if (!txt) {
                        const p = document.createElement('p');
                        p.innerHTML = '<br>';
                        taskRow.replaceWith(p);
                        placeCaretAtStart(p);
                    } else {
                        const newTask = createTaskRowElement('');
                        taskRow.after(newTask);
                        placeCaretAtStart(newTask.querySelector('.obs-task-text'));
                    }
                    saveEditorContent();
                }
            }
        });
    }

    function checkNoteRefTrigger(editor, skillId) {
        const sel = window.getSelection();
        if (!sel || !sel.rangeCount || !sel.isCollapsed) { hideNoteRefDropdown(); return; }
        const node = sel.anchorNode;
        if (!node || node.nodeType !== Node.TEXT_NODE) { hideNoteRefDropdown(); return; }

        const offset = sel.anchorOffset;
        const beforeCursor = (node.textContent || '').slice(0, offset);
        const match = beforeCursor.match(/(?:^|[\s(])(@|\[\[)([^\s\[\]]*)$/);
        if (!match) {
            hideNoteRefDropdown();
            return;
        }
        const trigger = match[1];
        const query = match[2] || '';
        const triggerStart = offset - trigger.length - query.length;
        const replaceRange = document.createRange();
        replaceRange.setStart(node, triggerStart);
        replaceRange.setEnd(node, offset);

        refTriggerState = { range: replaceRange, query };
        showNoteRefDropdown(skillId, query, replaceRange);
    }

    window.openRefPickerFromToolbar = function () {
        const dropdown = document.getElementById('noteRefDropdown');
        if (dropdown && !dropdown.classList.contains('hidden')) {
            hideNoteRefDropdown();
            return;
        }
        const editor = document.getElementById('obsidianNoteEditor');
        if (!editor) return;
        const skillId = editor.dataset.skillId;
        editor.focus();
        const sel = window.getSelection();
        let range;
        if (sel && sel.rangeCount && editor.contains(sel.anchorNode)) {
            range = sel.getRangeAt(0).cloneRange();
        } else {
            range = document.createRange();
            range.selectNodeContents(editor);
            range.collapse(false);
        }
        refTriggerState = { range, query: '' };
        showNoteRefDropdown(skillId, '', range);
    };

    function showNoteRefDropdown(skillId, query, caretRange) {
        const dropdown = document.getElementById('noteRefDropdown');
        const editor = document.getElementById('obsidianNoteEditor');
        const skill = appData.skills.find(s => s.id === skillId);
        if (!dropdown || !editor || !skill) return;

        const q = query.toLowerCase();
        const currentNoteId = editor.dataset.noteId;
        const cols = skill.collections.filter(c => c.title.toLowerCase().includes(q)).map(c => ({
            type: 'collection', id: c.id, title: c.title, meta: 'Raccolta strutturata'
        }));
        const ress = skill.resources.filter(r => r.title.toLowerCase().includes(q)).map(r => ({
            type: 'resource', id: r.id, title: r.title, meta: RESOURCE_FORMATS[r.format]?.label || 'Risorsa'
        }));
        const notes = skill.notes.filter(n => n.id !== currentNoteId && n.title.toLowerCase().includes(q)).map(n => ({
            type: 'note', id: n.id, title: n.title, meta: 'Appunto'
        }));
        const items = [...cols, ...ress, ...notes];

        dropdown.innerHTML = items.length === 0
            ? `<div class="px-3 py-2.5 text-xs text-faint-theme space-y-1">
                    <div>Nessuna risorsa, raccolta o altro appunto trovati${q ? ` per "${escapeHtml(q)}"` : ''}.</div>
                    ${!q ? `<div class="text-[11px] text-indigo-300">Aggiungi prima una risorsa o raccolta nella tab "Risorse &amp; Raccolte".</div>` : ''}
               </div>`
            : items.slice(0, 14).map(it => `
                <button type="button" onmousedown="event.preventDefault(); insertTaggedRef('${skillId}', '${it.type}', '${it.id}')"
                        class="w-full text-left px-3 py-2 rounded-xl hover:bg-white/10 flex items-center justify-between gap-2 text-xs">
                    <span class="flex items-center gap-2 min-w-0">
                        <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${it.type === 'collection' ? 'bg-purple-500/20 text-purple-300' : it.type === 'note' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-sky-500/20 text-sky-300'}">
                            ${it.type === 'collection' ? 'Raccolta' : it.type === 'note' ? 'Appunto' : 'Risorsa'}
                        </span>
                        <span class="font-semibold truncate">${escapeHtml(it.title)}</span>
                    </span>
                    <span class="text-[10px] text-faint-theme shrink-0">${escapeHtml(it.meta)}</span>
                </button>
            `).join('');

        // Position near caret or bottom-left of editor
        const edRect = editor.getBoundingClientRect();
        const cRect = caretRange.getBoundingClientRect();
        let top = (cRect.bottom ? (cRect.bottom - edRect.top + 6) : 48);
        let left = (cRect.left ? (cRect.left - edRect.left) : 16);
        left = Math.max(8, Math.min(left, Math.max(8, editor.clientWidth - 300)));
        dropdown.style.top = `${Math.min(top, editor.clientHeight - 40)}px`;
        dropdown.style.left = `${left}px`;
        dropdown.classList.remove('hidden');
    }

    function hideNoteRefDropdown() {
        const dropdown = document.getElementById('noteRefDropdown');
        if (dropdown) dropdown.classList.add('hidden');
    }

    window.insertTaggedRef = function (skillId, refType, refId) {
        const editor = document.getElementById('obsidianNoteEditor');
        const skill = appData.skills.find(s => s.id === skillId);
        if (!editor || !skill) return;

        let label = '';
        let iconChar = '📌';
        if (refType === 'collection') {
            const c = skill.collections.find(item => item.id === refId);
            if (!c) return;
            label = c.title;
            iconChar = '🗂️';
        } else if (refType === 'note') {
            const n = skill.notes.find(item => item.id === refId);
            if (!n) return;
            label = n.title;
            iconChar = '📝';
        } else {
            const r = skill.resources.find(item => item.id === refId);
            if (!r) return;
            label = r.title;
            iconChar = RESOURCE_FORMATS[r.format]?.emoji || '🔗';
        }

        const chip = document.createElement('span');
        chip.className = 'obs-ref-chip';
        chip.dataset.refType = refType;
        chip.dataset.refId = refId;
        chip.setAttribute('contenteditable', 'false');
        chip.textContent = `${iconChar} ${label}`;

        const space = document.createTextNode('\u00A0');
        const range = refTriggerState?.range;
        if (range && editor.contains(range.startContainer)) {
            range.deleteContents();
            range.insertNode(space);
            range.insertNode(chip);
            const after = document.createRange();
            after.setStartAfter(space);
            after.collapse(true);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(after);
        } else {
            editor.appendChild(chip);
            editor.appendChild(space);
        }

        refTriggerState = null;
        hideNoteRefDropdown();
        editor.focus();
        editor.dispatchEvent(new Event('input'));
    };

    function createTaskRowElement(initialText = '') {
        const div = document.createElement('div');
        div.className = 'obs-task';
        div.dataset.checked = 'false';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        const span = document.createElement('span');
        span.className = 'obs-task-text';
        span.textContent = initialText;
        if (!initialText) span.appendChild(document.createTextNode('\u200B'));
        div.appendChild(cb);
        div.appendChild(span);
        return div;
    }

    function placeCaretAtStart(el) {
        if (!el) return;
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(el);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
    }

    function placeCaretAtEnd(el) {
        if (!el) return;
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(el);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
    }

    function applyLiveMarkdownShortcuts(editor) {
        const sel = window.getSelection();
        if (!sel || !sel.rangeCount || !sel.isCollapsed) return;
        const anchor = sel.anchorNode;
        if (!anchor || anchor.nodeType !== Node.TEXT_NODE) return;
        if (anchor.parentElement.closest('pre, code, .obs-task, .obs-ref-chip')) return;

        const text = anchor.textContent || '';
        const block = anchor.parentElement === editor
            ? null
            : anchor.parentElement.closest('p, div, h1, h2, h3, blockquote');

        const replaceBlock = (tagName, restText) => {
            const newEl = document.createElement(tagName);
            newEl.textContent = restText;
            if (!restText) newEl.innerHTML = '<br>';
            if (block && block !== editor) block.replaceWith(newEl);
            else anchor.replaceWith(newEl);
            placeCaretAtEnd(newEl);
        };

        const normalized = text.replace(/\u00A0/g, ' ');
        if (/^### $/.test(normalized)) { replaceBlock('h3', ''); return; }
        if (/^## $/.test(normalized))  { replaceBlock('h2', ''); return; }
        if (/^# $/.test(normalized))   { replaceBlock('h1', ''); return; }
        if (/^> $/.test(normalized))   { replaceBlock('blockquote', ''); return; }
        if (/^--- $/.test(normalized)) {
            const hr = document.createElement('hr');
            const p = document.createElement('p');
            p.innerHTML = '<br>';
            if (block && block !== editor) { block.replaceWith(hr); hr.after(p); }
            else { anchor.replaceWith(hr); hr.after(p); }
            placeCaretAtStart(p);
            return;
        }
        if (/^(\[\]|- \[ \]) $/.test(normalized)) {
            const task = createTaskRowElement('');
            if (block && block !== editor) block.replaceWith(task);
            else anchor.replaceWith(task);
            placeCaretAtEnd(task.querySelector('.obs-task-text'));
            return;
        }
        if (/^[-*] $/.test(normalized)) {
            const ul = document.createElement('ul');
            const li = document.createElement('li');
            li.innerHTML = '<br>';
            ul.appendChild(li);
            if (block && block !== editor) block.replaceWith(ul);
            else anchor.replaceWith(ul);
            placeCaretAtStart(li);
        }
    }

    window.obsExec = function (cmd) {
        const editor = document.getElementById('obsidianNoteEditor');
        if (!editor) return;
        editor.focus();
        document.execCommand(cmd, false, null);
        editor.dispatchEvent(new Event('input'));
    };

    window.obsFormatBlock = function (tag) {
        const editor = document.getElementById('obsidianNoteEditor');
        if (!editor) return;
        editor.focus();
        document.execCommand('formatBlock', false, tag);
        editor.dispatchEvent(new Event('input'));
    };

    window.obsInsertTask = function () {
        const editor = document.getElementById('obsidianNoteEditor');
        if (!editor) return;
        editor.focus();
        const task = createTaskRowElement('Nuova voce');
        const sel = window.getSelection();
        if (sel && sel.rangeCount) {
            const range = sel.getRangeAt(0);
            range.collapse(false);
            range.insertNode(task);
        } else editor.appendChild(task);
        placeCaretAtEnd(task.querySelector('.obs-task-text'));
        editor.dispatchEvent(new Event('input'));
    };

    window.obsInsertCode = function () {
        const editor = document.getElementById('obsidianNoteEditor');
        if (!editor) return;
        editor.focus();
        const sel = window.getSelection();
        const selected = sel ? sel.toString() : '';
        document.execCommand('insertHTML', false, `<code>${escapeHtml(selected || 'codice')}</code>&nbsp;`);
        editor.dispatchEvent(new Event('input'));
    };

    window.obsInsertLink = function () {
        const editor = document.getElementById('obsidianNoteEditor');
        if (!editor) return;
        const url = prompt('Inserisci URL (es. https://...):');
        const safe = sanitizeUrl(url);
        if (!safe) return;
        const label = prompt('Testo del link:', safe) || safe;
        editor.focus();
        document.execCommand('insertHTML', false, `<a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>&nbsp;`);
        editor.dispatchEvent(new Event('input'));
    };

    // --- TAB 2: RISORSE & RACCOLTE STRUTTURATE ---
    function renderResourcesTab(el, skill) {
        if (selectedCollectionId) {
            const col = skill.collections.find(c => c.id === selectedCollectionId);
            if (col) {
                renderCollectionDetailView(el, skill, col);
                return;
            }
            selectedCollectionId = null;
        }

        const filtered = skill.resources.filter(r => {
            if (resourceFormatFilter !== 'all' && r.format !== resourceFormatFilter) return false;
            if (resourceStatusFilter !== 'all' && r.status !== resourceStatusFilter) return false;
            return true;
        }).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

        // Map resourceId -> collection names
        const resCollectionNames = {};
        skill.collections.forEach(c => {
            c.sections.forEach(sec => {
                sec.resourceIds.forEach(rid => {
                    if (!resCollectionNames[rid]) resCollectionNames[rid] = [];
                    if (!resCollectionNames[rid].includes(c.title)) resCollectionNames[rid].push(c.title);
                });
            });
        });

        el.innerHTML = `
            <div class="space-y-5">
                <!-- Sezione Raccolte di Risorse Strutturate -->
                <div class="surface-panel rounded-3xl p-5 sm:p-6 space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h3 class="text-base font-bold flex items-center gap-2">
                                <i class="ph ph-folders text-purple-400"></i>
                                Raccolte di Risorse Strutturate (${skill.collections.length})
                            </h3>
                            <p class="text-xs text-faint-theme">Raggruppa più risorse in moduli o sequenze ordinate.</p>
                        </div>
                        <button type="button" onclick="openCollectionModal()" class="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-1.5">
                            <i class="ph ph-folder-plus text-sm"></i> Nuova Raccolta
                        </button>
                    </div>

                    ${skill.collections.length === 0
                        ? `<p class="text-xs text-faint-theme italic py-2">Nessuna raccolta creata ancora. Crea una raccolta per organizzare risorse in sezioni e ordine di studio.</p>`
                        : `<div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            ${skill.collections.filter(c => resourceStatusFilter === 'all' || c.status === resourceStatusFilter).map(c => {
                                const allRids = c.sections.flatMap(sec => sec.resourceIds);
                                const totalInCol = allRids.length;
                                const doneInCol = allRids.filter(rid => skill.resources.find(r => r.id === rid)?.status === 'done').length;
                                return `
                                    <div onclick="openCollectionDetail('${c.id}')" class="surface-card rounded-2xl p-4 cursor-pointer flex items-start justify-between gap-3 group">
                                        <div class="min-w-0 flex-1">
                                            <div class="flex items-center gap-2 flex-wrap mb-1">
                                                <i class="ph ph-folder-open text-purple-300 text-lg shrink-0"></i>
                                                <h4 class="font-bold text-sm truncate group-hover:text-purple-200">${escapeHtml(c.title)}</h4>
                                                ${renderStatusSelectHtml('collection', skill.id, c.id, c.status)}
                                            </div>
                                            ${c.description ? `<p class="text-xs text-muted-theme line-clamp-2 mt-1">${escapeHtml(c.description)}</p>` : ''}
                                            <div class="text-[11px] text-faint-theme mt-2">${c.sections.length} sezion${c.sections.length === 1 ? 'e' : 'i'} · ${totalInCol} risors${totalInCol === 1 ? 'a' : 'e'}${totalInCol > 0 ? ` · ${doneInCol}/${totalInCol} completate` : ''}</div>
                                        </div>
                                        <div class="flex items-center gap-1 shrink-0" onclick="event.stopPropagation()">
                                            <button type="button" onclick="openCollectionModal('${c.id}')" class="p-1.5 text-faint-theme hover:text-indigo-400" title="Modifica raccolta"><i class="ph ph-pencil-simple text-sm"></i></button>
                                            <button type="button" onclick="deleteCollection('${skill.id}', '${c.id}')" class="p-1.5 text-faint-theme hover:text-rose-400" title="Elimina raccolta"><i class="ph ph-trash text-sm"></i></button>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>`}
                </div>

                <!-- Sezione Tutte le Risorse -->
                <div class="surface-panel rounded-3xl p-5 sm:p-6 space-y-5">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h3 class="text-base font-bold">Tutte le Risorse (${skill.resources.length})</h3>
                            <p class="text-xs text-faint-theme">Link, Video YouTube, PDF, Spartiti, Audio, Immagini, Libri, Snippet o File</p>
                        </div>
                        <button type="button" onclick="openResourceModal()" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5">
                            <i class="ph ph-plus-bold"></i> Aggiungi Risorsa
                        </button>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                        <div class="flex flex-wrap gap-1.5">
                            <button type="button" onclick="setResourceFormatFilter('all')"
                                    class="px-2.5 py-1 rounded-full text-xs font-semibold border ${resourceFormatFilter === 'all' ? 'bg-indigo-500/25 text-indigo-300 border-indigo-400/40' : 'surface-card text-muted-theme'}">
                                Tutti (${skill.resources.length})
                            </button>
                            ${Object.entries(RESOURCE_FORMATS).map(([key, meta]) => {
                                const count = skill.resources.filter(r => r.format === key).length;
                                if (count === 0 && resourceFormatFilter !== key) return '';
                                return `
                                    <button type="button" onclick="setResourceFormatFilter('${key}')"
                                            class="px-2.5 py-1 rounded-full text-xs font-semibold border flex items-center gap-1 ${resourceFormatFilter === key ? 'bg-indigo-500/25 text-indigo-300 border-indigo-400/40' : 'surface-card text-muted-theme'}">
                                        <i class="ph ${meta.icon}"></i> ${meta.label} (${count})
                                    </button>
                                `;
                            }).join('')}
                        </div>
                        <select onchange="setResourceStatusFilter(this.value)" class="field-input rounded-xl px-3 py-1.5 text-xs">
                            <option value="all" ${resourceStatusFilter === 'all' ? 'selected' : ''}>Tutti gli stati</option>
                            ${Object.entries(RESOURCE_STATUSES).map(([k, v]) => `<option value="${k}" ${resourceStatusFilter === k ? 'selected' : ''}>${v.label}</option>`).join('')}
                        </select>
                    </div>

                    ${filtered.length === 0
                        ? `<div class="text-center py-10 text-xs text-faint-theme">Nessuna risorsa trovata.</div>`
                        : `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            ${filtered.map(r => {
                                const fmt = RESOURCE_FORMATS[r.format] || RESOURCE_FORMATS.other;
                                const st = RESOURCE_STATUSES[r.status] || RESOURCE_STATUSES.todo;
                                const safeUrl = sanitizeUrl(r.url);
                                const ytId = extractYoutubeId(safeUrl);
                                const hasPreview = Boolean(r.fileId || ytId || r.content || (safeUrl && ['image', 'audio', 'video', 'pdf'].includes(r.format)));
                                const inCols = resCollectionNames[r.id] || [];
                                return `
                                    <div class="surface-card rounded-2xl p-4 flex flex-col justify-between gap-3 group">
                                        <div>
                                            <div class="flex items-center justify-between gap-2 mb-2">
                                                <div class="flex items-center gap-1.5 flex-wrap">
                                                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${fmt.badge}">
                                                        <i class="ph ${fmt.icon}"></i> ${fmt.label}
                                                    </span>
                                                    ${renderStatusSelectHtml('resource', skill.id, r.id, r.status)}
                                                </div>
                                                <div class="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                                                    <button type="button" onclick="toggleResourcePin('${skill.id}', '${r.id}')" class="p-1 ${r.pinned ? 'text-amber-400' : 'text-faint-theme hover:text-amber-300'}" title="Fissa">
                                                        <i class="ph ph-star${r.pinned ? '-fill' : ''} text-sm"></i>
                                                    </button>
                                                    <button type="button" onclick="openResourceModal('${r.id}')" class="p-1 text-faint-theme hover:text-indigo-400" title="Modifica">
                                                        <i class="ph ph-pencil-simple text-sm"></i>
                                                    </button>
                                                    <button type="button" onclick="deleteResource('${skill.id}', '${r.id}')" class="p-1 text-faint-theme hover:text-rose-400" title="Elimina">
                                                        <i class="ph ph-trash text-sm"></i>
                                                    </button>
                                                </div>
                                            </div>

                                            <h4 class="font-bold text-sm mb-1">${escapeHtml(r.title)}</h4>
                                            ${r.fileName ? `<div class="text-[11px] text-emerald-300 flex items-center gap-1 mb-1"><i class="ph ph-paperclip"></i> ${escapeHtml(r.fileName)} (${formatBytes(r.fileSize)})</div>` : ''}
                                            ${r.author || r.bookmark ? `<div class="text-[11px] text-indigo-300 mb-1">${escapeHtml(r.author)}${r.author && r.bookmark ? ' · ' : ''}${escapeHtml(r.bookmark)}</div>` : ''}
                                            ${r.notes ? `<p class="text-xs text-muted-theme line-clamp-2">${escapeHtml(r.notes)}</p>` : ''}
                                            ${r.tags.length > 0 ? `<div class="flex flex-wrap gap-1 mt-1.5">${r.tags.map(t => `<span class="px-1.5 py-0.5 rounded bg-white/5 text-[10px] text-faint-theme">#${escapeHtml(t)}</span>`).join('')}</div>` : ''}
                                            ${inCols.length > 0 ? `<div class="flex flex-wrap gap-1 mt-2">${inCols.map(cn => `<span class="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 text-[10px] font-semibold">🗂️ ${escapeHtml(cn)}</span>`).join('')}</div>` : ''}
                                        </div>

                                        <div class="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
                                            <div class="flex items-center gap-2">
                                                ${hasPreview ? `
                                                    <button type="button" onclick="openResourceViewer('${skill.id}', '${r.id}')"
                                                            class="px-3 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 text-xs font-semibold flex items-center gap-1">
                                                        <i class="ph ph-eye"></i> Apri
                                                    </button>
                                                ` : ''}
                                                ${safeUrl ? `
                                                    <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer"
                                                       class="px-3 py-1 rounded-lg surface-card text-xs font-semibold hover:text-indigo-300 flex items-center gap-1">
                                                        <i class="ph ph-arrow-square-out"></i> Link
                                                    </a>
                                                ` : ''}
                                            </div>
                                            ${r.content ? `
                                                <button type="button" onclick="copyResourceContent('${skill.id}', '${r.id}')" class="text-[11px] text-faint-theme hover:text-white flex items-center gap-1">
                                                    <i class="ph ph-copy"></i> Copia
                                                </button>
                                            ` : ''}
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>`}
                </div>
            </div>
        `;
    }

    function renderCollectionDetailView(el, skill, col) {
        const allRids = col.sections.flatMap(sec => sec.resourceIds);
        const doneCount = allRids.filter(rid => skill.resources.find(r => r.id === rid)?.status === 'done').length;

        el.innerHTML = `
            <div class="surface-panel rounded-3xl p-5 sm:p-6 space-y-5">
                <div class="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/10">
                    <div>
                        <button type="button" onclick="closeCollectionDetail()" class="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 mb-2">
                            <i class="ph ph-arrow-left"></i> Torna a Risorse &amp; Raccolte
                        </button>
                        <div class="flex items-center gap-2.5 flex-wrap">
                            <h3 class="text-xl font-bold flex items-center gap-2">
                                <i class="ph ph-folder-open text-purple-400"></i>
                                ${escapeHtml(col.title)}
                            </h3>
                            ${renderStatusSelectHtml('collection', skill.id, col.id, col.status)}
                            ${allRids.length > 0 ? `<span class="text-xs text-faint-theme">${doneCount}/${allRids.length} completate</span>` : ''}
                        </div>
                        ${col.description ? `<p class="text-xs text-muted-theme mt-1">${escapeHtml(col.description)}</p>` : ''}
                    </div>
                    <div class="flex items-center gap-2">
                        <button type="button" onclick="addCollectionSection('${skill.id}', '${col.id}')" class="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold">
                            + Nuova Sezione
                        </button>
                        <button type="button" onclick="openCollectionModal('${col.id}')" class="px-3 py-2 rounded-xl surface-card text-xs font-semibold">Modifica</button>
                    </div>
                </div>

                <div class="space-y-4">
                    ${col.sections.map((sec, sIdx) => {
                        const availableToAdd = skill.resources.filter(r => !sec.resourceIds.includes(r.id));
                        return `
                            <div class="surface-card rounded-2xl p-4 space-y-3">
                                <div class="flex flex-wrap items-center justify-between gap-2">
                                    <div class="flex items-center gap-2">
                                        <span class="text-xs font-bold text-purple-300">#${sIdx + 1}</span>
                                        <input type="text" value="${escapeHtml(sec.title)}"
                                               onchange="renameCollectionSection('${skill.id}', '${col.id}', '${sec.id}', this.value)"
                                               class="bg-transparent text-sm font-bold focus:outline-none">
                                    </div>
                                    <div class="flex items-center gap-1">
                                        <button type="button" onclick="moveCollectionSection('${skill.id}', '${col.id}', ${sIdx}, -1)" ${sIdx === 0 ? 'disabled' : ''} class="p-1 text-faint-theme hover:text-white disabled:opacity-30"><i class="ph ph-arrow-up text-xs"></i></button>
                                        <button type="button" onclick="moveCollectionSection('${skill.id}', '${col.id}', ${sIdx}, 1)" ${sIdx === col.sections.length - 1 ? 'disabled' : ''} class="p-1 text-faint-theme hover:text-white disabled:opacity-30"><i class="ph ph-arrow-down text-xs"></i></button>
                                        ${col.sections.length > 1 ? `<button type="button" onclick="deleteCollectionSection('${skill.id}', '${col.id}', '${sec.id}')" class="p-1 text-faint-theme hover:text-rose-400"><i class="ph ph-trash text-xs"></i></button>` : ''}
                                    </div>
                                </div>

                                <!-- Resources in this Section -->
                                ${sec.resourceIds.length === 0
                                    ? `<p class="text-xs text-faint-theme italic">Nessuna risorsa in questa sezione.</p>`
                                    : `<div class="space-y-2">
                                        ${sec.resourceIds.map((rid, rIdx) => {
                                            const r = skill.resources.find(item => item.id === rid);
                                            if (!r) return '';
                                            const fmt = RESOURCE_FORMATS[r.format] || RESOURCE_FORMATS.other;
                                            return `
                                                <div class="rounded-xl bg-black/25 border border-white/10 px-3 py-2 flex items-center justify-between gap-2">
                                                    <div class="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer" onclick="openTaggedRef('${skill.id}', 'resource', '${r.id}')">
                                                        <span class="text-[11px] font-bold text-faint-theme">${rIdx + 1}.</span>
                                                        <i class="ph ${fmt.icon} text-indigo-300 shrink-0"></i>
                                                        <span class="text-xs sm:text-sm font-medium truncate hover:text-indigo-300 ${r.status === 'done' ? 'line-through opacity-65' : ''}">${escapeHtml(r.title)}</span>
                                                    </div>
                                                    <div class="flex items-center gap-1.5 shrink-0">
                                                        ${renderStatusSelectHtml('resource', skill.id, r.id, r.status)}
                                                        <button type="button" onclick="moveResourceInSection('${skill.id}', '${col.id}', '${sec.id}', ${rIdx}, -1)" ${rIdx === 0 ? 'disabled' : ''} class="p-1 text-faint-theme hover:text-white disabled:opacity-30"><i class="ph ph-arrow-up text-xs"></i></button>
                                                        <button type="button" onclick="moveResourceInSection('${skill.id}', '${col.id}', '${sec.id}', ${rIdx}, 1)" ${rIdx === sec.resourceIds.length - 1 ? 'disabled' : ''} class="p-1 text-faint-theme hover:text-white disabled:opacity-30"><i class="ph ph-arrow-down text-xs"></i></button>
                                                        <button type="button" onclick="removeResourceFromSection('${skill.id}', '${col.id}', '${sec.id}', '${r.id}')" class="p-1 text-faint-theme hover:text-rose-400" title="Rimuovi dalla sezione"><i class="ph ph-x text-xs"></i></button>
                                                    </div>
                                                </div>
                                            `;
                                        }).join('')}
                                    </div>`}

                                <!-- Add Resource to Section -->
                                <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-white/5">
                                    ${availableToAdd.length > 0 ? `
                                        <select onchange="if(this.value){ addResourceToSection('${skill.id}', '${col.id}', '${sec.id}', this.value); this.value=''; }"
                                                class="field-input rounded-xl px-3 py-1.5 text-xs flex-1 min-w-[180px]">
                                            <option value="">+ Collega risorsa esistente...</option>
                                            ${availableToAdd.map(r => `<option value="${r.id}" class="bg-slate-900 text-white">${escapeHtml(r.title)}</option>`).join('')}
                                        </select>
                                    ` : ''}
                                    <button type="button" onclick="openResourceModal(null, '${col.id}', '${sec.id}')"
                                            class="px-3 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 text-xs font-semibold">
                                        + Crea nuova risorsa qui
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }

    // --- COLLECTION ACTIONS ---
    window.openCollectionDetail = function (colId) {
        selectedCollectionId = colId;
        renderMainWorkspace();
    };

    window.closeCollectionDetail = function () {
        selectedCollectionId = null;
        renderMainWorkspace();
    };

    window.openCollectionModal = function (colId = null) {
        editingCollectionId = colId;
        const form = document.getElementById('collectionForm');
        const modal = document.getElementById('collectionModal');
        if (!form || !modal) {
            showToast('Ricarica la pagina (Ctrl+F5) per aggiornare l\'interfaccia.', 'warning');
            return;
        }
        form.reset();
        const skill = appData.skills.find(s => s.id === selectedSkillId);
        const statusEl = document.getElementById('colStatus');
        if (colId && skill) {
            const c = skill.collections.find(item => item.id === colId);
            if (c) {
                document.getElementById('collectionModalTitle').textContent = 'Modifica Raccolta';
                document.getElementById('colTitle').value = c.title;
                if (statusEl) statusEl.value = c.status || 'todo';
                document.getElementById('colDesc').value = c.description;
            }
        } else {
            document.getElementById('collectionModalTitle').textContent = 'Nuova Raccolta di Risorse';
            if (statusEl) statusEl.value = 'todo';
        }
        openModal('collectionModal');
        setTimeout(() => document.getElementById('colTitle')?.focus(), 100);
    };

    document.getElementById('collectionForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const skill = appData.skills.find(s => s.id === selectedSkillId);
        if (!skill) return;
        const title = document.getElementById('colTitle')?.value.trim() || '';
        const status = document.getElementById('colStatus')?.value || 'todo';
        const desc = document.getElementById('colDesc')?.value.trim() || '';
        if (!title) return;

        if (editingCollectionId) {
            const col = skill.collections.find(c => c.id === editingCollectionId);
            if (col) { col.title = title; col.status = status; col.description = desc; }
            showToast('Raccolta aggiornata!', 'success');
        } else {
            const newCol = {
                id: uid('col'),
                title,
                status,
                description: desc,
                sections: [{ id: uid('sec'), title: 'Sezione 1', resourceIds: [] }]
            };
            skill.collections.unshift(newCol);
            selectedCollectionId = newCol.id;
            showToast('Raccolta creata!', 'success');
        }
        saveData();
        closeModal('collectionModal');
        renderAll();
    });

    window.setCollectionStatus = function (skillId, colId, status) {
        const s = appData.skills.find(item => item.id === skillId);
        const c = s?.collections.find(item => item.id === colId);
        if (!c || !RESOURCE_STATUSES[status]) return;
        c.status = status;
        saveData();
        renderMainWorkspace();
    };

    window.deleteCollection = function (skillId, colId) {
        const s = appData.skills.find(item => item.id === skillId);
        const c = s?.collections.find(item => item.id === colId);
        if (!s || !c) return;
        requestConfirm('Elimina Raccolta', `Vuoi eliminare la raccolta "${c.title}"? Le risorse al suo interno resteranno nella libreria.`, () => {
            s.collections = s.collections.filter(item => item.id !== colId);
            if (selectedCollectionId === colId) selectedCollectionId = null;
            saveData();
            renderAll();
        });
    };

    window.addCollectionSection = function (skillId, colId) {
        const s = appData.skills.find(item => item.id === skillId);
        const c = s?.collections.find(item => item.id === colId);
        if (!c) return;
        c.sections.push({ id: uid('sec'), title: `Sezione ${c.sections.length + 1}`, resourceIds: [] });
        saveData();
        renderMainWorkspace();
    };

    window.renameCollectionSection = function (skillId, colId, secId, title) {
        const s = appData.skills.find(item => item.id === skillId);
        const c = s?.collections.find(item => item.id === colId);
        const sec = c?.sections.find(item => item.id === secId);
        if (!sec) return;
        sec.title = title.trim() || 'Sezione';
        saveData();
    };

    window.moveCollectionSection = function (skillId, colId, idx, dir) {
        const s = appData.skills.find(item => item.id === skillId);
        const c = s?.collections.find(item => item.id === colId);
        if (!c) return;
        const target = idx + dir;
        if (target < 0 || target >= c.sections.length) return;
        [c.sections[idx], c.sections[target]] = [c.sections[target], c.sections[idx]];
        saveData();
        renderMainWorkspace();
    };

    window.deleteCollectionSection = function (skillId, colId, secId) {
        const s = appData.skills.find(item => item.id === skillId);
        const c = s?.collections.find(item => item.id === colId);
        if (!c || c.sections.length <= 1) return;
        c.sections = c.sections.filter(sec => sec.id !== secId);
        saveData();
        renderMainWorkspace();
    };

    window.addResourceToSection = function (skillId, colId, secId, resId) {
        const s = appData.skills.find(item => item.id === skillId);
        const c = s?.collections.find(item => item.id === colId);
        const sec = c?.sections.find(item => item.id === secId);
        if (!sec || sec.resourceIds.includes(resId)) return;
        sec.resourceIds.push(resId);
        saveData();
        renderMainWorkspace();
    };

    window.moveResourceInSection = function (skillId, colId, secId, idx, dir) {
        const s = appData.skills.find(item => item.id === skillId);
        const c = s?.collections.find(item => item.id === colId);
        const sec = c?.sections.find(item => item.id === secId);
        if (!sec) return;
        const target = idx + dir;
        if (target < 0 || target >= sec.resourceIds.length) return;
        [sec.resourceIds[idx], sec.resourceIds[target]] = [sec.resourceIds[target], sec.resourceIds[idx]];
        saveData();
        renderMainWorkspace();
    };

    window.removeResourceFromSection = function (skillId, colId, secId, resId) {
        const s = appData.skills.find(item => item.id === skillId);
        const c = s?.collections.find(item => item.id === colId);
        const sec = c?.sections.find(item => item.id === secId);
        if (!sec) return;
        sec.resourceIds = sec.resourceIds.filter(id => id !== resId);
        saveData();
        renderMainWorkspace();
    };

    // --- TAB 3: PERCORSO & STRUMENTI ---
    function renderRoadmapAndToolkitTab(el, skill) {
        const done = skill.milestones.filter(m => m.done).length;
        el.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div class="lg:col-span-6 surface-panel rounded-3xl p-5 space-y-4">
                    <div class="flex items-center justify-between">
                        <div>
                            <h3 class="text-base font-bold">Tappe del Percorso</h3>
                            <p class="text-xs text-faint-theme">${done} di ${skill.milestones.length} completate</p>
                        </div>
                        <label class="flex items-center gap-1.5 text-[11px] text-muted-theme cursor-pointer">
                            <input type="checkbox" ${skill.autoProgress ? 'checked' : ''} onchange="toggleAutoProgress('${skill.id}', this.checked)" class="rounded">
                            Auto %
                        </label>
                    </div>

                    <form onsubmit="addMilestone(event, '${skill.id}')" class="flex gap-2">
                        <input type="text" id="newMilestoneTitle" required placeholder="Aggiungi tappa o argomento..." class="flex-1 field-input rounded-xl px-3.5 py-2 text-sm">
                        <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shrink-0">+</button>
                    </form>

                    ${skill.milestones.length === 0
                        ? `<p class="text-xs text-faint-theme italic py-4 text-center">Nessuna tappa definita.</p>`
                        : `<div class="space-y-2">
                            ${skill.milestones.map(m => `
                                <div class="surface-card rounded-xl px-3.5 py-2.5 flex items-center gap-3">
                                    <input type="checkbox" ${m.done ? 'checked' : ''} onchange="toggleMilestone('${skill.id}', '${m.id}')" class="w-4 h-4 rounded accent-indigo-500 cursor-pointer shrink-0">
                                    <span class="flex-1 text-sm ${m.done ? 'line-through text-faint-theme' : ''}">${escapeHtml(m.title)}</span>
                                    <button type="button" onclick="deleteMilestone('${skill.id}', '${m.id}')" class="p-1 text-faint-theme hover:text-rose-400"><i class="ph ph-trash text-sm"></i></button>
                                </div>
                            `).join('')}
                        </div>`}
                </div>

                <div class="lg:col-span-6 space-y-5">
                    <div class="surface-panel rounded-3xl p-5 space-y-3">
                        <h3 class="text-base font-bold">Strumenti &amp; Cose Necessarie</h3>
                        <form onsubmit="addToolkitItem(event, '${skill.id}')" class="flex gap-2">
                            <input type="text" id="newTkName" required placeholder="Attrezzatura, software, account..." class="flex-1 field-input rounded-xl px-3 py-2 text-sm">
                            <select id="newTkStatus" class="field-input rounded-xl px-2.5 py-2 text-xs">
                                <option value="ready">✅ Pronto</option>
                                <option value="needed">🛒 Serve</option>
                                <option value="setup">⚙️ Settare</option>
                            </select>
                            <button type="submit" class="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">+</button>
                        </form>
                        ${skill.toolkit.length === 0
                            ? `<p class="text-xs text-faint-theme italic py-2">Nessuno strumento inserito.</p>`
                            : `<div class="space-y-1.5">
                                ${skill.toolkit.map(t => {
                                    const st = TOOLKIT_STATUSES[t.status] || TOOLKIT_STATUSES.needed;
                                    return `
                                        <div class="surface-card rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                                            <span class="text-sm truncate">${escapeHtml(t.name)}</span>
                                            <div class="flex items-center gap-1.5 shrink-0">
                                                <button type="button" onclick="cycleToolkitStatus('${skill.id}', '${t.id}')" class="px-2 py-0.5 rounded-full text-[10px] font-semibold border ${st.cls}">${st.label}</button>
                                                <button type="button" onclick="deleteToolkitItem('${skill.id}', '${t.id}')" class="p-1 text-faint-theme hover:text-rose-400"><i class="ph ph-trash text-sm"></i></button>
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>`}
                    </div>

                    <div class="surface-panel rounded-3xl p-5 space-y-3">
                        <h3 class="text-base font-bold">Domande Aperte &amp; Approfondimenti</h3>
                        <form onsubmit="addQuestion(event, '${skill.id}')" class="flex gap-2">
                            <input type="text" id="newQuestionText" required placeholder="Cosa vuoi approfondire o chiedere?" class="flex-1 field-input rounded-xl px-3 py-2 text-sm">
                            <button type="submit" class="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">+</button>
                        </form>
                        ${skill.questions.length === 0
                            ? `<p class="text-xs text-faint-theme italic py-2">Nessuna domanda aperta.</p>`
                            : `<div class="space-y-2 max-h-60 overflow-y-auto pr-1">
                                ${skill.questions.map(q => `
                                    <div class="surface-card rounded-xl p-3 space-y-1.5">
                                        <div class="flex items-start gap-2">
                                            <input type="checkbox" ${q.resolved ? 'checked' : ''} onchange="toggleQuestion('${skill.id}', '${q.id}')" class="mt-0.5 accent-emerald-500 cursor-pointer">
                                            <span class="flex-1 text-xs font-semibold ${q.resolved ? 'line-through text-faint-theme' : ''}">${escapeHtml(q.text)}</span>
                                            <button type="button" onclick="deleteQuestion('${skill.id}', '${q.id}')" class="text-faint-theme hover:text-rose-400"><i class="ph ph-trash text-sm"></i></button>
                                        </div>
                                        <input type="text" value="${escapeHtml(q.answer)}" placeholder="Risposta o soluzione..."
                                               onchange="updateQuestionAnswer('${skill.id}', '${q.id}', this.value)"
                                               class="w-full bg-black/20 rounded-lg px-2.5 py-1 text-[11px] text-muted-theme focus:outline-none">
                                    </div>
                                `).join('')}
                            </div>`}
                    </div>
                </div>
            </div>
        `;
    }

    // --- TAB 4: PRATICA & SESSIONI ---
    function renderPracticeTab(el, skill) {
        const totalMins = skill.sessions.reduce((a, b) => a + b.minutes, 0);
        const isThisTimer = timerState.skillId === skill.id;
        const displaySeconds = isThisTimer ? timerState.seconds : 0;

        el.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div class="lg:col-span-5 surface-panel rounded-3xl p-6 text-center space-y-4">
                    <div class="text-xs font-bold uppercase tracking-wider text-faint-theme">Timer di Pratica</div>
                    <div id="practiceTimerDisplay" class="text-4xl font-extrabold font-mono text-indigo-300">
                        ${formatTimerClock(displaySeconds)}
                    </div>
                    <div class="flex items-center justify-center gap-2">
                        ${timerState.running && isThisTimer
                            ? `<button type="button" onclick="pausePracticeTimer()" class="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold">Pausa</button>`
                            : `<button type="button" onclick="startPracticeTimer('${skill.id}')" class="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">Avvia</button>`}
                        <button type="button" onclick="resetPracticeTimer()" class="px-3 py-2 rounded-xl surface-card text-xs font-semibold">Reset</button>
                        <button type="button" onclick="finishPracticeTimer()" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Salva</button>
                    </div>
                    <div class="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-faint-theme">
                        <span>Totale: <strong class="text-white">${formatDuration(totalMins)}</strong></span>
                        <button type="button" onclick="openPracticeModal()" class="text-indigo-400 hover:text-indigo-300 font-semibold">+ Registra manuale</button>
                    </div>
                </div>

                <div class="lg:col-span-7 surface-panel rounded-3xl p-5 sm:p-6">
                    <h3 class="text-base font-bold mb-4">Diario Sessioni (${skill.sessions.length})</h3>
                    ${skill.sessions.length === 0
                        ? `<p class="text-xs text-faint-theme italic py-8 text-center">Nessuna sessione registrata.</p>`
                        : `<div class="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                            ${[...skill.sessions].sort((a, b) => b.date.localeCompare(a.date)).map(s => `
                                <div class="surface-card rounded-2xl p-3.5 flex items-start justify-between gap-3">
                                    <div class="min-w-0">
                                        <div class="flex items-center gap-2 text-xs">
                                            <span class="font-bold text-emerald-400">${s.minutes} min</span>
                                            <span class="text-faint-theme">${escapeHtml(s.date)}</span>
                                            <span>${'⭐'.repeat(s.rating)}</span>
                                        </div>
                                        <div class="text-sm font-semibold mt-0.5">${escapeHtml(s.topic)}</div>
                                        ${s.notes ? `<p class="text-xs text-muted-theme mt-1">${escapeHtml(s.notes)}</p>` : ''}
                                    </div>
                                    <button type="button" onclick="deletePracticeSession('${skill.id}', '${s.id}')" class="p-1 text-faint-theme hover:text-rose-400 shrink-0"><i class="ph ph-trash text-base"></i></button>
                                </div>
                            `).join('')}
                        </div>`}
                </div>
            </div>
        `;
    }

    // --- SKILL CRUD ---
    window.openSkillModal = function (skillId = null) {
        editingSkillId = skillId;
        const form = document.getElementById('skillForm');
        form.reset();

        if (skillId) {
            const s = appData.skills.find(item => item.id === skillId);
            if (s) {
                document.getElementById('skillModalTitle').textContent = 'Modifica Skill';
                document.getElementById('skillEmoji').value = s.emoji;
                document.getElementById('skillTitle').value = s.title;
                populateSkillTaxonomySelects(s.category, s.level);
                document.getElementById('skillColor').value = s.color;
                document.getElementById('skillProgress').value = s.progress;
                document.getElementById('skillGoal').value = s.goal;
                document.getElementById('skillFocus').value = s.focus;
            }
        } else {
            document.getElementById('skillModalTitle').textContent = 'Nuova Skill';
            document.getElementById('skillEmoji').value = '🎯';
            document.getElementById('skillProgress').value = 10;
            populateSkillTaxonomySelects(appData.categories[0], appData.levels[0]);
        }
        openModal('skillModal');
        setTimeout(() => document.getElementById('skillTitle').focus(), 100);
    };

    document.getElementById('skillForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const payload = {
            emoji: document.getElementById('skillEmoji').value.trim() || '🎯',
            title: document.getElementById('skillTitle').value.trim(),
            category: document.getElementById('skillCategory').value || 'Altro',
            level: document.getElementById('skillLevel').value || 'Principiante',
            color: document.getElementById('skillColor').value,
            progress: Math.max(0, Math.min(100, Number(document.getElementById('skillProgress').value) || 0)),
            goal: document.getElementById('skillGoal').value.trim(),
            focus: document.getElementById('skillFocus').value.trim(),
            updatedAt: new Date().toISOString()
        };

        if (editingSkillId) {
            appData.skills = appData.skills.map(s => s.id === editingSkillId ? normalizeSkill({ ...s, ...payload }) : s);
            showToast('Skill aggiornata!', 'success');
        } else {
            const newSkill = normalizeSkill({ id: uid('skill'), ...payload });
            appData.skills.unshift(newSkill);
            selectedSkillId = newSkill.id;
            activeTab = 'notes';
            showToast('Nuova skill creata!', 'success');
        }

        saveData();
        closeModal('skillModal');
        renderAll();
    });

    window.deleteSkill = function (skillId) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        requestConfirm('Elimina Skill', `Vuoi eliminare "${s.title}" con tutti i suoi appunti e risorse?`, () => {
            s.resources.forEach(r => { if (r.fileId) deleteFileFromIDB(r.fileId); });
            appData.skills = appData.skills.filter(item => item.id !== skillId);
            if (selectedSkillId === skillId) selectedSkillId = null;
            saveData();
            renderAll();
            showToast('Skill eliminata.', 'info');
        });
    };

    window.updateSkillFocus = function (skillId, focus) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        s.focus = focus.trim();
        s.updatedAt = new Date().toISOString();
        saveData();
    };

    window.toggleAutoProgress = function (skillId, checked) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        s.autoProgress = checked;
        if (checked && s.milestones.length > 0) {
            s.progress = Math.round((s.milestones.filter(m => m.done).length / s.milestones.length) * 100);
        }
        saveData();
        renderAll();
    };

    // --- MILESTONES ---
    window.addMilestone = function (e, skillId) {
        e.preventDefault();
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        const titleEl = document.getElementById('newMilestoneTitle');
        const title = titleEl.value.trim();
        if (!title) return;
        s.milestones.push({ id: uid('ms'), title, phase: '', done: false });
        recalcSkillProgress(s);
        saveData();
        renderAll();
    };

    window.toggleMilestone = function (skillId, msId) {
        const s = appData.skills.find(item => item.id === skillId);
        const m = s?.milestones.find(item => item.id === msId);
        if (!m) return;
        m.done = !m.done;
        recalcSkillProgress(s);
        saveData();
        renderAll();
    };

    window.deleteMilestone = function (skillId, msId) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        s.milestones = s.milestones.filter(item => item.id !== msId);
        recalcSkillProgress(s);
        saveData();
        renderAll();
    };

    function recalcSkillProgress(skill) {
        if (skill.autoProgress && skill.milestones.length > 0) {
            skill.progress = Math.round((skill.milestones.filter(m => m.done).length / skill.milestones.length) * 100);
        }
    }

    // --- NOTES ACTIONS ---
    window.selectSkillNote = function (noteId) {
        selectedNoteId = noteId;
        renderMainWorkspace();
    };

    window.createNote = function (skillId) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        const note = {
            id: uid('note'),
            title: 'Nuovo Appunto',
            content: '',
            contentHtml: '<p><br></p>',
            tags: [],
            pinned: false,
            updatedAt: new Date().toISOString()
        };
        s.notes.unshift(note);
        selectedNoteId = note.id;
        saveData();
        renderMainWorkspace();
        setTimeout(() => document.getElementById('obsidianNoteEditor')?.focus(), 50);
    };

    window.updateNoteTitle = function (skillId, noteId, title) {
        const s = appData.skills.find(item => item.id === skillId);
        const n = s?.notes.find(item => item.id === noteId);
        if (!n) return;
        n.title = title.trim() || 'Appunto senza titolo';
        n.updatedAt = new Date().toISOString();
        saveData();
        renderMainWorkspace();
    };

    window.updateNoteTags = function (skillId, noteId, rawTags) {
        const s = appData.skills.find(item => item.id === skillId);
        const n = s?.notes.find(item => item.id === noteId);
        if (!n) return;
        n.tags = rawTags.split(',').map(t => t.trim()).filter(Boolean);
        n.updatedAt = new Date().toISOString();
        saveData();
    };

    window.toggleNotePin = function (skillId, noteId) {
        const s = appData.skills.find(item => item.id === skillId);
        const n = s?.notes.find(item => item.id === noteId);
        if (!n) return;
        n.pinned = !n.pinned;
        saveData();
        renderMainWorkspace();
    };

    window.deleteNote = function (skillId, noteId) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        requestConfirm('Elimina Appunto', 'Vuoi eliminare questo appunto?', () => {
            s.notes = s.notes.filter(n => n.id !== noteId);
            if (selectedNoteId === noteId) selectedNoteId = null;
            saveData();
            renderMainWorkspace();
        });
    };

    // --- RESOURCES ---
    window.setResourceFormatFilter = function (fmt) { resourceFormatFilter = fmt; renderMainWorkspace(); };
    window.setResourceStatusFilter = function (st) { resourceStatusFilter = st; renderMainWorkspace(); };

    window.setResourceStatus = function (skillId, resId, status) {
        const s = appData.skills.find(item => item.id === skillId);
        const r = s?.resources.find(item => item.id === resId);
        if (!r || !RESOURCE_STATUSES[status]) return;
        r.status = status;
        saveData();
        renderMainWorkspace();
    };

    window.onResourceFormatChange = function () {
        const fmt = document.getElementById('resFormat').value;
        document.getElementById('resBookFields').classList.toggle('hidden', fmt !== 'book');
        document.getElementById('resSnippetField').classList.toggle('hidden', !['snippet', 'other'].includes(fmt));
    };

    function detectFormatFromFile(file) {
        const type = (file.type || '').toLowerCase();
        const name = (file.name || '').toLowerCase();
        if (type.includes('pdf') || name.endsWith('.pdf')) return 'pdf';
        if (type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac)$/.test(name)) return 'audio';
        if (type.startsWith('video/') || /\.(mp4|webm|mov|mkv)$/.test(name)) return 'video';
        if (type.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/.test(name)) return 'image';
        if (type.startsWith('text/') || /\.(txt|md|json|js|py|html|css|csv)$/.test(name)) return 'snippet';
        return 'other';
    }

    function applyPendingFileUI() {
        const badge = document.getElementById('resAttachedFileBadge');
        if (pendingFilePayload && (pendingFilePayload.fileObj || pendingFilePayload.fileName) && !pendingFilePayload.cleared) {
            badge.classList.remove('hidden');
            document.getElementById('resAttachedFileName').textContent = pendingFilePayload.fileName;
            document.getElementById('resAttachedFileSize').textContent = `(${formatBytes(pendingFilePayload.fileSize)})`;
        } else {
            badge.classList.add('hidden');
        }
    }

    window.handleResourceFileSelect = function (event) {
        const file = event.target.files?.[0];
        if (file) setChosenResourceFile(file);
    };

    function setChosenResourceFile(file) {
        pendingFilePayload = {
            fileObj: file,
            fileId: uid('file'),
            fileName: file.name,
            fileType: file.type || 'application/octet-stream',
            fileSize: file.size,
            cleared: false
        };
        const titleInput = document.getElementById('resTitle');
        if (!titleInput.value.trim()) titleInput.value = file.name.replace(/\.[^.]+$/, '');
        document.getElementById('resFormat').value = detectFormatFromFile(file);
        onResourceFormatChange();
        applyPendingFileUI();
    }

    window.clearPendingFile = function () {
        if (pendingFilePayload) pendingFilePayload = { ...pendingFilePayload, fileObj: null, cleared: true };
        document.getElementById('resFileInput').value = '';
        applyPendingFileUI();
    };

    const dropzone = document.getElementById('resDropzone');
    ['dragenter', 'dragover'].forEach(ev => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.add('dropzone-active'); }));
    ['dragleave', 'drop'].forEach(ev => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.remove('dropzone-active'); }));
    dropzone.addEventListener('drop', (e) => {
        const file = e.dataTransfer?.files?.[0];
        if (file) setChosenResourceFile(file);
    });

    document.getElementById('resUrl')?.addEventListener('input', (e) => {
        const fmtEl = document.getElementById('resFormat');
        if (fmtEl && fmtEl.value === 'link' && extractYoutubeId(e.target.value)) {
            fmtEl.value = 'video';
            onResourceFormatChange();
        }
    });

    window.openResourceModal = function (resId = null, colId = null, secId = null) {
        editingResourceId = resId;
        targetCollectionSection = (colId && secId) ? { collectionId: colId, sectionId: secId } : null;
        pendingFilePayload = null;
        document.getElementById('resourceForm').reset();

        const skill = appData.skills.find(s => s.id === selectedSkillId);
        if (resId && skill) {
            const r = skill.resources.find(item => item.id === resId);
            if (r) {
                document.getElementById('resourceModalTitle').textContent = 'Modifica Risorsa';
                document.getElementById('resTitle').value = r.title;
                document.getElementById('resFormat').value = r.format;
                document.getElementById('resStatus').value = r.status;
                document.getElementById('resTags').value = r.tags.join(', ');
                document.getElementById('resUrl').value = r.url;
                document.getElementById('resAuthor').value = r.author;
                document.getElementById('resBookmark').value = r.bookmark;
                document.getElementById('resContent').value = r.content;
                document.getElementById('resNotes').value = r.notes;
                if (r.fileId) {
                    pendingFilePayload = { fileObj: null, fileId: r.fileId, fileName: r.fileName, fileType: r.fileType, fileSize: r.fileSize, cleared: false };
                }
            }
        } else {
            document.getElementById('resourceModalTitle').textContent = 'Nuova Risorsa di Apprendimento';
        }
        onResourceFormatChange();
        applyPendingFileUI();
        openModal('resourceModal');
    };

    document.getElementById('resourceForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const skill = appData.skills.find(s => s.id === selectedSkillId);
        if (!skill) return;

        let fileMeta = { fileId: '', fileName: '', fileType: '', fileSize: 0 };
        const existing = editingResourceId ? skill.resources.find(r => r.id === editingResourceId) : null;

        if (pendingFilePayload && !pendingFilePayload.cleared) {
            if (pendingFilePayload.fileObj) {
                try {
                    await saveFileToIDB(pendingFilePayload.fileId, pendingFilePayload.fileObj);
                    if (existing?.fileId && existing.fileId !== pendingFilePayload.fileId) deleteFileFromIDB(existing.fileId);
                    if (pendingFilePayload.fileSize < 120000 && /\.(txt|md|json|csv)$/i.test(pendingFilePayload.fileName) && !document.getElementById('resContent').value.trim()) {
                        document.getElementById('resContent').value = await pendingFilePayload.fileObj.text();
                    }
                } catch (err) {
                    console.error('File save error:', err);
                    showToast('Errore salvataggio file locale.', 'error');
                    return;
                }
            }
            fileMeta = {
                fileId: pendingFilePayload.fileId,
                fileName: pendingFilePayload.fileName,
                fileType: pendingFilePayload.fileType,
                fileSize: pendingFilePayload.fileSize
            };
        } else if (pendingFilePayload?.cleared && existing?.fileId) {
            deleteFileFromIDB(existing.fileId);
        }

        const resData = {
            id: editingResourceId || uid('res'),
            title: document.getElementById('resTitle').value.trim(),
            format: document.getElementById('resFormat').value,
            status: document.getElementById('resStatus').value,
            pinned: existing ? existing.pinned : false,
            tags: document.getElementById('resTags').value.split(',').map(t => t.trim()).filter(Boolean),
            url: document.getElementById('resUrl').value.trim(),
            ...fileMeta,
            author: document.getElementById('resAuthor').value.trim(),
            bookmark: document.getElementById('resBookmark').value.trim(),
            content: document.getElementById('resContent').value,
            notes: document.getElementById('resNotes').value.trim(),
            createdAt: existing ? existing.createdAt : new Date().toISOString()
        };

        if (editingResourceId) {
            skill.resources = skill.resources.map(r => r.id === editingResourceId ? resData : r);
            showToast('Risorsa aggiornata!', 'success');
        } else {
            skill.resources.unshift(resData);
            if (targetCollectionSection) {
                const col = skill.collections.find(c => c.id === targetCollectionSection.collectionId);
                const sec = col?.sections.find(s => s.id === targetCollectionSection.sectionId);
                if (sec && !sec.resourceIds.includes(resData.id)) sec.resourceIds.push(resData.id);
            }
            showToast('Risorsa aggiunta!', 'success');
        }

        targetCollectionSection = null;
        saveData();
        closeModal('resourceModal');
        renderAll();
    });

    window.toggleResourcePin = function (skillId, resId) {
        const s = appData.skills.find(item => item.id === skillId);
        const r = s?.resources.find(item => item.id === resId);
        if (!r) return;
        r.pinned = !r.pinned;
        saveData();
        renderMainWorkspace();
    };

    window.deleteResource = function (skillId, resId) {
        const s = appData.skills.find(item => item.id === skillId);
        const r = s?.resources.find(item => item.id === resId);
        if (!s || !r) return;
        requestConfirm('Elimina Risorsa', `Vuoi eliminare "${r.title}"?`, () => {
            if (r.fileId) deleteFileFromIDB(r.fileId);
            s.resources = s.resources.filter(item => item.id !== resId);
            s.collections.forEach(c => c.sections.forEach(sec => {
                sec.resourceIds = sec.resourceIds.filter(id => id !== resId);
            }));
            saveData();
            renderAll();
        });
    };

    window.copyResourceContent = async function (skillId, resId) {
        const s = appData.skills.find(item => item.id === skillId);
        const r = s?.resources.find(item => item.id === resId);
        if (!r?.content) return;
        try {
            await navigator.clipboard.writeText(r.content);
            showToast('Contenuto copiato!', 'success');
        } catch {
            showToast('Impossibile copiare automaticamente.', 'warning');
        }
    };

    let viewerActiveRef = null;

    window.onViewerStatusChange = function (status) {
        if (!viewerActiveRef) return;
        setResourceStatus(viewerActiveRef.skillId, viewerActiveRef.resId, status);
        showToast(`Stato aggiornato: ${RESOURCE_STATUSES[status]?.label || status}`, 'info');
    };

    window.openResourceViewer = async function (skillId, resId) {
        const s = appData.skills.find(item => item.id === skillId);
        const r = s?.resources.find(item => item.id === resId);
        if (!r) return;

        viewerActiveRef = { skillId, resId };
        if (activeObjectUrl) { URL.revokeObjectURL(activeObjectUrl); activeObjectUrl = null; }

        const body = document.getElementById('viewerBody');
        const extBtn = document.getElementById('viewerExternalBtn');
        const statusSel = document.getElementById('viewerStatusSelect');
        if (statusSel) statusSel.value = r.status || 'todo';
        document.getElementById('viewerTitle').textContent = r.title;
        document.getElementById('viewerMeta').textContent = `${RESOURCE_FORMATS[r.format]?.label || r.format}${r.fileName ? ` · ${r.fileName}` : ''}`;
        extBtn.classList.add('hidden');
        body.innerHTML = `<div class="py-12 text-center text-xs text-faint-theme">Caricamento...</div>`;
        openModal('viewerModal');

        const safeUrl = sanitizeUrl(r.url);
        const ytId = extractYoutubeId(safeUrl);

        if (r.fileId) {
            try {
                const record = await getFileFromIDB(r.fileId);
                if (!record || !record.blob) {
                    body.innerHTML = `<div class="p-6 text-center text-sm text-amber-300">File locale non trovato in questo browser.</div>`;
                    return;
                }
                activeObjectUrl = URL.createObjectURL(record.blob);
                extBtn.href = activeObjectUrl;
                extBtn.download = record.name || r.fileName || 'risorsa';
                extBtn.classList.remove('hidden');

                const mime = (record.type || r.fileType || '').toLowerCase();
                if (mime.includes('pdf') || r.format === 'pdf') body.innerHTML = `<iframe src="${activeObjectUrl}" class="w-full h-[70vh] rounded-2xl border border-white/10 bg-white"></iframe>`;
                else if (mime.startsWith('image/') || r.format === 'image') body.innerHTML = `<div class="flex justify-center"><img src="${activeObjectUrl}" alt="${escapeHtml(r.title)}" class="max-h-[70vh] rounded-2xl object-contain"></div>`;
                else if (mime.startsWith('audio/') || r.format === 'audio') body.innerHTML = `<div class="p-8 surface-card rounded-2xl text-center space-y-4"><i class="ph ph-music-notes text-5xl text-purple-400"></i><audio controls autoplay class="w-full" src="${activeObjectUrl}"></audio></div>`;
                else if (mime.startsWith('video/') || r.format === 'video') body.innerHTML = `<video controls class="w-full max-h-[70vh] rounded-2xl bg-black" src="${activeObjectUrl}"></video>`;
                else if (mime.startsWith('text/') || r.content) {
                    const txt = r.content || await record.blob.text();
                    body.innerHTML = `<pre class="p-4 rounded-2xl bg-black/50 border border-white/10 text-xs font-mono whitespace-pre-wrap overflow-x-auto">${escapeHtml(txt)}</pre>`;
                } else {
                    body.innerHTML = `<div class="p-8 text-center space-y-3"><i class="ph ph-file text-4xl text-indigo-400"></i><p class="text-sm">${escapeHtml(record.name)}</p><p class="text-xs text-faint-theme">Usa "Apri / Scarica" in alto a destra.</p></div>`;
                }
                return;
            } catch {
                body.innerHTML = `<div class="p-6 text-center text-sm text-rose-300">Errore nel caricamento del file locale.</div>`;
                return;
            }
        }

        if (ytId) {
            extBtn.href = safeUrl;
            extBtn.removeAttribute('download');
            extBtn.classList.remove('hidden');
            body.innerHTML = `<div class="aspect-video w-full rounded-2xl overflow-hidden bg-black"><iframe class="w-full h-full" src="https://www.youtube.com/embed/${escapeHtml(ytId)}" allowfullscreen></iframe></div>`;
            return;
        }

        if (safeUrl) {
            extBtn.href = safeUrl;
            extBtn.removeAttribute('download');
            extBtn.classList.remove('hidden');
            if (r.format === 'image') body.innerHTML = `<div class="flex justify-center"><img src="${escapeHtml(safeUrl)}" alt="${escapeHtml(r.title)}" class="max-h-[70vh] rounded-2xl object-contain"></div>`;
            else if (r.format === 'audio') body.innerHTML = `<div class="p-8 surface-card rounded-2xl text-center"><audio controls class="w-full" src="${escapeHtml(safeUrl)}"></audio></div>`;
            else if (r.format === 'video') body.innerHTML = `<video controls class="w-full max-h-[70vh] rounded-2xl bg-black" src="${escapeHtml(safeUrl)}"></video>`;
            else if (r.format === 'pdf') body.innerHTML = `<iframe src="${escapeHtml(safeUrl)}" class="w-full h-[70vh] rounded-2xl border border-white/10 bg-white"></iframe>`;
            return;
        }

        if (r.content) {
            body.innerHTML = `<pre class="p-4 rounded-2xl bg-black/50 border border-white/10 text-xs sm:text-sm font-mono whitespace-pre-wrap overflow-x-auto leading-relaxed">${escapeHtml(r.content)}</pre>`;
        }
    };

    window.closeViewerModal = function () {
        viewerActiveRef = null;
        document.getElementById('viewerBody').innerHTML = '';
        if (activeObjectUrl) { URL.revokeObjectURL(activeObjectUrl); activeObjectUrl = null; }
        closeModal('viewerModal');
    };

    // --- PRACTICE TIMER & SESSIONS ---
    window.startPracticeTimer = function (skillId) {
        if (timerState.skillId && timerState.skillId !== skillId) timerState.seconds = 0;
        timerState.skillId = skillId;
        timerState.running = true;
        clearInterval(timerState.intervalId);
        timerState.intervalId = setInterval(() => {
            timerState.seconds += 1;
            const display = document.getElementById('practiceTimerDisplay');
            if (display && selectedSkillId === timerState.skillId && activeTab === 'practice') {
                display.textContent = formatTimerClock(timerState.seconds);
            }
        }, 1000);
        renderMainWorkspace();
    };

    window.pausePracticeTimer = function () {
        timerState.running = false;
        clearInterval(timerState.intervalId);
        renderMainWorkspace();
    };

    window.resetPracticeTimer = function () {
        timerState.running = false;
        timerState.seconds = 0;
        clearInterval(timerState.intervalId);
        renderMainWorkspace();
    };

    window.finishPracticeTimer = function () {
        const mins = Math.max(1, Math.round(timerState.seconds / 60));
        pausePracticeTimer();
        openPracticeModal(mins);
        timerState.seconds = 0;
    };

    window.openPracticeModal = function (prefillMinutes = 30) {
        document.getElementById('practiceForm').reset();
        document.getElementById('pracMinutes').value = prefillMinutes;
        document.getElementById('pracDate').value = new Date().toISOString().slice(0, 10);
        document.getElementById('pracRating').value = '4';
        openModal('practiceModal');
        setTimeout(() => document.getElementById('pracTopic').focus(), 100);
    };

    document.getElementById('practiceForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const s = appData.skills.find(item => item.id === selectedSkillId);
        if (!s) return;
        s.sessions.unshift({
            id: uid('sess'),
            date: document.getElementById('pracDate').value || new Date().toISOString().slice(0, 10),
            minutes: Math.max(1, Number(document.getElementById('pracMinutes').value) || 15),
            topic: document.getElementById('pracTopic').value.trim(),
            rating: Number(document.getElementById('pracRating').value) || 4,
            notes: document.getElementById('pracNotes').value.trim()
        });
        saveData();
        closeModal('practiceModal');
        renderAll();
        showToast('Sessione registrata!', 'success');
    });

    window.deletePracticeSession = function (skillId, sessId) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        s.sessions = s.sessions.filter(item => item.id !== sessId);
        saveData();
        renderAll();
    };

    // --- TOOLKIT & QUESTIONS ---
    window.addToolkitItem = function (e, skillId) {
        e.preventDefault();
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        const name = document.getElementById('newTkName').value.trim();
        if (!name) return;
        s.toolkit.push({ id: uid('tk'), name, status: document.getElementById('newTkStatus').value, note: '' });
        saveData();
        renderAll();
    };

    window.cycleToolkitStatus = function (skillId, tkId) {
        const order = ['ready', 'needed', 'setup'];
        const s = appData.skills.find(item => item.id === skillId);
        const t = s?.toolkit.find(item => item.id === tkId);
        if (!t) return;
        t.status = order[(order.indexOf(t.status) + 1) % order.length];
        saveData();
        renderMainWorkspace();
    };

    window.deleteToolkitItem = function (skillId, tkId) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        s.toolkit = s.toolkit.filter(item => item.id !== tkId);
        saveData();
        renderAll();
    };

    window.addQuestion = function (e, skillId) {
        e.preventDefault();
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        const text = document.getElementById('newQuestionText').value.trim();
        if (!text) return;
        s.questions.unshift({ id: uid('q'), text, answer: '', resolved: false });
        saveData();
        renderAll();
    };

    window.toggleQuestion = function (skillId, qId) {
        const s = appData.skills.find(item => item.id === skillId);
        const q = s?.questions.find(item => item.id === qId);
        if (!q) return;
        q.resolved = !q.resolved;
        saveData();
        renderMainWorkspace();
    };

    window.updateQuestionAnswer = function (skillId, qId, answer) {
        const s = appData.skills.find(item => item.id === skillId);
        const q = s?.questions.find(item => item.id === qId);
        if (!q) return;
        q.answer = answer;
        saveData();
    };

    window.deleteQuestion = function (skillId, qId) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        s.questions = s.questions.filter(item => item.id !== qId);
        saveData();
        renderAll();
    };

    // --- BACKUP & RESTORE ---
    window.openBackupModal = function () { openModal('backupModal'); };

    window.exportBackupJson = function () {
        const blob = new Blob([JSON.stringify(appData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `skill-center-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Backup JSON esportato!', 'success');
    };

    window.importBackupJson = function (e) {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                appData = normalizeData(JSON.parse(reader.result));
                selectedSkillId = null;
                saveData(true);
                closeModal('backupModal');
                renderAll();
                showToast('Backup importato!', 'success');
            } catch {
                showToast('File JSON non valido.', 'error');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    window.syncFromCloud = syncFromCloud;

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeViewerModal();
            ['skillModal', 'resourceModal', 'practiceModal', 'backupModal', 'taxonomyModal', 'collectionModal', 'confirmModal'].forEach(closeModal);
        }
    });

    initTheme();
    loadInitialData();
})();
