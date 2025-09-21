// import { TrendingUp } from "lucide-react";

// const StatsCard = ({
//     icon,
//     number,
//     label,
//     trend,
//   }: {
//     icon: React.ReactNode;
//     number: string;
//     label: string;
//     trend: string;
//   }) => (
//     <div className='bg-white dark:bg-gray-800 p-3 sm:p-6 rounded-lg sm:rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 group hover:shadow-lg transition-all duration-300 h-full'>
//       <div className='flex flex-col space-y-2 sm:space-y-3'>
//         <div className='flex items-center justify-between'>
//           <div className='p-2 sm:p-3 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg sm:rounded-xl text-white group-hover:scale-110 transition-transform duration-300'>
//             {icon}
//           </div>
//           <div className='flex items-center text-green-500 text-xs sm:text-sm font-medium'>
//             <TrendingUp className='w-3 h-3 sm:w-4 sm:h-4 mr-1' />
//             {trend}
//           </div>
//         </div>
//         <div className='text-center sm:text-left'>
//           <p className='text-lg sm:text-2xl font-bold text-gray-900 dark:text-white leading-tight'>
//             {number}
//           </p>
//           <p className='text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed mt-1'>
//             {label}
//           </p>
//         </div>
//       </div>
//     </div>
//   );

// export default StatsCard;

import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import React from 'react';

interface StatsCardProps {
  icon: React.ReactNode;
  number: string;
  label: string;
  trend: string;
  trendValue?: number;
  isLoading?: boolean;
  className?: string;
}

const StatsCard = React.memo<StatsCardProps>(
  ({
    icon,
    number,
    label,
    trend,
    trendValue = 0,
    isLoading = false,
    className = '',
  }) => {
    // Determine trend direction and styling
    const getTrendConfig = () => {
      if (trendValue > 0) {
        return {
          icon: TrendingUp,
          color: 'text-emerald-600 dark:text-emerald-400',
          bgColor: 'bg-emerald-50 dark:bg-emerald-900/20',
          borderColor: 'border-emerald-200 dark:border-emerald-800',
        };
      } else if (trendValue < 0) {
        return {
          icon: TrendingDown,
          color: 'text-red-600 dark:text-red-400',
          bgColor: 'bg-red-50 dark:bg-red-900/20',
          borderColor: 'border-red-200 dark:border-red-800',
        };
      } else {
        return {
          icon: Minus,
          color: 'text-gray-600 dark:text-gray-400',
          bgColor: 'bg-gray-50 dark:bg-gray-800',
          borderColor: 'border-gray-200 dark:border-gray-700',
        };
      }
    };

    const trendConfig = getTrendConfig();
    const TrendIcon = trendConfig.icon;

    if (isLoading) {
      return (
        <div
          className={`bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 h-full ${className}`}
        >
          <div className='animate-pulse'>
            <div className='flex items-center justify-between mb-4'>
              <div className='w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-xl'></div>
              <div className='w-16 h-6 bg-gray-200 dark:bg-gray-700 rounded-md'></div>
            </div>
            <div className='space-y-2'>
              <div className='w-20 h-8 bg-gray-200 dark:bg-gray-700 rounded'></div>
              <div className='w-24 h-4 bg-gray-200 dark:bg-gray-700 rounded'></div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        className={`group relative bg-white dark:bg-gray-800 p-3 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-lg hover:border-orange-200 dark:hover:border-orange-800 transition-all duration-300 h-full overflow-hidden ${className}`}
      >
        {/* Subtle gradient overlay on hover */}
        <div className='absolute inset-0 bg-gradient-to-br from-orange-500/0 via-transparent to-red-500/0 group-hover:from-orange-500/5 group-hover:to-red-500/5 transition-all duration-300 rounded-2xl' />

        {/* Content */}
        <div className='relative z-10'>
          {/* Header with Icon and Trend */}
          <div className='flex items-center justify-between mb-2 lg:mb-6 gap-2'>
            {/* Icon Container - Modern glassmorphism effect */}
            <div className='relative'>
              <div className='p-3 bg-gradient-to-br from-orange-500 via-orange-600 to-red-500 rounded-2xl text-white shadow-lg group-hover:shadow-orange-500/25 group-hover:scale-110 transition-all duration-300'>
                <div className='w-4 h-3 flex items-center justify-center'>
                  {icon}
                </div>
              </div>
              {/* Subtle glow effect */}
              <div className='absolute inset-0 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl blur-md opacity-0 group-hover:opacity-20 transition-opacity duration-300' />
            </div>

            {/* Trend Indicator - Modern pill design */}
            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${trendConfig.bgColor} ${trendConfig.color} ${trendConfig.borderColor} backdrop-blur-sm`}
            >
              <TrendIcon className='w-3 h-3' />
              <span>{trend}</span>
            </div>
          </div>

          {/* Stats Content - Improved typography hierarchy */}
          <div className='space-x-2 flex justify-center mx-auto'>
            <div className='text-sm lg:text-xl font-bold text-gray-900 dark:text-white tracking-tight'>
              {number}
            </div>
            <div className='text-xs lg:text-sm font-medium text-gray-600 dark:text-gray-400 leading-relaxed'>
              {label}
            </div>
          </div>
        </div>

        {/* Decorative elements */}
        <div className='absolute top-4 right-4 w-20 h-20 bg-gradient-to-br from-orange-500/5 to-red-500/5 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500' />
        <div className='absolute bottom-4 left-4 w-16 h-16 bg-gradient-to-tr from-orange-500/5 to-red-500/5 rounded-full blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-700' />
      </div>
    );
  }
);

StatsCard.displayName = 'StatsCard';

export default StatsCard;
