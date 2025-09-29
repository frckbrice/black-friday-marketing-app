const withPWA = require("@ducanh2912/next-pwa").default({
    dest: "public",
    register: true,
    skipWaiting: true,
    disable: process.env.NODE_ENV === "development",
    // Remove custom swSrc to avoid conflicts
    exclude: [
        /firebase-messaging-sw\.js$/, // Exclude Firebase messaging service worker from PWA
    ],
    scope: '/',
    sw: 'sw.js', // Default generated service worker
    runtimeCaching: [
        {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "CacheFirst",
            options: {
                cacheName: "google-fonts-cache",
                expiration: {
                    maxEntries: 10,
                    maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
                },
                cacheKeyWillBeUsed: async ({ request }) => {
                    return `${request.url}`;
                },
            },
        },
        {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: "CacheFirst",
            options: {
                cacheName: "gstatic-fonts-cache",
                expiration: {
                    maxEntries: 10,
                    maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
                },
                cacheKeyWillBeUsed: async ({ request }) => {
                    return `${request.url}`;
                },
            },
        },
        {
            urlPattern: /\.(?:eot|otf|ttc|ttf|woff|woff2|font.css)$/i,
            handler: "StaleWhileRevalidate",
            options: {
                cacheName: "static-font-assets",
                expiration: {
                    maxEntries: 4,
                    maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days
                },
            },
        },
        {
            urlPattern: /\.(?:jpg|jpeg|gif|png|svg|ico|webp|avif)$/i,
            handler: "StaleWhileRevalidate",
            options: {
                cacheName: "static-image-assets",
                expiration: {
                    maxEntries: 64,
                    maxAgeSeconds: 24 * 60 * 60, // 24 hours
                },
            },
        },
        {
            urlPattern: /\/_next\/image\?url=.+$/i,
            handler: "StaleWhileRevalidate",
            options: {
                cacheName: "next-image",
                expiration: {
                    maxEntries: 64,
                    maxAgeSeconds: 24 * 60 * 60, // 24 hours
                },
            },
        },
        {
            urlPattern: /\.(?:mp3|wav|ogg)$/i,
            handler: "CacheFirst",
            options: {
                rangeRequests: true,
                cacheName: "static-audio-assets",
                expiration: {
                    maxEntries: 32,
                    maxAgeSeconds: 24 * 60 * 60, // 24 hours
                },
            },
        },
        {
            urlPattern: /\.(?:mp4)$/i,
            handler: "CacheFirst",
            options: {
                rangeRequests: true,
                cacheName: "static-video-assets",
                expiration: {
                    maxEntries: 32,
                    maxAgeSeconds: 24 * 60 * 60, // 24 hours
                },
            },
        },
        {
            urlPattern: /\.(?:js)$/i,
            handler: "StaleWhileRevalidate",
            options: {
                cacheName: "static-js-assets",
                expiration: {
                    maxEntries: 32,
                    maxAgeSeconds: 24 * 60 * 60, // 24 hours
                },
            },
        },
        {
            urlPattern: /\.(?:css|less)$/i,
            handler: "StaleWhileRevalidate",
            options: {
                cacheName: "static-style-assets",
                expiration: {
                    maxEntries: 32,
                    maxAgeSeconds: 24 * 60 * 60, // 24 hours
                },
            },
        },
        {
            urlPattern: /\/_next\/static\/.+$/i,
            handler: "StaleWhileRevalidate",
            options: {
                cacheName: "next-static-assets",
                expiration: {
                    maxEntries: 32,
                    maxAgeSeconds: 24 * 60 * 60, // 24 hours
                },
            },
        },
        {
            urlPattern: /\/api\/.*$/i,
            handler: "NetworkFirst",
            method: "GET",
            options: {
                cacheName: "apis",
                expiration: {
                    maxEntries: 16,
                    maxAgeSeconds: 24 * 60 * 60, // 24 hours
                },
                networkTimeoutSeconds: 10, // fall back to cache if api does not response within 10 seconds
            },
        },
        {
            urlPattern: /.*/i,
            handler: "NetworkFirst",
            options: {
                cacheName: "others",
                expiration: {
                    maxEntries: 32,
                    maxAgeSeconds: 24 * 60 * 60, // 24 hours
                },
                networkTimeoutSeconds: 10,
            },
        },
    ],
});

// set up the plugin which links your i18n/request.ts file to next-intl.
/** @type {import('next').NextConfig} */
// const withNextIntl = require('next-intl/plugin')('./i18n.ts');

const nextConfig = {
    // Enable standalone output for Docker deployment
    output: 'standalone',
    
    // Disable ESLint during build to allow warnings
    eslint: {
        ignoreDuringBuilds: true,
    },
    
    // Babel configuration for production (removed - using webpack approach for better performance)
    
    // Enable experimental features
    experimental: {
        optimizeCss: true,
        optimizePackageImports: [
            'lucide-react', 
            '@radix-ui/react-icons',
            'react-hook-form',
            '@hookform/resolvers',
            'recharts',
            'sonner',
            'react-i18next'
        ],
    },

    // External packages for server components
    serverExternalPackages: ['firebase-admin'],


    // i18n: {
    //     locales: ['en', 'fr'],
    //     defaultLocale: 'en',
    //     localeDetection: false,
    // },
    // trailingSlash: true,
    images: {
        unoptimized: true,
        qualities: [25, 50, 75, 80, 90, 100],
        domains: ['localhost', 'firebasestorage.googleapis.com', 'lh3.googleusercontent.com', 'res.cloudinary.com', 'encrypted-tbn1.gstatic.com', 'encrypted-tbn0.gstatic.com'],
        remotePatterns: [
            {
                protocol: 'https',
                hostname: '**',
            },
            {
                protocol: 'http',
                hostname: 'localhost',
            },
        ],
    },
    // Enhanced compression and performance
    compress: true,
    poweredByHeader: false,
    generateEtags: false,
    reactStrictMode: true,
    compiler: {
        removeConsole: process.env.NODE_ENV === "production",
    },
    // Enhanced webpack configuration
    webpack: (config, { dev, isServer }) => {
        // Remove console logs in production
        if (!dev) {
            // Add webpack plugin to remove console logs
            const webpack = require('webpack');
            
            config.plugins.push(
                new webpack.DefinePlugin({
                    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
                    // Note: Custom logger handles console removal internally
                    // We only remove direct console calls, not our logger utility
                })
            );
            
            // Removed redundant approaches for better performance
            // DefinePlugin is sufficient and most efficient
        }
        
        // Performance optimizations
        if (!dev && !isServer) {
            // Optimize bundle size
            config.optimization.splitChunks = {
                chunks: "all",
                cacheGroups: {
                    vendor: {
                        test: /[\\/]node_modules[\\/]/,
                        name: "vendors",
                        chunks: "all",
                        priority: 10,
                    },
                    common: {
                        name: "common",
                        minChunks: 2,
                        chunks: "all",
                        enforce: true,
                        priority: 5,
                    },
                    // Separate React and React DOM
                    react: {
                        test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/,
                        name: "react",
                        chunks: "all",
                        priority: 30,
                    },
                    // Separate Firebase (large library)
                    firebase: {
                        test: /[\\/]node_modules[\\/](firebase|@firebase)[\\/]/,
                        name: "firebase",
                        chunks: "all",
                        priority: 25,
                    },
                    // Separate UI libraries
                    ui: {
                        test: /[\\/]node_modules[\\/](@radix-ui|lucide-react|react-icons)[\\/]/,
                        name: "ui",
                        chunks: "all",
                        priority: 20,
                    },
                    // Charts and data viz
                    charts: {
                        test: /[\\/]node_modules[\\/](recharts|d3)[\\/]/,
                        name: "charts",
                        chunks: "all",
                        priority: 18,
                    },
                    // Separate admin components (heavy pages)
                    admin: {
                        test: /[\\/]src[\\/]components[\\/]features[\\/]admin[\\/]/,
                        name: "admin",
                        chunks: "all",
                        priority: 22,
                        minSize: 20000, // Only split if chunk is > 20kb
                    },
                    // Separate form libraries
                    forms: {
                        test: /[\\/]node_modules[\\/](react-hook-form|@hookform)[\\/]/,
                        name: "forms",
                        chunks: "all",
                        priority: 17,
                    },
                    // Separate utility libraries
                    utils: {
                        test: /[\\/]node_modules[\\/](lodash|date-fns|clsx|zod)[\\/]/,
                        name: "utils",
                        chunks: "all",
                        priority: 15,
                    },
                },
            };

            // Enable tree shaking
            config.optimization.usedExports = true;
            config.optimization.sideEffects = false;

            // Optimize module resolution
            config.resolve.modules = ["node_modules"];
            config.resolve.extensions = [".js", ".jsx", ".ts", ".tsx"];

            // Enable module concatenation
            config.optimization.concatenateModules = true;

            // Optimize chunk size
            config.optimization.minimize = true;
        }

        // Remove the LimitChunkCountPlugin that was hurting performance
        // Better to let Next.js handle chunk optimization automatically

        // Optimize for production
        if (!dev) {
            config.optimization.minimize = true;
            config.optimization.minimizer = config.optimization.minimizer || [];
            
            // Optimized Terser configuration for performance
            config.optimization.minimizer.push(
                new (require('terser-webpack-plugin'))({
                    terserOptions: {
                        compress: {
                            drop_console: true,
                            drop_debugger: true,
                            // Remove pure functions for better performance
                            pure_funcs: ['console.log', 'console.info', 'console.debug', 'console.warn'],
                            // Keep console.error for production debugging if needed
                            // pure_funcs: ['console.log', 'console.info', 'console.debug', 'console.warn'],
                        },
                        mangle: {
                            // Optimize mangling for better performance
                            keep_fnames: false,
                        },
                        // Optimize for speed over size
                        ecma: 2020,
                        parse: {
                            ecma: 2020,
                        },
                        format: {
                            ecma: 2020,
                        },
                    },
                    extractComments: false,
                    // Enable parallel processing for better performance
                    parallel: true,
                })
            );
        }

        return config;
    },
    // Enhanced headers for security and performance
    async headers() {
        return [
            // Special headers for Firebase service workers to allow root scope
            {
                source: '/en/firebase-messaging-sw.js',
                headers: [
                    {
                        key: 'Service-Worker-Allowed',
                        value: '/'
                    },
                    {
                        key: 'Content-Type',
                        value: 'application/javascript'
                    }
                ]
            },
            {
                source: '/fr/firebase-messaging-sw.js',
                headers: [
                    {
                        key: 'Service-Worker-Allowed',
                        value: '/'
                    },
                    {
                        key: 'Content-Type',
                        value: 'application/javascript'
                    }
                ]
            },
            {
                source: '/firebase-messaging-sw.js',
                headers: [
                    {
                        key: 'Service-Worker-Allowed',
                        value: '/'
                    },
                    {
                        key: 'Content-Type',
                        value: 'application/javascript'
                    }
                ]
            },
            {
                source: "/(.*)",
                headers: [
                    {
                        key: "X-Content-Type-Options",
                        value: "nosniff",
                    },
                    {
                        key: "X-Frame-Options",
                        value: "SAMEORIGIN",
                    },
                    {
                        key: "X-XSS-Protection",
                        value: "1; mode=block",
                    },
                    {
                        key: "Referrer-Policy",
                        value: "strict-origin-when-cross-origin",
                    },
                    {
                        key: "Cross-Origin-Opener-Policy",
                        value: "unsafe-none",
                    },
                    {
                        key: "Cross-Origin-Embedder-Policy",
                        value: "unsafe-none",
                    },
                    {
                        key: "Permissions-Policy",
                        value:
                            "camera=(), microphone=(), geolocation=(), interest-cohort=()",
                    },
                    {
                        key: "Strict-Transport-Security",
                        value: "max-age=31536000; includeSubDomains; preload",
                    },
                    {
                        key: "Content-Security-Policy",
                        value: process.env.NODE_ENV === "production" ? [
                            "default-src 'self'",
                            "script-src 'self' 'unsafe-inline' https://apis.google.com https://accounts.google.com https://www.gstatic.com https://ssl.gstatic.com https://www.google.com https://va.vercel-scripts.com",
                            "style-src 'self' 'unsafe-inline' https: https://fonts.googleapis.com https://accounts.google.com",
                            "font-src 'self' https: data: https://fonts.gstatic.com",
                            "img-src 'self' data: https: blob: https://lh3.googleusercontent.com https://www.google.com",
                            "connect-src 'self' https: wss: https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com https://accounts.google.com https://ssl.gstatic.com",
                            "frame-src 'self' https: https://accounts.google.com https://apis.google.com https://ssl.gstatic.com https://www.google.com",
                            "object-src 'none'",
                            "base-uri 'self'",
                            "form-action 'self' https://accounts.google.com",
                            "frame-ancestors 'none'",
                            "upgrade-insecure-requests",
                        ].join("; ") : [
                            "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:",
                            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https: data: blob:",
                            "style-src 'self' 'unsafe-inline' https: data:",
                            "font-src 'self' https: data:",
                            "img-src 'self' data: https: blob:",
                            "connect-src 'self' https: ws: wss: data: blob:",
                            "frame-src 'self' https: data: blob:",
                            "object-src 'none'",
                            "base-uri 'self'",
                            "form-action 'self' https:",
                            "frame-ancestors 'none'",
                        ].join("; "),
                    },
                ],
            },
            {
                source: "/api/(.*)",
                headers: [
                    {
                        key: "Cache-Control",
                        value: "public, max-age=3600, s-maxage=3600",
                    },
                ],
            },
            {
                source: "/_next/static/(.*)",
                headers: [
                    {
                        key: "Cache-Control",
                        value: "public, max-age=31536000, immutable",
                    },
                ],
            },
        ];
    },
    // Redirects and rewrites for better UX
    async rewrites() {
        return [
            // Ensure Firebase service worker is served from root for all locales
            {
                source: '/firebase-messaging-sw.js',
                destination: '/firebase-messaging-sw.js',
            },
            // Also handle locale-specific service worker requests
            {
                source: '/en/firebase-messaging-sw.js',
                destination: '/en/firebase-messaging-sw.js',
            },
            {
                source: '/fr/firebase-messaging-sw.js', 
                destination: '/fr/firebase-messaging-sw.js',
            }
        ];
    },
};

// module.exports = withPWA(withNextIntl(nextConfig));
module.exports = process.env.NODE_ENV === "production" 
  ? withPWA(nextConfig) 
  : nextConfig;

