"use client";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { castVote } from "@/app/actions";
import { isDisputed } from "@/lib/status";
import type { Votes } from "@/lib/types";

type Mine = 1 | -1 | 0;
const MIN_COMMENT = 5;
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

const btn = "inline-flex items-center gap-1.5 border px-2.5 py-1 text-sm transition-colors active:scale-[0.97] disabled:opacity-50";

export default function VoteButtons({ checkpointId, initial, enabled }: { checkpointId: string; initial: Votes; enabled: boolean }) {
  const [votes, setVotes] = useState(initial);
  const stored = useSyncExternalStore(subscribe, () => readMine(checkpointId), () => 0 as Mine);
  const [optimistic, setOptimistic] = useState<Mine | null>(null);
  const mine = optimistic ?? stored;
  const [askComment, setAskComment] = useState(false);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const root = useRef<HTMLDivElement>(null);

  // Close the comment box on a click outside or on Escape.
  useEffect(() => {
    if (!askComment) return;
    const onPointer = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setAskComment(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAskComment(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [askComment]);

  function submit(value: Mine, note?: string) {
    const previousVotes = votes;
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
        if (value === -1) setMessage("Thanks, we will review it.");
      } else {
        setVotes(previousVotes);
        setOptimistic(null);
        setMessage(res.error);
      }
    });
  }

  if (!enabled) return <span className="text-sm text-muted">Voting opens once the database is connected.</span>;

  const tooShort = comment.trim().length < MIN_COMMENT;

  return (
    <div ref={root} className="relative flex flex-col items-start gap-2 sm:items-end">
      <div className="flex items-center gap-2">
        {isDisputed(votes) && <span className="mr-1 text-sm font-medium text-[#c27c0e]">Disputed</span>}
        <button
          type="button"
          disabled={pending}
          onClick={() => submit(mine === 1 ? 0 : 1)}
          aria-pressed={mine === 1}
          title="This is correct"
          className={`${btn} ${mine === 1 ? "border-ink bg-ink text-white" : "border-line text-ink hover:border-ink"}`}
        >
          Correct <span className="tabular-nums text-current opacity-70">{votes.up}</span>
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => (mine === -1 ? submit(0) : setAskComment((v) => !v))}
          aria-pressed={mine === -1}
          aria-expanded={askComment}
          title="This is wrong or outdated"
          className={`${btn} ${mine === -1 ? "border-[#c4373a] bg-[#c4373a] text-white" : "border-line text-ink hover:border-[#c4373a]"}`}
        >
          Outdated <span className="tabular-nums opacity-70">{votes.down}</span>
        </button>
      </div>
      {askComment && (
        <form
          className="z-10 flex w-full max-w-xs flex-col gap-2 border border-line bg-white p-3 sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-80"
          onSubmit={(e) => {
            e.preventDefault();
            if (tooShort) return;
            setAskComment(false);
            submit(-1, comment);
            setComment("");
          }}
        >
          <label htmlFor={`c-${checkpointId}`} className="text-sm text-ink">
            What is outdated? <span className="text-muted">(required)</span>
          </label>
          <textarea
            id={`c-${checkpointId}`}
            autoFocus
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={280}
            rows={3}
            placeholder="e.g. CT lanes open in Terminal 2 since May"
            className="w-full border border-line px-2 py-1.5 text-sm outline-none focus:border-ink"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">{comment.trim().length}/280</span>
            <div className="flex gap-3">
              <button type="button" onClick={() => setAskComment(false)} className="text-sm text-muted hover:text-ink">
                Cancel
              </button>
              <button type="submit" disabled={tooShort} className="bg-[#c4373a] px-3 py-1 text-sm text-white transition-opacity disabled:opacity-40">
                Flag as outdated
              </button>
            </div>
          </div>
        </form>
      )}
      {message && <p className="text-sm text-muted">{message}</p>}
    </div>
  );
}
