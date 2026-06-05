/**
 * CloudVault - Import/Export Module
 * Handles encrypted JSON export/import and CSV import.
 */
const ImportExportModule = (() => {
    'use strict';

    /**
     * Export all vault entries as an encrypted JSON file.
     * The exported file contains encrypted data and requires the master password to import.
     * @param {string} masterPassword
     * @returns {Promise<{blob: Blob, filename: string}>}
     */
    async function exportEncrypted(masterPassword) {
        const entries = await StorageModule.getAllEntries();
        const exportData = {
            version: 1,
            app: 'CloudVault',
            exportDate: new Date().toISOString(),
            entries: entries
        };

        const jsonStr = JSON.stringify(exportData, null, 2);
        const encrypted = await CryptoModule.encrypt(jsonStr, masterPassword);

        const fileData = {
            version: 1,
            app: 'CloudVault',
            exportDate: exportData.exportDate,
            encryptedData: encrypted.encryptedData,
            salt: encrypted.salt,
            iv: encrypted.iv
        };

        const blob = new Blob([JSON.stringify(fileData, null, 2)], { type: 'application/json' });
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const filename = `cloudvault-backup-${timestamp}.json`;

        return { blob, filename };
    }

    /**
     * Import entries from an encrypted CloudVault JSON file.
     * @param {File} file - The uploaded file
     * @param {string} masterPassword - Master password to decrypt
     * @param {boolean} merge - If true, merge with existing entries; if false, replace all
     * @returns {Promise<{imported: number, skipped: number}>}
     */
    async function importEncrypted(file, masterPassword, merge = true) {
        const text = await file.text();
        const fileData = JSON.parse(text);

        if (fileData.app !== 'CloudVault' || !fileData.encryptedData) {
            throw new Error('Invalid CloudVault export file');
        }

        const jsonStr = await CryptoModule.decrypt(
            fileData.encryptedData,
            fileData.salt,
            fileData.iv,
            masterPassword
        );

        const exportData = JSON.parse(jsonStr);
        const entries = exportData.entries || [];

        if (!merge) {
            await StorageModule.clearVault();
        }

        let imported = 0;
        let skipped = 0;

        for (const entry of entries) {
            try {
                // Verify the entry can be decrypted with the current password
                if (entry.encryptedData) {
                    await CryptoModule.decrypt(
                        entry.encryptedData,
                        entry.salt,
                        entry.iv,
                        masterPassword
                    );
                }
                await StorageModule.saveEntry(entry);
                imported++;
            } catch (e) {
                skipped++;
            }
        }

        return { imported, skipped };
    }

    /**
     * Import entries from a CSV file.
     * Expected columns: name, username, password, url, notes, category
     * Compatible with common password manager CSV formats.
     * @param {File} file - The uploaded CSV file
     * @param {string} masterPassword - Master password to encrypt imported entries
     * @returns {Promise<{imported: number, skipped: number}>}
     */
    async function importCSV(file, masterPassword) {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter(line => line.trim());

        if (lines.length < 2) {
            throw new Error('CSV file is empty or has no data rows');
        }

        // Parse header - try to detect column names
        const headerLine = lines[0];
        const delimiter = headerLine.includes('\t') ? '\t' : ',';
        const headers = parseCSVLine(headerLine, delimiter).map(h => h.toLowerCase().trim());

        // Map common column names to our fields
        const columnMap = {
            name: findColumnIndex(headers, ['name', 'title', 'site', 'website']),
            username: findColumnIndex(headers, ['username', 'user', 'login', 'email', 'account']),
            password: findColumnIndex(headers, ['password', 'pass', 'passwd', 'secret']),
            url: findColumnIndex(headers, ['url', 'uri', 'website', 'link', 'href']),
            notes: findColumnIndex(headers, ['notes', 'note', 'comment', 'memo', 'extra']),
            category: findColumnIndex(headers, ['category', 'group', 'folder', 'type'])
        };

        let imported = 0;
        let skipped = 0;

        for (let i = 1; i < lines.length; i++) {
            try {
                const values = parseCSVLine(lines[i], delimiter);
                const name = values[columnMap.name] || `Imported ${i}`;
                const username = values[columnMap.username] || '';
                const password = values[columnMap.password] || '';
                const url = values[columnMap.url] || '';
                const notes = values[columnMap.notes] || '';
                const category = mapCategory(values[columnMap.category] || '');

                if (!password && !username) {
                    skipped++;
                    continue;
                }

                await VaultModule.createEntry({
                    name,
                    username,
                    password,
                    url,
                    notes,
                    category,
                    favorite: false
                });
                imported++;
            } catch (e) {
                skipped++;
            }
        }

        return { imported, skipped };
    }

    /**
     * Parse a single CSV line, handling quoted fields.
     * @param {string} line
     * @param {string} delimiter
     * @returns {string[]}
     */
    function parseCSVLine(line, delimiter) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (inQuotes) {
                if (char === '"' && line[i + 1] === '"') {
                    current += '"';
                    i++;
                } else if (char === '"') {
                    inQuotes = false;
                } else {
                    current += char;
                }
            } else {
                if (char === '"') {
                    inQuotes = true;
                } else if (char === delimiter) {
                    result.push(current.trim());
                    current = '';
                } else {
                    current += char;
                }
            }
        }
        result.push(current.trim());
        return result;
    }

    /**
     * Find the index of a column matching any of the candidate names.
     * @param {string[]} headers
     * @param {string[]} candidates
     * @returns {number} Index or -1
     */
    function findColumnIndex(headers, candidates) {
        for (const candidate of candidates) {
            const idx = headers.indexOf(candidate);
            if (idx !== -1) return idx;
        }
        return -1;
    }

    /**
     * Map a category string to a valid CloudVault category ID.
     * @param {string} categoryStr
     * @returns {string}
     */
    function mapCategory(categoryStr) {
        const lower = categoryStr.toLowerCase();
        if (lower.includes('social') || lower.includes('facebook') || lower.includes('twitter') || lower.includes('instagram')) return 'social';
        if (lower.includes('email') || lower.includes('mail') || lower.includes('gmail') || lower.includes('outlook')) return 'email';
        if (lower.includes('finance') || lower.includes('bank') || lower.includes('payment') || lower.includes('credit')) return 'finance';
        if (lower.includes('work') || lower.includes('office') || lower.includes('corporate') || lower.includes('business')) return 'work';
        return 'other';
    }

    /**
     * Trigger a file download in the browser.
     * @param {Blob} blob
     * @param {string} filename
     */
    function downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    return {
        exportEncrypted,
        importEncrypted,
        importCSV,
        downloadBlob
    };
})();
