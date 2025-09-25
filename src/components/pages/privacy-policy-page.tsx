'use client';

import React from 'react';
import {
    AlertTriangle,
    CheckCircle,
    Clock,
    CreditCard,
    Database,
    Eye,
    FileText,
    Globe,
    Lock,
    Settings,
    Shield,
    User
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useTranslation } from 'react-i18next';

interface PrivacyPolicyPageClientProps {
    locale: string;
}

export function PrivacyPolicyPageClient({ locale }: PrivacyPolicyPageClientProps) {
    const { theme } = useTheme();
    const { t, i18n } = useTranslation();
    const isDark = theme === 'dark';

    // Ensure the correct locale is set
    React.useEffect(() => {
        if (i18n.language !== locale) {
            i18n.changeLanguage(locale);
        }
    }, [locale, i18n]);

    const dataTypes = [
        {
            icon: User,
            title: t('privacy.dataTypes.personal.title'),
            description: t('privacy.dataTypes.personal.description'),
            examples: [
                t('privacy.dataTypes.personal.examples.name'),
                t('privacy.dataTypes.personal.examples.email'),
                t('privacy.dataTypes.personal.examples.phone'),
                t('privacy.dataTypes.personal.examples.address')
            ]
        },
        {
            icon: CreditCard,
            title: t('privacy.dataTypes.financial.title'),
            description: t('privacy.dataTypes.financial.description'),
            examples: [
                t('privacy.dataTypes.financial.examples.payment'),
                t('privacy.dataTypes.financial.examples.transaction'),
                t('privacy.dataTypes.financial.examples.bank'),
                t('privacy.dataTypes.financial.examples.winnings')
            ]
        },
        {
            icon: Globe,
            title: t('privacy.dataTypes.technical.title'),
            description: t('privacy.dataTypes.technical.description'),
            examples: [
                t('privacy.dataTypes.technical.examples.ip'),
                t('privacy.dataTypes.technical.examples.device'),
                t('privacy.dataTypes.technical.examples.browser'),
                t('privacy.dataTypes.technical.examples.location')
            ]
        },
        {
            icon: Database,
            title: t('privacy.dataTypes.usage.title'),
            description: t('privacy.dataTypes.usage.description'),
            examples: [
                t('privacy.dataTypes.usage.examples.games'),
                t('privacy.dataTypes.usage.examples.preferences'),
                t('privacy.dataTypes.usage.examples.interactions'),
                t('privacy.dataTypes.usage.examples.analytics')
            ]
        }
    ];

    const rights = [
        {
            icon: Eye,
            title: t('privacy.rights.access.title'),
            description: t('privacy.rights.access.description')
        },
        {
            icon: Settings,
            title: t('privacy.rights.rectification.title'),
            description: t('privacy.rights.rectification.description')
        },
        {
            icon: FileText,
            title: t('privacy.rights.portability.title'),
            description: t('privacy.rights.portability.description')
        },
        {
            icon: Lock,
            title: t('privacy.rights.erasure.title'),
            description: t('privacy.rights.erasure.description')
        }
    ];

    const securityMeasures = [
        {
            icon: Shield,
            title: t('privacy.security.encryption.title'),
            description: t('privacy.security.encryption.description')
        },
        {
            icon: Lock,
            title: t('privacy.security.access.title'),
            description: t('privacy.security.access.description')
        },
        {
            icon: Database,
            title: t('privacy.security.storage.title'),
            description: t('privacy.security.storage.description')
        },
        {
            icon: AlertTriangle,
            title: t('privacy.security.breach.title'),
            description: t('privacy.security.breach.description')
        }
    ];

    return (
        <div className={`min-h-screen ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            {/* Hero Section */}
            <section className={`py-20 ${isDark ? 'bg-gradient-to-br from-gray-900 via-black to-gray-900' : 'bg-gradient-to-br from-orange-50 via-white to-red-50'}`}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center">
                        <div className={`w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center ${isDark ? 'bg-orange-500/20' : 'bg-orange-100'}`}>
                            <Shield className={`w-10 h-10 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
                        </div>
                        <h1 className={`text-4xl md:text-6xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {t('privacy.hero.title')}
                        </h1>
                        <p className={`text-xl md:text-2xl mb-8 max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                            {t('privacy.hero.subtitle')}
                        </p>
                        <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${isDark ? 'bg-orange-500/20 text-orange-300' : 'bg-orange-100 text-orange-700'}`}>
                            <Clock className="w-4 h-4 mr-2" />
                            {t('privacy.hero.lastUpdated')}
                        </div>
                    </div>
                </div>
            </section>

            {/* Introduction Section */}
            <section className="py-16">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className={`p-8 rounded-2xl ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                        <h2 className={`text-2xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {t('privacy.introduction.title')}
                        </h2>
                        <div className={`space-y-4 text-lg ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                            <p>{t('privacy.introduction.paragraph1')}</p>
                            <p>{t('privacy.introduction.paragraph2')}</p>
                            <p>{t('privacy.introduction.paragraph3')}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Data Collection Section */}
            <section className={`py-16 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-12">
                        <h2 className={`text-3xl md:text-4xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {t('privacy.dataCollection.title')}
                        </h2>
                        <p className={`text-lg max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                            {t('privacy.dataCollection.subtitle')}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {dataTypes.map((type, index) => (
                            <div key={index} className={`p-6 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'} border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
                                <div className="flex items-start space-x-4">
                                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${isDark ? 'bg-orange-500/20' : 'bg-orange-100'}`}>
                                        <type.icon className={`w-6 h-6 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className={`text-xl font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                            {type.title}
                                        </h3>
                                        <p className={`text-sm mb-4 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                            {type.description}
                                        </p>
                                        <div className="space-y-1">
                                            {type.examples.map((example, exampleIndex) => (
                                                <div key={exampleIndex} className="flex items-center space-x-2">
                                                    <CheckCircle className={`w-4 h-4 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
                                                    <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                                        {example}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* How We Use Data Section */}
            <section className="py-16">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className={`p-8 rounded-2xl ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                        <h2 className={`text-2xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {t('privacy.dataUsage.title')}
                        </h2>
                        <div className="space-y-6">
                            <div className="flex items-start space-x-4">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isDark ? 'bg-green-500/20' : 'bg-green-100'}`}>
                                    <CheckCircle className={`w-5 h-5 ${isDark ? 'text-green-400' : 'text-green-600'}`} />
                                </div>
                                <div>
                                    <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                        {t('privacy.dataUsage.service.title')}
                                    </h3>
                                    <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                        {t('privacy.dataUsage.service.description')}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start space-x-4">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isDark ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
                                    <CheckCircle className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                                </div>
                                <div>
                                    <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                        {t('privacy.dataUsage.communication.title')}
                                    </h3>
                                    <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                        {t('privacy.dataUsage.communication.description')}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start space-x-4">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isDark ? 'bg-purple-500/20' : 'bg-purple-100'}`}>
                                    <CheckCircle className={`w-5 h-5 ${isDark ? 'text-purple-400' : 'text-purple-600'}`} />
                                </div>
                                <div>
                                    <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                        {t('privacy.dataUsage.improvement.title')}
                                    </h3>
                                    <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                        {t('privacy.dataUsage.improvement.description')}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start space-x-4">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isDark ? 'bg-yellow-500/20' : 'bg-yellow-100'}`}>
                                    <CheckCircle className={`w-5 h-5 ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`} />
                                </div>
                                <div>
                                    <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                        {t('privacy.dataUsage.legal.title')}
                                    </h3>
                                    <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                        {t('privacy.dataUsage.legal.description')}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Your Rights Section */}
            <section className={`py-16 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-12">
                        <h2 className={`text-3xl md:text-4xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {t('privacy.rights.title')}
                        </h2>
                        <p className={`text-lg max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                            {t('privacy.rights.subtitle')}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {rights.map((right, index) => (
                            <div key={index} className={`p-6 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'} border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
                                <div className="flex items-start space-x-4">
                                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${isDark ? 'bg-orange-500/20' : 'bg-orange-100'}`}>
                                        <right.icon className={`w-6 h-6 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
                                    </div>
                                    <div>
                                        <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                            {right.title}
                                        </h3>
                                        <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                            {right.description}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Security Measures Section */}
            <section className="py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-12">
                        <h2 className={`text-3xl md:text-4xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {t('privacy.security.title')}
                        </h2>
                        <p className={`text-lg max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                            {t('privacy.security.subtitle')}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {securityMeasures.map((measure, index) => (
                            <div key={index} className={`p-6 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                                <div className="flex items-start space-x-4">
                                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${isDark ? 'bg-green-500/20' : 'bg-green-100'}`}>
                                        <measure.icon className={`w-6 h-6 ${isDark ? 'text-green-400' : 'text-green-600'}`} />
                                    </div>
                                    <div>
                                        <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                            {measure.title}
                                        </h3>
                                        <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                            {measure.description}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Contact Section */}
            <section className={`py-16 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className={`p-8 rounded-2xl text-center ${isDark ? 'bg-gray-700' : 'bg-gray-50'} border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
                        <h2 className={`text-2xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {t('privacy.contact.title')}
                        </h2>
                        <p className={`text-lg mb-8 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                            {t('privacy.contact.description')}
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <button className={`px-6 py-3 rounded-lg font-semibold transition-all duration-200 ${isDark ? 'bg-orange-500 text-white hover:bg-orange-600' : 'bg-orange-600 text-white hover:bg-orange-700'}`}>
                                {t('privacy.contact.contactUs')}
                            </button>
                            <button className={`px-6 py-3 rounded-lg font-semibold border-2 transition-all duration-200 ${isDark ? 'border-orange-500 text-orange-400 hover:bg-orange-500 hover:text-white' : 'border-orange-600 text-orange-600 hover:bg-orange-600 hover:text-white'}`}>
                                {t('privacy.contact.download')}
                            </button>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
