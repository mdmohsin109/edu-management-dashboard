import React, { useState } from "react";
import styled from "styled-components";
import { authAPI } from "../api/auth";
import { config } from "../config/environment";
import errorMonitoring from "../services/error-monitoring";

// Styled Components
const LoginContainer = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${(props) => props.theme.colors.primary};
  padding: ${(props) => props.theme.spacing.md};
`;

const LoginCard = styled.div`
  background: ${(props) => props.theme.colors.surface};
  padding: ${(props) => props.theme.spacing["2xl"]};
  border-radius: ${(props) => props.theme.borderRadius["2xl"]};
  box-shadow: ${(props) => props.theme.shadows.xl};
  width: 100%;
  max-width: 400px;
`;

const Logo = styled.div`
  text-align: center;
  margin-bottom: ${(props) => props.theme.spacing["2xl"]};
`;

const LogoText = styled.h1`
  font-size: ${(props) => props.theme.typography.fontSize["3xl"]};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.primary};
  margin-bottom: ${(props) => props.theme.spacing.sm};
`;

const LogoSubtext = styled.p`
  color: ${(props) => props.theme.colors.textLight};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.lg};
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};
`;

const Label = styled.label`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.text};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
`;

const Input = styled.input`
  padding: ${(props) => props.theme.spacing.md};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  font-size: ${(props) => props.theme.typography.fontSize.base};
  transition: all 0.2s ease;

  &:focus {
    border-color: ${(props) => props.theme.colors.primary};
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    outline: none;
  }

  &::placeholder {
    color: ${(props) => props.theme.colors.textLight};
  }

  &:disabled {
    background-color: ${(props) => props.theme.colors.border};
    cursor: not-allowed;
  }
`;

const Button = styled.button`
  padding: ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.primary};
  color: white;
  border: none;
  border-radius: ${(props) => props.theme.borderRadius.lg};
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  transition: all 0.2s ease;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: ${(props) => props.theme.colors.primaryDark};
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
  }
`;

const ErrorMessage = styled.div`
  background: rgba(239, 68, 68, 0.1);
  color: ${(props) => props.theme.colors.error};
  padding: ${(props) => props.theme.spacing.md};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  text-align: center;
  border: 1px solid rgba(239, 68, 68, 0.2);
`;

// Main Component
const Login = () => {
  const [credentials, setCredentials] = useState({
    username: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setCredentials((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error when user starts typing
    if (error) {
      setError("");
    }
  };

  const validateForm = () => {
    if (!credentials.username.trim()) {
      setError("Please enter your phone number");
      return false;
    }

    if (!credentials.password.trim()) {
      setError("Please enter your password");
      return false;
    }

    // if (credentials.username.length < 10) {
    //   setError("Please enter a valid phone number");
    //   return false;
    // }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      errorMonitoring.logInfo('Login form submitted');

      const response = await authAPI.login(credentials);

      if (response.success) {
        errorMonitoring.logInfo('Login successful, storing session data');

        // Store user session
        localStorage.setItem("apiKey", response.api_key); // Original key name used in the login app
        localStorage.setItem("token", response.api_key); // Also store as 'token' for API interceptors in other apps
        localStorage.setItem("userData", JSON.stringify(response.user));
        localStorage.setItem("userRole", response.user.role);

        // Role-based redirection with direct API key use
        const roleUrl = config.urls[getRoleKey(response.user.role)];

        if (roleUrl) {
          errorMonitoring.logInfo('Redirecting user', {
            role: response.user.role,
            url: roleUrl
          });

          // Set the Authorization header in sessionStorage for the target app to use
          sessionStorage.setItem("authHeader", `Bearer ${response.api_key}`);

          // Create and append a hidden form to make a POST request with the Authorization header
          const form = document.createElement('form');
          form.method = 'POST';
          form.action = roleUrl;
          form.style.display = 'none';

          // Add the token as a hidden field
          const authField = document.createElement('input');
          authField.type = 'hidden';
          authField.name = 'auth_token';
          authField.value = response.api_key;
          form.appendChild(authField);

          // Add the form to the document body and submit it
          document.body.appendChild(form);
          form.submit();
        } else {
          const errorMsg = `Unknown role (${response.user.role}) or missing redirect URL`;
          errorMonitoring.logWarning(errorMsg, { role: response.user.role });
          setError(errorMsg);
        }
      } else {
        const errorMsg = response.message || "Login failed";
        errorMonitoring.logWarning('Login failed', { message: errorMsg });
        setError(errorMsg);
      }
    } catch (err) {
      const errorMsg = err.message || "Login failed. Please try again.";
      errorMonitoring.captureAuthError(err, {
        action: 'login_submit',
        formData: {
          usernameLength: credentials.username.length,
          hasPassword: !!credentials.password
        }
      });
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Helper function to get role key for URL mapping
  const getRoleKey = (roleValue) => {
    const roleMap = {
      0: 'superadmin',
      1: 'admin',
      2: 'manager',
      3: 'teacher',
      4: 'student'
    };
    return roleMap[roleValue];
  };

  return (
    <LoginContainer>
      <LoginCard>
        <Logo>
          <LogoText>Witty Puppet</LogoText>
          <LogoSubtext>Education Management System</LogoSubtext>
        </Logo>

        <Form onSubmit={handleSubmit} noValidate>
          <FormGroup>
            <Label htmlFor="username">Phone Number</Label>
            <Input
              id="username"
              name="username"
              type="text"
              placeholder="Enter your phone number"
              value={credentials.username}
              onChange={handleInputChange}
              disabled={loading}
              autoComplete="username"
              required
            />
          </FormGroup>

          <FormGroup>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="Enter your password"
              value={credentials.password}
              onChange={handleInputChange}
              disabled={loading}
              autoComplete="current-password"
              required
            />
          </FormGroup>

          {error && <ErrorMessage role="alert">{error}</ErrorMessage>}

          <Button type="submit" disabled={loading}>
            {loading ? "Signing In..." : "Sign In"}
          </Button>
        </Form>
      </LoginCard>
    </LoginContainer>
  );
};

export default Login;
