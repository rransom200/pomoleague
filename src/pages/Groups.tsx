// Lists the user's groups and lets them create a group or join one by invite
// code. Both actions go through database functions.

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

type Group = { id: string; name: string; group_members: { count: number }[] };

export default function Groups() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Group[]>([]);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    supabase
      .from("groups")
      .select("id, name, group_members(count)")
      .order("name")
      .overrideTypes<Group[], { merge: false }>()
      .then(({ data }) => setGroups(data ?? []));
  }, []);

  async function createGroup(e: React.SyntheticEvent) {
    e.preventDefault();
    setError("");
    const { data, error } = await supabase.rpc("create_group", { group_name: name });
    if (error) return setError(error.message);
    navigate(`/groups/${data}`);
  }

  async function joinGroup(e: React.SyntheticEvent) {
    e.preventDefault();
    setError("");
    const { data, error } = await supabase.rpc("join_group", { code });
    if (error) return setError(error.message);
    navigate(`/groups/${data}`);
  }

  return (
    <div>
      <h1>Groups</h1>
      {groups.length === 0 ? (
        <p className="muted">You're not in any groups yet. Create one or join with an invite code.</p>
      ) : (
        <ul className="list">
          {groups.map((group) => (
            <li key={group.id}>
              <Link to={`/groups/${group.id}`}>
                <strong>{group.name}</strong>
                <span className="muted">{group.group_members[0]?.count ?? 0} members</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="two-col">
        <form className="card" onSubmit={createGroup}>
          <h2>Create a group</h2>
          <label>
            Group name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
          </label>
          <button type="submit" className="full">
            Create
          </button>
        </form>

        <form className="card" onSubmit={joinGroup}>
          <h2>Join a group</h2>
          <label>
            Invite code
            <input value={code} onChange={(e) => setCode(e.target.value)} required />
          </label>
          <button type="submit" className="full">
            Join
          </button>
        </form>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}