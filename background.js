/**
 * Twitter Auto Comment Pro Premium - Background Service
 * Manages extension state, storage, and messaging
 */

console.log('🛠️ Twitter Auto Comment Pro Premium Background Service Starting...');

// Initialize on installation
chrome.runtime.onInstalled.addListener((details) => {
    console.log('📦 Extension Installed:', details.reason);
    
    if (details.reason === 'install') {
        // Set default premium settings
        const defaultPremiumSettings = {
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
            likeOnlyCommentedTweets: true, // APENAS tweets comentados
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
        
        const defaultPremiumStats = {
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
        
        const defaultPremiumHistory = {
            likedTweets: [],
            repliedTweets: [],
            commentHistory: {},
            lastUpdated: new Date().toISOString()
        };
        
        chrome.storage.local.set({
            premiumSettings: defaultPremiumSettings,
            premiumStats: defaultPremiumStats,
            premiumHistory: defaultPremiumHistory
        }, () => {
            console.log('✅ Default premium settings initialized');
        });
    }
    
    // Create context menu
    createContextMenu();
});

// Create context menu for quick actions
function createContextMenu() {
    chrome.contextMenus.removeAll(() => {
        // Main menu
        chrome.contextMenus.create({
            id: "twitterAutoCommentPro",
            title: "Twitter Auto Comment Pro",
            contexts: ["page"],
            documentUrlPatterns: ["*://*.twitter.com/*", "*://*.x.com/*"]
        });
        
        // Sub-menus
        chrome.contextMenus.create({
            id: "likeCurrentTweet",
            parentId: "twitterAutoCommentPro",
            title: "❤️ Like Current Tweet",
            contexts: ["page"]
        });
        
        chrome.contextMenus.create({
            id: "replyToTweet",
            parentId: "twitterAutoCommentPro",
            title: "💬 Reply to Current Tweet",
            contexts: ["page"]
        });
        
        chrome.contextMenus.create({
            id: "pauseExtension",
            parentId: "twitterAutoCommentPro",
            title: "⏸️ Pause Extension",
            contexts: ["page"]
        });
        
        chrome.contextMenus.create({
            id: "resumeExtension",
            parentId: "twitterAutoCommentPro",
            title: "▶️ Resume Extension",
            contexts: ["page"]
        });
        
        chrome.contextMenus.create({
            id: "showHistory",
            parentId: "twitterAutoCommentPro",
            title: "📊 Show Comment History",
            contexts: ["page"]
        });
        
        chrome.contextMenus.create({
            id: "separator1",
            parentId: "twitterAutoCommentPro",
            type: "separator",
            contexts: ["page"]
        });
        
        chrome.contextMenus.create({
            id: "openSettings",
            parentId: "twitterAutoCommentPro",
            title: "⚙️ Open Settings",
            contexts: ["page"]
        });
        
        console.log('🎯 Context menu created');
    });
}

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (!tab?.id) return;
    
    switch(info.menuItemId) {
        case "likeCurrentTweet":
            chrome.tabs.sendMessage(tab.id, { action: 'premiumLikeCurrent' });
            break;
        case "replyToTweet":
            chrome.tabs.sendMessage(tab.id, { action: 'premiumForceCheck' });
            break;
        case "pauseExtension":
            chrome.tabs.sendMessage(tab.id, { action: 'premiumPause' });
            break;
        case "resumeExtension":
            chrome.tabs.sendMessage(tab.id, { action: 'premiumResume' });
            break;
        case "showHistory":
            chrome.tabs.sendMessage(tab.id, { action: 'premiumShowHistory' });
            break;
        case "openSettings":
            chrome.action.openPopup();
            break;
    }
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('📨 Background received:', request.action);
    
    switch(request.action) {
        case 'updatePremiumStats':
            handlePremiumStatsUpdate(request.stats);
            sendResponse({ success: true });
            break;
            
        case 'updateBadge':
            updatePremiumBadge(request.count, request.color);
            sendResponse({ success: true });
            break;
            
        case 'savePremiumHistory':
            saveToPremiumHistory(request.item);
            sendResponse({ success: true });
            break;
            
        case 'getPremiumData':
            getPremiumData().then(data => sendResponse({ success: true, data }));
            return true;
            
        case 'resetDailyCounters':
            resetDailyCounters();
            sendResponse({ success: true });
            break;
            
        case 'exportAllData':
            exportAllData().then(data => sendResponse({ success: true, data }));
            return true;
            
        case 'saveCommentHistory':
            saveCommentHistory(request.history);
            sendResponse({ success: true });
            break;
    }
    
    return true;
});

// Handle premium stats update
function handlePremiumStatsUpdate(stats) {
    chrome.storage.local.get(['premiumStats'], (result) => {
        const currentStats = result.premiumStats || {};
        const updatedStats = { ...currentStats, ...stats };
        
        chrome.storage.local.set({ premiumStats: updatedStats }, () => {
            console.log('📊 Premium stats updated');
        });
    });
}

// Save comment history
function saveCommentHistory(history) {
    chrome.storage.local.get(['premiumHistory'], (result) => {
        const currentHistory = result.premiumHistory || {
            likedTweets: [],
            repliedTweets: [],
            commentHistory: {},
            lastUpdated: new Date().toISOString()
        };
        
        currentHistory.commentHistory = history;
        currentHistory.lastUpdated = new Date().toISOString();
        
        chrome.storage.local.set({ premiumHistory: currentHistory }, () => {
            console.log('💾 Comment history saved');
        });
    });
}

// Update premium badge
function updatePremiumBadge(count, color = '#FF6B00') {
    if (count > 0) {
        chrome.action.setBadgeText({ text: count.toString() });
        chrome.action.setBadgeBackgroundColor({ color: color });
        
        // Add badge animation for new actions
        if (count > (parseInt(chrome.action.getBadgeText({}) || '0'))) {
            animateBadge();
        }
    } else {
        chrome.action.setBadgeText({ text: '' });
    }
}

// Animate badge for new actions
function animateBadge() {
    chrome.action.setBadgeBackgroundColor({ color: '#00FF00' });
    setTimeout(() => {
        chrome.action.setBadgeBackgroundColor({ color: '#FF6B00' });
    }, 500);
}

// Save to premium history
function saveToPremiumHistory(item) {
    chrome.storage.local.get(['premiumHistory'], (result) => {
        const history = result.premiumHistory || {
            actions: [],
            likedTweets: [],
            repliedTweets: [],
            commentHistory: {},
            lastUpdated: new Date().toISOString()
        };
        
        // Add action to history
        history.actions.unshift({
            ...item,
            timestamp: new Date().toISOString()
        });
        
        // Keep only last 500 actions
        if (history.actions.length > 500) {
            history.actions.pop();
        }
        
        // Update last updated timestamp
        history.lastUpdated = new Date().toISOString();
        
        chrome.storage.local.set({ premiumHistory: history }, () => {
            console.log('💾 Action saved to premium history');
        });
    });
}

// Get all premium data
async function getPremiumData() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['premiumSettings', 'premiumStats', 'premiumHistory'], (result) => {
            resolve({
                settings: result.premiumSettings,
                stats: result.premiumStats,
                history: result.premiumHistory,
                timestamp: new Date().toISOString()
            });
        });
    });
}

// Export all data
async function exportAllData() {
    const data = await getPremiumData();
    
    return {
        exportDate: new Date().toISOString(),
        version: '2.0.0',
        extension: 'Twitter Auto Comment Pro Premium',
        data: data
    };
}

// Reset daily counters at midnight
function resetDailyCounters() {
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const timeUntilMidnight = tomorrow - now;
    
    setTimeout(() => {
        chrome.storage.local.get(['premiumStats'], (result) => {
            const stats = result.premiumStats || {};
            
            // Reset daily counters
            stats.successfulReplies = 0;
            stats.successfulLikes = 0;
            stats.failedReplies = 0;
            stats.failedLikes = 0;
            stats.totalActions = 0;
            
            chrome.storage.local.set({ premiumStats: stats }, () => {
                console.log('🔄 Daily counters reset');
                
                // Schedule next reset
                resetDailyCounters();
            });
        });
    }, timeUntilMidnight);
}

// Start daily reset scheduler
resetDailyCounters();

// Handle extension updates
chrome.runtime.onUpdateAvailable.addListener((details) => {
    console.log('🔄 Update available:', details.version);
    chrome.runtime.reload();
});

// Handle browser action click
chrome.action.onClicked.addListener((tab) => {
    // This can be used for additional functionality
    console.log('🎯 Extension icon clicked');
});

// Listen for tab updates to inject content script if needed
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url?.match(/twitter\.com|x\.com/)) {
        // Content script should auto-inject, but we can trigger reload if needed
        console.log('🌐 Twitter/X page loaded, content script should be active');
    }
});

// Send keep-alive message to content scripts periodically
setInterval(() => {
    chrome.tabs.query({ url: ["*://*.twitter.com/*", "*://*.x.com/*"] }, (tabs) => {
        tabs.forEach(tab => {
            if (tab.id) {
                chrome.tabs.sendMessage(tab.id, { action: 'keepAlive' }).catch(() => {
                    // Content script might not be loaded yet
                });
            }
        });
    });
}, 30000); // Every 30 seconds

console.log('✅ Twitter Auto Comment Pro Premium Background Service Ready');