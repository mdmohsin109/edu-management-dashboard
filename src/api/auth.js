import axios from 'axios';
import { config } from '../config/environment';
import errorMonitoring from '../services/error-monitoring';

// Configure API base URL using environment variables
const API_BASE_URL = config.api.baseUrl;

// Create axios instance with configuration
const apiClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: config.api.timeout,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add request interceptor for logging
apiClient.interceptors.request.use(
    (config) => {
        // No need to add Authorization header here
        // The token is set directly in the apiClient.defaults.headers.common after login
        // and the explicit Authorization header in the logout function

        // Log requests in debug mode
        if (!process.env.NODE_ENV === 'production' && config.app?.debugMode) {
            console.log(`🔄 API Request: ${config.method?.toUpperCase()} ${config.url}`, config.data);
        }
        return config;
    },
    (error) => {
        errorMonitoring.captureApiError(error, { stage: 'request' });
        return Promise.reject(error);
    }
);

// Add response interceptor for error handling
apiClient.interceptors.response.use(
    (response) => {
        // Log successful responses in debug mode
        if (process.env.NODE_ENV !== 'production' && config.app?.debugMode) {
            console.log(`✅ API Response: ${response.status} ${response.config.url}`, response.data);
        }
        return response;
    },
    (error) => {
        // Enhanced error handling
        const errorInfo = {
            url: error.config?.url,
            method: error.config?.method,
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
        };

        // Log to error monitoring
        errorMonitoring.captureApiError(error, errorInfo);

        // Handle specific error codes
        if (error.response?.status === 401) {
            // Unauthorized - clear any stored credentials
            localStorage.removeItem('apiKey');
            localStorage.removeItem('token');
            localStorage.removeItem('userData');
            localStorage.removeItem('userRole');
        }

        return Promise.reject(error);
    }
);

// API service for authentication
export const authAPI = {
    login: async (credentials) => {
        try {
            const loginData = {
                phone_number: credentials.username,
                password: credentials.password
            };

            errorMonitoring.logInfo('Login attempt started', {
                username: credentials.username?.substring(0, 3) + '***' // Log partial username for debugging
            });

            const response = await apiClient.post('/users/api.php/login', loginData);

            if (response.data?.success) {
                errorMonitoring.logInfo('Login successful', {
                    role: response.data.user?.role,
                    userId: response.data.user?.id
                });

                const token = response.data.api_key;
                if (token) {
                    apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
                }
            }

            // Backend returns direct response: { success: true, message: "Login successful", user: {...}, api_key: "..." }
            return response.data;
        } catch (error) {
            // Enhanced error handling for login
            const loginError = error.response?.data || { success: false, message: 'Network error' };

            errorMonitoring.captureAuthError(error, {
                action: 'login',
                username: credentials.username?.substring(0, 3) + '***',
                errorType: error.response?.status || 'network_error'
            });

            throw loginError;
        }
    },

    logout: async (apiKey) => {
        try {
            errorMonitoring.logInfo('Logout attempt started');

            const response = await apiClient.post(
                '/users/api.php/logout',
                {},
                {
                    headers: {
                        'Authorization': `Bearer ${apiKey}`
                    }
                }
            );

            // Clean up localStorage on successful logout
            localStorage.removeItem('apiKey');
            localStorage.removeItem('token');
            localStorage.removeItem('userData');
            localStorage.removeItem('userRole');

            errorMonitoring.logInfo('Logout successful');
            return response.data;
        } catch (error) {
            const logoutError = error.response?.data || { success: false, message: 'Network error' };

            errorMonitoring.captureAuthError(error, {
                action: 'logout',
                errorType: error.response?.status || 'network_error'
            });

            throw logoutError;
        }
    }
};
