"use client";

import { useState } from "react";
import "./page.css";

const skills = [
  {
    id: 1,
    title: "AI & Machine Learning",
    category: "Technology",
    level: "Beginner",
    lessons: 24,
    description: "Learn Artificial Intelligence, Python, Machine Learning and AI agents.",
    image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=900",
    topics: ["Python", "Machine Learning", "Generative AI", "AI Agents"],
  },
  {
    id: 2,
    title: "Cybersecurity",
    category: "Technology",
    level: "Intermediate",
    lessons: 18,
    description: "Explore ethical hacking, network security and digital protection.",
    image: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=900",
    topics: ["Ethical Hacking", "Network Security", "Penetration Testing"],
  },
  {
    id: 3,
    title: "Web Development",
    category: "Programming",
    level: "Beginner",
    lessons: 30,
    description: "Build modern websites using HTML, CSS, JavaScript and React.",
    image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=900",
    topics: ["HTML", "CSS", "JavaScript", "React"],
  },
  {
    id: 4,
    title: "Cloud Computing",
    category: "Technology",
    level: "Intermediate",
    lessons: 20,
    description: "Learn cloud infrastructure, AWS, Azure and DevOps.",
    image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=900",
    topics: ["AWS", "Azure", "DevOps", "Cloud Architecture"],
  },
  {
    id: 5,
    title: "Data Science",
    category: "Programming",
    level: "Beginner",
    lessons: 22,
    description: "Understand data analytics, Python, SQL and visualization.",
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=900",
    topics: ["Python", "SQL", "Power BI", "Statistics"],
  },
  {
    id: 6,
    title: "Robotics & IoT",
    category: "Engineering",
    level: "Advanced",
    lessons: 16,
    description: "Explore robotics, smart devices and embedded systems.",
    image: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=900",
    topics: ["Arduino", "Robotics", "Sensors", "IoT"],
  },
  {
    id: 7,
    title: "UI/UX Design",
    category: "Creative",
    level: "Beginner",
    lessons: 15,
    description: "Design beautiful digital experiences using Figma and design systems.",
    image: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=900",
    topics: ["Figma", "Wireframing", "Prototyping", "Design"],
  },
  {
    id: 8,
    title: "Business & Startups",
    category: "Business",
    level: "Beginner",
    lessons: 14,
    description: "Learn entrepreneurship, marketing and startup management.",
    image: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900",
    topics: ["Entrepreneurship", "Marketing", "Finance", "Strategy"],
  },
];

const filters = [
  "All Skills",
  "Technology",
  "Programming",
  "Engineering",
  "Creative",
  "Business",
];

export default function LearnSkillsPage() {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All Skills");
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [enrolled, setEnrolled] = useState([]);

  const filteredSkills = skills.filter((skill) => {
    const matchesSearch =
      skill.title.toLowerCase().includes(search.toLowerCase()) ||
      skill.description.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      activeFilter === "All Skills" ||
      skill.category === activeFilter;

    return matchesSearch && matchesFilter;
  });

  function enrollSkill(id) {
    setEnrolled((previous) =>
      previous.includes(id) ? previous : [...previous, id]
    );
  }

  return (
    <main className="learn-page">

      {/* HERO SECTION */}
      <section className="learn-hero">
        <div className="hero-content">
          <span className="eyebrow">✦ ZUNO FUTURE SKILLS</span>

          <h1>
            Learn Skills.
            <br />
            <span>Build Your Future.</span>
          </h1>

          <p>
            Discover industry-demand skills, explore learning
            paths and develop practical knowledge for tomorrow&apos;s careers.
          </p>

          <div className="hero-actions">
            <button
              className="primary-btn"
              onClick={() =>
                document.getElementById("skill-library")?.scrollIntoView({
                  behavior: "smooth",
                })
              }
            >
              Explore Skills ↗
            </button>

            <button
              className="secondary-btn"
              onClick={() => setSearch("AI")}
            >
              Discover AI Skills
            </button>
          </div>
        </div>

        <div className="hero-art">
          <img
            src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900"
            alt="Students learning technology"
          />
          <div className="hero-floating">
            ✦ Learn something new every day
          </div>
        </div>
      </section>

      {/* SEARCH */}
      <section className="skill-search">
        <div>
          <h2>Explore New Skills</h2>
          <p>Find the right skills for your future career.</p>
        </div>

        <input
          type="search"
          placeholder="Search Python, AI, Design..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </section>

      {/* CATEGORIES */}
      <section className="category-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">EXPLORE POSSIBILITIES</span>
            <h2>Skill Categories</h2>
          </div>
          <span className="skill-count">
            {filteredSkills.length} Skills
          </span>
        </div>

        <div className="filter-list">
          {filters.map((filter) => (
            <button
              key={filter}
              className={
                activeFilter === filter ? "filter active" : "filter"
              }
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>
      </section>

      {/* SKILL CARDS */}
      <section id="skill-library" className="skills-grid">
        {filteredSkills.map((skill) => (
          <article className="skill-card" key={skill.id}>
            <div className="skill-image">
              <img src={skill.image} alt={skill.title} />

              <span className="level-badge">{skill.level}</span>
            </div>

            <div className="skill-info">
              <span className="skill-category">{skill.category}</span>

              <h3>{skill.title}</h3>

              <p>{skill.description}</p>

              <div className="skill-meta">
                <span>📚 {skill.lessons} Lessons</span>
                <span>✦ Learning Path</span>
              </div>

              <button
                className="card-btn"
                onClick={() => setSelectedSkill(skill)}
              >
                Explore Skill ↗
              </button>
            </div>
          </article>
        ))}

        {filteredSkills.length === 0 && (
          <div className="empty-state">
            <h3>No skills found</h3>
            <p>Try another search or category.</p>
          </div>
        )}
      </section>

      {/* LEARNING BANNER */}
      <section className="learning-banner">
        <div>
          <span className="eyebrow">YOUR LEARNING JOURNEY</span>
          <h2>Turn your knowledge into real-world skills.</h2>
          <p>
            Learn, practice and build projects to prepare for your career.
          </p>
        </div>

        <div className="banner-icon">✦</div>
      </section>

      {/* SKILL DETAILS POPUP */}
      {selectedSkill && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedSkill(null)}
        >
          <div
            className="skill-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close-modal"
              onClick={() => setSelectedSkill(null)}
            >
              ✕
            </button>

            <img
              className="modal-image"
              src={selectedSkill.image}
              alt={selectedSkill.title}
            />

            <span className="skill-category">
              {selectedSkill.category}
            </span>

            <h2>{selectedSkill.title}</h2>

            <p>{selectedSkill.description}</p>

            <h4>What you will learn</h4>

            <div className="topic-list">
              {selectedSkill.topics.map((topic) => (
                <span key={topic}>✓ {topic}</span>
              ))}
            </div>

            <p>📚 {selectedSkill.lessons} lessons</p>

            <button
              className="primary-btn enroll-btn"
              onClick={() => enrollSkill(selectedSkill.id)}
            >
              {enrolled.includes(selectedSkill.id)
                ? "✓ Enrolled"
                : "Start Learning →"}
            </button>
          </div>
        </div>
      )}

    </main>
  );
}