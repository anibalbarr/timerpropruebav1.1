// --- CONFIGURACIÓN DE RUTAS DE LOGOS DE TCG ---
// Asegúrate de que estas imágenes existan en tu carpeta styles/img/
const TCG_LOGOS = {
    mk: './styles/img/MYL.png',
    op: './styles/img/OP.png',
    pk: './styles/img/pokemon.png',
    db: './styles/img/DBZ.png'
};

let timeLeft;
let timerId = null;
let currentRound = 1;
let isPaused = true;
let isSuddenDeath = false;
let isPrepMode = false;
let isMuted = false;
let currentTheme = 'mk';

const STATUS_TEXTS = {
    mk: { waiting: "⚔️ PREPARANDO DUELO...", running: "💥 ¡DUELO EN CURSO!", end: "RONDA TERMINADA" },
    op: { waiting: "🌊 LEVANTEN ANCLAS...", running: "🏴‍☠️ ¡EN BUSCA DEL ONE PIECE!", end: "RONDA TERMINADA" },
    pk: { waiting: "🏟️ PREPARANDO EL ESTADIO...", running: "⚡ ¡ATRÁPALOS YA!", end: "RONDA TERMINADA" },
    db: { waiting: "☄️ REUNIENDO KI...", running: "🐉 ¡DESATA TU PODER!", end: "RONDA TERMINADA" }
};

// Capturar elementos
const themeSelect = document.getElementById('theme-select');
const timerDisplay = document.getElementById('timer-display');
const roundDisplay = document.getElementById('round-display');
const durationSelect = document.getElementById('duration-select');
const statusMsg = document.getElementById('status-msg');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const finalMsg = document.getElementById('final-msg');
const progressBar = document.getElementById('progress-bar');
const fsBtn = document.getElementById('fullscreen-btn');
const prepBtn = document.getElementById('prep-btn');
const muteBtn = document.getElementById('mute-btn');
const prevRoundBtn = document.getElementById('prev-round-btn');
const tcgLogoImg = document.getElementById('tcg-logo-img'); // Nuevo elemento

function playSfx(tipo) {
    if (isMuted) return;
    const audio = document.getElementById(`audio-${currentTheme}-${tipo}`);
    if (audio) { audio.currentTime = 0; audio.play().catch(() => {}); }
}

function stopAllSfx() {
    const audios = document.querySelectorAll('audio');
    audios.forEach(a => { a.pause(); a.currentTime = 0; });
}

// NUEVA FUNCIÓN: Actualizar el logo del TCG dinámicamente
function updateTcgLogo() {
    if (tcgLogoImg && TCG_LOGOS[currentTheme]) {
        tcgLogoImg.src = TCG_LOGOS[currentTheme];
        tcgLogoImg.alt = `Logo ${currentTheme.toUpperCase()}`;
    }
}

if (muteBtn) {
    muteBtn.addEventListener('click', () => {
        isMuted = !isMuted;
        if (isMuted) {
            muteBtn.textContent = "🔇 SONIDO: MUTED";
            muteBtn.classList.replace('secondary-btn', 'danger-btn');
            stopAllSfx();
        } else {
            muteBtn.textContent = "🔊 SONIDO: ACTIVADO";
            muteBtn.classList.replace('danger-btn', 'secondary-btn');
        }
    });
}

function getPrepTime() {
    return currentTheme === 'pk' ? 300 : 120;
}

function getRoundTime() {
    const val = durationSelect.value;
    if (val === "0.4166") return 25;
    if (val === "6") return 360;
    return Math.round(parseFloat(val) * 60);
}

function updateDisplay() {
    const mins = Math.floor(timeLeft / 60);
    const secs = Math.floor(timeLeft % 60);
    timerDisplay.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

    let totalSecs = isPrepMode ? getPrepTime() : (isSuddenDeath ? 300 : getRoundTime());
    const percentage = (timeLeft / totalSecs) * 100;
    if (progressBar) progressBar.style.width = `${percentage}%`;

    if (!isPrepMode) {
        if (timeLeft <= 20 && timeLeft > 0) {
            timerDisplay.classList.add('timer-alerta');
            timerDisplay.classList.remove('timer-warning');
        } else if (timeLeft <= 300 && timeLeft > 20) {
            timerDisplay.classList.add('timer-warning');
            timerDisplay.classList.remove('timer-alerta');
        } else {
            timerDisplay.classList.remove('timer-alerta', 'timer-warning');
        }
    } else {
        timerDisplay.classList.remove('timer-alerta', 'timer-warning');
    }

    if (timeLeft <= 0) {
        timeLeft = 0;
        clearInterval(timerId);
        timerId = "finished";
        isPaused = true;
        
        if (isPrepMode) {
            isPrepMode = false;
            startBtn.disabled = false;
            startBtn.textContent = "INICIAR RONDA";
            pauseBtn.disabled = true;
            timeLeft = getRoundTime();
            updateDisplay();
            statusMsg.textContent = "¡PREPARACIÓN TERMINADA! INICIEN RONDA";
            roundDisplay.textContent = `RONDA ${currentRound}`;
            playSfx('20sec'); 
        } else {
            timerDisplay.style.display = 'none'; 
            finalMsg.classList.add('show-final');
            playSfx('end');
            statusMsg.textContent = "REPORTEN SUS RESULTADOS";
        }
    }
    saveState();
}

function startTimer() {
    if (isPaused) {
        if ((!timerId || timerId === "finished") && !isSuddenDeath && !isPrepMode) {
            playSfx(`start-${currentRound}`);
        }
        isPaused = false;
        startBtn.disabled = true;
        pauseBtn.disabled = false;
        statusMsg.textContent = isPrepMode ? "🪑 PREPARANDO MESAS..." : STATUS_TEXTS[currentTheme].running;

        timerId = setInterval(() => {
            if (timeLeft > 0) {
                timeLeft--;
                if (timeLeft === 20 && !isPrepMode) playSfx('20sec');
                updateDisplay();
            }
        }, 1000);
    }
}

function resetTimer() {
    clearInterval(timerId);
    stopAllSfx();
    timerId = null;
    isPaused = true;
    isSuddenDeath = false;
    isPrepMode = false;
    
    timerDisplay.style.display = '';
    timerDisplay.classList.remove('hide-time', 'timer-alerta', 'timer-warning');
    finalMsg.classList.remove('show-final');
    
    timeLeft = getRoundTime();
    updateDisplay();
    updateTcgLogo(); // Actualizar logo al resetear
    
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    startBtn.textContent = "INICIAR RONDA";
    statusMsg.textContent = STATUS_TEXTS[currentTheme].waiting;
}

if (durationSelect) durationSelect.addEventListener('change', resetTimer);

if (prepBtn) {
    prepBtn.addEventListener('click', () => {
        resetTimer(); 
        isPrepMode = true;
        timeLeft = getPrepTime(); 
        roundDisplay.textContent = "PREPARACIÓN";
        updateDisplay();
        startTimer(); 
        startBtn.disabled = false;
        startBtn.textContent = "SALTAR A RONDA";
    });
}

if (startBtn) {
    startBtn.addEventListener('click', () => {
        if (isPrepMode && startBtn.textContent === "SALTAR A RONDA") {
            resetTimer(); 
            roundDisplay.textContent = `RONDA ${currentRound}`;
            startTimer(); 
            return; 
        }
        startTimer();
    });
}

if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
        isPaused = true;
        clearInterval(timerId);
        startBtn.disabled = false;
        startBtn.textContent = isPrepMode ? "REANUDAR PREPARACIÓN" : "REANUDAR";
        statusMsg.textContent = "PAUSADO";
        saveState();
    });
}

const resetBtn = document.getElementById('reset-btn');
if (resetBtn) resetBtn.addEventListener('click', resetTimer);

const nextRoundBtn = document.getElementById('next-round-btn');
if (nextRoundBtn) {
    nextRoundBtn.addEventListener('click', () => {
        if (currentRound < 6) {
            currentRound++;
            roundDisplay.textContent = `RONDA ${currentRound}`;
            resetTimer();
        }
    });
}

if (prevRoundBtn) {
    prevRoundBtn.addEventListener('click', () => {
        if(confirm("¿Estás seguro de que quieres reiniciar TODO el torneo a la Ronda 1?")) {
            currentRound = 1;
            roundDisplay.textContent = `RONDA 1`;
            resetTimer();
        }
    });
}

const suddenDeathBtn = document.getElementById('sudden-death-btn');
if (suddenDeathBtn) {
    suddenDeathBtn.addEventListener('click', () => {
        clearInterval(timerId); 
        timerId = "finished"; 
        isPaused = true; 
        isSuddenDeath = true;
        isPrepMode = false;
        timeLeft = 300; 
        timerDisplay.style.display = ''; 
        finalMsg.classList.remove('show-final');
        timerDisplay.classList.remove('timer-alerta', 'timer-warning');
        playSfx('sudden');
        updateDisplay();
        startTimer();
    });
}

if (fsBtn) {
    fsBtn.addEventListener('click', () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(e => console.log(e));
            fsBtn.textContent = "✖ Minimizar";
        } else {
            document.exitFullscreen();
            fsBtn.textContent = "⛶ Pantalla Completa";
        }
    });
}

if (themeSelect) {
    themeSelect.addEventListener('change', (e) => {
        currentTheme = e.target.value;
        document.body.setAttribute('data-theme', currentTheme);
        prepBtn.textContent = currentTheme === 'pk' ? "🪑 PREPARAR MESAS (5 min)" : "🪑 PREPARAR MESAS (2 min)";
        resetTimer(); // resetTimer ya llama a updateTcgLogo
    });
}

const updateTickerBtn = document.getElementById('update-ticker-btn');
if (updateTickerBtn) {
    updateTickerBtn.addEventListener('click', () => {
        const newText = document.getElementById('ticker-input').value;
        if (newText.trim() !== "") {
            const spans = document.querySelectorAll('.ticker-content span');
            const formattedText = `📢 ${newText.toUpperCase()} • `.repeat(4);
            spans.forEach(span => span.textContent = formattedText);
            document.getElementById('ticker-input').value = "";
        }
    });
}

function saveState() {
    const state = {
        timeLeft: timeLeft,
        currentRound: currentRound,
        currentTheme: currentTheme,
        isPrepMode: isPrepMode,
        isSuddenDeath: isSuddenDeath,
        isMuted: isMuted
    };
    localStorage.setItem('tcgTimerState', JSON.stringify(state));
}

function loadState() {
    const saved = localStorage.getItem('tcgTimerState');
    if (saved) {
        const state = JSON.parse(saved);
        timeLeft = state.timeLeft;
        currentRound = state.currentRound;
        currentTheme = state.currentTheme;
        isPrepMode = state.isPrepMode;
        isSuddenDeath = state.isSuddenDeath;
        isMuted = state.isMuted || false;
        isPaused = true; 

        document.body.setAttribute('data-theme', currentTheme);
        if (themeSelect) themeSelect.value = currentTheme;
        
        prepBtn.textContent = currentTheme === 'pk' ? "🪑 PREPARAR MESAS (5 min)" : "🪑 PREPARAR MESAS (2 min)";
        if (roundDisplay) roundDisplay.textContent = isPrepMode ? "PREPARACIÓN" : `RONDA ${currentRound}`;
        
        if (isMuted && muteBtn) {
            muteBtn.textContent = "🔇 SONIDO: MUTED";
            muteBtn.classList.replace('secondary-btn', 'danger-btn');
        }
        
        timerDisplay.style.display = '';
        finalMsg.classList.remove('show-final');
        
        if (startBtn) {
            startBtn.disabled = false;
            startBtn.textContent = "REANUDAR";
        }
        if (statusMsg) statusMsg.textContent = "RECUPERADO - PAUSADO";
        
        updateDisplay();
        updateTcgLogo(); // Actualizar logo al cargar estado
        return true;
    }
    return false;
}

if (!loadState()) {
    resetTimer();
}

function updateRealTimeClock() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    const clockEl = document.getElementById('real-time-clock');
    if (clockEl) clockEl.textContent = timeString;
}
setInterval(updateRealTimeClock, 1000);
updateRealTimeClock();

const updateQrBtn = document.getElementById('update-qr-btn');
if (updateQrBtn) {
    updateQrBtn.addEventListener('click', () => {
        const url = document.getElementById('qr-input').value;
        const qrContainer = document.getElementById('qr-container');
        const qrBox = document.getElementById('qr-code-box');

        if (url.trim() !== "") {
            qrBox.innerHTML = "";
            new QRCode(qrBox, {
                text: url,
                width: 160,
                height: 160,
                colorDark : "#000000",
                colorLight : "#ffffff",
                correctLevel : QRCode.CorrectLevel.M
            });
            qrContainer.classList.remove('hidden');
        }
    });
}

const hideQrBtn = document.getElementById('hide-qr-btn');
if (hideQrBtn) {
    hideQrBtn.addEventListener('click', () => {
        document.getElementById('qr-container').classList.add('hidden');
        document.getElementById('qr-input').value = ""; 
    });
}