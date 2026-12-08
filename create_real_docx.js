const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

const mdPath = path.join(__dirname, 'VibeGuard_Adani_University_Format_Project_Report_25Pages.md');
const outDocxPath = path.join(__dirname, 'VibeGuard_Adani_University_Project_Report.docx');

if (!fs.existsSync(mdPath)) {
    console.error('File not found:', mdPath);
    process.exit(1);
}

const md = fs.readFileSync(mdPath, 'utf8');

function escapeXml(unsafe) {
    if (!unsafe) return '';
    return unsafe
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function processRuns(text, defaultRPr = '') {
    const tokens = [];
    const regex = /(\*\*\*(?:.*?)\*\*\*|\*\*(?:.*?)\*\*|\*(?:.*?)\*|`(?:.*?)`|[^*`]+)/g;
    let match;
    while ((match = regex.exec(text)) !== null) {
        tokens.push(match[0]);
    }

    let runsXml = '';
    for (const t of tokens) {
        if (t.startsWith('***') && t.endsWith('***') && t.length >= 6) {
            const inner = t.slice(3, -3);
            runsXml += `<w:r><w:rPr>${defaultRPr}<w:b/><w:i/></w:rPr><w:t xml:space="preserve">${escapeXml(inner)}</w:t></w:r>`;
        } else if (t.startsWith('**') && t.endsWith('**') && t.length >= 4) {
            const inner = t.slice(2, -2);
            runsXml += `<w:r><w:rPr>${defaultRPr}<w:b/></w:rPr><w:t xml:space="preserve">${escapeXml(inner)}</w:t></w:r>`;
        } else if (t.startsWith('*') && t.endsWith('*') && t.length >= 2) {
            const inner = t.slice(1, -1);
            runsXml += `<w:r><w:rPr>${defaultRPr}<w:i/></w:rPr><w:t xml:space="preserve">${escapeXml(inner)}</w:t></w:r>`;
        } else if (t.startsWith('`') && t.endsWith('`') && t.length >= 2) {
            const inner = t.slice(1, -1);
            runsXml += `<w:r><w:rPr>${defaultRPr}<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/><w:sz w:val="21"/></w:rPr><w:t xml:space="preserve">${escapeXml(inner)}</w:t></w:r>`;
        } else {
            runsXml += `<w:r><w:rPr>${defaultRPr}</w:rPr><w:t xml:space="preserve">${escapeXml(t)}</w:t></w:r>`;
        }
    }
    return runsXml || `<w:r><w:rPr>${defaultRPr}</w:rPr><w:t></w:t></w:r>`;
}

function convertMarkdownToDocxXml(content) {
    const lines = content.split('\n');
    let xml = '';
    let inTable = false;
    let tableRows = [];
    let inCode = false;
    let codeBuffer = [];

    function flushTable() {
        if (!inTable || tableRows.length === 0) return '';
        let tbl = `
        <w:tbl>
          <w:tblPr>
            <w:tblW w:w="5000" w:type="pct"/>
            <w:jc w:val="center"/>
            <w:tblBorders>
              <w:top w:val="single" w:sz="6" w:space="0" w:color="64748B"/>
              <w:left w:val="single" w:sz="6" w:space="0" w:color="64748B"/>
              <w:bottom w:val="single" w:sz="6" w:space="0" w:color="64748B"/>
              <w:right w:val="single" w:sz="6" w:space="0" w:color="64748B"/>
              <w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
              <w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
            </w:tblBorders>
            <w:tblCellMar>
              <w:top w:w="80" w:type="dxa"/>
              <w:left w:w="120" w:type="dxa"/>
              <w:bottom w:w="80" w:type="dxa"/>
              <w:right w:w="120" w:type="dxa"/>
            </w:tblCellMar>
          </w:tblPr>`;

        for (let r = 0; r < tableRows.length; r++) {
            const row = tableRows[r];
            const isHeader = (r === 0);
            tbl += `<w:tr>`;
            if (isHeader) {
                tbl += `<w:trPr><w:tblHeader/></w:trPr>`;
            }
            for (let c = 0; c < row.length; c++) {
                const cellText = row[c].trim();
                const cellShd = isHeader ? `<w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>` : '';
                const runs = processRuns(cellText, isHeader ? '<w:b/><w:sz w:val="20"/>' : '<w:sz w:val="20"/>');
                tbl += `
                <w:tc>
                  <w:tcPr>
                    ${cellShd}
                    <w:tcMar>
                      <w:top w:w="80" w:type="dxa"/>
                      <w:left w:w="100" w:type="dxa"/>
                      <w:bottom w:w="80" w:type="dxa"/>
                      <w:right w:w="100" w:type="dxa"/>
                    </w:tcMar>
                  </w:tcPr>
                  <w:p>
                    <w:pPr>
                      <w:spacing w:line="240" w:lineRule="auto" w:after="30"/>
                    </w:pPr>
                    ${runs}
                  </w:p>
                </w:tc>`;
            }
            tbl += `</w:tr>`;
        }
        tbl += `</w:tbl><w:p><w:pPr><w:spacing w:after="80"/></w:pPr></w:p>`;
        inTable = false;
        tableRows = [];
        return tbl;
    }

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Code block handling
        if (line.startsWith('```')) {
            if (inCode) {
                inCode = false;
                for (const cLine of codeBuffer) {
                    xml += `
                    <w:p>
                      <w:pPr>
                        <w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/>
                        <w:pBdr>
                          <w:left w:val="single" w:sz="18" w:space="15" w:color="4F46E5"/>
                        </w:pBdr>
                        <w:spacing w:line="220" w:lineRule="auto" w:before="10" w:after="10"/>
                        <w:ind w:left="240" w:right="240"/>
                      </w:pPr>
                      <w:r>
                        <w:rPr>
                          <w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/>
                          <w:sz w:val="18"/>
                          <w:color w:val="1E293B"/>
                        </w:rPr>
                        <w:t xml:space="preserve">${escapeXml(cLine)}</w:t>
                      </w:r>
                    </w:p>`;
                }
                codeBuffer = [];
                xml += `<w:p><w:pPr><w:spacing w:after="80"/></w:pPr></w:p>`;
            } else {
                if (inTable) xml += flushTable();
                inCode = true;
                codeBuffer = [];
            }
            continue;
        }

        if (inCode) {
            codeBuffer.push(line);
            continue;
        }

        // Table row check
        if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
            const cells = line.trim().split('|').slice(1, -1);
            if (cells.every(c => c.trim().match(/^:?-+:?$/))) {
                continue;
            }
            inTable = true;
            tableRows.push(cells);
            continue;
        } else {
            if (inTable) {
                xml += flushTable();
            }
        }

        const trimmed = line.trim();

        // Page break
        if (trimmed === '---') {
            xml += `<w:p><w:r><w:br w:type="page"/></w:r></w:p>`;
            continue;
        }

        // Headings
        if (line.startsWith('# ')) {
            const text = line.substring(2).trim();
            xml += `
            <w:p>
              <w:pPr>
                <w:pStyle w:val="Heading1"/>
                <w:jc w:val="center"/>
                <w:spacing w:before="240" w:after="120"/>
                <w:pBdr>
                  <w:bottom w:val="single" w:sz="12" w:space="6" w:color="4F46E5"/>
                </w:pBdr>
              </w:pPr>
              <w:r>
                <w:rPr>
                  <w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>
                  <w:b/>
                  <w:sz w:val="32"/>
                  <w:color w:val="0F172A"/>
                </w:rPr>
                <w:t>${escapeXml(text)}</w:t>
              </w:r>
            </w:p>`;
            continue;
        }

        if (line.startsWith('## ')) {
            const text = line.substring(3).trim();
            xml += `
            <w:p>
              <w:pPr>
                <w:pStyle w:val="Heading2"/>
                <w:spacing w:before="200" w:after="90"/>
                <w:pBdr>
                  <w:bottom w:val="single" w:sz="6" w:space="3" w:color="94A3B8"/>
                </w:pBdr>
              </w:pPr>
              <w:r>
                <w:rPr>
                  <w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>
                  <w:b/>
                  <w:sz w:val="26"/>
                  <w:color w:val="1E293B"/>
                </w:rPr>
                <w:t>${escapeXml(text)}</w:t>
              </w:r>
            </w:p>`;
            continue;
        }

        if (line.startsWith('### ')) {
            const text = line.substring(4).trim();
            xml += `
            <w:p>
              <w:pPr>
                <w:pStyle w:val="Heading3"/>
                <w:spacing w:before="160" w:after="60"/>
              </w:pPr>
              <w:r>
                <w:rPr>
                  <w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>
                  <w:b/>
                  <w:sz w:val="23"/>
                  <w:color w:val="334155"/>
                </w:rPr>
                <w:t>${escapeXml(text)}</w:t>
              </w:r>
            </w:p>`;
            continue;
        }

        if (line.startsWith('#### ')) {
            const text = line.substring(5).trim();
            xml += `
            <w:p>
              <w:pPr>
                <w:pStyle w:val="Heading4"/>
                <w:spacing w:before="120" w:after="40"/>
              </w:pPr>
              <w:r>
                <w:rPr>
                  <w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>
                  <w:b/>
                  <w:sz w:val="21"/>
                  <w:color w:val="475569"/>
                </w:rPr>
                <w:t>${escapeXml(text)}</w:t>
              </w:r>
            </w:p>`;
            continue;
        }

        // Bullet items
        if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
            const bulletText = trimmed.substring(2);
            const runs = processRuns(bulletText, '<w:sz w:val="23"/>');
            xml += `
            <w:p>
              <w:pPr>
                <w:ind w:left="400" w:hanging="200"/>
                <w:spacing w:line="280" w:lineRule="auto" w:after="40"/>
              </w:pPr>
              <w:r>
                <w:rPr><w:rFonts w:ascii="Symbol" w:hAnsi="Symbol"/><w:sz w:val="18"/></w:rPr>
                <w:t>• </w:t>
              </w:r>
              ${runs}
            </w:p>`;
            continue;
        }

        // Numbered list
        if (/^\d+\.\s/.test(trimmed)) {
            const numMatch = trimmed.match(/^(\d+\.)\s/);
            const prefix = numMatch ? numMatch[1] : '1.';
            const numText = trimmed.replace(/^\d+\.\s/, '');
            const runs = processRuns(numText, '<w:sz w:val="23"/>');
            xml += `
            <w:p>
              <w:pPr>
                <w:ind w:left="400" w:hanging="240"/>
                <w:spacing w:line="280" w:lineRule="auto" w:after="40"/>
              </w:pPr>
              <w:r>
                <w:rPr><w:b/><w:sz w:val="23"/></w:rPr>
                <w:t>${prefix} </w:t>
              </w:r>
              ${runs}
            </w:p>`;
            continue;
        }

        // Empty line
        if (trimmed === '') {
            xml += `<w:p><w:pPr><w:spacing w:after="50"/></w:pPr></w:p>`;
            continue;
        }

        // Normal paragraph
        const runs = processRuns(line, '<w:sz w:val="23"/>');
        xml += `
        <w:p>
          <w:pPr>
            <w:jc w:val="both"/>
            <w:spacing w:line="300" w:lineRule="auto" w:after="70"/>
          </w:pPr>
          ${runs}
        </w:p>`;
    }

    if (inTable) xml += flushTable();
    return xml;
}

const documentBodyXml = convertMarkdownToDocxXml(md);

const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
            xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"
            xmlns:v="urn:schemas-microsoft-com:vml"
            xmlns:w10="urn:schemas-microsoft-com:office:word"
            xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
            xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
  <w:body>
    ${documentBodyXml}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/> <!-- A4 Size: 210mm x 297mm -->
      <w:pgMar w:top="1150" w:right="1150" w:bottom="1150" w:left="1150" w:header="580" w:footer="580" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

const documentRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
        <w:sz w:val="23"/>
        <w:szCs w:val="23"/>
        <w:color w:val="111827"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:line="300" w:lineRule="auto" w:after="70"/>
        <w:jc w:val="both"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:pPr>
      <w:keepNext/>
      <w:spacing w:before="240" w:after="120"/>
    </w:pPr>
    <w:rPr>
      <w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>
      <w:b/>
      <w:sz w:val="32"/>
      <w:color w:val="0F172A"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:pPr>
      <w:keepNext/>
      <w:spacing w:before="200" w:after="90"/>
    </w:pPr>
    <w:rPr>
      <w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>
      <w:b/>
      <w:sz w:val="26"/>
      <w:color w:val="1E293B"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading3">
    <w:name w:val="heading 3"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:pPr>
      <w:keepNext/>
      <w:spacing w:before="160" w:after="60"/>
    </w:pPr>
    <w:rPr>
      <w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>
      <w:b/>
      <w:sz w:val="23"/>
      <w:color w:val="334155"/>
    </w:rPr>
  </w:style>
</w:styles>`;

const zip = new AdmZip();
zip.addFile('[Content_Types].xml', Buffer.from(contentTypesXml, 'utf8'));
zip.addFile('_rels/.rels', Buffer.from(rootRelsXml, 'utf8'));
zip.addFile('word/document.xml', Buffer.from(documentXml, 'utf8'));
zip.addFile('word/styles.xml', Buffer.from(stylesXml, 'utf8'));
zip.addFile('word/_rels/document.xml.rels', Buffer.from(documentRelsXml, 'utf8'));

zip.writeZip(outDocxPath);

const copyDest = 'C:\\Users\\Shyam\\Desktop\\Mind Mapping\\VibeGuard_Adani_University_Project_Report.docx';
fs.copyFileSync(outDocxPath, copyDest);

console.log('Successfully generated compact 20-25 page Word docx file at:');
console.log('1.', outDocxPath);
console.log('2.', copyDest);
