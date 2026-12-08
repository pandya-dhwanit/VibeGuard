import { Vulnerability, ErrorCategory } from '../types/index.js';

export interface StaticRuleResult {
  vulnerabilities: Omit<Vulnerability, 'id' | 'scanId' | 'projectId' | 'created_at'>[];
}

export function runStaticRules(files: { path: string; content: string }[]): StaticRuleResult {
  const list: Omit<Vulnerability, 'id' | 'scanId' | 'projectId' | 'created_at'>[] = [];

  for (const file of files) {
    const lines = file.content.split('\n');
    const isCodeFile = /\.(js|ts|jsx|tsx|mjs|cjs|py|java|go|php)$/i.test(file.path);
    const isJsonFile = file.path.endsWith('.json');

    // =========================================================================
    // CATEGORY 1: SYNTAX & COMPILATION ERRORS (Build Breakers)
    // =========================================================================
    if (isJsonFile && !file.path.includes('package.json') && !file.path.includes('tsconfig')) {
      try {
        JSON.parse(file.content);
      } catch (jsonErr: any) {
        list.push({
          file: file.path,
          line: 1,
          severity: 'CRITICAL',
          type: 'SYNTAX_ERROR',
          category: 'SYNTAX_COMPILE',
          title: 'Syntax Error: Malformed JSON File',
          description: `Invalid JSON syntax detected: ${jsonErr.message}`,
          why: 'Malformed JSON files cause immediate build, bundle, or startup crashes when loaded by the application or build tools.',
          risk: 'Server crash upon boot or runtime JSON parse failure.',
          recommendation: 'Fix the syntax error, ensure trailing commas are removed, and validate with a JSON linter.',
          codeSnippet: file.content.slice(0, 150),
          detectedBy: 'VibeGuard Syntax Analyzer',
          status: 'OPEN'
        });
      }
    }

    // Check for unbalanced braces in JS/TS source files
    if (isCodeFile && file.content.length < 500000) {
      let openBraces = 0;
      let closeBraces = 0;
      for (const char of file.content) {
        if (char === '{') openBraces++;
        if (char === '}') closeBraces++;
      }
      if (Math.abs(openBraces - closeBraces) > 1 && !file.path.includes('.min.')) {
        list.push({
          file: file.path,
          line: 1,
          severity: 'CRITICAL',
          type: 'SYNTAX_ERROR',
          category: 'SYNTAX_COMPILE',
          title: `Syntax Error: Unbalanced Curly Braces ({: ${openBraces}, }: ${closeBraces})`,
          description: `Detected mismatched curly braces count (${openBraces} open vs ${closeBraces} close), indicating an unclosed block, function, or object literal.`,
          why: 'Unbalanced braces prevent the language parser from building the AST and will fail compilation or trigger a SyntaxError.',
          risk: 'Build failure or runtime module load failure.',
          recommendation: 'Inspect closing braces of recent function or class definitions.',
          codeSnippet: lines.slice(0, 3).join('\n'),
          detectedBy: 'VibeGuard Syntax Analyzer',
          status: 'OPEN'
        });
      }
    }

    // =========================================================================
    // LINE-BY-LINE RULES (Security, Runtime, Logic, Performance, Code Quality)
    // =========================================================================
    lines.forEach((line, idx) => {
      const lineNum = idx + 1;
      const trimmed = line.trim();

      // Skip comments
      if (trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('/*')) return;

      // -----------------------------------------------------------------------
      // SECURITY RULES (Category: SECURITY)
      // -----------------------------------------------------------------------
      // 1. Unsafe Eval / Function Constructor
      if (/\beval\(|new\s+Function\(/.test(line)) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'CRITICAL',
          type: 'UNSAFE_EVAL',
          category: 'SECURITY',
          title: 'Arbitrary Code Execution via eval()',
          description: 'Usage of dynamic code evaluation (`eval` or `Function`) with potentially untrusted strings.',
          why: 'Allows arbitrary JavaScript execution in the runtime environment, leading to remote code execution.',
          risk: 'Complete host takeover and process hijacking.',
          recommendation: 'Refactor to use safe JSON parsing (`JSON.parse`) or structured dispatch tables.',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Static Analyzer',
          status: 'OPEN'
        });
      }

      // 2. Command Injection via child_process
      if (/child_process\.(exec|execSync)\(/.test(line) && !line.includes('execFile')) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'CRITICAL',
          type: 'COMMAND_INJECTION',
          category: 'SECURITY',
          title: 'OS Command Injection Vulnerability',
          description: 'Spawning shell processes with unescaped command arguments.',
          why: 'Command arguments containing metacharacters (`;`, `&&`, `|`) will be interpreted by the system shell.',
          risk: 'Unauthorized server shell commands execution.',
          recommendation: 'Use `execFile` or `spawn` with an array of arguments, avoiding shell interpolation.',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Static Analyzer',
          status: 'OPEN'
        });
      }

      // 3. Insecure CORS Wildcard
      if (/cors\(\s*\{\s*origin\s*:\s*['"]\*['"]\s*,\s*credentials\s*:\s*true/i.test(line) || /header\(['"]Access-Control-Allow-Origin['"],\s*['"]\*['"]\)/i.test(line)) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'HIGH',
          type: 'INSECURE_CONFIG',
          category: 'SECURITY',
          title: 'Overly Permissive CORS Configuration',
          description: 'Wildcard CORS origin configured together with credentials/cookies allowance.',
          why: 'Allows malicious third-party origins to make authenticated cross-origin requests and read sensitive responses.',
          risk: 'Cross-site data theft and session exploitation.',
          recommendation: 'Restrict `Access-Control-Allow-Origin` to an explicit whitelist of trusted domains.',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Static Analyzer',
          status: 'OPEN'
        });
      }

      // 4. Hardcoded Default Admin Credentials in Seed Scripts
      const isSeedFile = /(seed|init|fixture|migration|setup|bootstrap)/i.test(file.path);
      const hasAdminDefaultPattern =
        /((admin@app\.com|admin@company\.com|admin@example\.com|root@localhost|admin@admin\.com).*['"](admin123|password123|admin|password|123456|root|secret)['"])/i.test(line) ||
        /(User\.create|User\.insert|users\.create|account\.create|INSERT\s+INTO\s+users).*(admin@|'admin'|role:\s*['"]admin['"]).*(admin123|password123|admin|password|123456|root|secret)/i.test(line) ||
        (isSeedFile && /(passwordHash|password|adminPassword|initialPassword)\s*[:=]\s*['"](admin123|password123|admin|password|123456|root|secret)['"]/i.test(line));

      if (hasAdminDefaultPattern) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'CRITICAL',
          type: 'DEFAULT_ADMIN_CREDENTIALS',
          category: 'SECURITY',
          title: 'Hardcoded Default Admin Credentials in Seed Script',
          description: 'Static default administrator account credentials (e.g. admin@app.com / admin123) detected in database seed script.',
          why: 'Default credentials left active in deployed databases grant attackers instant full control.',
          risk: 'Full administrative panel compromise, database takeover, and unauthorized data extraction.',
          recommendation: 'Force dynamic password generation via environment variables (`process.env.INITIAL_ADMIN_PASSWORD`).',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Category 5 Static Analyzer',
          status: 'OPEN'
        });
      }

      // 5. Missing Rate Limiting on Auth Endpoints
      const isAuthRoute = /(app|router)\.(post|all)\s*\(\s*['"](\/api\/)?(login|auth|signin|register|signup|forgot-password|reset-password|verify-otp|token)['"]/i.test(line);
      const hasRateLimiter = /(limiter|rateLimit|authLimiter|loginLimiter|throttle)/i.test(line) || file.content.includes('express-rate-limit') || file.content.includes('rateLimit(');
      if (isAuthRoute && !hasRateLimiter) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'HIGH',
          type: 'MISSING_RATE_LIMITING',
          category: 'SECURITY',
          title: 'Missing Rate Limiting on Auth Endpoint (CWE-307)',
          description: 'Public authentication route defined without request rate limiting or brute-force throttling middleware.',
          why: 'Without rate limiting, automated bots can execute high-velocity credential stuffing and dictionary password guessing.',
          risk: 'Mass user account takeover and authentication service degradation.',
          recommendation: 'Attach `express-rate-limit` middleware (e.g. `const authLimiter = rateLimit({ windowMs: 15*60*1000, max: 5 })`).',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Static Analyzer (Rule SEC-AUTH-06)',
          status: 'OPEN'
        });
      }

      // 6. Session Fixation on Authentication
      const isSettingSessionAuth = /req\.session\.(user|userId|account|role|authenticated|isLoggedIn)\s*=/i.test(line);
      const hasSessionRegenerate = file.content.includes('req.session.regenerate') || file.content.includes('session.regenerate');
      if (isSettingSessionAuth && !hasSessionRegenerate) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'MEDIUM',
          type: 'SESSION_FIXATION',
          category: 'SECURITY',
          title: 'Session Fixation on Login (CWE-384)',
          description: 'Session authentication state updated without regenerating the active session ID.',
          why: 'Failing to rotate the session identifier upon successful login allows attackers to hijack victim accounts if a session ID was pre-set.',
          risk: 'Silent account takeover via pre-established session identifiers.',
          recommendation: 'Call `req.session.regenerate((err) => { req.session.userId = user.id; req.session.save(...); })` upon login.',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Static Analyzer (Rule SEC-AUTH-07)',
          status: 'OPEN'
        });
      }

      // -----------------------------------------------------------------------
      // CATEGORY 2: RUNTIME & CRASH BUGS (App Killers)
      // -----------------------------------------------------------------------
      // 7. Null/Undefined Dereference Risk (No Optional Chaining on Deep Nested Props)
      if (
        /req\.body\.[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+/i.test(line) &&
        !line.includes('?.') &&
        !line.includes('if (') &&
        !line.includes('&&')
      ) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'HIGH',
          type: 'NULL_POINTER_EXCEPTION',
          category: 'RUNTIME_CRASH',
          title: 'Runtime Crash Risk: Unsafe Deep Property Access (TypeError)',
          description: 'Deep nested property access on incoming request payload without null-guard or optional chaining (`?.`).',
          why: 'If the client sends an empty body or omits the intermediate property, accessing child properties throws an unhandled `TypeError: Cannot read properties of undefined` and crashes the server request handler.',
          risk: 'Unexpected server crash (500 Internal Server Error) or process termination.',
          recommendation: 'Use optional chaining (e.g. `req.body?.user?.profile`) or validate incoming request schemas with Zod/Joi.',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Runtime Bug Analyzer',
          status: 'OPEN'
        });
      }

      // 8. Dangerous JSON.parse Without Try/Catch
      if (/JSON\.parse\s*\([^)]+\)/.test(line) && !line.includes('try') && !file.content.includes('catch')) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'HIGH',
          type: 'NULL_POINTER_EXCEPTION',
          category: 'RUNTIME_CRASH',
          title: 'Runtime Crash Risk: JSON.parse() Without Error Handling',
          description: '`JSON.parse()` executed synchronously without enclosing `try/catch` block.',
          why: 'If the string is invalid JSON or malformed, `JSON.parse` immediately throws a `SyntaxError` that terminates the executing process if unhandled.',
          risk: 'Unhandled runtime exception crashing the active Node.js worker.',
          recommendation: 'Wrap `JSON.parse` in a `try/catch` block or create a safe wrapper returning `null` on error.',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Runtime Bug Analyzer',
          status: 'OPEN'
        });
      }

      // -----------------------------------------------------------------------
      // CATEGORY 3: LOGIC & SEMANTIC BUGS (Wrong Behavior)
      // -----------------------------------------------------------------------
      // 9. Accidental Assignment in If Condition (e.g. if (role = 'admin'))
      if (
        /if\s*\(\s*[a-zA-Z0-9_$.]+\s*=\s*['"][^'"]*['"]\s*\)/.test(line) ||
        /if\s*\(\s*[a-zA-Z0-9_$.]+\s*=\s*(true|false|[0-9]+)\s*\)/.test(line)
      ) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'CRITICAL',
          type: 'ACCIDENTAL_ASSIGNMENT',
          category: 'LOGIC_BUG',
          title: 'Critical Logic Bug: Accidental Assignment in Condition (`=`)',
          description: 'Assignment operator (`=`) used instead of equality comparison (`===` or `==`) inside an `if` condition.',
          why: 'This mutates the variable and always evaluates to truthy (unless assigned falsy value), causing conditional branches to execute unconditionally.',
          risk: 'Severe logic bypass, broken authorization, or accidental variable corruption.',
          recommendation: 'Replace single `=` with strict equality `===` (e.g. `if (role === "admin")`).',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Semantic Bug Analyzer',
          status: 'OPEN'
        });
      }

      // 10. Off-by-One Loop Condition (i <= array.length)
      if (/for\s*\([^;]+;\s*[a-zA-Z0-9_]+\s*<=\s*[a-zA-Z0-9_.]+\.length\s*;/i.test(line)) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'MEDIUM',
          type: 'OFF_BY_ONE_ERROR',
          category: 'LOGIC_BUG',
          title: 'Logic Flaw: Off-by-One Array Boundary Condition (`<= .length`)',
          description: 'Loop condition uses `<=` instead of `<` against `.length`.',
          why: 'In zero-indexed arrays, the last valid index is `.length - 1`. Iterating to `.length` accesses `undefined` on the final iteration.',
          risk: 'Calling methods on `array[length]` triggers a `TypeError: Cannot read properties of undefined`.',
          recommendation: 'Change `<=` to `<` in loop termination condition (e.g. `i < array.length`).',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Semantic Bug Analyzer',
          status: 'OPEN'
        });
      }

      // 11. Missing Return After Sending Express Response (Can trigger ERR_HTTP_HEADERS_SENT)
      if (
        /res\.(status\([0-9]+\)\.)?(json|send|sendStatus|end)\([^)]*\);?/i.test(line) &&
        !line.includes('return') &&
        idx < lines.length - 2 &&
        lines[idx + 1].trim().length > 0 &&
        !lines[idx + 1].trim().startsWith('}') &&
        !lines[idx + 1].trim().startsWith('//')
      ) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'MEDIUM',
          type: 'MISSING_RETURN_AFTER_RES',
          category: 'LOGIC_BUG',
          title: 'Logic Flaw: Missing `return` After Sending HTTP Response',
          description: 'Sending an Express HTTP response without `return`, followed by more execution logic.',
          why: 'Express handlers continue executing following lines unless explicitly returned. If a subsequent line attempts to send another response, Node throws `ERR_HTTP_HEADERS_SENT`.',
          risk: 'Double response header exception and premature connection termination.',
          recommendation: 'Prefix response dispatch with `return` (e.g. `return res.status(400).json(...)`).',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Semantic Bug Analyzer',
          status: 'OPEN'
        });
      }

      // -----------------------------------------------------------------------
      // CATEGORY 4: PERFORMANCE & EFFICIENCY BOTTLENECKS
      // -----------------------------------------------------------------------
      // 12. Blocking Synchronous I/O in Server Code
      if (
        /fs\.(readFileSync|writeFileSync|appendFileSync|existsSync)\(/i.test(line) &&
        (file.path.includes('route') || file.path.includes('controller') || file.path.includes('service'))
      ) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'MEDIUM',
          type: 'BLOCKING_SYNC_IO',
          category: 'PERFORMANCE',
          title: 'Performance Bottleneck: Blocking Synchronous File I/O (`fs.sync`)',
          description: 'Use of blocking synchronous filesystem methods in server request handling logic.',
          why: 'Node.js is single-threaded. Synchronous I/O freezes the entire event loop, preventing other concurrent user requests from processing until the disk operation completes.',
          risk: 'Severe server latency spikes, timeout cascades, and denial of service under modest traffic.',
          recommendation: 'Migrate to asynchronous promises (e.g. `await fs.promises.readFile(...)`).',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Performance Analyzer',
          status: 'OPEN'
        });
      }

      // 13. N+1 Query Loop Pattern
      if (
        (line.includes('.forEach(') || line.includes('.map(') || /for\s*\(/.test(line)) &&
        (line.includes('db.query') || line.includes('await ') || line.includes('.find(') || line.includes('.findOne('))
      ) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'MEDIUM',
          type: 'N_PLUS_ONE_QUERY',
          category: 'PERFORMANCE',
          title: 'Performance Flaw: N+1 Database Query Inside Loop',
          description: 'Executing database queries or external network requests sequentially inside an iterative loop.',
          why: 'Iterating over $N$ items executes $N$ individual network round-trips to the database, creating massive connection exhaustion and multi-second query delays.',
          risk: 'Extreme database latency, connection pool starvation, and request timeouts.',
          recommendation: 'Batch queries using `WHERE id IN (...)` or use `Promise.all()` for concurrent fetching.',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Performance Analyzer',
          status: 'OPEN'
        });
      }

      // -----------------------------------------------------------------------
      // CATEGORY 5: CODE QUALITY & CLEAN CODE SMELLS
      // -----------------------------------------------------------------------
      // 14. Unreachable Code After Return / Throw
      if (
        (trimmed.startsWith('return ') || trimmed.startsWith('throw ') || trimmed === 'return;' || trimmed.startsWith('process.exit')) &&
        idx < lines.length - 2
      ) {
        const nextLine = lines[idx + 1].trim();
        if (
          nextLine.length > 0 &&
          !nextLine.startsWith('}') &&
          !nextLine.startsWith('//') &&
          !nextLine.startsWith('/*') &&
          !nextLine.startsWith('case ') &&
          !nextLine.startsWith('default:')
        ) {
          list.push({
            file: file.path,
            line: idx + 2,
            severity: 'LOW',
            type: 'UNREACHABLE_CODE',
            category: 'CODE_QUALITY',
            title: 'Code Smell: Unreachable / Dead Code Detected',
            description: 'Executable statement placed immediately following a `return` or `throw` statement.',
            why: 'Control flow exits the function before reaching this line. The statement will never execute under any circumstances.',
            risk: 'Confusing dead logic and cluttered codebase maintainability.',
            recommendation: 'Remove dead code or relocate it above the termination statement.',
            codeSnippet: nextLine,
            detectedBy: 'VibeGuard Code Quality Analyzer',
            status: 'OPEN'
          });
        }
      }

      // 15. Swallowed Exception / Empty Catch Block
      if (
        (/catch\s*\([^)]*\)\s*\{\s*\}/.test(line) || (trimmed.startsWith('catch') && trimmed.endsWith('{}')))
      ) {
        list.push({
          file: file.path,
          line: lineNum,
          severity: 'LOW',
          type: 'EMPTY_CATCH_BLOCK',
          category: 'CODE_QUALITY',
          title: 'Code Smell: Empty Catch Block (Swallowed Error)',
          description: 'Empty `catch` block that silently discards caught exceptions without logging or remediation.',
          why: 'When errors occur, silent catch blocks conceal the failure, causing downstream code to execute in an invalid state without diagnostic traces.',
          risk: 'Silent failures making debugging and root-cause tracing extremely difficult.',
          recommendation: 'Log the error with `console.error(err)` or rethrow/handle gracefully.',
          codeSnippet: line.trim(),
          detectedBy: 'VibeGuard Code Quality Analyzer',
          status: 'OPEN'
        });
      }
    });
  }

  // Missing .env in .gitignore Audit
  const gitignoreFile = files.find(f => f.path.endsWith('.gitignore') || f.path === '.gitignore');
  const envFiles = files.filter(f => (f.path.includes('.env') || f.path.endsWith('.env')) && !f.path.includes('.example'));

  if (gitignoreFile) {
    const gitignoreContent = gitignoreFile.content;
    const missingItems: string[] = [];
    if (!gitignoreContent.includes('.env')) missingItems.push('.env');
    if (!gitignoreContent.includes('.env.local')) missingItems.push('.env.local');
    if (!gitignoreContent.includes('*.pem') && !gitignoreContent.includes('.pem')) missingItems.push('*.pem');

    if (missingItems.length > 0) {
      list.push({
        file: gitignoreFile.path,
        line: 1,
        severity: 'CRITICAL',
        type: 'MISSING_GITIGNORE_ENV',
        category: 'SECURITY',
        title: 'Missing Sensitive File Exclusions in .gitignore',
        description: `The .gitignore file is missing critical secret exclusions: ${missingItems.join(', ')}.`,
        why: 'Without explicit .gitignore rules, local .env files containing production passwords, API keys, and private RSA keys (.pem) will be staged and pushed to GitHub.',
        risk: 'Direct credential exfiltration to public/private Git repositories.',
        recommendation: 'Add `.env`, `.env.local`, `.env.*.local`, and `*.pem` to `.gitignore`.',
        codeSnippet: gitignoreContent.slice(0, 150) || 'Missing entries: .env, .env.local, *.pem',
        detectedBy: 'VibeGuard Category 5 Static Analyzer',
        status: 'OPEN'
      });
    }
  } else if (envFiles.length > 0) {
    list.push({
      file: envFiles[0].path,
      line: 1,
      severity: 'CRITICAL',
      type: 'MISSING_GITIGNORE_ENV',
      category: 'SECURITY',
      title: 'Missing .gitignore for Tracked Environment Files',
      description: 'Repository contains environment credentials files but is missing a root .gitignore file.',
      why: 'Students and AI models frequently run `git init && git add . && git commit` without a .gitignore file, committing live secrets to version control.',
      risk: 'Immediate exposure of database passwords and cloud API keys on GitHub repository commits.',
      recommendation: 'Create a root `.gitignore` containing `.env`, `.env.local`, and `*.pem` and run `git rm --cached .env` immediately.',
      codeSnippet: envFiles[0].content.slice(0, 100),
      detectedBy: 'VibeGuard Category 5 Static Analyzer',
      status: 'OPEN'
    });
  }

  return { vulnerabilities: list };
}
