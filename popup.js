// ── JV-60FPS — Single-session enforcement ──
const VERIFY_URL = "https://mybot-2-bxxh.onrender.com/verify";

function getBrowserToken() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['jvBrowserToken'], (res) => {
            if (res.jvBrowserToken) {
                resolve(res.jvBrowserToken);
            } else {
                const token = 'br_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
                chrome.storage.local.set({ jvBrowserToken: token });
                resolve(token);
            }
        });
    });
}


document.addEventListener('DOMContentLoaded', () => {

    // ─────────────────────────────────────────
    // TAB NAVIGATION
    // ─────────────────────────────────────────
    const navTabs = document.querySelectorAll('.nav-tab');
    const pages   = document.querySelectorAll('.page');

    navTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.dataset.page;
            navTabs.forEach(t => t.classList.remove('active'));
            pages.forEach(p => p.classList.remove('active'));
            tab.classList.add('active');
            const targetPage = document.getElementById('page-' + target);
            if (targetPage) targetPage.classList.add('active');
        });
    });

    // ─────────────────────────────────────────
    // PAGE 1 — MAIN TOGGLE
    // ─────────────────────────────────────────
    const toggle = document.getElementById('masterSwitch');
    const label  = document.getElementById('masterLabel');

    if (toggle && label) {
        const updateUI = (isActive) => {
            toggle.checked = isActive;
            label.textContent = isActive ? 'ENABLED' : 'DISABLED';
            label.classList.toggle('active', isActive);
        };

        chrome.storage.local.get(['sysActive'], (res) => updateUI(!!res.sysActive));

        toggle.addEventListener('change', (e) => {
            const isActive = e.target.checked;
            updateUI(isActive);
            chrome.storage.local.set({ sysActive: isActive });
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs[0]?.id) {
                    chrome.tabs.sendMessage(tabs[0].id, { type: 'TOGGLE_STATE', enabled: isActive });
                }
            });
        });
    }

    // ─────────────────────────────────────────
    // PAGE 2 — 120 FPS CRACK ENGINE
    // ─────────────────────────────────────────
    const uploadCard  = document.getElementById('uploadCard');
    const fileInput   = document.getElementById('bypassFileInput');
    const startBtn    = document.getElementById('startBypassBtn');
    const consoleArea = document.getElementById('b-console');

    let selectedFile = null;
    let isTyping = false;

    // Terminal typing system
    async function bLog(message, type = 'normal') {
        while (isTyping) await new Promise(r => setTimeout(r, 50));
        isTyping = true;

        const oldCursor = document.getElementById('bp-cursor');
        if (oldCursor) oldCursor.remove();

        consoleArea.appendChild(document.createElement('br'));
        consoleArea.appendChild(document.createTextNode('> '));

        const line = document.createElement('span');
        if (type === 'highlight') line.className = 'hl';
        if (type === 'success')   line.className = 'suc';
        if (type === 'error')     line.className = 'err';
        consoleArea.appendChild(line);

        for (const char of message) {
            line.textContent += char;
            consoleArea.scrollTop = consoleArea.scrollHeight;
            await new Promise(r => setTimeout(r, 12));
        }

        const cursor = document.createElement('span');
        cursor.id = 'bp-cursor';
        cursor.className = 'bp-cursor';
        consoleArea.appendChild(cursor);
        consoleArea.scrollTop = consoleArea.scrollHeight;
        isTyping = false;
    }

    // Binary FPS reader
    async function extractRealFPS(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = function(e) {
                const buffer = e.target.result;
                const view   = new DataView(buffer);
                const uint8  = new Uint8Array(buffer);
                try {
                    const videMagic = [0x76, 0x69, 0x64, 0x65];
                    const stszMagic = [0x73, 0x74, 0x73, 0x7A];
                    let videIndex = -1;
                    for (let i = 0; i < uint8.length - 4; i++) {
                        if (uint8[i] === videMagic[0] && uint8[i+1] === videMagic[1] &&
                            uint8[i+2] === videMagic[2] && uint8[i+3] === videMagic[3]) {
                            videIndex = i; break;
                        }
                    }
                    if (videIndex !== -1) {
                        for (let i = videIndex; i < uint8.length - 4; i++) {
                            if (uint8[i] === stszMagic[0] && uint8[i+1] === stszMagic[1] &&
                                uint8[i+2] === stszMagic[2] && uint8[i+3] === stszMagic[3]) {
                                resolve(view.getUint32(i + 12));
                                return;
                            }
                        }
                    }
                    resolve(null);
                } catch(err) { resolve(null); }
            };
            reader.readAsArrayBuffer(file.slice(0, 1024 * 1024 * 150));
        });
    }

    // Upload card click
    if (uploadCard) {
        uploadCard.addEventListener('click', () => fileInput.click());
    }

    // File selected
    if (fileInput) {
        fileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            selectedFile = file;
            let name = file.name;
            if (name.length > 22) name = name.substring(0, 19) + '...';
            document.getElementById('uploadText').textContent = name;
            uploadCard.style.borderColor = '#25F4EE';
            uploadCard.style.background  = 'rgba(37,244,238,0.07)';

            await bLog('Analyzing video binary structure...', 'normal');

            const totalFrames = await extractRealFPS(file);
            const video = document.createElement('video');
            video.preload = 'metadata';

            video.onloadedmetadata = async () => {
                const sizeMB  = (file.size / (1024 * 1024)).toFixed(2);
                const bitrate = video.duration > 0
                    ? ((file.size * 8) / video.duration / 1000000).toFixed(2) : '0';
                const fps = (totalFrames && video.duration > 0)
                    ? Math.round(totalFrames / video.duration) : '---';

                document.getElementById('b-res').textContent     = `${video.videoWidth}x${video.videoHeight}`;
                document.getElementById('b-size').textContent    = `${sizeMB} MB`;
                document.getElementById('b-bitrate').textContent = `${bitrate} Mbps`;
                document.getElementById('b-fps').textContent     = `${fps} FPS`;

                startBtn.disabled = false;
                startBtn.classList.add('ready');

                await bLog(`Target acquired: ${name}`, 'highlight');
                await bLog(`${video.videoWidth}x${video.videoHeight} | FPS: ${fps} | ${sizeMB}MB`, 'highlight');
            };

            video.src = URL.createObjectURL(file);
        });
    }

    // Start bypass
    if (startBtn) {
        startBtn.addEventListener('click', async () => {
            if (!selectedFile) return;

            startBtn.disabled = true;
            startBtn.classList.remove('ready');
            startBtn.textContent = 'INITIALIZING SECURE LINK...';

            await bLog('Requesting secure payload from Cloud...', 'normal');

            try {
                const response = await fetch('https://kuronai-auth.hrmsalih.workers.dev/get_bypass_config', {
                    method: 'POST'
                });
                const config = await response.json();
                if (!config.success) throw new Error('Cloud authentication failed!');

                await bLog('Security payload acquired.', 'success');
                startBtn.textContent = 'INJECTING PAYLOAD...';
                await bLog('Injecting binary payload...', 'normal');

                const buffer   = await selectedFile.arrayBuffer();
                const dataView = new DataView(buffer);
                const uint8    = new Uint8Array(buffer);
                const elst     = [0x65, 0x6C, 0x73, 0x74];

                let index = -1;
                for (let i = 0; i < uint8.length - 4; i++) {
                    if (uint8[i] === elst[0] && uint8[i+1] === elst[1] &&
                        uint8[i+2] === elst[2] && uint8[i+3] === elst[3]) {
                        index = i; break;
                    }
                }

                if (index === -1) throw new Error("'elst' atom not found in video!");

                dataView.setUint32(index + 8, config.payload, false);

                const blob = new Blob([buffer], { type: selectedFile.type });
                const a    = document.createElement('a');
                a.href     = URL.createObjectURL(blob);
                a.download = `${selectedFile.name.replace(/\.[^/.]+$/, '')}_jv_120fps.mp4`;
                a.click();

                await bLog('Bypass payload injected!', 'success');
                await bLog('File downloaded — upload to TikTok now.', 'success');

                startBtn.textContent       = 'BYPASS SUCCESSFUL ✓';
                startBtn.style.background  = 'linear-gradient(90deg, rgba(46,204,113,0.2), rgba(46,204,113,0.1))';
                startBtn.style.borderColor = '#2ecc71';
                startBtn.style.color       = '#2ecc71';
                startBtn.style.boxShadow   = '0 0 20px rgba(46,204,113,0.25)';

                setTimeout(() => {
                    startBtn.textContent        = 'Initialize Calibration';
                    startBtn.style.background   = '';
                    startBtn.style.borderColor  = '';
                    startBtn.style.color        = '';
                    startBtn.style.boxShadow    = '';
                    startBtn.disabled           = false;
                    startBtn.classList.add('ready');
                }, 3500);

            } catch (error) {
                await bLog('Fatal Error: ' + error.message, 'error');
                startBtn.textContent       = 'CLOUD ERROR — RETRY';
                startBtn.style.background  = 'rgba(254,44,85,0.15)';
                startBtn.style.borderColor = '#FE2C55';
                startBtn.style.color       = '#FE2C55';
                startBtn.disabled          = false;

                setTimeout(() => {
                    startBtn.textContent        = 'Initialize Calibration';
                    startBtn.style.background   = '';
                    startBtn.style.borderColor  = '';
                    startBtn.style.color        = '';
                    startBtn.classList.add('ready');
                }, 2500);
            }
        });
    }

});
