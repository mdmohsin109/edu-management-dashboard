import React from "react";
import { ThemeProvider } from "styled-components";
import { theme } from "./styles/theme";
import { GlobalStyles } from "./styles/GlobalStyles";
import Login from "./components/Login";
import ErrorBoundary from "./components/ErrorBoundary";
import { validateEnvironment } from "./config/environment";
import errorMonitoring from "./services/error-monitoring";

// Error page component for configuration issues
const ConfigErrorPage = () => (
  <div style={{
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    fontFamily: 'sans-serif',
    background: '#2563eb',
    color: 'white',
    padding: '1rem'
  }}>
    <div style={{
      background: 'white',
      color: '#1f2937',
      padding: '2rem',
      borderRadius: '8px',
      boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
      textAlign: 'center',
      maxWidth: '400px'
    }}>
      <h2 style={{ color: '#dc2626', marginBottom: '1rem' }}>Configuration Error</h2>
      <p style={{ color: '#666', marginBottom: '1rem' }}>
        The login portal is not properly configured. Please contact support.
      </p>
      <button
        onClick={() => window.location.reload()}
        style={{
          background: '#2563eb',
          color: 'white',
          border: 'none',
          padding: '0.5rem 1rem',
          borderRadius: '4px',
          cursor: 'pointer'
        }}
      >
        Retry
      </button>
    </div>
  </div>
);

function App() {
  const [hasConfigError, setHasConfigError] = React.useState(false);

  // Validate environment variables on mount
  React.useEffect(() => {
    try {
      validateEnvironment();
      errorMonitoring.logInfo('Login portal starting', {
        timestamp: new Date().toISOString(),
        version: process.env.REACT_APP_APP_VERSION || '1.0.0'
      });
    } catch (error) {
      console.error('Environment validation failed:', error);
      setHasConfigError(true);
    }
  }, []);

  // Setup error monitoring integration
  React.useEffect(() => {
    window.__errorMonitoring = errorMonitoring;
  }, []);

  // Show configuration error page if validation failed
  if (hasConfigError) {
    return <ConfigErrorPage />;
  }

  return (
    <ErrorBoundary>
      <ThemeProvider theme={theme}>
        <GlobalStyles />
        <Login />
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
