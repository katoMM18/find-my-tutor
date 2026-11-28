import { Bricolage_Grotesque, Geist_Mono, Noto_Sans_Georgian } from 'next/font/google';
import { type ReactNode } from 'react';

import { APP_NAME, APP_THEME_COLOR, APP_THEME_COLOR_DARK } from '@/shared/const/app.const';
import { GOOGLE_SITE_VERIFICATION, SEO_KEYWORDS_EN, SEO_KEYWORDS_KA, SITE_URL } from '@/shared/const/seo.const';
import { I18nProvider } from '@/shared/providers/i18n-provider';
import { ThemeProvider } from '@/shared/providers/theme-provider';
import { getServerI18n } from '@/shared/utils/server-i18n';

import type { Metadata, Viewport } from 'next';

import './globals.css';

const bricolage = Bricolage_Grotesque({
  variable: '--font-bricolage',
  subsets: ['latin'],
  axes: ['opsz'],
});

const notoSansGeorgian = Noto_Sans_Georgian({
  variable: '--font-georgian',
  subsets: ['georgian'],
  weight: ['400', '500', '600', '700'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getServerI18n();
  return {
    metadataBase: new URL(SITE_URL),
    title: t.meta.siteTitle,
    description: t.meta.siteDescription,
    keywords: locale === 'ka' ? [...SEO_KEYWORDS_KA, ...SEO_KEYWORDS_EN] : [...SEO_KEYWORDS_EN, ...SEO_KEYWORDS_KA],
    verification: { google: GOOGLE_SITE_VERIFICATION },
    openGraph: {
      siteName: APP_NAME,
      title: t.meta.siteTitle,
      description: t.meta.siteDescription,
      type: 'website',
      locale: locale === 'ka' ? 'ka_GE' : 'en_US',
    },
    appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: 'default' },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: APP_THEME_COLOR },
    { media: '(prefers-color-scheme: dark)', color: APP_THEME_COLOR_DARK },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale } = await getServerI18n();

  return (
    <html
      lang={locale}
      className={`${bricolage.variable} ${notoSansGeorgian.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <I18nProvider locale={locale}>
          <ThemeProvider>
            {children}
          </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
