/**
 * Error Monitoring Service for Login Portal
 * 
 * Provides centralized error handling and logging
 */

import { config } from '../config/environment';

class ErrorMonitoringService {
    constructor() {
        this.isProduction = config.app.isProduction;
        this.errorReportingEnabled = config.app.errorReportingEnabled;
        this.appVersion = config.app.version;
        this.sessionId = this.generateSessionId();

        // Initialize error monitoring
        this.init();
    }

    /**
     * Initialize error monitoring
     */
    init() {
        // Global error handler for unhandled errors
        window.addEventListener('error', (event) => {
            this.captureError(event.error, {
                type: 'javascript_error',
                filename: event.filename,
                lineno: event.lineno,
                colno: event.colno
            });
        });

        // Global handler for unhandled promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            this.captureError(event.reason, {
                type: 'unhandled_promise_rejection'
            });
        });

        console.log(`🔍 Error monitoring initialized (${this.isProduction ? 'production' : 'development'} mode)`);
    }

    /**
     * Generate unique session ID
     */
    generateSessionId() {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Capture and log errors
     */
    captureError(error, context = {}) {
        const errorInfo = {
            message: error?.message || 'Unknown error',
            stack: error?.stack,
            timestamp: new Date().toISOString(),
            sessionId: this.sessionId,
            appVersion: this.appVersion,
            userAgent: navigator.userAgent,
            url: window.location.href,
            ...context
        };

        // Always log to console in development
        if (!this.isProduction) {
            console.error('🚨 Error captured:', errorInfo);
        }

        // Log to local storage for debugging
        this.logToLocalStorage(errorInfo);

        // Send to error reporting service in production
        if (this.isProduction && this.errorReportingEnabled) {
            this.sendToErrorReporting(errorInfo);
        }

        return errorInfo;
    }

    /**
     * Log authentication errors specifically
     */
    captureAuthError(error, context = {}) {
        const authErrorInfo = {
            type: 'authentication_error',
            ...context
        };

        return this.captureError(error, authErrorInfo);
    }

    /**
     * Log API errors specifically
     */
    captureApiError(error, requestInfo = {}) {
        const apiErrorInfo = {
            type: 'api_error',
            status: error.response?.status,
            statusText: error.response?.statusText,
            responseData: error.response?.data,
            requestUrl: requestInfo.url,
            requestMethod: requestInfo.method,
            requestData: requestInfo.data
        };

        return this.captureError(error, apiErrorInfo);
    }

    /**
     * Log to local storage for debugging
     */
    logToLocalStorage(info) {
        try {
            const logs = JSON.parse(localStorage.getItem('login_error_logs') || '[]');
            logs.push(info);

            // Keep only last 50 logs to prevent storage overflow
            const recentLogs = logs.slice(-50);
            localStorage.setItem('login_error_logs', JSON.stringify(recentLogs));
        } catch (e) {
            console.warn('Failed to log to localStorage:', e);
        }
    }

    /**
     * Send error to external error reporting service
     */
    async sendToErrorReporting(errorInfo) {
        try {
            // In a real application, you would send this to services like:
            // - Sentry
            // - Bugsnag
            // - LogRocket
            // - Custom error tracking endpoint

            await fetch(`${config.api.baseUrl}/api/errors`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(errorInfo)
            });
        } catch (e) {
            console.warn('Failed to send error to reporting service:', e);
        }
    }

    /**
     * Get error logs for debugging
     */
    getErrorLogs() {
        try {
            return JSON.parse(localStorage.getItem('login_error_logs') || '[]');
        } catch {
            return [];
        }
    }

    /**
     * Clear error logs
     */
    clearErrorLogs() {
        localStorage.removeItem('login_error_logs');
    }

    /**
     * Log custom events/info
     */
    logInfo(message, context = {}) {
        const info = {
            type: 'info',
            message,
            timestamp: new Date().toISOString(),
            sessionId: this.sessionId,
            ...context
        };

        if (!this.isProduction) {
            console.log('ℹ️', message, context);
        }

        this.logToLocalStorage(info);
    }

    /**
     * Log custom warnings
     */
    logWarning(message, context = {}) {
        const warning = {
            type: 'warning',
            message,
            timestamp: new Date().toISOString(),
            sessionId: this.sessionId,
            ...context
        };

        console.warn('⚠️', message, context);
        this.logToLocalStorage(warning);
    }
}

// Create singleton instance
const errorMonitoring = new ErrorMonitoringService();

export default errorMonitoring;
