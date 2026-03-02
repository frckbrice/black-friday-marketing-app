'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { ColumnDef } from '@tanstack/react-table';
import {
  ArrowUpDown,
  Calendar,
  Globe,
  Mail,
  MoreVertical,
  Phone,
  Star,
  Users,
  Verified,
} from 'lucide-react';

// Generic column factories that can be reused across features

/**
 * Creates a sortable text column
 */
export function createTextColumn<T>(
  accessorKey: keyof T | string,
  headerKey: string,
  options?: {
    sortable?: boolean;
    className?: string;
    render?: (
      value: string | number | boolean | null,
      row: T
    ) => React.ReactNode;
  }
): ColumnDef<T> {
  const { sortable = true, className, render } = options || {};

  return {
    accessorKey: accessorKey as string,
    header: sortable
      ? ({ column }) => {
          return (
            <Button
              variant='ghost'
              onClick={() =>
                column.toggleSorting(column.getIsSorted() === 'asc')
              }
              className='h-auto p-0 font-semibold'
            >
              {headerKey}
              <ArrowUpDown className='ml-2 h-4 w-4' />
            </Button>
          );
        }
      : headerKey,
    cell: ({ row, getValue }) => {
      const value = getValue();
      return (
        <div className={className}>
          {render
            ? render(value as string | number | boolean | null, row.original)
            : String(value || '')}
        </div>
      );
    },
  };
}

/**
 * Creates a status badge column
 */
export function createStatusColumn<T>(
  accessorKey: keyof T | string,
  headerKey: string,
  statusConfig: Record<
    string,
    {
      variant: 'default' | 'secondary' | 'destructive' | 'outline';
      label?: string;
      className?: string;
    }
  >
): ColumnDef<T> {
  return {
    accessorKey: accessorKey as string,
    header: headerKey,
    cell: ({ getValue }) => {
      const status = getValue() as string;
      const config = statusConfig[status] || { variant: 'secondary' as const };

      return (
        <Badge variant={config.variant} className={config.className}>
          {config.label || status}
        </Badge>
      );
    },
  };
}

/**
 * Creates a boolean switch column
 */
export function createSwitchColumn<T>(
  accessorKey: keyof T | string,
  headerKey: string,
  onToggle: (row: T) => void,
  options?: {
    trueLabel?: string;
    falseLabel?: string;
    disabled?: (row: T) => boolean;
  }
): ColumnDef<T> {
  const {
    trueLabel = 'Active',
    falseLabel = 'Inactive',
    disabled,
  } = options || {};

  return {
    accessorKey: accessorKey as string,
    header: headerKey,
    cell: ({ row, getValue }) => {
      const value = getValue() as boolean;
      const isDisabled = disabled?.(row.original) || false;

      return (
        <div className='flex items-center gap-2'>
          <Switch
            checked={value}
            onCheckedChange={() => !isDisabled && onToggle(row.original)}
            disabled={isDisabled}
          />
          <Badge variant={value ? 'default' : 'secondary'}>
            {value ? trueLabel : falseLabel}
          </Badge>
        </div>
      );
    },
  };
}

/**
 * Creates a date column
 */
export function createDateColumn<T>(
  accessorKey: keyof T | string,
  headerKey: string,
  options?: {
    sortable?: boolean;
    format?: (date: Date) => string;
  }
): ColumnDef<T> {
  const {
    sortable = true,
    format = (date: Date) => date.toLocaleDateString(),
  } = options || {};

  return {
    accessorKey: accessorKey as string,
    header: sortable
      ? ({ column }) => (
          <Button
            variant='ghost'
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className='h-auto p-0 font-semibold'
          >
            {headerKey}
            <ArrowUpDown className='ml-2 h-4 w-4' />
          </Button>
        )
      : headerKey,
    cell: ({ getValue }) => {
      const value = getValue();
      if (!value) return <span className='text-gray-400'>-</span>;

      const date = new Date(value as string | number | Date);
      return (
        <div className='flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300'>
          <Calendar className='h-3 w-3' />
          {format(date)}
        </div>
      );
    },
  };
}

/**
 * Creates an image column
 */
export function createImageColumn<T>(
  accessorKey: keyof T | string,
  headerKey: string,
  options?: {
    size?: 'sm' | 'md' | 'lg';
    fallback?: React.ReactNode;
    nameAccessor?: keyof T | string;
  }
): ColumnDef<T> {
  const { size = 'md', fallback, nameAccessor } = options || {};

  const sizeClasses = {
    sm: 'h-6 w-6',
    md: 'h-10 w-10',
    lg: 'h-16 w-16',
  };

  return {
    accessorKey: accessorKey as string,
    header: headerKey,
    cell: ({ row, getValue }) => {
      const imageUrl = getValue() as string;
      const name = nameAccessor
        ? (row.original as Record<string, string>)[nameAccessor as string] || ''
        : '';

      if (!imageUrl) {
        return (
          fallback || (
            <div
              className={`${sizeClasses[size]} rounded-lg bg-gray-200 dark:bg-gray-700 flex items-center justify-center`}
            >
              <span className='text-gray-400 text-xs'>No image</span>
            </div>
          )
        );
      }

      return (
        <img
          src={imageUrl}
          alt={name || 'Image'}
          className={`${sizeClasses[size]} rounded-lg object-cover`}
        />
      );
    },
  };
}

/**
 * Creates a contact info column
 */
export function createContactColumn<T>(
  accessorKey: keyof T | string,
  headerKey: string
): ColumnDef<T> {
  return {
    accessorKey: accessorKey as string,
    header: headerKey,
    cell: ({ getValue }) => {
      const contactInfo = getValue() as {
        email?: string;
        phone?: string;
        website?: string;
      } | null;
      if (!contactInfo) return <span className='text-gray-400'>-</span>;

      return (
        <div className='space-y-1'>
          {contactInfo.email && (
            <div className='flex items-center gap-1 text-sm'>
              <Mail className='h-3 w-3' />
              <span className='truncate max-w-[150px]'>
                {contactInfo.email}
              </span>
            </div>
          )}
          {contactInfo.phone && (
            <div className='flex items-center gap-1 text-sm'>
              <Phone className='h-3 w-3' />
              <span>{contactInfo.phone}</span>
            </div>
          )}
          {contactInfo.website && (
            <div className='flex items-center gap-1 text-sm'>
              <Globe className='h-3 w-3' />
              <span className='truncate max-w-[150px]'>
                {contactInfo.website}
              </span>
            </div>
          )}
        </div>
      );
    },
  };
}

/**
 * Creates a rating/stats column
 */
export function createRatingColumn<T>(
  headerKey: string,
  ratingAccessor: keyof T | string,
  followersAccessor?: keyof T | string
): ColumnDef<T> {
  return {
    id: 'stats',
    header: ({ column }) => (
      <Button
        variant='ghost'
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        className='h-auto p-0 font-semibold'
      >
        {headerKey}
        <ArrowUpDown className='ml-2 h-4 w-4' />
      </Button>
    ),
    accessorFn: row =>
      (row as Record<string, number>)[ratingAccessor as string] || 0,
    cell: ({ row }) => {
      const rating =
        (row.original as Record<string, number>)[ratingAccessor as string] || 0;
      const followers = followersAccessor
        ? (row.original as Record<string, number>)[
            followersAccessor as string
          ] || 0
        : null;

      return (
        <div className='space-y-1'>
          <div className='flex items-center gap-1 text-sm'>
            <Star className='h-3 w-3 text-yellow-500' />
            <span>{rating?.toFixed(1) || '0.0'}</span>
          </div>
          {followers !== null && (
            <div className='flex items-center gap-1 text-sm'>
              <Users className='h-3 w-3' />
              <span>{followers || 0}</span>
            </div>
          )}
        </div>
      );
    },
  };
}

/**
 * Creates a verification column
 */
export function createVerificationColumn<T>(
  accessorKey: keyof T | string,
  headerKey: string,
  labels?: { verified: string; unverified: string }
): ColumnDef<T> {
  return {
    accessorKey: accessorKey as string,
    header: headerKey,
    cell: ({ getValue }) => {
      const isVerified = getValue() as boolean;
      const verifiedLabel = labels?.verified || 'Verified';
      const unverifiedLabel = labels?.unverified || 'Unverified';

      return isVerified ? (
        <div className='flex items-center gap-1 text-green-600'>
          <Verified className='h-4 w-4' />
          <span className='text-sm'>{verifiedLabel}</span>
        </div>
      ) : (
        <span className='text-sm text-gray-500'>{unverifiedLabel}</span>
      );
    },
  };
}

/**
 * Creates an actions column with dropdown menu
 */
export function createActionsColumn<T>(
  actions: Array<{
    label: string;
    icon?: React.ComponentType<{ className?: string }>;
    onClick: (row: T) => void;
    variant?: 'default' | 'destructive';
    confirmation?: {
      title: string;
      description: string;
      confirmText?: string;
    };
    disabled?: (row: T) => boolean;
  }>,
  options?: {
    loading?: (row: T) => boolean;
  }
): ColumnDef<T> {
  return {
    id: 'actions',
    header: 'Actions',
    cell: ({ row }) => {
      const isLoading = options?.loading?.(row.original) || false;

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant='ghost'
              className='h-8 w-8 p-0'
              disabled={isLoading}
            >
              <span className='sr-only'>Open menu</span>
              <MoreVertical className='h-4 w-4' />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            {actions.map((action, index) => {
              const IconComponent = action.icon;
              const isDisabled = action.disabled?.(row.original) || false;

              if (action.confirmation) {
                return (
                  <ConfirmationDialog
                    key={index}
                    trigger={
                      <DropdownMenuItem
                        onSelect={e => e.preventDefault()}
                        className={`${
                          action.variant === 'destructive'
                            ? 'text-red-600 focus:text-red-600'
                            : ''
                        } ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                        disabled={isDisabled}
                      >
                        {IconComponent && (
                          <IconComponent className='mr-2 h-4 w-4' />
                        )}
                        {action.label}
                      </DropdownMenuItem>
                    }
                    title={action.confirmation.title}
                    description={action.confirmation.description}
                    confirmText={action.confirmation.confirmText || 'Confirm'}
                    variant={action.variant}
                    onConfirm={() => action.onClick(row.original)}
                  />
                );
              }

              return (
                <DropdownMenuItem
                  key={index}
                  onClick={() => !isDisabled && action.onClick(row.original)}
                  className={`${
                    action.variant === 'destructive'
                      ? 'text-red-600 focus:text-red-600'
                      : ''
                  } ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={isDisabled}
                >
                  {IconComponent && <IconComponent className='mr-2 h-4 w-4' />}
                  {action.label}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  };
}

/**
 * Creates a color display column
 */
export function createColorColumn<T>(
  accessorKey: keyof T | string,
  headerKey: string
): ColumnDef<T> {
  return {
    accessorKey: accessorKey as string,
    header: headerKey,
    cell: ({ getValue }) => {
      const color = getValue() as string;

      return (
        <div className='flex items-center gap-2'>
          <div
            className='w-6 h-6 rounded-full border-2 border-white shadow-sm'
            style={{ backgroundColor: color || '#FF5722' }}
          />
          <span className='text-sm text-gray-600 dark:text-gray-300 font-mono'>
            {color || '#FF5722'}
          </span>
        </div>
      );
    },
  };
}
