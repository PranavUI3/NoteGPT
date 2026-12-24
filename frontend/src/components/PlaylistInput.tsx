import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Link2, Loader2 } from "lucide-react";

interface PlaylistInputProps {
  onPreview: (url: string) => Promise<void>;
  loading: boolean;
  error: string | null;
}

// Form for pasting and validating a YouTube video URL.
export default function PlaylistInput({ onPreview, loading, error }: PlaylistInputProps) {
  const [url, setUrl] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setValidationError("Please paste a YouTube video URL.");
      return;
    }
    const looksLikeVideo =
      trimmed.includes("watch?v=") ||
      trimmed.includes("&v=") ||
      trimmed.includes("youtu.be/") ||
      trimmed.includes("/shorts/") ||
      trimmed.includes("/live/") ||
      trimmed.includes("/embed/") ||
      /^[A-Za-z0-9_-]{11}$/.test(trimmed);

    if (!looksLikeVideo) {
      setValidationError("Please enter a valid YouTube video URL (e.g. youtube.com/watch?v=... or youtu.be/...).");
      return;
    }
    setValidationError(null);
    await onPreview(trimmed);
  };

  const displayError = validationError || error;

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm transition-shadow focus-within:border-indigo-400 focus-within:shadow-md sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2.5 px-2">
          <Link2 className="h-5 w-5 shrink-0 text-slate-400" />
          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="https://www.youtube.com/watch?v=..."
            className="w-full bg-transparent py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-base"
            disabled={loading}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Fetching Video...</span>
            </>
          ) : (
            <>
              <span>Preview Video</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>

      {displayError && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{displayError}</span>
        </div>
      )}
    </form>
  );
}
