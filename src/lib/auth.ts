import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import prisma from './prisma';
import { verifyPassword } from './password';
import { z } from 'zod';

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
    // Credentials are checked below; JWT sessions do not use a database adapter.
    session: { strategy: 'jwt' },
    pages: {
        signIn: '/login',
        signOut: '/',
        error: '/login',
    },
    providers: [
        Credentials({
            name: 'credentials',
            credentials: {
                email: { label: 'Email', type: 'email' },
                password: { label: 'Password', type: 'password' },
            },
            async authorize(credentials) {
                const parsedCredentials = loginSchema.safeParse(credentials);

                if (!parsedCredentials.success) {
                    return null;
                }

                const { email, password } = parsedCredentials.data;

                const user = await prisma.user.findUnique({
                    where: { email },
                    include: { instructorProfile: true },
                });

                if (!user || !user.passwordHash || user.deletedAt) {
                    return null;
                }

                const isValid = await verifyPassword(password, user.passwordHash);

                if (!isValid) {
                    return null;
                }

                return {
                    id: user.id,
                    email: user.email,
                    name: `${user.firstName} ${user.lastName}`,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    phone: user.phone,
                    userType: user.userType,
                    image: user.profileImageUrl,
                    emailVerified: user.emailVerified,
                };
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id;
                token.userType = user.userType;
                token.firstName = user.firstName;
                token.lastName = user.lastName;
                token.phone = user.phone;
            }
            return token;
        },
        async session({ session, token }) {
            if (session.user && token) {
                session.user.id = token.id;
                session.user.userType = token.userType;
                session.user.firstName = token.firstName;
                session.user.lastName = token.lastName;
                session.user.phone = token.phone;
            }
            return session;
        },
    },
});
