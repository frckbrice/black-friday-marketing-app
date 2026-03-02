'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './dialog';
import { Button } from './Button';
import { ReactNode, useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface ConfirmationDialogProps {
  trigger: ReactNode;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'destructive' | 'default';
  onConfirm: () => void;
  onCancel?: () => void;
  icon?: ReactNode;
  disabled?: boolean;
}

export function ConfirmationDialog({
  trigger,
  title,
  description,
  confirmText,
  cancelText,
  variant = 'destructive',
  onConfirm,
  onCancel,
  icon,
  disabled = false,
}: ConfirmationDialogProps) {
  const { t } = useTranslation();
  const defaultConfirmText = confirmText || t('confirmation.confirm');
  const defaultCancelText = cancelText || t('confirmation.cancel');
  const [open, setOpen] = useState(false);

  const defaultIcon =
    variant === 'destructive' ? (
      <div className='flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full dark:bg-red-900/20'>
        <Trash2 className='w-6 h-6 text-red-600 dark:text-red-400' />
      </div>
    ) : (
      <div className='flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-yellow-100 rounded-full dark:bg-yellow-900/20'>
        <AlertTriangle className='w-6 h-6 text-yellow-600 dark:text-yellow-400' />
      </div>
    );

  const handleConfirm = () => {
    onConfirm();
    setOpen(false);
  };

  const handleCancel = () => {
    onCancel?.();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild disabled={disabled}>
        {trigger}
      </DialogTrigger>
      <DialogContent className='max-w-md'>
        <DialogHeader className='text-center'>
          {icon || defaultIcon}
          <DialogTitle className='text-lg font-semibold'>{title}</DialogTitle>
          <DialogDescription className='text-sm text-gray-600 dark:text-gray-400 mt-2'>
            {description}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className='flex flex-col-reverse sm:flex-row gap-2 mt-6'>
          <Button
            variant='outline'
            onClick={handleCancel}
            className='w-full sm:w-auto'
          >
            {defaultCancelText}
          </Button>
          <Button
            variant={variant}
            onClick={handleConfirm}
            className='w-full sm:w-auto'
          >
            {defaultConfirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
