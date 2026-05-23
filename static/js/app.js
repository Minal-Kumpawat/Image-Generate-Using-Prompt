// State Management
const state = {
    apiKey: localStorage.getItem('openai_api_key') || '',
    history: [],
    loadingInterval: null,
    loadingPhrases: [
        { title: "Analyzing Prompt...", desc: "Deconstructing language semantic tokens..." },
        { title: "Contacting OpenAI...", desc: "Securing connection to creative DALL-E nodes..." },
        { title: "Generating Concept...", desc: "Synthesizing color spectrums and lighting..." },
        { title: "Polishing Pixels...", desc: "Finalizing geometry details and rendering depth..." },
        { title: "Downloading Artwork...", desc: "Securing image data into local persistent storage..." },
        { title: "Finishing Touches...", desc: "Updating gallery studio index..." }
    ]
};

// DOM Elements
const elements = {
    // Header
    apiKeyStatus: document.getElementById('api-key-status'),
    
    // Form & Controls
    form: document.getElementById('generator-form'),
    promptInput: document.getElementById('prompt-input'),
    charCounter: document.querySelector('.char-count'),
    chips: document.querySelectorAll('.chip'),
    sizeOptionsContainer: document.getElementById('size-options-container'),
    advancedToggle: document.getElementById('advanced-toggle'),
    advancedBody: document.getElementById('advanced-settings-body'),
    toggleIcon: document.querySelector('.toggle-icon'),
    generateBtn: document.getElementById('generate-btn'),
    
    // Canvas Workspace
    placeholderState: document.getElementById('placeholder-state'),
    loadingState: document.getElementById('loading-state'),
    loadingTitle: document.getElementById('loading-title'),
    loadingSubtitle: document.getElementById('loading-subtitle'),
    resultState: document.getElementById('result-state'),
    generatedImage: document.getElementById('generated-image'),
    activeImageActions: document.getElementById('active-image-actions'),
    actionDownload: document.getElementById('action-download'),
    actionCopyPrompt: document.getElementById('action-copy-prompt'),
    revisedPromptPanel: document.getElementById('revised-prompt-panel'),
    revisedPromptText: document.getElementById('revised-prompt-text'),
    copyRevisedBtn: document.getElementById('copy-revised-btn'),
    
    // Gallery
    historyGallery: document.getElementById('history-gallery'),
    galleryCount: document.getElementById('gallery-count'),
    galleryEmptyState: document.getElementById('gallery-empty-state'),
    
    // Modals
    apiModal: document.getElementById('api-modal'),
    closeModalBtn: document.getElementById('close-modal'),
    modalKeyInput: document.getElementById('modal-key-input'),
    toggleKeyVisibility: document.getElementById('toggle-key-visibility'),
    eyeIcon: document.getElementById('eye-icon'),
    saveApiKeyBtn: document.getElementById('save-api-key'),
    clearApiKeyBtn: document.getElementById('clear-api-key'),
    
    // Lightbox
    lightboxModal: document.getElementById('lightbox-modal'),
    closeLightboxBtn: document.getElementById('close-lightbox'),
    lightboxImg: document.getElementById('lightbox-img'),
    lightboxPrompt: document.getElementById('lightbox-prompt'),
    lightboxRevised: document.getElementById('lightbox-revised'),
    lightboxRevisedSection: document.getElementById('lightbox-revised-section'),
    lightboxModel: document.getElementById('lightbox-model'),
    lightboxSize: document.getElementById('lightbox-size'),
    lightboxDate: document.getElementById('lightbox-date'),
    lightboxDownload: document.getElementById('lightbox-download'),
    lightboxDelete: document.getElementById('lightbox-delete')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initApiKeyUI();
    initEventListeners();
    fetchHistory();
});

// 1. API Key Setup Functions
function initApiKeyUI() {
    updateApiKeyStatusPill();
}

function updateApiKeyStatusPill() {
    const dot = elements.apiKeyStatus.querySelector('.status-dot');
    const label = elements.apiKeyStatus.querySelector('span');
    
    if (state.apiKey) {
        dot.className = "status-dot status-online";
        label.innerText = "Key Configured";
        elements.apiKeyStatus.style.borderColor = "rgba(16, 185, 129, 0.3)";
    } else {
        dot.className = "status-dot status-offline";
        label.innerText = "Set OpenAI API Key";
        elements.apiKeyStatus.style.borderColor = "var(--glass-border)";
    }
}

// 2. Event Listeners Setup
function initEventListeners() {
    // API Modal Handlers
    elements.apiKeyStatus.addEventListener('click', openApiModal);
    elements.closeModalBtn.addEventListener('click', closeApiModal);
    elements.saveApiKeyBtn.addEventListener('click', saveApiKey);
    elements.clearApiKeyBtn.addEventListener('click', clearApiKey);
    
    elements.toggleKeyVisibility.addEventListener('click', () => {
        const isPassword = elements.modalKeyInput.type === 'password';
        elements.modalKeyInput.type = isPassword ? 'text' : 'password';
        elements.eyeIcon.setAttribute('data-lucide', isPassword ? 'eye-off' : 'eye');
        lucide.createIcons();
    });
    
    // Prompt Textarea Handlers
    elements.promptInput.addEventListener('input', (e) => {
        const len = e.target.value.length;
        elements.charCounter.innerText = `${len}/1000`;
    });
    
    // Suggestion Chips
    elements.chips.forEach(chip => {
        chip.addEventListener('click', () => {
            elements.promptInput.value = chip.dataset.prompt;
            elements.promptInput.dispatchEvent(new Event('input'));
            // Visual feedback
            chip.style.transform = "scale(0.95)";
            setTimeout(() => chip.style.transform = "", 150);
        });
    });
    
    // Model Selection Interactions
    document.querySelectorAll('input[name="model"]').forEach(radio => {
        radio.addEventListener('change', handleModelChange);
    });
    
    // Advanced Panel Toggle
    elements.advancedToggle.addEventListener('click', () => {
        elements.advancedBody.classList.toggle('expanded');
        elements.toggleIcon.classList.toggle('rotated');
    });

    // Form Submission
    elements.form.addEventListener('submit', handleGenerationSubmit);
    
    // Copy Buttons
    elements.copyRevisedBtn.addEventListener('click', () => copyToClipboard(elements.revisedPromptText.innerText, "Revised prompt copied!"));
    elements.actionCopyPrompt.addEventListener('click', () => copyToClipboard(elements.promptInput.value, "Prompt copied!"));
    
    // Lightbox Controls
    elements.closeLightboxBtn.addEventListener('click', closeLightbox);
    
    // Close modals on clicking overlay background
    elements.apiModal.addEventListener('click', (e) => { if(e.target === elements.apiModal) closeApiModal(); });
    elements.lightboxModal.addEventListener('click', (e) => { if(e.target === elements.lightboxModal) closeLightbox(); });
}

// 3. Dynamic Model Settings Toggle
function handleModelChange() {
    const selectedModel = document.querySelector('input[name="model"]:checked').value;
    
    if (selectedModel === "dall-e-3") {
        // Restore standard DALL-E 3 settings
        elements.sizeOptionsContainer.innerHTML = `
            <div class="size-option-wrapper d3-size">
                <input type="radio" name="size" id="size-1-1" value="1024x1024" checked>
                <label for="size-1-1" class="size-card">
                    <i data-lucide="square" class="size-icon"></i>
                    <span class="size-label">1:1 Square</span>
                    <span class="size-val">1024 x 1024</span>
                </label>
            </div>
            <div class="size-option-wrapper d3-size">
                <input type="radio" name="size" id="size-9-16" value="1024x1792">
                <label for="size-9-16" class="size-card">
                    <i data-lucide="smartphone" class="size-icon"></i>
                    <span class="size-label">9:16 Portrait</span>
                    <span class="size-val">1024 x 1792</span>
                </label>
            </div>
            <div class="size-option-wrapper d3-size">
                <input type="radio" name="size" id="size-16-9" value="1792x1024">
                <label for="size-16-9" class="size-card">
                    <i data-lucide="monitor" class="size-icon"></i>
                    <span class="size-label">16:9 Landscape</span>
                    <span class="size-val">1792 x 1024</span>
                </label>
            </div>
        `;
        // Show advanced details (Quality / Style)
        elements.advancedToggle.style.pointerEvents = "auto";
        elements.advancedToggle.style.opacity = "1";
    } else if (selectedModel.startsWith("gpt-image")) {
        // gpt-image models support standard aspect ratios or 1024x1024
        elements.sizeOptionsContainer.innerHTML = `
            <div class="size-option-wrapper">
                <input type="radio" name="size" id="size-1-1" value="1024x1024" checked>
                <label for="size-1-1" class="size-card">
                    <i data-lucide="square" class="size-icon"></i>
                    <span class="size-label">1:1 Square</span>
                    <span class="size-val">1024 x 1024</span>
                </label>
            </div>
            <div class="size-option-wrapper">
                <input type="radio" name="size" id="size-9-16" value="1024x1792">
                <label for="size-9-16" class="size-card">
                    <i data-lucide="smartphone" class="size-icon"></i>
                    <span class="size-label">9:16 Portrait</span>
                    <span class="size-val">1024 x 1792</span>
                </label>
            </div>
            <div class="size-option-wrapper">
                <input type="radio" name="size" id="size-16-9" value="1792x1024">
                <label for="size-16-9" class="size-card">
                    <i data-lucide="monitor" class="size-icon"></i>
                    <span class="size-label">16:9 Landscape</span>
                    <span class="size-val">1792 x 1024</span>
                </label>
            </div>
        `;
        // Collapse and disable advanced details (Quality / Style are not supported)
        elements.advancedBody.classList.remove('expanded');
        elements.toggleIcon.classList.remove('rotated');
        elements.advancedToggle.style.pointerEvents = "none";
        elements.advancedToggle.style.opacity = "0.4";
    } else {
        // Render DALL-E 2 Square Sizes only
        elements.sizeOptionsContainer.innerHTML = `
            <div class="size-option-wrapper d2-size">
                <input type="radio" name="size" id="size-d2-1024" value="1024x1024" checked>
                <label for="size-d2-1024" class="size-card">
                    <i data-lucide="square" class="size-icon"></i>
                    <span class="size-label">Square (Standard)</span>
                    <span class="size-val">1024 x 1024</span>
                </label>
            </div>
            <div class="size-option-wrapper d2-size">
                <input type="radio" name="size" id="size-d2-512" value="512x512">
                <label for="size-d2-512" class="size-card">
                    <i data-lucide="square" class="size-icon"></i>
                    <span class="size-label">Square (Medium)</span>
                    <span class="size-val">512 x 512</span>
                </label>
            </div>
            <div class="size-option-wrapper d2-size">
                <input type="radio" name="size" id="size-d2-256" value="256x256">
                <label for="size-d2-256" class="size-card">
                    <i data-lucide="square" class="size-icon"></i>
                    <span class="size-label">Square (Small)</span>
                    <span class="size-val">256 x 256</span>
                </label>
            </div>
        `;
        // Collapse and disable advanced details
        elements.advancedBody.classList.remove('expanded');
        elements.toggleIcon.classList.remove('rotated');
        elements.advancedToggle.style.pointerEvents = "none";
        elements.advancedToggle.style.opacity = "0.4";
    }
    lucide.createIcons();
}

// 4. Modal Core Logic
function openApiModal() {
    elements.modalKeyInput.value = state.apiKey;
    elements.apiModal.classList.add('active');
}

function closeApiModal() {
    elements.apiModal.classList.remove('active');
}

function saveApiKey() {
    const key = elements.modalKeyInput.value.trim();
    if (key === '') {
        alert("Please enter a valid API key, or click Clear Key to remove it.");
        return;
    }
    
    if (!key.startsWith('sk-')) {
        if (!confirm("This key doesn't seem to start with 'sk-'. Do you want to save it anyway?")) {
            return;
        }
    }
    
    state.apiKey = key;
    localStorage.setItem('openai_api_key', key);
    updateApiKeyStatusPill();
    closeApiModal();
}

function clearApiKey() {
    state.apiKey = '';
    localStorage.removeItem('openai_api_key');
    elements.modalKeyInput.value = '';
    updateApiKeyStatusPill();
    closeApiModal();
}

// 5. Image Generation API Execution
async function handleGenerationSubmit(e) {
    e.preventDefault();
    
    // Verify API Key existence
    if (!state.apiKey) {
        openApiModal();
        alert("An OpenAI API key is required. Please save your API Key in the settings pop-up before generating artwork.");
        return;
    }

    // Extract Form values
    const prompt = elements.promptInput.value.trim();
    const model = document.querySelector('input[name="model"]:checked').value;
    const size = document.querySelector('input[name="size"]:checked').value;
    
    // Quality & Style (dall-e-3 only)
    let quality = "standard";
    let style = "vivid";
    if (model === "dall-e-3") {
        quality = document.querySelector('input[name="quality"]:checked').value;
        style = document.querySelector('input[name="style"]:checked').value;
    }

    // Set UI Loading state
    toggleGenerationLoading(true);

    try {
        const response = await fetch('/api/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-OpenAI-Key': state.apiKey
            },
            body: JSON.stringify({ prompt, model, size, quality, style })
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.detail || "API Generation failed.");
        }

        const data = await response.json();
        
        // Show output canvas image
        renderGeneratedOutput(data);
        
        // Refresh Gallery studio
        await fetchHistory();

    } catch (err) {
        console.error(err);
        alert(`Failed to Generate Artwork:\n${err.message}`);
        toggleGenerationLoading(false);
    }
}

// 6. UI Workspace States toggling
function toggleGenerationLoading(isLoading) {
    if (isLoading) {
        // Disable Controls
        elements.generateBtn.disabled = true;
        elements.generateBtn.classList.add('loading-btn');
        
        // Clear old states
        elements.placeholderState.style.display = 'none';
        elements.resultState.style.display = 'none';
        elements.activeImageActions.style.display = 'none';
        elements.revisedPromptPanel.style.display = 'none';
        
        // Active spinner loader
        elements.loadingState.style.display = 'flex';
        
        // Rotate text cues
        let index = 0;
        elements.loadingTitle.innerText = state.loadingPhrases[0].title;
        elements.loadingSubtitle.innerText = state.loadingPhrases[0].desc;
        
        state.loadingInterval = setInterval(() => {
            index = (index + 1) % state.loadingPhrases.length;
            elements.loadingTitle.innerText = state.loadingPhrases[index].title;
            elements.loadingSubtitle.innerText = state.loadingPhrases[index].desc;
        }, 3200);

    } else {
        // Stop text rotation
        clearInterval(state.loadingInterval);
        
        // Re-enable controls
        elements.generateBtn.disabled = false;
        elements.generateBtn.classList.remove('loading-btn');
        
        // Restore empty placeholder if not successful
        elements.loadingState.style.display = 'none';
    }
}

function renderGeneratedOutput(record) {
    // Stop Loading State
    clearInterval(state.loadingInterval);
    elements.loadingState.style.display = 'none';
    elements.generateBtn.disabled = false;
    elements.generateBtn.classList.remove('loading-btn');
    
    // Set active workspace image src
    elements.generatedImage.src = record.image_url;
    elements.resultState.style.display = 'flex';
    
    // Setup Action pills
    elements.activeImageActions.style.display = 'flex';
    elements.actionDownload.onclick = () => downloadImage(record.image_url, `${record.id}.png`);
    
    // DALL-E 3 Revised prompt rendering
    if (record.model === "dall-e-3" && record.revised_prompt) {
        elements.revisedPromptText.innerText = record.revised_prompt;
        elements.revisedPromptPanel.style.display = 'block';
    } else {
        elements.revisedPromptPanel.style.display = 'none';
    }
}

// 7. Gallery CRUD Interactions
async function fetchHistory() {
    try {
        const response = await fetch('/api/history');
        if (!response.ok) throw new Error("Failed to load history");
        
        state.history = await response.json();
        renderGallery();
        
    } catch (err) {
        console.error("Error fetching history:", err);
    }
}

function renderGallery() {
    // Count label update
    elements.galleryCount.innerText = `${state.history.length} item${state.history.length === 1 ? '' : 's'}`;
    
    if (state.history.length === 0) {
        elements.historyGallery.style.display = 'none';
        elements.galleryEmptyState.style.display = 'flex';
        return;
    }
    
    elements.galleryEmptyState.style.display = 'none';
    elements.historyGallery.style.display = 'grid';
    
    elements.historyGallery.innerHTML = state.history.map(item => `
        <div class="gallery-card glass-panel-inner" onclick="openLightbox('${item.id}')">
            <img src="${item.image_url}" alt="AI generated thumbnail" loading="lazy">
            <div class="card-overlay">
                <p class="card-overlay-prompt">${escapeHTML(item.prompt)}</p>
                <div class="card-overlay-meta">
                    <span>${item.model.toUpperCase()}</span>
                    <button class="card-delete-btn" onclick="handleCardDelete(event, '${item.id}')" title="Delete Artwork">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
    
    lucide.createIcons();
}

async function handleCardDelete(e, id) {
    e.stopPropagation(); // Stop clicking card from launching lightbox
    
    if (!confirm("Are you sure you want to permanently delete this artwork? This removes the cached file from disk as well.")) {
        return;
    }
    
    try {
        const response = await fetch(`/api/history/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error("Deletion request failed.");
        
        // Remove from UI state
        state.history = state.history.filter(item => item.id !== id);
        renderGallery();
        
        // If the deleted image is currently in the Canvas workspace, reset it
        const currentSrc = elements.generatedImage.getAttribute('src');
        if (currentSrc && currentSrc.includes(id)) {
            resetWorkspaceCanvas();
        }
    } catch (err) {
        alert(`Failed to delete record: ${err.message}`);
    }
}

function resetWorkspaceCanvas() {
    elements.resultState.style.display = 'none';
    elements.activeImageActions.style.display = 'none';
    elements.revisedPromptPanel.style.display = 'none';
    elements.placeholderState.style.display = 'flex';
}

// 8. Lightbox Zoom Logic
function openLightbox(id) {
    const item = state.history.find(x => x.id === id);
    if (!item) return;
    
    elements.lightboxImg.src = item.image_url;
    elements.lightboxPrompt.innerText = item.prompt;
    
    if (item.model === "dall-e-3" && item.revised_prompt) {
        elements.lightboxRevised.innerText = item.revised_prompt;
        elements.lightboxRevisedSection.style.display = 'block';
    } else {
        elements.lightboxRevisedSection.style.display = 'none';
    }
    
    elements.lightboxModel.innerText = item.model.toUpperCase();
    elements.lightboxSize.innerText = item.size;
    elements.lightboxDate.innerText = new Date(item.created_at).toLocaleString();
    
    // Button hooks
    elements.lightboxDownload.onclick = () => downloadImage(item.image_url, `${item.id}.png`);
    elements.lightboxDelete.onclick = (e) => {
        closeLightbox();
        handleCardDelete(e, item.id);
    };
    
    elements.lightboxModal.classList.add('active');
}

function closeLightbox() {
    elements.lightboxModal.classList.remove('active');
}

// 9. Auxiliary Helpers
function copyToClipboard(text, successMsg) {
    navigator.clipboard.writeText(text).then(() => {
        alert(successMsg);
    }).catch(err => {
        console.error("Failed to copy text:", err);
    });
}

function downloadImage(url, filename) {
    // Generate anchor trigger
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
