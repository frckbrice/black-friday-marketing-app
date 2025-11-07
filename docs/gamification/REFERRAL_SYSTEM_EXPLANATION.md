# 🎯 Referral System Explanation

## Who is Who?

### **Referrer** (The Person Who Refers)

- **Definition**: The user who generates and shares their referral code
- **Role**: The person inviting others to join the platform
- **Also called**: "Referrer", "Inviter", "The one who shares the code"
- **In database**: `referrerId`

### **Referee** (The Person Who Was Referred)

- **Definition**: The user who uses someone else's referral code
- **Role**: The person who joins the platform using a referral code
- **Also called**: "Referee", "Referred User", "The one who uses the code"
- **In database**: `refereeId`

---

## 📊 Visual Explanation

```
┌─────────────────────────────────────────────────────────────┐
│                    REFERRER (User A)                        │
│  ┌────────────────────────────────────────────────────┐   │
│  │ 1. Generates referral code: REFABC123456            │   │
│  │ 2. Shares code with friends                        │   │
│  │ 3. Gets rewards when referee uses code             │   │
│  └────────────────────────────────────────────────────┘   │
└────────────────────────────┬────────────────────────────────┘
                             │
                             │ Shares Code
                             │
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                    REFEREE (User B)                        │
│  ┌────────────────────────────────────────────────────┐   │
│  │ 1. Receives referral code: REFABC123456            │   │
│  │ 2. Signs up and applies code                      │   │
│  │ 3. Plays games and earns rewards                  │   │
│  └────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Complete Referral Flow

### **Step 1: Referrer Generates Code**

```
User A (Referrer)
  ↓
Clicks "Generate Referral Code"
  ↓
System creates unique code: REFABC123456
  ↓
Code stored in userReferralProfiles collection
  ↓
User A can now share this code
```

### **Step 2: Referee Applies Code**

```
User B (Referee) receives code: REFABC123456
  ↓
During signup OR later in profile
  ↓
Enters code and clicks "Apply"
  ↓
System validates:
  ├─ Code exists ✓
  ├─ Referrer is active (has played games) ✓
  ├─ Referee hasn't used another code ✓
  └─ Code not expired ✓
  ↓
Creates referral record:
  {
    referrerId: "user-a-id",
    refereeId: "user-b-id",
    referralCode: "REFABC123456",
    status: "PENDING",
    expiresAt: 7 days from now
  }
```

### **Step 3: Immediate Rewards (Signup)**

```
Referrer (User A) gets:
  ├─ 100 loyalty points immediately
  ├─ "Friend signed up with your referral code" notification
  └─ totalReferrals count increases

Referee (User B) gets:
  └─ Nothing yet (must play games first)
```

### **Step 4: Referee Plays Games**

```
User B (Referee) plays games
  ↓
System tracks: refereeGamesPlayed
  ├─ Game 1: refereeGamesPlayed = 1
  ├─ Game 2: refereeGamesPlayed = 2
  └─ Game 3: refereeGamesPlayed = 3 ← TRIGGER!
  ↓
System checks: gamesPlayed >= 3
  ↓
Referral status changes: PENDING → COMPLETED
```

### **Step 5: Completion Rewards**

```
When referee plays 3+ games:

Referrer (User A) gets:
  ├─ 150 additional loyalty points
  ├─ Total: 250 points (100 + 150)
  ├─ successfulReferrals count increases
  ├─ pendingReferrals count decreases
  └─ "Referral completed! Your friend played 3+ games" notification

Referee (User B) gets:
  ├─ 75 loyalty points (welcome bonus)
  └─ "Welcome bonus for being referred!" notification
```

---

## 📋 Detailed System Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│  REFERRER (User A) - Generates Code                            │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ POST /api/gamification/referrals                          │ │
│  │ { action: "generate_code" }                               │ │
│  └──────────────────────────────────────────────────────────┘ │
│                           ↓                                     │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ gamificationService.generateReferralCode(userId)          │ │
│  │ Creates: REF{6 chars}{4 digits}                           │ │
│  │ Example: REFABC123456                                      │ │
│  └──────────────────────────────────────────────────────────┘ │
│                           ↓                                     │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ Stored in: userReferralProfiles                           │ │
│  │ {                                                          │ │
│  │   userId: "user-a-id",                                    │ │
│  │   personalReferralCode: "REFABC123456",                  │ │
│  │   totalReferrals: 0,                                      │ │
│  │   successfulReferrals: 0,                                  │ │
│  │   pendingReferrals: 0                                     │ │
│  │ }                                                          │ │
│  └──────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                             │
                             │ Shares Code
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  REFEREE (User B) - Applies Code                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ During Signup OR Later in Profile                        │ │
│  │ Enters: REFABC123456                                     │ │
│  └──────────────────────────────────────────────────────────┘ │
│                           ↓                                     │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ POST /api/gamification/referrals                          │ │
│  │ {                                                         │ │
│  │   action: "apply_referral",                               │ │
│  │   referralCode: "REFABC123456"                           │ │
│  │ }                                                         │ │
│  └──────────────────────────────────────────────────────────┘ │
│                           ↓                                     │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ gamificationService.processReferral()                     │ │
│  │ Validations:                                              │ │
│  │ ├─ Code exists? ✓                                         │ │
│  │ ├─ Referrer active (played games)? ✓                      │ │
│  │ ├─ Referee not already referred? ✓                       │ │
│  │ └─ Code not expired? ✓                                   │ │
│  └──────────────────────────────────────────────────────────┘ │
│                           ↓                                     │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ Creates Referral Record:                                 │ │
│  │ {                                                         │ │
│  │   referrerId: "user-a-id",                               │ │
│  │   refereeId: "user-b-id",                                │ │
│  │   referralCode: "REFABC123456",                          │ │
│  │   status: "PENDING",                                     │ │
│  │   refereeGamesPlayed: 0,                                  │ │
│  │   expiresAt: now + 7 days                                │ │
│  │ }                                                         │ │
│  └──────────────────────────────────────────────────────────┘ │
│                           ↓                                     │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ IMMEDIATE REWARDS (Signup Bonus)                          │ │
│  │                                                           │ │
│  │ Referrer (User A):                                        │ │
│  │ ├─ +100 loyalty points                                   │ │
│  │ ├─ totalReferrals: +1                                    │ │
│  │ └─ pendingReferrals: +1                                  │ │
│  │                                                           │ │
│  │ Referee (User B):                                         │ │
│  │ └─ Nothing yet (must play games)                         │ │
│  └──────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                             │
                             │ Referee Plays Games
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  REFEREE (User B) - Plays Games                                  │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ User B joins games:                                      │ │
│  │ ├─ Game 1 → refereeGamesPlayed = 1                      │ │
│  │ ├─ Game 2 → refereeGamesPlayed = 2                      │ │
│  │ └─ Game 3 → refereeGamesPlayed = 3 ← TRIGGER!            │ │
│  └──────────────────────────────────────────────────────────┘ │
│                           ↓                                     │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ gamificationService.updateReferralProgress(userId)        │ │
│  │ Fetches fresh game count from loyalty profile             │ │
│  │ Updates: refereeGamesPlayed = 3                          │ │
│  │ Checks: gamesPlayed >= 3? YES → Complete referral        │ │
│  └──────────────────────────────────────────────────────────┘ │
│                           ↓                                     │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ COMPLETION REWARDS                                         │ │
│  │                                                           │ │
│  │ Referrer (User A):                                        │ │
│  │ ├─ +150 loyalty points (completion bonus)               │ │
│  │ ├─ Total: 250 points (100 signup + 150 completion)      │ │
│  │ ├─ successfulReferrals: +1                               │ │
│  │ ├─ pendingReferrals: -1                                  │ │
│  │ └─ totalRewardsEarned: +150                               │ │
│  │                                                           │ │
│  │ Referee (User B):                                        │ │
│  │ └─ +75 loyalty points (welcome bonus)                    │ │
│  │                                                           │ │
│  │ Referral Status: PENDING → COMPLETED                     │ │
│  └──────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## 💰 Rewards Breakdown

### **Referrer Rewards**

| Stage                | Points  | When                                | Description                           |
| -------------------- | ------- | ----------------------------------- | ------------------------------------- |
| **Signup Bonus**     | 100     | When referee applies code           | Immediate reward when friend signs up |
| **Completion Bonus** | 150     | When referee plays 3+ games         | Reward for successful referral        |
| **Total**            | **250** | After referee completes requirement | Maximum points per referral           |

### **Referee Rewards**

| Stage             | Points | When                        | Description                         |
| ----------------- | ------ | --------------------------- | ----------------------------------- |
| **Welcome Bonus** | 75     | When referee plays 3+ games | Bonus for being referred and active |
| **Total**         | **75** | After playing 3+ games      | One-time welcome bonus              |

---

## 🎯 Key Requirements

### **For Referrer (User A)**

1. ✅ Must have played at least 1 game (active user)
2. ✅ Can generate one referral code (format: `REF{6 chars}{4 digits}`)
3. ✅ Can share code with friends (with limits: 100 lifetime, 20 per month)
4. ✅ Each successful referral earns up to 250 points
5. ✅ **Security**: Anti-fraud checks prevent abuse and spam

### **For Referee (User B)**

1. ✅ Must enter a valid referral code during signup or later
2. ✅ Cannot use multiple referral codes (one per account)
3. ✅ Must play at least 3 games to complete referral
4. ✅ Earns 75 points when completing requirement

---

## 📊 Referral Status Flow

```
┌─────────────────────────────────────────────────────────────┐
│  Referral Status: PENDING                                  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ Created when referee applies code                   │  │
│  │ refereeGamesPlayed: 0                                │  │
│  │ Referrer: +100 points (signup bonus)                │  │
│  └─────────────────────────────────────────────────────┘  │
│                           │                                │
│                           │ Referee plays games            │
│                           │                                │
│                           ▼                                │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ Referee plays Game 1: refereeGamesPlayed = 1       │  │
│  │ Referee plays Game 2: refereeGamesPlayed = 2       │  │
│  │ Referee plays Game 3: refereeGamesPlayed = 3       │  │
│  └─────────────────────────────────────────────────────┘  │
│                           │                                │
│                           │ System checks: >= 3?          │
│                           │                                │
│                           ▼                                │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ Referral Status: COMPLETED                           │  │
│  │ ├─ Referrer: +150 points (completion bonus)         │  │
│  │ ├─ Referee: +75 points (welcome bonus)              │  │
│  │ └─ Status updated to COMPLETED                      │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                           │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ Alternative: Referral Status: EXPIRED               │  │
│  │ (If referee doesn't play 3 games within 7 days)    │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔍 Database Structure

### **Referral Record** (`referrals` collection)

```typescript
{
  id: "referral-123",
  referrerId: "user-a-id",      // Who shared the code
  refereeId: "user-b-id",       // Who used the code
  referralCode: "REFABC123456",
  status: "PENDING" | "COMPLETED" | "EXPIRED",
  refereeGamesPlayed: 3,        // Tracks games played
  rewardClaimed: false,
  expiresAt: 1735689600000,      // 7 days from creation
  createdAt: 1735084800000,
  updatedAt: 1735200000000,
  completedAt: 1735200000000     // When status = COMPLETED
}
```

### **Referrer Profile** (`userReferralProfiles` collection)

```typescript
{
  userId: "user-a-id",
  personalReferralCode: "REFABC123456",
  totalReferrals: 5,             // Total people who used code
  successfulReferrals: 3,         // People who played 3+ games
  pendingReferrals: 2,            // People who haven't played 3 yet
  totalRewardsEarned: 750,        // Total points earned (3 × 250)
  lastReferralAt: 1735200000000,
  createdAt: 1735000000000,
  updatedAt: 1735200000000
}
```

---

## ⚠️ Important Rules

1. **One Referral Code Per User**
   - Each user can only have one referral code
   - Code is generated once and reused

2. **One Referral Per Referee**
   - Each user (referee) can only use ONE referral code
   - Cannot apply multiple codes

3. **Referrer Must Be Active**
   - Referrer must have played at least 1 game
   - Prevents inactive users from referring

4. **7-Day Expiration**
   - Referral expires if referee doesn't play 3 games within 7 days
   - Status changes to EXPIRED

5. **3 Games Minimum**
   - Referee must play at least 3 games to complete referral
   - Completion triggers additional rewards

6. **Automatic Tracking**
   - System automatically tracks games played
   - Updates referral status when threshold is met

---

## 📈 Example Scenarios

### **Scenario 1: Successful Referral**

```
Day 1: User A generates code REFABC123456
Day 1: User B applies code → User A gets 100 points
Day 2: User B plays Game 1
Day 2: User B plays Game 2
Day 3: User B plays Game 3 → Referral COMPLETED
Day 3: User A gets 150 points (total: 250)
Day 3: User B gets 75 points
```

### **Scenario 2: Expired Referral**

```
Day 1: User A generates code REFABC123456
Day 1: User B applies code → User A gets 100 points
Day 2: User B plays Game 1
Day 8: Referral expires (7 days passed, only 1 game played)
Result: Status = EXPIRED, no completion bonus
```

### **Scenario 3: Multiple Referrals**

```
User A (Referrer):
├─ Referral 1: User B applies code → +100 points
├─ Referral 2: User C applies code → +100 points
├─ Referral 3: User D applies code → +100 points
│
User B plays 3 games → User A gets +150 (total: 250 from B)
User C plays 3 games → User A gets +150 (total: 250 from C)
User D doesn't play → Expires, no completion bonus

Total for User A: 300 points (100+100+100 from signups)
                 + 150 points (from B)
                 + 150 points (from C)
                 = 600 points total
```

---

## 🎯 Key Takeaways

```
┌─────────────────────────────────────────────────────────────┐
│  REFERRER = The person who shares the code                   │
│  • Generates referral code                                   │
│  • Shares with friends (limited: 100 lifetime, 20/month)     │
│  • Gets 100 points when friend signs up                      │
│  • Gets 150 more points when friend plays 3+ games          │
│  • Total: Up to 250 points per successful referral          │
│  • Protected by anti-fraud checks                            │
│                                                             │
│  REFEREE = The person who uses the code                      │
│  • Receives referral code from referrer                     │
│  • Applies code during signup or later                      │
│  • Gets 75 points when playing 3+ games                     │
│  • Must play 3 games to complete referral                   │
│                                                             │
│  SYSTEM TRACKS:                                              │
│  • Automatic game counting                                   │
│  • 7-day expiration window                                   │
│  • Status: PENDING → COMPLETED or EXPIRED                   │
└─────────────────────────────────────────────────────────────┘
```

---

## ✅ Referral Limits & Security (IMPLEMENTED)

### **Current Implementation Status**

- ✅ **Anti-fraud checks ENABLED** - Prevents abuse from same IP, duplicate devices, and suspicious patterns
- ✅ **Lifetime limit: 100 successful referrals** - Maximum total successful referrals per referrer
- ✅ **Monthly limit: 20 referrals** - Maximum referrals per month per referrer (resets monthly)
- ✅ **Comprehensive validation** - All referral attempts are tracked and validated

### **Security Features**

1. **Anti-Fraud Protection** 🛡️
   - ✅ Blocks referrals from same IP (max 5 attempts per day)
   - ✅ Blocks duplicate device fingerprints
   - ✅ Limits user attempts (max 3 per day per user)
   - ✅ All attempts tracked in `referralAttempts` collection

2. **Referral Limits** 📊
   - ✅ **Lifetime Limit**: 100 successful referrals per referrer
   - ✅ **Monthly Limit**: 20 referrals per month (resets on 1st of each month)
   - ✅ **Active User Requirement**: Referrer must have played at least 1 game
   - ✅ **One-Time Use**: Each referee can only use one referral code

3. **Error Handling** ⚠️
   - ✅ Specific error messages for each validation failure
   - ✅ Detailed logging for monitoring and debugging
   - ✅ User-friendly error messages displayed to users

### **Error Messages**

Users will see specific messages when limits are reached:

- `"Maximum referral limit reached (100 successful referrals). Thank you for your referrals!"`
- `"Monthly referral limit reached (20 referrals per month). Limits reset next month."`
- `"Too many referral attempts from this IP today"`
- `"Device already associated with another user"`
- `"Referrer must be an active user (has played games)"`

### **Notification System** 🔔

The referral system includes comprehensive notifications to keep users informed:

#### **1. Toast Notifications (Immediate)**

- Displayed immediately when limits are hit
- Shown when applying referral codes fails
- Clear, user-friendly error messages

#### **2. In-App Notifications (Persistent)**

- Stored in gamification notifications collection
- Accessible via the notifications panel
- Created when:
  - Limits are reached (lifetime or monthly)
  - Approaching limits (80% threshold)
- Type: `REFERRAL_LIMIT` with red styling

#### **3. Visual Warnings (On Referral Page)**

- Warning banners when approaching/reaching limits
- Monthly referral progress bar:
  - **Green**: Under 80% of limit
  - **Yellow**: 80-99% (approaching)
  - **Red**: 100% (limit reached)
- Lifetime limit indicator showing current/total
- Real-time stats display

#### **4. Proactive Warnings**

- Users notified at 80% threshold (before hitting limit)
- Gives advance notice to plan ahead
- Prevents surprise limit hits

### **Notification Triggers**

**When Limits Are Reached:**

- ✅ Lifetime limit (100): In-app notification + toast + visual warning
- ✅ Monthly limit (20): In-app notification + toast + visual warning + red progress bar

**When Approaching Limits (80%):**

- ✅ 16+ monthly referrals: Proactive notification + yellow progress bar
- ✅ 80+ lifetime referrals: Proactive notification + visual warning

### **Implementation Details**

See `REFERRAL_LIMITS_RECOMMENDATION.md` for detailed technical implementation, configuration options, and notification system documentation.

**Current Risk Level: LOW** ✅

The referral system now has comprehensive limits, security measures, and a complete notification system in place.

---

## 🔧 Technical Implementation

### **Code Generation**

- Format: `REF{6 alphanumeric chars}{4 digits}`
- Example: `REFABC123456`
- Stored in `userReferralProfiles` collection
- One code per user, reusable

### **Code Application**

- Can be applied during signup (via URL parameter)
- Can be applied later in profile/gamification section
- Validated against:
  - Code existence
  - Referrer activity (must have played games)
  - Referrer lifetime limit (100 successful referrals)
  - Referrer monthly limit (20 referrals per month)
  - Anti-fraud checks (IP, device fingerprint, rate limiting)
  - Referee eligibility (not already referred)
  - Expiration status (7-day window)

**Notifications:**

- Toast notification shown immediately on success/failure
- In-app notification created for limit scenarios
- Visual warnings displayed on referral page
- Proactive warnings at 80% threshold

### **Progress Tracking**

- Automatically updated when referee plays games
- Fetches fresh game count to avoid race conditions
- Updates `refereeGamesPlayed` field
- Checks completion threshold (3 games)

### **Reward Distribution**

- Signup bonus: Immediate (100 points to referrer)
- Completion bonus: When threshold met (150 points to referrer, 75 to referee)
- All rewards tracked in `loyaltyPointTransactions`
