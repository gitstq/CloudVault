/**
 * CloudVault - UI Module
 * Handles all UI interactions: rendering, events, toasts, modals, theme, clipboard.
 */
const UIModule = (() => {
    'use strict';

    let clipboardTimeout = null;
    let autoLockTimeout = null;
    let currentTheme = 'light';

    // ==================== Toast Notifications ====================

    /**
     * Show a toast notification.
     * @param {string} message
     * @param {string} type - 'success', 'error', 'warning', 'info'
     * @param {number} duration - Duration in ms
     */
    function showToast(message, type = 'info', duration = 3000) {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;

        const icons = {
            success: '\u2705',
            error: '\u274C',
            warning: '\u26A0\uFE0F',
            info: '\u2139\uFE0F'
        };

        toast.innerHTML = `
            <span class="toast-icon">${icons[type] || icons.info}</span>
            <span class="toast-message">${escapeHtml(message)}</span>
            <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
        `;

        container.appendChild(toast);

        // Trigger animation
        requestAnimationFrame(() => {
            toast.classList.add('toast-show');
        });

        setTimeout(() => {
            toast.classList.remove('toast-show');
            toast.classList.add('toast-hide');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    // ==================== Modal ====================

    /**
     * Show a modal dialog.
     * @param {Object} options
     * @param {string} options.title
     * @param {string} options.content - HTML content
     * @param {string} options.confirmText
     * @param {string} options.cancelText
     * @param {Function} options.onConfirm
     * @param {Function} options.onCancel
     * @returns {HTMLElement}
     */
    function showModal(options = {}) {
        const modal = document.getElementById('modal-overlay');
        const modalTitle = document.getElementById('modal-title');
        const modalBody = document.getElementById('modal-body');
        const modalConfirm = document.getElementById('modal-confirm');
        const modalCancel = document.getElementById('modal-cancel');

        if (!modal) return null;

        modalTitle.textContent = options.title || 'Confirm';
        modalBody.innerHTML = options.content || '';
        modalConfirm.textContent = options.confirmText || 'Confirm';
        modalCancel.textContent = options.cancelText || 'Cancel';

        modalConfirm.onclick = () => {
            hideModal();
            if (options.onConfirm) options.onConfirm();
        };

        modalCancel.onclick = () => {
            hideModal();
            if (options.onCancel) options.onCancel();
        };

        modal.classList.remove('hidden');
        modal.classList.add('modal-enter');
        requestAnimationFrame(() => {
            modal.classList.remove('modal-enter');
        });

        return modal;
    }

    /**
     * Hide the modal dialog.
     */
    function hideModal() {
        const modal = document.getElementById('modal-overlay');
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    // ==================== Clipboard ====================

    /**
     * Copy text to clipboard with auto-clear after 30 seconds.
     * @param {string} text
     * @param {string} label - Description for the toast
     */
    async function copyToClipboard(text, label = 'Password') {
        try {
            await navigator.clipboard.writeText(text);
            showToast(`${label} copied to clipboard. Will auto-clear in 30s.`, 'success');

            // Auto-clear clipboard after 30 seconds
            if (clipboardTimeout) clearTimeout(clipboardTimeout);
            clipboardTimeout = setTimeout(async () => {
                try {
                    await navigator.clipboard.writeText('');
                } catch (e) {
                    // Clipboard clear may fail in some browsers
                }
            }, 30000);
        } catch (e) {
            // Fallback for older browsers
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            showToast(`${label} copied to clipboard.`, 'success');
        }
    }

    // ==================== Theme ====================

    /**
     * Initialize theme from stored preference or system preference.
     */
    async function initTheme() {
        const savedTheme = await StorageModule.getSetting('theme');
        if (savedTheme) {
            setTheme(savedTheme);
        } else {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            setTheme(prefersDark ? 'dark' : 'light');
        }
    }

    /**
     * Set the application theme.
     * @param {string} theme - 'light' or 'dark'
     */
    async function setTheme(theme) {
        currentTheme = theme;
        document.documentElement.setAttribute('data-theme', theme);
        await StorageModule.saveSetting('theme', theme);

        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.textContent = theme === 'dark' ? '\u2600\uFE0F' : '\uD83C\uDF19';
            themeToggle.title = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
        }
    }

    /**
     * Toggle between light and dark themes.
     */
    function toggleTheme() {
        setTheme(currentTheme === 'dark' ? 'light' : 'dark');
    }

    // ==================== Auto-Lock ====================

    /**
     * Setup auto-lock timer based on user inactivity.
     * @param {number} timeoutMinutes - Lock after this many minutes of inactivity
     * @param {Function} onLock - Callback when auto-lock triggers
     */
    function setupAutoLock(timeoutMinutes, onLock) {
        clearAutoLock();

        if (timeoutMinutes <= 0) return;

        const timeoutMs = timeoutMinutes * 60 * 1000;

        const resetTimer = () => {
            clearAutoLock();
            autoLockTimeout = setTimeout(() => {
                if (onLock) onLock();
            }, timeoutMs);
        };

        // Listen for user activity
        const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart'];
        events.forEach(event => {
            document.addEventListener(event, resetTimer, { passive: true });
        });

        resetTimer();
    }

    /**
     * Clear the auto-lock timer.
     */
    function clearAutoLock() {
        if (autoLockTimeout) {
            clearTimeout(autoLockTimeout);
            autoLockTimeout = null;
        }
    }

    // ==================== Password Strength Bar ====================

    /**
     * Update the password strength indicator.
     * @param {string} password
     * @param {string} barId - ID of the strength bar container
     */
    function updateStrengthBar(password, barId = 'strength-bar') {
        const bar = document.getElementById(barId);
        if (!bar) return;

        const level = CryptoModule.evaluatePasswordStrength(password);
        const label = CryptoModule.getStrengthLabel(level);
        const cls = CryptoModule.getStrengthClass(level);

        bar.innerHTML = `
            <div class="strength-track">
                <div class="strength-fill strength-${cls}" style="width: ${(level / 4) * 100}%"></div>
            </div>
            <span class="strength-label strength-text-${cls}">${label}</span>
        `;
    }

    // ==================== View Management ====================

    /**
     * Switch between views (screens).
     * @param {string} viewId - The ID of the view to show
     */
    function showView(viewId) {
        document.querySelectorAll('.view').forEach(view => {
            view.classList.add('hidden');
        });
        const target = document.getElementById(viewId);
        if (target) {
            target.classList.remove('hidden');
            target.classList.add('view-enter');
            requestAnimationFrame(() => {
                target.classList.remove('view-enter');
            });
        }
    }

    // ==================== Utilities ====================

    /**
     * Escape HTML to prevent XSS.
     * @param {string} str
     * @returns {string}
     */
    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        // Also escape double quotes for safe use in HTML attributes
        return div.innerHTML.replace(/"/g, '&quot;');
    }

    /**
     * Format a date string for display.
     * @param {string} isoString
     * @returns {string}
     */
    function formatDate(isoString) {
        try {
            const date = new Date(isoString);
            return date.toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            return isoString;
        }
    }

    /**
     * Get the current theme.
     * @returns {string}
     */
    function getTheme() {
        return currentTheme;
    }

    return {
        showToast,
        showModal,
        hideModal,
        copyToClipboard,
        initTheme,
        setTheme,
        toggleTheme,
        setupAutoLock,
        clearAutoLock,
        updateStrengthBar,
        showView,
        escapeHtml,
        formatDate,
        getTheme
    };
})();
