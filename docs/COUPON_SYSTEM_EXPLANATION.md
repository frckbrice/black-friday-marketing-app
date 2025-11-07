# 🎟️ Coupon System Explanation

## How Coupons Work

### **Coupons are NOT provided by shops directly**

Instead, coupons are **automatically generated** by the system as a **reward** when users participate in games.

---

## 📊 Visual Flow Diagram

### **1. Coupon Generation Flow**

```
┌─────────────────────────────────────────────────────────────────┐
│                    USER JOINS A GAME                           │
│                    (Clicks "Join Game")                        │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         /api/games/join (POST)                                 │
│         - Validates game                                        │
│         - Processes payment                                     │
│         - Creates tickets                                      │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         🎮 GAMIFICATION REWARDS                                 │
│         ├─ Award loyalty points (25-50 points)                 │
│         ├─ Update referral progress                            │
│         ├─ Check for badge achievements                        │
│         └─ 🎟️ GENERATE DISCOUNT COUPON ←                       │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         discountCouponService.generateGameCoupon()               │
│         Creates coupon with:                                    │
│         ├─ Unique code: GAME{timestamp}{random}                │
│         ├─ Discount: 1,000 XAF                                 │
│         ├─ Min Purchase: 10,000 XAF                           │
│         ├─ Expires: 7 days from now                           │
│         ├─ Shop ID: From game.shop.id                         │
│         └─ User ID: Current user                               │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         💾 SAVE TO FIRESTORE                                    │
│         Collection: discountCoupons                            │
│         Document: {                                             │
│           id: "coupon-123",                                     │
│           userId: "user-456",                                   │
│           shopId: "shop-789",                                   │
│           gameId: "game-abc",                                   │
│           couponCode: "GAME1A2B3C4D5E",                        │
│           discountAmount: 1000,                                 │
│           minimumPurchase: 10000,                              │
│           isUsed: false,                                       │
│           expiresAt: 1735689600000,                            │
│           createdAt: 1735084800000                              │
│         }                                                       │
└─────────────────────────────────────────────────────────────────┘
```

### **2. Coupon Retrieval Flow (Checkout)**

```
┌─────────────────────────────────────────────────────────────────┐
│         USER OPENS CHECKOUT PAGE                                │
│         (Adding items to cart from Shop: "Tech Store")         │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         CheckoutPage Component Mounts                          │
│         useEffect(() => fetchCoupons())                         │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         GET /api/gamification/coupons?shopId={shopId}          │
│         Headers: Authorization: Bearer {token}                 │
│         Query Param: shopId (current shop)                      │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         discountCouponService.getUserActiveCoupons(            │
│           userId, shopId                                       │
│         )                                                       │
│         Queries Firestore:                                      │
│         ┌──────────────────────────────────────────────┐      │
│         │ WHERE userId == currentUser                   │      │
│         │ AND isUsed == false                          │      │
│         │ AND expiresAt > now                          │      │
│         │ AND shopId == currentShopId  ← Server-side!  │      │
│         │ ORDER BY expiresAt ASC                       │      │
│         └──────────────────────────────────────────────┘      │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         DISPLAY IN CHECKOUT UI                                  │
│         ┌────────────────────────────────────────────┐         │
│         │  🎟️ Coupon Code Section                    │         │
│         │  ┌──────────────────────────────────────┐  │         │
│         │  │ Available Coupons:                   │  │         │
│         │  │ • GAME1A2B3C - Save 1,000 XAF        │  │         │
│         │  │ • GAME4D5E6F - Save 1,000 XAF        │  │         │
│         │  │ • GAME7G8H9I - Save 1,000 XAF        │  │         │
│         │  └──────────────────────────────────────┘  │         │
│         │                                             │         │
│         │  Or enter code manually:                   │         │
│         │  [Input Field] [Apply Button]             │         │
│         └────────────────────────────────────────────┘         │
└─────────────────────────────────────────────────────────────────┘
```

### **3. Coupon Application Flow**

```
┌─────────────────────────────────────────────────────────────────┐
│         USER SELECTS/ENTERS COUPON CODE                        │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         VALIDATION                                             │
│         ├─ Check if coupon exists in available list           │
│         ├─ Check if subtotal >= minimumPurchase (10,000 XAF)  │
│         ├─ Check if coupon not expired                        │
│         └─ Check if coupon not used                           │
└────────────────────────────┬────────────────────────────────────┘
                             │
                    ┌────────┴────────┐
                    │                 │
                    ▼                 ▼
            ┌───────────┐    ┌──────────────┐
            │   VALID   │    │   INVALID    │
            └─────┬─────┘    └──────┬───────┘
                  │                 │
                  ▼                 ------> Off
┌─────────────────────────────────────────────────────────────────┐
│         Apply Coupon to Order                                   │
│         Calculate:                                              │
│         ├─ Subtotal: 15,000 XAF                                │
│         ├─ Discount: -1,000 XAF (from coupon)                 │
│         ├─ Delivery: 2,000 XAF                                │
│         ├─ Tax: 150 XAF                                        │
│         └─ Total: 16,150 XAF                                  │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         USER CLICKS "PLACE ORDER"                               │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         1. CREATE ORDER                                        │
│         POST /api/orders                                        │
│         Creates order with items, totals, etc.                │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         2. APPLY COUPON                                        │
│         POST /api/gamification/coupons/use                     │
│         Body: {                                                │
│           couponId: "coupon-123",                              │
│           orderId: "order-456",                                │
│           purchaseAmount: 17150                                │
│         }                                                       │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         discountCouponService.useCoupon()                       │
│         ├─ Validates coupon exists                             │
│         ├─ Checks if not used                                 │
│         ├─ Checks if not expired                              │
│         ├─ Checks minimum purchase                             │
│         ├─ Calculates discount: min(couponAmount, total)       │
│         ├─ Marks coupon as used                               │
│         └─ Records usage in couponUsages collection           │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         3. INITIATE PAYMENT                                     │
│         POST /api/payment/initiate                             │
│         Amount: 16,150 XAF (discounted total)                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📋 The Complete Flow

### 1. **User Joins a Game**

```
User clicks "Join Game" → Pays for game ticket → System processes payment
```

### 2. **System Automatically Generates Coupon** (in `/api/games/join/route.ts`)

```typescript
// When user joins a game, the system:
1. Awards loyalty points
2. Updates referral progress
3. Checks for badges
4. 🎟️ GENERATES A DISCOUNT COUPON ← This happens automatically!
```

### 3. **Coupon Details**

- **Discount Amount**: 1,000 XAF (fixed, from `COMMERCE_CONFIG`)
- **Minimum Purchase**: 10,000 XAF required to use the coupon
- **Expiration**: 7 days from creation
- **Shop Association**: Coupon is tied to the shop that owns the game
- **Coupon Code**: Auto-generated (format: `GAME{timestamp}{random}`)

### 4. **Coupon Storage**

- Stored in Firestore collection: `discountCoupons`
- Each coupon has:
  - `userId`: Who owns the coupon
  - `shopId`: Which shop's products it can be used for
  - `gameId`: Which game generated it
  - `couponCode`: Unique code for redemption
  - `isUsed`: Whether it's been used
  - `expiresAt`: When it expires

---

## 🔍 Where the Coupon List Comes From

### **In CheckoutPage** (`CheckoutPage.tsx`)

```typescript
// When checkout page loads:
1. Fetches user's active coupons from: `/api/gamification/coupons`
   ↓
2. API calls: `discountCouponService.getUserActiveCoupons(userId)`
   ↓
3. Queries Firestore: `discountCoupons` collection
   - Filters: userId == current user
   - Filters: isUsed == false
   - Filters: expiresAt > now
   - Filters: shopId == current shop (in checkout)
   ↓
4. Returns list of available coupons for that shop
```

### **Coupon List Source**

- **Source**: Firestore `discountCoupons` collection
- **Filtered by**:
  - ✅ User ID (only user's coupons)
  - ✅ Not used (`isUsed: false`)
  - ✅ Not expired (`expiresAt > now`)
  - ✅ Shop ID (only coupons for current shop)

---

## 🎯 Key Points

1. **Coupons are rewards**, not shop-provided promotions
2. **One coupon per game participation** - each time you join a game, you get a coupon
3. **Shop-specific** - coupons are tied to the shop that owns the game
4. **Automatic generation** - no manual creation needed
5. **Limited validity** - 7 days expiration, one-time use
6. **⚠️ NON-CUMULATIVE** - Only **ONE coupon per order** can be used
   - 1 coupon = 1 order (minimum 10,000 XAF purchase)
   - 2 coupons = 2 separate orders (each minimum 10,000 XAF)
   - **Cannot stack/combine multiple coupons** on a single order

---

## 📊 Example Scenario

```
User plays Game A (Shop: "Tech Store")
  ↓
System generates coupon:
  - Code: GAME1A2B3C4D5E
  - Shop: Tech Store
  - Discount: 1,000 XAF
  - Min Purchase: 10,000 XAF
  - Expires: 7 days
  ↓
User goes to checkout for Tech Store products
  ↓
Coupon appears in checkout (if subtotal >= 10,000 XAF)
  ↓
User applies coupon → Gets 1,000 XAF discount
  ↓
Coupon marked as used → Can't be used again
```

## ⚠️ Non-Cumulative Coupon Policy

### **One Coupon Per Order Rule**

Coupons are **NON-CUMULATIVE** and **NON-STACKABLE**. This means:

```
❌ NOT ALLOWED:
- Order: 20,000 XAF
- Coupon 1: 1,000 XAF discount
- Coupon 2: 1,000 XAF discount
- Total Discount: 2,000 XAF ← This is NOT possible!

✅ ALLOWED:
- Order 1: 10,000 XAF + Coupon 1 (1,000 XAF off) = 9,000 XAF
- Order 2: 10,000 XAF + Coupon 2 (1,000 XAF off) = 9,000 XAF
- Total: Two separate orders, each with one coupon
```

### **How It Works**

1. **One coupon per order**: Each order can only use ONE coupon
2. **Minimum purchase requirement**: Each coupon requires a minimum purchase of 10,000 XAF
3. **Separate orders needed**: If you have 2 coupons, you need 2 separate orders (each ≥ 10,000 XAF) to use them
4. **One-time use**: Once a coupon is used, it's marked as `isUsed: true` and cannot be used again

### **Example Scenarios**

```
Scenario 1: User has 1 coupon
├─ Order Amount: 10,000 XAF
├─ Apply coupon: YES ✅
└─ Discount: 1,000 XAF
└─ Final: 9,000 XAF

Scenario 2: User has 2 coupons
├─ Order 1: 10,000 XAF + Coupon 1 = 9,000 XAF ✅
├─ Order 2: 10,000 XAF + Coupon 2 = 9,000 XAF ✅
└─ Cannot use both coupons on one order ❌

Scenario 3: User tries to use 2 coupons on one order
├─ Order Amount: 20,000 XAF
├─ Apply Coupon 1: YES ✅ (1,000 XAF off)
├─ Apply Coupon 2: NO ❌ (System prevents this)
└─ Final: 19,000 XAF (only one coupon applied)
```

---

## 🔧 Technical Details

### Coupon Generation (in `discountCouponService.ts`)

```typescript
generateGameCoupon(
  userId: string,
  gameId: string,
  shopId: string,        // ← Shop from the game
  shopName: string,
  gameTitle: string
): DiscountCoupon
```

### Coupon Retrieval (in `CheckoutPage.tsx`)

```typescript
// Fetches coupons for current shop
const shopCoupons = data.coupons.filter(
  coupon =>
    coupon.shopId === shopId && !coupon.isUsed && coupon.expiresAt > Date.now()
);
```

---

## 🎯 Coupon Lifecycle Diagram

```
                    ┌─────────────────────┐
                    │   USER JOINS GAME   │
                    │   (Shop: Tech Store) │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │  COUPON GENERATED    │
                    │  • Code: GAME1A2B3C │
                    │  • Shop: Tech Store  │
                    │  • Value: 1,000 XAF  │
                    │  • Expires: 7 days  │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │  STORED IN FIRESTORE │
                    │  isUsed: false      │
                    │  expiresAt: future  │
                    └──────────┬──────────┘
                               │
                               │
                    ┌──────────┴──────────┐
                    │                      │
                    │                      │
                    ▼                      ▼
    ┌───────────────────────┐  ┌──────────────────────┐
    │  USER VIEWS COUPONS   │  │  COUPON EXPIRES       │
    │  (In Gamification)   │  │  (After 7 days)       │
    └───────────┬───────────┘  └──────────┬───────────┘
                │                         │
                │                         │
                ▼                         ▼
    ┌───────────────────────┐  ┌──────────────────────┐
    │  USER GOES TO         │  │  COUPON MARKED        │
    │  CHECKOUT             │  │  isUsed: true        │
    │  (Shop: Tech Store)    │  │  (Cleanup job)       │
    └───────────┬───────────┘  └──────────────────────┘
                │
                ▼
    ┌───────────────────────┐
    │  COUPON APPEARS IN    │
    │  CHECKOUT (if valid)  │
    └───────────┬───────────┘
                │
                ▼
    ┌───────────────────────┐
    │  USER APPLIES COUPON  │
    │  (Subtotal >= 10,000) │
    └───────────┬───────────┘
                │
                ▼
    ┌───────────────────────┐
    │  ORDER CREATED        │
    │  (with discount)      │
    └───────────┬───────────┘
                │
                ▼
    ┌───────────────────────┐
    │  COUPON USED          │
    │  POST /coupons/use    │
    └───────────┬───────────┘
                │
                ▼
    ┌───────────────────────┐
    │  COUPON MARKED        │
    │  isUsed: true        │
    │  usedAt: timestamp    │
    └───────────────────────┘
```

## 🗄️ Data Structure Visualization

### **Coupon in Firestore**

```
Collection: discountCoupons
Document ID: coupon-abc123
┌─────────────────────────────────────────────────────────┐
│ {                                                        │
│   id: "coupon-abc123",                                  │
│   userId: "user-xyz789",        ← Who owns it          │
│   gameId: "game-456",            ← Which game created  │
│   shopId: "shop-tech-store",     ← Where it can be used│
│   shopName: "Tech Store",                                │
│   gameTitle: "Win a Laptop",                            │
│   couponCode: "GAME1A2B3C4D5E",   ← Unique code        │
│   discountAmount: 1000,           ← Discount value       │
│   minimumPurchase: 10000,        ← Minimum requirement  │
│   isUsed: false,                 ← Usage status        │
│   usedAt: null,                  ← When used (if used) │
│   expiresAt: 1735689600000,       ← Expiration timestamp│
│   createdAt: 1735084800000        ← Creation timestamp  │
│ }                                                        │
└─────────────────────────────────────────────────────────┘
```

### **Coupon Usage Record**

```
Collection: couponUsages
Document ID: usage-xyz789
┌─────────────────────────────────────────────────────────┐
│ {                                                        │
│   couponId: "coupon-abc123",      ← Which coupon       │
│   orderId: "order-999",           ← Used on which order│
│   discountApplied: 1000,          ← Actual discount    │
│   usedAt: 1735200000000           ← When used          │
│ }                                                        │
└─────────────────────────────────────────────────────────┘
```

## 🔍 Query Flow Visualization

### **How Coupons are Retrieved in Checkout**

```
┌─────────────────────────────────────────────────────────────┐
│  CheckoutPage Component                                      │
│  ┌───────────────────────────────────────────────────────┐   │
│  │ useEffect(() => {                                    │   │
│  │   fetchCoupons(`/api/gamification/coupons?shopId=${shopId}`)│ │
│  │ }, [user?.id, shopId])                              │   │
│  └───────────────────────────────────────────────────────┘   │
└────────────────────────────┬────────────────────────────────┘
                             │
                             │ GET /api/gamification/coupons?shopId={shopId}
                             │ Headers: Authorization: Bearer {token}
                             ▼
┌─────────────────────────────────────────────────────────────┐
│  API Route: /api/gamification/coupons                      │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 1. requireAuth(request) → Get user                  │   │
│  │ 2. Extract shopId from query params                │   │
│  │ 3. discountCouponService.getUserActiveCoupons(      │   │
│  │      userId, shopId  ← Server-side filtering!      │   │
│  │    )                                                │   │
│  └─────────────────────────────────────────────────────┘   │
└────────────────────────────┬────────────────────────────────┘
                             │
                             │ Firestore Query (with shop filter)
                             ▼
┌─────────────────────────────────────────────────────────────┐
│  Firestore Collection: discountCoupons                     │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ .where('userId', '==', 'user-xyz789')              │   │
│  │ .where('isUsed', '==', false)                       │   │
│  │ .where('expiresAt', '>', Date.now())                │   │
│  │ .where('shopId', '==', 'shop-tech')  ← Server-side! │   │
│  │ .orderBy('expiresAt', 'asc')                        │   │
│  │ .get()                                              │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                            │
│  Returns (already filtered): [                             │
│    { id: 'coupon-1', shopId: 'shop-tech', ... },         │
│    { id: 'coupon-2', shopId: 'shop-tech', ... },         │
│  ]  ← Only coupons for current shop!                      │
└────────────────────────────┬────────────────────────────────┘
                             │
                             │ Direct use (no client filtering needed)
                             ▼
┌─────────────────────────────────────────────────────────────┐
│  Display in UI: Available Coupons List                      │
│  (Already filtered by shop on server)                       │
└─────────────────────────────────────────────────────────────┘
```

## 💡 Why This Design?

1. **Gamification**: Rewards users for playing games
2. **Shop Engagement**: Encourages users to shop at the shop associated with the game
3. **Automatic**: No manual coupon creation needed
4. **Trackable**: System tracks which game generated which coupon
5. **Fair**: Every game participation gives a coupon reward

## 🎯 Key Takeaways

```
┌─────────────────────────────────────────────────────────────┐
│  ❌ COUPONS ARE NOT:                                        │
│  • Created by shops manually                                │
│  • Promotional codes from marketing                         │
│  • Generic discount codes                                   │
│                                                             │
│  ✅ COUPONS ARE:                                            │
│  • Auto-generated rewards for game participation            │
│  • Tied to specific shops (from game's shop)                │
│  • One per game participation                              │
│  • Stored in Firestore database                            │
│  • Valid for 7 days, one-time use                           │
└─────────────────────────────────────────────────────────────┘
```
