import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

const getPrismaClient = () => {
  const dbUrl = process.env.DATABASE_URL || 'mysql://root:@localhost:3306/multivendorecomm';
  const url = new URL(dbUrl);
  
  // Hostinger Connection Routing Workaround:
  // On your local Windows machine, we connect remotely via srv1627.hstgr.io.
  // On Hostinger's production server (Linux), connecting to the public server hostname times out due to firewalls.
  // We automatically rewrite it to 'localhost' when running on Hostinger (Linux).
  let host = url.hostname;
  const isWindows = typeof process !== 'undefined' && process.platform === 'win32';
  if (!isWindows && host.endsWith('.hstgr.io')) {
    host = 'localhost';
  }

  // Hostinger environment variable wrapper escapes shell characters (like ^, >, @) with backslashes.
  // We strip all backslashes from the password to restore the original value.
  const decodedPassword = decodeURIComponent(url.password || '').replace(/\\/g, '');
  
  console.log('[Prisma-Debug] Connecting to:', {
    host,
    port: url.port ? parseInt(url.port) : 3306,
    user: url.username,
    database: url.pathname.replace(/^\//, ''),
    passwordLength: decodedPassword.length,
    rawPasswordLength: url.password ? url.password.length : 0,
    rawPasswordCharCodes: url.password ? url.password.split('').map(c => c.charCodeAt(0)).join(',') : '',
    decodedPasswordCharCodes: decodedPassword.split('').map(c => c.charCodeAt(0)).join(',')
  });

  const adapter = new PrismaMariaDb({
    host,
    port: url.port ? parseInt(url.port) : 3306,
    user: url.username,
    password: decodedPassword,
    database: url.pathname.replace(/^\//, ''),
    connectionLimit: 10,
  });

  return new PrismaClient({ 
    adapter,
    log: ['query', 'info', 'warn', 'error']
  });
};

declare global {
  var prismaGlobal: undefined | ReturnType<typeof getPrismaClient>;
}

export const db = globalThis.prismaGlobal ?? getPrismaClient();

if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = db;
