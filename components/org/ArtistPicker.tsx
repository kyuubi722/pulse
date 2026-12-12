"use client";
// OWNER: dev4. Searchable artist picker with "Did you mean ...?" near-match check before creating a pending artist.

import { useEffect, useState } from "react";
import { normalizeName } from "@/lib/names";
import type { Artist } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SearchField, Tag } from "@/components/ui/parts";
import { getPickerViewMode } from "./eventForm";

interface Props {
  rowId: string;
  artistId: string;
  artistName: string;
  artistPending?: boolean;
  onSelect: (artist: Artist) => void;
}

export function ArtistPicker({ rowId, artistId, artistName, artistPending, onSelect }: Props) {
  const [editing, setEditing] = useState(!artistId);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissedSuggestions, setDismissedSuggestions] = useState(false);

  useEffect(() => {
    if (!editing) return;
    const trimmed = query.trim();
    if (!normalizeName(trimmed)) {
      setResults([]);
      setDismissedSuggestions(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/artists/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Search failed (${res.status})`);
        const data = (await res.json()) as Artist[];
        setResults(data);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("Artist search unavailable right now.");
          setResults([]);
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, editing]);

  const pick = (artist: Artist) => {
    onSelect(artist);
    setEditing(false);
    setQuery("");
    setResults([]);
    setDismissedSuggestions(false);
    setError(null);
  };

  const createPending = async () => {
    const clean = query.trim();
    if (!normalizeName(clean)) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/artists/search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: clean }),
      });
      if (!res.ok) {
        const msg = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(msg?.error ?? `Could not create artist (${res.status})`);
      }
      const created = (await res.json()) as Artist;
      pick({ ...created, pending: created.pending ?? true });
    } catch (err) {
      setError((err as Error).message || "Could not add artist.");
    } finally {
      setCreating(false);
    }
  };

  if (!editing && artistId) {
    return (
      <div className="org-setcard__head">
        <span aria-hidden="true" className="org-avatar org-avatar--sm">
          {artistName.trim().charAt(0) || "?"}
        </span>
        <span className="org-setcard__name">
          <span>{artistName}</span>
          {artistPending && <Tag>Pending</Tag>}
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setEditing(true);
            setQuery(artistName);
            setDismissedSuggestions(false);
          }}
        >
          Change
        </Button>
      </div>
    );
  }

  const trimmed = query.trim();
  const mode = getPickerViewMode({
    query: trimmed,
    loading,
    results,
    dismissedSuggestions,
  });

  const resultRows = (label: string) => (
    <div className="org-match" role="group" aria-label={label}>
      {results.map((artist) => (
        <div key={artist.id} className="org-person">
          <span aria-hidden="true" className="org-avatar">
            {artist.name.trim().charAt(0) || "?"}
          </span>
          <span className="org-person__main">
            <span className="org-person__name">{artist.name}</span>
            {(artist.pending || artist.tags.length > 0) && (
              <span className="org-person__meta">
                {[artist.pending ? "Pending" : null, ...artist.tags].filter(Boolean).join(" · ")}
              </span>
            )}
          </span>
          <Button
            variant="secondary"
            size="sm"
            aria-label={`Add ${artist.name} to the lineup`}
            onClick={() => pick(artist)}
          >
            <Icon name="plus" size={18} />
            Add
          </Button>
        </div>
      ))}
    </div>
  );

  return (
    <div className="org-picker">
      <div className="org-picker__search">
        <SearchField
          id={`artist-search-${rowId}`}
          label="Search artist"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setDismissedSuggestions(false);
          }}
          placeholder="Search artist (e.g. CandyBoy)"
          autoComplete="off"
        />
        {artistId && (
          <Button variant="ghost" size="md" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        )}
      </div>

      {mode === "searching" && <span className="org-hint">Searching artists...</span>}
      {error && <span className="org-status org-status--error">{error}</span>}

      {mode === "exact" && (
        <>
          <h3 className="org-match-h">Matching artists</h3>
          {resultRows("Matching artists")}
        </>
      )}

      {mode === "suggest" && (
        <div role="region" aria-label="Did you mean">
          <div className="org-dym">
            <span className="org-dym__text">
              {results.length === 1 ? (
                <>
                  Did you mean <strong>{results[0].name}</strong>?
                </>
              ) : (
                "Did you mean ...?"
              )}
            </span>
            <Button variant="secondary" size="sm" onClick={() => setDismissedSuggestions(true)}>
              None of these
            </Button>
          </div>
          <h3 className="org-match-h">Matching artists</h3>
          {resultRows("Suggested artists")}
        </div>
      )}

      {mode === "add" && (
        <Button variant="primary" size="md" className="org-addnew" disabled={creating} onClick={createPending}>
          <Icon name="plus" size={18} />
          {creating ? "Adding artist..." : `Add new artist "${trimmed}"`}
        </Button>
      )}
    </div>
  );
}
