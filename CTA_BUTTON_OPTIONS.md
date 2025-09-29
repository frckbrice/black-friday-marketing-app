# CTA Button Options for Same Shop

## Current Implementation: Hidden Button

When a CTA link points to the same shop, the button is completely hidden:

```typescript
// Check if CTA link points to the same shop
const isSameShop =
  banner.ctaLink?.startsWith('/shops/') &&
  banner.ctaLink.replace('/shops/', '') === currentShopId;

// Don't show CTA button if it points to the same shop
if (isSameShop) {
  return null;
}
```

## Alternative Option: Disabled/Blurred Button

If you prefer to show the button but make it non-functional, here's the alternative:

```typescript
{banner.ctaText && (() => {
  // Check if CTA link points to the same shop
  const isSameShop = banner.ctaLink?.startsWith('/shops/') &&
    banner.ctaLink.replace('/shops/', '') === currentShopId;

  return (
    <Button
      size='sm'
      className={`font-semibold px-6 py-2 rounded-lg shadow-lg transition-all duration-300 ${
        isSameShop
          ? 'bg-gray-400 text-gray-600 cursor-not-allowed opacity-50 blur-sm'
          : 'bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white hover:shadow-xl transform hover:scale-105'
      }`}
      disabled={isSameShop}
      onClick={isSameShop ? undefined : () => {
        // Handle CTA link navigation
        if (banner.ctaLink) {
          if (banner.ctaLink.startsWith('/shops/')) {
            router.push(banner.ctaLink);
          } else {
            window.open(banner.ctaLink, '_blank');
          }
        }
      }}
    >
      {banner.ctaText}
    </Button>
  );
})()}
```

## Benefits of Each Approach

### Hidden Button (Current)

- **Clean UI**: No unnecessary buttons
- **Clear Intent**: Only shows actionable CTAs
- **Better UX**: No confusion about non-functional buttons
- **Space Efficient**: More room for banner content

### Disabled/Blurred Button (Alternative)

- **Visual Feedback**: User can see what would happen
- **Consistent Layout**: Button space is always reserved
- **Clear Indication**: Shows the button exists but is disabled
- **Design Consistency**: Maintains banner layout structure

## Recommendation

The **hidden button approach** is recommended because:

1. **Better UX**: Users don't see non-functional elements
2. **Cleaner Design**: No visual clutter
3. **Clear Intent**: Only actionable CTAs are shown
4. **Performance**: Slightly better (no disabled button rendering)

## Implementation Details

### Current Logic Flow:

1. Check if CTA link points to same shop
2. If same shop → Hide button completely
3. If different shop → Show functional button
4. If external link → Show functional button

### Visual States:

- **Same Shop**: No button (hidden)
- **Different Shop**: Orange gradient button (functional)
- **External Link**: Orange gradient button (functional)

This creates a clean, intuitive user experience where users only see actionable CTA buttons.
