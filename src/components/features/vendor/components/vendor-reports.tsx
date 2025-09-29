'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Download,
  FileText,
  Gamepad2,
  Plus,
  RefreshCw,
  Search,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useCreateVendorReport } from '../api/mutations';

// Vendor-specific report templates
const VENDOR_REPORT_TEMPLATES = [
  {
    id: 'vendor-games-performance',
    name: 'Games Performance Report',
    description:
      'Detailed analysis of your games performance and participation',
    type: 'GAMES' as const,
    icon: <Gamepad2 className='w-5 h-5' />,
    defaultFormat: 'PDF' as const,
    parameters: [
      {
        name: 'dateRange',
        label: 'Date Range',
        type: 'select' as const,
        required: true,
        options: [
          { value: '7d', label: 'Last 7 days' },
          { value: '30d', label: 'Last 30 days' },
          { value: '90d', label: 'Last 90 days' },
          { value: '1y', label: 'Last year' },
          { value: 'custom', label: 'Custom range' },
        ],
        defaultValue: '30d',
      },
      {
        name: 'includeDetails',
        label: 'Include Detailed Analytics',
        type: 'select' as const,
        required: false,
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
        defaultValue: 'true',
      },
    ],
  },
  {
    id: 'vendor-revenue-report',
    name: 'Revenue Report',
    description: 'Comprehensive revenue analysis and earnings breakdown',
    type: 'FINANCIAL' as const,
    icon: <TrendingUp className='w-5 h-5' />,
    defaultFormat: 'PDF' as const,
    parameters: [
      {
        name: 'dateRange',
        label: 'Date Range',
        type: 'select' as const,
        required: true,
        options: [
          { value: '7d', label: 'Last 7 days' },
          { value: '30d', label: 'Last 30 days' },
          { value: '90d', label: 'Last 90 days' },
          { value: '1y', label: 'Last year' },
        ],
        defaultValue: '30d',
      },
      {
        name: 'currency',
        label: 'Currency',
        type: 'select' as const,
        required: false,
        options: [
          { value: 'XAF', label: 'XAF (Franc CFA)' },
          { value: 'USD', label: 'USD (US Dollar)' },
          { value: 'EUR', label: 'EUR (Euro)' },
        ],
        defaultValue: 'XAF',
      },
    ],
  },
  {
    id: 'vendor-participants-report',
    name: 'Participants Report',
    description: 'Analysis of game participants and engagement metrics',
    type: 'USERS' as const,
    icon: <Users className='w-5 h-5' />,
    defaultFormat: 'CSV' as const,
    parameters: [
      {
        name: 'dateRange',
        label: 'Date Range',
        type: 'select' as const,
        required: true,
        options: [
          { value: '7d', label: 'Last 7 days' },
          { value: '30d', label: 'Last 30 days' },
          { value: '90d', label: 'Last 90 days' },
        ],
        defaultValue: '30d',
      },
      {
        name: 'includeDemographics',
        label: 'Include Demographics',
        type: 'select' as const,
        required: false,
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
        defaultValue: 'false',
      },
    ],
  },
  {
    id: 'vendor-products-report',
    name: 'Products Report',
    description: 'Analysis of your products and shop performance',
    type: 'CUSTOM' as const,
    icon: <BarChart3 className='w-5 h-5' />,
    defaultFormat: 'XLSX' as const,
    parameters: [
      {
        name: 'dateRange',
        label: 'Date Range',
        type: 'select' as const,
        required: true,
        options: [
          { value: '7d', label: 'Last 7 days' },
          { value: '30d', label: 'Last 30 days' },
          { value: '90d', label: 'Last 90 days' },
        ],
        defaultValue: '30d',
      },
      {
        name: 'includeSales',
        label: 'Include Sales Data',
        type: 'select' as const,
        required: false,
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
        defaultValue: 'true',
      },
    ],
  },
];

interface VendorReport {
  id: string;
  name: string;
  description: string;
  type: 'FINANCIAL' | 'USERS' | 'GAMES' | 'VENDORS' | 'CUSTOM';
  format: 'PDF' | 'CSV' | 'XLSX';
  status: 'PENDING' | 'GENERATING' | 'COMPLETED' | 'FAILED';
  parameters: Record<string, unknown>;
  downloadUrl?: string;
  fileSize?: number;
  createdAt: number;
  generatedAt?: number;
  generatedBy: string;
}

export function VendorReports() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  // State management
  const [reports, setReports] = useState<VendorReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<
    (typeof VENDOR_REPORT_TEMPLATES)[0] | null
  >(null);
  const [reportParameters, setReportParameters] = useState<
    Record<string, string>
  >({});
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  const createReportMutation = useCreateVendorReport();

  // Check vendor permission
  useEffect(() => {
    if (user && user.role !== 'VENDOR' && user.role !== 'ADMIN') {
      router.push('/dashboard');
    }
  }, [user, router]);

  // Load vendor reports
  useEffect(() => {
    if (user && (user.role === 'VENDOR' || user.role === 'ADMIN')) {
      loadVendorReports();
    }
  }, [user]);

  const loadVendorReports = async () => {
    try {
      setLoading(true);
      // In a real implementation, this would fetch vendor-specific reports
      // For now, we'll use mock data
      await new Promise(resolve => setTimeout(resolve, 1000));

      const mockReports: VendorReport[] = [
        {
          id: 'report-1',
          name: 'Games Performance Report',
          description: 'Detailed analysis of your games performance',
          type: 'GAMES',
          format: 'PDF',
          status: 'COMPLETED',
          parameters: { dateRange: '30d', includeDetails: 'true' },
          downloadUrl: '/reports/games-performance.pdf',
          fileSize: 1024 * 1024 * 2.5, // 2.5MB
          createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000, // 2 days ago
          generatedAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
          generatedBy: user?.id || '',
        },
        {
          id: 'report-2',
          name: 'Revenue Report',
          description: 'Comprehensive revenue analysis',
          type: 'FINANCIAL',
          format: 'PDF',
          status: 'GENERATING',
          parameters: { dateRange: '7d', currency: 'XAF' },
          createdAt: Date.now() - 1 * 60 * 60 * 1000, // 1 hour ago
          generatedBy: user?.id || '',
        },
      ];

      setReports(mockReports);
    } catch (error) {
      console.error('Error loading vendor reports:', error);
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReport = async () => {
    if (!selectedTemplate || !user) return;

    // Validate required parameters
    const missingParams = selectedTemplate.parameters
      .filter(param => param.required && !reportParameters[param.name])
      .map(param => param.label);

    if (missingParams.length > 0) {
      toast.error(`Missing required fields: ${missingParams.join(', ')}`);
      return;
    }

    try {
      const reportData = {
        name: selectedTemplate.name,
        description: selectedTemplate.description,
        type: selectedTemplate.type,
        format: selectedTemplate.defaultFormat,
        parameters: {
          ...reportParameters,
          generatedBy: 'vendor',
          vendorId: user.id,
        },
      };

      await createReportMutation.mutateAsync(reportData);

      toast.success('Report generation started successfully');
      setShowCreateDialog(false);
      setSelectedTemplate(null);
      setReportParameters({});
      loadVendorReports();
    } catch (error) {
      console.error('Error creating report:', error);
      toast.error('Failed to create report');
    }
  };

  const handleDownloadReport = (report: VendorReport) => {
    if (report.downloadUrl) {
      window.open(report.downloadUrl, '_blank');
    } else {
      toast.error('Download URL not available');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      PENDING: { color: 'bg-yellow-100 text-yellow-800', label: 'Pending' },
      GENERATING: { color: 'bg-blue-100 text-blue-800', label: 'Generating' },
      COMPLETED: { color: 'bg-green-100 text-green-800', label: 'Completed' },
      FAILED: { color: 'bg-red-100 text-red-800', label: 'Failed' },
    };

    const config =
      statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;

    return <Badge className={config.color}>{config.label}</Badge>;
  };

  const getTypeIcon = (type: string) => {
    const iconConfig = {
      FINANCIAL: <TrendingUp className='w-4 h-4' />,
      USERS: <Users className='w-4 h-4' />,
      GAMES: <Gamepad2 className='w-4 h-4' />,
      CUSTOM: <BarChart3 className='w-4 h-4' />,
    };

    return (
      iconConfig[type as keyof typeof iconConfig] || (
        <FileText className='w-4 h-4' />
      )
    );
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'N/A';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Filter reports
  const filteredReports = reports.filter(report => {
    const matchesSearch =
      report.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || report.status === statusFilter;
    const matchesType = !typeFilter || report.type === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  // Pagination
  const totalPages = Math.ceil(filteredReports.length / itemsPerPage);
  const paginatedReports = filteredReports.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (loading) {
    return (
      <div className='space-y-6'>
        <div className='flex items-center justify-between'>
          <h1 className='text-2xl font-bold text-gray-900 dark:text-white'>
            {t('vendor.reports.title', 'Reports')}
          </h1>
        </div>
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className='h-32 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse'
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900 dark:text-white'>
            {t('vendor.reports.title', 'Reports')}
          </h1>
          <p className='text-gray-600 dark:text-gray-400 mt-1'>
            {t(
              'vendor.reports.description',
              'Generate and manage your business reports'
            )}
          </p>
        </div>
        <Button
          onClick={() => setShowCreateDialog(true)}
          className='flex items-center gap-2'
        >
          <Plus className='w-4 h-4' />
          {t('vendor.reports.create', 'Create Report')}
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className='p-6'>
          <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
            <div className='relative'>
              <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4' />
              <Input
                placeholder={t('vendor.reports.search', 'Search reports...')}
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className='pl-10'
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue
                  placeholder={t(
                    'vendor.reports.filterByStatus',
                    'Filter by status'
                  )}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value=''>
                  {t('vendor.reports.allStatuses', 'All statuses')}
                </SelectItem>
                <SelectItem value='PENDING'>
                  {t('vendor.reports.pending', 'Pending')}
                </SelectItem>
                <SelectItem value='GENERATING'>
                  {t('vendor.reports.generating', 'Generating')}
                </SelectItem>
                <SelectItem value='COMPLETED'>
                  {t('vendor.reports.completed', 'Completed')}
                </SelectItem>
                <SelectItem value='FAILED'>
                  {t('vendor.reports.failed', 'Failed')}
                </SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger>
                <SelectValue
                  placeholder={t(
                    'vendor.reports.filterByType',
                    'Filter by type'
                  )}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value=''>
                  {t('vendor.reports.allTypes', 'All types')}
                </SelectItem>
                <SelectItem value='GAMES'>
                  {t('vendor.reports.games', 'Games')}
                </SelectItem>
                <SelectItem value='FINANCIAL'>
                  {t('vendor.reports.financial', 'Financial')}
                </SelectItem>
                <SelectItem value='USERS'>
                  {t('vendor.reports.users', 'Users')}
                </SelectItem>
                <SelectItem value='CUSTOM'>
                  {t('vendor.reports.custom', 'Custom')}
                </SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant='outline'
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('');
                setTypeFilter('');
              }}
              className='flex items-center gap-2'
            >
              <RefreshCw className='w-4 h-4' />
              {t('vendor.reports.reset', 'Reset')}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Reports Table */}
      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <FileText className='w-5 h-5' />
            {t('vendor.reports.reportsList', 'Reports')} (
            {filteredReports.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {paginatedReports.length === 0 ? (
            <div className='text-center py-12'>
              <FileText className='w-12 h-12 text-gray-400 mx-auto mb-4' />
              <h3 className='text-lg font-medium text-gray-900 dark:text-white mb-2'>
                {t('vendor.reports.noReports', 'No reports found')}
              </h3>
              <p className='text-gray-600 dark:text-gray-400 mb-6'>
                {t(
                  'vendor.reports.noReportsDescription',
                  'Create your first report to get started'
                )}
              </p>
              <Button onClick={() => setShowCreateDialog(true)}>
                {t('vendor.reports.createFirst', 'Create Report')}
              </Button>
            </div>
          ) : (
            <div className='overflow-x-auto'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('vendor.reports.name', 'Name')}</TableHead>
                    <TableHead>{t('vendor.reports.type', 'Type')}</TableHead>
                    <TableHead>
                      {t('vendor.reports.format', 'Format')}
                    </TableHead>
                    <TableHead>
                      {t('vendor.reports.status', 'Status')}
                    </TableHead>
                    <TableHead>{t('vendor.reports.size', 'Size')}</TableHead>
                    <TableHead>
                      {t('vendor.reports.created', 'Created')}
                    </TableHead>
                    <TableHead>
                      {t('vendor.reports.actions', 'Actions')}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedReports.map(report => (
                    <TableRow key={report.id}>
                      <TableCell>
                        <div>
                          <div className='font-medium text-gray-900 dark:text-white'>
                            {report.name}
                          </div>
                          <div className='text-sm text-gray-600 dark:text-gray-400'>
                            {report.description}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='flex items-center gap-2'>
                          {getTypeIcon(report.type)}
                          <span className='text-sm'>{report.type}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant='outline'>{report.format}</Badge>
                      </TableCell>
                      <TableCell>{getStatusBadge(report.status)}</TableCell>
                      <TableCell>{formatFileSize(report.fileSize)}</TableCell>
                      <TableCell>{formatDate(report.createdAt)}</TableCell>
                      <TableCell>
                        <div className='flex items-center gap-2'>
                          {report.status === 'COMPLETED' &&
                            report.downloadUrl && (
                              <Button
                                size='sm'
                                variant='outline'
                                onClick={() => handleDownloadReport(report)}
                                className='flex items-center gap-1'
                              >
                                <Download className='w-3 h-3' />
                                {t('vendor.reports.download', 'Download')}
                              </Button>
                            )}
                          {report.status === 'GENERATING' && (
                            <div className='flex items-center gap-1 text-blue-600'>
                              <RefreshCw className='w-3 h-3 animate-spin' />
                              <span className='text-sm'>
                                {t('vendor.reports.generating', 'Generating')}
                              </span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className='flex items-center justify-between mt-6'>
              <div className='text-sm text-gray-600 dark:text-gray-400'>
                {t('vendor.reports.showing', 'Showing')}{' '}
                {(currentPage - 1) * itemsPerPage + 1} -{' '}
                {Math.min(currentPage * itemsPerPage, filteredReports.length)}{' '}
                {t('vendor.reports.of', 'of')} {filteredReports.length}{' '}
                {t('vendor.reports.reports', 'reports')}
              </div>
              <div className='flex items-center gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  {t('vendor.reports.previous', 'Previous')}
                </Button>
                <span className='text-sm text-gray-600 dark:text-gray-400'>
                  {currentPage} {t('vendor.reports.of', 'of')} {totalPages}
                </span>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() =>
                    setCurrentPage(prev => Math.min(prev + 1, totalPages))
                  }
                  disabled={currentPage === totalPages}
                >
                  {t('vendor.reports.next', 'Next')}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Report Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className='max-w-2xl'>
          <DialogHeader>
            <DialogTitle>
              {t('vendor.reports.createNew', 'Create New Report')}
            </DialogTitle>
            <DialogDescription>
              {t(
                'vendor.reports.createDescription',
                'Select a report template and configure the parameters'
              )}
            </DialogDescription>
          </DialogHeader>

          <div className='space-y-6'>
            {/* Template Selection */}
            <div>
              <Label className='text-base font-medium'>
                {t('vendor.reports.selectTemplate', 'Select Template')}
              </Label>
              <div className='grid grid-cols-1 gap-3 mt-3'>
                {VENDOR_REPORT_TEMPLATES.map(template => (
                  <div
                    key={template.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedTemplate?.id === template.id
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                    onClick={() => {
                      setSelectedTemplate(template);
                      // Set default values
                      const defaultParams: Record<string, string> = {};
                      template.parameters.forEach(param => {
                        if (param.defaultValue) {
                          defaultParams[param.name] = param.defaultValue;
                        }
                      });
                      setReportParameters(defaultParams);
                    }}
                  >
                    <div className='flex items-start gap-3'>
                      <div className='p-2 bg-gray-100 dark:bg-gray-800 rounded-lg'>
                        {template.icon}
                      </div>
                      <div className='flex-1'>
                        <h3 className='font-medium text-gray-900 dark:text-white'>
                          {template.name}
                        </h3>
                        <p className='text-sm text-gray-600 dark:text-gray-400 mt-1'>
                          {template.description}
                        </p>
                        <div className='flex items-center gap-2 mt-2'>
                          <Badge variant='outline'>{template.type}</Badge>
                          <Badge variant='outline'>
                            {template.defaultFormat}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Parameters */}
            {selectedTemplate && (
              <div>
                <Label className='text-base font-medium'>
                  {t('vendor.reports.parameters', 'Parameters')}
                </Label>
                <div className='grid grid-cols-1 gap-4 mt-3'>
                  {selectedTemplate.parameters.map(param => (
                    <div key={param.name}>
                      <Label
                        htmlFor={param.name}
                        className='text-sm font-medium'
                      >
                        {param.label}
                        {param.required && (
                          <span className='text-red-500 ml-1'>*</span>
                        )}
                      </Label>
                      {param.type === 'select' ? (
                        <Select
                          value={
                            reportParameters[param.name] ||
                            param.defaultValue ||
                            ''
                          }
                          onValueChange={value =>
                            setReportParameters(prev => ({
                              ...prev,
                              [param.name]: value,
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue
                              placeholder={`Select ${param.label}`}
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {param.options?.map(option => (
                              <SelectItem
                                key={option.value}
                                value={option.value}
                              >
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          id={param.name}
                          type={param.type}
                          value={reportParameters[param.name] || ''}
                          onChange={e =>
                            setReportParameters(prev => ({
                              ...prev,
                              [param.name]: e.target.value,
                            }))
                          }
                          placeholder={`Enter ${param.label}`}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant='outline'
              onClick={() => setShowCreateDialog(false)}
            >
              {t('vendor.reports.cancel', 'Cancel')}
            </Button>
            <Button
              onClick={handleCreateReport}
              disabled={!selectedTemplate || createReportMutation.isPending}
            >
              {createReportMutation.isPending ? (
                <>
                  <RefreshCw className='w-4 h-4 mr-2 animate-spin' />
                  {t('vendor.reports.creating', 'Creating...')}
                </>
              ) : (
                t('vendor.reports.create', 'Create Report')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
