# Firebase Storage Bucket CLI Commands

## Prerequisites

### 1. Install Required Tools

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Install Google Cloud SDK (if not already installed)
curl https://sdk.cloud.google.com | bash
exec -l $SHELL
```

### 2. Authenticate

```bash
# Login to Firebase
firebase login

# Login to Google Cloud
gcloud auth login

# Set your project
gcloud config set project lottery-app-91c88
firebase use lottery-app-91c88
```

## Create Storage Bucket

### Method 1: Using gsutil (Recommended)

```bash
# Create the bucket
gsutil mb -p lottery-app-91c88 -c STANDARD -l us-central1 gs://lottery-app-91c88.firebasestorage.app

# Enable uniform bucket-level access
gsutil uniformbucketlevelaccess set on gs://lottery-app-91c88.firebasestorage.app

# Set public read access (optional - be careful!)
gsutil iam ch allUsers:objectViewer gs://lottery-app-91c88.firebasestorage.app
```

### Method 2: Using gcloud storage

```bash
# Create bucket with gcloud
gcloud storage buckets create gs://lottery-app-91c88.firebasestorage.app \
  --project=lottery-app-91c88 \
  --default-storage-class=STANDARD \
  --location=us-central1 \
  --uniform-bucket-level-access

# Make bucket publicly readable (optional)
gcloud storage buckets add-iam-policy-binding gs://lottery-app-91c88.firebasestorage.app \
  --member="allUsers" \
  --role="roles/storage.objectViewer"
```

## Configure Bucket

### Apply CORS Configuration

```bash
# Apply CORS from cors.json file
gsutil cors set cors.json gs://lottery-app-91c88.firebasestorage.app

# Or create and apply CORS inline
cat > temp-cors.json << 'EOF'
[
  {
    "origin": ["http://localhost:3000", "https://lottery-app-sooty.vercel.app"],
    "method": ["GET", "HEAD", "PUT", "POST", "DELETE"],
    "maxAgeSeconds": 3600,
    "responseHeader": ["Content-Type", "Access-Control-Allow-Origin"]
  }
]
EOF

gsutil cors set temp-cors.json gs://lottery-app-91c88.firebasestorage.app
rm temp-cors.json
```

### Deploy Firebase Storage Rules

```bash
# Deploy storage rules (make sure storage.rules exists)
firebase deploy --only storage
```

## Verify Bucket

### Check if bucket exists

```bash
# List bucket
gsutil ls -b gs://lottery-app-91c88.firebasestorage.app

# Get bucket details
gsutil ls -L -b gs://lottery-app-91c88.firebasestorage.app

# Check CORS configuration
gsutil cors get gs://lottery-app-91c88.firebasestorage.app
```

### Test Upload

```bash
# Create test file
echo "test upload" > test.txt

# Upload test file
gsutil cp test.txt gs://lottery-app-91c88.firebasestorage.app/test.txt

# List files in bucket
gsutil ls gs://lottery-app-91c88.firebasestorage.app/

# Download test file
gsutil cp gs://lottery-app-91c88.firebasestorage.app/test.txt downloaded-test.txt

# Clean up
gsutil rm gs://lottery-app-91c88.firebasestorage.app/test.txt
rm test.txt downloaded-test.txt
```

## Troubleshooting

### If bucket already exists

```bash
# Check if you have access
gsutil ls gs://lottery-app-91c88.firebasestorage.app

# If access denied, check project and permissions
gcloud projects list
gcloud config get-value project
```

### If permissions error

```bash
# Check your roles
gcloud projects get-iam-policy lottery-app-91c88 \
  --flatten="bindings[].members" \
  --format="table(bindings.role)" \
  --filter="bindings.members:$(gcloud auth list --filter=status:ACTIVE --format='value(account)')"
```

### Reset authentication

```bash
# Re-authenticate if needed
gcloud auth revoke --all
gcloud auth login
firebase logout
firebase login
```

## Quick One-Liner Commands

```bash
# Complete bucket setup in one go
gcloud config set project lottery-app-91c88 && \
gsutil mb -p lottery-app-91c88 -c STANDARD -l us-central1 gs://lottery-app-91c88.firebasestorage.app && \
gsutil uniformbucketlevelaccess set on gs://lottery-app-91c88.firebasestorage.app && \
firebase deploy --only storage

# Verify everything works
gsutil ls -L -b gs://lottery-app-91c88.firebasestorage.app && \
echo "Bucket created and configured successfully! ✅"
```

## Alternative Regions

If you want to use a different region:

```bash
# Asia Pacific
-l asia-southeast1  # Singapore
-l asia-east1       # Taiwan

# Europe
-l europe-west1     # Belgium
-l europe-west3     # Frankfurt

# US
-l us-central1      # Iowa (default)
-l us-east1         # South Carolina
-l us-west1         # Oregon
```

Choose the region closest to your users for better performance.
