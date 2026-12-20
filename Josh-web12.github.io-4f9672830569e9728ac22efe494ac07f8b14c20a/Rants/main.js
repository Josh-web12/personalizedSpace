const STORAGE_KEY = "hereComeAThoughtCustomEntriesV1";
const DELETED_STATIC_KEY = "hereComeAThoughtDeletedStaticV1";
const DELETE_PASSWORD = "Passwordis13579!";
const IMG_TOKEN_REGEX = /(\[\[img:([a-zA-Z0-9_-]+)\]\])/g;

function loadJsonArray(key) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
        return [];
    }
}

function saveJsonArray(key, arr) {
    try {
        localStorage.setItem(key, JSON.stringify(arr));
    } catch (err) {
        // Ignore storage quota or privacy mode errors
    }
}

function loadSavedEntries() {
    return loadJsonArray(STORAGE_KEY);
}

function saveEntries(entries) {
    saveJsonArray(STORAGE_KEY, entries);
}

function loadDeletedStaticIds() {
    return loadJsonArray(DELETED_STATIC_KEY);
}

function saveDeletedStaticIds(ids) {
    saveJsonArray(DELETED_STATIC_KEY, ids);
}

function getTextSignature(el) {
    return (el.textContent || "").replace(/\s+/g, " ").trim();
}

function readFileAsCompressedDataUrl(file, maxDim = 1100, quality = 0.84) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Failed to read image file."));
        reader.onload = () => {
            const rawUrl = String(reader.result || "");
            const img = new Image();
            img.onload = () => {
                let { width, height } = img;
                if (width > maxDim || height > maxDim) {
                    if (width >= height) {
                        height = Math.round((height * maxDim) / width);
                        width = maxDim;
                    } else {
                        width = Math.round((width * maxDim) / height);
                        height = maxDim;
                    }
                }
                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext("2d");
                if (!ctx) {
                    resolve(rawUrl);
                    return;
                }
                ctx.drawImage(img, 0, 0, width, height);
                const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
                try {
                    const compressed = mime === "image/png"
                        ? canvas.toDataURL("image/png")
                        : canvas.toDataURL("image/jpeg", quality);
                    resolve(compressed.length < rawUrl.length ? compressed : rawUrl);
                } catch (err) {
                    resolve(rawUrl);
                }
            };
            img.onerror = () => resolve(rawUrl);
            img.src = rawUrl;
        };
        reader.readAsDataURL(file);
    });
}

function decorateExistingStaticEntries(container) {
    const deletedStatic = new Set(loadDeletedStaticIds());
    const boxes = Array.from(container.querySelectorAll(".content-boxes"));

    boxes.forEach((box, boxIdx) => {
        const h1 = box.querySelector("h1");
        const dateText = h1 ? h1.textContent.trim() : `box-${boxIdx}`;

        const children = Array.from(box.children).filter(
            (el) => el.tagName !== "H1" && !el.classList.contains("box-delete-btn")
        );

        children.forEach((el, itemIdx) => {
            if (el.dataset.customEntryId) return;
            const staticId = `static::${boxIdx}::${itemIdx}::${dateText}::${getTextSignature(el).slice(0, 48)}`;
            el.dataset.staticEntryId = staticId;
            if (deletedStatic.has(staticId)) {
                el.remove();
            }
        });

        cleanupEmptyBoxIfNeeded(box);
    });
}

function cleanupEmptyBoxIfNeeded(box) {
    if (!box || !box.parentElement) return;
    const hasHeading = Boolean(box.querySelector("h1"));
    const remainingEntries = Array.from(box.children).filter(
        (el) => el.tagName !== "H1" && !el.classList.contains("box-delete-btn")
    );
    if (hasHeading && remainingEntries.length === 0) {
        box.remove();
    }
}

function appendFormattedTextWithImages(parentEl, rawText, imagesMap = {}) {
    const parts = String(rawText || "").split(IMG_TOKEN_REGEX);
    for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (!part) continue;

        const match = part.match(/^\[\[img:([a-zA-Z0-9_-]+)\]\]$/);
        if (match) {
            const imgId = match[1];
            const imgMeta = imagesMap[imgId];
            if (imgMeta && imgMeta.src) {
                const imgEl = document.createElement("img");
                imgEl.src = imgMeta.src;
                imgEl.alt = imgMeta.name || "Attached entry image";
                imgEl.className = "entry-inline-img";
                imgEl.loading = "lazy";
                parentEl.appendChild(imgEl);
            }
            continue;
        }

        if (i > 0 && parts[i - 1] && /^\[\[img:([a-zA-Z0-9_-]+)\]\]$/.test(parts[i - 1])) {
            continue;
        }

        const lines = part.split("\n");
        lines.forEach((line, lineIdx) => {
            if (line) {
                parentEl.appendChild(document.createTextNode(line));
            }
            if (lineIdx < lines.length - 1) {
                parentEl.appendChild(document.createElement("br"));
            }
        });
    }
}

function appendEntryToDom(container, entry, options = {}) {
    const { expandOnAdd = false, rememberChecked = false } = options;
    const dateVal = String(entry.date || "").trim();
    const timeVal = String(entry.time || "").trim();
    const textVal = String(entry.text || "").trim();
    const entryId = entry.id ? String(entry.id) : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const imagesMap = {};
    if (Array.isArray(entry.images)) {
        entry.images.forEach((im) => {
            if (im && im.id && im.src) {
                imagesMap[String(im.id)] = im;
            }
        });
    }

    if (!dateVal || !timeVal || (!textVal && Object.keys(imagesMap).length === 0)) return null;

    let targetBox = Array.from(container.querySelectorAll(".content-boxes")).find(
        (box) => {
            const h1 = box.querySelector("h1");
            return h1 && h1.textContent.trim() === dateVal;
        }
    );

    if (!targetBox) {
        targetBox = document.createElement("div");
        targetBox.className = "content-boxes";
        if (rememberChecked || expandOnAdd) {
            targetBox.classList.add("is-expanded");
        }

        const heading = document.createElement("h1");
        heading.textContent = dateVal;
        targetBox.appendChild(heading);
        container.appendChild(targetBox);
    } else if (expandOnAdd) {
        targetBox.classList.add("is-expanded");
    }

    const p = document.createElement("p");
    p.dataset.customEntryId = entryId;
    const b = document.createElement("b");
    b.textContent = timeVal;
    p.appendChild(b);
    p.appendChild(document.createTextNode(" || "));
    appendFormattedTextWithImages(p, textVal, imagesMap);

    targetBox.appendChild(p);
    return targetBox;
}

function expandCheckbox() {
    const remember = document.getElementById("expand-checkbox");
    if (!remember) return;

    const updateBoxes = () => {
        const contentBoxes = document.querySelectorAll(".content-boxes");
        contentBoxes.forEach((item) => {
            if (remember.checked) {
                item.classList.add("is-expanded");
            } else {
                item.classList.remove("is-expanded");
            }
        });
    };

    remember.addEventListener("change", updateBoxes);
    updateBoxes();
}

function initBoxDeletePicker(container, savedEntriesRef) {
    const pickerModal = document.getElementById("delete-picker-modal");
    const pickerList = document.getElementById("delete-picker-list");
    const pickerDate = document.getElementById("delete-picker-date");
    const passwordInput = document.getElementById("delete-password-input");
    const errorMsg = document.getElementById("delete-password-error");
    const cancelPickerBtn = document.getElementById("cancel-delete-picker-btn");
    const confirmDeleteBtn = document.getElementById("confirm-delete-entry-btn");

    if (!pickerModal || !pickerList || !passwordInput || !confirmDeleteBtn) return;

    let activeBox = null;
    let selectedTargets = new Set();

    const syncConfirmButton = () => {
        confirmDeleteBtn.disabled = selectedTargets.size === 0;
    };

    const closePicker = () => {
        pickerModal.classList.remove("is-open");
        pickerModal.setAttribute("aria-hidden", "true");
        activeBox = null;
        selectedTargets.clear();
        syncConfirmButton();
        passwordInput.value = "";
        if (errorMsg) errorMsg.textContent = "";
    };

    const openPickerForBox = (box) => {
        activeBox = box;
        selectedTargets.clear();
        pickerList.innerHTML = "";
        passwordInput.value = "";
        if (errorMsg) errorMsg.textContent = "";

        const h1 = box.querySelector("h1");
        if (pickerDate) {
            pickerDate.textContent = h1
                ? `Date: ${h1.textContent.trim()} (toggle one or more entries)`
                : "Toggle one or more entries";
        }

        const entryNodes = Array.from(box.children).filter(
            (el) => el.tagName !== "H1" && !el.classList.contains("box-delete-btn")
        );

        syncConfirmButton();

        if (entryNodes.length === 0) {
            const emptyNote = document.createElement("p");
            emptyNote.className = "delete-picker-empty";
            emptyNote.textContent = "No entries in this box.";
            pickerList.appendChild(emptyNote);
        } else {
            entryNodes.forEach((node, idx) => {
                const optionBtn = document.createElement("button");
                optionBtn.type = "button";
                optionBtn.className = "delete-entry-option";
                optionBtn.setAttribute("aria-pressed", "false");

                const previewText = (node.innerText || node.textContent || "")
                    .replace(/\s+/g, " ")
                    .trim();
                const shortPreview =
                    previewText.length > 120 ? `${previewText.slice(0, 120)}...` : previewText;

                optionBtn.textContent = `${idx + 1}. ${shortPreview || "(entry)"}`;

                optionBtn.addEventListener("click", () => {
                    const alreadySelected = selectedTargets.has(node);

                    if (alreadySelected) {
                        selectedTargets.delete(node);
                        optionBtn.classList.remove("is-selected");
                        optionBtn.setAttribute("aria-pressed", "false");
                    } else {
                        selectedTargets.add(node);
                        optionBtn.classList.add("is-selected");
                        optionBtn.setAttribute("aria-pressed", "true");
                    }

                    syncConfirmButton();
                    if (errorMsg) errorMsg.textContent = "";
                });

                pickerList.appendChild(optionBtn);
            });
        }

        pickerModal.classList.add("is-open");
        pickerModal.setAttribute("aria-hidden", "false");
        setTimeout(() => passwordInput.focus(), 80);
    };

    container.addEventListener("click", (e) => {
        const delBtn = e.target.closest(".box-delete-btn");
        if (!delBtn) return;
        e.preventDefault();
        e.stopPropagation();
        const box = delBtn.closest(".content-boxes");
        if (box) {
            openPickerForBox(box);
        }
    });

    if (cancelPickerBtn) {
        cancelPickerBtn.addEventListener("click", closePicker);
    }

    pickerModal.addEventListener("click", (e) => {
        if (e.target === pickerModal) closePicker();
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && pickerModal.classList.contains("is-open")) {
            closePicker();
        }
    });

    confirmDeleteBtn.addEventListener("click", () => {
        if (selectedTargets.size === 0 || !activeBox) return;

        const entered = passwordInput.value;
        if (entered !== DELETE_PASSWORD) {
            if (errorMsg) {
                errorMsg.textContent = "Incorrect password!";
            }
            passwordInput.focus();
            passwordInput.select();
            return;
        }

        let customChanged = false;
        const deletedStaticIds = loadDeletedStaticIds();
        let staticChanged = false;

        selectedTargets.forEach((targetNode) => {
            const customId = targetNode.dataset.customEntryId;
            const staticId = targetNode.dataset.staticEntryId;

            if (customId) {
                const idx = savedEntriesRef.current.findIndex((item) => item.id === customId);
                if (idx !== -1) {
                    savedEntriesRef.current.splice(idx, 1);
                    customChanged = true;
                }
            } else if (staticId && !deletedStaticIds.includes(staticId)) {
                deletedStaticIds.push(staticId);
                staticChanged = true;
            }

            targetNode.remove();
        });

        if (customChanged) {
            saveEntries(savedEntriesRef.current);
        }
        if (staticChanged) {
            saveDeletedStaticIds(deletedStaticIds);
        }

        const parentBox = activeBox;
        cleanupEmptyBoxIfNeeded(parentBox);
        closePicker();
    });
}

function attachBoxDeleteButtons(container) {
    const boxes = container.querySelectorAll(".content-boxes");
    boxes.forEach((box) => {
        if (box.querySelector(".box-delete-btn")) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "box-delete-btn";
        btn.title = "Delete an entry from this box";
        btn.setAttribute("aria-label", "Delete an entry from this box");
        btn.textContent = "✕";
        box.appendChild(btn);
    });
}

function initAddEntry() {
    const addBtn = document.getElementById("add-entry-btn");
    const modal = document.getElementById("entry-modal");
    const cancelBtn = document.getElementById("cancel-entry-btn");
    const form = document.getElementById("entry-form");
    const dateInput = document.getElementById("entry-date");
    const timeInput = document.getElementById("entry-time");
    const textInput = document.getElementById("entry-text");
    const container = document.querySelector(".container");
    const remember = document.getElementById("expand-checkbox");

    const addImageBtn = document.getElementById("add-image-btn");
    const imageFileInput = document.getElementById("entry-image-file");
    const posBar = document.getElementById("image-position-bar");
    const slotSelect = document.getElementById("image-slot-select");
    const moveLeftBtn = document.getElementById("move-img-left-btn");
    const moveRightBtn = document.getElementById("move-img-right-btn");
    const atCursorBtn = document.getElementById("insert-img-cursor-btn");
    const removeImgBtn = document.getElementById("remove-img-btn");
    const previewStrip = document.getElementById("image-attachment-preview");

    if (!addBtn || !modal || !form || !container) return;

    let draftImages = [];
    let selectedImgId = null;

    const getTokenForId = (id) => `[[img:${id}]]`;

    const insertAtTextareaCursor = (textarea, snippet) => {
        const start = typeof textarea.selectionStart === "number" ? textarea.selectionStart : textarea.value.length;
        const end = typeof textarea.selectionEnd === "number" ? textarea.selectionEnd : textarea.value.length;
        const before = textarea.value.slice(0, start);
        const after = textarea.value.slice(end);
        const needLeadingSpace = before.length > 0 && !/\s$/.test(before) ? " " : "";
        const needTrailingSpace = after.length > 0 && !/^\s/.test(after) ? " " : "";
        const inserted = `${needLeadingSpace}${snippet}${needTrailingSpace}`;
        textarea.value = `${before}${inserted}${after}`;
        const nextPos = before.length + inserted.length;
        textarea.focus();
        textarea.setSelectionRange(nextPos, nextPos);
    };

    const syncImagePositionUi = () => {
        if (!posBar || !slotSelect || !previewStrip) return;
        const activeDrafts = draftImages.filter((im) => textInput.value.includes(getTokenForId(im.id)));
        draftImages = activeDrafts;

        if (draftImages.length === 0) {
            posBar.hidden = true;
            slotSelect.innerHTML = "";
            previewStrip.innerHTML = "";
            selectedImgId = null;
            return;
        }

        posBar.hidden = false;
        if (!selectedImgId || !draftImages.some((im) => im.id === selectedImgId)) {
            selectedImgId = draftImages[draftImages.length - 1].id;
        }

        slotSelect.innerHTML = "";
        previewStrip.innerHTML = "";

        draftImages.forEach((im, idx) => {
            const token = getTokenForId(im.id);
            const charPos = textInput.value.indexOf(token);
            const opt = document.createElement("option");
            opt.value = im.id;
            opt.textContent = `#${idx + 1} ${im.name || "image"} (pos ${Math.max(0, charPos)})`;
            if (im.id === selectedImgId) opt.selected = true;
            slotSelect.appendChild(opt);

            const chip = document.createElement("div");
            chip.className = "img-thumb-chip" + (im.id === selectedImgId ? " is-active" : "");
            chip.title = `Click to select #${idx + 1}`;
            const thumb = document.createElement("img");
            thumb.src = im.src;
            thumb.alt = im.name || `Image ${idx + 1}`;
            const label = document.createElement("span");
            label.textContent = `#${idx + 1}`;
            chip.appendChild(thumb);
            chip.appendChild(label);
            chip.addEventListener("click", () => {
                selectedImgId = im.id;
                syncImagePositionUi();
            });
            previewStrip.appendChild(chip);
        });
    };

    const moveSelectedToken = (direction) => {
        if (!selectedImgId || !textInput) return;
        const token = getTokenForId(selectedImgId);
        const val = textInput.value;
        const idx = val.indexOf(token);
        if (idx === -1) return;

        const beforeToken = val.slice(0, idx);
        const afterToken = val.slice(idx + token.length);
        const stripped = (beforeToken.replace(/ +$/, "") + (beforeToken.endsWith(" ") && afterToken.startsWith(" ") ? " " : "") + afterToken.replace(/^ +/, "")).trim();

        if (stripped.length === 0) {
            textInput.value = token;
            syncImagePositionUi();
            return;
        }

        const units = stripped.split(/(\s+)/);
        let cursorPos = val.length;

        if (direction < 0) {
            const approxUnitIdx = Math.max(0, Math.min(units.length - 1, Math.floor((idx / Math.max(1, val.length)) * units.length)));
            let insertUnit = approxUnitIdx;
            while (insertUnit > 0 && /\s/.test(units[insertUnit - 1])) insertUnit--;
            if (insertUnit > 0) insertUnit--;
            while (insertUnit > 0 && /\s/.test(units[insertUnit])) insertUnit--;

            const leftPart = units.slice(0, insertUnit).join("");
            const rightPart = units.slice(insertUnit).join("");
            const sepLeft = leftPart && !/\s$/.test(leftPart) ? " " : "";
            const sepRight = rightPart && !/^\s/.test(rightPart) ? " " : "";
            textInput.value = `${leftPart}${sepLeft}${token}${sepRight}${rightPart}`;
            cursorPos = (leftPart + sepLeft + token).length;
        } else {
            const approxUnitIdx = Math.max(0, Math.min(units.length - 1, Math.floor((idx / Math.max(1, val.length)) * units.length)));
            let insertUnit = Math.min(units.length, approxUnitIdx + 1);
            while (insertUnit < units.length && /\s/.test(units[insertUnit])) insertUnit++;
            if (insertUnit < units.length) insertUnit++;

            const leftPart = units.slice(0, insertUnit).join("");
            const rightPart = units.slice(insertUnit).join("");
            const sepLeft = leftPart && !/\s$/.test(leftPart) ? " " : "";
            const sepRight = rightPart && !/^\s/.test(rightPart) ? " " : "";
            textInput.value = `${leftPart}${sepLeft}${token}${sepRight}${rightPart}`;
            cursorPos = (leftPart + sepLeft + token).length;
        }

        textInput.focus();
        textInput.setSelectionRange(cursorPos, cursorPos);
        syncImagePositionUi();
    };

    if (addImageBtn && imageFileInput) {
        addImageBtn.addEventListener("click", () => {
            imageFileInput.value = "";
            imageFileInput.click();
        });

        imageFileInput.addEventListener("change", async () => {
            const files = Array.from(imageFileInput.files || []);
            if (files.length === 0) return;

            for (const file of files) {
                if (!file.type.startsWith("image/")) continue;
                const dataUrl = await readFileAsCompressedDataUrl(file);
                const imgId = `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
                draftImages.push({
                    id: imgId,
                    name: file.name,
                    src: dataUrl,
                });
                selectedImgId = imgId;
                insertAtTextareaCursor(textInput, getTokenForId(imgId));
            }
            syncImagePositionUi();
        });
    }

    if (slotSelect) {
        slotSelect.addEventListener("change", () => {
            selectedImgId = slotSelect.value || null;
            syncImagePositionUi();
        });
    }

    if (moveLeftBtn) {
        moveLeftBtn.addEventListener("click", () => moveSelectedToken(-1));
    }

    if (moveRightBtn) {
        moveRightBtn.addEventListener("click", () => moveSelectedToken(1));
    }

    if (atCursorBtn) {
        atCursorBtn.addEventListener("click", () => {
            if (!selectedImgId) return;
            const token = getTokenForId(selectedImgId);
            const current = textInput.value.replace(token, "").replace(/ {2,}/g, " ").trim();
            const start = Math.min(textInput.selectionStart || current.length, current.length);
            const before = current.slice(0, start);
            const after = current.slice(start);
            const sepBefore = before && !/\s$/.test(before) ? " " : "";
            const sepAfter = after && !/^\s/.test(after) ? " " : "";
            textInput.value = `${before}${sepBefore}${token}${sepAfter}${after}`;
            syncImagePositionUi();
        });
    }

    if (removeImgBtn) {
        removeImgBtn.addEventListener("click", () => {
            if (!selectedImgId) return;
            const token = getTokenForId(selectedImgId);
            textInput.value = textInput.value.split(token).join("").replace(/ {2,}/g, " ").trim();
            draftImages = draftImages.filter((im) => im.id !== selectedImgId);
            selectedImgId = draftImages.length ? draftImages[0].id : null;
            syncImagePositionUi();
        });
    }

    if (textInput) {
        textInput.addEventListener("input", syncImagePositionUi);
    }

    decorateExistingStaticEntries(container);

    const savedEntriesRef = { current: loadSavedEntries() };
    const isExpandAllChecked = Boolean(remember && remember.checked);

    savedEntriesRef.current.forEach((entry) => {
        if (!entry.id) {
            entry.id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        }
        appendEntryToDom(container, entry, {
            expandOnAdd: false,
            rememberChecked: isExpandAllChecked,
        });
    });
    saveEntries(savedEntriesRef.current);

    attachBoxDeleteButtons(container);
    initBoxDeletePicker(container, savedEntriesRef);

    const openModal = () => {
        const now = new Date();
        const defaultDate = `${now.getMonth() + 1}/ ${now.getDate()}/ ${now.getFullYear()}`;
        const defaultTime = now.toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
        }).toLowerCase();

        dateInput.value = defaultDate;
        timeInput.value = defaultTime;
        draftImages = [];
        selectedImgId = null;
        syncImagePositionUi();

        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
        setTimeout(() => textInput.focus(), 80);
    };

    const closeModal = () => {
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
    };

    addBtn.addEventListener("click", openModal);
    cancelBtn.addEventListener("click", closeModal);

    modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal.classList.contains("is-open")) {
            closeModal();
        }
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const dateVal = dateInput.value.trim();
        const timeVal = timeInput.value.trim();
        const textVal = textInput.value.trim();

        const usedImages = draftImages.filter((im) => textVal.includes(getTokenForId(im.id)));

        if (!dateVal || !timeVal || (!textVal && usedImages.length === 0)) return;

        const newEntry = {
            id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            date: dateVal,
            time: timeVal,
            text: textVal,
            images: usedImages,
        };

        const targetBox = appendEntryToDom(container, newEntry, {
            expandOnAdd: true,
            rememberChecked: Boolean(remember && remember.checked),
        });

        if (!targetBox) return;

        attachBoxDeleteButtons(container);

        savedEntriesRef.current.push(newEntry);
        saveEntries(savedEntriesRef.current);

        textInput.value = "";
        draftImages = [];
        selectedImgId = null;
        syncImagePositionUi();
        closeModal();
        targetBox.scrollIntoView({ behavior: "smooth", block: "center" });
    });
}


function buildPermanentHtmlSnapshot() {
    const clone = document.documentElement.cloneNode(true);

    clone.querySelectorAll(".content-boxes").forEach((box) => {
        box.classList.remove("is-expanded");
        box.style.marginTop = "";
        box.querySelectorAll(".box-delete-btn").forEach((btn) => btn.remove());
        Array.from(box.children).forEach((child) => {
            delete child.dataset.staticEntryId;
            delete child.dataset.customEntryId;
        });
    });

    const expandCheckboxEl = clone.querySelector("#expand-checkbox");
    if (expandCheckboxEl) {
        expandCheckboxEl.checked = false;
    }

    const entryModalEl = clone.querySelector("#entry-modal");
    if (entryModalEl) {
        entryModalEl.classList.remove("is-open");
        entryModalEl.setAttribute("aria-hidden", "true");
    }

    const posBarEl = clone.querySelector("#image-position-bar");
    if (posBarEl) {
        posBarEl.hidden = true;
    }

    const deleteModalEl = clone.querySelector("#delete-picker-modal");
    if (deleteModalEl) {
        deleteModalEl.classList.remove("is-open");
        deleteModalEl.setAttribute("aria-hidden", "true");
    }

    const lightboxEl = clone.querySelector("#image-lightbox-modal");
    if (lightboxEl) {
        lightboxEl.classList.remove("is-open");
        lightboxEl.setAttribute("aria-hidden", "true");
        const snapImg = lightboxEl.querySelector("#lightbox-img");
        if (snapImg) snapImg.src = "";
    }

    return "<!DOCTYPE html>\n" + clone.outerHTML;
}

function clearBakedStorageAfterExport() {
    try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(DELETED_STATIC_KEY);
    } catch (err) {
        // Ignore storage access restrictions
    }
}

function initExportHtml() {
    const exportBtn = document.getElementById("export-html-btn");
    if (!exportBtn) return;

    exportBtn.addEventListener("click", () => {
        const htmlSnapshot = buildPermanentHtmlSnapshot();
        const blob = new Blob([htmlSnapshot], { type: "text/html;charset=utf-8" });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = "rants.html";
        document.body.appendChild(link);
        link.click();
        link.remove();

        clearBakedStorageAfterExport();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
}


function initImageLightbox() {
    const lightbox = document.getElementById("image-lightbox-modal");
    const lightboxImg = document.getElementById("lightbox-img");
    const lightboxCaption = document.getElementById("lightbox-caption");
    const closeBtn = document.getElementById("close-lightbox-btn");
    const container = document.querySelector(".container");

    if (!lightbox || !lightboxImg || !container) return;

    let lastFocusedEl = null;

    const openLightbox = (imgEl, triggerEl) => {
        if (!imgEl || !imgEl.src) return;
        lastFocusedEl = triggerEl || imgEl;
        lightboxImg.src = imgEl.src;
        lightboxImg.alt = imgEl.alt || "Full-size entry image";
        if (lightboxCaption) {
            const label = (imgEl.alt || "Attached entry image").trim();
            lightboxCaption.textContent = `✦ ${label} · Click outside or press Esc to close`;
        }
        lightbox.classList.add("is-open");
        lightbox.setAttribute("aria-hidden", "false");
        if (closeBtn) {
            setTimeout(() => closeBtn.focus(), 80);
        }
    };

    const closeLightbox = () => {
        if (!lightbox.classList.contains("is-open")) return;
        lightbox.classList.remove("is-open");
        lightbox.setAttribute("aria-hidden", "true");
        if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
            setTimeout(() => lastFocusedEl.focus(), 60);
        }
        setTimeout(() => {
            if (!lightbox.classList.contains("is-open")) {
                lightboxImg.src = "";
            }
        }, 450);
    };

    // Delegate clicks on any inline image inside content boxes
    container.addEventListener("click", (e) => {
        const inlineImg = e.target.closest("img.entry-inline-img");
        if (!inlineImg) return;
        e.preventDefault();
        e.stopPropagation();
        openLightbox(inlineImg, inlineImg);
    });

    if (closeBtn) {
        closeBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            closeLightbox();
        });
    }

    lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox || e.target.classList.contains("lightbox-aura")) {
            closeLightbox();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && lightbox.classList.contains("is-open")) {
            closeLightbox();
        }
    });
}

expandCheckbox();
initAddEntry();
initExportHtml();
initImageLightbox();