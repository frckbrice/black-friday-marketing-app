'use client';

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { HelpCircle, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface FAQSectionProps {
    isDark: boolean;
}

export function FAQSection({ isDark }: FAQSectionProps) {
    const { t } = useTranslation();

    const faqs = [
        {
            id: 'how-to-play',
            question: t('help.faq.howToPlay.question'),
            answer: t('help.faq.howToPlay.answer')
        },
        {
            id: 'payment-methods',
            question: t('help.faq.paymentMethods.question'),
            answer: t('help.faq.paymentMethods.answer')
        },
        {
            id: 'prize-claim',
            question: t('help.faq.prizeClaim.question'),
            answer: t('help.faq.prizeClaim.answer')
        },
        {
            id: 'account-security',
            question: t('help.faq.accountSecurity.question'),
            answer: t('help.faq.accountSecurity.answer')
        },
        {
            id: 'game-rules',
            question: t('help.faq.gameRules.question'),
            answer: t('help.faq.gameRules.answer')
        },
        {
            id: 'technical-issues',
            question: t('help.faq.technicalIssues.question'),
            answer: t('help.faq.technicalIssues.answer')
        }
    ];

    return (
        <section className={`py-20 ${isDark ? 'bg-gray-900' : 'bg-white'}`}>
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="text-center mb-16">
                    <div className={`w-16 h-16 mx-auto mb-6 rounded-full flex items-center justify-center ${isDark ? 'bg-orange-500/20' : 'bg-orange-100'}`}>
                        <HelpCircle className={`w-8 h-8 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
                    </div>
                    <h2 className={`text-4xl md:text-5xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'} tracking-tight`}>
                        {t('help.faq.title')}
                    </h2>
                    <p className={`text-lg max-w-2xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'} font-normal leading-relaxed`}>
                        Everything you need to know about BlackFriday game platform
                    </p>
                </div>

                {/* FAQ Accordion */}
                <div className="max-w-3xl mx-auto">
                    <Accordion type="single" collapsible className="space-y-4">
                        {faqs.map((faq) => (
                            <AccordionItem
                                key={faq.id}
                                value={faq.id}
                                className={`rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'} transition-all duration-200 hover:shadow-lg`}
                            >
                                <AccordionTrigger
                                    className={`px-6 py-4 text-left font-semibold text-lg hover:no-underline ${isDark ? 'text-white hover:text-orange-400' : 'text-gray-900 hover:text-orange-600'} transition-colors duration-200 tracking-wide`}
                                >
                                    <span className="flex items-center space-x-3">
                                        <Plus className="w-5 h-5 flex-shrink-0" />
                                        <span>{faq.question}</span>
                                    </span>
                                </AccordionTrigger>
                                <AccordionContent className="px-6 pb-8 pt-4">
                                    <div className={`text-base leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-600'} font-normal tracking-wide`}>
                                        {faq.answer}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </div>

                {/* CTA */}
                <div className="text-center mt-12">
                    <p className={`text-lg mb-6 ${isDark ? 'text-gray-300' : 'text-gray-600'} font-normal leading-relaxed`}>
                        {t('help.faq.stillHaveQuestions')}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <button
                            className={`px-8 py-3 rounded-lg font-semibold transition-all duration-200 transform hover:scale-105 tracking-wide ${isDark
                                ? 'bg-orange-500 text-white hover:bg-orange-600 shadow-lg hover:shadow-xl'
                                : 'bg-orange-600 text-white hover:bg-orange-700 shadow-lg hover:shadow-xl'
                                }`}
                        >
                            {t('help.faq.contactSupport')}
                        </button>
                        <button
                            className={`px-8 py-3 rounded-lg font-semibold border-2 transition-all duration-200 transform hover:scale-105 tracking-wide ${isDark
                                ? 'border-orange-500 text-orange-400 hover:bg-orange-500 hover:text-white'
                                : 'border-orange-600 text-orange-600 hover:bg-orange-600 hover:text-white'
                                }`}
                        >
                            {t('help.faq.viewHelpCenter')}
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
