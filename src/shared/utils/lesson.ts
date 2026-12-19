import { LESSON_AREAS, LESSON_FORMATS, type LessonArea, type LessonFormat } from '@/shared/const/lesson.const';

export function isLessonFormat(value: string): value is LessonFormat {
  return (LESSON_FORMATS as readonly string[]).includes(value);
}

export function isLessonArea(value: string): value is LessonArea {
  return (LESSON_AREAS as readonly string[]).includes(value);
}

// "50-100" -> { minPrice: 50, maxPrice: 100 }; "300-" -> { minPrice: 300 }; anything else -> {}.
export function parsePriceRange(value: string | null | undefined): { minPrice?: number; maxPrice?: number } {
  const match = /^(\d+)-(\d*)$/.exec(value ?? '');
  if (!match) return {};
  const min = Number(match[1]);
  const max = match[2] ? Number(match[2]) : undefined;
  if (max !== undefined && max < min) return {};
  return { minPrice: min > 0 ? min : undefined, maxPrice: max };
}
