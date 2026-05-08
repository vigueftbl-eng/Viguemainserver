// content.js

// 1. Listen for messages from the Popup or Background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'TOGGLE_STATE') {
        applySystemState(message.enabled);
    }
});

// 2. Check initial state on page load
chrome.storage.local.get(['sysActive'], (res) => {
    applySystemState(!!res.sysActive);
});

/**
 * Core logic to apply the "Engine" state to the current page
 * @param {boolean} isActive 
 */
function applySystemState(isActive) {
    if (isActive) {
        console.log("%c[JV-60FPS] Engine Engaged: Calibration Active", "color: #25F4EE; font-weight: bold;");
        injectEngineStyles();
        // Add your frame-unlocking logic or video overrides here
    } else {
        console.log("%c[JV-60FPS] Engine Disengaged", "color: #FE2C55; font-weight: bold;");
        removeEngineStyles();
    }
}

/**
 * Optional: Visual feedback on the page when the engine is active
 */
function injectEngineStyles() {
    if (document.getElementById('jv-engine-status')) return;
    
    const indicator = document.createElement('div');
    indicator.id = 'jv-engine-status';
    indicator.innerHTML = 'JV-120FPS ACTIVE';
    Object.assign(indicator.style, {
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        padding: '5px 10px',
        background: 'rgba(37, 244, 238, 0.8)',
        color: '#000',
        fontSize: '10px',
        fontWeight: 'bold',
        borderRadius: '4px',
        zIndex: '999999',
        pointerEvents: 'none',
        fontFamily: 'monospace'
    });
    document.body.appendChild(indicator);
}

function removeEngineStyles() {
    const indicator = document.getElementById('jv-engine-status');
    if (indicator) indicator.remove();
}

/**
 * Example: Forcing video elements to attempt higher performance
 * Note: This is a placeholder for your specific video "cracking" logic
 */
function optimizeVideos() {
    const videos = document.querySelectorAll('video');
    videos.forEach(v => {
        // Example manipulation
        v.preservesPitch = false; 
    });
}