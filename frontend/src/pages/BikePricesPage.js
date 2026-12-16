import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import AuthContext from "../context/AuthContext";
import AppSidebar from "../components/common/AppSidebar";

const API = "https://backend.okmotors.in/api/bike-prices";
const emptyPrice = { year: "", exShowroom: "", rto: "", insurance: "", otherCharges: "" };
const emptyBike = { make: "", model: "", variant: "", photoUrl: "", prices: [{ ...emptyPrice }] };
const num = (v) => Number(v) || 0;
const inr = (v) => "₹" + num(v).toLocaleString("en-IN");
const onRoad = (p) => num(p.exShowroom) + num(p.rto) + num(p.insurance) + num(p.otherCharges);

const BikePricesPage = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin"; // staff can only add; the API enforces it
  const token = localStorage.getItem("token");
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  const [allVehicles, setBikes] = useState([]);
  const [type, setType] = useState("bike");
  const bikes = allVehicles.filter((b) => (b.type || "bike") === type);
  const label = type === "car" ? "car" : "bike";
  const [form, setForm] = useState(emptyBike);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setBikes((await axios.get(API)).data.data);
    } catch (e) {
      setError("Failed to load prices");
    }
  };
  useEffect(() => {
    load();
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setPrice = (i, k) => (e) =>
    setForm({
      ...form,
      prices: form.prices.map((p, j) => (j === i ? { ...p, [k]: e.target.value } : p)),
    });
  const addPrice = () => setForm({ ...form, prices: [...form.prices, { ...emptyPrice }] });
  const delPrice = (i) => setForm({ ...form, prices: form.prices.filter((_, j) => j !== i) });
  const reset = () => {
    setForm(emptyBike);
    setEditId(null);
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    const body = {
      ...form,
      type,
      prices: form.prices
        .filter((p) => p.year !== "" && p.exShowroom !== "")
        .map((p) => ({
          year: num(p.year),
          exShowroom: num(p.exShowroom),
          rto: num(p.rto),
          insurance: num(p.insurance),
          otherCharges: num(p.otherCharges),
        }))
        .sort((a, b) => a.year - b.year),
    };
    try {
      if (editId) await axios.put(`${API}/${editId}`, body, auth);
      else await axios.post(API, body, auth);
      reset();
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Save failed");
    }
  };

  const edit = (b) => {
    setEditId(b._id);
    setForm({
      make: b.make,
      model: b.model,
      variant: b.variant,
      photoUrl: b.photoUrl,
      prices: b.prices.map((p) => ({ ...p })),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (id) => {
    if (!window.confirm(`Delete this ${label} and all its prices?`)) return;
    await axios.delete(`${API}/${id}`, auth);
    load();
  };

  const matches = bikes.filter((b) =>
    `${b.make} ${b.model} ${b.variant}`.toLowerCase().includes(search.toLowerCase()),
  );
  const shown = matches.slice(0, 100); // ponytail: no paging, search narrows the list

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
        <h1 style={s.title}>Vehicle Prices</h1>
        <div style={{ margin: "12px 0" }}>
          {["bike", "car"].map((t) => (
            <button
              key={t}
              type="button"
              style={{ ...(type === t ? s.btn : s.btnGhost), marginRight: 8 }}
              onClick={() => {
                setType(t);
                reset();
                setError("");
              }}
            >
              {t === "car" ? "Cars" : "Bikes"}
            </button>
          ))}
        </div>
        <p style={s.sub}>
          One entry per {label} with its prices year by year. The website uses these for the used-{label}
          valuation and on-road price.
        </p>

        <form onSubmit={save} style={s.card}>
          <div style={s.row}>
            <input style={s.input} placeholder={type === "car" ? "Make (e.g. Maruti)" : "Make (e.g. KTM)"} value={form.make} onChange={set("make")} required />
            <input style={s.input} placeholder={type === "car" ? "Model (e.g. Swift)" : "Model (e.g. 250 Duke)"} value={form.model} onChange={set("model")} required />
            <input style={s.input} placeholder="Variant (e.g. Standard)" value={form.variant} onChange={set("variant")} />
            <input style={{ ...s.input, width: 300 }} placeholder="Photo URL" value={form.photoUrl} onChange={set("photoUrl")} />
            {form.photoUrl && <img src={form.photoUrl} alt="" style={{ width: 72, height: 48, objectFit: "contain" }} />}
          </div>

          <table style={{ ...s.table, margin: "14px 0 8px" }}>
            <thead>
              <tr>
                {["Year", "Ex-showroom ₹", "RTO ₹", "Insurance ₹", "Other ₹", "On-road", ""].map((h) => (
                  <th key={h} style={s.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {form.prices.map((p, i) => (
                <tr key={i}>
                  <td style={s.td}><input style={{ ...s.input, width: 90 }} type="number" min="1990" value={p.year} onChange={setPrice(i, "year")} /></td>
                  <td style={s.td}><input style={s.input} type="number" min="0" value={p.exShowroom} onChange={setPrice(i, "exShowroom")} /></td>
                  <td style={s.td}><input style={s.input} type="number" min="0" value={p.rto} onChange={setPrice(i, "rto")} /></td>
                  <td style={s.td}><input style={s.input} type="number" min="0" value={p.insurance} onChange={setPrice(i, "insurance")} /></td>
                  <td style={s.td}><input style={s.input} type="number" min="0" value={p.otherCharges} onChange={setPrice(i, "otherCharges")} /></td>
                  <td style={{ ...s.td, fontWeight: 600 }}>{inr(onRoad(p))}</td>
                  <td style={s.td}><button type="button" style={{ ...s.link, color: "#dc2626" }} onClick={() => delPrice(i)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" style={s.btnGhost} onClick={addPrice}>+ Add year</button>{" "}
          <button style={s.btn} type="submit">{editId ? `Update ${label}` : `Add ${label}`}</button>{" "}
          {editId && <button style={s.btnGhost} type="button" onClick={reset}>Cancel</button>}
        </form>
        {error && <p style={{ color: "#dc2626" }}>{error}</p>}

        <input style={{ ...s.input, margin: "16px 0", maxWidth: 320 }} placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <p style={s.sub}>
          Showing {shown.length} of {matches.length} ({bikes.length} {label}s)
        </p>

        <div style={{ overflowX: "auto" }}>
          <table style={s.table}>
            <thead>
              <tr>
                {["Photo", "Make", "Model", "Variant", "Years", "Latest ex-showroom", ""].map((h) => (
                  <th key={h} style={s.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((b) => {
                const last = b.prices[b.prices.length - 1];
                return (
                  <tr key={b._id}>
                    <td style={s.td}>
                      {b.photoUrl ? (
                        <img src={b.photoUrl} alt={b.model} loading="lazy" style={{ width: 72, height: 48, objectFit: "contain" }} />
                      ) : (
                        "—"
                      )}
                    </td>
                    <td style={s.td}>{b.make}</td>
                    <td style={s.td}>{b.model}</td>
                    <td style={s.td}>{b.variant}</td>
                    <td style={s.td}>{b.prices.length ? `${b.prices[0].year}–${last.year} (${b.prices.length})` : "—"}</td>
                    <td style={s.td}>{last ? inr(last.exShowroom) : "—"}</td>
                    <td style={s.td}>
                      {isAdmin && (<>
                      <button style={s.link} onClick={() => edit(b)}>Edit</button>{" "}
                      <button style={{ ...s.link, color: "#dc2626" }} onClick={() => remove(b._id)}>Delete</button>
                      </>)}
                    </td>
                  </tr>
                );
              })}
              {shown.length === 0 && (
                <tr><td style={s.td} colSpan={7}>No {label}s yet.</td></tr>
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
  card: { border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 },
  row: { display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" },
  input: { padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 6, fontSize: 14, width: 150 },
  btn: { padding: "10px 18px", background: "#071952", color: "#fff", border: 0, borderRadius: 6, cursor: "pointer" },
  btnGhost: { padding: "10px 18px", background: "#fff", border: "1px solid #cbd5e1", borderRadius: 6, cursor: "pointer" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 14 },
  th: { textAlign: "left", padding: 8, borderBottom: "2px solid #e2e8f0", color: "#475569" },
  td: { padding: 8, borderBottom: "1px solid #f1f5f9" },
  link: { background: "none", border: 0, color: "#071952", cursor: "pointer", fontWeight: 600 },
};

export default BikePricesPage;
