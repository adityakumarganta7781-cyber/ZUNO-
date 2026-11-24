"use client";

import { useMemo, useState } from "react";
import "./page.css";

const researchData = [
  {
    id: 1,
    title: "Artificial Intelligence and the Future of Education",
    category: "Artificial Intelligence",
    author: "ZUNO Research Team",
    year: "2026",
    description:
      "Explore how artificial intelligence is transforming education through personalized learning, intelligent tutoring systems and automated assessment.",
    image:
      "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=900",
    tags: ["AI", "Education", "Machine Learning"],
    link: "https://arxiv.org/search/?query=artificial+intelligence+education&searchtype=all"
  },
  {
    id: 2,
    title: "Machine Learning Applications in Healthcare",
    category: "Healthcare",
    author: "ZUNO Research Team",
    year: "2026",
    description:
      "Understand how machine learning supports disease prediction, medical image analysis and healthcare decision-making.",
    image:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=900",
    tags: ["Healthcare", "ML", "Technology"],
    link: "https://pubmed.ncbi.nlm.nih.gov/?term=machine+learning+healthcare"
  },
  {
    id: 3,
    title: "Renewable Energy and Sustainable Development",
    category: "Environment",
    author: "ZUNO Research Team",
    year: "2026",
    description:
      "Discover innovations in solar energy, wind power and sustainable technologies for a greener future.",
    image:
      "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=900",
    tags: ["Solar Energy", "Environment", "Sustainability"],
    link: "https://arxiv.org/search/?query=renewable+energy&searchtype=all"
  },
  {
    id: 4,
    title: "Cybersecurity in the Digital World",
    category: "Cybersecurity",
    author: "ZUNO Research Team",
    year: "2026",
    description:
      "Learn about modern cybersecurity threats, data protection, network security and emerging security solutions.",
    image:
      "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=900",
    tags: ["Security", "Networks", "Privacy"],
    link: "https://arxiv.org/search/?query=cybersecurity&searchtype=all"
  },
  {
    id: 5,
    title: "Robotics and Intelligent Automation",
    category: "Robotics",
    author: "ZUNO Research Team",
    year: "2026",
    description:
      "Explore robotics, autonomous systems, industrial automation and the future of intelligent machines.",
    image:
      "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=900",
    tags: ["Robotics", "Automation", "AI"],
    link: "https://arxiv.org/search/?query=robotics&searchtype=all"
  },
  {
    id: 6,
    title: "Blockchain Technology and Digital Finance",
    category: "Technology",
    author: "ZUNO Research Team",
    year: "2026",
    description:
      "Understand blockchain systems, decentralized applications, smart contracts and digital finance.",
    image:
      "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=900",
    tags: ["Blockchain", "Finance", "Web3"],
    link: "https://arxiv.org/search/?query=blockchain&searchtype=all"
  },
  {
    id: 7,
    title: "Data Science and Big Data Analytics",
    category: "Data Science",
    author: "ZUNO Research Team",
    year: "2026",
    description:
      "Explore how data science and big data analytics help organizations discover patterns and make decisions.",
    image:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=900",
    tags: ["Data", "Analytics", "Python"],
    link: "https://arxiv.org/search/?query=data+science&searchtype=all"
  },
  {
    id: 8,
    title: "Space Exploration and Satellite Technology",
    category: "Science",
    author: "ZUNO Research Team",
    year: "2026",
    description:
      "Discover developments in space exploration, satellite communication and next-generation space technology.",
    image:
      "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=900",
    tags: ["Space", "Satellites", "Science"],
    link: "https://arxiv.org/search/?query=space+exploration&searchtype=all"
  }
];

const categories = [
  "All",
  "Artificial Intelligence",
  "Healthcare",
  "Environment",
  "Cybersecurity",
  "Robotics",
  "Technology",
  "Data Science",
  "Science"
];

export default function ExploreResearchPage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [savedItems, setSavedItems] = useState([]);
  const [selectedResearch, setSelectedResearch] = useState(null);

  const filteredResearch = useMemo(() => {
    return researchData.filter((item) => {
      const matchesCategory =
        activeCategory === "All" || item.category === activeCategory;

      const searchText = search.toLowerCase();

      const matchesSearch =
        item.title.toLowerCase().includes(searchText) ||
        item.category.toLowerCase().includes(searchText) ||
        item.description.toLowerCase().includes(searchText) ||
        item.tags.some((tag) => tag.toLowerCase().includes(searchText));

      return matchesCategory && matchesSearch;
    });
  }, [search, activeCategory]);

  const toggleSave = (id) => {
    setSavedItems((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  return (
    <main className="research-page">
      {/* HERO SECTION */}
      <section className="research-hero">
        <div className="research-hero-content">
          <span className="research-label">ZUNO KNOWLEDGE HUB</span>

          <h1>
            Explore <span>Research</span>
          </h1>

          <p>
            Discover ideas, explore innovation and access research resources
            that help you learn, create and grow.
          </p>

          <div className="research-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search research topics, technology, science..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button onClick={() => setSearch("")} aria-label="Clear search">
                ×
              </button>
            )}
          </div>

          <div className="research-stats">
            <div>
              <strong>08</strong>
              <small>Starter Topics</small>
            </div>
            <div>
              <strong>08</strong>
              <small>Categories</small>
            </div>
            <div>
              <strong>{savedItems.length}</strong>
              <small>Saved Items</small>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORY FILTER */}
      <section className="research-container">
        <div className="research-heading">
          <div>
            <span className="section-overline">KNOWLEDGE DISCOVERY</span>
            <h2>Explore Research Topics</h2>
            <p>Find topics that match your interests.</p>
          </div>

          <div className="research-count">
            {filteredResearch.length} results
          </div>
        </div>

        <div className="research-categories">
          {categories.map((category) => (
            <button
              key={category}
              className={
                activeCategory === category ? "category active" : "category"
              }
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {/* RESEARCH CARDS */}
        {filteredResearch.length > 0 ? (
          <div className="research-grid">
            {filteredResearch.map((item) => (
              <article className="research-card" key={item.id}>
                <div className="research-image">
                  <img src={item.image} alt={item.title} />

                  <span className="research-category-badge">
                    {item.category}
                  </span>

                  <button
                    className={
                      savedItems.includes(item.id)
                        ? "save-button saved"
                        : "save-button"
                    }
                    onClick={() => toggleSave(item.id)}
                    aria-label="Save research"
                  >
                    {savedItems.includes(item.id) ? "♥" : "♡"}
                  </button>
                </div>

                <div className="research-card-content">
                  <div className="research-meta">
                    <span>{item.author}</span>
                    <span>{item.year}</span>
                  </div>

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>

                  <div className="research-tags">
                    {item.tags.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>

                  <div className="research-card-footer">
                    <button
                      className="details-button"
                      onClick={() => setSelectedResearch(item)}
                    >
                      Explore Details <span>→</span>
                    </button>

                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="external-link"
                    >
                      Research Source ↗
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="no-research">
            <span>⌕</span>
            <h3>No research found</h3>
            <p>Try another keyword or select a different category.</p>
            <button
              onClick={() => {
                setSearch("");
                setActiveCategory("All");
              }}
            >
              Clear Filters
            </button>
          </div>
        )}
      </section>

      {/* RESEARCH RESOURCE SECTION */}
      <section className="research-resources">
        <div className="research-container">
          <span className="section-overline">RESEARCH RESOURCES</span>
          <h2>Discover More Research</h2>
          <p>
            Explore established academic platforms to find research papers,
            journals and scientific publications.
          </p>

          <div className="resource-grid">
            <a
              href="https://arxiv.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="resource-card"
            >
              <span>📚</span>
              <h3>arXiv</h3>
              <p>Research papers in science, mathematics and technology.</p>
              <strong>Visit Platform ↗</strong>
            </a>

            <a
              href="https://pubmed.ncbi.nlm.nih.gov/"
              target="_blank"
              rel="noopener noreferrer"
              className="resource-card"
            >
              <span>🧬</span>
              <h3>PubMed</h3>
              <p>Biomedical and life sciences research publications.</p>
              <strong>Visit Platform ↗</strong>
            </a>

            <a
              href="https://scholar.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="resource-card"
            >
              <span>🎓</span>
              <h3>Google Scholar</h3>
              <p>Search scholarly articles, books and academic papers.</p>
              <strong>Visit Platform ↗</strong>
            </a>
          </div>
        </div>
      </section>

      {/* DETAILS MODAL */}
      {selectedResearch && (
        <div
          className="research-modal-overlay"
          onClick={() => setSelectedResearch(null)}
        >
          <div
            className="research-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedResearch(null)}
              aria-label="Close details"
            >
              ×
            </button>

            <img
              src={selectedResearch.image}
              alt={selectedResearch.title}
            />

            <div className="modal-content">
              <span className="section-overline">
                {selectedResearch.category}
              </span>

              <h2>{selectedResearch.title}</h2>

              <p>{selectedResearch.description}</p>

              <div className="research-tags">
                {selectedResearch.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>

              <a
                href={selectedResearch.link}
                target="_blank"
                rel="noopener noreferrer"
                className="modal-source-button"
              >
                Find Research Papers ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}