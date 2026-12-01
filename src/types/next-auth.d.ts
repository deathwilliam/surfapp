import { UserType } from '@prisma/client';
import type { DefaultSession } from 'next-auth';
import 'next-auth';
import 'next-auth/jwt';

declare module 'next-auth' {
    interface Session {
        user: {
            id: string;
            firstName: string;
            lastName: string;
            phone?: string | null;
            userType: UserType;
        } & DefaultSession['user'];
    }

    interface User {
        id: string;
        firstName: string;
        lastName: string;
        phone?: string | null;
        userType: UserType;
        emailVerified?: Date | null;
    }
}

declare module 'next-auth/jwt' {
    interface JWT {
        id: string;
        userType: UserType;
        firstName: string;
        lastName: string;
        phone?: string | null;
    }
}
