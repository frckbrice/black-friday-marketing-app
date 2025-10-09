# Help Articles Integration Guide

## ✅ Completed:
1. Created `/src/types/help.ts` - Type definitions
2. Created `/src/lib/constants/helpArticles.ts` - 12 full articles with content
3. Created `/src/components/features/help/ArticleModal.tsx` - Modal component

## 📝 Remaining Integration Steps:

### Step 1: Update help-center-page.tsx imports (Line 54-58)

Replace the existing code after line 54 with:

```typescript
  // Get article counts by category
  const articlesByCategory = useMemo(() => {
    return HELP_ARTICLES_EN.reduce((acc, article) => {
      if (!acc[article.categoryId]) {
        acc[article.categoryId] = [];
      }
      acc[article.categoryId].push(article);
      return acc;
    }, {} as Record<string, HelpArticle[]>);
  }, []);

  // Handle article click
  const handleArticleClick = (article: HelpArticle) => {
    setSelectedArticle(article);
    setShowArticleModal(true);
  };

  // Handle category click - show first article from that category
  const handleCategoryClick = (categoryId: string) => {
    const articles = articlesByCategory[categoryId];
    if (articles && articles.length > 0) {
      handleArticleClick(articles[0]);
    }
  };

  if (!mounted) {
    return null;
  }
```

### Step 2: Update categories array (Line 60-103)

Replace the `categories` array with:

```typescript
  const categories = [
    {
      id: 'getting-started',
      icon: Gamepad2,
      title: t('help.categories.gettingStarted.title'),
      description: t('help.categories.gettingStarted.description'),
      articles: articlesByCategory['getting-started']?.length || 0,
      color: 'bg-blue-500',
    },
    {
      id: 'payments',
      icon: CreditCard,
      title: t('help.categories.payments.title'),
      description: t('help.categories.payments.description'),
      articles: articlesByCategory['payments']?.length || 0,
      color: 'bg-green-500',
    },
    {
      id: 'prizes',
      icon: Award,
      title: t('help.categories.prizes.title'),
      description: t('help.categories.prizes.description'),
      articles: articlesByCategory['prizes']?.length || 0,
      color: 'bg-yellow-500',
    },
    {
      id: 'security',
      icon: Shield,
      title: t('help.categories.security.title'),
      description: t('help.categories.security.description'),
      articles: articlesByCategory['security']?.length || 0,
      color: 'bg-red-500',
    },
    {
      id: 'account',
      icon: Users,
      title: t('help.categories.account.title'),
      description: t('help.categories.account.description'),
      articles: articlesByCategory['account']?.length || 0,
      color: 'bg-purple-500',
    },
    {
      id: 'technical',
      icon: Settings,
      title: t('help.categories.technical.title'),
      description: t('help.categories.technical.description'),
      articles: articlesByCategory['technical']?.length || 0,
      color: 'bg-indigo-500',
    },
  ];
```

### Step 3: Update popularArticles (Line 132-157)

Replace the `popularArticles` array with:

```typescript
  // Get featured/popular articles
  const popularArticles = useMemo(() => {
    return HELP_ARTICLES_EN.filter(article => article.featured);
  }, []);
```

### Step 4: Add click handler to category cards (Around line 180)

Update the category card div to include `onClick` handler:

```typescript
<div
  key={index}
  onClick={() => handleCategoryClick(category.id)}
  className={`p-6 rounded-xl transition-all duration-200 hover:shadow-lg cursor-pointer ...`}
>
```

### Step 5: Add click handler to article cards (Around line 235)

Update the article card div to include `onClick` handler:

```typescript
<div
  key={index}
  onClick={() => handleArticleClick(article)}
  className={`p-6 rounded-xl transition-all duration-200 hover:shadow-lg cursor-pointer ...`}
>
```

### Step 6: Add Article Modal before closing div (Before line 441)

Add the Article Modal component before `</div>` and after the CTA section:

```typescript
      {/* Article Modal */}
      {selectedArticle && (
        <ArticleModal
          article={selectedArticle}
          isOpen={showArticleModal}
          onClose={() => {
            setShowArticleModal(false);
            setSelectedArticle(null);
          }}
        />
      )}
    </div> {/* Closing div for main container */}
```

## 🎯 Article Content Summary

Each category now has 2 complete,  production-ready articles:

### Getting Started
1. **How to Register** - Complete registration guide
2. **First Ticket Purchase** - Step-by-step buying guide

### Payments
1. **Payment Methods** - All payment options explained
2. **Refunds & Withdrawals** - Complete withdrawal guide

### Prizes
1. **Claiming Prizes** - How to claim winnings
2. **Prize Types** - All available prize categories

### Security
1. **Account Security** - Security best practices
2. **Privacy Settings** - Data protection guide

### Account
1. **Update Profile** - Profile management guide
2. **Account Verification** - Complete KYC guide

### Technical
1. **Troubleshooting** - Common issues and fixes
2. **Browser Compatibility** - Supported browsers/devices

## 🔮 Future: Admin Dashboard Integration

To make articles manageable from admin dashboard, you'll need to:

1. Create Firestore collection `helpArticles`
2. Add admin page for CRUD operations
3. Update queries to fetch from Firestore instead of mock data
4. Add rich text editor (e.g., TipTap, Quill)
5. Add article preview functionality
6. Add multilingual support (English/French content)

For now, the mock data is fully functional and can be used immediately!
