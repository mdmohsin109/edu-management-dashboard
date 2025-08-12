import React from 'react';
import styled from 'styled-components';

const ErrorContainer = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${props => props.theme.spacing.xl};
  background: ${props => props.theme.colors.primary};
`;

const ErrorCard = styled.div`
  background: ${props => props.theme.colors.surface};
  border-radius: ${props => props.theme.borderRadius['2xl']};
  padding: ${props => props.theme.spacing['2xl']};
  box-shadow: ${props => props.theme.shadows.xl};
  text-align: center;
  max-width: 500px;
  width: 100%;
`;

const ErrorIcon = styled.div`
  color: ${props => props.theme.colors.error};
  margin-bottom: ${props => props.theme.spacing.lg};
  font-size: 3rem;
`;

const ErrorTitle = styled.h1`
  font-size: 1.875rem;
  font-weight: 700;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const ErrorMessage = styled.p`
  color: ${props => props.theme.colors.textLight};
  margin-bottom: ${props => props.theme.spacing.xl};
  line-height: 1.6;
`;

const ErrorActions = styled.div`
  display: flex;
  gap: ${props => props.theme.spacing.md};
  justify-content: center;
  flex-wrap: wrap;
`;

const ActionButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
  padding: ${props => props.theme.spacing.md} ${props => props.theme.spacing.lg};
  border-radius: ${props => props.theme.borderRadius.lg};
  font-weight: 500;
  transition: all 0.2s ease;
  border: none;
  cursor: pointer;
  
  &.primary {
    background: ${props => props.theme.colors.primary};
    color: white;
    
    &:hover {
      background: ${props => props.theme.colors.primaryDark};
    }
  }
  
  &.secondary {
    background: white;
    color: ${props => props.theme.colors.text};
    border: 1px solid ${props => props.theme.colors.border};
    
    &:hover {
      background: ${props => props.theme.colors.border};
    }
  }
`;

const ErrorDetails = styled.details`
  margin-top: ${props => props.theme.spacing.xl};
  text-align: left;
  
  summary {
    cursor: pointer;
    padding: ${props => props.theme.spacing.sm};
    background: ${props => props.theme.colors.border};
    border-radius: ${props => props.theme.borderRadius.md};
    margin-bottom: ${props => props.theme.spacing.md};
    user-select: none;
    
    &:hover {
      background: ${props => props.theme.colors.primary};
      color: white;
    }
  }
  
  pre {
    background: ${props => props.theme.colors.border};
    padding: ${props => props.theme.spacing.md};
    border-radius: ${props => props.theme.borderRadius.md};
    overflow-x: auto;
    font-size: 0.75rem;
    font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  }
`;

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        // Update state so the next render will show the fallback UI
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        // Log the error to error monitoring service
        console.error('Error caught by boundary:', error, errorInfo);

        this.setState({
            error: error,
            errorInfo: errorInfo
        });

        // Send to error monitoring service
        if (window.__errorMonitoring) {
            window.__errorMonitoring.captureError(error, {
                type: 'react_error_boundary',
                componentStack: errorInfo.componentStack,
                errorBoundary: true
            });
        }
    }

    handleReload = () => {
        window.location.reload();
    };

    handleGoHome = () => {
        window.location.href = '/';
    };

    render() {
        if (this.state.hasError) {
            return (
                <ErrorContainer>
                    <ErrorCard>
                        <ErrorIcon>⚠️</ErrorIcon>

                        <ErrorTitle>Something went wrong</ErrorTitle>

                        <ErrorMessage>
                            We're sorry, but something unexpected happened while loading the login page.
                            Please try refreshing the page or contact support if the problem persists.
                        </ErrorMessage>

                        <ErrorActions>
                            <ActionButton className="primary" onClick={this.handleReload}>
                                🔄 Reload Page
                            </ActionButton>

                            <ActionButton className="secondary" onClick={this.handleGoHome}>
                                🏠 Go to Home
                            </ActionButton>
                        </ErrorActions>

                        {/* Show error details only in development */}
                        {process.env.NODE_ENV === 'development' && this.state.error && (
                            <ErrorDetails>
                                <summary>Error Details (Development Only)</summary>
                                <pre>
                                    {this.state.error.toString()}
                                    {this.state.errorInfo?.componentStack}
                                </pre>
                            </ErrorDetails>
                        )}
                    </ErrorCard>
                </ErrorContainer>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
