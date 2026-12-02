// WORD FORGE - Procedural WebAudio system
export function createAudio() {
    // All sounds are procedural: oscillators and filtered noise, no files.
const MASTER_GAIN = 0.35;
    let ctx = null;
    let master = null;
    let noiseBuf = null;
    let muted = false;

    function getCtx() {
        if (!ctx) {
            try {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                ctx = new AC();
                master = ctx.createGain();
                master.gain.value = MASTER_GAIN;
                master.connect(ctx.destination);

                // 1s white noise buffer
                const rate = ctx.sampleRate;
                noiseBuf = ctx.createBuffer(1, rate, rate);
                const data = noiseBuf.getChannelData(0);
                for (let i = 0; i < rate; i++) {
                    data[i] = Math.random() * 2 - 1;
                }
            } catch (e) {
                ctx = null;
            }
        }
        if (ctx && ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }
        return ctx;
    }

    function playTone(freq, type, duration, startGain = 1, endGain = 0.001) {
        const c = getCtx();
        if (!c || muted) return;
        try {
            const osc = c.createOscillator();
            const g = c.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, c.currentTime);
            g.gain.setValueAtTime(startGain, c.currentTime);
            g.gain.exponentialRampToValueAtTime(endGain, c.currentTime + duration);
            osc.connect(g);
            g.connect(master);
            osc.start();
            osc.stop(c.currentTime + duration);
        } catch (e) {}
    }

    function playNoise(duration, filterFreq, qVal = 1, type = 'bandpass', startGain = 1, endGain = 0.001) {
        const c = getCtx();
        if (!c || muted || !noiseBuf) return;
        try {
            const src = c.createBufferSource();
            src.buffer = noiseBuf;
            const filt = c.createBiquadFilter();
            filt.type = type;
            filt.frequency.setValueAtTime(filterFreq, c.currentTime);
            filt.Q.value = qVal;
            const g = c.createGain();
            g.gain.setValueAtTime(startGain, c.currentTime);
            g.gain.exponentialRampToValueAtTime(endGain, c.currentTime + duration);
            src.connect(filt);
            filt.connect(g);
            g.connect(master);
            src.start();
            src.stop(c.currentTime + duration);
        } catch (e) {}
    }

    return {
        unlock() { getCtx(); },

        select() {
            playTone(1200, 'triangle', 0.05, 0.4, 0.001);
        },

        forge() {
            playTone(220, 'square', 0.18, 0.5, 0.001);
            playTone(330, 'square', 0.15, 0.4, 0.001);
            playNoise(0.12, 1200, 2, 'lowpass', 0.6, 0.001);
        },

        melt() {
            const c = getCtx();
            if (!c || muted || !noiseBuf) return;
            try {
                const src = c.createBufferSource();
                src.buffer = noiseBuf;
                const filt = c.createBiquadFilter();
                filt.type = 'bandpass';
                filt.frequency.setValueAtTime(2500, c.currentTime);
                filt.frequency.exponentialRampToValueAtTime(400, c.currentTime + 0.4);
                filt.Q.value = 3;
                const g = c.createGain();
                g.gain.setValueAtTime(0.6, c.currentTime);
                g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.4);
                src.connect(filt);
                filt.connect(g);
                g.connect(master);
                src.start();
                src.stop(c.currentTime + 0.4);
            } catch (e) {}
        },

        error() {
            playTone(110, 'sawtooth', 0.15, 0.5, 0.001);
            playTone(95, 'sawtooth', 0.15, 0.4, 0.001);
        },

        shuffle() {
            const c = getCtx();
            if (!c || muted || !noiseBuf) return;
            try {
                const src = c.createBufferSource();
                src.buffer = noiseBuf;
                const filt = c.createBiquadFilter();
                filt.type = 'bandpass';
                filt.frequency.setValueAtTime(400, c.currentTime);
                filt.frequency.linearRampToValueAtTime(3000, c.currentTime + 0.2);
                filt.Q.value = 2;
                const g = c.createGain();
                g.gain.setValueAtTime(0.4, c.currentTime);
                g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.2);
                src.connect(filt);
                filt.connect(g);
                g.connect(master);
                src.start();
                src.stop(c.currentTime + 0.2);
            } catch (e) {}
        },

        molten() {
            const c = getCtx();
            if (!c || muted) return;
            [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
                setTimeout(() => {
                    playTone(f, 'triangle', 0.25, 0.5, 0.001);
                }, i * 70);
            });
        },

        win() {
            const c = getCtx();
            if (!c || muted) return;
            [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
                setTimeout(() => {
                    playTone(f, 'sine', 0.35, 0.6, 0.001);
                }, i * 100);
            });
        },

        lose() {
            const c = getCtx();
            if (!c || muted) return;
            [392.00, 311.13, 233.08].forEach((f, i) => {
                setTimeout(() => {
                    playTone(f, 'sawtooth', 0.4, 0.5, 0.001);
                }, i * 150);
            });
        },

        tick() {
            playTone(1000, 'sine', 0.04, 0.3, 0.001);
        },

        toggleMute() {
            muted = !muted;
            if (master && ctx) {
                master.gain.setValueAtTime(muted ? 0 : MASTER_GAIN, ctx.currentTime);
            }
            return muted;
        }
    };
}
