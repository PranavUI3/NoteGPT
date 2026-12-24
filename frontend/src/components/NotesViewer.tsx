import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FileText,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from "lucide-react";

interface NotesViewerProps {
  title: string;
  markdown: string;
  subtitle?: string;
  youtubeUrl?: string;
  transcriptText?: string | null;
  transcriptLanguage?: string | null;
  downloadUrl?: string;
  emptyMessage?: string;
  loading?: boolean;
}

// Renders structured Markdown study notes with copy, download, raw toggle, and transcript drawer.
export default function NotesViewer({
  title,
  markdown,
  subtitle,
  youtubeUrl,
  transcriptText,
  transcriptLanguage,
  downloadUrl,
  emptyMessage = "No notes generated yet. Start processing to generate Markdown study notes.",
  loading = false,
}: NotesViewerProps) {
  const [copied, setCopied] = useState(false);
  const [showRaw, setShowRaw] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

  const handleCopy = async () => {
    if (!markdown) return;
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold tracking-tight text-slate-900">{title}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            {subtitle && <span>{subtitle}</span>}
            {transcriptLanguage && (
              <span className="rounded-md bg-slate-200/70 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                lang: {transcriptLanguage}
              </span>
            )}
            {youtubeUrl && (
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-800"
              >
                <span>Watch on YouTube</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {markdown && (
            <>
              <button
                type="button"
                onClick={() => setShowRaw((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                {showRaw ? <Eye className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
                <span>{showRaw ? "Preview" : "Markdown"}</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </>
          )}
          {downloadUrl && (
            <a
              href={downloadUrl}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download .md</span>
            </a>
          )}
        </div>
      </div>

      <div className="p-6 sm:p-8">
        {loading ? (
          <div className="space-y-3 py-8">
            <div className="h-5 w-1/3 animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
          </div>
        ) : !markdown ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-16 text-center">
            <FileText className="mb-3 h-9 w-9 text-slate-300" />
            <p className="max-w-md text-sm text-slate-600">{emptyMessage}</p>
          </div>
        ) : showRaw ? (
          <pre className="max-h-[70vh] overflow-auto rounded-xl bg-slate-900 p-5 font-mono text-xs leading-relaxed text-slate-100">
            {markdown}
          </pre>
        ) : (
          <article className="markdown-notes max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
          </article>
        )}

        {transcriptText && (
          <div className="mt-8 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => setShowTranscript((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              <span>View Extracted Transcript ({transcriptText.length.toLocaleString()} chars)</span>
              {showTranscript ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showTranscript && (
              <div className="mt-3 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm leading-relaxed text-slate-600">
                {transcriptText}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
