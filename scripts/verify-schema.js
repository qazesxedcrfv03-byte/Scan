/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const tables = await prisma.$queryRaw`
      SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE '_prisma%' ORDER BY name
    `;
    console.log('=== TABLES ===');
    tables.forEach(t => console.log(`\n${t.name}:\n${t.sql}`));

    const indexes = await prisma.$queryRaw`
      SELECT name, sql FROM sqlite_master WHERE type='index' AND sql IS NOT NULL ORDER BY name
    `;
    console.log('\n=== INDEXES ===');
    indexes.forEach(idx => console.log(`${idx.name}: ${idx.sql}`));

    const uniqueIndexes = await prisma.$queryRaw`
      SELECT name FROM sqlite_master WHERE type='index' AND sql LIKE '%UNIQUE%' ORDER BY name
    `;
    console.log('\n=== UNIQUE INDEXES ===');
    uniqueIndexes.forEach(idx => console.log(idx.name));
  } catch (e) {
    console.error(e);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
