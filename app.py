from flask import Flask, render_template, request, jsonify
import google.generativeai as genai
import os
import json
import re
from datetime import datetime
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)

# Configure Gemini API with error handling
try:
    API_KEY = os.getenv('GOOGLE_API_KEY')
    if not API_KEY:
        raise ValueError("GOOGLE_API_KEY not found in .env file")
    
    genai.configure(api_key=API_KEY)
    
    # Use the latest Gemini Flash model
    model = genai.GenerativeModel('models/gemini-2.0-flash-001')
    print("✅ Using model: models/gemini-2.0-flash-001")
    
except Exception as e:
    print(f"❌ Gemini API configuration failed: {e}")
    model = None

# Chat history storage
HISTORY_FILE = 'chat_history.json'

def clean_html_tags(text):
    """Remove HTML tags from text"""
    if not text:
        return text
    
    # Remove HTML tags
    clean_text = re.sub(r'<[^>]+>', '', text)
    
    # Replace HTML entities
    clean_text = clean_text.replace('&nbsp;', ' ')
    clean_text = clean_text.replace('&amp;', '&')
    clean_text = clean_text.replace('&lt;', '<')
    clean_text = clean_text.replace('&gt;', '>')
    clean_text = clean_text.replace('&quot;', '"')
    clean_text = clean_text.replace('&#39;', "'")
    
    # Remove extra whitespace
    clean_text = re.sub(r'\s+', ' ', clean_text).strip()
    
    return clean_text

def load_chat_history():
    """Load chat history from JSON file"""
    try:
        with open(HISTORY_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return {}

def save_chat_history(history):
    """Save chat history to JSON file"""
    try:
        with open(HISTORY_FILE, 'w', encoding='utf-8') as f:
            json.dump(history, f, indent=2, ensure_ascii=False)
    except Exception as e:
        print(f"Error saving history: {e}")

@app.route('/')
def home():
    """Main page with chat interface"""
    return render_template('index.html')

@app.route('/chat', methods=['POST'])
def chat():
    """Handle chat messages"""
    try:
        user_message = request.json.get('message')
        session_id = request.json.get('session_id', 'default')
        
        print(f"📨 Received message: {user_message}")
        
        if not user_message:
            return jsonify({'error': 'Empty message'}), 400

        # Check if Gemini API is configured
        if model is None:
            error_msg = "❌ Gemini API is not configured properly."
            return jsonify({
                'response': error_msg,
                'session_id': session_id
            })

        # Load existing history
        chat_history = load_chat_history()
        
        # Initialize session if not exists
        if session_id not in chat_history:
            chat_history[session_id] = []

        # Add user message to history
        chat_history[session_id].append({
            'sender': 'user',
            'message': user_message,
            'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        })

        # Get response from Gemini
        try:
            print("🔄 Sending request to Gemini API...")
            
            # Add instruction to avoid HTML in response
            prompt = f"""Please provide a clean text response without any HTML tags, markdown formatting, or special formatting characters.

User's question: {user_message}

Provide a plain text answer only:"""
            
            response = model.generate_content(prompt)
            print("✅ Received response from Gemini API")
            
            if response and hasattr(response, 'text') and response.text:
                # Clean HTML tags from response
                bot_response = clean_html_tags(response.text)
                print(f"🤖 Cleaned response length: {len(bot_response)}")
            else:
                bot_response = "I'm sorry, I couldn't generate a proper response. Please try again."
                print("❌ Empty response from Gemini")
                
        except Exception as api_error:
            print(f"❌ Gemini API Error: {api_error}")
            bot_response = f"⚠️ API Error: {str(api_error)}"

        # Add bot response to history
        chat_history[session_id].append({
            'sender': 'bot',
            'message': bot_response,
            'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        })

        # Save updated history
        save_chat_history(chat_history)

        return jsonify({
            'response': bot_response,
            'session_id': session_id
        })

    except Exception as e:
        print(f"💥 Server Error in /chat: {e}")
        return jsonify({'error': 'Internal server error.'}), 500

@app.route('/test', methods=['GET'])
def test_api():
    """Test endpoint to check Gemini API"""
    try:
        if model is None:
            return jsonify({'error': 'Model not configured'}), 500
        
        test_message = "Hello, respond with 'Working' if you can read this."
        response = model.generate_content(test_message)
        
        # Clean the test response too
        clean_response = clean_html_tags(response.text) if response.text else 'No response text'
        
        return jsonify({
            'status': 'success',
            'test_message': test_message,
            'response': clean_response,
            'raw_response': response.text[:100] if response.text else 'None',
            'model': 'models/gemini-2.0-flash-001'
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'error': str(e)
        }), 500

@app.route('/history', methods=['GET'])
def get_history():
    """Get chat history for a session"""
    try:
        session_id = request.args.get('session_id', 'default')
        chat_history = load_chat_history()
        return jsonify(chat_history.get(session_id, []))
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/clear', methods=['POST'])
def clear_history():
    """Clear chat history for a session"""
    try:
        session_id = request.json.get('session_id', 'default')
        chat_history = load_chat_history()
        
        if session_id in chat_history:
            chat_history[session_id] = []
            save_chat_history(chat_history)
        
        return jsonify({'message': 'History cleared successfully'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("🚀 Starting Gemini ChatBot Server...")
    print("📧 Access at: http://localhost:5000")
    print("🧪 Test API: http://localhost:5000/test")
    
    # Create chat_history.json if not exists
    if not os.path.exists(HISTORY_FILE):
        with open(HISTORY_FILE, 'w', encoding='utf-8') as f:
            json.dump({}, f, indent=2)
        print("📁 Created chat_history.json file")
    
    app.run(debug=True, host='0.0.0.0', port=5000)