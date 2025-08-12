/**
 * Environment Configuration and Validation
 * 
 * Validates required environment variables and provides configuration
 */

// Required environment variables
const REQUIRED_ENV_VARS = [
    'REACT_APP_API_BASE_URL',
    'REACT_APP_SUPERADMIN_URL',
    'REACT_APP_ADMIN_URL',
    'REACT_APP_MANAGER_URL',
    'REACT_APP_TEACHER_URL',
    'REACT_APP_STUDENT_URL'
];

// Optional environment variables with defaults
const OPTIONAL_ENV_VARS = {
    'REACT_APP_ENVIRONMENT': 'development',
    'REACT_APP_DEBUG_MODE': 'true',
    'REACT_APP_ERROR_REPORTING_ENABLED': 'false',
    'REACT_APP_APP_VERSION': '1.0.0'
};

/**
 * Validates environment variables
 * @throws {Error} If required environment variables are missing
 */
export function validateEnvironment() {
    const missing = [];
    const warnings = [];

    // Check required variables
    REQUIRED_ENV_VARS.forEach(varName => {
        const value = process.env[varName];
        if (!value || value.trim() === '') {
            missing.push(varName);
        }
    });

    // Check optional variables and warn about missing ones
    Object.entries(OPTIONAL_ENV_VARS).forEach(([varName, defaultValue]) => {
        const value = process.env[varName];
        if (!value || value.trim() === '') {
            warnings.push(`${varName} not set, using default: ${defaultValue}`);
        }
    });

    // Report warnings in development
    if (process.env.NODE_ENV === 'development' && warnings.length > 0) {
        console.warn('Environment variable warnings:', warnings);
    }

    // Throw error if required variables are missing
    if (missing.length > 0) {
        const errorMessage = `Missing required environment variables: ${missing.join(', ')}`;
        console.error(errorMessage);
        throw new Error(errorMessage);
    }

    // Validate URL formats
    validateUrls();

    console.log(`✅ Environment validation passed (${process.env.NODE_ENV} mode)`);
}

/**
 * Validates URL format for environment variables
 */
function validateUrls() {
    const urlVars = [
        'REACT_APP_API_BASE_URL',
        'REACT_APP_SUPERADMIN_URL',
        'REACT_APP_ADMIN_URL',
        'REACT_APP_MANAGER_URL',
        'REACT_APP_TEACHER_URL',
        'REACT_APP_STUDENT_URL'
    ];

    urlVars.forEach(varName => {
        const url = process.env[varName];
        if (url) {
            try {
                new URL(url);
            } catch (error) {
                throw new Error(`Invalid URL format for ${varName}: ${url}`);
            }
        }
    });
}

/**
 * Get environment configuration
 */
export const config = {
    api: {
        baseUrl: process.env.REACT_APP_API_BASE_URL,
        timeout: 30000,
    },

    app: {
        environment: process.env.REACT_APP_ENVIRONMENT || 'development',
        isProduction: process.env.NODE_ENV === 'production',
        debugMode: process.env.REACT_APP_DEBUG_MODE === 'true',
        errorReportingEnabled: process.env.REACT_APP_ERROR_REPORTING_ENABLED === 'true',
        version: process.env.REACT_APP_APP_VERSION || '1.0.0',
    },

    urls: {
        superadmin: process.env.REACT_APP_SUPERADMIN_URL,
        admin: process.env.REACT_APP_ADMIN_URL,
        manager: process.env.REACT_APP_MANAGER_URL,
        teacher: process.env.REACT_APP_TEACHER_URL,
        student: process.env.REACT_APP_STUDENT_URL,
    }
};

/**
 * Get environment info for debugging
 */
export function getEnvironmentInfo() {
    return {
        nodeEnv: process.env.NODE_ENV,
        environment: config.app.environment,
        isProduction: config.app.isProduction,
        debugMode: config.app.debugMode,
        version: config.app.version,
        // Only include non-sensitive vars
        apiBaseUrl: config.api.baseUrl
    };
}
