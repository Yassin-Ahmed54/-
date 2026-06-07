const themeToggle = document.getElementById('theme-toggle');
const html = document.documentElement;

// Check for saved theme in localStorage
const savedTheme = localStorage.getItem('theme');
if (savedTheme) {
    html.setAttribute('data-theme', savedTheme);
} else {
    // Default to light or check system preference
    const userPrefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (userPrefersDark) {
        html.setAttribute('data-theme', 'dark');
    }
}

themeToggle.addEventListener('click', () => {
    const currentTheme = html.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
});

// SPA Router logic
const toolConfigs = {
    'tool-image-qr': {
        title: 'Image to QR Code',
        subtitle: 'Convert your image into a scannable QR code',
        icon: 'qr-code',
        iconClass: 'icon-qr-image',
        uploadTitle: 'Upload Image',
        formats: 'Supports: JPG, PNG, WebP, GIF',
        accept: 'image/*'
    },
    'tool-file-qr': {
        title: 'File to QR Code',
        subtitle: 'Generate a QR code download link for any file',
        icon: 'file-up',
        iconClass: 'icon-qr-file',
        uploadTitle: 'Upload File',
        formats: 'Any file type supported',
        accept: '*'
    },
    'tool-pdf-word': {
        title: 'PDF to Word Converter',
        subtitle: 'Convert PDF documents to editable Word files',
        icon: 'file-text',
        iconClass: 'icon-pdf-word',
        uploadTitle: 'Upload PDF File',
        formats: 'Only PDF files are supported',
        accept: '.pdf'
    }
};

window.navigateTo = function(viewId) {
    const views = document.querySelectorAll('.view');
    views.forEach(v => v.classList.remove('active'));

    if (viewId === 'tool-image-qr') {
        initImageQRLogic();
        document.getElementById('view-tool-image-qr').classList.add('active');
    } else if (viewId === 'tool-file-qr') {
        initFileQRLogic();
        document.getElementById('view-tool-file-qr').classList.add('active');
    } else if (viewId.startsWith('tool-')) {
        const config = toolConfigs[viewId];
        if (config) {
            setupToolView(config);
            document.getElementById('view-tool').classList.add('active');
        }
    } else {
        const targetView = document.getElementById(`view-${viewId}`);
        if (targetView) targetView.classList.add('active');
    }

    // Scroll to top and re-init icons for new view
    window.scrollTo(0, 0);
    if (window.lucide) lucide.createIcons();
};

function setupToolView(config) {
    const iconContainer = document.getElementById('tool-icon');
    iconContainer.className = `header-icon ${config.iconClass}`;
    iconContainer.innerHTML = `<i data-lucide="${config.icon}"></i>`;
    
    document.getElementById('tool-title').textContent = config.title;
    document.getElementById('tool-subtitle').textContent = config.subtitle;
    document.getElementById('tool-upload-title').textContent = config.uploadTitle;
    document.getElementById('tool-formats').textContent = config.formats;
    
    const fileInput = document.getElementById('tool-file-input');
    fileInput.setAttribute('accept', config.accept);
    
    // Reset upload area state
    const uploadArea = document.querySelector('.upload-area');
    uploadArea.style.borderColor = '';
    document.getElementById('tool-upload-desc').textContent = 'Click to browse or drag and drop';
}

// Add scroll reveal or other animations if needed
document.addEventListener('DOMContentLoaded', () => {
    // Check if initial view should be something else (optional)
    
    // Handle file upload visual feedback (global listener for the tool view)
    const fileInput = document.getElementById('tool-file-input');
    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                const uploadArea = document.querySelector('.upload-area');
                const uploadTitle = document.getElementById('tool-upload-title');
                const uploadDesc = document.getElementById('tool-upload-desc');
                
                uploadTitle.textContent = 'File Selected';
                uploadDesc.textContent = e.target.files[0].name;
                uploadArea.style.borderColor = '#10b981'; // Success green
            }
        });
    }

    const cards = document.querySelectorAll('.feature-card');
    cards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            card.style.transition = 'all 0.6s cubic-bezier(0.22, 1, 0.36, 1)';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, 300 + (index * 150));
    });

    initImageQRLogic();
});

// --- Shared QR Code utilities (Convert File section) ---
const MAX_QR_BYTES = 2900;
const QR_DISPLAY_SIZE = 180;

function isImageFile(file) {
    if (file.type && file.type.startsWith('image/')) return true;
    return /\.(jpe?g|png|gif|webp|bmp|svg|ico)$/i.test(file.name || '');
}

function showQRStatus(statusEl, msg, type) {
    statusEl.textContent = msg;
    statusEl.className = 'qr-status qr-status-' + (type || 'info');
    statusEl.classList.remove('hidden');
}

function compressImageForQR(img) {
    const MAX_QR_BYTES = 2900;
    
    let w = img.width;
    let h = img.height;
    
    // 1. Max 250x250 pixels
    const MAX_DIM = 250;
    if (w > MAX_DIM || h > MAX_DIM) {
        const ratio = Math.min(MAX_DIM / w, MAX_DIM / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    let quality = 0.7; // 2. Convert to JPEG with 0.7 quality
    let currentW = w;
    let currentH = h;
    let dataUrl = '';

    while (true) {
        canvas.width = currentW;
        canvas.height = currentH;
        ctx.fillStyle = '#ffffff'; // White bg to avoid transparent issues
        ctx.fillRect(0, 0, currentW, currentH);
        ctx.drawImage(img, 0, 0, currentW, currentH);
        
        dataUrl = canvas.toDataURL('image/jpeg', quality);
        
        // 3. Determine if it fits the QR spec for scannability
        if (dataUrl.length <= MAX_QR_BYTES) {
            break;
        }

        // Drop quality and size slightly to reduce length, guaranteeing it scans
        quality -= 0.15;
        if (quality <= 0.1) {
            quality = 0.7; // reset quality
            currentW = Math.max(10, Math.floor(currentW * 0.7));
            currentH = Math.max(10, Math.floor(currentH * 0.7));
        }

        if (currentW <= 10) {
            break;
        }
    }

    if (dataUrl.length > MAX_QR_BYTES) {
        throw new Error('Image is too complex to fit in a QR code. Try a simpler photo.');
    }

    return { dataUrl, width: canvas.width, height: canvas.height, quality, length: dataUrl.length };
}

function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Failed to read file. Please try another file.'));
        reader.onload = (e) => {
            const dataUrl = e.target.result;
            const img = new Image();
            img.onerror = () => reject(new Error('Invalid image file. Please try another.'));
            img.onload = () => resolve({ img, dataUrl });
            img.src = dataUrl;
        };
        reader.readAsDataURL(file);
    });
}

async function prepareImageDataUrl(file) {
    const { img } = await loadImageFromFile(file);
    return compressImageForQR(img); // Always enforce the strict max 250x250 / 0.7 compression rules
}

function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Failed to read file. Please try another file.'));
        reader.onload = (e) => resolve(e.target.result);
        reader.readAsDataURL(file);
    });
}

async function encodeFileForQR(file) {
    if (isImageFile(file)) {
        return prepareImageDataUrl(file);
    }

    const dataUrl = await readFileAsDataUrl(file);
    if (dataUrl.length > MAX_QR_BYTES) {
        const sizeKb = (file.size / 1024).toFixed(1);
        throw new Error(
            `File is too large for a QR code (${sizeKb} KB). Maximum encoded size is about 2 KB. Try a smaller file.`
        );
    }

    return { dataUrl, length: dataUrl.length, fileName: file.name, mimeType: file.type || 'application/octet-stream' };
}

function isQRCodeJsLoaded() {
    return typeof window.QRCode === 'function' && window.QRCode.CorrectLevel;
}

function renderQRCode(containerEl, text) {
    if (!isQRCodeJsLoaded()) {
        throw new Error('QRCode.js not loaded. Refresh the page and try again.');
    }

    containerEl.innerHTML = '';

    try {
        new QRCode(containerEl, {
            text: text,
            width: QR_DISPLAY_SIZE,
            height: QR_DISPLAY_SIZE,
            colorDark: '#000000',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.L
        });
    } catch (err) {
        const msg = (err && err.message) || '';
        if (msg.includes('overflow') || msg.includes('Too long')) {
            throw new Error('Image is too large for a QR code. Try a smaller photo.');
        }
        throw new Error(msg || 'Failed to generate QR code.');
    }
}

function getQRImageSource(containerSelector) {
    const container = document.querySelector(containerSelector);
    if (!container) return null;

    const canvas = container.querySelector('canvas');
    if (canvas && canvas.width > 0) {
        return canvas;
    }

    const img = container.querySelector('img');
    if (img && img.src) {
        const temp = document.createElement('canvas');
        temp.width = img.naturalWidth || QR_DISPLAY_SIZE;
        temp.height = img.naturalHeight || QR_DISPLAY_SIZE;
        temp.getContext('2d').drawImage(img, 0, 0);
        return temp;
    }

    return null;
}

function saveQRAsPNG(qrContainerSelector, textInput, downloadPrefix) {
    const canvas = getQRImageSource(qrContainerSelector);
    if (!canvas) {
        alert('Please generate a QR code first.');
        return;
    }

    const text = textInput.value.trim();
    const hasText = text.length > 0;
    const padding = 40;
    const textSpace = hasText ? 50 : 0;

    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = canvas.width + padding * 2;
    finalCanvas.height = canvas.height + padding * 2 + textSpace;

    const ctx = finalCanvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);
    ctx.drawImage(canvas, padding, padding);

    if (hasText) {
        ctx.font = 'bold 18px "Outfit", sans-serif';
        ctx.fillStyle = '#1e293b';
        ctx.textAlign = 'center';
        ctx.fillText(text, finalCanvas.width / 2, canvas.height + padding + 35);
    }

    const link = document.createElement('a');
    link.download = `${downloadPrefix}_${Date.now()}.png`;
    link.href = finalCanvas.toDataURL('image/png', 1.0);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function setupQRTextInput(textInput, displayEl) {
    function updateDisplayText() {
        const text = textInput.value.trim();
        if (text) {
            displayEl.textContent = text;
            displayEl.classList.remove('hidden');
        } else {
            displayEl.classList.add('hidden');
        }
    }
    textInput.addEventListener('input', updateDisplayText);
    return updateDisplayText;
}

function setupQRUploadZone(uploadZone, fileInput, onFile, validateFile) {
    uploadZone.addEventListener('click', () => fileInput.click());

    uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadZone.classList.add('dragover');
    });
    uploadZone.addEventListener('dragleave', () => {
        uploadZone.classList.remove('dragover');
    });
    uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if (!file) return;
        if (validateFile(file)) {
            onFile(file);
        }
    });

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) onFile(file);
    });
}

function setUploadBusy(uploadZone, busy) {
    uploadZone.style.opacity = busy ? '0.6' : '1';
    uploadZone.style.pointerEvents = busy ? 'none' : 'auto';
}

// Specialized logic for Image to QR Code tool
let qrInitialized = false;
function initImageQRLogic() {
    if (qrInitialized) return;
    qrInitialized = true;

    const uploadZone = document.getElementById('qr-upload-zone');
    const fileInput = document.getElementById('qr-file-input');
    const fileInfo = document.getElementById('qr-file-info');
    const fileNameSpan = document.getElementById('qr-file-name');
    const statusDiv = document.getElementById('qr-status');

    if (!uploadZone || !fileInput) return;

    setupQRUploadZone(
        uploadZone,
        fileInput,
        (file) => {
            // Show file info without generating a QR code
            showQRStatus(statusDiv, 'File uploaded. (QR generation disabled)', 'success');
            fileNameSpan.textContent = file.name;
            fileInfo.classList.remove('hidden');
        },
        (file) => {
            if (isImageFile(file)) return true;
            showQRStatus(statusDiv, 'Please upload a valid image file (JPG, PNG, WebP, GIF).', 'error');
            return false;
        }
    );
}

// Specialized logic for File to QR Code tool
let fileQrInitialized = false;
function initFileQRLogic() {
    if (fileQrInitialized) return;
    fileQrInitialized = true;

    const uploadZone = document.getElementById('file-qr-upload-zone');
    const fileInput = document.getElementById('file-qr-input');
    const fileInfo = document.getElementById('file-qr-info');
    const fileNameSpan = document.getElementById('file-qr-name');
    const qrContainer = document.getElementById('file-qr-code-container');
    const qrElement = document.getElementById('file-qrcode');
    const saveBtn = document.getElementById('save-file-qr-btn');
    const textGroup = document.getElementById('file-qr-text-group');
    const textInput = document.getElementById('file-qr-text-input');
    const displayTextDiv = document.getElementById('file-qr-display-text');
    const statusDiv = document.getElementById('file-qr-status');
    const metaDiv = document.getElementById('file-qr-meta');

    const updateDisplayText = setupQRTextInput(textInput, displayTextDiv);

    setupQRUploadZone(uploadZone, fileInput, handleFile, () => true);

    function formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    async function handleFile(file) {
        showQRStatus(statusDiv, 'Reading file...', 'info');
        setUploadBusy(uploadZone, true);
        fileNameSpan.textContent = file.name;
        fileInfo.classList.remove('hidden');

        try {
            showQRStatus(statusDiv, 'Encoding file for QR code...', 'info');
            const result = await encodeFileForQR(file);

            metaDiv.textContent = [
                file.name,
                formatFileSize(file.size),
                result.width ? `Compressed to ${result.width}×${result.height}px` : `${result.length} chars encoded`
            ].join(' · ');
            metaDiv.classList.remove('hidden');

            showQRStatus(
                statusDiv,
                `Ready to scan · ${result.length} chars (limit: ${MAX_QR_BYTES})`,
                'success'
            );

            renderQRCode(qrElement, result.dataUrl);

            qrContainer.classList.remove('hidden');
            saveBtn.classList.remove('hidden');
            textGroup.classList.remove('hidden');
            updateDisplayText();

            if (window.lucide) lucide.createIcons();
        } catch (err) {
            console.error('File QR generation error:', err);
            showQRStatus(statusDiv, err.message || 'QR generation failed.', 'error');
            metaDiv.classList.add('hidden');
            qrContainer.classList.add('hidden');
            saveBtn.classList.add('hidden');
            textGroup.classList.add('hidden');
        } finally {
            setUploadBusy(uploadZone, false);
            fileInput.value = '';
        }
    }

    saveBtn.addEventListener('click', () => {
        saveQRAsPNG('#file-qrcode', textInput, 'SnapPrint_FileQR');
    });
}

