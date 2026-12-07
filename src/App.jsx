import React from "react";
import { PARTICIPANTS, GRAINE } from "./participants.js";

// --- Tirage au sort "figé" ---------------------------------------------
// Le tirage est calculé à partir de la liste + de la GRAINE.
// Même liste + même graine = même tirage, sur tous les téléphones.

// Générateur aléatoire reproductible à partir d'un texte
const seededRandom = (text) => {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const parsePeople = (text) =>
  text
    .split("\n")
    .map((line) => {
      const [name, household] = line.split(";");
      return { name: name?.trim(), household: household?.trim() || "" };
    })
    .filter((p) => p.name);

const computeDraw = (people, seed) => {
  const names = people.map((p) => p.name.toLowerCase());
  if (people.length < 2) return { error: "Il faut au moins 2 participants." };
  if (new Set(names).size !== names.length)
    return { error: "Deux participants ont le même nom : ajoute une initiale pour les distinguer." };

  const random = seededRandom(seed + "|" + people.map((p) => p.name + ";" + p.household).join("|"));
  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const allowed = (giver, receiver) =>
    giver.name !== receiver.name &&
    !(giver.household && giver.household === receiver.household);

  for (let attempts = 0; attempts < 20000; attempts++) {
    const receivers = shuffle(people);
    if (people.every((g, i) => allowed(g, receivers[i]))) {
      const draw = {};
      people.forEach((g, i) => (draw[g.name] = receivers[i].name));
      return { draw };
    }
  }
  return {
    error: "Impossible de faire un tirage valide : un foyer regroupe trop de monde par rapport au reste du groupe.",
  };
};

// --- Limite de consultations : 3 au TOTAL par appareil, tous prénoms confondus ---
const MAX_VIEWS = 3;
const VIEWS_KEY = `secret-santa:${GRAINE}:vues-total`;
const getViews = () => {
  try {
    return parseInt(localStorage.getItem(VIEWS_KEY) || "0", 10) || 0;
  } catch {
    return 0;
  }
};
const addView = () => {
  const n = getViews() + 1;
  try {
    localStorage.setItem(VIEWS_KEY, String(n));
  } catch {
    /* stockage indisponible : on laisse passer */
  }
  return n;
};

// --- Interface -----------------------------------------------------------
const card = {
  background: "white",
  padding: "24px",
  borderRadius: "12px",
  boxShadow: "0 1px 3px rgba(0,0,0,.08)",
};

const button = {
  background: "#c0392b",
  color: "white",
  border: "none",
  borderRadius: "8px",
  padding: "12px 20px",
  fontSize: "16px",
  cursor: "pointer",
};

export default function SecretSantaApp() {
  const people = React.useMemo(() => parsePeople(PARTICIPANTS), []);
  const { draw, error } = React.useMemo(() => computeDraw(people, GRAINE), [people]);
  const sortedNames = React.useMemo(
    () => people.map((p) => p.name).sort((a, b) => a.localeCompare(b, "fr")),
    [people]
  );

  const [selected, setSelected] = React.useState("");
  const [revealed, setRevealed] = React.useState(false);
  const [views, setViews] = React.useState(getViews);

  const choose = (name) => {
    setSelected(name);
    setRevealed(false);
    setViews(getViews());
  };

  const reveal = () => {
    const current = getViews();
    if (current >= MAX_VIEWS) {
      setViews(current);
      return;
    }
    const remaining = MAX_VIEWS - current - 1;
    const message =
      remaining === 0
        ? `⚠️ Attention : c'est ta DERNIÈRE consultation sur cet appareil.\n\nNote bien le nom, tu ne pourras plus rien consulter ensuite.\n\nAfficher le résultat de ${selected} ?`
        : `⚠️ Tu peux faire ${MAX_VIEWS} consultations au total sur cet appareil, tous prénoms confondus.\n\nAprès celle-ci, il t'en restera ${remaining}.\n\nAfficher le résultat de ${selected} ?`;
    if (!window.confirm(message)) return;
    setViews(addView());
    setRevealed(true);
  };

  const blocked = views >= MAX_VIEWS && !revealed;

  // Participants regroupés par foyer, pour la colonne de côté
  const households = React.useMemo(() => {
    const groups = {};
    people.forEach((p) => {
      const key = p.household || "Sans foyer";
      (groups[key] = groups[key] || []).push(p.name);
    });
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b, "fr", { numeric: true }));
  }, [people]);

  return (
    <div style={{ minHeight: "100vh", background: "#f1f5f9", padding: "30px 16px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
        <h1 style={{ textAlign: "center", marginBottom: "4px" }}>🎅 Secret Santa</h1>
        <h2 style={{ textAlign: "center", marginTop: 0, color: "#c0392b", fontWeight: 600 }}>
          🏡 Chez Toutoune
        </h2>
        <p style={{ textAlign: "center", color: "#475569" }}>
          Le tirage est fait : personne ne tombe sur soi-même ni sur quelqu'un de son foyer.
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "flex-start" }}>
          {/* Colonne principale : consultation secrète */}
          <div style={{ flex: "2 1 380px", minWidth: 0 }}>
            {error ? (
              <div style={{ ...card, color: "#c0392b", fontWeight: 600 }}>{error}</div>
            ) : (
              <div style={card}>
                <h2 style={{ marginTop: 0 }}>🤫 Consultation secrète</h2>
                <p>Choisis ton prénom :</p>
                <select
                  value={selected}
                  onChange={(e) => choose(e.target.value)}
                  style={{ width: "100%", padding: "12px", fontSize: "16px", borderRadius: "8px" }}
                >
                  <option value="">— Qui es-tu ? —</option>
                  {sortedNames.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>

                {selected && (
                  <div
                    style={{
                      marginTop: "20px",
                      border: "1px solid #e2e8f0",
                      padding: "20px",
                      borderRadius: "10px",
                      textAlign: "center",
                    }}
                  >
                    <h3 style={{ marginTop: 0 }}>Bonjour {selected} !</h3>
                    {blocked ? (
                      <div
                        style={{
                          background: "#fef2f2",
                          border: "1px solid #fca5a5",
                          color: "#991b1b",
                          borderRadius: "8px",
                          padding: "14px",
                        }}
                      >
                        <strong>⛔ Consultation bloquée</strong>
                        <p style={{ margin: "8px 0 0" }}>
                          Les {MAX_VIEWS} consultations autorisées sur cet appareil ont été utilisées.
                          En cas d'oubli, demande à l'organisateur.
                        </p>
                      </div>
                    ) : !revealed ? (
                      <>
                        <p>Vérifie que personne ne regarde ton écran…</p>
                        <p style={{ color: "#64748b", fontSize: "14px" }}>
                          Consultations restantes sur cet appareil : <strong>{MAX_VIEWS - views}</strong> / {MAX_VIEWS}
                        </p>
                        <button style={button} onClick={reveal}>
                          Découvrir à qui j'offre 🎁
                        </button>
                      </>
                    ) : (
                      <>
                        <p>🎁 Tu dois offrir un cadeau à :</p>
                        <h2 style={{ fontSize: "32px", color: "#c0392b", margin: "10px 0" }}>{draw[selected]}</h2>
                        <button
                          style={{ ...button, background: "#334155", fontSize: "14px", marginTop: "10px" }}
                          onClick={() => choose("")}
                        >
                          Masquer
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Colonne de côté : liste des participants */}
          <aside style={{ ...card, flex: "1 1 260px" }}>
            <h2 style={{ marginTop: 0 }}>👨‍👩‍👧‍👦 Participants ({people.length})</h2>
            {households.map(([household, names]) => (
              <div key={household} style={{ marginBottom: "14px" }}>
                <div style={{ fontWeight: 700, color: "#c0392b", fontSize: "14px", marginBottom: "4px" }}>
                  {household}
                </div>
                <div style={{ color: "#334155", lineHeight: 1.6 }}>{names.join(" · ")}</div>
              </div>
            ))}
          </aside>
        </div>
      </div>
    </div>
  );
}
