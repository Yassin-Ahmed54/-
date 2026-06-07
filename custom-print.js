// Configuration State
const state = {
    paperSize: 'a4',
    orientation: 'portrait',
    customWidth: 210,
    customHeight: 297,
    borderEnabled: false,
    borderThickness: 2,
    borderColor: '#000000',
    uploadedImage: null,
    numImages: 1,
    imageWidth: 40,
    imageHeight: 60,
    imagesPerRow: null,
    imagesPerColumn: null,
    textEnabled: false,
    imageText: '',
    nationalIdText: '',
    nationalIdFontSize: 12,
    nationalIdFontColor: '#000000',
    nameFontSize: 12, // Auto-calculated baseline
    nameFontColor: '#000000',
    currentStep: 1,
    finalImageWidth: 40,
    finalImageHeight: 60,
    imageBorderColor: '#000000',
    imageBorderEnabled: true,
    imageBorderThickness: 1,
    logoEnabled: false,
    removeBgEnabled: false,
    originalUploadedImage: null,  // Stores the unprocessed image for re-processing
    aspectRatioEnabled: true,     // Custom size constraint
    imageAspectRatio: 1,           // Actual image ratio
    fitToFrame: false             // Whether to maximize image size
};

// PLACE YOUR LOGO URL HERE - Replace with your actual logo image path
const LOGO_IMAGE_URL = 'logo-pic.png'; // The new logo file

/**
 * Calculate optimal spacing between elements based on image dimensions
 * @param {number} imageWidthMm - Image width in millimeters
 * @param {number} imageHeightMm - Image height in millimeters
 * @returns {Object} Spacing values {imageToText, textToText}
 */
function calculateOptimalSpacing(imageWidthMm, imageHeightMm) {
    // Calculate spacing as percentage of image height
    // Smaller images need tighter spacing
    const imageDiagonal = Math.sqrt(imageWidthMm * imageWidthMm + imageHeightMm * imageHeightMm);
    
    // Image to text spacing (0.5% to 1.5% of diagonal)
    const imageToText = Math.max(0.5, Math.min(2, imageDiagonal * 0.01));
    
    // Text to text spacing (0.3% to 1% of diagonal)
    const textToText = Math.max(0.3, Math.min(1.5, imageDiagonal * 0.008));
    
    return {
        imageToText: Math.round(imageToText * 10) / 10,
        textToText: Math.round(textToText * 10) / 10
    };
}

/**
 * Calculate optimal logo dimensions based on paper size and image dimensions
 * @param {string} paperSize - Paper size (a4, a5, a6, custom)
 * @param {number} imageWidthMm - Image width in millimeters
 * @param {number} imageHeightMm - Image height in millimeters
 * @returns {Object} Logo dimensions {width, height, offsetLeft}
 */
function calculateLogoSize(paperSize, imageWidthMm, imageHeightMm) {
    // Calculate logo size as a percentage of image dimensions
    // Base: Logo should be approximately 15-20% of image height
    const logoHeightPercentage = 0.18; // 18% of image height
    const logoAspectRatio = 2.2; // Width to height ratio (logo is wider)
    
    // Calculate based on image dimensions (universal approach)
    const baseHeight = imageHeightMm * logoHeightPercentage;
    const baseWidth = baseHeight * logoAspectRatio;
    
    // Apply constraints to keep logo reasonable
    const minHeight = 8;
    const maxHeight = 25;
    const minWidth = 16;
    const maxWidth = 55;
    
    const logoHeight = Math.max(minHeight, Math.min(maxHeight, baseHeight));
    const logoWidth = Math.max(minWidth, Math.min(maxWidth, baseWidth));
    
    // Calculate offset based on image size (smaller images need less offset)
    const offsetLeft = imageWidthMm < 50 ? -2 : (imageWidthMm < 80 ? -1 : 0.4);
    
    console.log(`📐 Logo Sizing: Paper=${paperSize}, Image=${imageWidthMm}×${imageHeightMm}mm → Logo=${logoWidth.toFixed(1)}×${logoHeight.toFixed(1)}px, Offset=${offsetLeft}px`);
    
    return {
        width: Math.round(logoWidth * 10) / 10,
        height: Math.round(logoHeight * 10) / 10,
        offsetLeft: offsetLeft
    };
}

// DOM Elements
const layoutPanel = document.getElementById('layout-panel');
const uploadPanel = document.getElementById('upload-panel');
const paperPreview = document.getElementById('paper-preview');
const modalOverlay = document.getElementById('modal-overlay');
const previewActions = document.getElementById('preview-actions');

// Crop Modal Elements
const cropModalOverlay = document.getElementById('crop-modal-overlay');
const cropImagePreview = document.getElementById('crop-image-preview');
const cropCancelBtn = document.getElementById('crop-cancel');
const cropResetBtn = document.getElementById('crop-reset');
const cropOkBtn = document.getElementById('crop-ok');
const cropModalClose = document.getElementById('crop-modal-close');
const ratioBtns = document.querySelectorAll('.ratio-btn');

let cropper = null;

// Theme Toggle
const themeToggle = document.getElementById('theme-toggle');
const htmlElement = document.documentElement;

themeToggle.addEventListener('click', () => {
    const currentTheme = htmlElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    htmlElement.setAttribute('data-theme', newTheme);
    lucide.createIcons();
});

// Step 1: Layout Configuration
const sizeBtns = document.querySelectorAll('.size-btn');
const orientationBtns = document.querySelectorAll('.orientation-btn');
const customSizeInputs = document.getElementById('custom-size-inputs');
const customWidthInput = document.getElementById('custom-width');
const customHeightInput = document.getElementById('custom-height');
const borderToggle = document.getElementById('border-toggle');
const borderSettings = document.getElementById('border-settings');
const borderThicknessInput = document.getElementById('border-thickness');
const thicknessValue = document.getElementById('thickness-value');
const borderColorInput = document.getElementById('border-color');
const nextBtn = document.getElementById('next-btn');

// Paper Size Selection
sizeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        sizeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const size = btn.dataset.size;
        state.paperSize = size;
        
        if (size === 'custom') {
            customSizeInputs.classList.remove('hidden');
        } else {
            customSizeInputs.classList.add('hidden');
            updatePaperPreview();
        }
    });
});

// Orientation Selection
orientationBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        orientationBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        state.orientation = btn.dataset.orientation;
        updatePaperPreview();
        lucide.createIcons();
    });
});

// Custom Size Inputs
customWidthInput.addEventListener('input', (e) => {
    state.customWidth = parseInt(e.target.value) || 210;
    if (state.paperSize === 'custom') {
        updatePaperPreview();
    }
});

customHeightInput.addEventListener('input', (e) => {
    state.customHeight = parseInt(e.target.value) || 297;
    if (state.paperSize === 'custom') {
        updatePaperPreview();
    }
});

// Border Toggle
borderToggle.addEventListener('change', (e) => {
    state.borderEnabled = e.target.checked;
    if (e.target.checked) {
        borderSettings.classList.remove('hidden');
    } else {
        borderSettings.classList.add('hidden');
    }
    updatePaperPreview();
});

// Border Thickness
borderThicknessInput.addEventListener('input', (e) => {
    state.borderThickness = parseInt(e.target.value);
    thicknessValue.textContent = `${state.borderThickness}px`;
    updatePaperPreview();
});

// Border Color
borderColorInput.addEventListener('change', (e) => {
    state.borderColor = e.target.value;
    updatePaperPreview();
});

// Next Button
nextBtn.addEventListener('click', () => {
    state.currentStep = 2;
    layoutPanel.classList.remove('active');
    uploadPanel.classList.add('active');
});

// Back to Layout
const backToLayoutBtn = document.getElementById('back-to-layout');
backToLayoutBtn.addEventListener('click', () => {
    state.currentStep = 1;
    uploadPanel.classList.remove('active');
    layoutPanel.classList.add('active');
});

// Step 2: Upload Section
const uploadArea = document.getElementById('upload-area');
const fileInput = document.getElementById('file-input');

uploadArea.addEventListener('click', () => {
    fileInput.click();
});

uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.style.borderColor = 'var(--primary)';
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.style.borderColor = 'var(--border-color)';
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.style.borderColor = 'var(--border-color)';
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        handleImageUpload(file);
    }
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        handleImageUpload(file);
    }
});

// Remove Background Toggle
const removeBgToggle = document.getElementById('remove-bg-toggle');
removeBgToggle.addEventListener('change', (e) => {
    state.removeBgEnabled = e.target.checked;
});

function handleImageUpload(file) {
    const reader = new FileReader();
    reader.onload = async (e) => {
        const originalDataUrl = e.target.result;
        state.originalUploadedImage = originalDataUrl;

        if (state.removeBgEnabled) {
            // Process with background removal
            try {
                const processedDataUrl = await removeImageBackground(file);
                state.uploadedImage = processedDataUrl;
            } catch (error) {
                console.error('Background removal failed:', error);
                alert(error.message || 'Background removal failed. Using original image instead.');
                state.uploadedImage = originalDataUrl;
            }
        } else {
            state.uploadedImage = originalDataUrl;
        }

        // --- NEW: Trigger Crop Modal First ---
        openCropModal(state.uploadedImage);
    };
    reader.readAsDataURL(file);
}

// Crop Modal Logic
function openCropModal(imageSrc) {
    cropImagePreview.src = imageSrc;
    cropModalOverlay.classList.remove('hidden');
    
    // Initialize Cropper
    if (cropper) {
        cropper.destroy();
    }
    
    setTimeout(() => {
        cropper = new Cropper(cropImagePreview, {
            viewMode: 1,
            dragMode: 'move',
            autoCropArea: 1,
            restore: false,
            guides: true,
            center: true,
            highlight: false,
            cropBoxMovable: true,
            cropBoxResizable: true,
            toggleDragModeOnDblclick: false,
            ready() {
                lucide.createIcons();
            }
        });
    }, 100);
}

function closeCropModal() {
    cropModalOverlay.classList.add('hidden');
    if (cropper) {
        cropper.destroy();
        cropper = null;
    }
}

cropCancelBtn.addEventListener('click', closeCropModal);
cropModalClose.addEventListener('click', closeCropModal);

cropResetBtn.addEventListener('click', () => {
    if (cropper) cropper.reset();
});

ratioBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        ratioBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const ratio = parseFloat(btn.dataset.ratio);
        if (cropper) {
            cropper.setAspectRatio(isNaN(ratio) ? NaN : ratio);
        }
    });
});

cropOkBtn.addEventListener('click', () => {
    if (!cropper) return;
    
    // Get cropped canvas with high quality
    const canvas = cropper.getCroppedCanvas({
        maxWidth: 4096,
        maxHeight: 4096,
        fillColor: '#fff',
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high',
    });
    
    // Update state with cropped image
    state.uploadedImage = canvas.toDataURL('image/png', 1.0);
    
    // Store aspect ratio for dimension controls
    state.imageAspectRatio = canvas.width / canvas.height;
    
    // Update inputs to show current cropped dimensions in mm (approx)
    // assuming logical 2px per mm for preview consistency
    if (state.imageAspectRatio) {
        imageWidthInput.value = state.imageWidth;
        imageHeightInput.value = Math.round(state.imageWidth / state.imageAspectRatio);
        state.imageHeight = parseInt(imageHeightInput.value);
    }
    
    closeCropModal();
    openModal(); // Now open the config modal
});

async function removeImageBackground(file) {
    const overlay = document.getElementById('bg-removal-overlay');
    const statusEl = document.getElementById('bg-removal-status');
    const progressEl = document.getElementById('bg-removal-progress');

    // Show processing overlay
    overlay.classList.remove('hidden');
    statusEl.textContent = 'Connecting to backend...';
    progressEl.style.width = '10%';

    const BASE_URL = 'http://127.0.0.1:3000';

    try {
        // Step 0: Quick Health Check to avoid long timeouts on POST
        statusEl.textContent = 'Checking server status...';
        try {
            const healthCheck = await fetch(`${BASE_URL}/health`, { method: 'GET', signal: AbortSignal.timeout(3000) });
            if (!healthCheck.ok) throw new Error('Server starting up...');
        } catch (err) {
            console.warn('Health check failed, but proceeding anyway:', err);
            // We don't throw yet, maybe just the health check failed
        }

        progressEl.style.width = '30%';
        statusEl.textContent = 'Uploading image...';

        const formData = new FormData();
        formData.append('image', file);

        const response = await fetch(`${BASE_URL}/remove-bg`, {
            method: 'POST',
            body: formData,
            // Ensure no headers like Content-Type are manually set for FormData
        }).catch(err => {
            console.error('Fetch error:', err);
            if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
                throw new Error(`Connection to backend failed. \n\n1. Ensure the server is running on ${BASE_URL}\n2. Check if your browser is blocking local network access.`);
            }
            throw new Error(`Connection failed: ${err.message}`);
        });

        progressEl.style.width = '60%';
        statusEl.textContent = 'AI is processing...';

        if (!response.ok) {
            let errorMsg = 'Failed to remove background';
            try {
                const errorData = await response.json();
                errorMsg = errorData.error || errorMsg;
            } catch (e) {
                errorMsg = `Server Error (${response.status}): ${response.statusText || 'Internal Server Error'}`;
            }
            throw new Error(errorMsg);
        }

        progressEl.style.width = '80%';
        statusEl.textContent = 'Downloading result...';

        const blob = await response.blob();
        
        statusEl.textContent = 'Finalizing...';
        progressEl.style.width = '95%';

        const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });

        progressEl.style.width = '100%';
        statusEl.textContent = 'Done!';

        // Brief pause to show completion
        await new Promise(r => setTimeout(r, 400));

        return dataUrl;
    } catch (error) {
        console.error('Backend BG removal error:', error);
        // Specifically check for connection issues to give better advice
        if (error.message.includes('Connection')) {
             throw new Error("Unable to connect to the background removal server. Please ensure the Node.js backend is running on port 3000.");
        }
        throw error;
    } finally {
        // Hide overlay
        setTimeout(() => {
            overlay.classList.add('hidden');
            progressEl.style.width = '0%';
        }, 500);
    }
}

// Modal Controls
const modalClose = document.getElementById('modal-close');
const modalCancel = document.getElementById('modal-cancel');
const modalOk = document.getElementById('modal-ok');

function openModal() {
    modalOverlay.classList.remove('hidden');
    
    // Initialize inputs with current state
    numImagesInput.value = state.numImages;
    imageWidthInput.value = state.imageWidth;
    imageHeightInput.value = state.imageHeight;
    
    // Show border settings section only if an image has been uploaded
    if (state.uploadedImage) {
        borderSettingsSection.classList.remove('hidden');
    } else {
        borderSettingsSection.classList.add('hidden');
    }
    
    setTimeout(() => lucide.createIcons(), 100);
}

function closeModal() {
    modalOverlay.classList.add('hidden');
}

modalClose.addEventListener('click', closeModal);
modalCancel.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
        closeModal();
    }
});

// Modal Form Controls
const numImagesInput = document.getElementById('num-images');
const imagesPerRowInput = document.getElementById('images-per-row');
const imagesPerColumnInput = document.getElementById('images-per-column');
const presetBtns = document.querySelectorAll('.preset-btn');
const customImageSize = document.getElementById('custom-image-size');
const imageWidthInput = document.getElementById('image-width');
const imageHeightInput = document.getElementById('image-height');
const imageBorderColorInput = document.getElementById('image-border-color');
const imageBorderThicknessInput = document.getElementById('image-border-thickness');
const borderSettingsSection = document.getElementById('border-settings-section');
const logoToggle = document.getElementById('logo-toggle');
const textToggle = document.getElementById('text-toggle');
const textInputGroup = document.getElementById('text-input-group');
const imageTextInput = document.getElementById('image-text');
const nameFontSizeInput = document.getElementById('name-font-size');
const nameFontColorInput = document.getElementById('name-font-color');
const nationalIdTextInput = document.getElementById('national-id-text');
const nationalIdFontSizeInput = document.getElementById('national-id-font-size');
const nationalIdFontColorInput = document.getElementById('national-id-font-color');
const finalDimensionsDisplay = document.getElementById('final-dimensions');
const gridLayoutDisplay = document.getElementById('grid-layout');

numImagesInput.addEventListener('input', (e) => {
    state.numImages = parseInt(e.target.value) || 1;
    updateModalPreview();
});

imagesPerRowInput.addEventListener('input', (e) => {
    state.imagesPerRow = e.target.value ? parseInt(e.target.value) : null;
    updateModalPreview();
});

imagesPerColumnInput.addEventListener('input', (e) => {
    state.imagesPerColumn = e.target.value ? parseInt(e.target.value) : null;
    updateModalPreview();
});

presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        presetBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        if (btn.dataset.custom === 'true') {
            state.fitToFrame = false;
            customImageSize.classList.remove('hidden');
        } else if (btn.dataset.fit === 'true') {
            state.fitToFrame = true;
            customImageSize.classList.add('hidden');
            updateModalPreview();
        } else {
            state.fitToFrame = false;
            customImageSize.classList.add('hidden');
            // Convert cm to mm by multiplying by 10
            state.imageWidth = parseInt(btn.dataset.width);
            state.imageHeight = parseInt(btn.dataset.height);
            updateModalPreview();
        }
    });
});

const aspectRatioToggle = document.getElementById('aspect-ratio-toggle');
aspectRatioToggle.addEventListener('change', (e) => {
    state.aspectRatioEnabled = e.target.checked;
    updateModalPreview();
});

imageWidthInput.addEventListener('input', (e) => {
    state.fitToFrame = false;
    state.imageWidth = parseInt(e.target.value) || 10;
    if (state.aspectRatioEnabled && state.imageAspectRatio) {
        state.imageHeight = Math.round(state.imageWidth / state.imageAspectRatio);
        imageHeightInput.value = state.imageHeight;
    }
    updateModalPreview();
});

imageHeightInput.addEventListener('input', (e) => {
    state.fitToFrame = false;
    state.imageHeight = parseInt(e.target.value) || 10;
    if (state.aspectRatioEnabled && state.imageAspectRatio) {
        state.imageWidth = Math.round(state.imageHeight * state.imageAspectRatio);
        imageWidthInput.value = state.imageWidth;
    }
    updateModalPreview();
});

textToggle.addEventListener('change', (e) => {
    state.textEnabled = e.target.checked;
    if (e.target.checked) {
        textInputGroup.classList.remove('hidden');
    } else {
        textInputGroup.classList.add('hidden');
    }
    updateModalPreview();
});

logoToggle.addEventListener('change', (e) => {
    state.logoEnabled = e.target.checked;
    updateModalPreview();
});

imageTextInput.addEventListener('input', (e) => {
    state.imageText = e.target.value;
    generateLayout();
});

nameFontSizeInput.addEventListener('input', (e) => {
    state.nameFontSize = parseInt(e.target.value) || 12;
    generateLayout();
});

nameFontColorInput.addEventListener('input', (e) => {
    state.nameFontColor = e.target.value;
    generateLayout();
});

nationalIdTextInput.addEventListener('input', (e) => {
    state.nationalIdText = e.target.value;
    generateLayout();
});

nationalIdFontSizeInput.addEventListener('input', (e) => {
    state.nationalIdFontSize = parseInt(e.target.value) || 12;
    generateLayout();
});

nationalIdFontColorInput.addEventListener('input', (e) => {
    state.nationalIdFontColor = e.target.value;
    generateLayout();
});

// Image Border Color Picker
imageBorderColorInput.addEventListener('input', (e) => {
    state.imageBorderColor = e.target.value;
    state.imageBorderEnabled = true;
    
    // Apply border to existing images in preview
    applyImageBorders();
});

// Image Border Thickness
imageBorderThicknessInput.addEventListener('input', (e) => {
    const thickness = parseInt(e.target.value) || 1;
    state.imageBorderThickness = Math.max(1, thickness); // Minimum 1px
    
    // Update input if value was corrected
    if (state.imageBorderThickness !== thickness) {
        e.target.value = state.imageBorderThickness;
    }
    
    // Apply border to existing images in preview
    if (state.imageBorderEnabled) {
        applyImageBorders();
    }
});

function applyImageBorders() {
    const images = paperPreview.querySelectorAll('.image-container img');
    images.forEach(img => {
        if (state.imageBorderEnabled && state.imageBorderColor) {
            img.style.border = `${state.imageBorderThickness}px solid ${state.imageBorderColor}`;
        } else {
            img.style.border = 'none';
        }
    });
}

// Generate Layout
modalOk.addEventListener('click', () => {
    closeModal();
    generateLayout();
    previewActions.classList.remove('hidden');
});

function updatePaperPreview() {
    // Get base dimensions in mm for each paper size
    let baseWidth, baseHeight;
    
    if (state.paperSize === 'a4') {
        baseWidth = 210;
        baseHeight = 297;
    } else if (state.paperSize === 'a5') {
        baseWidth = 148;
        baseHeight = 210;
    } else if (state.paperSize === 'a6') {
        baseWidth = 105;
        baseHeight = 148;
    } else if (state.paperSize === 'custom') {
        baseWidth = state.customWidth;
        baseHeight = state.customHeight;
    }
    
    // Swap dimensions if landscape
    let paperWidthMm, paperHeightMm;
    if (state.orientation === 'landscape') {
        paperWidthMm = baseHeight;
        paperHeightMm = baseWidth;
    } else {
        paperWidthMm = baseWidth;
        paperHeightMm = baseHeight;
    }
    
    // Convert to pixels (2px per mm)
    const scale = 2;
    paperPreview.style.width = `${paperWidthMm * scale}px`;
    paperPreview.style.height = `${paperHeightMm * scale}px`;
    paperPreview.setAttribute('data-size', state.paperSize);
    paperPreview.setAttribute('data-orientation', state.orientation);
    
    // Set border
    if (state.borderEnabled) {
        paperPreview.style.border = `${state.borderThickness}px solid ${state.borderColor}`;
        paperPreview.classList.add('with-border');
    } else {
        paperPreview.style.border = 'none';
        paperPreview.classList.remove('with-border');
    }
}

function calculateOptimalLayout() {
    // Get base dimensions in mm
    let baseWidth, baseHeight;
    
    if (state.paperSize === 'a4') {
        baseWidth = 210;
        baseHeight = 297;
    } else if (state.paperSize === 'a5') {
        baseWidth = 148;
        baseHeight = 210;
    } else if (state.paperSize === 'a6') {
        baseWidth = 105;
        baseHeight = 148;
    } else {
        baseWidth = state.customWidth;
        baseHeight = state.customHeight;
    }
    
    // Apply orientation
    let paperWidthMm, paperHeightMm;
    if (state.orientation === 'landscape') {
        paperWidthMm = baseHeight;
        paperHeightMm = baseWidth;
    } else {
        paperWidthMm = baseWidth;
        paperHeightMm = baseHeight;
    }
    
    // Account for padding and border (minimum safe margins)
    const minPaddingMm = 5; // Minimum 5mm padding on all sides
    const borderMm = state.borderEnabled ? state.borderThickness * 0.5 : 0;
    const availableWidth = paperWidthMm - (2 * minPaddingMm) - (2 * borderMm);
    const availableHeight = paperHeightMm - (2 * minPaddingMm) - (2 * borderMm);
    
    let rows, columns;
    
    // Determine grid dimensions
    if (state.imagesPerRow && state.imagesPerColumn) {
        // User specified both dimensions
        rows = state.imagesPerColumn;
        columns = state.imagesPerRow;
    } else if (state.imagesPerRow) {
        // User specified only rows
        columns = state.imagesPerRow;
        rows = Math.ceil(state.numImages / columns);
    } else if (state.imagesPerColumn) {
        // User specified only columns
        rows = state.imagesPerColumn;
        columns = Math.ceil(state.numImages / rows);
    } else {
        // Auto calculate based on number of images
        columns = Math.ceil(Math.sqrt(state.numImages));
        rows = Math.ceil(state.numImages / columns);
    }
    
    // Calculate minimum spacing (gap between images in mm)
    const minGapMm = 3;
    
    // Account for text space if enabled
    const textHeightMm = state.textEnabled ? 8 : 0;
    
    // Calculate maximum image dimensions that can fit in the grid
    // Formula: (availableSpace - gaps) / numberOfItems
    const maxImageWidth = (availableWidth - (minGapMm * (columns - 1))) / columns;
    const maxImageHeight = (availableHeight - (minGapMm * (rows - 1))) / rows - textHeightMm;
    
    // Start with requested dimensions
    let finalWidth = state.imageWidth;
    let finalHeight = state.imageHeight;
    
    if (state.fitToFrame) {
        finalWidth = maxImageWidth;
        finalHeight = maxImageHeight;
        
        // If we want to maintain aspect ratio even in 'Fit to Frame'
        if (state.aspectRatioEnabled && state.imageAspectRatio) {
            const containerRatio = maxImageWidth / maxImageHeight;
            if (state.imageAspectRatio > containerRatio) {
                // Image is wider than container slot
                finalHeight = finalWidth / state.imageAspectRatio;
            } else {
                // Image is taller than container slot
                finalWidth = finalHeight * state.imageAspectRatio;
            }
        }
    } else if (finalWidth > maxImageWidth || finalHeight > maxImageHeight) {
        // Scale down proportionally to fit STRICTLY inside paper
        const widthScale = maxImageWidth / finalWidth;
        const heightScale = maxImageHeight / finalHeight;
        const scale = Math.min(widthScale, heightScale);
        
        // Apply scaling - this ensures NO OVERFLOW
        finalWidth = finalWidth * scale;
        finalHeight = finalHeight * scale;
    }
    
    // Additional safety check: ensure final dimensions never exceed max
    finalWidth = Math.min(finalWidth, maxImageWidth);
    finalHeight = Math.min(finalHeight, maxImageHeight);
    
    // Update state
    state.finalImageWidth = finalWidth;
    state.finalImageHeight = finalHeight;
    
    return {
        rows,
        columns,
        finalWidth,
        finalHeight,
        gapMm: minGapMm,
        availableWidth,
        availableHeight
    };
}

function updateModalPreview() {
    const layout = calculateOptimalLayout();
    
    // Update display
    finalDimensionsDisplay.textContent = `${Math.round(layout.finalWidth)} × ${Math.round(layout.finalHeight)} mm`;
    gridLayoutDisplay.textContent = `${layout.rows} rows × ${layout.columns} columns`;
    
    // CRITICAL: Calculate optimal font sizes based on final image dimensions
    calculateOptimalFontSizes(layout.finalWidth, layout.finalHeight);
}

/**
 * Calculate optimal font sizes based on image dimensions to prevent overflow and wrapping
 * UNIVERSAL SCALING: Works for all paper sizes and image dimensions
 * @param {number} imageWidthMm - Image width in millimeters
 * @param {number} imageHeightMm - Image height in millimeters
 */
function calculateOptimalFontSizes(imageWidthMm, imageHeightMm) {
    const imageDiagonal = Math.sqrt(imageWidthMm * imageWidthMm + imageHeightMm * imageHeightMm);
    
    // NAME FONT SIZE CALCULATION
    // More aggressive scaling for larger paper, but with a higher minimum for small sizes
    const nameBaseFontSize = imageDiagonal * 0.08; // Increased to 8% for better presence
    const nameMin = 8;  // Increased from 6
    const nameMax = 36; // Increased from 32
    state.nameFontSize = Math.max(nameMin, Math.min(nameMax, Math.round(nameBaseFontSize)));
    
    // NATIONAL ID FONT SIZE CALCULATION
    const idBaseFontSize = imageDiagonal * 0.06; // 6% of diagonal
    const idMin = 6;    // Increased from 5
    const idMax = 20;   // Increased from 18
    
    // Safety check for width (20 digits must fit)
    const imageWidthPx = imageWidthMm * 2;
    const availableWidthPx = imageWidthPx * 0.95;
    const digitCount = 20;
    const maxIdFontSizeFromWidth = Math.floor(availableWidthPx / (digitCount * 0.55));
    
    state.nationalIdFontSize = Math.min(Math.max(idMin, Math.round(idBaseFontSize)), idMax, maxIdFontSizeFromWidth);
    
    if (nameFontSizeInput) {
        nameFontSizeInput.value = state.nameFontSize;
    }
    if (nationalIdFontSizeInput) {
        nationalIdFontSizeInput.value = state.nationalIdFontSize;
    }
}

function generateLayout() {
    // Clear existing content
    paperPreview.innerHTML = '';
    
    // Update paper preview
    updatePaperPreview();
    
    // Calculate optimal layout
    const layout = calculateOptimalLayout();
    
    // Get paper dimensions in pixels (2px per mm)
    const paperWidth = parseInt(paperPreview.style.width);
    const paperHeight = parseInt(paperPreview.style.height);
    
    // Convert dimensions from mm to px (2px per mm)
    const imgWidthPx = layout.finalWidth * 2;
    const imgHeightPx = layout.finalHeight * 2;
    
    // Calculate total space occupied by all images (without gaps)
    const totalImagesWidth = layout.columns * imgWidthPx;
    
    // Calculate text height if enabled
    const textHeightPx = state.textEnabled ? 20 : 0;
    
    // Total height of one item (image + text)
    const itemHeightPx = imgHeightPx + textHeightPx;
    const totalImagesHeight = layout.rows * itemHeightPx;
    
    // Calculate remaining empty space
    const emptyHorizontalSpace = paperWidth - totalImagesWidth;
    const emptyVerticalSpace = paperHeight - totalImagesHeight;
    
    // Distribute empty space equally
    // For horizontal: divide by (columns + 1) to get spacing for edges + gaps
    const spacingX = emptyHorizontalSpace / (layout.columns + 1);
    
    // For vertical: divide by (rows + 1) to get spacing for edges + gaps
    const spacingY = emptyVerticalSpace / (layout.rows + 1);
    
    // Set paper preview to use flexbox for manual positioning
    paperPreview.style.display = 'block';
    paperPreview.style.position = 'relative';
    paperPreview.style.padding = '0';
    paperPreview.style.overflow = 'hidden'; // CRITICAL: Force clip anything outside
    
    // Generate images with calculated positions
    for (let i = 0; i < state.numImages; i++) {
        const row = Math.floor(i / layout.columns);
        const col = i % layout.columns;
        
        const container = document.createElement('div');
        container.className = 'image-container';
        container.style.position = 'absolute';
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.alignItems = 'center';
        
        // Calculate position with equal spacing
        const leftPos = spacingX + (col * (imgWidthPx + spacingX));
        const topPos = spacingY + (row * (itemHeightPx + spacingY));
        
        container.style.left = `${leftPos}px`;
        container.style.top = `${topPos}px`;
        container.style.width = `${imgWidthPx}px`;
        const spacing = calculateOptimalSpacing(layout.finalWidth, layout.finalHeight);
        
        // 1. Image (Main Content - FIRST)
        const img = document.createElement('img');
        img.src = state.uploadedImage;
        img.style.width = `${imgWidthPx}px`;
        img.style.height = `${imgHeightPx}px`;
        img.style.objectFit = 'cover';
        img.style.display = 'block';
        if (state.imageBorderEnabled && state.imageBorderColor) {
            img.style.border = `${state.imageBorderThickness}px solid ${state.imageBorderColor}`;
        }
        container.appendChild(img);

        // 2. FIXED MANDATORY SECTION BELOW IMAGE
        // This section is ALWAYS present and FIXED (not removable by user)
        if (state.logoEnabled || state.textEnabled) {
            const infoSection = document.createElement('div');
            infoSection.className = 'info-section';
            infoSection.style.width = '100%';
            infoSection.style.marginTop = `${spacing.imageToText}px`;
            
            // ROW 1: [LOGO] [NAME] - Horizontal Layout (or centered if no logo)
            const row1 = document.createElement('div');
            row1.className = 'info-row-1';
            row1.style.display = 'flex';
            row1.style.alignItems = 'center';
            row1.style.width = '100%';
            
            // CONDITIONAL: If logo is NOT enabled, center the name
            if (!state.logoEnabled) {
                row1.style.justifyContent = 'center';
                row1.style.marginBottom = '1px'; // 1px spacing before National ID
            } else {
                row1.style.gap = '5px';
                row1.style.marginBottom = `${spacing.textToText}px`;
            }
            
            // Logo on LEFT (only if enabled)
            if (state.logoEnabled) {
                const logoSize = calculateLogoSize(state.paperSize, layout.finalWidth, layout.finalHeight);
                const logoImg = document.createElement('img');
                logoImg.src = LOGO_IMAGE_URL;
                logoImg.className = 'info-logo';
                logoImg.style.width = `${logoSize.width}px`;
                logoImg.style.height = `${logoSize.height}px`;
                logoImg.style.objectFit = 'contain';
                logoImg.style.flexShrink = '0'; // Don't shrink logo
                row1.appendChild(logoImg);
            }
            
            // Name (alignment depends on logo presence)
            if (state.textEnabled && state.imageText) {
                const nameEl = document.createElement('div');
                nameEl.className = 'info-name';
                nameEl.textContent = state.imageText;
                nameEl.style.fontSize = `${state.nameFontSize}px`;
                nameEl.style.color = state.nameFontColor || '#000000';
                nameEl.style.fontWeight = '600';
                nameEl.style.whiteSpace = 'normal'; // Allow wrapping for full name display
                nameEl.style.overflow = 'visible'; // Show full text
                nameEl.style.lineHeight = '1.2';
                nameEl.style.wordBreak = 'break-word'; // Break long words if needed
                
                // CONDITIONAL: If logo is enabled, name is on the right (left-aligned)
                // If logo is NOT enabled, name is centered
                if (state.logoEnabled) {
                    nameEl.style.textAlign = 'left';
                    nameEl.style.flex = '1'; // Take remaining space
                    
                    // CONDITIONAL A4 ADJUSTMENT: Move name down by 1px ONLY for A4 paper size
                    if (state.paperSize === 'a4') {
                        nameEl.style.transform = 'translateY(1px)';
                    }
                    
                    // CONDITIONAL 4x6 ADJUSTMENT: Move name down 1px and left 2px ONLY for 4x6 size
                    // ADDITIONAL: If Logo + Name + ID all present, add extra 1px left and 1px down
                    if (layout.finalWidth === 40 && layout.finalHeight === 60) {
                        if (state.logoEnabled && state.textEnabled && state.imageText && state.nationalIdText) {
                            // All three present: -2px (original) + -1px (additional) = -3px left, +1px (original) + +1px (additional) = +2px down
                            nameEl.style.transform = 'translate(-3px, 2px)';
                        } else {
                            // Original 4x6 adjustment
                            nameEl.style.transform = 'translate(-2px, 1px)';
                        }
                    }
                } else {
                    // No logo: center the name
                    nameEl.style.textAlign = 'center';
                }
                
                row1.appendChild(nameEl);
            }
            
            infoSection.appendChild(row1);
            
            // ROW 2: [NATIONAL ID] - CENTERED, Full Width
            if (state.textEnabled && state.nationalIdText) {
                const row2 = document.createElement('div');
                row2.className = 'info-row-2';
                row2.style.width = '100%';
                
                // Base position: 1px down for all sizes
                let marginTop = 1;
                
                // CONDITIONAL 4x6 ADJUSTMENT: Additional 1px down (total 2px) ONLY for 4x6 size
                if (layout.finalWidth === 40 && layout.finalHeight === 60) {
                    marginTop = 2;
                }
                
                row2.style.marginTop = `${marginTop}px`;
                
                const idEl = document.createElement('div');
                idEl.className = 'info-id';
                idEl.textContent = state.nationalIdText;
                idEl.style.fontSize = `${state.nationalIdFontSize}px`;
                idEl.style.color = state.nationalIdFontColor || '#000000';
                idEl.style.fontWeight = '500';
                idEl.style.textAlign = 'center'; // CENTERED
                idEl.style.width = '100%';
                idEl.style.whiteSpace = 'nowrap';
                idEl.style.overflow = 'hidden';
                idEl.style.textOverflow = 'ellipsis';
                idEl.style.lineHeight = '1.2';
                
                // ADDITIONAL 4x6 ADJUSTMENT: If Logo + Name + ID all present, move ID 1px left and 1.5px down
                if (layout.finalWidth === 40 && layout.finalHeight === 60 && state.logoEnabled && state.textEnabled && state.imageText && state.nationalIdText) {
                    idEl.style.transform = 'translate(-1px, 1.5px)';
                }
                
                row2.appendChild(idEl);
                
                infoSection.appendChild(row2);
            }
            
            container.appendChild(infoSection);
        }

        paperPreview.appendChild(container);
    }
}

// Save Functions
document.getElementById('print-btn').addEventListener('click', () => {
    window.print();
});

document.getElementById('save-pdf').addEventListener('click', async () => {
    await exportToPDF();
});

document.getElementById('save-png').addEventListener('click', async () => {
    await savePaperAsImage('png');
});

document.getElementById('save-jpg').addEventListener('click', async () => {
    await savePaperAsImage('jpeg');
});

/**
 * Pre-export validation — checks that the layout is ready before attempting to render.
 * Returns { ok: true } or { ok: false, reason: "..." }.
 */
function validateBeforeExport() {
    if (!state.uploadedImage) {
        return { ok: false, reason: 'No image has been uploaded yet. Please upload an image and generate a layout first.' };
    }
    const paperEl = document.getElementById('paper-preview');
    const containers = paperEl ? paperEl.querySelectorAll('.image-container') : [];
    if (containers.length === 0) {
        return { ok: false, reason: 'No layout has been generated. Please upload an image and press "Generate Layout" before exporting.' };
    }
    // Verify each container has a main photo <img>
    for (const c of containers) {
        const mainImg = c.querySelector('img');
        if (!mainImg || !mainImg.src) {
            return { ok: false, reason: 'One or more image containers are missing their photo. Please regenerate the layout.' };
        }
    }
    return { ok: true };
}

/**
 * Core export engine: renders the paper layout directly onto a Canvas2D context.
 *
 * WHY we do this instead of html2canvas:
 *   html2canvas does NOT support `object-fit: cover`. It draws the raw <img>
 *   element without cropping, then blends it into the canvas in a way that
 *   introduces a semi-transparent white composite — the "foggy layer" the user
 *   sees. By drawing everything ourselves with drawImage() + manual crop math
 *   we get pixel-perfect, lossless output that matches the browser preview 100%.
 *
 * @param {number} scale  Multiplier applied to all pixel dimensions (4 = 4× screen res).
 * @returns {Promise<HTMLCanvasElement>}
 */
async function renderPaperToCanvas(scale = 4) {
    const paperEl = document.getElementById('paper-preview');
    const paperW  = paperEl.offsetWidth;
    const paperH  = paperEl.offsetHeight;

    if (paperW === 0 || paperH === 0) {
        throw new Error('Paper preview has zero dimensions. Please generate a layout first.');
    }

    // Recalculate layout dimensions for use in spacing/logo calculations
    // (these are needed but the original `layout` var was scoped to generateLayout)
    const layout = calculateOptimalLayout();

    // Create output canvas at the requested scale
    const canvas  = document.createElement('canvas');
    canvas.width  = paperW * scale;
    canvas.height = paperH * scale;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        throw new Error('Could not get Canvas 2D context. Your browser may not support this feature.');
    }

    // 1. White paper background — always white regardless of UI theme
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. Draw border if enabled
    if (state.borderEnabled) {
        ctx.strokeStyle = state.borderColor;
        ctx.lineWidth   = state.borderThickness * scale;
        const half = ctx.lineWidth / 2;
        ctx.strokeRect(half, half, canvas.width - ctx.lineWidth, canvas.height - ctx.lineWidth);
    }

    // 3. Load the source image once (it is already a dataURL so no CORS issue)
    const sourceImage = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload  = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to load the uploaded image for rendering. The image data may be corrupted.'));
        img.src = state.uploadedImage;
    });

    // 4. Collect every image-container from the live DOM and draw each one
    const containers = paperEl.querySelectorAll('.image-container');

    containers.forEach(container => {
        // getBoundingClientRect gives viewport-relative coords; we need coords
        // relative to the paper element itself.
        const paperRect     = paperEl.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();

        const destX = (containerRect.left - paperRect.left) * scale;
        const destY = (containerRect.top  - paperRect.top)  * scale;

        // The main <img> inside the container drives width/height.
        // IMPORTANT: select only the first <img> (the main photo), not logo images
        // that may sit inside the info section. The main photo is always first child img.
        const allImgs = container.querySelectorAll('img');
        const imgEl   = allImgs[0]; // first img is always the main photo
        if (!imgEl) return; // safety guard
        const destW   = imgEl.offsetWidth  * scale;
        const destH   = imgEl.offsetHeight * scale;

        if (destW === 0 || destH === 0) return; // skip zero-size containers

        // Replicate `object-fit: cover` manually:
        // Scale the source so it fully covers the destination rect, then centre-crop.
        const srcNatW  = sourceImage.naturalWidth;
        const srcNatH  = sourceImage.naturalHeight;
        const scaleX   = destW / srcNatW;
        const scaleY   = destH / srcNatH;
        const fitScale = Math.max(scaleX, scaleY);          // cover = take the larger scale

        const scaledW  = srcNatW * fitScale;
        const scaledH  = srcNatH * fitScale;
        const offsetX  = (scaledW - destW) / 2;            // pixels to crop from each side
        const offsetY  = (scaledH - destH) / 2;

        // Map the crop back to source-image coordinates
        const sx = offsetX / fitScale;
        const sy = offsetY / fitScale;
        const sw = srcNatW - (offsetX * 2) / fitScale;
        const sh = srcNatH - (offsetY * 2) / fitScale;

        // Clip to the destination rect so nothing bleeds outside
        ctx.save();
        ctx.beginPath();
        ctx.rect(destX, destY, destW, destH);
        ctx.clip();

        ctx.drawImage(
            sourceImage,
            sx, sy, sw, sh,   // source crop
            destX, destY, destW, destH   // destination rect
        );

        ctx.restore();
        
        // Draw border if enabled (user-controlled thickness)
        if (state.imageBorderEnabled && state.imageBorderColor) {
            ctx.strokeStyle = state.imageBorderColor;
            ctx.lineWidth = state.imageBorderThickness * scale;
            ctx.strokeRect(destX, destY, destW, destH);
        }
    });
    
    // 5. Draw Info Section BELOW each image
    const logoImage = state.logoEnabled ? await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => {
            console.warn('⚠️ Logo image failed to load — skipping logo in export.');
            resolve(null);
        };
        img.src = LOGO_IMAGE_URL;
    }) : null;

    containers.forEach(container => {
        const paperRect = paperEl.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        
        // Get the main photo img (first img in container)
        const imgEl = container.querySelector('img');
        if (!imgEl) return;
        
        const destX = (containerRect.left - paperRect.left) * scale;
        const destY = (containerRect.top - paperRect.top) * scale;
        const imgW = imgEl.offsetWidth * scale;
        const imgH = imgEl.offsetHeight * scale;
        
        const spacing = calculateOptimalSpacing(layout.finalWidth, layout.finalHeight);
        
        // Calculate Y position below image
        let currentY = destY + imgH + (spacing.imageToText * scale);
        
        // ROW 1: [LOGO] [NAME] - Horizontal Layout (or centered if no logo)
        if (state.logoEnabled || (state.textEnabled && state.imageText)) {
            let currentX = destX;
            
            // Draw Logo on LEFT (only if enabled)
            if (state.logoEnabled && logoImage) {
                const logoSize = calculateLogoSize(state.paperSize, layout.finalWidth, layout.finalHeight);
                const logoW = logoSize.width * scale;
                const logoH = logoSize.height * scale;
                
                ctx.drawImage(logoImage, currentX, currentY, logoW, logoH);
                currentX += logoW + (5 * scale); // Gap after logo
            }
            
            // Draw Name (alignment depends on logo presence)
            if (state.textEnabled && state.imageText) {
                const nameFontSize = (state.nameFontSize || 12) * scale;
                ctx.font = `600 ${nameFontSize}px Outfit, sans-serif`;
                ctx.fillStyle = state.nameFontColor || '#000000';
                ctx.textBaseline = 'top';
                
                let nameYOffset = 0;
                let nameXOffset = 0;
                let displayText = state.imageText;
                let textWidth = ctx.measureText(displayText).width;
                let adjustedFontSize = nameFontSize;
                
                // CONDITIONAL: If logo is enabled, name is on the right (left-aligned)
                // If logo is NOT enabled, name is centered
                if (state.logoEnabled) {
                    ctx.textAlign = 'left';
                    
                    // CONDITIONAL A4 ADJUSTMENT: Move name down by 1px ONLY for A4 paper size
                    if (state.paperSize === 'a4') {
                        nameYOffset = 1 * scale;
                    }
                    
                    // CONDITIONAL 4x6 ADJUSTMENT: Move name down 1px and left 2px ONLY for 4x6 size
                    // ADDITIONAL: If Logo + Name + ID all present, add extra 1px left and 1px down
                    if (layout.finalWidth === 40 && layout.finalHeight === 60) {
                        if (state.logoEnabled && state.textEnabled && state.imageText && state.nationalIdText) {
                            // All three present: -2px (original) + -1px (additional) = -3px left, +1px (original) + +1px (additional) = +2px down
                            nameYOffset = 2 * scale;
                            nameXOffset = -3 * scale;
                        } else {
                            // Original 4x6 adjustment
                            nameYOffset = 1 * scale;
                            nameXOffset = -2 * scale;
                        }
                    }
                    
                    // Calculate available width for name
                    const availableWidth = (destX + imgW) - currentX;
                    
                    // FIX: Always display full name without truncation
                    // Reduce font size if needed to fit the full text
                    while (textWidth > availableWidth && adjustedFontSize > 5 * scale) {
                        adjustedFontSize -= 0.5 * scale;
                        ctx.font = `600 ${adjustedFontSize}px Outfit, sans-serif`;
                        textWidth = ctx.measureText(displayText).width;
                    }
                    
                    ctx.fillText(displayText, currentX + nameXOffset, currentY + nameYOffset);
                } else {
                    // No logo: center the name
                    ctx.textAlign = 'center';
                    const centerX = destX + (imgW / 2);
                    
                    // FIX: Always display full name without truncation
                    // Reduce font size if needed to fit the full text
                    const availableWidth = imgW * 0.95;
                    while (textWidth > availableWidth && adjustedFontSize > 5 * scale) {
                        adjustedFontSize -= 0.5 * scale;
                        ctx.font = `600 ${adjustedFontSize}px Outfit, sans-serif`;
                        textWidth = ctx.measureText(displayText).width;
                    }
                    
                    ctx.fillText(displayText, centerX, currentY);
                }
            }
            
            // Update Y position for next row
            const spacingAfterName = state.logoEnabled ? (spacing.textToText * scale) : (1 * scale);
            currentY += (state.nameFontSize || 12) * scale + spacingAfterName;
        }
        
        // ROW 2: [NATIONAL ID] - CENTERED (moved down by 1px, or 2px for 4x6, or additional for 4x6 with all elements)
        if (state.textEnabled && state.nationalIdText) {
            // Base position: 1px down for all sizes
            let idYOffset = 1 * scale;
            
            // CONDITIONAL 4x6 ADJUSTMENT: Additional 1px down (total 2px) ONLY for 4x6 size
            if (layout.finalWidth === 40 && layout.finalHeight === 60) {
                idYOffset = 2 * scale;
            }
            
            currentY += idYOffset;
            
            const idFontSize = (state.nationalIdFontSize || 10) * scale;
            ctx.font = `500 ${idFontSize}px Outfit, sans-serif`;
            ctx.fillStyle = state.nationalIdFontColor || '#000000';
            ctx.textAlign = 'center'; // CENTERED
            ctx.textBaseline = 'top';
            
            const centerX = destX + (imgW / 2);
            
            // ADDITIONAL 4x6 ADJUSTMENT: If Logo + Name + ID all present, move ID 1px left and 1.5px down
            let idXOffset = 0;
            let additionalYOffset = 0;
            if (layout.finalWidth === 40 && layout.finalHeight === 60 && state.logoEnabled && state.textEnabled && state.imageText && state.nationalIdText) {
                idXOffset = -1 * scale;
                additionalYOffset = 1.5 * scale;
            }
            
            let displayText = state.nationalIdText;
            let textWidth = ctx.measureText(displayText).width;
            
            // Check if text fits, if not truncate with ellipsis
            if (textWidth > imgW * 0.95) {
                while (textWidth > imgW * 0.95 && displayText.length > 0) {
                    displayText = displayText.slice(0, -1);
                    textWidth = ctx.measureText(displayText + '...').width;
                }
                displayText += '...';
            }
            
            ctx.fillText(displayText, centerX + idXOffset, currentY + additionalYOffset);
        }
    });

    console.log(`✅ Canvas rendered successfully: ${canvas.width}×${canvas.height}px (scale=${scale})`);
    return canvas;
}

/**
 * Fallback download method using toDataURL when Blob/createObjectURL fails.
 */
function fallbackDownload(canvas, filename, mimeType, quality) {
    try {
        const dataUrl = canvas.toDataURL(mimeType, quality);
        const link = document.createElement('a');
        link.download = filename;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        console.log('✅ Fallback download triggered via toDataURL.');
    } catch (fallbackErr) {
        console.error('❌ Fallback download also failed:', fallbackErr);
        alert('Export failed completely. Please try a different browser (Chrome or Edge recommended).');
    }
}

async function exportToPDF() {
    const pdfBtn = document.getElementById('save-pdf');
    const originalHTML = pdfBtn.innerHTML;

    try {
        // Pre-flight validation
        const check = validateBeforeExport();
        if (!check.ok) {
            alert(check.reason);
            return;
        }

        // Verify jsPDF is loaded
        if (!window.jspdf || !window.jspdf.jsPDF) {
            throw new Error('jsPDF library not loaded. Please check your internet connection and refresh the page.');
        }

        pdfBtn.innerHTML = '<i data-lucide="loader" class="spin"></i><span>Generating PDF...</span>';
        pdfBtn.disabled = true;
        lucide.createIcons();

        // Get base dimensions in mm
        let baseWidth, baseHeight;
        if (state.paperSize === 'a4') {
            baseWidth = 210; baseHeight = 297;
        } else if (state.paperSize === 'a5') {
            baseWidth = 148; baseHeight = 210;
        } else if (state.paperSize === 'a6') {
            baseWidth = 105; baseHeight = 148;
        } else {
            baseWidth = state.customWidth;
            baseHeight = state.customHeight;
        }
        
        // Apply orientation
        let paperWidthMm, paperHeightMm;
        if (state.orientation === 'landscape') {
            paperWidthMm = baseHeight;
            paperHeightMm = baseWidth;
        } else {
            paperWidthMm = baseWidth;
            paperHeightMm = baseHeight;
        }

        console.log(`📄 PDF Export: ${paperWidthMm}×${paperHeightMm}mm, orientation=${state.orientation}`);

        const canvas  = await renderPaperToCanvas(4);
        const imgData = canvas.toDataURL('image/png');   // lossless

        const { jsPDF } = window.jspdf;
        const orientation = paperWidthMm > paperHeightMm ? 'landscape' : 'portrait';
        const pdf = new jsPDF({
            orientation,
            unit: 'mm',
            format: [paperWidthMm, paperHeightMm],
            compress: false,
            precision: 16
        });

        pdf.addImage(imgData, 'PNG', 0, 0, paperWidthMm, paperHeightMm, undefined, 'NONE');

        const timestamp = new Date().toISOString().slice(0, 10);
        pdf.save(`snapprint_${state.paperSize}_${state.orientation}_${timestamp}.pdf`);

        console.log('✅ PDF exported successfully.');

    } catch (error) {
        console.error('❌ PDF Export Error:', error);
        alert(`PDF export failed:\n\n${error.message}\n\nCheck the browser console (F12) for more details.`);
    } finally {
        pdfBtn.innerHTML = originalHTML;
        pdfBtn.disabled = false;
        lucide.createIcons();
    }
}

async function savePaperAsImage(format) {
    const btn = format === 'png'
        ? document.getElementById('save-png')
        : document.getElementById('save-jpg');
    const originalHTML = btn.innerHTML;
    const formatLabel = format === 'jpeg' ? 'JPG' : 'PNG';

    try {
        // Pre-flight validation
        const check = validateBeforeExport();
        if (!check.ok) {
            alert(check.reason);
            return;
        }

        btn.innerHTML = `<i data-lucide="loader" class="spin"></i><span>Generating ${formatLabel}...</span>`;
        btn.disabled = true;
        lucide.createIcons();

        const canvas   = await renderPaperToCanvas(4);
        const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
        const quality  = format === 'jpeg' ? 1.0 : undefined;
        const timestamp = new Date().toISOString().slice(0, 10);
        const filename = `snapprint_${state.paperSize}_${state.orientation}_${timestamp}.${format === 'jpeg' ? 'jpg' : format}`;

        // Primary method: Blob + createObjectURL (best quality, works in all modern browsers)
        if (typeof canvas.toBlob === 'function') {
            canvas.toBlob((blob) => {
                if (!blob) {
                    console.warn('⚠️ toBlob returned null — falling back to toDataURL.');
                    fallbackDownload(canvas, filename, mimeType, quality);
                    return;
                }

                try {
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.download = filename;
                    link.href = url;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);

                    // Delay revoke so the browser has time to start the download
                    setTimeout(() => URL.revokeObjectURL(url), 5000);
                    console.log(`✅ ${formatLabel} exported successfully (${(blob.size / 1024 / 1024).toFixed(2)} MB).`);
                } catch (blobErr) {
                    console.warn('⚠️ Blob download failed:', blobErr);
                    fallbackDownload(canvas, filename, mimeType, quality);
                }
            }, mimeType, quality);
        } else {
            // Fallback for browsers that don't support toBlob
            console.warn('⚠️ canvas.toBlob not supported — using toDataURL fallback.');
            fallbackDownload(canvas, filename, mimeType, quality);
        }

    } catch (error) {
        console.error(`❌ ${formatLabel} Export Error:`, error);
        alert(`${formatLabel} export failed:\n\n${error.message}\n\nCheck the browser console (F12) for more details.`);
    } finally {
        btn.innerHTML = originalHTML;
        btn.disabled = false;
        lucide.createIcons();
    }
}

// Initialize
updatePaperPreview();
lucide.createIcons();
