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

    // --- VISUAL METADATA ---
    const COLOR_MAP = {
        indigo:  { bg: 'bg-indigo-500/15',  border: 'border-indigo-400/30',  text: 'text-indigo-300',  bar: 'bg-indigo-500',  ring: 'ring-indigo-500/40' },
        amber:   { bg: 'bg-amber-500/15',   border: 'border-amber-400/30',   text: 'text-amber-300',   bar: 'bg-amber-500',   ring: 'ring-amber-500/40' },
        emerald: { bg: 'bg-emerald-500/15', border: 'border-emerald-400/30', text: 'text-emerald-300', bar: 'bg-emerald-500', ring: 'ring-emerald-500/40' },
        rose:    { bg: 'bg-rose-500/15',    border: 'border-rose-400/30',    text: 'text-rose-300',    bar: 'bg-rose-500',    ring: 'ring-rose-500/40' },
        sky:     { bg: 'bg-sky-500/15',     border: 'border-sky-400/30',     text: 'text-sky-300',     bar: 'bg-sky-500',     ring: 'ring-sky-500/40' },
        violet:  { bg: 'bg-violet-500/15',  border: 'border-violet-400/30',  text: 'text-violet-300',  bar: 'bg-violet-500',  ring: 'ring-violet-500/40' }
    };

    const RESOURCE_FORMATS = {
        link:    { label: 'Link / Web',   icon: 'ph-link',            badge: 'bg-sky-500/15 text-sky-300 border-sky-400/30' },
        video:   { label: 'Video',        icon: 'ph-video-camera',    badge: 'bg-rose-500/15 text-rose-300 border-rose-400/30' },
        pdf:     { label: 'PDF / Doc',    icon: 'ph-file-pdf',        badge: 'bg-amber-500/15 text-amber-300 border-amber-400/30' },
        audio:   { label: 'Audio',        icon: 'ph-music-notes',     badge: 'bg-purple-500/15 text-purple-300 border-purple-400/30' },
        image:   { label: 'Immagine',     icon: 'ph-image',           badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30' },
        book:    { label: 'Libro',        icon: 'ph-book-open',       badge: 'bg-orange-500/15 text-orange-300 border-orange-400/30' },
        snippet: { label: 'Snippet',      icon: 'ph-code',            badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30' },
        other:   { label: 'Altro File',   icon: 'ph-file',            badge: 'bg-slate-500/20 text-slate-300 border-slate-400/30' }
    };

    const RESOURCE_STATUSES = {
        todo:        { label: 'Da fare',     cls: 'bg-slate-500/15 text-slate-300 border-slate-400/25' },
        in_progress: { label: 'In corso',    cls: 'bg-amber-500/15 text-amber-300 border-amber-400/25' },
        done:        { label: 'Completata',  cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25' },
        reference:   { label: 'Riferimento', cls: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/25' }
    };

    const TOOLKIT_STATUSES = {
        ready:  { label: 'Pronto',       cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30' },
        needed: { label: 'Da procurare', cls: 'bg-amber-500/15 text-amber-300 border-amber-400/30' },
        setup:  { label: 'Da settare',   cls: 'bg-sky-500/15 text-sky-300 border-sky-400/30' }
    };

    // --- STARTER SKILLS ---
    function createStarterData() {
        const now = new Date().toISOString();
        const today = now.slice(0, 10);
        return {
            version: 1,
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
                    goal: 'Padroneggiare suono pulito, respirazione diaframmatica, scale principali e suonare i primi standard jazz e brani moderni a memoria.',
                    focus: 'Note lunghe con metronomo a 60 BPM + controllo imboccatura',
                    updatedAt: now,
                    milestones: [
                        { id: 'ms_sax_1', title: 'Postura, respirazione diaframmatica e note lunghe', phase: 'Fondamenta', done: true },
                        { id: 'ms_sax_2', title: 'Diteggiatura completa registro medio e basso', phase: 'Fondamenta', done: false },
                        { id: 'ms_sax_3', title: 'Scale maggiori: Do, Sol, Re, Fa, Sib (legato e staccato)', phase: 'Tecnica', done: false },
                        { id: 'ms_sax_4', title: 'Suonare il primo brano completo con backing track', phase: 'Repertorio', done: false }
                    ],
                    notes: [
                        {
                            id: 'note_sax_1',
                            title: 'Appunti su Imboccatura, Respirazione & Ance',
                            pinned: true,
                            tags: ['tecnica', 'suono'],
                            updatedAt: now,
                            content: '## Routine Riscaldamento (10 min)\n- **Respirazione**: 4 tempi inspiro pancia, 8 tempi espiro costante.\n- **Solo bocchino**: mantenere nota stabile senza mordere.\n- **Note lunghe**: da Sol a Do medio con crescendo e diminuendo.\n\n> Ricorda: labbro inferiore rilassato a cuscinetto, pressione laterale uniforme, niente tensione sulle spalle.\n\n### Gestione Ance\n- Inumidire l\'ancia 2 minuti prima di montarla.\n- Ruotare almeno 3-4 ance numerate nella custodia per farle durare più a lungo.'
                        }
                    ],
                    resources: [
                        {
                            id: 'res_sax_1',
                            title: 'Routine Esercizio Giornaliero (25 min)',
                            format: 'snippet',
                            status: 'reference',
                            pinned: true,
                            tags: ['routine', 'metronomo'],
                            url: '',
                            content: '00-05 min: Respirazione + Note lunghe (60 BPM)\n05-12 min: Scale maggiori + arpeggi (ottavi)\n12-20 min: Lettura / Studio brano lento\n20-25 min: Improvvisazione libera su 2-3 note',
                            notes: 'Schema rapido da seguire quando ho poco tempo.',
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
                    sessions: [
                        {
                            id: 'sess_sax_1',
                            date: today,
                            minutes: 25,
                            topic: 'Note lunghe e scala di Do maggiore',
                            rating: 4,
                            notes: 'Suono più stabile sulle note basse rispetto alla settimana scorsa.'
                        }
                    ],
                    toolkit: [
                        { id: 'tk_sax_1', name: 'Sax Contralto + Bocchino & Legatura', status: 'ready', note: 'Pulire sempre con panno interno dopo ogni sessione' },
                        { id: 'tk_sax_2', name: 'Ance Vandoren 2.5 (box di scorta)', status: 'ready', note: 'Tenere almeno 3 ance attive in rotazione' },
                        { id: 'tk_sax_3', name: 'Leggio pieghevole + Accordatore clip', status: 'needed', note: 'Comodo per studiare spartiti PDF su tablet' }
                    ],
                    quickLinks: [
                        { id: 'ql_sax_1', label: 'Metronomo Web', url: 'https://www.imusic-school.com/en/tools/online-metronome/' }
                    ],
                    questions: [
                        { id: 'q_sax_1', text: 'Come evitare il fischio passando dal Do medio al Re con portavoce?', answer: 'Controllare la chiusura del tampone del portavoce e non stringere il labbro.', resolved: false }
                    ]
                },
                {
                    id: 'skill_proj_starter',
                    emoji: '📝',
                    title: 'Scrivere Progetti',
                    category: 'Scrittura & Progetti',
                    level: 'Intermedio',
                    color: 'indigo',
                    progress: 50,
                    autoProgress: true,
                    goal: 'Progettare e redigere proposte progettuali chiare, persuasive e finanziabili (bandi, progetti europei, software o iniziative personali).',
                    focus: 'Affinare matrice obiettivi-risultati-indicatori (LogFrame) e stima budget',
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
                            content: '## Scheletro Universale\n1. **Executive Summary** (1 pagina max: problema, soluzione, impatto, budget)\n2. **Analisi del Contesto & Bisogni** (dati concreti, perché proprio ora)\n3. **Obiettivi Generali & Specifici (SMART)**\n4. **Metodologia & Work Packages (WBS)**\n5. **Cronoprogramma (Gantt) & Ruoli**\n6. **Budget & Risorse**\n7. **Valutazione, KPI, Rischi e Sostenibilità**\n\n- [ ] Verificare coerenza tra attività, output e voci di spesa\n- [ ] Far leggere la sintesi a qualcuno esterno per testare la chiarezza'
                        }
                    ],
                    resources: [
                        {
                            id: 'res_pr_1',
                            title: 'Checklist Revisione Finale Proposta',
                            format: 'snippet',
                            status: 'reference',
                            pinned: true,
                            tags: ['checklist', 'qualità'],
                            url: '',
                            content: '- Il bisogno iniziale è dimostrato con fonti o evidenze?\n- Ogni obiettivo ha almeno 1 KPI misurabile?\n- Le attività nel Gantt corrispondono esattamente ai Work Package?\n- Il budget è realistico e coerente con le ore/risorse?\n- L\'impatto post-progetto è spiegato chiaramente?',
                            notes: 'Da passare sempre prima di consegnare un progetto.',
                            createdAt: now
                        }
                    ],
                    sessions: [],
                    toolkit: [
                        { id: 'tk_pr_1', name: 'Template Documento Progetto (.docx / Notion)', status: 'ready', note: 'Aggiornare con sezione KPI' },
                        { id: 'tk_pr_2', name: 'Foglio Calcolo Budget & Gantt', status: 'setup', note: 'Preparare formule automatiche ore/costi' }
                    ],
                    quickLinks: [],
                    questions: [
                        { id: 'q_pr_1', text: 'Differenza pratica tra Output, Outcome e Impact nei bandi europei?', answer: 'Output = prodotto immediato (es. 3 workshop); Outcome = cambiamento nei partecipanti; Impact = effetto sistemico a lungo termine.', resolved: true }
                    ]
                }
            ]
        };
    }

    // --- APPLICATION STATE ---
    let appData = { version: 1, skills: [] };
    let selectedSkillId = null; // null = Panoramica Dashboard
    let activeTab = 'roadmap';    // 'roadmap' | 'notes' | 'resources' | 'practice' | 'toolkit'
    let activeCategoryFilter = 'ALL';
    let globalSearchQuery = '';
    let selectedNoteId = null;
    let noteEditorMode = 'split'; // 'edit' | 'split' | 'preview'
    let resourceFormatFilter = 'all';
    let resourceStatusFilter = 'all';

    let editingSkillId = null;
    let editingResourceId = null;
    let pendingFilePayload = null; // { fileObj, fileId, fileName, fileType, fileSize, cleared }
    let activeObjectUrl = null;
    let saveCloudTimer = null;
    let noteSaveTimer = null;

    // Practice Timer State
    let timerState = {
        running: false,
        seconds: 0,
        skillId: null,
        intervalId: null
    };

    // --- UTILITY FUNCTIONS ---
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
            const d = new Date(iso);
            return d.toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' });
        } catch {
            return String(iso).slice(0, 10);
        }
    }

    function extractYoutubeId(url) {
        const str = String(url || '');
        const match = str.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
        return match ? match[1] : null;
    }

    function renderMarkdown(md) {
        if (!md || !md.trim()) {
            return '<p class="text-faint-theme italic">Nessun contenuto ancora...</p>';
        }

        // Preserve fenced code blocks safely
        const codeBlocks = [];
        let text = String(md).replace(/```([\s\S]*?)```/g, (_, code) => {
            const token = `@@CODEBLOCK_${codeBlocks.length}@@`;
            codeBlocks.push(`<pre><code>${escapeHtml(code.trim())}</code></pre>`);
            return token;
        });

        text = escapeHtml(text);

        // Inline code
        text = text.replace(/`([^`\n]+)`/g, '<code>$1</code>');
        // Headings
        text = text.replace(/^### (.+)$/gm, '<h3>$1</h3>');
        text = text.replace(/^## (.+)$/gm, '<h2>$1</h2>');
        text = text.replace(/^# (.+)$/gm, '<h1>$1</h1>');
        // Horizontal rule
        text = text.replace(/^---$/gm, '<hr>');
        // Blockquotes
        text = text.replace(/^&gt; ?(.+)$/gm, '<blockquote>$1</blockquote>');
        // Bold & italic
        text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
        // Links [label](url)
        text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
            const safe = sanitizeUrl(url);
            if (!safe) return label;
            return `<a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
        });
        // Checkboxes
        text = text.replace(/^- \[x\] (.+)$/gim, '<div class="flex items-start gap-2 my-1"><span class="text-emerald-400 font-bold">☑</span><span class="line-through opacity-70">$1</span></div>');
        text = text.replace(/^- \[ \] (.+)$/gm, '<div class="flex items-start gap-2 my-1"><span class="text-indigo-400 font-bold">☐</span><span>$1</span></div>');
        // Bullet lists
        text = text.replace(/^(?:- |\* )(.+)$/gm, '<li>$1</li>');
        text = text.replace(/(<li>.*<\/li>\n?)+/g, match => `<ul>${match}</ul>`);

        // Paragraphs / line breaks
        text = text
            .split(/\n{2,}/)
            .map(block => {
                const trimmed = block.trim();
                if (!trimmed) return '';
                if (/^<(h[1-3]|ul|ol|blockquote|pre|hr|div)/.test(trimmed) || /^@@CODEBLOCK_\d+@@$/.test(trimmed)) {
                    return trimmed;
                }
                return `<p>${trimmed.replace(/\n/g, '<br>')}</p>`;
            })
            .join('\n');

        codeBlocks.forEach((html, idx) => {
            text = text.replace(`@@CODEBLOCK_${idx}@@`, html);
        });

        return text;
    }

    function normalizeSkill(raw) {
        const s = raw && typeof raw === 'object' ? raw : {};
        const milestones = Array.isArray(s.milestones) ? s.milestones.map(m => ({
            id: m.id || uid('ms'),
            title: String(m.title || ''),
            phase: String(m.phase || ''),
            done: Boolean(m.done)
        })) : [];

        const skill = {
            id: s.id || uid('skill'),
            emoji: String(s.emoji || '🎯'),
            title: String(s.title || 'Skill senza nome'),
            category: String(s.category || 'Altro').trim() || 'Altro',
            level: String(s.level || 'Principiante'),
            color: COLOR_MAP[s.color] ? s.color : 'indigo',
            progress: Math.max(0, Math.min(100, Number(s.progress) || 0)),
            autoProgress: s.autoProgress !== undefined ? Boolean(s.autoProgress) : true,
            goal: String(s.goal || ''),
            focus: String(s.focus || ''),
            updatedAt: s.updatedAt || new Date().toISOString(),
            milestones,
            notes: Array.isArray(s.notes) ? s.notes.map(n => ({
                id: n.id || uid('note'),
                title: String(n.title || 'Appunto'),
                content: String(n.content || ''),
                tags: Array.isArray(n.tags) ? n.tags.map(String) : [],
                pinned: Boolean(n.pinned),
                updatedAt: n.updatedAt || new Date().toISOString()
            })) : [],
            resources: Array.isArray(s.resources) ? s.resources.map(r => ({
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
            })) : [],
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
        if (!data || typeof data !== 'object' || !Array.isArray(data.skills)) {
            return createStarterData();
        }
        return {
            version: 1,
            skills: data.skills.map(normalizeSkill)
        };
    }

    // --- INDEXEDDB FOR LOCAL BINARY FILES (PDF, Audio, Video, Images, Docs) ---
    function openFilesDB() {
        return new Promise((resolve, reject) => {
            if (!window.indexedDB) {
                reject(new Error('IndexedDB non supportato'));
                return;
            }
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) {
                    db.createObjectStore(IDB_STORE, { keyPath: 'id' });
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }

    async function saveFileToIDB(fileId, file) {
        const db = await openFilesDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).put({
                id: fileId,
                name: file.name,
                type: file.type,
                size: file.size,
                blob: file,
                savedAt: Date.now()
            });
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
            setSyncStatus('syncing', 'In attesa...');
            saveCloudTimer = setTimeout(pushToCloud, 600);
        }
    }

    async function pushToCloud() {
        try {
            setSyncStatus('syncing', 'Salvataggio Cloud...');
            const res = await fetch(`${supabaseUrl}/rest/v1/app_states`, {
                method: 'POST',
                headers: {
                    'apikey': anonKey,
                    'Authorization': `Bearer ${anonKey}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'resolution=merge-duplicates'
                },
                body: JSON.stringify({
                    app_name: SB_APP_NAME,
                    data: appData
                })
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            setSyncStatus('success', 'Supabase Sync');
        } catch (err) {
            console.warn('Supabase push failed, kept locally:', err);
            setSyncStatus('warning', 'Solo Locale');
        }
    }

    async function syncFromCloud(manual = false) {
        try {
            setSyncStatus('syncing', 'Sincronizzazione...');
            const res = await fetch(`${supabaseUrl}/rest/v1/app_states?app_name=eq.${SB_APP_NAME}&select=data`, {
                headers: {
                    'apikey': anonKey,
                    'Authorization': `Bearer ${anonKey}`
                },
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
            try {
                appData = normalizeData(JSON.parse(raw));
            } catch {
                appData = createStarterData();
            }
        } else {
            appData = createStarterData();
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(appData));
        }
        renderAll();
        syncFromCloud(false);
    }

    // --- THEME ---
    function initTheme() {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'light') {
            document.body.classList.add('light-theme');
        }
        updateThemeIcon();
    }

    function updateThemeIcon() {
        const icon = document.getElementById('themeIcon');
        if (!icon) return;
        const isLight = document.body.classList.contains('light-theme');
        icon.className = isLight ? 'ph ph-moon text-lg' : 'ph ph-sun text-lg';
    }

    window.toggleTheme = function () {
        document.body.classList.toggle('light-theme');
        const isLight = document.body.classList.contains('light-theme');
        localStorage.setItem(THEME_STORAGE_KEY, isLight ? 'light' : 'dark');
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
        if (shouldOpen) {
            sidebar.classList.remove('-translate-x-full');
            backdrop.classList.remove('hidden');
        } else {
            sidebar.classList.add('-translate-x-full');
            backdrop.classList.add('hidden');
        }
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

    // --- NAVIGATION ---
    window.selectDashboard = function () {
        selectedSkillId = null;
        globalSearchQuery = '';
        const searchEl = document.getElementById('globalSearchInput');
        if (searchEl) searchEl.value = '';
        document.getElementById('clearSearchBtn')?.classList.add('hidden');
        toggleMobileSidebar(false);
        renderAll();
    };

    window.selectSkill = function (skillId, tab = 'roadmap') {
        selectedSkillId = skillId;
        activeTab = tab;
        selectedNoteId = null;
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
            ? 'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white shadow-lg shadow-indigo-500/25 transition-all'
            : 'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold surface-card text-muted-theme hover:text-indigo-400 transition-all';

        // Categories
        const categories = ['ALL', ...Array.from(new Set(skills.map(s => s.category))).sort()];
        const catContainer = document.getElementById('sidebarCategories');
        catContainer.innerHTML = categories.map(cat => {
            const active = activeCategoryFilter === cat;
            const label = cat === 'ALL' ? 'Tutte' : cat;
            return `
                <button type="button" onclick="setCategoryFilter('${escapeHtml(cat)}')"
                        class="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${active
                            ? 'bg-indigo-500/25 text-indigo-300 border-indigo-400/40'
                            : 'surface-card text-muted-theme hover:text-indigo-300'}">
                    ${escapeHtml(label)}
                </button>
            `;
        }).join('');

        // Filtered Skills
        const filtered = activeCategoryFilter === 'ALL'
            ? skills
            : skills.filter(s => s.category === activeCategoryFilter);

        const listEl = document.getElementById('sidebarSkillsList');
        if (filtered.length === 0) {
            listEl.innerHTML = `<p class="text-xs text-faint-theme italic px-2 py-4 text-center">Nessuna skill in questa categoria.</p>`;
            return;
        }

        listEl.innerHTML = filtered.map(skill => {
            const isSelected = selectedSkillId === skill.id;
            const col = COLOR_MAP[skill.color] || COLOR_MAP.indigo;
            return `
                <button type="button" onclick="selectSkill('${skill.id}')"
                        class="w-full text-left p-2.5 rounded-xl border transition-all flex items-center gap-2.5 ${isSelected
                            ? `${col.bg} ${col.border} ring-1 ${col.ring}`
                            : 'border-transparent hover:bg-white/5'}">
                    <span class="text-xl shrink-0">${escapeHtml(skill.emoji)}</span>
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-sm font-semibold truncate">${escapeHtml(skill.title)}</span>
                            <span class="text-[10px] font-bold ${col.text} shrink-0">${skill.progress}%</span>
                        </div>
                        <div class="flex items-center justify-between gap-2 mt-1">
                            <span class="text-[10px] text-faint-theme truncate">${escapeHtml(skill.category)} · ${escapeHtml(skill.level)}</span>
                        </div>
                        <div class="w-full h-1 rounded-full bg-white/10 mt-1.5 overflow-hidden">
                            <div class="h-full ${col.bar} rounded-full transition-all duration-300" style="width:${skill.progress}%"></div>
                        </div>
                    </div>
                </button>
            `;
        }).join('');
    }

    // --- RENDERING: MAIN WORKSPACE ---
    function renderMainWorkspace() {
        const container = document.getElementById('mainWorkspace');

        if (globalSearchQuery) {
            renderSearchResults(container);
            return;
        }

        if (!selectedSkillId) {
            renderDashboard(container);
            return;
        }

        const skill = appData.skills.find(s => s.id === selectedSkillId);
        if (!skill) {
            selectedSkillId = null;
            renderDashboard(container);
            return;
        }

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

        // Recent practice sessions across all skills
        const recentSessions = allSkills.flatMap(s =>
            s.sessions.map(sess => ({ ...sess, skillId: s.id, skillTitle: s.title, skillEmoji: s.emoji }))
        ).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

        const skillCardsHtml = skills.length === 0
            ? `<div class="col-span-full surface-panel rounded-3xl p-10 text-center">
                    <div class="text-4xl mb-3">✨</div>
                    <h3 class="text-lg font-bold mb-1">Nessuna skill ancora</h3>
                    <p class="text-sm text-muted-theme mb-5">Aggiungi la tua prima skill personale (es. Suonare il Sax, Scrivere Progetti, Python, Inglese) per raccogliere appunti e risorse.</p>
                    <button type="button" onclick="openSkillModal()" class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold">+ Crea Prima Skill</button>
               </div>`
            : skills.map(skill => {
                const col = COLOR_MAP[skill.color] || COLOR_MAP.indigo;
                const doneMs = skill.milestones.filter(m => m.done).length;
                const pracMins = skill.sessions.reduce((a, b) => a + b.minutes, 0);
                return `
                    <div onclick="selectSkill('${skill.id}')" class="surface-card rounded-2xl p-5 cursor-pointer flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-all">
                        <div>
                            <div class="flex items-start justify-between gap-3 mb-3">
                                <div class="flex items-center gap-3 min-w-0">
                                    <div class="w-12 h-12 rounded-2xl ${col.bg} border ${col.border} flex items-center justify-center text-2xl shrink-0">
                                        ${escapeHtml(skill.emoji)}
                                    </div>
                                    <div class="min-w-0">
                                        <h3 class="font-bold text-base truncate">${escapeHtml(skill.title)}</h3>
                                        <div class="flex items-center gap-1.5 text-xs text-faint-theme mt-0.5">
                                            <span>${escapeHtml(skill.category)}</span>
                                            <span>·</span>
                                            <span class="${col.text} font-semibold">${escapeHtml(skill.level)}</span>
                                        </div>
                                    </div>
                                </div>
                                <span class="text-xs font-bold px-2 py-1 rounded-lg ${col.bg} ${col.text}">${skill.progress}%</span>
                            </div>

                            ${skill.focus ? `
                                <div class="rounded-xl bg-black/20 border border-white/5 px-3 py-2 mb-3">
                                    <div class="text-[10px] font-bold uppercase tracking-wider text-faint-theme mb-0.5">Focus Attuale</div>
                                    <p class="text-xs text-muted-theme line-clamp-2">${escapeHtml(skill.focus)}</p>
                                </div>
                            ` : (skill.goal ? `<p class="text-xs text-muted-theme line-clamp-2 mb-3">${escapeHtml(skill.goal)}</p>` : '')}
                        </div>

                        <div>
                            <div class="w-full h-1.5 rounded-full bg-white/10 overflow-hidden mb-3">
                                <div class="h-full ${col.bar} rounded-full transition-all duration-300" style="width:${skill.progress}%"></div>
                            </div>
                            <div class="flex items-center justify-between text-[11px] text-faint-theme">
                                <span class="flex items-center gap-1"><i class="ph ph-flag-checkered"></i> ${doneMs}/${skill.milestones.length}</span>
                                <span class="flex items-center gap-1"><i class="ph ph-notebook"></i> ${skill.notes.length} appunti</span>
                                <span class="flex items-center gap-1"><i class="ph ph-books"></i> ${skill.resources.length} risorse</span>
                                <span class="flex items-center gap-1"><i class="ph ph-clock"></i> ${formatDuration(pracMins)}</span>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

        container.innerHTML = `
            <div class="space-y-6">
                <!-- Stats Row -->
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    <div class="surface-panel rounded-2xl p-4">
                        <div class="text-xs text-faint-theme font-medium flex items-center justify-between">
                            <span>Skill Attive</span>
                            <i class="ph ph-sparkle text-indigo-400 text-base"></i>
                        </div>
                        <div class="text-2xl font-extrabold mt-1">${allSkills.length}</div>
                    </div>
                    <div class="surface-panel rounded-2xl p-4">
                        <div class="text-xs text-faint-theme font-medium flex items-center justify-between">
                            <span>Risorse Salvate</span>
                            <i class="ph ph-books text-amber-400 text-base"></i>
                        </div>
                        <div class="text-2xl font-extrabold mt-1">${totalResources}</div>
                    </div>
                    <div class="surface-panel rounded-2xl p-4">
                        <div class="text-xs text-faint-theme font-medium flex items-center justify-between">
                            <span>Appunti &amp; Note</span>
                            <i class="ph ph-notebook text-sky-400 text-base"></i>
                        </div>
                        <div class="text-2xl font-extrabold mt-1">${totalNotes}</div>
                    </div>
                    <div class="surface-panel rounded-2xl p-4">
                        <div class="text-xs text-faint-theme font-medium flex items-center justify-between">
                            <span>Pratica Totale</span>
                            <i class="ph ph-timer text-emerald-400 text-base"></i>
                        </div>
                        <div class="text-2xl font-extrabold mt-1">${formatDuration(totalMinutes)}</div>
                    </div>
                </div>

                <!-- Skills Grid -->
                <div>
                    <div class="flex items-center justify-between mb-3.5">
                        <h2 class="text-lg font-bold">Le Tue Skill ${activeCategoryFilter !== 'ALL' ? `· ${escapeHtml(activeCategoryFilter)}` : ''}</h2>
                        <button type="button" onclick="openSkillModal()" class="text-xs font-semibold text-indigo-400 hover:text-indigo-300">+ Nuova Skill</button>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        ${skillCardsHtml}
                    </div>
                </div>

                <!-- Recent Practice Log -->
                <div class="surface-panel rounded-2xl p-5">
                    <h3 class="text-base font-bold mb-3 flex items-center gap-2">
                        <i class="ph ph-clock-counter-clockwise text-emerald-400"></i>
                        Ultime Sessioni di Pratica &amp; Studio
                    </h3>
                    ${recentSessions.length === 0
                        ? `<p class="text-xs text-faint-theme italic">Nessuna sessione registrata ancora. Apri una skill e usa il timer o registra una sessione!</p>`
                        : `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            ${recentSessions.map(s => `
                                <div onclick="selectSkill('${s.skillId}', 'practice')" class="surface-card rounded-xl p-3 cursor-pointer flex items-center justify-between gap-3">
                                    <div class="flex items-center gap-2.5 min-w-0">
                                        <span class="text-xl">${escapeHtml(s.skillEmoji)}</span>
                                        <div class="min-w-0">
                                            <div class="text-xs font-bold truncate">${escapeHtml(s.skillTitle)} — ${escapeHtml(s.topic)}</div>
                                            <div class="text-[11px] text-faint-theme">${escapeHtml(s.date)} · ${'⭐'.repeat(s.rating)}</div>
                                        </div>
                                    </div>
                                    <span class="text-xs font-bold text-emerald-400 shrink-0">${s.minutes}m</span>
                                </div>
                            `).join('')}
                        </div>`}
                </div>
            </div>
        `;
    }

    // --- GLOBAL SEARCH RESULTS ---
    function renderSearchResults(container) {
        const q = globalSearchQuery.toLowerCase();
        const hits = [];

        appData.skills.forEach(skill => {
            if (skill.title.toLowerCase().includes(q) || skill.goal.toLowerCase().includes(q) || skill.focus.toLowerCase().includes(q) || skill.category.toLowerCase().includes(q)) {
                hits.push({ type: 'Skill', icon: 'ph-sparkle', skill, tab: 'roadmap', title: skill.title, sub: skill.focus || skill.goal });
            }
            skill.milestones.forEach(m => {
                if (m.title.toLowerCase().includes(q) || m.phase.toLowerCase().includes(q)) {
                    hits.push({ type: 'Tappa', icon: 'ph-flag-checkered', skill, tab: 'roadmap', title: m.title, sub: `${skill.title} · ${m.phase || 'Percorso'}` });
                }
            });
            skill.notes.forEach(n => {
                if (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.tags.some(t => t.toLowerCase().includes(q))) {
                    hits.push({ type: 'Appunto', icon: 'ph-notebook', skill, tab: 'notes', noteId: n.id, title: n.title, sub: `${skill.title} · ${n.content.slice(0, 90)}` });
                }
            });
            skill.resources.forEach(r => {
                if (r.title.toLowerCase().includes(q) || r.notes.toLowerCase().includes(q) || r.content.toLowerCase().includes(q) || r.tags.some(t => t.toLowerCase().includes(q))) {
                    hits.push({ type: 'Risorsa', icon: 'ph-books', skill, tab: 'resources', title: r.title, sub: `${skill.title} · ${RESOURCE_FORMATS[r.format]?.label || r.format}` });
                }
            });
            skill.toolkit.forEach(t => {
                if (t.name.toLowerCase().includes(q) || t.note.toLowerCase().includes(q)) {
                    hits.push({ type: 'Toolkit', icon: 'ph-wrench', skill, tab: 'toolkit', title: t.name, sub: `${skill.title} · ${t.note}` });
                }
            });
        });

        container.innerHTML = `
            <div class="surface-panel rounded-3xl p-6">
                <div class="flex items-center justify-between mb-5">
                    <div>
                        <h2 class="text-lg font-bold">Risultati per "${escapeHtml(globalSearchQuery)}"</h2>
                        <p class="text-xs text-faint-theme">${hits.length} element${hits.length === 1 ? 'o trovato' : 'i trovati'}</p>
                    </div>
                    <button type="button" onclick="clearGlobalSearch()" class="px-3 py-1.5 rounded-xl surface-card text-xs font-semibold">Chiudi ricerca</button>
                </div>
                ${hits.length === 0
                    ? `<div class="text-center py-12 text-faint-theme text-sm">Nessun risultato trovato tra skill, appunti, risorse e strumenti.</div>`
                    : `<div class="space-y-2.5">
                        ${hits.map(h => `
                            <div onclick="openSearchResult('${h.skill.id}', '${h.tab}', '${h.noteId || ''}')"
                                 class="surface-card rounded-2xl p-4 cursor-pointer flex items-center justify-between gap-4">
                                <div class="flex items-center gap-3 min-w-0">
                                    <span class="text-2xl">${escapeHtml(h.skill.emoji)}</span>
                                    <div class="min-w-0">
                                        <div class="flex items-center gap-2">
                                            <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300">${h.type}</span>
                                            <span class="text-sm font-semibold truncate">${escapeHtml(h.title)}</span>
                                        </div>
                                        <p class="text-xs text-faint-theme truncate mt-1">${escapeHtml(h.sub)}</p>
                                    </div>
                                </div>
                                <i class="ph ph-arrow-right text-faint-theme shrink-0"></i>
                            </div>
                        `).join('')}
                    </div>`}
            </div>
        `;
    }

    window.openSearchResult = function (skillId, tab, noteId) {
        selectedSkillId = skillId;
        activeTab = tab;
        if (noteId) selectedNoteId = noteId;
        globalSearchQuery = '';
        document.getElementById('globalSearchInput').value = '';
        document.getElementById('clearSearchBtn').classList.add('hidden');
        renderAll();
    };

    // --- SKILL DETAIL WORKSPACE ---
    function renderSkillWorkspace(container, skill) {
        const col = COLOR_MAP[skill.color] || COLOR_MAP.indigo;
        const totalMins = skill.sessions.reduce((a, b) => a + b.minutes, 0);

        const tabs = [
            { id: 'roadmap',   label: 'Percorso & Obiettivi', icon: 'ph-flag-checkered', count: skill.milestones.length },
            { id: 'notes',     label: 'Appunti & Diario',     icon: 'ph-notebook',       count: skill.notes.length },
            { id: 'resources', label: 'Risorse',              icon: 'ph-books',          count: skill.resources.length },
            { id: 'practice',  label: 'Pratica & Timer',      icon: 'ph-timer',          count: skill.sessions.length },
            { id: 'toolkit',   label: 'Toolkit & Necessario', icon: 'ph-wrench',         count: skill.toolkit.length + skill.questions.length }
        ];

        container.innerHTML = `
            <div class="space-y-5">
                <!-- Skill Header Card -->
                <div class="surface-panel rounded-3xl p-5 sm:p-6">
                    <div class="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div class="flex items-start gap-4 min-w-0">
                            <div class="w-16 h-16 rounded-2xl ${col.bg} border ${col.border} flex items-center justify-center text-3xl shrink-0">
                                ${escapeHtml(skill.emoji)}
                            </div>
                            <div class="min-w-0 flex-1">
                                <div class="flex flex-wrap items-center gap-2 mb-1">
                                    <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold surface-card text-muted-theme">${escapeHtml(skill.category)}</span>
                                    <select onchange="updateSkillLevel('${skill.id}', this.value)"
                                            class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${col.bg} ${col.text} border ${col.border} bg-transparent cursor-pointer focus:outline-none">
                                        ${['Principiante', 'Base', 'Intermedio', 'Avanzato', 'Mastery'].map(lvl =>
                                            `<option value="${lvl}" class="bg-slate-900 text-white" ${skill.level === lvl ? 'selected' : ''}>${lvl}</option>`
                                        ).join('')}
                                    </select>
                                    <span class="text-[11px] text-faint-theme flex items-center gap-1"><i class="ph ph-clock"></i> ${formatDuration(totalMins)} di pratica</span>
                                </div>
                                <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">${escapeHtml(skill.title)}</h2>
                                ${skill.goal ? `<p class="text-sm text-muted-theme mt-1.5 leading-relaxed">${escapeHtml(skill.goal)}</p>` : ''}
                            </div>
                        </div>

                        <div class="flex items-center gap-2 shrink-0">
                            <button type="button" onclick="openSkillModal('${skill.id}')" class="px-3 py-2 rounded-xl surface-card text-xs font-semibold hover:text-indigo-400 flex items-center gap-1.5">
                                <i class="ph ph-pencil-simple text-base"></i> Modifica
                            </button>
                            <button type="button" onclick="deleteSkill('${skill.id}')" class="px-3 py-2 rounded-xl surface-card text-xs font-semibold text-rose-400 hover:bg-rose-500/15 flex items-center gap-1.5">
                                <i class="ph ph-trash text-base"></i> Elimina
                            </button>
                        </div>
                    </div>

                    <!-- Focus & Progress Strip -->
                    <div class="mt-5 pt-4 border-t border-white/10 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                        <div class="md:col-span-7 flex items-center gap-2.5 rounded-xl bg-black/25 border border-white/10 px-3.5 py-2">
                            <i class="ph ph-target text-amber-400 text-lg shrink-0"></i>
                            <div class="flex-1 min-w-0">
                                <div class="text-[10px] font-bold uppercase tracking-wider text-faint-theme">Focus Attuale / Prossimo Passo</div>
                                <input type="text" value="${escapeHtml(skill.focus)}" placeholder="Su cosa ti concentri adesso?"
                                       onchange="updateSkillFocus('${skill.id}', this.value)"
                                       class="w-full bg-transparent text-xs sm:text-sm font-medium focus:outline-none">
                            </div>
                        </div>
                        <div class="md:col-span-5">
                            <div class="flex items-center justify-between text-xs mb-1.5">
                                <label class="flex items-center gap-1.5 text-muted-theme cursor-pointer">
                                    <input type="checkbox" ${skill.autoProgress ? 'checked' : ''} onchange="toggleAutoProgress('${skill.id}', this.checked)" class="rounded">
                                    <span>Progresso auto da tappe</span>
                                </label>
                                <span class="font-bold ${col.text}">${skill.progress}%</span>
                            </div>
                            <input type="range" min="0" max="100" value="${skill.progress}" ${skill.autoProgress && skill.milestones.length > 0 ? 'disabled' : ''}
                                   oninput="updateManualProgress('${skill.id}', this.value)"
                                   class="w-full accent-indigo-500 cursor-pointer disabled:opacity-60">
                        </div>
                    </div>
                </div>

                <!-- Workspace Tabs -->
                <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
                    ${tabs.map(t => {
                        const isActive = activeTab === t.id;
                        return `
                            <button type="button" onclick="setActiveTab('${t.id}')"
                                    class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap flex items-center gap-2 transition-all ${isActive
                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                                        : 'surface-card text-muted-theme hover:text-indigo-300'}">
                                <i class="ph ${t.icon} text-base"></i>
                                <span>${t.label}</span>
                                <span class="px-1.5 py-0.5 rounded-full text-[10px] ${isActive ? 'bg-white/20 text-white' : 'bg-white/5 text-faint-theme'}">${t.count}</span>
                            </button>
                        `;
                    }).join('')}
                </div>

                <!-- Active Tab Content -->
                <div id="tabBody"></div>
            </div>
        `;

        const tabBody = document.getElementById('tabBody');
        if (activeTab === 'roadmap')   renderRoadmapTab(tabBody, skill);
        if (activeTab === 'notes')     renderNotesTab(tabBody, skill);
        if (activeTab === 'resources') renderResourcesTab(tabBody, skill);
        if (activeTab === 'practice')  renderPracticeTab(tabBody, skill);
        if (activeTab === 'toolkit')   renderToolkitTab(tabBody, skill);
    }

    // --- TAB 1: ROADMAP & MILESTONES ---
    function renderRoadmapTab(el, skill) {
        const done = skill.milestones.filter(m => m.done).length;
        el.innerHTML = `
            <div class="surface-panel rounded-3xl p-5 sm:p-6 space-y-5">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 class="text-base font-bold">Percorso di Apprendimento &amp; Tappe</h3>
                        <p class="text-xs text-faint-theme">${done} di ${skill.milestones.length} tappe completate</p>
                    </div>
                </div>

                <form onsubmit="addMilestone(event, '${skill.id}')" class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input type="text" id="newMilestoneTitle" required placeholder="Nuova tappa o argomento (es. Scale minori melodiche, Analisi SWOT...)"
                           class="sm:col-span-7 field-input rounded-xl px-3.5 py-2.5 text-sm">
                    <input type="text" id="newMilestonePhase" placeholder="Fase (es. Tecnica, Base)"
                           class="sm:col-span-3 field-input rounded-xl px-3.5 py-2.5 text-sm">
                    <button type="submit" class="sm:col-span-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold">+ Aggiungi</button>
                </form>

                ${skill.milestones.length === 0
                    ? `<div class="text-center py-10 text-xs text-faint-theme italic">Nessuna tappa definita. Spezza la skill in passi concreti qui sopra!</div>`
                    : `<div class="space-y-2">
                        ${skill.milestones.map((m, idx) => `
                            <div class="surface-card rounded-2xl p-3.5 flex items-center gap-3">
                                <input type="checkbox" ${m.done ? 'checked' : ''} onchange="toggleMilestone('${skill.id}', '${m.id}')"
                                       class="w-4 h-4 rounded accent-indigo-500 cursor-pointer shrink-0">
                                <div class="flex-1 min-w-0">
                                    <div class="flex items-center gap-2 flex-wrap">
                                        <span class="text-[11px] font-bold text-faint-theme">#${idx + 1}</span>
                                        ${m.phase ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/15 text-indigo-300">${escapeHtml(m.phase)}</span>` : ''}
                                        <span class="text-sm font-medium ${m.done ? 'line-through text-faint-theme' : ''}">${escapeHtml(m.title)}</span>
                                    </div>
                                </div>
                                <button type="button" onclick="deleteMilestone('${skill.id}', '${m.id}')" class="p-1.5 text-faint-theme hover:text-rose-400 transition-colors" title="Elimina tappa">
                                    <i class="ph ph-trash text-base"></i>
                                </button>
                            </div>
                        `).join('')}
                    </div>`}
            </div>
        `;
    }

    // --- TAB 2: APPUNTI & DIARIO (MARKDOWN STUDIO) ---
    function renderNotesTab(el, skill) {
        const sortedNotes = [...skill.notes].sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            return (b.updatedAt || '').localeCompare(a.updatedAt || '');
        });

        if (sortedNotes.length > 0 && (!selectedNoteId || !sortedNotes.some(n => n.id === selectedNoteId))) {
            selectedNoteId = sortedNotes[0].id;
        }
        const activeNote = sortedNotes.find(n => n.id === selectedNoteId) || null;

        el.innerHTML = `
            <div class="grid grid-cols-1 xl:grid-cols-12 gap-5">
                <!-- Notes List -->
                <div class="xl:col-span-4 surface-panel rounded-3xl p-4 space-y-3">
                    <div class="flex items-center justify-between">
                        <h3 class="text-sm font-bold">I tuoi Appunti (${sortedNotes.length})</h3>
                        <button type="button" onclick="createNote('${skill.id}')" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold">
                            + Nuovo Appunto
                        </button>
                    </div>
                    <div class="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                        ${sortedNotes.length === 0
                            ? `<p class="text-xs text-faint-theme italic py-6 text-center">Nessun appunto ancora. Crea la tua prima nota!</p>`
                            : sortedNotes.map(n => {
                                const active = activeNote && n.id === activeNote.id;
                                return `
                                    <div onclick="selectSkillNote('${n.id}')"
                                         class="p-3 rounded-2xl border cursor-pointer transition-all ${active
                                             ? 'bg-indigo-500/15 border-indigo-400/40'
                                             : 'surface-card'}">
                                        <div class="flex items-center justify-between gap-2 mb-1">
                                            <span class="text-xs font-bold truncate flex items-center gap-1.5">
                                                ${n.pinned ? '<i class="ph ph-push-pin-fill text-amber-400"></i>' : ''}
                                                ${escapeHtml(n.title)}
                                            </span>
                                            <span class="text-[10px] text-faint-theme shrink-0">${formatDateShort(n.updatedAt)}</span>
                                        </div>
                                        <p class="text-[11px] text-faint-theme line-clamp-2">${escapeHtml(n.content.replace(/[#*`>-]/g, '').trim() || 'Appunto vuoto...')}</p>
                                    </div>
                                `;
                            }).join('')}
                    </div>
                </div>

                <!-- Note Editor & Preview -->
                <div class="xl:col-span-8 surface-panel rounded-3xl p-5 flex flex-col gap-3 min-h-[520px]">
                    ${!activeNote
                        ? `<div class="flex-1 flex flex-col items-center justify-center text-center py-12">
                                <i class="ph ph-notebook text-4xl text-indigo-400/60 mb-3"></i>
                                <h4 class="font-bold text-base mb-1">Nessun appunto selezionato</h4>
                                <p class="text-xs text-faint-theme mb-4">Crea un nuovo appunto per scrivere schemi, lezioni, esercizi o template in Markdown.</p>
                                <button type="button" onclick="createNote('${skill.id}')" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">+ Crea Appunto</button>
                           </div>`
                        : `
                            <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                                <input type="text" value="${escapeHtml(activeNote.title)}"
                                       onchange="updateNoteTitle('${skill.id}', '${activeNote.id}', this.value)"
                                       class="flex-1 min-w-[200px] bg-transparent text-lg font-bold focus:outline-none">
                                <div class="flex items-center gap-1.5">
                                    <div class="flex rounded-xl surface-card p-0.5 text-[11px] font-semibold">
                                        ${['edit', 'split', 'preview'].map(mode => `
                                            <button type="button" onclick="setNoteEditorMode('${mode}')"
                                                    class="px-2.5 py-1 rounded-lg transition-colors ${noteEditorMode === mode ? 'bg-indigo-600 text-white' : 'text-muted-theme'}">
                                                ${mode === 'edit' ? 'Scrivi' : mode === 'split' ? 'Split' : 'Anteprima'}
                                            </button>
                                        `).join('')}
                                    </div>
                                    <button type="button" onclick="toggleNotePin('${skill.id}', '${activeNote.id}')"
                                            class="p-2 rounded-xl surface-card ${activeNote.pinned ? 'text-amber-400' : 'text-faint-theme'}" title="Fissa in alto">
                                        <i class="ph ph-push-pin${activeNote.pinned ? '-fill' : ''} text-base"></i>
                                    </button>
                                    <button type="button" onclick="deleteNote('${skill.id}', '${activeNote.id}')"
                                            class="p-2 rounded-xl surface-card text-rose-400 hover:bg-rose-500/15" title="Elimina appunto">
                                        <i class="ph ph-trash text-base"></i>
                                    </button>
                                </div>
                            </div>

                            <!-- Formatting Toolbar + Tags -->
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <div class="flex items-center gap-1 flex-wrap">
                                    <button type="button" onclick="insertMd('## ', '')" class="px-2 py-1 rounded-lg surface-card text-xs font-bold" title="Titolo">H2</button>
                                    <button type="button" onclick="insertMd('**', '**')" class="px-2 py-1 rounded-lg surface-card text-xs font-bold" title="Grassetto">B</button>
                                    <button type="button" onclick="insertMd('*', '*')" class="px-2 py-1 rounded-lg surface-card text-xs italic" title="Corsivo">I</button>
                                    <button type="button" onclick="insertMd('- ', '')" class="px-2 py-1 rounded-lg surface-card text-xs" title="Lista">• Lista</button>
                                    <button type="button" onclick="insertMd('- [ ] ', '')" class="px-2 py-1 rounded-lg surface-card text-xs" title="Checklist">☑ Task</button>
                                    <button type="button" onclick="insertMd('> ', '')" class="px-2 py-1 rounded-lg surface-card text-xs" title="Citazione">❝ Nota</button>
                                    <button type="button" onclick="insertMd('\`', '\`')" class="px-2 py-1 rounded-lg surface-card text-xs font-mono" title="Codice">&lt;/&gt;</button>
                                </div>
                                <input type="text" value="${escapeHtml(activeNote.tags.join(', '))}" placeholder="Tag: teoria, bozza..."
                                       onchange="updateNoteTags('${skill.id}', '${activeNote.id}', this.value)"
                                       class="field-input rounded-lg px-2.5 py-1 text-xs w-44">
                            </div>

                            <!-- Editor / Preview Area -->
                            <div class="flex-1 grid ${noteEditorMode === 'split' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'} gap-4 min-h-[360px]">
                                ${noteEditorMode !== 'preview' ? `
                                    <textarea id="noteMarkdownTextarea"
                                              oninput="onNoteContentInput('${skill.id}', '${activeNote.id}', this.value)"
                                              placeholder="Scrivi qui in Markdown... supporta # titoli, **grassetto**, - liste, - [ ] checklist, \`codice\`, > citazioni"
                                              class="field-input w-full h-full min-h-[340px] rounded-2xl p-4 text-sm font-mono leading-relaxed resize-y">${escapeHtml(activeNote.content)}</textarea>
                                ` : ''}
                                ${noteEditorMode !== 'edit' ? `
                                    <div id="noteLivePreview" class="surface-card rounded-2xl p-4 overflow-y-auto max-h-[460px] md-preview">
                                        ${renderMarkdown(activeNote.content)}
                                    </div>
                                ` : ''}
                            </div>
                        `}
                </div>
            </div>
        `;
    }

    // --- TAB 3: RISORSE DI APPRENDIMENTO (MULTI-FORMAT) ---
    function renderResourcesTab(el, skill) {
        const filtered = skill.resources.filter(r => {
            if (resourceFormatFilter !== 'all' && r.format !== resourceFormatFilter) return false;
            if (resourceStatusFilter !== 'all' && r.status !== resourceStatusFilter) return false;
            return true;
        }).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

        el.innerHTML = `
            <div class="surface-panel rounded-3xl p-5 sm:p-6 space-y-5">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 class="text-base font-bold">Risorse di Apprendimento (Tutti i Formati)</h3>
                        <p class="text-xs text-faint-theme">Link, Video YouTube, PDF, Spartiti, Audio, Immagini, Libri, Snippet o File locali</p>
                    </div>
                    <button type="button" onclick="openResourceModal()" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5">
                        <i class="ph ph-plus-bold"></i> Aggiungi Risorsa
                    </button>
                </div>

                <!-- Filters -->
                <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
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

                <!-- Resource Cards -->
                ${filtered.length === 0
                    ? `<div class="text-center py-12 text-xs text-faint-theme">
                            <i class="ph ph-books text-3xl text-indigo-400/50 mb-2 block"></i>
                            Nessuna risorsa trovata. Carica PDF, audio, video, link o esercizi!
                       </div>`
                    : `<div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        ${filtered.map(r => {
                            const fmt = RESOURCE_FORMATS[r.format] || RESOURCE_FORMATS.other;
                            const st = RESOURCE_STATUSES[r.status] || RESOURCE_STATUSES.todo;
                            const safeUrl = sanitizeUrl(r.url);
                            const ytId = extractYoutubeId(safeUrl);
                            const hasPreview = Boolean(r.fileId || ytId || r.content || (safeUrl && ['image', 'audio', 'video', 'pdf'].includes(r.format)));
                            return `
                                <div class="surface-card rounded-2xl p-4 flex flex-col justify-between gap-3">
                                    <div>
                                        <div class="flex items-start justify-between gap-2 mb-2">
                                            <div class="flex items-center gap-1.5 flex-wrap">
                                                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${fmt.badge}">
                                                    <i class="ph ${fmt.icon}"></i> ${fmt.label}
                                                </span>
                                                <select onchange="updateResourceStatus('${skill.id}', '${r.id}', this.value)"
                                                        class="px-2 py-0.5 rounded-full text-[10px] font-semibold border ${st.cls} bg-transparent cursor-pointer focus:outline-none">
                                                    ${Object.entries(RESOURCE_STATUSES).map(([k, v]) => `<option value="${k}" class="bg-slate-900 text-white" ${r.status === k ? 'selected' : ''}>${v.label}</option>`).join('')}
                                                </select>
                                            </div>
                                            <div class="flex items-center gap-1 shrink-0">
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

                                        ${r.author || r.bookmark ? `<div class="text-[11px] text-indigo-300 mb-1">${escapeHtml(r.author)}${r.author && r.bookmark ? ' · ' : ''}${escapeHtml(r.bookmark)}</div>` : ''}
                                        ${r.fileName ? `<div class="text-[11px] text-emerald-300 flex items-center gap-1 mb-1"><i class="ph ph-paperclip"></i> ${escapeHtml(r.fileName)} (${formatBytes(r.fileSize)})</div>` : ''}
                                        ${r.content ? `<pre class="text-[11px] font-mono bg-black/30 border border-white/10 rounded-xl p-2.5 text-slate-300 line-clamp-3 whitespace-pre-wrap mb-1">${escapeHtml(r.content)}</pre>` : ''}
                                        ${r.notes ? `<p class="text-xs text-muted-theme line-clamp-2">${escapeHtml(r.notes)}</p>` : ''}
                                        ${r.tags.length > 0 ? `<div class="flex flex-wrap gap-1 mt-2">${r.tags.map(t => `<span class="px-1.5 py-0.5 rounded bg-white/5 text-[10px] text-faint-theme">#${escapeHtml(t)}</span>`).join('')}</div>` : ''}
                                    </div>

                                    <div class="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
                                        <div class="flex items-center gap-2">
                                            ${hasPreview ? `
                                                <button type="button" onclick="openResourceViewer('${skill.id}', '${r.id}')"
                                                        class="px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 text-xs font-semibold flex items-center gap-1">
                                                    <i class="ph ph-eye"></i> Apri / Anteprima
                                                </button>
                                            ` : ''}
                                            ${safeUrl ? `
                                                <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer"
                                                   class="px-3 py-1.5 rounded-lg surface-card text-xs font-semibold hover:text-indigo-300 flex items-center gap-1">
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
        `;
    }

    // --- TAB 4: PRATICA & SESSIONI ---
    function renderPracticeTab(el, skill) {
        const totalMins = skill.sessions.reduce((a, b) => a + b.minutes, 0);
        const avgMins = skill.sessions.length ? Math.round(totalMins / skill.sessions.length) : 0;
        const isThisTimer = timerState.skillId === skill.id;
        const displaySeconds = isThisTimer ? timerState.seconds : 0;

        el.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <!-- Live Timer + Stats -->
                <div class="lg:col-span-5 space-y-4">
                    <div class="surface-panel rounded-3xl p-6 text-center">
                        <div class="text-xs font-bold uppercase tracking-wider text-faint-theme mb-2">Timer di Pratica Live</div>
                        <div id="practiceTimerDisplay" class="text-4xl sm:text-5xl font-extrabold font-mono tracking-tight my-3 text-indigo-300">
                            ${formatTimerClock(displaySeconds)}
                        </div>
                        <div class="flex items-center justify-center gap-2.5 mb-4">
                            ${timerState.running && isThisTimer
                                ? `<button type="button" onclick="pausePracticeTimer()" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5"><i class="ph ph-pause-fill"></i> Pausa</button>`
                                : `<button type="button" onclick="startPracticeTimer('${skill.id}')" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"><i class="ph ph-play-fill"></i> Avvia</button>`}
                            <button type="button" onclick="resetPracticeTimer()" class="px-3.5 py-2 rounded-xl surface-card text-xs font-semibold">Reset</button>
                            <button type="button" onclick="finishPracticeTimer('${skill.id}')" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold">Salva Sessione</button>
                        </div>
                        <button type="button" onclick="openPracticeModal()" class="text-xs text-indigo-400 hover:text-indigo-300 font-semibold">
                            + Registra sessione manuale
                        </button>
                    </div>

                    <div class="grid grid-cols-2 gap-3">
                        <div class="surface-panel rounded-2xl p-4">
                            <div class="text-xs text-faint-theme">Tempo Totale</div>
                            <div class="text-xl font-extrabold mt-1">${formatDuration(totalMins)}</div>
                        </div>
                        <div class="surface-panel rounded-2xl p-4">
                            <div class="text-xs text-faint-theme">Media Sessione</div>
                            <div class="text-xl font-extrabold mt-1">${formatDuration(avgMins)}</div>
                        </div>
                    </div>
                </div>

                <!-- Session Log History -->
                <div class="lg:col-span-7 surface-panel rounded-3xl p-5 sm:p-6">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="text-base font-bold">Diario Sessioni (${skill.sessions.length})</h3>
                        <button type="button" onclick="openPracticeModal()" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">+ Registra</button>
                    </div>
                    ${skill.sessions.length === 0
                        ? `<p class="text-xs text-faint-theme italic py-10 text-center">Ancora nessuna sessione registrata per questa skill.</p>`
                        : `<div class="space-y-2.5 max-h-[440px] overflow-y-auto pr-1">
                            ${[...skill.sessions].sort((a, b) => b.date.localeCompare(a.date)).map(s => `
                                <div class="surface-card rounded-2xl p-3.5 flex items-start justify-between gap-3">
                                    <div class="min-w-0">
                                        <div class="flex items-center gap-2 flex-wrap">
                                            <span class="text-xs font-bold text-emerald-400">${s.minutes} min</span>
                                            <span class="text-[11px] text-faint-theme">${escapeHtml(s.date)}</span>
                                            <span class="text-[11px]">${'⭐'.repeat(s.rating)}</span>
                                        </div>
                                        <div class="text-sm font-semibold mt-0.5">${escapeHtml(s.topic)}</div>
                                        ${s.notes ? `<p class="text-xs text-muted-theme mt-1">${escapeHtml(s.notes)}</p>` : ''}
                                    </div>
                                    <button type="button" onclick="deletePracticeSession('${skill.id}', '${s.id}')" class="p-1 text-faint-theme hover:text-rose-400 shrink-0">
                                        <i class="ph ph-trash text-base"></i>
                                    </button>
                                </div>
                            `).join('')}
                        </div>`}
                </div>
            </div>
        `;
    }

    // --- TAB 5: TOOLKIT & TUTTO IL NECESSARIO ---
    function renderToolkitTab(el, skill) {
        el.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <!-- Attrezzatura, Software & Setup -->
                <div class="lg:col-span-7 surface-panel rounded-3xl p-5 space-y-4">
                    <div>
                        <h3 class="text-base font-bold">Strumenti, Attrezzatura &amp; Software</h3>
                        <p class="text-xs text-faint-theme">Tutto ciò che serve per praticare o lavorare su questa skill</p>
                    </div>

                    <form onsubmit="addToolkitItem(event, '${skill.id}')" class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <input type="text" id="newTkName" required placeholder="Es. Ance 2.5, Microfono, Account Canva..."
                               class="sm:col-span-5 field-input rounded-xl px-3 py-2 text-xs sm:text-sm">
                        <select id="newTkStatus" class="sm:col-span-3 field-input rounded-xl px-2.5 py-2 text-xs">
                            <option value="ready">✅ Pronto</option>
                            <option value="needed">🛒 Da procurare</option>
                            <option value="setup">⚙️ Da settare</option>
                        </select>
                        <input type="text" id="newTkNote" placeholder="Nota breve..."
                               class="sm:col-span-3 field-input rounded-xl px-3 py-2 text-xs">
                        <button type="submit" class="sm:col-span-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold">+</button>
                    </form>

                    ${skill.toolkit.length === 0
                        ? `<p class="text-xs text-faint-theme italic py-4 text-center">Nessuno strumento inserito.</p>`
                        : `<div class="space-y-2">
                            ${skill.toolkit.map(t => {
                                const st = TOOLKIT_STATUSES[t.status] || TOOLKIT_STATUSES.needed;
                                return `
                                    <div class="surface-card rounded-2xl p-3 flex items-center justify-between gap-3">
                                        <div class="min-w-0 flex-1">
                                            <div class="flex items-center gap-2 flex-wrap">
                                                <span class="text-sm font-semibold">${escapeHtml(t.name)}</span>
                                                <select onchange="updateToolkitStatus('${skill.id}', '${t.id}', this.value)"
                                                        class="px-2 py-0.5 rounded-full text-[10px] font-semibold border ${st.cls} bg-transparent cursor-pointer focus:outline-none">
                                                    ${Object.entries(TOOLKIT_STATUSES).map(([k, v]) => `<option value="${k}" class="bg-slate-900 text-white" ${t.status === k ? 'selected' : ''}>${v.label}</option>`).join('')}
                                                </select>
                                            </div>
                                            ${t.note ? `<p class="text-xs text-faint-theme mt-0.5">${escapeHtml(t.note)}</p>` : ''}
                                        </div>
                                        <button type="button" onclick="deleteToolkitItem('${skill.id}', '${t.id}')" class="p-1 text-faint-theme hover:text-rose-400">
                                            <i class="ph ph-trash text-base"></i>
                                        </button>
                                    </div>
                                `;
                            }).join('')}
                        </div>`}
                </div>

                <!-- Right Column: Link Rapidi + Domande Aperte -->
                <div class="lg:col-span-5 space-y-5">
                    <div class="surface-panel rounded-3xl p-5 space-y-3">
                        <h3 class="text-base font-bold">Link Rapidi &amp; Utility</h3>
                        <form onsubmit="addQuickLink(event, '${skill.id}')" class="flex gap-2">
                            <input type="text" id="newQlLabel" required placeholder="Nome" class="w-1/3 field-input rounded-xl px-3 py-2 text-xs">
                            <input type="url" id="newQlUrl" required placeholder="https://..." class="flex-1 field-input rounded-xl px-3 py-2 text-xs">
                            <button type="submit" class="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">+</button>
                        </form>
                        <div class="flex flex-wrap gap-2">
                            ${skill.quickLinks.length === 0
                                ? `<span class="text-xs text-faint-theme italic">Nessun link rapido.</span>`
                                : skill.quickLinks.map(q => {
                                    const safe = sanitizeUrl(q.url);
                                    return `
                                        <div class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl surface-card text-xs font-semibold">
                                            <a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer" class="hover:text-indigo-300 flex items-center gap-1">
                                                <i class="ph ph-arrow-square-out"></i> ${escapeHtml(q.label)}
                                            </a>
                                            <button type="button" onclick="deleteQuickLink('${skill.id}', '${q.id}')" class="text-faint-theme hover:text-rose-400 ml-1"><i class="ph ph-x"></i></button>
                                        </div>
                                    `;
                                }).join('')}
                        </div>
                    </div>

                    <div class="surface-panel rounded-3xl p-5 space-y-3">
                        <h3 class="text-base font-bold">Domande Aperte &amp; Dubbi da Risolvere</h3>
                        <form onsubmit="addQuestion(event, '${skill.id}')" class="flex gap-2">
                            <input type="text" id="newQuestionText" required placeholder="Cosa vuoi approfondire o chiedere?" class="flex-1 field-input rounded-xl px-3 py-2 text-xs">
                            <button type="submit" class="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">+</button>
                        </form>
                        <div class="space-y-2 max-h-64 overflow-y-auto pr-1">
                            ${skill.questions.length === 0
                                ? `<p class="text-xs text-faint-theme italic">Nessuna domanda aperta.</p>`
                                : skill.questions.map(q => `
                                    <div class="surface-card rounded-xl p-3 space-y-1.5">
                                        <div class="flex items-start gap-2">
                                            <input type="checkbox" ${q.resolved ? 'checked' : ''} onchange="toggleQuestion('${skill.id}', '${q.id}')" class="mt-0.5 accent-emerald-500 cursor-pointer">
                                            <span class="flex-1 text-xs font-semibold ${q.resolved ? 'line-through text-faint-theme' : ''}">${escapeHtml(q.text)}</span>
                                            <button type="button" onclick="deleteQuestion('${skill.id}', '${q.id}')" class="text-faint-theme hover:text-rose-400"><i class="ph ph-trash text-sm"></i></button>
                                        </div>
                                        <input type="text" value="${escapeHtml(q.answer)}" placeholder="Scrivi risposta o soluzione trovata..."
                                               onchange="updateQuestionAnswer('${skill.id}', '${q.id}', this.value)"
                                               class="w-full bg-black/20 rounded-lg px-2.5 py-1 text-[11px] text-muted-theme focus:outline-none">
                                    </div>
                                `).join('')}
                        </div>
                    </div>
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
                document.getElementById('skillCategory').value = s.category;
                document.getElementById('skillLevel').value = s.level;
                document.getElementById('skillColor').value = s.color;
                document.getElementById('skillProgress').value = s.progress;
                document.getElementById('skillGoal').value = s.goal;
                document.getElementById('skillFocus').value = s.focus;
            }
        } else {
            document.getElementById('skillModalTitle').textContent = 'Nuova Skill';
            document.getElementById('skillEmoji').value = '🎯';
            document.getElementById('skillProgress').value = 10;
        }
        openModal('skillModal');
        setTimeout(() => document.getElementById('skillTitle').focus(), 100);
    };

    document.getElementById('skillForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const payload = {
            emoji: document.getElementById('skillEmoji').value.trim() || '🎯',
            title: document.getElementById('skillTitle').value.trim(),
            category: document.getElementById('skillCategory').value.trim() || 'Altro',
            level: document.getElementById('skillLevel').value,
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
            activeTab = 'roadmap';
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

    window.updateSkillLevel = function (skillId, level) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        s.level = level;
        s.updatedAt = new Date().toISOString();
        saveData();
        renderSidebar();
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

    window.updateManualProgress = function (skillId, val) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        s.progress = Number(val) || 0;
        saveData();
        renderSidebar();
        renderMainWorkspace();
    };

    // --- MILESTONES ---
    window.addMilestone = function (e, skillId) {
        e.preventDefault();
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        const titleEl = document.getElementById('newMilestoneTitle');
        const phaseEl = document.getElementById('newMilestonePhase');
        const title = titleEl.value.trim();
        if (!title) return;
        s.milestones.push({ id: uid('ms'), title, phase: phaseEl.value.trim(), done: false });
        recalcSkillProgress(s);
        saveData();
        renderAll();
    };

    window.toggleMilestone = function (skillId, msId) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        const m = s.milestones.find(item => item.id === msId);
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

    // --- NOTES STUDIO ---
    window.selectSkillNote = function (noteId) {
        selectedNoteId = noteId;
        renderMainWorkspace();
    };

    window.setNoteEditorMode = function (mode) {
        noteEditorMode = mode;
        renderMainWorkspace();
    };

    window.createNote = function (skillId) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        const note = {
            id: uid('note'),
            title: 'Nuovo Appunto',
            content: '',
            tags: [],
            pinned: false,
            updatedAt: new Date().toISOString()
        };
        s.notes.unshift(note);
        selectedNoteId = note.id;
        saveData();
        renderMainWorkspace();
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

    window.onNoteContentInput = function (skillId, noteId, content) {
        const s = appData.skills.find(item => item.id === skillId);
        const n = s?.notes.find(item => item.id === noteId);
        if (!n) return;
        n.content = content;
        n.updatedAt = new Date().toISOString();
        const preview = document.getElementById('noteLivePreview');
        if (preview) preview.innerHTML = renderMarkdown(content);

        clearTimeout(noteSaveTimer);
        noteSaveTimer = setTimeout(() => saveData(), 400);
    };

    window.insertMd = function (before, after) {
        const ta = document.getElementById('noteMarkdownTextarea');
        if (!ta) return;
        const start = ta.selectionStart;
        const end = ta.selectionEnd;
        const selected = ta.value.slice(start, end);
        const updated = ta.value.slice(0, start) + before + selected + after + ta.value.slice(end);
        ta.value = updated;
        ta.focus();
        ta.selectionStart = start + before.length;
        ta.selectionEnd = start + before.length + selected.length;
        ta.dispatchEvent(new Event('input'));
    };

    // --- RESOURCES (MULTI-FORMAT + FILE UPLOAD + PREVIEW) ---
    window.setResourceFormatFilter = function (fmt) {
        resourceFormatFilter = fmt;
        renderMainWorkspace();
    };

    window.setResourceStatusFilter = function (st) {
        resourceStatusFilter = st;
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
        if (!file) return;
        setChosenResourceFile(file);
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
        if (!titleInput.value.trim()) {
            titleInput.value = file.name.replace(/\.[^.]+$/, '');
        }
        document.getElementById('resFormat').value = detectFormatFromFile(file);
        onResourceFormatChange();
        applyPendingFileUI();
    }

    window.clearPendingFile = function () {
        if (pendingFilePayload) {
            pendingFilePayload = { ...pendingFilePayload, fileObj: null, cleared: true };
        }
        document.getElementById('resFileInput').value = '';
        applyPendingFileUI();
    };

    // Drag & Drop handlers on resource modal dropzone
    const dropzone = document.getElementById('resDropzone');
    ['dragenter', 'dragover'].forEach(ev => {
        dropzone.addEventListener(ev, (e) => {
            e.preventDefault();
            dropzone.classList.add('dropzone-active');
        });
    });
    ['dragleave', 'drop'].forEach(ev => {
        dropzone.addEventListener(ev, (e) => {
            e.preventDefault();
            dropzone.classList.remove('dropzone-active');
        });
    });
    dropzone.addEventListener('drop', (e) => {
        const file = e.dataTransfer?.files?.[0];
        if (file) setChosenResourceFile(file);
    });

    window.openResourceModal = function (resId = null) {
        editingResourceId = resId;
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
                    pendingFilePayload = {
                        fileObj: null,
                        fileId: r.fileId,
                        fileName: r.fileName,
                        fileType: r.fileType,
                        fileSize: r.fileSize,
                        cleared: false
                    };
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
                    if (existing?.fileId && existing.fileId !== pendingFilePayload.fileId) {
                        deleteFileFromIDB(existing.fileId);
                    }
                    // If small text file, also extract text for quick search/cloud sync!
                    if (pendingFilePayload.fileSize < 120000 && /\.(txt|md|json|csv)$/i.test(pendingFilePayload.fileName) && !document.getElementById('resContent').value.trim()) {
                        document.getElementById('resContent').value = await pendingFilePayload.fileObj.text();
                    }
                } catch (err) {
                    console.error('File save error:', err);
                    showToast('Errore salvataggio file locale nel browser.', 'error');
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
            showToast('Risorsa aggiunta!', 'success');
        }

        saveData();
        closeModal('resourceModal');
        renderAll();
    });

    window.updateResourceStatus = function (skillId, resId, status) {
        const s = appData.skills.find(item => item.id === skillId);
        const r = s?.resources.find(item => item.id === resId);
        if (!r) return;
        r.status = status;
        saveData();
    };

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
            showToast('Contenuto copiato negli appunti!', 'success');
        } catch {
            showToast('Impossibile copiare automaticamente.', 'warning');
        }
    };

    window.openResourceViewer = async function (skillId, resId) {
        const s = appData.skills.find(item => item.id === skillId);
        const r = s?.resources.find(item => item.id === resId);
        if (!r) return;

        if (activeObjectUrl) {
            URL.revokeObjectURL(activeObjectUrl);
            activeObjectUrl = null;
        }

        const body = document.getElementById('viewerBody');
        const extBtn = document.getElementById('viewerExternalBtn');
        document.getElementById('viewerTitle').textContent = r.title;
        document.getElementById('viewerMeta').textContent = `${RESOURCE_FORMATS[r.format]?.label || r.format}${r.fileName ? ` · ${r.fileName}` : ''}`;
        extBtn.classList.add('hidden');
        body.innerHTML = `<div class="py-12 text-center text-xs text-faint-theme">Caricamento anteprima...</div>`;
        openModal('viewerModal');

        const safeUrl = sanitizeUrl(r.url);
        const ytId = extractYoutubeId(safeUrl);

        if (r.fileId) {
            try {
                const record = await getFileFromIDB(r.fileId);
                if (!record || !record.blob) {
                    body.innerHTML = `<div class="p-6 text-center text-sm text-amber-300">File locale non trovato in questo browser (i file caricati restano salvati nel browser in cui li hai aggiunti).</div>`;
                    return;
                }
                activeObjectUrl = URL.createObjectURL(record.blob);
                extBtn.href = activeObjectUrl;
                extBtn.download = record.name || r.fileName || 'risorsa';
                extBtn.classList.remove('hidden');

                const mime = (record.type || r.fileType || '').toLowerCase();
                if (mime.includes('pdf') || r.format === 'pdf') {
                    body.innerHTML = `<iframe src="${activeObjectUrl}" class="w-full h-[70vh] rounded-2xl border border-white/10 bg-white"></iframe>`;
                } else if (mime.startsWith('image/') || r.format === 'image') {
                    body.innerHTML = `<div class="flex justify-center"><img src="${activeObjectUrl}" alt="${escapeHtml(r.title)}" class="max-h-[70vh] rounded-2xl object-contain"></div>`;
                } else if (mime.startsWith('audio/') || r.format === 'audio') {
                    body.innerHTML = `<div class="p-8 surface-card rounded-2xl text-center space-y-4"><i class="ph ph-music-notes text-5xl text-purple-400"></i><audio controls autoplay class="w-full" src="${activeObjectUrl}"></audio></div>`;
                } else if (mime.startsWith('video/') || r.format === 'video') {
                    body.innerHTML = `<video controls class="w-full max-h-[70vh] rounded-2xl bg-black" src="${activeObjectUrl}"></video>`;
                } else if (mime.startsWith('text/') || r.content) {
                    const txt = r.content || await record.blob.text();
                    body.innerHTML = `<pre class="p-4 rounded-2xl bg-black/50 border border-white/10 text-xs font-mono whitespace-pre-wrap overflow-x-auto">${escapeHtml(txt)}</pre>`;
                } else {
                    body.innerHTML = `<div class="p-8 text-center space-y-3"><i class="ph ph-file text-4xl text-indigo-400"></i><p class="text-sm">Anteprima diretta non disponibile per questo formato (${escapeHtml(record.name)}).</p><p class="text-xs text-faint-theme">Usa il pulsante "Apri / Scarica" in alto a destra.</p></div>`;
                }
                return;
            } catch (err) {
                console.error('Viewer IDB error:', err);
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
            if (r.format === 'image') {
                body.innerHTML = `<div class="flex justify-center"><img src="${escapeHtml(safeUrl)}" alt="${escapeHtml(r.title)}" class="max-h-[70vh] rounded-2xl object-contain"></div>`;
            } else if (r.format === 'audio') {
                body.innerHTML = `<div class="p-8 surface-card rounded-2xl text-center"><audio controls class="w-full" src="${escapeHtml(safeUrl)}"></audio></div>`;
            } else if (r.format === 'video') {
                body.innerHTML = `<video controls class="w-full max-h-[70vh] rounded-2xl bg-black" src="${escapeHtml(safeUrl)}"></video>`;
            } else if (r.format === 'pdf') {
                body.innerHTML = `<iframe src="${escapeHtml(safeUrl)}" class="w-full h-[70vh] rounded-2xl border border-white/10 bg-white"></iframe>`;
            }
            return;
        }

        if (r.content) {
            body.innerHTML = `<pre class="p-4 rounded-2xl bg-black/50 border border-white/10 text-xs sm:text-sm font-mono whitespace-pre-wrap overflow-x-auto leading-relaxed">${escapeHtml(r.content)}</pre>`;
        }
    };

    window.closeViewerModal = function () {
        document.getElementById('viewerBody').innerHTML = '';
        if (activeObjectUrl) {
            URL.revokeObjectURL(activeObjectUrl);
            activeObjectUrl = null;
        }
        closeModal('viewerModal');
    };

    // --- PRACTICE TIMER & SESSIONS ---
    window.startPracticeTimer = function (skillId) {
        if (timerState.skillId && timerState.skillId !== skillId) {
            timerState.seconds = 0;
        }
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

    window.finishPracticeTimer = function (skillId) {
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
        showToast('Sessione di pratica registrata!', 'success');
    });

    window.deletePracticeSession = function (skillId, sessId) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        s.sessions = s.sessions.filter(item => item.id !== sessId);
        saveData();
        renderAll();
    };

    // --- TOOLKIT, QUICK LINKS & QUESTIONS ---
    window.addToolkitItem = function (e, skillId) {
        e.preventDefault();
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        const name = document.getElementById('newTkName').value.trim();
        if (!name) return;
        s.toolkit.push({
            id: uid('tk'),
            name,
            status: document.getElementById('newTkStatus').value,
            note: document.getElementById('newTkNote').value.trim()
        });
        saveData();
        renderAll();
    };

    window.updateToolkitStatus = function (skillId, tkId, status) {
        const s = appData.skills.find(item => item.id === skillId);
        const t = s?.toolkit.find(item => item.id === tkId);
        if (!t) return;
        t.status = status;
        saveData();
    };

    window.deleteToolkitItem = function (skillId, tkId) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        s.toolkit = s.toolkit.filter(item => item.id !== tkId);
        saveData();
        renderAll();
    };

    window.addQuickLink = function (e, skillId) {
        e.preventDefault();
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        const label = document.getElementById('newQlLabel').value.trim();
        const url = document.getElementById('newQlUrl').value.trim();
        if (!label || !url) return;
        s.quickLinks.push({ id: uid('ql'), label, url });
        saveData();
        renderMainWorkspace();
    };

    window.deleteQuickLink = function (skillId, qlId) {
        const s = appData.skills.find(item => item.id === skillId);
        if (!s) return;
        s.quickLinks = s.quickLinks.filter(item => item.id !== qlId);
        saveData();
        renderMainWorkspace();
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
    window.openBackupModal = function () {
        openModal('backupModal');
    };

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
                const parsed = JSON.parse(reader.result);
                appData = normalizeData(parsed);
                selectedSkillId = null;
                saveData(true);
                closeModal('backupModal');
                renderAll();
                showToast('Backup importato con successo!', 'success');
            } catch {
                showToast('File JSON non valido.', 'error');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    window.syncFromCloud = syncFromCloud;

    // Escape closes top modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeViewerModal();
            ['skillModal', 'resourceModal', 'practiceModal', 'backupModal', 'confirmModal'].forEach(closeModal);
        }
    });

    // --- INIT ---
    initTheme();
    loadInitialData();
})();
