import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API_BASE = "http://127.0.0.1:8000";

function App() {
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "dark");
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user") || "null"));
  const [orders, setOrders] = useState([]);
  const [showOnlyOrderId, setShowOnlyOrderId] = useState(null);
  const [reply, setReply] = useState("");
  const [chatMessage, setChatMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchOrders = useCallback(async (tokenOverride) => {
    try {
      const activeToken = tokenOverride || token;
      const headers = activeToken ? { Authorization: `Bearer ${activeToken}` } : {};
      const res = await axios.get(`${API_BASE}/orders`, { headers });
      setOrders(res.data);
    } catch {
      setReply("Failed to fetch orders. Please login again.");
    }
  }, [token]);

  const handleAuth = async (event) => {
    event.preventDefault();
    const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
    const payload =
      authMode === "login"
        ? { email: authForm.email, password: authForm.password }
        : { ...authForm, role: "manager" };
    try {
      const res = await axios.post(`${API_BASE}${endpoint}`, payload);
      setToken(res.data.access_token);
      setUser(res.data.user);
      localStorage.setItem("token", res.data.access_token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      setReply(res.data.message);
      await fetchOrders(res.data.access_token);
    } catch (error) {
      setReply(error?.response?.data?.detail || "Authentication failed.");
    }
  };

  const logout = () => {
    setToken("");
    setUser(null);
    setOrders([]);
    setShowOnlyOrderId(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setReply("Logged out.");
  };

  const sendMessage = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/chat`, {
        message: chatMessage,
      }, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (res.data.show_only_order_id) {
        setShowOnlyOrderId(res.data.show_only_order_id);
        setReply("");
      } else {
        setShowOnlyOrderId(null);
        setReply(res.data.reply);
      }
      setChatMessage("");
      await fetchOrders();
    } catch {
      setReply("Error connecting to backend");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      return undefined;
    }
    const timeout = setTimeout(() => {
      fetchOrders();
    }, 0);
    const interval = setInterval(() => {
      fetchOrders();
    }, 5000);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [token, fetchOrders]);

  useEffect(() => {
    localStorage.setItem("theme", theme);
    document.body.classList.remove("light-theme", "dark-theme");
    document.body.classList.add(theme === "light" ? "light-theme" : "dark-theme");
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  if (!token) {
    return (
      <div className={`app auth-page theme-${theme}`}>
        <div className="theme-toggle-wrap">
          <button type="button" className="theme-toggle" onClick={toggleTheme}>
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </button>
        </div>
        <h1>AI-Powered Order Management System</h1>
        <form className="panel auth-panel" onSubmit={handleAuth}>
          <div className="auth-tabs">
            <button
              type="button"
              className={authMode === "login" ? "tab active" : "tab"}
              onClick={() => setAuthMode("login")}
            >
              Login
            </button>
            <button
              type="button"
              className={authMode === "register" ? "tab active" : "tab"}
              onClick={() => setAuthMode("register")}
            >
              Register
            </button>
          </div>
          <h2>{authMode === "login" ? "Welcome back" : "Create your account"}</h2>
          <p className="auth-subtitle">
            {authMode === "login"
              ? "Sign in to continue managing your orders."
              : "Register once and start creating orders through chat."}
          </p>
          {authMode === "register" && (
            <>
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                placeholder="Name"
                value={authForm.name}
                onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                required
              />
            </>
          )}
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            placeholder="Email"
            value={authForm.email}
            onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
            required
          />
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Password"
            value={authForm.password}
            onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
            required
          />
          <button type="submit">
            {authMode === "login" ? "Login to Dashboard" : "Create Account"}
          </button>
        </form>
        <p className="reply">
          <strong>System reply:</strong> {reply || "Please login to continue"}
        </p>
      </div>
    );
  }

  const displayedOrders = showOnlyOrderId
    ? orders.filter((order) => order.id === showOnlyOrderId)
    : orders;

  return (
    <div className={`app theme-${theme}`}>
      <div className="topbar">
        <h1>AI-Powered Order Management System</h1>
      </div>
      <div className="panel user-strip">
        <span>
          Logged in as <strong>{user?.name || user?.email}</strong>
        </span>
        <div className="actions">
          <button type="button" className="theme-toggle" onClick={toggleTheme}>
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </button>
          <button onClick={logout}>Logout</button>
        </div>
      </div>

      <div className="dashboard">
        <div className="left-column">
          <div className="panel chat-panel">
            <h2>AI Chat</h2>
            <form className="row" onSubmit={sendMessage}>
              <input
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                placeholder="Type all actions in chat: create / update / note / delete"
                required
              />
              <button type="submit" disabled={loading}>
                {loading ? "Sending..." : "Send"}
              </button>
            </form>
            <p className="chat-help">
              Try: "create 50 steel valves before June 20", "update order 1 status to in review",
              "order 1 status", "show details of order 1", "change order 1 quantity to 80", "add quality note for order 1: excellent",
              "delete order 1". Quality notes are allowed after status becomes Accepted.
            </p>
          </div>

          {reply && (
            <p className="reply panel">
              <strong>System reply:</strong> {reply}
            </p>
          )}
        </div>

        <div className="right-column">
          <div className="panel orders-panel">
            <div className="orders-header">
              <h2>Existing Orders</h2>
              <span className="muted">Auto-refresh every 5s</span>
            </div>
            {showOnlyOrderId && (
              <p className="muted">Showing only order ID {showOnlyOrderId}</p>
            )}
            {displayedOrders.length === 0 ? (
              <p>No orders yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Part</th>
                      <th>Material</th>
                      <th>Qty</th>
                      <th>Deadline</th>
                      <th>Status</th>
                      <th>Latest Quality Note</th>
                      <th>Quality Note Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedOrders.map((order, idx) => (
                      <tr key={order.id}>
                        <td>{order.display_order_id ?? idx + 1}</td>
                        <td>{order.part_name}</td>
                        <td>{order.material}</td>
                        <td>{order.quantity}</td>
                        <td>{order.deadline}</td>
                        <td>{order.status}</td>
                        <td>{order.latest_quality_note || "No quality note yet"}</td>
                        <td>
                          {order.latest_quality_note_timestamp
                            ? new Date(order.latest_quality_note_timestamp).toLocaleString()
                            : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;