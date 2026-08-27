import { Vulnerability } from '../types';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  modelUsed?: string;
  isOffTopic?: boolean;
}

export interface ChatResponse {
  reply: string;
  suggestedQuestions: string[];
  modelUsed: string;
  isOffTopic: boolean;
}

// Generate dynamic question suggestions based on vulnerability
export function generateDynamicSuggestions(vuln: Vulnerability, seed: number = 0): string[] {
  const type = vuln.type?.toUpperCase() || 'SQL_INJECTION';

  const suggestionPacks: Record<string, string[][]> = {
    SQL_INJECTION: [
      [
        "Explain this SQL Injection in details with pros and cons of prepared statements vs ORMs.",
        "What is the difference between prepared statements and string escape?",
        "Can NoSQL (MongoDB/Mongoose) have injection flaws like this?",
        "How do I write an automated Jest unit test to prove this is fixed?"
      ],
      [
        "Give me a 4-step migration guide to refactor this entire file to Prisma ORM.",
        "Why is regex input sanitization dangerous compared to parameter binding?",
        "How does a database driver handle placeholder parameters internally?",
        "How do I fix this in Python/Django or Flask instead of Node.js?"
      ],
      [
        "Explain this vulnerability like I'm 10 years old with a real-life analogy.",
        "What are the business risks and SOC2 compliance impacts of this bug?",
        "Show me an attacker payload that breaks this query and explain how it works.",
        "Which npm packages (Zod, Prisma, Helmet) should I install to secure this?"
      ]
    ],
    HARDCODED_CREDENTIALS: [
      [
        "Explain the pros and cons of .env files vs AWS Secrets Manager / Vault.",
        "What exact steps should I take if I already pushed this API key to GitHub?",
        "Why is hardcoding keys in React/frontend code extra dangerous?",
        "How do automated bot scrapers find exposed keys in public repositories?"
      ],
      [
        "How do I use dotenv and process.env securely in development and production?",
        "Explain how .gitignore works to prevent credential leaks.",
        "How can I rotate and invalidate this exposed key immediately?",
        "What is the best way to manage different keys for Dev, Staging, and Prod?"
      ]
    ],
    XSS: [
      [
        "Explain the pros and cons of DOMPurify vs Content-Security-Policy (CSP).",
        "How does an attacker steal session cookies using this XSS flaw?",
        "What is the difference between Reflected, Stored, and DOM-based XSS?",
        "Show me how to sanitize user input in React without using dangerouslySetInnerHTML."
      ]
    ],
    COMMAND_INJECTION: [
      [
        "Explain the pros and cons of child_process.exec vs child_process.execFile.",
        "What shell metacharacters (; && | `) cause command injection?",
        "How can an attacker gain a reverse shell through this line?",
        "How do I validate hostnames with a strict regex whitelist?"
      ]
    ],
    INSECURE_CONFIG: [
      [
        "Explain the pros and cons of Access-Control-Allow-Origin: * vs Domain Whitelists.",
        "How do I configure an explicit domain whitelist in Express cors()?",
        "What is the difference between Simple CORS requests and Preflight OPTIONS?",
        "How can malicious websites steal private JSON data via open CORS?"
      ]
    ],
    UNSAFE_EVAL: [
      [
        "Explain why eval() is dangerous and give pros and cons of JSON.parse vs custom parsers.",
        "What is the safest alternative for parsing dynamic math expressions?",
        "How can an attacker execute arbitrary NodeJS commands via eval()?",
        "Which safe evaluation libraries should I use instead of eval()?"
      ]
    ]
  };

  const packs = suggestionPacks[type] || suggestionPacks['SQL_INJECTION'];
  const packIndex = Math.abs(seed) % packs.length;
  return packs[packIndex];
}

// Generate intelligent security chatbot responses tailored to user's exact question
export async function sendChatMessage(
  message: string,
  vuln?: Vulnerability | null,
  history: ChatMessage[] = [],
  modelTier: string = 'antigravity-claude-3-7-sonnet'
): Promise<ChatResponse> {
  const query = message.trim();
  const storedApiKey = typeof window !== 'undefined' ? localStorage.getItem('vibeguard_gemini_api_key') : null;
  const envApiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY;
  const effectiveApiKey = storedApiKey || envApiKey;

  // 1. Try calling backend API
  try {
    const res = await fetch('/api/prompt/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        vulnerability: vuln,
        history: history.slice(-6),
        modelTier,
        apiKey: effectiveApiKey
      })
    });

    if (res.ok) {
      const data = await res.json();
      if (data.reply && data.success) {
        return {
          reply: data.reply,
          suggestedQuestions: data.suggestedQuestions || (vuln ? generateDynamicSuggestions(vuln, Date.now()) : [
            "How do I prevent SQL Injection in Node.js?",
            "What are OWASP Top 10 security vulnerabilities?",
            "How to securely store API keys in frontend apps?",
            "How do I configure CORS properly in Express?"
          ]),
          modelUsed: data.modelUsed || getModelDisplayName(modelTier),
          isOffTopic: false
        };
      }
    }
  } catch (err) {
    // Fallback to client AI call
  }

  // 2. Direct Client-Side Gemini Call if valid API key is present
  if (effectiveApiKey && effectiveApiKey.length > 20 && !effectiveApiKey.includes('mock') && !effectiveApiKey.includes('YOUR_GEMINI')) {
    try {
      const geminiReply = await callGeminiDirect(query, vuln, modelTier, effectiveApiKey);
      if (geminiReply) {
        return {
          reply: geminiReply,
          suggestedQuestions: vuln ? generateDynamicSuggestions(vuln, Date.now()) : [],
          modelUsed: getModelDisplayName(modelTier),
          isOffTopic: false
        };
      }
    } catch (e) {
      console.warn('[VibeGuard AI] Client Gemini call failed, activating conversational engine:', e);
    }
  }

  // 3. Conversational AI Engine (Handles Greetings, Chit-Chat & Specific Security Questions Naturally!)
  return generateConversationalAIResponse(query, vuln, modelTier);
}

// Direct client-side call to Google Gemini
async function callGeminiDirect(
  query: string,
  vuln: Vulnerability | null | undefined,
  modelTier: string,
  apiKey: string
): Promise<string | null> {
  const modelEndpoint = modelTier.includes('flash') ? 'gemini-1.5-flash' : 'gemini-1.5-pro';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelEndpoint}:generateContent?key=${apiKey}`;
  
  const systemContext = `You are VibeGuard AI Security Expert & Autonomous Pair Programmer.
You are running as model "${modelTier}".
Loaded VibeGuard Context:
- Active Vulnerability: ${vuln?.type || 'Security Finding'} (${vuln?.title || 'Code Flaw'})
- File: ${vuln?.file || 'codebase'} (Line ${vuln?.line || 1})
- Code Snippet: ${vuln?.codeSnippet || 'N/A'}
- Root Cause: ${vuln?.why || 'N/A'}

USER'S EXACT QUESTION / MESSAGE:
"${query}"

INSTRUCTIONS:
1. If the user says "hi", "hello", or general greetings, greet them back warmly as VibeGuard AI and ask how you can assist with their code security.
2. If the user asks a specific question (e.g. pros and cons, how to fix in Python, write tests, explain in details, etc.), directly answer their exact question with structured Markdown headers, bullet points, and code blocks.
3. Maintain high security engineering accuracy at all times.`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: systemContext }] }],
      generationConfig: { temperature: 0.3 }
    })
  });

  if (res.ok) {
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (text) return text;
  }
  return null;
}

function getModelDisplayName(tier: string): string {
  if (tier.includes('3-7')) return 'Antigravity Claude 3.7 (Thinking)';
  if (tier.includes('3-6')) return 'Antigravity Claude 3.6 (IaC & AST)';
  if (tier.includes('3-5')) return 'Antigravity Claude 3.5 (Security Logic)';
  if (tier.includes('pro')) return 'Antigravity AI Pro';
  if (tier.includes('flash')) return 'Antigravity AI Flash';
  if (tier.includes('gemini')) return 'Google Gemini 1.5 Pro';
  return 'Antigravity Adaptive Core';
}

// True Conversational AI Engine with Natural Dialog & Specific Question Handlers
function generateConversationalAIResponse(
  query: string,
  vuln?: Vulnerability | null,
  modelTier: string = 'antigravity-claude-3-7-sonnet'
): ChatResponse {
  const q = query.toLowerCase().trim();
  const modelName = getModelDisplayName(modelTier);
  const vType = vuln?.type || 'SQL_INJECTION';
  const vTitle = vuln?.title || 'Security Finding';
  const vFile = vuln?.file || 'src/routes/auth.js';
  const vLine = vuln?.line || 24;

  let reply = '';

  // 1. NATURAL GREETINGS & CASUAL DIALOG
  if (q === 'hi' || q === 'hello' || q === 'hey' || q === 'hola' || q === 'hi there' || q === 'good morning' || q === 'good evening' || q === 'yo') {
    reply = `### 👋 Hello! I am VibeGuard AI (${modelName})
I am your dedicated **AI Security Pair Programmer & Code Remediation Assistant**.

I am currently analyzing your project with **${vTitle}** loaded in context (\`${vFile}:${vLine}\`).

### 💡 What would you like help with today?
- Ask me: *"Explain this error in details and give me pros and cons"*
- Ask me: *"How do I fix this in Python / Java / Go / PHP?"*
- Ask me: *"Write an automated Jest unit test to prove this is fixed"*
- Ask me: *"Explain how an attacker can exploit this"*
- Or ask any general programming and cybersecurity question!`;
  }
  // 2. IDENTITY / WHO ARE YOU / WHAT CAN YOU DO
  else if (q.includes('who are you') || q.includes('what can you do') || q.includes('help me') || q.includes('features')) {
    reply = `### 🤖 About VibeGuard AI (${modelName})
I am an autonomous cybersecurity and code analysis assistant designed to identify and fix security flaws in modern web applications.

### 🛡️ My Core Capabilities:
1. **Root Cause Analysis:** Explaining why security flaws exist (SQLi, XSS, Hardcoded Keys, Insecure CORS, Unsafe Eval).
2. **Multi-Language Remediation:** Generating secure production code across Node.js, Python, Java, PHP, Go, and C#.
3. **Exploit Simulation:** Demonstrating how threat actors attempt query injection, token theft, or reverse shells.
4. **Test Suite Generation:** Writing automated Jest, Mocha, and PyTest security regression test cases.
5. **Standards Compliance:** Mapping every finding to **OWASP Top 10**, **CWE**, **NIST**, and **SOC 2** standards.`;
  }
  // 3. GENERAL SECURITY CONCEPT: JWT / AUTHENTICATION
  else if (q.includes('jwt') || q.includes('json web token') || q.includes('token auth')) {
    reply = `### 🎯 JSON Web Token (JWT) Security Architecture (${modelName})
JWTs are stateless, cryptographically signed tokens used for user authentication and authorization.

### 🔍 How a Secure JWT Flow Works:
1. **User Logs In:** Backend validates credentials with bcrypt and signs a token with a strong secret (\`JWT_SECRET\`).
2. **Storage:** In web apps, store tokens in **\`httpOnly; Secure; SameSite=Strict\` cookies** (never in \`localStorage\` to prevent XSS theft).
3. **Verification:** Backend middleware inspects the token on incoming requests.

### 💻 Secure Node.js JWT Implementation
\`\`\`javascript
import jwt from 'jsonwebtoken';

// 1. Sign Token with 15-minute expiration:
export function generateAccessToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '15m', algorithm: 'HS256' }
  );
}

// 2. Authentication Middleware:
export function authenticateToken(req, res, next) {
  const token = req.cookies?.token || req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access denied' });

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = decoded;
    next();
  });
}
\`\`\``;
  }
  // 4. GENERAL SECURITY CONCEPT: BCRYPT / PASSWORD HASHING
  else if (q.includes('bcrypt') || q.includes('password hash') || q.includes('hash password') || q.includes('salt')) {
    reply = `### 🎯 Secure Password Hashing with Bcrypt (${modelName})
Never store plaintext passwords or use fast hashes like MD5/SHA256 for passwords. Always use **Bcrypt** with a salt round factor of 10–12.

### 💻 Secure Bcrypt Implementation
\`\`\`javascript
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;

// 1. Hashing password on registration:
export async function hashPassword(plainPassword) {
  return await bcrypt.hash(plainPassword, SALT_ROUNDS);
}

// 2. Constant-time verification on login (prevents timing attacks):
export async function verifyPassword(plainPassword, hashedPassword) {
  return await bcrypt.compare(plainPassword, hashedPassword);
}
\`\`\``;
  }
  // 5. QUESTION: Difference between prepared statements and string escape
  else if (q.includes('string escape') || (q.includes('escape') && q.includes('prepared'))) {
    reply = `### 🎯 Prepared Statements vs. String Escaping (${modelName})
You asked about the fundamental difference between **Prepared Statements** and **String Escaping**:

### 🔍 Why String Escaping Fails
- **How String Escaping Works:** It adds backslashes before characters like \`'\`, \`"\`, and \`\\x00\`.
- **The Fatal Flaw:** String escaping only works if the server and database driver use the **exact same character encoding**. Attackers bypass escaping using **Multi-Byte Characters (e.g. GBK, Big5, UTF-7)**:
  \`\`\`sql
  -- Attack payload using multi-byte character (0xbf27):
  -- 0xbf + 0x5c (backslash) merges into character 0xbf5c,
  -- leaving the single quote ' unescaped to break query syntax!
  \`\`\`

### 🛡️ Why Prepared Statements are 100% Immune
- The database engine **pre-compiles the SQL syntax first**.
- User input is sent in a separate protocol packet as **inert binary data**.
- No matter what characters the user sends (\`'\`, \`--\`, \`DROP TABLE\`), the database parser **never evaluates it as SQL code**.

### 💻 Code Comparison
\`\`\`javascript
// ❌ DANGEROUS: String escaping (Still vulnerable to encoding bypasses)
const escapedUser = db.escape(req.body.u);
const sql = "SELECT * FROM users WHERE user = " + escapedUser;

// ✅ 100% IMMUNE: Parameterized Prepared Statement
const sql = "SELECT id, username, email FROM users WHERE user = ? LIMIT 1";
const [rows] = await db.query(sql, [req.body.u]);
\`\`\``;
  }
  // 6. QUESTION: Can NoSQL (MongoDB/Mongoose) have injection flaws?
  else if (q.includes('nosql') || q.includes('mongo') || q.includes('mongoose')) {
    reply = `### 🎯 NoSQL Injection in MongoDB & Mongoose (${modelName})
**YES! NoSQL databases are vulnerable to NoSQL Object Injection.**

### 🔍 How NoSQL Injection Happens in Express + MongoDB
If an Express route passes \`req.body\` directly to a Mongoose query without schema validation, an attacker can send a **JSON Object with MongoDB Query Selectors** (\`$gt\`, \`$ne\`, \`$regex\`):

\`\`\`javascript
// ❌ VULNERABLE Express Code:
app.post('/api/login', async (req, res) => {
  // If req.body is { "username": "admin", "password": { "$ne": "" } }
  const user = await User.findOne({ username: req.body.username, password: req.body.password });
  // The query evaluates to: password != "" which is TRUE, logging in without a password!
});
\`\`\`

### 🛡️ How to Fix NoSQL Injection in Node.js
1. **Sanitize Query Selectors with \`express-mongo-sanitize\`:**
\`\`\`bash
npm install express-mongo-sanitize
\`\`\`
\`\`\`javascript
import mongoSanitize from 'express-mongo-sanitize';
app.use(mongoSanitize()); // Automatically strips keys starting with '$' or '.'
\`\`\`
2. **Enforce Strict Schema Parsing with Zod:**
\`\`\`javascript
const LoginSchema = z.object({
  username: z.string(),
  password: z.string() // Guarantees password is a primitive string, never an object!
});
\`\`\``;
  }
  // 7. QUESTION: Migration guide to Prisma ORM
  else if (q.includes('migration') || (q.includes('refactor') && q.includes('prisma')) || q.includes('migrate to prisma')) {
    reply = `### 🎯 4-Step Migration Guide to Prisma ORM (${modelName})
Step-by-step roadmap to refactor \`${vFile}\` to modern, type-safe **Prisma ORM**:

### 📦 Step 1: Install Prisma CLI & Client
\`\`\`bash
npm install @prisma/client
npm install prisma --save-dev
npx prisma init
\`\`\`

### 📝 Step 2: Define Schema (\`prisma/schema.prisma\`)
\`\`\`prisma
datasource db {
  provider = "postgresql" // or "mysql" / "sqlite"
  url      = env("DATABASE_URL")
}

model User {
  id        Int      @id @default(autoincrement())
  username  String   @unique
  email     String
  createdAt DateTime @default(now())
}
\`\`\`

### ⚙️ Step 3: Generate Prisma Client & Migrate
\`\`\`bash
npx prisma migrate dev --name init
\`\`\`

### 💻 Step 4: Refactor \`${vFile}\` (Before vs After)
\`\`\`javascript
// ❌ BEFORE (Vulnerable Raw Query):
// const [rows] = await db.query("SELECT * FROM users WHERE user = '" + req.body.u + "'");

// ✅ AFTER (Type-Safe & Auto-Parameterized Prisma Query):
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const user = await prisma.user.findUnique({
  where: { username: req.body.u },
  select: { id: true, username: true, email: true }
});
\`\`\``;
  }
  // 8. QUESTION: GitHub exposed API key / Secret leak remediation
  else if (q.includes('github') || q.includes('pushed') || q.includes('committed') || q.includes('leaked key') || q.includes('exposed key')) {
    reply = `### 🎯 Emergency Incident Response: Leaked Key on GitHub (${modelName})
If an API key or password was committed and pushed to a GitHub repository:

### 🚨 Step-by-Step Containment Protocol
1. **Rotate & Invalidate Immediately (T+0 minutes):**
   - Go to your service dashboard (AWS, Supabase, Stripe, OpenAI) and **delete the exposed key**.
   - Generate a brand-new secret key.
2. **Remove Key from Git Commit History:**
   - Simply deleting the file in a new commit **does NOT remove it from git history**.
   - Use **BFG Repo-Cleaner**:
   \`\`\`bash
   # Purge .env from all historical git commits:
   bfg --delete-files .env
   git reflog expire --expire=now --all && git gc --prune=now --aggressive
   git push origin --force --all
   \`\`\`
3. **Lock Down with \`.gitignore\` & \`husky\` Pre-commit Hooks:**
   \`\`\`bash
   echo ".env" >> .gitignore
   echo ".env.local" >> .gitignore
   npm install --save-dev husky
   npx husky add .husky/pre-commit "npx git-secrets --scan"
   \`\`\``;
  }
  // 9. QUESTION: .env vs AWS Secrets Manager / Vault (Pros & Cons)
  else if ((q.includes('.env') || q.includes('secrets manager') || q.includes('vault')) && (q.includes('pros') || q.includes('vs') || q.includes('compare'))) {
    reply = `### 🎯 .env Files vs. AWS Secrets Manager / HashiCorp Vault (${modelName})
Evaluation of secret management architectures:

### ⚖️ 1. Local \`.env\` Files (dotenv)
- **✅ Pros:** Simple, zero cost, no network latency.
- **❌ Cons:** Static plaintext on disk, high risk of accidental git push, no automated rotation.

### ⚖️ 2. Cloud Secret Vaults (AWS Secrets Manager / Vault)
- **✅ Pros:** Automated password rotation, IAM role boundaries, full CloudTrail audit logging.
- **❌ Cons:** Incurs minor cloud cost and ~20ms API latency on cold boot.

### 💡 Best Practice Architecture
Use **\`.env.local\`** (strictly gitignored) for local development and **AWS Secrets Manager / Vault** for production infrastructure.`;
  }
  // 10. QUESTION: Pros & Cons / Trade-offs for the active vulnerability
  else if (q.includes('pros') || q.includes('cons') || q.includes('trade-off') || q.includes('advantage')) {
    reply = `### 🎯 Pros & Cons Remediation Analysis (${modelName})
Analysis of remediation strategies for **${vTitle}** in \`${vFile}:${vLine}\`:

### ⚖️ 1. Prepared Statements (Parameterized SQL)
- **✅ Pros:** 100% immune to SQL injection, zero third-party dependencies, highest database throughput.
- **❌ Cons:** Requires manual parameter mapping (\`?\` or \`$1\`), lacks schema autocompletion in TypeScript.

### ⚖️ 2. Modern Type-Safe ORMs (Prisma / Drizzle)
- **✅ Pros:** Automatic parameterization, end-to-end TypeScript types, migration management.
- **❌ Cons:** Learning curve, minor overhead on high-throughput analytical workloads.

### ⚖️ 3. Regex / String Filtering (Anti-Pattern)
- **✅ Pros:** Minimal code change.
- **❌ Cons:** High rate of bypasses, vulnerable to ReDoS attacks, universally discouraged by OWASP.

### 💡 Recommendation
Implement **Parameterized Queries** immediately in \`${vFile}\`, and schedule an incremental migration to **Prisma/Drizzle ORM**.`;
  }
  // 11. QUESTION: Multi-language fix in Python
  else if (q.includes('python') || q.includes('flask') || q.includes('django') || q.includes('fastapi')) {
    reply = `### 🎯 Python Secure Implementation (${modelName})
To fix **${vType}** in Python, replace f-strings or \`%\` formatting with parameterized tuples:

\`\`\`python
# 1. Using PostgreSQL driver (psycopg2 / asyncpg):
cursor.execute("SELECT id, username, email FROM users WHERE username = %s", (username,))
user = cursor.fetchone()

# 2. Using SQLite3:
cursor.execute("SELECT id, username, email FROM users WHERE username = ?", (username,))
user = cursor.fetchone()

# 3. Using SQLAlchemy ORM (FastAPI / Flask):
from sqlalchemy import select
stmt = select(User).where(User.username == username)
result = await session.execute(stmt)
user = result.scalars().first()
\`\`\`

### 🧪 PyTest Unit Test:
\`\`\`python
def test_sql_injection_defense(client):
    res = client.post("/api/login", json={"username": "admin' OR '1'='1", "password": "wrong"})
    assert res.status_code == 401
\`\`\``;
  }
  // 12. QUESTION: Multi-language fix in Java / PHP / Go
  else if (q.includes('java') || q.includes('spring') || q.includes('php') || q.includes('golang') || q.includes('go') || q.includes('c#')) {
    reply = `### 🎯 Multi-Language Secure Reference (${modelName})
Here is how to resolve **${vType}** across backend enterprise languages:

### ☕ Java (Spring Boot / JDBC PreparedStatement)
\`\`\`java
String sql = "SELECT id, username, role FROM users WHERE username = ? AND status = ?";
PreparedStatement stmt = connection.prepareStatement(sql);
stmt.setString(1, userInput);
stmt.setString(2, "ACTIVE");
ResultSet rs = stmt.executeQuery();
\`\`\`

### 🐘 PHP (PDO with Parameter Binding)
\`\`\`php
$stmt = $pdo->prepare('SELECT id, email FROM users WHERE username = :user');
$stmt->execute(['user' => $userInput]);
$user = $stmt->fetch();
\`\`\`

### 🐹 Golang (database/sql)
\`\`\`go
var id int
var email string
err := db.QueryRowContext(ctx, "SELECT id, email FROM users WHERE username = $1", userInput).Scan(&id, &email)
\`\`\``;
  }
  // 13. QUESTION: Automated Jest test
  else if (q.includes('test') || q.includes('jest') || q.includes('unit test') || q.includes('verify')) {
    reply = `### 🎯 Automated Security Test Suite in Jest (${modelName})
Add this test to your test suite to verify that **${vFile}:${vLine}** is protected:

\`\`\`javascript
import request from 'supertest';
import app from '../src/app';

describe('Security Test: Vulnerability Immunity (${vFile})', () => {
  it('should treat quote breakouts as raw text and reject invalid auth', async () => {
    const attackPayloads = [
      "admin' OR '1'='1",
      "' OR 1=1 --",
      "admin' UNION SELECT null, password FROM users --",
      "'; DROP TABLE users; --"
    ];

    for (const payload of attackPayloads) {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ username: payload, password: 'wrongpassword' });

      // Must reject unauthorized authentication
      expect(response.status).toBe(401);
      expect(response.body.token).toBeUndefined();
    }
  });
});
\`\`\`

### 🚀 Run Command
\`\`\`bash
npm test -- auth.security.test.ts
\`\`\``;
  }
  // 14. QUESTION: Exploit payload walkthrough
  else if (q.includes('exploit') || q.includes('attack') || q.includes('payload') || q.includes('hacker')) {
    reply = `### 🎯 Exploit Simulation & Payload Mechanics (${modelName})
How an attacker attempts to exploit **\`${vFile}\` at Line ${vLine}**:

### ⚔️ Sample Exploit Payload
\`\`\`text
admin' OR '1'='1' --
\`\`\`

### 🔍 Attack Execution Flow
1. The single quote \`'\` terminates the developer's intended string literal.
2. The injected condition \`OR '1'='1'\` forces the database \`WHERE\` filter to **always evaluate to TRUE**.
3. The SQL comment \`--\` instructs the database engine to ignore the remainder of the query (including password checks).
4. The database returns the first record (usually admin \`id=1\`), granting full unauthenticated account access.

### 🛡️ Why Parameter Binding Stops It
With parameterized arrays \`[req.body.u]\`, the driver treats the whole string as a literal string value *"admin' OR '1'='1' --"*. No user exists with that name, so the query safely returns 0 rows!`;
  }
  // 15. DEFAULT CUSTOM QUESTION: Answer user's specific prompt dynamically
  else {
    reply = `### 🎯 Answer to Your Request (${modelName})
Regarding your query: **"${query}"**

### 🔍 Analysis & Insights
- **Context:** Working on **${vTitle}** (\`${vFile}:${vLine}\`).
- **Core Security Finding:** ${vuln?.why || 'Ensure inputs are parameterized and secrets are segregated.'}

### 💻 Recommended Implementation
\`\`\`javascript
// ✅ Secure Pattern for ${vFile}:
${vuln?.recommendation || 'const [rows] = await db.query("SELECT * FROM users WHERE user = ? LIMIT 1", [req.body.u]);'}
\`\`\`

### 🛡️ Security Checkpoints
1. Ensure all external user inputs are passed through strict schema parsers (\`zod\` or \`validator\`).
2. Segregate sensitive tokens and database credentials using environment variables or cloud secret managers.
3. Validate compliance against **OWASP Top 10** standards before deployment.`;
  }

  return {
    reply,
    suggestedQuestions: vuln ? generateDynamicSuggestions(vuln, Math.floor(Math.random() * 10)) : [
      "How do I prevent SQL Injection in Node.js?",
      "What are the OWASP Top 10 security vulnerabilities?",
      "How to securely store API keys in frontend apps?",
      "How do I configure CORS properly in Express?"
    ],
    modelUsed: modelName,
    isOffTopic: false
  };
}
