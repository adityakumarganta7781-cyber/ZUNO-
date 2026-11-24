"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const FALLBACK_PROJECT_IMAGE =
  "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=85";

const categories = [
  {
    name: "AI & Machine Learning",
    icon: "🤖",
    description: "Artificial intelligence, machine learning and data science.",
    projects: [
      {
        title: "AI Chatbot",
        level: "Beginner",
        tech: "JavaScript, AI API",
        description: "Build an intelligent chatbot that answers questions automatically.",
        image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "AI Resume Analyzer",
        level: "Intermediate",
        tech: "Python, NLP, AI",
        description: "Analyze resumes and suggest improvements using artificial intelligence.",
        image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "Student Performance Predictor",
        level: "Intermediate",
        tech: "Python, Machine Learning",
        description: "Predict student performance based on academic data.",
        image: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    name: "Web Development",
    icon: "💻",
    description: "Websites, full-stack applications and modern web technologies.",
    projects: [
      {
        title: "Student Portal",
        level: "Beginner",
        tech: "HTML, CSS, JavaScript",
        description: "Create a student portal with dashboard, profile and resources.",
        image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "E-Commerce Website",
        level: "Intermediate",
        tech: "React, Node.js, MongoDB",
        description: "Build a shopping website with products, cart and checkout.",
        image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "College Management System",
        level: "Advanced",
        tech: "Next.js, Database",
        description: "Manage student records, faculty, attendance and courses.",
        image: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    name: "Mobile Applications",
    icon: "📱",
    description: "Android, iOS and cross-platform mobile applications.",
    projects: [
      {
        title: "Campus Companion App",
        level: "Beginner",
        tech: "React Native",
        description: "A student app for schedules, notices and campus information.",
        image: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "Expense Tracker",
        level: "Intermediate",
        tech: "Flutter, Firebase",
        description: "Track personal expenses, savings and monthly budgets.",
        image: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    name: "Biotechnology & Life Sciences",
    icon: "🧬",
    description: "Biotechnology, genetics, biology and life science innovation.",
    projects: [
      {
        title: "DNA Visualization Tool",
        level: "Beginner",
        tech: "Python, Biology",
        description: "Visualize DNA sequences and understand genetic structures.",
        image: "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "Plant Growth Analysis",
        level: "Intermediate",
        tech: "Python, Data Analysis",
        description: "Study plant growth using environmental and biological data.",
        image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    name: "Healthcare & Medical Innovation",
    icon: "❤️",
    description: "Medical technology, healthcare solutions and diagnostics.",
    projects: [
      {
        title: "Smart Health Monitoring",
        level: "Intermediate",
        tech: "IoT, Sensors, Arduino",
        description: "Monitor basic health readings using connected sensors.",
        image: "https://images.unsplash.com/photo-1504813184591-01572f98c85f?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "Medicine Reminder App",
        level: "Beginner",
        tech: "React, Firebase",
        description: "Help users organize medicine reminders and schedules.",
        image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    name: "Bioinformatics",
    icon: "🧬",
    description: "Computational biology, genomics and biological data.",
    projects: [
      {
        title: "DNA Sequence Analyzer",
        level: "Intermediate",
        tech: "Python, Biopython",
        description: "Analyze DNA sequences and identify nucleotide patterns.",
        image: "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "Protein Data Explorer",
        level: "Advanced",
        tech: "Python, Data Visualization",
        description: "Explore protein information and biological data structures.",
        image: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    name: "Robotics & IoT",
    icon: "🦾",
    description: "Robotics, automation, smart devices and connected systems.",
    projects: [
      {
        title: "Obstacle Avoidance Robot",
        level: "Beginner",
        tech: "Arduino, Ultrasonic Sensor",
        description: "Build a robot that detects obstacles and changes direction.",
        image: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "Smart Home Automation",
        level: "Intermediate",
        tech: "ESP32, IoT",
        description: "Control lights and devices through a smart system.",
        image: "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    name: "Electronics & Embedded Systems",
    icon: "⚡",
    description: "Electronic circuits, embedded devices and hardware development.",
    projects: [
      {
        title: "Smart Street Light",
        level: "Beginner",
        tech: "Arduino, LDR",
        description: "Create automatic street lights using light sensors.",
        image: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "Digital Weather Station",
        level: "Intermediate",
        tech: "ESP32, Sensors",
        description: "Measure temperature, humidity and environmental conditions.",
        image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    name: "Research & Innovation",
    icon: "🔬",
    description: "Research, experiments, prototypes and scientific discoveries.",
    projects: [
      {
        title: "Renewable Energy Research",
        level: "Intermediate",
        tech: "Research, Solar Energy",
        description: "Explore innovative ways to improve renewable energy efficiency.",
        image: "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "Smart Agriculture Study",
        level: "Intermediate",
        tech: "IoT, Data Analysis",
        description: "Research smart farming and data-driven agriculture.",
        image: "https://images.unsplash.com/photo-1499529112087-3cb3bf779966?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    name: "UI/UX & Design",
    icon: "🎨",
    description: "User interfaces, creative design and user experiences.",
    projects: [
      {
        title: "Student App UI",
        level: "Beginner",
        tech: "Figma, UI/UX",
        description: "Design a modern interface for a student-focused application.",
        image: "https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "Dashboard Design",
        level: "Intermediate",
        tech: "Figma, Prototyping",
        description: "Create a professional analytics dashboard with interactive layouts.",
        image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    name: "Environmental & Sustainability",
    icon: "🌱",
    description: "Environmental protection, green technology and sustainability.",
    projects: [
      {
        title: "Smart Waste Segregation",
        level: "Intermediate",
        tech: "Arduino, Sensors",
        description: "Develop a prototype for smarter waste sorting.",
        image: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "Carbon Footprint Calculator",
        level: "Beginner",
        tech: "JavaScript, Data",
        description: "Estimate environmental impact based on everyday activities.",
        image: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    name: "Open Source",
    icon: "🌐",
    description: "Open-source software, community contributions and collaboration.",
    projects: [
      {
        title: "Open Source Portfolio",
        level: "Beginner",
        tech: "GitHub, HTML, CSS",
        description: "Create a portfolio and publish your work for the community.",
        image: "https://images.unsplash.com/photo-1556075798-4825dfaaf498?auto=format&fit=crop&w=900&q=80",
      },
      {
        title: "Community Developer Tool",
        level: "Advanced",
        tech: "JavaScript, GitHub",
        description: "Develop a useful open-source tool for other developers.",
        image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
];

export default function ProjectCategoriesPage() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("All");

  useEffect(() => {
    const categoryName = new URLSearchParams(window.location.search).get("category");

    if (!categoryName || categoryName === "All Projects") {
      setSelectedCategory(null);
      return;
    }

    const matchedCategory = categories.find(
      (category) => category.name === categoryName
    );

    setSelectedCategory(matchedCategory || null);
  }, []);

  const allProjects = categories.flatMap((category) =>
    category.projects.map((project) => ({
      ...project,
      category: category.name,
      icon: category.icon,
    }))
  );

  const visibleProjects = selectedCategory
    ? selectedCategory.projects.map((project) => ({
        ...project,
        category: selectedCategory.name,
        icon: selectedCategory.icon,
      }))
    : allProjects;

  const filteredProjects = visibleProjects.filter((project) => {
    const matchesSearch =
      project.title.toLowerCase().includes(search.toLowerCase()) ||
      project.description.toLowerCase().includes(search.toLowerCase()) ||
      project.tech.toLowerCase().includes(search.toLowerCase());

    const matchesLevel = level === "All" || project.level === level;

    return matchesSearch && matchesLevel;
  });

  return (
    <main className="zuno-projects">
      <style jsx>{`
        .zuno-projects {
          min-height: 100vh;
          background: #faf8f9;
          color: #321520;
          padding: 36px;
          font-family: Arial, sans-serif;
        }

        .header {
          margin-bottom: 30px;
        }

        .eyebrow {
          color: #70223f;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 2px;
          text-transform: uppercase;
        }

        h1 {
          font-size: 32px;
          margin: 12px 0;
        }

        .subtitle {
          color: #81737a;
          font-size: 15px;
          line-height: 1.6;
        }

        .category-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
          margin: 28px 0 40px;
        }

        .category-card {
          text-align: left;
          background: white;
          border: 1px solid #e8dfe4;
          border-radius: 18px;
          padding: 22px;
          cursor: pointer;
          transition: 0.25s;
          color: #321520;
        }

        .category-card:hover {
          transform: translateY(-4px);
          border-color: #70223f;
          box-shadow: 0 8px 25px rgba(80, 20, 45, 0.08);
        }

        .category-card.active {
          background: #70223f;
          color: white;
          border-color: #70223f;
        }

        .category-icon {
          width: 50px;
          height: 50px;
          border-radius: 14px;
          background: #f4edf1;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 25px;
          margin-bottom: 16px;
        }

        .active .category-icon {
          background: #ffffff24;
        }

        .category-card h3 {
          margin: 0 0 10px;
          font-size: 17px;
        }

        .category-card p {
          font-size: 13px;
          line-height: 1.6;
          opacity: 0.8;
          margin: 0;
        }

        .category-card small {
          display: block;
          margin-top: 14px;
          opacity: 0.7;
        }

        .toolbar {
          display: flex;
          gap: 12px;
          margin: 22px 0;
          flex-wrap: wrap;
        }

        .toolbar input,
        .toolbar select {
          background: white;
          border: 1px solid #e5d9df;
          border-radius: 12px;
          padding: 14px;
          font-size: 14px;
          color: #321520;
        }

        .toolbar input {
          flex: 1;
          min-width: 200px;
        }

        .toolbar select {
          min-width: 150px;
        }

        .project-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
        }

        .project-card {
          background: white;
          border: 1px solid #e9dfe4;
          border-radius: 18px;
          overflow: hidden;
          transition: 0.25s;
        }

        .project-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 25px rgba(80, 20, 45, 0.08);
        }

        .project-card img {
          width: 100%;
          height: 190px;
          object-fit: cover;
          display: block;
        }

        .project-content {
          padding: 18px;
        }

        .tags {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 12px;
        }

        .tag {
          background: #f4edf1;
          color: #70223f;
          border-radius: 20px;
          padding: 6px 10px;
          font-size: 11px;
          font-weight: bold;
        }

        .project-content h3 {
          margin: 8px 0;
          font-size: 18px;
        }

        .project-content p {
          color: #81737a;
          font-size: 13px;
          line-height: 1.6;
          min-height: 42px;
        }

        .tech {
          font-size: 12px;
          color: #70223f;
          margin: 12px 0;
        }

        .project-button {
          width: 100%;
          padding: 12px;
          border: none;
          border-radius: 10px;
          background: #70223f;
          color: white;
          cursor: pointer;
          font-weight: 700;
        }

        .project-button:hover {
          background: #55172f;
        }

        .back-button {
          background: white;
          border: 1px solid #e5d9df;
          padding: 10px 16px;
          border-radius: 10px;
          color: #70223f;
          cursor: pointer;
          margin-bottom: 18px;
        }

        .empty {
          text-align: center;
          padding: 60px 20px;
          background: white;
          border: 1px dashed #e4d8de;
          border-radius: 18px;
          color: #81737a;
        }

        @media (max-width: 1000px) {
          .category-grid,
          .project-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .zuno-projects {
            padding: 18px;
          }

          h1 {
            font-size: 26px;
          }

          .category-grid,
          .project-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="header">
        <span className="eyebrow">Explore by discipline</span>
        <h1>Project Categories</h1>
        <p className="subtitle">
          Discover projects, build ideas, learn new technologies and
          collaborate with the ZUNO community.
        </p>
      </div>

      {!selectedCategory && (
        <section className="category-grid">
          {categories.map((category) => (
            <button
              key={category.name}
              className="category-card"
              onClick={() => {
                setSelectedCategory(category);
                setSearch("");
                setLevel("All");
              }}
            >
              <div className="category-icon">{category.icon}</div>
              <h3>{category.name}</h3>
              <p>{category.description}</p>
              <small>{category.projects.length} sample projects ↗</small>
            </button>
          ))}
        </section>
      )}

      {selectedCategory && (
        <section>
          <button
            className="back-button"
            onClick={() => setSelectedCategory(null)}
          >
            ← Back to Categories
          </button>

          <h2>
            {selectedCategory.icon} {selectedCategory.name}
          </h2>
          <p className="subtitle">{selectedCategory.description}</p>
        </section>
      )}

      <section>
        <h2>{selectedCategory ? "Explore Projects" : "All Projects"}</h2>

        <div className="toolbar">
          <input
            type="text"
            placeholder="Search projects, technologies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <div className="project-grid">
          {filteredProjects.map((project, index) => (
            <article className="project-card" key={project.title + index}>
              <img
                src={project.image || FALLBACK_PROJECT_IMAGE}
                alt={project.title}
                loading="lazy"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = FALLBACK_PROJECT_IMAGE;
                }}
              />

              <div className="project-content">
                <div className="tags">
                  <span className="tag">{project.level}</span>
                  <span className="tag">{project.category}</span>
                </div>

                <h3>{project.title}</h3>
                <p>{project.description}</p>

                <div className="tech">⚙ {project.tech}</div>

                <button
                  className="project-button"
                  onClick={() => {
                    const params = new URLSearchParams({
                      title: project.title,
                      category: project.category,
                      level: project.level,
                      tech: project.tech,
                      description: project.description,
                      image: project.image,
                    });

                    router.push(`/projects/details?${params.toString()}`);
                  }}
                >
                  Explore Project →
                </button>
              </div>
            </article>
          ))}
        </div>

        {filteredProjects.length === 0 && (
          <div className="empty">
            <h3>No projects found</h3>
            <p>Try another search or change the difficulty filter.</p>
          </div>
        )}
      </section>
    </main>
  );
}