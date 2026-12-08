import { Vulnerability, ProjectContextInfo } from '../types';

export type PromptMode = 'FIX' | 'TESTS' | 'EXPLAIN' | 'HARDENING';
export type TargetAI = 'CURSOR_COPILOT' | 'CLAUDE_CHATGPT' | 'ANTIGRAVITY';
export type AITargetFormat = TargetAI;
export type PromptDepth = 'STANDARD' | 'COMPREHENSIVE';

export interface GeneratedPromptResult {
  title: string;
  summary: string;
  fullPrompt: string;
  tags: string[];
  linesCount: number;
  charCount: number;
  tokenEstimate: number;
}

interface CWEMapping {
  cwe: string;
  owasp: string;
  category: string;
  threatLevel: string;
  sinkDescription: string;
  mitigationStandard: string;
}

const CWE_KNOWLEDGE_MAP: Record<string, CWEMapping> = {
  SQL_INJECTION: {
    cwe: 'CWE-89: Improper Neutralization of Special Elements used in an SQL Command (SQL Injection)',
    owasp: 'OWASP Top 10 A03:2021 - Injection',
    category: 'Database & Data Security',
    threatLevel: 'CRITICAL (CVSS 9.8)',
    sinkDescription: 'Unescaped user input concatenated directly into raw database query strings or dynamic clauses.',
    mitigationStandard: 'Parameterized queries, prepared statements, and ORM safe query builders with bound variables.'
  },
  COMMAND_INJECTION: {
    cwe: 'CWE-78: Improper Neutralization of Special Elements used in an OS Command (OS Command Injection)',
    owasp: 'OWASP Top 10 A03:2021 - Injection',
    category: 'System & Process Execution',
    threatLevel: 'CRITICAL (CVSS 9.8)',
    sinkDescription: 'Untrusted user arguments passed to shell execution functions (child_process.exec, shell=True, system()).',
    mitigationStandard: 'Use spawn/execFile with argument array separation, avoid shell interpreters, and enforce strict input allowlists.'
  },
  HARDCODED_CREDENTIALS: {
    cwe: 'CWE-798: Use of Hard-coded Credentials',
    owasp: 'OWASP Top 10 A07:2021 - Identification and Authentication Failures',
    category: 'Secrets Management & Cryptography',
    threatLevel: 'CRITICAL (CVSS 9.1)',
    sinkDescription: 'Sensitive API keys, database passwords, JWT secrets, or private keys hardcoded in version control source code.',
    mitigationStandard: 'Migrate to environment variables (process.env), secrets management vaults (AWS Secrets Manager, Doppler, Vault), and ensure .gitignore exclusions.'
  },
  AUTH_BYPASS: {
    cwe: 'CWE-287: Improper Authentication & CWE-306: Missing Authentication for Critical Function',
    owasp: 'OWASP Top 10 A01:2021 - Broken Access Control',
    category: 'Authentication & Access Control',
    threatLevel: 'CRITICAL (CVSS 9.8)',
    sinkDescription: 'Sensitive API route or administrative endpoint exposed without mandatory JWT/session verification middleware.',
    mitigationStandard: 'Enforce fail-closed authentication middleware on all protected route groups and verify cryptographically signed tokens.'
  },
  XSS: {
    cwe: 'CWE-79: Improper Neutralization of Input During Web Page Generation (Cross-site Scripting)',
    owasp: 'OWASP Top 10 A03:2021 - Injection',
    category: 'Client-Side & Frontend Security',
    threatLevel: 'HIGH (CVSS 7.5)',
    sinkDescription: 'Unsanitized user content rendered directly into DOM sinks or HTML templates without context-aware escaping.',
    mitigationStandard: 'Context-aware output encoding, DOMPurify sanitization, and strict Content-Security-Policy (CSP) headers.'
  },
  WEAK_AUTHENTICATION: {
    cwe: 'CWE-287: Improper Authentication & CWE-521: Weak Password Requirements',
    owasp: 'OWASP Top 10 A07:2021 - Identification and Authentication Failures',
    category: 'Identity & Access Management',
    threatLevel: 'HIGH (CVSS 8.1)',
    sinkDescription: 'Insecure credential verification, lack of password complexity enforcement, or absence of brute-force throttling.',
    mitigationStandard: 'Argon2id/Bcrypt hashing with min 12 work factor, NIST SP 800-63B password rules, and multi-factor authentication.'
  },
  INSECURE_AUTHORIZATION: {
    cwe: 'CWE-862: Missing Authorization & CWE-639: Insecure Direct Object Reference (IDOR)',
    owasp: 'OWASP Top 10 A01:2021 - Broken Access Control',
    category: 'Access Control & Multi-Tenancy',
    threatLevel: 'HIGH (CVSS 8.5)',
    sinkDescription: 'Object identifiers (IDs, UUIDs) fetched without verifying that the requesting user owns or has access to the record.',
    mitigationStandard: 'Tenant-scoped database queries (WHERE id = :id AND user_id = :currentUserId) and Role-Based Access Control (RBAC).'
  },
  SENSITIVE_DATA_EXPOSURE: {
    cwe: 'CWE-200: Exposure of Sensitive Information to an Unauthorized Actor',
    owasp: 'OWASP Top 10 A02:2021 - Cryptographic Failures',
    category: 'Data Privacy & Information Disclosure',
    threatLevel: 'HIGH (CVSS 7.5)',
    sinkDescription: 'Internal database model objects containing password hashes, SSNs, credit cards, or internal tokens returned in API JSON responses.',
    mitigationStandard: 'Data Transfer Object (DTO) serialization, schema projection, and explicit field whitelisting before returning HTTP responses.'
  },
  MISSING_INPUT_VALIDATION: {
    cwe: 'CWE-20: Improper Input Validation',
    owasp: 'OWASP Top 10 A03:2021 - Injection & Data Integrity',
    category: 'Input Handling & Boundary Defense',
    threatLevel: 'MEDIUM (CVSS 6.5)',
    sinkDescription: 'Request payloads (req.body, req.query, req.params) processed without type, length, or boundary validation schemas.',
    mitigationStandard: 'Strict schema parsing using Zod, Joi, or Yup with automatic rejection of unrecognized properties (.strict()).'
  },
  WEAK_PASSWORD_POLICY: {
    cwe: 'CWE-521: Weak Password Requirements',
    owasp: 'OWASP Top 10 A07:2021 - Identification and Authentication Failures',
    category: 'Authentication Policy',
    threatLevel: 'MEDIUM (CVSS 5.3)',
    sinkDescription: 'Short or trivial passwords accepted during user registration or password reset.',
    mitigationStandard: 'Enforce minimum 12 characters, breach check (HaveIBeenPwned API), and zxcvbn password entropy scoring.'
  },
  INSECURE_CONFIG: {
    cwe: 'CWE-16: Configuration & CWE-1004: Sensitive Cookie Without HttpOnly Flag',
    owasp: 'OWASP Top 10 A05:2021 - Security Misconfiguration',
    category: 'Server & Transport Security',
    threatLevel: 'MEDIUM (CVSS 6.5)',
    sinkDescription: 'Missing HTTP security headers, verbose error messages in production, or insecure cookie attributes.',
    mitigationStandard: 'Helmet middleware, disable X-Powered-By, enforce Secure; HttpOnly; SameSite=Strict on all auth cookies.'
  },
  UNSAFE_EVAL: {
    cwe: 'CWE-95: Improper Neutralization of Directives in Dynamically Evaluated Code (Eval Injection)',
    owasp: 'OWASP Top 10 A03:2021 - Injection',
    category: 'Code Execution Safety',
    threatLevel: 'CRITICAL (CVSS 9.8)',
    sinkDescription: 'Dynamic evaluation of strings via eval(), Function(), or setTimeout with string arguments.',
    mitigationStandard: 'Replace eval() with safe JSON parsers, predefined lookup tables, or dedicated sandboxed expression engines.'
  },
  MISSING_GITIGNORE_ENV: {
    cwe: 'CWE-200: Exposure of Sensitive Information via Version Control (.env in Git)',
    owasp: 'OWASP Top 10 A05:2021 - Security Misconfiguration',
    category: 'DevOps & Git Hygiene',
    threatLevel: 'CRITICAL (CVSS 9.3)',
    sinkDescription: 'Repository root missing .gitignore or failing to explicitly ignore local environment credential files (.env, *.pem, *.key).',
    mitigationStandard: 'Add .env, .env.local, .env.*.local, *.pem, *.key to .gitignore, remove cached git records, and rotate exposed credentials.'
  },
  DEFAULT_ADMIN_CREDENTIALS: {
    cwe: 'CWE-1188: Insecure Default Initialization of Resource & CWE-798: Hardcoded Credentials',
    owasp: 'OWASP Top 10 A07:2021 - Identification and Authentication Failures',
    category: 'Database Seeding & Default Credentials',
    threatLevel: 'CRITICAL (CVSS 9.8)',
    sinkDescription: 'Database seed scripts or initialization routines populating fixed default credentials (admin/admin, admin/password123).',
    mitigationStandard: 'Generate cryptographically random passwords during bootstrap, read credentials from environment variables, or force first-time password change.'
  },
  MISSING_RATE_LIMITING: {
    cwe: 'CWE-307: Improper Restriction of Excessive Authentication Attempts',
    owasp: 'OWASP Top 10 A07:2021 - Identification and Authentication Failures',
    category: 'Anti-Automation & Brute Force Defense',
    threatLevel: 'HIGH (CVSS 7.5)',
    sinkDescription: 'Authentication, password reset, or OTP verification endpoints exposed without request rate limiting or throttling.',
    mitigationStandard: 'Apply express-rate-limit middleware with Redis/memory stores (e.g., 5 attempts per 15 minutes for auth endpoints) and IP + username keying.'
  },
  SESSION_FIXATION: {
    cwe: 'CWE-384: Session Fixation',
    owasp: 'OWASP Top 10 A07:2021 - Identification and Authentication Failures',
    category: 'Session Management',
    threatLevel: 'HIGH (CVSS 7.5)',
    sinkDescription: 'Session identifier remains unchanged after user authentication, allowing an attacker to hijack the session with a pre-established token.',
    mitigationStandard: 'Call req.session.regenerate() upon successful credential verification before binding user identity to the new session.'
  },
  CODE_QUALITY: {
    cwe: 'CWE-710: Improper Adherence to Coding Standards',
    owasp: 'OWASP Top 10 A04:2021 - Insecure Design',
    category: 'Code Quality & Robustness',
    threatLevel: 'LOW/MEDIUM (CVSS 4.5)',
    sinkDescription: 'Unhandled promise rejections, unvalidated type assertions, or missing error boundary guards.',
    mitigationStandard: 'Enforce strict TypeScript compiler checks, robust try/catch exception handling, and standard linting rules.'
  }
};

export function generateVulnerabilityAIPrompt(
  vuln: Vulnerability,
  projectContext?: ProjectContextInfo,
  mode: PromptMode = 'FIX',
  target: TargetAI = 'CURSOR_COPILOT',
  customInstructions?: string,
  depth: PromptDepth = 'COMPREHENSIVE'
): GeneratedPromptResult {
  const vType = vuln.type || 'SECURITY_VULNERABILITY';
  const vTitle = vuln.title || 'Security Vulnerability';
  const vSeverity = vuln.severity || 'HIGH';
  const vFile = vuln.file || 'src/routes/api.js';
  const vLine = vuln.line || 1;
  const vSnippet = vuln.codeSnippet || '// Vulnerable code snippet';
  const vWhy = vuln.why || 'Unvalidated input or missing security controls.';
  const vRisk = vuln.risk || 'Unauthorized data access or system compromise.';
  const vRec = vuln.recommendation || 'Use parameterized queries and strict schema validation.';

  const knowledge = CWE_KNOWLEDGE_MAP[vType] || {
    cwe: 'CWE-699: Software Development Security Flaw',
    owasp: 'OWASP Top 10 Security Standard',
    category: 'Application Security',
    threatLevel: `${vSeverity} Severity`,
    sinkDescription: vWhy,
    mitigationStandard: vRec
  };

  const stackDetails = projectContext ? `
## 📦 Target Codebase Architecture & Technology Stack
- **Runtime & Language:** ${projectContext.framework || 'Node.js / TypeScript'} (${projectContext.language || 'TypeScript / JavaScript'}, ${projectContext.moduleSystem || 'ES Modules'})
- **Database & Query Engine:** ${projectContext.orm || 'ORM / Database Driver'} ${projectContext.database ? '(' + projectContext.database + ')' : ''}
- **Input Validation Library:** ${projectContext.validation || 'Zod / Joi / Schema Validator'}
- **Auth & Cryptography Stack:** ${projectContext.authCrypto || 'Bcrypt / JWT / Session Store'}
- **Installed Security Middleware:** ${projectContext.securityMiddleware?.join(', ') || 'Helmet, CORS, Express-Rate-Limit'}
- **Detected Package Dependencies:** ${projectContext.allDependencies?.slice(0, 30).join(', ') || 'Standard repository packages'}

> **⚠️ STRICT ARCHITECTURAL CONSTRAINT:** You MUST use the existing installed libraries listed above (${projectContext.orm || 'existing ORM'}, ${projectContext.validation || 'existing validator'}). Do NOT introduce uninstalled or foreign packages if an equivalent library is already present in this project.` : `
## 📦 Target Codebase Architecture
- **Language & Runtime:** TypeScript / JavaScript (Node.js)
- **Constraint:** Use standard, production-ready patterns compatible with the project's existing dependencies.`;

  let modeSpecificInstructions = '';

  switch (mode) {
    case 'FIX':
      modeSpecificInstructions = `
## 🎯 Required Engineering Task: Production-Ready Security Remediation Patch

You must generate a comprehensive, drop-in replacement patch that permanently remediates this vulnerability. Follow this structured 5-part blueprint:

### Part 1: Root Cause & Taint Flow Diagnosis
- Provide a precise 2-to-3 sentence explanation detailing exactly how untrusted data enters the application and traverses to the vulnerable sink at line ${vLine}.
- Identify why the existing code fails to sanitize, parameterize, or authorize the operation.

### Part 2: Drop-In Hardened Code Patch (Complete & Production Ready)
- Write the **COMPLETE, DROP-IN REPLACEMENT CODE** for \`${vFile}\` around line ${vLine}.
- Do NOT use placeholders, ellipsis (\`// ...\`), or pseudo-code. Provide the fully typed, syntax-valid implementation.
- If input validation is required, define a strict schema using the project's validator (e.g. Zod / Joi) with \`.strict()\` to reject unexpected keys.
- Ensure all query parameters, shell arguments, or dynamic inputs are properly bound, escaped, or validated.
- Include proper \`try / catch\` error boundary handling with safe error status codes (e.g. 400 Bad Request, 401 Unauthorized, 403 Forbidden, 422 Unprocessable Entity) without leaking stack traces or internal database errors.

### Part 3: Step-by-Step File Integration & Middleware Positioning
- Specify exact imports to add to \`${vFile}\`.
- Detail where in the middleware pipeline or handler chain this fix must be mounted.
- Maintain existing function signatures and external API response contracts so downstream callers do not break.

### Part 4: Edge-Case & Defensive Verification Checklist
List 5 concrete security verification checks to validate before merging:
1. **Null / Undefined / Empty Input Handling:** How does the fix respond to empty payloads or missing fields?
2. **Type Juggling & Malformed Data:** How are non-string types, nested objects, or arrays handled?
3. **Boundary / Overflow Payloads:** Is input length capped to prevent Denial of Service (ReDoS / memory exhaustion)?
4. **Authorization & Tenant Isolation:** Does the fix enforce user/tenant ownership on the targeted resource?
5. **Zero Information Leakage:** Are production 500 error responses completely sanitized?

### Part 5: Terminal Verification Commands
Provide the exact terminal command(s) to verify that the TypeScript types compile and the test suite passes (e.g. \`npx tsc --noEmit\`, \`npm test\`).`;
      break;

    case 'TESTS':
      modeSpecificInstructions = `
## 🎯 Required Engineering Task: Automated Security Regression Test Suite

You must write a comprehensive, automated test suite (using Jest / Supertest / Pytest / Mocha matching the repository's test runner) to prevent regressions for this vulnerability. Follow this structured 4-part blueprint:

### Part 1: Test Strategy & Threat Boundary
- Describe the attack vectors being tested (exploitative payloads vs legitimate payloads).
- Specify the expected HTTP status codes, error payload schemas, and database assertion checks.

### Part 2: Exploit Reproduction Test Case (Fails on Unpatched Code)
- Write an automated test case that sends a realistic attack payload (e.g., SQL injection string, path traversal dots, unauthenticated token, prototype pollution payload).
- Assert that on unpatched code, the exploit is exposed, but on patched code, the attack is safely blocked with an HTTP 400, 401, or 403 response.

### Part 3: Positive & Boundary Test Cases (Passes on Legitimate Input)
- Write test cases verifying that valid, well-formed user inputs continue to work seamlessly without false positives.
- Test boundary conditions: special characters in normal text (apostrophes in names, unicode symbols, maximum allowed length).

### Part 4: Minimal Mock Fixtures & Middleware Setup
- Provide lightweight mocks for the database connection and authentication middleware so the test suite runs blazingly fast in CI/CD pipelines without requiring external infrastructure.`;
      break;

    case 'EXPLAIN':
      modeSpecificInstructions = `
## 🎯 Required Engineering Task: Deep Threat Model & Exploit Walkthrough

You must provide a comprehensive, educational security walkthrough explaining this vulnerability from both an attacker's perspective and a defensive architect's perspective:

### Part 1: Vulnerability Architecture & Classification
- **CWE / OWASP Standard:** Explain \`${knowledge.cwe}\` in deep technical detail.
- **Vulnerability Mechanism:** Why is the current code pattern inherently flawed at the language runtime/compiler level?

### Part 2: Step-by-Step Attack Lifecycle Simulation
Walk through the exact phases an adversary executes to exploit this finding:
1. **Reconnaissance & Endpoint Discovery:** How does an attacker identify this vulnerable parameter or route?
2. **Payload Crafting & Injection:** Provide 3 concrete example attack payloads tailored to \`${vFile}\`.
3. **Execution & Privilege Escalation:** What happens when the server executes the payload?
4. **Data Exfiltration / System Takeover:** How does the attacker exfiltrate data or compromise the host?

### Part 3: Blast Radius & Impact Assessment (CIA Triad)
- **Confidentiality Impact:** What data (passwords, PII, financial records, tokens) can be breached?
- **Integrity Impact:** Can the attacker modify records, forge transactions, or bypass security rules?
- **Availability Impact:** Can the exploit crash the service, exhaust database connection pools, or trigger infinite loops?
- **Regulatory & Compliance Risk:** Outline the consequences under SOC2, PCI-DSS 4.0, HIPAA, and GDPR.

### Part 4: Layered Defense-in-Depth Architecture
Explain the multi-tiered defense strategy:
- **Tier 1 (Code Level):** Input schema validation and parameterization.
- **Tier 2 (Application Level):** Security middleware (Helmet, Rate-Limiting, Session Rotation).
- **Tier 3 (Infrastructure Level):** Web Application Firewall (WAF) rules and database least-privilege users.`;
      break;

    case 'HARDENING':
      modeSpecificInstructions = `
## 🎯 Required Engineering Task: Full Refactoring & Defense-in-Depth Hardening

You must perform a full enterprise-grade refactoring of \`${vFile}\` to elevate it to maximum defense-in-depth maturity:

### Part 1: Architectural Hardening Overview
- Modernize the entire endpoint handler into clean, decoupled layers (Validation Layer → Controller Handler → Service / Data Access Layer).

### Part 2: Complete Hardened Refactor Code
- Provide the complete refactored file code for \`${vFile}\`.
- Implement strict schema parsing on all request inputs (\`req.body\`, \`req.query\`, \`req.params\`, \`req.headers\`).
- Implement route-level rate limiting using the project's rate-limiter or \`express-rate-limit\` with custom keying (IP + User ID).
- Add security response headers and structured audit logging on suspicious input events.
- Eliminate all potential information leaks in 500 error handlers.

### Part 3: Defense-in-Depth Configuration & Best Practices
- Show how to configure database connection pools with read-only/least-privilege service accounts.
- Provide environment variable validation rules to guarantee required secrets exist on application boot.`;
      break;
  }

  const customBlock = customInstructions?.trim() ? `
---

## ⚙️ Additional Custom Developer Directives & Project Constraints:
The developer has specified the following mandatory constraints:
> **"${customInstructions.trim()}"**
Please strictly adhere to all of these custom requirements while generating your solution.
` : '';

  let promptWrapper = '';
  if (target === 'CURSOR_COPILOT') {
    promptWrapper = `// @file:${vFile} (Line ${vLine})
// [VibeGuard AST Security Audit] Severity: ${vSeverity} | CWE: ${knowledge.cwe.split(':')[0]}
// Finding: ${vTitle}
`;
  } else if (target === 'ANTIGRAVITY') {
    promptWrapper = `[Antigravity Pair Programmer Task Directive]
Target File: ${vFile} (Line ${vLine})
Audit Finding: ${vTitle} (${vSeverity} Severity)
Action: Perform comprehensive security refactor and AST verification.
`;
  } else {
    promptWrapper = `<!-- VibeGuard AI Security Copilot Directive -->
# Security Remediation Request: ${vTitle}
`;
  }

  const fullPrompt = `${promptWrapper}You are a world-class Principal Application Security Engineer, DevSecOps Specialist, and Senior Software Architect.

I need your expertise to resolve a critical security vulnerability detected in our codebase by the VibeGuard Static Application Security Testing (SAST) and AST Taint Analysis Engine.

---

## 🚨 Security Finding Summary
- **Vulnerability Title:** **${vTitle}**
- **Vulnerability Type:** \`${vType}\`
- **Severity Rating:** **${vSeverity}** — ${knowledge.threatLevel}
- **Classification Standard:** ${knowledge.cwe}
- **OWASP Category:** ${knowledge.owasp}
- **Target File Coordinate:** \`${vFile}\` (Line ${vLine})
- **Security Domain:** ${knowledge.category}

---

## 🔍 Diagnostic Breakdown & Taint Analysis
- **What is the Flaw?** ${vWhy}
- **Sink Analysis:** ${knowledge.sinkDescription}
- **Exploitation Threat & Blast Radius:** ${vRisk}
- **Industry Remediation Standard:** ${knowledge.mitigationStandard}

---

## 💻 Detected Vulnerable Code Location (\`${vFile}:${vLine}\`):
\`\`\`javascript
${vSnippet}
\`\`\`
${stackDetails}
---
${modeSpecificInstructions}
${customBlock}
---

## 📋 Expected Output Format & Delivery Rules
1. Format all code snippets in clean, syntax-highlighted Markdown code blocks with exact filenames specified.
2. Ensure all replacement code is 100% syntactically correct, properly typed, and directly copy-pasteable without missing imports or dangling brackets.
3. Provide concise, high-signal explanations prioritizing production stability, performance, and defense-in-depth security.`;

  const lines = fullPrompt.split('\n');
  const linesCount = lines.length;
  const charCount = fullPrompt.length;
  const tokenEstimate = Math.round(charCount / 3.8);

  return {
    title: `AI Security Prompt: ${vTitle}`,
    summary: `Comprehensive ${mode} prompt for ${vFile}:${vLine} (${knowledge.cwe.split(':')[0]})`,
    fullPrompt,
    tags: [vType, vSeverity, mode, target, knowledge.cwe.split(':')[0]],
    linesCount,
    charCount,
    tokenEstimate
  };
}
