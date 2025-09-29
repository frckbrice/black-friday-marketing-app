'use client';

import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import {
    Eye,
    Globe,
    Heart,
    Mail,
    Phone,
    Share2,
    Star,
    Users
} from 'lucide-react';
import Image from 'next/image';
import { memo, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

interface ShopCardShop {
    id: string;
    name: string;
    description: string;
    logoUrl?: string;
    bannerUrl?: string;
    categories: string[];
    rating: number;
    reviewsCount: number;
    followersCount: number;
    productsCount?: number;
    isVerified?: boolean;
    status: 'active' | 'inactive' | 'suspended' | 'banned';
    contactInfo?: {
        email: string;
        phone: string;
        website: string;
    };
    socialMedia?: {
        facebook?: string;
        twitter?: string;
        instagram?: string;
        linkedin?: string;
    };
}

interface ShopCardProps {
    shop: ShopCardShop;
    isFollowed: boolean;
    onFollow: (shopId: string) => void;
    onShare: (shop: ShopCardShop) => void;
    onView: (shopId: string) => void;
    // onChat?: (shopId: string) => void; // Commented out - functionality will be added later
}

// Memoized contact info item to prevent unnecessary re-renders
const ContactInfoItem = memo(({
    icon: Icon,
    text,
    className = ''
}: {
    icon: React.ComponentType<{ className?: string }>;
    text: string;
    className?: string;
}) => (
    <div className={`flex items-center text-sm text-gray-600 dark:text-gray-400 ${className}`}>
        <Icon className="w-4 h-4 mr-2 text-orange-500 flex-shrink-0" />
        <span className="truncate">{text}</span>
    </div>
));

ContactInfoItem.displayName = 'ContactInfoItem';

// Memoized stats item
const StatsItem = memo(({
    value,
    label,
    icon: Icon
}: {
    value: string | number;
    label: string;
    icon?: React.ComponentType<{ className?: string }>;
}) => (
    <div className="text-center">
        <div className="text-lg font-bold text-gray-900 dark:text-white flex items-center justify-center">
            {Icon && <Icon className="w-4 h-4 mr-1" />}
            {value}
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400">
            {label}
        </div>
    </div>
));

StatsItem.displayName = 'StatsItem';

// Memoized action button
const ActionButton = memo(({
    onClick,
    children,
    variant = 'default',
    size = 'default',
    className = '',
    disabled = false
}: {
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
    children: React.ReactNode;
    variant?: 'default' | 'outline';
    size?: 'default' | 'sm';
    className?: string;
    disabled?: boolean;
}) => (
    <Button
        onClick={onClick}
        variant={variant}
        size={size}
        className={className}
        disabled={disabled}
    >
        {children}
    </Button>
));

ActionButton.displayName = 'ActionButton';

export const ShopCard = memo<ShopCardProps>(({
    shop,
    isFollowed,
    onFollow,
    onShare,
    onView,
    // onChat // Commented out - functionality will be added later
}) => {
    const { t } = useTranslation();

    // Debug logging
    // console.log('ShopCard received shop data:', {
    //   id: shop.id,
    //   name: shop.name,
    //   bannerUrl: shop.bannerUrl,
    //   logoUrl: shop.logoUrl
    // });
    // Test if the fallback image exists
    // console.log('Testing fallback image path:', '/en/images/lemougoubannerimage.jpeg');
// Memoized handlers to prevent unnecessary re-renders
    const handleFollow = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        onFollow(shop.id);
    }, [onFollow, shop.id]);

    const handleShare = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        onShare(shop);
    }, [onShare, shop]);

    const handleView = useCallback(() => {
        onView(shop.id);
    }, [onView, shop.id]);

    // handleChat function commented out - functionality will be added later
    // const handleChat = useCallback((e: React.MouseEvent) => {
    //     e.stopPropagation();
    //     onChat?.(shop.id);
    // }, [onChat, shop.id]);

    // Memoized contact info items
    const contactItems = useMemo(() => {
        const items = [];

        if (shop.contactInfo?.email) {
            items.push(
                <ContactInfoItem
                    key="email"
                    icon={Mail}
                    text={shop.contactInfo.email}
                />
            );
        }

        if (shop.contactInfo?.phone) {
            items.push(
                <ContactInfoItem
                    key="phone"
                    icon={Phone}
                    text={shop.contactInfo.phone}
                />
            );
        }

        if (shop.contactInfo?.website) {
            items.push(
                <ContactInfoItem
                    key="website"
                    icon={Globe}
                    text={shop.contactInfo.website}
                />
            );
        }

        return items;
    }, [shop.contactInfo]);

    return (
        <div className={`group relative bg-white dark:bg-gray-800 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border border-gray-200 dark:border-gray-700 hover:border-orange-300 dark:hover:border-orange-600`}>
            {/* Banner Image */}
            <div className="relative h-48 overflow-hidden bg-gray-200 dark:bg-gray-700">
                <Image
                    src={shop.bannerUrl || '/en/images/bf.png'}
                    alt={shop.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    priority={true}
                    onLoad={() => {
                      // console.log('Banner image loaded successfully:', shop.bannerUrl || '/en/images/lemougoubannerimage.jpeg');
                    }}
                    onError={(e) => {
                        console.warn('Banner image failed to load:', shop.bannerUrl);
                        const target = e.currentTarget as HTMLImageElement;
                        if (target) {
                            target.style.display = 'none';
                            const fallback = target.parentElement?.querySelector('.banner-fallback');
                            if (fallback) {
                                (fallback as HTMLElement).style.display = 'flex';
                            }
                        }
                    }}
                />
                {/* Banner fallback */}
                <div
                    className="banner-fallback absolute inset-0 bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center text-white font-bold text-xl"
                    style={{ display: 'none' }}
                >
                    {shop.name.charAt(0).toUpperCase()}
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                {/* Logo */}
                <div className="absolute bottom-4 left-4 w-16 h-16 border-4 border-white dark:border-gray-800 rounded-xl overflow-hidden bg-white dark:bg-gray-800 shadow-lg">
                    {shop.logoUrl ? (
                        <Image
                            src={shop.logoUrl}
                            alt={`${shop.name} logo`}
                            fill
                            className="object-cover"
                            sizes="64px"
                            priority={true}
                            onLoad={() => {
                              // console.log('Logo image loaded successfully:', shop.logoUrl);
                            }}
                            onError={(e) => {
                                console.warn('Logo image failed to load:', shop.logoUrl);
                                const target = e.currentTarget as HTMLImageElement;
                                if (target) {
                                    target.style.display = 'none';
                                    const fallback = target.parentElement?.querySelector('.logo-fallback');
                                    if (fallback) {
                                        (fallback as HTMLElement).style.display = 'flex';
                                    }
                                }
                            }}
                        />
                    ) : null}
                    <div 
                        className="logo-fallback w-full h-full flex items-center justify-center text-2xl bg-gradient-to-br from-orange-500 to-red-500 text-white font-bold"
                        style={{ display: shop.logoUrl ? 'none' : 'flex' }}
                    >
                        {shop.name.charAt(0).toUpperCase()}
                    </div>
                </div>

                {/* Verified Badge */}
                {shop.isVerified && (
                    <div className="absolute top-4 right-4">
                        <Badge className="bg-blue-500 text-white px-2 py-1 text-xs font-medium">
                            <Star className="w-3 h-3 mr-1" />
                            {t('shops.verified')}
                        </Badge>
                    </div>
                )}

                {/* Action Buttons */}
                <div className="absolute top-4 left-4 flex gap-2">
                    <ActionButton
                        onClick={handleFollow}
                        className={`p-2 rounded-full backdrop-blur-sm transition-all duration-200 ${isFollowed
                            ? 'bg-red-500 text-white'
                            : 'bg-white/20 text-white hover:bg-white/30'
                            }`}
                    >
                        <Heart className={`w-4 h-4 ${isFollowed ? 'fill-current' : ''}`} />
                    </ActionButton>
                    <ActionButton
                        onClick={handleShare}
                        className="p-2 rounded-full bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm transition-all duration-200"
                    >
                        <Share2 className="w-4 h-4" />
                    </ActionButton>
                </div>
            </div>

            {/* Content */}
            <div className="p-6">
                {/* Shop Name and Category */}
                <div className="mb-4">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                        {shop.name}
                    </h3>
                    <Badge variant="secondary" className="text-xs">
                        {shop.categories?.[0] || 'General'}
                    </Badge>
                </div>

                {/* Description */}
                <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-2">
                    {shop.description}
                </p>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 mb-4">
                    <StatsItem
                        value={shop.productsCount || 0}
                        label={t('shops.products')}
                    />
                    <StatsItem
                        value={shop.rating.toFixed(1)}
                        label={t('shops.rating')}
                        icon={Star}
                    />
                    <StatsItem
                        value={shop.followersCount || 0}
                        label={t('shops.followers')}
                        icon={Users}
                    />
                </div>

                {/* Contact Info */}
                <div className="space-y-2 mb-4">
                    {contactItems}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                    <ActionButton
                        onClick={handleView}
                        className="flex-1 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white"
                    >
                        <Eye className="w-4 h-4 mr-2" />
                        {t('shops.viewShop')}
                    </ActionButton>
                    {/* Chat button functionality will be added later */}
                </div>
            </div>
        </div>
    );
});

ShopCard.displayName = 'ShopCard';
