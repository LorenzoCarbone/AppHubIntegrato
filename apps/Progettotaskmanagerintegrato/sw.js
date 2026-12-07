const CACHE_NAME = 'lifehub-os-v10';
const APP_SHELL = [
    './',
    './index.html',
    './css/style.css',
    './manifest.webmanifest',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './js/utils.js',
    './js/data.js',
    './js/state.js',
    './js/smartInput.js',
    './js/tasks.js',
    './js/subtasks.js',
    './js/contacts.js',
    './js/entities.js',
    './js/calendar.js',
    './js/touchManager.js',
    './js/pwa.js',
    './js/app.js'
];

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = req.url;
    // Non interferire mai con API Supabase o Google Calendar
    if (url.includes('supabase.co') || url.includes('googleapis.com')) {
        return;
    }

    // Network-first: codice sempre aggiornato, fallback in cache se offline
    event.respondWith(
        fetch(req)
            .then((res) => {
                if (res && res.status === 200 && res.type === 'basic') {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
                }
                return res;
            })
            .catch(() => caches.match(req))
    );
});
