'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ArrowLeft,
  BarChart3,
  Brain,
  Eye,
  Play,
  RotateCcw,
  Save,
  Settings,
  ShoppingCart,
  Target,
  ThumbsUp,
  TrendingUp,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useAuth } from '@/lib/contexts/AuthContext';
import {
  RecommendationConfig,
  RecommendationWeights,
} from '@/lib/services/recommendationService';

interface RecommendationSettings {
  globalConfig: RecommendationConfig;
  algorithmConfigs: Record<string, Partial<RecommendationConfig>>;
  isEnabled: boolean;
  testMode: boolean;
  abTestVariants: {
    name: string;
    config: Partial<RecommendationConfig>;
    trafficPercentage: number;
    isActive: boolean;
  }[];
}

interface RecommendationStats {
  totalRecommendations: number;
  clickThroughRate: number;
  conversionRate: number;
  algorithmPerformance: {
    algorithm: string;
    ctr: number;
    conversions: number;
    userSatisfaction: number;
  }[];
  topCategories: {
    category: string;
    recommendationCount: number;
    successRate: number;
  }[];
}

export function AdminRecommendationsPage() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  // Settings state
  const [settings, setSettings] = useState<RecommendationSettings>({
    globalConfig: {
      algorithm: 'hybrid',
      weights: {
        categoryMatch: 0.15,
        priceRange: 0.08,
        shopMatch: 0.1,
        tagSimilarity: 0.07,
        viewHistory: 0.12,
        likedProducts: 0.1,
        purchaseHistory: 0.08,
        searchHistory: 0.05,
        trending: 0.06,
        newProducts: 0.04,
        popularProducts: 0.05,
        featured: 0.04,
        lotteryEnabled: 0.03,
        discountPercentage: 0.03,
      },
      maxRecommendations: 12,
      diversityThreshold: 0.6,
      recencyBoost: 7,
      excludeViewedRecently: true,
      excludePurchased: false,
    },
    algorithmConfigs: {},
    isEnabled: true,
    testMode: false,
    abTestVariants: [],
  });

  // Mock stats data
  const [stats] = useState<RecommendationStats>({
    totalRecommendations: 45628,
    clickThroughRate: 12.4,
    conversionRate: 3.8,
    algorithmPerformance: [
      {
        algorithm: 'Hybrid',
        ctr: 12.4,
        conversions: 156,
        userSatisfaction: 4.2,
      },
      {
        algorithm: 'Content-Based',
        ctr: 9.1,
        conversions: 89,
        userSatisfaction: 3.8,
      },
      {
        algorithm: 'Collaborative',
        ctr: 11.2,
        conversions: 134,
        userSatisfaction: 4.0,
      },
      {
        algorithm: 'Trending',
        ctr: 15.6,
        conversions: 98,
        userSatisfaction: 3.9,
      },
    ],
    topCategories: [
      {
        category: 'Electronics',
        recommendationCount: 12456,
        successRate: 14.2,
      },
      { category: 'Fashion', recommendationCount: 9834, successRate: 11.8 },
      { category: 'Sports', recommendationCount: 7892, successRate: 10.5 },
      { category: 'Home', recommendationCount: 6234, successRate: 13.1 },
    ],
  });

  const [isLoading, setIsLoading] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auth protection
  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.replace('/');
    }
  }, [user, loading, router]);

  const handleWeightChange = (
    key: keyof RecommendationWeights,
    value: number
  ) => {
    setSettings(prev => ({
      ...prev,
      globalConfig: {
        ...prev.globalConfig,
        weights: {
          ...prev.globalConfig.weights,
          [key]: value / 100, // Convert percentage to decimal
        },
      },
    }));
    setHasUnsavedChanges(true);
  };

  const handleConfigChange = (
    key: keyof RecommendationConfig,
    value: unknown
  ) => {
    setSettings(prev => ({
      ...prev,
      globalConfig: {
        ...prev.globalConfig,
        [key]: value,
      },
    }));
    setHasUnsavedChanges(true);
  };

  const handleSaveSettings = async () => {
    setIsLoading(true);
    try {
      // In production, save to database
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call

      toast.success(t('admin.recommendations.settingsSaved'));
      setHasUnsavedChanges(false);
    } catch (error) {
      toast.error(t('admin.recommendations.settingsError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetToDefaults = () => {
    setSettings(prev => ({
      ...prev,
      globalConfig: {
        algorithm: 'hybrid',
        weights: {
          categoryMatch: 0.15,
          priceRange: 0.08,
          shopMatch: 0.1,
          tagSimilarity: 0.07,
          viewHistory: 0.12,
          likedProducts: 0.1,
          purchaseHistory: 0.08,
          searchHistory: 0.05,
          trending: 0.06,
          newProducts: 0.04,
          popularProducts: 0.05,
          featured: 0.04,
          lotteryEnabled: 0.03,
          discountPercentage: 0.03,
        },
        maxRecommendations: 12,
        diversityThreshold: 0.6,
        recencyBoost: 7,
        excludeViewedRecently: true,
        excludePurchased: false,
      },
    }));
    setHasUnsavedChanges(true);
    toast.info(t('admin.recommendations.resetToDefaults'));
  };

  const totalWeight = useMemo(() => {
    return Object.values(settings.globalConfig.weights).reduce(
      (sum, weight) => sum + weight,
      0
    );
  }, [settings.globalConfig.weights]);

  if (!mounted || loading) {
    return (
      <div className='flex items-center justify-center min-h-screen'>
        <div className='animate-spin rounded-full h-32 w-32 border-b-2 border-orange-500'></div>
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  return (
    <div className='min-h-screen bg-gray-50 dark:bg-gray-900'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header */}
        <div className='mb-8'>
          <div className='flex items-center gap-4 mb-4'>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => router.back()}
              className='flex items-center gap-2'
            >
              <ArrowLeft className='h-4 w-4' />
              {t('common.back')}
            </Button>
          </div>

          <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
            <div>
              <h1 className='text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3'>
                <Brain className='h-8 w-8 text-orange-500' />
                {t('admin.recommendations.title')}
              </h1>
              <p className='text-gray-600 dark:text-gray-400 mt-1'>
                {t('admin.recommendations.description')}
              </p>
            </div>

            <div className='flex items-center gap-3'>
              {hasUnsavedChanges && (
                <Badge
                  variant='outline'
                  className='text-orange-600 border-orange-600'
                >
                  {t('admin.recommendations.unsavedChanges')}
                </Badge>
              )}
              <Button
                variant='outline'
                onClick={handleResetToDefaults}
                className='flex items-center gap-2'
              >
                <RotateCcw className='h-4 w-4' />
                {t('admin.recommendations.resetDefaults')}
              </Button>
              <Button
                onClick={handleSaveSettings}
                disabled={isLoading || !hasUnsavedChanges}
                className='flex items-center gap-2'
              >
                <Save className='h-4 w-4' />
                {isLoading ? t('common.saving') : t('common.saveChanges')}
              </Button>
            </div>
          </div>
        </div>

        <Tabs value='analytics' onValueChange={() => {}} className='space-y-6'>
          <TabsList className='grid w-full grid-cols-4'>
            <TabsTrigger value='analytics'>
              <BarChart3 className='h-4 w-4 mr-2' />
              {t('admin.recommendations.analytics')}
            </TabsTrigger>
            <TabsTrigger value='algorithms'>
              <Brain className='h-4 w-4 mr-2' />
              {t('admin.recommendations.algorithms')}
            </TabsTrigger>
            <TabsTrigger value='weights'>
              <Target className='h-4 w-4 mr-2' />
              {t('admin.recommendations.weights')}
            </TabsTrigger>
            <TabsTrigger value='settings'>
              <Settings className='h-4 w-4 mr-2' />
              {t('admin.recommendations.settings')}
            </TabsTrigger>
          </TabsList>

          {/* Analytics Tab */}
          <TabsContent value='analytics' className='space-y-6'>
            {/* Stats Cards */}
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'>
              <Card>
                <CardContent className='p-6'>
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                        {t('admin.recommendations.totalRecommendations')}
                      </p>
                      <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                        {stats.totalRecommendations.toLocaleString()}
                      </p>
                    </div>
                    <Eye className='h-8 w-8 text-blue-500' />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className='p-6'>
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                        {t('admin.recommendations.clickThroughRate')}
                      </p>
                      <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                        {stats.clickThroughRate}%
                      </p>
                    </div>
                    <ThumbsUp className='h-8 w-8 text-green-500' />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className='p-6'>
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                        {t('admin.recommendations.conversionRate')}
                      </p>
                      <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                        {stats.conversionRate}%
                      </p>
                    </div>
                    <ShoppingCart className='h-8 w-8 text-orange-500' />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className='p-6'>
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                        {t('admin.recommendations.activeAlgorithm')}
                      </p>
                      <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                        {settings.globalConfig.algorithm}
                      </p>
                    </div>
                    <Brain className='h-8 w-8 text-purple-500' />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Algorithm Performance */}
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-2'>
                  <TrendingUp className='h-5 w-5' />
                  {t('admin.recommendations.algorithmPerformance')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>
                        {t('admin.recommendations.algorithm')}
                      </TableHead>
                      <TableHead>{t('admin.recommendations.ctr')}</TableHead>
                      <TableHead>
                        {t('admin.recommendations.conversions')}
                      </TableHead>
                      <TableHead>
                        {t('admin.recommendations.satisfaction')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.algorithmPerformance.map(perf => (
                      <TableRow key={perf.algorithm}>
                        <TableCell className='font-medium'>
                          {perf.algorithm}
                        </TableCell>
                        <TableCell>{perf.ctr}%</TableCell>
                        <TableCell>{perf.conversions}</TableCell>
                        <TableCell>
                          <div className='flex items-center gap-2'>
                            <div className='flex'>
                              {[...Array(5)].map((_, i) => (
                                <span
                                  key={i}
                                  className={`text-sm ${
                                    i < Math.floor(perf.userSatisfaction)
                                      ? 'text-yellow-400'
                                      : 'text-gray-300'
                                  }`}
                                >
                                  ★
                                </span>
                              ))}
                            </div>
                            <span className='text-sm text-gray-600'>
                              {perf.userSatisfaction.toFixed(1)}
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Algorithms Tab */}
          <TabsContent value='algorithms' className='space-y-6'>
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-2'>
                  <Brain className='h-5 w-5' />
                  {t('admin.recommendations.algorithmSelection')}
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-6'>
                <div>
                  <Label htmlFor='algorithm'>
                    {t('admin.recommendations.currentAlgorithm')}
                  </Label>
                  <Select
                    value={settings.globalConfig.algorithm}
                    onValueChange={(value: unknown) =>
                      handleConfigChange('algorithm', value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='hybrid'>
                        🧠 {t('admin.recommendations.hybrid')} -{' '}
                        {t('admin.recommendations.hybridDesc')}
                      </SelectItem>
                      <SelectItem value='collaborative'>
                        👥 {t('admin.recommendations.collaborative')} -{' '}
                        {t('admin.recommendations.collaborativeDesc')}
                      </SelectItem>
                      <SelectItem value='content_based'>
                        📊 {t('admin.recommendations.contentBased')} -{' '}
                        {t('admin.recommendations.contentBasedDesc')}
                      </SelectItem>
                      <SelectItem value='trending'>
                        🔥 {t('admin.recommendations.trending')} -{' '}
                        {t('admin.recommendations.trendingDesc')}
                      </SelectItem>
                      <SelectItem value='admin_curated'>
                        ⭐ {t('admin.recommendations.adminCurated')} -{' '}
                        {t('admin.recommendations.adminCuratedDesc')}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                  <div>
                    <Label htmlFor='maxRecommendations'>
                      {t('admin.recommendations.maxRecommendations')}
                    </Label>
                    <Input
                      id='maxRecommendations'
                      type='number'
                      min='1'
                      max='50'
                      value={settings.globalConfig.maxRecommendations}
                      onChange={e =>
                        handleConfigChange(
                          'maxRecommendations',
                          parseInt(e.target.value)
                        )
                      }
                    />
                  </div>

                  <div>
                    <Label htmlFor='recencyBoost'>
                      {t('admin.recommendations.recencyBoost')}
                    </Label>
                    <Input
                      id='recencyBoost'
                      type='number'
                      min='1'
                      max='30'
                      value={settings.globalConfig.recencyBoost}
                      onChange={e =>
                        handleConfigChange(
                          'recencyBoost',
                          parseInt(e.target.value)
                        )
                      }
                    />
                    <p className='text-xs text-gray-500 mt-1'>
                      {t('admin.recommendations.recencyBoostDesc')}
                    </p>
                  </div>
                </div>

                <div>
                  <Label htmlFor='diversityThreshold'>
                    {t('admin.recommendations.diversityThreshold')}
                  </Label>
                  <div className='mt-2'>
                    <Slider
                      value={[settings.globalConfig.diversityThreshold * 100]}
                      onValueChange={value =>
                        handleConfigChange('diversityThreshold', value[0] / 100)
                      }
                      max={100}
                      step={5}
                      className='w-full'
                    />
                    <div className='flex justify-between text-xs text-gray-500 mt-1'>
                      <span>{t('admin.recommendations.lessDiverse')}</span>
                      <span>
                        {(
                          settings.globalConfig.diversityThreshold * 100
                        ).toFixed(0)}
                        %
                      </span>
                      <span>{t('admin.recommendations.moreDiverse')}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Weights Tab */}
          <TabsContent value='weights' className='space-y-6'>
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-2'>
                  <Target className='h-5 w-5' />
                  {t('admin.recommendations.algorithmWeights')}
                  <Badge
                    variant={
                      totalWeight > 1.05 || totalWeight < 0.95
                        ? 'destructive'
                        : 'secondary'
                    }
                  >
                    {t('admin.recommendations.total')}:{' '}
                    {(totalWeight * 100).toFixed(1)}%
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
                  {/* Content-based factors */}
                  <div className='space-y-4'>
                    <h3 className='font-semibold text-sm text-blue-600 dark:text-blue-400 uppercase tracking-wide'>
                      📊 {t('admin.recommendations.contentBased')}
                    </h3>

                    {Object.entries({
                      categoryMatch: t('admin.recommendations.categoryMatch'),
                      priceRange: t('admin.recommendations.priceRange'),
                      shopMatch: t('admin.recommendations.shopMatch'),
                      tagSimilarity: t('admin.recommendations.tagSimilarity'),
                    }).map(([key, label]) => (
                      <div key={key}>
                        <div className='flex justify-between items-center mb-2'>
                          <Label className='text-sm'>{label}</Label>
                          <span className='text-sm font-medium'>
                            {(
                              settings.globalConfig.weights[
                                key as keyof RecommendationWeights
                              ] * 100
                            ).toFixed(1)}
                            %
                          </span>
                        </div>
                        <Slider
                          value={[
                            settings.globalConfig.weights[
                              key as keyof RecommendationWeights
                            ] * 100,
                          ]}
                          onValueChange={value =>
                            handleWeightChange(
                              key as keyof RecommendationWeights,
                              value[0]
                            )
                          }
                          max={50}
                          step={0.5}
                          className='w-full'
                        />
                      </div>
                    ))}
                  </div>

                  {/* Behavioral factors */}
                  <div className='space-y-4'>
                    <h3 className='font-semibold text-sm text-green-600 dark:text-green-400 uppercase tracking-wide'>
                      👤 {t('admin.recommendations.behavioral')}
                    </h3>

                    {Object.entries({
                      viewHistory: t('admin.recommendations.viewHistory'),
                      likedProducts: t('admin.recommendations.likedProducts'),
                      purchaseHistory: t(
                        'admin.recommendations.purchaseHistory'
                      ),
                      searchHistory: t('admin.recommendations.searchHistory'),
                    }).map(([key, label]) => (
                      <div key={key}>
                        <div className='flex justify-between items-center mb-2'>
                          <Label className='text-sm'>{label}</Label>
                          <span className='text-sm font-medium'>
                            {(
                              settings.globalConfig.weights[
                                key as keyof RecommendationWeights
                              ] * 100
                            ).toFixed(1)}
                            %
                          </span>
                        </div>
                        <Slider
                          value={[
                            settings.globalConfig.weights[
                              key as keyof RecommendationWeights
                            ] * 100,
                          ]}
                          onValueChange={value =>
                            handleWeightChange(
                              key as keyof RecommendationWeights,
                              value[0]
                            )
                          }
                          max={30}
                          step={0.5}
                          className='w-full'
                        />
                      </div>
                    ))}
                  </div>

                  {/* Social & Business factors */}
                  <div className='space-y-4'>
                    <h3 className='font-semibold text-sm text-orange-600 dark:text-orange-400 uppercase tracking-wide'>
                      🔥 {t('admin.recommendations.socialBusiness')}
                    </h3>

                    {Object.entries({
                      trending: t('admin.recommendations.trending'),
                      newProducts: t('admin.recommendations.newProducts'),
                      popularProducts: t(
                        'admin.recommendations.popularProducts'
                      ),
                      featured: t('admin.recommendations.featured'),
                      lotteryEnabled: t('admin.recommendations.lotteryEnabled'),
                      discountPercentage: t(
                        'admin.recommendations.discountPercentage'
                      ),
                    }).map(([key, label]) => (
                      <div key={key}>
                        <div className='flex justify-between items-center mb-2'>
                          <Label className='text-sm'>{label}</Label>
                          <span className='text-sm font-medium'>
                            {(
                              settings.globalConfig.weights[
                                key as keyof RecommendationWeights
                              ] * 100
                            ).toFixed(1)}
                            %
                          </span>
                        </div>
                        <Slider
                          value={[
                            settings.globalConfig.weights[
                              key as keyof RecommendationWeights
                            ] * 100,
                          ]}
                          onValueChange={value =>
                            handleWeightChange(
                              key as keyof RecommendationWeights,
                              value[0]
                            )
                          }
                          max={20}
                          step={0.5}
                          className='w-full'
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {(totalWeight > 1.05 || totalWeight < 0.95) && (
                  <div className='mt-6 p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg'>
                    <p className='text-sm text-orange-800 dark:text-orange-200'>
                      ⚠️ {t('admin.recommendations.weightWarning')}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value='settings' className='space-y-6'>
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-2'>
                  <Settings className='h-5 w-5' />
                  {t('admin.recommendations.generalSettings')}
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-6'>
                <div className='flex items-center justify-between'>
                  <div>
                    <Label
                      htmlFor='isEnabled'
                      className='text-base font-medium'
                    >
                      {t('admin.recommendations.enableRecommendations')}
                    </Label>
                    <p className='text-sm text-gray-600 dark:text-gray-400'>
                      {t('admin.recommendations.enableRecommendationsDesc')}
                    </p>
                  </div>
                  <Switch
                    id='isEnabled'
                    checked={settings.isEnabled}
                    onCheckedChange={checked =>
                      setSettings(prev => ({ ...prev, isEnabled: checked }))
                    }
                  />
                </div>

                <div className='flex items-center justify-between'>
                  <div>
                    <Label htmlFor='testMode' className='text-base font-medium'>
                      {t('admin.recommendations.testMode')}
                    </Label>
                    <p className='text-sm text-gray-600 dark:text-gray-400'>
                      {t('admin.recommendations.testModeDesc')}
                    </p>
                  </div>
                  <Switch
                    id='testMode'
                    checked={settings.testMode}
                    onCheckedChange={checked =>
                      setSettings(prev => ({ ...prev, testMode: checked }))
                    }
                  />
                </div>

                <div className='flex items-center justify-between'>
                  <div>
                    <Label
                      htmlFor='excludeViewedRecently'
                      className='text-base font-medium'
                    >
                      {t('admin.recommendations.excludeViewedRecently')}
                    </Label>
                    <p className='text-sm text-gray-600 dark:text-gray-400'>
                      {t('admin.recommendations.excludeViewedRecentlyDesc')}
                    </p>
                  </div>
                  <Switch
                    id='excludeViewedRecently'
                    checked={settings.globalConfig.excludeViewedRecently}
                    onCheckedChange={checked =>
                      handleConfigChange('excludeViewedRecently', checked)
                    }
                  />
                </div>

                <div className='flex items-center justify-between'>
                  <div>
                    <Label
                      htmlFor='excludePurchased'
                      className='text-base font-medium'
                    >
                      {t('admin.recommendations.excludePurchased')}
                    </Label>
                    <p className='text-sm text-gray-600 dark:text-gray-400'>
                      {t('admin.recommendations.excludePurchasedDesc')}
                    </p>
                  </div>
                  <Switch
                    id='excludePurchased'
                    checked={settings.globalConfig.excludePurchased}
                    onCheckedChange={checked =>
                      handleConfigChange('excludePurchased', checked)
                    }
                  />
                </div>
              </CardContent>
            </Card>

            {/* Test Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-2'>
                  <Play className='h-5 w-5' />
                  {t('admin.recommendations.testRecommendations')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className='space-y-4'>
                  <div>
                    <Label htmlFor='testUserId'>
                      {t('admin.recommendations.testUserId')}
                    </Label>
                    <Input
                      id='testUserId'
                      placeholder={t('admin.recommendations.enterUserId')}
                    />
                  </div>

                  <Button className='flex items-center gap-2'>
                    <Play className='h-4 w-4' />
                    {t('admin.recommendations.runTest')}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
