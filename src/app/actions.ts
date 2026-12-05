"use server";

import { updateTag } from "next/cache";
import { getSql } from "@/lib/db";
import { voterIdentity } from "@/lib/voter";
import type { Votes } from "@/lib/types";

export type VoteResult = { ok: true; votes: Votes } | { ok: false; error: string };

const MAX_VOTES_PER_HOUR_PER_IP = 40;
const MIN_COMMENT_LENGTH = 5;

/**
 * value 1 confirms a checkpoint, -1 says it is wrong or outdated (a comment is required), 0 withdraws the vote.
 * Each anonymous voter has one vote per checkpoint and can change it.
 */
export async function castVote(checkpointId: string, value: 1 | -1 | 0, comment?: string): Promise<VoteResult> {
  const sql = getSql();
  if (!sql) return { ok: false, error: "Voting is not available yet." };
  if (typeof checkpointId !== "string" || checkpointId.length > 200) return { ok: false, error: "Invalid checkpoint." };
  if (![1, -1, 0].includes(value)) return { ok: false, error: "Invalid vote." };
  const note = value === -1 ? (comment ?? "").trim().slice(0, 280) : null;
  if (value === -1 && (note ?? "").length < MIN_COMMENT_LENGTH) {
    return { ok: false, error: "Please say briefly what is outdated." };
  }

  const { voterHash, ipHash } = await voterIdentity();

  try {
    const [{ recent }] = await sql<{ recent: number }[]>`
      select count(*)::int as recent from votes
      where ip_hash = ${ipHash} and updated_at > now() - interval '1 hour'`;
    if (recent >= MAX_VOTES_PER_HOUR_PER_IP) return { ok: false, error: "Too many votes from your network. Please try again later." };

    const [exists] = await sql`select 1 from checkpoints where id = ${checkpointId} and is_active`;
    if (!exists) return { ok: false, error: "Unknown checkpoint." };

    if (value === 0) {
      await sql`delete from votes where checkpoint_id = ${checkpointId} and voter_hash = ${voterHash}`;
    } else {
      await sql`
        insert into votes (checkpoint_id, voter_hash, ip_hash, value, comment)
        values (${checkpointId}, ${voterHash}, ${ipHash}, ${value}, ${note})
        on conflict (checkpoint_id, voter_hash) do update
          set value = excluded.value, comment = excluded.comment, ip_hash = excluded.ip_hash, updated_at = now()`;
    }

    const [votes] = await sql<Votes[]>`
      select count(*) filter (where value = 1)::int as up, count(*) filter (where value = -1)::int as down
      from votes where checkpoint_id = ${checkpointId}`;
    updateTag("airports");
    return { ok: true, votes };
  } catch (error) {
    console.error("castVote failed:", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
