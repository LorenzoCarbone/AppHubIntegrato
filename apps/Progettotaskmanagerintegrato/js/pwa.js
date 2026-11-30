// --- PWA INSTALLAZIONE & SERVICE WORKER ---
let deferredPwaPrompt = null;

function isPwaStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function updatePwaInstallButtons() {
    const installed = isPwaStandalone();
    const ids = ['pwaInstallHeaderBtn', 'pwaInstallMobileHeaderBtn', 'pwaInstallMobileBtn', 'pwaInstallSettingsBtn'];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        if (installed) {
            el.classList.add('hidden');
        } else {
            el.classList.remove('hidden');
        }
    });
}

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(err => {
            console.warn('SW registration skipped:', err);
        });
        updatePwaInstallButtons();
    });
} else {
    window.addEventListener('load', updatePwaInstallButtons);
}

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPwaPrompt = e;
    updatePwaInstallButtons();
});

window.addEventListener('appinstalled', () => {
    deferredPwaPrompt = null;
    updatePwaInstallButtons();
    if (typeof showToast === 'function') {
        showToast('Life Hub installata come app!', 'success');
    }
});

async function triggerPwaInstall() {
    if (isPwaStandalone()) {
        if (typeof showToast === 'function') showToast('App già in esecuzione in modalità installata!', 'info');
        return;
    }
    if (deferredPwaPrompt) {
        deferredPwaPrompt.prompt();
        const { outcome } = await deferredPwaPrompt.userChoice;
        if (outcome === 'accepted') {
            deferredPwaPrompt = null;
            updatePwaInstallButtons();
        }
        return;
    }

    // Fallback elegante con istruzioni rapide (es. iOS Safari o browser senza prompt automatico)
    const modal = document.getElementById('pwaInstallGuideModal');
    if (modal) {
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        const iosEl = document.getElementById('pwaGuideIOS');
        const otherEl = document.getElementById('pwaGuideOther');
        if (iosEl && otherEl) {
            if (isIOS) {
                iosEl.classList.remove('hidden');
                otherEl.classList.add('hidden');
            } else {
                iosEl.classList.add('hidden');
                otherEl.classList.remove('hidden');
            }
        }
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
    } else if (typeof showToast === 'function') {
        showToast('Usa il menu del browser -> "Installa app" o "Aggiungi a schermata Home"', 'info');
    }
}

function closePwaGuideModal() {
    const modal = document.getElementById('pwaInstallGuideModal');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
    }
}

window.triggerPwaInstall = triggerPwaInstall;
window.closePwaGuideModal = closePwaGuideModal;
window.updatePwaInstallButtons = updatePwaInstallButtons;
