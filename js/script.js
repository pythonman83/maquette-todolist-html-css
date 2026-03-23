/* ================================================================
   BACK TO TOP — Scroll rapide + sons Web Audio API
   ================================================================
   - Son 1 (départ)  : « whoosh » ascendant — joué au clic
   - Son 2 (arrivée) : double « ding » cristallin — joué UNIQUEMENT
     quand scrollY === 0, jamais avant
   ================================================================ */
(function(){
    'use strict';

    /* ── Références DOM ─────────────────────────────────────── */
    var btn = document.getElementById('btt');
    var scrolling = false;   // true pendant la remontée
    var arrived   = false;   // true quand le son d'arrivée a déjà joué

    /* ── AudioContext (créé au 1er clic pour respecter autoplay) ─ */
    var audioCtx = null;
    function getCtx(){
        if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if(audioCtx.state === 'suspended') audioCtx.resume();
        return audioCtx;
    }

    /* ── Son de DÉPART : whoosh ascendant ──────────────────── */
    function playDeparture(){
        var ctx = getCtx();
        var duration = 0.45;

        /* Oscillateur principal — balayage 220 → 880 Hz */
        var osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + duration);

        /* Gain avec enveloppe */
        var gain = ctx.createGain();
        gain.gain.setValueAtTime(0.35, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + duration);

        /* Couche bruit blanc pour le « souffle » */
        var bufSize = ctx.sampleRate * duration;
        var noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        var data = noiseBuf.getChannelData(0);
        for(var i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.15;
        var noise = ctx.createBufferSource();
        noise.buffer = noiseBuf;
        var nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.25, ctx.currentTime);
        nGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
        noise.connect(nGain);
        nGain.connect(ctx.destination);
        noise.start(ctx.currentTime);
        noise.stop(ctx.currentTime + duration);
    }

    /* ── Son d'ARRIVÉE : double ding cristallin ───────────── */
    function playArrival(){
        var ctx = getCtx();

        function ding(delay, freq){
            var osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = freq;

            var gain = ctx.createGain();
            gain.gain.setValueAtTime(0, ctx.currentTime + delay);
            gain.gain.linearRampToValueAtTime(0.4, ctx.currentTime + delay + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + delay + 0.6);

            /* Harmonique pour la brillance */
            var osc2 = ctx.createOscillator();
            osc2.type = 'sine';
            osc2.frequency.value = freq * 2.5;
            var g2 = ctx.createGain();
            g2.gain.setValueAtTime(0, ctx.currentTime + delay);
            g2.gain.linearRampToValueAtTime(0.12, ctx.currentTime + delay + 0.02);
            g2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + delay + 0.4);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc2.connect(g2);
            g2.connect(ctx.destination);

            osc.start(ctx.currentTime + delay);
            osc.stop(ctx.currentTime + delay + 0.7);
            osc2.start(ctx.currentTime + delay);
            osc2.stop(ctx.currentTime + delay + 0.5);
        }

        ding(0, 1047);    /* Do6 — 1er ding */
        ding(0.18, 1319); /* Mi6 — 2e ding (tierce majeure, joyeux) */
    }

    /* ── Particules dorées au clic ─────────────────────────── */
    function sparks(){
        var rect = btn.getBoundingClientRect();
        var cx = rect.left + rect.width / 2;
        var cy = rect.top + rect.height / 2;
        var colors = ['#fcd34d','#f59e0b','#d97706','#a78bfa','#34d399'];

        for(var i = 0; i < 10; i++){
            var el = document.createElement('div');
            el.className = 'btt-spark';
            var angle = (Math.PI * 2 / 10) * i + Math.random() * 0.5;
            var dist = 40 + Math.random() * 50;
            el.style.cssText =
                'left:' + cx + 'px;top:' + cy + 'px;' +
                'background:' + colors[i % colors.length] + ';' +
                '--sx:' + (Math.cos(angle) * dist) + 'px;' +
                '--sy:' + (Math.sin(angle) * dist) + 'px;' +
                'animation:spark-fly .55s ease-out forwards';
            document.body.appendChild(el);
            setTimeout(function(e){ e.remove(); }, 600, el);
        }
    }

    /* ── Affichage / masquage du bouton ────────────────────── */
    function onScroll(){
        var show = window.scrollY > 400;
        btn.classList.toggle('visible', show);

        /* Détection arrivée en haut UNIQUEMENT pendant une remontée */
        if(scrolling && window.scrollY === 0 && !arrived){
            arrived = true;
            scrolling = false;
            playArrival();
        }
    }
    window.addEventListener('scroll', onScroll, {passive:true});

    /* Fallback : si scroll-behavior:smooth finit sans atteindre 0 pile */
    function watchArrival(){
        if(!scrolling) return;
        if(window.scrollY <= 2 && !arrived){
            arrived = true;
            scrolling = false;
            playArrival();
            window.scrollTo({top:0});
            return;
        }
        requestAnimationFrame(watchArrival);
    }

    /* ── Clic sur le bouton ────────────────────────────────── */
    btn.addEventListener('click', function(){
        if(scrolling) return;
        scrolling = true;
        arrived = false;

        /* Son de départ */
        playDeparture();

        /* Particules */
        sparks();

        /* Remontée rapide */
        window.scrollTo({top:0, behavior:'smooth'});

        /* Surveillance de l'arrivée via requestAnimationFrame */
        requestAnimationFrame(watchArrival);
    });

    /* Vérification initiale */
    onScroll();
})();