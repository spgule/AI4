/**
 * Twitter Auto Comment Pro Premium - Popup Script
 * Manages the popup interface and user interactions
 */

document.addEventListener('DOMContentLoaded', () => {
    console.log('🎯 Twitter Auto Comment Pro Premium Popup Initializing...');
    
    // Initialize popup
    initializePopup();
});

/**
 * Initialize Popup
 */
async function initializePopup() {
    try {
        // Load settings and stats
        await loadPremiumSettings();
        await loadPremiumStats();
        
        // Setup event listeners
        setupEventListeners();
        
        // Update UI
        updatePremiumUI();
        
        // Start auto-update
        startAutoUpdate();
        
        console.log('✅ Popup Initialized Successfully');
        
    } catch (error) {
        console.error('Popup Initialization Error:', error);
        showToast('Failed to load settings', 'error');
    }
}

/**
 * Load Premium Settings
 */
async function loadPremiumSettings() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['premiumSettings'], (result) => {
            const settings = result.premiumSettings || getDefaultSettings();
            
            // Populate form fields
            document.getElementById('apiKey').value = settings.apiKey || '';
            document.getElementById('modelSelect').value = settings.model || 'llama-3.1-8b-instant';
            document.getElementById('autoReply').checked = settings.autoReply !== false;
            document.getElementById('autoInsert').checked = settings.autoInsert !== false;
            document.getElementById('autoSubmit').checked = settings.autoSubmit || false;
            document.getElementById('oneResponsePerLink').checked = settings.oneResponsePerLink !== false;
            document.getElementById('autoLike').checked = settings.autoLike || false;
            document.getElementById('likeOnlyCommentedTweets').checked = settings.likeOnlyCommentedTweets !== false;
            document.getElementById('likeAllVisible').checked = settings.likeAllVisible || false;
            document.getElementById('responseLength').value = settings.responseLength || 8;
            document.getElementById('currentLength').textContent = `${settings.responseLength || 8} words`;
            document.getElementById('submitDelayMin').value = settings.autoSubmitDelay?.min || 1;
            document.getElementById('submitDelayMax').value = settings.autoSubmitDelay?.max || 10;
            document.getElementById('likeDelayMin').value = settings.autoLikeDelay?.min || 1;
            document.getElementById('likeDelayMax').value = settings.autoLikeDelay?.max || 10;
            document.getElementById('maxResponsesPerDay').value = settings.maxResponsesPerDay || 50;
            document.getElementById('maxLikesPerDay').value = settings.maxLikesPerDay || 100;
            document.getElementById('skipRetweets').checked = settings.skipRetweets !== false;
            document.getElementById('skipQuotes').checked = settings.skipQuotes !== false;
            document.getElementById('skipReplies').checked = settings.skipReplies || false;
            document.getElementById('requireKeywords').value = settings.requireKeywords?.join(', ') || '';
            document.getElementById('excludeKeywords').value = settings.excludeKeywords?.join(', ') || '';
            document.getElementById('humanizeTiming').checked = settings.humanizeTiming !== false;
            document.getElementById('randomizeDelays').checked = settings.randomizeDelays !== false;
            document.getElementById('simulateHumanBehavior').checked = settings.simulateHumanBehavior !== false;
            document.getElementById('temperature').value = settings.temperature || 0.7;
            document.getElementById('currentTemperature').textContent = settings.temperature || 0.7;
            document.getElementById('maxTokens').value = settings.maxTokens || 50;
            
            resolve(settings);
        });
    });
}

/**
 * Get Default Settings
 */
function getDefaultSettings() {
    return {
        enabled: true,
        apiKey: '',
        model: 'llama-3.1-8b-instant',
        responseLength: 8,
        temperature: 0.7,
        maxTokens: 50,
        autoReply: true,
        autoInsert: true,
        autoSubmit: true,
        autoSubmitDelay: { min: 1, max: 10 },
        autoLike: false,
        autoLikeDelay: { min: 1, max: 10 },
        likeAllVisible: false,
        likeOnlyCommentedTweets: true,
        oneResponsePerLink: true,
        maxResponsesPerDay: 50,
        maxLikesPerDay: 100,
        minTweetAge: 0,
        maxTweetAge: 1440,
        skipRetweets: true,
        skipQuotes: true,
        skipReplies: false,
        requireKeywords: [],
        excludeKeywords: [],
        humanizeTiming: true,
        randomizeDelays: true,
        simulateHumanBehavior: true,
        showNotifications: true,
        notificationDuration: 5,
        enableSound: false
    };
}

/**
 * Load Premium Stats
 */
async function loadPremiumStats() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['premiumStats'], (result) => {
            const stats = result.premiumStats || {
                totalResponses: 0,
                totalLikes: 0,
                successfulReplies: 0,
                successfulLikes: 0,
                failedReplies: 0,
                failedLikes: 0,
                avgResponseTime: 0,
                lastAction: null,
                replySuccessRate: 100,
                likeSuccessRate: 100,
                totalActions: 0
            };
            
            // Update UI
            updateStatsUI(stats);
            resolve(stats);
        });
    });
}

/**
 * Update Stats UI
 */
function updateStatsUI(stats) {
    document.getElementById('replyCount').textContent = stats.successfulReplies || 0;
    document.getElementById('likeCount').textContent = stats.successfulLikes || 0;
    document.getElementById('avgTime').textContent = `${(stats.avgResponseTime / 1000).toFixed(1)}s`;
    document.getElementById('successRate').textContent = `${stats.replySuccessRate || 100}%`;
}

/**
 * Setup Event Listeners
 */
function setupEventListeners() {
    // API Key toggle
    document.getElementById('toggleApiKey').addEventListener('click', toggleApiKeyVisibility);
    
    // Range sliders
    document.getElementById('responseLength').addEventListener('input', updateResponseLength);
    document.getElementById('temperature').addEventListener('input', updateTemperature);
    
    // Test API button
    document.getElementById('testApi').addEventListener('click', testApiConnection);
    
    // Quick action buttons
    document.getElementById('forceCheck').addEventListener('click', forceCheck);
    document.getElementById('likeCurrent').addEventListener('click', likeCurrentTweet);
    document.getElementById('testInsertion').addEventListener('click', testInsertion);
    document.getElementById('pauseResume').addEventListener('click', togglePauseResume);
    document.getElementById('viewHistory').addEventListener('click', viewHistory);
    document.getElementById('exportData').addEventListener('click', exportData);
    document.getElementById('clearHistory').addEventListener('click', clearHistory);
    
    // Save settings button
    document.getElementById('saveSettings').addEventListener('click', saveAllSettings);
    
    // Real-time updates for range inputs
    document.querySelectorAll('.premium-input-small').forEach(input => {
        input.addEventListener('input', () => {
            // Validate min/max values
            const min = parseInt(input.id.includes('Min') ? input.value : input.previousElementSibling?.value);
            const max = parseInt(input.id.includes('Max') ? input.value : input.nextElementSibling?.value);
            
            if (min > max) {
                if (input.id.includes('Min')) {
                    input.value = max;
                } else {
                    input.value = min;
                }
            }
        });
    });
}

/**
 * Toggle API Key Visibility
 */
function toggleApiKeyVisibility() {
    const apiKeyInput = document.getElementById('apiKey');
    const toggleButton = document.getElementById('toggleApiKey');
    
    if (apiKeyInput.type === 'password') {
        apiKeyInput.type = 'text';
        toggleButton.innerHTML = '<i class="fas fa-eye-slash"></i>';
    } else {
        apiKeyInput.type = 'password';
        toggleButton.innerHTML = '<i class="fas fa-eye"></i>';
    }
}

/**
 * Update Response Length Display
 */
function updateResponseLength() {
    const length = document.getElementById('responseLength').value;
    document.getElementById('currentLength').textContent = `${length} words`;
}

/**
 * Update Temperature Display
 */
function updateTemperature() {
    const temp = document.getElementById('temperature').value;
    document.getElementById('currentTemperature').textContent = temp;
}

/**
 * Test API Connection
 */
async function testApiConnection() {
    const apiKey = document.getElementById('apiKey').value.trim();
    
    if (!apiKey || !apiKey.startsWith('gsk_')) {
        showToast('Please enter a valid Groq API Key', 'error');
        return;
    }
    
    showToast('Testing API connection...', 'info');
    
    try {
        const response = await fetch('https://api.groq.com/openai/v1/models', {
            headers: {
                'Authorization': `Bearer ${apiKey}`
            }
        });
        
        if (response.ok) {
            showToast('✅ API Connection Successful!', 'success');
            updateApiStatus(true);
        } else {
            showToast('❌ API Connection Failed', 'error');
            updateApiStatus(false);
        }
    } catch (error) {
        console.error('API Test Error:', error);
        showToast('❌ Network Error - Check Connection', 'error');
        updateApiStatus(false);
    }
}

/**
 * Update API Status
 */
function updateApiStatus(connected) {
    const apiStatus = document.getElementById('apiStatusText');
    const apiDot = document.querySelector('.api-dot');
    
    if (connected) {
        apiStatus.textContent = 'API: Connected';
        apiDot.style.backgroundColor = '#00FF00';
        apiDot.style.boxShadow = '0 0 10px #00FF00';
    } else {
        apiStatus.textContent = 'API: Disconnected';
        apiDot.style.backgroundColor = '#FF4444';
        apiDot.style.boxShadow = '0 0 10px #FF4444';
    }
}

/**
 * Force Check Current Tweet
 */
function forceCheck() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.url?.includes('twitter.com') || tabs[0]?.url?.includes('x.com')) {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'premiumForceCheck' }, (response) => {
                if (response?.success) {
                    showToast('Checking current tweet...', 'info');
                } else {
                    showToast('Failed to check tweet', 'error');
                }
            });
        } else {
            showToast('Please open Twitter/X first', 'warning');
        }
    });
}

/**
 * Like Current Tweet
 */
function likeCurrentTweet() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.url?.includes('twitter.com') || tabs[0]?.url?.includes('x.com')) {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'premiumLikeCurrent' }, (response) => {
                if (response?.success) {
                    showToast('Liking current tweet...', 'info');
                } else {
                    showToast(response?.error || 'Failed to like tweet', 'error');
                }
            });
        } else {
            showToast('Please open Twitter/X first', 'warning');
        }
    });
}

/**
 * Test Insertion
 */
function testInsertion() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.url?.includes('twitter.com') || tabs[0]?.url?.includes('x.com')) {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'premiumTestInsertion' }, (response) => {
                if (response?.success) {
                    showToast('Insertion test successful!', 'success');
                } else {
                    showToast(response?.error || 'Insertion test failed', 'error');
                }
            });
        } else {
            showToast('Please open Twitter/X first', 'warning');
        }
    });
}

/**
 * Toggle Pause/Resume
 */
function togglePauseResume() {
    const button = document.getElementById('pauseResume');
    const isPaused = button.innerHTML.includes('Resume');
    
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.url?.includes('twitter.com') || tabs[0]?.url?.includes('x.com')) {
            if (isPaused) {
                chrome.tabs.sendMessage(tabs[0].id, { action: 'premiumResume' }, (response) => {
                    if (response?.success) {
                        button.innerHTML = '<i class="fas fa-pause"></i> Pause';
                        showToast('Extension resumed', 'success');
                        updateStatusIndicator(true);
                    }
                });
            } else {
                chrome.tabs.sendMessage(tabs[0].id, { action: 'premiumPause' }, (response) => {
                    if (response?.success) {
                        button.innerHTML = '<i class="fas fa-play"></i> Resume';
                        showToast('Extension paused', 'warning');
                        updateStatusIndicator(false);
                    }
                });
            }
        } else {
            showToast('Please open Twitter/X first', 'warning');
        }
    });
}

/**
 * View History
 */
function viewHistory() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.url?.includes('twitter.com') || tabs[0]?.url?.includes('x.com')) {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'premiumShowHistory' }, (response) => {
                if (response?.success) {
                    showToast('Opening history panel...', 'info');
                } else {
                    showToast('Failed to open history', 'error');
                }
            });
        } else {
            showToast('Please open Twitter/X first', 'warning');
        }
    });
}

/**
 * Export Data
 */
function exportData() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.url?.includes('twitter.com') || tabs[0]?.url?.includes('x.com')) {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'premiumExportData' }, (response) => {
                if (response?.success) {
                    showToast('Data exported successfully!', 'success');
                } else {
                    showToast('Failed to export data', 'error');
                }
            });
        } else {
            showToast('Please open Twitter/X first', 'warning');
        }
    });
}

/**
 * Clear History
 */
function clearHistory() {
    if (confirm('Are you sure you want to clear all history? This action cannot be undone.')) {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]?.url?.includes('twitter.com') || tabs[0]?.url?.includes('x.com')) {
                chrome.tabs.sendMessage(tabs[0].id, { action: 'premiumClearHistory' }, (response) => {
                    if (response?.success) {
                        showToast('History cleared successfully!', 'success');
                        // Reload stats
                        loadPremiumStats();
                    } else {
                        showToast('Failed to clear history', 'error');
                    }
                });
            } else {
                showToast('Please open Twitter/X first', 'warning');
            }
        });
    }
}

/**
 * Save All Settings
 */
async function saveAllSettings() {
    try {
        // Gather all settings from form
        const settings = {
            apiKey: document.getElementById('apiKey').value.trim(),
            model: document.getElementById('modelSelect').value,
            autoReply: document.getElementById('autoReply').checked,
            autoInsert: document.getElementById('autoInsert').checked,
            autoSubmit: document.getElementById('autoSubmit').checked,
            oneResponsePerLink: document.getElementById('oneResponsePerLink').checked,
            autoLike: document.getElementById('autoLike').checked,
            likeOnlyCommentedTweets: document.getElementById('likeOnlyCommentedTweets').checked,
            likeAllVisible: document.getElementById('likeAllVisible').checked,
            responseLength: parseInt(document.getElementById('responseLength').value),
            autoSubmitDelay: {
                min: parseInt(document.getElementById('submitDelayMin').value),
                max: parseInt(document.getElementById('submitDelayMax').value)
            },
            autoLikeDelay: {
                min: parseInt(document.getElementById('likeDelayMin').value),
                max: parseInt(document.getElementById('likeDelayMax').value)
            },
            maxResponsesPerDay: parseInt(document.getElementById('maxResponsesPerDay').value),
            maxLikesPerDay: parseInt(document.getElementById('maxLikesPerDay').value),
            skipRetweets: document.getElementById('skipRetweets').checked,
            skipQuotes: document.getElementById('skipQuotes').checked,
            skipReplies: document.getElementById('skipReplies').checked,
            requireKeywords: document.getElementById('requireKeywords').value
                .split(',')
                .map(k => k.trim())
                .filter(k => k.length > 0),
            excludeKeywords: document.getElementById('excludeKeywords').value
                .split(',')
                .map(k => k.trim())
                .filter(k => k.length > 0),
            humanizeTiming: document.getElementById('humanizeTiming').checked,
            randomizeDelays: document.getElementById('randomizeDelays').checked,
            simulateHumanBehavior: document.getElementById('simulateHumanBehavior').checked,
            temperature: parseFloat(document.getElementById('temperature').value),
            maxTokens: parseInt(document.getElementById('maxTokens').value),
            showNotifications: true,
            notificationDuration: 5,
            enableSound: false
        };
        
        // Validate settings
        if (settings.apiKey && !settings.apiKey.startsWith('gsk_')) {
            showToast('Invalid Groq API Key format', 'error');
            return;
        }
        
        // Save to storage
        await new Promise((resolve) => {
            chrome.storage.local.set({ premiumSettings: settings }, () => {
                console.log('Settings saved:', settings);
                resolve();
            });
        });
        
        // Send to content script
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]?.url?.includes('twitter.com') || tabs[0]?.url?.includes('x.com')) {
                chrome.tabs.sendMessage(tabs[0].id, { 
                    action: 'updatePremiumSettings', 
                    settings: settings 
                }, (response) => {
                    if (response?.success) {
                        showToast('✅ Settings saved successfully!', 'success');
                    } else {
                        showToast('Settings saved locally', 'info');
                    }
                });
            } else {
                showToast('Settings saved locally', 'info');
            }
        });
        
    } catch (error) {
        console.error('Save Settings Error:', error);
        showToast('Failed to save settings', 'error');
    }
}

/**
 * Update Premium UI
 */
function updatePremiumUI() {
    // Update status from content script
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.url?.includes('twitter.com') || tabs[0]?.url?.includes('x.com')) {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'getPremiumStatus' }, (response) => {
                if (response) {
                    updateStatusIndicator(response.active);
                    updateStatsUI(response.stats);
                    
                    // Update pause/resume button
                    const button = document.getElementById('pauseResume');
                    if (response.active) {
                        button.innerHTML = '<i class="fas fa-pause"></i> Pause';
                    } else {
                        button.innerHTML = '<i class="fas fa-play"></i> Resume';
                    }
                }
            });
        }
    });
}

/**
 * Update Status Indicator
 */
function updateStatusIndicator(active) {
    const indicator = document.getElementById('statusIndicator');
    const dot = indicator.querySelector('.status-dot');
    const text = indicator.querySelector('.status-text');
    
    if (active) {
        dot.style.backgroundColor = '#00FF00';
        dot.style.boxShadow = '0 0 10px #00FF00';
        text.textContent = 'ACTIVE';
        text.style.color = '#00FF00';
    } else {
        dot.style.backgroundColor = '#FF4444';
        dot.style.boxShadow = '0 0 10px #FF4444';
        text.textContent = 'PAUSED';
        text.style.color = '#FF4444';
    }
}

/**
 * Start Auto Update
 */
function startAutoUpdate() {
    // Update stats every 5 seconds
    setInterval(() => {
        loadPremiumStats();
        updatePremiumUI();
    }, 5000);
}

/**
 * Show Toast Notification
 */
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    const toastIcon = toast.querySelector('.toast-icon');
    const toastMessage = toast.querySelector('.toast-message');
    
    // Set content
    toastMessage.textContent = message;
    
    // Set icon based on type
    switch(type) {
        case 'success':
            toastIcon.className = 'toast-icon fas fa-check-circle';
            toast.style.backgroundColor = 'rgba(0, 200, 83, 0.9)';
            break;
        case 'error':
            toastIcon.className = 'toast-icon fas fa-exclamation-circle';
            toast.style.backgroundColor = 'rgba(244, 67, 54, 0.9)';
            break;
        case 'warning':
            toastIcon.className = 'toast-icon fas fa-exclamation-triangle';
            toast.style.backgroundColor = 'rgba(255, 193, 7, 0.9)';
            break;
        default:
            toastIcon.className = 'toast-icon fas fa-info-circle';
            toast.style.backgroundColor = 'rgba(33, 150, 243, 0.9)';
    }
    
    // Show toast
    toast.classList.add('show');
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}