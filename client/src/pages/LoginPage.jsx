import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Notice from "../components/Notice";
import TiltCard from "../components/TiltCard";

const DEMO = [
  { label: "Supervisor", email: "supervisor@example.com" },
  { label: "Agent", email: "asha@example.com" },
];
const DEMO_PASSWORD = "Password123";

const TAG =
  "rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-ink";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-full lg:grid-cols-[1.1fr_1fr]">
      {/* Left: brand panel with the ticket stub */}
      <section className="relative flex flex-col justify-between gap-10 overflow-hidden bg-ink px-6 py-8 text-white lg:p-12">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-brand/40 blur-3xl" />

        <div className="relative animate-rise">
          <h1 className="max-w-[14ch] text-4xl lg:text-5xl">
            One queue for every customer request.
          </h1>
          <p className="mt-4 max-w-[40ch] text-slate-300">
            Pick up a ticket, reply, and move it along. Supervisors see
            everything; the response clock shows what needs attention first.
          </p>
        </div>

        <div
          className="relative animate-rise"
          style={{ animationDelay: "150ms" }}
          aria-hidden="true"
        >
          {/* Rests at an angle, and straightens up as the mouse moves over it */}
          <TiltCard
            max={10}
            className="max-w-sm rounded-lg bg-white text-ink shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] [transform:perspective(900px)_rotateY(-9deg)_rotateX(4deg)]"
          >
            <div className="px-6 py-5">
              <div className="text-sm text-muted">Ticket #1042</div>
              <div className="font-heading mb-3 mt-1 text-lg font-semibold">
                Refund not received after cancellation
              </div>
              <div className="flex gap-1.5">
                <span className="rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-semibold text-danger">
                  High
                </span>
                <span className={TAG}>Open</span>
                <span className={TAG}>Billing</span>
              </div>
            </div>

            {/* The dashed tear line, with a notch on each side */}
            <div className="relative border-t-2 border-dashed border-line">
              <span className="absolute -left-3 -top-[13px] size-6 rounded-full bg-ink" />
              <span className="absolute -right-3 -top-[13px] size-6 rounded-full bg-ink" />
            </div>

            <div className="px-6 py-5">
              <div className="mb-1.5 flex justify-between text-sm">
                <span>Response time</span>
                <span>1h 15m left</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full w-2/3 rounded-full bg-brand" />
              </div>
            </div>
          </TiltCard>
        </div>
      </section>

      {/* Right: the form */}
      <section className="flex items-center justify-center p-8">
        <form className="w-full max-w-sm" onSubmit={handleSubmit}>
          <h2 className="text-2xl">Log in</h2>
          <p className="mb-6 mt-1 text-muted">
            Use your work email and password.
          </p>

          {error && <Notice tone="error">{error}</Notice>}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          <button
            className="btn btn-primary btn-block"
            type="submit"
            disabled={busy}
          >
            {busy ? "Logging in…" : "Log in"}
          </button>

          <div className="mt-7 border-t border-line pt-5">
            <p className="mb-2.5 text-sm text-muted">
              Demo accounts. These fill in the form for you.
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  className="btn btn-quiet"
                  onClick={() => {
                    setEmail(d.email);
                    setPassword(DEMO_PASSWORD);
                  }}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
