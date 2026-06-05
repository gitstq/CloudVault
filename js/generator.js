/**
 * CloudVault - Password Generator Module
 * Generates cryptographically secure random passwords
 * with configurable character sets and length.
 */
const GeneratorModule = (() => {
    'use strict';

    const CHARSETS = {
        uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        lowercase: 'abcdefghijklmnopqrstuvwxyz',
        numbers: '0123456789',
        special: '!@#$%^&*()_+-=[]{}|;:,.<>?'
    };

    /**
     * Generate a random password using crypto.getRandomValues.
     * @param {Object} options
     * @param {number} options.length - Password length (8-128)
     * @param {boolean} options.uppercase - Include uppercase letters
     * @param {boolean} options.lowercase - Include lowercase letters
     * @param {boolean} options.numbers - Include numbers
     * @param {boolean} options.special - Include special characters
     * @returns {string}
     */
    function generatePassword(options = {}) {
        const length = Math.max(8, Math.min(128, options.length || 16));
        const useUppercase = options.uppercase !== false;
        const useLowercase = options.lowercase !== false;
        const useNumbers = options.numbers !== false;
        const useSpecial = options.special || false;

        let charset = '';
        const requiredChars = [];

        if (useUppercase) {
            charset += CHARSETS.uppercase;
            requiredChars.push(CHARSETS.uppercase);
        }
        if (useLowercase) {
            charset += CHARSETS.lowercase;
            requiredChars.push(CHARSETS.lowercase);
        }
        if (useNumbers) {
            charset += CHARSETS.numbers;
            requiredChars.push(CHARSETS.numbers);
        }
        if (useSpecial) {
            charset += CHARSETS.special;
            requiredChars.push(CHARSETS.special);
        }

        // Fallback: if nothing selected, use lowercase + numbers
        if (charset.length === 0) {
            charset = CHARSETS.lowercase + CHARSETS.numbers;
            requiredChars.push(CHARSETS.lowercase, CHARSETS.numbers);
        }

        const randomValues = CryptoModule.generateRandomBytes(length);
        let password = '';

        // Ensure at least one character from each required set
        for (let i = 0; i < requiredChars.length && i < length; i++) {
            const setIndex = randomValues[i] % requiredChars[i].length;
            password += requiredChars[i][setIndex];
        }

        // Fill remaining characters
        for (let i = requiredChars.length; i < length; i++) {
            const charIndex = randomValues[i] % charset.length;
            password += charset[charIndex];
        }

        // Shuffle the password using Fisher-Yates
        const passwordArray = password.split('');
        const shuffleValues = CryptoModule.generateRandomBytes(length);
        for (let i = length - 1; i > 0; i--) {
            const j = shuffleValues[i] % (i + 1);
            const temp = passwordArray[i];
            passwordArray[i] = passwordArray[j];
            passwordArray[j] = temp;
        }

        return passwordArray.join('');
    }

    /**
     * Calculate password entropy in bits.
     * @param {string} password
     * @returns {number}
     */
    function calculateEntropy(password) {
        if (!password) return 0;

        let poolSize = 0;
        if (/[a-z]/.test(password)) poolSize += 26;
        if (/[A-Z]/.test(password)) poolSize += 26;
        if (/[0-9]/.test(password)) poolSize += 10;
        if (/[^a-zA-Z0-9]/.test(password)) poolSize += 32;

        if (poolSize === 0) return 0;
        return Math.floor(password.length * Math.log2(poolSize));
    }

    /**
     * Get a detailed analysis of password composition.
     * @param {string} password
     * @returns {Object}
     */
    function analyzePassword(password) {
        return {
            length: password.length,
            hasUppercase: /[A-Z]/.test(password),
            hasLowercase: /[a-z]/.test(password),
            hasNumbers: /[0-9]/.test(password),
            hasSpecial: /[^a-zA-Z0-9]/.test(password),
            entropy: calculateEntropy(password),
            strength: CryptoModule.evaluatePasswordStrength(password),
            strengthLabel: CryptoModule.getStrengthLabel(CryptoModule.evaluatePasswordStrength(password))
        };
    }

    return {
        generatePassword,
        calculateEntropy,
        analyzePassword,
        CHARSETS
    };
})();
