export interface OfficialDoc {
  title: string;
  organization: string;
  url: string;
  badge: string;
  description: string;
}

export interface VideoTutorial {
  title: string;
  channel: string;
  duration: string;
  url: string;
  embedId?: string; // YouTube video ID for embedded player
  level: 'Beginner' | 'Intermediate' | 'Deep Dive';
  description?: string;
}

export interface CommunityThread {
  platform: 'Reddit' | 'StackOverflow';
  subredditOrTag: string;
  title: string;
  url: string;
  highlight: string;
}

export interface SecurityKnowledgeEntry {
  standardCode: string;
  standardName: string;
  cwe: string;
  videoTutorials: VideoTutorial[];
  officialDocs: OfficialDoc[];
  communityThreads: CommunityThread[];
  stepByStepGuide: string[];
  sampleFix: {
    original: string;
    fixed: string;
    explanation: string;
    whyThisFix: string;
  };
}

export const SECURITY_KNOWLEDGE_MAP: Record<string, SecurityKnowledgeEntry> = {
  SQL_INJECTION: {
    standardCode: 'OWASP Top 10 A03:2021',
    standardName: 'SQL Injection (SQLi) & Query Manipulation',
    cwe: 'CWE-89',
    videoTutorials: [
      {
        title: 'SQL Injection in 100 Seconds',
        channel: 'Fireship',
        duration: '2:14 min',
        embedId: '2OPVViV-Gyc',
        url: 'https://www.youtube.com/watch?v=2OPVViV-Gyc',
        level: 'Beginner',
        description: 'Rapid, visual overview of how string concatenation in SQL queries leads to complete database compromise.'
      },
      {
        title: 'How to Prevent SQL Injection in Node.js & Express',
        channel: 'Web Dev Simplified',
        duration: '9:45 min',
        url: 'https://www.youtube.com/results?search_query=how+to+prevent+sql+injection+node+js+web+dev+simplified',
        level: 'Intermediate',
        description: 'Hands-on tutorial demonstrating parameterized queries and prepared statements.'
      },
      {
        title: 'How SQL Injection Works (Under the Hood)',
        channel: 'Computerphile',
        duration: '11:20 min',
        embedId: '_jKylhJtPmI',
        url: 'https://www.youtube.com/watch?v=_jKylhJtPmI',
        level: 'Deep Dive',
        description: 'Detailed computer science breakdown of SQL parser injection vectors.'
      }
    ],
    officialDocs: [
      {
        title: 'SQL Injection Prevention Cheat Sheet',
        organization: 'OWASP Foundation',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html',
        badge: 'Industry Standard',
        description: 'Official OWASP guidelines on parameterized queries, ORM safety, and defense-in-depth.'
      },
      {
        title: 'Prepared Statements & Safe Queries Guide',
        organization: 'Node.js / MySQL2 Docs',
        url: 'https://sidorares.github.io/node-mysql2/docs/documentation/prepared-statements',
        badge: 'Official Docs',
        description: 'How to use question-mark placeholder parameters in Node.js SQL drivers.'
      }
    ],
    communityThreads: [
      {
        platform: 'StackOverflow',
        subredditOrTag: 'node.js / mysql',
        title: 'How to properly parameterize SQL queries in Node.js to stop injection?',
        url: 'https://stackoverflow.com/questions/8276707/how-to-prevent-sql-injection-in-node-js',
        highlight: 'Accepted answer with 1,400+ upvotes explaining placeholder arrays [?]'
      },
      {
        platform: 'Reddit',
        subredditOrTag: 'r/webdev',
        title: 'Why string concatenation in SQL queries is still the #1 rookie mistake in 2026',
        url: 'https://www.reddit.com/r/webdev/search/?q=sql+injection+prepared+statements',
        highlight: 'Community discussion on why ORMs (Prisma, Drizzle) prevent SQLi'
      }
    ],
    stepByStepGuide: [
      'Identify the raw SQL string concatenation in your database query.',
      'Replace dynamic variable strings (${variable} or + variable) with SQL placeholder parameter characters (? for MySQL/SQLite, $1 for PostgreSQL).',
      'Pass the user input values as an array parameter in the database query method: db.query(sql, [userInput]).',
      'Consider switching to an ORM/Query Builder like Prisma or Drizzle for automatic type-safe parameterization.'
    ],
    sampleFix: {
      original: `// ❌ VULNERABLE: Direct string concatenation
const query = "SELECT * FROM users WHERE username = '" + req.body.username + "' AND password = '" + req.body.password + "'";
const [rows] = await db.query(query);`,
      fixed: `// ✅ SECURE: Parameterized prepared statement bindings
const query = "SELECT id, username, password_hash FROM users WHERE username = ? LIMIT 1";
const [rows] = await db.query(query, [req.body.username]);`,
      explanation: 'Replaced unescaped string interpolation with parameterized SQL query placeholders (?).',
      whyThisFix: 'The database driver treats user input strictly as literal data values rather than executable SQL syntax commands.'
    }
  },

  HARDCODED_CREDENTIALS: {
    standardCode: 'CWE-798 | SOC2 Access Controls',
    standardName: 'Exposed API Keys & Hardcoded Secrets',
    cwe: 'CWE-798',
    videoTutorials: [
      {
        title: 'Never Leak Your API Keys Again! (.env in 100 Seconds)',
        channel: 'Fireship',
        duration: '2:30 min',
        url: 'https://www.youtube.com/results?search_query=how+to+hide+api+keys+dotenv+fireship',
        level: 'Beginner',
        description: 'How to use dotenv and .gitignore to keep private keys safe from GitHub bots.'
      },
      {
        title: 'How to Hide API Keys in Node.js / React (dotenv Tutorial)',
        channel: 'Web Dev Simplified',
        duration: '7:45 min',
        url: 'https://www.youtube.com/results?search_query=how+to+hide+api+keys+web+dev+simplified',
        level: 'Intermediate',
        description: 'Step-by-step walkthrough of creating environment variables and hiding secrets.'
      }
    ],
    officialDocs: [
      {
        title: 'Best Practices for Managing AWS Access Keys',
        organization: 'Amazon Web Services (AWS)',
        url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html#keep-credentials-secret',
        badge: 'Official Cloud Guide',
        description: 'AWS official recommendations for IAM roles, secret rotation, and environment isolation.'
      },
      {
        title: 'Stripe API Key Security & Restricted Keys',
        organization: 'Stripe Official Docs',
        url: 'https://stripe.com/docs/keys',
        badge: 'Payment Security',
        description: 'Keeping Stripe Secret Keys safe and preventing unauthorized billing and refund calls.'
      }
    ],
    communityThreads: [
      {
        platform: 'Reddit',
        subredditOrTag: 'r/aws',
        title: 'Accidentally pushed AWS key to GitHub - Got a $10,000 bill in 4 hours',
        url: 'https://www.reddit.com/r/aws/search/?q=pushed+key+to+github+bill',
        highlight: 'Real-world cautionary tale of automated crypto-mining bots scraping commits'
      }
    ],
    stepByStepGuide: [
      'Immediately revoke and rotate the exposed credential in your cloud/API provider dashboard.',
      'Create a .env file in the root directory of your project.',
      'Add the secret variable inside .env: API_KEY=your_actual_secret_here.',
      'Add .env to your .gitignore file so Git never tracks it.',
      'Load the key in your code via process.env.API_KEY using the dotenv package.'
    ],
    sampleFix: {
      original: `// ❌ VULNERABLE: Plaintext secret key in source file
const AWS_SECRET_KEY = "AKIA_EXPOSED_AWS_ACCESS_KEY_SAMPLE";
const STRIPE_SECRET = "sk_live_sample_stripe_secret_key_12345";`,
      fixed: `// ✅ SECURE: Loaded from protected environment variables
import dotenv from 'dotenv';
dotenv.config();

const AWS_SECRET_KEY = process.env.AWS_SECRET_KEY;
const STRIPE_SECRET = process.env.STRIPE_SECRET_KEY;

if (!AWS_SECRET_KEY || !STRIPE_SECRET) {
  throw new Error("Missing required credentials in environment configuration!");
}`,
      explanation: 'Moved plaintext secrets to environment variables and loaded via process.env.',
      whyThisFix: 'Prevents credential harvesting by automated repository crawlers and protects production infrastructure.'
    }
  },

  XSS: {
    standardCode: 'OWASP Top 10 A03:2021',
    standardName: 'Cross-Site Scripting (XSS) & DOM Hijacking',
    cwe: 'CWE-79',
    videoTutorials: [
      {
        title: 'Cross-Site Scripting (XSS) Explained in 5 Minutes',
        channel: 'NetworkChuck',
        duration: '5:40 min',
        url: 'https://www.youtube.com/results?search_query=xss+explained+networkchuck',
        level: 'Beginner',
        description: 'Visual demonstration of how hackers inject JavaScript into websites to steal session cookies.'
      },
      {
        title: 'XSS Injection Explained & How to Prevent it in JavaScript',
        channel: 'PwnFunction',
        duration: '8:15 min',
        url: 'https://www.youtube.com/results?search_query=xss+injection+pwnfunction',
        level: 'Intermediate',
        description: 'Deep dive into DOM-based, Reflected, and Stored XSS attack vectors.'
      }
    ],
    officialDocs: [
      {
        title: 'Cross-Site Scripting Prevention Cheat Sheet',
        organization: 'OWASP Foundation',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html',
        badge: 'Industry Standard',
        description: 'Comprehensive sanitization and encoding rules for HTML contexts.'
      },
      {
        title: 'Cross-Site Scripting (XSS) Overview & Examples',
        organization: 'Mozilla MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Glossary/Cross-site_scripting',
        badge: 'Web Standard',
        description: 'How malicious scripts steal session cookies and hijack browser DOM.'
      }
    ],
    communityThreads: [
      {
        platform: 'StackOverflow',
        subredditOrTag: 'reactjs / xss',
        title: 'How to safely render user HTML without dangerouslySetInnerHTML vulnerability?',
        url: 'https://stackoverflow.com/questions/33124061/how-to-sanitize-html-in-react',
        highlight: 'Recommends DOMPurify for client-side HTML sanitization'
      }
    ],
    stepByStepGuide: [
      'Avoid using dangerous properties like innerHTML or dangerouslySetInnerHTML with untrusted user input.',
      'Use safe text insertion like element.textContent or standard React JSX expressions ({userComment}) which auto-escape HTML.',
      'If you must render rich HTML, sanitize the input using the DOMPurify library (npm i dompurify).'
    ],
    sampleFix: {
      original: `// ❌ VULNERABLE: Raw HTML injection
const userBio = req.query.bio;
document.getElementById('bio').innerHTML = userBio;`,
      fixed: `// ✅ SECURE: Sanitized DOM insertion or textContent
import DOMPurify from 'dompurify';
const cleanBio = DOMPurify.sanitize(req.query.bio || '');
document.getElementById('bio').textContent = cleanBio;`,
      explanation: 'Sanitized input using DOMPurify and replaced innerHTML with safe textContent.',
      whyThisFix: 'Prevents injected JavaScript from executing in victim browsers and stealing session cookies.'
    }
  },

  COMMAND_INJECTION: {
    standardCode: 'OWASP Top 10 A03:2021',
    standardName: 'OS Command Injection & Remote Code Execution',
    cwe: 'CWE-78',
    videoTutorials: [
      {
        title: 'Command Injection Explained with Real Examples',
        channel: 'PwnFunction',
        duration: '7:15 min',
        url: 'https://www.youtube.com/results?search_query=command+injection+pwnfunction',
        level: 'Intermediate',
        description: 'How shell metacharacters (; && |) allow attackers to run arbitrary terminal commands.'
      },
      {
        title: 'Command Injection in 100 Seconds',
        channel: 'Security Explained',
        duration: '2:40 min',
        url: 'https://www.youtube.com/results?search_query=command+injection+in+100+seconds',
        level: 'Beginner',
        description: 'Quick visual guide to preventing command injection in backend applications.'
      }
    ],
    officialDocs: [
      {
        title: 'OS Command Injection Defense Guide',
        organization: 'OWASP Foundation',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/OS_Command_Injection_Defense_Cheat_Sheet.html',
        badge: 'Industry Standard',
        description: 'Avoiding shell invocation and using argument array execution.'
      }
    ],
    communityThreads: [
      {
        platform: 'StackOverflow',
        subredditOrTag: 'node.js / child_process',
        title: 'Difference between child_process.exec and child_process.execFile',
        url: 'https://stackoverflow.com/questions/22312680/difference-between-exec-and-execfile-in-nodejs',
        highlight: 'Explains why execFile bypasses shell interpreters and prevents RCE'
      }
    ],
    stepByStepGuide: [
      'Stop using child_process.exec() with concatenated strings.',
      'Validate that user input strictly matches expected character sets (e.g. regex whitelist for IP or hostname).',
      'Use child_process.execFile() or spawn() passing arguments in an array: execFile("ping", ["-c", "1", host]).'
    ],
    sampleFix: {
      original: `// ❌ VULNERABLE: Spawns shell with unescaped argument
const { exec } = require('child_process');
exec("ping -c 1 " + req.body.host, (err, stdout) => res.send(stdout));`,
      fixed: `// ✅ SECURE: execFile with argument array (No Shell)
const { execFile } = require('child_process');
if (!/^[a-zA-Z0-9.-]+$/.test(req.body.host)) {
  return res.status(400).json({ error: 'Invalid hostname format' });
}
execFile('ping', ['-c', '1', req.body.host], (err, stdout) => res.send(stdout));`,
      explanation: 'Replaced exec with execFile and validated hostname format with regex.',
      whyThisFix: 'Prevents attackers from appending metacharacters (; && |) to run arbitrary system shell commands.'
    }
  },

  INSECURE_CONFIG: {
    standardCode: 'OWASP Top 10 A05:2021',
    standardName: 'Security Misconfiguration & Permissive CORS',
    cwe: 'CWE-942',
    videoTutorials: [
      {
        title: 'CORS in 100 Seconds',
        channel: 'Fireship',
        duration: '2:25 min',
        url: 'https://www.youtube.com/results?search_query=cors+in+100+seconds+fireship',
        level: 'Beginner',
        description: 'Cross-Origin Resource Sharing explained simply with animation and common errors.'
      },
      {
        title: 'How to Fix CORS Errors Properly in Express & Node.js',
        channel: 'Web Dev Simplified',
        duration: '11:15 min',
        url: 'https://www.youtube.com/results?search_query=how+to+fix+cors+error+web+dev+simplified',
        level: 'Intermediate',
        description: 'How to configure origin whitelisting without dangerous wildcard settings.'
      }
    ],
    officialDocs: [
      {
        title: 'CORS Security Best Practices',
        organization: 'Mozilla MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS',
        badge: 'Web Standard',
        description: 'Why Access-Control-Allow-Origin: * combined with credentials leaks private user data.'
      }
    ],
    communityThreads: [
      {
        platform: 'StackOverflow',
        subredditOrTag: 'cors / express',
        title: 'How to allow multiple specific domains in Express CORS?',
        url: 'https://stackoverflow.com/questions/46288437/set-cookies-for-cross-origin-requests',
        highlight: 'Allowlist callback pattern in Express cors({ origin: [...] })'
      }
    ],
    stepByStepGuide: [
      'Remove wildcard origin: * if your application uses authentication cookies or credentials: true.',
      'Define an explicit array of trusted domain URLs that are allowed to make API requests.',
      'Configure the CORS middleware to check incoming origin headers against this allowlist.'
    ],
    sampleFix: {
      original: `// ❌ VULNERABLE: Insecure wildcard with credentials
app.use(cors({ origin: '*', credentials: true }));`,
      fixed: `// ✅ SECURE: Specific whitelist of trusted domains
const ALLOWED_ORIGINS = ['https://myapp.com', 'https://app.myapp.com'];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('CORS access blocked by VibeGuard security policy'));
    }
  },
  credentials: true
}));`,
      explanation: 'Replaced wildcard CORS with strict origin domain allowlisting.',
      whyThisFix: 'Prevents unauthorized third-party websites from making authenticated credentialed requests on behalf of users.'
    }
  },

  UNSAFE_EVAL: {
    standardCode: 'OWASP Top 10 A03:2021',
    standardName: 'Arbitrary Code Execution via dynamic eval()',
    cwe: 'CWE-95',
    videoTutorials: [
      {
        title: 'Why eval() is Evil in JavaScript',
        channel: 'Web Dev Simplified',
        duration: '6:30 min',
        url: 'https://www.youtube.com/results?search_query=why+eval+is+evil+javascript',
        level: 'Beginner',
        description: 'Real-world demonstration of why running dynamic strings through eval() breaks security.'
      }
    ],
    officialDocs: [
      {
        title: 'Never use eval() - MDN JavaScript Reference',
        organization: 'Mozilla MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/eval#never_use_eval!',
        badge: 'Language Standard',
        description: 'Official MDN guidelines on the extreme dangers and security vulnerabilities of eval().'
      }
    ],
    communityThreads: [
      {
        platform: 'StackOverflow',
        subredditOrTag: 'javascript / security',
        title: 'Safe alternative to eval() for calculating dynamic expressions',
        url: 'https://stackoverflow.com/questions/2818945/is-there-a-safe-alternative-to-eval',
        highlight: 'Recommends mathjs or AST parsers instead of eval()'
      }
    ],
    stepByStepGuide: [
      'Locate where eval() or new Function() is being used in your application.',
      'If you are parsing structured JSON data, replace eval() with JSON.parse().',
      'If you are evaluating mathematical expressions, use a dedicated math parser like mathjs or an AST calculator.'
    ],
    sampleFix: {
      original: `// ❌ VULNERABLE: Arbitrary code execution via eval()
const result = eval(req.body.calculation);`,
      fixed: `// ✅ SECURE: Safe JSON parsing or mathematical parser
const parsed = JSON.parse(req.body.payload);`,
      explanation: 'Replaced dynamic evaluation with safe structured parsing.',
      whyThisFix: 'Eliminates remote code execution (RCE) and process takeover.'
    }
  },

  WEAK_AUTHENTICATION: {
    standardCode: 'OWASP Top 10 A02:2021',
    standardName: 'Cryptographic Failures & Weak Password Hashing',
    cwe: 'CWE-328',
    videoTutorials: [
      {
        title: 'How to Hash Passwords Properly (bcrypt & Argon2)',
        channel: 'Web Dev Simplified',
        duration: '10:15 min',
        url: 'https://www.youtube.com/results?search_query=how+to+hash+passwords+bcrypt+web+dev+simplified',
        level: 'Beginner',
        description: 'Why MD5/SHA1 are obsolete and how to hash passwords safely with bcrypt salt rounds.'
      },
      {
        title: 'Password Hashing in 100 Seconds',
        channel: 'Fireship',
        duration: '2:15 min',
        url: 'https://www.youtube.com/results?search_query=password+hashing+in+100+seconds',
        level: 'Beginner',
        description: 'How rainbow tables break fast hashes and why salted slow hashes are required.'
      }
    ],
    officialDocs: [
      {
        title: 'Password Storage Cheat Sheet',
        organization: 'OWASP Foundation',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html',
        badge: 'Industry Standard',
        description: 'Recommended algorithms: Argon2id, bcrypt, PBKDF2 with work factors.'
      }
    ],
    communityThreads: [
      {
        platform: 'StackOverflow',
        subredditOrTag: 'node.js / bcrypt',
        title: 'How to hash passwords with bcrypt in Node.js Express',
        url: 'https://stackoverflow.com/questions/48799894/trying-to-hash-a-password-using-bcrypt-in-node-js',
        highlight: 'Accepted answer with complete registration and login hashing example'
      }
    ],
    stepByStepGuide: [
      'Stop using MD5, SHA1, or plain SHA256 for password hashing.',
      'Install a salted hashing library: npm install bcrypt @types/bcrypt.',
      'Hash password before saving: const hash = await bcrypt.hash(password, 10).',
      'Verify password on login: const isValid = await bcrypt.compare(password, hash).'
    ],
    sampleFix: {
      original: `// ❌ VULNERABLE: Deprecated MD5/SHA1 hash
const hash = crypto.createHash('md5').update(password).digest('hex');`,
      fixed: `// ✅ SECURE: Strong bcrypt salted hashing
import bcrypt from 'bcrypt';
const saltRounds = 10;
const hash = await bcrypt.hash(password, saltRounds);`,
      explanation: 'Replaced weak MD5 hash with salted bcrypt key derivation.',
      whyThisFix: 'bcrypt introduces adaptive work factor and cryptographic salts to protect against rainbow table and GPU brute-force attacks.'
    }
  },

  MISSING_GITIGNORE_ENV: {
    standardCode: 'CWE-200 | Git Security Hygiene',
    standardName: 'Missing .env in .gitignore & Credential Leak Risk',
    cwe: 'CWE-200',
    videoTutorials: [
      {
        title: 'Gitignore in 100 Seconds',
        channel: 'Fireship',
        duration: '2:12 min',
        embedId: 'IBz_t6_r0jI',
        url: 'https://www.youtube.com/watch?v=IBz_t6_r0jI',
        level: 'Beginner',
        description: 'Why .gitignore is mandatory before your first git commit and how to hide .env secrets.'
      },
      {
        title: 'How to Remove .env from Git History (BFG Repo-Cleaner Tutorial)',
        channel: 'Web Dev Simplified',
        duration: '8:30 min',
        url: 'https://www.youtube.com/results?search_query=how+to+remove+env+from+git+history',
        level: 'Intermediate',
        description: 'Complete guide to purging committed credentials from git commit logs.'
      }
    ],
    officialDocs: [
      {
        title: 'Ignoring Files & Managing .gitignore',
        organization: 'GitHub Official Docs',
        url: 'https://docs.github.com/en/get-started/getting-started-with-git/ignoring-files',
        badge: 'Industry Standard',
        description: 'Official GitHub documentation on configuring .gitignore to prevent secret leaks.'
      },
      {
        title: 'Git Secrets Best Practices & Pre-Commit Guards',
        organization: 'OWASP Foundation',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html',
        badge: 'Security Standard',
        description: 'OWASP recommendations on git pre-commit hooks, secret detection, and key isolation.'
      }
    ],
    communityThreads: [
      {
        platform: 'StackOverflow',
        subredditOrTag: 'git / .gitignore',
        title: 'Why is .gitignore not ignoring my .env file after git add .?',
        url: 'https://stackoverflow.com/questions/1139762/ignore-files-that-have-already-been-committed-to-a-git-repository',
        highlight: 'Accepted answer with 3,500+ upvotes explaining git rm --cached .env'
      },
      {
        platform: 'Reddit',
        subredditOrTag: 'r/programming',
        title: 'Pushed production .env to public GitHub - Automated bot stole credentials in 15 seconds',
        url: 'https://www.reddit.com/r/programming/search/?q=pushed+env+to+github',
        highlight: 'Community breakdown of automated key harvesting bots scraping public GitHub events'
      }
    ],
    stepByStepGuide: [
      'Create a .gitignore file in the root directory of your repository immediately upon git init.',
      'Add .env, .env.local, .env.*.local, *.pem, and *.key to the .gitignore file.',
      'If .env was already committed to Git cache, untrack it: git rm --cached .env',
      'Commit your .gitignore file before staging application source files: git commit -m "chore: add .gitignore"',
      'If sensitive keys were pushed to a public remote, immediately rotate and revoke the secrets in your provider console.'
    ],
    sampleFix: {
      original: `# ❌ VULNERABLE: Incomplete or missing .gitignore
node_modules/
dist/
build/
# .env and certificates are NOT ignored!`,
      fixed: `# ✅ SECURE: Comprehensive .gitignore secret protection
.env
.env.local
.env.*.local
.env.production
*.pem
*.key
*.cert`,
      explanation: 'Added .env, .env.local, and certificate file patterns to .gitignore.',
      whyThisFix: 'Prevents Git from tracking and pushing database credentials, API tokens, and private RSA keys to remote repositories.'
    }
  },

  DEFAULT_ADMIN_CREDENTIALS: {
    standardCode: 'CWE-1188 | CIS Benchmark 2.1',
    standardName: 'Hardcoded Default Admin Credentials in Seed Scripts',
    cwe: 'CWE-1188',
    videoTutorials: [
      {
        title: 'Why Default Passwords are a Cyber Disaster',
        channel: 'Computerphile',
        duration: '9:40 min',
        url: 'https://www.youtube.com/results?search_query=default+passwords+security+vulnerability',
        level: 'Beginner',
        description: 'How threat actors use credential dictionaries to target default admin accounts on new deployments.'
      },
      {
        title: 'Secure Database Seeding & Admin Bootstrap in Node.js',
        channel: 'Traversy Media',
        duration: '11:15 min',
        url: 'https://www.youtube.com/results?search_query=secure+database+seed+script+nodejs',
        level: 'Intermediate',
        description: 'How to safely seed databases with randomized initial credentials and forced password changes.'
      }
    ],
    officialDocs: [
      {
        title: 'Database Security & Initialization Cheat Sheet',
        organization: 'OWASP Foundation',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html',
        badge: 'Industry Standard',
        description: 'Official OWASP rules banning hardcoded default accounts and static master passwords.'
      },
      {
        title: 'CIS Benchmark for Account & Password Management',
        organization: 'CIS Security Benchmarks',
        url: 'https://www.cisecurity.org/cis-benchmarks',
        badge: 'Compliance Standard',
        description: 'Mandates unique randomized passwords on installation and prompt credential change.'
      }
    ],
    communityThreads: [
      {
        platform: 'StackOverflow',
        subredditOrTag: 'prisma / node.js',
        title: 'How to securely seed initial admin user in production without hardcoding passwords?',
        url: 'https://stackoverflow.com/questions/68798059/how-to-seed-admin-user-securely-with-prisma',
        highlight: 'Recommends generating crypto-random temporary password or loading from process.env.ADMIN_INITIAL_PASSWORD'
      },
      {
        platform: 'Reddit',
        subredditOrTag: 'r/netsec',
        title: 'Attacker took over production SaaS via default admin123 password left in seed script',
        url: 'https://www.reddit.com/r/netsec/search/?q=default+admin+credentials+seed',
        highlight: 'Post-mortem of a startup database breach caused by leaving seed.js active in production'
      }
    ],
    stepByStepGuide: [
      'Locate seed scripts (seed.js, seed.ts, init.sql) containing static default credentials like admin@app.com or admin123.',
      'Refactor the seed script to read the initial admin password from an environment variable (process.env.INITIAL_ADMIN_PASSWORD).',
      'If no password is provided in ENV, generate a dynamic cryptographically secure random password using crypto.randomBytes(16).toString("hex").',
      'Hash the password using a strong algorithm like bcrypt (12 rounds) or Argon2id.',
      'Set a mustChangePasswordOnFirstLogin: true flag in the user database table to enforce immediate credential rotation on first admin login.'
    ],
    sampleFix: {
      original: `// ❌ VULNERABLE: Hardcoded default admin credentials in seed script
await User.create({
  email: 'admin@app.com',
  passwordHash: 'admin123',
  role: 'admin'
});`,
      fixed: `// ✅ SECURE: Dynamic password generation with forced first-login password rotation
import crypto from 'crypto';
import bcrypt from 'bcrypt';

const tempPassword = process.env.INITIAL_ADMIN_PASSWORD || crypto.randomBytes(16).toString('hex');
const passwordHash = await bcrypt.hash(tempPassword, 12);

await User.create({
  email: process.env.INITIAL_ADMIN_EMAIL || 'admin@app.com',
  passwordHash,
  role: 'admin',
  mustChangePasswordOnFirstLogin: true
});

if (!process.env.INITIAL_ADMIN_PASSWORD) {
  console.log(\`[BOOTSTRAP] Generated Initial Admin Password: \${tempPassword}\`);
}`,
      explanation: 'Replaced hardcoded static password with dynamic cryptographic generation and forced password change flag.',
      whyThisFix: 'Prevents unauthorized administrative takeover by attackers scanning newly deployed systems for well-known default passwords.'
    }
  },

  AUTH_BYPASS: {
    standardCode: 'OWASP Top 10 A01:2021 | CWE-287',
    standardName: 'Broken Authentication & Access Control Bypass',
    cwe: 'CWE-287',
    videoTutorials: [
      {
        title: 'Authentication & Authorization Flaws Explained',
        channel: 'PwnFunction',
        duration: '9:20 min',
        embedId: 'EoaDgAg-57M',
        url: 'https://www.youtube.com/results?search_query=authentication+bypass+pwnfunction',
        level: 'Intermediate',
        description: 'How missing authorization middleware and client-side trust lead to full auth bypass.'
      },
      {
        title: 'JWT Security Best Practices & Token Verification',
        channel: 'Web Dev Simplified',
        duration: '11:45 min',
        embedId: '7Q17ubqLfaM',
        url: 'https://www.youtube.com/results?search_query=jwt+authentication+security+web+dev+simplified',
        level: 'Intermediate',
        description: 'Implementing robust server-side token checks and avoiding none-algorithm exploits.'
      }
    ],
    officialDocs: [
      {
        title: 'Authentication Cheat Sheet',
        organization: 'OWASP Foundation',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html',
        badge: 'Industry Standard',
        description: 'OWASP guidelines on session management, MFA, and multi-factor defense.'
      }
    ],
    communityThreads: [
      {
        platform: 'StackOverflow',
        subredditOrTag: 'express / jwt',
        title: 'How to properly verify JWT in Express route middleware without bypass vulnerabilities',
        url: 'https://stackoverflow.com/questions/39926104/how-to-verify-jwt-token-in-express-js',
        highlight: 'Explains strict signature verification and expiry checks'
      }
    ],
    stepByStepGuide: [
      'Ensure all protected routes require authenticated session tokens or API keys.',
      'Validate token signatures strictly with cryptographically sound secrets (minimum 256-bit).',
      'Never trust client-side role claims without verifying against database records.'
    ],
    sampleFix: {
      original: `// ❌ VULNERABLE: Client-controlled role trust
app.get('/api/admin', (req, res) => {
  if (req.headers['x-role'] === 'admin') return res.json({ data: 'secrets' });
});`,
      fixed: `// ✅ SECURE: Cryptographically verified JWT auth middleware
import jwt from 'jsonwebtoken';
app.get('/api/admin', verifyToken, requireRole('admin'), (req, res) => {
  res.json({ data: 'secrets' });
});`,
      explanation: 'Replaced unverified client header with signed JWT token and role authorization middleware.',
      whyThisFix: 'Prevents unauthorized users from escalating privileges by injecting fake header values.'
    }
  },

  MISSING_RATE_LIMITING: {
    standardCode: 'OWASP Top 10 A07:2021 | CWE-307',
    standardName: 'Missing Rate Limiting on Auth Endpoints',
    cwe: 'CWE-307',
    videoTutorials: [
      {
        title: 'How to Rate Limit an API in Node.js (express-rate-limit Tutorial)',
        channel: 'Web Dev Simplified',
        duration: '6:15 min',
        embedId: 'm4x3kvd7lF4',
        url: 'https://www.youtube.com/results?search_query=express+rate+limit+web+dev+simplified',
        level: 'Beginner',
        description: 'Learn how to prevent brute-force attacks and credential stuffing with express-rate-limit.'
      },
      {
        title: 'Brute Force Attacks & Rate Limiting Explained in 100 Seconds',
        channel: 'Fireship',
        duration: '2:20 min',
        url: 'https://www.youtube.com/results?search_query=brute+force+attacks+fireship',
        level: 'Beginner',
        description: 'Visual breakdown of why unthrottled endpoints allow massive botnet dictionary attacks.'
      }
    ],
    officialDocs: [
      {
        title: 'OWASP Authentication Cheat Sheet - Rate Limiting & Account Lockout',
        organization: 'OWASP Foundation',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#protecting-against-automated-attacks',
        badge: 'OWASP Standard',
        description: 'Industry-standard guidelines for throttling authentication attempts, IP-based limits, and captcha triggers.'
      },
      {
        title: 'express-rate-limit Official Documentation',
        organization: 'Express.js Community',
        url: 'https://github.com/express-rate-limit/express-rate-limit',
        badge: 'Library Guide',
        description: 'Basic and distributed Redis rate-limiting middleware configuration for Express applications.'
      }
    ],
    communityThreads: [
      {
        platform: 'Reddit',
        subredditOrTag: 'r/node',
        title: 'Why you should ALWAYS put rate limiting on your /api/login and /api/register routes',
        url: 'https://www.reddit.com/r/node/search/?q=rate+limit+auth+login',
        highlight: 'Community war stories about unthrottled APIs getting overwhelmed by dark web credential stuffing lists.'
      },
      {
        platform: 'StackOverflow',
        subredditOrTag: 'express / security',
        title: 'Best practice for implementing rate limiting on login routes in Node.js',
        url: 'https://stackoverflow.com/questions/42168341/how-to-rate-limit-login-attempts-in-node-express',
        highlight: 'Explains windowMs, max count, and custom error handling responses.'
      }
    ],
    stepByStepGuide: [
      'Install `express-rate-limit` via `npm install express-rate-limit`.',
      'Create a dedicated authentication limiter instance with strict limits (e.g. 5 attempts per 15 minutes).',
      'Attach the rate limiter middleware directly before your `/api/login`, `/api/register`, `/api/forgot-password`, or `/api/verify-otp` route handlers.',
      'Return a friendly 429 Too Many Requests response with standard `Retry-After` headers.'
    ],
    sampleFix: {
      original: `// ❌ VULNERABLE: No rate limiting on login endpoint
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  res.json({ token: generateJWT(user) });
});`,
      fixed: `// ✅ SECURE: Strict Rate Limiting on Auth Endpoints
import rateLimit from 'express-rate-limit';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Maximum 5 attempts per IP
  message: { error: 'Too many login attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false
});

app.post('/api/login', authLimiter, async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  res.json({ token: generateJWT(user) });
});`,
      explanation: 'Attached `authLimiter` middleware to throttle requests to a maximum of 5 attempts every 15 minutes per IP address.',
      whyThisFix: 'Blocks automated brute-force password guessers and credential stuffing scripts by returning HTTP 429 after 5 failed attempts.'
    }
  },

  SESSION_FIXATION: {
    standardCode: 'OWASP Top 10 A07:2021 | CWE-384',
    standardName: 'Session Fixation Vulnerability on Authentication',
    cwe: 'CWE-384',
    videoTutorials: [
      {
        title: 'Session Fixation Attacks & How to Stop Them (Cybersecurity)',
        channel: 'PwnFunction',
        duration: '4:50 min',
        url: 'https://www.youtube.com/results?search_query=session+fixation+attack+explained',
        level: 'Intermediate',
        description: 'Deep dive animation into session identifier reuse and cookie fixation exploitation.'
      },
      {
        title: 'Express Sessions & Security Best Practices',
        channel: 'Dave Gray',
        duration: '8:30 min',
        url: 'https://www.youtube.com/results?search_query=express+session+security+best+practices',
        level: 'Intermediate',
        description: 'How to safely handle session IDs, cookies, and session regeneration in Node.js.'
      }
    ],
    officialDocs: [
      {
        title: 'OWASP Session Management Cheat Sheet - Session ID Renewal',
        organization: 'OWASP Foundation',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#renew-the-session-id-after-any-privilege-level-change',
        badge: 'OWASP Standard',
        description: 'Mandatory requirement to renew the session identifier after any privilege level change, specifically upon authentication.'
      },
      {
        title: 'express-session req.session.regenerate() Guide',
        organization: 'Express.js',
        url: 'https://github.com/expressjs/session#reqsessionregeneratefn',
        badge: 'API Reference',
        description: 'Official API reference for creating a new session ID and discarding the previous anonymous session.'
      }
    ],
    communityThreads: [
      {
        platform: 'StackOverflow',
        subredditOrTag: 'node / session',
        title: 'Why should I call req.session.regenerate upon successful login in Express?',
        url: 'https://stackoverflow.com/questions/24794269/when-should-i-use-req-session-regenerate',
        highlight: 'Explains preventing session fixation by invalidating pre-auth session IDs.'
      },
      {
        platform: 'Reddit',
        subredditOrTag: 'r/netsec',
        title: 'Session Fixation vs Session Hijacking: Clear technical distinctions',
        url: 'https://www.reddit.com/r/netsec/search/?q=session+fixation+vulnerability',
        highlight: 'Detailed discussion on how pre-authenticated cookie injection is exploited.'
      }
    ],
    stepByStepGuide: [
      'Locate the route handler or authentication controller responsible for validating credentials.',
      'Upon verifying credentials, immediately call `req.session.regenerate(callback)`.',
      'Store the authenticated user identifiers (`userId`, `role`, `email`) inside the newly regenerated session.',
      'Call `req.session.save()` before returning the HTTP success response to ensure the new cookie is flushed.'
    ],
    sampleFix: {
      original: `// ❌ VULNERABLE: Keeps old session ID active after login
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await authenticate(username, password);
  if (user) {
    req.session.userId = user.id;
    req.session.role = user.role;
    return res.json({ success: true });
  }
  res.status(401).json({ error: 'Invalid credentials' });
});`,
      fixed: `// ✅ SECURE: Regenerates session ID on login
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await authenticate(username, password);
  if (user) {
    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ error: 'Session renewal failed' });
      req.session.userId = user.id;
      req.session.role = user.role;
      req.session.save((saveErr) => {
        if (saveErr) return res.status(500).json({ error: 'Session save failed' });
        res.json({ success: true, user: { id: user.id, username: user.username } });
      });
    });
    return;
  }
  res.status(401).json({ error: 'Invalid credentials' });
});`,
      explanation: 'Invoked `req.session.regenerate()` immediately upon successful credential validation to assign a brand new session cookie.',
      whyThisFix: 'Prevents session fixation attacks by ensuring any pre-established anonymous session ID cannot be used to access the authenticated account.'
    }
  }
};

function rotateArray<T>(arr: T[], offset: number): T[] {
  if (!arr || arr.length <= 1) return arr;
  const shift = Math.abs(offset) % arr.length;
  return [...arr.slice(shift), ...arr.slice(0, shift)];
}

export function getSecurityKnowledge(type: string, seed: number = 0): SecurityKnowledgeEntry {
  const normalized = (type || '').toUpperCase().replace(/[-\s]/g, '_');
  let base: SecurityKnowledgeEntry;

  if (SECURITY_KNOWLEDGE_MAP[normalized]) {
    base = SECURITY_KNOWLEDGE_MAP[normalized];
  } else if (normalized.includes('RATE_LIMIT') || normalized.includes('BRUTE_FORCE') || normalized.includes('THROTTLE')) {
    base = SECURITY_KNOWLEDGE_MAP['MISSING_RATE_LIMITING'];
  } else if (normalized.includes('SESSION_FIXATION') || normalized.includes('FIXATION') || normalized.includes('REGENERATE')) {
    base = SECURITY_KNOWLEDGE_MAP['SESSION_FIXATION'];
  } else if (normalized.includes('GITIGNORE') || normalized.includes('ENV_LEAK') || normalized.includes('GIT')) {
    base = SECURITY_KNOWLEDGE_MAP['MISSING_GITIGNORE_ENV'];
  } else if (normalized.includes('SEED') || normalized.includes('ADMIN') || normalized.includes('DEFAULT_CRED')) {
    base = SECURITY_KNOWLEDGE_MAP['DEFAULT_ADMIN_CREDENTIALS'];
  } else if (normalized.includes('AUTH') || normalized.includes('BYPASS')) {
    base = SECURITY_KNOWLEDGE_MAP['AUTH_BYPASS'] || SECURITY_KNOWLEDGE_MAP['WEAK_AUTHENTICATION'];
  } else if (normalized.includes('KEY') || normalized.includes('SECRET') || normalized.includes('CREDENTIAL')) {
    base = SECURITY_KNOWLEDGE_MAP['HARDCODED_CREDENTIALS'];
  } else if (normalized.includes('XSS') || normalized.includes('SCRIPT')) {
    base = SECURITY_KNOWLEDGE_MAP['XSS'];
  } else if (normalized.includes('COMMAND') || normalized.includes('RCE') || normalized.includes('SHELL')) {
    base = SECURITY_KNOWLEDGE_MAP['COMMAND_INJECTION'];
  } else if (normalized.includes('CORS') || normalized.includes('CONFIG')) {
    base = SECURITY_KNOWLEDGE_MAP['INSECURE_CONFIG'];
  } else if (normalized.includes('EVAL')) {
    base = SECURITY_KNOWLEDGE_MAP['UNSAFE_EVAL'];
  } else {
    base = SECURITY_KNOWLEDGE_MAP['SQL_INJECTION'];
  }

  if (seed !== 0) {
    return {
      ...base,
      videoTutorials: rotateArray(base.videoTutorials, seed),
      officialDocs: rotateArray(base.officialDocs, seed),
      communityThreads: rotateArray(base.communityThreads, seed)
    };
  }

  return base;
}
