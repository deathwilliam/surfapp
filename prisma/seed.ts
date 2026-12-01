// Refuses to run against a non-local database (see scripts/guard-db.mjs).
import '../scripts/guard-db.mjs';
import { PrismaClient } from '@prisma/client';
import { seedDemo } from '../src/lib/demo-seed';

const prisma = new PrismaClient();

async function main() {
    await seedDemo(prisma, 'cli');

    console.log('\n📝 Test Credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('👨‍🎓 Students:');
    console.log('  • carlos.martinez@example.com / password123');
    console.log('  • maria.lopez@example.com / password123');
    console.log('  • jose.hernandez@example.com / password123');
    console.log('\n🏄 Instructors:');
    console.log('  • roberto.surf@example.com / password123');
    console.log('  • ana.waves@example.com / password123');
    console.log('  • diego.ocean@example.com / password123');
    console.log('  • lucia.beach@example.com / password123');
    console.log('  • mario.zen@example.com / password123');
    console.log('  • sofia.longboard@example.com / password123');
    console.log('\n👑 Admin:');
    console.log('  • admin@surfapp.com / admin123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

main()
    .catch((e) => {
        console.error('❌ Error seeding database:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
