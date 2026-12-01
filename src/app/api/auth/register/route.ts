import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { hashPassword } from '@/lib/password';
import { registerSchema } from '@/lib/validations/auth';
import { Prisma, UserType } from '@prisma/client';
import { ZodError } from 'zod';
import { getClientIp, LIMITS, rateLimit, tooManyRequests } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
    try {
        const limited = await rateLimit(
            `register:ip:${getClientIp(request)}`,
            LIMITS.registerPerIp.limit,
            LIMITS.registerPerIp.window
        );
        if (!limited.ok) {
            return tooManyRequests(limited, 'Demasiados registros desde esta conexión. Intenta más tarde.');
        }

        const body = await request.json();

        // Validate input
        const validatedData = registerSchema.parse(body);

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email: validatedData.email },
        });

        if (existingUser) {
            return NextResponse.json(
                { error: 'Este email ya está registrado' },
                { status: 400 }
            );
        }

        // Hash password
        const passwordHash = await hashPassword(validatedData.password);

        // Create user
        const user = await prisma.user.create({
            data: {
                email: validatedData.email,
                passwordHash,
                firstName: validatedData.firstName,
                lastName: validatedData.lastName,
                phone: validatedData.phone || null,
                userType: validatedData.userType,
                emailVerified: null, // Will be set after email verification
                // Create instructor profile if user is an instructor
                ...(validatedData.userType === UserType.instructor && {
                    instructorProfile: {
                        create: {
                            bio: null,
                            experienceYears: null,
                            hourlyRate: 0,
                            isVerified: false,
                        },
                    },
                }),
            },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                userType: true,
            },
        });

        // Send welcome email
        try {
            if (process.env.RESEND_API_KEY) {
                const { resend } = await import('@/lib/resend');
                const { WelcomeEmail } = await import('@/components/emails/WelcomeEmail');

                await resend.emails.send({
                    from: 'SurfConnect <onboarding@resend.dev>',
                    to: user.email,
                    subject: '¡Bienvenido a SurfConnect!',
                    react: WelcomeEmail({ firstName: user.firstName }),
                });
            } else {
                // console.log('RESEND_API_KEY not found, skipping email');
            }
        } catch (emailError) {
            console.error('Error sending welcome email:', emailError);
            // Don't block registration if email fails
        }

        return NextResponse.json(
            {
                message: 'Usuario registrado exitosamente',
                user,
            },
            { status: 201 }
        );
    } catch (error) {
        // Handle Zod validation errors (expected: not logged as server errors)
        if (error instanceof ZodError) {
            return NextResponse.json(
                {
                    error: 'Datos inválidos',
                    details: error.issues,
                },
                { status: 400 }
            );
        }

        // Unique email raced with another registration
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
            return NextResponse.json(
                { error: 'Este email ya está registrado' },
                { status: 400 }
            );
        }

        console.error('Registration error:', error);
        return NextResponse.json(
            { error: 'Error al registrar usuario' },
            { status: 500 }
        );
    }
}
