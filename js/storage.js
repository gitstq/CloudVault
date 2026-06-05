/**
 * CloudVault - Storage Module
 * Handles all IndexedDB operations for persistent local storage.
 */
const StorageModule = (() => {
    'use strict';

    const DB_NAME = 'CloudVaultDB';
    const DB_VERSION = 1;
    let dbInstance = null;

    /**
     * Initialize and open the IndexedDB database.
     * @returns {Promise<IDBDatabase>}
     */
    function openDatabase() {
        return new Promise((resolve, reject) => {
            if (dbInstance) {
                resolve(dbInstance);
                return;
            }

            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Store for vault entries (encrypted)
                if (!db.objectStoreNames.contains('vault')) {
                    const vaultStore = db.createObjectStore('vault', { keyPath: 'id' });
                    vaultStore.createIndex('category', 'category', { unique: false });
                    vaultStore.createIndex('favorite', 'favorite', { unique: false });
                    vaultStore.createIndex('updatedAt', 'updatedAt', { unique: false });
                }

                // Store for app settings
                if (!db.objectStoreNames.contains('settings')) {
                    db.createObjectStore('settings', { keyPath: 'key' });
                }

                // Store for verification hash (to check master password)
                if (!db.objectStoreNames.contains('auth')) {
                    db.createObjectStore('auth', { keyPath: 'key' });
                }
            };

            request.onsuccess = (event) => {
                dbInstance = event.target.result;
                resolve(dbInstance);
            };

            request.onerror = (event) => {
                reject(new Error('Failed to open database: ' + event.target.error));
            };
        });
    }

    /**
     * Perform a transaction on an object store.
     * @param {string} storeName
     * @param {string} mode - 'readonly' or 'readwrite'
     * @param {function} callback - Receives the IDBObjectStore
     * @returns {Promise}
     */
    async function withStore(storeName, mode, callback) {
        const db = await openDatabase();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, mode);
            const store = tx.objectStore(storeName);
            const result = callback(store);

            if (result && result.onsuccess !== undefined) {
                result.onsuccess = (e) => resolve(e.target.result);
                result.onerror = (e) => reject(new Error('Store operation failed: ' + e.target.error));
            } else {
                tx.oncomplete = () => resolve(result);
                tx.onerror = (e) => reject(new Error('Transaction failed: ' + e.target.error));
            }
        });
    }

    /**
     * Save a vault entry.
     * @param {Object} entry - The vault entry object
     * @returns {Promise}
     */
    async function saveEntry(entry) {
        return withStore('vault', 'readwrite', (store) => {
            return store.put(entry);
        });
    }

    /**
     * Get a vault entry by ID.
     * @param {string} id
     * @returns {Promise<Object|null>}
     */
    async function getEntry(id) {
        return withStore('vault', 'readonly', (store) => {
            return store.get(id);
        });
    }

    /**
     * Get all vault entries.
     * @returns {Promise<Object[]>}
     */
    async function getAllEntries() {
        return withStore('vault', 'readonly', (store) => {
            return store.getAll();
        });
    }

    /**
     * Delete a vault entry by ID.
     * @param {string} id
     * @returns {Promise}
     */
    async function deleteEntry(id) {
        return withStore('vault', 'readwrite', (store) => {
            return store.delete(id);
        });
    }

    /**
     * Clear all vault entries.
     * @returns {Promise}
     */
    async function clearVault() {
        return withStore('vault', 'readwrite', (store) => {
            return store.clear();
        });
    }

    /**
     * Save a setting value.
     * @param {string} key
     * @param {*} value
     * @returns {Promise}
     */
    async function saveSetting(key, value) {
        return withStore('settings', 'readwrite', (store) => {
            return store.put({ key, value });
        });
    }

    /**
     * Get a setting value.
     * @param {string} key
     * @returns {Promise<*|null>}
     */
    async function getSetting(key) {
        const result = await withStore('settings', 'readonly', (store) => {
            return store.get(key);
        });
        return result ? result.value : null;
    }

    /**
     * Save the verification hash and salt for master password.
     * @param {string} hash
     * @param {string} salt
     * @returns {Promise}
     */
    async function saveVerificationData(hash, salt) {
        return withStore('auth', 'readwrite', (store) => {
            return store.put({ key: 'verification', hash, salt });
        });
    }

    /**
     * Get the verification hash and salt.
     * @returns {Promise<{hash: string, salt: string}|null>}
     */
    async function getVerificationData() {
        return withStore('auth', 'readonly', (store) => {
            return store.get('verification');
        });
    }

    /**
     * Check if a master password has been set (vault is initialized).
     * @returns {Promise<boolean>}
     */
    async function isVaultInitialized() {
        const data = await getVerificationData();
        return data !== undefined && data !== null;
    }

    /**
     * Destroy all data (used for reset).
     * @returns {Promise}
     */
    async function destroyAll() {
        const db = await openDatabase();
        return new Promise((resolve, reject) => {
            const storeNames = ['vault', 'settings', 'auth'];
            const tx = db.transaction(storeNames, 'readwrite');
            storeNames.forEach(name => tx.objectStore(name).clear());
            tx.oncomplete = () => resolve();
            tx.onerror = (e) => reject(new Error('Failed to destroy data: ' + e.target.error));
        });
    }

    return {
        openDatabase,
        saveEntry,
        getEntry,
        getAllEntries,
        deleteEntry,
        clearVault,
        saveSetting,
        getSetting,
        saveVerificationData,
        getVerificationData,
        isVaultInitialized,
        destroyAll
    };
})();
