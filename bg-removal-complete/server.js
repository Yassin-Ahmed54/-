// ============================================
// BACKGROUND REMOVAL SERVER - Complete Code
// ============================================
// This server receives images from the frontend,
// sends them to remove.bg API, and returns the result

// Import required packages
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import axios from 'axios';
import FormData from 'form-data';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

// Create Express app
const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// MIDDLEWARE SETUP
// ============================================

// Enable CORS for all origins (allows frontend to communicate)
app.use(cors());

// Parse JSON request bodies
app.use(express.json());

// Log all incoming requests
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// ============================================
// FILE UPLOAD SETUP
// ============================================

// Configure multer to store files in memory (not disk)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024 // Maximum 10MB
    }
});

// ============================================
// ROUTES
// ============================================

// Health check endpoint - Test if server is running
app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        message: 'Backend server is running',
        port: PORT,
        apiKeyConfigured: !!process.env.REMBG_API_KEY
    });
});

// Main endpoint - Remove background from image
app.post('/remove-bg', upload.single('image'), async (req, res) => {
    console.log('\n========================================');
    console.log('NEW BACKGROUND REMOVAL REQUEST');
    console.log('========================================');
    
    try {
        // Step 1: Validate that an image file was uploaded
        if (!req.file) {
            console.error('❌ ERROR: No file uploaded');
            return res.status(400).json({ 
                error: 'No image file provided. Please select an image to upload.' 
            });
        }

        console.log(`📸 Image received: ${req.file.originalname}`);
        console.log(`📦 File size: ${(req.file.size / 1024).toFixed(2)} KB`);
        console.log(`📄 File type: ${req.file.mimetype}`);

        // Step 2: Check if API key is configured
        if (!process.env.REMBG_API_KEY) {
            console.error('❌ ERROR: API key not configured');
            return res.status(500).json({ 
                error: 'Server configuration error: Remove.bg API key is missing. Please add REMBG_API_KEY to .env file.' 
            });
        }

        console.log('🔑 API Key: Found');

        // Step 3: Prepare data for remove.bg API
        const formData = new FormData();
        formData.append('size', 'auto'); // Automatic size detection
        formData.append('image_file', req.file.buffer, {
            filename: req.file.originalname,
            contentType: req.file.mimetype
        });

        console.log('📤 Sending request to Remove.bg API...');

        // Step 4: Send request to remove.bg API
        const response = await axios.post(
            'https://api.remove.bg/v1.0/removebg',
            formData,
            {
                headers: {
                    ...formData.getHeaders(),
                    'X-Api-Key': process.env.REMBG_API_KEY
                },
                responseType: 'arraybuffer', // Receive image as binary data
                timeout: 30000 // 30 second timeout
            }
        );

        console.log('✅ SUCCESS: Background removed successfully');
        console.log(`📦 Result size: ${(response.data.length / 1024).toFixed(2)} KB`);

        // Step 5: Return the processed image to frontend
        res.set('Content-Type', 'image/png');
        res.send(response.data);

    } catch (error) {
        // Error handling with detailed messages
        console.error('\n❌ ERROR OCCURRED:');
        
        if (error.response) {
            // Error from remove.bg API
            const status = error.response.status;
            console.error(`Status: ${status}`);
            
            // Try to parse error message from remove.bg
            let errorMessage = 'Failed to remove background';
            try {
                const errorData = JSON.parse(
                    Buffer.from(error.response.data).toString()
                );
                if (errorData.errors && errorData.errors[0]) {
                    errorMessage = errorData.errors[0].title;
                    console.error(`Message: ${errorMessage}`);
                }
            } catch (parseError) {
                console.error('Could not parse error details');
            }

            // Handle specific error codes
            if (status === 400) {
                return res.status(400).json({ 
                    error: 'Invalid image file. Please upload a valid JPG or PNG image.' 
                });
            } else if (status === 402) {
                return res.status(402).json({ 
                    error: 'API credit limit reached. You have used all 50 free API calls this month. Please wait until next month or upgrade your plan at remove.bg.' 
                });
            } else if (status === 403) {
                return res.status(403).json({ 
                    error: 'Invalid API key. Please check your REMBG_API_KEY in the .env file.' 
                });
            } else if (status === 429) {
                return res.status(429).json({ 
                    error: 'Too many requests. Please wait a moment and try again.' 
                });
            }

            return res.status(status).json({ error: errorMessage });

        } else if (error.request) {
            // Network error - couldn't reach remove.bg
            console.error('Network error: Could not reach remove.bg API');
            return res.status(503).json({ 
                error: 'Network error: Could not connect to remove.bg service. Please check your internet connection.' 
            });

        } else {
            // Unknown error
            console.error(`Unknown error: ${error.message}`);
            return res.status(500).json({ 
                error: `Server error: ${error.message}` 
            });
        }
    }
});

// Handle 404 for unknown routes
app.use((req, res) => {
    res.status(404).json({ 
        error: 'Endpoint not found. Available endpoints: GET /health, POST /remove-bg' 
    });
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, '0.0.0.0', () => {
    console.log('\n');
    console.log('╔══════════════════════════════════════════════════╗');
    console.log('║                                                  ║');
    console.log('║     🚀 BACKGROUND REMOVAL SERVER STARTED 🚀      ║');
    console.log('║                                                  ║');
    console.log('╚══════════════════════════════════════════════════╝');
    console.log('\n');
    console.log(`📍 Server URL: http://localhost:${PORT}`);
    console.log(`📍 Server URL: http://127.0.0.1:${PORT}`);
    console.log('\n');
    console.log('🔍 Available Endpoints:');
    console.log(`   GET  http://localhost:${PORT}/health`);
    console.log(`   POST http://localhost:${PORT}/remove-bg`);
    console.log('\n');
    console.log(`🔑 API Key Status: ${process.env.REMBG_API_KEY ? '✅ CONFIGURED' : '❌ MISSING'}`);
    
    if (!process.env.REMBG_API_KEY) {
        console.log('\n');
        console.log('⚠️  WARNING: No API key found!');
        console.log('   Please add REMBG_API_KEY to your .env file');
    }
    
    console.log('\n');
    console.log('✅ Server is ready to accept requests');
    console.log('✅ CORS is enabled for all origins');
    console.log('\n');
    console.log('Press Ctrl+C to stop the server');
    console.log('\n========================================\n');
});
