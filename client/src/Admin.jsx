
import React, { useEffect, useState } from "react";
import {
  Printer, LayoutDashboard, FileText, RefreshCw,
  Download, CheckCircle, XCircle, Clock, Search,
  IndianRupee, LogOut
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function Admin() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [updating, setUpdating] = useState("");

  // Authentication states
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Check existing owner session
  useEffect(() => {
    async function checkSession() {
      try {
        const response = await fetch(`${API}/api/admin/session`, {
          credentials: "include"
        });

        const data = await response.json();

        if (data.authenticated) {
          setAuthenticated(true);
        }
      } catch (err) {
        setLoginError("Cannot connect to the server.");
      } finally {
        setCheckingSession(false);
      }
    }

    checkSession();
  }, []);

  // Owner login
  async function handleLogin(e) {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);

    try {
      const response = await fetch(`${API}/api/admin/login`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed.");
      }

      setPassword("");
      setAuthenticated(true);
      await loadJobs();
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoggingIn(false);
    }
  }

  // Owner logout
  async function handleLogout() {
    try {
      const response = await fetch(`${API}/api/admin/logout`, {
        method: "POST",
        credentials: "include"
      });

      if (!response.ok) {
        throw new Error("Logout failed.");
      }

      setAuthenticated(false);
      setJobs([]);
      setPassword("");
      setError("");
      setLoginError("");
    } catch (err) {
      alert(err.message);
    }
  }

  async function loadJobs() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/admin/jobs`, {
        credentials: "include"
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load jobs");
      }

      setJobs(data.jobs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Load jobs only after authentication
  useEffect(() => {
    if (authenticated) {
      loadJobs();
    }
  }, [authenticated]);

  async function updateStatus(id, status) {
    setUpdating(id);

    try {
      const response = await fetch(`${API}/api/admin/jobs/${id}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ status })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Update failed");
      }

      await loadJobs();
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating("");
    }
  }

  // Download using the authenticated session
  async function downloadJob(id) {
    try {
      const response = await fetch(
        `${API}/api/admin/jobs/${id}/download`,
        { credentials: "include" }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Download failed.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `print-job-${id}`;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message);
    }
  }

  // Show loading while checking session
  if (checkingSession) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        fontFamily: "Arial"
      }}>
        Checking owner session...
      </div>
    );
  }

  // Owner login screen
  if (!authenticated) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f3f6fb",
        padding: "20px",
        fontFamily: "Arial, sans-serif"
      }}>
        <div style={{
          width: "100%",
          maxWidth: "400px",
          background: "#fff",
          padding: "35px",
          borderRadius: "14px",
          boxShadow: "0 8px 30px rgba(0,0,0,0.08)"
        }}>
          <div style={{
            textAlign: "center",
            marginBottom: "25px"
          }}>
            <Printer size={38} color="#2563eb" />
            <h2 style={{ marginBottom: "6px" }}>
              Smart Xerox
            </h2>
            <p style={{ color: "#64748b", margin: 0 }}>
              Owner Login
            </p>
          </div>

          <form onSubmit={handleLogin}>
            <label style={{
              display: "block",
              marginBottom: "9px",
              fontWeight: "600"
            }}>
              Owner Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your owner password"
              required
              autoComplete="current-password"
              style={{
                width: "100%",
                padding: "13px",
                border: "1px solid #cbd5e1",
                borderRadius: "7px",
                boxSizing: "border-box",
                marginBottom: "18px",
                fontSize: "15px"
              }}
            />

            {loginError && (
              <p style={{
                color: "#dc2626",
                fontSize: "14px",
                marginBottom: "15px"
              }}>
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn || !password}
              style={{
                width: "100%",
                padding: "13px",
                border: "none",
                borderRadius: "7px",
                background: "#2563eb",
                color: "#fff",
                fontSize: "15px",
                fontWeight: "600",
                cursor: "pointer",
                opacity: loggingIn ? 0.7 : 1
              }}
            >
              {loggingIn ? "Signing in..." : "Login to Dashboard"}
            </button>
          </form>

          <p style={{
            textAlign: "center",
            color: "#94a3b8",
            fontSize: "12px",
            marginTop: "25px"
          }}>
            Smart Xerox · Authorized Owner Access
          </p>
        </div>
      </div>
    );
  }

  const total = jobs.length;
  const pending = jobs.filter(j => j.status === "uploaded").length;
  const printing = jobs.filter(j => j.status === "printing").length;
  const completed = jobs.filter(j => j.status === "completed").length;
  const revenue = jobs.reduce(
    (sum, j) => sum + (Number(j.estimatedPrice) || 0), 0
  );

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.originalName
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter = filter === "all" || job.status === filter;

    return matchesSearch && matchesFilter;
  });

  function statusClass(status) {
    return `status-pill status-${status}`;
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-icon">
            <Printer size={23}/>
          </span>
          <span>
            Smart<span>Xerox</span>
            <small>OWNER PANEL</small>
          </span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <div className="sidebar-link active">
          <LayoutDashboard size={19}/> Dashboard
        </div>

        <div className="sidebar-link">
          <FileText size={19}/> Print Jobs
        </div>

        <div className="sidebar-bottom">
          <div className="owner-avatar">O</div>
          <div>
            <strong>Shop Owner</strong>
            <small>Administrator</small>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "inherit"
            }}
          >
            <LogOut size={17}/>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <div className="admin-breadcrumb">
              Workspace / Dashboard
            </div>
            <h1>Dashboard</h1>
          </div>

          <button
            className="refresh-button"
            onClick={loadJobs}
            disabled={loading}
          >
            <RefreshCw size={16}/> Refresh
          </button>
        </header>

        <section className="welcome-banner">
          <div>
            <span className="welcome-tag">SHOP OVERVIEW</span>
            <h2>Welcome back, Shop Owner!</h2>
            <p>Manage customer print requests from one place.</p>
          </div>
          <div className="welcome-icon">
            <Printer size={55}/>
          </div>
        </section>

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue"><FileText/></div>
            <span>Total Jobs</span>
            <strong>{total}</strong>
            <small>All uploaded documents</small>
          </div>

          <div className="stat-card">
            <div className="stat-icon orange"><Clock/></div>
            <span>Pending Jobs</span>
            <strong>{pending}</strong>
            <small>Waiting for acceptance</small>
          </div>

          <div className="stat-card">
            <div className="stat-icon purple"><Printer/></div>
            <span>Printing</span>
            <strong>{printing}</strong>
            <small>Currently being processed</small>
          </div>

          <div className="stat-card">
            <div className="stat-icon green"><CheckCircle/></div>
            <span>Completed</span>
            <strong>{completed}</strong>
            <small>Finished print jobs</small>
          </div>

          <div className="stat-card revenue-card">
            <div className="stat-icon teal"><IndianRupee/></div>
            <span>Estimated Job Value</span>
            <strong>₹{revenue.toFixed(2)}</strong>
            <small>Not actual collected payments</small>
          </div>
        </section>

        <section className="jobs-panel">
          <div className="jobs-heading">
            <div>
              <h2>Customer Print Jobs</h2>
              <p>Review and manage uploaded documents.</p>
            </div>
            <div className="job-count">
              {filteredJobs.length} Jobs
            </div>
          </div>

          <div className="jobs-toolbar">
            <div className="admin-search">
              <Search size={17}/>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search document name..."
              />
            </div>

            <select
              value={filter}
              onChange={e => setFilter(e.target.value)}
            >
              <option value="all">All Jobs</option>
              <option value="uploaded">Uploaded</option>
              <option value="accepted">Accepted</option>
              <option value="printing">Printing</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {error && <div className="admin-error">{error}</div>}

          {loading ? (
            <div className="empty-jobs">Loading customer jobs...</div>
          ) : filteredJobs.length === 0 ? (
            <div className="empty-jobs">No print jobs found.</div>
          ) : (
            <div className="jobs-table-wrap">
              <table className="jobs-table">
                <thead>
                  <tr>
                    <th>DOCUMENT</th>
                    <th>PRINT OPTIONS</th>
                    <th>COPIES</th>
                    <th>EST. PRICE</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredJobs.map(job => (
                    <tr key={job.id}>
                      <td>
                        <div className="document-cell">
                          <span className="document-icon">
                            <FileText size={19}/>
                          </span>
                          <div>
                            <strong>{job.originalName}</strong>
                            <small>{job.pageCount ?? "?"} pages</small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <strong>
                          {job.colorMode === "bw" ? "B&W" : "Colour"}
                        </strong>
                        <small className="table-sub">
                          {job.paperSize} · {job.sides}
                        </small>
                      </td>

                      <td>{job.copies}</td>

                      <td>
                        ₹{job.estimatedPrice == null
                          ? "Pending"
                          : Number(job.estimatedPrice).toFixed(2)}
                      </td>

                      <td>
                        <span className={statusClass(job.status)}>
                          {job.status}
                        </span>
                      </td>

                      <td>
                        <div className="job-actions">
                          <button
                            title="Download document"
                            className="action-download"
                            onClick={() => downloadJob(job.id)}
                          >
                            <Download size={16}/>
                          </button>

                          {job.status !== "completed" &&
                            job.status !== "rejected" && (
                            <>
                              {job.status === "uploaded" && (
                                <button
                                  disabled={updating === job.id}
                                  title="Accept job"
                                  className="action-accept"
                                  onClick={() => updateStatus(job.id, "accepted")}
                                >
                                  <CheckCircle size={16}/>
                                </button>
                              )}

                              {(job.status === "uploaded" ||
                                job.status === "accepted") && (
                                <button
                                  disabled={updating === job.id}
                                  title="Start printing"
                                  className="action-print"
                                  onClick={() => updateStatus(job.id, "printing")}
                                >
                                  <Printer size={16}/>
                                </button>
                              )}

                              {job.status === "printing" && (
                                <button
                                  disabled={updating === job.id}
                                  title="Mark completed"
                                  className="action-accept"
                                  onClick={() => updateStatus(job.id, "completed")}
                                >
                                  <CheckCircle size={16}/>
                                </button>
                              )}

                              <button
                                disabled={updating === job.id}
                                title="Reject job"
                                className="action-reject"
                                onClick={() => updateStatus(job.id, "rejected")}
                              >
                                <XCircle size={16}/>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="admin-footer">
          Smart Xerox Owner Dashboard · Development Version
        </footer>
      </main>
    </div>
  );
}
