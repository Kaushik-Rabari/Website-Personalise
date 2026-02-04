/** @odoo-module **/

import publicWidget from "@web/legacy/js/public/public_widget";
import { rpc } from '@web/core/network/rpc';
import { loadJS } from "@web/core/assets";

publicWidget.registry.WebsiteSale = publicWidget.registry.WebsiteSale.extend({
    storedInputs: {},  // Stores user inputs to retain on variant change

    events: Object.assign({}, publicWidget.registry.WebsiteSale.prototype.events, {
        'input .custom-text-color': '_onTextColorChange',
        "input .variant_custom_value": "OnInputCustomValue",
        "change [data-attribute_exclusions]": "_onChangeCombination",
        "change #font_family_selector": "ApplyFontToAllPreviews",
        'click form[action="/shop/cart/update"] .a-submit': '_onClickAddToCart',
        'click .product_detail_img': '_onImageClick',
        // 'click #ask_ai_btn': '_onAskAI',
    }),
    init: function () {
        loadJS('/website_product_personalisation/static/src/lib/textfill.js');
        this._super.apply(this, arguments);
        this.storedInputsProduct = {};
    },
    /**
     * Ai(Google-gamini, Dall-E) Integration for the user to get desired answer of their questions.
     */
    // async _onAskAI() {
    //     const input = this.el.querySelector(".ai-question");
    //     const output = this.el.querySelector(".ai-response");
    //     const question = input?.value?.trim();

    //     if (!question) {
    //         output.textContent = "Ask something creative...";
    //         return;
    //     }
    //     output.textContent = "Talking to the stars...";
    //     try {
    //         const result = await rpc("/gpt/gemini", { message : question });
    //         output.textContent = result.reply || "🤖 No reply from Gemini.";
    //     } catch (e) {
    //         output.textContent = "AI lost in the Googleverse.";
    //         console.error("Gemini error:", e);
    //     }
    // },

    /**
     * Ai (Stable Diffusion) Integration to generate image from user prompt.
     */
    // async _onAskStable_Diffusion() {
    //     const input = this.el.querySelector(".ai-question");
    //     const output = this.el.querySelector(".ai-response");
    //     const question = input?.value?.trim();
    //     console.log("input-output-question------", input, output, question)
        
    //     if (!question) {
    //         output.textContent = "Please enter a creative prompt...";
    //         return;
    //     }
    //     output.textContent = "Generating your masterpiece...";
        
    //     try {
    //         const result = await rpc("/stable-diffusion/generate-image", { message: question });
    //         console.log("Stable Diffusion response:", result);
    
    //         if (result.image_url && !result.error) {
    //             const base64 = result.image_url;
    //             output.innerHTML = `<img src="data:image/png;base64,${base64}" alt="Generated Image" style="max-width: 100%; height: auto;">`;
    //         } else {
    //             output.textContent = "Image generation failed.";
    //         }
    //     } catch (e) {
    //         output.textContent = "AI lost in the art realm.";
    //         console.error("Stable Diffusion error:", e);
    //     }
    // },
    

    /**
     * when clicking on image function will return the X and Y co-ordinates of the click locatiion.
     */
    _onImageClick(event) {
        event.stopPropagation();
        const imageWrapper = document.querySelector(".product_detail_img");
        const imageElement = imageWrapper.querySelector("img");
    
        if (!imageElement) {
            alert("No image found for click calculation.");
            return;
        }
    
        // Use offsetX/Y relative to the image
        const rect = imageElement.getBoundingClientRect();
    
        // Get the coordinates relative to the image
        const clickX = event.clientX - rect.left - 8;
        const clickY = event.clientY - rect.top - 16;
        // console.log("clickX-clickY---------", clickX.toFixed(2), "-", clickY.toFixed(2))
    
        // Also calculate as percentage if needed
        const percentX = (clickX / rect.width) * 100;
        const percentY = (clickY / rect.height) * 100;
        // const percentZ = percentX * percentY / 0.03;
        // console.log("percentX-percentY---------", percentX.toFixed(2), "-", percentY.toFixed(2))

        alert(`📍 Mouse Tip Click:\nLeft (X): ${percentX.toFixed(2)} %\nTop (Y): ${percentY.toFixed(2)} %`);
        alert(`📍 Mouse Tip Click:\nLeft (X): ${clickX} Px\nTop (Y): ${clickY} Px`);
    
        // Remove old marker
        document.querySelectorAll(".click-marker").forEach(e => e.remove());
    
        // Create new marker
        const marker = document.createElement("div");
        marker.textContent = "📍";
        marker.style.position = "absolute";
        marker.style.left = percentX.toFixed(2) + "%";
        marker.style.top = percentY.toFixed(2) + "%";
        // marker.style.transform = "translate(-50%, -75%)";
        marker.style.pointerEvents = "none";
        marker.classList.add("click-marker");
    
        // Ensure wrapper is relative
        imageWrapper.style.position = "relative";
        imageWrapper.appendChild(marker);
    },    

    /**
     * Safe override of Add to Cart
     */
    _onClickAddToCart: function (ev) {
        // var self = this;
        let imageElement = document.querySelector(".product_detail_img img");
        console.log("Found imageElement:", imageElement);

        let textElements = document.querySelectorAll(".custom-preview-text");

        if (!imageElement || textElements.length === 0) {
            alert("Product image or customization text missing!");
            return;
        }
    
        let img = new Image();
        img.crossOrigin = "anonymous";
        img.src = imageElement.currentSrc || imageElement.src;

        img.onload = () => {
            let canvas = document.createElement("canvas");
            let ctx = canvas.getContext("2d");
    
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            
            let imageRect = imageElement.getBoundingClientRect();

            // Convert screen coordinates to canvas space
            let scaleX = canvas.width / imageRect.width;
            let scaleY = canvas.height / imageRect.height;
    
            textElements.forEach((el) => {
                let text = el.textContent.trim();
                if (!text) return;

                let rect = el.getBoundingClientRect();

                let x = (rect.left - imageRect.left) * scaleX;
                let y = (rect.top - imageRect.top) * scaleY;
    
                // Extract inline font styles from the DOM (not CSS)
                let computed = window.getComputedStyle(el);
                let fontSizePx = parseFloat(computed.fontSize);
                let fontFamily = computed.fontFamily || 'Arial';
                let fontWeight = computed.fontWeight || 'normal';
                let color = computed.color || '#000000';
    
                let fontSizeCanvas = fontSizePx * scaleY;
                let yAdjusted = y + fontSizeCanvas * 0.78; // Push text downward
    
                // Convert RGB to HEX if needed (canvas prefers HEX for consistency)
                const rgbToHex = (rgb) => {
                    const result = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(rgb);
                    return result
                        ? "#" + result.slice(1).map(x => ('0' + parseInt(x).toString(16)).slice(-2)).join('')
                        : rgb;
                };
    
                ctx.font = `${fontWeight} ${fontSizeCanvas}px ${fontFamily}`;
                ctx.fillStyle = rgbToHex(color);
                ctx.textBaseline = 'middle';
                ctx.fillText(text, x, yAdjusted);
            });

            let imageData = canvas.toDataURL("image/png");
            let productId = document.querySelector('input[name="product_id"]')?.value || '';
            sessionStorage.setItem("customized_image_preview", imageData);
    
            // Post image to backend
            this._saveSaleOrderLineImage(imageData, productId);
        };

        img.onerror = () => {
            alert("Could not load base image.");
        };
    },

    /**
     *  Stores image base64 data in sale order line
     */
    _saveSaleOrderLineImage: async function (imageData, productId) {
        setTimeout(() => {
            rpc('/custom_image_save', {'image_data': imageData,'product_id': productId});
        }, 1500); 
    },

    /**
     * Stores user inputs before changing variants.
     */
    _storeLiveInputs: function (combination) {
        this.storedInputsProduct = {...combination.custom_input_style}; // stored inputs value
        this.storedInputs = {}; // Reset stored inputs
        document.querySelectorAll(".variant_custom_value").forEach((input) => {
            let inputName = input.getAttribute("data-attribute_value_name");
            if (inputName) {
                this.storedInputs[inputName] = input.value;
            }
        });

        // Store color picker value
        const colorInput = document.querySelector(".custom-text-color");
        if (colorInput) {
            this.storedInputs["_custom_text_color"] = colorInput.value;
        }
    },

    /**
     * Restores stored user inputs after variant change.
     */
    _restoreLiveInputs: function () {
        document.querySelectorAll(".variant_custom_value").forEach((input) => {
            let inputName = input.getAttribute("data-attribute_value_name");
            if (inputName && this.storedInputs.hasOwnProperty(inputName)) {
                input.value = this.storedInputs[inputName];

                // Simulate user input to update live preview
                this.OnInputCustomValue({ target: input });
            }
        });

        // Restore color
        const colorInput = document.querySelector(".custom-text-color");
        if (colorInput && this.storedInputs.hasOwnProperty("_custom_text_color")) {
            colorInput.value = this.storedInputs["_custom_text_color"];
            console.log("colorInput.value>>>>>>>", colorInput.value)

            // Apply color to preview text
            document.querySelectorAll("div[id^='customText_']").forEach((div) => {
                div.style.color = colorInput.value;
                console.log("div.style.color>>>>>>>", div.style.color)
            });
        }
    },

    getResponsiveFontSize: function (attributeName = null) {
        const width = window.innerWidth;
        const height = window.innerHeight;

        // Very small phones 
        if (width <= 480 || height <= 480) {
            return 16;
        }
        // Small phones
        if ((width <= 640 && height <= 400) || (height <= 640 && width <= 400)) {
            return 20;
        }
        // Medium phones to small tablets
        if ((width >= 600 && width <= 800) && (height >= 800 && height <= 1280)) {
            return 21;
        }
        // Tablets and small laptops
        if ((width >= 768 && width <= 1024) || (height >= 1024 && height <= 1368)) {
            return 18;
        }
        // Final fallback → return backend-configured font size
        if (attributeName && this.storedInputsProduct?.[attributeName]?.font_size) {
            const size = parseInt(this.storedInputsProduct[attributeName].font_size);
            if (!isNaN(size)) {
                console.log("Using backend font size as fallback:", size);
                return size;
            } else {
                console.warn("Invalid backend font size for", attributeName, "→", this.storedInputsProduct[attributeName].font_size);
            }
        } else {
            console.warn("No backend font size found for:", attributeName);
        }

        // If nothing is found at all (backend missing), fallback to safe value (optional)
        console.warn("No font size matched. Using safe default: 18");
        return 23;
    },

    /**
     * Updates live preview text dynamically as user types.
     */
    OnInputCustomValue: async function (ev) {
        var self = this;
        let inputField = ev.target;
        let inputValue = inputField.value;
        let attributeName = inputField.dataset.attribute_value_name;
    
        // Fetch max_char from backend config
        const maxChars = parseInt(self.storedInputsProduct?.[attributeName]?.max_char);
        console.log(`Max characters allowed for "${attributeName}" =`, maxChars);

        
        // Set max character limit
        // const maxChars = 25;
        if (inputValue.length > maxChars) {
            inputValue = inputValue.substring(0, maxChars);
            inputField.value = inputValue;
            console.warn(`Character limit exceeded. Trimmed to ${maxChars} chars.`);
        }

        if (!attributeName) return;
    
        let liveTextElement = document.querySelector(`#customText_${attributeName}`);
        let imageWrapper = document.getElementById("image_wrapper");
    
        if (liveTextElement && imageWrapper) {
            // liveTextElement.children[0].textContent = inputValue;
            liveTextElement.textContent = inputValue;

            var leftPercent = self?.storedInputsProduct[attributeName]?.left + 2;
            var topPercent = self?.storedInputsProduct[attributeName]?.top;

            liveTextElement.style.left = `${leftPercent}%`;
            liveTextElement.style.top = `${topPercent}%`;
            liveTextElement.style.color = self.storedInputsProduct?.[attributeName]?.font_color || "#FF0000";

            const wrapperWidth = imageWrapper.offsetWidth;
            const wrapperHeight = imageWrapper.offsetHeight;

            const pixelLeft = (leftPercent / 100) * wrapperWidth;
            const pixelTop = (topPercent / 100) * wrapperHeight;

            // Apply responsive font size
            const maxFont = self.getResponsiveFontSize(attributeName);
            console.log("Responsive Font Size:", maxFont);
            $(liveTextElement).css('font-size', `${maxFont}px`);

            if ($(liveTextElement).length > 0 && typeof $.fn.textfill === 'function') {
                $(liveTextElement).textfill({
                    maxFontPixels: maxFont,
                    minFontPixels: 3,
                    explicitWidth: pixelLeft,
                    explicitHeight: pixelTop / 5,
                });
            }

            let fontSelector = document.getElementById("font_family_selector");
            if (fontSelector) {
                liveTextElement.style.fontFamily = fontSelector.value;
            }
        } else {
            if (!liveTextElement) {
                console.warn(`[Live Preview Missing] Element #customText_${attributeName} not found`);
            }
            if (!imageWrapper) {
                console.warn(`[Live Preview Missing] #image_wrapper not found`);
            }
        }
        console.log("\n\n")
    },

    /**
     * Applies the selected font to all preview elements, even if they already contain text.
     */
    ApplyFontToAllPreviews: function () {
        const fontSelector = document.getElementById("font_family_selector");
        if (!fontSelector) return;

        const selectedFont = fontSelector.value;

        document.querySelectorAll("div[id^='customText_']").forEach((div) => {
            div.style.fontFamily = selectedFont;
        });
    },

    _onTextColorChange(ev) {
        const color = ev.currentTarget.value;
        document.querySelectorAll("div[id^='customText_']").forEach((div) => {
            div.style.color = color;
        });
    },

    /**
     * Handles variant selection, applies styling, and restores previous inputs.
     */
    _onChangeCombination: function (ev, $parent, combination) {
        this._storeLiveInputs(combination);  // Save inputs before variant change
        const res = this._super.apply(this, arguments); // Odoo base behavior
        const attributes = combination.custom_input_style || {};
        console.log("🔍 custom_input_style received:", attributes);

        // Show/hide attribute rows in the table
        document.querySelectorAll("#product_attributes_simple tr").forEach(row => {
            const labelSpan = row.querySelector("td span:first-child");
            const attrLabel = labelSpan?.innerText?.trim();

            if (attrLabel) {
                const shouldShow = Object.keys(attributes).includes(attrLabel);
                row.classList.toggle("d-none", !shouldShow);
            }
        });

        // Apply styles to the live preview text divs
        for (const [attrName, styleData] of Object.entries(attributes)) {
            this.applyStyles(`customText_${attrName}`, styleData);
        }

        this.toggleAttributeVisibility(combination);
        this._restoreLiveInputs();  // Restore inputs after variant change

        return res;
    },

    /**
     * Applies styles dynamically to the live preview.
     */
    applyStyles: function (elementId, attrData) {
        let element = document.getElementById(elementId)
        if (!element || !attrData) return;

        const attributeName = elementId.replace("customText_", "");
        const responsiveFontSize = this.getResponsiveFontSize(attributeName);

        // convert to "% / px" as per requirments
        Object.assign(element.style, {
            top: attrData.top ? `${attrData.top}%` : "",
            left: attrData.left ? `${attrData.left}%` : "",
            color: attrData.font_color || "",
            fontSize: `${responsiveFontSize}px`,  // Unified responsive font
            // fontSize: attrData.font_size ? `${attrData.font_size}px` : "",
        });
    },

    /**
     * Toggles the visibility of elements based on attributes.
     */
    toggleAttributeVisibility: function (combination) {
        let hasVisibleFreeText = false;
        const isCustomised = combination.is_customised === true;
        console.log("\n\nCombination: ", combination, "\n\n");
        document.querySelectorAll('.variant_attribute').forEach(function (attributeElement) {
            let attributeName = attributeElement.getAttribute('data-attribute_name');
            let attrs_elem = attributeElement.getElementsByClassName('form-group mb-4')
            let isFreeText = !!attributeElement.querySelector('.variant_custom_value'); // Check if it's a Free Text field
            let customAttr = combination.custom_input_style ? combination.custom_input_style[attributeName] : null;

            if (!isFreeText) {
                return; // Skip non-Free Text fields
            }
            if (!customAttr) {
                attributeElement.classList.add('d-none'); // Hide only if the Free Text field is not available
            } else {
                attributeElement.classList.remove('d-none'); // Show if the attribute is present in the variant
                hasVisibleFreeText = true;
            }
        });

        // Only show the font selector, color picker and AI prompt if the base product template is customised[True]
        const fontSelector = document.querySelector("#font_family_dropdown");
        const colorPicker = document.querySelector("#font_color_picker");
        // const AIPrompt = document.querySelector("#ai_chat_box");

        if (fontSelector && colorPicker) {
            const shouldShow = isCustomised && hasVisibleFreeText;
            console.log('Font Selector Display:', shouldShow ? 'block' : 'none');
            fontSelector.style.display = shouldShow ? 'block' : 'none';
            colorPicker.style.display = shouldShow ? 'block' : 'none';
            // AIPrompt.style.display = shouldShow ? 'block' : 'none';
        }
    },
});
