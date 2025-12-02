// Global variables
let currentSessionId = 'default';
let isTyping = false;

// DOM Content Loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeChat();
    loadChatHistory();
    setupEventListeners();
    showWelcomeAnimation();
});

// Initialize Chat
function initializeChat() {
    console.log('🚀 Gemini ChatBot Initialized');
    
    // Generate session ID if not exists
    const savedSessionId = localStorage.getItem('chatSessionId');
    if (savedSessionId) {
        currentSessionId = savedSessionId;
    } else {
        currentSessionId = 'default';  // Simple string use karo
        localStorage.setItem('chatSessionId', currentSessionId);
    }
    
    console.log('🆔 Session ID:', currentSessionId);
    
    // Set current time for welcome message
    const currentTime = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit'
    });
    
    const welcomeTimeElement = document.getElementById('welcomeTime');
    if (welcomeTimeElement) {
        welcomeTimeElement.textContent = currentTime;
    }
}

// Setup Event Listeners
function setupEventListeners() {
    const messageInput = document.getElementById('messageInput');
    const sendButton = document.getElementById('sendButton');
    const charCount = document.getElementById('charCount');

    if (!messageInput || !sendButton) {
        console.error('Required elements not found');
        return;
    }

    // Enter key to send message
    messageInput.addEventListener('keydown', function(e) {
        // Update character count
        if (charCount) {
            charCount.textContent = this.value.length;
        }
        
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (this.value.trim() && !isTyping) {
                sendMessage();
            }
        }
    });

    // Input event for character count
    messageInput.addEventListener('input', function() {
        if (charCount) {
            charCount.textContent = this.value.length;
        }
        
        // Enable/disable send button based on input
        sendButton.disabled = !this.value.trim() || isTyping;
    });

    // Send button click
    sendButton.addEventListener('click', sendMessage);

    // Auto-resize textarea
    if (messageInput.tagName === 'TEXTAREA') {
        messageInput.addEventListener('input', autoResizeTextarea);
    }
}

// Auto-resize textarea function
function autoResizeTextarea() {
    const textarea = document.getElementById('messageInput');
    if (textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    }
}

// Send Message Function
async function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const sendButton = document.getElementById('sendButton');
    const charCount = document.getElementById('charCount');
    
    if (!messageInput || !sendButton) return;
    
    const message = messageInput.value.trim();
    
    if (!message || isTyping) return;

    // Clear input and disable send button
    messageInput.value = '';
    if (charCount) charCount.textContent = '0';
    sendButton.disabled = true;
    
    if (messageInput.tagName === 'TEXTAREA') {
        autoResizeTextarea();
    }

    // Add user message to chat
    addMessageToChat('user', message);
    
    // Show typing indicator
    showTypingIndicator();
    
    try {
        console.log('📨 Sending message to server:', message);
        
        // Send message to backend
        const response = await fetch('/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                message: message,
                session_id: currentSessionId
            })
        });

        console.log('📡 Response status:', response.status);
        
        const data = await response.json();
        console.log('📦 Response data:', data);
        
        // Hide typing indicator
        hideTypingIndicator();
        
        if (response.ok) {
            // Add bot response to chat
            if (data.response) {
                addMessageToChat('bot', data.response);
            } else {
                throw new Error('No response from server');
            }
        } else {
            throw new Error(data.error || `HTTP ${response.status}`);
        }
        
    } catch (error) {
        hideTypingIndicator();
        console.error('❌ Error sending message:', error);
        showErrorMessage('Sorry, I encountered an error. Please try again.');
        
        // Re-enable send button on error
        sendButton.disabled = false;
    }
}

// Add Message to Chat UI
function addMessageToChat(sender, message) {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) {
        console.error('❌ chatMessages element not found');
        return;
    }
    
    // Remove conversation starter if it exists
    const conversationStarter = document.querySelector('.conversation-starter');
    if (conversationStarter) {
        conversationStarter.remove();
    }
    
    // Create message element
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const currentTime = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit'
    });
    
    messageDiv.innerHTML = `
        <div class="message-avatar">
            <i class="fas ${sender === 'user' ? 'fa-user' : 'fa-robot'}"></i>
        </div>
        <div class="message-content">
            <div class="message-bubble">
                <p class="message-text">${formatMessage(message)}</p>
            </div>
            <div class="message-meta">
                <span class="message-time">${currentTime}</span>
                ${sender === 'user' ? '<i class="fas fa-check-double message-status"></i>' : ''}
            </div>
        </div>
    `;
    
    // Add to chat
    chatMessages.appendChild(messageDiv);
    
    // Scroll to bottom
    scrollToBottom();
    
    // Add fade-in animation
    messageDiv.style.opacity = '0';
    messageDiv.style.transform = 'translateY(10px)';
    messageDiv.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    
    setTimeout(() => {
        messageDiv.style.opacity = '1';
        messageDiv.style.transform = 'translateY(0)';
    }, 10);
}

// Format Message (Basic Markdown Support)
function formatMessage(message) {
    if (!message) return '';
    
    return message
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Bold
        .replace(/\*(.*?)\*/g, '<em>$1</em>') // Italic
        .replace(/`(.*?)`/g, '<code>$1</code>') // Inline code
        .replace(/\n/g, '<br>') // Line breaks
        .replace(/</g, '&lt;') // Prevent XSS
        .replace(/>/g, '&gt;');
}

// Show Typing Indicator
function showTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
        isTyping = true;
        typingIndicator.style.display = 'flex';
        scrollToBottom();
    }
}

// Hide Typing Indicator
function hideTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
        isTyping = false;
        typingIndicator.style.display = 'none';
    }
}

// Scroll to Bottom
function scrollToBottom() {
    const chatMessages = document.getElementById('chatMessages');
    if (chatMessages) {
        setTimeout(() => {
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }, 100);
    }
}

// Load Chat History
async function loadChatHistory() {
    try {
        const response = await fetch(`/history?session_id=${currentSessionId}`);
        if (!response.ok) throw new Error('Network response was not ok');
        
        const history = await response.json();
        
        if (history && history.length > 0) {
            // Clear welcome message
            const chatMessages = document.getElementById('chatMessages');
            if (chatMessages) {
                chatMessages.innerHTML = '';
                
                // Add all messages from history
                history.forEach(msg => {
                    addMessageToChat(msg.sender, msg.message);
                });
            }
        }
    } catch (error) {
        console.error('Error loading history:', error);
    }
}

// Clear Chat History
async function clearChatHistory() {
    if (!confirm('Are you sure you want to clear the chat history?')) return;
    
    try {
        const response = await fetch('/clear', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                session_id: currentSessionId
            })
        });
        
        if (response.ok) {
            // Clear UI
            const chatMessages = document.getElementById('chatMessages');
            if (chatMessages) {
                chatMessages.innerHTML = '';
                addWelcomeMessage();
            }
            
            showSuccessMessage('Chat history cleared successfully!');
        } else {
            throw new Error('Failed to clear history');
        }
    } catch (error) {
        console.error('Error clearing history:', error);
        showErrorMessage('Failed to clear history');
    }
}

// Add Welcome Message
function addWelcomeMessage() {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;
    
    const welcomeDiv = document.createElement('div');
    welcomeDiv.className = 'message bot-message welcome-message';
    welcomeDiv.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-robot"></i>
        </div>
        <div class="message-content">
            <div class="message-bubble">
                <p class="message-text">👋 Hello! I am Gemini AI Assistant. How can I help you today?</p>
                
                <div class="quick-suggestions">
                    <button class="suggestion-chip" onclick="insertSuggestion('Show me Python code example')">
                        Python Code
                    </button>
                    <button class="suggestion-chip" onclick="insertSuggestion('Tell me about AI')">
                        AI Information
                    </button>
                    <button class="suggestion-chip" onclick="insertSuggestion('Write a short story')">
                        Write Story
                    </button>
                </div>
            </div>
            <div class="message-meta">
                <span class="message-time">${new Date().toLocaleTimeString('en-IN', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                })}</span>
                <i class="fas fa-check-double message-status"></i>
            </div>
        </div>
    `;
    
    chatMessages.appendChild(welcomeDiv);
}

// Insert Suggestion
function insertSuggestion(text) {
    const messageInput = document.getElementById('messageInput');
    const sendButton = document.getElementById('sendButton');
    const charCount = document.getElementById('charCount');
    
    if (messageInput) {
        messageInput.value = text;
        messageInput.focus();
        
        // Update character count and enable send button
        if (charCount) charCount.textContent = text.length;
        if (sendButton) sendButton.disabled = false;
    }
}

// Quick Question
function quickQuestion(question) {
    const messageInput = document.getElementById('messageInput');
    const sendButton = document.getElementById('sendButton');
    const charCount = document.getElementById('charCount');
    
    if (messageInput) {
        messageInput.value = question;
        
        // Update character count and enable send button
        if (charCount) charCount.textContent = question.length;
        if (sendButton) sendButton.disabled = false;
        
        // Auto send after short delay
        setTimeout(() => {
            sendMessage();
        }, 300);
    }
}

// Show Welcome Animation
function showWelcomeAnimation() {
    const welcomeMessage = document.querySelector('.welcome-message');
    if (welcomeMessage) {
        welcomeMessage.style.animation = 'fadeIn 0.5s ease-in';
    }
}

// Show Error Message
function showErrorMessage(message) {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'message bot-message';
    errorDiv.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-exclamation-triangle"></i>
        </div>
        <div class="message-content">
            <div class="message-bubble" style="background: #fef2f2; border-color: #fecaca; color: #dc2626;">
                <p class="message-text">⚠️ ${message}</p>
            </div>
        </div>
    `;
    
    chatMessages.appendChild(errorDiv);
    scrollToBottom();
    
    // Remove error message after 5 seconds
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.remove();
        }
    }, 5000);
}

// Show Success Message
function showSuccessMessage(message) {
    // Create a temporary success notification
    const successDiv = document.createElement('div');
    successDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #10b981;
        color: white;
        padding: 12px 20px;
        border-radius: 10px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        z-index: 1000;
    `;
    successDiv.textContent = message;
    
    document.body.appendChild(successDiv);
    
    // Remove after 3 seconds
    setTimeout(() => {
        if (successDiv.parentNode) {
            successDiv.remove();
        }
    }, 3000);
}

// Clear History Function (for HTML button)
function clearHistory() {
    clearChatHistory();
}

// Simple version of other functions that might be called from HTML
function toggleTheme() {
    document.body.classList.toggle('dark-theme');
    localStorage.setItem('theme', document.body.classList.contains('dark-theme') ? 'dark' : 'light');
}

function showBotInfo() {
    alert(`🤖 Gemini AI ChatBot\n\nPowered by Google's Gemini AI\nSession ID: ${currentSessionId}`);
}

function toggleEmojiPicker() {
    const emojiPicker = document.getElementById('emojiPicker');
    if (emojiPicker) {
        emojiPicker.style.display = emojiPicker.style.display === 'block' ? 'none' : 'block';
    }
}

function insertEmoji(emoji) {
    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
        messageInput.value += emoji;
        messageInput.focus();
        
        const charCount = document.getElementById('charCount');
        if (charCount) {
            charCount.textContent = messageInput.value.length;
        }
        
        const sendButton = document.getElementById('sendButton');
        if (sendButton) {
            sendButton.disabled = false;
        }
    }
}

// Start Voice Input
function startVoiceInput() {
    if (!('webkitSpeechRecognition' in window)) {
        alert('Voice input is not supported in your browser. Please use Chrome or Edge.');
        return;
    }
    
    const recognition = new webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-IN';
    
    recognition.start();
    
    recognition.onresult = function(event) {
        const transcript = event.results[0][0].transcript;
        const messageInput = document.getElementById('messageInput');
        if (messageInput) {
            messageInput.value = transcript;
            
            const charCount = document.getElementById('charCount');
            if (charCount) {
                charCount.textContent = transcript.length;
            }
            
            const sendButton = document.getElementById('sendButton');
            if (sendButton) {
                sendButton.disabled = false;
            }
        }
    };
    
    recognition.onerror = function(event) {
        console.error('Speech recognition error:', event.error);
    };
}

// Attach File (Placeholder)
function attachFile() {
    alert('File attachment feature will be implemented in the next version!');
}

// Export Chat History
function exportChatHistory() {
    const key = `chatHistory_${currentSessionId}`;
    const history = JSON.parse(localStorage.getItem(key) || '[]');
    
    if (history.length === 0) {
        alert('No chat history to export!');
        return;
    }
    
    const text = history.map(msg => 
        `[${msg.timestamp}] ${msg.sender}: ${msg.message}`
    ).join('\n\n');
    
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chat_history_${currentSessionId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
}

// Keyboard Shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl + / to focus input
    if (e.ctrlKey && e.key === '/') {
        e.preventDefault();
        const messageInput = document.getElementById('messageInput');
        if (messageInput) {
            messageInput.focus();
        }
    }
    
    // Escape to clear input
    if (e.key === 'Escape') {
        const messageInput = document.getElementById('messageInput');
        const sendButton = document.getElementById('sendButton');
        const charCount = document.getElementById('charCount');
        
        if (messageInput) {
            messageInput.value = '';
        }
        if (charCount) {
            charCount.textContent = '0';
        }
        if (sendButton) {
            sendButton.disabled = true;
        }
    }
});

// Test API Connection
async function testAPIConnection() {
    try {
        const response = await fetch('/test');
        const data = await response.json();
        console.log('🧪 API Test Result:', data);
        return data;
    } catch (error) {
        console.error('❌ API Test Failed:', error);
        return { status: 'error', error: error.message };
    }
}

// Add basic CSS for animations if not present
if (!document.querySelector('#dynamic-styles')) {
    const style = document.createElement('style');
    style.id = 'dynamic-styles';
    style.textContent = `
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .message { 
            animation: fadeIn 0.3s ease-in; 
        }
        .typing-indicator {
            display: none;
            align-items: center;
            gap: 10px;
            padding: 10px;
            color: #666;
        }
        .typing-dots {
            display: flex;
            gap: 3px;
        }
        .typing-dot {
            width: 8px;
            height: 8px;
            background: #999;
            border-radius: 50%;
            animation: typingBounce 1.4s infinite ease-in-out;
        }
        @keyframes typingBounce {
            0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; }
            40% { transform: scale(1); opacity: 1; }
        }
        .quick-suggestions {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            margin-top: 10px;
        }
        .suggestion-chip {
            background: rgba(99, 102, 241, 0.1);
            border: 1px solid rgba(99, 102, 241, 0.2);
            color: #6366f1;
            padding: 6px 12px;
            border-radius: 15px;
            font-size: 0.8rem;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        .suggestion-chip:hover {
            background: rgba(99, 102, 241, 0.2);
        }
    `;
    document.head.appendChild(style);
}

// Initialize API test on load
window.addEventListener('load', function() {
    setTimeout(() => {
        testAPIConnection();
    }, 1000);
});

// Error handling for missing elements
window.addEventListener('error', function(e) {
    console.error('JavaScript Error:', e.error);
});

// Online/Offline Detection
window.addEventListener('online', function() {
    showSuccessMessage('Connection restored!');
});

window.addEventListener('offline', function() {
    showErrorMessage('You are offline. Some features may not work.');
});