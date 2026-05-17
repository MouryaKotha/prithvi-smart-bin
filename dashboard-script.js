document.addEventListener('DOMContentLoaded', () => {
    
    // --- 0. Toast Notification System (New V4.3) ---
    const toastContainer = document.createElement('div');
    toastContainer.className = 'eco-toast-container';
    document.body.appendChild(toastContainer);

    window.showEcoToast = function(title, message, type = 'success', duration = 4000) {
        const toast = document.createElement('div');
        toast.className = `eco-toast ${type === 'error' ? 'error' : ''}`;
        
        const icon = type === 'error' ? 'fa-exclamation-circle' : 'fa-check-circle';
        
        toast.innerHTML = `
            <i class="fas ${icon}"></i>
            <div class="eco-toast-content">
                <div class="eco-toast-title">${title}</div>
                <div class="eco-toast-msg">${message}</div>
            </div>
        `;
        
        toastContainer.appendChild(toast);
        
        // Trigger reflow for animation
        setTimeout(() => toast.classList.add('active'), 10);
        
        setTimeout(() => {
            toast.classList.remove('active');
            setTimeout(() => toast.remove(), 500);
        }, duration);
    };

    // --- 0.1 Eco Garden Rendering Engine (V6.0 ALPHA) ---
    class EcoGarden {
        constructor(canvasId) {
            this.canvas = document.getElementById(canvasId);
            if (!this.canvas) return;
            this.ctx = this.canvas.getContext('2d');
            this.points = 0;
            this.trees = [];
            this.flowers = [];
            
            window.addEventListener('resize', () => this.resize());
            this.resize();
        }

        resize() {
            const container = this.canvas.parentElement;
            this.canvas.width = container.clientWidth;
            this.canvas.height = container.clientHeight;
            this.render();
        }

        update(points) {
            this.points = points;
            const treeCount = Math.floor(points / 500); // 1 tree per 500 pts
            const flowerCount = Math.floor((points % 500) / 50); // 1 flower per 50 pts
            
            // Sync tree array size
            while (this.trees.length < treeCount && this.trees.length < 15) {
                this.trees.push({
                    x: Math.random() * this.canvas.width,
                    scale: 0.5 + Math.random() * 0.5,
                    type: Math.floor(Math.random() * 3)
                });
            }
            
            // Sync flower array size
            while (this.flowers.length < flowerCount && this.flowers.length < 30) {
                this.flowers.push({
                    x: Math.random() * this.canvas.width,
                    y: this.canvas.height - 20 - Math.random() * 30,
                    color: ['#ffeb3b', '#e91e63', '#9c27b0', '#03a9f4'][Math.floor(Math.random() * 4)]
                });
            }

            const emptyState = document.getElementById('garden-empty-state');
            if (emptyState) emptyState.style.display = (points < 50) ? 'block' : 'none';
            
            const countDisplay = document.getElementById('garden-tree-count');
            if (countDisplay) countDisplay.innerText = `${treeCount} ${treeCount === 1 ? 'Tree' : 'Trees'} planted`;

            this.render();
        }

        render() {
            if (!this.ctx) return;
            const { ctx, canvas } = this;
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Draw Ground
            ctx.fillStyle = '#2d5a27';
            ctx.beginPath();
            ctx.ellipse(canvas.width / 2, canvas.height + 50, canvas.width, 150, 0, 0, Math.PI * 2);
            ctx.fill();

            // Draw Flowers
            this.flowers.forEach(f => {
                ctx.fillStyle = f.color;
                ctx.beginPath();
                ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
                ctx.fill();
            });

            // Draw Trees
            this.trees.forEach(t => this.drawTree(t.x, canvas.height - 20, t.scale, t.type));
        }

        drawTree(x, y, scale, type) {
            const { ctx } = this;
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(scale, scale);

            // Trunk
            ctx.fillStyle = '#5d4037';
            ctx.fillRect(-5, -40, 10, 40);

            // Foliage
            ctx.fillStyle = type === 0 ? '#2e7d32' : (type === 1 ? '#388e3c' : '#43a047');
            ctx.beginPath();
            if (type === 0) { // Pine
                ctx.moveTo(0, -70); ctx.lineTo(20, -30); ctx.lineTo(-20, -30);
            } else if (type === 1) { // Round
                ctx.arc(0, -50, 25, 0, Math.PI * 2);
            } else { // Bushy
                ctx.arc(-10, -55, 15, 0, Math.PI * 2);
                ctx.arc(10, -55, 15, 0, Math.PI * 2);
                ctx.arc(0, -70, 15, 0, Math.PI * 2);
            }
            ctx.fill();
            ctx.restore();
        }
    }

    window.myGarden = new EcoGarden('eco-garden-canvas');
    
    // --- 1. User & dynamic Data Injection ---
    const username = localStorage.getItem('ecoUsername') || 'Test User';
    const email = localStorage.getItem('ecoEmail') || '';
    
    // Header & Greeting
    // Typewriter effect is handled in section 3.75 below to maintain order
    const headerUserNameEl = document.getElementById('header-user-name');
    if (headerUserNameEl) headerUserNameEl.innerText = username;
    
    // Set Dynamic Avatar
    const userAvatar = document.getElementById('user-avatar');
    if(userAvatar) {
        userAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=4caf50&color=fff&rounded=true`;
    }

    // Leaderboard
    const lbUser = document.getElementById('lb-username');
    if(lbUser) lbUser.innerText = 'You (' + username + ')';

    window.loadUserData = async function() {
        if (!email) {
            updateDashboardUI(localStorage.getItem('ecoPoints') || 0, 0, []);
            return;
        }
        try {
            const res = await fetch(`${window.API_BASE_URL || 'http://localhost:5000'}/api/user/data?email=${encodeURIComponent(email)}`);
            if (res.ok) {
                const data = await res.json();
                localStorage.setItem('ecoPoints', data.ecoPoints);
                localStorage.setItem('ecoReferralCode', data.referralCode || 'ABCDEF');
                updateDashboardUI(data.ecoPoints, data.scans, data.history);
                checkWelcomeBonus(data.history);
                
                // Update Referral Code Display
                const referralCodeEl = document.getElementById('dashboard-referral-code');
                if(referralCodeEl) referralCodeEl.innerText = data.referralCode || 'NOTSET';
                const referralCodeDisplayEl = document.getElementById('dashboard-referral-code-display');
                if(referralCodeDisplayEl) referralCodeDisplayEl.innerText = data.referralCode || '------';
            }
        } catch (error) {
            console.error("Error fetching user data:", error);
            updateDashboardUI(localStorage.getItem('ecoPoints') || 0, 0, []);
        }
    }

    function updateDashboardUI(points, scans, history) {
        const ptsStr = parseInt(points).toLocaleString();
        const headerPts = document.getElementById('header-points');
        if(headerPts) headerPts.innerText = ptsStr;
        
        const lbPts = document.getElementById('lb-pts');
        if(lbPts) lbPts.innerText = ptsStr + ' pts';
        
        const statTotal = document.getElementById('stat-total-points');
        if(statTotal) statTotal.innerText = ptsStr;
        
        const statScans = document.getElementById('stat-qr-scans');
        if(statScans) statScans.innerText = scans;
        
        const statCoupons = document.getElementById('stat-coupons');
        const couponCount = history.filter(h => h.type === 'redeem').length;
        if(statCoupons) statCoupons.innerText = couponCount;

        renderHistoryFeed(history);
        updateNotifications(points, scans, history);
        
        // Update Eco Garden
        if (window.myGarden) window.myGarden.update(points);
    }

    // --- 1.5 Notification Dashboard Logic ---
    const notifIcon = document.getElementById('notif-icon');
    const notifDropdown = document.getElementById('notif-dropdown');
    
    if (notifIcon && notifDropdown) {
        notifIcon.addEventListener('click', (e) => {
            e.stopPropagation();
            notifDropdown.classList.toggle('active');
            // Hide badge when opened
            const badge = document.getElementById('notif-badge');
            if(badge) badge.style.display = 'none';
        });

        document.addEventListener('click', (e) => {
            if (!notifDropdown.contains(e.target) && e.target !== notifIcon) {
                notifDropdown.classList.remove('active');
            }
        });
    }

    function updateNotifications(points, scans, history) {
        // 1. Update Badge
        const totalNotifs = history.length > 5 ? 5 : history.length;
        const mainBadge = document.getElementById('notif-badge');
        const countBadge = document.getElementById('notif-count-badge');
        
        if(mainBadge) {
            mainBadge.innerText = totalNotifs;
            mainBadge.style.display = totalNotifs > 0 ? 'flex' : 'none';
        }
        if(countBadge) countBadge.innerText = `${totalNotifs} New Alerts`;

        // 2. Update 2x2 Grid Stats
        const todayPoints = history.filter(h => {
            const d = new Date(h.date);
            const today = new Date();
            return d.getDate() === today.getDate() && d.getMonth() === today.getMonth();
        }).reduce((sum, h) => sum + h.points, 0);

        const statElements = {
            'notif-stat-1-val': scans,
            'notif-stat-2-val': todayPoints + ' pts',
            'notif-stat-3-val': '1 Day', // Mock streak
            'notif-stat-4-val': '#12'    // Mock rank
        };

        for (const [id, val] of Object.entries(statElements)) {
            const el = document.getElementById(id);
            if(el) el.innerText = val;
        }

        // 3. Update Notification List
        const notifList = document.getElementById('notif-list');
        if(!notifList) return;

        let html = '';
        if(history.length === 0) {
            html = '<div class="notif-item"><p style="text-align:center; width:100%;">No new updates</p></div>';
        } else {
            history.slice(0, 5).forEach(item => {
                const isRedeem = item.type === 'redeem';
                const icon = isRedeem ? 'fa-shopping-cart' : 'fa-check-circle';
                const color = isRedeem ? 'text-orange' : 'text-green';
                const bgColor = isRedeem ? 'bg-orange-light' : 'bg-green-light';

                html += `
                <div class="notif-item fade-in">
                    <div class="notif-item-icon ${bgColor}"><i class="fas ${icon} ${color}"></i></div>
                    <div class="notif-item-content">
                        <h5>${item.title}</h5>
                        <p>${isRedeem ? 'Points spent successfully.' : 'New points earned!'}</p>
                    </div>
                </div>`;
            });
        }
        notifList.innerHTML = html;
    }

    function renderHistoryFeed(history) {
        const feed = document.getElementById('activity-feed');
        const fullFeed = document.getElementById('full-history-feed');
        
        let html = '';
        history.slice(0, 4).forEach(item => {
            const dateStr = new Date(item.date).toLocaleString('en-GB');
            const isRedeem = item.type === 'redeem';
            const iconClass = isRedeem ? 'fa-ticket-alt text-orange' : (item.type === 'bonus' ? 'fa-gift text-green' : 'fa-qrcode text-blue');
            const bgClass = isRedeem ? 'bg-orange-light' : (item.type === 'bonus' ? 'bg-green-light' : 'bg-blue-light');
            const pointsColor = isRedeem ? 'text-red' : 'text-green';
            const pointsPrefix = isRedeem ? '' : '+';
            
            html += `
            <div class="activity-item fade-in" style="background: rgba(72,187,120,0.05);">
                <div class="activity-icon ${bgClass}"><i class="fas ${iconClass}"></i></div>
                <div class="activity-details">
                    <h4>${item.title}</h4>
                    <p class="timestamp">${dateStr}</p>
                </div>
                <div class="activity-points ${pointsColor} font-weight-bold">${pointsPrefix}${item.points} Points</div>
            </div>`;
        });
        if(feed) feed.innerHTML = html;
        
        if (fullFeed) {
            let fullHtml = '';
            history.forEach(item => {
                const dateStr = new Date(item.date).toLocaleString('en-GB');
                const isRedeem = item.type === 'redeem';
                const iconClass = isRedeem ? 'fa-ticket-alt text-orange' : (item.type === 'bonus' ? 'fa-gift text-green' : 'fa-qrcode text-blue');
                const bgClass = isRedeem ? 'bg-orange-light' : (item.type === 'bonus' ? 'bg-green-light' : 'bg-blue-light');
                const pointsColor = isRedeem ? 'text-red' : 'text-green';
                const pointsPrefix = isRedeem ? '' : '+';
                
                fullHtml += `
                <div class="activity-item">
                    <div class="activity-icon ${bgClass}"><i class="fas ${iconClass}"></i></div>
                    <div class="activity-details">
                        <h4>${item.title}</h4>
                        <p class="timestamp">${dateStr}</p>
                    </div>
                    <div class="activity-points ${pointsColor} font-weight-bold">${pointsPrefix}${item.points} Points</div>
                </div>`;
            });
            fullHtml += `<div class="activity-item" style="text-align: center; justify-content: center; padding: 20px;"><button class="btn-text" style="font-size:1rem;">End of History</button></div>`;
            fullFeed.innerHTML = fullHtml;
        }
    }

    function checkWelcomeBonus(history) {
        const hasWelcomeBonus = history.some(h => h.type === 'bonus');
        const welcomeShown = localStorage.getItem(`ecoWelcomeShown_${username}`);
        
        if (hasWelcomeBonus && history.length === 1 && !welcomeShown) {
            showWelcomePopup();
            localStorage.setItem(`ecoWelcomeShown_${username}`, 'true');
        }
    }

    function showWelcomePopup() {
        const overlay = document.createElement('div');
        overlay.style.position = 'fixed';
        overlay.style.top = '0'; overlay.style.left = '0';
        overlay.style.width = '100vw'; overlay.style.height = '100vh';
        overlay.style.background = 'rgba(0,0,0,0.6)';
        overlay.style.zIndex = '9999';
        overlay.style.display = 'flex';
        overlay.style.alignItems = 'center';
        overlay.style.justifyContent = 'center';
        
        const popup = document.createElement('div');
        popup.className = 'glass-card text-center relative-pos fade-in';
        popup.style.padding = '40px';
        popup.style.maxWidth = '400px';
        
        popup.innerHTML = `
            <div style="font-size: 3rem; margin-bottom: 20px;"><i class="fas fa-gift text-green pulse-animation"></i></div>
            <h2 class="mb-2">Welcome Bonus!</h2>
            <p class="text-muted mb-4">You've successfully created your Prithvi account. As a reward, we've credited your account with:</p>
            <h1 class="text-gradient mb-4" style="font-size: 3rem;">100 pts</h1>
            <button class="btn-primary rounded-pill w-100" id="close-welcome-btn">Start Exploring</button>
        `;
        
        overlay.appendChild(popup);
        document.body.appendChild(overlay);
        
        document.getElementById('close-welcome-btn').addEventListener('click', () => {
            overlay.remove();
        });
    }

    loadUserData();

    // --- 2. Navigation & View Switching ---
    const navItems = document.querySelectorAll('.nav-links .nav-item');
    const viewSections = document.querySelectorAll('.view-section');
    const viewTitleEl = document.querySelector('.view-title');

    window.switchView = function(viewId, title = '') {
        // Hide all views
        viewSections.forEach(section => {
            section.style.display = 'none';
            section.classList.remove('active');
        });

        // Show target view
        const target = document.getElementById(`view-${viewId}`);
        if(target) {
            target.style.display = 'block';
            // Retrigger fade animation
            target.classList.remove('fade-in');
            void target.offsetWidth; 
            target.classList.add('fade-in');
            target.classList.add('active');
            
            // Map initializing
            if(viewId === 'smart-map' && window.L && typeof window.initMap === 'function') {
                window.initMap();
                setTimeout(() => { if(window.leafletMap) window.leafletMap.invalidateSize(); }, 100);
                setTimeout(() => { if(window.leafletMap) window.leafletMap.invalidateSize(); }, 500); // safety fallback
            }

            if (viewId === 'intelligence' && typeof window.loadUserIntelligence === 'function') {
                window.loadUserIntelligence();
            }
            if (viewId === 'marketplace' && typeof window.loadRewards === 'function') {
                window.loadRewards();
            }
            if (viewId === 'leaderboard') {
                loadLeaderboard();
            }
        }
        
        // Update Sidebar Active state
        navItems.forEach(nav => {
            if(nav.getAttribute('data-view') === viewId) {
                nav.classList.add('active');
                if(!title) title = nav.querySelector('span').innerText;
            } else {
                nav.classList.remove('active');
            }
        });

        // Update Header Title
        if(viewTitleEl && title) {
            viewTitleEl.innerText = title;
        }

        // Close sidebar on mobile
        const sidebar = document.getElementById('sidebar');
        if(sidebar && sidebar.classList.contains('open')) {
            sidebar.classList.remove('open');
        }
    }

    // Sidebar clicks
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const viewId = item.getAttribute('data-view');
            if (viewId) {
                switchView(viewId);
                if (viewId === 'profile') loadUserProfile();
                if (viewId === 'intelligence') loadUserIntelligence();
                if (viewId === 'leaderboard') loadLeaderboard();
            }
        });
    });

    // --- 3. Sidebar Toggle (Unified) ---
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    
    if(menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => {
            // Toggle the sidebar active state on mobile via the 'open' class
            if(window.innerWidth <= 768) {
                sidebar.classList.toggle('open');
                document.body.classList.toggle('mobile-menu-open');
            } else {
                // Toggle the mini-sidebar state on desktop via the body class
                document.body.classList.toggle('sidebar-minimized');
                // Re-trigger resize event to adjust Charts/Maps if present
                setTimeout(() => { window.dispatchEvent(new Event('resize')); }, 300);
            }
        });
    }

    if(overlay) {
        overlay.addEventListener('click', () => {
            if(sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
                document.body.classList.remove('mobile-menu-open');
            }
        });
    }
    
    // Auto-close on nav item click (mobile)
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            if(window.innerWidth <= 768 && sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
                document.body.classList.remove('mobile-menu-open');
            }
        });
    });

    // --- 3.5. Theme Toggle (Light / Dark) ---
    const themeToggleBtn = document.getElementById('theme-toggle');
    const toggleIcon = themeToggleBtn ? themeToggleBtn.querySelector('i') : null;
    const toggleText = themeToggleBtn ? themeToggleBtn.querySelector('.nav-text') : null;

    const applyTheme = (isDark) => {
        if(isDark) {
            document.body.classList.add('dark-mode');
            if(toggleIcon) { toggleIcon.classList.remove('fa-moon'); toggleIcon.classList.add('fa-sun'); }
            if(toggleText) toggleText.innerText = 'Light Mode';
        } else {
            document.body.classList.remove('dark-mode');
            if(toggleIcon) { toggleIcon.classList.remove('fa-sun'); toggleIcon.classList.add('fa-moon'); }
            if(toggleText) toggleText.innerText = 'Dark Mode';
        }
    };

    // Load saved theme
    const savedTheme = localStorage.getItem('ecoTheme') || 'dark'; // Default to dark now
    applyTheme(savedTheme === 'dark');

    if(themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            const isCurrentlyDark = document.body.classList.contains('dark-mode');
            const newIsDark = !isCurrentlyDark;
            applyTheme(newIsDark);
            localStorage.setItem('ecoTheme', newIsDark ? 'dark' : 'light');
        });
    }

    // --- 3.75 Typewriter Animation for Greeting ---
    const typedGreetingEl = document.getElementById('typed-greeting');
    if (typedGreetingEl) {
        // Set an immediate professional placeholder so it's never blank
        typedGreetingEl.innerText = `Welcome, ${username}!`; 
        
        // Use the dynamically loaded username variable 
        const textToType = `Welcome, ${username}! \uD83C\uDF32`;
        let i = 0;
        let currentText = '';
        
        function typeWriter() {
            if (i < textToType.length) {
                if(i === 0) typedGreetingEl.innerHTML = ''; // Clear placeholder on first real char
                currentText += textToType.charAt(i);
                typedGreetingEl.innerHTML = currentText;
                i++;
                setTimeout(typeWriter, 60 + Math.random() * 40); 
            }
        }
        
        // Start animation after a short delay
        setTimeout(typeWriter, 800);
    } else {
        console.warn("Greeting element #typed-greeting not found in the DOM.");
    }

    // --- 4. Genuine AI Scanner Logic via Teachable Machine ---
    const startScanBtn = document.getElementById('start-scan-btn');
    const scannerLaser = document.getElementById('scanner-laser');
    const pulseRing = document.getElementById('pulse-ring');
    const cameraIdle = document.getElementById('camera-idle');
    const scanStatusText = document.getElementById('scan-status-text');
    const scanResultPanel = document.getElementById('scan-result-panel');
    const scanBtnText = document.getElementById('scan-btn-text');
    
    // Result Elements
    const resMaterial = document.getElementById('res-material');
    const resConfidence = document.getElementById('res-confidence');
    const resBin = document.getElementById('res-bin');
    const resPoints = document.getElementById('res-points');

    // TM Variables
    const URL = "https://teachablemachine.withgoogle.com/models/Ocp073zqa/";
    let tmModel, webcam, labelContainer, maxPredictions;
    let isScanning = false;

    // Load the image model and setup the webcam
    async function initTM() {
        const modelURL = URL + "model.json";
        const metadataURL = URL + "metadata.json";

        try {
            scanStatusText.innerText = "Loading AI Model...";
            tmModel = await window.tmImage.load(modelURL, metadataURL);
            maxPredictions = tmModel.getTotalClasses();

            // Setup Webcam
            scanStatusText.innerText = "Requesting camera access...";
            const flip = true; 
            webcam = new window.tmImage.Webcam(400, 400, flip); 
            await webcam.setup(); // request access to the webcam
            await webcam.play();
            window.requestAnimationFrame(tmLoop);

            // Append webcam canvas to UI
            const webcamContainer = document.getElementById("webcam-container");
            webcamContainer.innerHTML = '';
            webcamContainer.appendChild(webcam.canvas);
            
            // Setup hidden label container
            labelContainer = document.getElementById("label-container");
            labelContainer.innerHTML = '';
            for (let i = 0; i < maxPredictions; i++) {
                labelContainer.appendChild(document.createElement("div"));
            }

            scanStatusText.innerText = "Scanning active... Hold item in frame.";
            
            // Map TM class outputs to UI actions (Labels must match model exactly)
            const classMapping = {
                'Dry Waste': { bin: 'Blue / Dry Waste', pts: 15 },
                'Wet Waste': { bin: 'Green / Compost', pts: 10 },
                'E-Waste': { bin: 'Red / Electronic Waste', pts: 30 }
            };

            // Refined Prediction Strategy: Keep track of all predictions above threshold
            let predictionsPool = [];
            
            const scanInterval = setInterval(async () => {
                const prediction = await tmModel.predict(webcam.canvas);
                let currentBest = { className: 'Unknown', probability: 0 };
                
                for (let i = 0; i < maxPredictions; i++) {
                    const prob = prediction[i].probability;
                    const modelLabel = prediction[i].className.trim();
                    
                    // Show live feedback in label container
                    if (labelContainer.childNodes[i]) {
                        labelContainer.childNodes[i].innerHTML = modelLabel + ": " + (prob * 100).toFixed(0) + "%";
                    }
                    
                    if (prob > currentBest.probability) {
                        currentBest = { className: modelLabel, probability: prob };
                    }
                }
                
                // If the current best is significant, add to pool
                if (currentBest.probability > 0.4) {
                    predictionsPool.push(currentBest);
                }
            }, 150);

            // Stop logic after 3 seconds: Analyze the pool for the most reliable winner
            setTimeout(() => {
                clearInterval(scanInterval);
                
                let finalPrediction = { className: 'Unknown', probability: 0 };
                if (predictionsPool.length > 0) {
                    // Strategy: Take the most frequent class among high-confidence frames, 
                    // or the one with the highest overall average probability in the last half of the scan.
                    const recentFrames = predictionsPool.slice(-10); // Look at last 1.5s approx
                    const counts = {};
                    recentFrames.forEach(p => {
                        counts[p.className] = (counts[p.className] || 0) + 1;
                    });
                    
                    let mostFrequentClass = 'Unknown';
                    let maxCount = 0;
                    for (const cls in counts) {
                        if (counts[cls] > maxCount) {
                            maxCount = counts[cls];
                            mostFrequentClass = cls;
                        }
                    }
                    
                    // Find the peak probability for that class in the recent history
                    const bestOfClass = recentFrames.find(p => p.className === mostFrequentClass) || { className: 'Unknown', probability: 0 };
                    finalPrediction = { 
                        className: mostFrequentClass, 
                        probability: recentFrames.reduce((acc, p) => p.className === mostFrequentClass ? Math.max(acc, p.probability) : acc, 0) 
                    };
                }
                
                stopTM(finalPrediction, classMapping);
            }, 3000);

        } catch (error) {
            console.error("TM Load Error", error);
            scanStatusText.innerText = "Error loading AI model from cloud.";
            startScanBtn.disabled = false;
            startScanBtn.classList.remove('active-scan');
            if(scannerLaser) scannerLaser.style.display = 'none';
            if(pulseRing) pulseRing.style.display = 'none';
            if(cameraIdle) cameraIdle.style.display = 'block';
            scanBtnText.innerText = 'Try Again';
        }
    }

    async function tmLoop() {
        if (!isScanning) return;
        webcam.update(); 
        window.requestAnimationFrame(tmLoop);
    }

    async function stopTM(bestPrediction, mapping) {
        isScanning = false;
        await webcam.stop();

        // UI State change back
        if(scannerLaser) scannerLaser.style.display = 'none';
        if(pulseRing) pulseRing.style.display = 'none';
        
        startScanBtn.classList.remove('active-scan');
        scanBtnText.innerText = 'Scan Another Item';
        scanStatusText.innerText = 'Scan Complete.';
        
        // Use best prediction or fallback if confidence is too low
        // Normalize mat for mapping (Handle case-insensitivity and extra spaces)
        let mat = (bestPrediction.className || 'Unknown').trim();
        let conf = (bestPrediction.probability * 100).toFixed(1) + '%';
        
        // Advanced mapping lookup
        const findMatch = (label) => {
            const search = label.toLowerCase();
            for (const key in mapping) {
                if (key.toLowerCase() === search) return mapping[key];
            }
            return null;
        };

        let binInfo = findMatch(mat) || { bin: 'General Waste', pts: 5 };

        if (bestPrediction.probability < 0.45 || mat === 'Unknown') {
            mat = mat === 'Unknown' ? 'Unrecognized Item' : mat;
            binInfo = { bin: 'General Waste (Verify manually)', pts: 2 };
        }
        
        // Inject results
        if(resMaterial) resMaterial.innerText = mat;
        if(resConfidence) resConfidence.innerText = conf;
        if(resBin) resBin.innerText = binInfo.bin;
        if(resPoints) resPoints.innerText = '+' + binInfo.pts + ' pts';
        
        if(scanResultPanel) scanResultPanel.style.opacity = '1';
        
        // --- 3.5 Rating Trigger ---
        setTimeout(() => { showRatingModal(mat); }, 1500);

        // API Call for Scan
        const email = localStorage.getItem('ecoEmail');
        if (email) {
            try {
                await fetch(`${window.API_BASE_URL || 'http://localhost:5000'}/api/user/scan`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: email, points: binInfo.pts, title: 'AI Scanned: ' + mat, type: 'ai-scan' })
                });
                if(window.loadUserData) window.loadUserData(); // refreshing
            } catch (error) {
                console.error("Failed to record scan", error);
            }
        }

        setTimeout(() => { startScanBtn.disabled = false; }, 500);
    }

    if(startScanBtn) {
        startScanBtn.addEventListener('click', () => {
            // Check if model code is ready
            if(!window.tmImage) {
                window.showEcoToast("AI Scanner", "Teachable Machine library not loaded yet.", "error");
                return;
            }

            // Lock button
            startScanBtn.disabled = true;
            isScanning = true;
            startScanBtn.classList.add('active-scan');
            scanBtnText.innerText = 'Initializing...';
            
            // UI State change
            if(cameraIdle) cameraIdle.style.display = 'none';
            if(scannerLaser) scannerLaser.style.display = 'block';
            if(pulseRing) pulseRing.style.display = 'flex';
            if(scanResultPanel) scanResultPanel.style.opacity = '0.2';
            
            // Clear old canvas if exists
            document.getElementById("webcam-container").innerHTML = '';

            // Start TM
            initTM();
        });
    }

    // --- 4.5 Advanced Aesthetic Mock QR Scanner Logic ---
    const startQrScanBtn = document.getElementById('start-qr-scan-btn');
    let html5QrCode = null;

    if(startQrScanBtn) {
        startQrScanBtn.addEventListener('click', async () => {
            const qrCameraIdle = document.getElementById('qr-camera-idle');
            const qrScannerLaser = document.getElementById('qr-scanner-laser');
            const qrScanResultPanel = document.getElementById('qr-scan-result-panel');
            const qrScanBtnText = document.getElementById('qr-scan-btn-text');
            const qrScanStatusText = document.getElementById('qr-scan-status-text');
            
            const qrResLocation = document.getElementById('qr-res-location');
            const qrResWaste = document.getElementById('qr-res-waste');
            const qrResPoints = document.getElementById('qr-res-points');

            // Handle Toggle Behavior
            if (html5QrCode && html5QrCode.isScanning) {
                try {
                    await html5QrCode.stop();
                    qrScanBtnText.innerText = 'Read Code';
                    qrScanStatusText.innerText = 'Scanner stopped.';
                    if(qrCameraIdle) qrCameraIdle.style.display = 'block';
                    if(qrScannerLaser) qrScannerLaser.style.display = 'none';
                    const qrReaderEl = document.getElementById("qr-reader");
                    if (qrReaderEl) qrReaderEl.style.display = 'none';
                    startQrScanBtn.classList.remove('active-scan');
                } catch (err) {
                    console.error("Failed to stop scanner", err);
                }
                return;
            }

            startQrScanBtn.classList.add('active-scan');
            startQrScanBtn.disabled = true;
            qrScanBtnText.innerText = 'Initializing...';
            qrScanStatusText.innerText = 'Requesting camera access...';
            
            if(qrCameraIdle) qrCameraIdle.style.display = 'none';
            if(qrScannerLaser) qrScannerLaser.style.display = 'block';
            if(qrScanResultPanel) qrScanResultPanel.style.opacity = '0.2';
            
            // Fix: Ensure the reader div is visible before starting
            const qrReaderEl = document.getElementById("qr-reader");
            if (qrReaderEl) qrReaderEl.style.display = 'block';
            
            if (!html5QrCode) {
                html5QrCode = new Html5Qrcode("qr-reader");
            }

            const qrCodeSuccessCallback = (decodedText, decodedResult) => {
                html5QrCode.stop().then(() => {
                    if(qrScannerLaser) qrScannerLaser.style.display = 'none';
                    if(qrCameraIdle) qrCameraIdle.style.display = 'block';
                    if (qrReaderEl) qrReaderEl.style.display = 'none';
                    
                    startQrScanBtn.classList.remove('active-scan');
                    qrScanBtnText.innerText = 'Scan Next Bin';
                    qrScanStatusText.innerText = 'Sync Complete.';
                    
                    // Parse if JSON, else mock for demo
                    let res;
                    try {
                        res = JSON.parse(decodedText);
                    } catch(e) {
                         const mockBins = [
                            { loc: 'Central Park - North', pts: 45, items: 'Mixed Plastics' },
                            { loc: 'Downtown Metro Station', pts: 20, items: 'Glass Bottle (Blue)' },
                            { loc: 'City Mall Plaza', pts: 60, items: '1 kg Cardboard' },
                            { loc: 'Eco District Square', pts: 35, items: 'Aluminum Cans' }
                        ];
                        res = mockBins[Math.floor(Math.random() * mockBins.length)];
                    }
                    
                    if(qrResLocation) qrResLocation.innerText = res.loc || res.location || 'Central Bin';
                    if(qrResWaste) qrResWaste.innerText = res.items || res.wasteType || 'Mixed Recyclables';
                    if(qrResPoints) qrResPoints.innerText = '+' + (res.pts || 25) + ' pts';
                    
                    if(qrScanResultPanel) qrScanResultPanel.style.opacity = '1';
                    window.showEcoToast("Success", "Bin deposit verified!", "success");

                    const email = localStorage.getItem('ecoEmail');
                    if (email) {
                        fetch(`${window.API_BASE_URL || 'http://localhost:5000'}/api/user/scan`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ email: email, points: res.pts || 25, title: 'Bin Deposit: ' + (res.loc || 'Smart Bin'), type: 'qr-scan' })
                        }).then(() => {
                            if(window.loadUserData) window.loadUserData();
                        }).catch(error => console.error("Failed to record QR scan", error));
                    }

                    startQrScanBtn.disabled = false;
                }).catch(err => console.error("Scanner stop error", err));
            };

            const config = { fps: 10, qrbox: { width: 250, height: 250 } };

            // Improved Start Logic with Fallback
            const startScanner = (cameraConfig) => {
                return html5QrCode.start(cameraConfig, config, qrCodeSuccessCallback);
            };

            startScanner({ facingMode: "environment" })
                .then(() => {
                    qrScanBtnText.innerText = 'Stop Scanner';
                    qrScanStatusText.innerText = 'Scanning... Align QR within frame.';
                    startQrScanBtn.disabled = false;
                })
                .catch((err) => {
                    console.warn("Environment camera failed, trying fallback...", err);
                    // Fallback to any available camera
                    startScanner({ facingMode: "user" }) // Try front camera
                        .then(() => {
                            qrScanBtnText.innerText = 'Stop Scanner';
                            qrScanStatusText.innerText = 'Using front camera. Align QR...';
                            startQrScanBtn.disabled = false;
                        })
                        .catch((fallbackErr) => {
                            console.error("All cameras failed", fallbackErr);
                            qrScanStatusText.innerText = 'Camera Error: ' + fallbackErr;
                            window.showEcoToast("Error", "Could not access any camera", "error");
                            startQrScanBtn.disabled = false;
                            startQrScanBtn.classList.remove('active-scan');
                            qrScanBtnText.innerText = 'Try Again';
                            if(qrCameraIdle) qrCameraIdle.style.display = 'block';
                            if(qrScannerLaser) qrScannerLaser.style.display = 'none';
                            if(qrReaderEl) qrReaderEl.style.display = 'none';
                        });
                });
        });
    }

    // --- 5. Custom Embedded Map ---
    window.initMap = function() {
        // No longer relying on Leaflet JS initialization
        // Google Maps iframe loads natively via HTML
    }

    // --- 5.1 Smart Bin Auto-Locator via IP & Navigation ---
    let userCoords = null;
    let targetBinCoords = null;

    window.connectToIP = async function() {
        const connectBtn = document.getElementById('connect-ip-btn');
        const mapIframe = document.getElementById('google-map-iframe');
        const navBtn = document.getElementById('nav-dir-btn');
        
        if(!connectBtn || !mapIframe) return;
        
        const originalText = connectBtn.innerHTML;
        connectBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Locating...';
        connectBtn.disabled = true;
        if(navBtn) navBtn.style.display = 'none';
        
        try {
            // 1. Fetch IP Address
            const ipRes = await fetch('https://api.ipify.org?format=json');
            const ipData = await ipRes.json();
            const ipVal = ipData.ip;

            // 2. Fetch Location based on IP
            const locRes = await fetch(`http://ip-api.com/json/${ipVal}`);
            const locData = await locRes.json();
            
            if (locData.status === 'success') {
                const lat = locData.lat;
                const lon = locData.lon;
                
                // Store User Coordinates
                userCoords = `${lat},{lon}`; // Bug fix: needed template literal but using string concat for safety below
                userCoords = lat + ',' + lon;
                
                // Generate a "Nearby Bin" roughly 1-2 km away for simulation logic
                const offsetLat = lat + (Math.random() < 0.5 ? 0.005 : -0.005);
                const offsetLon = lon + (Math.random() < 0.5 ? 0.005 : -0.005);
                targetBinCoords = offsetLat + ',' + offsetLon;
                
                connectBtn.innerHTML = '<i class="fas fa-check text-green"></i> Found Near You';
                
                // Update the Google Maps Iframe SRC to drop a pin on the BIN location
                const newSrc = `https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d10000!2d${offsetLon}!3d${offsetLat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1sen!2sus!4v1700000000001!5m2!1sen!2sus`;
                mapIframe.src = newSrc;
                
                if(navBtn) navBtn.style.display = 'inline-block';
                
                setTimeout(() => {
                    window.showEcoToast("Bin Located", `Nearest Smart Bin located 1.2km away in ${locData.city}`, "success");
                }, 500);
            } else {
                throw new Error("Location fetch failed");
            }
        } catch (error) {
            console.error(error);
            connectBtn.innerHTML = '<i class="fas fa-times text-red"></i> Failed';
                window.showEcoToast("Location Error", "Could not automatically determine your location securely.", "error");
        } finally {
            setTimeout(() => {
                connectBtn.innerHTML = originalText;
                connectBtn.disabled = false;
            }, 3000);
        }
    };

    window.getDirections = function() {
        if(!userCoords || !targetBinCoords) {
            window.showEcoToast("Request Error", "Location data missing. Please locate bin first.", "error");
            return;
        }
        const mapIframe = document.getElementById('google-map-iframe');
        // Switch to Google Maps Directions API embedded URL
        const dirSrc = `https://www.google.com/maps/embed/v1/directions?key=YOUR_API_KEY_PLACEHOLDER&origin=${userCoords}&destination=${targetBinCoords}&mode=walking`;
        
        // Since we don't have a Maps API key in standard embeds without paying, 
        // fallback to standard google maps web url opened in a new tab for true navigation, 
        // while changing iframe to a wider view of the area as a placeholder.
        const routingUrl = `https://www.google.com/maps/dir/?api=1&origin=${userCoords}&destination=${targetBinCoords}`;
        
        // Open true directions in new tab since iframe directions require a paid API key
        if(confirm("Routing requires opening Google Maps. Open directions in a new tab?")) {
            window.open(routingUrl, '_blank');
        }
    };

    // --- 5.75 Settings Panel Logic ---
    const settingsUsernameInput = document.getElementById('settings-username');
    const settingsEmailInput = document.getElementById('settings-email');
    const toggleEmail = document.getElementById('toggle-email-notif');
    const toggleLocation = document.getElementById('toggle-location-services');
    const togglePublic = document.getElementById('toggle-public-profile');
    const saveSettingsBtn = document.getElementById('save-settings-btn');
    const settingsStatusMsg = document.getElementById('settings-status-msg');

    // Populate Initial Settings state from local storage (or mock defaults)
    let userEmail = localStorage.getItem('ecoEmail') || 'test@ecopoints.com';
    let prefEmail = localStorage.getItem('ecoPrefEmail') !== 'false'; // default true
    let prefLocation = localStorage.getItem('ecoPrefLocation') !== 'false';
    let prefPublic = localStorage.getItem('ecoPrefPublic') === 'true'; // default false

    if(settingsUsernameInput) settingsUsernameInput.value = username;
    if(settingsEmailInput) settingsEmailInput.value = userEmail;

    // Helper: Update Toggle UI visually
    const updateToggleUI = (el, isActive) => {
        const knob = el.querySelector('.toggle-knob');
        if(isActive) {
            el.style.background = 'var(--primary)';
            knob.style.left = '23px';
        } else {
            el.style.background = 'var(--border-color)';
            knob.style.left = '3px';
        }
    };

    if(toggleEmail) {
        updateToggleUI(toggleEmail, prefEmail);
        toggleEmail.addEventListener('click', () => { prefEmail = !prefEmail; updateToggleUI(toggleEmail, prefEmail); });
    }
    if(toggleLocation) {
        updateToggleUI(toggleLocation, prefLocation);
        toggleLocation.addEventListener('click', () => { prefLocation = !prefLocation; updateToggleUI(toggleLocation, prefLocation); });
    }
    if(togglePublic) {
        updateToggleUI(togglePublic, prefPublic);
        togglePublic.addEventListener('click', () => { prefPublic = !prefPublic; updateToggleUI(togglePublic, prefPublic); });
    }

    // Save Settings listener
    if(saveSettingsBtn) {
        saveSettingsBtn.addEventListener('click', async () => {
            const newUsername = settingsUsernameInput.value.trim();
            const newEmailValue = settingsEmailInput.value.trim();
            
            if(!newUsername) return window.showEcoToast("Input Error", "Display name cannot be empty", "error");
            if(!newEmailValue) return window.showEcoToast("Input Error", "Email address cannot be empty", "error");

            saveSettingsBtn.disabled = true;
            saveSettingsBtn.innerText = 'Saving...';
            if(settingsStatusMsg) settingsStatusMsg.innerText = '';

            try {
                const res = await fetch(`${window.API_BASE_URL || 'http://localhost:5000'}/api/user/settings`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        currentEmail: userEmail,
                        oldUsername: username, // Fallback for finding the user
                        newEmail: newEmailValue,
                        username: newUsername,
                        emailNotifications: prefEmail,
                        locationServices: prefLocation,
                        publicProfile: prefPublic
                    })
                });

                const data = await res.json();
                
                if (res.ok) {
                    // Update Local Storage
                    localStorage.setItem('ecoUsername', newUsername);
                    localStorage.setItem('ecoEmail', newEmailValue);
                    localStorage.setItem('ecoPrefEmail', prefEmail);
                    localStorage.setItem('ecoPrefLocation', prefLocation);
                    localStorage.setItem('ecoPrefPublic', prefPublic);
                    
                    userEmail = newEmailValue; // Update local variable for future saves
                    
                    // Update UI live
                    if (lbUser) lbUser.innerText = 'You (' + newUsername + ')';
                    
                    // Update avatar image if it exists
                    const userAvatar = document.getElementById('user-avatar');
                    if (userAvatar) {
                        userAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(newUsername)}&background=4caf50&color=fff&rounded=true`;
                    }
                    
                    // Update typed greeting
                    const typedGreetingEl = document.getElementById('typed-greeting');
                    if (typedGreetingEl) {
                        typedGreetingEl.innerHTML = `Welcome, <span class="text-gradient">${newUsername}</span>! ðŸ‘‹`;
                    }
                    
                    if(settingsStatusMsg) {
                        settingsStatusMsg.innerText = 'Settings saved successfully!';
                        settingsStatusMsg.style.color = 'var(--green)';
                    }
                } else {
                    throw new Error(data.message || 'Failed to save settings');
                }
            } catch (error) {
                if(settingsStatusMsg) {
                    settingsStatusMsg.innerText = error.message;
                    settingsStatusMsg.style.color = 'var(--red)';
                }
            } finally {
                saveSettingsBtn.disabled = false;
                saveSettingsBtn.innerText = 'Save Changes';
                setTimeout(() => { if(settingsStatusMsg) settingsStatusMsg.innerText = ''; }, 3000);
            }
        });
    }

    // Change Password listener
    const changePwdBtn = document.getElementById('change-password-btn');
    const oldPwdInput = document.getElementById('settings-old-password');
    const newPwdInput = document.getElementById('settings-new-password');
    const confirmPwdInput = document.getElementById('settings-confirm-password');
    const pwdStatusMsg = document.getElementById('password-status-msg');

    if (changePwdBtn) {
        changePwdBtn.addEventListener('click', async () => {
            const oldPwd = oldPwdInput.value;
            const newPwd = newPwdInput.value;
            const confirmPwd = confirmPwdInput.value;

            if (!oldPwd || !newPwd || !confirmPwd) {
                return alert("Please fill in all password fields.");
            }
            if (newPwd !== confirmPwd) {
                return alert("New password and confirm password do not match.");
            }
            if (newPwd.length < 6) {
                return alert("New password must be at least 6 characters long.");
            }

            changePwdBtn.disabled = true;
            changePwdBtn.innerText = 'Updating...';
            if (pwdStatusMsg) pwdStatusMsg.innerText = '';

            try {
                const res = await fetch(`${window.API_BASE_URL || 'http://localhost:5000'}/api/user/change-password`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: userEmail,
                        username: username, // fallback 
                        oldPassword: oldPwd,
                        newPassword: newPwd
                    })
                });

                const data = await res.json();

                if (res.ok) {
                    oldPwdInput.value = '';
                    newPwdInput.value = '';
                    confirmPwdInput.value = '';
                    if (pwdStatusMsg) {
                        pwdStatusMsg.innerText = 'Password changed successfully!';
                        pwdStatusMsg.style.color = 'var(--green)';
                    }
                } else {
                    throw new Error(data.message || 'Failed to change password');
                }
            } catch (error) {
                if (pwdStatusMsg) {
                    pwdStatusMsg.innerText = error.message;
                    pwdStatusMsg.style.color = 'var(--red)';
                }
            } finally {
                changePwdBtn.disabled = false;
                changePwdBtn.innerText = 'Change Password';
                setTimeout(() => { if (pwdStatusMsg) pwdStatusMsg.innerText = ''; }, 4000);
            }
        });
    }

    // --- 5.9 Marketplace Redeem Actions ---
    const redeemButtons = document.querySelectorAll('#view-marketplace .coupon-box .btn-primary, #view-marketplace .product-box .btn-primary');
    redeemButtons.forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const card = e.target.closest('.glass-box');
            if(!card) return;
            const title = card.querySelector('h4').innerText;
            const ptsText = card.querySelector('.text-gradient').innerText; 
            const cost = parseInt(ptsText.replace(/,/g, '').replace(' pts', ''));
            const email = localStorage.getItem('ecoEmail');
            
            if (!email) return showEcoToast("Access Denied", "Please log in to redeem points.", "error");
            if (confirm(`Redeem ${title} for ${cost} points?`)) {
                btn.disabled = true;
                const originalText = btn.innerHTML;
                btn.innerText = 'Wait...';
                try {
                    const res = await fetch(`${window.API_BASE_URL || 'http://localhost:5000'}/api/user/redeem`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email, cost, title })
                    });
                    const data = await res.json();
                    if (res.ok) {
                        showEcoToast("Success!", `You have successfully redeemed ${title}.`);
                        if(window.loadUserData) window.loadUserData();
                    } else {
                        showEcoToast("Redemption Failed", data.message || "Could not process request.", "error");
                    }
                } catch (error) {
                    showEcoToast("Network Error", "Unable to connect to service. Check connection.", "error");
                } finally {
                    btn.disabled = false;
                    btn.innerHTML = originalText;
                }
            }
        });
    });

    // --- 6. Bin Rating System Logic (New V3.5) ---
    const ratingModal = document.getElementById('rating-modal');
    const starBtns = document.querySelectorAll('.star-btn');
    const submitRatingBtn = document.getElementById('submit-rating-btn');
    const skipRatingBtn = document.getElementById('skip-rating-btn');
    const ratingBinNameEl = document.getElementById('rating-bin-name');
    let currentRatingValue = 0;
    let currentRatingBin = '';

    window.showRatingModal = function(binName) {
        currentRatingBin = binName || 'Smart Bin';
        if(ratingBinNameEl) ratingBinNameEl.innerText = currentRatingBin;
        if(ratingModal) {
            ratingModal.style.display = 'flex';
            resetRatingUI();
        }
    };

    function resetRatingUI() {
        currentRatingValue = 0;
        starBtns.forEach(sb => {
            sb.classList.remove('fas');
            sb.classList.add('far');
            sb.style.color = 'var(--text-muted)';
        });
        if(submitRatingBtn) submitRatingBtn.disabled = true;
    }

    starBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            currentRatingValue = parseInt(btn.getAttribute('data-value'));
            updateStarsUI(currentRatingValue);
            if(submitRatingBtn) submitRatingBtn.disabled = false;
        });

        btn.addEventListener('mouseover', () => {
            const val = parseInt(btn.getAttribute('data-value'));
            updateStarsUI(val, true);
        });

        btn.addEventListener('mouseout', () => {
            updateStarsUI(currentRatingValue);
        });
    });

    function updateStarsUI(val, isHover = false) {
        starBtns.forEach(sb => {
            const sVal = parseInt(sb.getAttribute('data-value'));
            if (sVal <= val) {
                sb.classList.remove('far');
                sb.classList.add('fas');
                sb.style.color = isHover ? '#ffd700' : 'var(--accent)';
            } else {
                sb.classList.remove('fas');
                sb.classList.add('far');
                sb.style.color = 'var(--text-muted)';
            }
        });
    }

    if(submitRatingBtn) {
        submitRatingBtn.addEventListener('click', async () => {
            submitRatingBtn.disabled = true;
            submitRatingBtn.innerText = 'Submitting...';
            
            try {
                const res = await fetch(`${window.API_BASE_URL || 'http://localhost:5000'}/api/bin/rate`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        email: localStorage.getItem('ecoEmail'), 
                        binLocation: currentRatingBin, 
                        rating: currentRatingValue 
                    })
                });
                if(res.ok) {
                    window.showEcoToast("Feedback", "Thank you for your feedback!", "success");
                }
            } catch (err) {
                console.error("Rating submission failed", err);
            } finally {
                if(ratingModal) ratingModal.style.display = 'none';
                submitRatingBtn.innerText = 'Submit Rating';
            }
        });
    }

    if(skipRatingBtn) {
        skipRatingBtn.addEventListener('click', () => {
            if(ratingModal) ratingModal.style.display = 'none';
        });
    }

    // --- 6.5 Static SmartBin Reward Engine (New V3.6) ---
    const STATIC_COUPONS = [
        // Low Tier (50-200)
        { title: "â‚¹20 Amazon Voucher", points: 50, value: "â‚¹20", platform: "Amazon", description: "Flat â‚¹20 off on your next purchase.", validity: "7 Days", reason: "Quick and easy reward for your first scan!" },
        { title: "Free Cutting Chai", points: 75, value: "Free", platform: "Local", description: "Enjoy a hot tea at any partner local stall.", validity: "3 Days", reason: "Perfect refreshment after a recycling run." },
        { title: "â‚¹50 Mobile Recharge", points: 150, value: "â‚¹50", platform: "Local", description: "Top up your prepayed mobile balance.", validity: "10 Days", reason: "Utility reward for consistent recycling." },
        { title: "Umbrella Discount (10%)", points: 100, value: "10%", platform: "Local", description: "Get 10% off on umbrellas at local shops.", validity: "15 Days", reason: "Seasonal: Stay dry this monsoon season!", context: "rainy" },
        { title: "Cold Beverage Coupon", points: 100, value: "Free Drink", platform: "Local", description: "Free soft drink at any Eco-Partner stall.", validity: "5 Days", reason: "Seasonal: Cool down this summer!", context: "summer" },
        
        // Mid Tier (300-800)
        { title: "â‚¹100 Flipkart Voucher", points: 400, value: "â‚¹100", platform: "Flipkart", description: "Voucher valid on all Flipkart electronics.", validity: "30 Days", reason: "Great value for your growing Prithvi balance." },
        { title: "50% Off Zomato", points: 500, value: "50% Off", platform: "Local", description: "Flat 50% off on your next food order (up to â‚¹150).", validity: "7 Days", reason: "Treat yourself for being an active recycler!" },
        { title: "â‚¹200 Amazon Gift Card + Free Coffee", points: 800, value: "â‚¹200 + Coffee", platform: "Amazon", description: "Combo reward: Gift card and a beverage.", validity: "14 Days", reason: "Premium combo for dedicated environmentalists." },
        { title: "Movie Ticket (Buy 1 Get 1)", points: 600, value: "B1G1", platform: "Local", description: "Get a free ticket with any purchase at partner cinemas.", validity: "15 Days", reason: "Lifestyle reward for your leisure time." },
        
        // High Tier (1000-2000)
        { title: "â‚¹500 Myntra Voucher", points: 1200, value: "â‚¹500", platform: "Myntra", description: "Flat â‚¹500 off on fashion and accessories.", validity: "30 Days", reason: "High-value reward for your sustainability efforts." },
        { title: "1 Month Gym Membership", points: 1500, value: "1 Month", platform: "Local", description: "Full access to any partner community gym.", validity: "30 Days", reason: "Stay fit while keeping the planet healthy!" },
        { title: "â‚¹1000 Amazon Gift Card", points: 2000, value: "â‚¹1000", platform: "Amazon", description: "Redeemable for anything on Amazon.", validity: "90 Days", reason: "Elite reward for top-tier recycling leaders." },
        { title: "Festival Shopping Kit", points: 1200, value: "Kit", platform: "Local", description: "Traditional snacks and shopping vouchers.", validity: "30 Days", reason: "Celebrate the festival with Prithvi!", context: "festival" }
    ];

    function loadRewards() {
        const container = document.getElementById('dynamic-coupons-container');
        const statusMsg = document.getElementById('reward-engine-status');
        const userPoints = parseInt(localStorage.getItem('ecoPoints') || 0);

        if(!container) return;

        // Simulate "AI Engine" check (Static version stays fast)
        if(statusMsg) {
            statusMsg.innerHTML = `<i class="fas fa-check-circle text-green"></i> Reward Engine analyzed your profile. Best deals for your ${userPoints} points:`;
            statusMsg.style.display = 'block';
        }

        // Context check
        const now = new Date();
        const month = now.getMonth();
        const isMonsoon = [5, 6, 7, 8].includes(month);
        const isSummer = [2, 3, 4].includes(month);
        const isFestivalMonth = [9, 10].includes(month); // Oct/Nov

        // Filter and categorize
        const filtered = STATIC_COUPONS.filter(cp => {
            if (cp.context === 'rainy' && !isMonsoon) return false;
            if (cp.context === 'summer' && !isSummer) return false;
            if (cp.context === 'festival' && !isFestivalMonth) return false;
            return true;
        });

        renderRewards(filtered);
    }

    function renderRewards(coupons) {
        const container = document.getElementById('dynamic-coupons-container');
        if(!container) return;

        let html = '';
        coupons.forEach(cp => {
            const tierColor = cp.points < 300 ? 'blue' : (cp.points < 1000 ? 'orange' : 'purple');
            let icon = 'fa-ticket-alt';
            if(cp.platform === 'Amazon') icon = 'fa-amazon';
            if(cp.platform === 'Flipkart') icon = 'fa-shopping-cart';
            if(cp.platform === 'Myntra' || cp.platform === 'Ajio') icon = 'fa-tshirt';

            html += `
            <div class="glass-box coupon-box hover-lift" style="border-left: 4px dashed var(--${tierColor});">
                <div class="product-box-img bg-${tierColor}-light"><i class="fas ${icon === 'fa-amazon' ? 'fab' : 'fas'} ${icon} text-${tierColor}"></i></div>
                <div class="product-box-info">
                    <div class="d-flex justify-content-between align-items-start">
                        <h4 class="mb-1">${cp.title}</h4>
                        <span class="badge bg-${tierColor}-light text-${tierColor}" style="font-size: 0.65rem;">${cp.points < 300 ? 'LOW' : (cp.points < 1000 ? 'MID' : 'HIGH')}</span>
                    </div>
                    <p style="font-size: 0.8rem; line-height: 1.2; margin-bottom: 8px;">${cp.description}</p>
                    <div class="mb-2">
                        <small class="text-muted d-block" style="font-size: 0.7rem;">Validity: ${cp.validity}</small>
                        <small class="text-green d-block" style="font-size: 0.7rem; font-style: italic;">Value: ${cp.value} | Why: ${cp.reason}</small>
                    </div>
                    <div class="product-box-action">
                        <span class="text-gradient font-weight-bold" style="font-size: 0.9rem;">${cp.points} pts</span>
                        <button class="btn-primary btn-sm rounded-pill px-3" onclick="redeemReward('${cp.title}', ${cp.points})">Claim</button>
                    </div>
                </div>
            </div>`;
        });
        container.innerHTML = html;
    }

    // Replace previous AI logic call with static one
    const refreshRewardsBtn = document.getElementById('refresh-rewards-btn');
    if(refreshRewardsBtn) {
        refreshRewardsBtn.addEventListener('click', () => {
            refreshRewardsBtn.innerHTML = '<i class="fas fa-sync-alt fa-spin"></i> Loading...';
            setTimeout(() => {
                loadRewards();
                refreshRewardsBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh Deals';
            }, 800);
        });
    }

    function generateVoucherCode() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let code = 'BIN-';
        for (let i = 0; i < 4; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
        code += '-';
        for (let i = 0; i < 4; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
        return code;
    }

    window.redeemReward = async (title, cost) => {
        const email = localStorage.getItem('ecoEmail');
        if (!email) return showEcoToast("Access Denied", "Login required for rewards.", "error");
        
        if (confirm(`Redeem ${title} for ${cost} points?`)) {
            try {
                const res = await fetch(`${window.API_BASE_URL || 'http://localhost:5000'}/api/user/redeem`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, cost, title })
                });
                const data = await res.json();
                if (res.ok) {
                    const voucherCode = generateVoucherCode();
                    showEcoToast("Redemption Successful!", `Voucher: ${voucherCode} for ${title}.`, "success", 8000);
                    if(window.loadUserData) window.loadUserData();
                } else {
                    showEcoToast("Failed", data.message, "error");
                }
            } catch (error) {
                showEcoToast("Connection Error", "Server is currently unavailable.", "error");
            }
        }
    };

    // Call on load
    loadRewards();

    // --- 6.6 User Intelligence Engine (V5.0) ---
    async function loadUserIntelligence() {
        console.log("Loading Eco Intelligence Dash...");
        const email = localStorage.getItem('ecoEmail');
        if(!email) return;

        try {
            const response = await fetch(`${window.API_BASE_URL || 'http://localhost:5000'}/api/user/intelligence?email=${encodeURIComponent(email)}`);
            if(!response.ok) throw new Error("Intelligence API failed");
            
            const data = await response.json();
            console.log("Intelligence Data Received:", data);
            
            renderIntelligence(data);
            initIntelligenceCharts(data);
        } catch (error) {
            console.error("Intelligence load error:", error);
        }
    }

    function renderIntelligence(data) {
        // Hero Header & Sustainability Score
        const totalPtsHero = document.getElementById('intel-total-points-hero');
        const scoreDisplay = document.getElementById('intel-score-display');
        const scorePercent = document.getElementById('sustainability-percentage-v2');
        const scoreGauge = document.getElementById('intel-score-gauge-v2');
        
        const totalPoints = data.summary.total_points || 0;
        if(totalPtsHero) totalPtsHero.innerText = `${totalPoints.toLocaleString()} pts`;
        
        const finalScore = data.summary.eco_score || 0;
        if(scoreDisplay) scoreDisplay.innerText = finalScore;
        if(scorePercent) scorePercent.innerText = `${finalScore}%`;
        if(scoreGauge) {
            const rotation = (finalScore / 200); 
            scoreGauge.style.transform = `rotate(${rotation}turn)`;
        }

        // Detailed Impact (V5.5)
        const impact = data.impact || {};
        if(document.getElementById('intel-co2-val-v2')) document.getElementById('intel-co2-val-v2').innerText = `${impact.co2 || 0} kg`;
        if(document.getElementById('intel-water-val-v2')) document.getElementById('intel-water-val-v2').innerText = `${impact.water || 0} L`;
        if(document.getElementById('intel-energy-val-v2')) document.getElementById('intel-energy-val-v2').innerText = `${impact.energy || 0} kWh`;
        if(document.getElementById('intel-trees-val-v2')) document.getElementById('intel-trees-val-v2').innerText = `${impact.trees || 0}`;

        // Behavior Analysis (V5.5)
        const behavior = data.behavior_analysis || {};
        if(document.getElementById('intel-peak-hour')) document.getElementById('intel-peak-hour').innerText = behavior.peak_hour || '--:00';
        if(document.getElementById('intel-top-cat')) document.getElementById('intel-top-cat').innerText = behavior.most_recycled_category || '--';
        if(document.getElementById('intel-streak-val')) document.getElementById('intel-streak-val').innerText = `${data.streak_data ? data.streak_data.current_streak : 0} Days`;
        if(document.getElementById('intel-frequency')) document.getElementById('intel-frequency').innerText = behavior.frequency || '--';

        // Impact Rings (V5.2)
        updateImpactRing('co2-mini-progress', Math.min(100, (finalScore * 0.8) + 5));
        updateImpactRing('purity-mini-progress', Math.min(100, 85 + (Math.random() * 5)));

        // Smart Recommendations (V5.5)
        renderSmartRecommendations(data);
        
        // Milestones
        const milestone = data.milestone || {};
        if(document.getElementById('milestone-progress-1')) document.getElementById('milestone-progress-1').style.width = `${milestone.progress}%`;
    }

    function renderSmartRecommendations(data) {
        const container = document.getElementById('smart-recommendations-container');
        if(!container) return;

        const breakdown = data.recycling_statistics.waste_type_breakdown || {};
        const categories = Object.keys(breakdown);
        const lowest = categories.sort((a,b) => breakdown[a] - breakdown[b])[0];
        
        const recs = [
            {
                title: `Improve ${lowest} Recycling`,
                desc: `We noticed you haven't recycled much ${lowest.toLowerCase()} recently. Every item counts!`,
                color: 'gold'
            },
            {
                title: 'Peak Time Bonus',
                desc: `Your peak hour is ${data.behavior_analysis.peak_hour}. Try scanning then to maintain your ${data.streak_data.current_streak}-day streak!`,
                color: 'blue'
            }
        ];

        container.innerHTML = recs.map(r => `
            <div class="recommendation-item p-3 glass-box-inner rounded border-left-${r.color} mb-3">
                <h5 class="small font-weight-bold mb-1">${r.title}</h5>
                <p class="extra-small text-muted mb-0">${r.desc}</p>
            </div>
        `).join('');
    }

    function updateImpactRing(id, percent) {
        const ring = document.getElementById(id);
        const val = document.getElementById(id.replace('progress', 'val'));
        if(!ring) return;
        ring.style.background = `conic-gradient(var(--primary) ${percent}%, transparent 0%)`;
        if(val) val.innerText = `${Math.floor(percent)}%`;
    }

    // Reports & Simulation (V5.1 Expansion)
    window.generateReport = function(period) {
        const modal = document.getElementById('report-modal');
        const title = document.getElementById('report-title');
        const content = document.getElementById('report-content');
        if(!modal || !content) return;

        const date = new Date().toLocaleDateString();
        title.innerText = `${period.charAt(0).toUpperCase() + period.slice(1)} Eco Efficiency Report`;
        
        let reportHtml = `
            <div class="report-header mb-4 p-3 border rounded glass-box-inner">
                <div class="d-flex justify-content-between mb-2">
                    <span class="text-muted small">Report ID: #ER-${Math.floor(Math.random()*9000)+1000}</span>
                    <span class="text-muted small">Generated: ${date}</span>
                </div>
                <h5 class="text-white mb-0">Analysis: Full Spectrum Intelligence</h5>
            </div>
            <div class="report-body">
                <div class="report-item-v2 d-flex justify-content-between p-3 border-bottom">
                    <span class="text-muted">Waste Segregation Accuracy</span>
                    <strong class="text-green">96.4%</strong>
                </div>
                <div class="report-item-v2 d-flex justify-content-between p-3 border-bottom">
                    <span class="text-muted">Collection Efficiency</span>
                    <strong class="text-blue">Grade A+</strong>
                </div>
                <div class="report-item-v2 d-flex justify-content-between p-3 border-bottom">
                    <span class="text-muted">Smart Bin Utilization</span>
                    <strong class="text-purple">High Activity</strong>
                </div>
                <div class="report-item-v2 d-flex justify-content-between p-3 border-bottom">
                    <span class="text-muted">CO2 Impact Factor</span>
                    <strong class="text-gold">Excellent</strong>
                </div>
                <div class="mt-4 p-4 rounded-lg bg-green-light-transparent border-green">
                    <p class="small mb-2 text-white"><strong><i class="fas fa-robot mr-2"></i> AI Analyst Intelligence:</strong></p>
                    <p class="extra-small text-muted mb-0">Your performance during this ${period} cycle has surpassed 92% of users in Bangalore. We've detected high levels of paper-to-cardboard efficiency which saved approximately 2.4 trees this month. Keep it up!</p>
                </div>
            </div>
        `;
        
        content.innerHTML = reportHtml;
        modal.style.display = 'flex';
    }

    window.closeReport = function() {
        const modal = document.getElementById('report-modal');
        if(modal) modal.style.display = 'none';
    }

    window.runAISimulation = function() {
        showEcoToast('IoT Syncing...', 'Fetching real-time sensor data from local Smart Bins.', 'info');
        setTimeout(() => {
            loadUserIntelligence();
            updateCommunityHubData();
            showEcoToast('Sync Complete', 'Dashboard & Community Hub updated with latest IoT insights.', 'success');
        }, 1500);
    }

    // Community Hub Logic (V5.1)
    function updateCommunityHubData() {
        // Mocking dynamic updates for the barometer and purity scores
        const barometerFill = document.getElementById('shared-barometer-fill');
        if(barometerFill) {
            const currentLevel = 62 + (Math.random() * 5);
            barometerFill.style.width = `${currentLevel}%`;
        }

        const purityVal = document.getElementById('purity-score-val');
        if(purityVal) {
            const score = (88 + (Math.random() * 2)).toFixed(1);
            purityVal.innerText = `${score}%`;
        }
    }

    window.showLiveCommunityMap = function() {
        const modal = document.getElementById('purity-map-modal');
        if(modal) modal.style.display = 'flex';
        showEcoToast('Map Activated', 'Live Purity Data fetching from neighborhood sensors.', 'success');
    }

    window.showWasteHacks = function() {
        const modal = document.getElementById('waste-hacks-modal');
        if(modal) modal.style.display = 'flex';
    }

    window.showCrushGuide = function() {
        const modal = document.getElementById('crush-guide-modal');
        if(modal) modal.style.display = 'flex';
        showEcoToast('Crush-it Guide', 'Opening detailed compaction tutorial...', 'info');
    }

    window.closeCommModal = function(id) {
        const modal = document.getElementById(id);
        if(modal) modal.style.display = 'none';
    }

    window.showBadgeDetail = function(type) {
        const modal = document.getElementById('badge-detail-modal');
        const img = document.getElementById('modal-badge-img');
        const name = document.getElementById('modal-badge-name');
        const desc = document.getElementById('modal-badge-desc');
        const rarity = document.getElementById('modal-badge-rarity');

        const badgeMap = {
            'Starter': { name: 'First Scan', desc: 'The journey of a thousand bins begins with one scan!', rarity: 'Common', img: 'https://cdn-icons-png.flaticon.com/512/10044/10044893.png' },
            'Carbon': { name: 'CO2 Hero', desc: 'Saved over 50kg of CO2 through diligent recycling.', rarity: 'Rare', img: 'https://cdn-icons-png.flaticon.com/512/4133/4133599.png' },
            'Master': { name: 'Bin Master', desc: 'Complete 100 scans with 95%+ purity score.', rarity: 'Legendary', img: 'https://cdn-icons-png.flaticon.com/512/8146/8146740.png' }
        };

        const badge = badgeMap[type] || badgeMap['Starter'];
        if(img) img.src = badge.img;
        if(name) name.innerText = badge.name;
        if(desc) desc.innerText = badge.desc;
        if(rarity) rarity.innerText = badge.rarity;

        if(modal) modal.style.display = 'flex';
    }

    let intelCharts = { breakdown: null, trends: null };

    function initIntelligenceCharts(data) {
        // 1. Recycling Breakdown Chart (Pie) V2
        const ctx1 = document.getElementById('recyclingBreakdownChartV2');
        if (ctx1) {
            if(intelCharts.breakdown) intelCharts.breakdown.destroy();
            const stats = data.recycling_statistics.waste_type_breakdown || {};
            intelCharts.breakdown = new Chart(ctx1, {
                type: 'pie',
                data: {
                    labels: Object.keys(stats),
                    datasets: [{
                        data: Object.values(stats),
                        backgroundColor: ['#4caf50', '#2196f3', '#ff9800', '#9c27b0', '#607d8b'],
                        borderWidth: 0,
                        hoverOffset: 15
                    }]
                },
                options: {
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, color: '#aaa', padding: 20 } } }
                }
            });
        }

        // 2. Weekly Trends Chart (Line) V2
        const ctx2 = document.getElementById('weeklyTrendsChartV2');
        if (ctx2) {
            if(intelCharts.trends) intelCharts.trends.destroy();
            const trends = data.recycling_statistics.weekly_trends || {};
            intelCharts.trends = new Chart(ctx2, {
                type: 'line',
                data: {
                    labels: Object.keys(trends),
                    datasets: [{
                        label: 'Prithvi Earned',
                        data: Object.values(trends),
                        borderColor: '#9c27b0',
                        backgroundColor: 'rgba(156, 39, 176, 0.1)',
                        borderWidth: 3,
                        tension: 0.4,
                        fill: true,
                        pointBackgroundColor: '#fff',
                        pointBorderColor: '#9c27b0',
                        pointRadius: 4
                    }]
                },
                options: {
                    maintainAspectRatio: false,
                    scales: {
                        y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#666' } },
                        x: { grid: { display: false }, ticks: { color: '#666' } }
                    },
                    plugins: { legend: { display: false } }
                }
            });
        }
    }

    // Export to window
    window.loadUserIntelligence = loadUserIntelligence;

    // Refresh Btn
    const refreshIntelBtn = document.getElementById('refresh-intel-btn');
    if(refreshIntelBtn) {
        refreshIntelBtn.addEventListener('click', () => {
            refreshIntelBtn.innerHTML = '<i class="fas fa-sync-alt fa-spin mr-1"></i> Refreshing...';
            loadUserIntelligence().finally(() => {
                setTimeout(() => {
                    refreshIntelBtn.innerHTML = '<i class="fas fa-sync-alt mr-1"></i> Refresh Insights';
                }, 1000);
            });
        });
    }

    // --- 6.7 Pictorial Profile Dashboard (New V4.1) ---
    async function loadUserProfile() {
        console.log("Loading Pictorial Profile...");
        
        // Refresh local variables from storage to ensure we have the latest
        const currentEmail = localStorage.getItem('ecoEmail') || '';
        const currentUsername = localStorage.getItem('ecoUsername') || 'Prithvi Warrior';
        
        // Populate identity immediately even if fetch is slow
        const nameEl = document.getElementById('profile-display-name');
        if(nameEl) nameEl.innerText = currentUsername;

        if(!currentEmail) {
            console.warn("No ecoEmail found in storage. Staying with placeholders.");
            return;
        }

        try {
            // Fetch both standard data and intelligence data for synthesis
            const apiUrl = window.API_BASE_URL || 'http://localhost:5000';
            const [dataRes, intelRes] = await Promise.all([
                fetch(`${apiUrl}/api/user/data?email=${encodeURIComponent(currentEmail)}`),
                fetch(`${apiUrl}/api/user/intelligence?email=${encodeURIComponent(currentEmail)}`)
            ]);

            if (!dataRes.ok || !intelRes.ok) {
                throw new Error("One or more APIs failed to respond correctly.");
            }

            const userData = await dataRes.json();
            const intelData = await intelRes.json();
            
            // Use server-provided username if available as final fallback
            const finalUsername = userData.username || currentUsername;
            
            console.log("Profile Data Synchronized:", { userData, intelData });
            renderPictorialProfile(userData, intelData, finalUsername);
        } catch (error) {
            console.error("Profile load sync error:", error);
            // Fallback to what we have in UI if possible
        }
    }

    function renderPictorialProfile(userData, intelData, name) {
        // Identity & Header
        const nameEl = document.getElementById('profile-display-name');
        const ptsEl = document.getElementById('profile-points');
        const streakEl = document.getElementById('profile-streak-val');
        const streakMsgEl = document.getElementById('profile-streak-msg');
        const impactSummaryEl = document.getElementById('profile-impact-summary');
        const rankEl = document.getElementById('profile-user-rank');
        const lastActivityEl = document.getElementById('profile-last-activity');
        
        const history = userData.history || [];
        const currentStreak = intelData.streak_data ? intelData.streak_data.current_streak : 0;
        
        if(nameEl) nameEl.innerText = name;
        if(ptsEl) ptsEl.innerText = `${userData.ecoPoints || 0} pts`;
        if(streakEl) streakEl.innerText = currentStreak;

        // Requirement 1 & 5: Streak & Rank Enhancements
        if(streakMsgEl) {
            if(currentStreak > 0) {
                streakMsgEl.innerHTML = `ðŸ”¥ Keep going! ${currentStreak + 2} days to beat your best`;
            } else {
                streakMsgEl.innerHTML = `âš ï¸ Don't lose your streak! Recycle today.`;
            }
        }

        if(rankEl) {
            const rankPercentile = Math.max(1, 100 - Math.floor((userData.ecoPoints / 100)));
            rankEl.innerText = `Top ${rankPercentile}% locally`;
        }

        // Requirement 1 & 9: Eco Impact Summary & Microcopy
        if(impactSummaryEl) {
            const water = (intelData.impact ? intelData.impact.water : 0);
            const energy = (intelData.impact ? intelData.impact.energy : 0);
            impactSummaryEl.innerHTML = `You've saved ${water}L water and ${energy} kWh energy ðŸŒ`;
        }

        // Requirement 8: Activity Status
        if(lastActivityEl && history.length > 0) {
            const lastDate = new Date(history[0].date);
            const diffDays = Math.floor((new Date() - lastDate) / (1000 * 60 * 60 * 24));
            lastActivityEl.innerHTML = `<i class="fas fa-history mr-2"></i> Last recycled: ${diffDays === 0 ? 'Today' : diffDays + ' days ago'}`;
        }

        // Requirement 3: Real-world equivalents (CO2, Water, Energy, Trees)
        const carbonVal = document.getElementById('profile-carbon-total');
        const waterVal = document.getElementById('profile-water-total');
        const energyVal = document.getElementById('profile-energy-total');
        const treesVal = document.getElementById('profile-trees-total');
        
        const carbonEquiv = document.getElementById('profile-carbon-equiv');
        const waterEquiv = document.getElementById('profile-water-equiv');
        const energyEquiv = document.getElementById('profile-energy-equiv');
        const treesEquiv = document.getElementById('profile-trees-equiv');

        if(intelData.impact) {
            const co2 = parseFloat(intelData.impact.co2 || 0);
            const water = parseFloat(intelData.impact.water || 0);
            const energy = parseFloat(intelData.impact.energy || 0);
            const trees = parseFloat(intelData.impact.trees || 0);

            if(carbonVal) carbonVal.innerText = co2.toFixed(1) + " kg";
            if(carbonEquiv) carbonEquiv.innerText = `â‰ˆ ${(co2 * 4).toFixed(1)} km driving`;

            if(waterVal) waterVal.innerText = water + " L";
            if(waterEquiv) waterEquiv.innerText = `â‰ˆ ${Math.floor(water * 2)} bottles saved`;

            if(energyVal) energyVal.innerText = energy.toFixed(1) + " kWh";
            if(energyEquiv) energyEquiv.innerText = `â‰ˆ ${Math.floor(energy * 100)} phone charges`;

            if(treesVal) treesVal.innerText = trees.toFixed(3);
            if(treesEquiv) treesEquiv.innerText = `â‰ˆ ${Math.max(1, Math.ceil(trees * 10))} saplings planted`;
        }

        // Requirement 6: Smart Behavior Insights
        const insight1 = document.getElementById('profile-insight-1');
        const insight2 = document.getElementById('profile-insight-2');
        if(intelData.behavior_analysis) {
            if(insight1) insight1.innerHTML = `<i class="fas fa-clock mr-2"></i> Peak activity: ${intelData.behavior_analysis.peak_hour || 'Analyzing...'}`;
            if(insight2) insight2.innerHTML = `<i class="fas fa-tags mr-2"></i> Most recycled: ${intelData.behavior_analysis.most_recycled_category || 'Plastic'}`;
        }

        // Requirement 7: Achievements & Milestones
        const milestoneHint = document.getElementById('profile-achievement-milestones');
        if(milestoneHint) {
            const achieved = intelData.badges ? intelData.badges.filter(b => b.earned).length : 0;
            milestoneHint.innerHTML = `ðŸ† ${achieved} Achievements Unlocked â€¢ ðŸŽ‰ Next Milestone: ${intelData.milestone ? intelData.milestone.next : 500} pts`;
        }

        // Milestone & Progress (V5.2)
        const levelNameEl = document.getElementById('profile-level-name');
        const nextMilestoneEl = document.getElementById('profile-next-level-points');
        const progressFillEl = document.getElementById('profile-level-progress-fill');
        const tierBadgeEl = document.getElementById('profile-tier-badge');
        
        const leagueBadgeEl = document.getElementById('profile-league-badge');
        const userLeague = userData.league || 'Bronze';
        if(leagueBadgeEl) {
            leagueBadgeEl.innerText = userLeague;
            // Apply league specific styling
            leagueBadgeEl.className = 'tier-indicator-pill ' + userLeague.toLowerCase().replace(' ', '-');
        }

        if (intelData.summary) {
            if(levelNameEl) levelNameEl.innerText = intelData.summary.user_level || "Prithvi Starter";
        }
        if (intelData.milestone) {
            if(nextMilestoneEl) nextMilestoneEl.innerText = `${intelData.milestone.next - userData.ecoPoints} pts to next level`;
            if(progressFillEl) progressFillEl.style.width = `${intelData.milestone.progress}%`;
        }

        // Render Badges
        renderProfileBadges(intelData.badges || []);

        // Requirement 4: Activity Section Improvement (Labels: Recycle, Redeem, Bonus)
        const timeline = document.getElementById('profile-pictorial-timeline');
        if(timeline) {
            let html = '';
            if(history.length === 0) {
                html = '<div class="empty-state p-4 text-center"><i class="fas fa-seedling fa-2x text-green-light mb-2"></i><p class="small text-muted">No activities recorded yet.</p></div>';
            } else {
                history.slice(0, 6).forEach(item => {
                    const isRedeem = item.type === 'redeem';
                    const isBonus = (item.points > 20 && !isRedeem) || item.title.toLowerCase().includes('bonus');
                    
                    let actionLabel = 'Recycle';
                    let iconClass = 'fa-recycle text-green';
                    let colorClass = 'text-green';
                    
                    if(isRedeem) {
                        actionLabel = 'Redeem';
                        iconClass = 'fa-shopping-cart text-orange';
                        colorClass = 'text-red';
                    } else if(isBonus) {
                        actionLabel = 'Bonus';
                        iconClass = 'fa-star text-gold';
                        colorClass = 'text-gold';
                    }
                    
                    html += `
                    <div class="entry-v2 ${item.type} fade-in mb-3">
                        <i class="fas ${iconClass} mr-3" style="font-size: 1.1rem;"></i>
                        <div style="flex:1;">
                            <div class="d-flex align-items-center mb-1">
                                <span class="badge ${isRedeem ? 'bg-orange-light text-orange' : (isBonus ? 'bg-gold-light text-gold' : 'bg-green-light text-green')} extra-small mr-2" style="font-size: 0.6rem; padding: 2px 6px;">${actionLabel}</span>
                                <h6 class="mb-0 text-white" style="font-size:0.85rem;">${item.title}</h6>
                            </div>
                            <small class="text-muted extra-small">${new Date(item.date).toLocaleDateString()} â€¢ Keep going, Prithvi Hero!</small>
                        </div>
                        <div class="stat-value ${colorClass} font-weight-bold" style="font-size: 0.9rem;">
                            ${isRedeem ? '-' : '+'}${item.points}
                        </div>
                    </div>`;
                });
            }
            timeline.innerHTML = html;
        }
    }

    function getWasteIcon(type) {
        if(!type) return 'fa-recycle text-blue';
        const t = String(type).toLowerCase();
        if(t.includes('plastic')) return 'fa-bottle-water text-blue';
        if(t.includes('paper')) return 'fa-file-lines text-green';
        if(t.includes('metal')) return 'fa-can-food text-orange';
        if(t.includes('organic')) return 'fa-leaf text-purple';
        return 'fa-recycle text-blue';
    }

    function getWasteBg(type) {
        if(!type) return 'bg-blue-light';
        const t = String(type).toLowerCase();
        if(t.includes('plastic')) return 'bg-blue-light';
        if(t.includes('paper')) return 'bg-green-light';
        if(t.includes('metal')) return 'bg-orange-light';
        if(t.includes('organic')) return 'bg-purple-light';
        return 'bg-blue-light';
    }

    // Header Avatar Click
    const headerAvatar = document.getElementById('user-avatar');
    if(headerAvatar) {
        headerAvatar.style.cursor = 'pointer';
        headerAvatar.addEventListener('click', () => {
            console.log("Avatar Clicked. Switching to Profile.");
            switchView('profile', 'My Profile');
            loadUserProfile();
        });
    }

    // Add to window for global access
    window.loadUserProfile = loadUserProfile;

    // --- 6.8 Smart Bin Map Data & Directory (New V4.2) ---
    const STATIC_BINS = [
        { id: 1, name: "VIT Vellore Smart Bin", lat: 12.9692, lng: 79.1559, level: 25, address: "VIT University Campus, Vellore", status: "Available", weight: 14.5, solarBattery: 85, odorLevel: 10 }
    ];

    window.leafletMap = null;
    window.mapMarkers = [];

    window.initMap = function() {
        if(window.leafletMap) return; // Already initialized

        console.log("Initializing Smart Map...");
        const mapContainer = document.getElementById('map');
        if(!mapContainer) return;

        // Initialize Map
        window.leafletMap = L.map('map').setView([12.9692, 79.1559], 15);

        // Add Dark Mode/Light Mode tiles based on body class
        const isDark = document.body.classList.contains('dark-mode');
        const tileUrl = isDark 
            ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
            : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

        L.tileLayer(tileUrl, {
            attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
        }).addTo(window.leafletMap);

        renderNearbyBins();
    }

    function renderNearbyBins() {
        const binList = document.getElementById('bin-list');
        const countLabel = document.getElementById('bin-count-label');
        if(!binList) return;

        let html = '';
        window.mapMarkers.forEach(m => window.leafletMap.removeLayer(m));
        window.mapMarkers = [];

        STATIC_BINS.forEach(bin => {
            // Determine colors based on level
            const levelColor = bin.level > 80 ? '#f44336' : (bin.level > 50 ? '#ff9800' : '#4caf50');
            const statusClass = bin.level > 80 ? 'bg-red-light text-red' : (bin.level > 50 ? 'bg-orange-light text-orange' : 'bg-green-light text-green');

            // Add Marker to Map
            const marker = L.circleMarker([bin.lat, bin.lng], {
                radius: 8,
                fillColor: levelColor,
                color: "#fff",
                weight: 1,
                opacity: 1,
                fillOpacity: 0.8
            }).addTo(window.leafletMap);

            marker.bindPopup(`
                <div style="min-width: 160px; font-family: 'Outfit', sans-serif;">
                    <strong class="text-green" style="font-size:1.1rem">${bin.name}</strong><br>
                    <small class="text-muted" style="display:block; margin-bottom: 8px;"><i class="fas fa-map-marker-alt"></i> ${bin.address}</small>
                    <div style="display:flex; justify-content:space-between; margin-bottom: 4px; font-size: 0.9rem;"><span><i class="fas fa-sun text-yellow"></i> Solar:</span> <strong>${Math.round(bin.solarBattery)}%</strong></div>
                    <div style="display:flex; justify-content:space-between; margin-bottom: 4px; font-size: 0.9rem;"><span><i class="fas fa-weight-hanging text-blue"></i> Weight:</span> <strong>${bin.weight.toFixed(1)} kg</strong></div>
                    <div style="display:flex; justify-content:space-between; margin-bottom: 4px; font-size: 0.9rem;"><span><i class="fas fa-wind text-purple"></i> Odor:</span> <strong>${Math.round(bin.odorLevel)}%</strong></div>
                    <div style="display:flex; justify-content:space-between; margin-bottom: 12px; font-size: 0.9rem;"><span><i class="fas fa-trash text-orange"></i> Fullness:</span> <strong style="color:${levelColor}">${Math.round(bin.level)}%</strong></div>
                    <button class="btn-primary-premium btn-sm w-100" style="padding: 5px; border-radius: 6px; border: none; background: #4caf50; color: white; cursor: pointer;" onclick="document.getElementById('bin-camera-modal').style.display='flex'"><i class="fas fa-camera"></i> Live Cam</button>
                    <p class="text-center mb-0 mt-2" style="font-size:0.75rem;"><em><i class="fas fa-wifi text-green"></i> IoT Mesh Connected</em></p>
                </div>
            `);
            window.mapMarkers.push(marker);

            // Add to Sidebar HTML
            html += `
                <div class="bin-card glass-box-inner p-3 mb-2" onclick="focusBin(${bin.lat}, ${bin.lng}, ${bin.id})">
                    <div class="bin-card-header">
                        <h5>${bin.name}</h5>
                        <span class="bin-status-badge ${statusClass}">${bin.status}</span>
                    </div>
                    <small class="text-muted d-block mb-2"><i class="fas fa-map-marker-alt mr-1"></i> ${bin.address}</small>
                    <div class="d-flex justify-content-between text-muted small mb-2 font-weight-bold">
                        <span><i class="fas fa-sun text-yellow"></i> ${Math.round(bin.solarBattery)}%</span>
                        <span><i class="fas fa-weight-hanging text-blue"></i> ${bin.weight.toFixed(1)}kg</span>
                        <span><i class="fas fa-wind text-purple"></i> ${Math.round(bin.odorLevel)}%</span>
                    </div>
                    <div class="bin-level-wrapper">
                        <div class="bin-level-label">
                            <span>Fill Level</span>
                            <span style="color: ${levelColor}">${bin.level}%</span>
                        </div>
                        <div class="bin-level-bar">
                            <div class="bin-level-fill" style="width: ${bin.level}%; background: ${levelColor}"></div>
                        </div>
                    </div>
                </div>
            `;
        });

        binList.innerHTML = html;
        if(countLabel) countLabel.innerText = `${STATIC_BINS.length} smart bins nearby`;
    }

    window.focusBin = function(lat, lng, id) {
        if(!window.leafletMap) return;
        window.leafletMap.flyTo([lat, lng], 15, { duration: 1.5 });
        
        // Find marker and open popup
        window.mapMarkers.forEach((m, idx) => {
            if(STATIC_BINS[idx].id === id) m.openPopup();
        });
    }

    window.loadNearbyBins = function() {
        console.log("Refreshing bin states via Simulated IoT...");
        // Simulate real-time fullness changes
        STATIC_BINS.forEach(bin => {
            // Randomly fluctuate level by +/- 5%
            bin.level = Math.min(100, Math.max(0, bin.level + (Math.random() * 10 - 5)));
            bin.level = Math.round(bin.level); // Keep it clean
            
            // Randomly fluctuate other IoT variables
            if (bin.weight !== undefined) bin.weight = Math.max(0, bin.weight + (Math.random() * 2 - 1));
            if (bin.solarBattery !== undefined) bin.solarBattery = Math.min(100, Math.max(0, bin.solarBattery + (Math.random() * 2 - 1)));
            if (bin.odorLevel !== undefined) bin.odorLevel = Math.min(100, Math.max(0, bin.odorLevel + (Math.random() * 5 - 2)));
            
            // Update status text dynamically based on level
            bin.status = bin.level > 80 ? "Nearly Full" : (bin.level > 50 ? "Moderate" : "Available");
        });
        renderNearbyBins();
    }

    // IoT Auto-Refresh every 30 seconds
    setInterval(window.loadNearbyBins, 30000);

    // Export to window for access
    window.initMap = initMap;

    // --- 8. Global Leaderboard Logic ---
    async function loadLeaderboard() {
        const tableBody = document.querySelector('.leaderboard-table tbody');
        if (!tableBody) return;

        // Show loading state
        tableBody.innerHTML = `
            <tr>
                <td colspan="3" style="text-align: center; padding: 40px; color: var(--text-muted);">
                    <i class="fas fa-spinner fa-spin fa-2x mb-3"></i>
                    <p>Fetching top eco-warriors...</p>
                </td>
            </tr>`;

        try {
            const res = await fetch(`${window.API_BASE_URL || 'http://localhost:5000'}/api/leaderboard`);
            if (res.ok) {
                const users = await res.json();
                renderRealLeaderboard(users);
            } else {
                tableBody.innerHTML = '<tr><td colspan="3" style="text-align:center; padding:20px;">Failed to load leaderboard.</td></tr>';
            }
        } catch (error) {
            console.error("Leaderboard fetch failed:", error);
            tableBody.innerHTML = '<tr><td colspan="3" style="text-align:center; padding:20px;">Server connection error.</td></tr>';
        }
    }

    // --- 9. Interactive Profile Helpers ---
    window.openEditProfileModal = function() {
        const modal = document.getElementById('edit-profile-modal');
        const nameInput = document.getElementById('edit-username');
        if(modal) modal.style.display = 'flex';
        if(nameInput) nameInput.value = localStorage.getItem('ecoUsername') || '';
    }

    window.closeEditProfileModal = function() {
        const modal = document.getElementById('edit-profile-modal');
        if(modal) modal.style.display = 'none';
        const msg = document.getElementById('edit-profile-msg');
        if(msg) msg.innerText = '';
    }

    const saveBtn = document.getElementById('save-profile-btn');
    if(saveBtn) {
        saveBtn.addEventListener('click', async () => {
            const newUsername = document.getElementById('edit-username').value;
            const email = localStorage.getItem('ecoEmail');
            const msg = document.getElementById('edit-profile-msg');

            if(!newUsername) return;
            
            saveBtn.innerText = 'Saving...';
            saveBtn.disabled = true;

            try {
                const res = await fetch(`${window.API_BASE_URL || 'http://localhost:5000'}/api/user/profile-update`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, username: newUsername })
                });
                const data = await res.json();
                
                if(res.ok) {
                    localStorage.setItem('ecoUsername', newUsername);
                    if(msg) { msg.innerText = 'Profile updated!'; msg.style.color = 'var(--primary)'; }
                    // Update UI elements immediately
                    const welcomeUser = document.getElementById('welcome-username');
                    if(welcomeUser) welcomeUser.innerText = newUsername;
                    const profileName = document.getElementById('profile-display-name');
                    if(profileName) profileName.innerText = newUsername;
                    
                    setTimeout(() => {
                        closeEditProfileModal();
                    }, 1500);
                } else {
                    if(msg) { msg.innerText = data.message; msg.style.color = 'red'; }
                }
            } catch (err) {
                if(msg) { msg.innerText = 'Server error.'; msg.style.color = 'red'; }
            } finally {
                saveBtn.innerText = 'Save Changes';
                saveBtn.disabled = false;
            }
        });
    }

    function renderProfileBadges(badges) {
        const grid = document.getElementById('profile-badges-grid');
        if(!grid) return;
        
        const badgeCountEl = document.getElementById('badge-count-display');
        const unlockedCount = badges.filter(b => b.earned).length;
        if(badgeCountEl) badgeCountEl.innerText = `${unlockedCount} / ${badges.length} Unlocked`;

        const badgeImages = {
            "First Scan": "https://cdn-icons-png.flaticon.com/512/10044/10044893.png",
            "Recycle Pro": "https://cdn-icons-png.flaticon.com/512/8146/8146740.png",
            "Points Collector": "https://cdn-icons-png.flaticon.com/512/4133/4133599.png",
            "Zero Waste Hero": "https://cdn-icons-png.flaticon.com/512/10433/10433048.png",
            "Prithvi Warrior": "https://cdn-icons-png.flaticon.com/512/10433/10433059.png",
            "Redemption Master": "https://cdn-icons-png.flaticon.com/512/10433/10433080.png"
        };

        grid.innerHTML = badges.map(badge => {
            const type = badge.title === 'First Scan' ? 'Starter' : (badge.title === 'Points Collector' ? 'Carbon' : 'Master');
            return `
            <div class="badge-item-premium hover-scale ${badge.earned ? '' : 'locked'}" onclick="showBadgeDetail('${type}')">
                ${!badge.earned ? '<div class="lock-overlay"><i class="fas fa-lock text-muted"></i></div>' : ''}
                <img src="${badgeImages[badge.title] || 'https://cdn-icons-png.flaticon.com/512/8146/8146740.png'}" class="badge-img ${badge.earned ? '' : 'grayscale'}">
                <span class="badge-name d-block small font-weight-bold">${badge.title}</span>
            </div>
            `;
        }).join('');
    }

    // --- 10. Real-time WebSocket Logic (Socket.io) ---
    window.renderRealLeaderboard = function(users) {
        const tableBody = document.querySelector('.leaderboard-table tbody');
        if (!tableBody) return;
        
        let html = '';
        if (!users || users.length === 0) {
            html = '<tr><td colspan="3" style="text-align:center; padding:20px;">No eco-warriors found yet.</td></tr>';
        } else {
            users.forEach((user, index) => {
                let badge = '';
                if (index === 0) badge = '<i class="fas fa-medal text-gold mr-2" style="font-size: 1.2rem;"></i>';
                else if (index === 1) badge = '<i class="fas fa-medal text-muted mr-2" style="font-size: 1.1rem; color: #b0bec5 !important;"></i>';
                else if (index === 2) badge = '<i class="fas fa-medal text-orange mr-2" style="font-size: 1rem; color: #cd7f32 !important;"></i>';
                else badge = `<span class="mr-2" style="display:inline-block; width:16px; text-align:center; color: #888;">${index + 1}</span>`;
                
                html += `
                <tr class="hover-bg-light" style="border-bottom: 1px solid rgba(255,255,255,0.05); transition: background 0.2s;">
                    <td style="padding: 15px;">${badge}</td>
                    <td style="padding: 15px;">
                        <div style="display: flex; align-items: center;">
                            <div style="width: 35px; height: 35px; border-radius: 50%; background: linear-gradient(135deg, #4caf50, #2e7d32); color: white; display: flex; align-items: center; justify-content: center; font-weight: bold; margin-right: 12px;">
                                ${user.username ? user.username.charAt(0).toUpperCase() : '?'}
                            </div>
                            <div>
                                <h6 class="mb-0 text-white" style="margin: 0; font-size: 0.95rem;">${user.username}</h6>
                                <small class="text-muted" style="font-size: 0.75rem;">${user.scans} scans</small>
                            </div>
                        </div>
                    </td>
                    <td style="padding: 15px; text-align: right;">
                        <span class="text-green font-weight-bold" style="color: #4caf50;">${user.ecoPoints} pts</span>
                    </td>
                </tr>`;
            });
        }
        tableBody.innerHTML = html;
    };

    if (typeof io !== 'undefined') {
        const socket = io(window.API_BASE_URL || 'http://localhost:5000');
        
        socket.on('connectionsUpdate', (count) => {
            const countEl = document.getElementById('connections-count');
            if (countEl) countEl.innerText = count;
        });

        socket.on('leaderboardUpdate', (users) => {
            const tableBody = document.querySelector('.leaderboard-table tbody');
            if (tableBody) {
                window.renderRealLeaderboard(users);
            }
        });

        socket.on('communityUpdate', (data) => {
            const container = document.getElementById('toast-container');
            if(!container) return;
            
            const toast = document.createElement('div');
            toast.className = 'eco-toast';
            
            const isPos = data.points && String(data.points).includes('+');
            const icon = isPos ? '<i class="fas fa-leaf" style="color:#4caf50; font-size:1.5rem;"></i>' : '<i class="fas fa-gift" style="color:#ff9800; font-size:1.5rem;"></i>';
            const color = isPos ? '#4caf50' : '#ff9800';
            
            toast.innerHTML = `
                ${icon}
                <div style="flex: 1;">
                    <div style="font-weight: bold; margin-bottom: 2px;">${data.username}</div>
                    <div style="color: #bbb; font-size: 0.8rem;">${data.text}</div>
                </div>
                <div style="font-weight: bold; color: ${color}; font-size: 1.1rem;">${data.points}</div>
            `;
            container.appendChild(toast);
            
            setTimeout(() => {
                toast.classList.add('hiding');
                setTimeout(() => toast.remove(), 500);
            }, 5000);
        });
    }

    // B. Gamification (Confetti & Chime on Points)
    let gamificationPreviousPoints = parseInt(localStorage.getItem('ecoPoints')) || 0;
    setInterval(() => {
        const currentPts = parseInt(localStorage.getItem('ecoPoints')) || 0;
        if (currentPts > gamificationPreviousPoints) {
            gamificationPreviousPoints = currentPts;
            if (typeof confetti === 'function') {
                confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 }, colors: ['#4caf50', '#81c784', '#ffd700', '#2196f3'] });
            }
            try {
                const ctx = new (window.AudioContext || window.webkitAudioContext)();
                if (ctx.state === 'suspended') ctx.resume();
                const osc = ctx.createOscillator();
                const gn = ctx.createGain();
                osc.connect(gn);
                gn.connect(ctx.destination);
                osc.type = 'sine';
                osc.frequency.setValueAtTime(880, ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.1);
                gn.gain.setValueAtTime(0.5, ctx.currentTime);
                gn.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.5);
            } catch(e) {}
        } else if (currentPts !== gamificationPreviousPoints) {
            gamificationPreviousPoints = currentPts;
        }
    }, 1500);

    // C. Eco Assistant Chat
    const chatFab = document.getElementById('eco-chat-fab');
    const chatWidget = document.getElementById('eco-chat-widget');
    const chatClose = document.getElementById('eco-chat-close');
    const chatInput = document.getElementById('eco-chat-input');
    const chatSend = document.getElementById('eco-chat-send');
    const chatBody = document.getElementById('eco-chat-body');

    const chatbotTranslations = {
        en: {
            greeting: "Hi! 🌱 I'm your Prithvi AI Assistant. How can I help you recycle better today?",
            placeholder: "Ask about recycling...",
            thinking: "Thinking...",
            roadmapLoading: "Architecting Roadmap...",
            errorBusy: "Sorry! Servers are busy. 🌍",
            errorConn: "Connection error! 📶"
        },
        hi: {
            greeting: "नमस्ते! 🌱 मैं आपका पृथ्वी एआई असिस्टेंट हूँ। आज मैं कचरा प्रबंधन में आपकी कैसे मदद कर सकता हूँ?",
            placeholder: "रीसाइक्लिंग के बारे में पूछें...",
            thinking: "सोच रहा हूँ...",
            roadmapLoading: "रोडमैप तैयार किया जा रहा है...",
            errorBusy: "क्षमा करें! सर्वर व्यस्त हैं। 🌍",
            errorConn: "कनेक्शन त्रुटि! 📶"
        },
        te: {
            greeting: "నమస్కారం! 🌱 నేను మీ పృథ్వీ AI అసిస్టెంట్. ఈరోజు నేను మీకు ఎలా సహాయపడగలను?",
            placeholder: "రీసైక్లింగ్ గురించి అడగండి...",
            thinking: "ఆలోచిస్తున్నాను...",
            roadmapLoading: "రోడ్‌మ్యాప్ సిద్ధం చేయబడుతోంది...",
            errorBusy: "క్షమించండి! సర్వర్లు బిజీగా ఉన్నాయి. 🌍",
            errorConn: "కనెక్షన్ లోపం! 📶"
        },
        ta: {
            greeting: "வணக்கம்! 🌱 நான் உங்கள் பிரித்வி AI உதவியாளர். கழிவு மேலாண்மை குறித்து இன்று நான் உங்களுக்கு எப்படி உதவ முடியும்?",
            placeholder: "மறுசுழற்சி பற்றி கேளுங்கள்...",
            thinking: "சிந்திக்கிறேன்...",
            roadmapLoading: "திட்டம் உருவாக்கப்படுகிறது...",
            errorBusy: "மன்னிக்கவும்! சேவையகங்கள் பிஸியாக உள்ளன. 🌍",
            errorConn: "இணைப்பு பிழை! 📶"
        }
    };

    const updateChatPlaceholder = () => {
        if (chatInput) {
            const lang = window.currentLang || 'en';
            chatInput.placeholder = chatbotTranslations[lang]?.placeholder || chatbotTranslations.en.placeholder;
        }
    };

    if (chatFab && chatWidget) {
        const addChatMsg = (text, sender) => {
            const msg = document.createElement('div');
            msg.className = 'chat-msg chat-' + sender;
            msg.innerHTML = text; 
            chatBody.appendChild(msg);
            chatBody.scrollTop = chatBody.scrollHeight;
        };

        chatFab.addEventListener('click', () => {
            chatWidget.style.display = chatWidget.style.display === 'flex' ? 'none' : 'flex';
            if(chatWidget.style.display === 'flex') {
                chatInput.focus();
                updateChatPlaceholder();
                if(chatBody.children.length === 0) {
                    const lang = window.currentLang || 'en';
                    const greeting = chatbotTranslations[lang]?.greeting || chatbotTranslations.en.greeting;
                    addChatMsg(greeting, 'robot');
                }
            }
        });

        chatClose.addEventListener('click', () => chatWidget.style.display = 'none');

        const handleChatSend = async () => {
            const text = chatInput.value.trim();
            if(!text) return;
            chatInput.value = '';
            addChatMsg(text, 'user');
            
            const typingId = 'typing-' + Date.now();
            const typingMsg = document.createElement('div');
            typingMsg.className = 'chat-msg chat-robot text-muted';
            typingMsg.id = typingId;
            const lang = window.currentLang || 'en';
            const thinkingText = chatbotTranslations[lang]?.thinking || chatbotTranslations.en.thinking;
            typingMsg.innerHTML = `<i class="fas fa-circle-notch fa-spin mr-1"></i> ${thinkingText}`;
            chatBody.appendChild(typingMsg);
            chatBody.scrollTop = chatBody.scrollHeight;

            try {
                const res = await fetch((window.API_BASE_URL || 'http://localhost:5000') + '/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ message: text })
                });
                const data = await res.json();
                document.getElementById(typingId)?.remove();
                if(res.ok && data.reply) {
                    const formatted = data.reply.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                    addChatMsg(formatted, 'robot');
                } else {
                    const lang = window.currentLang || 'en'; addChatMsg(chatbotTranslations[lang]?.errorBusy || chatbotTranslations.en.errorBusy, 'robot');
                }
            } catch(e) {
                document.getElementById(typingId)?.remove();
                const lang = window.currentLang || 'en'; addChatMsg(chatbotTranslations[lang]?.errorConn || chatbotTranslations.en.errorConn, 'robot');
            }
        };

        chatSend.addEventListener('click', handleChatSend);
        chatInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') handleChatSend(); });
    }

    // --- 10. Accessibility & Multilingual System (Global Translation) ---
    const langSelector = document.getElementById('lang-selector');
    if (langSelector) {
        langSelector.addEventListener('change', (e) => {
            const lang = e.target.value;
            window.currentLang = lang;
            
            // Trigger hidden Google Translate Widget
            const googleSelect = document.querySelector(".goog-te-combo");
            if (googleSelect) {
                googleSelect.value = lang;
                googleSelect.dispatchEvent(new Event("change"));
            }
            updateChatPlaceholder();
            if(window.showEcoToast) window.showEcoToast('Language', 'Global translation applied.', 'success');
        });
    }

    const ttsToggle = document.getElementById('tts-toggle');
    window.currentLang = 'en';
    window.speakText = function(e) {
        if('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            let textToSpeak = e.target.innerText;
            let msg = new SpeechSynthesisUtterance(textToSpeak);
            msg.lang = window.currentLang === 'hi' ? 'hi-IN' : (window.currentLang === 'te' ? 'te-IN' : (window.currentLang === 'ta' ? 'ta-IN' : 'en-US'));
            window.speechSynthesis.speak(msg);
        }
    };

    if (ttsToggle) {
        const hoverTags = 'h1, h2, h3, h4, .nav-text, p';
        ttsToggle.addEventListener('change', (e) => {
            if (e.target.checked) {
                document.querySelectorAll(hoverTags).forEach(el => {
                    el.addEventListener('mouseenter', window.speakText);
                });
                if(window.showEcoToast) window.showEcoToast('Accessibility', 'Text-to-Speech Enabled. Hover over text to hear it read out loud.', 'success');
            } else {
                document.querySelectorAll(hoverTags).forEach(el => {
                    el.removeEventListener('mouseenter', window.speakText);
                });
                if('speechSynthesis' in window) window.speechSynthesis.cancel();
                if(window.showEcoToast) window.showEcoToast('Accessibility', 'Text-to-Speech Disabled.', 'success');
            }
        });
    }

    // --- 9. AI Eco-Consultant: Personalized Roadmap (V6.0) ---
    window.getPersonalizedRoadmap = async function() {
        const chatBody = document.getElementById('eco-chat-body');
        const roadmapBtn = document.getElementById('get-roadmap-btn');
        const email = localStorage.getItem('ecoEmail');
        if (!chatBody || !email) return;

        // Visual feedback
        const originalBtnHtml = roadmapBtn.innerHTML;
        const lang = window.currentLang || 'en';
        const loadingText = chatbotTranslations[lang]?.roadmapLoading || chatbotTranslations.en.roadmapLoading;
        roadmapBtn.innerHTML = `<i class="fas fa-circle-notch fa-spin mr-1"></i> ${loadingText}`;
        roadmapBtn.disabled = true;
        roadmapBtn.classList.add('loading');

        // Add user-like message to chat
        const userMsg = document.createElement('div');
        userMsg.className = 'chat-msg chat-user';
        userMsg.innerHTML = '<i class="fas fa-map-signs mr-2"></i> Generate my Sustainability Roadmap';
        chatBody.appendChild(userMsg);
        chatBody.scrollTop = chatBody.scrollHeight;

        try {
            const res = await fetch(`${window.API_BASE_URL || 'http://localhost:5000'}/api/consultant/roadmap`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });

            if (res.ok) {
                const data = await res.json();
                
                // Add consultant response
                const robotMsg = document.createElement('div');
                robotMsg.className = 'chat-msg chat-robot';
                robotMsg.innerHTML = `<strong><i class="fas fa-magic mr-1"></i> Your Personalized Roadmap:</strong><br><div class="mt-2 small" style="line-height: 1.6;">${data.roadmap.replace(/\n/g, '<br>')}</div>`;
                chatBody.appendChild(robotMsg);
                
                // Trigger toast
                if(window.showEcoToast) window.showEcoToast("Roadmap Ready!", "Your AI sustainability plan has been generated.", "success");
            } else {
                throw new Error("Failed to fetch roadmap");
            }
        } catch (error) {
            console.error("Roadmap Error:", error);
            const errorMsg = document.createElement('div');
            errorMsg.className = 'chat-msg chat-robot error';
            errorMsg.innerHTML = `<i class="fas fa-exclamation-triangle mr-1"></i> <strong>System Notice:</strong> I encountered a technical hiccup while building your plan. Please check your connection or try again in a moment. 🌱`;
            chatBody.appendChild(errorMsg);
        } finally {
            roadmapBtn.innerHTML = originalBtnHtml;
            roadmapBtn.disabled = false;
            roadmapBtn.classList.remove('loading');
            chatBody.scrollTop = chatBody.scrollHeight;
        }
    };

    // --- 10. Referral & Social Sharing (V6.0) ---
    window.copyReferralCode = function() {
        const code = document.getElementById('dashboard-referral-code-display')?.innerText;
        if (code && code !== '------') {
            navigator.clipboard.writeText(code);
            if(window.showEcoToast) window.showEcoToast("Copied!", "Referral code copied to clipboard.", "success");
        }
    };

    window.shareEcoAchievement = function() {
        const points = document.getElementById('header-points')?.innerText || '0';
        const league = document.getElementById('profile-league-badge')?.innerText || 'Bronze';
        const text = `I'm a ${league} in the Prithvi Smart Bin System with ${points} Eco-Points! Join me in making the world greener. ðŸŒ ðŸŒ± #PrithviEco #Sustainability`;
        const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
    };

});

