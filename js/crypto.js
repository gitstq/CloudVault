/**
 * CloudVault - Crypto Module
 * Handles AES-256-GCM encryption/decryption and PBKDF2 key derivation.
 * Uses only the Web Crypto API (SubtleCrypto).
 */
const CryptoModule = (() => {
    'use strict';

    const PBKDF2_ITERATIONS = 600000;
    const KEY_LENGTH = 256;
    const SALT_LENGTH = 16;
    const IV_LENGTH = 12;
    const HASH_ALGORITHM = 'SHA-256';

    /**
     * Generate a cryptographic random byte array.
     * @param {number} length - Number of bytes to generate
     * @returns {Uint8Array}
     */
    function generateRandomBytes(length) {
        return crypto.getRandomValues(new Uint8Array(length));
    }

    /**
     * Convert a string to Uint8Array using TextEncoder.
     * @param {string} str
     * @returns {Uint8Array}
     */
    function stringToBytes(str) {
        return new TextEncoder().encode(str);
    }

    /**
     * Convert Uint8Array to base64 string.
     * @param {Uint8Array} bytes
     * @returns {string}
     */
    function bytesToBase64(bytes) {
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    }

    /**
     * Convert base64 string to Uint8Array.
     * @param {string} base64
     * @returns {Uint8Array}
     */
    function base64ToBytes(base64) {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
    }

    /**
     * Derive an AES-256-GCM key from a master password using PBKDF2.
     * @param {string} masterPassword - The user's master password
     * @param {Uint8Array} salt - Random salt
     * @returns {Promise<CryptoKey>}
     */
    async function deriveKey(masterPassword, salt) {
        const keyMaterial = await crypto.subtle.importKey(
            'raw',
            stringToBytes(masterPassword),
            'PBKDF2',
            false,
            ['deriveKey']
        );

        return crypto.subtle.deriveKey(
            {
                name: 'PBKDF2',
                salt: salt,
                iterations: PBKDF2_ITERATIONS,
                hash: HASH_ALGORITHM
            },
            keyMaterial,
            {
                name: 'AES-GCM',
                length: KEY_LENGTH
            },
            false,
            ['encrypt', 'decrypt']
        );
    }

    /**
     * Derive a verification hash from the master password.
     * This hash is stored to verify the master password on login.
     * The hash itself is derived using PBKDF2 with a separate salt.
     * @param {string} masterPassword
     * @returns {Promise<{hash: string, salt: string}>}
     */
    async function deriveVerificationHash(masterPassword) {
        const salt = generateRandomBytes(SALT_LENGTH);
        const keyMaterial = await crypto.subtle.importKey(
            'raw',
            stringToBytes(masterPassword),
            'PBKDF2',
            false,
            ['deriveBits']
        );

        const bits = await crypto.subtle.deriveBits(
            {
                name: 'PBKDF2',
                salt: salt,
                iterations: PBKDF2_ITERATIONS,
                hash: HASH_ALGORITHM
            },
            keyMaterial,
            KEY_LENGTH
        );

        const hash = new Uint8Array(bits);
        return {
            hash: bytesToBase64(hash),
            salt: bytesToBase64(salt)
        };
    }

    /**
     * Verify a master password against a stored verification hash.
     * @param {string} masterPassword
     * @param {string} storedHash - Base64 encoded hash
     * @param {string} storedSalt - Base64 encoded salt
     * @returns {Promise<boolean>}
     */
    async function verifyMasterPassword(masterPassword, storedHash, storedSalt) {
        const salt = base64ToBytes(storedSalt);
        const keyMaterial = await crypto.subtle.importKey(
            'raw',
            stringToBytes(masterPassword),
            'PBKDF2',
            false,
            ['deriveBits']
        );

        const bits = await crypto.subtle.deriveBits(
            {
                name: 'PBKDF2',
                salt: salt,
                iterations: PBKDF2_ITERATIONS,
                hash: HASH_ALGORITHM
            },
            keyMaterial,
            KEY_LENGTH
        );

        const computedHash = bytesToBase64(new Uint8Array(bits));
        return computedHash === storedHash;
    }

    /**
     * Encrypt plaintext data using AES-256-GCM.
     * @param {string} plaintext - JSON stringified data
     * @param {string} masterPassword - The user's master password
     * @returns {Promise<{encryptedData: string, salt: string, iv: string}>}
     */
    async function encrypt(plaintext, masterPassword) {
        const salt = generateRandomBytes(SALT_LENGTH);
        const iv = generateRandomBytes(IV_LENGTH);
        const key = await deriveKey(masterPassword, salt);

        const encrypted = await crypto.subtle.encrypt(
            {
                name: 'AES-GCM',
                iv: iv
            },
            key,
            stringToBytes(plaintext)
        );

        return {
            encryptedData: bytesToBase64(new Uint8Array(encrypted)),
            salt: bytesToBase64(salt),
            iv: bytesToBase64(iv)
        };
    }

    /**
     * Decrypt ciphertext data using AES-256-GCM.
     * @param {string} encryptedDataBase64 - Base64 encoded ciphertext
     * @param {string} saltBase64 - Base64 encoded salt
     * @param {string} ivBase64 - Base64 encoded IV
     * @param {string} masterPassword - The user's master password
     * @returns {Promise<string>} Decrypted plaintext
     */
    async function decrypt(encryptedDataBase64, saltBase64, ivBase64, masterPassword) {
        const salt = base64ToBytes(saltBase64);
        const iv = base64ToBytes(ivBase64);
        const encryptedData = base64ToBytes(encryptedDataBase64);
        const key = await deriveKey(masterPassword, salt);

        const decrypted = await crypto.subtle.decrypt(
            {
                name: 'AES-GCM',
                iv: iv
            },
            key,
            encryptedData
        );

        return new TextDecoder().decode(decrypted);
    }

    /**
     * Evaluate password strength (0-4 scale).
     * @param {string} password
     * @returns {number} 0=very weak, 1=weak, 2=fair, 3=strong, 4=very strong
     */
    function evaluatePasswordStrength(password) {
        if (!password || password.length === 0) return 0;

        let score = 0;
        const len = password.length;

        // Length scoring
        if (len >= 8) score++;
        if (len >= 12) score++;
        if (len >= 16) score++;

        // Character variety
        if (/[a-z]/.test(password)) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^a-zA-Z0-9]/.test(password)) score++;

        // Penalty for common patterns
        if (/^[a-zA-Z]+$/.test(password)) score--;
        if (/^[0-9]+$/.test(password)) score--;
        if (/(.)\1{2,}/.test(password)) score--;
        if (/^(123|abc|qwerty|password|admin)/i.test(password)) score -= 2;

        // Clamp to 0-4
        return Math.max(0, Math.min(4, Math.floor(score / 1.5)));
    }

    /**
     * Get a human-readable label for password strength level.
     * @param {number} level
     * @returns {string}
     */
    function getStrengthLabel(level) {
        const labels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];
        return labels[level] || 'Unknown';
    }

    /**
     * Get CSS class suffix for password strength indicator.
     * @param {number} level
     * @returns {string}
     */
    function getStrengthClass(level) {
        const classes = ['danger', 'warning', 'info', 'success', 'success'];
        return classes[level] || 'danger';
    }

    return {
        encrypt,
        decrypt,
        deriveVerificationHash,
        verifyMasterPassword,
        evaluatePasswordStrength,
        getStrengthLabel,
        getStrengthClass,
        generateRandomBytes,
        stringToBytes,
        bytesToBase64,
        base64ToBytes
    };
})();
