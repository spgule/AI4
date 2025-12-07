/**
 * Twitter Auto Comment Pro - Content Script
 * Premium Version with All Features
 * Created by @cryptogule
 */

class TwitterAutoCommentPro {
    constructor() {
        // Initialize all properties
        this.settings = null;
        this.isActive = true;
        this.isProcessing = false;
        this.currentTweet = null;
        this.responseQueue = [];
        this.pendingLikes = new Map(); // Map of tweetId -> setTimeout ID
        this.pendingSubmits = new Map(); // Map of responseId -> setTimeout ID
        
        // History tracking - ATUALIZADO
        this.likedTweets = new Set();
        this.repliedTweets = new Set(); // Tweet IDs já respondidos
        this.commentedLinks = new Set(); // Links já comentados
        this.commentHistory = new Map(); // Histórico completo com status
        
        // Controle para evitar processamento duplicado
        this.currentlyProcessingTweets = new Set();
        
        // Stats
        this.stats = {
            totalResponses: 0,
            totalLikes: 0,
            successfulReplies: 0,
            successfulLikes: 0,
            failedReplies: 0,
            failedLikes: 0,
            avgResponseTime: 0,
            lastAction: null
        };
        
        // Observers
        this.observers = {
            url: null,
            tweets: null,
            container: null,
            like: null
        };
        
        // Timers
        this.timers = {
            queueProcessor: null,
            likeScanner: null,
            statsUpdater: null,
            debounce: null
        };
        
        console.log('🚀 Twitter Auto Comment Pro Premium Initializing...');
        this.initializePremium();
    }

    /**
     * Premium Initialization
     */
    async initializePremium() {
        try {
            // Load premium settings
            await this.loadPremiumSettings();
            
            // Setup premium observers
            this.setupPremiumObservers();
            
            // Setup message listeners
            this.setupPremiumMessageListeners();
            
            // Inject premium styles
            this.injectPremiumStyles();
            
            // Setup premium UI elements
            this.setupPremiumUI();
            
            // Start premium processors
            this.startPremiumProcessors();
            
            // Initialize premium features
            this.initializePremiumFeatures();
            
            console.log('✅ Twitter Auto Comment Pro Premium Ready');
            console.log('📊 Histórico carregado:', {
                repliedTweets: this.repliedTweets.size,
                commentedLinks: this.commentedLinks.size,
                likedTweets: this.likedTweets.size,
                commentHistory: this.commentHistory.size
            });
            
            this.showPremiumNotification('Extension loaded successfully!', 'success', 3000);
            
        } catch (error) {
            console.error('Premium Initialization Error:', error);
            this.showPremiumNotification(`Initialization failed: ${error.message}`, 'error', 5000);
            setTimeout(() => this.initializePremium(), 3000);
        }
    }

    /**
     * Load Premium Settings
     */
    async loadPremiumSettings() {
        return new Promise((resolve) => {
            chrome.storage.local.get(['premiumSettings', 'premiumStats', 'premiumHistory'], (result) => {
                this.settings = result.premiumSettings || this.getPremiumDefaultSettings();
                this.stats = result.premiumStats || this.stats;
                
                // Load history
                if (result.premiumHistory) {
                    this.likedTweets = new Set(result.premiumHistory.likedTweets || []);
                    this.repliedTweets = new Set(result.premiumHistory.repliedTweets || []);
                    
                    // Carregar commentHistory
                    if (result.premiumHistory.commentHistory) {
                        this.commentHistory = new Map(Object.entries(result.premiumHistory.commentHistory));
                    }
                    
                    // Reconstruir commentedLinks do commentHistory
                    this.commentedLinks.clear();
                    for (const [link, data] of this.commentHistory.entries()) {
                        if (data.commented) {
                            this.commentedLinks.add(link);
                        }
                    }
                }
                
                console.log('📊 Premium Settings Loaded:', this.settings);
                console.log('📈 Premium Stats:', this.stats);
                console.log('🔗 Histórico carregado:', {
                    repliedTweets: this.repliedTweets.size,
                    commentedLinks: this.commentedLinks.size,
                    likedTweets: this.likedTweets.size,
                    commentHistory: this.commentHistory.size
                });
                resolve();
            });
        });
    }

    /**
     * Get Premium Default Settings
     */
    getPremiumDefaultSettings() {
        return {
            // Core Features
            enabled: true,
            apiKey: '',
            
            // AI Settings
            model: 'llama-3.1-8b-instant',
            responseLength: 8,
            temperature: 0.7,
            maxTokens: 50,
            
            // Auto-Reply Settings
            autoReply: true,
            autoInsert: true,
            autoSubmit: true,
            autoSubmitDelay: { min: 1, max: 10 },
            
            // Auto-Like Settings - REVISADO
            autoLike: false,
            autoLikeDelay: { min: 1, max: 10 },
            likeAllVisible: false,
            likeOnlyCommentedTweets: true, // Like APENAS em tweets que foram comentados
            
            // Safety & Limits
            oneResponsePerLink: true,
            maxResponsesPerDay: 50,
            maxLikesPerDay: 100,
            minTweetAge: 0,
            maxTweetAge: 1440,
            
            // Filtering
            skipRetweets: true,
            skipQuotes: true,
            skipReplies: false,
            requireKeywords: [],
            excludeKeywords: [],
            
            // Advanced
            humanizeTiming: true,
            randomizeDelays: true,
            simulateHumanBehavior: true,
            
            // UI Settings
            showNotifications: true,
            notificationDuration: 5,
            enableSound: false
        };
    }

    /**
     * Save Premium Settings
     */
    async savePremiumSettings() {
        const premiumHistory = {
            likedTweets: Array.from(this.likedTweets),
            repliedTweets: Array.from(this.repliedTweets),
            commentHistory: Object.fromEntries(this.commentHistory),
            lastUpdated: new Date().toISOString()
        };
        
        await new Promise((resolve) => {
            chrome.storage.local.set({
                premiumSettings: this.settings,
                premiumStats: this.stats,
                premiumHistory: premiumHistory
            }, () => {
                console.log('💾 Premium Settings Saved');
                console.log('📝 Histórico salvo:', {
                    repliedTweets: this.repliedTweets.size,
                    likedTweets: this.likedTweets.size,
                    commentHistory: this.commentHistory.size
                });
                resolve();
            });
        });
        
        this.updatePremiumBadge();
    }

    /**
     * Setup Premium Observers
     */
    setupPremiumObservers() {
        // Clean up existing observers
        this.cleanupObservers();
        
        // 1. URL Change Observer
        let lastUrl = location.href;
        this.observers.url = new MutationObserver(() => {
            if (location.href !== lastUrl) {
                lastUrl = location.href;
                this.onPremiumUrlChange(lastUrl);
            }
        });
        
        this.observers.url.observe(document.body, {
            childList: true,
            subtree: true
        });
        
        // 2. Tweet Loading Observer
        this.observers.tweets = new MutationObserver((mutations) => {
            if (!this.isActive || this.isProcessing) return;
            
            clearTimeout(this.timers.debounce);
            this.timers.debounce = setTimeout(() => {
                this.scanForPremiumTweets();
            }, 800);
        });
        
        this.observers.tweets.observe(document.body, {
            childList: true,
            subtree: true
        });
        
        // 3. Main Container Observer
        const mainContainer = document.querySelector('main[role="main"], [data-testid="primaryColumn"]');
        if (mainContainer) {
            this.observers.container = new MutationObserver(() => {
                if (this.isTweetPagePremium()) {
                    this.scanForPremiumTweets();
                }
            });
            
            this.observers.container.observe(mainContainer, {
                childList: true,
                subtree: true
            });
        }
        
        // 4. Like Button Observer
        this.observers.like = new MutationObserver((mutations) => {
            this.trackLikeStatusChanges(mutations);
        });
        
        this.observers.like.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['aria-label', 'data-testid', 'class', 'aria-pressed']
        });
        
        console.log('👁️ Premium Observers Setup Complete');
    }

    /**
     * Cleanup Observers
     */
    cleanupObservers() {
        Object.values(this.observers).forEach(observer => {
            if (observer) observer.disconnect();
        });
        
        Object.values(this.timers).forEach(timer => {
            if (timer) clearTimeout(timer);
        });
        
        this.pendingLikes.forEach(timeoutId => clearTimeout(timeoutId));
        this.pendingSubmits.forEach(timeoutId => clearTimeout(timeoutId));
        this.pendingLikes.clear();
        this.pendingSubmits.clear();
        this.currentlyProcessingTweets.clear();
    }

    /**
     * Setup Premium Message Listeners
     */
    setupPremiumMessageListeners() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            console.log('📨 Premium Message Received:', message.action);
            
            switch (message.action) {
                case 'updatePremiumSettings':
                    this.settings = message.settings;
                    this.isActive = true;
                    this.restartPremiumProcessors();
                    this.savePremiumSettings();
                    sendResponse({ success: true, message: 'Premium settings updated' });
                    break;
                    
                case 'getPremiumStatus':
                    sendResponse({
                        active: this.isActive,
                        isProcessing: this.isProcessing,
                        queueLength: this.responseQueue.length,
                        pendingLikes: this.pendingLikes.size,
                        pendingSubmits: this.pendingSubmits.size,
                        stats: this.stats,
                        settings: this.settings,
                        repliedTweets: Array.from(this.repliedTweets),
                        commentedLinks: Array.from(this.commentedLinks),
                        likedTweets: Array.from(this.likedTweets),
                        commentHistorySize: this.commentHistory.size
                    });
                    break;
                    
                case 'premiumGenerateResponse':
                    this.generatePremiumAIResponse(message.tweetContent)
                        .then(response => sendResponse({ success: true, response }))
                        .catch(error => sendResponse({ success: false, error: error.message }));
                    return true;
                    
                case 'premiumPause':
                    this.isActive = false;
                    this.stopPremiumProcessors();
                    sendResponse({ success: true, message: 'Premium features paused' });
                    break;
                    
                case 'premiumResume':
                    this.isActive = true;
                    this.restartPremiumProcessors();
                    sendResponse({ success: true, message: 'Premium features resumed' });
                    break;
                    
                case 'premiumForceCheck':
                    this.scanForPremiumTweets(true);
                    sendResponse({ success: true, message: 'Force check initiated' });
                    break;
                    
                case 'premiumTestInsertion':
                    this.testPremiumInsertion().then(result => sendResponse(result));
                    return true;
                    
                case 'premiumLikeCurrent':
                    this.likeCurrentPremiumTweet().then(result => sendResponse(result));
                    return true;
                    
                case 'premiumLikeAllVisible':
                    this.likeAllVisiblePremiumTweets().then(result => sendResponse(result));
                    return true;
                    
                case 'premiumClearHistory':
                    this.likedTweets.clear();
                    this.repliedTweets.clear();
                    this.commentedLinks.clear();
                    this.commentHistory.clear();
                    this.currentlyProcessingTweets.clear();
                    this.stats = {
                        totalResponses: 0,
                        totalLikes: 0,
                        successfulReplies: 0,
                        successfulLikes: 0,
                        failedReplies: 0,
                        failedLikes: 0,
                        avgResponseTime: 0,
                        lastAction: null
                    };
                    this.savePremiumSettings();
                    sendResponse({ success: true, message: 'Premium history cleared' });
                    break;
                    
                case 'premiumExportData':
                    this.exportPremiumData().then(data => sendResponse({ success: true, data }));
                    return true;
                    
                case 'premiumGetTweetCount':
                    const count = this.countVisiblePremiumTweets();
                    sendResponse({ success: true, count });
                    break;
                    
                case 'premiumGetCommentHistory':
                    const history = Array.from(this.commentHistory.entries()).map(([link, data]) => ({
                        link,
                        tweetId: data.tweetId,
                        response: data.response,
                        commented: data.commented,
                        liked: data.liked,
                        timestamp: data.timestamp,
                        likedAt: data.likedAt
                    }));
                    sendResponse({ success: true, history });
                    break;
                    
                case 'premiumCheckTweetStatus':
                    const tweetId = message.tweetId;
                    const alreadyReplied = this.repliedTweets.has(tweetId);
                    const alreadyLiked = this.likedTweets.has(tweetId);
                    sendResponse({ 
                        success: true, 
                        alreadyReplied,
                        alreadyLiked,
                        repliedTweetsCount: this.repliedTweets.size,
                        likedTweetsCount: this.likedTweets.size
                    });
                    break;
                    
                case 'premiumShowHistory':
                    this.showHistoryPanel();
                    sendResponse({ success: true, message: 'History panel shown' });
                    break;
                    
                case 'keepAlive':
                    sendResponse({ alive: true, active: this.isActive });
                    break;
            }
            
            return true;
        });
    }

    /**
     * On Premium URL Change
     */
    onPremiumUrlChange(url) {
        console.log('🌐 Premium URL Changed:', url);
        
        if (this.isTweetPagePremium(url)) {
            this.currentTweet = null;
            
            this.pendingLikes.forEach(timeoutId => clearTimeout(timeoutId));
            this.pendingLikes.clear();
            
            setTimeout(() => {
                this.processCurrentPremiumTweet();
            }, 1500);
        }
    }

    /**
     * Check if current page is a tweet page
     */
    isTweetPagePremium(url = null) {
        const checkUrl = url || location.href;
        const isTweet = /\/status\/\d+/.test(checkUrl);
        const isNotAnalytics = !checkUrl.includes('/analytics');
        const isNotActivity = !checkUrl.includes('/activity');
        
        return isTweet && isNotAnalytics && isNotActivity;
    }

    /**
     * Scan for Premium Tweets
     */
    async scanForPremiumTweets(force = false) {
        if (!this.isActive || this.isProcessing || !this.settings.apiKey) return;
        
        try {
            if (this.isTweetPagePremium()) {
                const tweet = await this.extractPremiumTweet();
                if (tweet && tweet.text && this.shouldProcessTweet(tweet)) {
                    this.currentTweet = tweet;
                    this.queuePremiumTweetForProcessing(tweet);
                }
            }
            
            if (this.settings.autoLike && (force || this.settings.likeAllVisible)) {
                await this.scanForCommentedTweetsForLikes();
            }
            
        } catch (error) {
            console.error('Premium Scan Error:', error);
        }
    }

    /**
     * Check if should process tweet
     */
    shouldProcessTweet(tweet) {
        if (this.currentlyProcessingTweets.has(tweet.id)) {
            console.log('🔄 Tweet já está sendo processado:', tweet.id);
            return false;
        }
        
        if (this.repliedTweets.has(tweet.id)) {
            console.log('🚫 PROIBIDO: Já respondeu a este tweet:', tweet.id);
            return false;
        }
        
        if (this.settings.oneResponsePerLink) {
            const link = this.extractLinkFromTweet(tweet.text);
            if (link && this.commentedLinks.has(link)) {
                console.log('🔗 Link já comentado:', link);
                return false;
            }
        }
        
        if (this.settings.maxTweetAge > 0) {
            const tweetAge = this.getTweetAge(tweet);
            if (tweetAge > this.settings.maxTweetAge) {
                console.log('⏳ Tweet muito antigo:', tweetAge, 'minutos');
                return false;
            }
        }
        
        if (this.currentTweet && tweet.id === this.currentTweet.id) {
            const timeDiff = Date.now() - this.currentTweet.timestamp;
            if (timeDiff < 60000) {
                console.log('⏱️ Tweet recentemente processado:', tweet.id);
                return false;
            }
        }
        
        return true;
    }

    /**
     * Process Current Premium Tweet
     */
    async processCurrentPremiumTweet() {
        if (!this.isActive || !this.settings.apiKey || !this.settings.autoReply) return;
        
        console.log('🎯 Processing Current Premium Tweet...');
        
        try {
            const tweet = await this.extractPremiumTweet();
            if (tweet && tweet.text && this.shouldProcessTweet(tweet)) {
                this.currentTweet = tweet;
                this.queuePremiumTweetForProcessing(tweet);
            }
        } catch (error) {
            console.error('Premium Process Error:', error);
        }
    }

    /**
     * Extract Premium Tweet
     */
    async extractPremiumTweet() {
        await new Promise(resolve => setTimeout(resolve, 800));
        
        const selectors = [
            'article[data-testid="tweet"][tabindex="-1"] div[data-testid="tweetText"]',
            'article[data-testid="tweet"]:first-of-type div[data-testid="tweetText"]',
            'div[data-testid="tweetText"] span',
            'article div[lang="en"] span',
            'article div[lang]:not(:empty)',
            '[data-testid="tweet"] div[lang]',
            'div[lang].css-901oao',
            'article[role="article"] div[lang]',
            '.tweet-text',
            '.js-tweet-text',
            '[data-testid="tweetText"]',
            'div[data-testid="tweet"] [lang]'
        ];
        
        for (const selector of selectors) {
            try {
                const elements = document.querySelectorAll(selector);
                for (const element of elements) {
                    if (element && element.textContent && element.textContent.trim().length > 20) {
                        const text = element.textContent.trim();
                        
                        if (this.isValidPremiumTweet(text)) {
                            const tweetId = this.extractPremiumTweetId();
                            
                            return {
                                id: tweetId,
                                text: text,
                                url: location.href,
                                timestamp: Date.now(),
                                element: element,
                                fullElement: element.closest('article[data-testid="tweet"]'),
                                isMainTweet: this.isMainTweet(element)
                            };
                        }
                    }
                }
            } catch (error) {
                continue;
            }
        }
        
        return null;
    }

    /**
     * Check if element is main tweet
     */
    isMainTweet(element) {
        const article = element.closest('article[data-testid="tweet"]');
        if (!article) return false;
        
        const isReply = article.querySelector('[data-testid="reply"]') || 
                       article.querySelector('[aria-label*="Reply"]') ||
                       article.closest('[data-testid="tweet"]') !== article;
        
        const hasParent = article.querySelector('[data-testid="tweet"]') !== article;
        
        const tweetLinks = article.querySelectorAll('a[href*="/status/"]');
        const currentUrl = location.href;
        
        for (const link of tweetLinks) {
            if (link.href === currentUrl || link.href.includes(currentUrl.split('/status/')[0])) {
                return true;
            }
        }
        
        return !isReply && !hasParent;
    }

    /**
     * Extract Premium Tweet ID
     */
    extractPremiumTweetId() {
        const urlMatch = location.href.match(/\/status\/(\d+)/);
        if (urlMatch) {
            console.log('🔍 Tweet ID da URL:', urlMatch[1]);
            return urlMatch[1];
        }
        
        const tweetArticle = document.querySelector('article[data-testid="tweet"]');
        if (tweetArticle) {
            const link = tweetArticle.querySelector('a[href*="/status/"]');
            if (link) {
                const match = link.href.match(/\/status\/(\d+)/);
                if (match) {
                    console.log('🔍 Tweet ID do link:', match[1]);
                    return match[1];
                }
            }
            
            const tweetDiv = tweetArticle.closest('div[data-tweet-id]');
            if (tweetDiv && tweetDiv.getAttribute('data-tweet-id')) {
                const id = tweetDiv.getAttribute('data-tweet-id');
                console.log('🔍 Tweet ID do data attribute:', id);
                return id;
            }
        }
        
        const content = document.querySelector('article[data-testid="tweet"]')?.textContent || '';
        const generatedId = btoa(content.substring(0, 100)).replace(/[^a-zA-Z0-9]/g, '');
        console.log('🔍 Tweet ID gerado:', generatedId);
        return generatedId;
    }

    /**
     * Check if tweet text is valid
     */
    isValidPremiumTweet(text) {
        const invalidPatterns = [
            /^(home|explore|notifications|messages|bookmarks|lists|profile|more)$/i,
            /^[\d\s]+$/,
            /^(follow|following|followers)$/i,
            /^keyboard shortcuts$/i,
            /^press question mark$/i
        ];
        
        for (const pattern of invalidPatterns) {
            if (pattern.test(text)) return false;
        }
        
        if (this.settings.requireKeywords.length > 0) {
            const hasRequiredKeyword = this.settings.requireKeywords.some(keyword => 
                text.toLowerCase().includes(keyword.toLowerCase())
            );
            if (!hasRequiredKeyword) return false;
        }
        
        if (this.settings.excludeKeywords.length > 0) {
            const hasExcludedKeyword = this.settings.excludeKeywords.some(keyword => 
                text.toLowerCase().includes(keyword.toLowerCase())
            );
            if (hasExcludedKeyword) return false;
        }
        
        if (this.settings.skipRetweets && (text.startsWith('RT ') || text.includes(' retweeted'))) {
            return false;
        }
        
        if (this.settings.skipQuotes && text.includes('"') && text.includes('" -')) {
            return false;
        }
        
        return text.length > 20 && text.length < 1000;
    }

    /**
     * Extract link from tweet text
     */
    extractLinkFromTweet(text) {
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const match = text.match(urlRegex);
        return match ? match[0] : null;
    }

    /**
     * Get tweet age in minutes
     */
    getTweetAge(tweet) {
        try {
            const timeElement = tweet.fullElement?.querySelector('time');
            if (timeElement && timeElement.dateTime) {
                const tweetDate = new Date(timeElement.dateTime);
                const now = new Date();
                return Math.round((now - tweetDate) / (1000 * 60));
            }
        } catch (error) {
        }
        
        return 0;
    }

    /**
     * Queue Premium Tweet for Processing
     */
    queuePremiumTweetForProcessing(tweet) {
        const existingInQueue = this.responseQueue.find(item => item.id === tweet.id);
        if (existingInQueue) {
            console.log('📭 Tweet já está na fila:', tweet.id);
            return;
        }
        
        if (this.repliedTweets.has(tweet.id)) {
            console.log('🚫 PROIBIDO: Já respondeu a este tweet, não entra na fila:', tweet.id);
            return;
        }
        
        if (this.stats.successfulReplies >= this.settings.maxResponsesPerDay) {
            console.log('🚫 Daily response limit reached');
            this.showPremiumNotification('Daily response limit reached', 'warning', 4000);
            return;
        }
        
        this.currentlyProcessingTweets.add(tweet.id);
        
        this.responseQueue.push({
            ...tweet,
            processed: false,
            queueTime: Date.now()
        });
        
        console.log('📥 Premium Tweet Queued:', {
            id: tweet.id,
            text: tweet.text.substring(0, 60) + '...',
            queueSize: this.responseQueue.length
        });
        
        if (this.settings.showNotifications) {
            this.showPremiumNotification('🎯 Tweet detected. Generating AI response...', 'info', 3000);
        }
    }

    /**
     * Start Premium Processors
     */
    startPremiumProcessors() {
        this.timers.queueProcessor = setInterval(() => {
            this.processPremiumQueue();
        }, 2000);
        
        if (this.settings.autoLike) {
            this.timers.likeScanner = setInterval(() => {
                this.scanForCommentedTweetsForLikes();
            }, 10000);
        }
        
        this.timers.statsUpdater = setInterval(() => {
            this.updatePremiumStats();
        }, 30000);
        
        console.log('⚙️ Premium Processors Started');
    }

    /**
     * Stop Premium Processors
     */
    stopPremiumProcessors() {
        Object.values(this.timers).forEach(timer => {
            if (timer) clearInterval(timer);
        });
        
        console.log('⏸️ Premium Processors Stopped');
    }

    /**
     * Restart Premium Processors
     */
    restartPremiumProcessors() {
        this.stopPremiumProcessors();
        this.startPremiumProcessors();
    }

    /**
     * Process Premium Queue - CORRIGIDO
     */
    async processPremiumQueue() {
        if (!this.isActive || this.isProcessing || this.responseQueue.length === 0) return;
        
        const tweet = this.responseQueue.shift();
        if (tweet.processed) return;
        
        if (this.repliedTweets.has(tweet.id)) {
            console.log('🚫 VERIFICAÇÃO FINAL: Tweet já respondido, pulando:', tweet.id);
            this.currentlyProcessingTweets.delete(tweet.id);
            return;
        }
        
        this.isProcessing = true;
        
        try {
            console.log('🚀 Processing Premium Tweet:', tweet.id);
            
            // 1. GERAR RESPOSTA AI
            const startTime = Date.now();
            const response = await this.generatePremiumAIResponse(tweet.text);
            const responseTime = Date.now() - startTime;
            
            this.stats.avgResponseTime = this.calculateMovingAverage(
                this.stats.avgResponseTime,
                responseTime,
                this.stats.totalResponses
            );
            
            // 2. INSERIR RESPOSTA
            if (this.settings.autoInsert) {
                const inserted = await this.insertPremiumResponse(response);
                
                if (inserted) {
                    // 3. SALVAR COMO COMENTADO (MARCAR ANTES DE POSTAR)
                    const link = this.extractLinkFromTweet(tweet.text);
                    
                    // Salvar no histórico ANTES de postar
                    if (link && this.settings.oneResponsePerLink) {
                        this.commentedLinks.add(link);
                        this.commentHistory.set(link, {
                            tweetId: tweet.id,
                            response: response,
                            timestamp: new Date().toISOString(),
                            tweetText: tweet.text.substring(0, 200),
                            commented: true, // Marcar como comentado
                            liked: false // Ainda não curtido
                        });
                        console.log('💾 Link salvo no histórico (antes de postar):', link);
                    }
                    
                    // 4. MARCAR COMO RESPONDIDO
                    this.repliedTweets.add(tweet.id);
                    console.log('✅ Tweet marcado como respondido:', tweet.id);
                    
                    // 5. STATS
                    this.stats.successfulReplies++;
                    this.stats.totalResponses++;
                    
                    // 6. AGENDAR ENVIO DO COMENTÁRIO
                    if (this.settings.autoSubmit) {
                        this.schedulePremiumSubmit(tweet.id, response);
                    } else {
                        // Se não for auto-submit, marcar como completado
                        this.completeCommentProcess(tweet, response);
                    }
                    
                    // 7. NOTIFICAÇÃO
                    if (this.settings.showNotifications) {
                        this.showPremiumNotification('✅ AI Response Ready!', 'success', 3000);
                    }
                    
                    // 8. SALVAR CONFIGURAÇÕES
                    await this.savePremiumSettings();
                    
                    console.log('✅ Premium Tweet Processed Successfully:', tweet.id);
                }
            }
            
            await this.saveToPremiumHistory(tweet, response);
            
            this.stats.lastAction = new Date().toISOString();
            await this.savePremiumSettings();
            
        } catch (error) {
            console.error('❌ Premium Processing Error:', error);
            this.stats.failedReplies++;
            
            this.currentlyProcessingTweets.delete(tweet.id);
            
            if (this.settings.showNotifications) {
                this.showPremiumNotification(`❌ Failed: ${error.message}`, 'error', 5000);
            }
            
            if (error.message.includes('API') || error.message.includes('rate limit')) {
                tweet.processed = false;
                this.responseQueue.unshift(tweet);
            }
            
        } finally {
            this.isProcessing = false;
            this.currentlyProcessingTweets.delete(tweet.id);
        }
    }

    /**
     * Complete comment process (quando autoSubmit está desligado)
     */
    async completeCommentProcess(tweet, response) {
        console.log('✅ Comentário inserido (aguardando postagem manual)');
        
        // Agendar like para tweet comentado
        if (this.settings.autoLike && this.settings.likeOnlyCommentedTweets) {
            console.log('❤️ Agendando like para tweet comentado:', tweet.id);
            this.scheduleLikeForCommentedTweet(tweet);
        }
    }

    /**
     * GENERATE PREMIUM AI RESPONSE
     */
    async generatePremiumAIResponse(tweetText) {
        if (!this.settings.apiKey || !this.settings.apiKey.startsWith('gsk_')) {
            throw new Error('Invalid or missing Groq API Key');
        }
        
        const prompt = this.buildPremiumPrompt(tweetText);
        
        try {
            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.settings.apiKey}`
                },
                body: JSON.stringify({
                    model: this.settings.model,
                    messages: [{ role: 'user', content: prompt }],
                    max_tokens: this.settings.maxTokens || 50,
                    temperature: this.settings.temperature || 0.7,
                    stream: false
                })
            });
            
            if (!response.ok) {
                if (response.status === 429) {
                    throw new Error('Rate limit exceeded. Please wait a moment.');
                } else if (response.status === 401) {
                    throw new Error('Invalid API Key. Please check your settings.');
                } else {
                    const errorText = await response.text();
                    throw new Error(`API Error ${response.status}: ${errorText.substring(0, 100)}`);
                }
            }
            
            const data = await response.json();
            let aiResponse = data.choices[0]?.message?.content || '';
            
            if (!aiResponse.trim()) {
                throw new Error('Empty response from AI');
            }
            
            aiResponse = this.cleanPremiumResponse(aiResponse);
            
            return aiResponse;
            
        } catch (error) {
            console.error('🤖 AI Generation Error:', error);
            throw error;
        }
    }

    /**
     * Build Premium Prompt
     */
    buildPremiumPrompt(tweetText) {
        const wordCount = this.settings.responseLength || 8;
        const temperature = this.settings.temperature || 0.7;
        
        return `You are a real Twitter user having a casual conversation. Respond naturally to this tweet.

CRITICAL RULES:
1. NO PERIODS (.) at the end - finish naturally without punctuation
2. Be SPECIFIC to the tweet content - reference details mentioned
3. Sound like authentic human conversation
4. Keep response ${wordCount}-${wordCount + 3} words
5. No emojis, hashtags, or @mentions
6. No questions
7. Connect directly to what's in the tweet
8. Use lowercase (except proper nouns)
9. Make it feel like a real response, not generic
10. End naturally - don't force any punctuation

TWEET CONTEXT:
"${tweetText}"

YOUR RESPONSE (no period at end, be contextual):`;
    }

    /**
     * Clean Premium Response
     */
    cleanPremiumResponse(response) {
        // Remove qualquer pontuação no final
        response = response
            .replace(/[.!?]$/, '') // Remove pontos finais, exclamações e interrogações
            .trim();
        
        // Remove aspas e outros caracteres especiais
        response = response
            .replace(/["'`\[\](){}]/g, '')
            .replace(/^["']|["']$/g, '')
            .trim();
        
        // Converte primeira letra para minúscula
        response = response.charAt(0).toLowerCase() + response.slice(1);
        
        // Remove prefixos como "Response:", "Reply:", etc
        response = response.replace(/^(response|reply|answer|comment):?\s*/i, '');
        
        // Pega apenas a primeira linha
        response = response.split('\n')[0].trim();
        
        // Remove qualquer pontuação que possa ter sobrado
        response = response.replace(/[.!?]$/, '');
        
        // Limita o número de palavras
        const words = response.split(/\s+/);
        const maxWords = (this.settings.responseLength || 8) + 3;
        
        if (words.length > maxWords) {
            response = words.slice(0, maxWords).join(' ');
            // Remove ponto final se tiver sido adicionado pelo slice
            response = response.replace(/[.!?]$/, '');
        }
        
        return response.trim();
    }

    /**
     * Schedule Like for Commented Tweet - REVISADO
     */
    scheduleLikeForCommentedTweet(tweet) {
        // VERIFICAÇÃO CRÍTICA: Só agenda like se o tweet estiver na lista de comentados
        if (!this.repliedTweets.has(tweet.id)) {
            console.log('🚫 PROIBIDO: Tweet não está na lista de comentados:', tweet.id);
            return;
        }
        
        if (this.likedTweets.has(tweet.id)) {
            console.log('❤️ Tweet já curtido:', tweet.id);
            return;
        }
        
        // Verificar no histórico de comentários
        const link = this.extractLinkFromTweet(tweet.text);
        const commentData = link ? this.commentHistory.get(link) : null;
        
        if (!commentData || !commentData.commented) {
            console.log('🚫 PROIBIDO: Tweet não tem registro de comentário salvo:', tweet.id);
            return;
        }
        
        const delayRange = this.settings.autoLikeDelay || { min: 1, max: 10 };
        const delay = this.generateRandomDelay(delayRange);
        
        console.log(`⏰ Agendando like para tweet comentado e salvo ${tweet.id} em ${delay}s`);
        
        const timeoutId = setTimeout(() => {
            this.likeCommentedTweet(tweet);
            this.pendingLikes.delete(tweet.id);
        }, delay * 1000);
        
        this.pendingLikes.set(tweet.id, timeoutId);
    }

    /**
     * Like Commented Tweet - ATUALIZADO
     */
    async likeCommentedTweet(tweet) {
        try {
            console.log(`❤️ Dando like no tweet comentado: ${tweet.id}`);
            
            // VERIFICAÇÃO EXTRA: Confirmar que o tweet foi comentado
            if (!this.repliedTweets.has(tweet.id)) {
                console.log('❌ Tweet não foi comentado, cancelando like:', tweet.id);
                return;
            }
            
            const tweetElement = tweet.fullElement || this.findTweetElementById(tweet.id);
            if (!tweetElement) {
                console.log('❌ Elemento do tweet não encontrado:', tweet.id);
                return;
            }
            
            const likeButton = tweetElement.querySelector(`
                [data-testid="like"],
                [aria-label*="Like"],
                [aria-label*="like i"],
                button[aria-label*="Like"]
            `);
            
            if (!likeButton || !this.isPremiumElementVisible(likeButton)) {
                console.log('❌ Botão de like não encontrado:', tweet.id);
                return;
            }
            
            const isLiked = likeButton.getAttribute('aria-pressed') === 'true' ||
                           likeButton.getAttribute('data-testid') === 'unlike' ||
                           likeButton.querySelector('[data-testid="unlike"]');
            
            if (isLiked) {
                console.log('❤️ Tweet já estava curtido:', tweet.id);
                this.likedTweets.add(tweet.id);
                
                // Atualizar histórico
                const link = this.extractLinkFromTweet(tweet.text);
                if (link && this.commentHistory.has(link)) {
                    this.commentHistory.set(link, {
                        ...this.commentHistory.get(link),
                        liked: true,
                        likedAt: new Date().toISOString()
                    });
                }
                return;
            }
            
            // Simular clique humano
            await this.simulatePremiumClick(likeButton);
            
            // Aguardar para confirmar que o like foi aplicado
            await this.waitRandomDelay(500, 1000);
            
            // Verificar se o like foi aplicado
            const isNowLiked = likeButton.getAttribute('aria-pressed') === 'true' ||
                              likeButton.getAttribute('data-testid') === 'unlike' ||
                              likeButton.querySelector('[data-testid="unlike"]');
            
            if (!isNowLiked) {
                console.log('❌ Like não foi aplicado, tentando novamente...');
                await this.simulatePremiumClick(likeButton);
                await this.waitRandomDelay(500, 1000);
            }
            
            this.likedTweets.add(tweet.id);
            this.stats.successfulLikes++;
            this.stats.totalLikes++;
            
            // Atualizar histórico do comentário com informação de like
            const link = this.extractLinkFromTweet(tweet.text);
            if (link && this.commentHistory.has(link)) {
                this.commentHistory.set(link, {
                    ...this.commentHistory.get(link),
                    liked: true,
                    likedAt: new Date().toISOString()
                });
                console.log('💾 Histórico atualizado com like para link:', link);
            }
            
            console.log(`✅ Like dado no tweet comentado: ${tweet.id}`);
            
            if (this.settings.showNotifications) {
                this.showPremiumNotification('❤️ Liked Tweet (commented and saved)!', 'success', 2000);
            }
            
            await this.savePremiumSettings();
            
        } catch (error) {
            console.error('❌ Error liking commented tweet:', error);
            this.stats.failedLikes++;
        }
    }

    /**
     * Insert Premium Response
     */
    async insertPremiumResponse(response) {
        console.log('📝 Inserting Premium Response:', response);
        
        try {
            await this.activatePremiumReplyMode();
            
            const editor = await this.findPremiumReplyBox();
            if (!editor) {
                throw new Error('Reply box not found');
            }
            
            await this.activatePremiumEditor(editor);
            
            await this.copyToPremiumClipboard(response);
            
            const success = await this.pastePremiumContent(editor);
            
            if (success) {
                console.log('✅ Premium Response Inserted Successfully');
                return true;
            }
            
            throw new Error('Failed to insert response');
            
        } catch (error) {
            console.error('❌ Premium Insertion Error:', error);
            throw error;
        }
    }

    /**
     * Activate Premium Reply Mode
     */
    async activatePremiumReplyMode() {
        if (document.querySelector('[data-testid="tweetTextarea_0"], [role="dialog"][aria-label*="reply"]')) {
            return true;
        }
        
        const replyButton = document.querySelector('[data-testid="reply"], button[aria-label*="Reply"]');
        if (!replyButton) {
            throw new Error('Reply button not found');
        }
        
        console.log('💬 Activating Reply Mode...');
        
        await this.simulatePremiumClick(replyButton);
        
        const modalAppeared = await this.waitForPremiumElement(
            '[data-testid="tweetTextarea_0"], [role="dialog"]',
            3000
        );
        
        if (!modalAppeared) {
            throw new Error('Reply modal did not appear');
        }
        
        console.log('✅ Reply Mode Activated');
        return true;
    }

    /**
     * Find Premium Reply Box
     */
    async findPremiumReplyBox() {
        const selectors = [
            'div[data-testid="tweetTextarea_0"][contenteditable="true"]',
            'div[contenteditable="true"][data-testid="tweetTextarea_0"]',
            'div[role="textbox"][contenteditable="true"]',
            'div[contenteditable="true"][aria-label*="Tweet"]',
            'textarea[data-testid="tweetTextarea_0"]',
            'textarea[placeholder*="Tweet your reply"]',
            '[role="dialog"] [contenteditable="true"]',
            '.public-DraftEditor-content[contenteditable="true"]'
        ];
        
        for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element && this.isPremiumElementVisible(element)) {
                console.log('🔍 Found Reply Box:', selector);
                return element;
            }
        }
        
        return null;
    }

    /**
     * Activate Premium Editor
     */
    async activatePremiumEditor(editor) {
        const rect = editor.getBoundingClientRect();
        
        if (rect.width === 0 || rect.height === 0) {
            await this.simulatePremiumClick(editor);
            return;
        }
        
        const clickPositions = [
            { x: rect.left + rect.width * 0.3, y: rect.top + rect.height * 0.3 },
            { x: rect.left + rect.width * 0.7, y: rect.top + rect.height * 0.7 },
            { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 }
        ];
        
        for (const position of clickPositions) {
            await this.simulatePremiumClickAtPosition(editor, position.x, position.y);
            await this.waitRandomDelay(100, 300);
        }
        
        editor.focus();
        await this.waitRandomDelay(200, 500);
        
        console.log('🎯 Premium Editor Activated');
    }

    /**
     * Copy to Premium Clipboard
     */
    async copyToPremiumClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            console.log('📋 Copied to Clipboard');
            return true;
        } catch (error) {
            console.warn('Clipboard API failed, using fallback');
            
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            textArea.style.top = '-999999px';
            document.body.appendChild(textArea);
            
            textArea.select();
            textArea.setSelectionRange(0, text.length);
            
            try {
                document.execCommand('copy');
                console.log('📋 Copied with Fallback');
                return true;
            } finally {
                document.body.removeChild(textArea);
            }
        }
    }

    /**
     * Paste Premium Content
     */
    async pastePremiumContent(editor) {
        try {
            editor.focus();
            await this.waitRandomDelay(100, 200);
            
            await this.simulatePremiumKeyPress(editor, 'a', { ctrlKey: true });
            await this.waitRandomDelay(50, 100);
            
            await this.simulatePremiumKeyPress(editor, 'Delete');
            await this.waitRandomDelay(50, 100);
            
            await this.simulatePremiumKeyPress(editor, 'v', { ctrlKey: true });
            await this.waitRandomDelay(50, 100);
            
            try {
                const pasteSuccess = document.execCommand('paste');
                if (pasteSuccess) {
                    editor.dispatchEvent(new InputEvent('input', {
                        inputType: 'insertFromPaste',
                        bubbles: true,
                        composed: true
                    }));
                    
                    console.log('📝 Pasted with execCommand');
                    return true;
                }
            } catch (e) {
            }
            
            if (editor.isContentEditable) {
                editor.textContent = await navigator.clipboard.readText();
                
                editor.dispatchEvent(new Event('input', { bubbles: true }));
                editor.dispatchEvent(new Event('change', { bubbles: true }));
                
                console.log('📝 Pasted with Direct Insertion');
                return true;
            }
            
            return false;
            
        } catch (error) {
            console.warn('Paste Error:', error);
            return false;
        }
    }

    /**
     * Schedule Premium Submit
     */
    schedulePremiumSubmit(tweetId, response) {
        const delayRange = this.settings.autoSubmitDelay || { min: 1, max: 10 };
        const delay = this.generateRandomDelay(delayRange);
        
        console.log(`⏰ Scheduling submit in ${delay} seconds...`);
        
        const timeoutId = setTimeout(() => {
            this.submitPremiumResponse(tweetId);
            this.pendingSubmits.delete(tweetId);
        }, delay * 1000);
        
        this.pendingSubmits.set(tweetId, timeoutId);
        
        if (this.settings.showNotifications) {
            this.showPremiumNotification(`⏳ Auto-submit in ${delay}s...`, 'info', delay * 1000 - 1000);
        }
    }

    /**
     * Submit Premium Response
     */
    async submitPremiumResponse(tweetId) {
        const submitButtons = [
            document.querySelector('[data-testid="tweetButton"]'),
            document.querySelector('[data-testid="tweetButtonInline"]'),
            document.querySelector('button[type="submit"]'),
            document.querySelector('[aria-label*="Tweet"]:not([disabled])'),
            document.querySelector('[aria-label*="Post"]:not([disabled])')
        ].filter(Boolean);
        
        for (const button of submitButtons) {
            if (button && !button.disabled && this.isPremiumElementVisible(button)) {
                console.log('🚀 Submitting Response...');
                await this.simulatePremiumClick(button);
                
                // Após enviar, agendar like
                if (this.settings.autoLike && this.settings.likeOnlyCommentedTweets) {
                    // Buscar o tweet original
                    const tweet = this.findTweetInQueue(tweetId);
                    if (tweet) {
                        console.log('❤️ Agendando like após envio:', tweetId);
                        this.scheduleLikeForCommentedTweet(tweet);
                    }
                }
                
                if (this.settings.showNotifications) {
                    this.showPremiumNotification('✅ Response Submitted!', 'success', 3000);
                }
                
                return true;
            }
        }
        
        console.warn('No submit button found or enabled');
        return false;
    }

    /**
     * Find tweet in queue by ID
     */
    findTweetInQueue(tweetId) {
        return this.responseQueue.find(tweet => tweet.id === tweetId) || this.currentTweet;
    }

    /**
     * SCAN FOR LIKES - REVISADO: Like APENAS após comentário
     */

    /**
     * Scan for Commented Tweets for Likes
     */
    async scanForCommentedTweetsForLikes() {
        if (!this.isActive || !this.settings.autoLike) return;
        
        if (this.stats.successfulLikes >= this.settings.maxLikesPerDay) {
            console.log('🚫 Daily like limit reached');
            return;
        }
        
        try {
            await this.likeCommentedTweetsOnly();
            
        } catch (error) {
            console.error('Like Scan Error:', error);
        }
    }

    /**
     * Like Commented Tweets Only
     */
    async likeCommentedTweetsOnly() {
        console.log('🔍 Procurando tweets comentados e salvos para dar like...');
        
        const tweetsToLike = [];
        
        for (const tweetId of this.repliedTweets) {
            // VERIFICAÇÃO: Só processar tweets que foram comentados
            if (!this.repliedTweets.has(tweetId)) {
                console.log(`⚠️ Tweet ${tweetId} não está na lista de comentados`);
                continue;
            }
            
            if (this.likedTweets.has(tweetId)) {
                continue;
            }
            
            if (this.pendingLikes.has(tweetId)) {
                continue;
            }
            
            const tweetElement = this.findTweetElementById(tweetId);
            if (!tweetElement) {
                console.log(`⚠️ Tweet ${tweetId} não encontrado na página`);
                continue;
            }
            
            const likeButton = tweetElement.querySelector(`
                [data-testid="like"],
                [aria-label*="Like"],
                [aria-label*="like i"],
                button[aria-label*="Like"]
            `);
            
            if (!likeButton || !this.isPremiumElementVisible(likeButton)) {
                console.log(`⚠️ Botão de like não encontrado para tweet ${tweetId}`);
                continue;
            }
            
            const isLiked = likeButton.getAttribute('aria-pressed') === 'true' ||
                           likeButton.getAttribute('data-testid') === 'unlike' ||
                           likeButton.querySelector('[data-testid="unlike"]');
            
            if (isLiked) {
                console.log(`❤️ Tweet ${tweetId} já estava curtido`);
                this.likedTweets.add(tweetId);
                continue;
            }
            
            tweetsToLike.push({
                id: tweetId,
                element: tweetElement,
                likeButton: likeButton,
                timestamp: Date.now()
            });
        }
        
        console.log(`🔍 Encontrados ${tweetsToLike.length} tweets comentados para curtir`);
        
        for (const tweet of tweetsToLike) {
            if (this.pendingLikes.has(tweet.id)) continue;
            
            const delayRange = this.settings.autoLikeDelay || { min: 1, max: 10 };
            const delay = this.generateRandomDelay(delayRange);
            
            console.log(`⏰ Agendando like para tweet comentado ${tweet.id} em ${delay}s`);
            
            const timeoutId = setTimeout(() => {
                this.executeLikeForCommentedTweet(tweet);
                this.pendingLikes.delete(tweet.id);
            }, delay * 1000);
            
            this.pendingLikes.set(tweet.id, timeoutId);
            
            await this.waitRandomDelay(500, 1500);
        }
    }

    /**
     * Execute Like for Commented Tweet
     */
    async executeLikeForCommentedTweet(tweet) {
        try {
            console.log(`❤️ Executando like no tweet comentado: ${tweet.id}`);
            
            if (!this.isPremiumElementVisible(tweet.likeButton) || this.likedTweets.has(tweet.id)) {
                return;
            }
            
            await this.simulatePremiumClick(tweet.likeButton);
            
            this.likedTweets.add(tweet.id);
            this.stats.successfulLikes++;
            this.stats.totalLikes++;
            
            // Atualizar histórico
            for (const [link, data] of this.commentHistory.entries()) {
                if (data.tweetId === tweet.id) {
                    this.commentHistory.set(link, {
                        ...data,
                        liked: true,
                        likedAt: new Date().toISOString()
                    });
                    break;
                }
            }
            
            console.log(`✅ Like executado no tweet comentado: ${tweet.id}`);
            
            if (this.settings.showNotifications) {
                this.showPremiumNotification('❤️ Liked Tweet (commented)!', 'success', 2000);
            }
            
            this.stats.lastAction = new Date().toISOString();
            await this.savePremiumSettings();
            
        } catch (error) {
            console.error('❌ Error executing like:', error);
            this.stats.failedLikes++;
        }
    }

    /**
     * Find tweet element by ID
     */
    findTweetElementById(tweetId) {
        const allTweets = document.querySelectorAll('article[data-testid="tweet"]');
        
        for (const tweet of allTweets) {
            const extractedId = this.extractTweetIdFromElement(tweet);
            if (extractedId === tweetId) {
                return tweet;
            }
            
            const links = tweet.querySelectorAll('a[href*="/status/"]');
            for (const link of links) {
                const match = link.href.match(/\/status\/(\d+)/);
                if (match && match[1] === tweetId) {
                    return tweet;
                }
            }
        }
        
        return null;
    }

    /**
     * Extract Tweet ID from Element
     */
    extractTweetIdFromElement(element) {
        try {
            const links = element.querySelectorAll('a[href*="/status/"]');
            for (const link of links) {
                const match = link.href.match(/\/status\/(\d+)/);
                if (match) return match[1];
            }
            
            const tweetDiv = element.closest('div[data-tweet-id]');
            if (tweetDiv && tweetDiv.getAttribute('data-tweet-id')) {
                return tweetDiv.getAttribute('data-tweet-id');
            }
            
            const content = element.textContent || '';
            return btoa(content.substring(0, 50)).replace(/[^a-zA-Z0-9]/g, '');
            
        } catch (error) {
            return null;
        }
    }

    /**
     * Like Current Premium Tweet
     */
    async likeCurrentPremiumTweet() {
        try {
            const tweet = await this.extractPremiumTweet();
            if (!tweet || !tweet.fullElement) {
                return { success: false, error: 'Tweet not found' };
            }
            
            if (this.settings.likeOnlyCommentedTweets && !this.repliedTweets.has(tweet.id)) {
                return { success: false, error: 'Tweet not commented yet' };
            }
            
            const likeButton = tweet.fullElement.querySelector(`
                [data-testid="like"],
                [aria-label*="Like"],
                button[aria-label*="Like"]
            `);
            
            if (!likeButton) {
                return { success: false, error: 'Like button not found' };
            }
            
            const tweetData = {
                id: tweet.id,
                element: tweet.fullElement,
                likeButton: likeButton
            };
            
            await this.executeLikeForCommentedTweet(tweetData);
            
            return { success: true, tweetId: tweet.id };
            
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Like All Visible Premium Tweets
     */
    async likeAllVisiblePremiumTweets() {
        const commentedTweetIds = Array.from(this.repliedTweets);
        let liked = 0;
        
        for (const tweetId of commentedTweetIds) {
            if (this.likedTweets.has(tweetId)) continue;
            
            const tweetElement = this.findTweetElementById(tweetId);
            if (tweetElement) {
                const likeButton = tweetElement.querySelector(`
                    [data-testid="like"],
                    [aria-label*="Like"],
                    button[aria-label*="Like"]
                `);
                
                if (likeButton) {
                    const tweetData = {
                        id: tweetId,
                        element: tweetElement,
                        likeButton: likeButton
                    };
                    
                    await this.executeLikeForCommentedTweet(tweetData);
                    liked++;
                    await this.waitRandomDelay(1000, 3000);
                }
            }
        }
        
        return { success: true, liked, total: commentedTweetIds.length, mode: 'commented-only' };
    }

    /**
     * Count Visible Premium Tweets
     */
    countVisiblePremiumTweets() {
        let count = 0;
        for (const tweetId of this.repliedTweets) {
            if (!this.likedTweets.has(tweetId)) {
                const tweetElement = this.findTweetElementById(tweetId);
                if (tweetElement) count++;
            }
        }
        return count;
    }

    /**
     * Track Like Status Changes
     */
    trackLikeStatusChanges(mutations) {
        mutations.forEach(mutation => {
            if (mutation.type === 'attributes') {
                const element = mutation.target;
                if (element.getAttribute('data-testid') === 'like' || 
                    element.getAttribute('aria-label')?.includes('Like')) {
                    
                    const tweetElement = element.closest('article[data-testid="tweet"]');
                    if (tweetElement) {
                        const tweetId = this.extractTweetIdFromElement(tweetElement);
                        if (tweetId && element.getAttribute('aria-pressed') === 'true') {
                            this.likedTweets.add(tweetId);
                            
                            // Atualizar histórico
                            for (const [link, data] of this.commentHistory.entries()) {
                                if (data.tweetId === tweetId) {
                                    this.commentHistory.set(link, {
                                        ...data,
                                        liked: true,
                                        likedAt: new Date().toISOString()
                                    });
                                    break;
                                }
                            }
                        }
                    }
                }
            }
        });
    }

    /**
     * PREMIUM UTILITIES
     */

    /**
     * Simulate Premium Click
     */
    async simulatePremiumClick(element) {
        const rect = element.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        
        return this.simulatePremiumClickAtPosition(element, x, y);
    }

    /**
     * Simulate Premium Click at Position
     */
    async simulatePremiumClickAtPosition(element, x, y) {
        const events = [
            new MouseEvent('mouseover', { clientX: x, clientY: y, bubbles: true }),
            new MouseEvent('mousemove', { clientX: x, clientY: y, bubbles: true }),
            new MouseEvent('mousedown', { clientX: x, clientY: y, bubbles: true, button: 0 }),
            new MouseEvent('mouseup', { clientX: x, clientY: y, bubbles: true, button: 0 }),
            new MouseEvent('click', { clientX: x, clientY: y, bubbles: true, button: 0 })
        ];
        
        for (const event of events) {
            element.dispatchEvent(event);
            await this.waitRandomDelay(20, 50);
        }
    }

    /**
     * Simulate Premium Key Press
     */
    async simulatePremiumKeyPress(element, key, modifiers = {}) {
        const events = [
            new KeyboardEvent('keydown', { key, code: `Key${key.toUpperCase()}`, ...modifiers, bubbles: true }),
            new KeyboardEvent('keypress', { key, charCode: key.charCodeAt(0), ...modifiers, bubbles: true }),
            new KeyboardEvent('keyup', { key, ...modifiers, bubbles: true })
        ];
        
        for (const event of events) {
            element.dispatchEvent(event);
            await this.waitRandomDelay(10, 30);
        }
    }

    /**
     * Wait for Premium Element
     */
    async waitForPremiumElement(selector, timeout = 5000) {
        return new Promise((resolve) => {
            const startTime = Date.now();
            
            const check = () => {
                if (document.querySelector(selector)) {
                    resolve(true);
                } else if (Date.now() - startTime > timeout) {
                    resolve(false);
                } else {
                    setTimeout(check, 100);
                }
            };
            
            check();
        });
    }

    /**
     * Wait Random Delay
     */
    waitRandomDelay(min, max) {
        const delay = Math.random() * (max - min) + min;
        return new Promise(resolve => setTimeout(resolve, delay));
    }

    /**
     * Generate Random Delay
     */
    generateRandomDelay(delayRange) {
        const min = delayRange.min || 1;
        const max = delayRange.max || 10;
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    /**
     * Calculate Moving Average
     */
    calculateMovingAverage(currentAvg, newValue, count) {
        return (currentAvg * count + newValue) / (count + 1);
    }

    /**
     * Check if Element is Visible
     */
    isPremiumElementVisible(element) {
        if (!element) return false;
        
        const style = window.getComputedStyle(element);
        const isVisible = style.display !== 'none' &&
                         style.visibility !== 'hidden' &&
                         style.opacity !== '0' &&
                         element.offsetWidth > 0 &&
                         element.offsetHeight > 0;
        
        const isNotDisabled = !element.disabled && 
                             element.getAttribute('aria-disabled') !== 'true';
        
        return isVisible && isNotDisabled;
    }

    /**
     * Save to Premium History
     */
    async saveToPremiumHistory(tweet, response) {
        try {
            const historyItem = {
                id: tweet.id,
                tweet: tweet.text.substring(0, 200),
                response: response,
                timestamp: new Date().toISOString(),
                url: tweet.url,
                model: this.settings.model,
                responseTime: this.stats.avgResponseTime,
                link: this.extractLinkFromTweet(tweet.text)
            };
            
            chrome.runtime.sendMessage({
                action: 'savePremiumHistory',
                item: historyItem
            });
            
        } catch (error) {
            console.error('Save History Error:', error);
        }
    }

    /**
     * Update Premium Stats
     */
    updatePremiumStats() {
        const replySuccessRate = this.stats.totalResponses > 0 ? 
            Math.round((this.stats.successfulReplies / this.stats.totalResponses) * 100) : 100;
        
        const likeSuccessRate = this.stats.totalLikes > 0 ? 
            Math.round((this.stats.successfulLikes / this.stats.totalLikes) * 100) : 100;
        
        const commentedTweets = this.repliedTweets.size;
        const likedCommentedTweets = Array.from(this.repliedTweets).filter(id => this.likedTweets.has(id)).length;
        const likeCommentRatio = commentedTweets > 0 ? 
            Math.round((likedCommentedTweets / commentedTweets) * 100) : 100;
        
        const totalActions = this.stats.successfulReplies + this.stats.successfulLikes;
        this.updatePremiumBadge(totalActions);
        
        chrome.runtime.sendMessage({
            action: 'updatePremiumStats',
            stats: {
                ...this.stats,
                replySuccessRate,
                likeSuccessRate,
                likeCommentRatio,
                totalActions,
                repliedTweets: this.repliedTweets.size,
                likedTweets: this.likedTweets.size,
                commentedLinks: Array.from(this.commentedLinks).length,
                likedCommentedTweets,
                commentHistory: this.commentHistory.size
            }
        });
    }

    /**
     * Update Premium Badge
     */
    updatePremiumBadge(count = 0) {
        if (count > 0) {
            chrome.runtime.sendMessage({
                action: 'updateBadge',
                count: count,
                color: '#FF6B00'
            });
        }
    }

    /**
     * Export Premium Data
     */
    async exportPremiumData() {
        const data = {
            exportDate: new Date().toISOString(),
            version: '2.0.0',
            settings: this.settings,
            stats: this.stats,
            history: {
                likedTweets: Array.from(this.likedTweets),
                repliedTweets: Array.from(this.repliedTweets),
                commentedLinks: Array.from(this.commentedLinks),
                commentHistory: Object.fromEntries(this.commentHistory)
            },
            queue: this.responseQueue,
            pendingActions: {
                likes: this.pendingLikes.size,
                submits: this.pendingSubmits.size
            }
        };
        
        return data;
    }

    /**
     * Test Premium Insertion
     */
    async testPremiumInsertion() {
        try {
            const testText = 'Testing premium insertion system...';
            await this.insertPremiumResponse(testText);
            return { success: true, message: 'Premium insertion test successful' };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * PREMIUM UI & NOTIFICATIONS
     */

    /**
     * Setup Premium UI
     */
    setupPremiumUI() {
        this.removePremiumUI();
        
        this.createPremiumOverlay();
        this.createHistoryButton();
        
        console.log('🎨 Premium UI Setup Complete');
    }

    /**
     * Create Premium Overlay
     */
    createPremiumOverlay() {
        const overlay = document.createElement('div');
        overlay.id = 'tac-premium-overlay';
        overlay.innerHTML = `
            <div class="tac-premium-status">
                <div class="tac-premium-icon">
                    <i class="fas fa-crown"></i>
                </div>
                <div class="tac-premium-stats">
                    <span class="tac-stat" id="tac-reply-count">0</span>
                    <span class="tac-stat" id="tac-like-count">0</span>
                    <span class="tac-stat" id="tac-link-count">0</span>
                    <span class="tac-stat" id="tac-tweet-count">0</span>
                    <span class="tac-stat" id="tac-liked-commented">0</span>
                    <span class="tac-stat" id="tac-status">Active</span>
                </div>
            </div>
        `;
        
        Object.assign(overlay.style, {
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            zIndex: '999998',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            padding: '12px 20px',
            borderRadius: '15px',
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
            fontFamily: 'Inter, sans-serif',
            fontSize: '14px',
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            gap: '15px',
            border: '2px solid rgba(255, 255, 255, 0.2)',
            backdropFilter: 'blur(10px)',
            animation: 'slideInUp 0.5s ease'
        });
        
        document.body.appendChild(overlay);
        
        setInterval(() => {
            this.updatePremiumUIStats();
        }, 5000);
    }

    /**
     * Create History Button
     */
    createHistoryButton() {
        const historyBtn = document.createElement('button');
        historyBtn.id = 'tac-history-button';
        historyBtn.innerHTML = '<i class="fas fa-history"></i>';
        historyBtn.title = 'Ver Histórico de Comentários';
        
        Object.assign(historyBtn.style, {
            position: 'fixed',
            bottom: '80px',
            right: '20px',
            zIndex: '999997',
            width: '50px',
            height: '50px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #4cc9f0 0%, #4361ee 100%)',
            color: 'white',
            border: 'none',
            fontSize: '20px',
            cursor: 'pointer',
            boxShadow: '0 5px 20px rgba(0, 0, 0, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.3s'
        });
        
        historyBtn.addEventListener('mouseover', () => {
            historyBtn.style.transform = 'scale(1.1)';
            historyBtn.style.boxShadow = '0 8px 25px rgba(0, 0, 0, 0.4)';
        });
        
        historyBtn.addEventListener('mouseout', () => {
            historyBtn.style.transform = 'scale(1)';
            historyBtn.style.boxShadow = '0 5px 20px rgba(0, 0, 0, 0.3)';
        });
        
        historyBtn.addEventListener('click', () => {
            this.showHistoryPanel();
        });
        
        document.body.appendChild(historyBtn);
    }

    /**
     * Show History Panel
     */
    showHistoryPanel() {
        if (!document.getElementById('tac-history-panel')) {
            this.createHistoryInterface();
        }
        const panel = document.getElementById('tac-history-panel');
        if (panel) {
            this.updateHistoryInterface();
            panel.style.display = 'flex';
        }
    }

    /**
     * Create History Interface
     */
    createHistoryInterface() {
        this.removeHistoryInterface();
        
        const historyContainer = document.createElement('div');
        historyContainer.id = 'tac-history-panel';
        historyContainer.innerHTML = `
            <div class="tac-history-header">
                <h3><i class="fas fa-history"></i> Histórico de Comentários</h3>
                <button id="tac-close-history" class="tac-history-close">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="tac-history-content">
                <div class="tac-history-stats">
                    <div class="tac-stat-item">
                        <span class="tac-stat-label">Comentados:</span>
                        <span class="tac-stat-value" id="tac-history-commented">0</span>
                    </div>
                    <div class="tac-stat-item">
                        <span class="tac-stat-label">Com Like:</span>
                        <span class="tac-stat-value" id="tac-history-liked">0</span>
                    </div>
                    <div class="tac-stat-item">
                        <span class="tac-stat-label">Links:</span>
                        <span class="tac-stat-value" id="tac-history-links">0</span>
                    </div>
                </div>
                <div class="tac-history-list" id="tac-history-list">
                    <div class="tac-history-empty">
                        <i class="fas fa-comment-slash"></i>
                        <p>Nenhum comentário salvo ainda</p>
                    </div>
                </div>
            </div>
            <div class="tac-history-footer">
                <button id="tac-export-history" class="tac-history-btn">
                    <i class="fas fa-download"></i> Exportar
                </button>
                <button id="tac-clear-history" class="tac-history-btn danger">
                    <i class="fas fa-trash"></i> Limpar
                </button>
            </div>
        `;
        
        Object.assign(historyContainer.style, {
            position: 'fixed',
            top: '60px',
            right: '20px',
            width: '400px',
            height: '600px',
            background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
            color: 'white',
            borderRadius: '15px',
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)',
            zIndex: '999999',
            display: 'none',
            flexDirection: 'column',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            fontFamily: 'Inter, sans-serif',
            overflow: 'hidden'
        });
        
        document.body.appendChild(historyContainer);
        
        // Adicionar eventos
        document.getElementById('tac-close-history').addEventListener('click', () => {
            historyContainer.style.display = 'none';
        });
        
        document.getElementById('tac-export-history').addEventListener('click', () => {
            this.exportHistoryData();
        });
        
        document.getElementById('tac-clear-history').addEventListener('click', () => {
            if (confirm('Tem certeza que deseja limpar todo o histórico?')) {
                this.clearHistory();
                this.updateHistoryInterface();
            }
        });
        
        // Adicionar CSS
        this.injectHistoryStyles();
        
        this.updateHistoryInterface();
    }

    /**
     * Inject History Styles
     */
    injectHistoryStyles() {
        if (document.querySelector('#tac-history-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'tac-history-styles';
        style.textContent = `
            .tac-history-header {
                padding: 15px 20px;
                background: rgba(0, 0, 0, 0.3);
                border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            
            .tac-history-header h3 {
                margin: 0;
                font-size: 16px;
                font-weight: 600;
                display: flex;
                align-items: center;
                gap: 10px;
            }
            
            .tac-history-close {
                background: transparent;
                border: none;
                color: white;
                cursor: pointer;
                font-size: 16px;
                opacity: 0.7;
                transition: opacity 0.2s;
            }
            
            .tac-history-close:hover {
                opacity: 1;
            }
            
            .tac-history-content {
                flex: 1;
                overflow: hidden;
                display: flex;
                flex-direction: column;
            }
            
            .tac-history-stats {
                padding: 15px 20px;
                background: rgba(0, 0, 0, 0.2);
                border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 10px;
            }
            
            .tac-stat-item {
                display: flex;
                flex-direction: column;
                align-items: center;
            }
            
            .tac-stat-label {
                font-size: 11px;
                opacity: 0.7;
                margin-bottom: 4px;
            }
            
            .tac-stat-value {
                font-size: 18px;
                font-weight: 700;
                color: #4cc9f0;
            }
            
            .tac-history-list {
                flex: 1;
                overflow-y: auto;
                padding: 10px;
            }
            
            .tac-history-item {
                background: rgba(255, 255, 255, 0.05);
                border-radius: 10px;
                padding: 15px;
                margin-bottom: 10px;
                border: 1px solid rgba(255, 255, 255, 0.05);
                transition: all 0.2s;
            }
            
            .tac-history-item:hover {
                background: rgba(255, 255, 255, 0.08);
                border-color: rgba(255, 255, 255, 0.1);
            }
            
            .tac-history-item-header {
                display: flex;
                justify-content: space-between;
                align-items: flex-start;
                margin-bottom: 10px;
            }
            
            .tac-history-link {
                color: #4cc9f0;
                text-decoration: none;
                font-size: 12px;
                max-width: 70%;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            
            .tac-history-link:hover {
                text-decoration: underline;
            }
            
            .tac-history-status {
                font-size: 10px;
                padding: 3px 8px;
                border-radius: 10px;
                font-weight: 600;
            }
            
            .tac-history-status.commented {
                background: rgba(76, 201, 240, 0.2);
                color: #4cc9f0;
            }
            
            .tac-history-status.liked {
                background: rgba(240, 76, 76, 0.2);
                color: #f04c4c;
            }
            
            .tac-history-status.both {
                background: rgba(76, 240, 120, 0.2);
                color: #4cf078;
            }
            
            .tac-history-response {
                font-size: 13px;
                line-height: 1.4;
                margin-bottom: 10px;
                color: rgba(255, 255, 255, 0.9);
            }
            
            .tac-history-actions {
                display: flex;
                gap: 10px;
            }
            
            .tac-history-btn-small {
                padding: 5px 10px;
                font-size: 11px;
                border-radius: 6px;
                border: none;
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 5px;
                transition: all 0.2s;
                background: rgba(76, 201, 240, 0.3);
                color: white;
            }
            
            .tac-history-btn-small:hover {
                background: rgba(76, 201, 240, 0.5);
            }
            
            .tac-history-btn-small.success {
                background: rgba(76, 240, 120, 0.3);
            }
            
            .tac-history-btn-small.success:hover {
                background: rgba(76, 240, 120, 0.5);
            }
            
            .tac-history-empty {
                text-align: center;
                padding: 40px 20px;
                opacity: 0.5;
            }
            
            .tac-history-empty i {
                font-size: 40px;
                margin-bottom: 15px;
            }
            
            .tac-history-footer {
                padding: 15px 20px;
                background: rgba(0, 0, 0, 0.3);
                border-top: 1px solid rgba(255, 255, 255, 0.1);
                display: flex;
                gap: 10px;
            }
            
            .tac-history-btn {
                flex: 1;
                padding: 10px;
                border-radius: 8px;
                border: none;
                cursor: pointer;
                font-weight: 600;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                transition: all 0.2s;
                background: rgba(76, 201, 240, 0.3);
                color: white;
            }
            
            .tac-history-btn:hover {
                background: rgba(76, 201, 240, 0.5);
            }
            
            .tac-history-btn.danger {
                background: rgba(240, 76, 76, 0.3);
            }
            
            .tac-history-btn.danger:hover {
                background: rgba(240, 76, 76, 0.5);
            }
        `;
        document.head.appendChild(style);
    }

    /**
     * Update History Interface
     */
    updateHistoryInterface() {
        const historyPanel = document.getElementById('tac-history-panel');
        if (!historyPanel) return;
        
        const commentedCount = this.repliedTweets.size;
        const likedCount = this.likedTweets.size;
        const linksCount = this.commentedLinks.size;
        
        // Atualizar estatísticas
        document.getElementById('tac-history-commented').textContent = commentedCount;
        document.getElementById('tac-history-liked').textContent = likedCount;
        document.getElementById('tac-history-links').textContent = linksCount;
        
        // Atualizar lista
        const historyList = document.getElementById('tac-history-list');
        if (this.commentHistory.size === 0) {
            historyList.innerHTML = `
                <div class="tac-history-empty">
                    <i class="fas fa-comment-slash"></i>
                    <p>Nenhum comentário salvo ainda</p>
                </div>
            `;
            return;
        }
        
        let historyHTML = '';
        let index = 0;
        
        // Converter Map para Array e ordenar por timestamp
        const historyArray = Array.from(this.commentHistory.entries())
            .sort((a, b) => new Date(b[1].timestamp) - new Date(a[1].timestamp));
        
        for (const [link, data] of historyArray) {
            if (index >= 50) break; // Limitar a 50 itens
            
            const status = data.liked ? 'both' : 'commented';
            const statusText = data.liked ? 'Comentado & Curtido' : 'Comentado';
            
            historyHTML += `
                <div class="tac-history-item">
                    <div class="tac-history-item-header">
                        <a href="${link}" target="_blank" class="tac-history-link" title="${link}">
                            ${link.substring(0, 40)}${link.length > 40 ? '...' : ''}
                        </a>
                        <span class="tac-history-status ${status}">${statusText}</span>
                    </div>
                    <div class="tac-history-response" title="${data.response}">
                        "${data.response.substring(0, 80)}${data.response.length > 80 ? '...' : ''}"
                    </div>
                    <div class="tac-history-actions">
                        <button class="tac-history-btn-small" onclick="window.open('${link}', '_blank')">
                            <i class="fas fa-external-link-alt"></i> Ver Tweet
                        </button>
                        ${!data.liked ? `
                        <button class="tac-history-btn-small success" onclick="window.tacPremium?.likeTweetById('${data.tweetId}')">
                            <i class="fas fa-heart"></i> Dar Like
                        </button>
                        ` : ''}
                    </div>
                </div>
            `;
            
            index++;
        }
        
        historyList.innerHTML = historyHTML;
    }

    /**
     * Like tweet by ID
     */
    likeTweetById(tweetId) {
        const tweetElement = this.findTweetElementById(tweetId);
        if (tweetElement) {
            const likeButton = tweetElement.querySelector('[data-testid="like"], [aria-label*="Like"]');
            if (likeButton) {
                this.simulatePremiumClick(likeButton);
                this.likedTweets.add(tweetId);
                
                // Atualizar histórico
                for (const [link, data] of this.commentHistory.entries()) {
                    if (data.tweetId === tweetId) {
                        this.commentHistory.set(link, {
                            ...data,
                            liked: true,
                            likedAt: new Date().toISOString()
                        });
                        break;
                    }
                }
                
                this.savePremiumSettings();
                this.updateHistoryInterface();
                this.showPremiumNotification('❤️ Like manual aplicado!', 'success', 2000);
            }
        }
    }

    /**
     * Remove History Interface
     */
    removeHistoryInterface() {
        const existing = document.getElementById('tac-history-panel');
        if (existing) existing.remove();
        
        const existingStyles = document.getElementById('tac-history-styles');
        if (existingStyles) existingStyles.remove();
    }

    /**
     * Export History Data
     */
    exportHistoryData() {
        const historyData = {
            exportDate: new Date().toISOString(),
            commentedTweets: Array.from(this.repliedTweets),
            likedTweets: Array.from(this.likedTweets),
            commentedLinks: Array.from(this.commentedLinks),
            commentHistory: Object.fromEntries(this.commentHistory),
            stats: this.stats
        };
        
        const dataStr = JSON.stringify(historyData, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `twitter-comment-history-${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
        
        this.showPremiumNotification('📥 Histórico exportado!', 'success', 3000);
    }

    /**
     * Clear History
     */
    clearHistory() {
        this.repliedTweets.clear();
        this.likedTweets.clear();
        this.commentedLinks.clear();
        this.commentHistory.clear();
        this.currentlyProcessingTweets.clear();
        
        this.stats = {
            totalResponses: 0,
            totalLikes: 0,
            successfulReplies: 0,
            successfulLikes: 0,
            failedReplies: 0,
            failedLikes: 0,
            avgResponseTime: 0,
            lastAction: null
        };
        
        this.savePremiumSettings();
        this.updateHistoryInterface();
        this.showPremiumNotification('🧹 Histórico limpo!', 'success', 3000);
    }

    /**
     * Update Premium UI Stats
     */
    updatePremiumUIStats() {
        const overlay = document.getElementById('tac-premium-overlay');
        if (!overlay) return;
        
        const replyCount = overlay.querySelector('#tac-reply-count');
        const likeCount = overlay.querySelector('#tac-like-count');
        const linkCount = overlay.querySelector('#tac-link-count');
        const tweetCount = overlay.querySelector('#tac-tweet-count');
        const likedCommented = overlay.querySelector('#tac-liked-commented');
        const status = overlay.querySelector('#tac-status');
        
        if (replyCount) replyCount.textContent = `${this.stats.successfulReplies}💬`;
        if (likeCount) likeCount.textContent = `${this.stats.successfulLikes}❤️`;
        if (linkCount) linkCount.textContent = `${this.commentedLinks.size}🔗`;
        if (tweetCount) tweetCount.textContent = `${this.repliedTweets.size}🐦`;
        
        const likedCommentedCount = Array.from(this.repliedTweets).filter(id => this.likedTweets.has(id)).length;
        if (likedCommented) likedCommented.textContent = `${likedCommentedCount}👍`;
        
        if (status) status.textContent = this.isActive ? 'Active' : 'Paused';
    }

    /**
     * Remove Premium UI
     */
    removePremiumUI() {
        const existing = document.getElementById('tac-premium-overlay');
        if (existing) existing.remove();
        
        const historyBtn = document.getElementById('tac-history-button');
        if (historyBtn) historyBtn.remove();
        
        this.removeHistoryInterface();
    }

    /**
     * Inject Premium Styles
     */
    injectPremiumStyles() {
        if (document.querySelector('#tac-premium-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'tac-premium-styles';
        style.textContent = `
            @keyframes slideInUp {
                from {
                    transform: translateY(100%);
                    opacity: 0;
                }
                to {
                    transform: translateY(0);
                    opacity: 1;
                }
            }
            
            @keyframes slideOutDown {
                from {
                    transform: translateY(0);
                    opacity: 1;
                }
                to {
                    transform: translateY(100%);
                    opacity: 0;
                }
            }
            
            @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            
            @keyframes fadeOut {
                from { opacity: 1; }
                to { opacity: 0; }
            }
            
            .tac-premium-notification {
                font-family: 'Inter', sans-serif;
                position: fixed;
                top: 80px;
                right: 20px;
                z-index: 999999;
                padding: 16px 24px;
                border-radius: 12px;
                box-shadow: 0 15px 50px rgba(0, 0, 0, 0.4);
                display: flex;
                align-items: center;
                gap: 12px;
                backdrop-filter: blur(20px);
                border: 1px solid rgba(255, 255, 255, 0.1);
                max-width: 400px;
                animation: slideInUp 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            }
            
            .tac-premium-notification.success {
                background: linear-gradient(135deg, rgba(0, 200, 83, 0.9) 0%, rgba(0, 150, 136, 0.9) 100%);
            }
            
            .tac-premium-notification.error {
                background: linear-gradient(135deg, rgba(244, 67, 54, 0.9) 0%, rgba(198, 40, 40, 0.9) 100%);
            }
            
            .tac-premium-notification.warning {
                background: linear-gradient(135deg, rgba(255, 193, 7, 0.9) 0%, rgba(255, 152, 0, 0.9) 100%);
            }
            
            .tac-premium-notification.info {
                background: linear-gradient(135deg, rgba(33, 150, 243, 0.9) 0%, rgba(3, 169, 244, 0.9) 100%);
            }
            
            .tac-premium-notification.premium {
                background: linear-gradient(135deg, rgba(102, 126, 234, 0.9) 0%, rgba(118, 75, 162, 0.9) 100%);
                border: 2px solid rgba(255, 215, 0, 0.3);
            }
            
            .tac-notification-icon {
                font-size: 20px;
                filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2));
            }
            
            .tac-notification-content {
                flex: 1;
            }
            
            .tac-notification-title {
                font-weight: 700;
                font-size: 14px;
                margin-bottom: 4px;
                text-shadow: 0 1px 2px rgba(0,0,0,0.2);
            }
            
            .tac-notification-message {
                font-size: 13px;
                opacity: 0.9;
            }
            
            .tac-premium-status {
                display: flex;
                align-items: center;
                gap: 12px;
            }
            
            .tac-premium-icon {
                font-size: 18px;
                color: #FFD700;
                filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
            }
            
            .tac-premium-stats {
                display: flex;
                gap: 12px;
            }
            
            .tac-stat {
                padding: 4px 8px;
                background: rgba(255, 255, 255, 0.1);
                border-radius: 6px;
                font-size: 12px;
                font-weight: 700;
                backdrop-filter: blur(5px);
            }
        `;
        
        document.head.appendChild(style);
    }

    /**
     * Show Premium Notification
     */
    showPremiumNotification(message, type = 'info', duration = 5000) {
        if (!this.settings.showNotifications) return;
        
        this.removePremiumNotification();
        
        const notification = document.createElement('div');
        notification.className = `tac-premium-notification ${type}`;
        
        const icon = this.getPremiumNotificationIcon(type);
        
        notification.innerHTML = `
            <div class="tac-notification-icon">${icon}</div>
            <div class="tac-notification-content">
                <div class="tac-notification-title">Twitter Auto Comment Pro</div>
                <div class="tac-notification-message">${message}</div>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOutDown 0.3s ease';
                setTimeout(() => notification.remove(), 300);
            }
        }, duration);
    }

    /**
     * Get Premium Notification Icon
     */
    getPremiumNotificationIcon(type) {
        switch (type) {
            case 'success': return '✅';
            case 'error': return '❌';
            case 'warning': return '⚠️';
            case 'premium': return '👑';
            default: return 'ℹ️';
        }
    }

    /**
     * Remove Premium Notification
     */
    removePremiumNotification() {
        const existing = document.querySelector('.tac-premium-notification');
        if (existing) {
            existing.style.animation = 'slideOutDown 0.3s ease';
            setTimeout(() => {
                if (existing.parentNode) existing.remove();
            }, 300);
        }
    }

    /**
     * Initialize Premium Features
     */
    initializePremiumFeatures() {
        setTimeout(() => {
            this.scanForPremiumTweets();
            
            if (this.settings.autoLike) {
                this.scanForCommentedTweetsForLikes();
            }
            
            if (this.settings.showNotifications) {
                this.showPremiumNotification('👑 Premium System Activated!', 'premium', 4000);
            }
        }, 3000);
    }
}

/**
 * Initialize Premium Extension
 */
function initializePremiumExtension() {
    if (window.tacPremiumInstance) {
        console.log('⚡ Premium instance already running');
        return;
    }
    
    const init = () => {
        try {
            window.tacPremiumInstance = new TwitterAutoCommentPro();
            console.log('🌟 Premium Extension Loaded Successfully');
        } catch (error) {
            console.error('💥 Premium Initialization Failed:', error);
            setTimeout(init, 3000);
        }
    };
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
}

// Inicializar a extensão
initializePremiumExtension();

/**
 * Debug Helpers
 */
if (typeof window !== 'undefined') {
    window.TwitterAutoCommentPro = TwitterAutoCommentPro;
    window.tacPremium = window.tacPremiumInstance;
    
    window.tacDebug = {
        forceScan: () => window.tacPremiumInstance?.scanForPremiumTweets(true),
        getStatus: () => ({
            active: window.tacPremiumInstance?.isActive,
            processing: window.tacPremiumInstance?.isProcessing,
            queue: window.tacPremiumInstance?.responseQueue?.length,
            pendingLikes: window.tacPremiumInstance?.pendingLikes?.size,
            pendingSubmits: window.tacPremiumInstance?.pendingSubmits?.size,
            stats: window.tacPremiumInstance?.stats,
            settings: window.tacPremiumInstance?.settings,
            repliedTweets: Array.from(window.tacPremiumInstance?.repliedTweets || []),
            commentedLinks: Array.from(window.tacPremiumInstance?.commentedLinks || []),
            likedTweets: Array.from(window.tacPremiumInstance?.likedTweets || []),
            commentHistory: window.tacPremiumInstance?.commentHistory?.size || 0
        }),
        testInsertion: () => window.tacPremiumInstance?.testPremiumInsertion(),
        likeCurrent: () => window.tacPremiumInstance?.likeCurrentPremiumTweet(),
        likeAll: () => window.tacPremiumInstance?.likeAllVisiblePremiumTweets(),
        pause: () => { if (window.tacPremiumInstance) window.tacPremiumInstance.isActive = false; },
        resume: () => { if (window.tacPremiumInstance) window.tacPremiumInstance.isActive = true; },
        clearHistory: () => {
            if (window.tacPremiumInstance) {
                window.tacPremiumInstance.likedTweets.clear();
                window.tacPremiumInstance.repliedTweets.clear();
                window.tacPremiumInstance.commentedLinks.clear();
                window.tacPremiumInstance.commentHistory.clear();
                window.tacPremiumInstance.currentlyProcessingTweets.clear();
                console.log('🧹 Premium history cleared');
            }
        },
        showNotification: (msg, type) => window.tacPremiumInstance?.showPremiumNotification(msg, type),
        exportData: () => window.tacPremiumInstance?.exportPremiumData(),
        getCommentHistory: () => Array.from(window.tacPremiumInstance?.commentHistory?.entries() || []).map(([link, data]) => ({
            link,
            tweetId: data.tweetId,
            response: data.response,
            commented: data.commented,
            liked: data.liked,
            timestamp: data.timestamp,
            likedAt: data.likedAt
        })),
        checkTweet: (tweetId) => ({
            replied: window.tacPremiumInstance?.repliedTweets.has(tweetId),
            liked: window.tacPremiumInstance?.likedTweets.has(tweetId)
        }),
        showHistory: () => window.tacPremiumInstance?.showHistoryPanel(),
        likeTweetById: (tweetId) => window.tacPremiumInstance?.likeTweetById(tweetId),
        forceLikeCommented: () => {
            const instance = window.tacPremiumInstance;
            if (!instance) return;
            
            const commentedNotLiked = Array.from(instance.repliedTweets).filter(id => !instance.likedTweets.has(id));
            console.log(`Forçando like em ${commentedNotLiked.length} tweets comentados não curtidos`);
            commentedNotLiked.forEach(id => {
                const tweetElement = instance.findTweetElementById(id);
                if (tweetElement) {
                    const likeButton = tweetElement.querySelector('[data-testid="like"], [aria-label*="Like"]');
                    if (likeButton) {
                        instance.simulatePremiumClick(likeButton);
                        instance.likedTweets.add(id);
                    }
                }
            });
        }
    };
}