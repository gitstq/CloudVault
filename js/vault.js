/**
 * CloudVault - Vault Management Module
 * Manages vault entries: CRUD operations, search, filter, and categorization.
 * All data is encrypted before storage and decrypted on retrieval.
 */
const VaultModule = (() => {
    'use strict';

    const CATEGORIES = [
        { id: 'social', label: 'Social Media', icon: '\uD83D\uDCAC' },
        { id: 'email', label: 'Email', icon: '\uD83D\uDCE7' },
        { id: 'finance', label: 'Finance', icon: '\uD83D\uDCB3' },
        { id: 'work', label: 'Work', icon: '\uD83D\uDCBC' },
        { id: 'other', label: 'Other', icon: '\uD83D\uDCC1' }
    ];

    let currentMasterPassword = null;
    let decryptedEntries = [];

    /**
     * Initialize the vault with the master password.
     * @param {string} masterPassword
     */
    function init(masterPassword) {
        currentMasterPassword = masterPassword;
    }

    /**
     * Generate a unique ID for a vault entry.
     * @returns {string}
     */
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Create a new vault entry.
     * @param {Object} data - Entry data (name, username, password, url, notes, category, favorite)
     * @returns {Promise<Object>} The created entry (without decrypted password)
     */
    async function createEntry(data) {
        const id = generateId();
        const now = new Date().toISOString();

        const plainData = JSON.stringify({
            username: data.username || '',
            password: data.password || '',
            url: data.url || '',
            notes: data.notes || ''
        });

        const encrypted = await CryptoModule.encrypt(plainData, currentMasterPassword);

        const entry = {
            id,
            name: data.name || 'Untitled',
            category: data.category || 'other',
            favorite: data.favorite || false,
            encryptedData: encrypted.encryptedData,
            salt: encrypted.salt,
            iv: encrypted.iv,
            createdAt: now,
            updatedAt: now
        };

        await StorageModule.saveEntry(entry);
        decryptedEntries.push({ ...entry, _decrypted: JSON.parse(plainData) });
        return entry;
    }

    /**
     * Update an existing vault entry.
     * @param {string} id - Entry ID
     * @param {Object} data - Updated data
     * @returns {Promise<Object>}
     */
    async function updateEntry(id, data) {
        const existing = await StorageModule.getEntry(id);
        if (!existing) throw new Error('Entry not found');

        const now = new Date().toISOString();

        // Decrypt existing data to merge
        let existingDecrypted = { username: '', password: '', url: '', notes: '' };
        try {
            const plain = await CryptoModule.decrypt(
                existing.encryptedData,
                existing.salt,
                existing.iv,
                currentMasterPassword
            );
            existingDecrypted = JSON.parse(plain);
        } catch (e) {
            // If decryption fails, start fresh
        }

        const mergedData = {
            username: data.username !== undefined ? data.username : existingDecrypted.username,
            password: data.password !== undefined ? data.password : existingDecrypted.password,
            url: data.url !== undefined ? data.url : existingDecrypted.url,
            notes: data.notes !== undefined ? data.notes : existingDecrypted.notes
        };

        const plainData = JSON.stringify(mergedData);
        const encrypted = await CryptoModule.encrypt(plainData, currentMasterPassword);

        const updated = {
            ...existing,
            name: data.name !== undefined ? data.name : existing.name,
            category: data.category !== undefined ? data.category : existing.category,
            favorite: data.favorite !== undefined ? data.favorite : existing.favorite,
            encryptedData: encrypted.encryptedData,
            salt: encrypted.salt,
            iv: encrypted.iv,
            updatedAt: now
        };

        await StorageModule.saveEntry(updated);

        // Update local cache
        const idx = decryptedEntries.findIndex(e => e.id === id);
        if (idx !== -1) {
            decryptedEntries[idx] = { ...updated, _decrypted: mergedData };
        }

        return updated;
    }

    /**
     * Delete a vault entry.
     * @param {string} id
     * @returns {Promise}
     */
    async function removeEntry(id) {
        await StorageModule.deleteEntry(id);
        decryptedEntries = decryptedEntries.filter(e => e.id !== id);
    }

    /**
     * Decrypt and load all vault entries into memory.
     * @returns {Promise<Object[]>}
     */
    async function loadAllEntries() {
        const entries = await StorageModule.getAllEntries();
        decryptedEntries = [];

        for (const entry of entries) {
            try {
                const plain = await CryptoModule.decrypt(
                    entry.encryptedData,
                    entry.salt,
                    entry.iv,
                    currentMasterPassword
                );
                decryptedEntries.push({ ...entry, _decrypted: JSON.parse(plain) });
            } catch (e) {
                // Skip entries that fail to decrypt
                decryptedEntries.push({ ...entry, _decrypted: null, _error: true });
            }
        }

        return decryptedEntries;
    }

    /**
     * Get all decrypted entries.
     * @returns {Object[]}
     */
    function getEntries() {
        return decryptedEntries;
    }

    /**
     * Get a single entry with decrypted data.
     * @param {string} id
     * @returns {Object|null}
     */
    function getEntryById(id) {
        return decryptedEntries.find(e => e.id === id) || null;
    }

    /**
     * Search and filter entries.
     * @param {Object} filters
     * @param {string} filters.query - Search query (matches name, username, url, notes)
     * @param {string} filters.category - Filter by category
     * @param {boolean} filters.favoritesOnly - Show only favorites
     * @returns {Object[]}
     */
    function searchEntries(filters = {}) {
        let results = [...decryptedEntries];

        if (filters.favoritesOnly) {
            results = results.filter(e => e.favorite);
        }

        if (filters.category && filters.category !== 'all') {
            results = results.filter(e => e.category === filters.category);
        }

        if (filters.query) {
            const q = filters.query.toLowerCase();
            results = results.filter(e => {
                if (e.name && e.name.toLowerCase().includes(q)) return true;
                if (e._decrypted) {
                    if (e._decrypted.username && e._decrypted.username.toLowerCase().includes(q)) return true;
                    if (e._decrypted.url && e._decrypted.url.toLowerCase().includes(q)) return true;
                    if (e._decrypted.notes && e._decrypted.notes.toLowerCase().includes(q)) return true;
                }
                return false;
            });
        }

        // Sort: favorites first, then by updatedAt descending
        results.sort((a, b) => {
            if (a.favorite !== b.favorite) return b.favorite - a.favorite;
            return new Date(b.updatedAt) - new Date(a.updatedAt);
        });

        return results;
    }

    /**
     * Toggle the favorite status of an entry.
     * @param {string} id
     * @returns {Promise<Object>}
     */
    async function toggleFavorite(id) {
        const entry = decryptedEntries.find(e => e.id === id);
        if (!entry) throw new Error('Entry not found');
        return updateEntry(id, { favorite: !entry.favorite });
    }

    /**
     * Get the count of entries per category.
     * @returns {Object}
     */
    function getCategoryCounts() {
        const counts = {};
        CATEGORIES.forEach(c => { counts[c.id] = 0; });
        decryptedEntries.forEach(e => {
            if (counts[e.category] !== undefined) {
                counts[e.category]++;
            } else {
                counts['other']++;
            }
        });
        return counts;
    }

    /**
     * Get all available categories.
     * @returns {Object[]}
     */
    function getCategories() {
        return CATEGORIES;
    }

    /**
     * Get category info by ID.
     * @param {string} categoryId
     * @returns {Object}
     */
    function getCategoryById(categoryId) {
        return CATEGORIES.find(c => c.id === categoryId) || CATEGORIES[CATEGORIES.length - 1];
    }

    /**
     * Clear the master password from memory.
     */
    function lock() {
        currentMasterPassword = null;
        decryptedEntries = [];
    }

    /**
     * Check if vault is currently unlocked.
     * @returns {boolean}
     */
    function isUnlocked() {
        return currentMasterPassword !== null;
    }

    /**
     * Get the current master password from memory.
     * Used internally by import/export modules.
     * @returns {string|null}
     */
    function getMasterPassword() {
        return currentMasterPassword;
    }

    return {
        init,
        createEntry,
        updateEntry,
        removeEntry,
        loadAllEntries,
        getEntries,
        getEntryById,
        searchEntries,
        toggleFavorite,
        getCategoryCounts,
        getCategories,
        getCategoryById,
        lock,
        isUnlocked,
        getMasterPassword
    };
})();
