import express from 'express';
import cors from 'cors';
import multer from 'multer';
import axios from 'axios';
import dotenv from 'dotenv';
import FormData from 'form-data';
import { rateLimit } from 'express-rate-limit';
import net from 'net';

dotenv.config({ path: new URL('./.env', import.meta.url) });

const app = express();
const DEFAULT_PORT = Number(process.env.PORT) || 3000;
const DEFAULT_HOST = '0.0.0.0';

// Middleware
app.use(cors()); // Enable CORS for ALL origins
app.use(express.json());

// Request logger
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// Rate Limiting: 20 requests per minute per IP (increased for testing)
const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, 
    max: 20,
    message: { error: 'Too many requests, please try again later.' }
});
app.use('/remove-bg', limiter);

// Multer setup (memory storage)
const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Backend is running' });
});

// Endpoint: POST /remove-bg
app.post('/remove-bg', upload.single('image'), async (req, res) => {
    console.log(`\n--- New Request: ${new Date().toISOString()} ---`);
    
    try {
        if (!req.file) {
            console.error('Error: No file in request');
            return res.status(400).json({ error: 'No image file uploaded.' });
        }

        if (!process.env.REMBG_API_KEY) {
            console.error('Error: REMBG_API_KEY is missing in .env');
            return res.status(500).json({ error: 'Backend configuration error: API Key missing.' });
        }

        console.log(`Processing image: ${req.file.originalname} (${(req.file.size / 1024).toFixed(2)} KB)`);

        const formData = new FormData();
        formData.append('size', 'auto');
        formData.append('image_file', req.file.buffer, {
            filename: req.file.originalname,
            contentType: req.file.mimetype,
        });

        console.log('Forwarding request to Remove.bg API...');
        
        const response = await axios.post('https://api.remove.bg/v1.0/removebg', formData, {
            headers: {
                ...formData.getHeaders(),
                'X-Api-Key': process.env.REMBG_API_KEY,
            },
            responseType: 'arraybuffer',
            timeout: 30000,
        });

        console.log('Success: Received processed image from Remove.bg');

        // Set response headers for PNG image
        res.set('Content-Type', 'image/png');
        res.send(response.data);

    } catch (error) {
        if (error.response) {
            const status = error.response.status;
            let errorMessage = 'Failed to process image with Remove.bg.';
            
            // Try to parse the error message from Remove.bg
            try {
                const errorData = JSON.parse(Buffer.from(error.response.data).toString());
                if (errorData.errors && errorData.errors[0]) {
                    errorMessage = errorData.errors[0].title;
                }
            } catch (e) {
                console.error('Could not parse Remove.bg error details');
            }

            console.error(`Remove.bg API Error [${status}]: ${errorMessage}`);
            
            if (status === 402) {
                return res.status(402).json({ error: 'API quota limit reached. Please contact support.' });
            } if (status === 403) {
                return res.status(403).json({ error: 'Invalid API key or access denied.' });
            }
            return res.status(status).json({ error: errorMessage });
        }
        
        console.error('Internal Server Error:', error.message);
        res.status(500).json({ error: 'Internal server error processing background removal.' });
    }
});

const isPortAvailable = async (port) => {
    return new Promise((resolve) => {
        const tester = net.createServer();
        tester.once('error', () => resolve(false));
        tester.once('listening', () => {
            tester.close(() => resolve(true));
        });
        tester.listen(port, DEFAULT_HOST);
    });
};

const findAvailablePort = async (startPort) => {
    let current = startPort;
    while (current < startPort + 100) {
        if (await isPortAvailable(current)) {
            return current;
        }
        current += 1;
    }

    throw new Error('No available port found.');
};

const startServer = async (preferredPort) => {
    let portToUse = preferredPort;
    if (!(await isPortAvailable(portToUse))) {
        console.warn(`Port ${portToUse} is already in use. Searching for the next available port...`);
        portToUse = await findAvailablePort(portToUse + 1);
        console.log(`Using port ${portToUse} instead.`);
    }

    const server = app.listen(portToUse, DEFAULT_HOST, () => {
        console.log('=========================================');
        console.log(`🚀 Server running at http://127.0.0.1:${portToUse}`);
        console.log(`Checking API Key: ${process.env.REMBG_API_KEY ? 'EXISTS' : 'MISSING'}`);
        console.log('=========================================');
    });

    server.on('error', async (error) => {
        if (error.code === 'EADDRINUSE') {
            console.warn(`Port ${portToUse} became unavailable. Searching for another free port...`);
            const fallbackPort = await findAvailablePort(portToUse + 1);
            console.log(`Using fallback port ${fallbackPort}.`);
            startServer(fallbackPort);
            return;
        }

        console.error('Server failed to start:', error);
        process.exit(1);
    });
};

startServer(DEFAULT_PORT);

