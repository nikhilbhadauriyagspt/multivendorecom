import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

const getPrismaClient = () => {
  const dbUrl = process.env.DATABASE_URL || 'mysql://root:@localhost:3306/multivendorecomm';
  const url = new URL(dbUrl);
  
  const adapter = new PrismaMariaDb({
    host: url.hostname,
    port: url.port ? parseInt(url.port) : 3306,
    user: url.username,
    password: decodeURIComponent(url.password || ''),
    database: url.pathname.replace(/^\//, ''),
    connectionLimit: 10,
  });

  return new PrismaClient({ adapter });
};

declare global {
  var prismaGlobal: undefined | ReturnType<typeof getPrismaClient>;
}

export const db = globalThis.prismaGlobal ?? getPrismaClient();

if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = db;
