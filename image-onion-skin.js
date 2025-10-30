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
                    transition: opacity 0.1s ease;
                }

                ::slotted(img:first-child) {
                    position: relative;
                    z-index: 1;
                }

                ::slotted(img:not(:first-child)) {
                    position: absolute;
                    top: 0;
                    left: 0;
                }

                .controls {
                    margin-top: 16px;
                    padding: 12px;
                    background: #f8f9fa;
                    border-radius: 8px;
                    border: 1px solid #e9ecef;
                    display: grid;
                    grid-template-columns: max-content 1fr auto;
                    gap: 12px;
                    align-items: center;
                }

                .slider-container {
                    display: contents;
                }

                .slider-label {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    font-size: 14px;
                    font-weight: 500;
                    color: #495057;
                    white-space: nowrap;
                }

                .slider {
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
                <!-- Dynamic sliders will be inserted here -->
            </div>
        `;

        this.shadowRoot.appendChild(template.content.cloneNode(true));
    }

    setupEventListeners() {
        // Listen for slotted content changes
        const slot = this.shadowRoot.querySelector('slot');
        slot.addEventListener('slotchange', () => {
            this.handleSlotChange();
        });
    }

    connectedCallback() {
        // Set initial setup after component is connected
        setTimeout(() => {
            this.handleSlotChange();
        }, 0);
    }

    setImageOpacity(imageIndex, opacity) {
        const images = this.querySelectorAll('img');
        if (images.length > imageIndex) {
            images[imageIndex].style.opacity = opacity;
        }
    }

    handleSlotChange() {
        const images = this.querySelectorAll('img');
        
        if (images.length < 2) {
            this.showError('Please provide at least two images');
            return;
        }

        this.clearError();
        this.setupImages();
    }

    setupImages() {
        const images = this.querySelectorAll('img');
        
        if (images.length >= 2) {
            // Wait for all images to load
            Promise.all(Array.from(images).map(img => this.imageLoaded(img)))
                .then(() => {
                    this.setupImagePositions();
                    this.createSliders();
                    this.matchImageDimensions();
                })
                .catch(() => {
                    this.showError('Failed to load one or more images');
                });
        }
    }

    setupImagePositions() {
        const images = this.querySelectorAll('img');
        
        images.forEach((img, index) => {
            if (index === 0) {
                // First image is the base layer
                img.style.position = 'relative';
                img.style.zIndex = '1';
            } else {
                // Overlay images
                img.style.position = 'absolute';
                img.style.top = '0';
                img.style.left = '0';
                img.style.zIndex = (index + 1).toString();
                img.style.opacity = '0.5'; // Default opacity
            }
        });
    }

    createSliders() {
        const images = this.querySelectorAll('img');
        const controlsContainer = this.shadowRoot.querySelector('.controls');
        
        // Clear existing sliders
        controlsContainer.innerHTML = '';
        
        // Create a slider for each overlay image (skip the first base image)
        for (let i = 1; i < images.length; i++) {
            const currentImage = images[i];
            
            // Check for custom layer name in data attribute
            const customName = currentImage.getAttribute('data-layer-name');
            
            // Determine label based on custom name or fallback to default logic
            let labelText;
            let ariaLabel;
            
            if (customName) {
                labelText = `${customName}:`;
                ariaLabel = `Adjust ${customName} opacity`;
            } else if (images.length === 2) {
                labelText = 'Opacity:';
                ariaLabel = 'Adjust image opacity';
            } else {
                labelText = `Layer ${i + 1}:`;
                ariaLabel = `Adjust layer ${i + 1} opacity`;
            }
            
            // Create individual elements for the grid
            const label = document.createElement('label');
            label.className = 'slider-label';
            label.textContent = labelText;
            
            const slider = document.createElement('input');
            slider.type = 'range';
            slider.className = 'slider';
            slider.min = '0';
            slider.max = '100';
            slider.value = '50';
            slider.dataset.imageIndex = i.toString();
            slider.setAttribute('aria-label', ariaLabel);
            
            const opacityValue = document.createElement('span');
            opacityValue.className = 'opacity-value';
            opacityValue.textContent = '50%';
            
            // Append all three elements directly to the grid container
            controlsContainer.appendChild(label);
            controlsContainer.appendChild(slider);
            controlsContainer.appendChild(opacityValue);
            
            slider.addEventListener('input', (e) => {
                const imageIndex = parseInt(e.target.dataset.imageIndex);
                const opacity = e.target.value / 100;
                this.setImageOpacity(imageIndex, opacity);
                opacityValue.textContent = `${e.target.value}%`;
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
        if (images.length >= 2) {
            const baseImage = images[0];
            const baseWidth = baseImage.offsetWidth;
            const baseHeight = baseImage.offsetHeight;
            
            // Make sure all overlay images match the base image dimensions
            for (let i = 1; i < images.length; i++) {
                images[i].style.width = `${baseWidth}px`;
                images[i].style.height = `${baseHeight}px`;
            }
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