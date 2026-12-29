/** Idle account identity is not a page banner. Only actionable save feedback belongs here. */
export function PrivateSaveNotice({
  status,
  error,
  onRetry,
  onExport,
}: {
  status: string;
  error: string;
  onRetry: () => void;
  onExport: () => void;
}) {
  if (!status && !error) return null;
  return (
    <section
      className="experience-card m-4 text-sm"
      aria-label="Private save status"
    >
      {status && <p role="status">{status}</p>}
      {error && (
        <>
          <p role="alert">{error}</p>
          <button className="experience-button" onClick={onRetry}>
            Försök spara igen / Retry save
          </button>
          <button
            type="button"
            className="experience-button secondary"
            onClick={onExport}
          >
            Exportera osparade ändringar / Export unsaved changes
          </button>
        </>
      )}
    </section>
  );
}
