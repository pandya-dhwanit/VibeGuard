import { ProjectContextInfo, DatabaseModelInfo } from '../types';

export function extractCodebaseContext(files: { path: string; content: string }[]): ProjectContextInfo {
  let framework = 'Node.js';
  let language = 'JavaScript';
  let moduleSystem: 'ESM' | 'CommonJS' = 'CommonJS';
  let orm: string | undefined = undefined;
  let database: string | undefined = undefined;
  let validation: string | undefined = undefined;
  let authCrypto: string | undefined = undefined;
  const securityMiddleware: string[] = [];
  const allDependencies: string[] = [];
  const databaseModels: DatabaseModelInfo[] = [];

  // Check language from file extensions or tsconfig
  const hasTypeScript = files.some(f => f.path.endsWith('.ts') || f.path.endsWith('.tsx') || f.path.includes('tsconfig.json'));
  if (hasTypeScript) {
    language = 'TypeScript';
  }

  // 1. Inspect package.json
  const packageJsonFile = files.find(f => f.path.endsWith('package.json') || f.path === 'package.json');
  if (packageJsonFile) {
    try {
      const pkg = JSON.parse(packageJsonFile.content);
      if (pkg.type === 'module') {
        moduleSystem = 'ESM';
      }

      const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      const depNames = Object.keys(deps);
      allDependencies.push(...depNames);

      // Detect Framework
      if (deps['next']) framework = `Next.js (${deps['next'].replace(/[^0-9.]/g, '') || 'App Router'})`;
      else if (deps['@nestjs/core']) framework = 'NestJS';
      else if (deps['fastify']) framework = 'Fastify';
      else if (deps['express']) framework = `Express (${deps['express'].replace(/[^0-9.]/g, '') || 'v4'})`;
      else if (deps['koa']) framework = 'Koa';
      else if (deps['hono']) framework = 'Hono';
      else if (deps['remix'] || deps['@remix-run/node']) framework = 'Remix';
      else if (deps['astro']) framework = 'Astro';
      else if (deps['react']) framework = 'React Client / Fullstack';
      else if (deps['vue']) framework = 'Vue.js';

      // Detect ORM / Database Client
      if (deps['@prisma/client'] || deps['prisma']) {
        orm = 'Prisma (@prisma/client)';
      } else if (deps['drizzle-orm']) {
        orm = 'Drizzle ORM';
      } else if (deps['mongoose']) {
        orm = 'Mongoose (MongoDB ODM)';
        database = 'MongoDB';
      } else if (deps['typeorm']) {
        orm = 'TypeORM';
      } else if (deps['sequelize']) {
        orm = 'Sequelize ORM';
      } else if (deps['knex']) {
        orm = 'Knex Query Builder';
      } else if (deps['pg']) {
        orm = 'node-postgres (pg)';
        database = 'PostgreSQL';
      } else if (deps['mysql2'] || deps['mysql']) {
        orm = 'mysql2';
        database = 'MySQL';
      } else if (deps['better-sqlite3'] || deps['sqlite3']) {
        orm = 'SQLite';
        database = 'SQLite';
      } else if (deps['@supabase/supabase-js']) {
        orm = 'Supabase Client (PostgreSQL)';
        database = 'PostgreSQL';
      }

      // Detect Database Drivers
      if (!database) {
        if (deps['pg']) database = 'PostgreSQL';
        else if (deps['mysql2'] || deps['mysql']) database = 'MySQL';
        else if (deps['mongodb']) database = 'MongoDB';
        else if (deps['redis'] || deps['ioredis']) database = 'Redis';
      }

      // Detect Validation Libraries
      if (deps['zod']) validation = 'Zod';
      else if (deps['joi']) validation = 'Joi';
      else if (deps['yup']) validation = 'Yup';
      else if (deps['class-validator']) validation = 'Class-Validator';
      else if (deps['valibot']) validation = 'Valibot';

      // Detect Auth / Cryptography
      const authFound: string[] = [];
      if (deps['argon2']) authFound.push('Argon2id (argon2)');
      else if (deps['bcrypt'] || deps['bcryptjs']) authFound.push('bcrypt');
      if (deps['jsonwebtoken'] || deps['jose']) authFound.push('JWT (jsonwebtoken)');
      if (deps['passport']) authFound.push('Passport.js');
      if (deps['lucia']) authFound.push('Lucia Auth');
      if (deps['next-auth'] || deps['@auth/core']) authFound.push('NextAuth / Auth.js');
      if (authFound.length > 0) authCrypto = authFound.join(' + ');

      // Detect Security Middleware
      if (deps['helmet']) securityMiddleware.push('Helmet');
      if (deps['cors']) securityMiddleware.push('CORS');
      if (deps['dompurify'] || deps['sanitize-html'] || deps['isomorphic-dompurify']) securityMiddleware.push('DOMPurify');
      if (deps['express-rate-limit'] || deps['rate-limiter-flexible']) securityMiddleware.push('Rate-Limiter');
    } catch {
      // ignore JSON parse error
    }
  }

  // 2. Inspect Prisma Schema (schema.prisma)
  const prismaFile = files.find(f => f.path.endsWith('.prisma') || f.path.includes('schema.prisma'));
  if (prismaFile) {
    if (!orm) orm = 'Prisma';
    const providerMatch = prismaFile.content.match(/provider\s*=\s*["']([^"']+)["']/i);
    if (providerMatch) {
      const p = providerMatch[1].toLowerCase();
      if (p.includes('postgre') || p === 'postgresql') database = 'PostgreSQL';
      else if (p.includes('mysql')) database = 'MySQL';
      else if (p.includes('sqlite')) database = 'SQLite';
      else if (p.includes('mongo')) database = 'MongoDB';
      else database = providerMatch[1];
    }

    const modelBlocks = prismaFile.content.match(/model\s+([A-Za-z0-9_]+)\s*\{([^}]+)\}/g);
    if (modelBlocks) {
      for (const block of modelBlocks) {
        const nameMatch = block.match(/model\s+([A-Za-z0-9_]+)/);
        if (nameMatch) {
          const modelName = nameMatch[1];
          const lines = block.split('\n');
          const fields: string[] = [];
          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed && !trimmed.startsWith('model') && !trimmed.startsWith('}') && !trimmed.startsWith('//') && !trimmed.startsWith('@@')) {
              const fieldName = trimmed.split(/\s+/)[0];
              if (fieldName && !fields.includes(fieldName)) {
                fields.push(fieldName);
              }
            }
          }
          databaseModels.push({ name: modelName, fields: fields.slice(0, 8) });
        }
      }
    }
  }

  // 3. Inspect Mongoose / Sequelize / SQL Models if no Prisma
  if (databaseModels.length === 0) {
    for (const file of files) {
      if (/(model|schema)/i.test(file.path) && file.content.includes('Schema(')) {
        const schemaMatches = file.content.match(/(?:const|let|var)\s+([A-Za-z0-9_]+Schema)\s*=\s*new\s+Schema\(\s*\{([^}]+)\}/);
        if (schemaMatches) {
          const modelName = schemaMatches[1].replace(/Schema$/, '');
          const fields = (schemaMatches[2].match(/([a-zA-Z0-9_]+)\s*:/g) || []).map(f => f.replace(':', '').trim());
          if (fields.length > 0) {
            databaseModels.push({ name: modelName || 'Model', fields: fields.slice(0, 8) });
          }
        }
      }

      if (file.path.endsWith('.sql')) {
        const tableMatches = file.content.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_]+)\s*\(([\s\S]*?)\);/gi);
        for (const match of tableMatches) {
          const tableName = match[1];
          const columnLines = match[2].split('\n');
          const fields: string[] = [];
          for (const line of columnLines) {
            const col = line.trim().split(/\s+/)[0];
            if (col && !col.toUpperCase().startsWith('PRIMARY') && !col.toUpperCase().startsWith('FOREIGN') && !col.toUpperCase().startsWith('CONSTRAINT')) {
              fields.push(col.replace(/["'`]/g, ''));
            }
          }
          if (fields.length > 0 && !databaseModels.some(m => m.name.toLowerCase() === tableName.toLowerCase())) {
            databaseModels.push({ name: tableName, fields: fields.slice(0, 8) });
          }
        }
      }
    }
  }

  // Build high-density Summary String for badges and headers
  const summaryParts: string[] = [framework];
  if (language) summaryParts.push(language);
  if (orm) summaryParts.push(database ? `${orm} (${database})` : orm);
  if (validation) summaryParts.push(validation);
  if (authCrypto) summaryParts.push(authCrypto);
  if (securityMiddleware.length > 0) summaryParts.push(securityMiddleware.join(', '));
  if (databaseModels.length > 0) summaryParts.push(`${databaseModels.length} Model${databaseModels.length > 1 ? 's' : ''}`);

  const summaryString = summaryParts.join(' • ');

  return {
    framework,
    language,
    moduleSystem,
    orm,
    database,
    validation,
    authCrypto,
    securityMiddleware,
    allDependencies,
    databaseModels,
    summaryString
  };
}
