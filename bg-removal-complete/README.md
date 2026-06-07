# 🎨 Background Remover - Simple AI-Powered Solution

Remove image backgrounds in seconds using AI technology from remove.bg.

![Status](https://img.shields.io/badge/status-ready-brightgreen)
![Node](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

---

## ⚡ Quick Start (5 Minutes)

### 1. Get API Key
- Go to: https://www.remove.bg/api
- Sign up (free, 50 calls/month)
- Copy your API key

### 2. Setup
```bash
# Navigate to folder
cd bg-removal-complete

# Install packages
npm install

# Create .env file
copy .env.example .env    # Windows
cp .env.example .env      # Mac/Linux

# Add your API key to .env file
# REMBG_API_KEY=your_key_here
```

### 3. Run
```bash
# Start server
node server.js

# Open index.html in browser
```

**Done! Upload an image and click "Remove Background"** 🎉

---

## 📋 What's Included

- ✅ **Complete Node.js backend** with Express
- ✅ **Beautiful web interface** with drag & drop
- ✅ **Full error handling** with helpful messages
- ✅ **CORS enabled** for cross-origin requests
- ✅ **File validation** for size and type
- ✅ **Download functionality** for results
- ✅ **Responsive design** works on mobile

---

## 🗂️ File Structure

```
bg-removal-complete/
├── server.js              # Backend API server
├── index.html             # Frontend interface
├── package.json           # Dependencies
├── .env.example           # Environment template
├── .env                   # Your API key (create this)
├── README.md              # This file
└── COMPLETE_SETUP_GUIDE.md # Detailed instructions
```

---

## 🔧 Requirements

- **Node.js** 16+ (https://nodejs.org/)
- **remove.bg API key** (https://www.remove.bg/api)
- **Modern browser** (Chrome, Edge, Firefox)

---

## 🚀 Usage

1. **Start the backend:**
   ```bash
   node server.js
   ```

2. **Open frontend:**
   - Double-click `index.html`
   - Or open in browser: `file:///path/to/index.html`

3. **Remove background:**
   - Upload an image (click or drag & drop)
   - Click "Remove Background"
   - Wait 10-20 seconds
   - Download the result

---

## 🐛 Troubleshooting

### Server won't start?
- Check Node.js: `node --version`
- Install dependencies: `npm install`
- Check `.env` file has API key

### Can't connect to server?
- Make sure server is running (`node server.js`)
- Check terminal for errors
- Test: Open `http://localhost:3000/health` in browser

### API errors?
- Verify API key in `.env` file
- Check usage at: https://www.remove.bg/users/sign_in
- Free plan: 50 calls/month

### Port 3000 in use?
- Change port in `.env`: `PORT=3001`
- Update frontend: `BACKEND_URL = 'http://localhost:3001'`

📚 **See [COMPLETE_SETUP_GUIDE.md](COMPLETE_SETUP_GUIDE.md) for detailed solutions**

---

## 📡 API Endpoints

### GET `/health`
Check if server is running
```bash
curl http://localhost:3000/health
```

Response:
```json
{
  "status": "ok",
  "message": "Backend server is running",
  "port": 3000,
  "apiKeyConfigured": true
}
```

### POST `/remove-bg`
Remove background from image

Request:
- Method: `POST`
- Content-Type: `multipart/form-data`
- Body: `image` field with file

Response:
- Success: PNG image binary
- Error: JSON with `{ "error": "message" }`

---

## 🔒 Environment Variables

Create a `.env` file with:

```env
# Your remove.bg API key (required)
REMBG_API_KEY=your_api_key_here

# Server port (optional, default: 3000)
PORT=3000
```

---

## 💾 Dependencies

```json
{
  "express": "^4.18.2",       // Web server
  "cors": "^2.8.5",           // Cross-origin requests
  "multer": "^1.4.5-lts.1",   // File uploads
  "axios": "^1.6.0",          // HTTP client
  "form-data": "^4.0.0",      // Form data handling
  "dotenv": "^16.3.1"         // Environment variables
}
```

Install all: `npm install`

---

## 🎨 Features

### Backend
- ✅ RESTful API with Express
- ✅ File upload with Multer
- ✅ CORS enabled for all origins
- ✅ Comprehensive error handling
- ✅ Request logging
- ✅ File size validation (10MB max)
- ✅ Environment variable configuration

### Frontend
- ✅ Modern, responsive UI
- ✅ Drag & drop file upload
- ✅ Real-time preview (before/after)
- ✅ Progress indicators
- ✅ Download functionality
- ✅ Error messages
- ✅ File validation
- ✅ Reset functionality

---

## 📊 How It Works

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│   Browser   │─────▶│ Your Server │─────▶│ Remove.bg   │
│ (Frontend)  │      │  (Backend)  │      │     API     │
└─────────────┘◀─────└─────────────┘◀─────└─────────────┘
      │                     │                     │
      │  1. Upload image    │                     │
      │────────────────────▶│                     │
      │                     │  2. Forward image   │
      │                     │────────────────────▶│
      │                     │                     │
      │                     │  3. Return result   │
      │                     │◀────────────────────│
      │  4. Display result  │                     │
      │◀────────────────────│                     │
```

---

## 🆓 Remove.bg Free Plan

- ✅ **50 API calls per month**
- ✅ **No credit card required**
- ✅ **High-quality results**
- ✅ **Automatic size detection**

Paid plans starting at $9/month for 500 credits.

Check pricing: https://www.remove.bg/pricing

---

## 🧪 Testing

### Test backend health:
```bash
curl http://localhost:3000/health
```

### Test with curl:
```bash
curl -X POST \
  -F "image=@/path/to/image.jpg" \
  http://localhost:3000/remove-bg \
  --output result.png
```

### Test frontend:
1. Open `index.html` in browser
2. Upload test image
3. Click "Remove Background"
4. Verify result appears
5. Click "Download Result"

---

## ⚠️ Important Notes

- **Keep `.env` file secret** - never commit to git
- **Server must be running** for frontend to work
- **Processing takes 10-20 seconds** - be patient
- **Free plan limited to 50 calls/month**
- **Maximum file size: 10MB**
- **Supported formats: JPG, PNG, WEBP**

---

## 📝 Example Code

### Backend Usage
```javascript
// Send image to backend
const formData = new FormData();
formData.append('image', fileInput.files[0]);

const response = await fetch('http://localhost:3000/remove-bg', {
    method: 'POST',
    body: formData
});

const blob = await response.blob();
const imageUrl = URL.createObjectURL(blob);
```

### Error Handling
```javascript
try {
    const response = await fetch('http://localhost:3000/remove-bg', {
        method: 'POST',
        body: formData
    });
    
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error);
    }
    
    const blob = await response.blob();
    // Use the blob...
    
} catch (error) {
    console.error('Error:', error.message);
}
```

---

## 🎓 For Beginners

New to Node.js or web development? 

📖 **Read [COMPLETE_SETUP_GUIDE.md](COMPLETE_SETUP_GUIDE.md)** for:
- Step-by-step instructions with screenshots
- Explanation of every command
- Common problems and solutions
- Tips and best practices

---

## 🤝 Support

- **Issues:** Create an issue on GitHub
- **Questions:** Check [COMPLETE_SETUP_GUIDE.md](COMPLETE_SETUP_GUIDE.md)
- **Remove.bg Support:** https://www.remove.bg/support

---

## 📄 License

MIT License - Feel free to use for personal or commercial projects.

---

## 🌟 Credits

- **Remove.bg** - AI background removal API
- **Express.js** - Web framework
- **Multer** - File upload middleware

---

## ✨ Next Steps

1. **Customize the design** - Edit CSS in `index.html`
2. **Add features** - Batch processing, history, etc.
3. **Deploy online** - Use Heroku, Vercel, or Railway
4. **Learn more** - Explore other remove.bg API features

---

**Ready to start? Follow the Quick Start guide above!** 🚀

Questions? Read [COMPLETE_SETUP_GUIDE.md](COMPLETE_SETUP_GUIDE.md) for detailed help.
