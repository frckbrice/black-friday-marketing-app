#!/bin/bash

# Firebase Storage Bucket Creation Script
# This script creates a Firebase Storage bucket via CLI

set -e  # Exit on any error

echo "🔥 Firebase Storage Bucket Creation Script"
echo "=========================================="

# Project configuration
PROJECT_ID="lottery-app-91c88"
BUCKET_NAME="lottery-app-91c88.firebasestorage.app"
REGION="us-central1"  # Change this to your preferred region

echo "📋 Project ID: $PROJECT_ID"
echo "🪣 Bucket Name: $BUCKET_NAME"
echo "🌍 Region: $REGION"
echo ""

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "❌ Firebase CLI is not installed."
    echo "📦 Installing Firebase CLI..."
    npm install -g firebase-tools
fi

# Check if Google Cloud CLI is installed
if ! command -v gcloud &> /dev/null; then
    echo "❌ Google Cloud CLI is not installed."
    echo "📝 Please install it first:"
    echo "   curl https://sdk.cloud.google.com | bash"
    echo "   exec -l \$SHELL"
    exit 1
fi

echo "🔐 Step 1: Authenticate with Firebase and Google Cloud"
echo "-----------------------------------------------------"

# Login to Firebase
echo "🔑 Logging into Firebase..."
firebase login

# Login to Google Cloud
echo "🔑 Logging into Google Cloud..."
gcloud auth login

# Set the project
echo "🎯 Setting active project..."
gcloud config set project $PROJECT_ID
firebase use $PROJECT_ID

echo ""
echo "🪣 Step 2: Create Storage Bucket"
echo "--------------------------------"

# Create the bucket using gsutil
echo "📦 Creating storage bucket: $BUCKET_NAME"
gsutil mb -p $PROJECT_ID -c STANDARD -l $REGION gs://$BUCKET_NAME

if [ $? -eq 0 ]; then
    echo "✅ Bucket created successfully!"
else
    echo "⚠️  Bucket might already exist or there was an error."
    echo "🔍 Checking if bucket exists..."
    gsutil ls -b gs://$BUCKET_NAME
fi

echo ""
echo "🔧 Step 3: Configure Bucket Settings"
echo "------------------------------------"

# Enable uniform bucket-level access (recommended for Firebase)
echo "🔒 Enabling uniform bucket-level access..."
gsutil uniformbucketlevelaccess set on gs://$BUCKET_NAME

# Set default ACL for public read (optional, be careful with this)
echo "🌐 Setting up public read access for web assets..."
gsutil iam ch allUsers:objectViewer gs://$BUCKET_NAME

echo ""
echo "🛡️ Step 4: Apply Security Rules"
echo "-------------------------------"

# Deploy Firebase Storage rules
if [ -f "storage.rules" ]; then
    echo "📋 Deploying Firebase Storage security rules..."
    firebase deploy --only storage
else
    echo "⚠️  storage.rules file not found. Creating default rules..."
    cat > storage.rules << 'EOF'
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
EOF
    firebase deploy --only storage
fi

echo ""
echo "🌐 Step 5: Configure CORS (Optional)"
echo "-----------------------------------"

if [ -f "cors.json" ]; then
    echo "🔧 Applying CORS configuration..."
    gsutil cors set cors.json gs://$BUCKET_NAME
    echo "✅ CORS configuration applied!"
else
    echo "⚠️  cors.json file not found. Skipping CORS configuration."
fi

echo ""
echo "🎉 Bucket Creation Complete!"
echo "============================"
echo "✅ Bucket URL: https://storage.googleapis.com/$BUCKET_NAME"
echo "✅ Firebase Console: https://console.firebase.google.com/project/$PROJECT_ID/storage"
echo ""
echo "🔍 Verify bucket exists:"
echo "   gsutil ls -b gs://$BUCKET_NAME"
echo ""
echo "📋 View bucket details:"
echo "   gsutil ls -L -b gs://$BUCKET_NAME"
echo ""
echo "🛠️  Test upload (optional):"
echo "   echo 'test' > test.txt"
echo "   gsutil cp test.txt gs://$BUCKET_NAME/test.txt"
echo "   gsutil rm gs://$BUCKET_NAME/test.txt"
echo "   rm test.txt"