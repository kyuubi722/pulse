"use client";
// OWNER: dev4. Searchable artist picker with "Did you mean ...?" near-match check before creating a pending artist.

import { useEffect, useState } from "react";
import { normalizeName } from "@/lib/names";
import type { Artist } from "@/lib/types";
import { findNearMatches } from "./eventForm";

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
  const [nearMatches, setNearMatches] = useState<Artist[] | null>(null);

  useEffect(() => {
    if (!editing) return;
    const trimmed = query.trim();
    if (!normalizeName(trimmed)) {
      setResults([]);
      setNearMatches(null);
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
        setNearMatches(null);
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
    setNearMatches(null);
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

  // Before creating a new artist, run a near-match check and surface "Did you mean ...?" if any candidates match.
  const startAddArtist = async () => {
    const clean = query.trim();
    const key = normalizeName(clean);
    if (!key) return;
    setError(null);

    let candidates = results;
    if (candidates.length === 0 && key.length >= 3) {
      try {
        const prefix = key.slice(0, 3);
        const res = await fetch(`/api/artists/search?q=${encodeURIComponent(prefix)}`);
        if (res.ok) candidates = (await res.json()) as Artist[];
      } catch {
        // Fall through to direct creation if relaxed lookup fails.
      }
    }

    const near = findNearMatches(clean, candidates);
    if (near.length > 0) {
      setNearMatches(near);
      return;
    }

    await createPending();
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
          }}
        >
          Change
        </button>
      </div>
    );
  }

  const trimmed = query.trim();
  const hasSearchKey = normalizeName(trimmed).length > 0;
  const exactMatch = results.some((a) => normalizeName(a.name) === normalizeName(trimmed));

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
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search artist (e.g. CandyBoy)"
          autoComplete="off"
        />
        {artistId && (
          <button type="button" className="org__icon-btn" onClick={() => setEditing(false)}>
            Cancel
          </button>
        )}
      </div>

      {loading && <span className="org__sub">Searching artists...</span>}
      {error && <span className="org__status org__status--error">{error}</span>}

      {results.length > 0 && !nearMatches && (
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

      {hasSearchKey && !loading && !exactMatch && !nearMatches && (
        <button
          type="button"
          className="org__btn org__btn--secondary"
          disabled={creating}
          onClick={startAddArtist}
        >
          {creating ? "Adding artist..." : `Add new artist "${trimmed}"`}
        </button>
      )}

      {nearMatches && nearMatches.length > 0 && (
        <div className="org__did-you-mean" role="region" aria-label="Did you mean">
          <span className="org__label">Did you mean ...?</span>
          <div className="org__results">
            {nearMatches.map((artist) => (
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
            disabled={creating}
            onClick={createPending}
          >
            {creating ? "Creating..." : `No, add "${trimmed}" as unverified`}
          </button>
        </div>
      )}
    </div>
  );
}
