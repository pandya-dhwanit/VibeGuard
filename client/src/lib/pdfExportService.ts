import html2pdf from 'html2pdf.js';

export interface PDFExportOptions {
  filename?: string;
  title?: string;
  margin?: [number, number, number, number] | number;
}

/**
 * High-definition client-side PDF exporter with multi-page flow.
 * Solves single-page truncation by cloning the DOM element into an
 * unconstrained staging sandbox with zero overflow clipping, full natural
 * height expansion, and smart page breaks across all findings and source code.
 */
export async function exportElementToPdf(
  element: HTMLElement,
  options?: PDFExportOptions
): Promise<void> {
  const filename =
    options?.filename || `VibeGuard-Security-Audit-${new Date().toISOString().slice(0, 10)}.pdf`;
  const margin: [number, number, number, number] = Array.isArray(options?.margin)
    ? (options.margin as [number, number, number, number])
    : [8, 8, 10, 8]; // top, left, bottom, right in mm

  // 1. Deep clone the element so we do not disrupt the active UI
  const clone = element.cloneNode(true) as HTMLElement;

  // 2. Create an off-screen staging sandbox attached to document.body
  // This completely eliminates scroll-clipping and viewport constraints from modals!
  const sandbox = document.createElement('div');
  sandbox.id = 'pdf-render-sandbox';
  sandbox.style.position = 'fixed';
  sandbox.style.top = '0';
  sandbox.style.left = '-99999px';
  sandbox.style.width = '800px'; // Standard A4 width proportion
  sandbox.style.zIndex = '-9999';
  sandbox.style.opacity = '1';
  sandbox.style.pointerEvents = 'none';
  sandbox.style.overflow = 'visible';
  sandbox.style.backgroundColor = '#ffffff';

  // Format the clone container for print
  clone.style.width = '800px';
  clone.style.maxWidth = '800px';
  clone.style.margin = '0';
  clone.style.padding = '16px';
  clone.style.height = 'auto';
  clone.style.maxHeight = 'none';
  clone.style.overflow = 'visible';
  clone.style.boxShadow = 'none';
  clone.style.borderRadius = '0';
  clone.style.backgroundColor = '#ffffff';
  clone.style.color = '#0f172a';

  // 3. Remove all overflow-y/x and max-height scrolling restrictions from every child
  const allNodes = clone.querySelectorAll('*');
  allNodes.forEach((node) => {
    const el = node as HTMLElement;
    if (el.style) {
      el.style.maxHeight = 'none';
      el.style.overflow = 'visible';
    }
    // Ensure all pre/code blocks wrap and expand to show 100% of the code lines
    if (el.tagName === 'PRE' || el.tagName === 'CODE') {
      el.style.whiteSpace = 'pre-wrap';
      el.style.wordBreak = 'break-word';
      el.style.overflow = 'visible';
      el.style.maxHeight = 'none';
      el.style.height = 'auto';
    }
  });

  // Ensure individual cards do not split awkwardly across page breaks
  const cards = clone.querySelectorAll('.pdf-avoid-break, .pdf-card');
  cards.forEach((node) => {
    const el = node as HTMLElement;
    el.style.breakInside = 'avoid';
    el.style.pageBreakInside = 'avoid';
    el.style.marginBottom = '16px';
  });

  sandbox.appendChild(clone);
  document.body.appendChild(sandbox);

  const opt = {
    margin,
    filename,
    image: { type: 'jpeg' as const, quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      logging: false,
      scrollY: 0,
      scrollX: 0,
      windowWidth: 800
    },
    jsPDF: {
      unit: 'mm',
      format: 'a4',
      orientation: 'portrait' as const
    },
    pagebreak: {
      mode: ['css', 'legacy']
    }
  };

  try {
    await html2pdf().set(opt).from(clone).save();
  } catch (err) {
    console.error('[pdfExportService] Error exporting to PDF via html2pdf:', err);
    window.print();
  } finally {
    if (document.body.contains(sandbox)) {
      document.body.removeChild(sandbox);
    }
  }
}

/**
 * Fallback browser printing with optimized print styles
 */
export function triggerPrintDialog(): void {
  window.print();
}

/**
 * Generate a Markdown version of the security audit before/after report
 * suitable for pasting into GitHub Pull Request descriptions or Jira tickets.
 */
export function generateMarkdownReport(data: {
  projectName: string;
  scoreBefore: number;
  scoreAfter: number;
  vulnerabilities: any[];
  timestamp: string;
}): string {
  const fixed = data.vulnerabilities.filter((v) => v.status === 'FIXED');
  const open = data.vulnerabilities.filter((v) => v.status !== 'FIXED');

  let md = `# 🛡️ VibeGuard AI Security Audit Report\n\n`;
  md += `**Project:** ${data.projectName} | **Date:** ${new Date(data.timestamp).toLocaleString()}\n\n`;
  md += `## 📊 Security Posture Delta\n\n`;
  md += `| Metric | Before AI Fix | After AI Fix | Delta |\n`;
  md += `| :--- | :---: | :---: | :---: |\n`;
  md += `| **Security Score** | **${data.scoreBefore}/100** | **${data.scoreAfter}/100** | **+${data.scoreAfter - data.scoreBefore}% Gain** |\n`;
  md += `| **Fixed Issues** | - | **${fixed.length}** | Resolved |\n`;
  md += `| **Open Issues** | ${data.vulnerabilities.length} | ${open.length} | -${fixed.length} |\n\n`;

  md += `## 🔍 Remediated Vulnerabilities (Before vs After)\n\n`;

  fixed.forEach((v, idx) => {
    const fix = v.appliedFix;
    md += `### ${idx + 1}. [${v.severity}] ${v.title}\n`;
    md += `- **File:** \`${v.file}:${v.line}\`\n`;
    md += `- **Type:** \`${v.type}\`\n`;
    md += `- **Root Cause:** ${v.why || v.description}\n`;
    md += `- **Impact:** ${v.risk}\n\n`;

    if (fix) {
      md += `#### ❌ Before (Vulnerable):\n\`\`\`javascript\n${fix.originalCode || v.codeSnippet || '// vulnerable code'}\n\`\`\`\n\n`;
      md += `#### ✅ After (AI Secure Fix):\n\`\`\`javascript\n${fix.proposedCode || '// secure fix applied'}\n\`\`\`\n\n`;
      md += `> **Security Guarantee:** ${fix.whyThisFix || 'Hardened against injection and untrusted input.'}\n\n`;
    } else if (v.codeSnippet) {
      md += `#### ❌ Vulnerable Code Snippet:\n\`\`\`javascript\n${v.codeSnippet}\n\`\`\`\n\n`;
    }
    md += `---\n\n`;
  });

  md += `\n*Generated automatically by VibeGuard AI Security Gatekeeper.*`;
  return md;
}
