import { useState, useMemo, useEffect } from "react";

// ─── Responsive Hook ────────────────────────────────────────────────────────
function useIsMobile() {
  const [mobile, setMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const fn = () => setMobile(window.innerWidth < 768);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return mobile;
}

// ─── Farben & Hilfsfunktionen ──────────────────────────────────────────────
const COLORS = {
  red:    { bg: "#FCEBEB", border: "#E24B4A", text: "#791F1F", dot: "#E24B4A" },
  yellow: { bg: "#FAEEDA", border: "#EF9F27", text: "#633806", dot: "#EF9F27" },
  green:  { bg: "#EAF3DE", border: "#639922", text: "#3B6D11", dot: "#639922" },
};

function ampelStatus(p) {
  const bp = p.istKosten / p.sollKosten;
  const sp = p.istStunden / p.sollStunden;
  const lp = p.leistungIst / p.leistungSoll;
  if (bp > 1.1 || sp > 1.15 || lp < 0.7) return "red";
  if (bp > 1.0 || sp > 1.0  || lp < 0.9) return "yellow";
  return "green";
}

function fmt(n)    { return Number(n).toLocaleString("de-DE"); }
function fmtEur(n) { return "€ " + Number(n).toLocaleString("de-DE"); }
function pct(a, b) { return b === 0 ? 0 : Math.round((a / b) * 100); }
function zeitDiff(von, bis) {
  if (!von || !bis) return 0;
  const [vh, vm] = von.split(":").map(Number);
  const [bh, bm] = bis.split(":").map(Number);
  return Math.max(0, (bh * 60 + bm) - (vh * 60 + vm));
}
function minToH(min) { return (min / 60).toFixed(1) + " h"; }

// ─── Beispieldaten ─────────────────────────────────────────────────────────
const initProjekte = [
  {
    id: 1, name: "Gewerbepark Süd", ort: "Dortmund", nummer: "DE-2024-07",
    kunde: "Müller GmbH", montageleiter: "T. Bauer",
    budget: 84000, sollKosten: 84000, istKosten: 94000,
    sollStunden: 720, istStunden: 840,
    leuchtenGesamt: 480, leuchtenMontiert: 380,
    leistungSoll: 100, leistungIst: 65,
    reisekostenSoll: 8000, reisekostenIst: 9800,
    taggelder: 2400, sonstigeKosten: 1200,
    startDatum: "2024-09-02", endeDatum: "2024-11-30",
    mitarbeiter: ["T. Bauer", "K. Roth", "M. Lang"],
    berichte: [
      { datum: "2024-10-14", autor: "T. Bauer", text: "Bereich A abgeschlossen. Lieferverzögerung bei Sonderleuchten.", leuchten: 22 },
      { datum: "2024-10-15", autor: "K. Roth",  text: "Kabelverlegung fortgeführt, 18 Stück montiert.", leuchten: 18 },
    ],
  },
  {
    id: 2, name: "Logistikzentrum Nord", ort: "Hamburg", nummer: "DE-2024-09",
    kunde: "Logistik AG", montageleiter: "S. Klein",
    budget: 140000, sollKosten: 140000, istKosten: 118000,
    sollStunden: 1100, istStunden: 980,
    leuchtenGesamt: 1000, leuchtenMontiert: 820,
    leistungSoll: 100, leistungIst: 88,
    reisekostenSoll: 12000, reisekostenIst: 11200,
    taggelder: 3800, sonstigeKosten: 2100,
    startDatum: "2024-08-05", endeDatum: "2024-12-20",
    mitarbeiter: ["S. Klein", "J. Fuchs", "A. Kern"],
    berichte: [
      { datum: "2024-10-15", autor: "S. Klein", text: "Halle 3 fertig, Abnahme durch Bauleiter positiv.", leuchten: 45 },
    ],
  },
  {
    id: 3, name: "Bürogebäude Mitte", ort: "Frankfurt", nummer: "DE-2024-11",
    kunde: "Immobilien GbR", montageleiter: "M. Huber",
    budget: 180000, sollKosten: 76000, istKosten: 76000,
    sollStunden: 1500, istStunden: 640,
    leuchtenGesamt: 2480, leuchtenMontiert: 1100,
    leistungSoll: 100, leistungIst: 104,
    reisekostenSoll: 15000, reisekostenIst: 6200,
    taggelder: 4200, sonstigeKosten: 1800,
    startDatum: "2024-10-01", endeDatum: "2025-02-28",
    mitarbeiter: ["M. Huber", "S. Wolf"],
    berichte: [],
  },
  {
    id: 4, name: "Industriehalle West", ort: "Stuttgart", nummer: "DE-2024-13",
    kunde: "Technik KG", montageleiter: "R. Moser",
    budget: 238000, sollKosten: 103000, istKosten: 103000,
    sollStunden: 1760, istStunden: 780,
    leuchtenGesamt: 1160, leuchtenMontiert: 547,
    leistungSoll: 100, leistungIst: 95,
    reisekostenSoll: 18000, reisekostenIst: 21200,
    taggelder: 5600, sonstigeKosten: 2800,
    startDatum: "2024-09-15", endeDatum: "2025-01-31",
    mitarbeiter: ["R. Moser", "T. Bauer", "K. Roth"],
    berichte: [
      { datum: "2024-10-13", autor: "R. Moser", text: "Reisekosten durch Umweg höher als geplant.", leuchten: 38 },
    ],
  },
];

const initMitarbeiter = [
  { id: 1, name: "T. Bauer",  rolle: "Montageleiter", stundensatz: 52, taggelder: 26 },
  { id: 2, name: "K. Roth",   rolle: "Monteur",       stundensatz: 44, taggelder: 26 },
  { id: 3, name: "M. Lang",   rolle: "Monteur",       stundensatz: 44, taggelder: 26 },
  { id: 4, name: "S. Klein",  rolle: "Montageleiter", stundensatz: 52, taggelder: 26 },
  { id: 5, name: "J. Fuchs",  rolle: "Monteur",       stundensatz: 40, taggelder: 26 },
  { id: 6, name: "A. Kern",   rolle: "Monteur",       stundensatz: 40, taggelder: 26 },
  { id: 7, name: "M. Huber",  rolle: "Montageleiter", stundensatz: 52, taggelder: 26 },
  { id: 8, name: "S. Wolf",   rolle: "Monteur",       stundensatz: 44, taggelder: 26 },
  { id: 9, name: "R. Moser",  rolle: "Montageleiter", stundensatz: 52, taggelder: 26 },
];

const initZeiten = [
  { id: 1, mitarbeiter: "K. Roth",  datum: "2024-10-15", projekt: "DE-2024-07", abfahrt: "06:00", ankunftBaustelle: "07:30", arbeitsbeginn: "07:45", pause: 30, arbeitsende: "17:00", rueckfahrt: "17:15", ankunftHotel: "18:45" },
  { id: 2, mitarbeiter: "M. Lang",  datum: "2024-10-15", projekt: "DE-2024-07", abfahrt: "06:00", ankunftBaustelle: "07:30", arbeitsbeginn: "07:45", pause: 30, arbeitsende: "16:30", rueckfahrt: "16:45", ankunftHotel: "18:15" },
  { id: 3, mitarbeiter: "J. Fuchs", datum: "2024-10-15", projekt: "DE-2024-09", abfahrt: "05:30", ankunftBaustelle: "07:15", arbeitsbeginn: "07:30", pause: 45, arbeitsende: "17:30", rueckfahrt: "17:45", ankunftHotel: "19:30" },
];

// ─── UI-Basiskomponenten ───────────────────────────────────────────────────
function Ampel({ status, size = 30 }) {
  return (
    <div style={{ width: size * 0.9, background: "#111", borderRadius: 6, padding: 4, display: "flex", flexDirection: "column", gap: 3, flexShrink: 0 }}>
      {["red","yellow","green"].map(c => (
        <div key={c} style={{ width: size * 0.68, height: size * 0.68, borderRadius: "50%", background: COLORS[c].dot, opacity: status === c ? 1 : 0.13, boxShadow: status === c ? `0 0 8px ${COLORS[c].dot}` : "none", transition: "all .3s" }} />
      ))}
    </div>
  );
}

function Badge({ status, label }) {
  const s = COLORS[status];
  return <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 20, background: s.bg, color: s.text, fontWeight: 600, whiteSpace: "nowrap" }}>{label || { red:"Kritisch", yellow:"Gefährdet", green:"Im Plan" }[status]}</span>;
}

function BalkenRow({ label, ist, soll, einheit = "", invertiert = false }) {
  const p  = Math.min(100, pct(ist, soll));
  const over = ist > soll;
  let color = "#639922";
  if (invertiert) { if (p < 70) color = "#E24B4A"; else if (p < 90) color = "#EF9F27"; }
  else            { if (over)   color = "#E24B4A"; else if (p > 90) color = "#EF9F27"; }
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#888", marginBottom: 3, flexWrap: "wrap", gap: 2 }}>
        <span>{label}</span>
        <span style={{ color: (over && !invertiert) || (!over && invertiert && p < 90) ? color : "#555", fontWeight: 500 }}>
          {fmt(ist)}{einheit} / {fmt(soll)}{einheit} ({p}%)
        </span>
      </div>
      <div style={{ height: 7, background: "#eee", borderRadius: 4, overflow: "hidden" }}>
        <div style={{ width: p + "%", height: "100%", background: color, borderRadius: 4, transition: "width .4s" }} />
      </div>
    </div>
  );
}

function Input({ label, value, onChange, type = "text", placeholder }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "#555", marginBottom: 5 }}>{label}</label>}
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{ width: "100%", padding: "11px 14px", border: "1.5px solid #ddd", borderRadius: 10, fontSize: 15, background: "#fafafa", outline: "none", WebkitAppearance: "none", boxSizing: "border-box" }} />
    </div>
  );
}

function Btn({ children, onClick, variant = "primary", full, disabled }) {
  const base = { border: "none", borderRadius: 10, cursor: disabled ? "not-allowed" : "pointer", fontWeight: 600, transition: "all .15s", opacity: disabled ? 0.5 : 1, width: full ? "100%" : undefined, WebkitTapHighlightColor: "transparent" };
  const styles = {
    primary:   { ...base, background: "#185FA5", color: "#fff",     padding: "13px 20px", fontSize: 15 },
    secondary: { ...base, background: "#f0f0f0", color: "#333",     padding: "13px 20px", fontSize: 15 },
    danger:    { ...base, background: "#FCEBEB", color: "#791F1F",  padding: "13px 20px", fontSize: 15 },
    ghost:     { ...base, background: "transparent", color: "#185FA5", padding: "8px 14px", fontSize: 13, border: "1.5px solid #c5d8ef" },
    small:     { ...base, background: "#f0f0f0", color: "#333",     padding: "7px 14px",  fontSize: 12 },
  };
  return <button style={styles[variant]} onClick={onClick} disabled={disabled}>{children}</button>;
}

function Modal({ title, onClose, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 200 }}
         onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", padding: "24px 20px 32px", width: "100%", maxWidth: 620, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h3 style={{ fontSize: 17, fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: "#f0f0f0", border: "none", borderRadius: 20, padding: "6px 14px", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function KpiCard({ label, value, sub, color }) {
  return (
    <div style={{ background: "#f7f8fa", borderRadius: 12, padding: "14px 16px" }}>
      <div style={{ fontSize: 11, color: "#888", marginBottom: 6, fontWeight: 500, textTransform: "uppercase", letterSpacing: ".04em" }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: color || "#185FA5", lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 11, color: "#888", marginTop: 5 }}>{sub}</div>
    </div>
  );
}

// ─── DASHBOARD ─────────────────────────────────────────────────────────────
function Dashboard({ projekte, onSelectProjekt }) {
  const isMobile = useIsMobile();
  const stats = useMemo(() => ({
    budget:     projekte.reduce((s, p) => s + p.budget, 0),
    istKosten:  projekte.reduce((s, p) => s + p.istKosten, 0),
    istStunden: projekte.reduce((s, p) => s + p.istStunden, 0),
    montiert:   projekte.reduce((s, p) => s + p.leuchtenMontiert, 0),
    gesamt:     projekte.reduce((s, p) => s + p.leuchtenGesamt, 0),
  }), [projekte]);

  const kritisch = projekte.filter(p => ampelStatus(p) === "red");

  return (
    <div>
      {kritisch.length > 0 && (
        <div style={{ background: "#FCEBEB", border: "1px solid #F7C1C1", borderRadius: 12, padding: "12px 16px", marginBottom: 16, fontSize: 13, color: "#791F1F", display: "flex", alignItems: "flex-start", gap: 8 }}>
          <span style={{ fontSize: 18, flexShrink: 0 }}>⚠️</span>
          <div><strong>{kritisch.length} Projekt{kritisch.length > 1 ? "e" : ""} kritisch:</strong><br />{kritisch.map(p => p.name).join(", ")}</div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4,1fr)", gap: 10, marginBottom: 20 }}>
        <KpiCard label="Gesamtbudget"    value={fmtEur(stats.budget)}     sub={`${fmtEur(stats.istKosten)} verbraucht`} color="#185FA5" />
        <KpiCard label="Stunden"         value={fmt(stats.istStunden)+" h"} sub={`Soll: ${fmt(projekte.reduce((s,p)=>s+p.sollStunden,0))} h`} color="#3B6D11" />
        <KpiCard label="Leuchten"        value={fmt(stats.montiert)}       sub={`von ${fmt(stats.gesamt)} (${pct(stats.montiert,stats.gesamt)}%)`} color="#185FA5" />
        <KpiCard label="Aktive Projekte" value={projekte.length}           sub={`${kritisch.length} kritisch`} color="#BA7517" />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {projekte.map(p => {
          const st = ampelStatus(p);
          const c  = COLORS[st];
          const prognose = p.leuchtenMontiert > 0 ? Math.round((p.istKosten / p.leuchtenMontiert) * p.leuchtenGesamt) : p.istKosten;
          return (
            <div key={p.id} onClick={() => onSelectProjekt(p.id)}
              style={{ background: "#fff", border: `0.5px solid ${c.border}`, borderLeft: `4px solid ${c.border}`, borderRadius: 12, padding: 16, cursor: "pointer", WebkitTapHighlightColor: "transparent" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 2 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: "#888" }}>{p.nummer} · {p.ort}</div>
                  <div style={{ fontSize: 12, color: "#888" }}>ML: {p.montageleiter}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, marginLeft: 10 }}>
                  <Ampel status={st} size={28} />
                  <Badge status={st} />
                </div>
              </div>
              <BalkenRow label="Budget"          ist={p.istKosten}       soll={p.sollKosten}    einheit=" €" />
              <BalkenRow label="Stunden"         ist={p.istStunden}      soll={p.sollStunden}   einheit=" h" />
              <BalkenRow label="Leuchten"        ist={p.leuchtenMontiert} soll={p.leuchtenGesamt} />
              <BalkenRow label="Leistung/Woche"  ist={p.leistungIst}     soll={p.leistungSoll}  einheit=" Stk." invertiert />
              <div style={{ marginTop: 10, padding: "8px 12px", background: c.bg, borderRadius: 8, fontSize: 12, color: c.text, fontWeight: 500 }}>
                {st === "green"  && "✓ Projekt läuft planmäßig"}
                {st === "yellow" && `⚠ Gefährdet – Prognose: ${fmtEur(prognose)}`}
                {st === "red"    && `✗ Kritisch – Prognose: ${fmtEur(prognose)} (Budget: ${fmtEur(p.budget)})`}
              </div>
              <div style={{ textAlign: "right", marginTop: 8, fontSize: 12, color: "#185FA5", fontWeight: 500 }}>Detail ansehen →</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── PROJEKTE LISTE ────────────────────────────────────────────────────────
function Projekte({ projekte, onAdd, onSelect }) {
  const isMobile = useIsMobile();
  const [filter, setFilter]     = useState("alle");
  const [showForm, setShowForm] = useState(false);
  const emptyForm = { name:"", nummer:"", kunde:"", ort:"", budget:"", sollStunden:"", leuchtenGesamt:"", montageleiter:"", startDatum:"", endeDatum:"" };
  const [form, setForm] = useState(emptyForm);

  const gefiltert = projekte.filter(p => filter === "alle" || ampelStatus(p) === filter);

  function handleAdd() {
    onAdd({ ...form, id: Date.now(), budget:+form.budget, sollKosten:+form.budget, istKosten:0, sollStunden:+form.sollStunden, istStunden:0, leuchtenGesamt:+form.leuchtenGesamt, leuchtenMontiert:0, leistungSoll:100, leistungIst:0, reisekostenSoll:0, reisekostenIst:0, taggelder:0, sonstigeKosten:0, mitarbeiter:[], berichte:[] });
    setShowForm(false); setForm(emptyForm);
  }

  return (
    <div>
      {/* Filter-Pills */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
        {[["alle","Alle"],["red","🔴 Kritisch"],["yellow","🟡 Gefährdet"],["green","🟢 Im Plan"]].map(([f,l]) => (
          <button key={f} onClick={() => setFilter(f)}
            style={{ padding: "8px 14px", borderRadius: 20, border: "1.5px solid #ddd", background: filter===f ? "#185FA5":"#f5f5f5", color: filter===f ? "#fff":"#555", fontSize: 13, cursor: "pointer", fontWeight: 500 }}>
            {l}
          </button>
        ))}
      </div>

      {/* Karten-Layout (Mobile) / Tabelle (Desktop) */}
      {isMobile ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {gefiltert.map(p => {
            const st = ampelStatus(p);
            const c  = COLORS[st];
            return (
              <div key={p.id} onClick={() => onSelect(p.id)}
                style={{ background:"#fff", border:`0.5px solid ${c.border}`, borderLeft:`4px solid ${c.border}`, borderRadius:12, padding:16, cursor:"pointer" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
                  <div>
                    <div style={{ fontSize:15, fontWeight:700 }}>{p.name}</div>
                    <div style={{ fontSize:12, color:"#888" }}>{p.nummer} · {p.kunde}</div>
                  </div>
                  <Badge status={st} />
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, fontSize:12 }}>
                  <div><span style={{ color:"#888" }}>Budget: </span><strong>{fmtEur(p.istKosten)}</strong></div>
                  <div><span style={{ color:"#888" }}>Stunden: </span><strong>{fmt(p.istStunden)} h</strong></div>
                  <div><span style={{ color:"#888" }}>Leuchten: </span><strong>{fmt(p.leuchtenMontiert)}/{fmt(p.leuchtenGesamt)}</strong></div>
                  <div><span style={{ color:"#888" }}>Leistung: </span><strong style={{ color: p.leistungIst<90?"#BA7517":"#3B6D11" }}>{p.leistungIst} Stk./Wo</strong></div>
                </div>
                <div style={{ textAlign:"right", marginTop:8, fontSize:12, color:"#185FA5", fontWeight:500 }}>Detail →</div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ background:"#fff", borderRadius:12, border:"1px solid #eee", overflow:"hidden" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
            <thead>
              <tr style={{ background:"#f7f8fa" }}>
                {["Status","Projekt","Nummer","Kunde","Budget","Stunden","Leuchten","Leistung/Wo",""].map(h => (
                  <th key={h} style={{ padding:"10px 14px", textAlign:"left", fontWeight:600, fontSize:11, color:"#888", textTransform:"uppercase", letterSpacing:".04em", borderBottom:"1px solid #eee" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {gefiltert.map(p => {
                const st = ampelStatus(p);
                return (
                  <tr key={p.id} style={{ borderBottom:"1px solid #f0f0f0", cursor:"pointer" }}
                    onMouseEnter={e=>e.currentTarget.style.background="#fafafa"} onMouseLeave={e=>e.currentTarget.style.background=""}>
                    <td style={{ padding:"12px 14px" }}><Badge status={st} /></td>
                    <td style={{ padding:"12px 14px", fontWeight:500 }}>{p.name}<div style={{ fontSize:11,color:"#888" }}>{p.ort} · {p.montageleiter}</div></td>
                    <td style={{ padding:"12px 14px", color:"#888", fontSize:12 }}>{p.nummer}</td>
                    <td style={{ padding:"12px 14px", fontSize:12 }}>{p.kunde}</td>
                    <td style={{ padding:"12px 14px" }}>{fmtEur(p.istKosten)}<div style={{ fontSize:11,color:"#888" }}>von {fmtEur(p.budget)}</div></td>
                    <td style={{ padding:"12px 14px" }}>{fmt(p.istStunden)} h<div style={{ fontSize:11,color:"#888" }}>Soll: {fmt(p.sollStunden)} h</div></td>
                    <td style={{ padding:"12px 14px" }}>{fmt(p.leuchtenMontiert)}<div style={{ fontSize:11,color:"#888" }}>von {fmt(p.leuchtenGesamt)}</div></td>
                    <td style={{ padding:"12px 14px", fontWeight:500, color:p.leistungIst<90?"#BA7517":"#3B6D11" }}>{p.leistungIst} Stk.</td>
                    <td style={{ padding:"12px 14px" }}><Btn variant="ghost" onClick={() => onSelect(p.id)}>Detail →</Btn></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ marginTop: 16 }}>
        <Btn full onClick={() => setShowForm(true)}>+ Projekt anlegen</Btn>
      </div>

      {showForm && (
        <Modal title="Neues Projekt anlegen" onClose={() => setShowForm(false)}>
          <Input label="Projektname *"        value={form.name}           onChange={v=>setForm(f=>({...f,name:v}))} />
          <Input label="Projektnummer *"      value={form.nummer}         onChange={v=>setForm(f=>({...f,nummer:v}))} />
          <Input label="Kunde"                value={form.kunde}          onChange={v=>setForm(f=>({...f,kunde:v}))} />
          <Input label="Ort / Adresse"        value={form.ort}            onChange={v=>setForm(f=>({...f,ort:v}))} />
          <Input label="Montagebudget (€) *"  type="number" value={form.budget}        onChange={v=>setForm(f=>({...f,budget:v}))} />
          <Input label="Geplante Stunden *"   type="number" value={form.sollStunden}   onChange={v=>setForm(f=>({...f,sollStunden:v}))} />
          <Input label="Leuchten gesamt *"    type="number" value={form.leuchtenGesamt} onChange={v=>setForm(f=>({...f,leuchtenGesamt:v}))} />
          <Input label="Montageleiter"        value={form.montageleiter}  onChange={v=>setForm(f=>({...f,montageleiter:v}))} />
          <Input label="Startdatum"  type="date" value={form.startDatum} onChange={v=>setForm(f=>({...f,startDatum:v}))} />
          <Input label="Enddatum"    type="date" value={form.endeDatum}   onChange={v=>setForm(f=>({...f,endeDatum:v}))} />
          <div style={{ display:"flex", gap:10, marginTop:8 }}>
            <Btn variant="secondary" full onClick={() => setShowForm(false)}>Abbrechen</Btn>
            <Btn full onClick={handleAdd} disabled={!form.name||!form.nummer||!form.budget}>Anlegen</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── PROJEKT DETAIL ────────────────────────────────────────────────────────
function ProjektDetail({ projekt, onBack, onUpdate }) {
  const isMobile = useIsMobile();
  const [tab, setTab]             = useState("controlling");
  const [neuerBericht, setNB]     = useState({ text:"", leuchten:"" });
  const [neueStunden, setNS]      = useState("");
  const [neueLeucht,  setNL]      = useState("");
  const [neueKosten,  setNK]      = useState("");
  const st = ampelStatus(projekt);

  function bucheBericht() {
    if (!neuerBericht.text) return;
    onUpdate({ ...projekt,
      berichte: [...projekt.berichte, { datum: new Date().toISOString().slice(0,10), autor:"M. Huber", text:neuerBericht.text, leuchten:+neuerBericht.leuchten||0 }],
      leuchtenMontiert: projekt.leuchtenMontiert + (+neuerBericht.leuchten||0),
    });
    setNB({ text:"", leuchten:"" });
  }

  function bucheIst() {
    onUpdate({ ...projekt,
      istStunden:      projekt.istStunden      + (+neueStunden||0),
      leuchtenMontiert:projekt.leuchtenMontiert + (+neueLeucht||0),
      istKosten:       projekt.istKosten       + (+neueKosten||0),
    });
    setNS(""); setNL(""); setNK("");
  }

  const prognose   = projekt.leuchtenMontiert > 0 ? Math.round((projekt.istKosten/projekt.leuchtenMontiert)*projekt.leuchtenGesamt) : projekt.istKosten;
  const restBudget = projekt.budget - projekt.istKosten;
  const restLeuchten = projekt.leuchtenGesamt - projekt.leuchtenMontiert;
  const tabs = [["controlling","📊 Soll/Ist"],["buchen","✏️ Buchen"],["berichte","📝 Berichte"]];

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom:16 }}>
        <button onClick={onBack} style={{ background:"none", border:"none", color:"#185FA5", fontSize:14, fontWeight:600, cursor:"pointer", padding:"0 0 8px", display:"flex", alignItems:"center", gap:4 }}>← Zurück</button>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
          <div>
            <h2 style={{ fontSize: isMobile?17:20, fontWeight:700, margin:0 }}>{projekt.name}</h2>
            <div style={{ fontSize:12, color:"#888", marginTop:2 }}>{projekt.nummer} · {projekt.kunde} · {projekt.ort}</div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <Ampel status={st} size={28} />
            <Badge status={st} />
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display:"grid", gridTemplateColumns:isMobile?"1fr 1fr":"repeat(4,1fr)", gap:10, marginBottom:16 }}>
        <KpiCard label="Budget"          value={fmtEur(projekt.budget)}  sub={`${fmtEur(projekt.istKosten)} verbraucht`} color="#185FA5" />
        <KpiCard label="Restbudget"      value={fmtEur(restBudget)}       sub={restBudget<0?"Überschritten!":"verfügbar"} color={restBudget<0?"#E24B4A":"#3B6D11"} />
        <KpiCard label="Offene Leuchten" value={fmt(restLeuchten)}        sub={`von ${fmt(projekt.leuchtenGesamt)}`} color="#185FA5" />
        <KpiCard label="Prognose"        value={fmtEur(prognose)}         sub={prognose>projekt.budget?"⚠ Überschreitung!":"Im Plan"} color={prognose>projekt.budget?"#E24B4A":"#3B6D11"} />
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", gap:0, borderBottom:"1.5px solid #eee", marginBottom:18, overflowX:"auto" }}>
        {tabs.map(([id,label]) => (
          <button key={id} onClick={() => setTab(id)}
            style={{ padding:"10px 16px", border:"none", background:"none", borderBottom: tab===id?"2.5px solid #185FA5":"2.5px solid transparent", color:tab===id?"#185FA5":"#888", fontWeight:tab===id?700:400, cursor:"pointer", fontSize:14, whiteSpace:"nowrap" }}>
            {label}
          </button>
        ))}
      </div>

      {tab === "controlling" && (
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          <div style={{ background:"#fff", border:"1px solid #eee", borderRadius:12, padding:18 }}>
            <div style={{ fontWeight:700, fontSize:15, marginBottom:14 }}>Soll / Ist Vergleich</div>
            <BalkenRow label="Budget (€)"        ist={projekt.istKosten}        soll={projekt.sollKosten}    einheit=" €" />
            <BalkenRow label="Stunden (h)"       ist={projekt.istStunden}       soll={projekt.sollStunden}   einheit=" h" />
            <BalkenRow label="Leuchten montiert" ist={projekt.leuchtenMontiert} soll={projekt.leuchtenGesamt} />
            <BalkenRow label="Leistung/Woche"    ist={projekt.leistungIst}      soll={projekt.leistungSoll}  einheit=" Stk." invertiert />
            <BalkenRow label="Reisekosten (€)"   ist={projekt.reisekostenIst}   soll={projekt.reisekostenSoll} einheit=" €" />
          </div>
          <div style={{ background:"#fff", border:"1px solid #eee", borderRadius:12, padding:18 }}>
            <div style={{ fontWeight:700, fontSize:15, marginBottom:14 }}>Kostenaufschlüsselung</div>
            {[
              ["Lohnkosten",      Math.max(0, projekt.istKosten - projekt.reisekostenIst - projekt.taggelder - projekt.sonstigeKosten)],
              ["Reisekosten",     projekt.reisekostenIst],
              ["Taggelder",       projekt.taggelder],
              ["Sonstige Kosten", projekt.sonstigeKosten],
            ].map(([l,v]) => (
              <div key={l} style={{ display:"flex", justifyContent:"space-between", padding:"10px 0", borderBottom:"1px solid #f0f0f0", fontSize:14 }}>
                <span style={{ color:"#555" }}>{l}</span><span style={{ fontWeight:600 }}>{fmtEur(v)}</span>
              </div>
            ))}
            <div style={{ display:"flex", justifyContent:"space-between", padding:"12px 0", fontSize:15, fontWeight:700 }}>
              <span>Gesamt Ist-Kosten</span>
              <span style={{ color:projekt.istKosten>projekt.budget?"#E24B4A":"#3B6D11" }}>{fmtEur(projekt.istKosten)}</span>
            </div>
            <div style={{ marginTop:10, padding:"10px 14px", background:"#f7f8fa", borderRadius:8, fontSize:13 }}>
              <div style={{ fontWeight:600, marginBottom:6 }}>Mitarbeiter</div>
              {projekt.mitarbeiter.map(m => <div key={m} style={{ color:"#555", marginTop:3 }}>• {m}</div>)}
            </div>
          </div>
        </div>
      )}

      {tab === "buchen" && (
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          <div style={{ background:"#fff", border:"1px solid #eee", borderRadius:12, padding:18 }}>
            <div style={{ fontWeight:700, fontSize:15, marginBottom:14 }}>Ist-Werte buchen</div>
            <Input label="Zusätzliche Stunden (h)" type="number" value={neueStunden} onChange={setNS} placeholder="z.B. 8" />
            <Input label="Montierte Leuchten"       type="number" value={neueLeucht}  onChange={setNL} placeholder="z.B. 12" />
            <Input label="Zusätzliche Kosten (€)"   type="number" value={neueKosten}  onChange={setNK} placeholder="z.B. 450" />
            <Btn full onClick={bucheIst}>Ist-Werte buchen</Btn>
          </div>
          <div style={{ background:"#fff", border:"1px solid #eee", borderRadius:12, padding:18 }}>
            <div style={{ fontWeight:700, fontSize:15, marginBottom:14 }}>Wochenplanung</div>
            <Input label="Geplante Leuchten/Woche" type="number" value={String(projekt.leistungSoll)} onChange={v=>onUpdate({...projekt,leistungSoll:+v})} />
            <div style={{ padding:"10px 14px", background:"#f7f8fa", borderRadius:8, fontSize:13 }}>
              <div style={{ color:"#888" }}>Start: {projekt.startDatum||"–"}</div>
              <div style={{ color:"#888", marginTop:3 }}>Ende: {projekt.endeDatum||"–"}</div>
            </div>
          </div>
        </div>
      )}

      {tab === "berichte" && (
        <div>
          <div style={{ background:"#fff", border:"1px solid #eee", borderRadius:12, padding:18, marginBottom:14 }}>
            <div style={{ fontWeight:700, fontSize:15, marginBottom:14 }}>Neuer Tagesbericht</div>
            <div style={{ marginBottom:14 }}>
              <label style={{ display:"block", fontSize:13, fontWeight:500, color:"#555", marginBottom:5 }}>Bericht *</label>
              <textarea value={neuerBericht.text} onChange={e=>setNB(b=>({...b,text:e.target.value}))} placeholder="Was wurde heute gemacht?" rows={4}
                style={{ width:"100%", padding:"11px 14px", border:"1.5px solid #ddd", borderRadius:10, fontSize:15, background:"#fafafa", resize:"vertical", boxSizing:"border-box" }} />
            </div>
            <Input label="Leuchten heute" type="number" value={neuerBericht.leuchten} onChange={v=>setNB(b=>({...b,leuchten:v}))} placeholder="Anzahl" />
            <Btn full onClick={bucheBericht}>Bericht speichern</Btn>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {projekt.berichte.length === 0 && <div style={{ color:"#aaa", fontSize:14, textAlign:"center", padding:24 }}>Noch keine Berichte.</div>}
            {[...projekt.berichte].reverse().map((b,i) => (
              <div key={i} style={{ background:"#fff", border:"1px solid #eee", borderRadius:12, padding:16 }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                  <span style={{ fontSize:13, fontWeight:700, color:"#185FA5" }}>{b.autor}</span>
                  <span style={{ fontSize:12, color:"#aaa" }}>{b.datum}</span>
                </div>
                <div style={{ fontSize:14, color:"#333", marginBottom:8 }}>{b.text}</div>
                {b.leuchten > 0 && <span style={{ fontSize:12, background:"#EAF3DE", color:"#3B6D11", padding:"4px 12px", borderRadius:20, fontWeight:600 }}>+{b.leuchten} Leuchten</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ZEITERFASSUNG ─────────────────────────────────────────────────────────
function Zeiterfassung({ zeiten, onAdd, mitarbeiter }) {
  const isMobile = useIsMobile();
  const [showForm, setShowForm] = useState(false);
  const emptyForm = { mitarbeiter:"", datum:new Date().toISOString().slice(0,10), projekt:"", abfahrt:"", ankunftBaustelle:"", arbeitsbeginn:"", pause:"30", arbeitsende:"", rueckfahrt:"", ankunftHotel:"" };
  const [form, setForm] = useState(emptyForm);

  function berechne(z) {
    const reise  = zeitDiff(z.abfahrt, z.ankunftBaustelle) + zeitDiff(z.rueckfahrt, z.ankunftHotel);
    const gesamt = zeitDiff(z.arbeitsbeginn, z.arbeitsende);
    const pause  = +z.pause || 0;
    const arbeit = Math.max(0, gesamt - pause);
    return { reise, arbeit, pause };
  }

  return (
    <div>
      <div style={{ marginBottom:16 }}>
        <Btn full onClick={() => setShowForm(true)}>+ Zeit erfassen</Btn>
      </div>

      {isMobile ? (
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {zeiten.map(z => {
            const b = berechne(z);
            return (
              <div key={z.id} style={{ background:"#fff", border:"1px solid #eee", borderRadius:12, padding:16 }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
                  <div><div style={{ fontWeight:700, fontSize:15 }}>{z.mitarbeiter}</div><div style={{ fontSize:12, color:"#888" }}>{z.datum} · {z.projekt}</div></div>
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, fontSize:12 }}>
                  <div style={{ background:"#EBF3FC", borderRadius:8, padding:"8px 10px", textAlign:"center" }}>
                    <div style={{ color:"#888", marginBottom:2 }}>Arbeitszeit</div>
                    <div style={{ fontWeight:700, color:"#185FA5", fontSize:14 }}>{minToH(b.arbeit)}</div>
                  </div>
                  <div style={{ background:"#FAEEDA", borderRadius:8, padding:"8px 10px", textAlign:"center" }}>
                    <div style={{ color:"#888", marginBottom:2 }}>Reise</div>
                    <div style={{ fontWeight:700, color:"#BA7517", fontSize:14 }}>{minToH(b.reise)}</div>
                  </div>
                  <div style={{ background:"#f7f8fa", borderRadius:8, padding:"8px 10px", textAlign:"center" }}>
                    <div style={{ color:"#888", marginBottom:2 }}>Pause</div>
                    <div style={{ fontWeight:700, fontSize:14 }}>{b.pause} min</div>
                  </div>
                </div>
                <div style={{ fontSize:12, color:"#888", marginTop:8 }}>
                  Abfahrt: {z.abfahrt} · Ankunft BS: {z.ankunftBaustelle} · Ende: {z.arbeitsende}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ background:"#fff", borderRadius:12, border:"1px solid #eee", overflow:"hidden" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
            <thead>
              <tr style={{ background:"#f7f8fa" }}>
                {["Datum","Mitarbeiter","Projekt","Abfahrt","Ankunft BS","Arbeitszeit","Reisezeit","Pause"].map(h => (
                  <th key={h} style={{ padding:"10px 14px", textAlign:"left", fontWeight:600, fontSize:11, color:"#888", textTransform:"uppercase", letterSpacing:".04em", borderBottom:"1px solid #eee" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {zeiten.map(z => {
                const b = berechne(z);
                return (
                  <tr key={z.id} style={{ borderBottom:"1px solid #f0f0f0" }}>
                    <td style={{ padding:"12px 14px" }}>{z.datum}</td>
                    <td style={{ padding:"12px 14px", fontWeight:500 }}>{z.mitarbeiter}</td>
                    <td style={{ padding:"12px 14px", color:"#888", fontSize:12 }}>{z.projekt}</td>
                    <td style={{ padding:"12px 14px" }}>{z.abfahrt}</td>
                    <td style={{ padding:"12px 14px" }}>{z.ankunftBaustelle}</td>
                    <td style={{ padding:"12px 14px", fontWeight:500, color:"#185FA5" }}>{minToH(b.arbeit)}</td>
                    <td style={{ padding:"12px 14px", color:"#BA7517" }}>{minToH(b.reise)}</td>
                    <td style={{ padding:"12px 14px", color:"#888" }}>{b.pause} min</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <Modal title="Arbeitszeit erfassen" onClose={() => setShowForm(false)}>
          <div style={{ marginBottom:14 }}>
            <label style={{ display:"block", fontSize:13, fontWeight:500, color:"#555", marginBottom:5 }}>Mitarbeiter</label>
            <select value={form.mitarbeiter} onChange={e=>setForm(f=>({...f,mitarbeiter:e.target.value}))}
              style={{ width:"100%", padding:"11px 14px", border:"1.5px solid #ddd", borderRadius:10, fontSize:15, background:"#fafafa", WebkitAppearance:"none" }}>
              <option value="">– auswählen –</option>
              {mitarbeiter.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}
            </select>
          </div>
          <Input label="Datum"                type="date" value={form.datum}            onChange={v=>setForm(f=>({...f,datum:v}))} />
          <Input label="Projekt-Nr."                      value={form.projekt}           onChange={v=>setForm(f=>({...f,projekt:v}))} placeholder="z.B. DE-2024-07" />
          <Input label="Abfahrt"              type="time" value={form.abfahrt}           onChange={v=>setForm(f=>({...f,abfahrt:v}))} />
          <Input label="Ankunft Baustelle"    type="time" value={form.ankunftBaustelle}  onChange={v=>setForm(f=>({...f,ankunftBaustelle:v}))} />
          <Input label="Arbeitsbeginn"        type="time" value={form.arbeitsbeginn}      onChange={v=>setForm(f=>({...f,arbeitsbeginn:v}))} />
          <Input label="Pause (Minuten)"      type="number" value={form.pause}           onChange={v=>setForm(f=>({...f,pause:v}))} />
          <Input label="Arbeitsende"          type="time" value={form.arbeitsende}        onChange={v=>setForm(f=>({...f,arbeitsende:v}))} />
          <Input label="Rückfahrt"            type="time" value={form.rueckfahrt}         onChange={v=>setForm(f=>({...f,rueckfahrt:v}))} />
          <Input label="Ankunft Hotel/Firma"  type="time" value={form.ankunftHotel}       onChange={v=>setForm(f=>({...f,ankunftHotel:v}))} />
          <div style={{ display:"flex", gap:10, marginTop:4 }}>
            <Btn variant="secondary" full onClick={() => setShowForm(false)}>Abbrechen</Btn>
            <Btn full onClick={() => { onAdd({...form,id:Date.now(),pause:+form.pause||0}); setShowForm(false); setForm(emptyForm); }}>Buchen</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── AUSWERTUNGEN ──────────────────────────────────────────────────────────
function Auswertungen({ projekte }) {
  const sections = [
    { title:"Budgetüberschreitungen",          items:projekte.filter(p=>p.istKosten>p.budget),          render:p=>`${p.name}: ${fmtEur(p.istKosten)} / ${fmtEur(p.budget)}`, color:"#FCEBEB", tc:"#791F1F" },
    { title:"Schlechte Leistung (< 90% Soll)", items:projekte.filter(p=>p.leistungIst<90),              render:p=>`${p.name}: ${p.leistungIst} / ${p.leistungSoll} Stk./Wo`,   color:"#FAEEDA", tc:"#633806" },
    { title:"Erhöhte Reisekosten",             items:projekte.filter(p=>p.reisekostenIst>p.reisekostenSoll), render:p=>`${p.name}: ${fmtEur(p.reisekostenIst)} (Soll: ${fmtEur(p.reisekostenSoll)})`, color:"#FAEEDA", tc:"#633806" },
    { title:"Restbudget je Projekt",            items:projekte,                                          render:p=>`${p.name}: ${fmtEur(p.budget-p.istKosten)}`,               color:"#EAF3DE", tc:"#3B6D11" },
  ];

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
      {sections.map(({ title, items, render, color, tc }) => (
        <div key={title} style={{ background:"#fff", border:"1px solid #eee", borderRadius:12, padding:18 }}>
          <div style={{ fontWeight:700, fontSize:15, marginBottom:12 }}>{title}</div>
          {items.length === 0 && <div style={{ color:"#aaa", fontSize:13 }}>Keine Einträge.</div>}
          {items.map(p => (
            <div key={p.id} style={{ background:color, color:tc, borderRadius:8, padding:"10px 14px", marginBottom:6, fontSize:13, fontWeight:500 }}>{render(p)}</div>
          ))}
        </div>
      ))}

      <div style={{ background:"#fff", border:"1px solid #eee", borderRadius:12, padding:18 }}>
        <div style={{ fontWeight:700, fontSize:15, marginBottom:12 }}>Prognose – Wird das Budget reichen?</div>
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {projekte.map(p => {
            const prognose = p.leuchtenMontiert>0 ? Math.round((p.istKosten/p.leuchtenMontiert)*p.leuchtenGesamt) : p.istKosten;
            const ok = prognose <= p.budget;
            return (
              <div key={p.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 0", borderBottom:"1px solid #f0f0f0" }}>
                <div>
                  <div style={{ fontSize:14, fontWeight:500 }}>{p.name}</div>
                  <div style={{ fontSize:12, color:"#888" }}>Budget: {fmtEur(p.budget)} · Prognose: {fmtEur(prognose)}</div>
                </div>
                <Badge status={ok?"green":"red"} label={ok?"Im Budget":"Überschreitung"} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── STAMMDATEN ────────────────────────────────────────────────────────────
function Stammdaten({ mitarbeiter, onAddMitarbeiter }) {
  const [showForm, setShowForm] = useState(false);
  const emptyForm = { name:"", rolle:"Monteur", stundensatz:"", taggelder:"26" };
  const [form, setForm] = useState(emptyForm);

  return (
    <div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))", gap:12, marginBottom:16 }}>
        {mitarbeiter.map(m => (
          <div key={m.id} style={{ background:"#fff", border:"1px solid #eee", borderRadius:12, padding:16 }}>
            <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:12 }}>
              <div style={{ width:44, height:44, borderRadius:"50%", background:"#E6F1FB", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, fontWeight:700, color:"#185FA5", flexShrink:0 }}>
                {m.name.split(" ").map(n=>n[0]).join("")}
              </div>
              <div>
                <div style={{ fontSize:15, fontWeight:700 }}>{m.name}</div>
                <div style={{ fontSize:12, color:"#888" }}>{m.rolle}</div>
              </div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, fontSize:13 }}>
              <div style={{ background:"#f7f8fa", borderRadius:8, padding:"8px 12px" }}>
                <div style={{ color:"#888", fontSize:11, marginBottom:2 }}>Stundensatz</div>
                <div style={{ fontWeight:700 }}>{fmtEur(m.stundensatz)}/h</div>
              </div>
              <div style={{ background:"#f7f8fa", borderRadius:8, padding:"8px 12px" }}>
                <div style={{ color:"#888", fontSize:11, marginBottom:2 }}>Taggeld</div>
                <div style={{ fontWeight:700 }}>{fmtEur(m.taggelder)}/Tag</div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <Btn full onClick={() => setShowForm(true)}>+ Mitarbeiter anlegen</Btn>

      {showForm && (
        <Modal title="Mitarbeiter anlegen" onClose={() => setShowForm(false)}>
          <Input label="Name" value={form.name} onChange={v=>setForm(f=>({...f,name:v}))} />
          <div style={{ marginBottom:14 }}>
            <label style={{ display:"block", fontSize:13, fontWeight:500, color:"#555", marginBottom:5 }}>Rolle</label>
            <select value={form.rolle} onChange={e=>setForm(f=>({...f,rolle:e.target.value}))}
              style={{ width:"100%", padding:"11px 14px", border:"1.5px solid #ddd", borderRadius:10, fontSize:15, background:"#fafafa", WebkitAppearance:"none" }}>
              <option>Monteur</option><option>Montageleiter</option><option>Administrator</option>
            </select>
          </div>
          <Input label="Stundensatz (€/h)" type="number" value={form.stundensatz} onChange={v=>setForm(f=>({...f,stundensatz:v}))} />
          <Input label="Taggeld (€/Tag)"   type="number" value={form.taggelder}   onChange={v=>setForm(f=>({...f,taggelder:v}))} />
          <div style={{ display:"flex", gap:10, marginTop:4 }}>
            <Btn variant="secondary" full onClick={() => setShowForm(false)}>Abbrechen</Btn>
            <Btn full onClick={() => { onAddMitarbeiter({...form,id:Date.now(),stundensatz:+form.stundensatz,taggelder:+form.taggelder}); setShowForm(false); setForm(emptyForm); }} disabled={!form.name||!form.stundensatz}>Anlegen</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── APP SHELL ─────────────────────────────────────────────────────────────
const NAV = [
  { id:"dashboard",    icon:"📊", label:"Dashboard"   },
  { id:"projekte",     icon:"📁", label:"Projekte"    },
  { id:"zeiterfassung",icon:"⏱", label:"Zeiten"      },
  { id:"auswertungen", icon:"📈", label:"Auswertung"  },
  { id:"stammdaten",   icon:"👥", label:"Mitarbeiter" },
];

export default function App() {
  const isMobile = useIsMobile();
  const [seite,      setSeite]      = useState("dashboard");
  const [projekte,   setProjekte]   = useState(initProjekte);
  const [mitarbeiter,setMitarbeiter]= useState(initMitarbeiter);
  const [zeiten,     setZeiten]     = useState(initZeiten);
  const [detailId,   setDetailId]   = useState(null);

  const kritisch     = projekte.filter(p => ampelStatus(p) === "red").length;
  const detailProjekt= projekte.find(p => p.id === detailId);

  function updateProjekt(updated) { setProjekte(ps => ps.map(p => p.id === updated.id ? updated : p)); }
  function navTo(id) { setSeite(id); setDetailId(null); }

  const pageTitle = { dashboard:"Dashboard", projekte:"Projekte", zeiterfassung:"Zeiterfassung", auswertungen:"Auswertungen", stammdaten:"Mitarbeiter" }[seite];

  return (
    <div style={{ display:"flex", flexDirection: isMobile ? "column" : "row", height:"100vh", fontFamily:"system-ui,-apple-system,sans-serif", background:"#f4f5f7", overflow:"hidden" }}>

      {/* ── DESKTOP SIDEBAR ── */}
      {!isMobile && (
        <div style={{ width:220, background:"#fff", borderRight:"1px solid #eee", display:"flex", flexDirection:"column", flexShrink:0 }}>
          <div style={{ padding:"20px 20px 16px", borderBottom:"1px solid #f0f0f0" }}>
            <div style={{ fontSize:15, fontWeight:700, color:"#185FA5", letterSpacing:"-.02em" }}>MontageControl</div>
            <div style={{ fontSize:11, color:"#aaa", marginTop:2 }}>Controlling-App v1.0</div>
          </div>
          {kritisch > 0 && (
            <div style={{ margin:"10px 12px 0", padding:"7px 12px", background:"#FCEBEB", borderRadius:8, fontSize:12, color:"#791F1F", fontWeight:500 }}>
              ⚠ {kritisch} Projekt{kritisch>1?"e":""} kritisch
            </div>
          )}
          <nav style={{ padding:"8px", flex:1 }}>
            {NAV.map(n => (
              <button key={n.id} onClick={() => navTo(n.id)}
                style={{ width:"100%", display:"flex", alignItems:"center", gap:10, padding:"10px 12px", borderRadius:8, border:"none", background:seite===n.id?"#EBF3FC":"transparent", color:seite===n.id?"#185FA5":"#555", fontWeight:seite===n.id?700:400, cursor:"pointer", fontSize:13, textAlign:"left", marginBottom:2 }}>
                <span>{n.icon}</span>{n.label}
              </button>
            ))}
          </nav>
          <div style={{ padding:"14px 16px", borderTop:"1px solid #f0f0f0" }}>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <div style={{ width:32, height:32, borderRadius:"50%", background:"#E6F1FB", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:700, color:"#185FA5" }}>MH</div>
              <div><div style={{ fontSize:12, fontWeight:600 }}>M. Huber</div><div style={{ fontSize:10, color:"#aaa" }}>Montageleiter</div></div>
            </div>
          </div>
        </div>
      )}

      {/* ── HAUPTBEREICH ── */}
      <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>

        {/* Topbar */}
        <div style={{ background:"#fff", borderBottom:"1px solid #eee", padding: isMobile?"12px 16px":"14px 28px", display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0 }}>
          <div>
            <h1 style={{ fontSize: isMobile?16:17, fontWeight:700, margin:0 }}>{detailProjekt ? detailProjekt.name : pageTitle}</h1>
            <div style={{ fontSize:11, color:"#aaa", marginTop:1 }}>{projekte.length} Projekte · {new Date().toLocaleDateString("de-DE")}</div>
          </div>
          <div style={{ display:"flex", gap:6 }}>
            {["🔴","🟡","🟢"].map((e,i) => {
              const counts = [kritisch, projekte.filter(p=>ampelStatus(p)==="yellow").length, projekte.filter(p=>ampelStatus(p)==="green").length];
              return <span key={i} style={{ fontSize:12, padding:"4px 8px", background:"#f5f5f5", borderRadius:20, color:"#555" }}>{e} {counts[i]}</span>;
            })}
          </div>
        </div>

        {/* Scrollbarer Content */}
        <div style={{ flex:1, overflowY:"auto", padding: isMobile?"16px":"24px 28px", paddingBottom: isMobile?"80px":"24px" }}>
          {seite==="dashboard"     && <Dashboard     projekte={projekte} onSelectProjekt={id=>{ setDetailId(id); setSeite("projekte"); }} />}
          {seite==="projekte"      && !detailProjekt && <Projekte      projekte={projekte} onAdd={p=>setProjekte(ps=>[...ps,p])} onSelect={id=>setDetailId(id)} />}
          {seite==="projekte"      &&  detailProjekt && <ProjektDetail projekt={detailProjekt} onBack={()=>setDetailId(null)} onUpdate={updateProjekt} />}
          {seite==="zeiterfassung" && <Zeiterfassung zeiten={zeiten} onAdd={z=>setZeiten(zs=>[z,...zs])} mitarbeiter={mitarbeiter} />}
          {seite==="auswertungen"  && <Auswertungen  projekte={projekte} />}
          {seite==="stammdaten"    && <Stammdaten     mitarbeiter={mitarbeiter} onAddMitarbeiter={m=>setMitarbeiter(ms=>[...ms,m])} />}
        </div>
      </div>

      {/* ── MOBILE BOTTOM NAV ── */}
      {isMobile && (
        <div style={{ position:"fixed", bottom:0, left:0, right:0, background:"#fff", borderTop:"1px solid #eee", display:"flex", zIndex:100, paddingBottom:"env(safe-area-inset-bottom)" }}>
          {NAV.map(n => (
            <button key={n.id} onClick={() => navTo(n.id)}
              style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"10px 4px 8px", border:"none", background:"none", cursor:"pointer", WebkitTapHighlightColor:"transparent", position:"relative" }}>
              {n.id==="dashboard" && kritisch>0 && (
                <div style={{ position:"absolute", top:6, right:"calc(50% - 14px)", width:16, height:16, background:"#E24B4A", borderRadius:"50%", fontSize:10, color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700 }}>{kritisch}</div>
              )}
              <span style={{ fontSize:22 }}>{n.icon}</span>
              <span style={{ fontSize:10, marginTop:2, fontWeight: seite===n.id?700:400, color: seite===n.id?"#185FA5":"#888" }}>{n.label}</span>
              {seite===n.id && <div style={{ position:"absolute", top:0, left:"20%", right:"20%", height:2.5, background:"#185FA5", borderRadius:2 }} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

