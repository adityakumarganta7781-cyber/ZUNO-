"use client";

import { useEffect, useMemo, useState } from "react";

// Sample profiles for demo. Replace with data from your API when users register.
const initialMembers = [
  { id: 1, name: "Ananya Reddy", role: "B.Tech CSE · 3rd year", uni: "Andhra University", interests: ["AI & ML", "Web Development"], bio: "Building a chatbot for campus queries. Looking for a frontend partner.", status: "none" },
  { id: 2, name: "Rahul Varma", role: "M.Sc Biotechnology", uni: "University of Hyderabad", interests: ["Biotechnology", "Bioinformatics"], bio: "Working on DNA sequence analysis with Python and Biopython.", status: "incoming" },
  { id: 3, name: "Sneha Kumari", role: "B.Des · 2nd year", uni: "SRM University–AP", interests: ["UI/UX & Design"], bio: "Designing student-focused apps in Figma. Open to hackathon teams.", status: "none" },
  { id: 4, name: "Karthik Naidu", role: "B.Tech ECE · 4th year", uni: "NIT Warangal", interests: ["Robotics & IoT", "Electronics"], bio: "ESP32 and Arduino projects: smart street lights and weather stations.", status: "connected" },
  { id: 5, name: "Divya Teja", role: "B.Tech IT · 3rd year", uni: "GITAM", interests: ["Mobile Apps", "Web Development"], bio: "Flutter developer working on an expense tracker with Firebase.", status: "none" },
  { id: 6, name: "Sai Prakash", role: "B.Sc Environmental Science", uni: "JNTU Kakinada", interests: ["Sustainability", "Research"], bio: "Researching smart waste segregation and renewable energy.", status: "incoming" },
  { id: 7, name: "Meghana Rao", role: "MBA · 1st year", uni: "Institute of Public Enterprise", interests: ["Startups", "Entrepreneurship"], bio: "Exploring student startup ideas. Looking for technical cofounders.", status: "none" },
  { id: 8, name: "Arjun Mehta", role: "B.Tech CSE · 2nd year", uni: "KL University", interests: ["Cybersecurity", "AI & ML"], bio: "Learning ethical hacking and privacy. Open to study groups.", status: "none" },
];

const allInterests = [...new Set(initialMembers.flatMap((m) => m.interests))].sort();

const infoCards = {
  uni: {
    icon: "🎓",
    title: "Connect across universities",
    text: "Meet students and professionals from universities participating in ZUNO. Use the search box to find people by university name.",
  },
  com: {
    icon: "👥",
    title: "Build your community",
    text: "Find collaborators, mentors and teammates for projects, hackathons and startups. Use the interest filter to find the right people.",
  },
};

export default function NetworkPage() {
  const [members, setMembers] = useState(initialMembers);
  const [tab, setTab] = useState("discover");
  const [search, setSearch] = useState("");
  const [interest, setInterest] = useState("All");
  const [profileId, setProfileId] = useState(null);
  const [infoKey, setInfoKey] = useState(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setProfileId(null);
        setInfoKey(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const setStatus = (id, status) =>
    setMembers((list) => list.map((m) => (m.id === id ? { ...m, status } : m)));

  const incoming = members.filter((m) => m.status === "incoming");
  const connected = members.filter((m) => m.status === "connected");
  const pm = members.find((m) => m.id === profileId);

  const discover = useMemo(() => {
    const q = search.toLowerCase();
    return members.filter(
      (m) =>
        (m.name + m.uni + m.role + m.bio + m.interests.join(" ")).toLowerCase().includes(q) &&
        (interest === "All" || m.interests.includes(interest))
    );
  }, [members, search, interest]);

  const initials = (name) => name.split(" ").map((p) => p[0]).join("").slice(0, 2);

  const MemberCard = ({ m, children }) => (
    <article
      className="member"
      tabIndex={0}
      role="button"
      onClick={() => setProfileId(m.id)}
      onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && setProfileId(m.id)}
    >
      <div className="top">
        <div className="avatar">{initials(m.name)}</div>
        <div>
          <h3>{m.name}</h3>
          <span className="role">{m.role}</span>
          <span className="uni">🎓 {m.uni}</span>
        </div>
      </div>
      <p className="bio">{m.bio}</p>
      <div className="tags">
        {m.interests.map((i) => (
          <span className="tag" key={i}>{i}</span>
        ))}
      </div>
      <span className="vd">View profile →</span>
      <div className="actions" onClick={(e) => e.stopPropagation()}>{children}</div>
    </article>
  );

  const connectButton = (m) => {
    if (m.status === "connected") return <button className="btn ghost" disabled>✓ Connected</button>;
    if (m.status === "sent") return <button className="btn ghost" onClick={() => setStatus(m.id, "none")}>Request sent · Undo</button>;
    if (m.status === "incoming") return <button className="btn ghost" onClick={() => setTab("requests")}>Respond in Requests</button>;
    return <button className="btn" onClick={() => setStatus(m.id, "sent")}>Connect</button>;
  };

  const empty = (title, text) => (
    <div className="empty">
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );

  return (
    <div className="network">
      <span className="eyebrow">✦ ZUNO Global Network</span>
      <h1>Network</h1>
      <p className="sub">
        Discover and connect with students, researchers, creators and professionals who are part of the ZUNO community.
      </p>

      <section className="banner">
        <span className="kicker">Discover. Connect. Build. Grow.</span>
        <h2>Great opportunities begin with meaningful connections.</h2>
        <p>Find people who share your interests, exchange ideas and build meaningful collaborations within the ZUNO global community.</p>
        <button className="banner-btn" onClick={() => setTab("discover")}>Discover members ↗</button>
      </section>

      <div className="tabs">
        <button className={tab === "discover" ? "tab on" : "tab"} onClick={() => setTab("discover")}>🔍 Discover People</button>
        <button className={tab === "network" ? "tab on" : "tab"} onClick={() => setTab("network")}>👥 My Network ({connected.length})</button>
        <button className={tab === "requests" ? "tab on" : "tab"} onClick={() => setTab("requests")}>🕑 Requests ({incoming.length})</button>
      </div>

      {tab === "discover" && (
        <>
          <div className="toolbar">
            <input placeholder="Search people, universities, skills..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <select value={interest} onChange={(e) => setInterest(e.target.value)}>
              <option value="All">All interests</option>
              {allInterests.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
          </div>
          {discover.length === 0 ? (
            empty("No members found", "Try another search or change the interest filter.")
          ) : (
            <div className="grid">
              {discover.map((m) => (
                <MemberCard key={m.id} m={m}>{connectButton(m)}</MemberCard>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "network" &&
        (connected.length === 0 ? (
          empty("Your network is empty", "Connect with members from Discover People to build your network.")
        ) : (
          <div className="grid">
            {connected.map((m) => (
              <MemberCard key={m.id} m={m}>
                <button className="btn ghost" onClick={() => setStatus(m.id, "none")}>Remove</button>
              </MemberCard>
            ))}
          </div>
        ))}

      {tab === "requests" &&
        (incoming.length === 0 ? (
          empty("No pending requests", "When someone wants to connect with you, it will appear here.")
        ) : (
          <div className="grid">
            {incoming.map((m) => (
              <MemberCard key={m.id} m={m}>
                <button className="btn" onClick={() => setStatus(m.id, "connected")}>Accept</button>
                <button className="btn ghost" onClick={() => setStatus(m.id, "none")}>Decline</button>
              </MemberCard>
            ))}
          </div>
        ))}

      <div className="info-grid">
        <div
          className="info"
          tabIndex={0}
          role="button"
          onClick={() => setInfoKey("uni")}
          onKeyDown={(e) => e.key === "Enter" && setInfoKey("uni")}
        >
          <div className="icon">🎓</div>
          <h3>Connect across universities</h3>
          <p>Meet students and professionals from universities participating in ZUNO.</p>
        </div>
        <div
          className="info"
          tabIndex={0}
          role="button"
          onClick={() => setInfoKey("com")}
          onKeyDown={(e) => e.key === "Enter" && setInfoKey("com")}
        >
          <div className="icon">👥</div>
          <h3>Build your community</h3>
          <p>Find collaborators, mentors and teammates for projects, hackathons and startups.</p>
        </div>
      </div>

      {pm && (
        <div className="ov" onClick={() => setProfileId(null)}>
          <div className="md" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="top">
              <div className="avatar">{initials(pm.name)}</div>
              <div>
                <h3>{pm.name}</h3>
                <span className="role">{pm.role}</span>
                <span className="uni">🎓 {pm.uni}</span>
              </div>
            </div>
            <p className="bio">{pm.bio}</p>
            <div className="tags">
              {pm.interests.map((i) => (
                <span className="tag" key={i}>{i}</span>
              ))}
            </div>
            <h4>Ways to collaborate</h4>
            <ul>
              <li>Team up on a {pm.interests[0]} project</li>
              <li>Join a hackathon together</li>
              <li>Share resources and study together</li>
            </ul>
            <div className="actions">
              {pm.status === "none" && <button className="btn" onClick={() => setStatus(pm.id, "sent")}>Connect</button>}
              {pm.status === "sent" && <button className="btn ghost" onClick={() => setStatus(pm.id, "none")}>Request sent · Undo</button>}
              {pm.status === "incoming" && (
                <>
                  <button className="btn" onClick={() => setStatus(pm.id, "connected")}>Accept</button>
                  <button className="btn ghost" onClick={() => setStatus(pm.id, "none")}>Decline</button>
                </>
              )}
              {pm.status === "connected" && <button className="btn ghost" onClick={() => setStatus(pm.id, "none")}>Remove</button>}
              <button className="btn ghost" onClick={() => setProfileId(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {infoKey && (
        <div className="ov" onClick={() => setInfoKey(null)}>
          <div className="md" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="icon">{infoCards[infoKey].icon}</div>
            <h3>{infoCards[infoKey].title}</h3>
            <p className="mdp">{infoCards[infoKey].text}</p>
            <div className="actions">
              <button
                className="btn"
                onClick={() => {
                  setInfoKey(null);
                  setTab("discover");
                }}
              >
                Browse members
              </button>
              <button className="btn ghost" onClick={() => setInfoKey(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .network { color: #321520; font-family: inherit; }
        .eyebrow { display: inline-block; border: 1px solid #e5d9df; border-radius: 20px; padding: 8px 14px; color: #70223f; font-size: 12px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; }
        h1 { font-size: 38px; margin: 16px 0 8px; }
        .sub { color: #81737a; font-size: 16px; line-height: 1.6; max-width: 700px; margin: 0; }
        .banner { margin: 28px 0; padding: 36px; border-radius: 24px; color: #fff; background: linear-gradient(135deg, #5c2340, #7a4157); }
        .kicker { font-size: 12px; font-weight: 800; letter-spacing: 3px; text-transform: uppercase; }
        .banner h2 { font-size: 30px; margin: 14px 0; max-width: 640px; }
        .banner p { max-width: 640px; line-height: 1.6; opacity: 0.95; }
        .banner-btn { margin-top: 12px; padding: 14px 22px; border: none; border-radius: 12px; background: #fff; color: #70223f; font-weight: 700; cursor: pointer; }
        .tabs { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 20px; }
        .tab { padding: 14px 20px; border: none; border-radius: 12px; background: transparent; color: #81737a; font-weight: 700; cursor: pointer; }
        .tab.on { background: #5c2340; color: #fff; }
        .toolbar { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 20px; }
        .toolbar input, .toolbar select { padding: 14px; border: 1px solid #e5d9df; border-radius: 12px; font-size: 14px; background: #fff; color: #321520; }
        .toolbar input { flex: 1; min-width: 220px; }
        .grid, .info-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
        .info-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: 36px; }
        .member, .info { background: #fff; border: 1px solid #e8dfe4; border-radius: 18px; padding: 20px; transition: 0.25s; }
        .member:hover { transform: translateY(-3px); border-color: #70223f; box-shadow: 0 8px 25px rgba(80, 20, 45, 0.08); }
        .top { display: flex; gap: 14px; align-items: center; }
        .avatar { width: 52px; height: 52px; border-radius: 50%; background: #5c2340; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; flex-shrink: 0; }
        h3 { margin: 0 0 4px; font-size: 17px; }
        .role, .uni { display: block; font-size: 12px; color: #81737a; }
        .bio { color: #81737a; font-size: 13px; line-height: 1.6; min-height: 62px; }
        .tags { display: flex; flex-wrap: wrap; gap: 8px; }
        .tag { background: #f4edf1; color: #70223f; border-radius: 20px; padding: 5px 10px; font-size: 11px; font-weight: 700; }
        .actions { display: flex; gap: 10px; margin-top: 16px; }
        .btn { flex: 1; padding: 11px; border: none; border-radius: 10px; background: #70223f; color: #fff; font-weight: 700; cursor: pointer; }
        .btn:hover { background: #55172f; }
        .btn.ghost { background: #f4edf1; color: #70223f; }
        .btn:disabled { cursor: default; opacity: 0.8; }
        .empty { text-align: center; padding: 60px 20px; border: 1px dashed #e4d8de; border-radius: 18px; color: #81737a; background: #fff; }
        .icon { width: 46px; height: 46px; border-radius: 12px; background: #f4edf1; display: flex; align-items: center; justify-content: center; font-size: 20px; margin-bottom: 14px; }
        .info p { color: #81737a; line-height: 1.6; margin: 0; }
        .member, .info { cursor: pointer; }
        .info:hover { transform: translateY(-3px); border-color: #70223f; box-shadow: 0 8px 25px rgba(80, 20, 45, 0.08); }
        .vd { display: block; margin-top: 14px; color: #70223f; font-weight: 700; font-size: 13px; }
        .ov { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.5); display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 50; }
        .md { background: #fff; border: 1px solid #e8dfe4; border-radius: 18px; padding: 24px; max-width: 480px; width: 100%; max-height: 85vh; overflow: auto; }
        .md h4 { margin: 16px 0 8px; font-size: 14px; }
        .md ul { margin: 0; padding-left: 20px; font-size: 13px; line-height: 1.8; }
        .md .bio { min-height: 0; margin: 14px 0; }
        .mdp { color: #81737a; font-size: 14px; line-height: 1.6; margin: 0; }
        @media (max-width: 1000px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 650px) { .grid, .info-grid { grid-template-columns: 1fr; } .banner { padding: 24px; } h1 { font-size: 30px; } }
      `}</style>
    </div>
  );
}