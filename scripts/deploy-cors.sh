#!/bin/bash

# Deploy CORS configuration to Firebase Storage
echo "🔧 Deploying CORS configuration to Firebase Storage..."

# Check if gsutil is available
if ! command -v gsutil &> /dev/null; then
    echo "❌ Error: gsutil (Google Cloud SDK) is not installed."
    echo "📝 Please install Google Cloud SDK first:"
    echo "   curl https://sdk.cloud.google.com | bash"
    echo "   exec -l \$SHELL"
    echo "   gcloud init"
    exit 1
fi

# Set the bucket name from environment variable
BUCKET_NAME="lottery-app-91c88.firebasestorage.app"

# Apply CORS configuration
echo "📤 Applying CORS configuration to bucket: $BUCKET_NAME"
gsutil cors set cors.json gs://$BUCKET_NAME

if [ $? -eq 0 ]; then
    echo "✅ CORS configuration deployed successfully!"
    echo "🔍 You can verify the configuration with:"
    echo "   gsutil cors get gs://$BUCKET_NAME"
else
    echo "❌ Failed to deploy CORS configuration."
    echo "💡 Make sure you're authenticated with Google Cloud:"
    echo "   gcloud auth login"
    echo "   gcloud config set project lottery-app-91c88"
fi