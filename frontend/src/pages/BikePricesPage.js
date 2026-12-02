import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import AuthContext from "../context/AuthContext";
import AppSidebar from "../components/common/AppSidebar";

const API = "https://backend.okmotors.in/api/bike-prices";
const empty = { make: "", model: "", exShowroom: "", rto: "", insurance: "", otherCharges: "" };
const num = (v) => Number(v) || 0;
const inr = (v) => "₹" + num(v).toLocaleString("en-IN");

const BikePricesPage = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setRows((await axios.get(API)).data.data);
    } catch (e) {
      setError("Failed to load prices");
    }
  };
  useEffect(() => {
    load();
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const onRoad = num(form.exShowroom) + num(form.rto) + num(form.insurance) + num(form.otherCharges);

  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editId) await axios.put(`${API}/${editId}`, form, auth);
      else await axios.post(API, form, auth);
      setForm(empty);
      setEditId(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Save failed");
    }
  };

  const edit = (r) => {
    setEditId(r._id);
    setForm({
      make: r.make,
      model: r.model,
      exShowroom: r.exShowroom,
      rto: r.rto,
      insurance: r.insurance,
      otherCharges: r.otherCharges,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this bike price?")) return;
    await axios.delete(`${API}/${id}`, auth);
    load();
  };

  const shown = rows.filter((r) =>
    `${r.make} ${r.model}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div style={s.container}>
      <AppSidebar
        user={user}
        onLogout={() => {
          logout();
          navigate("/login");
        }}
      />
      <div style={s.main}>
        <h1 style={s.title}>Bike Prices</h1>
        <p style={s.sub}>
          Ex-showroom and on-road prices. The website uses these for the used-bike
          valuation and on-road price. Update here when prices change.
        </p>

        <form onSubmit={save} style={s.form}>
          <input style={s.input} placeholder="Make (e.g. KTM)" value={form.make} onChange={set("make")} required />
          <input style={s.input} placeholder="Model (e.g. Duke 250)" value={form.model} onChange={set("model")} required />
          <input style={s.input} type="number" min="0" placeholder="Ex-showroom ₹" value={form.exShowroom} onChange={set("exShowroom")} required />
          <input style={s.input} type="number" min="0" placeholder="RTO ₹" value={form.rto} onChange={set("rto")} />
          <input style={s.input} type="number" min="0" placeholder="Insurance ₹" value={form.insurance} onChange={set("insurance")} />
          <input style={s.input} type="number" min="0" placeholder="Other ₹" value={form.otherCharges} onChange={set("otherCharges")} />
          <div style={s.onRoad}>On-road: {inr(onRoad)}</div>
          <button style={s.btn} type="submit">{editId ? "Update" : "Add"}</button>
          {editId && (
            <button style={s.btnGhost} type="button" onClick={() => { setEditId(null); setForm(empty); }}>
              Cancel
            </button>
          )}
        </form>
        {error && <p style={{ color: "#dc2626" }}>{error}</p>}

        <input style={{ ...s.input, margin: "16px 0", maxWidth: 320 }} placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />

        <div style={{ overflowX: "auto" }}>
          <table style={s.table}>
            <thead>
              <tr>
                {["Make", "Model", "Ex-showroom", "RTO", "Insurance", "Other", "On-road", ""].map((h) => (
                  <th key={h} style={s.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r._id}>
                  <td style={s.td}>{r.make}</td>
                  <td style={s.td}>{r.model}</td>
                  <td style={s.td}>{inr(r.exShowroom)}</td>
                  <td style={s.td}>{inr(r.rto)}</td>
                  <td style={s.td}>{inr(r.insurance)}</td>
                  <td style={s.td}>{inr(r.otherCharges)}</td>
                  <td style={{ ...s.td, fontWeight: 600 }}>{inr(r.onRoad)}</td>
                  <td style={s.td}>
                    <button style={s.link} onClick={() => edit(r)}>Edit</button>{" "}
                    <button style={{ ...s.link, color: "#dc2626" }} onClick={() => remove(r._id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr><td style={s.td} colSpan={8}>No prices yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const s = {
  container: { display: "flex", minHeight: "100vh", backgroundColor: "#EBF4F6", fontFamily: "'Inter', sans-serif" },
  main: { flex: 1, overflow: "auto", backgroundColor: "#fff", padding: 32 },
  title: { fontSize: "1.875rem", fontWeight: 600, color: "#1e293b", margin: 0 },
  sub: { color: "#64748b", margin: "6px 0 20px" },
  form: { display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" },
  input: { padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 6, fontSize: 14, width: 150 },
  onRoad: { fontWeight: 600, color: "#071952", minWidth: 150 },
  btn: { padding: "10px 18px", background: "#071952", color: "#fff", border: 0, borderRadius: 6, cursor: "pointer" },
  btnGhost: { padding: "10px 18px", background: "#fff", border: "1px solid #cbd5e1", borderRadius: 6, cursor: "pointer" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 14 },
  th: { textAlign: "left", padding: 10, borderBottom: "2px solid #e2e8f0", color: "#475569" },
  td: { padding: 10, borderBottom: "1px solid #f1f5f9" },
  link: { background: "none", border: 0, color: "#071952", cursor: "pointer", fontWeight: 600 },
};

export default BikePricesPage;
