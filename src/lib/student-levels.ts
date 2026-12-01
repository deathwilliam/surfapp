import type { StudentLevel } from '@prisma/client';

// Spanish labels for StudentLevel. Order is the order shown in the UI.
export const STUDENT_LEVEL_LABELS: Record<StudentLevel, string> = {
    beginner: 'Principiante',
    intermediate: 'Intermedio',
    advanced: 'Avanzado',
};

export const STUDENT_LEVELS = Object.keys(STUDENT_LEVEL_LABELS) as StudentLevel[];

export function isStudentLevel(value: unknown): value is StudentLevel {
    return typeof value === 'string' && value in STUDENT_LEVEL_LABELS;
}
