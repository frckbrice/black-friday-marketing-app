#!/bin/bash

echo "🚀 Setting up Twilio for Production SMS"
echo "======================================"

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "❌ Vercel CLI not found. Installing..."
    npm install -g vercel
fi

echo ""
echo "📋 You'll need these from your Twilio Console:"
echo "   1. Account SID (starts with AC...)"
echo "   2. Auth Token (32 character string)" 
echo "   3. Phone Number (format: +1234567890)"
echo ""

# Prompt for Twilio credentials
read -p "🔑 Enter your Twilio Account SID: " TWILIO_SID
read -s -p "🔐 Enter your Twilio Auth Token: " TWILIO_TOKEN
echo ""
read -p "📱 Enter your Twilio Phone Number (+1234567890): " TWILIO_NUMBER

echo ""
echo "🔧 Setting up Vercel environment variables..."

# Set Vercel environment variables
vercel env add TWILIO_ACCOUNT_SID "$TWILIO_SID" production
vercel env add TWILIO_AUTH_TOKEN "$TWILIO_TOKEN" production  
vercel env add TWILIO_FROM_NUMBER "$TWILIO_NUMBER" production

echo ""
echo "✅ Twilio environment variables configured!"
echo ""
echo "📋 Next steps:"
echo "   1. Test SMS: node scripts/test-twilio.js +237XXXXXXXXX"
echo "   2. Deploy: vercel --prod"
echo "   3. Test phone auth on your live site"
echo ""
echo "💰 Estimated costs:"
echo "   • SMS to Cameroon: ~$0.0075 each (~4 FCFA)"
echo "   • Phone number: $1/month"
echo "   • Trial credit: $15 (~2000 SMS free)"