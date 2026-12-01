import type {
    BookingStatus as PrismaBookingStatus,
    UserType as PrismaUserType,
} from '@prisma/client';

// Client-safe copies of Prisma enums. Importing the enums as values from
// '@prisma/client' in a 'use client' component ships Prisma's browser shim to
// every page. The `satisfies` clauses fail to compile if the Prisma enum
// gains or loses a value, so these cannot drift.

export const UserType = {
    student: 'student',
    instructor: 'instructor',
    admin: 'admin',
} as const satisfies { [K in PrismaUserType]: K };
export type UserType = PrismaUserType;

export const BookingStatus = {
    pending: 'pending',
    confirmed: 'confirmed',
    cancelled: 'cancelled',
    completed: 'completed',
    no_show: 'no_show',
} as const satisfies { [K in PrismaBookingStatus]: K };
export type BookingStatus = PrismaBookingStatus;
