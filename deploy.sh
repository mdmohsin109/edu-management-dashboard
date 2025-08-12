#!/bin/bash

# Deployment Script for Login Portal
# Usage: ./deploy.sh [staging|production]

set -e

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() {
    echo -e "${BLUE}[DEPLOY]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Configuration
ENVIRONMENT=${1:-"production"}
PROJECT_NAME="login-portal"
BUILD_DIR="build"
ARCHIVE_DIR="deployments"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
ARCHIVE_NAME="${PROJECT_NAME}_${ENVIRONMENT}_${TIMESTAMP}.tar.gz"

print_status "Starting deployment for ${ENVIRONMENT} environment..."

# Validate environment
if [[ "$ENVIRONMENT" != "staging" && "$ENVIRONMENT" != "production" ]]; then
    print_error "Invalid environment. Use 'staging' or 'production'"
    exit 1
fi

# Check if required files exist
if [ ! -f "package.json" ]; then
    print_error "package.json not found. Are you in the right directory?"
    exit 1
fi

# Create deployments directory
mkdir -p "$ARCHIVE_DIR"

# Clean previous build
print_status "Cleaning previous build..."
if [ -d "$BUILD_DIR" ]; then
    rm -rf "$BUILD_DIR"
fi

# Install dependencies
print_status "Installing dependencies..."
if ! npm ci --production=false; then
    print_error "Failed to install dependencies"
    exit 1
fi

# Run security audit
print_status "Running security audit..."
if ! npm audit --audit-level=high; then
    print_warning "Security vulnerabilities detected. Consider fixing before deploying to production."
    if [[ "$ENVIRONMENT" == "production" ]]; then
        read -p "Continue with deployment? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            print_error "Deployment cancelled"
            exit 1
        fi
    fi
fi

# Set environment and build
print_status "Building for ${ENVIRONMENT}..."
if [[ "$ENVIRONMENT" == "production" ]]; then
    if ! npm run build:production; then
        print_error "Production build failed"
        exit 1
    fi
elif [[ "$ENVIRONMENT" == "staging" ]]; then
    if ! npm run build:staging; then
        print_error "Staging build failed"
        exit 1
    fi
else
    if ! npm run build; then
        print_error "Build failed"
        exit 1
    fi
fi

# Verify build
if [ ! -d "$BUILD_DIR" ]; then
    print_error "Build directory not found after build"
    exit 1
fi

if [ ! -f "$BUILD_DIR/index.html" ]; then
    print_error "index.html not found in build directory"
    exit 1
fi

# Check build size
BUILD_SIZE=$(du -sh "$BUILD_DIR" | cut -f1)
print_success "Build completed. Size: $BUILD_SIZE"

# Create deployment archive
print_status "Creating deployment archive..."
tar -czf "$ARCHIVE_DIR/$ARCHIVE_NAME" -C "$BUILD_DIR" .

if [ $? -eq 0 ]; then
    ARCHIVE_SIZE=$(du -sh "$ARCHIVE_DIR/$ARCHIVE_NAME" | cut -f1)
    print_success "Archive created: $ARCHIVE_NAME ($ARCHIVE_SIZE)"
else
    print_error "Failed to create archive"
    exit 1
fi

# Display deployment information
echo
print_status "Deployment Summary:"
echo "  Environment: $ENVIRONMENT"
echo "  Build Size: $BUILD_SIZE"
echo "  Archive: $ARCHIVE_NAME ($ARCHIVE_SIZE)"
echo "  Timestamp: $TIMESTAMP"
echo

# Deployment instructions
print_status "Next Steps:"
echo "1. Upload the archive to your web server:"
echo "   scp $ARCHIVE_DIR/$ARCHIVE_NAME user@server:/path/to/deployment/"
echo
echo "2. On the server, extract the archive:"
echo "   cd /var/www/html/login"
echo "   tar -xzf /path/to/deployment/$ARCHIVE_NAME"
echo
echo "3. Set proper permissions:"
echo "   chown -R www-data:www-data /var/www/html/login"
echo "   chmod -R 755 /var/www/html/login"
echo
echo "4. Update web server configuration if needed"
echo
echo "5. Run health check:"
echo "   ./health-check.sh https://your-domain.com/login"

# Clean up old archives (keep last 5)
print_status "Cleaning up old archives..."
cd "$ARCHIVE_DIR"
ls -t ${PROJECT_NAME}_${ENVIRONMENT}_*.tar.gz | tail -n +6 | xargs -r rm
cd ..

print_success "Deployment preparation completed!"

# Optional: Auto-upload if configured
if [[ -n "$DEPLOY_SERVER" && -n "$DEPLOY_PATH" ]]; then
    print_status "Auto-uploading to server..."
    if scp "$ARCHIVE_DIR/$ARCHIVE_NAME" "$DEPLOY_SERVER:$DEPLOY_PATH/"; then
        print_success "Archive uploaded to server"
    else
        print_warning "Failed to upload archive automatically"
    fi
fi

exit 0
