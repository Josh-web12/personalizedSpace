const STORAGE_STATE_KEY = "equineQuillEditorStateV1";

const CHARM_CATEGORIES = [
    {
        label: "Harmony & Sparkles",
        items: [
            "✦", "✧", "⋆", "˚", "♡", "♥", "☆", "★",
            "🦄", "🐎", "🌈", "🌙", "☀️", "🦋", "💎", "🍎",
            "🎈", "🪄", "✨", "💫", "🌸", "🍀", "🍵", "🕯️",
        ],
    },
    {
        label: "Cozy Kaomoji",
        items: [
            "(～￣▽￣)～", "^_____^", "(●ˇ∀ˇ●)", "o(*^＠^*)o",
            "ヾ(•ω•`)o", "(╹ڡ╹ )", "☆⌒(*＾-゜)v", "/(ㄒoㄒ)/~~",
            "(＿ ＿)", "(o_ _)ﾉ", "(_ _)。゜zｚＺ", "^_~",
        ],
    },
    {
        label: "Moods",
        items: [
            "😊", "🥰", "😭", "😂", "🤔", "😴", "🥺", "😤",
            "🫠", "🫡", "🤍", "🩷", "🩵", "💜", "🔥", "📚",
            "✍️", "🎧", "💻", "🎵", "⚡", "🌊", "🐾", "📌",
        ],
    },
];

let toastTimer = null;
function showToast(message) {
    const toast = document.getElementById("magic-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove("is-visible");
    }, 2400);
}

/* Ambient floating starlight motes + gentle click sparkles */
function initStarlightParticles() {
    const canvas = document.getElementById("starlight-canvas");
    if (!canvas) return;

    const glyphs = ["✦", "✧", "⋆", "˚", "♡"];
    const count = 22;
    for (let i = 0; i < count; i++) {
        const spark = document.createElement("span");
        spark.className = "magic-spark";
        spark.textContent = glyphs[i % glyphs.length];
        spark.style.left = `${Math.random() * 98}%`;
        spark.style.top = `${Math.random() * 96}%`;
        spark.style.setProperty("--dur", `${7 + Math.random() * 7}s`);
        spark.style.setProperty("--delay", `${-Math.random() * 8}s`);
        spark.style.fontSize = `${10 + Math.floor(Math.random() * 9)}px`;
        canvas.appendChild(spark);
    }

    document.addEventListener("click", (e) => {
        if (e.target.closest("#editor-surface")) return;
        for (let i = 0; i < 4; i++) {
            const dot = document.createElement("span");
            dot.className = "cursor-sparkle";
            dot.textContent = i % 2 === 0 ? "✦" : "✧";
            dot.style.left = `${e.clientX}px`;
            dot.style.top = `${e.clientY}px`;
            const angle = (Math.PI * 2 * i) / 4 + Math.random() * 0.5;
            const dist = 22 + Math.random() * 18;
            dot.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
            dot.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
            document.body.appendChild(dot);
            setTimeout(() => dot.remove(), 760);
        }
    });
}

/* Web Audio Cozy Rain & Harmony Chime */
function initCozySoundscape() {
    const rainBtn = document.getElementById("ambient-rain-btn");
    const chimeBtn = document.getElementById("ambient-chime-btn");
    const volumeSlider = document.getElementById("ambient-volume");

    let audioCtx = null;
    let rainNode = null;
    let masterGain = null;
    let isRaining = false;

    const ensureCtx = () => {
        if (!audioCtx) {
            const AudioContextCls = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContextCls();
            masterGain = audioCtx.createGain();
            masterGain.gain.value = parseFloat(volumeSlider?.value || "0.3");
            masterGain.connect(audioCtx.destination);
        }
        if (audioCtx.state === "suspended") {
            audioCtx.resume();
        }
    };

    const toggleRain = () => {
        ensureCtx();
        if (isRaining) {
            if (rainNode) {
                rainNode.stop();
                rainNode.disconnect();
                rainNode = null;
            }
            isRaining = false;
            rainBtn?.setAttribute("aria-pressed", "false");
            showToast("☀️ Rain cleared away");
            return;
        }

        const bufferSize = audioCtx.sampleRate * 3;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            data[i] = (lastOut + 0.03 * white) / 1.03;
            lastOut = data[i];
            data[i] *= 2.4;
        }

        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = audioCtx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 680;

        source.connect(filter);
        filter.connect(masterGain);
        source.start();

        rainNode = source;
        isRaining = true;
        rainBtn?.setAttribute("aria-pressed", "true");
        showToast("🌧️ Cozy rain started");
    };

    const playHarmonyChime = () => {
        ensureCtx();
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = "sine";
            osc.frequency.value = freq;

            const start = audioCtx.currentTime + idx * 0.09;
            gain.gain.setValueAtTime(0.001, start);
            gain.gain.exponentialRampToValueAtTime(0.12, start + 0.04);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.95);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(start);
            osc.stop(start + 1.0);
        });
    };

    if (rainBtn) rainBtn.addEventListener("click", toggleRain);
    if (chimeBtn) chimeBtn.addEventListener("click", playHarmonyChime);
    if (volumeSlider) {
        volumeSlider.addEventListener("input", () => {
            if (masterGain && audioCtx) {
                masterGain.gain.setTargetAtTime(parseFloat(volumeSlider.value), audioCtx.currentTime, 0.05);
            }
        });
    }

    return { playHarmonyChime };
}

/* Main Editor Controller */
function initEquineEditor() {
    const editor = document.getElementById("editor-surface");
    const titleInput = document.getElementById("doc-title");
    const saveStatus = document.getElementById("save-status");
    const lastEdited = document.getElementById("last-edited");
    const scratchpad = document.getElementById("scratchpad-notes");
    const wordGoalInput = document.getElementById("word-goal-input");
    const goalFill = document.getElementById("goal-progress-fill");
    const goalBar = document.getElementById("goal-progressbar");
    const goalCaption = document.getElementById("goal-caption");
    const statWords = document.getElementById("stat-words");
    const statChars = document.getElementById("stat-chars");
    const statReadTime = document.getElementById("stat-read-time");

    if (!editor) return;

    const soundscape = initCozySoundscape();
    let goalCelebrated = false;
    let savedSelection = null;
    let isComposing = false;

    const saveSelection = () => {
        if (isComposing) return;
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
            const range = sel.getRangeAt(0);
            if (editor.contains(range.commonAncestorContainer)) {
                savedSelection = range.cloneRange();
            }
        }
    };

    const restoreSelection = () => {
        editor.focus();
        if (savedSelection && !isComposing) {
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(savedSelection);
        }
    };

    editor.addEventListener("keyup", saveSelection);
    editor.addEventListener("mouseup", saveSelection);
    editor.addEventListener("blur", saveSelection);

    const execCmd = (cmd, value = null) => {
        restoreSelection();
        document.execCommand(cmd, false, value);
        saveSelection();
        updateToolbarStates();
        schedulePersist();
    };

    /* Stats & Word Quest Progress */
    const updateStats = () => {
        const plain = (editor.innerText || "").trim();
        const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
        const chars = plain.length;
        const mins = Math.max(1, Math.ceil(words / 200));

        if (statWords) statWords.textContent = `${words} ${words === 1 ? "word" : "words"}`;
        if (statChars) statChars.textContent = `${chars} ${chars === 1 ? "char" : "chars"}`;
        if (statReadTime) statReadTime.textContent = `~${mins} min read`;

        const goal = Math.max(10, parseInt(wordGoalInput?.value || "300", 10) || 300);
        const pct = Math.min(100, Math.round((words / goal) * 100));
        if (goalFill) goalFill.style.width = `${pct}%`;
        if (goalBar) goalBar.setAttribute("aria-valuenow", String(pct));
        if (goalCaption) goalCaption.textContent = `${words} / ${goal} words (${pct}%)`;

        if (words >= goal && !goalCelebrated && words > 0) {
            goalCelebrated = true;
            soundscape.playHarmonyChime();
            showToast("🎉 Word Quest complete! Friendship is magic!");
        } else if (words < goal) {
            goalCelebrated = false;
        }
    };

    /* LocalStorage Autosave */
    let persistTimer = null;
    const persistNow = () => {
        try {
            const payload = {
                title: titleInput?.value || "Untitled Scroll",
                html: editor.innerHTML,
                scratchpad: scratchpad?.value || "",
                wordGoal: parseInt(wordGoalInput?.value || "300", 10) || 300,
                theme: document.body.dataset.theme || "twilight",
                updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            };
            localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(payload));
            if (saveStatus) saveStatus.textContent = "✦ Saved to Saddlebag";
            if (lastEdited) lastEdited.textContent = `Saved ${payload.updatedAt}`;
        } catch (err) {
            if (saveStatus) saveStatus.textContent = "⚠ Local storage full";
        }
    };

    const schedulePersist = () => {
        if (saveStatus) saveStatus.textContent = "✧ Enchanting...";
        updateStats();
        clearTimeout(persistTimer);
        persistTimer = setTimeout(persistNow, 420);
    };

    /* Restore Saved State */
    const loadState = () => {
        try {
            const raw = localStorage.getItem(STORAGE_STATE_KEY);
            if (!raw) {
                updateStats();
                return;
            }
            const data = JSON.parse(raw);
            if (data.title && titleInput) titleInput.value = data.title;
            if (typeof data.html === "string") editor.innerHTML = data.html;
            if (typeof data.scratchpad === "string" && scratchpad) scratchpad.value = data.scratchpad;
            if (data.wordGoal && wordGoalInput) wordGoalInput.value = data.wordGoal;
            if (data.theme) applyTheme(data.theme, false);
            if (data.updatedAt && lastEdited) lastEdited.textContent = `Saved ${data.updatedAt}`;
        } catch (err) {
            // Ignore malformed storage
        }
        updateStats();
    };

    /* Theme Switching */
    const applyTheme = (themeName, announce = true) => {
        document.body.dataset.theme = themeName;
        document.querySelectorAll(".theme-pill").forEach((pill) => {
            pill.classList.toggle("is-active", pill.dataset.theme === themeName);
        });
        if (announce) {
            const labels = {
                twilight: "🌙 Twilight Starlight theme",
                celestia: "☀️ Celestia Sunbeam theme",
                fluttershy: "🦋 Fluttershy Meadow theme",
            };
            showToast(labels[themeName] || "✦ Theme updated");
            schedulePersist();
        }
    };

    document.querySelectorAll(".theme-pill").forEach((pill) => {
        pill.addEventListener("click", () => applyTheme(pill.dataset.theme));
    });

    /* Toolbar Commands & Active State Sync */
    const updateToolbarStates = () => {
        document.querySelectorAll(".tool-btn[data-cmd]").forEach((btn) => {
            const cmd = btn.dataset.cmd;
            try {
                btn.classList.toggle("is-active", document.queryCommandState(cmd));
            } catch (err) {
                btn.classList.remove("is-active");
            }
        });
    };

    document.querySelectorAll(".tool-btn[data-cmd]").forEach((btn) => {
        btn.addEventListener("click", () => execCmd(btn.dataset.cmd));
    });

    const blockFormat = document.getElementById("block-format");
    if (blockFormat) {
        blockFormat.addEventListener("change", () => {
            execCmd("formatBlock", blockFormat.value);
        });
    }

    const fontFamilySelect = document.getElementById("font-family-select");
    if (fontFamilySelect) {
        fontFamilySelect.addEventListener("change", () => {
            execCmd("fontName", fontFamilySelect.value);
        });
    }

    const fontSizeSelect = document.getElementById("font-size-select");
    if (fontSizeSelect) {
        fontSizeSelect.addEventListener("change", () => {
            execCmd("fontSize", fontSizeSelect.value);
        });
    }

    const inkColorPicker = document.getElementById("ink-color-picker");
    if (inkColorPicker) {
        inkColorPicker.addEventListener("input", () => {
            execCmd("foreColor", inkColorPicker.value);
        });
    }

    const highlightBtn = document.getElementById("highlight-btn");
    if (highlightBtn) {
        highlightBtn.addEventListener("click", () => {
            execCmd("hiliteColor", "rgba(255, 168, 226, 0.34)");
        });
    }

    const insertHrBtn = document.getElementById("insert-hr-btn");
    if (insertHrBtn) {
        insertHrBtn.addEventListener("click", () => execCmd("insertHorizontalRule"));
    }

    const insertLinkBtn = document.getElementById("insert-link-btn");
    if (insertLinkBtn) {
        insertLinkBtn.addEventListener("click", () => {
            saveSelection();
            const url = prompt("Enter link URL:", "https://");
            if (url && url.trim()) {
                execCmd("createLink", url.trim());
            }
        });
    }

    const insertImgBtn = document.getElementById("insert-image-btn");
    const editorImgInput = document.getElementById("editor-image-input");
    if (insertImgBtn && editorImgInput) {
        insertImgBtn.addEventListener("click", () => {
            saveSelection();
            editorImgInput.value = "";
            editorImgInput.click();
        });
        editorImgInput.addEventListener("change", () => {
            const file = editorImgInput.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                execCmd("insertImage", String(reader.result));
                showToast("🖼️ Illustration added to scroll");
            };
            reader.readAsDataURL(file);
        });
    }

    /* Emoji & Kaomoji Popover */
    const emojiToggle = document.getElementById("emoji-toggle-btn");
    const emojiPopover = document.getElementById("emoji-popover");
    const emojiTabs = document.getElementById("emoji-tabs");
    const emojiGrid = document.getElementById("emoji-grid");
    let activeCharmTab = 0;

    const renderCharms = () => {
        if (!emojiTabs || !emojiGrid) return;
        emojiTabs.innerHTML = "";
        CHARM_CATEGORIES.forEach((cat, idx) => {
            const tab = document.createElement("button");
            tab.type = "button";
            tab.className = "emoji-tab-btn" + (idx === activeCharmTab ? " is-active" : "");
            tab.textContent = cat.label;
            tab.addEventListener("click", (e) => {
                e.stopPropagation();
                activeCharmTab = idx;
                renderCharms();
            });
            emojiTabs.appendChild(tab);
        });

        emojiGrid.innerHTML = "";
        (CHARM_CATEGORIES[activeCharmTab]?.items || []).forEach((sym) => {
            const cell = document.createElement("button");
            cell.type = "button";
            cell.className = "emoji-cell";
            cell.textContent = sym;
            cell.addEventListener("click", (e) => {
                e.stopPropagation();
                execCmd("insertText", sym);
            });
            emojiGrid.appendChild(cell);
        });
    };

    if (emojiToggle && emojiPopover) {
        emojiToggle.addEventListener("click", (e) => {
            e.stopPropagation();
            saveSelection();
            const isHidden = emojiPopover.hidden;
            if (isHidden) {
                renderCharms();
                emojiPopover.hidden = false;
                emojiToggle.setAttribute("aria-expanded", "true");
            } else {
                emojiPopover.hidden = true;
                emojiToggle.setAttribute("aria-expanded", "false");
            }
        });

        document.addEventListener("click", (e) => {
            if (!emojiPopover.hidden && !emojiPopover.contains(e.target) && !emojiToggle.contains(e.target)) {
                emojiPopover.hidden = true;
                emojiToggle.setAttribute("aria-expanded", "false");
            }
        });
    }

    /* Find & Replace */
    const findBar = document.getElementById("find-replace-bar");
    const toggleFindBtn = document.getElementById("toggle-find-btn");
    const closeFindBtn = document.getElementById("close-find-btn");
    const findInput = document.getElementById("find-input");
    const replaceInput = document.getElementById("replace-input");
    const findCount = document.getElementById("find-count");
    const findNextBtn = document.getElementById("find-next-btn");
    const replaceOneBtn = document.getElementById("replace-one-btn");
    const replaceAllBtn = document.getElementById("replace-all-btn");

    const updateMatchCount = () => {
        const needle = findInput?.value || "";
        if (!needle || !findCount) {
            if (findCount) findCount.textContent = "0 matches";
            return;
        }
        const text = editor.innerText || "";
        const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const matches = text.match(new RegExp(escaped, "gi"));
        const total = matches ? matches.length : 0;
        findCount.textContent = `${total} ${total === 1 ? "match" : "matches"}`;
    };

    const openFindBar = () => {
        if (!findBar) return;
        findBar.hidden = false;
        findInput?.focus();
        updateMatchCount();
    };

    if (toggleFindBtn && findBar) {
        toggleFindBtn.addEventListener("click", () => {
            findBar.hidden ? openFindBar() : (findBar.hidden = true);
        });
    }
    if (closeFindBtn && findBar) {
        closeFindBtn.addEventListener("click", () => {
            findBar.hidden = true;
        });
    }
    if (findInput) {
        findInput.addEventListener("input", updateMatchCount);
    }
    if (findNextBtn) {
        findNextBtn.addEventListener("click", () => {
            const needle = findInput?.value;
            if (!needle) return;
            window.find(needle, false, false, true, false, false, false);
        });
    }
    if (replaceOneBtn) {
        replaceOneBtn.addEventListener("click", () => {
            const needle = findInput?.value;
            const replacement = replaceInput?.value ?? "";
            if (!needle) return;
            const sel = window.getSelection();
            if (sel && sel.toString().toLowerCase() === needle.toLowerCase()) {
                document.execCommand("insertText", false, replacement);
                updateMatchCount();
                schedulePersist();
            } else {
                window.find(needle, false, false, true, false, false, false);
            }
        });
    }
    if (replaceAllBtn) {
        replaceAllBtn.addEventListener("click", () => {
            const needle = findInput?.value;
            const replacement = replaceInput?.value ?? "";
            if (!needle) return;
            const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
            const nodes = [];
            while (walker.nextNode()) nodes.push(walker.currentNode);
            let replacedCount = 0;
            nodes.forEach((node) => {
                const re = new RegExp(escaped, "gi");
                if (re.test(node.nodeValue)) {
                    node.nodeValue = node.nodeValue.replace(re, () => {
                        replacedCount++;
                        return replacement;
                    });
                }
            });
            updateMatchCount();
            schedulePersist();
            showToast(`✨ Replaced ${replacedCount} occurrence(s)`);
        });
    }

    /* File Operations: New, Open, Export (.txt, .md, .html), Print */
    const downloadFile = (filename, content, mime) => {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const slugTitle = () =>
        (titleInput?.value || "equine-scroll")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-_]+/g, "-")
            .replace(/^-+|-+$/g, "") || "equine-scroll";

    document.getElementById("new-doc-btn")?.addEventListener("click", () => {
        if ((editor.innerText || "").trim() && !confirm("Start a fresh blank scroll? Current text will be cleared.")) {
            return;
        }
        editor.innerHTML = "";
        if (titleInput) titleInput.value = "Untitled Scroll";
        schedulePersist();
        showToast("📄 Fresh parchment ready");
    });

    const openFileInput = document.getElementById("open-file-input");
    document.getElementById("open-doc-btn")?.addEventListener("click", () => {
        if (openFileInput) {
            openFileInput.value = "";
            openFileInput.click();
        }
    });

    openFileInput?.addEventListener("change", () => {
        const file = openFileInput.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const raw = String(reader.result || "");
            if (titleInput) titleInput.value = file.name.replace(/\.[^.]+$/, "");
            if (/\.html?$/i.test(file.name)) {
                const parser = new DOMParser();
                const doc = parser.parseFromString(raw, "text/html");
                editor.innerHTML = doc.body ? doc.body.innerHTML : raw;
            } else {
                editor.innerText = raw;
            }
            schedulePersist();
            showToast(`📂 Opened "${file.name}"`);
        };
        reader.readAsText(file);
    });

    document.getElementById("save-txt-btn")?.addEventListener("click", () => {
        downloadFile(`${slugTitle()}.txt`, editor.innerText || "", "text/plain;charset=utf-8");
        showToast("📜 Exported as .TXT");
    });

    document.getElementById("save-md-btn")?.addEventListener("click", () => {
        const md = htmlToMarkdown(editor);
        downloadFile(`${slugTitle()}.md`, `# ${titleInput?.value || "Scroll"}\n\n${md}`, "text/markdown;charset=utf-8");
        showToast("✨ Exported as .MD");
    });

    document.getElementById("save-html-btn")?.addEventListener("click", () => {
        const docTitle = titleInput?.value || "Untitled Scroll";
        const standalone = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${docTitle}</title>
<style>
body { font-family: "Roboto Mono", monospace; background: #041d1a; color: #d7ffff; max-width: 780px; margin: 40px auto; padding: 28px; line-height: 1.75; border-radius: 20px; border: 1.5px solid rgba(255,192,235,0.5); }
h1 { color: #ffa8e2; } h2 { color: #82f5f5; } blockquote { border-left: 3px solid #ffa8e2; padding-left: 14px; font-style: italic; }
</style>
</head>
<body>
<h1>${docTitle}</h1>
${editor.innerHTML}
</body>
</html>`;
        downloadFile(`${slugTitle()}.html`, standalone, "text/html;charset=utf-8");
        showToast("🏰 Exported styled .HTML scroll");
    });

    document.getElementById("print-btn")?.addEventListener("click", () => window.print());

    /* Focus Mode & Sidebar Toggle */
    document.getElementById("focus-mode-btn")?.addEventListener("click", () => {
        const active = document.body.classList.toggle("is-focus-mode");
        showToast(active ? "🕯️ Cozy Focus Mode enabled" : "✦ Full studio restored");
    });

    document.getElementById("toggle-notes-btn")?.addEventListener("click", () => {
        const grid = document.querySelector(".workspace-grid");
        grid?.classList.toggle("sidebar-hidden");
    });

    /* Keyboard Shortcuts */
    document.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
            e.preventDefault();
            persistNow();
            soundscape.playHarmonyChime();
            showToast("✦ Scroll saved to Saddlebag");
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
            e.preventDefault();
            openFindBar();
        } else if (e.key === "Escape" && document.body.classList.contains("is-focus-mode")) {
            document.body.classList.remove("is-focus-mode");
        }
    });

    editor.addEventListener("compositionstart", () => {
        isComposing = true;
    });

    editor.addEventListener("compositionend", () => {
        isComposing = false;
        saveSelection();
        updateToolbarStates();
        schedulePersist();
        spawnTypingTwinkles(editor, 2);
    });

    editor.addEventListener("input", (e) => {
        if (e.isComposing || isComposing) return;
        schedulePersist();
    });

    editor.addEventListener("keyup", () => {
        if (!isComposing) updateToolbarStates();
    });
    editor.addEventListener("mouseup", () => {
        if (!isComposing) updateToolbarStates();
    });
    titleInput?.addEventListener("input", schedulePersist);
    scratchpad?.addEventListener("input", schedulePersist);
    wordGoalInput?.addEventListener("input", schedulePersist);

    initTypingMagic(editor, () => isComposing);
    loadState();
}

function htmlToMarkdown(root) {
    const walk = (node) => {
        if (node.nodeType === Node.TEXT_NODE) return node.nodeValue;
        if (node.nodeType !== Node.ELEMENT_NODE) return "";
        const tag = node.tagName;
        const inner = Array.from(node.childNodes).map(walk).join("");
        switch (tag) {
            case "H1": return `# ${inner.trim()}\n\n`;
            case "H2": return `## ${inner.trim()}\n\n`;
            case "H3": return `### ${inner.trim()}\n\n`;
            case "B":
            case "STRONG": return `**${inner}**`;
            case "I":
            case "EM": return `*${inner}*`;
            case "S":
            case "STRIKE": return `~~${inner}~~`;
            case "BLOCKQUOTE": return `> ${inner.trim()}\n\n`;
            case "PRE": return `\n\`\`\`\n${inner.trim()}\n\`\`\`\n\n`;
            case "HR": return `\n---\n\n`;
            case "BR": return `\n`;
            case "LI": return `- ${inner.trim()}\n`;
            case "A": return `[${inner}](${node.getAttribute("href") || ""})`;
            case "IMG": return `![${node.getAttribute("alt") || "image"}](${node.getAttribute("src") || ""})`;
            case "P":
            case "DIV": return `${inner.trim()}\n\n`;
            default: return inner;
        }
    };
    return walk(root).replace(/\n{3,}/g, "\n\n").trim();
}

/* Caret Position & Typing Twinkle */
function getCaretViewportCoords(editor) {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0).cloneRange();
        if (editor.contains(range.startContainer)) {
            range.collapse(true);
            const rects = range.getClientRects();
            if (rects.length > 0) {
                return { x: rects[0].left, y: rects[0].top + rects[0].height * 0.5 };
            }
            const rect = range.getBoundingClientRect();
            if (rect && (rect.left || rect.top)) {
                return { x: rect.left, y: rect.top + (rect.height || 20) * 0.5 };
            }
        }
    }
    const edRect = editor.getBoundingClientRect();
    return { x: edRect.left + 32, y: edRect.top + 32 };
}

function spawnTypingTwinkles(editor, burstCount = 3) {
    if (!editor || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { x, y } = getCaretViewportCoords(editor);
    const glyphs = ["✦", "✧", "⋆", "˚", "✨"];
    const palette = [
        { color: "rgb(255, 168, 226)", glow: "rgba(255, 168, 226, 0.85)" },
        { color: "rgb(130, 245, 245)", glow: "rgba(130, 245, 245, 0.85)" },
        { color: "rgb(255, 228, 168)", glow: "rgba(255, 228, 168, 0.85)" },
    ];

    for (let i = 0; i < burstCount; i++) {
        const mote = document.createElement("span");
        const tone = palette[Math.floor(Math.random() * palette.length)];
        const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
        const dist = 14 + Math.random() * 24;
        mote.className = "typing-twinkle";
        mote.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
        mote.style.left = `${x + (Math.random() * 8 - 4)}px`;
        mote.style.top = `${y + (Math.random() * 8 - 4)}px`;
        mote.style.setProperty("--tx", `${Math.cos(angle) * dist}px`);
        mote.style.setProperty("--ty", `${Math.sin(angle) * dist}px`);
        mote.style.setProperty("--twinkle-size", `${11 + Math.floor(Math.random() * 6)}px`);
        mote.style.setProperty("--twinkle-color", tone.color);
        mote.style.setProperty("--twinkle-glow", tone.glow);
        mote.style.setProperty("--twinkle-dur", `${0.58 + Math.random() * 0.28}s`);
        document.body.appendChild(mote);
        setTimeout(() => mote.remove(), 900);
    }
}

function initTypingMagic(editor, getIsComposing = () => false) {
    if (!editor) return;

    editor.addEventListener("input", (e) => {
        if (e.isComposing || getIsComposing()) return;
        if (e.inputType && e.inputType.startsWith("insert")) {
            const isSpaceOrEnter = e.inputType === "insertParagraph" || e.data === " ";
            spawnTypingTwinkles(editor, isSpaceOrEnter ? 3 : 2);
        }
    });
}

initStarlightParticles();
initEquineEditor();