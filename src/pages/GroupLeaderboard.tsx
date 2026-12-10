// One group's page: its invite code and members ranked by tier, then RP.

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { rankName, rpLabel, sortByRank } from "../lib/rank";

type Player = { id: string; username: string; tier: number; rp: number };
type Group = { name: string; invite_code: string };

export default function GroupLeaderboard() {
  const { groupId = "" } = useParams();
  const { session } = useAuth();
  const [group, setGroup] = useState<Group | null | undefined>(undefined);
  const [players, setPlayers] = useState<Player[]>([]);
  const [copied, setCopied] = useState(false);

  // Load the group and its members' profiles at the same time.
  useEffect(() => {
    Promise.all([
      supabase.from("groups").select("name, invite_code").eq("id", groupId).maybeSingle<Group>(),
      supabase
        .from("group_members")
        .select("profiles(id, username, tier, rp)")
        .eq("group_id", groupId)
        .overrideTypes<{ profiles: Player }[], { merge: false }>(),
    ]).then(([groupResult, membersResult]) => {
      setGroup(groupResult.data);
      setPlayers(sortByRank((membersResult.data ?? []).map((row) => row.profiles)));
    });
  }, [groupId]);

  function copyCode(code: string) {
    navigator.clipboard.writeText(code).then(() => setCopied(true));
  }

  if (group === undefined) return null;
  if (!group)
    return (
      <div className="center">
        <p>Group not found.</p>
        <Link to="/groups" className="button">
          Back to Groups
        </Link>
      </div>
    );

  return (
    <div>
      <p className="eyebrow">Group</p>
      <h1>{group.name}</h1>

      <div className="card row">
        <div>
          <p className="eyebrow">Invite code</p>
          <span className="code">{group.invite_code}</span>
        </div>
        <button className="secondary" onClick={() => copyCode(group.invite_code)}>
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Player</th>
              <th>Rank</th>
              <th>RP</th>
            </tr>
          </thead>
          <tbody>
            {players.map((player, i) => {
              const isMe = player.id === session?.user.id;
              return (
                <tr key={player.id} className={isMe ? "me" : undefined}>
                  <td>{i + 1}</td>
                  <td>{isMe ? `${player.username} (you)` : player.username}</td>
                  <td>{rankName(player.tier)}</td>
                  <td>{rpLabel(player.tier, player.rp)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Link to="/groups">← Back to Groups</Link>
    </div>
  );
}