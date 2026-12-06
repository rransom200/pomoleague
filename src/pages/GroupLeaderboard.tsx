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

  if (group === undefined) return null;
  if (!group)
    return (
      <p>
        Group not found. <Link to="/groups">Back to Groups</Link>
      </p>
    );

  return (
    <div>
      <h1>{group.name}</h1>
      <p>Invite code: {group.invite_code}</p>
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
          {players.map((player, i) => (
            <tr key={player.id}>
              <td>{i + 1}</td>
              <td>{player.id === session?.user.id ? <strong>{player.username} (you)</strong> : player.username}</td>
              <td>{rankName(player.tier)}</td>
              <td>{rpLabel(player.tier, player.rp)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Link to="/groups">Back to Groups</Link>
    </div>
  );
}