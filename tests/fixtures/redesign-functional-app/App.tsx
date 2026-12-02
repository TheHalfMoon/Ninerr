import { useEffect, useState } from "react";

export interface LedgerEntry {
  id: string;
  title: string;
  amount: number;
}

type SortMode = "manual" | "asc" | "desc";
type InputEvt = { target: { value: string } };
type TransferLike = { getData(format: string): string };
type DragLikeEvent = { preventDefault(): void; dataTransfer?: DataTransfer | null };

function nextSortMode(current: SortMode): SortMode {
  if (current === "manual") return "asc";
  if (current === "asc") return "desc";
  return "manual";
}

function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function App() {
  const [route, setRoute] = useState<"overview" | "ledger" | "settings">("overview");
  const [rows, setRows] = useState<LedgerEntry[]>([]);
  const [ledgerLoaded, setLedgerLoaded] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [formError, setFormError] = useState("");
  const [signedIn, setSignedIn] = useState(true);
  const [protectedResult, setProtectedResult] = useState("idle");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalNote, setModalNote] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("manual");
  const [page, setPage] = useState(0);
  const [compactMode, setCompactMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem("ninerr-test-pref-compact") === "1";
    } catch {
      return false;
    }
  });
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [clipboardPayload, setClipboardPayload] = useState("");
  const [syncStatus, setSyncStatus] = useState("idle");

  useEffect(() => {
    let active = true;
    fetch("/api/ledger")
      .then((res) => res.json())
      .then((data: { entries: LedgerEntry[] }) => {
        if (!active) return;
        setRows(Array.isArray(data.entries) ? data.entries : []);
        setLedgerLoaded(true);
      })
      .catch(() => {
        if (active) setLedgerLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.altKey && event.key.toLowerCase() === "k") || (event.key === "/" && (event.target as HTMLElement | null)?.tagName !== "INPUT")) {
        event.preventDefault();
        setPaletteOpen(true);
      } else if (event.key === "Escape") {
        setModalOpen(false);
        setModalNote("");
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredBySearch = rows.filter((item) => item.title.toLowerCase().includes(searchQuery.trim().toLowerCase()));
  const filtered = sortMode === "manual"
    ? filteredBySearch
    : filteredBySearch.slice().sort((a, b) => (sortMode === "asc" ? a.amount - b.amount : b.amount - a.amount));

  const pageSize = 3;
  const maxPage = Math.max(0, Math.ceil(filtered.length / pageSize) - 1);
  const safePage = Math.min(page, maxPage);
  const pagedRows = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const handleSubmit = (event: Event) => {
    event.preventDefault();
    const numeric = Number(amountInput);
    if (titleInput.trim().length < 2 || !Number.isFinite(numeric) || numeric <= 0) {
      setFormError("Provide a title (min 2 chars) and positive amount.");
      return;
    }
    setFormError("");
    setRows((prev) => [...prev, { id: `row-${prev.length + 1}`, title: titleInput.trim(), amount: numeric }]);
    setTitleInput("");
    setAmountInput("");
  };

  const handleProtectedAction = () => {
    if (!signedIn) {
      setProtectedResult("Sign in required");
      return;
    }
    setProtectedResult(`Approved ${rows.length} entries`);
  };

  const handleToggleCompact = () => {
    setCompactMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("ninerr-test-pref-compact", next ? "1" : "0");
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleExport = () => {
    const payload = JSON.stringify({ count: filtered.length, items: filtered });
    setClipboardPayload(payload);
    try {
      window.navigator.clipboard?.writeText(payload).catch(() => {});
    } catch {
      // synchronous DOM attribute fallback handles headless clipboard
    }
  };

  const handleFlakySync = async () => {
    setSyncStatus("loading");
    try {
      const res = await fetch("/api/flaky", { method: "POST" });
      if (!res.ok) {
        setSyncStatus("error");
        return;
      }
      const data = await res.json();
      setSyncStatus(`ok:${data.attempt}`);
    } catch {
      setSyncStatus("error");
    }
  };

  const handleDropRow = (targetIdx: number, dataTransfer?: TransferLike | null) => {
    if (!Number.isInteger(targetIdx) || targetIdx < 0) return;
    const raw = dataTransfer?.getData("text/plain");
    const parsed = raw !== undefined && raw !== "" ? Number(raw) : dragIndex;
    if (parsed === null || !Number.isInteger(parsed) || parsed < 0 || parsed === targetIdx) return;
    setRows((prev) => {
      if (parsed >= prev.length || targetIdx >= prev.length) return prev;
      const next = prev.slice();
      const [moved] = next.splice(parsed, 1);
      if (!moved) return prev;
      next.splice(targetIdx, 0, moved);
      return next;
    });
    setDragIndex(null);
  };

  return (
    <main data-testid="app-shell" className={cn("app-shell p-4 bg-slate-50 rounded-md", compactMode && "compact-mode")}>
      <header data-testid="app-header" className="p-4 bg-slate-50 border-slate-200">
        <h1>Operations Console</h1>
        <nav aria-label="Primary">
          <button type="button" data-testid="nav-overview" onClick={() => setRoute("overview")}>Overview</button>
          <button type="button" data-testid="nav-ledger" onClick={() => setRoute("ledger")}>Ledger</button>
          <button type="button" data-testid="nav-settings" onClick={() => setRoute("settings")}>Settings</button>
        </nav>
        <div>
          <button type="button" data-testid="auth-toggle-btn" onClick={() => setSignedIn((v) => !v)}>
            {signedIn ? "Signed In" : "Signed Out"}
          </button>
          <button type="button" data-testid="open-modal-btn" onClick={() => setModalOpen(true)}>Inspect Notes</button>
        </div>
      </header>

      <section data-testid="active-route" data-route={route}>
        {route === "overview" && (
          <div data-testid="view-overview" className="p-4 bg-slate-50 rounded-md">
            <p data-testid="ledger-loaded">{ledgerLoaded ? `Loaded ${rows.length}` : "Loading"}</p>
            <button type="button" data-testid="protected-action-btn" className="btn-primary bg-blue-600 text-white" onClick={handleProtectedAction}>
              Approve Batch
            </button>
            <span data-testid="protected-result">{protectedResult}</span>
            <button type="button" data-testid="sync-flaky-btn" onClick={handleFlakySync}>Sync Remote</button>
            <span data-testid="flaky-status">{syncStatus}</span>
            {syncStatus === "error" && (
              <button type="button" data-testid="retry-flaky-btn" onClick={handleFlakySync}>Retry Sync</button>
            )}
          </div>
        )}

        {route === "ledger" && (
          <div data-testid="view-ledger" className="p-4 bg-slate-50 rounded-md">
            <form onSubmit={handleSubmit}>
              <input
                type="text"
                data-testid="input-title"
                placeholder="Entry title"
                value={titleInput}
                onChange={(e: InputEvt) => setTitleInput(e.target.value)}
              />
              <input
                type="number"
                data-testid="input-amount"
                placeholder="Amount"
                value={amountInput}
                onChange={(e: InputEvt) => setAmountInput(e.target.value)}
              />
              <button type="submit" data-testid="submit-entry" className="btn-primary bg-blue-600 text-white">Add Entry</button>
            </form>
            {formError !== "" && <p role="alert" data-testid="form-error">{formError}</p>}

            <div>
              <input
                type="text"
                data-testid="search-input"
                placeholder="Filter rows"
                value={searchQuery}
                onChange={(e: InputEvt) => { setSearchQuery(e.target.value); setPage(0); }}
              />
              <button
                type="button"
                data-testid="sort-amount-btn"
                onClick={() => setSortMode(nextSortMode)}
              >
                Sort {sortMode}
              </button>
              <button type="button" data-testid="export-payload-btn" onClick={handleExport}>Export JSON</button>
              <span data-testid="clipboard-status" data-clipboard-payload={clipboardPayload}>
                {clipboardPayload !== "" ? "exported" : "ready"}
              </span>
            </div>

            <ul data-testid="ledger-list">
              {pagedRows.map((entry, idx) => (
                <li
                  key={entry.id}
                  data-testid="ledger-row"
                  data-row-id={entry.id}
                  draggable={true}
                  onDragStart={(e: DragLikeEvent) => {
                    const globalIdx = rows.findIndex((r) => r.id === entry.id);
                    setDragIndex(globalIdx);
                    e.dataTransfer?.setData("text/plain", String(globalIdx));
                  }}
                  onDragOver={(e: DragLikeEvent) => e.preventDefault()}
                  onDrop={(e: DragLikeEvent) => {
                    e.preventDefault();
                    const globalIdx = rows.findIndex((r) => r.id === entry.id);
                    handleDropRow(globalIdx, e.dataTransfer);
                  }}
                >
                  <span>{entry.title}</span>
                  <strong>{entry.amount}</strong>
                  <button
                    type="button"
                    data-testid={`move-up-${idx}`}
                    onClick={() => {
                      const globalIdx = rows.findIndex((r) => r.id === entry.id);
                      if (globalIdx > 0) handleDropRow(globalIdx - 1, { getData: () => String(globalIdx) });
                    }}
                  >
                    Move
                  </button>
                </li>
              ))}
            </ul>

            <div>
              <button type="button" data-testid="page-prev-btn" onClick={() => setPage((p) => Math.max(0, p - 1))}>Prev</button>
              <span data-testid="page-indicator">{safePage + 1}/{maxPage + 1}</span>
              <button type="button" data-testid="page-next-btn" onClick={() => setPage((p) => Math.min(maxPage, p + 1))}>Next</button>
            </div>
          </div>
        )}

        {route === "settings" && (
          <div data-testid="view-settings" className="p-4 bg-slate-50 rounded-md">
            <button type="button" data-testid="compact-toggle" aria-pressed={compactMode} onClick={handleToggleCompact}>
              {compactMode ? "Compact On" : "Compact Off"}
            </button>
          </div>
        )}
      </section>

      {modalOpen && (
        <div role="dialog" aria-modal="true" data-testid="detail-modal" className="p-4 bg-slate-50 rounded-md">
          <input
            type="text"
            data-testid="modal-note-input"
            value={modalNote}
            onChange={(e: InputEvt) => setModalNote(e.target.value)}
          />
        </div>
      )}

      {paletteOpen && (
        <div role="dialog" aria-label="Quick Command" data-testid="cmd-palette" className="p-4 bg-slate-50 rounded-md">
          <input type="text" data-testid="cmd-input" placeholder="Type command" />
        </div>
      )}
    </main>
  );
}

export default App;
