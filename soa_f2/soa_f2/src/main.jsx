import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const API = "/api";

// Parse API responses safely so HTML error pages (for example, from the wrong port)
// produce a useful message instead of "Unexpected token '<'".
async function readApiResponse(response, operation = "Request") {
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    if (!response.ok) {
      throw new Error(
        `${operation} failed (HTTP ${response.status}). The server returned HTML or non-JSON. ` +
        "Check that the API Gateway is running on port 8090 and the Vite proxy targets port 8090."
      );
    }
    throw new Error(`${operation} returned an invalid response. Check the backend logs.`);
  }
  if (!response.ok) {
    throw new Error(data?.message || data?.detail || `${operation} failed (HTTP ${response.status})`);
  }
  return data;
}

function App() {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem("capitalbridge_session")) || null; }
    catch { return null; }
  });
  const [page, setPage] = useState("home");
  const [campaigns, setCampaigns] = useState([]);
  const [contributions, setContributions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [showAuth, setShowAuth] = useState(!session);
  const [showCreate, setShowCreate] = useState(false);

  const isCreator = session?.role === "CREATOR";

  useEffect(() => {
    if (session) {
      localStorage.setItem("capitalbridge_session", JSON.stringify(session));
      setShowAuth(false);
      loadCampaigns();
      loadContributions();
    } else {
      localStorage.removeItem("capitalbridge_session");
    }
  }, [session]);

  function flash(type, message) {
    setNotice({ type, message });
    setTimeout(() => setNotice(null), 4200);
  }

  async function request(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
    if (session?.token) headers.Authorization = `Bearer ${session.token}`;
    const res = await fetch(`${API}${path}`, { ...options, headers });
    return readApiResponse(res, path);
  }

  async function loadCampaigns() {
    if (!session) return;
    try {
      setLoading(true);
      const data = await request("/campaigns");
      setCampaigns(Array.isArray(data) ? data : []);
    } catch (e) {
      flash("error", e.message);
    } finally { setLoading(false); }
  }

  async function loadContributions() {
    if (!session) return;
    try {
      const data = await request("/contributions");
      setContributions(Array.isArray(data) ? data : []);
    } catch (e) {
      // Keep dashboard usable if the endpoint is temporarily unavailable.
    }
  }

  function logout() {
    setSession(null);
    setCampaigns([]);
    setContributions([]);
    setPage("home");
    flash("success", "You have been signed out.");
  }

  const myContributions = useMemo(
    () => contributions.filter(c => c.contributor === session?.username),
    [contributions, session]
  );

  const totalRaised = campaigns.reduce((sum, c) => sum + Number(c.raisedAmount || 0), 0);
  const totalGoal = campaigns.reduce((sum, c) => sum + Number(c.goalAmount || 0), 0);

  return (
    <div className="app-shell">
      <Header
        session={session}
        page={page}
        setPage={setPage}
        onLogin={() => { setAuthMode("login"); setShowAuth(true); }}
        onRegister={() => { setAuthMode("register"); setShowAuth(true); }}
        onLogout={logout}
      />

      {notice && <Toast {...notice} />}

      <main>
        {page === "home" && (
          <Home
            session={session}
            campaigns={campaigns}
            loading={loading}
            totalRaised={totalRaised}
            totalGoal={totalGoal}
            onExplore={() => setPage("campaigns")}
            onCreate={() => {
              if (!session) { setAuthMode("login"); setShowAuth(true); return; }
              if (!isCreator) { flash("error", "Only a CREATOR account can launch campaigns."); return; }
              setShowCreate(true);
            }}
            onContribute={setSelectedCampaign}
          />
        )}

        {page === "campaigns" && (
          <Campaigns
            campaigns={campaigns}
            loading={loading}
            session={session}
            onRefresh={loadCampaigns}
            onCreate={() => {
              if (!session) { setAuthMode("login"); setShowAuth(true); return; }
              if (!isCreator) { flash("error", "Only a CREATOR account can launch campaigns."); return; }
              setShowCreate(true);
            }}
            onContribute={setSelectedCampaign}
          />
        )}

        {page === "dashboard" && session && (
          <Dashboard
            session={session}
            campaigns={campaigns}
            contributions={myContributions}
            onRefresh={() => { loadCampaigns(); loadContributions(); }}
            onCreate={() => setShowCreate(true)}
            onContribute={setSelectedCampaign}
          />
        )}

      </main>

      <Footer />

      {showAuth && (
        <AuthModal
          mode={authMode}
          onClose={() => setShowAuth(false)}
          onModeChange={setAuthMode}
          onSuccess={(data) => {
            setSession(data);
            setPage("dashboard");
            flash("success", `Welcome, ${data.username}.`);
          }}
        />
      )}

      {showCreate && (
        <CreateCampaignModal
          onClose={() => setShowCreate(false)}
          onCreated={(campaign) => {
            setShowCreate(false);
            setCampaigns(prev => [...prev, campaign]);
            setPage("campaigns");
            flash("success", "Campaign created successfully.");
          }}
          request={request}
        />
      )}

      {selectedCampaign && (
        <ContributionModal
          campaign={selectedCampaign}
          request={request}
          onClose={() => setSelectedCampaign(null)}
          onSuccess={(result) => {
            setSelectedCampaign(null);
            flash("success", `Contribution successful. Payment ${result?.contribution?.paymentId || ""}`.trim());
            loadCampaigns();
            loadContributions();
          }}
          onError={(message) => flash("error", message)}
        />
      )}
    </div>
  );
}

function Header({ session, page, setPage, onLogin, onRegister, onLogout }) {
  return (
    <header className="topbar">
      <div className="container nav-inner">
        <button className="brand" onClick={() => setPage("home")}>
          <span className="brand-mark">CB</span>
          <span>
            <strong>CapitalBridge</strong>
            <small>Digital Campaign Engine</small>
          </span>
        </button>

        <nav className="nav-links">
          <button className={page === "home" ? "active" : ""} onClick={() => setPage("home")}>Home</button>
          <button className={page === "campaigns" ? "active" : ""} onClick={() => setPage("campaigns")}>Campaigns</button>
          {session && <button className={page === "dashboard" ? "active" : ""} onClick={() => setPage("dashboard")}>Dashboard</button>}
        </nav>

        <div className="nav-actions">
          {session ? (
            <>
              <div className="user-chip">
                <span className="avatar">{session.username.slice(0,1).toUpperCase()}</span>
                <span><b>{session.username}</b><small>{session.role}</small></span>
              </div>
              <button className="btn btn-outline compact" onClick={onLogout}>Sign out</button>
            </>
          ) : (
            <>
              <button className="btn btn-ghost compact" onClick={onLogin}>Sign in</button>
              <button className="btn btn-primary compact" onClick={onRegister}>Get started</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function Home({ session, campaigns, loading, totalRaised, totalGoal, onExplore, onCreate, onContribute }) {
  const featured = campaigns.slice(0, 3);
  const progress = totalGoal ? Math.min(100, (totalRaised / totalGoal) * 100) : 0;
  const progressLabel = progress === 0 ? "0%" : progress < 1 ? `${progress.toFixed(2)}%` : progress < 10 ? `${progress.toFixed(1)}%` : `${Math.round(progress)}%`;
  const progressWidth = progress > 0 ? Math.max(2.5, progress) : 0;

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>Small contributions.<br /><em>Big possibilities.</em></h1>
            <p className="hero-text">
              A secure micro-contribution platform where creators launch meaningful campaigns
              and communities fund ideas one contribution at a time.
            </p>
            <div className="hero-actions">
              <button className="btn btn-primary btn-lg" onClick={onExplore}>Explore campaigns <span>→</span></button>
              <button className="btn btn-light btn-lg" onClick={onCreate}>Launch a campaign</button>
            </div>
            
          </div>
          <div className="hero-visual">
            <div className="glow glow-one"></div>
            <div className="glow glow-two"></div>
            <div className="fund-card">
              <div className="fund-top"><span>LIVE FUNDING</span><span className="live-dot">●</span></div>
              <div className="fund-icon">🌱</div>
              <h3>Ideas worth supporting</h3>
              <p>From startups and education to community initiatives.</p>
              <div className="mini-stat"><b>₹{Math.round(totalRaised).toLocaleString("en-IN")}</b><span>raised across campaigns</span></div>
              <div className="progress funding-progress"><span style={{width: `${progressWidth}%`}}></span></div>
              <div className="fund-footer"><span>{campaigns.length} campaigns</span><span>{progressLabel} funded</span></div>
            </div>
            <div className="float-card float-a"><span>🔐</span><b>Secure</b><small>JWT Authentication</small></div>
            <div className="float-card float-b"><span>⚡</span><b>Distributed</b><small>Microservices</small></div>
          </div>
        </div>
      </section>

      <section className="stats-strip">
        <div className="container stats-grid">
          <Stat value={campaigns.length} label="Active campaigns" />
          <Stat value={`₹${Math.round(totalRaised).toLocaleString("en-IN")}`} label="Total raised" />
          
          <Stat value="24/7" label="Digital access" />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading kicker="DISCOVER & SUPPORT" title="Campaigns making an impact" text="Browse campaigns and make a contribution toward ideas you believe in." action="View all" onAction={onExplore}/>
          {loading ? <Loading /> : featured.length ? (
            <div className="campaign-grid">
              {featured.map(c => <CampaignCard key={c.id} campaign={c} onContribute={onContribute} />)}
            </div>
          ) : (
            <EmptyState title="No campaigns yet" text="Sign in with a CREATOR account and launch the first campaign." onClick={onCreate}/>
          )}
        </div>
      </section>

    </>
  );
}

function Campaigns({ campaigns, loading, session, onRefresh, onCreate, onContribute }) {
  return (
    <section className="page-section">
      <div className="container">
        <div className="page-heading">
          <div><div className="eyebrow dark">EXPLORE</div><h1>All campaigns</h1><p>Support campaigns with a contribution that fits your budget.</p></div>
          <div className="heading-actions">
            <button className="btn btn-outline" onClick={onRefresh}>↻ Refresh</button>
            {session?.role === "CREATOR" && <button className="btn btn-primary" onClick={onCreate}>＋ New campaign</button>}
          </div>
        </div>
        {loading ? <Loading /> : campaigns.length ? (
          <div className="campaign-grid large">
            {campaigns.map(c => <CampaignCard key={c.id} campaign={c} onContribute={onContribute} />)}
          </div>
        ) : <EmptyState title="Your campaign space is waiting" text="Create a campaign to start raising digital capital." onClick={onCreate}/>}
      </div>
    </section>
  );
}

function Dashboard({ session, campaigns, contributions, onRefresh, onCreate, onContribute }) {
  const myCampaigns = campaigns.filter(c => c.creator === session.username);
  const raised = myCampaigns.reduce((s,c) => s + Number(c.raisedAmount || 0), 0);
  const contributed = contributions.reduce((s,c) => s + Number(c.amount || 0), 0);

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-heading">
          <div><div className="eyebrow dark">YOUR SPACE</div><h1>Welcome, {session.username}</h1><p>Track your campaigns and contribution activity.</p></div>
          <div className="heading-actions">
            <button className="btn btn-outline" onClick={onRefresh}>↻ Refresh</button>
            {session.role === "CREATOR" && <button className="btn btn-primary" onClick={onCreate}>＋ Launch campaign</button>}
          </div>
        </div>

        <div className="dashboard-stats">
          <Metric title="Your role" value={session.role} icon="◎" />
          <Metric title={session.role === "CREATOR" ? "Your campaigns" : "Available campaigns"} value={session.role === "CREATOR" ? myCampaigns.length : campaigns.length} icon="▣" />
          <Metric title={session.role === "CREATOR" ? "Raised" : "Contributed"} value={`₹${Math.round(session.role === "CREATOR" ? raised : contributed).toLocaleString("en-IN")}`} icon="₹" />
          <Metric title="Secure access" value="JWT" icon="⌁" />
        </div>

        {session.role === "CREATOR" ? (
          <div className="dashboard-block">
            <SectionHeading kicker="CREATOR VIEW" title="Your campaigns" text="Monitor funding progress for campaigns created by you." />
            {myCampaigns.length ? <div className="campaign-grid">{myCampaigns.map(c => <CampaignCard key={c.id} campaign={c} onContribute={onContribute} />)}</div> : <EmptyState title="No campaigns created" text="Launch your first campaign to get started." onClick={onCreate}/>}
          </div>
        ) : (
          <div className="dashboard-block">
            <SectionHeading kicker="BACKER VIEW" title="Your contribution history" text="Successful contributions are recorded by the Contribution Service." />
            {contributions.length ? (
              <div className="table-card">
                <table><thead><tr><th>Contribution</th><th>Campaign</th><th>Amount</th><th>Payment</th><th>Status</th></tr></thead>
                <tbody>{contributions.map(c => {
                  const campaign = campaigns.find(x => x.id === c.campaignId);
                  return <tr key={c.id}><td>#{c.id}</td><td>{campaign?.title || `Campaign #${c.campaignId}`}</td><td>₹{Number(c.amount).toLocaleString("en-IN")}</td><td>{c.paymentId}</td><td><span className="status success">SUCCESS</span></td></tr>;
                })}</tbody></table>
              </div>
            ) : <EmptyState title="No contributions yet" text="Explore campaigns and make your first contribution." onClick={() => {}} />}
          </div>
        )}
      </div>
    </section>
  );
}

function CampaignCard({ campaign, onContribute }) {
  const goal = Number(campaign.goalAmount || 0);
  const raised = Number(campaign.raisedAmount || 0);
  const pct = goal ? Math.min(100, (raised / goal) * 100) : 0;
  const pctLabel = pct === 0 ? "0%" : pct < 1 ? `${pct.toFixed(2)}%` : pct < 10 ? `${pct.toFixed(1)}%` : `${Math.round(pct)}%`;
  const barWidth = pct > 0 ? Math.max(2.5, pct) : 0;
  const colors = ["blue","green","purple","orange"];
  const tone = colors[campaign.id % colors.length];
  return (
    <article className="campaign-card">
      <div className={`campaign-cover ${tone}`}><span>#{String(campaign.id).padStart(2,"0")}</span><b>{pct >= 100 ? "FUNDED" : "LIVE"}</b><div className="cover-symbol">✦</div></div>
      <div className="campaign-body">
        <div className="creator-line"><span className="avatar small">{campaign.creator?.slice(0,1).toUpperCase() || "C"}</span><span>by <b>{campaign.creator}</b></span></div>
        <h3>{campaign.title}</h3>
        <p>{campaign.description || "Support this campaign and help move the idea forward."}</p>
        <div className="campaign-money"><div><b>₹{Math.round(raised).toLocaleString("en-IN")}</b><small>raised</small></div><div><b>₹{Math.round(goal).toLocaleString("en-IN")}</b><small>goal</small></div></div>
        <div className="progress funding-progress" aria-label={`${pctLabel} funded`}><span style={{width: `${barWidth}%`}}></span></div>
        <div className="card-bottom"><span>{pctLabel} funded</span><button className="btn btn-primary compact" onClick={() => onContribute(campaign)}>Contribute</button></div>
      </div>
    </article>
  );
}

function AuthModal({ mode, onClose, onModeChange, onSuccess }) {
  const [username, setUsername] = useState(mode === "login" ? "creator" : "");
  const [password, setPassword] = useState(mode === "login" ? "creator123" : "");
  const [role, setRole] = useState("BACKER");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "register") {
        const r = await fetch(`${API}/auth/register`, {
          method: "POST", headers: {"Content-Type":"application/json"},
          body: JSON.stringify({username, password, role})
        });
        await readApiResponse(r, "Registration");
      }
      const r = await fetch(`${API}/auth/login`, {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({username, password})
      });
      const data = await readApiResponse(r, "Login");
      onSuccess(data);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="modal-backdrop">
      <div className="modal auth-modal">
        <button className="modal-close" onClick={onClose}>×</button>
        <div className="auth-brand"><span className="brand-mark">CB</span><div><b>CapitalBridge</b><small>Digital Campaign Engine</small></div></div>
        <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
        <p className="muted">{mode === "login" ? "Sign in to access campaigns and contributions." : "Choose a role to get started."}</p>
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={submit} className="form">
          <label>Username<input value={username} onChange={e=>setUsername(e.target.value)} placeholder="e.g. creator" required /></label>
          <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password" required /></label>
          {mode === "register" && <label>Account type<select value={role} onChange={e=>setRole(e.target.value)}><option value="BACKER">BACKER — contribute to campaigns</option><option value="CREATOR">CREATOR — launch campaigns</option></select></label>}
          <button className="btn btn-primary btn-full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create & sign in"}</button>
        </form>
        <div className="auth-switch">{mode === "login" ? "New here?" : "Already registered?"} <button onClick={()=>onModeChange(mode==="login"?"register":"login")}>{mode==="login"?"Create an account":"Sign in"}</button></div>
        
      </div>
    </div>
  );
}

function CreateCampaignModal({ onClose, onCreated, request }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [goalAmount, setGoalAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await request("/campaigns", {method:"POST", body:JSON.stringify({title, description, goalAmount:Number(goalAmount)})});
      onCreated(data);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <button className="modal-close" onClick={onClose}>×</button>
        <div className="eyebrow dark">CREATOR STUDIO</div>
        <h2>Launch a campaign</h2>
        <p className="muted">Set a clear goal and tell contributors why the campaign matters.</p>
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={submit} className="form">
          <label>Campaign title<input value={title} onChange={e=>setTitle(e.target.value)}  required /></label>
          <label>Description<textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="What will this campaign achieve?" rows="4"></textarea></label>
          <label>Funding goal (₹)<input type="number" min="1" step="0.01" value={goalAmount} onChange={e=>setGoalAmount(e.target.value)}  required /></label>
          <button className="btn btn-primary btn-full" disabled={busy}>{busy ? "Creating…" : "Create campaign"}</button>
        </form>
      </div>
    </div>
  );
}

function ContributionModal({ campaign, request, onClose, onSuccess, onError }) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const remaining = Math.max(0, Number(campaign.goalAmount) - Number(campaign.raisedAmount));

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await request("/contributions", {method:"POST", body:JSON.stringify({campaignId:campaign.id, amount:Number(amount)})});
      onSuccess(data);
    } catch (e) { setError(e.message); onError(e.message); }
    finally { setBusy(false); }
  }
  return (
    <div className="modal-backdrop">
      <div className="modal contribution-modal">
        <button className="modal-close" onClick={onClose}>×</button>
        <div className="campaign-mini">
          <div className="campaign-cover purple"><div className="cover-symbol">✦</div></div>
          <div><span className="status live">LIVE CAMPAIGN</span><h2>{campaign.title}</h2><p>{campaign.description}</p></div>
        </div>
        <div className="contribution-summary"><span>Raised <b>₹{Number(campaign.raisedAmount).toLocaleString("en-IN")}</b></span><span>Goal <b>₹{Number(campaign.goalAmount).toLocaleString("en-IN")}</b></span><span>Remaining <b>₹{remaining.toLocaleString("en-IN")}</b></span></div>
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={submit} className="form">
          <label>Contribution amount (₹)<input autoFocus type="number" min="1" max={remaining || undefined} step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="1000" required /></label>
          <div className="quick-amounts">{[500,1000,2500,5000].filter(x=>!remaining || x<=remaining).map(x=><button type="button" key={x} onClick={()=>setAmount(String(x))}>₹{x.toLocaleString("en-IN")}</button>)}</div>
          <button className="btn btn-primary btn-full" disabled={busy}>{busy ? "Processing payment…" : "Contribute securely →"}</button>
          <small className="form-note">Payment is processed by the Payment Service in your Spring Boot backend. This review build uses a simulated successful payment workflow.</small>
        </form>
      </div>
    </div>
  );
}

function SectionHeading({ kicker, title, text, action, onAction }) {
  return <div className="section-heading"><div><div className="eyebrow dark">{kicker}</div><h2>{title}</h2>{text && <p>{text}</p>}</div>{action && <button className="text-button" onClick={onAction}>{action} →</button>}</div>;
}

function Stat({ value, label }) { return <div className="stat"><b>{value}</b><span>{label}</span></div>; }
function Metric({ title, value, icon }) { return <div className="metric"><span className="metric-icon">{icon}</span><div><small>{title}</small><b>{value}</b></div></div>; }
function Feature({ icon, title, text }) { return <div className="feature"><span>{icon}</span><div><b>{title}</b><p>{text}</p></div></div>; }
function Loading() { return <div className="loading"><div className="spinner"></div><span>Loading campaigns…</span></div>; }
function EmptyState({ title, text, onClick }) { return <div className="empty"><div className="empty-icon">✦</div><h3>{title}</h3><p>{text}</p>{onClick && <button className="btn btn-primary" onClick={onClick}>Get started</button>}</div>; }
function Toast({ type, message }) { return <div className={`toast ${type}`}>{type==="success"?"✓":"!"}<span>{message}</span></div>; }

function Footer() {
  return <footer><div className="container footer-inner"><div><div className="brand footer-brand"><span className="brand-mark">CB</span><span><strong>CapitalBridge</strong><small>Digital Campaign Engine</small></span></div><p>Technology for people. Contributions for a better tomorrow.</p></div></div></footer>;
}

createRoot(document.getElementById("root")).render(<App />);
