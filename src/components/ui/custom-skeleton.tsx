import { memo } from 'react';

// Enhanced Loading skeleton component that mirrors the actual form layout
const FormSkeleton = memo(() => (
    <div className='space-y-8'>
        {/* Data Status Card Skeleton */}
        <div className='p-4 bg-lottery-700/20 border border-lottery-600/30 rounded-xl'>
            <div className='animate-pulse space-y-3'>
                <div className='h-5 w-32 bg-gradient-to-r from-lottery-600/50 to-lottery-500/50 rounded'></div>
                <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                    {[1, 2, 3].map((i) => (
                        <div key={i} className='flex items-center space-x-2'>
                            <div className='w-3 h-3 bg-lottery-500/60 rounded-full'></div>
                            <div className='h-4 w-24 bg-lottery-600/40 rounded'></div>
                        </div>
                    ))}
                </div>
            </div>
        </div>

        {/* Basic Information Section */}
        <div className='space-y-6'>
            <div className='animate-pulse'>
                <div className='flex items-center space-x-2 mb-4'>
                    <div className='w-5 h-5 bg-lottery-500/60 rounded'></div>
                    <div className='h-5 w-36 bg-gradient-to-r from-lottery-600/50 to-lottery-500/50 rounded'></div>
                </div>
            </div>

            {/* Form Grid Skeleton */}
            <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className='space-y-3 animate-pulse'>
                        <div className='h-4 w-20 bg-lottery-600/40 rounded'></div>
                        <div className='h-11 w-full bg-gradient-to-r from-lottery-700/50 to-lottery-600/50 rounded-lg border border-lottery-600/20'></div>
                    </div>
                ))}
            </div>

            {/* Description Field Skeleton */}
            <div className='space-y-3 animate-pulse'>
                <div className='h-4 w-24 bg-lottery-600/40 rounded'></div>
                <div className='h-24 w-full bg-gradient-to-r from-lottery-700/50 to-lottery-600/50 rounded-lg border border-lottery-600/20'></div>
                <div className='h-3 w-48 bg-lottery-600/30 rounded'></div>
            </div>
        </div>

        {/* Product Selection Section */}
        <div className='space-y-6'>
            <div className='animate-pulse'>
                <div className='flex items-center space-x-2 mb-4'>
                    <div className='w-5 h-5 bg-lottery-500/60 rounded'></div>
                    <div className='h-5 w-32 bg-gradient-to-r from-lottery-600/50 to-lottery-500/50 rounded'></div>
                </div>
            </div>

            <div className='space-y-3 animate-pulse'>
                <div className='flex items-center justify-between'>
                    <div className='h-4 w-28 bg-lottery-600/40 rounded'></div>
                    <div className='h-8 w-24 bg-lottery-600/30 rounded-lg border border-lottery-600/20'></div>
                </div>
                <div className='h-11 w-full bg-gradient-to-r from-lottery-700/50 to-lottery-600/50 rounded-lg border border-lottery-600/20'></div>
            </div>
        </div>

        {/* Game Configuration Section */}
        <div className='space-y-6'>
            <div className='animate-pulse'>
                <div className='flex items-center space-x-2 mb-4'>
                    <div className='w-5 h-5 bg-lottery-500/60 rounded'></div>
                    <div className='h-5 w-36 bg-gradient-to-r from-lottery-600/50 to-lottery-500/50 rounded'></div>
                </div>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
                {[1, 2, 3].map((i) => (
                    <div key={i} className='space-y-3 animate-pulse'>
                        <div className='h-4 w-20 bg-lottery-600/40 rounded'></div>
                        <div className='relative'>
                            <div className='h-11 w-full bg-gradient-to-r from-lottery-700/50 to-lottery-600/50 rounded-lg border border-lottery-600/20'></div>
                            <div className='absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 bg-lottery-500/40 rounded'></div>
                        </div>
                        {i === 3 && <div className='h-3 w-32 bg-lottery-600/30 rounded'></div>}
                    </div>
                ))}
            </div>
        </div>

        {/* Schedule Section */}
        <div className='space-y-6'>
            <div className='animate-pulse'>
                <div className='flex items-center space-x-2 mb-4'>
                    <div className='w-5 h-5 bg-lottery-500/60 rounded'></div>
                    <div className='h-5 w-20 bg-gradient-to-r from-lottery-600/50 to-lottery-500/50 rounded'></div>
                </div>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                {[1, 2].map((i) => (
                    <div key={i} className='space-y-3 animate-pulse'>
                        <div className='h-4 w-20 bg-lottery-600/40 rounded'></div>
                        <div className='h-11 w-full bg-gradient-to-r from-lottery-700/50 to-lottery-600/50 rounded-lg border border-lottery-600/20'></div>
                        <div className='h-3 w-40 bg-lottery-600/30 rounded'></div>
                    </div>
                ))}
            </div>
        </div>

        {/* Submit Button Section */}
        <div className='pt-6 border-t border-lottery-700/30'>
            <div className='animate-pulse'>
                <div className='h-12 w-full bg-gradient-to-r from-lottery-500/60 to-lottery-600/60 rounded-xl border border-lottery-500/20'></div>
                <div className='text-center mt-2'>
                    <div className='h-3 w-48 bg-lottery-600/30 rounded mx-auto'></div>
                </div>
            </div>
        </div>

        {/* Loading indicator */}
        <div className='text-center py-4'>
            <div className='animate-pulse flex items-center justify-center space-x-2'>
                <div className='w-4 h-4 bg-lottery-500/60 rounded-full animate-bounce'></div>
                <div className='w-4 h-4 bg-lottery-500/60 rounded-full animate-bounce' style={{ animationDelay: '0.1s' }}></div>
                <div className='w-4 h-4 bg-lottery-500/60 rounded-full animate-bounce' style={{ animationDelay: '0.2s' }}></div>
            </div>
            <div className='mt-2 animate-pulse'>
                <div className='h-4 w-32 bg-lottery-600/40 rounded mx-auto'></div>
            </div>
        </div>
    </div>
));
FormSkeleton.displayName = 'FormSkeleton';
export default FormSkeleton;