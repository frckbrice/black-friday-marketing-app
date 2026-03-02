'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { LotteryTicket, LotteryGame } from '@/types';
import { Download, Trophy, QrCode } from 'lucide-react';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';

interface EnhancedTicket extends LotteryTicket {
  game?: LotteryGame;
  formattedPrice?: string;
  formattedPurchaseDate?: string;
  statusColor?: string;
}

interface TicketDetailsDialogProps {
  ticket: EnhancedTicket;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDownload: (ticket: EnhancedTicket) => void;
  formatCurrency: (amount: number, currency?: string) => string;
  formatDate: (timestamp: number) => string;
}

const TicketDetailsDialog = memo(
  ({
    ticket,
    open,
    onOpenChange,
    onDownload,
    formatCurrency,
    formatDate,
  }: TicketDetailsDialogProps) => {
    const { t } = useTranslation();

    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className='max-w-md'>
          <DialogHeader>
            <DialogTitle className='flex items-center space-x-2'>
              <QrCode className='h-5 w-5' />
              <span>{t('profile.ticketDetails')}</span>
            </DialogTitle>
            <DialogDescription>
              {t('profile.detailedTicketInformation')}
            </DialogDescription>
          </DialogHeader>

          <div className='space-y-4'>
            {/* Ticket Number Display */}
            <div className='text-center p-4 bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-lg border-2 border-dashed border-orange-200 dark:border-orange-800'>
              <div className='font-mono text-xl font-bold mb-2 text-gray-900 dark:text-white'>
                {ticket.ticketNumber}
              </div>
              {ticket.isWinner && (
                <Badge className='bg-green-500 hover:bg-green-600'>
                  <Trophy className='mr-1 h-4 w-4' />
                  {t('profile.winner')}
                </Badge>
              )}
            </div>

            {/* Ticket Details */}
            <div className='grid grid-cols-1 gap-3'>
              <div className='flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'>
                <span className='text-gray-600 dark:text-gray-400 font-medium'>
                  {t('profile.game')}:
                </span>
                <span className='font-semibold text-right max-w-[150px] truncate'>
                  {ticket.game?.title || t('profile.unknownGame')}
                </span>
              </div>

              <div className='flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'>
                <span className='text-gray-600 dark:text-gray-400 font-medium'>
                  {t('profile.purchaseDate')}:
                </span>
                <span className='font-semibold'>
                  {formatDate(ticket.purchaseDate)}
                </span>
              </div>

              <div className='flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'>
                <span className='text-gray-600 dark:text-gray-400 font-medium'>
                  {t('profile.price')}:
                </span>
                <span className='font-semibold'>
                  {formatCurrency(ticket.price, ticket.currency)}
                </span>
              </div>

              <div className='flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'>
                <span className='text-gray-600 dark:text-gray-400 font-medium'>
                  {t('profile.status')}:
                </span>
                <Badge
                  variant={ticket.statusColor as any}
                  className='capitalize'
                >
                  {ticket.status}
                </Badge>
              </div>

              {ticket.game?.category && (
                <div className='flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'>
                  <span className='text-gray-600 dark:text-gray-400 font-medium'>
                    {t('games.category')}:
                  </span>
                  <span className='font-semibold'>
                    {ticket.game.category.name}
                  </span>
                </div>
              )}

              {ticket.isWinner && (
                <div className='flex justify-between items-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800'>
                  <span className='text-green-700 dark:text-green-300 font-medium'>
                    {t('profile.prizeAmount')}:
                  </span>
                  <span className='font-bold text-green-600 dark:text-green-400'>
                    {formatCurrency(ticket.prizeAmount || 0, ticket.currency)}
                  </span>
                </div>
              )}

              {ticket.claimedAt && (
                <div className='flex justify-between items-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800'>
                  <span className='text-blue-700 dark:text-blue-300 font-medium'>
                    {t('profile.claimed')}:
                  </span>
                  <span className='font-semibold text-blue-600 dark:text-blue-400'>
                    {formatDate(ticket.claimedAt)}
                  </span>
                </div>
              )}

              {ticket.expiresAt && (
                <div className='flex justify-between items-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800'>
                  <span className='text-yellow-700 dark:text-yellow-300 font-medium'>
                    {t('common.expires')}:
                  </span>
                  <span className='font-semibold text-yellow-600 dark:text-yellow-400'>
                    {formatDate(ticket.expiresAt)}
                  </span>
                </div>
              )}
            </div>

            {/* Alternative Numbers */}
            {ticket.alternativeNumbers && (
              <div className='space-y-2'>
                <h4 className='text-sm font-medium text-gray-700 dark:text-gray-300'>
                  {t('profile.alternativeNumbers')}:
                </h4>
                <div className='space-y-1'>
                  {ticket.alternativeNumbers.readable && (
                    <div className='flex justify-between text-sm'>
                      <span className='text-gray-600 dark:text-gray-400'>
                        Readable:
                      </span>
                      <code className='font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded'>
                        {ticket.alternativeNumbers.readable}
                      </code>
                    </div>
                  )}
                  {ticket.alternativeNumbers.simple && (
                    <div className='flex justify-between text-sm'>
                      <span className='text-gray-600 dark:text-gray-400'>
                        Simple:
                      </span>
                      <code className='font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded'>
                        {ticket.alternativeNumbers.simple}
                      </code>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant='outline' onClick={() => onOpenChange(false)}>
              {t('common.close')}
            </Button>
            <Button
              onClick={() => onDownload(ticket)}
              className='bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600'
            >
              <Download className='mr-2 h-4 w-4' />
              {t('profile.download')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
);

TicketDetailsDialog.displayName = 'TicketDetailsDialog';

export default TicketDetailsDialog;
