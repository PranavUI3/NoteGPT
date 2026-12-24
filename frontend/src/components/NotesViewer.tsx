import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileText,
} from "lucide-react";

interface NotesViewerProps {
  title: string;
  subtitle?: string;
  pdfUrl?: string;
  downloadUrl?: string;
  transcriptText?: string | null;
  transcriptLanguage?: string | null;
  emptyMessage?: string;
  loading?: boolean;
}

// Displays generated study notes inside an embedded PDF viewer with download and transcript controls.
export default function NotesViewer({
  title,
  subtitle,
  pdfUrl,
  downloadUrl,
  transcriptText,
  transcriptLanguage,
  emptyMessage = "No PDF notes generated yet. Start generation to build your study PDF.",
  loading = false,
}: NotesViewerProps) {
  const [showTranscript, setShowTranscript] = useState(false);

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
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pdfUrl && (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open PDF</span>
            </a>
          )}
          {downloadUrl && (
            <a
              href={downloadUrl}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download PDF</span>
            </a>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-6">
        {loading ? (
          <div className="flex h-[520px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-center">
            <div className="mb-3 h-8 w-8 animate-spin rounded-full border-3 border-indigo-200 border-t-indigo-600" />
            <p className="text-sm font-medium text-slate-700">Generating your PDF notes...</p>
            <p className="mt-1 text-xs text-slate-500">
              Extracting transcript and formatting the document.
            </p>
          </div>
        ) : !pdfUrl ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-20 text-center">
            <FileText className="mb-3 h-9 w-9 text-slate-300" />
            <p className="max-w-md text-sm text-slate-600">{emptyMessage}</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-inner">
            <iframe
              key={pdfUrl}
              src={`${pdfUrl}#view=FitH`}
              title={title}
              className="h-[80vh] min-h-[640px] w-full bg-white"
            />
          </div>
        )}

        {transcriptText && (
          <div className="mt-6 border-t border-slate-100 pt-5">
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
