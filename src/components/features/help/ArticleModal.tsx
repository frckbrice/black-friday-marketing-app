'use client';

import { HelpArticle } from '@/types/help';
import { Clock, X } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';

interface ArticleModalProps {
  article: HelpArticle;
  isOpen: boolean;
  onClose: () => void;
}

export function ArticleModal({ article, isOpen, onClose }: ArticleModalProps) {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!mounted || !isOpen) return null;

  const isDark = theme === 'dark';

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm'
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl shadow-2xl ${
          isDark ? 'bg-gray-900' : 'bg-white'
        }`}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`sticky top-0 z-10 px-6 py-4 border-b ${
            isDark
              ? 'bg-gray-800 border-gray-700'
              : 'bg-gray-50 border-gray-200'
          }`}
        >
          <div className='flex items-start justify-between'>
            <div className='flex-1 pr-8'>
              <h2
                className={`text-2xl font-bold mb-2 ${
                  isDark ? 'text-white' : 'text-gray-900'
                }`}
              >
                {article.title}
              </h2>
              <div className='flex items-center gap-4 text-sm'>
                <span
                  className={`flex items-center gap-1 ${
                    isDark ? 'text-gray-400' : 'text-gray-600'
                  }`}
                >
                  <Clock className='w-4 h-4' />
                  {article.readTime}
                </span>
                <span
                  className={`${isDark ? 'text-gray-400' : 'text-gray-600'}`}
                >
                  Updated: {new Date(article.lastUpdated).toLocaleDateString()}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className={`p-2 rounded-full transition-colors ${
                isDark
                  ? 'hover:bg-gray-700 text-gray-400 hover:text-white'
                  : 'hover:bg-gray-200 text-gray-600 hover:text-gray-900'
              }`}
              aria-label='Close article'
            >
              <X className='w-6 h-6' />
            </button>
          </div>
        </div>

        {/* Content */}
        <div
          className={`overflow-y-auto max-h-[calc(90vh-120px)] px-6 py-6 ${
            isDark ? 'text-gray-300' : 'text-gray-700'
          }`}
        >
          <div
            className='prose prose-lg max-w-none dark:prose-invert'
            style={{
              color: isDark ? '#d1d5db' : '#374151',
            }}
          >
            {/* Render markdown content as formatted HTML */}
            <div
              dangerouslySetInnerHTML={{
                __html: article.content
                  .split('\n')
                  .map(line => {
                    // Convert markdown-style headings
                    if (line.startsWith('# ')) {
                      return `<h1 class="text-3xl font-bold mt-8 mb-4 ${isDark ? 'text-white' : 'text-gray-900'}">${line.substring(2)}</h1>`;
                    }
                    if (line.startsWith('## ')) {
                      return `<h2 class="text-2xl font-bold mt-6 mb-3 ${isDark ? 'text-white' : 'text-gray-900'}">${line.substring(3)}</h2>`;
                    }
                    if (line.startsWith('### ')) {
                      return `<h3 class="text-xl font-semibold mt-4 mb-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}">${line.substring(4)}</h3>`;
                    }
                    // Bold text
                    if (line.includes('**')) {
                      line = line.replace(
                        /\*\*(.*?)\*\*/g,
                        `<strong class="font-semibold ${isDark ? 'text-white' : 'text-gray-900'}">$1</strong>`
                      );
                    }
                    // Lists
                    if (line.trim().match(/^[-*]\s/)) {
                      return `<li class="ml-4 mb-2">${line.substring(2)}</li>`;
                    }
                    if (line.trim().match(/^\d+\.\s/)) {
                      const content = line.substring(line.indexOf('.') + 2);
                      return `<li class="ml-4 mb-2">${content}</li>`;
                    }
                    // Checkmarks
                    if (
                      line.includes('✅') ||
                      line.includes('❌') ||
                      line.includes('⚠️')
                    ) {
                      return `<p class="mb-2">${line}</p>`;
                    }
                    // Regular paragraphs
                    if (line.trim() && !line.startsWith('#')) {
                      return `<p class="mb-4 leading-relaxed">${line}</p>`;
                    }
                    return line;
                  })
                  .join(''),
              }}
            />
          </div>
        </div>

        {/* Footer */}
        <div
          className={`sticky bottom-0 px-6 py-4 border-t ${
            isDark
              ? 'bg-gray-800 border-gray-700'
              : 'bg-gray-50 border-gray-200'
          }`}
        >
          <div className='flex items-center justify-between'>
            <p
              className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
            >
              Was this article helpful?
            </p>
            <div className='flex gap-2'>
              <button
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isDark
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-green-500 hover:bg-green-600 text-white'
                }`}
              >
                👍 Yes
              </button>
              <button
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isDark
                    ? 'bg-gray-700 hover:bg-gray-600 text-white'
                    : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                }`}
              >
                👎 No
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
