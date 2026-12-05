"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { castVote } from "@/app/actions";
import { isDisputed } from "@/lib/status";
import type { Votes } from "@/lib/types";

type Mine = 1 | -1 | 0;
const storageKey = (id: string) => `ctsm:vote:${id}`;
const EVENT = "ctsm-vote";

// The voter's own choice is remembered in localStorage so the buttons show it after a reload.
// The server enforces one vote per voter independently of this.
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}
function readMine(id: string): Mine {
  const v = Number(localStorage.getItem(storageKey(id)));
  return v === 1 || v === -1 ? v : 0;
}
function writeMine(id: string, value: Mine) {
  if (value === 0) localStorage.removeItem(storageKey(id));
  else localStorage.setItem(storageKey(id), String(value));
  window.dispatchEvent(new Event(EVENT));
}

export default function VoteButtons({ checkpointId, initial, enabled }: { checkpointId: string; initial: Votes; enabled: boolean }) {
  const [votes, setVotes] = useState(initial);
  const stored = useSyncExternalStore(subscribe, () => readMine(checkpointId), () => 0 as Mine);
  const [optimistic, setOptimistic] = useState<Mine | null>(null);
  const mine = optimistic ?? stored;
  const [askComment, setAskComment] = useState(false);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(value: Mine, note?: string) {
    const previousVotes = votes;
    // Optimistic update so the click feels instant.
    const next = { ...votes };
    if (mine === 1) next.up--;
    if (mine === -1) next.down--;
    if (value === 1) next.up++;
    if (value === -1) next.down++;
    setVotes(next);
    setOptimistic(value);
    setMessage(null);

    startTransition(async () => {
      const res = await castVote(checkpointId, value, note);
      if (res.ok) {
        setVotes(res.votes);
        writeMine(checkpointId, value);
        setOptimistic(null);
        if (value === -1) setMessage("Thanks. Flagged entries get reviewed.");
      } else {
        setVotes(previousVotes);
        setOptimistic(null);
        setMessage(res.error);
      }
    });
  }

  if (!enabled) {
    return <span className="text-xs text-slate-400">Voting opens once the database is connected.</span>;
  }

  const disputed = isDisputed(votes);

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <div className="flex items-center gap-1.5">
        {disputed && <span className="mr-1 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">Disputed</span>}
        <button
          type="button"
          disabled={pending}
          onClick={() => submit(mine === 1 ? 0 : 1)}
          aria-pressed={mine === 1}
          title="This is correct"
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition disabled:opacity-60 ${
            mine === 1 ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-emerald-500"
          }`}
        >
          <span aria-hidden>▲</span> Correct <span className="tabular-nums">{votes.up}</span>
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => (mine === -1 ? submit(0) : setAskComment(true))}
          aria-pressed={mine === -1}
          title="This is wrong or outdated"
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition disabled:opacity-60 ${
            mine === -1 ? "border-rose-600 bg-rose-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-rose-500"
          }`}
        >
          <span aria-hidden>▼</span> Outdated <span className="tabular-nums">{votes.down}</span>
        </button>
      </div>
      {askComment && (
        <form
          className="flex w-full max-w-xs flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setAskComment(false);
            submit(-1, comment);
            setComment("");
          }}
        >
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={280}
            rows={2}
            placeholder="Optional: what did you see? (e.g. CT lanes since May)"
            className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs"
          />
          <div className="flex gap-2">
            <button type="submit" className="rounded-md bg-rose-600 px-2 py-1 text-xs font-medium text-white">
              Flag as outdated
            </button>
            <button type="button" onClick={() => setAskComment(false)} className="text-xs text-slate-500">
              Cancel
            </button>
          </div>
        </form>
      )}
      {message && <p className="text-xs text-slate-500">{message}</p>}
    </div>
  );
}
