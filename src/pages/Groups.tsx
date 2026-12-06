import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

type Group = { id: string; name: string };

export default function Groups() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Group[]>([]);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    supabase
      .from("groups")
      .select("id, name")
      .order("name")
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
        <p>You're not in any groups yet.</p>
      ) : (
        <ul>
          {groups.map((group) => (
            <li key={group.id}>
              <Link to={`/groups/${group.id}`}>{group.name}</Link>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={createGroup}>
        <h2>Create a Group</h2>
        <label>
          Group name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
        </label>
        <button type="submit">Create</button>
      </form>

      <form onSubmit={joinGroup}>
        <h2>Join a Group</h2>
        <label>
          Invite code
          <input value={code} onChange={(e) => setCode(e.target.value)} required />
        </label>
        <button type="submit">Join</button>
      </form>

      {error && <p>{error}</p>}
    </div>
  );
}