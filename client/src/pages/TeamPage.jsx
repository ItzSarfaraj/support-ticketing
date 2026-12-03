import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { getUsers, createUser } from "../api/users";
import Notice from "../components/Notice";
import { Navigate } from "react-router-dom";

const EMPTY_FORM = { name: "", email: "", password: "", role: "agent" };

const TH = "border-b border-line px-3.5 py-3 text-sm font-semibold text-muted";
const TD = "border-b border-line px-3.5 py-3";

export default function TeamPage() {
  const { user } = useAuth();

  const [users, setUsers] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (user.role !== "supervisor") return;

    let ignore = false;
    getUsers()
      .then((result) => {
        if (!ignore) setUsers(result.users);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey, user.role]);

  function setField(name, value) {
    const next = Object.assign({}, form);
    next[name] = value;
    setForm(next);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const result = await createUser(form);
      setSuccess(
        "Account created for " +
          result.user.name +
          ". Give them this password through a safe channel.",
      );
      setForm(EMPTY_FORM);
      setReloadKey(reloadKey + 1); // reload the list
    } catch (err) {
      setError(err.message); // for example: a user with that email already exists
    } finally {
      setBusy(false);
    }
  }

  // The server refuses non-supervisors anyway. This sends them back to the dashboard.
  if (user.role !== "supervisor") {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <header className="mb-6">
        <h1>Team</h1>
        <p className="mt-1 max-w-prose text-muted">
          Supervisors create accounts here. There is no public signup, so nobody
          can make themselves a supervisor.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <section className="min-w-0 overflow-x-auto rounded-lg border border-line bg-surface">
          {users === null && !error && (
            <p className="p-8 text-center text-muted">Loading...</p>
          )}

          {users !== null && (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className={TH}>Name</th>
                  <th className={TH}>Email</th>
                  <th className={TH}>Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="[&:last-child>td]:border-b-0">
                    <td className={TD + " font-medium"}>{u.name}</td>
                    <td className={TD + " text-muted"}>{u.email}</td>
                    <td className={TD}>
                      <span className={"chip chip-" + u.role}>{u.role}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <form className="panel grid gap-4" onSubmit={handleSubmit}>
          <h2>Add a team member</h2>

          {error && <Notice tone="error">{error}</Notice>}
          {success && <Notice tone="success">{success}</Notice>}

          <label className="block">
            <span className="mb-1 block font-semibold">Name</span>
            <input
              className="input"
              value={form.name}
              required
              onChange={(e) => setField("name", e.target.value)}
            />
          </label>

          <label className="block">
            <span className="mb-1 block font-semibold">Email</span>
            <input
              className="input"
              type="email"
              value={form.email}
              required
              onChange={(e) => setField("email", e.target.value)}
            />
          </label>

          <label className="block">
            <span className="mb-1 block font-semibold">Password</span>
            <input
              className="input"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={form.password}
              required
              onChange={(e) => setField("password", e.target.value)}
            />
            <span className="mt-1 block text-sm text-muted">
              At least 8 characters.
            </span>
          </label>

          <label className="block">
            <span className="mb-1 block font-semibold">Role</span>
            <select
              className="input"
              value={form.role}
              onChange={(e) => setField("role", e.target.value)}
            >
              <option value="agent">Agent</option>
              <option value="supervisor">Supervisor</option>
            </select>
            <span className="mt-1 block text-sm text-muted">
              Supervisors can see the whole queue, reassign and close tickets.
            </span>
          </label>

          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create account"}
          </button>
        </form>
      </div>
    </>
  );
}
