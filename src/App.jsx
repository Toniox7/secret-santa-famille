import React from "react";

// --- Encodage du tirage dans le lien -------------------------------------
// Le résultat de chaque personne est stocké DANS son lien (après le #).
// Pas de serveur, pas de base de données : le lien suffit.
// Le texte est légèrement brouillé pour ne pas être lisible d'un coup d'œil
// (ce n'est pas du chiffrement : c'est un jeu en famille, pas un coffre-fort).
const KEY = "HoHoHo-SecretSanta";

const scramble = (bytes) =>
  bytes.map((b, i) => b ^ KEY.charCodeAt(i % KEY.length));

const encode = (obj) => {
  const bytes = scramble([...new TextEncoder().encode(JSON.stringify(obj))]);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
};

const decode = (str) => {
  try {
    const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
    const bytes = scramble([...atob(b64)].map((c) => c.charCodeAt(0)));
    return JSON.parse(new TextDecoder().decode(new Uint8Array(bytes)));
  } catch {
    return null;
  }
};

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const card = {
  background: "white",
  padding: "20px",
  borderRadius: "12px",
  boxShadow: "0 1px 3px rgba(0,0,0,.08)",
};

const button = {
  background: "#c0392b",
  color: "white",
  border: "none",
  borderRadius: "8px",
  padding: "10px 18px",
  fontSize: "16px",
  cursor: "pointer",
};

// --- Page qu'ouvre chaque participant ------------------------------------
function RevealPage({ data }) {
  const [shown, setShown] = React.useState(false);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        boxSizing: "border-box",
      }}
    >
      <div style={{ ...card, maxWidth: "420px", width: "100%", textAlign: "center" }}>
        <div style={{ fontSize: "48px" }}>🎅</div>
        <h1 style={{ marginTop: 0 }}>Bonjour {data.g} !</h1>
        {!shown ? (
          <>
            <p>Vérifie que personne ne regarde ton écran…</p>
            <button style={button} onClick={() => setShown(true)}>
              Découvrir à qui j'offre 🎁
            </button>
          </>
        ) : (
          <>
            <p>🎁 Tu dois offrir un cadeau à :</p>
            <h2 style={{ fontSize: "32px", color: "#c0392b" }}>{data.r}</h2>
            <p style={{ color: "#64748b", fontSize: "14px" }}>
              Chut, c'est un secret !
            </p>
          </>
        )}
      </div>
    </div>
  );
}

// --- Page de l'organisateur ----------------------------------------------
function OrganizerPage() {
  const [participants, setParticipants] = React.useState(`Christian;Foyer1
Annette;Foyer1
Dany;Foyer2
Mémé;Foyer3`);
  const [results, setResults] = React.useState([]);
  const [error, setError] = React.useState("");
  const [copied, setCopied] = React.useState(null);

  const generate = () => {
    setError("");
    setResults([]);

    const people = participants
      .split("\n")
      .map((line) => {
        const [name, household] = line.split(";");
        return { name: name?.trim(), household: household?.trim() || "" };
      })
      .filter((p) => p.name);

    const names = people.map((p) => p.name.toLowerCase());
    if (new Set(names).size !== names.length) {
      setError("Deux participants ont le même nom : ajoute une initiale pour les distinguer.");
      return;
    }
    if (people.length < 2) {
      setError("Il faut au moins 2 participants.");
      return;
    }

    // Même foyer = interdit, sauf si le foyer n'est pas renseigné.
    const allowed = (giver, receiver) =>
      giver.name !== receiver.name &&
      !(giver.household && giver.household === receiver.household);

    let receivers = [];
    let valid = false;
    for (let attempts = 0; attempts < 5000 && !valid; attempts++) {
      receivers = shuffle(people);
      valid = people.every((g, i) => allowed(g, receivers[i]));
    }

    if (!valid) {
      setError(
        "Impossible de faire un tirage valide : un foyer regroupe trop de monde par rapport au reste du groupe."
      );
      return;
    }

    const base = window.location.origin + window.location.pathname;
    setResults(
      people.map((giver, i) => ({
        giver: giver.name,
        link: `${base}#${encode({ g: giver.name, r: receivers[i].name })}`,
      }))
    );
  };

  const copy = async (text, index) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(index);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      window.prompt("Copie ce lien :", text);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f1f5f9", padding: "30px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <h1>🎅 Secret Santa en famille</h1>
        <p>
          Tirage au sort sans tomber sur soi-même ni sur quelqu'un de son foyer.
          Chaque personne reçoit un lien personnel qui lui révèle son destinataire.
        </p>

        <div style={card}>
          <h2 style={{ marginTop: 0 }}>Participants</h2>
          <p>
            Une ligne par personne, format <code>Nom;Foyer</code>. Le foyer est facultatif.
          </p>
          <textarea
            value={participants}
            onChange={(e) => setParticipants(e.target.value)}
            style={{ width: "100%", height: "220px", boxSizing: "border-box", fontSize: "15px", padding: "10px" }}
          />
          <div style={{ marginTop: "12px" }}>
            <button style={button} onClick={generate}>
              Générer le tirage
            </button>
          </div>
          {error && <p style={{ color: "#c0392b", fontWeight: 600 }}>{error}</p>}
        </div>

        {results.length > 0 && (
          <div style={{ ...card, marginTop: "20px" }}>
            <h2 style={{ marginTop: 0 }}>Liens à envoyer</h2>
            <p style={{ color: "#64748b" }}>
              Envoie à chacun <strong>uniquement son lien</strong> (SMS, WhatsApp, mail…).
              Garde cette page ouverte jusqu'à ce que tout soit envoyé : si tu
              relances le tirage, les anciens liens restent valables mais ne
              correspondent plus au nouveau tirage.
            </p>
            {results.map((r, index) => (
              <div
                key={index}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "1px solid #eee",
                  padding: "10px 0",
                  gap: "12px",
                }}
              >
                <span style={{ fontWeight: 600 }}>{r.giver}</span>
                <button
                  style={{ ...button, background: copied === index ? "#16a34a" : "#334155", fontSize: "14px" }}
                  onClick={() => copy(r.link, index)}
                >
                  {copied === index ? "Copié ✓" : "Copier son lien"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SecretSantaApp() {
  const [hash, setHash] = React.useState(window.location.hash.slice(1));

  React.useEffect(() => {
    const onHash = () => setHash(window.location.hash.slice(1));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const data = hash ? decode(hash) : null;
  if (data?.g && data?.r) return <RevealPage data={data} />;
  return <OrganizerPage />;
}
