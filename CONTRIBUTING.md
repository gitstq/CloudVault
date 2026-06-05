# Contributing to CloudVault

Thank you for your interest in contributing to CloudVault! This document provides guidelines for contributing to this project.

## Project Overview

CloudVault is a lightweight, zero-dependency, client-side password manager built with vanilla HTML, CSS, and JavaScript. All data is encrypted using the Web Crypto API and stored locally in IndexedDB.

## Getting Started

1. Clone the repository
2. Open `index.html` in a modern web browser (Chrome, Firefox, Edge, Safari)
3. No build tools or npm installation required

## Development Guidelines

### Code Style
- Use ES6+ JavaScript syntax
- Follow the existing module pattern (IIFE with revealed module pattern)
- Use English for all code comments
- Use semantic HTML tags
- CSS variables for theme colors
- No `console.log` statements in production code

### File Structure
```
cloudvault/
├── index.html          # Main entry point
├── css/
│   └── style.css       # Custom styles (complements Tailwind)
├── js/
│   ├── app.js          # Main application logic
│   ├── crypto.js       # Encryption/decryption (AES-GCM)
│   ├── storage.js      # IndexedDB storage
│   ├── vault.js        # Vault management
│   ├── generator.js    # Password generator
│   ├── import-export.js # Import/export functionality
│   └── ui.js           # UI interactions
```

### Commit Messages
- Use clear, descriptive commit messages
- Prefix with type: `feat:`, `fix:`, `docs:`, `style:`, `refactor:`

## Security Considerations

- Never store the master password in plain text
- All cryptographic operations must use the Web Crypto API
- Do not introduce any network requests
- Validate all user inputs
- Report security vulnerabilities privately

## Pull Request Process

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly in multiple browsers
5. Submit a pull request with a clear description

## Reporting Issues

When reporting bugs, please include:
- Browser name and version
- Operating system
- Steps to reproduce
- Expected vs actual behavior
- Screenshots if applicable

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
