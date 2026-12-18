import { useEffect, useRef, useState } from 'react';
import type { BlogBodyBlock } from '@/core/api/cms.types';
import { Ic } from '../Icon';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function blocksToHtml(blocks: BlogBodyBlock[]): string {
  if (!blocks || blocks.length === 0) return '<p><br></p>';
  return blocks
    .map((b) => {
      if (b.type === 'heading') {
        return `<h3>${escapeHtml(b.text || '')}</h3>`;
      }
      if (b.type === 'list') {
        const items = (b.items || []).filter((x) => x.trim().length > 0);
        if (!items.length) return '';
        return `<ul>${items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ul>`;
      }
      return `<p>${escapeHtml(b.text || '')}</p>`;
    })
    .filter(Boolean)
    .join('');
}

export function htmlToBlocks(root: HTMLElement): BlogBodyBlock[] {
  const blocks: BlogBodyBlock[] = [];

  const pushParagraph = (raw: string) => {
    const text = raw.replace(/\u00A0/g, ' ').trim();
    if (text) blocks.push({ type: 'paragraph', text });
  };

  const pushHeading = (raw: string) => {
    const text = raw.replace(/\u00A0/g, ' ').trim();
    if (text) blocks.push({ type: 'heading', text });
  };

  const walkNode = (node: ChildNode) => {
    if (node.nodeType === Node.TEXT_NODE) {
      pushParagraph(node.textContent || '');
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (/^H[1-6]$/.test(tag)) {
      pushHeading(el.innerText || el.textContent || '');
      return;
    }

    if (tag === 'UL' || tag === 'OL') {
      const items = Array.from(el.querySelectorAll('li'))
        .map((li) => (li.innerText || li.textContent || '').replace(/\u00A0/g, ' ').trim())
        .filter(Boolean);
      if (items.length > 0) {
        blocks.push({ type: 'list', items });
      }
      return;
    }

    if (tag === 'P' || tag === 'DIV' || tag === 'BLOCKQUOTE') {
      // If a div wraps nested block elements, walk children instead
      const hasNestedBlocks = Array.from(el.children).some((c) =>
        /^(H[1-6]|UL|OL|P|DIV|BLOCKQUOTE)$/.test(c.tagName.toUpperCase()),
      );
      if (hasNestedBlocks) {
        Array.from(el.childNodes).forEach(walkNode);
      } else {
        pushParagraph(el.innerText || el.textContent || '');
      }
      return;
    }

    if (tag === 'LI') {
      const text = (el.innerText || el.textContent || '').replace(/\u00A0/g, ' ').trim();
      if (text) blocks.push({ type: 'list', items: [text] });
      return;
    }

    pushParagraph(el.innerText || el.textContent || '');
  };

  Array.from(root.childNodes).forEach(walkNode);
  return blocks;
}

export function estimateWordCount(blocks: BlogBodyBlock[]): number {
  const allText = blocks
    .map((b) => (b.type === 'list' ? (b.items || []).join(' ') : b.text || ''))
    .join(' ')
    .trim();
  if (!allText) return 0;
  return allText.split(/\s+/).filter(Boolean).length;
}

export function estimateReadMinutes(blocks: BlogBodyBlock[]): number {
  const words = estimateWordCount(blocks);
  if (words === 0) return 1;
  return Math.max(1, Math.ceil(words / 200));
}

export function BlogRichTextEditor({
  blocks,
  syncKey,
  onChange,
  placeholder = 'Write your article here… Use headings, paragraphs, and bullet lists.',
}: {
  blocks: BlogBodyBlock[];
  syncKey: string;
  onChange: (nextBlocks: BlogBodyBlock[]) => void;
  placeholder?: string;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [activeBlock, setActiveBlock] = useState<'p' | 'h3' | 'ul'>('p');
  const [isEmpty, setIsEmpty] = useState(blocks.length === 0);

  // Hydrate HTML only when syncKey changes (e.g. initial load / switching post)
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.innerHTML = blocksToHtml(blocks);
    setIsEmpty(blocks.length === 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncKey]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const next = htmlToBlocks(el);
    setIsEmpty(next.length === 0);
    onChange(next);
  };

  const detectActiveFormat = () => {
    const sel = window.getSelection();
    if (!sel || !sel.anchorNode || !editorRef.current?.contains(sel.anchorNode)) return;
    let cur: Node | null = sel.anchorNode;
    while (cur && cur !== editorRef.current) {
      if (cur.nodeType === Node.ELEMENT_NODE) {
        const tag = (cur as HTMLElement).tagName.toUpperCase();
        if (tag === 'UL' || tag === 'OL' || tag === 'LI') {
          setActiveBlock('ul');
          return;
        }
        if (/^H[1-6]$/.test(tag)) {
          setActiveBlock('h3');
          return;
        }
      }
      cur = cur.parentNode;
    }
    setActiveBlock('p');
  };

  const exec = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    detectActiveFormat();
    emitChange();
  };

  const words = estimateWordCount(blocks);
  const mins = estimateReadMinutes(blocks);

  return (
    <div className="rte">
      <div className="rte-bar" role="toolbar" aria-label="Article formatting">
        <button
          type="button"
          className={`rte-btn ${activeBlock === 'h3' ? 'on' : ''}`}
          title="Section heading"
          onMouseDown={(e) => {
            e.preventDefault();
            exec('formatBlock', 'H3');
          }}
        >
          <Ic name="heading-2" />
          <span>Heading</span>
        </button>

        <button
          type="button"
          className={`rte-btn ${activeBlock === 'p' ? 'on' : ''}`}
          title="Paragraph"
          onMouseDown={(e) => {
            e.preventDefault();
            exec('formatBlock', 'P');
          }}
        >
          <Ic name="pilcrow" />
          <span>Paragraph</span>
        </button>

        <button
          type="button"
          className={`rte-btn ${activeBlock === 'ul' ? 'on' : ''}`}
          title="Bulleted list"
          onMouseDown={(e) => {
            e.preventDefault();
            exec('insertUnorderedList');
          }}
        >
          <Ic name="list" />
          <span>Bullet list</span>
        </button>

        <span className="rte-sep" />

        <button
          type="button"
          className="rte-btn"
          title="Undo"
          onMouseDown={(e) => {
            e.preventDefault();
            exec('undo');
          }}
        >
          <Ic name="undo-2" />
        </button>

        <button
          type="button"
          className="rte-btn"
          title="Redo"
          onMouseDown={(e) => {
            e.preventDefault();
            exec('redo');
          }}
        >
          <Ic name="redo-2" />
        </button>

        <button
          type="button"
          className="rte-btn"
          title="Remove formatting"
          onMouseDown={(e) => {
            e.preventDefault();
            exec('removeFormat');
            exec('formatBlock', 'P');
          }}
        >
          <Ic name="eraser" />
        </button>
      </div>

      <div className="rte-wrap">
        {isEmpty && <div className="rte-placeholder">{placeholder}</div>}
        <div
          ref={editorRef}
          className="rte-body"
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          onKeyUp={detectActiveFormat}
          onMouseUp={detectActiveFormat}
          onPaste={(e) => {
            e.preventDefault();
            const text = e.clipboardData.getData('text/plain');
            document.execCommand('insertText', false, text);
            emitChange();
          }}
        />
      </div>

      <div className="rte-foot">
        <span>{words} {words === 1 ? 'word' : 'words'}</span>
        <span>·</span>
        <span>~{mins} min read</span>
        <span>·</span>
        <span>{blocks.length} {blocks.length === 1 ? 'block' : 'blocks'}</span>
      </div>
    </div>
  );
}
