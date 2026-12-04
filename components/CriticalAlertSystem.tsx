"use client";
import { useEffect, useState } from "react";
import { useHealthStore } from "@/lib/store";
import { AlertCircle, ShieldCheck, PhoneCall, Send, ShieldAlert } from "lucide-react";

export default function CriticalAlertSystem() {
  const { sugarReadings, bpReadings, fetchSugarReadings, fetchBpReadings } = useHealthStore();
  const [showSosModal, setShowSosModal] = useState(false);

  useEffect(() => {
    fetchSugarReadings();
    fetchBpReadings();
  }, [fetchSugarReadings, fetchBpReadings]);

  const latestSugar = sugarReadings[0];
  const latestBp = bpReadings[0];

  // Evaluate clinical safety ranges
  let isCritical = false;
  let isWarning = false;
  let alertTitle = "All Health Vitals Stable";
  let alertMessage = "Shakila's health indicators are within safe thresholds. Keep up the great care! 💕";
  let alertColor = "#10b981"; // green
  let alertBg = "#f0fdf4";
  let alertBorder = "#dcfce7";
  const issues: string[] = [];

  // Check Sugar limits
  if (latestSugar) {
    if (latestSugar.value < 70) {
      isCritical = true;
      issues.push(`Hypoglycemia Alert: Blood sugar is extremely low (${latestSugar.value} mg/dL). Mom needs glucose/fruit juice immediately!`);
    } else if (latestSugar.value > 250) {
      isCritical = true;
      issues.push(`Hyperglycemia Alert: Blood sugar is extremely high (${latestSugar.value} mg/dL). Check her insulin log.`);
    } else if (latestSugar.value > 140) {
      isWarning = true;
      issues.push(`Elevated Sugar Level (${latestSugar.value} mg/dL). Limit carbohydrates and monitor next meal.`);
    }
  }

  // Check BP limits
  if (latestBp) {
    if (latestBp.systolic >= 180 || latestBp.diastolic >= 120) {
      isCritical = true;
      issues.push(`Hypertensive Crisis: Blood pressure is dangerously high (${latestBp.systolic}/${latestBp.diastolic} mmHg). Seek emergency care.`);
    } else if (latestBp.systolic >= 140 || latestBp.diastolic >= 90) {
      isWarning = true;
      issues.push(`Stage 2 Hypertension: Blood pressure is elevated (${latestBp.systolic}/${latestBp.diastolic} mmHg). Inform doctor.`);
    }
  }

  if (isCritical) {
    alertTitle = "🚨 CRITICAL HEALTH ALERT DETECTED";
    alertMessage = issues.join(" | ");
    alertColor = "#ef4444"; // red
    alertBg = "#fef2f2";
    alertBorder = "#fee2e2";
  } else if (isWarning) {
    alertTitle = "⚠️ HEALTH ADVISORY WARNING";
    alertMessage = issues.join(" | ");
    alertColor = "#f59e0b"; // yellow
    alertBg = "#fffbeb";
    alertBorder = "#fef3c7";
  }

  // Simulate SOS alarm beep using Web Audio API
  const playAlertSiren = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc1.type = "sine";
      osc2.type = "sawtooth";

      osc1.frequency.setValueAtTime(600, ctx.currentTime);
      osc2.frequency.setValueAtTime(604, ctx.currentTime);

      osc1.frequency.linearRampToValueAtTime(900, ctx.currentTime + 0.5);
      osc1.frequency.linearRampToValueAtTime(600, ctx.currentTime + 1.0);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);

      gainNode.gain.setValueAtTime(0.12, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

      osc1.start();
      osc2.start();
      osc1.stop(ctx.currentTime + 1.2);
      osc2.stop(ctx.currentTime + 1.2);
    } catch (e) {
      console.warn(e);
    }
  };



  return (
    <div>
      {/* Alert Banner */}
      <div style={{
        background: alertBg,
        borderColor: alertBorder,
        borderWidth: 1.5,
        borderStyle: "solid",
        borderRadius: 20,
        padding: "1rem 1.5rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        flexWrap: "wrap",
        boxShadow: isCritical ? "0 4px 20px rgba(239, 68, 68, 0.15)" : "0 2px 10px rgba(0,0,0,0.02)",
        animation: isCritical ? "pulse-siren 1.5s infinite" : "none"
      }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flex: 1, minWidth: 280 }}>
          {isCritical ? (
            <ShieldAlert style={{ color: alertColor, minWidth: 24 }} size={24} className="animate-bounce" />
          ) : isWarning ? (
            <AlertCircle style={{ color: alertColor, minWidth: 24 }} size={24} />
          ) : (
            <ShieldCheck style={{ color: alertColor, minWidth: 24 }} size={24} />
          )}

          <div>
            <h4 style={{ color: alertColor, fontWeight: 700, fontSize: "0.95rem", fontFamily: "var(--font-display)" }}>
              {alertTitle}
            </h4>
            <p style={{ color: "#4b5563", fontSize: "0.82rem", marginTop: 2, lineHeight: 1.4 }}>
              {alertMessage}
            </p>
          </div>
        </div>

        {/* SOS Action Trigger */}
        <div style={{ display: "flex", gap: 10 }}>
          <button 
            onClick={() => { setShowSosModal(true); playAlertSiren(); }} 
            style={{
              background: isCritical ? "linear-gradient(135deg, #ef4444, #b91c1c)" : "linear-gradient(135deg, #e5e7eb, #d1d5db)",
              color: isCritical ? "white" : "#4b5563",
              border: "none",
              borderRadius: 12,
              padding: "10px 20px",
              fontSize: "0.85rem",
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: isCritical ? "0 4px 12px rgba(239, 68, 68, 0.3)" : "none",
              display: "flex",
              alignItems: "center",
              gap: 6
            }}
          >
            🚨 {isCritical ? "TRIGGER SOS" : "SOS CONTACTS"}
          </button>
        </div>
      </div>

      {/* SOS Modal Dialog */}
      {showSosModal && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          background: "rgba(15, 23, 42, 0.6)",
          zIndex: 999,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "1rem"
        }}>
          <div style={{
            background: "white",
            borderRadius: 24,
            maxWidth: 500,
            width: "100%",
            boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
            overflow: "hidden",
            border: "2px solid #ef4444"
          }}>
            {/* Modal Header */}
            <div style={{ background: "linear-gradient(135deg, #ef4444, #b91c1c)", color: "white", padding: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <ShieldAlert size={28} />
                <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "1.2rem" }}>SOS Emergency Control Panel</h3>
              </div>
              <button 
                onClick={() => setShowSosModal(false)} 
                style={{ background: "rgba(0,0,0,0.15)", border: "none", color: "white", width: 30, height: 30, borderRadius: "50%", cursor: "pointer", fontWeight: "bold" }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body: single configured emergency contact */}
            <div style={{ padding: "1.5rem" }}>
              <p style={{ fontSize: "0.78rem", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 700, marginBottom: 10 }}>
                📞 Emergency Doctor Contact
              </p>
              <div style={{ background: "#fff7f7", border: "1px solid #fee2e2", borderRadius: 18, padding: "1.25rem", textAlign: "center" }}>
                <div style={{ width: 54, height: 54, borderRadius: "50%", background: "#fee2e2", color: "#b91c1c", display: "grid", placeItems: "center", margin: "0 auto 10px" }}>
                  <PhoneCall size={25} />
                </div>
                <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#7f1d1d" }}>Dr. Ahmad Faraz</h4>
                <p style={{ color: "#6b7280", fontSize: "0.9rem", margin: "4px 0 16px" }}>9005728496</p>
                <a href="tel:9005728496" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, textDecoration: "none", background: "linear-gradient(135deg, #dc2626, #991b1b)", color: "white", borderRadius: 12, padding: "13px 18px", fontWeight: 800, boxShadow: "0 5px 14px rgba(220,38,38,0.2)" }}>
                  <PhoneCall size={18} /> Call Dr. Ahmad Faraz
                </a>
                <a href={`https://wa.me/919005728496?text=${encodeURIComponent("MOMCARE SOS: Shakila Khatoon needs medical assistance. Please contact us.")}`} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, textDecoration: "none", background: "#16a34a", color: "white", borderRadius: 12, padding: "11px 18px", marginTop: 9, fontWeight: 700 }}>
                  <Send size={17} /> WhatsApp Dr. Ahmad Faraz
                </a>
              </div>
              <p style={{ color: "#9ca3af", fontSize: "0.74rem", lineHeight: 1.5, marginTop: 14 }}>
                SOS actions open your phone or WhatsApp app; they do not automatically place a call or send a message. For a life-threatening emergency, contact local emergency services immediately.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
