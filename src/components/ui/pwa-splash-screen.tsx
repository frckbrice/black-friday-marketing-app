'use client';

import { Gamepad2, Sparkles, Trophy, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface PWASplashScreenProps {
    isVisible: boolean;
    onComplete: () => void;
}

export function PWASplashScreen({ isVisible, onComplete }: PWASplashScreenProps) {
    const { t } = useTranslation();
    const [progress, setProgress] = useState(0);
    const [currentStep, setCurrentStep] = useState(0);
    const [isAnimating, setIsAnimating] = useState(false);

    // Safety check: Don't render in development
    if (process.env.NODE_ENV !== 'production') {
        return null;
    }

    const steps = [
        { icon: Gamepad2, text: t('pwa.loading.initializing'), duration: 800 },
        { icon: Sparkles, text: t('pwa.loading.loadingGames'), duration: 1000 },
        { icon: Trophy, text: t('pwa.loading.preparingRewards'), duration: 800 },
        { icon: Zap, text: t('pwa.loading.ready'), duration: 600 },
    ];

    useEffect(() => {
        if (!isVisible) {
            return;
        }

        const startAnimation = () => {
            setIsAnimating(true);
        let currentProgress = 0;
        let stepIndex = 0;

        const progressInterval = setInterval(() => {
            currentProgress += 2;
            setProgress(Math.min(currentProgress, 100));

            if (currentProgress >= 100) {
                clearInterval(progressInterval);
                setTimeout(() => {
                    setIsAnimating(false);
                    onComplete();
                }, 500);
            }
        }, 30);

        const stepInterval = setInterval(() => {
            if (stepIndex < steps.length - 1) {
                stepIndex++;
                setCurrentStep(stepIndex);
            } else {
                clearInterval(stepInterval);
            }
        }, 600);

        return () => {
            clearInterval(progressInterval);
            clearInterval(stepInterval);
        };
        };
    }, [isVisible, onComplete, steps.length]);

    if (!isVisible) return null;

    const CurrentIcon = steps[currentStep]?.icon || Gamepad2;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-gray-900 via-black to-gray-900">
            {/* Animated background */}
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute -top-40 -right-40 w-80 h-80 bg-orange-500/20 rounded-full blur-3xl animate-pulse" />
                <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-red-500/20 rounded-full blur-3xl animate-pulse delay-1000" />
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-yellow-500/10 rounded-full blur-3xl animate-pulse delay-500" />
            </div>

            {/* Main content */}
            <div className="relative z-10 text-center max-w-md mx-auto px-6">
                {/* App Logo */}
                <div className="mb-8">
                    <div className="relative mx-auto w-24 h-24 mb-4">
                        <div className="absolute inset-0 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl transform rotate-12 animate-pulse" />
                        <div className="absolute inset-2 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center">
                            <Gamepad2 className="w-12 h-12 text-white" />
                        </div>
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">
                        {t('pwa.appName')}
                    </h1>
                    <p className="text-gray-300 text-sm">
                        {t('pwa.tagline')}
                    </p>
                </div>

                {/* Loading animation */}
                <div className="mb-8">
                    <div className="flex items-center justify-center mb-4">
                        <div className="relative">
                            <CurrentIcon
                                className={`w-8 h-8 text-orange-500 transition-all duration-500 ${isAnimating ? 'animate-bounce' : ''
                                    }`}
                            />
                            <div className="absolute inset-0 bg-orange-500/20 rounded-full animate-ping" />
                        </div>
                    </div>

                    <p className="text-gray-300 text-sm mb-4 animate-pulse">
                        {steps[currentStep]?.text || t('pwa.loading.initializing')}
                    </p>

                    {/* Progress bar */}
                    <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-orange-500 to-red-600 rounded-full transition-all duration-300 ease-out"
                            style={{ width: `${progress}%` }}
                        />
                    </div>

                    <div className="flex justify-between text-xs text-gray-400 mt-2">
                        <span>0%</span>
                        <span className="font-semibold text-orange-500">{progress}%</span>
                        <span>100%</span>
                    </div>
                </div>

                {/* Features preview */}
                <div className="grid grid-cols-2 gap-4 text-xs text-gray-400">
                    <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        <span>{t('pwa.features.realTime')}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse delay-200" />
                        <span>{t('pwa.features.secure')}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse delay-400" />
                        <span>{t('pwa.features.rewards')}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse delay-600" />
                        <span>{t('pwa.features.instant')}</span>
                    </div>
                </div>
            </div>

            {/* Loading dots */}
            <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2">
                <div className="flex space-x-2">
                    {[0, 1, 2].map((i) => (
                        <div
                            key={i}
                            className={`w-2 h-2 rounded-full bg-orange-500 animate-pulse ${i === currentStep % 3 ? 'opacity-100' : 'opacity-30'
                                }`}
                            style={{ animationDelay: `${i * 200}ms` }}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
