// Read-only row-count check for disposable seed verification.
import './guard-db.mjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
try {
    const counts = {};
    for (const model of ['user', 'instructorProfile', 'location', 'instructorAvailability', 'booking', 'payment', 'review', 'message', 'notification', 'rateLimit']) {
        counts[model] = await prisma[model].count();
    }
    console.log(JSON.stringify(counts, null, 2));
} finally {
    await prisma.$disconnect();
}
