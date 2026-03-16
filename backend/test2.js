const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('--- USERS ---');
  console.log(await prisma.user.findMany({ where: { role: 'BARBER' } }));
  console.log('\n--- PROFILES ---');
  console.log(await prisma.barberProfile.findMany());
  console.log('\n--- SEATS ---');
  console.log(await prisma.seat.findMany());
}

main().catch(console.error).finally(() => prisma.$disconnect());
