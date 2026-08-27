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
  }
};

export function getSecurityKnowledge(type: string): SecurityKnowledgeEntry {
  const normalized = (type || '').toUpperCase().replace(/[-\s]/g, '_');
  if (SECURITY_KNOWLEDGE_MAP[normalized]) {
    return SECURITY_KNOWLEDGE_MAP[normalized];
  }
  return SECURITY_KNOWLEDGE_MAP['SQL_INJECTION'];
}
