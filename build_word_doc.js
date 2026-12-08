const fs = require('fs');
const path = require('path');

const mdPath = path.join(__dirname, 'VibeGuard_Adani_University_Format_Project_Report.md');
const outDocPath = path.join(__dirname, 'VibeGuard_Adani_University_Project_Report.doc');

if (!fs.existsSync(mdPath)) {
    console.error('Markdown file not found:', mdPath);
    process.exit(1);
}

const mdContent = fs.readFileSync(mdPath, 'utf8');

// Helper to convert Markdown to Word-friendly HTML
function convertMarkdownToWordHtml(md) {
    const lines = md.split('\n');
    let html = '';
    let inTable = false;
    let tableRows = [];
    let inCode = false;
    let codeBuffer = [];

    function flushTable() {
        if (!inTable) return '';
        let res = '<table class="word-table">\n';
        for (let i = 0; i < tableRows.length; i++) {
            const row = tableRows[i];
            res += '<tr>\n';
            for (let j = 0; j < row.length; j++) {
                const cell = row[j].trim();
                const tag = i === 0 ? 'th' : 'td';
                res += `<${tag}>${formatInline(cell)}</${tag}>\n`;
            }
            res += '</tr>\n';
        }
        res += '</table>\n';
        inTable = false;
        tableRows = [];
        return res;
    }

    function formatInline(text) {
        return text
            .replace(/\*\*\*(.*?)\*\*\*/g, '<b><i>$1</i></b>')
            .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
            .replace(/\*(.*?)\*/g, '<i>$1</i>')
            .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
    }

    for (let idx = 0; idx < lines.length; idx++) {
        let line = lines[idx];

        // Handle Code Blocks
        if (line.startsWith('```')) {
            if (inCode) {
                inCode = false;
                html += `<pre class="code-box">${codeBuffer.join('\n')}</pre>\n`;
                codeBuffer = [];
            } else {
                if (inTable) html += flushTable();
                inCode = true;
                codeBuffer = [];
            }
            continue;
        }

        if (inCode) {
            codeBuffer.push(line.replace(/</g, '&lt;').replace(/>/g, '&gt;'));
            continue;
        }

        // Table check
        if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
            const cells = line.trim().split('|').slice(1, -1);
            // Check if delimiter row like | :--- | :--- |
            if (cells.every(c => c.trim().match(/^:?-+:?$/))) {
                // delimiter line, skip
                continue;
            }
            inTable = true;
            tableRows.push(cells);
            continue;
        } else {
            if (inTable) {
                html += flushTable();
            }
        }

        const trimmed = line.trim();

        // Horizontal rules
        if (trimmed === '---') {
            html += '<div class="page-break"></div>\n';
            continue;
        }

        // Headers
        if (line.startsWith('# ')) {
            html += `<h1 class="chapter-title">${formatInline(line.substring(2))}</h1>\n`;
            continue;
        }
        if (line.startsWith('## ')) {
            html += `<h2 class="section-title">${formatInline(line.substring(3))}</h2>\n`;
            continue;
        }
        if (line.startsWith('### ')) {
            html += `<h3 class="sub-title">${formatInline(line.substring(4))}</h3>\n`;
            continue;
        }
        if (line.startsWith('#### ')) {
            html += `<h4 class="sub-sub-title">${formatInline(line.substring(5))}</h4>\n`;
            continue;
        }

        // Bullet lists
        if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
            html += `<li class="bullet-item">${formatInline(trimmed.substring(2))}</li>\n`;
            continue;
        }
        if (/^\d+\.\s/.test(trimmed)) {
            const content = trimmed.replace(/^\d+\.\s/, '');
            html += `<li class="num-item">${formatInline(content)}</li>\n`;
            continue;
        }

        // Blank lines
        if (trimmed === '') {
            html += '<p class="spacer">&nbsp;</p>\n';
            continue;
        }

        // Standard Paragraph
        html += `<p class="paragraph">${formatInline(line)}</p>\n`;
    }

    if (inTable) html += flushTable();
    return html;
}

const bodyHtml = convertMarkdownToWordHtml(mdContent);

const fullWordDocument = `
<html xmlns:o='urn:schemas-microsoft-com:office:office'
      xmlns:w='urn:schemas-microsoft-com:office:word'
      xmlns='http://www.w3.org/TR/REC-html40'>
<head>
<meta charset='utf-8'>
<title>VibeGuard Project Report - Adani University</title>
<!--[if gte mso 9]>
<xml>
<w:WordDocument>
  <w:View>Print</w:View>
  <w:Zoom>100</w:Zoom>
  <w:DoNotOptimizeForBrowser/>
</w:WordDocument>
</xml>
<![endif]-->
<style>
  @page {
    size: 21.0cm 29.7cm; /* A4 */
    margin: 2.54cm 2.54cm 2.54cm 2.54cm;
    mso-header-margin: 35.4pt;
    mso-footer-margin: 35.4pt;
    mso-paper-source: 0;
  }
  body {
    font-family: 'Times New Roman', Times, serif;
    font-size: 12pt;
    line-height: 1.5;
    color: #111827;
    text-align: justify;
  }
  .chapter-title {
    font-family: 'Arial', sans-serif;
    font-size: 18pt;
    font-weight: bold;
    color: #0f172a;
    text-align: center;
    margin-top: 36pt;
    margin-bottom: 18pt;
    page-break-before: always;
    border-bottom: 2pt solid #4f46e5;
    padding-bottom: 8pt;
  }
  .section-title {
    font-family: 'Arial', sans-serif;
    font-size: 14pt;
    font-weight: bold;
    color: #1e293b;
    margin-top: 20pt;
    margin-bottom: 8pt;
    border-bottom: 1pt solid #cbd5e1;
    padding-bottom: 4pt;
  }
  .sub-title {
    font-family: 'Arial', sans-serif;
    font-size: 12.5pt;
    font-weight: bold;
    color: #334155;
    margin-top: 14pt;
    margin-bottom: 6pt;
  }
  .sub-sub-title {
    font-family: 'Arial', sans-serif;
    font-size: 11.5pt;
    font-weight: bold;
    color: #475569;
    margin-top: 10pt;
    margin-bottom: 4pt;
  }
  .paragraph {
    margin-top: 0;
    margin-bottom: 6pt;
    text-indent: 0pt;
  }
  .bullet-item {
    margin-left: 24pt;
    margin-bottom: 4pt;
    list-style-type: disc;
  }
  .num-item {
    margin-left: 24pt;
    margin-bottom: 4pt;
    list-style-type: decimal;
  }
  .word-table {
    border-collapse: collapse;
    width: 100%;
    margin-top: 12pt;
    margin-bottom: 14pt;
    font-size: 10pt;
  }
  .word-table th {
    background-color: #f1f5f9;
    border: 1pt solid #475569;
    padding: 6pt 8pt;
    font-weight: bold;
    text-align: left;
    color: #0f172a;
  }
  .word-table td {
    border: 1pt solid #94a3b8;
    padding: 5pt 8pt;
    vertical-align: top;
  }
  .code-box {
    background-color: #f8fafc;
    border: 1pt solid #cbd5e1;
    padding: 8pt 12pt;
    font-family: 'Courier New', Courier, monospace;
    font-size: 9.5pt;
    line-height: 1.3;
    margin-top: 8pt;
    margin-bottom: 10pt;
    white-space: pre-wrap;
  }
  .inline-code {
    font-family: 'Courier New', Courier, monospace;
    font-size: 10.5pt;
    background-color: #f1f5f9;
    padding: 1pt 3pt;
    border: 0.5pt solid #cbd5e1;
  }
  .page-break {
    page-break-before: always;
    mso-break-type: page-break;
    clear: both;
  }
  .spacer {
    margin: 0;
    padding: 0;
    line-height: 0.5;
  }
</style>
</head>
<body>
${bodyHtml}
</body>
</html>
`;

fs.writeFileSync(outDocPath, fullWordDocument, 'utf8');
console.log('Successfully created Word document:', outDocPath);
