/**
 * CloudVault - Main Application Logic
 * Orchestrates all modules, handles routing, and manages application state.
 */
const App = (() => {
    'use strict';

    // Application state
    let currentView = 'entries';     // entries | generator | settings | detail
    let currentFilter = { category: 'all', favoritesOnly: false, query: '' };
    let selectedEntryId = null;
    let editingEntryId = null;

    // ==================== Initialization ====================

    /**
     * Initialize the application.
     */
    async function init() {
        await UIModule.initTheme();
        await checkVaultStatus();
    }

    /**
     * Check if vault is initialized and show appropriate screen.
     */
    async function checkVaultStatus() {
        const initialized = await StorageModule.isVaultInitialized();

        if (initialized) {
            UIModule.showView('view-login');
        } else {
            UIModule.showView('view-setup');
        }
    }

    // ==================== Master Password Setup ====================

    /**
     * Handle master password setup (first-time use).
     */
    async function handleSetup() {
        const password = document.getElementById('setup-password').value;
        const confirm = document.getElementById('setup-confirm').value;

        if (!password || password.length < 8) {
            UIModule.showToast('Master password must be at least 8 characters.', 'error');
            return;
        }

        if (password !== confirm) {
            UIModule.showToast('Passwords do not match.', 'error');
            const confirmInput = document.getElementById('setup-confirm');
            confirmInput.classList.add('shake');
            setTimeout(() => confirmInput.classList.remove('shake'), 500);
            return;
        }

        try {
            showLoading('Setting up your vault...');

            const { hash, salt } = await CryptoModule.deriveVerificationHash(password);
            await StorageModule.saveVerificationData(hash, salt);

            // Save default settings
            await StorageModule.saveSetting('autoLockMinutes', 30);
            await StorageModule.saveSetting('theme', UIModule.getTheme());

            hideLoading();
            await unlockVault(password);
        } catch (e) {
            hideLoading();
            UIModule.showToast('Failed to set up vault: ' + e.message, 'error');
        }
    }

    // ==================== Login ====================

    /**
     * Handle master password login.
     */
    async function handleLogin() {
        const password = document.getElementById('login-password').value;

        if (!password) {
            UIModule.showToast('Please enter your master password.', 'error');
            return;
        }

        try {
            showLoading('Verifying...');
            const data = await StorageModule.getVerificationData();
            const valid = await CryptoModule.verifyMasterPassword(password, data.hash, data.salt);

            if (!valid) {
                hideLoading();
                UIModule.showToast('Incorrect master password.', 'error');
                const input = document.getElementById('login-password');
                input.classList.add('shake');
                setTimeout(() => input.classList.remove('shake'), 500);
                input.value = '';
                return;
            }

            hideLoading();
            await unlockVault(password);
        } catch (e) {
            hideLoading();
            UIModule.showToast('Login failed: ' + e.message, 'error');
        }
    }

    /**
     * Unlock the vault and load all entries.
     * @param {string} masterPassword
     */
    async function unlockVault(masterPassword) {
        VaultModule.init(masterPassword);

        try {
            await VaultModule.loadAllEntries();
        } catch (e) {
            UIModule.showToast('Failed to load entries.', 'warning');
        }

        // Setup auto-lock
        const lockMinutes = await StorageModule.getSetting('autoLockMinutes') || 30;
        UIModule.setupAutoLock(lockMinutes, handleLock);

        // Clear password fields
        const setupPw = document.getElementById('setup-password');
        const setupConfirm = document.getElementById('setup-confirm');
        const loginPw = document.getElementById('login-password');
        if (setupPw) setupPw.value = '';
        if (setupConfirm) setupConfirm.value = '';
        if (loginPw) loginPw.value = '';

        // Show main app
        UIModule.showView('view-app');
        renderSidebar();
        renderEntries();
        initGenerator();
    }

    // ==================== Lock ====================

    /**
     * Lock the vault and return to login screen.
     */
    function handleLock() {
        VaultModule.lock();
        UIModule.clearAutoLock();
        UIModule.showView('view-login');
        UIModule.showToast('Vault locked due to inactivity.', 'info');
    }

    /**
     * Manual lock button click.
     */
    function manualLock() {
        VaultModule.lock();
        UIModule.clearAutoLock();
        UIModule.showView('view-login');
    }

    // ==================== Sidebar ====================

    /**
     * Render the sidebar with categories and counts.
     */
    function renderSidebar() {
        const counts = VaultModule.getCategoryCounts();
        const totalCount = Object.values(counts).reduce((a, b) => a + b, 0);

        const nav = document.getElementById('sidebar-nav');
        if (!nav) return;

        nav.innerHTML = `
            <button class="sidebar-item ${currentFilter.category === 'all' && !currentFilter.favoritesOnly ? 'active' : ''}" onclick="App.filterByCategory('all')">
                <span class="item-icon">\uD83D\uDD10</span>
                <span>All Items</span>
                <span class="item-count">${totalCount}</span>
            </button>
            <button class="sidebar-item ${currentFilter.favoritesOnly ? 'active' : ''}" onclick="App.filterFavorites()">
                <span class="item-icon">\u2B50</span>
                <span>Favorites</span>
            </button>
        `;

        const categories = VaultModule.getCategories();
        let catHtml = '';
        categories.forEach(cat => {
            catHtml += `
                <button class="sidebar-item ${currentFilter.category === cat.id && !currentFilter.favoritesOnly ? 'active' : ''}" onclick="App.filterByCategory('${cat.id}')">
                    <span class="item-icon">${cat.icon}</span>
                    <span>${cat.label}</span>
                    <span class="item-count">${counts[cat.id] || 0}</span>
                </button>
            `;
        });

        document.getElementById('sidebar-categories').innerHTML = catHtml;
    }

    // ==================== Entries List ====================

    /**
     * Render the entries list based on current filter.
     */
    function renderEntries() {
        const entries = VaultModule.searchEntries(currentFilter);
        const container = document.getElementById('entries-list');
        const countEl = document.getElementById('entries-count');

        if (countEl) {
            countEl.textContent = `${entries.length} item${entries.length !== 1 ? 's' : ''}`;
        }

        if (entries.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">\uD83D\uDD11</div>
                    <div class="empty-state-title">${currentFilter.query ? 'No results found' : 'No entries yet'}</div>
                    <div class="empty-state-text">${currentFilter.query ? 'Try a different search term.' : 'Click the "Add Entry" button to create your first password entry.'}</div>
                </div>
            `;
            return;
        }

        let html = '';
        entries.forEach((entry, index) => {
            const cat = VaultModule.getCategoryById(entry.category);
            const hasError = entry._error || !entry._decrypted;
            const username = hasError ? 'Decryption error' : (entry._decrypted.username || '-');

            html += `
                <div class="entry-card card-enter" style="animation-delay: ${index * 0.03}s" onclick="App.viewEntry('${entry.id}')">
                    <div class="entry-icon">${cat.icon}</div>
                    <div class="entry-info">
                        <div class="entry-name">${UIModule.escapeHtml(entry.name)}</div>
                        <div class="entry-username">${UIModule.escapeHtml(username)}</div>
                    </div>
                    <div class="entry-actions" onclick="event.stopPropagation()">
                        <button class="entry-favorite ${entry.favorite ? 'active' : ''}" onclick="App.toggleFavorite('${entry.id}')" title="Toggle favorite">
                            ${entry.favorite ? '\u2605' : '\u2606'}
                        </button>
                        <button class="btn-icon" onclick="App.editEntry('${entry.id}')" title="Edit">
                            \u270F\uFE0F
                        </button>
                        <button class="btn-icon" onclick="App.confirmDeleteEntry('${entry.id}')" title="Delete">
                            \uD83D\uDDD1\uFE0F
                        </button>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    // ==================== Entry CRUD ====================

    /**
     * Show the add entry form.
     */
    function showAddEntry() {
        editingEntryId = null;
        const categories = VaultModule.getCategories();

        let catOptions = '';
        categories.forEach(cat => {
            catOptions += `<option value="${cat.id}">${cat.icon} ${cat.label}</option>`;
        });

        UIModule.showModal({
            title: 'Add New Entry',
            content: `
                <div class="form-group">
                    <label class="form-label">Name *</label>
                    <input type="text" id="entry-name" class="form-input" placeholder="e.g., Google Account" autofocus>
                </div>
                <div class="form-group">
                    <label class="form-label">Username / Email</label>
                    <input type="text" id="entry-username" class="form-input" placeholder="user@example.com">
                </div>
                <div class="form-group">
                    <label class="form-label">Password</label>
                    <div style="display:flex;gap:8px;">
                        <input type="password" id="entry-password" class="form-input" placeholder="Enter or generate a password" style="flex:1">
                        <button class="btn btn-secondary btn-sm" onclick="App.fillGeneratedPassword()">Generate</button>
                    </div>
                    <div id="entry-password-strength" style="margin-top:8px"></div>
                </div>
                <div class="form-group">
                    <label class="form-label">URL</label>
                    <input type="url" id="entry-url" class="form-input" placeholder="https://example.com">
                </div>
                <div class="form-group">
                    <label class="form-label">Category</label>
                    <select id="entry-category" class="form-select">${catOptions}</select>
                </div>
                <div class="form-group">
                    <label class="form-label">Notes</label>
                    <textarea id="entry-notes" class="form-input" rows="3" placeholder="Optional notes..."></textarea>
                </div>
                <div class="form-group">
                    <label class="form-checkbox">
                        <input type="checkbox" id="entry-favorite">
                        <span>Add to favorites</span>
                    </label>
                </div>
            `,
            confirmText: 'Save',
            cancelText: 'Cancel',
            onConfirm: saveEntry
        });

        // Add password strength listener
        setTimeout(() => {
            const pwInput = document.getElementById('entry-password');
            if (pwInput) {
                pwInput.addEventListener('input', () => {
                    UIModule.updateStrengthBar(pwInput.value, 'entry-password-strength');
                });
            }
        }, 100);
    }

    /**
     * Save a new or edited entry.
     */
    async function saveEntry() {
        const name = document.getElementById('entry-name').value.trim();
        const username = document.getElementById('entry-username').value.trim();
        const password = document.getElementById('entry-password').value;
        const url = document.getElementById('entry-url').value.trim();
        const category = document.getElementById('entry-category').value;
        const notes = document.getElementById('entry-notes').value.trim();
        const favorite = document.getElementById('entry-favorite').checked;

        if (!name) {
            UIModule.showToast('Entry name is required.', 'error');
            return;
        }

        try {
            if (editingEntryId) {
                await VaultModule.updateEntry(editingEntryId, {
                    name, username, password, url, category, notes, favorite
                });
                UIModule.showToast('Entry updated successfully.', 'success');
            } else {
                await VaultModule.createEntry({
                    name, username, password, url, category, notes, favorite
                });
                UIModule.showToast('Entry created successfully.', 'success');
            }

            renderSidebar();
            renderEntries();
            if (selectedEntryId) {
                viewEntry(selectedEntryId);
            }
        } catch (e) {
            UIModule.showToast('Failed to save entry: ' + e.message, 'error');
        }
    }

    /**
     * Edit an existing entry.
     * @param {string} id
     */
    async function editEntry(id) {
        const entry = VaultModule.getEntryById(id);
        if (!entry || !entry._decrypted) {
            UIModule.showToast('Cannot edit this entry.', 'error');
            return;
        }

        editingEntryId = id;
        const d = entry._decrypted;
        const categories = VaultModule.getCategories();

        let catOptions = '';
        categories.forEach(cat => {
            catOptions += `<option value="${cat.id}" ${cat.id === entry.category ? 'selected' : ''}>${cat.icon} ${cat.label}</option>`;
        });

        UIModule.showModal({
            title: 'Edit Entry',
            content: `
                <div class="form-group">
                    <label class="form-label">Name *</label>
                    <input type="text" id="entry-name" class="form-input" value="${UIModule.escapeHtml(entry.name)}">
                </div>
                <div class="form-group">
                    <label class="form-label">Username / Email</label>
                    <input type="text" id="entry-username" class="form-input" value="${UIModule.escapeHtml(d.username)}">
                </div>
                <div class="form-group">
                    <label class="form-label">Password</label>
                    <div style="display:flex;gap:8px;">
                        <input type="password" id="entry-password" class="form-input" value="${UIModule.escapeHtml(d.password)}" style="flex:1">
                        <button class="btn btn-secondary btn-sm" onclick="App.fillGeneratedPassword()">Generate</button>
                    </div>
                    <div id="entry-password-strength" style="margin-top:8px"></div>
                </div>
                <div class="form-group">
                    <label class="form-label">URL</label>
                    <input type="url" id="entry-url" class="form-input" value="${UIModule.escapeHtml(d.url)}">
                </div>
                <div class="form-group">
                    <label class="form-label">Category</label>
                    <select id="entry-category" class="form-select">${catOptions}</select>
                </div>
                <div class="form-group">
                    <label class="form-label">Notes</label>
                    <textarea id="entry-notes" class="form-input" rows="3">${UIModule.escapeHtml(d.notes)}</textarea>
                </div>
                <div class="form-group">
                    <label class="form-checkbox">
                        <input type="checkbox" id="entry-favorite" ${entry.favorite ? 'checked' : ''}>
                        <span>Add to favorites</span>
                    </label>
                </div>
            `,
            confirmText: 'Update',
            cancelText: 'Cancel',
            onConfirm: saveEntry
        });

        setTimeout(() => {
            const pwInput = document.getElementById('entry-password');
            if (pwInput) {
                UIModule.updateStrengthBar(pwInput.value, 'entry-password-strength');
                pwInput.addEventListener('input', () => {
                    UIModule.updateStrengthBar(pwInput.value, 'entry-password-strength');
                });
            }
        }, 100);
    }

    /**
     * Confirm deletion of an entry.
     * @param {string} id
     */
    function confirmDeleteEntry(id) {
        const entry = VaultModule.getEntryById(id);
        if (!entry) return;

        UIModule.showModal({
            title: 'Delete Entry',
            content: `<p>Are you sure you want to delete <strong>${UIModule.escapeHtml(entry.name)}</strong>? This action cannot be undone.</p>`,
            confirmText: 'Delete',
            cancelText: 'Cancel',
            onConfirm: async () => {
                try {
                    await VaultModule.removeEntry(id);
                    UIModule.showToast('Entry deleted.', 'success');
                    renderSidebar();
                    renderEntries();
                    if (selectedEntryId === id) {
                        showEntriesView();
                    }
                } catch (e) {
                    UIModule.showToast('Failed to delete entry.', 'error');
                }
            }
        });
    }

    /**
     * Toggle favorite status of an entry.
     * @param {string} id
     */
    async function toggleFavorite(id) {
        try {
            await VaultModule.toggleFavorite(id);
            renderEntries();
            renderSidebar();
        } catch (e) {
            UIModule.showToast('Failed to update favorite.', 'error');
        }
    }

    // ==================== Entry Detail View ====================

    /**
     * View entry details.
     * @param {string} id
     */
    function viewEntry(id) {
        const entry = VaultModule.getEntryById(id);
        if (!entry || !entry._decrypted) {
            UIModule.showToast('Cannot view this entry.', 'error');
            return;
        }

        selectedEntryId = id;
        const d = entry._decrypted;
        const cat = VaultModule.getCategoryById(entry.category);

        const container = document.getElementById('main-content');
        container.innerHTML = `
            <div class="content-header">
                <div class="flex items-center gap-2">
                    <button class="btn btn-ghost btn-sm" id="btn-back-entries">
                        \u2190 Back
                    </button>
                    <h2 class="content-title" style="font-size:20px">${UIModule.escapeHtml(entry.name)}</h2>
                </div>
                <div class="flex gap-2">
                    <button class="btn btn-secondary btn-sm" id="btn-edit-entry">
                        \u270F\uFE0F Edit
                    </button>
                    <button class="btn btn-danger btn-sm" id="btn-delete-entry">
                        \uD83D\uDDD1\uFE0F Delete
                    </button>
                </div>
            </div>
            <div class="card">
                <div class="detail-field">
                    <span class="detail-label">Category</span>
                    <span class="detail-value">${cat.icon} ${cat.label}</span>
                </div>
                ${d.username ? `
                <div class="detail-field">
                    <span class="detail-label">Username</span>
                    <div class="detail-value">
                        <span id="detail-username-text">${UIModule.escapeHtml(d.username)}</span>
                        <button class="btn-icon" id="btn-copy-username" title="Copy username" style="margin-left:8px">\uD83D\uDCCB</button>
                    </div>
                </div>` : ''}
                ${d.password ? `
                <div class="detail-field">
                    <span class="detail-label">Password</span>
                    <div class="detail-value">
                        <div class="password-field">
                            <span id="detail-password-text" class="password-hidden">\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022</span>
                            <button class="btn-icon" id="toggle-password-visibility" title="Show/hide password">\uD83D\uDC41</button>
                            <button class="btn-icon" id="btn-copy-password" title="Copy password">\uD83D\uDCCB</button>
                        </div>
                        <span id="detail-password-real" style="display:none">${UIModule.escapeHtml(d.password)}</span>
                    </div>
                </div>` : ''}
                ${d.url ? `
                <div class="detail-field">
                    <span class="detail-label">URL</span>
                    <span class="detail-value">
                        <a id="detail-url-link" target="_blank" rel="noopener noreferrer">${UIModule.escapeHtml(d.url)}</a>
                        <button class="btn-icon" id="btn-copy-url" title="Copy URL" style="margin-left:8px">\uD83D\uDCCB</button>
                    </span>
                </div>` : ''}
                ${d.notes ? `
                <div class="detail-field">
                    <span class="detail-label">Notes</span>
                    <span class="detail-value" style="white-space:pre-wrap">${UIModule.escapeHtml(d.notes)}</span>
                </div>` : ''}
                <div class="detail-field">
                    <span class="detail-label">Created</span>
                    <span class="detail-value">${UIModule.formatDate(entry.createdAt)}</span>
                </div>
                <div class="detail-field">
                    <span class="detail-label">Updated</span>
                    <span class="detail-value">${UIModule.formatDate(entry.updatedAt)}</span>
                </div>
            </div>
        `;

        // Bind events safely (no inline onclick with user data)
        const backBtn = document.getElementById('btn-back-entries');
        if (backBtn) backBtn.onclick = () => showEntriesView();

        const editBtn = document.getElementById('btn-edit-entry');
        if (editBtn) editBtn.onclick = () => editEntry(id);

        const deleteBtn = document.getElementById('btn-delete-entry');
        if (deleteBtn) deleteBtn.onclick = () => confirmDeleteEntry(id);

        const copyUsername = document.getElementById('btn-copy-username');
        if (copyUsername) copyUsername.onclick = () => UIModule.copyToClipboard(d.username, 'Username');

        const copyPassword = document.getElementById('btn-copy-password');
        if (copyPassword) copyPassword.onclick = () => UIModule.copyToClipboard(d.password, 'Password');

        const toggleVis = document.getElementById('toggle-password-visibility');
        if (toggleVis) toggleVis.onclick = () => togglePasswordVisibility();

        const urlLink = document.getElementById('detail-url-link');
        if (urlLink) urlLink.href = d.url;

        const copyUrl = document.getElementById('btn-copy-url');
        if (copyUrl) copyUrl.onclick = () => UIModule.copyToClipboard(d.url, 'URL');
    }

    /**
     * Toggle password visibility in detail view.
     */
    function togglePasswordVisibility() {
        const text = document.getElementById('detail-password-text');
        const real = document.getElementById('detail-password-real');
        const btn = document.getElementById('toggle-password-visibility');

        if (!text || !real) return;

        if (text.classList.contains('password-hidden')) {
            text.textContent = real.textContent;
            text.classList.remove('password-hidden');
            btn.textContent = '\uD83D\uDE48';
        } else {
            text.textContent = '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022';
            text.classList.add('password-hidden');
            btn.textContent = '\uD83D\uDC41';
        }
    }

    /**
     * Show the entries list view.
     */
    function showEntriesView() {
        selectedEntryId = null;
        currentView = 'entries';
        renderMainContent();
    }

    // ==================== Search & Filter ====================

    /**
     * Handle search input.
     */
    function handleSearch() {
        const input = document.getElementById('search-input');
        if (input) {
            currentFilter.query = input.value;
            renderEntries();
        }
    }

    /**
     * Filter entries by category.
     * @param {string} category
     */
    function filterByCategory(category) {
        currentFilter.category = category;
        currentFilter.favoritesOnly = false;
        renderSidebar();
        renderEntries();
    }

    /**
     * Show only favorite entries.
     */
    function filterFavorites() {
        currentFilter.favoritesOnly = !currentFilter.favoritesOnly;
        if (currentFilter.favoritesOnly) {
            currentFilter.category = 'all';
        }
        renderSidebar();
        renderEntries();
    }

    // ==================== Password Generator ====================

    /**
     * Initialize the password generator UI.
     */
    function initGenerator() {
        generatePassword();
    }

    /**
     * Generate a new password based on current settings.
     */
    function generatePassword() {
        const lengthEl = document.getElementById('gen-length');
        const upperEl = document.getElementById('gen-uppercase');
        const lowerEl = document.getElementById('gen-lowercase');
        const numbersEl = document.getElementById('gen-numbers');
        const specialEl = document.getElementById('gen-special');

        if (!lengthEl) return;

        const length = parseInt(lengthEl.value) || 16;
        const password = GeneratorModule.generatePassword({
            length,
            uppercase: upperEl ? upperEl.checked : true,
            lowercase: lowerEl ? lowerEl.checked : true,
            numbers: numbersEl ? numbersEl.checked : true,
            special: specialEl ? specialEl.checked : false
        });

        const output = document.getElementById('gen-output');
        if (output) output.value = password;

        const lengthDisplay = document.getElementById('gen-length-display');
        if (lengthDisplay) lengthDisplay.textContent = length;

        const analysis = GeneratorModule.analyzePassword(password);
        const strengthBar = document.getElementById('gen-strength-bar');
        if (strengthBar) {
            UIModule.updateStrengthBar(password, 'gen-strength-bar');
        }

        const entropyEl = document.getElementById('gen-entropy');
        if (entropyEl) {
            entropyEl.textContent = `${analysis.entropy} bits of entropy`;
        }
    }

    /**
     * Fill the entry form password field with a generated password.
     */
    function fillGeneratedPassword() {
        const lengthEl = document.getElementById('gen-length');
        const upperEl = document.getElementById('gen-uppercase');
        const lowerEl = document.getElementById('gen-lowercase');
        const numbersEl = document.getElementById('gen-numbers');
        const specialEl = document.getElementById('gen-special');

        const length = lengthEl ? parseInt(lengthEl.value) || 16 : 16;
        const password = GeneratorModule.generatePassword({
            length,
            uppercase: upperEl ? upperEl.checked : true,
            lowercase: lowerEl ? lowerEl.checked : true,
            numbers: numbersEl ? numbersEl.checked : true,
            special: specialEl ? specialEl.checked : false
        });

        const entryPw = document.getElementById('entry-password');
        if (entryPw) {
            entryPw.value = password;
            entryPw.type = 'text';
            UIModule.updateStrengthBar(password, 'entry-password-strength');
        }
    }

    /**
     * Copy generated password to clipboard.
     */
    function copyGeneratedPassword() {
        const output = document.getElementById('gen-output');
        if (output && output.value) {
            UIModule.copyToClipboard(output.value, 'Generated password');
        }
    }

    // ==================== Import / Export ====================

    /**
     * Export vault data as encrypted JSON.
     */
    async function handleExport() {
        try {
            UIModule.showModal({
                title: 'Export Vault',
                content: `
                    <p style="margin-bottom:16px;color:var(--text-secondary)">
                        Export your vault data as an encrypted JSON file. You will need your master password to import this file later.
                    </p>
                    <div class="form-group">
                        <label class="form-checkbox">
                            <input type="checkbox" id="export-merge-info">
                            <span>I understand this file contains my encrypted data</span>
                        </label>
                    </div>
                `,
                confirmText: 'Export',
                cancelText: 'Cancel',
                onConfirm: async () => {
                    const checkbox = document.getElementById('export-merge-info');
                    if (!checkbox || !checkbox.checked) {
                        UIModule.showToast('Please confirm you understand.', 'warning');
                        return;
                    }

                    try {
                        const entries = VaultModule.getEntries();
                        if (entries.length === 0) {
                            UIModule.showToast('No entries to export.', 'warning');
                            return;
                        }

                        const masterPw = VaultModule.getMasterPassword();
                        if (!masterPw) {
                            UIModule.showToast('Vault is locked. Please unlock first.', 'error');
                            return;
                        }

                        const { blob, filename } = await ImportExportModule.exportEncrypted(masterPw);
                        ImportExportModule.downloadBlob(blob, filename);
                        UIModule.showToast('Export file downloaded.', 'success');
                    } catch (e) {
                        UIModule.showToast('Export failed: ' + e.message, 'error');
                    }
                }
            });
        } catch (e) {
            UIModule.showToast('Export failed: ' + e.message, 'error');
        }
    }

    /**
     * Show import dialog.
     */
    function showImportDialog() {
        UIModule.showModal({
            title: 'Import Data',
            content: `
                <div class="form-group">
                    <label class="form-label">File Type</label>
                    <select id="import-type" class="form-select">
                        <option value="encrypted">Encrypted CloudVault JSON</option>
                        <option value="csv">CSV File</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">Select File</label>
                    <input type="file" id="import-file" class="form-input" accept=".json,.csv">
                </div>
                <div class="form-group" id="import-merge-option">
                    <label class="form-checkbox">
                        <input type="checkbox" id="import-merge" checked>
                        <span>Merge with existing entries (uncheck to replace all)</span>
                    </label>
                </div>
            `,
            confirmText: 'Import',
            cancelText: 'Cancel',
            onConfirm: handleImport
        });
    }

    /**
     * Handle file import.
     */
    async function handleImport() {
        const fileInput = document.getElementById('import-file');
        const type = document.getElementById('import-type').value;
        const merge = document.getElementById('import-merge').checked;

        if (!fileInput || !fileInput.files[0]) {
            UIModule.showToast('Please select a file.', 'error');
            return;
        }

        const file = fileInput.files[0];

        try {
            showLoading('Importing data...');

            let result;
            const masterPw = VaultModule.getMasterPassword();
            if (!masterPw) {
                hideLoading();
                UIModule.showToast('Vault is locked. Please unlock first.', 'error');
                return;
            }

            if (type === 'encrypted') {
                result = await ImportExportModule.importEncrypted(file, masterPw, merge);
            } else {
                result = await ImportExportModule.importCSV(file, masterPw);
            }

            hideLoading();

            if (result.imported > 0) {
                await VaultModule.loadAllEntries();
                renderSidebar();
                renderEntries();
                UIModule.showToast(`Imported ${result.imported} entries. ${result.skipped} skipped.`, 'success');
            } else {
                UIModule.showToast('No entries were imported.', 'warning');
            }
        } catch (e) {
            hideLoading();
            UIModule.showToast('Import failed: ' + e.message, 'error');
        }
    }

    // ==================== Settings ====================

    /**
     * Render the settings view.
     */
    function renderSettings() {
        const container = document.getElementById('main-content');
        container.innerHTML = `
            <div class="content-header">
                <h2 class="content-title">\u2699\uFE0F Settings</h2>
            </div>
            <div class="settings-section">
                <div class="settings-title">\uD83C\uDF19 Appearance</div>
                <div class="settings-row">
                    <div>
                        <div class="settings-row-label">Dark Mode</div>
                        <div class="settings-row-desc">Toggle between light and dark themes</div>
                    </div>
                    <button class="btn btn-secondary btn-sm" id="theme-toggle" onclick="UIModule.toggleTheme()">
                        ${UIModule.getTheme() === 'dark' ? '\u2600\uFE0F Light' : '\uD83C\uDF19 Dark'}
                    </button>
                </div>
            </div>
            <div class="settings-section">
                <div class="settings-title">\uD83D\uDD12 Security</div>
                <div class="settings-row">
                    <div>
                        <div class="settings-row-label">Auto-Lock Timeout</div>
                        <div class="settings-row-desc">Lock vault after inactivity</div>
                    </div>
                    <select id="setting-autolock" class="form-select" style="width:auto;min-width:140px" onchange="App.updateAutoLock(this.value)">
                        <option value="5">5 minutes</option>
                        <option value="15">15 minutes</option>
                        <option value="30" selected>30 minutes</option>
                        <option value="60">1 hour</option>
                        <option value="0">Never</option>
                    </select>
                </div>
                <div class="settings-row">
                    <div>
                        <div class="settings-row-label">Lock Vault Now</div>
                        <div class="settings-row-desc">Immediately lock the vault</div>
                    </div>
                    <button class="btn btn-secondary btn-sm" onclick="App.manualLock()">
                        \uD83D\uDD12 Lock Now
                    </button>
                </div>
            </div>
            <div class="settings-section">
                <div class="settings-title">\uD83D\uDCE4 Data</div>
                <div class="settings-row">
                    <div>
                        <div class="settings-row-label">Export Vault</div>
                        <div class="settings-row-desc">Download encrypted backup file</div>
                    </div>
                    <button class="btn btn-secondary btn-sm" onclick="App.handleExportDirect()">
                        \uD83D\uDCE4 Export
                    </button>
                </div>
                <div class="settings-row">
                    <div>
                        <div class="settings-row-label">Import Data</div>
                        <div class="settings-row-desc">Import from encrypted JSON or CSV</div>
                    </div>
                    <button class="btn btn-secondary btn-sm" onclick="App.showImportDialog()">
                        \uD83D\uDCE5 Import
                    </button>
                </div>
            </div>
            <div class="settings-section" style="border-color:var(--danger)">
                <div class="settings-title" style="color:var(--danger)">\u26A0\uFE0F Danger Zone</div>
                <div class="settings-row">
                    <div>
                        <div class="settings-row-label">Delete All Data</div>
                        <div class="settings-row-desc">Permanently delete all vault data and reset</div>
                    </div>
                    <button class="btn btn-danger btn-sm" onclick="App.confirmDestroyVault()">
                        \uD83D\uDDD1\uFE0F Delete All
                    </button>
                </div>
            </div>
        `;

        // Set current auto-lock value
        const autoLockSelect = document.getElementById('setting-autolock');
        if (autoLockSelect) {
            StorageModule.getSetting('autoLockMinutes').then(val => {
                if (val !== null) autoLockSelect.value = val;
            });
        }
    }

    /**
     * Update auto-lock timeout setting.
     * @param {string} minutes
     */
    async function updateAutoLock(minutes) {
        const mins = parseInt(minutes);
        await StorageModule.saveSetting('autoLockMinutes', mins);
        UIModule.setupAutoLock(mins, handleLock);
        UIModule.showToast(`Auto-lock set to ${mins === 0 ? 'never' : mins + ' minutes'}.`, 'success');
    }

    /**
     * Direct export handler - exports already-encrypted entries from IndexedDB.
     */
    async function handleExportDirect() {
        try {
            const entries = await StorageModule.getAllEntries();
            if (entries.length === 0) {
                UIModule.showToast('No entries to export.', 'warning');
                return;
            }

            const masterPw = VaultModule.getMasterPassword();
            if (!masterPw) {
                UIModule.showToast('Vault is locked. Please unlock first.', 'error');
                return;
            }

            const { blob, filename } = await ImportExportModule.exportEncrypted(masterPw);
            ImportExportModule.downloadBlob(blob, filename);
            UIModule.showToast('Vault exported successfully.', 'success');
        } catch (e) {
            UIModule.showToast('Export failed: ' + e.message, 'error');
        }
    }

    /**
     * Confirm destruction of all vault data.
     */
    function confirmDestroyVault() {
        UIModule.showModal({
            title: 'Delete All Data',
            content: `
                <p style="color:var(--danger);font-weight:600;margin-bottom:12px">
                    This action is irreversible!
                </p>
                <p style="color:var(--text-secondary)">
                    All vault entries, settings, and your master password will be permanently deleted. 
                    Make sure you have a backup before proceeding.
                </p>
            `,
            confirmText: 'Delete Everything',
            cancelText: 'Cancel',
            onConfirm: async () => {
                try {
                    await StorageModule.destroyAll();
                    VaultModule.lock();
                    UIModule.clearAutoLock();
                    UIModule.showView('view-setup');
                    UIModule.showToast('All data has been deleted.', 'success');
                } catch (e) {
                    UIModule.showToast('Failed to delete data.', 'error');
                }
            }
        });
    }

    // ==================== Main Content Rendering ====================

    /**
     * Render the main content area based on current view.
     */
    function renderMainContent() {
        switch (currentView) {
            case 'entries':
                renderEntriesView();
                break;
            case 'generator':
                renderGeneratorView();
                break;
            case 'settings':
                renderSettings();
                break;
            default:
                renderEntriesView();
        }
    }

    /**
     * Render the entries list view.
     */
    function renderEntriesView() {
        const container = document.getElementById('main-content');
        container.innerHTML = `
            <div class="content-header">
                <div>
                    <h2 class="content-title">My Vault</h2>
                    <span id="entries-count" style="font-size:13px;color:var(--text-muted)">0 items</span>
                </div>
                <div class="flex gap-2">
                    <div class="search-bar">
                        <span class="search-icon">\uD83D\uDD0D</span>
                        <input type="text" id="search-input" placeholder="Search entries..." oninput="App.handleSearch()">
                    </div>
                    <button class="btn btn-primary" onclick="App.showAddEntry()">
                        + Add Entry
                    </button>
                </div>
            </div>
            <div id="entries-list" class="entries-list"></div>
        `;
        renderEntries();
    }

    /**
     * Render the password generator view.
     */
    function renderGeneratorView() {
        const container = document.getElementById('main-content');
        container.innerHTML = `
            <div class="content-header">
                <h2 class="content-title">\uD83D\uDD11 Password Generator</h2>
            </div>
            <div class="generator-panel" style="max-width:600px">
                <div class="generator-output">
                    <input type="text" id="gen-output" class="generator-password" readonly>
                    <button class="btn btn-primary btn-sm" onclick="App.copyGeneratedPassword()">Copy</button>
                    <button class="btn btn-secondary btn-sm" onclick="App.generatePassword()">Refresh</button>
                </div>
                <div id="gen-strength-bar" style="margin-bottom:16px"></div>
                <div id="gen-entropy" style="font-size:12px;color:var(--text-muted);margin-bottom:20px"></div>
                <div class="generator-options">
                    <div class="generator-slider">
                        <div class="slider-label">
                            <span>Password Length</span>
                            <span id="gen-length-display">16</span>
                        </div>
                        <input type="range" id="gen-length" min="8" max="128" value="16" oninput="App.generatePassword()">
                    </div>
                    <label class="form-checkbox">
                        <input type="checkbox" id="gen-uppercase" checked onchange="App.generatePassword()">
                        <span>Uppercase (A-Z)</span>
                    </label>
                    <label class="form-checkbox">
                        <input type="checkbox" id="gen-lowercase" checked onchange="App.generatePassword()">
                        <span>Lowercase (a-z)</span>
                    </label>
                    <label class="form-checkbox">
                        <input type="checkbox" id="gen-numbers" checked onchange="App.generatePassword()">
                        <span>Numbers (0-9)</span>
                    </label>
                    <label class="form-checkbox">
                        <input type="checkbox" id="gen-special" onchange="App.generatePassword()">
                        <span>Special (!@#$...)</span>
                    </label>
                </div>
            </div>
        `;
        generatePassword();
    }

    /**
     * Switch to generator view.
     */
    function showGeneratorView() {
        currentView = 'generator';
        selectedEntryId = null;
        renderMainContent();
    }

    /**
     * Switch to settings view.
     */
    function showSettingsView() {
        currentView = 'settings';
        selectedEntryId = null;
        renderMainContent();
    }

    // ==================== Loading Overlay ====================

    /**
     * Show loading overlay.
     * @param {string} message
     */
    function showLoading(message) {
        let overlay = document.getElementById('loading-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'loading-overlay';
            overlay.className = 'loading-overlay';
            document.body.appendChild(overlay);
        }
        overlay.innerHTML = `
            <div class="loading-box">
                <div class="spinner"></div>
                <div class="loading-text">${UIModule.escapeHtml(message || 'Loading...')}</div>
            </div>
        `;
        overlay.classList.remove('hidden');
    }

    /**
     * Hide loading overlay.
     */
    function hideLoading() {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) overlay.classList.add('hidden');
    }

    // ==================== Setup Password Strength ====================

    /**
     * Setup password strength listeners for setup/login forms.
     */
    function setupPasswordListeners() {
        const setupPw = document.getElementById('setup-password');
        if (setupPw) {
            setupPw.addEventListener('input', () => {
                UIModule.updateStrengthBar(setupPw.value, 'setup-strength');
            });
        }
    }

    // ==================== Public API ====================

    return {
        init,
        handleSetup,
        handleLogin,
        handleLock,
        manualLock,
        renderSidebar,
        renderEntries,
        showAddEntry,
        saveEntry,
        editEntry,
        confirmDeleteEntry,
        toggleFavorite,
        viewEntry,
        togglePasswordVisibility,
        showEntriesView,
        handleSearch,
        filterByCategory,
        filterFavorites,
        initGenerator,
        generatePassword,
        fillGeneratedPassword,
        copyGeneratedPassword,
        handleExport,
        showImportDialog,
        handleImport,
        renderSettings,
        updateAutoLock,
        handleExportDirect,
        confirmDestroyVault,
        renderMainContent,
        showGeneratorView,
        showSettingsView,
        setupPasswordListeners
    };
})();

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    App.init();
    App.setupPasswordListeners();
});
