import React, { useState } from 'react';
import { Copy, Check, Terminal, ShieldAlert, Sparkles, CheckCircle2, AlertTriangle, Lightbulb, Code2 } from 'lucide-react';

interface StructuredMessageRendererProps {
  content: string;
}

export const StructuredMessageRenderer: React.FC<StructuredMessageRendererProps> = ({ content }) => {
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  // Split content into blocks: Code blocks vs Text blocks
  const renderFormattedBlocks = (rawText: string) => {
    const blocks: React.ReactNode[] = [];
    // Regex to capture ```lang \n code \n ```
    const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let blockIndex = 0;

    while ((match = codeBlockRegex.exec(rawText)) !== null) {
      // Text preceding the code block
      if (match.index > lastIndex) {
        const textChunk = rawText.substring(lastIndex, match.index);
        blocks.push(
          <div key={`text-${blockIndex++}`} className="space-y-2">
            {renderTextBlock(textChunk)}
          </div>
        );
      }

      const lang = match[1] || 'code';
      const codeSnippet = match[2].trim();
      const codeBlockId = `code-block-${blockIndex++}`;
      const isCopied = copiedCodeId === codeBlockId;

      // Render Sleek Code Block Card
      blocks.push(
        <div
          key={codeBlockId}
          className="my-3 rounded-xl border border-slate-700/80 dark:border-slate-700/80 bg-[#080d1a] overflow-hidden shadow-lg"
        >
          <div className="px-3.5 py-2 bg-[#0c1326] border-b border-slate-800 flex items-center justify-between font-mono text-[11px]">
            <div className="flex items-center gap-2 text-cyan-400 font-bold">
              <Terminal className="w-3.5 h-3.5" />
              <span className="uppercase">{lang}</span>
            </div>
            <button
              onClick={() => handleCopy(codeSnippet, codeBlockId)}
              className="px-2.5 py-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center gap-1.5 transition-all text-[10px] font-mono border border-slate-700"
            >
              {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{isCopied ? 'Copied!' : 'Copy Code'}</span>
            </button>
          </div>
          <pre className="p-3.5 text-[11px] font-mono leading-relaxed text-slate-200 overflow-x-auto selection:bg-cyan-500/30">
            <code>{codeSnippet}</code>
          </pre>
        </div>
      );

      lastIndex = match.index + match[0].length;
    }

    // Remaining text after last code block
    if (lastIndex < rawText.length) {
      const remainingText = rawText.substring(lastIndex);
      blocks.push(
        <div key={`text-${blockIndex++}`} className="space-y-2">
          {renderTextBlock(remainingText)}
        </div>
      );
    }

    return blocks;
  };

  // Render text blocks (parsing headers, bullet lists, bold text, inline code)
  const renderTextBlock = (text: string) => {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      // H3 or H4 Header (### Header)
      if (trimmed.startsWith('### ')) {
        const title = trimmed.replace('### ', '');
        elements.push(
          <div key={`h3-${idx}`} className="pt-2 pb-1">
            <h4 className="text-xs md:text-sm font-bold font-mono text-cyan-700 dark:text-cyan-300 flex items-center gap-2 border-b border-cyan-500/20 pb-1">
              {title}
            </h4>
          </div>
        );
      }
      // H2 Header (## Header)
      else if (trimmed.startsWith('## ')) {
        const title = trimmed.replace('## ', '');
        elements.push(
          <div key={`h2-${idx}`} className="pt-3 pb-1">
            <h3 className="text-sm md:text-base font-extrabold font-mono text-slate-900 dark:text-white flex items-center gap-2">
              {title}
            </h3>
          </div>
        );
      }
      // H1 Header (# Header)
      else if (trimmed.startsWith('# ')) {
        const title = trimmed.replace('# ', '');
        elements.push(
          <div key={`h1-${idx}`} className="pt-3 pb-1">
            <h2 className="text-base md:text-lg font-black font-mono text-slate-900 dark:text-white">
              {title}
            </h2>
          </div>
        );
      }
      // Bullet list item (- or *)
      else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        const itemContent = trimmed.substring(2);
        elements.push(
          <div key={`bullet-${idx}`} className="flex items-start gap-2 text-xs pl-2 py-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 shrink-0 mt-1.5" />
            <div className="flex-1 leading-relaxed text-slate-800 dark:text-slate-200">
              {renderInlineFormatting(itemContent)}
            </div>
          </div>
        );
      }
      // Numbered list item (1. , 2. )
      else if (/^\d+\.\s/.test(trimmed)) {
        const match = trimmed.match(/^(\d+)\.\s(.*)/);
        if (match) {
          const num = match[1];
          const itemContent = match[2];
          elements.push(
            <div key={`num-${idx}`} className="flex items-start gap-2 text-xs pl-2 py-0.5">
              <span className="w-4 h-4 rounded-full bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                {num}
              </span>
              <div className="flex-1 leading-relaxed text-slate-800 dark:text-slate-200">
                {renderInlineFormatting(itemContent)}
              </div>
            </div>
          );
        }
      }
      // Standard Paragraph
      else {
        elements.push(
          <p key={`p-${idx}`} className="text-xs leading-relaxed text-slate-800 dark:text-slate-200">
            {renderInlineFormatting(trimmed)}
          </p>
        );
      }
    });

    return elements;
  };

  // Render inline formatting (**bold**, `inline code`, standard text)
  const renderInlineFormatting = (text: string) => {
    // Regex for `code` and **bold**
    const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);

    return parts.map((part, i) => {
      if (!part) return null;

      // Inline code `code`
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={i}
            className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800/90 text-cyan-800 dark:text-cyan-300 font-mono text-[11px] border border-slate-300 dark:border-slate-700 font-bold mx-0.5"
          >
            {part.slice(1, -1)}
          </code>
        );
      }

      // Bold text **text**
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-bold text-slate-950 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }

      return <span key={i}>{part}</span>;
    });
  };

  return <div className="space-y-1">{renderFormattedBlocks(content)}</div>;
};
