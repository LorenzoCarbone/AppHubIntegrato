(() => {
    'use strict';

    // Rest Timer resilient to mobile background throttling:
    // - Timestamp-based remaining calculation
    // - Web Audio API clean 2-3 pulse chime (never endless ringing)
    // - Hardware-scheduled audio chime + optional silent MediaSession keep-alive
    // - Service Worker Notification when app is in background
    // - Screen Wake Lock when workout/timer is active
    // - Automatically resets to 00:00 when stopped or completed

    let state = {
        status: 'idle', // 'idle' | 'running' | 'paused'
        totalSeconds: 90,
        remainingMs: 0,
        endTime: null,
        exerciseName: 'Riposo libero',
        justFinished: false
    };

    let settings = {
        autoStartTimer: true,
        soundEnabled: true,
        backgroundKeepAlive: true,
        wakeLock: true
    };

    let tickInterval = null;
    let audioCtx = null;
    let scheduledNodes = [];
    let keepAliveAudio = null;
    let wakeLockSentinel = null;
    let finishedFlashTimeout = null;
    let listeners = [];

    function subscribe(fn) {
        listeners.push(fn);
        fn(getSnapshot());
    }

    function notifyUI() {
        const snap = getSnapshot();
        listeners.forEach(fn => {
            try { fn(snap); } catch (e) { console.error(e); }
        });
    }

    function getSnapshot() {
        let remMs = state.remainingMs;
        if (state.status === 'running' && state.endTime) {
            remMs = Math.max(0, state.endTime - Date.now());
        }
        return {
            status: state.status,
            totalSeconds: state.totalSeconds,
            remainingSeconds: Math.ceil(remMs / 1000),
            remainingMs: remMs,
            exerciseName: state.exerciseName,
            justFinished: state.justFinished
        };
    }

    function ensureAudioContext() {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) return null;
        if (!audioCtx) {
            audioCtx = new AudioCtor();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function clearScheduledAudio() {
        scheduledNodes.forEach(node => {
            try { node.stop(); } catch {}
            try { node.disconnect(); } catch {}
        });
        scheduledNodes = [];
    }

    // Plays a short, crisp, recognizable 3-beep gym chime (~0.9s total, never endless)
    function scheduleChimeAt(ctx, startAt) {
        const notes = [
            { freq: 880, offset: 0, dur: 0.14, gain: 0.32 },
            { freq: 1174.66, offset: 0.18, dur: 0.14, gain: 0.34 },
            { freq: 1318.51, offset: 0.36, dur: 0.32, gain: 0.38 }
        ];
        notes.forEach(n => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(n.freq, startAt + n.offset);

            g.gain.setValueAtTime(0.0001, startAt + n.offset);
            g.gain.exponentialRampToValueAtTime(n.gain, startAt + n.offset + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0001, startAt + n.offset + n.dur);

            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(startAt + n.offset);
            osc.stop(startAt + n.offset + n.dur + 0.02);
            scheduledNodes.push(osc);
        });
    }

    function playAlertSound(forceTest = false) {
        if (!forceTest && !settings.soundEnabled) return;
        try {
            const ctx = ensureAudioContext();
            if (ctx) {
                clearScheduledAudio();
                scheduleChimeAt(ctx, ctx.currentTime + 0.02);
            }
        } catch (e) {
            console.warn('Audio chime error:', e);
        }
        if ('vibrate' in navigator) {
            try { navigator.vibrate([180, 90, 220]); } catch {}
        }
    }

    // Generates a tiny silent WAV data URI for background media keep-alive on mobile browsers
    function createSilentWavUrl() {
        // 1 second of silent 8kHz mono 8-bit PCM WAV
        const sampleRate = 8000;
        const numSamples = sampleRate;
        const buffer = new ArrayBuffer(44 + numSamples);
        const view = new DataView(buffer);
        const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
        writeStr(0, 'RIFF');
        view.setUint32(4, 36 + numSamples, true);
        writeStr(8, 'WAVE');
        writeStr(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate, true);
        view.setUint16(32, 1, true);
        view.setUint16(34, 8, true);
        writeStr(36, 'data');
        view.setUint32(40, numSamples, true);
        for (let i = 44; i < 44 + numSamples; i++) view.setUint8(i, 128);
        const blob = new Blob([buffer], { type: 'audio/wav' });
        return URL.createObjectURL(blob);
    }

    function startBackgroundKeepAlive() {
        if (!settings.backgroundKeepAlive) return;
        try {
            if (!keepAliveAudio) {
                keepAliveAudio = new Audio(createSilentWavUrl());
                keepAliveAudio.loop = true;
                keepAliveAudio.volume = 0.01;
            }
            keepAliveAudio.play().catch(() => {});
            updateMediaSession();
        } catch {}
    }

    function stopBackgroundKeepAlive() {
        if (keepAliveAudio) {
            try {
                keepAliveAudio.pause();
                keepAliveAudio.currentTime = 0;
            } catch {}
        }
        if ('mediaSession' in navigator) {
            try {
                navigator.mediaSession.playbackState = 'none';
            } catch {}
        }
    }

    function updateMediaSession() {
        if (!('mediaSession' in navigator)) return;
        try {
            const snap = getSnapshot();
            const fmt = formatTime(snap.remainingSeconds);
            navigator.mediaSession.metadata = new MediaMetadata({
                title: `Riposo: ${fmt}`,
                artist: state.exerciseName || 'GymHub',
                album: 'Timer Palestra'
            });
            navigator.mediaSession.playbackState = state.status === 'running' ? 'playing' : 'paused';
            navigator.mediaSession.setActionHandler('pause', () => pause());
            navigator.mediaSession.setActionHandler('play', () => resume());
            navigator.mediaSession.setActionHandler('stop', () => stopAndReset());
        } catch {}
    }

    async function acquireWakeLock() {
        if (!settings.wakeLock || !('wakeLock' in navigator)) return;
        try {
            if (!wakeLockSentinel && !document.hidden) {
                wakeLockSentinel = await navigator.wakeLock.request('screen');
                wakeLockSentinel.addEventListener('release', () => {
                    wakeLockSentinel = null;
                });
            }
        } catch {}
    }

    function releaseWakeLock() {
        if (wakeLockSentinel) {
            try { wakeLockSentinel.release(); } catch {}
            wakeLockSentinel = null;
        }
    }

    function scheduleHardwareChime(delaySeconds) {
        if (!settings.soundEnabled || delaySeconds <= 0) return;
        const ctx = ensureAudioContext();
        if (!ctx) return;
        clearScheduledAudio();
        scheduleChimeAt(ctx, ctx.currentTime + delaySeconds);
    }

    function showSystemNotification(exName) {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        const title = 'Riposo terminato! 💪';
        const body = exName ? `Pronto per la prossima serie di ${exName}` : 'È ora della prossima serie!';
        const opts = {
            body,
            icon: './icons/icon-192.png',
            badge: './icons/icon-192.png',
            tag: 'gymhub-rest-timer',
            renotify: true,
            vibrate: [200, 100, 200]
        };

        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistration().then(reg => {
                if (reg && reg.showNotification) {
                    reg.showNotification(title, opts).catch(() => {});
                } else {
                    new Notification(title, opts);
                }
            }).catch(() => {
                try { new Notification(title, opts); } catch {}
            });
        } else {
            try { new Notification(title, opts); } catch {}
        }
    }

    function handleTimerComplete() {
        const finishedExercise = state.exerciseName;
        stopInterval();
        stopBackgroundKeepAlive();
        clearScheduledAudio();

        // Reset automatically to 00:00
        state.status = 'idle';
        state.remainingMs = 0;
        state.endTime = null;
        state.justFinished = true;

        // Play crisp audio + vibration (if audio was already hardware-scheduled while hidden,
        // playAlertSound only triggers if visible or if hardware chime wasn't active)
        if (!document.hidden || !settings.backgroundKeepAlive) {
            playAlertSound(false);
        } else if ('vibrate' in navigator) {
            try { navigator.vibrate([200, 100, 220]); } catch {}
        }

        if (document.hidden) {
            showSystemNotification(finishedExercise);
        }
        if (typeof window.showToast === 'function') {
            window.showToast(`Riposo finito (${finishedExercise})!`, 'success');
        }

        clearTimeout(finishedFlashTimeout);
        finishedFlashTimeout = setTimeout(() => {
            state.justFinished = false;
            notifyUI();
        }, 3000);

        notifyUI();
    }

    function startInterval() {
        stopInterval();
        tickInterval = setInterval(() => {
            if (state.status !== 'running' || !state.endTime) return;
            const rem = state.endTime - Date.now();
            if (rem <= 0) {
                handleTimerComplete();
            } else {
                state.remainingMs = rem;
                updateMediaSession();
                notifyUI();
            }
        }, 250);
    }

    function stopInterval() {
        if (tickInterval) {
            clearInterval(tickInterval);
            tickInterval = null;
        }
    }

    function start(seconds, exerciseName = 'Riposo') {
        const sec = Math.max(5, parseInt(seconds, 10) || 90);
        clearTimeout(finishedFlashTimeout);
        state.justFinished = false;
        state.totalSeconds = sec;
        state.remainingMs = sec * 1000;
        state.endTime = Date.now() + state.remainingMs;
        state.exerciseName = exerciseName || 'Riposo';
        state.status = 'running';

        ensureAudioContext();
        startBackgroundKeepAlive();
        scheduleHardwareChime(sec);
        acquireWakeLock();
        startInterval();
        notifyUI();
    }

    function startForExercise(exerciseName, restSeconds) {
        const sec = parseInt(restSeconds, 10);
        if (!sec || sec <= 0) {
            stopAndReset();
            return;
        }
        start(sec, exerciseName);
    }

    function setDuration(seconds, autoStart = false, exerciseName = null) {
        const sec = Math.max(5, parseInt(seconds, 10) || 90);
        if (exerciseName) state.exerciseName = exerciseName;
        if (autoStart) {
            start(sec, state.exerciseName);
            return;
        }
        stopInterval();
        clearScheduledAudio();
        stopBackgroundKeepAlive();
        state.status = 'paused';
        state.totalSeconds = sec;
        state.remainingMs = sec * 1000;
        state.endTime = null;
        state.justFinished = false;
        notifyUI();
    }

    function pause() {
        if (state.status !== 'running') return;
        const rem = state.endTime ? Math.max(0, state.endTime - Date.now()) : state.remainingMs;
        state.remainingMs = rem;
        state.endTime = null;
        state.status = 'paused';
        stopInterval();
        clearScheduledAudio();
        stopBackgroundKeepAlive();
        notifyUI();
    }

    function resume() {
        if (state.status === 'running') return;
        const remMs = state.remainingMs > 0 ? state.remainingMs : state.totalSeconds * 1000;
        state.remainingMs = remMs;
        state.endTime = Date.now() + remMs;
        state.status = 'running';
        state.justFinished = false;
        ensureAudioContext();
        startBackgroundKeepAlive();
        scheduleHardwareChime(remMs / 1000);
        acquireWakeLock();
        startInterval();
        notifyUI();
    }

    function toggle() {
        if (state.status === 'running') {
            pause();
        } else if (state.status === 'paused' && state.remainingMs > 0) {
            resume();
        } else {
            start(state.totalSeconds || 90, state.exerciseName);
        }
    }

    // Stops the timer and resets immediately to 00:00
    function stopAndReset() {
        clearTimeout(finishedFlashTimeout);
        stopInterval();
        clearScheduledAudio();
        stopBackgroundKeepAlive();
        state.status = 'idle';
        state.remainingMs = 0;
        state.endTime = null;
        state.justFinished = false;
        notifyUI();
    }

    function adjust(deltaSeconds) {
        if (state.status === 'idle') {
            const base = Math.max(5, (state.totalSeconds || 90) + deltaSeconds);
            state.totalSeconds = base;
            state.remainingMs = base * 1000;
            state.status = 'paused';
            notifyUI();
            return;
        }
        const currentRem = state.status === 'running' && state.endTime
            ? Math.max(0, state.endTime - Date.now())
            : state.remainingMs;
        const nextRem = Math.max(1000, currentRem + deltaSeconds * 1000);
        state.remainingMs = nextRem;
        if (nextRem / 1000 > state.totalSeconds) {
            state.totalSeconds = Math.ceil(nextRem / 1000);
        }
        if (state.status === 'running') {
            state.endTime = Date.now() + nextRem;
            scheduleHardwareChime(nextRem / 1000);
            updateMediaSession();
        }
        notifyUI();
    }

    function applySettings(newSettings) {
        settings = { ...settings, ...(newSettings || {}) };
        if (state.status === 'running') {
            if (!settings.backgroundKeepAlive) stopBackgroundKeepAlive();
            else startBackgroundKeepAlive();
            if (!settings.soundEnabled) clearScheduledAudio();
            else if (state.endTime) scheduleHardwareChime(Math.max(0.1, (state.endTime - Date.now()) / 1000));
        }
        if (settings.wakeLock) acquireWakeLock();
        else releaseWakeLock();
    }

    async function requestNotificationPermission() {
        if (!('Notification' in window)) {
            if (typeof window.showToast === 'function') window.showToast('Notifiche non supportate su questo browser.', 'warning');
            return 'unsupported';
        }
        try {
            const perm = await Notification.requestPermission();
            if (typeof window.showToast === 'function') {
                window.showToast(perm === 'granted' ? 'Notifiche timer attivate!' : 'Permesso notifiche non concesso.', perm === 'granted' ? 'success' : 'warning');
            }
            notifyUI();
            return perm;
        } catch {
            return 'denied';
        }
    }

    function formatTime(totalSec) {
        const s = Math.max(0, Math.floor(totalSec || 0));
        const m = Math.floor(s / 60);
        const r = s % 60;
        return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            if (state.status === 'running' && state.endTime) {
                const rem = state.endTime - Date.now();
                if (rem <= 0) {
                    handleTimerComplete();
                } else {
                    state.remainingMs = rem;
                    notifyUI();
                }
            }
            if (settings.wakeLock && state.status === 'running') {
                acquireWakeLock();
            }
        }
    });

    window.GymTimer = {
        subscribe,
        getSnapshot,
        start,
        startForExercise,
        setDuration,
        pause,
        resume,
        toggle,
        stopAndReset,
        adjust,
        playAlertSound,
        applySettings,
        requestNotificationPermission,
        acquireWakeLock,
        releaseWakeLock,
        formatTime
    };
})();
