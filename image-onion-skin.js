class ImageOnionSkin extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.setupTemplate();
        this.setupEventListeners();
    }

    setupTemplate() {
        const template = document.createElement('template');
        template.innerHTML = `
            <style>
                :host {
                    display: block;
                    position: relative;
                    width: fit-content;
                    max-width: 100%;
                }

                .container {
                    position: relative;
                    display: inline-block;
                    border-radius: 8px;
                    overflow: hidden;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                }

                .image-stack {
                    position: relative;
                    display: block;
                }

                ::slotted(img) {
                    display: block;
                    max-width: 100%;
                    height: auto;
                }

                ::slotted(img:first-child) {
                    position: relative;
                    z-index: 1;
                }

                ::slotted(img:nth-child(2)) {
                    position: absolute;
                    top: 0;
                    left: 0;
                    z-index: 2;
                    transition: opacity 0.1s ease;
                }

                .controls {
                    margin-top: 16px;
                    padding: 12px;
                    background: #f8f9fa;
                    border-radius: 8px;
                    border: 1px solid #e9ecef;
                }

                .slider-container {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .slider-label {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    font-size: 14px;
                    font-weight: 500;
                    color: #495057;
                    min-width: 70px;
                }

                .slider {
                    flex: 1;
                    height: 6px;
                    border-radius: 3px;
                    background: #dee2e6;
                    outline: none;
                    -webkit-appearance: none;
                    appearance: none;
                    cursor: pointer;
                }

                .slider::-webkit-slider-thumb {
                    -webkit-appearance: none;
                    appearance: none;
                    width: 20px;
                    height: 20px;
                    border-radius: 50%;
                    background: #007bff;
                    cursor: pointer;
                    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
                    transition: background-color 0.2s ease;
                }

                .slider::-webkit-slider-thumb:hover {
                    background: #0056b3;
                }

                .slider::-moz-range-thumb {
                    width: 20px;
                    height: 20px;
                    border-radius: 50%;
                    background: #007bff;
                    cursor: pointer;
                    border: none;
                    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
                    transition: background-color 0.2s ease;
                }

                .slider::-moz-range-thumb:hover {
                    background: #0056b3;
                }

                .opacity-value {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    font-size: 14px;
                    color: #6c757d;
                    min-width: 40px;
                    text-align: right;
                }

                .error {
                    padding: 12px;
                    background: #f8d7da;
                    color: #721c24;
                    border: 1px solid #f5c6cb;
                    border-radius: 4px;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    font-size: 14px;
                }
            </style>
            
            <div class="container">
                <div class="image-stack">
                    <slot></slot>
                </div>
            </div>
            
            <div class="controls">
                <div class="slider-container">
                    <label class="slider-label">Opacity:</label>
                    <input 
                        type="range" 
                        class="slider" 
                        min="0" 
                        max="100" 
                        value="50"
                        aria-label="Adjust top image opacity"
                    >
                    <span class="opacity-value">50%</span>
                </div>
            </div>
        `;

        this.shadowRoot.appendChild(template.content.cloneNode(true));
    }

    setupEventListeners() {
        const slider = this.shadowRoot.querySelector('.slider');
        const opacityValue = this.shadowRoot.querySelector('.opacity-value');

        slider.addEventListener('input', (e) => {
            const opacity = e.target.value / 100;
            this.setTopImageOpacity(opacity);
            opacityValue.textContent = `${e.target.value}%`;
        });

        // Listen for slotted content changes
        const slot = this.shadowRoot.querySelector('slot');
        slot.addEventListener('slotchange', () => {
            this.handleSlotChange();
        });
    }

    connectedCallback() {
        // Set initial opacity after component is connected
        setTimeout(() => {
            this.setTopImageOpacity(0.5);
            this.handleSlotChange();
        }, 0);
    }

    setTopImageOpacity(opacity) {
        const images = this.querySelectorAll('img');
        if (images.length >= 2) {
            images[1].style.opacity = opacity;
        }
    }

    handleSlotChange() {
        const images = this.querySelectorAll('img');
        
        if (images.length < 2) {
            this.showError('Please provide exactly two images');
            return;
        }

        if (images.length > 2) {
            this.showError('Please provide only two images');
            return;
        }

        this.clearError();
        this.setupImages();
    }

    setupImages() {
        const images = this.querySelectorAll('img');
        
        if (images.length === 2) {
            const [bottomImage, topImage] = images;
            
            // Ensure both images have loaded before setting up the overlay
            Promise.all([
                this.imageLoaded(bottomImage),
                this.imageLoaded(topImage)
            ]).then(() => {
                // Set initial opacity for the top image
                topImage.style.opacity = '0.5';
                
                // Match dimensions
                this.matchImageDimensions();
            }).catch(() => {
                this.showError('Failed to load one or more images');
            });
        }
    }

    imageLoaded(img) {
        return new Promise((resolve, reject) => {
            if (img.complete) {
                resolve();
            } else {
                img.onload = resolve;
                img.onerror = reject;
            }
        });
    }

    matchImageDimensions() {
        const images = this.querySelectorAll('img');
        if (images.length === 2) {
            const [bottomImage, topImage] = images;
            
            // Make sure both images have the same dimensions
            topImage.style.width = `${bottomImage.offsetWidth}px`;
            topImage.style.height = `${bottomImage.offsetHeight}px`;
        }
    }

    showError(message) {
        this.clearError();
        const container = this.shadowRoot.querySelector('.container');
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error';
        errorDiv.textContent = message;
        container.appendChild(errorDiv);
    }

    clearError() {
        const existingError = this.shadowRoot.querySelector('.error');
        if (existingError) {
            existingError.remove();
        }
    }
}

// Register the custom element
customElements.define('image-onion-skin', ImageOnionSkin);