/**
 * Auth utilities for handling API key in URL parameters and local storage
 */

/**
 * Extracts API key from URL parameters and stores it in localStorage
 * This is useful when the app is loaded directly from a redirect after login
 * 
 * @returns {string|null} The API key if found in URL parameters, otherwise null
 */
export const getAndStoreApiKeyFromUrl = () => {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const apiKey = urlParams.get('apiKey');

        if (apiKey) {
            // Store API key in localStorage for future use
            localStorage.setItem('apiKey', apiKey);
            localStorage.setItem('token', apiKey);

            // Clean up URL to remove API key for security
            const cleanUrl = window.location.pathname;
            window.history.replaceState({}, document.title, cleanUrl);

            return apiKey;
        }

        return null;
    } catch (error) {
        console.error('Error processing API key from URL:', error);
        return null;
    }
};

/**
 * Gets the API key from localStorage
 * 
 * @returns {string|null} The API key if found in localStorage, otherwise null
 */
export const getApiKeyFromStorage = () => {
    return localStorage.getItem('token') || localStorage.getItem('apiKey') || null;
};

/**
 * Clears authentication data from localStorage
 */
export const clearAuthData = () => {
    localStorage.removeItem('apiKey');
    localStorage.removeItem('token');
    localStorage.removeItem('userData');
    localStorage.removeItem('userRole');
};

/**
 * Formats an API key for use in Authorization header
 * 
 * @param {string} apiKey - The raw API key
 * @returns {string} Formatted bearer token for Authorization header
 */
export const formatBearerToken = (apiKey) => {
    return apiKey ? `Bearer ${apiKey}` : '';
};
