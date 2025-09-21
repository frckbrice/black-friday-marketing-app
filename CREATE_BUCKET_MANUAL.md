# Manual Storage Bucket Creation

Since you're already authenticated with Firebase CLI, here are the exact commands to create your storage bucket:

## Option 1: Using Google Cloud Console (Recommended)

1. **Go to Firebase Console**: https://console.firebase.google.com/project/lottery-app-91c88
2. **Navigate to Storage**: Click on "Storage" in the left sidebar
3. **Click "Get Started"**
4. **Choose Security Rules**: Select "Start in production mode"
5. **Choose Location**: Select "us-central1" (or your preferred region)
6. **Click "Done"**

## Option 2: Using Google Cloud CLI (After Authentication)

You need to complete the authentication first. Run this command and follow the instructions:

```bash
~/google-cloud-sdk/bin/gcloud auth login --no-launch-browser
```

Copy the URL from the terminal, open it in your browser, complete the authentication, then copy the verification code back to the terminal.

After authentication, run:

```bash
# Set project
~/google-cloud-sdk/bin/gcloud config set project lottery-app-91c88

# Create the storage bucket
~/google-cloud-sdk/bin/gsutil mb -p lottery-app-91c88 -c STANDARD -l us-central1 gs://lottery-app-91c88.firebasestorage.app

# Enable uniform bucket-level access
~/google-cloud-sdk/bin/gsutil uniformbucketlevelaccess set on gs://lottery-app-91c88.firebasestorage.app

# Apply CORS configuration
~/google-cloud-sdk/bin/gsutil cors set cors.json gs://lottery-app-91c88.firebasestorage.app

# Deploy Firebase Storage rules
firebase deploy --only storage
```

## Option 3: Enable via Firebase Project Settings

1. **Go to Firebase Console**: https://console.firebase.google.com/project/lottery-app-91c88
2. **Click Project Settings** (gear icon)
3. **Go to "Integrations" tab**
4. **Find "Cloud Storage" and click "Get Started"**
5. **Follow the setup wizard**

## Verification

After creating the bucket, verify it exists:

```bash
# Check if bucket exists
~/google-cloud-sdk/bin/gsutil ls -b gs://lottery-app-91c88.firebasestorage.app

# Test upload
echo "test" > test.txt
~/google-cloud-sdk/bin/gsutil cp test.txt gs://lottery-app-91c88.firebasestorage.app/
~/google-cloud-sdk/bin/gsutil rm gs://lottery-app-91c88.firebasestorage.app/test.txt
rm test.txt
```

## Next Steps

Once the bucket is created:

1. **Deploy Storage Rules**:

   ```bash
   firebase deploy --only storage
   ```

2. **Test the Upload API**: Try uploading an image in your admin dashboard

3. **Check Upload Logs**: Monitor the console for any remaining errors

## Troubleshooting

If you still get CORS errors after creating the bucket:

1. **Apply CORS manually**:

   ```bash
   ~/google-cloud-sdk/bin/gsutil cors set cors.json gs://lottery-app-91c88.firebasestorage.app
   ```

2. **Check CORS configuration**:

   ```bash
   ~/google-cloud-sdk/bin/gsutil cors get gs://lottery-app-91c88.firebasestorage.app
   ```

3. **Use the server-side upload**: The fallback upload API I created should work regardless of CORS issues

## Quick Test

Once everything is set up, test the upload functionality:

1. Go to `/admin/shops` in your app
2. Try uploading an image for a shop logo
3. Check browser console for any errors
4. Verify the image appears correctly

The upload should now work without CORS issues! 🎉
