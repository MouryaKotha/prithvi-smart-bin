require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcrypt');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { GoogleGenerativeAI } = require("@google/generative-ai");

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const intentsData = require('./eco_intents.json');

// Helper to read/write impact data
const DATA_FILE = path.join(__dirname, 'data.json');
const readData = () => {
    if (!fs.existsSync(DATA_FILE)) {
        const initialData = {
            today: { water: 0, trees: 0, carbon: 0, count: 0, plastic: 0, paper: 0, metal: 0, organic: 0 },
            total: { water: 0, trees: 0, carbon: 0, count: 0, plastic: 0, paper: 0, metal: 0, organic: 0 },
            history: []
        };
        fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
        return initialData;
    }
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
};
const writeData = (data) => {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

const IMPACT = {
    plastic: { water: 3, carbon: 0.15, trees: 0 },
    paper: { water: 10, carbon: 0.08, trees: 0.01 },
    metal: { water: 15, carbon: 0.25, trees: 0 },
    organic: { water: 1, carbon: 0.05, trees: 0 }
};

const User = require('./models/User');
const OTP = require('./models/OTP');
const Rating = require('./models/Rating');

const app = express();
const http = require('http');
const { Server } = require("socket.io");
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

const PORT = process.env.PORT || 5000;

// Helper Function: Calculate League based on points
const getLeague = (points) => {
    if (points >= 10000) return 'Prithvi Hero';
    if (points >= 5000) return 'Platinum';
    if (points >= 2500) return 'Gold';
    if (points >= 1000) return 'Silver';
    return 'Bronze';
};

// Helper Function: Generate 6-character referral code
const generateReferralCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
};

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname)); // Serve static files from root

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 30000,
    socketTimeoutMS: 45000,
})
    .then(() => console.log('MongoDB Connected to Prithvi Cluster'))
    .catch(err => {
        console.error('\x1b[31m%s\x1b[0m', 'MONGODB ATLAS CONNECTION ERROR:');
        console.error('The server will continue to run without a lifestyle database connection.');
        console.error('Error Details:', err.message);
    });

// Socket.io connection and leaderboard broadcast
io.on('connection', async (socket) => {
    try {
        const topUsers = await User.find({ isVerified: true }).select('username ecoPoints scans').sort({ ecoPoints: -1 }).limit(10);
        socket.emit('leaderboardUpdate', topUsers);
        io.emit('connectionsUpdate', io.engine.clientsCount);
    } catch (err) { }

    socket.on('disconnect', () => {
        io.emit('connectionsUpdate', io.engine.clientsCount);
    });
});

const broadcastLeaderboard = async () => {
    try {
        const topUsers = await User.find({ isVerified: true }).select('username ecoPoints scans').sort({ ecoPoints: -1 }).limit(10);
        io.emit('leaderboardUpdate', topUsers);
    } catch (err) { }
};

const broadcastCommunityUpdate = (username, text, points) => {
    try {
        io.emit('communityUpdate', { username, text, points });
    } catch (err) { }
};

// =======================
// ANALYTICS & LEADERBOARD
// =======================

app.get('/api/leaderboard', async (req, res) => {
    try {
        const topUsers = await User.find({ isVerified: true })
            .select('username ecoPoints scans')
            .sort({ ecoPoints: -1 })
            .limit(10);
        res.status(200).json(topUsers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// --- Admin Dashboard Aggregations ---

// 1. League Distribution Stats
app.get('/api/admin/stats/leagues', async (req, res) => {
    try {
        const stats = await User.aggregate([
            { $group: { _id: "$league", count: { $sum: 1 } } }
        ]);
        const distribution = {
            bronze: 0, silver: 0, gold: 0, platinum: 0, "prithvi-hero": 0
        };
        stats.forEach(s => {
            if (s._id) distribution[s._id] = s.count;
        });
        res.json(distribution);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch league stats' });
    }
});

// 2. Referral Leaderboard
app.get('/api/admin/stats/referrals', async (req, res) => {
    try {
        // Find users who have referred others (referredBy logic)
        // Note: referredBy stores the code of the referrer. 
        // We need users who have been used as referrers.
        const referralCounts = await User.aggregate([
            { $match: { referredBy: { $exists: true, $ne: null } } },
            { $group: { _id: "$referredBy", referrals: { $sum: 1 } } },
            { $sort: { referrals: -1 } },
            { $limit: 10 }
        ]);
        
        // Populate names for these referral codes
        const leaderboard = await Promise.all(referralCounts.map(async (rc) => {
            const referrer = await User.findOne({ referralCode: rc._id });
            return {
                name: referrer ? referrer.username : 'Unknown User', // Changed from referrer.name to referrer.username
                code: rc._id,
                count: rc.referrals
            };
        }));
        
        const totalReferrals = await User.countDocuments({ referredBy: { $exists: true, $ne: null } });
        
        res.json({ leaderboard, totalReferrals });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch referral stats' });
    }
});

// 3. AI Roadmap Tracking (Basic count for now)
let globalRoadmapGenerations = 142; // Fallback demo data
app.get('/api/admin/stats/ai', async (req, res) => {
    res.json({ generations: globalRoadmapGenerations });
});

server.listen(PORT, () => {
    console.log(`Prithvi Core Engine running on port ${PORT}`);
});

// Nodemailer Transporter Setup
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Helper Function: Generate 6-digit OTP
const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// Helper Function: Send OTP Email
const sendOTPEmail = async (email, otp, type) => {
    const subject = type === 'register' ? 'Verify your Prithvi Registration' :
        type === 'login' ? 'Secure Login for Prithvi' :
            'Reset your Prithvi Password';

    let actionText = '';
    if (type === 'register') actionText = 'completing your registration';
    else if (type === 'login') actionText = 'logging into your account';
    else if (type === 'forgot') actionText = 'resetting your password';

    const html = `
        <div style="font-family: Arial, sans-serif; text-align: center; color: #333;">
            <h2 style="color: #2e7d32;">Prithvi Smart Bin System</h2>
            <p>Your One-Time Password (OTP) for ${actionText} is:</p>
            <h1 style="background: #e8f5e9; padding: 10px; display: inline-block; letter-spacing: 5px; color: #4caf50;">${otp}</h1>
            <p style="font-size: 12px; color: #666;">This OTP will expire in 5 minutes. Do not share it with anyone.</p>
        </div>
    `;

    try {
        await transporter.sendMail({
            from: `"Prithvi Admin" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: subject,
            html: html
        });
        console.log(`OTP sent to ${email}`);
    } catch (error) {
        console.error('NON-CRITICAL EMAIL ERROR:', error.message);
    }
};

// =======================
// AUTHENTICATION APIs
// =======================

app.post('/api/auth/register', async (req, res) => {
    const { username, email, password, referralCode } = req.body;
    try {
        let userExists = await User.findOne({ email });
        if (userExists && userExists.isVerified) return res.status(400).json({ message: 'User already exists.' });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const newReferralCode = generateReferralCode();

        let user = userExists || new User({ 
            email, 
            username, 
            password: hashedPassword, 
            referralCode: newReferralCode, 
            ecoPoints: 100, 
            scans: 0, 
            isVerified: false,
            referredBy: referralCode || null
        });
        if(userExists) { 
            user.username = username; 
            user.password = hashedPassword; 
            user.referredBy = referralCode || null;
        }
        
        await user.save();
        const otpCode = generateOTP();
        await OTP.deleteMany({ email });
        await new OTP({ email, otp: otpCode }).save();
        await sendOTPEmail(email, otpCode, 'register');
        res.status(200).json({ message: 'OTP sent to email.' });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.post('/api/auth/verify-registration', async (req, res) => {
    const { email, otp } = req.body;
    try {
        const otpRecord = await OTP.findOne({ email, otp });
        if (!otpRecord) return res.status(400).json({ message: 'Invalid OTP.' });
        const user = await User.findOne({ email });
        user.isVerified = true;

        // Referral Bonus Logic
        if (user.referredBy) {
            const referrer = await User.findOne({ referralCode: user.referredBy });
            if (referrer) {
                referrer.ecoPoints += 200; // Bonus for referrer
                referrer.history.unshift({ type: 'bonus', title: 'Referral Bonus', points: 200, date: new Date() });
                referrer.league = getLeague(referrer.ecoPoints);
                await referrer.save();

                user.ecoPoints += 100; // Extra bonus for referring
                user.history.unshift({ type: 'bonus', title: 'Welcome Referral Bonus', points: 100, date: new Date() });
            }
        }

        user.league = getLeague(user.ecoPoints);
        await user.save();
        await OTP.deleteMany({ email });
        res.status(200).json({ message: 'Verified!' });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await User.findOne({ 
            $or: [{ username: username }, { email: username }] 
        });
        if (!user || !user.isVerified) return res.status(401).json({ message: 'Invalid credentials or unverified.' });
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials.' });

        const otpCode = generateOTP();
        await OTP.deleteMany({ email: user.email });
        await new OTP({ email: user.email, otp: otpCode }).save();
        await sendOTPEmail(user.email, otpCode, 'login');
        res.status(200).json({ message: 'OTP sent.', email: user.email });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.post('/api/auth/verify-login', async (req, res) => {
    const { email, otp } = req.body;
    try {
        const otpRecord = await OTP.findOne({ email, otp });
        if (!otpRecord) return res.status(400).json({ message: 'Invalid OTP.' });
        const user = await User.findOne({ email });
        await OTP.deleteMany({ email });
        res.status(200).json({ 
            message: 'Logged in!', 
            user: { 
                username: user.username, 
                ecoPoints: user.ecoPoints, 
                email: user.email, 
                referralCode: user.referralCode, 
                emailNotifications: user.emailNotifications, 
                locationServices: user.locationServices, 
                publicProfile: user.publicProfile,
                league: getLeague(user.ecoPoints)
            } 
        });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.post('/api/auth/forgot-password', async (req, res) => {
    const { email } = req.body;
    try {
        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ message: 'User not found.' });

        const otpCode = generateOTP();
        await OTP.deleteMany({ email });
        await new OTP({ email, otp: otpCode }).save();
        await sendOTPEmail(email, otpCode, 'forgot');
        res.status(200).json({ message: 'OTP sent to email.' });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.post('/api/auth/reset-password', async (req, res) => {
    const { email, otp, newPassword } = req.body;
    try {
        const otpRecord = await OTP.findOne({ email, otp });
        if (!otpRecord) return res.status(400).json({ message: 'Invalid OTP.' });

        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ message: 'User not found.' });

        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        await user.save();
        await OTP.deleteMany({ email });
        res.status(200).json({ message: 'Password reset successfully!' });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.post('/api/auth/admin-login', async (req, res) => {
    const { email, password } = req.body;
    try {
        if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASS) {
            res.status(200).json({ message: 'Admin login successful!' });
        } else {
            res.status(401).json({ message: 'Invalid admin credentials.' });
        }
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.put('/api/user/settings', async (req, res) => {
    const { currentEmail, username, emailNotifications, locationServices, publicProfile } = req.body;
    try {
        const user = await User.findOne({ email: currentEmail });
        if (!user) return res.status(404).json({ message: 'User not found.' });
        if (username) user.username = username;
        if (emailNotifications !== undefined) user.emailNotifications = emailNotifications;
        if (locationServices !== undefined) user.locationServices = locationServices;
        if (publicProfile !== undefined) user.publicProfile = publicProfile;
        await user.save();
        res.status(200).json({ message: 'Success', user });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.get('/api/user/data', async (req, res) => {
    const email = req.query.email;
    if (!email) return res.status(400).json({ message: 'Email required' });
    try {
        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.status(200).json({ 
            ecoPoints: user.ecoPoints, 
            scans: user.scans, 
            history: user.history,
            league: getLeague(user.ecoPoints)
        });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.post('/api/user/scan', async (req, res) => {
    try {
        const { email, points, title, type } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ message: 'User not found' });
        const safePoints = Math.min(Math.max(0, points), 500); 
        user.ecoPoints += safePoints;
        user.scans += 1;
        user.history.unshift({ type: type || 'scan', title: title || 'QR scan', points: safePoints, date: new Date() });
        user.league = getLeague(user.ecoPoints);
        await user.save();
        broadcastLeaderboard();
        if (safePoints > 0) broadcastCommunityUpdate(user.username, `completed a ${title || 'QR scan'}`, `+${safePoints} pts`);
        res.status(200).json({ message: 'Success', ecoPoints: user.ecoPoints, scans: user.scans });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.post('/api/user/redeem', async (req, res) => {
    try {
        const user = await User.findOne({ email: req.body.email });
        if (!user || user.ecoPoints < req.body.cost) return res.status(400).json({ message: 'Invalid or insufficient points' });
        user.ecoPoints -= req.body.cost;
        user.history.unshift({ type: 'redeem', title: req.body.title || 'Redeem', points: -req.body.cost, date: new Date() });
        user.league = getLeague(user.ecoPoints);
        await user.save();
        broadcastLeaderboard();
        broadcastCommunityUpdate(user.username, `redeemed ${req.body.title || 'a reward'}`, `-${req.body.cost} pts`);
        res.status(200).json({ message: 'Success', ecoPoints: user.ecoPoints });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

// =======================
// AI ECO-CONSULTANT
// =======================

// Personalized Rule-based Roadmap Fallback
const generateFallbackRoadmap = (user) => {
    const history = user.history || [];
    const counts = { plastic: 0, paper: 0, metal: 0, organic: 0 };
    history.forEach(h => {
        const type = h.type?.toLowerCase();
        if (counts.hasOwnProperty(type)) counts[type]++;
    });

    const maxType = Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
    const league = user.league || 'Seedling';
    
    let introduction = `Great job on your progress so far! As a **${league}**, you're making a real difference. Based on your activity, here is your personalized roadmap:`;
    
    let steps = [];
    if (counts[maxType] > 0) {
        if (maxType === 'plastic') {
            steps = [
                "**Plastic-Free Alternatives**: Transition from single-use plastic bottles to a reusable stainless steel flask.",
                "**Bulk Purchasing**: Buy groceries in bulk to reduce secondary plastic packaging waste.",
                "**Specialized Recycling**: Locate a dedicated plastic upcycling center nearby for non-standard plastics."
            ];
        } else if (maxType === 'organic') {
            steps = [
                "**Home Composting**: Start a small vermicompost bin for your organic kitchen scraps.",
                "**Meal Planning**: Audit your weekly food usage to reduce organic waste at the source.",
                "**Community Garden**: Donate excess compost to a local community garden or park."
            ];
        } else if (maxType === 'paper') {
            steps = [
                "**Go Digital**: Switch all your utility bills and bank statements to digital-only formats.",
                "**Bulk Paper Nodes**: Consolidate your paper waste and drop off at high-volume recycling nodes for better efficiency.",
                "**Upcycled Stationery**: Try making handmade paper from your existing scraps for creative projects."
            ];
        } else {
            steps = [
                "**Metal Reuse**: Clean and reuse metal tins for storage before sending them to recycling.",
                "**Identify Scrap Dealers**: Connect with local scrap metal dealers for efficient industrial-grade recycling.",
                "**Magnet Test**: Learn to distinguish between aluminum and steel to improve your sorting accuracy."
            ];
        }
    } else {
        steps = [
          "**The 3 Rs**: Focus on Reducing consumption, Reusing items, and then Recycling as a last resort.",
          "**Active Tracking**: Use the Prithvi AI Scanner for every disposal to build your data-driven profile.",
          "**Reach the Next League**: Earn 100 more points this week to level up your environmental status!"
        ];
    }

    return `${introduction}\n\n* ${steps[0]}\n* ${steps[1]}\n* ${steps[2]}\n\nKeep growing, Earth Guardian! 🌍`;
};

app.post('/api/consultant/roadmap', async (req, res) => {
    const { email } = req.body;
    try {
        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ message: 'User not found' });

        let roadmap = "";
        
        // Try Gemini first if key exists
        if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "YOUR_GEMINI_KEY_HERE") {
            try {
                const historySummary = user.history.slice(0, 10).map(h => `${h.type}: ${h.title} (${h.points} pts)`).join(', ');
                const prompt = `As a Prithvi Eco-Consultant, provide a personalized 3-step sustainability roadmap for a user who has this recent recycling history: ${historySummary}. 
                The user has ${user.ecoPoints} total points and is in the ${user.league || 'Seedling'} league.
                Keep the tone professional, encouraging, and the steps actionable. Format as a 3-point markdown list. 
                Start with a short encouraging sentence. Use bullet points.`;

                const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
                const result = await model.generateContent(prompt);
                roadmap = result.response.text();
            } catch (aiError) {
                console.error("Gemini Roadmap Error, falling back:", aiError);
                roadmap = generateFallbackRoadmap(user);
            }
        } else {
            // No API key, use rule-based fallback directly
            roadmap = generateFallbackRoadmap(user);
        }

        res.status(200).json({ roadmap });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

app.post('/api/chat', async (req, res) => {
    const userMsg = (req.body.message || '').trim();
    if (!userMsg) return res.json({ reply: "Please say something! 🌱" });

    // 1. Language Detection (EN, HI, TE, TA)
    let lang = 'en';
    if (/[\u0900-\u097F]/.test(userMsg)) lang = 'hi';
    else if (/[\u0C00-\u0C7F]/.test(userMsg)) lang = 'te';
    else if (/[\u0B80-\u0BFF]/.test(userMsg)) lang = 'ta';

    // 2. Semantic Matching Logic
    let bestMatch = null;
    let highestScore = 0;
    const tokens = userMsg.toLowerCase().split(/\s+/).filter(t => t.length >= 2); // Include 2-character words like "QR", "Hi"

    intentsData.intents.forEach(intent => {
        // Check patterns for detected language OR English patterns as fallback
        const patterns = intent.patterns[lang] || intent.patterns['en'] || [];
        patterns.forEach(pattern => {
            const patternTokens = pattern.toLowerCase().split(/\s+/);
            let matchCount = 0;
            tokens.forEach(t => {
                if (patternTokens.includes(t)) matchCount++;
            });
            const score = tokens.length > 0 ? matchCount / tokens.length : 0;
            if (score > highestScore) {
                highestScore = score;
                bestMatch = intent;
            }
        });
    });

    // 3. Strict Threshold & Response Selection
    const threshold = 0.2; // Slightly tolerant for better matching
    if (bestMatch && highestScore >= threshold) {
        const reply = bestMatch.response[lang] || bestMatch.response['en'];
        return res.json({ reply });
    }

    // 4. Default Fallback (Strictly predefined)
    const fallback = intentsData.fallback[lang] || intentsData.fallback['en'];
    res.json({ reply: fallback });
});

app.post('/api/detect', async (req, res) => {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const result = await model.generateContent(["Identify waste: plastic, paper, metal, organic.", { inlineData: { data: req.body.image.split(',')[1], mimeType: "image/jpeg" } }]);
        const type = result.response.text().toLowerCase().trim();
        res.json({ type: ['plastic', 'paper', 'metal', 'organic'].includes(type) ? type : 'unknown' });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

app.get('/api/user/intelligence', async (req, res) => {
    try {
        const user = await User.findOne({ email: req.query.email });
        if (!user) return res.status(404).json({ message: 'User not found' });
        const history = user.history || [];
        const impact = { co2: (history.length * 0.1).toFixed(2), water: (history.length * 2), trees: (history.length * 0.005).toFixed(3), energy: (history.length * 0.25).toFixed(1) };
        const wasteBreakdown = { Plastic: 0, Paper: 0, Metal: 0, Glass: 0, Generic: 0 };
        history.forEach(item => {
            if (item.type && item.type.includes('scan')) {
                const title = (item.title || '').toLowerCase();
                if (title.includes('plastic')) wasteBreakdown.Plastic++;
                else if (title.includes('paper')) wasteBreakdown.Paper++;
                else if (title.includes('metal')) wasteBreakdown.Metal++;
                else wasteBreakdown.Generic++;
            }
        });
        res.status(200).json({ summary: { user_level: user.ecoPoints > 2000 ? "Warrior" : "Starter", total_points: user.ecoPoints, eco_score: 85 }, impact, recycling_statistics: { waste_type_breakdown: wasteBreakdown } });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.get('/api/impact', (req, res) => res.json(readData()));
app.post('/api/recycle', (req, res) => {
    const { type } = req.body;
    if (!IMPACT[type]) return res.status(400).json({ error: 'Invalid' });
    const data = readData();
    ['today', 'total'].forEach(p => {
        data[p].water += IMPACT[type].water; data[p].carbon += IMPACT[type].carbon; data[p].trees += IMPACT[type].trees; data[p].count += 1; data[p][type] = (data[p][type] || 0) + 1;
    });
    writeData(data); res.json({ success: true, current: data });
});
