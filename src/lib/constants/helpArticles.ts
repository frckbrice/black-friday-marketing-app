import { HelpArticle } from '@/types/help';

export const HELP_ARTICLES_EN: HelpArticle[] = [
  // Getting Started Category
  {
    id: 'how-to-register',
    categoryId: 'getting-started',
    title: 'How to Register and Create an Account',
    description: 'Step-by-step guide to creating your lottery account',
    readTime: '3 min',
    lastUpdated: '2024-01-15',
    featured: true,
    content: `
# How to Register and Create an Account

Welcome to our lottery platform! Creating an account is quick and easy.

## Step 1: Access the Registration Page
1. Click on the **"Register"** button in the top right corner of the homepage
2. You can also access it from the login page by clicking **"Don't have an account? Sign up"**

## Step 2: Fill in Your Details
Provide the following information:
- **Email Address**: Use a valid email you have access to
- **Password**: Create a strong password (minimum 8 characters)
- **Full Name**: Enter your legal name as it appears on your ID
- **Phone Number**: Provide a valid phone number for account verification

## Step 3: Verify Your Email
1. Check your email inbox for a verification message
2. Click the verification link in the email
3. Your email will be verified instantly

## Step 4: Complete Your Profile
1. Log in to your new account
2. Go to **Profile Settings**
3. Add additional details like date of birth and address
4. Upload a profile picture (optional)

## Tips for a Secure Account
- Use a unique password you don't use elsewhere
- Enable two-factor authentication in settings
- Keep your contact information up to date
- Never share your password with anyone

## Having Trouble?
If you encounter any issues during registration, please contact our support team at support@lotteryapp.com or call us at +237 658 527 973.

**Congratulations!** You're now ready to start playing and winning amazing prizes! 🎉
    `,
  },
  {
    id: 'first-ticket-purchase',
    categoryId: 'getting-started',
    title: 'How to Buy Your First Ticket',
    description: 'Learn how to participate in your first lottery game',
    readTime: '4 min',
    lastUpdated: '2024-01-15',
    featured: true,
    content: `
# How to Buy Your First Ticket

Ready to play? Here's how to purchase your first lottery ticket.

## Step 1: Browse Available Games
1. Navigate to the **Games** page from the main menu
2. Browse through different categories:
   - **Premium Games**: High-value prizes
   - **Daily Games**: Quick draws every day
   - **Special Events**: Limited-time exclusive games

## Step 2: Choose Your Game
1. Click on a game card to view details
2. Review the game information:
   - Prize details and value
   - Number of participants
   - Draw date and time
   - Ticket price
   - Terms and conditions

## Step 3: Select Payment Method
We accept multiple payment methods:
- **Mobile Money**: Orange Money, MTN Mobile Money
- **Bank Cards**: Visa, Mastercard
- **Digital Wallets**: PayPal (coming soon)

## Step 4: Complete Payment
1. Enter your payment details
2. Confirm the transaction on your phone (for mobile money)
3. Wait for payment confirmation

## Step 5: Receive Your Ticket
Once payment is confirmed:
- You'll receive a **ticket confirmation email**
- Your ticket will appear in **My Tickets** section
- A unique QR code will be generated for verification
- SMS confirmation sent to your phone

## Understanding Your Ticket
Your ticket includes:
- **Unique Ticket Number**: Your identifier for the draw
- **Game Details**: Prize, draw date, and rules
- **QR Code**: For easy verification
- **Purchase Date**: When you bought the ticket

## What Happens Next?
1. Wait for the draw date
2. Check results on the **Winners** page
3. If you win, you'll be notified via email and SMS
4. Claim your prize following the instructions

## Pro Tips
- Buy tickets early before games sell out
- Check participant limits on each game
- Save your ticket confirmation email
- Enable push notifications for draw alerts

Good luck! 🍀
    `,
  },

  // Payments Category
  {
    id: 'payment-methods',
    categoryId: 'payments',
    title: 'Accepted Payment Methods',
    description: 'Learn about all the payment options available',
    readTime: '5 min',
    lastUpdated: '2024-01-15',
    featured: true,
    content: `
# Accepted Payment Methods

We offer multiple secure payment options to make your experience convenient.

## Mobile Money 📱
Our primary payment method for African markets.

### Orange Money
- **Countries**: Cameroon, Ivory Coast, Senegal, Mali
- **Processing Time**: Instant
- **Fees**: Free for amounts under 50,000 XAF
- **How to Pay**:
  1. Select Orange Money at checkout
  2. Enter your Orange Money number (format: 6XXXXXXXX)
  3. Confirm payment on your phone with your PIN
  4. Receive instant confirmation

### MTN Mobile Money
- **Countries**: Cameroon, Ghana, Uganda, Rwanda
- **Processing Time**: Instant
- **Fees**: Standard MTN MoMo fees apply
- **How to Pay**:
  1. Choose MTN Mobile Money
  2. Enter your MTN number
  3. Approve payment via USSD prompt
  4. Get instant ticket confirmation

## Bank Cards 💳
### Visa & Mastercard
- **Accepted**: All international Visa and Mastercard
- **Processing Time**: Instant
- **Security**: PCI DSS compliant, 3D Secure enabled
- **Supported Currencies**: XAF, USD, EUR

## Digital Wallets 🔐
### PayPal (Coming Soon)
- **Status**: In development
- **Expected Launch**: Q2 2024
- **Benefits**: Buyer protection, easy refunds

## Payment Security
All payments are secured with:
- **SSL Encryption**: 256-bit encryption for all transactions
- **PCI Compliance**: Industry-standard security protocols
- **Fraud Detection**: Real-time monitoring for suspicious activity
- **Secure Storage**: We never store your full card details

## Transaction Limits
- **Minimum**: 100 XAF per transaction
- **Maximum**: 1,000,000 XAF per transaction
- **Daily Limit**: 5,000,000 XAF per account

## Payment Issues?
### Payment Failed
If your payment fails:
1. Check your account balance
2. Verify your phone number is correct
3. Ensure you have network coverage
4. Try again after 5 minutes
5. Contact your mobile money provider

### Payment Pending
Payments usually process within seconds. If pending:
- Wait up to 10 minutes
- Check the **Status** button in payment modal
- Contact support if still pending after 30 minutes

## Refund Policy
- **Accidental Purchases**: Full refund within 24 hours
- **Game Cancellation**: Automatic refund within 3-5 business days
- **Failed Draws**: Immediate refund to your account balance

## Need Help?
Contact our payment support:
- **Email**: payments@lotteryapp.com
- **Phone**: +237 658 527 973
- **Hours**: 24/7 support available
    `,
  },
  {
    id: 'refunds-withdrawals',
    categoryId: 'payments',
    title: 'Refunds and Withdrawals',
    description: 'Understanding our refund and withdrawal process',
    readTime: '4 min',
    lastUpdated: '2024-01-15',
    content: `
# Refunds and Withdrawals

Learn how to request refunds and withdraw your winnings.

## Requesting a Refund

### When Can I Get a Refund?
You're eligible for a refund if:
- You purchased a ticket by mistake (within 2 hours)
- A game was cancelled by the organizer
- Payment was processed but ticket wasn't issued
- You were charged twice for the same ticket

### How to Request a Refund
1. Go to **My Tickets** page
2. Find the ticket you want to refund
3. Click **Request Refund**
4. Select refund reason
5. Submit request

### Refund Processing Time
- **Automatic Refunds**: Instant (for cancelled games)
- **Manual Refunds**: 3-5 business days
- **Refund Method**: Same payment method used for purchase

## Withdrawing Winnings

### Withdrawal Methods
- **Mobile Money**: Instant to your registered number
- **Bank Transfer**: 1-3 business days
- **Account Credit**: Instant, use for future ticket purchases

### How to Withdraw Prize Money
1. Go to **My Profile** → **Winnings**
2. Click **Withdraw Funds**
3. Choose withdrawal method
4. Enter amount (minimum: 1,000 XAF)
5. Confirm withdrawal

### Withdrawal Limits
- **Minimum**: 1,000 XAF
- **Maximum**: 10,000,000 XAF per transaction
- **Daily Limit**: 20,000,000 XAF

### Required Verification
For withdrawals over 100,000 XAF:
- **ID Verification**: Upload government-issued ID
- **Address Proof**: Recent utility bill or bank statement
- **Tax Declaration**: Required for prizes over 500,000 XAF

## Withdrawal Fees
- **Under 50,000 XAF**: Free
- **50,000 - 500,000 XAF**: 1% processing fee
- **Over 500,000 XAF**: 0.5% processing fee (max 5,000 XAF)

## Processing Times
- **Mobile Money**: Within 30 minutes
- **Bank Transfer**: 1-3 business days
- **Weekends**: Processed on next business day

## Important Notes
- You must withdraw to an account in your name
- Winnings are held for 90 days, then expire
- Tax may be deducted from large prizes (country-dependent)
- Minimum account age of 7 days for withdrawals

## Troubleshooting
### Withdrawal Failed
- Verify your account details are correct
- Ensure account is fully verified
- Check if you've reached daily limit
- Contact support for assistance

### Withdrawal Pending
- Most withdrawals process within 1 hour
- Check your email for verification requests
- Wait 24 hours before contacting support

## Contact Support
For withdrawal assistance:
- **Email**: withdrawals@lotteryapp.com
- **Phone**: +237 658 527 973
- **Live Chat**: Available 9 AM - 9 PM WAT
    `,
  },

  // Prizes Category
  {
    id: 'claiming-prizes',
    categoryId: 'prizes',
    title: 'How to Claim Your Prizes',
    description: 'Complete guide to claiming your winnings',
    readTime: '6 min',
    lastUpdated: '2024-01-15',
    featured: true,
    content: `
# How to Claim Your Prizes

Congratulations on winning! Here's how to claim your prize.

## How You'll Be Notified

When you win, we notify you via:
1. **Email**: Sent to your registered email address
2. **SMS**: Sent to your registered phone number
3. **Push Notification**: In-app alert (if enabled)
4. **Dashboard**: Winners badge in your profile

## Prize Categories

### Small Prizes (Under 100,000 XAF)
- **Claim Method**: Automatic credit to your account
- **Processing Time**: Within 24 hours of draw
- **Tax**: No tax deduction
- **Use**: Withdraw or use for ticket purchases

### Medium Prizes (100,000 - 1,000,000 XAF)
- **Claim Method**: Account credit or bank transfer
- **Verification**: Basic ID verification required
- **Processing Time**: 2-3 business days
- **Tax**: May apply based on local laws

### Large Prizes (Over 1,000,000 XAF)
- **Claim Method**: Bank transfer or check
- **Verification**: Full KYC verification required
- **Documents Needed**:
  - Government-issued photo ID
  - Proof of address
  - Tax identification number
- **Processing Time**: 5-10 business days
- **Tax**: Withheld as per tax regulations

## Step-by-Step Prize Claim Process

### Step 1: Verify Your Win
1. Check the **Winners** page
2. Look for your ticket number
3. Verify in **My Tickets** section

### Step 2: Complete Verification (if required)
For prizes over 100,000 XAF:
1. Go to **Profile** → **Verification**
2. Upload required documents
3. Wait for approval (24-48 hours)

### Step 3: Choose Claim Method
1. Navigate to **My Winnings**
2. Click **Claim Prize**
3. Select preferred method:
   - **Account Balance**: Instant
   - **Mobile Money**: 1-24 hours
   - **Bank Transfer**: 2-5 business days

### Step 4: Provide Payment Details
- Enter mobile money number, or
- Provide bank account details
- Confirm accuracy of information

### Step 5: Receive Your Prize
- Track claim status in **My Winnings**
- Receive confirmation once processed
- Check your account/bank for funds

## Physical Prizes

For non-cash prizes (phones, cars, electronics):

### Collection Process
1. **Notification**: We'll contact you within 48 hours
2. **Verification**: ID verification required
3. **Delivery Option**:
   - **Pickup**: From our office (free)
   - **Delivery**: To your address (shipping fees may apply)
4. **Timeline**: 7-14 business days

### Prize Substitution
- You can request cash equivalent
- Value based on current market price
- 10% processing fee applies
- Subject to management approval

## Important Rules

### Time Limits
- **Claim Deadline**: 90 days from draw date
- **Unclaimed Prizes**: Forfeited after 90 days
- **Extensions**: Not available

### Prize Sharing
If multiple winners:
- Prize split equally among winners
- Each winner claims independently
- All must complete verification

### Tax Obligations
- **Your Responsibility**: Pay applicable taxes
- **We Withhold**: Required tax amount (if applicable)
- **Tax Documents**: Provided for your records
- **Consult**: Your tax advisor for guidance

## Common Issues

### Prize Not Showing
- Wait 24 hours after draw
- Check spam/junk email folder
- Verify in **My Tickets** section
- Contact support if still missing

### Verification Rejected
- Ensure documents are clear and valid
- Check name matches account
- Re-submit with correct documents
- Contact KYC team for guidance

### Payment Delayed
- Verify bank/mobile money details
- Check for verification requirements
- Allow full processing time
- Track status in dashboard

## Prize Protection

We guarantee:
- ✅ All advertised prizes are real
- ✅ Winners selected fairly by random draw
- ✅ Prizes paid in full (minus applicable taxes)
- ✅ Secure and transparent process
- ✅ Privacy of winner information

## Need Assistance?

**Prize Claims Department**
- Email: prizes@lotteryapp.com
- Phone: +237 658 527 973
- Hours: Monday-Friday, 8 AM - 6 PM WAT
- Response Time: Within 24 hours

**Frequently Asked Questions**
- Visit our FAQ section
- Check video tutorials
- Read winner testimonials

🎉 **Enjoy your winnings responsibly!**
    `,
  },
  {
    id: 'prize-types',
    categoryId: 'prizes',
    title: 'Types of Prizes You Can Win',
    description: 'Explore different prize categories and values',
    readTime: '4 min',
    lastUpdated: '2024-01-15',
    content: `
# Types of Prizes You Can Win

Discover the amazing prizes you can win on our platform!

## Cash Prizes 💰

### Jackpot Prizes
- **Range**: 1,000,000 - 50,000,000 XAF
- **Frequency**: Weekly mega draws
- **Odds**: Depends on total participants
- **Payment**: Bank transfer or mobile money

### Standard Cash Prizes
- **Range**: 10,000 - 500,000 XAF
- **Frequency**: Daily games
- **Instant Payout**: Under 100,000 XAF
- **Payment**: Account credit or withdrawal

### Consolation Prizes
- **Range**: 1,000 - 10,000 XAF
- **Purpose**: Encourage participation
- **Frequency**: Every draw
- **Multiple Winners**: Yes

## Physical Prizes 📱

### Electronics
- **Smartphones**: iPhone, Samsung Galaxy, etc.
- **Laptops**: MacBook, Dell, HP
- **Tablets**: iPad, Samsung Tab
- **Accessories**: AirPods, smartwatches
- **Gaming**: PlayStation, Xbox

### Home Appliances
- **Kitchen**: Refrigerators, microwaves, blenders
- **Entertainment**: Smart TVs, sound systems
- **Comfort**: Air conditioners, fans
- **Value**: 50,000 - 2,000,000 XAF

### Vehicles
- **Motorcycles**: Honda, Yamaha
- **Cars**: Toyota, Hyundai, Kia
- **Frequency**: Special mega events
- **Requirements**: Must have valid driver's license

## Experience Prizes 🎫

### Travel Packages
- **Domestic**: Hotel stays, safari tours
- **International**: Paris, Dubai, London trips
- **Includes**: Flight, accommodation, activities
- **Validity**: 12 months from win date

### Event Tickets
- **Concerts**: Major artist performances
- **Sports**: Football matches, championships
- **VIP Access**: Meet and greets
- **Value**: 25,000 - 500,000 XAF

## Special Prizes 🎁

### Shopping Vouchers
- **Retailers**: Major stores and malls
- **Categories**: Fashion, electronics, groceries
- **Amounts**: 10,000 - 500,000 XAF
- **Validity**: 6-12 months

### Service Credits
- **Mobile Airtime**: MTN, Orange
- **Internet Data**: Monthly packages
- **Streaming**: Netflix, Spotify subscriptions
- **Value**: 5,000 - 100,000 XAF

## How Prizes Are Determined

### Prize Pool
- Calculated based on ticket sales
- Minimum guaranteed amount
- Transparent allocation
- Published before each game

### Prize Distribution
| Category | Allocation |
|----------|-----------|
| Jackpot | 60% |
| Second Prize | 20% |
| Third Prize | 10% |
| Consolation | 10% |

## Upcoming Special Prizes

### Holiday Mega Draw
- **Grand Prize**: 10,000,000 XAF + Car
- **Second Prize**: 2,000,000 XAF
- **Third Prize**: 500,000 XAF
- **100 Consolation**: 10,000 XAF each

### Monthly Premium Games
- Mix of cash and physical prizes
- Higher ticket prices
- Better odds
- Exclusive to verified users

## Prize Guarantee

We guarantee that:
- All prizes are authentic
- No hidden conditions
- Fair random selection
- Timely prize delivery
- Full prize value paid

## Questions?

**Prize Information**
- Email: prizes@lotteryapp.com
- View prize gallery on website
- Check game details before playing
- Read terms and conditions

**Start playing to win amazing prizes!** 🏆
    `,
  },

  // Security Category
  {
    id: 'account-security',
    categoryId: 'security',
    title: 'Keep Your Account Secure',
    description: 'Best practices for protecting your account',
    readTime: '5 min',
    lastUpdated: '2024-01-15',
    featured: true,
    content: `
# Keep Your Account Secure

Protect your account and winnings with these security best practices.

## Strong Password Guidelines

### Creating a Strong Password
Your password should:
- ✅ Be at least 12 characters long
- ✅ Include uppercase and lowercase letters
- ✅ Contain numbers and special characters
- ✅ Not include personal information
- ✅ Be unique to this account

### Password Examples
❌ **Weak**: password123, john2024
✅ **Strong**: mK9$pL2@Qw7!nX, Tr4v3L#2024$uN

### Changing Your Password
1. Go to **Profile** → **Security**
2. Click **Change Password**
3. Enter current password
4. Enter new password
5. Confirm new password
6. Click **Update**

## Two-Factor Authentication (2FA)

### Why Enable 2FA?
- Adds extra security layer
- Prevents unauthorized access
- Protects against password theft
- Required for large withdrawals

### How to Enable 2FA
1. Navigate to **Security Settings**
2. Click **Enable 2FA**
3. Choose method:
   - SMS code
   - Email code
   - Authenticator app (recommended)
4. Follow setup instructions
5. Save backup codes

### Using 2FA
Every login requires:
1. Your password
2. One-time code from:
   - SMS to your phone
   - Email inbox
   - Authenticator app

## Recognizing Phishing Attempts

### Common Phishing Tactics
🚫 **Fake Emails**
- Claim you've won prizes you didn't enter
- Request password or payment info
- Create urgency ("Act now!")
- Poor grammar and spelling

🚫 **Fake Websites**
- Similar but incorrect domain
- Missing HTTPS padlock
- Requests for sensitive info
- Poor design quality

### How to Stay Safe
✅ Always check sender email address
✅ Verify website URL before logging in
✅ Never share passwords via email
✅ Contact us directly if unsure
✅ Report suspicious messages

## Protecting Personal Information

### Information to Keep Private
- Password and PIN
- Credit card details
- ID numbers
- Bank account information
- Security questions answers

### Safe Sharing Practices
**Never share with**:
- Unknown callers
- Email requests
- Social media messages
- Unsecure websites

**Only share with**:
- Official verification process
- Secure support channels
- During KYC verification

## Secure Device Practices

### Device Security
- Keep OS and apps updated
- Use antivirus software
- Avoid public WiFi for transactions
- Log out when using shared devices
- Enable device lock screen

### Mobile Security
- Use biometric login (fingerprint, face ID)
- Enable device encryption
- Install apps from official stores only
- Review app permissions regularly

## Account Monitoring

### Regular Checks
Review your account weekly for:
- Unrecognized login attempts
- Unexpected ticket purchases
- Unusual withdrawal requests
- Changed account details

### Activity Logs
Access in **Security** → **Activity Log**:
- Login history
- Device information
- Location data
- Transaction records

## What We Do to Protect You

### Platform Security
- 🔒 256-bit SSL encryption
- 🔒 Secure data storage
- 🔒 Regular security audits
- 🔒 PCI DSS compliance
- 🔒 Fraud detection systems

### Account Protection
- Email verification required
- SMS confirmation for withdrawals
- IP address monitoring
- Unusual activity alerts
- Account freeze for suspicious behavior

## If Your Account Is Compromised

### Immediate Actions
1. **Change Password**: Immediately
2. **Enable 2FA**: If not already active
3. **Contact Support**: Report the breach
4. **Check Activity**: Review recent transactions
5. **Freeze Account**: Request temporary freeze

### Contact Security Team
**Urgent Security Issues**
- Email: security@lotteryapp.com
- Phone: +237 658 527 973
- Available: 24/7
- Response: Within 1 hour

## Security Checklist

Use this monthly checklist:
- [ ] Password is strong and unique
- [ ] 2FA is enabled
- [ ] Email is verified
- [ ] Phone number is up to date
- [ ] No suspicious activity
- [ ] Devices are secure
- [ ] Recovery info is current

## Additional Resources

- Security video tutorials
- Common scams to avoid
- Identity theft prevention
- Privacy settings guide

🛡️ **Your security is our priority!**
    `,
  },
  {
    id: 'privacy-settings',
    categoryId: 'security',
    title: 'Privacy Settings and Data Protection',
    description: 'Manage your privacy and understand how we protect your data',
    readTime: '4 min',
    lastUpdated: '2024-01-15',
    content: `
# Privacy Settings and Data Protection

Learn how to control your privacy and understand our data practices.

## Your Privacy Controls

### Profile Visibility
**Choose who can see your information:**
- Public: Everyone
- Players only: Registered users
- Private: Only you

**What you can hide:**
- Full name (show initials only)
- Profile picture
- Win history
- Location
- Contact information

### Managing Privacy Settings
1. Go to **Profile** → **Privacy**
2. Toggle settings as preferred
3. Click **Save Changes**

## Communication Preferences

### Email Settings
Control what emails you receive:
- [ ] Account updates
- [ ] Game notifications
- [ ] Marketing promotions
- [ ] Winner announcements
- [ ] Newsletter

### Push Notifications
Customize in-app notifications:
- [ ] Game results
- [ ] New games available
- [ ] Prize claim reminders
- [ ] Account alerts
- [ ] Special offers

### SMS Notifications
Choose SMS alerts:
- [ ] Win notifications only
- [ ] All game updates
- [ ] None (email only)

## Data We Collect

### Account Information
- Name and contact details
- Date of birth
- Location (country/city)
- Payment information
- ID verification documents

### Activity Data
- Game participation
- Purchase history
- Login activity
- Device information
- IP addresses

### How We Use Your Data
✅ Process transactions
✅ Verify identity
✅ Prevent fraud
✅ Improve services
✅ Send notifications
✅ Comply with laws

## Data Protection Measures

### Encryption
- Data encrypted in transit (SSL)
- Data encrypted at rest
- Secure payment processing
- Protected file storage

### Access Controls
- Limited employee access
- Role-based permissions
- Audit logs maintained
- Regular security training

### Compliance
We comply with:
- GDPR (EU users)
- Local data protection laws
- Industry best practices
- PCI DSS standards

## Your Data Rights

### Right to Access
**Request your data:**
1. Go to **Privacy** → **Download Data**
2. Select data type
3. Receive within 30 days

### Right to Deletion
**Delete your account:**
1. Go to **Account** → **Delete Account**
2. Confirm deletion
3. Data removed within 30 days
4. Some data retained for legal compliance

### Right to Correction
Update incorrect information:
- Profile details
- Contact information
- Payment methods
- Preferences

### Right to Portability
Export your data:
- JSON format
- CSV format
- PDF reports

## Third-Party Sharing

### Who We Share With
We share data only with:
- Payment processors (for transactions)
- ID verification services
- Email service providers
- Analytics platforms (anonymized)
- Legal authorities (when required)

### What We Never Share
❌ Your password
❌ Full payment details
❌ Personal messages
❌ Unverified data
❌ Data to marketers

## Cookies and Tracking

### Types of Cookies
- **Essential**: Required for site function
- **Performance**: Improve user experience
- **Analytics**: Understand usage patterns
- **Marketing**: Personalize ads

### Cookie Management
1. Go to **Settings** → **Cookies**
2. Toggle cookie categories
3. Click **Save Preferences**

### Do Not Track
We respect DNT browser settings
- Disable analytics tracking
- No personalized ads
- Essential cookies only

## Children's Privacy

### Age Requirement
- Minimum age: 18 years
- Age verification required
- No services for minors
- Parent/guardian consent not applicable

### Underage Account Detection
If underage user detected:
- Account immediately suspended
- Full refund processed
- Data deleted within 30 days

## Data Breach Protocol

### If a Breach Occurs
We will:
1. Notify affected users within 72 hours
2. Explain what happened
3. Detail compromised data
4. Provide protection steps
5. Offer credit monitoring (if applicable)

### Your Actions
- Change passwords
- Monitor accounts
- Enable 2FA
- Review activity
- Contact support

## Privacy FAQs

**Q: Is my payment info stored?**
A: No, we use tokenization. Card details never stored.

**Q: Can I be anonymous?**
A: Partial anonymity possible, but ID required for prizes.

**Q: Who sees my win history?**
A: Configurable in privacy settings.

**Q: Is data sold to third parties?**
A: Never. We don't sell user data.

## Contact Privacy Team

**Data Protection Officer**
- Email: privacy@lotteryapp.com
- Phone: +237 658 527 973
- Response: Within 48 hours

**More Information**
- Full Privacy Policy
- Terms of Service
- Cookie Policy
- GDPR Compliance Guide

🔐 **Your privacy matters to us!**
    `,
  },

  // Account Management Category
  {
    id: 'update-profile',
    categoryId: 'account',
    title: 'Update Your Profile Information',
    description: 'How to manage and update your account details',
    readTime: '3 min',
    lastUpdated: '2024-01-15',
    content: `
# Update Your Profile Information

Keep your account information current and accurate.

## Accessing Profile Settings

1. Click your **profile icon** (top right)
2. Select **Profile Settings**
3. Or navigate to **Menu** → **My Profile**

## Basic Information

### Personal Details
Update these fields:
- **Full Name**: Legal name matching ID
- **Email Address**: For communications
- **Phone Number**: For SMS verification
- **Date of Birth**: Required for age verification
- **Gender**: Optional

### How to Update
1. Click **Edit** next to field
2. Enter new information
3. Click **Save Changes**
4. Verify change via email/SMS (if applicable)

## Contact Information

### Email Address
**Changing Email:**
1. Enter new email address
2. Verify current password
3. Check new email for verification link
4. Click link to confirm
5. Email updated successfully

**Important**: Old email receives notification

### Phone Number
**Updating Phone:**
1. Enter new number
2. Request verification code
3. Enter code received via SMS
4. Phone number updated

**Note**: Required for mobile money withdrawals

## Profile Picture

### Upload Photo
1. Click **Change Profile Picture**
2. Select image (JPG, PNG)
3. Crop to square if needed
4. Click **Upload**

**Guidelines:**
- Maximum size: 5MB
- Recommended: 400x400 pixels
- Clear face photo preferred
- No offensive content

### Remove Photo
Click **Remove** to use default avatar

## Address Information

### Required for:
- Prize delivery
- ID verification
- Large withdrawals

### Address Fields
- **Street Address**: Full address
- **City**: Current city
- **State/Region**: Province or region
- **Postal Code**: ZIP code
- **Country**: Residence country

## Language and Locale

### Change Language
1. Go to **Preferences**
2. Select **Language**
3. Choose: English, French
4. Interface updates immediately

### Currency Display
- **Primary**: XAF (Central African Franc)
- **Alternative**: USD, EUR (for reference)
- Set in **Currency Preferences**

## Notification Preferences

### Email Notifications
Toggle on/off:
- Game results
- Win notifications
- Account updates
- Promotions
- Newsletter

### Push Notifications
Configure:
- Prize alerts
- Game reminders
- Account security
- New games
- Special offers

### SMS Settings
Choose when to receive SMS:
- Critical alerts only
- All notifications
- Never

## Security Settings

### Password Management
**Change Password:**
1. Go to **Security**
2. Click **Change Password**
3. Enter current password
4. Enter new password (2x)
5. Click **Update**

### Two-Factor Authentication
Enable for extra security:
1. Go to **Security** → **2FA**
2. Choose method (SMS/App)
3. Follow setup instructions
4. Save backup codes

## Account Verification

### Verification Levels

**Level 1: Email Verified**
- Can purchase tickets
- Basic withdrawals

**Level 2: Phone Verified**
- Mobile money payments
- Higher withdrawal limits

**Level 3: ID Verified**
- Large prize claims
- Maximum limits
- All features unlocked

### ID Verification Process
1. Go to **Verification**
2. Upload government ID
3. Upload selfie with ID
4. Submit for review
5. Approved within 24-48 hours

## Linked Accounts

### Social Media Connections
Link accounts for easy login:
- Google
- Facebook
- Apple ID

### Payment Methods
Manage saved payment methods:
- Add new method
- Set default
- Remove old methods

## Account Statistics

### View Your Stats
- Total games played
- Total spent
- Total won
- Win rate
- Favorite games
- Loyalty points

Access in **Dashboard** → **Statistics**

## Deactivate or Delete Account

### Temporary Deactivation
**Deactivate account:**
- Can reactivate anytime
- Data preserved
- No access during deactivation

### Permanent Deletion
**Delete account:**
1. Go to **Account** → **Delete**
2. Confirm decision
3. Withdraw all balances first
4. Data deleted after 30 days
5. Action is irreversible

**Before deleting:**
- Withdraw all winnings
- Download your data
- Cancel active tickets
- Remove payment methods

## Troubleshooting

**Can't Update Email**
- Verify password is correct
- Check email isn't already used
- Clear browser cache
- Try different browser

**Verification Failed**
- Ensure documents are clear
- Check name matches
- Re-upload higher quality
- Contact support

**Changes Not Saving**
- Check internet connection
- Disable browser extensions
- Try incognito mode
- Contact support

## Need Help?

**Account Support**
- Email: accounts@lotteryapp.com
- Phone: +237 658 527 973
- Hours: 24/7
- Live Chat: Available in app

✅ **Keep your profile up to date for the best experience!**
    `,
  },
  {
    id: 'account-verification',
    categoryId: 'account',
    title: 'Account Verification Guide',
    description: 'Complete guide to verifying your account',
    readTime: '5 min',
    lastUpdated: '2024-01-15',
    content: `
# Account Verification Guide

Verify your account to unlock all features and claim large prizes.

## Why Verify Your Account?

### Benefits of Verification
✅ Claim all prize amounts
✅ Higher withdrawal limits
✅ Faster prize processing
✅ Enhanced account security
✅ Access to premium games
✅ Priority customer support

### What Happens If Not Verified?
- Cannot claim prizes over 100,000 XAF
- Limited withdrawal amounts
- Restricted premium features
- Longer processing times

## Verification Levels

### Level 1: Email Verification (Required)
**Status**: Required for all users

**How to verify:**
1. Check email sent at registration
2. Click verification link
3. Email verified instantly

**If link expired:**
- Go to **Profile** → **Email**
- Click **Resend Verification**
- Check inbox/spam folder

**Unlocks:**
- Basic account access
- Can purchase tickets
- Small prize claims (under 10,000 XAF)

### Level 2: Phone Verification (Recommended)
**Status**: Recommended for withdrawals

**How to verify:**
1. Go to **Profile** → **Phone Verification**
2. Enter phone number
3. Click **Send Code**
4. Enter 6-digit code from SMS
5. Phone verified

**Unlocks:**
- Mobile money payments
- Medium prize claims (up to 100,000 XAF)
- Faster support response

### Level 3: Identity Verification (For Large Prizes)
**Status**: Required for prizes over 100,000 XAF

**Documents needed:**
- Government-issued photo ID
- Proof of address
- Selfie with ID

**How to verify:**
1. Go to **Profile** → **ID Verification**
2. Upload required documents
3. Submit for review
4. Approved in 24-48 hours

**Unlocks:**
- All prize claims
- Maximum withdrawal limits
- Premium game access
- VIP support

## ID Verification Step-by-Step

### Accepted ID Documents
✅ National ID card
✅ Passport
✅ Driver's license
✅ Voter card (with photo)

❌ Not accepted:
- Birth certificate
- Student ID
- Work ID badge
- Screenshots

### Document Requirements

**Photo Quality:**
- Clear and in focus
- All text readable
- Full document visible
- No glare or shadows
- Good lighting

**File Format:**
- JPG, PNG, or PDF
- Maximum size: 10MB
- Color scan/photo preferred
- Both sides if applicable

### Uploading Your ID

**Step 1: Prepare Document**
- Use well-lit area
- Place on dark background
- Ensure all corners visible
- No fingers covering info

**Step 2: Take Photo**
- Hold phone steady
- Fill frame with document
- Avoid glare and shadows
- Take multiple if needed

**Step 3: Upload**
1. Click **Upload Front**
2. Select photo
3. Review preview
4. Click **Upload Back** (if applicable)
5. Review and submit

### Selfie Verification

**Purpose**: Confirm you're the ID holder

**How to take selfie:**
1. Hold ID next to face
2. Ensure both face and ID are clear
3. Good lighting required
4. Look at camera
5. No filters or editing

**Tips:**
- Remove sunglasses/hat
- Face should match ID photo
- All ID text visible
- Take in daylight if possible

### Proof of Address

**Accepted Documents:**
✅ Utility bill (electricity, water, gas)
✅ Bank statement
✅ Government correspondence
✅ Rental agreement
✅ Tax document

**Requirements:**
- Issued within last 3 months
- Shows your name
- Shows full address
- Clearly readable

## Verification Review Process

### Timeline
- **Submission**: Instant
- **Review**: 24-48 hours
- **Weekends**: May take longer
- **Resubmission**: If documents rejected

### Status Tracking
Check status in **Profile** → **Verification Status**

**Statuses:**
- 🟡 **Pending**: Under review
- 🟢 **Approved**: Verification complete
- 🔴 **Rejected**: Resubmission needed
- 🔵 **More Info Needed**: Additional docs required

### If Rejected

**Common rejection reasons:**
- Blurry or unclear image
- Document expired
- Name doesn't match account
- Incomplete information
- Wrong document type

**What to do:**
1. Check rejection reason
2. Fix the issue
3. Upload new document
4. Resubmit

### Getting Help
If you need assistance:
- Email: verification@lotteryapp.com
- Include account email
- Describe the issue
- Response within 24 hours

## After Verification

### Immediate Benefits
- Verification badge on profile
- Access to all features
- Higher trust score
- Faster transactions

### Maintaining Verification

**Stays valid if:**
- Account info remains accurate
- No suspicious activity
- ID doesn't expire

**May need reverification:**
- Changed name
- Different address
- Expired ID
- Account security issue

## Security & Privacy

### Document Security
Your documents are:
- Encrypted during upload
- Securely stored
- Access restricted
- Deleted after verification (optional)
- Never shared

### Who Sees Your Documents
- Verification team only
- Encrypted storage
- No customer service access
- Automatic systems for matching

## Verification FAQs

**Q: How long does verification take?**
A: Usually 24-48 hours, but can be faster.

**Q: Can I claim prizes while pending?**
A: Small prizes yes, large prizes wait for approval.

**Q: What if my ID is expired?**
A: Must renew ID first, expired IDs not accepted.

**Q: Do I need to reverify?**
A: Only if account details change significantly.

**Q: Is my data safe?**
A: Yes, encrypted and compliant with data protection laws.

**Q: Can someone else verify for me?**
A: No, must be account holder only.

## Contact Verification Team

**Verification Support**
- Email: verification@lotteryapp.com
- Hours: Monday-Friday, 9 AM - 6 PM
- Response: Within 24 hours
- Urgent: Call +237 658 527 973

✓ **Get verified today to enjoy all benefits!**
    `,
  },

  // Technical Support Category
  {
    id: 'troubleshooting-common-issues',
    categoryId: 'technical',
    title: 'Troubleshooting Common Issues',
    description: 'Solutions to frequently encountered technical problems',
    readTime: '6 min',
    lastUpdated: '2024-01-15',
    content: `
# Troubleshooting Common Issues

Quick solutions to the most common technical problems.

## Login Issues

### Can't Log In

**Problem**: "Invalid email or password"

**Solutions:**
1. **Check credentials**
   - Verify email spelling
   - Check caps lock
   - Ensure correct password

2. **Reset password**
   - Click "Forgot Password"
   - Check email for reset link
   - Create new password
   - Try logging in again

3. **Clear browser data**
   - Clear cache and cookies
   - Try incognito mode
   - Use different browser

### Account Locked

**Problem**: "Too many failed attempts"

**Solution:**
- Wait 30 minutes
- Or click "Unlock Account" email link
- Contact support if still locked

### Email Not Recognized

**Problem**: "No account with this email"

**Solutions:**
- Try other email addresses you use
- Check for typos
- Register new account
- Contact support with details

## Payment Problems

### Payment Keeps Failing

**Common causes:**
1. **Insufficient balance**
   - Check mobile money balance
   - Verify bank account funds

2. **Network issues**
   - Check internet connection
   - Try again in 5 minutes
   - Use different network

3. **Incorrect details**
   - Verify phone number format
   - Check card expiry date
   - Confirm CVV code

**Solutions:**
- Update payment method
- Try alternative payment
- Contact payment provider
- Check transaction limits

### Payment Stuck on "Processing"

**What to do:**
1. **Wait 10 minutes** (most resolve automatically)
2. **Click "Check Status"** button
3. **Check email** for confirmation
4. **Review transaction history**
5. **Contact support** if stuck >30 min

### Money Deducted But No Ticket

**Immediate steps:**
1. Check **My Tickets** page
2. Check email (including spam)
3. Wait 15 minutes for processing
4. Screenshot transaction confirmation
5. Contact support with details

## App Performance Issues

### App Running Slow

**Solutions:**
1. **Clear app cache**
   - Settings → Apps → Lottery App
   - Clear Cache
   - Restart app

2. **Update app**
   - Check for updates in app store
   - Install latest version
   - Restart device

3. **Free up space**
   - Delete unused apps
   - Clear photos/videos
   - Need 500MB minimum

4. **Close background apps**
   - Close all other apps
   - Restart phone
   - Open lottery app only

### App Keeps Crashing

**Troubleshooting:**
1. **Force close** and reopen
2. **Clear app data** (Settings → Apps)
3. **Uninstall and reinstall**
4. **Update phone OS**
5. **Check device compatibility**

**Still crashing?**
- Report crash via email
- Include device model
- Include OS version
- Describe when it crashes

### Images Not Loading

**Fixes:**
1. **Check internet connection**
   - Switch WiFi/mobile data
   - Test speed
   - Restart router

2. **Clear image cache**
   - App settings → Clear cache
   - Refresh page

3. **Update app**
   - Latest version has fixes
   - Check app store

## Website Issues

### Page Not Loading

**Solutions:**
1. **Refresh page** (Ctrl+R / Cmd+R)
2. **Clear browser cache**
   - Chrome: Ctrl+Shift+Del
   - Safari: Cmd+Option+E
   - Firefox: Ctrl+Shift+Del

3. **Try incognito mode**
4. **Disable extensions**
5. **Try different browser**

### Features Not Working

**Common fixes:**
1. **Enable JavaScript**
   - Settings → Privacy
   - Allow JavaScript

2. **Disable ad blockers**
   - Temporarily disable
   - Test functionality

3. **Update browser**
   - Use latest version
   - Restart browser

### Cannot Download Ticket

**Solutions:**
1. **Allow popups**
   - Unblock popups for site
   - Check browser settings

2. **Enable downloads**
   - Check download permissions
   - Verify download folder

3. **Try different format**
   - PDF vs Image
   - Email ticket instead

## Notification Issues

### Not Receiving Notifications

**Check these:**
1. **App permissions**
   - Settings → Apps → Permissions
   - Enable notifications

2. **Notification settings**
   - In-app: Profile → Notifications
   - Enable desired alerts

3. **Do Not Disturb**
   - Disable DND mode
   - Check quiet hours

4. **Email settings**
   - Check spam folder
   - Add to contacts
   - Whitelist our domain

### Too Many Notifications

**Reduce notifications:**
1. Go to **Profile** → **Notifications**
2. Disable unwanted categories:
   - Promotions
   - Newsletter
   - Social updates
3. Keep critical alerts only

## Connection Errors

### "No Internet Connection"

**Despite having internet:**
1. **Refresh connection**
   - Turn airplane mode on/off
   - Disconnect/reconnect WiFi
   - Restart router

2. **Check DNS**
   - Use Google DNS (8.8.8.8)
   - Clear DNS cache

3. **VPN interference**
   - Disable VPN temporarily
   - Try without VPN

### "Server Error 500"

**Meaning**: Temporary server issue

**What to do:**
1. Wait 5-10 minutes
2. Refresh page
3. Try again later
4. Check status page
5. Contact support if persists

### "Timeout Error"

**Solutions:**
1. **Check internet speed**
   - Need minimum 1 Mbps
   - Test at speedtest.net

2. **Switch network**
   - Try mobile data instead of WiFi
   - Or vice versa

3. **Retry later**
   - May be high traffic
   - Try off-peak hours

## Account Access Issues

### Can't Verify Email

**Problem**: Verification link expired

**Solution:**
1. Go to **Profile** → **Email**
2. Click **Resend Verification**
3. Check inbox + spam
4. Click link within 24 hours

### Can't Reset Password

**Common issues:**
1. **Email not arriving**
   - Check spam folder
   - Wait 10 minutes
   - Try different email

2. **Link expired**
   - Request new reset link
   - Complete within 1 hour

3. **New password rejected**
   - Meet password requirements
   - Minimum 8 characters
   - Include special characters

## Still Need Help?

### Before Contacting Support

**Gather this information:**
1. Exact error message
2. Screenshots of issue
3. Device/browser details
4. Steps to reproduce
5. When problem started

### Contact Methods

**Email Support**
- Address: support@lotteryapp.com
- Include: Account email, issue details
- Response: Within 24 hours

**Phone Support**
- Number: +237 658 527 973
- Hours: 24/7
- For: Urgent issues

**Live Chat**
- Available: In app
- Hours: 9 AM - 9 PM WAT
- For: Quick questions

### Emergency Support

**For urgent issues:**
- Account compromise
- Unable to claim large prize
- Payment stuck for >2 hours
- Account locked unfairly

Call: +237 658 527 973 (24/7)

## Preventive Maintenance

### Keep App Running Smoothly

**Weekly:**
- Clear cache
- Check for updates
- Review notifications
- Verify account info

**Monthly:**
- Update payment methods
- Check security settings
- Review activity log
- Test backup email

**Best Practices:**
- Use stable internet
- Keep app updated
- Don't jailbreak/root device
- Use official app only
- Enable auto-updates

🔧 **Most issues resolve quickly with these steps!**
    `,
  },
  {
    id: 'browser-compatibility',
    categoryId: 'technical',
    title: 'Browser and Device Compatibility',
    description: 'Supported browsers and devices for optimal experience',
    readTime: '4 min',
    lastUpdated: '2024-01-15',
    content: `
# Browser and Device Compatibility

Ensure the best experience with supported browsers and devices.

## Supported Web Browsers

### Recommended Browsers (Best Performance)

**Google Chrome**
- ✅ Version 90 or later
- ✅ Windows, Mac, Linux
- ✅ Auto-updates
- Best performance
- Full feature support

**Mozilla Firefox**
- ✅ Version 88 or later
- ✅ All platforms
- ✅ Privacy-focused
- Excellent compatibility
- Regular updates

**Safari**
- ✅ Version 14 or later
- ✅ Mac and iOS only
- ✅ Optimized for Apple
- Native integration
- Great performance

**Microsoft Edge**
- ✅ Version 90 or later
- ✅ Windows, Mac
- ✅ Chromium-based
- Fast and secure
- Built-in features

### Limited Support

**Opera**
- Works but not optimized
- Some features may vary
- Version 75+

**Brave**
- Generally compatible
- Disable shield for payments
- Version 1.20+

### Not Supported

❌ Internet Explorer (all versions)
❌ Browsers older than 2 years
❌ Modified/unofficial browsers
❌ Beta/dev versions

## Mobile Devices

### iOS Devices

**Supported:**
- ✅ iPhone 8 and newer
- ✅ iOS 14.0 or later
- ✅ iPad (6th gen+)
- ✅ iPad Pro all models

**Requirements:**
- Latest iOS version recommended
- Safari or Chrome browser
- At least 2GB RAM
- 100MB free storage

**Best Experience:**
- iPhone 12 or newer
- iOS 15 or later
- 5G or fast WiFi
- Face ID/Touch ID enabled

### Android Devices

**Supported:**
- ✅ Android 8.0 (Oreo) or later
- ✅ All major manufacturers
- ✅ Phones and tablets
- ✅ 3GB RAM minimum

**Recommended:**
- Android 11 or newer
- 4GB+ RAM
- 64GB+ storage
- Recent security patches

**Popular Compatible Devices:**
- Samsung Galaxy S8+
- Google Pixel 3+
- OnePlus 6+
- Xiaomi Mi 9+
- Huawei P20+

### Tablets

**iPad:**
- All models from 2018+
- iPad Air 3+
- iPad Pro all models
- iPad Mini 5+

**Android Tablets:**
- Samsung Tab S6+
- Lenovo Tab M10+
- Most 10" tablets
- 3GB RAM minimum

## Progressive Web App (PWA)

### Installing the PWA

**Android:**
1. Open site in Chrome
2. Tap menu (three dots)
3. Select "Add to Home Screen"
4. Icon appears on home screen
5. Works like native app

**iOS:**
1. Open in Safari
2. Tap share button
3. Select "Add to Home Screen"
4. Name and add
5. Launch from home screen

**Desktop:**
1. Open in Chrome/Edge
2. Look for install icon (address bar)
3. Click "Install"
4. App appears in apps menu

### PWA Benefits
- Works offline
- Push notifications
- Faster loading
- App-like experience
- No app store needed
- Auto-updates

## System Requirements

### Minimum Requirements

**Desktop:**
- OS: Windows 10, macOS 10.14, Ubuntu 18.04
- RAM: 4GB
- Browser: Latest version
- Internet: 2 Mbps
- Screen: 1280x720

**Mobile:**
- OS: iOS 14 / Android 8
- RAM: 2GB
- Storage: 100MB free
- Internet: 3G or better
- Screen: 5" or larger

### Recommended Specifications

**Desktop:**
- OS: Latest version
- RAM: 8GB+
- SSD storage
- Internet: 10 Mbps+
- Screen: 1920x1080

**Mobile:**
- OS: Latest version
- RAM: 4GB+
- Storage: 128GB
- Internet: 4G/5G
- Screen: 6"+

## Internet Connection

### Minimum Speed
- Download: 2 Mbps
- Upload: 1 Mbps
- Latency: <100ms

### Recommended Speed
- Download: 10 Mbps
- Upload: 5 Mbps
- Latency: <50ms

### Connection Types
✅ WiFi (preferred)
✅ 4G/LTE
✅ 5G
⚠️ 3G (slow, may timeout)
❌ 2G (not recommended)

## Feature Support

### Required Features

**JavaScript**
- Must be enabled
- Required for all features
- Check browser settings

**Cookies**
- Must allow cookies
- For login and sessions
- First-party cookies required

**Local Storage**
- For offline features
- Caching game data
- Better performance

### Optional Features

**Geolocation**
- For location-based features
- Not required
- Can be disabled

**Camera**
- For ID verification
- Upload alternative available
- Not always needed

**Notifications**
- For alerts
- Can be disabled
- Email alternative available

## Troubleshooting Compatibility

### Check Browser Compatibility

**Quick Test:**
1. Visit site
2. Try logging in
3. Attempt payment
4. Check notifications

**If issues occur:**
- Update browser
- Clear cache
- Disable extensions
- Try different browser

### Check Device Compatibility

**Performance Test:**
- Load time < 3 seconds
- Smooth scrolling
- No crashes
- All buttons work

**If slow:**
- Close other apps
- Free up storage
- Update OS
- Restart device

### Common Compatibility Issues

**Safari Private Mode**
- Some features limited
- Use normal mode
- Or try Chrome

**Old Android Versions**
- Android 7 and older
- Limited support
- Update OS recommended

**Adblockers**
- May block features
- Whitelist our site
- Or disable temporarily

## Updating Your Browser

### Chrome
1. Menu → Help → About Chrome
2. Auto-updates
3. Relaunch browser

### Firefox
1. Menu → Help → About Firefox
2. Updates automatically
3. Restart browser

### Safari
- Updates with macOS/iOS
- Check System Preferences
- Or Settings → General

### Edge
- Menu → Help → About Edge
- Auto-updates
- Restart browser

## Future Compatibility

### Upcoming Support
- More PWA features
- iOS standalone mode
- Advanced notifications
- Offline game data

### Deprecated Support
These will lose support soon:
- iOS 13 (June 2024)
- Android 7 (Dec 2024)
- Old browser versions

## Need Help?

**Compatibility Issues?**
- Email: tech@lotteryapp.com
- Include browser/device info
- Screenshot of issue
- Error messages

**Can't Update Browser?**
- Try alternative browser
- Contact IT department
- Use mobile app
- Call support

📱 **Use recommended browsers for best experience!**
    `,
  },
];

export const HELP_ARTICLES_FR: HelpArticle[] = [
  // We'll keep the structure but translate titles and summaries
  // Full translation can be added later - for now, English content with French metadata
  ...HELP_ARTICLES_EN.map(article => ({
    ...article,
    // Add FR translations of titles/descriptions
    // Full content translation would go here
  })),
];
