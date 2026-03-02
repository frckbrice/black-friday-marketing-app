# Documentation

Documentation for the Lottery Marketing Application. Use this index for setup, development, and troubleshooting.

**Last Updated:** February 2026

---

## Getting Started

| Document | Description |
| -------- | ----------- |
| [Setup Guide](setup/SETUP.md) | Clone, install, Firebase, and environment setup |
| [Development Guide](DEVELOPMENT.md) | Scripts, quality checks, and workflow |
| [Project Roadmap](PLANS/project-roadmap.md) | Roadmap and planned work |

---

## Setup & configuration

All setup and configuration guides are in the **`setup/`** folder:

| Document | Description |
| -------- | ----------- |
| [i18n Setup](setup/i18n-setup-guide.md) | Internationalization (react-i18next) |
| [Lottery Images](setup/LOTTERY_IMAGES_SETUP.md) | Image setup and optimization |
| [Notifications](setup/NOTIFICATION_SETUP.md) | Push and FCM notification setup |
| [Notification Credentials](setup/NOTIFICATION_CREDENTIALS_CHECKLIST.md) | Firebase/FCM credentials checklist |
| [SMS Setup](setup/SMS_SETUP_GUIDE.md) | SMS providers (Firebase Phone Auth, Orange, MTN, Twilio) |
| [Twilio Setup](setup/TWILIO_SETUP_GUIDE.md) | Twilio SMS configuration |
| [Twilio Costs and Limits](setup/TWILIO_COSTS_AND_LIMITS.md) | SMS pricing and quotas |
| [Cloudinary Setup](setup/CLOUDINARY_SETUP.md) | Cloudinary media configuration |
| [Cloudinary Integration](setup/CLOUDINARY_INTEGRATION.md) | Implementation details |

---

## Architecture & reference

| Document | Description |
| -------- | ----------- |
| [API Reference](API_REFERENCE.md) | REST API endpoints |
| [Database Schema](database/DATABASE_SCHEMA.md) | Firestore and data model |
| [Firestore Indexes](database/FIREBASE_INDEXES_URGENT.md) | Required Firestore indexes |
| [Features](FEATURES_DOCUMENTATION.md) | Feature overview |
| [Deployment](DEPLOYMENT_GUIDE.md) | Vercel and production deployment |
| [Security Assessment](SECURITY_ASSESSMENT.md) | Security overview and recommendations |

---

## Authentication & gamification

| Document | Description |
| -------- | ----------- |
| [Authentication Features](authentication/AUTHENTICATION_FEATURES.md) | Auth flows and components |
| [Coupon System](gamification/COUPON_SYSTEM_EXPLANATION.md) | Game coupons and checkout |
| [Referral System](gamification/REFERRAL_SYSTEM_EXPLANATION.md) | Referrals and limits |
| [Referral Limits](gamification/REFERRAL_LIMITS_RECOMMENDATION.md) | Limits and anti-fraud |
| [Background Jobs](gamification/BACKGROUND_JOBS_SETUP.md) | BullMQ and background tasks |
| [Performance Optimization](gamification/PERFORMANCE_OPTIMIZATION_SUMMARY.md) | Performance notes |

---

## Troubleshooting & testing

| Document | Description |
| -------- | ----------- |
| [General Troubleshooting](troubleshooting/general-troubleshooting.md) | Build, lint, Firebase, deployment |
| [SSR / window Access](troubleshooting/SSR_WINDOW_ACCESS_ERROR.md) | SSR and browser API usage |
| [i18n Troubleshooting](internationalization/i18n-troubleshooting-guide.md) | i18n issues and fixes |
| [Quick Test Guide](QUICK_TEST_GUIDE.md) | Quick verification steps |
| [Testing Guide](TESTING_GUIDE.md) | Test suite and practices |

---

## For new developers

1. Read the root [README](../README.md) for project overview and stack.
2. Follow [Setup Guide](setup/SETUP.md) and create `.env.local` with placeholders (no real secrets in repo).
3. Run `yarn install` and `yarn dev`.
4. Use [General Troubleshooting](troubleshooting/general-troubleshooting.md) and [i18n Troubleshooting](internationalization/i18n-troubleshooting-guide.md) if something fails.

Do not commit API keys, secrets, or credentials. Use environment variables and keep `.env.local` out of version control.
