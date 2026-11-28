import { Suspense } from 'react';

import { TeacherDiscoveryPage } from '@/features/discovery/components/teacher-discovery-page';
import { Footer } from '@/shared/components/layout/footer';
import { Header } from '@/shared/components/layout/header';
import { APP_NAME } from '@/shared/const/app.const';
import { i18n } from '@/shared/lib/i18n';
import { getServerI18n } from '@/shared/utils/server-i18n';

import type { Metadata } from 'next';

type TeachersPageProps = { searchParams: Promise<{ subject?: string }> };

// "მათემატიკის რეპეტიტორები და მასწავლებლები | Find My Tutor": one search-friendly title per subject.
export async function generateMetadata({ searchParams }: TeachersPageProps): Promise<Metadata> {
  const [{ subject }, { t }] = await Promise.all([searchParams, getServerI18n()]);
  const subjectTitle = subject ? t.meta.subjectPageTitles[subject] : undefined;
  if (!subjectTitle) return { title: `${t.meta.teachersPageTitle} | ${APP_NAME}`, alternates: { canonical: '/teachers' } };

  const title = `${subjectTitle} | ${APP_NAME}`;
  const description = i18n.format(t.meta.subjectPageDescription, { title: subjectTitle });
  return {
    title,
    description,
    alternates: { canonical: `/teachers?subject=${encodeURIComponent(subject ?? '')}` },
    openGraph: { title, description },
  };
}

export default function TeachersPage() {
  return (
    <>
      <Header />
      <Suspense>
        <TeacherDiscoveryPage />
      </Suspense>
      <Footer />
    </>
  );
}
