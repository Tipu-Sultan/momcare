"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import DateTimePicker from "./DateTimePicker";
import { formatDisplay, formatInputDefault } from "@/lib/helpers";

interface Reading {
  _id: string;
  spo2: number;
  pulseRate: number;
  note?: string;
  measuredAt: string;
}

const labelStyle: React.CSSProperties = { display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#6b7280", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 };
const inputStyle: React.CSSProperties = { width: "100%", padding: "10px 14px", borderRadius: 10, border: "1.5px solid #e5e7eb", fontSize: "0.9rem", fontFamily: "var(--font-body)", color: "#1a1a2e", outline: "none", background: "white" };
const thStyle: React.CSSProperties = { padding: "10px 16px", textAlign: "left", fontSize: "0.75rem", color: "#9ca3af", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 };
const tdStyle: React.CSSProperties = { padding: "12px 16px", fontSize: "0.85rem", color: "#1a1a2e" };

function oxygenStatus(value: number) {
  if (value >= 95) return { label: "Typical range", color: "#16845b" };
  if (value >= 92) return { label: "Below usual range", color: "#c17a13" };
  return { label: "Low reading — seek medical advice promptly", color: "#c0394d" };
}

export default function SpO2Tab() {
  const [readings, setReadings] = useState<Reading[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [spo2, setSpo2] = useState("");
  const [pulseRate, setPulseRate] = useState("");
  const [note, setNote] = useState("");
  const [measuredAt, setMeasuredAt] = useState(formatInputDefault());
  const [error, setError] = useState("");

  const fetchReadings = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/spo2?limit=100", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load readings.");
      setReadings(data);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load readings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchReadings(); }, [fetchReadings]);

  const latest = readings[0];
  const average = useMemo(() => readings.length
    ? Math.round(readings.reduce((total, item) => total + item.spo2, 0) / readings.length)
    : null, [readings]);

  const handleSubmit = async () => {
    const oxygen = Number(spo2);
    const pulse = Number(pulseRate);
    if (!Number.isInteger(oxygen) || oxygen < 50 || oxygen > 100) {
      setError("Enter SpO₂ as a whole number from 50 to 100.");
      return;
    }
    if (!Number.isInteger(pulse) || pulse < 20 || pulse > 250) {
      setError("Enter pulse rate as a whole number from 20 to 250 BPM.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/spo2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spo2: oxygen, pulseRate: pulse, note, measuredAt: new Date(measuredAt).toISOString() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save reading.");
      setSpo2(""); setPulseRate(""); setNote(""); setMeasuredAt(formatInputDefault()); setShowForm(false);
      await fetchReadings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save reading.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this oximeter reading?")) return;
    try {
      const response = await fetch("/api/spo2", {
        method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete reading.");
      await fetchReadings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete reading.");
    }
  };

  const status = latest ? oxygenStatus(latest.spo2) : null;

  return <div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: "1.2rem" }}>
      <div style={{ flex: "1 1 220px", background: "white", border: "1px solid #e0f0f0", borderRadius: 18, padding: "1.3rem 1.5rem", boxShadow: "0 3px 16px rgba(45,149,150,0.07)" }}>
        <p style={{ color: "#9ca3af", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: 1 }}>Latest SpO₂</p>
        <div style={{ display: "flex", alignItems: "baseline", gap: 5, marginTop: 5 }}>
          <strong style={{ fontSize: "2.7rem", color: status?.color || "#2d9596", fontFamily: "var(--font-display)" }}>{latest ? latest.spo2 : "—"}</strong>
          <span style={{ color: "#6b7280" }}>%</span>
        </div>
        <p style={{ fontSize: "0.8rem", color: status?.color || "#9ca3af", marginTop: 4 }}>{status?.label || "No readings yet"}</p>
        {latest && <p style={{ fontSize: "0.75rem", color: "#9ca3af", marginTop: 5 }}>{formatDisplay(latest.measuredAt)}</p>}
      </div>
      <div style={{ flex: "1 1 220px", background: "white", border: "1px solid #f0e6e8", borderRadius: 18, padding: "1.3rem 1.5rem" }}>
        <p style={{ color: "#9ca3af", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: 1 }}>Latest pulse rate</p>
        <div style={{ display: "flex", alignItems: "baseline", gap: 5, marginTop: 5 }}>
          <strong style={{ fontSize: "2.7rem", color: "#e8566a", fontFamily: "var(--font-display)" }}>{latest ? latest.pulseRate : "—"}</strong>
          <span style={{ color: "#6b7280" }}>BPM</span>
        </div>
        <p style={{ fontSize: "0.8rem", color: "#9ca3af", marginTop: 4 }}>Average SpO₂: {average === null ? "—" : `${average}%`}</p>
        {latest && <p style={{ fontSize: "0.75rem", color: "#9ca3af", marginTop: 5 }}>From the same oximeter reading</p>}
      </div>
    </div>

    <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: "1rem", flexWrap: "wrap" }}>
      <button onClick={() => setShowForm(value => !value)} style={{ background: "linear-gradient(135deg, #2d9596, #1e6e6e)", color: "white", border: 0, borderRadius: 12, padding: "12px 22px", fontWeight: 600, cursor: "pointer" }}>{showForm ? "✕ Cancel" : "+ Add Oximeter Reading"}</button>
      <button onClick={() => void fetchReadings()} disabled={loading} style={{ background: "white", color: "#2d9596", border: "1.5px solid #e0f0f0", borderRadius: 12, padding: "11px 18px", fontWeight: 600, cursor: "pointer" }}>↻ Refresh</button>
    </div>

    {error && <p role="alert" style={{ background: "#fff1f2", color: "#be123c", padding: "10px 14px", borderRadius: 10, marginBottom: 12, fontSize: "0.85rem" }}>{error}</p>}

    {showForm && <section style={{ background: "white", borderRadius: 18, padding: "1.4rem", marginBottom: "1.4rem", border: "1px solid #e0f0f0", boxShadow: "0 3px 16px rgba(45,149,150,0.06)" }}>
      <h3 style={{ color: "#2d9596", marginBottom: "1rem" }}>Record Oximeter Reading</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "1rem" }}>
        <div><label style={labelStyle}>Oxygen saturation (SpO₂ %) *</label><input type="number" min="50" max="100" step="1" inputMode="numeric" value={spo2} onChange={event => setSpo2(event.target.value)} placeholder="e.g. 98" style={inputStyle} /></div>
        <div><label style={labelStyle}>Pulse rate (BPM) *</label><input type="number" min="20" max="250" step="1" inputMode="numeric" value={pulseRate} onChange={event => setPulseRate(event.target.value)} placeholder="e.g. 76" style={inputStyle} /></div>
        <DateTimePicker value={measuredAt} onChange={setMeasuredAt} label="Date & Time *" accentColor="#2d9596" />
        <div><label style={labelStyle}>Note</label><input value={note} onChange={event => setNote(event.target.value)} placeholder="e.g. After resting for 5 minutes" style={inputStyle} /></div>
      </div>
      <button onClick={() => void handleSubmit()} disabled={saving} style={{ marginTop: "1.1rem", background: "linear-gradient(135deg, #2d9596, #1e6e6e)", color: "white", border: 0, borderRadius: 10, padding: "11px 26px", fontWeight: 600, cursor: saving ? "wait" : "pointer", opacity: saving ? 0.7 : 1 }}>{saving ? "Saving..." : "Save Reading"}</button>
    </section>}

    <div style={{ background: "#f0fafa", border: "1px solid #e0f0f0", borderRadius: 12, padding: "0.9rem 1.1rem", marginBottom: "1.4rem" }}>
      <p style={{ color: "#2d9596", fontWeight: 700, fontSize: "0.8rem", marginBottom: 5 }}>Oximeter measurement guidance</p>
      <p style={{ color: "#596579", fontSize: "0.8rem", lineHeight: 1.6 }}>Warm the hand, sit still, and wait for the number to stabilise. Record the value shown by the fingertip pulse oximeter. Consumer devices can be inaccurate; symptoms matter as well as the reading. For a repeated SpO₂ of 92% or lower, contact a clinician promptly; seek emergency help for severe breathlessness, blue lips, chest pain, confusion, or a rapidly worsening condition.</p>
    </div>

    <div style={{ background: "white", borderRadius: 18, overflow: "hidden", border: "1px solid #f0f0f0", boxShadow: "0 2px 16px rgba(0,0,0,0.04)" }}>
      <div style={{ padding: "1rem 1.4rem", borderBottom: "1px solid #f0f0f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem" }}>Oximeter History</h3><span style={{ fontSize: "0.78rem", color: "#9ca3af" }}>{readings.length} records</span>
      </div>
      {loading ? <div style={{ padding: "2.5rem", textAlign: "center", color: "#9ca3af" }}>Loading...</div> : readings.length === 0 ? <div style={{ padding: "2.5rem", textAlign: "center", color: "#9ca3af" }}>No oximeter readings recorded yet.</div> :
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ background: "#fafafa" }}>{["Date & Time", "SpO₂", "Pulse Rate", "Status", "Note", ""].map(label => <th key={label} style={thStyle}>{label}</th>)}</tr></thead>
          <tbody>{readings.map((reading, index) => {
            const currentStatus = oxygenStatus(reading.spo2);
            return <tr key={reading._id} style={{ borderTop: "1px solid #f5f5f5", background: index % 2 ? "#fafafa" : "white" }}>
              <td style={tdStyle}>{formatDisplay(reading.measuredAt)}</td>
              <td style={{ ...tdStyle, color: currentStatus.color, fontWeight: 700 }}>{reading.spo2}%</td>
              <td style={tdStyle}>{reading.pulseRate} BPM</td>
              <td style={tdStyle}><span style={{ color: currentStatus.color, fontWeight: 600, fontSize: "0.78rem" }}>{currentStatus.label}</span></td>
              <td style={{ ...tdStyle, color: "#6b7280" }}>{reading.note || "—"}</td>
              <td style={tdStyle}><button aria-label="Delete reading" onClick={() => void handleDelete(reading._id)} style={{ background: "none", border: 0, cursor: "pointer", color: "#d1d5db" }}>🗑️</button></td>
            </tr>;
          })}</tbody>
        </table></div>}
    </div>
  </div>;
}
