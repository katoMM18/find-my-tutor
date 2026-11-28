import { sitemapTeachersService } from '@/features/discovery/service/teacher-discovery.service';
import { SITE_URL } from '@/shared/const/seo.const';
import { ALL_SUBJECTS } from '@/shared/const/subjects.const';

import type { MetadataRoute } from 'next';

// Rebuilt hourly so new tutors reach Google without a redeploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/teachers`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/match`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
  ];
  const subjectPages: MetadataRoute.Sitemap = ALL_SUBJECTS.map((subject) => ({
    url: `${SITE_URL}/teachers?subject=${encodeURIComponent(subject)}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.8,
  }));

  // The database can be unreachable at build time; the static pages still ship.
  const teachers = await sitemapTeachersService()
    .then((result) => (Array.isArray(result.data) ? result.data : []))
    .catch(() => []);
  const teacherPages: MetadataRoute.Sitemap = teachers.map((teacher) => ({
    url: `${SITE_URL}/teachers/${teacher.id}`,
    lastModified: teacher.updatedAt ?? now,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  return [...staticPages, ...subjectPages, ...teacherPages];
}
