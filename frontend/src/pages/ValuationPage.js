import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import AuthContext from "../context/AuthContext";
import AppSidebar from "../components/common/AppSidebar";

const API = "https://backend.okmotors.in/api/valuation";
const inr = (v) => (v || v === 0 ? "₹" + Number(v).toLocaleString("en-IN") : "—");

const NUMBERS = [
  ["ageDecayRate", "Yearly decay after the last age band"],
  ["ageFloor", "Minimum age factor"],
  ["kmPerYear", "Expected km per year"],
  ["kmPenaltyStep", "Every extra km block of"],
  ["kmPenalty", "Reduces value by"],
  ["kmPenaltyCap", "Maximum km reduction"],
  ["goodMultiplier", "Good = Excellent ×"],
  ["fairMultiplier", "Fair = Excellent ×"],
];
const OWNERS = ["1st owner", "2nd owner", "3rd owner", "4th or more"];

const ValuationPage = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const auth = { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } };

  const [tab, setTab] = useState("Settings");
  const [config, setConfig] = useState(null);
  const [states, setStates] = useState([]);
  const [newState, setNewState] = useState({ state: "", factor: "1" });
  const [requests, setRequests] = useState([]);
  const [missing, setMissing] = useState([]);
  const [drafts, setDrafts] = useState({}); // typed sale prices / ex-showroom prices
  const [message, setMessage] = useState("");

  const run = async (fn, done) => {
    setMessage("");
    try {
      await fn();
      if (done) setMessage(done);
    } catch (e) {
      setMessage(e.response?.data?.message || "Request failed");
    }
  };
  const get = async (path) => (await axios.get(API + path, auth)).data.data;

  const load = () =>
    run(async () => {
      if (tab === "Settings") {
        setConfig(await get("/config"));
        setStates(await get("/states"));
      } else if (tab === "Requests") setRequests(await get("/requests"));
      else setMissing(await get("/missing-prices"));
    });
  useEffect(() => {
    setDrafts({});
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const set = (k, v) => setConfig({ ...config, [k]: v });
  const field = (value, onChange) => (
    <input style={s.input} type="number" step="any" min="0" value={value} onChange={(e) => onChange(e.target.value)} />
  );

  const saveConfig = (e) => {
    e.preventDefault();
    if (!window.confirm("These values change every new valuation. Save?")) return;
    run(async () => setConfig((await axios.put(`${API}/config`, config, auth)).data.data), "Settings saved");
  };

  const saveState = (state, factor) =>
    run(async () => {
      await axios.put(`${API}/states`, { state, factor }, auth);
      setStates(await get("/states"));
      setNewState({ state: "", factor: "1" });
    }, "State saved");

  const table = (head, rows) => (
    <div style={{ overflowX: "auto", marginBottom: 20 }}>
      <table style={s.table}>
        <thead>
          <tr>{head.map((h) => <th key={h} style={s.th}>{h}</th>)}</tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
  const td = (children, key) => <td key={key} style={s.td}>{children}</td>;

  return (
    <div style={s.container}>
      <AppSidebar user={user} onLogout={() => { logout(); navigate("/login"); }} />
      <div style={s.main}>
        <h1 style={s.title}>Bike Valuation</h1>
        <div style={{ margin: "12px 0" }}>
          {["Settings", "Requests", "Missing prices"].map((t) => (
            <button key={t} type="button" style={{ ...(tab === t ? s.btn : s.btnGhost), marginRight: 8 }} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>
        {message && <p role="status">{message}</p>}

        {tab === "Settings" && config && (
          <>
            <form onSubmit={saveConfig}>
              <h3>Age factor</h3>
              {table(["Up to (months)", "Factor"], config.ageBands.map((b, i) => (
                <tr key={i}>
                  {["maxMonths", "factor"].map((k) =>
                    td(field(b[k], (v) => set("ageBands", config.ageBands.map((x, j) => (j === i ? { ...x, [k]: v } : x)))), k))}
                </tr>
              )))}
              <h3>Owner factor</h3>
              {table(OWNERS, <tr>{config.ownerFactors.map((f, i) =>
                td(field(f, (v) => set("ownerFactors", config.ownerFactors.map((x, j) => (j === i ? v : x)))), i))}</tr>)}
              <h3>Age, km and condition</h3>
              {table(["Setting", "Value"], NUMBERS.map(([k, label]) => (
                <tr key={k}>{td(label, "l")}{td(field(config[k], (v) => set(k, v)), "v")}</tr>
              )))}
              <button style={s.btn} type="submit">Save settings</button>
            </form>

            <h3>State factor</h3>
            <p style={s.sub}>A state that is not listed here uses 1.00.</p>
            {table(["State", "Factor", ""], states.map((st) => (
              <tr key={st._id}>
                {td(st.state, "s")}
                {td(field(drafts[st._id] ?? st.factor, (v) => setDrafts({ ...drafts, [st._id]: v })), "f")}
                {td(<>
                  <button type="button" style={s.link} onClick={() => saveState(st.state, drafts[st._id] ?? st.factor)}>Save</button>{" "}
                  <button type="button" style={{ ...s.link, color: "#dc2626" }} onClick={() => run(async () => {
                    await axios.delete(`${API}/states/${st._id}`, auth);
                    setStates(await get("/states"));
                  })}>Remove</button>
                </>, "a")}
              </tr>
            )))}
            <div style={s.row}>
              <input style={s.input} placeholder="State name" value={newState.state} onChange={(e) => setNewState({ ...newState, state: e.target.value })} />
              {field(newState.factor, (v) => setNewState({ ...newState, factor: v }))}
              <button type="button" style={s.btnGhost} onClick={() => saveState(newState.state, newState.factor)}>Add state</button>
            </div>
          </>
        )}

        {tab === "Requests" && (
          <>
            <p style={s.sub}>Latest 200 successful valuations. Enter what the bike actually sold for.</p>
            {table(["Date", "Bike", "Km", "Owner", "State", "Good", "Excellent", "Actual sale ₹", ""], requests.map((r) => (
              <tr key={r._id}>
                {td(new Date(r.createdAt).toLocaleDateString("en-IN"), "d")}
                {td(`${r.vehicle?.make} ${r.vehicle?.model} ${r.vehicle?.variant} (${r.vehicle?.year})`, "b")}
                {td(r.input?.km_run, "k")}
                {td(r.input?.owner_count, "o")}
                {td(r.input?.state || "—", "st")}
                {td(inr(r.good), "g")}
                {td(inr(r.excellent), "e")}
                {td(field(drafts[r._id] ?? r.actualSalePrice ?? "", (v) => setDrafts({ ...drafts, [r._id]: v })), "p")}
                {td(<button type="button" style={s.link} disabled={drafts[r._id] === undefined} onClick={() => run(async () => {
                  await axios.put(`${API}/requests/${r._id}/sale`, { actual_sale_price: drafts[r._id] }, auth);
                  setRequests(await get("/requests"));
                  setDrafts({});
                }, "Sale price saved")}>Save</button>, "a")}
              </tr>
            )))}
          </>
        )}

        {tab === "Missing prices" && (
          <>
            <p style={s.sub}>
              {missing.length} variant and year combinations have no ex-showroom price (from each variant's first
              listed year to this year). The ones customers asked for come first. Showing up to 200.
            </p>
            {table(["Bike", "Year", "Times asked", "Ex-showroom ₹", ""], missing.slice(0, 200).map((m) => {
              const key = `${m.variant_id}|${m.year}`;
              return (
                <tr key={key}>
                  {td(`${m.make} ${m.model} ${m.variant}`, "b")}
                  {td(m.year, "y")}
                  {td(m.requested, "r")}
                  {td(field(drafts[key] ?? "", (v) => setDrafts({ ...drafts, [key]: v })), "p")}
                  {td(<button type="button" style={s.link} disabled={!drafts[key]} onClick={() => run(async () => {
                    await axios.post(`${API}/prices`, { variant_id: m.variant_id, year: m.year, exShowroom: drafts[key] }, auth);
                    setMissing(await get("/missing-prices"));
                  }, "Price added")}>Add</button>, "a")}
                </tr>
              );
            }))}
          </>
        )}
      </div>
    </div>
  );
};

const s = {
  container: { display: "flex", minHeight: "100vh", backgroundColor: "#EBF4F6", fontFamily: "'Inter', sans-serif" },
  main: { flex: 1, overflow: "auto", backgroundColor: "#fff", padding: 32 },
  title: { fontSize: "1.875rem", fontWeight: 600, color: "#1e293b", margin: 0 },
  sub: { color: "#64748b", margin: "6px 0 20px" },
  row: { display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" },
  input: { padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 6, fontSize: 14, width: 130 },
  btn: { padding: "10px 18px", background: "#071952", color: "#fff", border: 0, borderRadius: 6, cursor: "pointer" },
  btnGhost: { padding: "10px 18px", background: "#fff", border: "1px solid #cbd5e1", borderRadius: 6, cursor: "pointer" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 14 },
  th: { textAlign: "left", padding: 8, borderBottom: "2px solid #e2e8f0", color: "#475569" },
  td: { padding: 8, borderBottom: "1px solid #f1f5f9" },
  link: { background: "none", border: 0, color: "#071952", cursor: "pointer", fontWeight: 600 },
};

export default ValuationPage;
