"use client";
// OWNER: dev4. Searchable artist picker with "Did you mean ...?" near-match check before creating a pending artist.

import { useEffect, useState } from "react";
import { normalizeName } from "@/lib/names";
import type { Artist } from "@/lib/types";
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
      <div className="org__picked">
        <div className="org__picked-name">
          <span>{artistName}</span>
          {artistPending && <span className="org__badge">unverified</span>}
        </div>
        <button
          type="button"
          className="org__link-btn"
          onClick={() => {
            setEditing(true);
            setQuery(artistName);
            setDismissedSuggestions(false);
          }}
        >
          Change
        </button>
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
  const suggestionPrompt =
    results.length === 1 ? `Did you mean ${results[0].name}?` : "Did you mean ...?";

  return (
    <div className="org__picker">
      <label className="sr" htmlFor={`artist-search-${rowId}`}>
        Search artist
      </label>
      <div className="org__set-times">
        <input
          id={`artist-search-${rowId}`}
          type="text"
          className="org__input"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setDismissedSuggestions(false);
          }}
          placeholder="Search artist (e.g. CandyBoy)"
          autoComplete="off"
        />
        {artistId && (
          <button type="button" className="org__icon-btn" onClick={() => setEditing(false)}>
            Cancel
          </button>
        )}
      </div>

      {mode === "searching" && <span className="org__sub">Searching artists...</span>}
      {error && <span className="org__status org__status--error">{error}</span>}

      {mode === "exact" && (
        <div className="org__results" role="listbox" aria-label="Matching artists">
          {results.map((artist) => (
            <button
              key={artist.id}
              type="button"
              className="org__result-btn"
              onClick={() => pick(artist)}
            >
              <span>{artist.name}</span>
              {artist.pending && <span className="org__badge">unverified</span>}
            </button>
          ))}
        </div>
      )}

      {mode === "suggest" && (
        <div className="org__did-you-mean" role="region" aria-label="Did you mean">
          <span className="org__label">{suggestionPrompt}</span>
          <div className="org__results" role="listbox" aria-label="Suggested artists">
            {results.map((artist) => (
              <button
                key={artist.id}
                type="button"
                className="org__result-btn"
                onClick={() => pick(artist)}
              >
                <span>{artist.name}</span>
                {artist.pending && <span className="org__badge">unverified</span>}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="org__btn org__btn--secondary"
            onClick={() => setDismissedSuggestions(true)}
          >
            None of these
          </button>
        </div>
      )}

      {mode === "add" && (
        <button
          type="button"
          className="org__btn org__btn--secondary"
          disabled={creating}
          onClick={createPending}
        >
          {creating ? "Adding artist..." : `Add new artist "${trimmed}"`}
        </button>
      )}
    </div>
  );
}
