#!/bin/bash

# Pre-deployment Script for Login Portal
# Runs checks and preparations before deployment

set -e

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() {
    echo -e "${BLUE}[PRE-DEPLOY]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[PASS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[FAIL]${NC} $1"
}

# Exit codes
EXIT_SUCCESS=0
EXIT_FAILURE=1
overall_status=$EXIT_SUCCESS

print_status "Starting pre-deployment checks for Login Portal..."

# Check 1: Node.js and npm versions
print_status "Checking Node.js and npm versions..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    print_success "Node.js version: $NODE_VERSION"
    
    # Check if Node.js version is 16 or higher
    NODE_MAJOR=$(echo $NODE_VERSION | sed 's/v//' | cut -d. -f1)
    if [ "$NODE_MAJOR" -lt 16 ]; then
        print_warning "Node.js version is $NODE_VERSION. Recommended: v16 or higher"
    fi
else
    print_error "Node.js is not installed"
    overall_status=$EXIT_FAILURE
fi

if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    print_success "npm version: $NPM_VERSION"
else
    print_error "npm is not installed"
    overall_status=$EXIT_FAILURE
fi

# Check 2: Package.json and dependencies
print_status "Checking package.json..."
if [ -f "package.json" ]; then
    print_success "package.json found"
    
    # Check for security vulnerabilities
    print_status "Checking for security vulnerabilities..."
    if npm audit --audit-level=high &> /dev/null; then
        print_success "No high-severity vulnerabilities found"
    else
        print_warning "Security vulnerabilities detected. Run 'npm audit' for details"
    fi
else
    print_error "package.json not found"
    overall_status=$EXIT_FAILURE
fi

# Check 3: Environment files
print_status "Checking environment configuration..."
for env_file in ".env" ".env.production" ".env.staging"; do
    if [ -f "$env_file" ]; then
        print_success "$env_file found"
        
        # Check for required variables
        required_vars=("REACT_APP_API_BASE_URL" "REACT_APP_SUPERADMIN_URL" "REACT_APP_ADMIN_URL")
        for var in "${required_vars[@]}"; do
            if grep -q "^$var=" "$env_file"; then
                print_success "$var defined in $env_file"
            else
                print_warning "$var not found in $env_file"
            fi
        done
    else
        if [ "$env_file" = ".env.production" ]; then
            print_error "$env_file not found (required for production)"
            overall_status=$EXIT_FAILURE
        else
            print_warning "$env_file not found"
        fi
    fi
done

# Check 4: Source code quality
print_status "Checking source code..."

# Check for console.log statements in production code
print_status "Checking for console.log statements..."
if find src/ -name "*.js" -o -name "*.jsx" | xargs grep -l "console\.log" 2>/dev/null | grep -v test; then
    print_warning "console.log statements found in source code"
else
    print_success "No console.log statements in source code"
fi

# Check for TODO/FIXME comments
print_status "Checking for TODO/FIXME comments..."
todo_count=$(find src/ -name "*.js" -o -name "*.jsx" 2>/dev/null | xargs grep -c "TODO\|FIXME" 2>/dev/null | awk -F: '{sum += $2} END {print sum+0}')
if [ "$todo_count" -gt 0 ]; then
    print_warning "Found $todo_count TODO/FIXME comments"
else
    print_success "No TODO/FIXME comments found"
fi

# Check 5: Build test
print_status "Testing build process..."
if npm run build &> /dev/null; then
    print_success "Build test successful"
    
    # Check build size
    if [ -d "build" ]; then
        BUILD_SIZE=$(du -sh build | cut -f1)
        print_success "Build size: $BUILD_SIZE"
        
        # Warn if build is very large (>5MB)
        SIZE_MB=$(du -sm build | cut -f1)
        if [ "$SIZE_MB" -gt 5 ]; then
            print_warning "Build size is quite large ($BUILD_SIZE). Consider optimization."
        fi
    fi
else
    print_error "Build test failed"
    overall_status=$EXIT_FAILURE
fi

# Check 6: Git status (if in git repo)
if [ -d ".git" ]; then
    print_status "Checking git status..."
    
    # Check for uncommitted changes
    if git diff-index --quiet HEAD --; then
        print_success "No uncommitted changes"
    else
        print_warning "Uncommitted changes detected"
    fi
    
    # Check current branch
    CURRENT_BRANCH=$(git branch --show-current)
    print_success "Current branch: $CURRENT_BRANCH"
    
    # Warn if not on main/master for production
    if [ "$CURRENT_BRANCH" != "main" ] && [ "$CURRENT_BRANCH" != "master" ]; then
        print_warning "Not on main/master branch. Consider using main/master for production deployments."
    fi
else
    print_warning "Not a git repository"
fi

# Check 7: Required scripts
print_status "Checking required scripts..."
required_scripts=("build" "build:production")
for script in "${required_scripts[@]}"; do
    if npm run "$script" --silent &> /dev/null; then
        print_success "Script '$script' available"
    else
        print_error "Script '$script' not available or failing"
        overall_status=$EXIT_FAILURE
    fi
done

# Check 8: File permissions
print_status "Checking file permissions..."
if [ -x "deploy.sh" ]; then
    print_success "deploy.sh is executable"
else
    print_warning "deploy.sh is not executable (run: chmod +x deploy.sh)"
fi

if [ -f "health-check.sh" ] && [ -x "health-check.sh" ]; then
    print_success "health-check.sh is executable"
elif [ -f "health-check.sh" ]; then
    print_warning "health-check.sh is not executable (run: chmod +x health-check.sh)"
else
    print_warning "health-check.sh not found"
fi

# Check 9: React-specific checks
print_status "Checking React configuration..."

# Check if public folder exists
if [ -d "public" ]; then
    print_success "public folder exists"
    
    # Check for required files
    if [ -f "public/index.html" ]; then
        print_success "public/index.html found"
    else
        print_error "public/index.html not found"
        overall_status=$EXIT_FAILURE
    fi
    
    if [ -f "public/manifest.json" ]; then
        print_success "public/manifest.json found"
    else
        print_warning "public/manifest.json not found"
    fi
else
    print_error "public folder not found"
    overall_status=$EXIT_FAILURE
fi

# Summary
echo
print_status "Pre-deployment check summary:"
if [ $overall_status -eq $EXIT_SUCCESS ]; then
    print_success "All critical checks passed! Ready for deployment."
else
    print_error "Some critical checks failed. Please address the issues before deploying."
fi

echo
print_status "Next steps:"
echo "1. Address any warnings or errors above"
echo "2. Run deployment: ./deploy.sh [staging|production]"
echo "3. Run health check after deployment: ./health-check.sh [URL]"

exit $overall_status
