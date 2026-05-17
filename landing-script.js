// Navbar Scroll Effect
const navbar = document.getElementById('navbar');

window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});

// Scroll Reveal Animations using Intersection Observer
const revealElements = document.querySelectorAll('.reveal');

const revealOptions = {
    threshold: 0.15,
    rootMargin: "0px 0px -50px 0px"
};

const revealOnScroll = new IntersectionObserver(function(entries, observer) {
    entries.forEach(entry => {
        if (!entry.isIntersecting) {
            return;
        } else {
            entry.target.classList.add('active');
            observer.unobserve(entry.target);
        }
    });
}, revealOptions);

revealElements.forEach(el => {
    revealOnScroll.observe(el);
});

// Smooth Scrolling for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            window.scrollTo({
                top: target.offsetTop - 80, // Offset for fixed navbar
                behavior: 'smooth'
            });
        }
    });
});

// Typewriter Effect for Hero Headline
const heroHeadline = document.getElementById('hero-headline');

function typeWriterWithHTML(element, speed = 100) {
    if (!element) return;
    
    // Store original HTML and clear element
    const originalHTML = element.innerHTML;
    element.innerHTML = '';
    
    // Create elements
    const textSpan = document.createElement('span');
    element.appendChild(textSpan);
    
    const cursor = document.createElement('span');
    cursor.innerHTML = '|';
    cursor.style.color = 'var(--accent)';
    cursor.style.fontWeight = '300';
    cursor.style.animation = 'blink-caret 0.8s step-end infinite';
    element.appendChild(cursor);

    // Create a temporary div to parse HTML nodes
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = originalHTML;
    
    let nodes = Array.from(tempDiv.childNodes);
    let currentNodeIndex = 0;
    let currentCharIndex = 0;
    
    // Add logic to type through nodes
    function type() {
        if (currentNodeIndex >= nodes.length) {
            // Finished typing all nodes
            setTimeout(() => {
                if(element.contains(cursor)) cursor.remove();
            }, 3000);
            return;
        }

        const currentNode = nodes[currentNodeIndex];

        if (currentNode.nodeType === Node.TEXT_NODE) {
            // Typing text node
            if (currentCharIndex < currentNode.textContent.length) {
                textSpan.appendChild(document.createTextNode(currentNode.textContent.charAt(currentCharIndex)));
                currentCharIndex++;
                setTimeout(type, speed);
            } else {
                // Move to next node
                currentNodeIndex++;
                currentCharIndex = 0;
                setTimeout(type, speed);
            }
        } else if (currentNode.nodeType === Node.ELEMENT_NODE) {
            // For element nodes (like the <span class="highlight">), we append the whole element but empty
            const newElement = currentNode.cloneNode(false); // Clone without children
            textSpan.appendChild(newElement);
            
            // Re-assign inner typing to type inside this new node
            const innerText = currentNode.textContent;
            let innerCharIndex = 0;
            
            function typeInner() {
                if (innerCharIndex < innerText.length) {
                    newElement.appendChild(document.createTextNode(innerText.charAt(innerCharIndex)));
                    innerCharIndex++;
                    setTimeout(typeInner, speed);
                } else {
                    currentNodeIndex++;
                    currentCharIndex = 0;
                    setTimeout(type, speed);
                }
            }
            typeInner();
        }
    }
    
    setTimeout(type, 500); // Initial delay
}

// Start typing medium speed (75ms per character)
typeWriterWithHTML(heroHeadline, 75);

// --- Eco Assistant Chat Logic (Ported to Landing Page) ---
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
            if (chatBody.children.length === 0) {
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

// --- Accessibility & Multilingual System (Global Translation) ---
const langSelector = document.getElementById('lang-selector');
if (langSelector) {
    langSelector.addEventListener('change', (e) => {
        const lang = e.target.value;
        window.currentLang = lang;
        
            if (googleSelect) {
                googleSelect.value = lang;
                googleSelect.dispatchEvent(new Event("change"));
            }
            if (typeof updateChatPlaceholder === 'function') updateChatPlaceholder();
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
    const hoverTags = 'h1, h2, h3, h4, .nav-links a, p';
    ttsToggle.addEventListener('change', (e) => {
        if (e.target.checked) {
            document.querySelectorAll(hoverTags).forEach(el => {
                el.addEventListener('mouseenter', window.speakText);
            });
        } else {
            document.querySelectorAll(hoverTags).forEach(el => {
                el.removeEventListener('mouseenter', window.speakText);
            });
            if('speechSynthesis' in window) window.speechSynthesis.cancel();
        }
    });
}
