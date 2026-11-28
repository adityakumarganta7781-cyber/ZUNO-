
require("dotenv").config();

const mongoose = require("mongoose");
const University = require("../models/University");

const telanganaUniversities = [
  {
    name: "Indian Institute of Technology Hyderabad",
    code: "IITH",
    city: "Sangareddy",
    district: "Sangareddy",
    category: "Engineering & Technology",
    institutionType: "Institute of Technology",
    ownership: "Government",
    courses: ["B.Tech", "M.Tech", "M.Sc", "PhD"],
    admissionExams: ["JEE Advanced", "GATE", "JAM"],
    website: "https://www.iith.ac.in/",
    description: "An Institute of National Importance offering engineering, science and technology education.",
    country: "India",
    state: "Telangana",
    establishedYear: 2008
  },
  {
    name: "National Institute of Technology Warangal",
    code: "NITW",
    city: "Warangal",
    district: "Hanamkonda",
    category: "Engineering & Technology",
    institutionType: "Institute of Technology",
    ownership: "Government",
    courses: ["B.Tech", "M.Tech", "M.Sc", "MBA", "PhD"],
    admissionExams: ["JEE Main", "GATE", "JAM"],
    website: "https://www.nitw.ac.in/",
    description: "A leading public technical institution offering undergraduate and postgraduate education.",
    country: "India",
    state: "Telangana",
    establishedYear: 1959
  },
  {
    name: "Jawaharlal Nehru Technological University Hyderabad",
    code: "JNTUH",
    city: "Hyderabad",
    district: "Medchal-Malkajgiri",
    category: "Engineering & Technology",
    institutionType: "Technical University",
    ownership: "Government",
    courses: ["B.Tech", "M.Tech", "MBA", "MCA", "PhD"],
    admissionExams: ["TG EAPCET", "GATE", "ICET"],
    website: "https://jntuh.ac.in/",
    description: "A public technological university offering engineering, management and technology programmes.",
    country: "India",
    state: "Telangana",
    establishedYear: 1972
  },
  {
    name: "International Institute of Information Technology Hyderabad",
    code: "IIITH",
    city: "Hyderabad",
    district: "Rangareddy",
    category: "Engineering & Technology",
    institutionType: "Research Institute",
    ownership: "Private",
    courses: ["B.Tech", "M.Tech", "MS", "PhD"],
    admissionExams: ["JEE Main", "UGEE", "PGEE"],
    website: "https://www.iiit.ac.in/",
    description: "A research-focused institute specialising in information technology and computer science.",
    country: "India",
    state: "Telangana",
    establishedYear: 1998
  },
  {
    name: "Chaitanya Bharathi Institute of Technology",
    code: "CBIT",
    city: "Hyderabad",
    district: "Rangareddy",
    category: "Engineering & Technology",
    institutionType: "Engineering College",
    ownership: "Private",
    courses: ["B.Tech", "M.Tech", "MBA"],
    admissionExams: ["TG EAPCET", "GATE", "ICET"],
    website: "https://www.cbit.ac.in/",
    description: "An engineering institution offering undergraduate and postgraduate technical programmes.",
    country: "India",
    state: "Telangana",
    establishedYear: 1979
  },
  {
    name: "Osmania University",
    code: "OU",
    city: "Hyderabad",
    district: "Hyderabad",
    category: "Arts, Science & Commerce",
    institutionType: "State University",
    ownership: "Government",
    courses: ["BA", "BSc", "BCom", "BTech", "MA", "MSc", "PhD"],
    admissionExams: ["CPGET", "TG EAPCET"],
    website: "https://www.osmania.ac.in/",
    description: "A public university offering programmes in arts, sciences, commerce, engineering and other disciplines.",
    country: "India",
    state: "Telangana",
    establishedYear: 1918
  },
  {
    name: "University of Hyderabad",
    code: "UOH",
    city: "Hyderabad",
    district: "Rangareddy",
    category: "Arts & Science",
    institutionType: "Central University",
    ownership: "Government",
    courses: ["MA", "MSc", "MTech", "MBA", "PhD"],
    admissionExams: ["CUET-PG", "GATE"],
    website: "https://uohyd.ac.in/",
    description: "A central university known for postgraduate education and research across multiple disciplines.",
    country: "India",
    state: "Telangana",
    establishedYear: 1974
  },
  {
    name: "Kakatiya University",
    code: "KU",
    city: "Warangal",
    district: "Hanamkonda",
    category: "Arts, Science & Commerce",
    institutionType: "State University",
    ownership: "Government",
    courses: ["BA", "BSc", "BCom", "MA", "MSc", "MBA", "PhD"],
    admissionExams: ["CPGET", "ICET"],
    website: "https://kakatiya.ac.in/",
    description: "A public university offering programmes in arts, science, commerce and professional disciplines.",
    country: "India",
    state: "Telangana",
    establishedYear: 1976
  },
  {
    name: "NALSAR University of Law",
    code: "NALSAR",
    city: "Hyderabad",
    district: "Medchal-Malkajgiri",
    category: "Law & Legal Studies",
    institutionType: "National Law University",
    ownership: "Government",
    courses: ["BA LLB", "LLM", "MBA", "PhD"],
    admissionExams: ["CLAT"],
    website: "https://nalsar.ac.in/",
    description: "A specialised university offering legal education and research programmes.",
    country: "India",
    state: "Telangana",
    establishedYear: 1998
  },
  {
    name: "Professor Jayashankar Telangana Agricultural University",
    code: "PJTSAU",
    city: "Hyderabad",
    district: "Rangareddy",
    category: "Agriculture & Veterinary Sciences",
    institutionType: "Agricultural University",
    ownership: "Government",
    courses: ["BSc Agriculture", "MSc Agriculture", "PhD"],
    admissionExams: ["TG EAPCET", "University admissions"],
    website: "https://pjtsau.edu.in/",
    description: "A state agricultural university focused on agricultural education, research and extension.",
    country: "India",
    state: "Telangana",
    establishedYear: 2014
  },
  {
    name: "Osmania Medical College",
    code: "OMC",
    city: "Hyderabad",
    district: "Hyderabad",
    category: "Medical & Healthcare",
    institutionType: "Medical College",
    ownership: "Government",
    courses: ["MBBS", "MD", "MS"],
    admissionExams: ["NEET UG", "NEET PG"],
    website: "https://omc.ac.in/",
    description: "A government medical college offering undergraduate and postgraduate medical education.",
    country: "India",
    state: "Telangana",
    establishedYear: 1846
  },
  {
    name: "Gandhi Medical College",
    code: "GMC-HYD",
    city: "Secunderabad",
    district: "Hyderabad",
    category: "Medical & Healthcare",
    institutionType: "Medical College",
    ownership: "Government",
    courses: ["MBBS", "MD", "MS"],
    admissionExams: ["NEET UG", "NEET PG"],
    website: "https://gandhimedicalcollege.edu.in/",
    description: "A government medical institution offering undergraduate and postgraduate medical programmes.",
    country: "India",
    state: "Telangana",
    establishedYear: 1954
  },
  {
    name: "Kakatiya Medical College",
    code: "KMC-WGL",
    city: "Warangal",
    district: "Warangal",
    category: "Medical & Healthcare",
    institutionType: "Medical College",
    ownership: "Government",
    courses: ["MBBS", "MD", "MS"],
    admissionExams: ["NEET UG", "NEET PG"],
    website: "https://kmcwgl.com/",
    description: "A government medical college offering undergraduate and postgraduate medical education.",
    country: "India",
    state: "Telangana",
    establishedYear: 1959
  },
  {
    name: "ICFAI Business School Hyderabad",
    code: "IBS-HYD",
    city: "Hyderabad",
    district: "Rangareddy",
    category: "Management & Business",
    institutionType: "Business School",
    ownership: "Private",
    courses: ["MBA", "PhD"],
    admissionExams: ["IBSAT", "CAT", "GMAT", "NMAT"],
    website: "https://ibsindia.org/",
    description: "A business school offering management education and postgraduate programmes.",
    country: "India",
    state: "Telangana",
    establishedYear: 1995
  },
  {
    name: "National Institute of Pharmaceutical Education and Research Hyderabad",
    code: "NIPER-HYD",
    city: "Hyderabad",
    district: "Sangareddy",
    category: "Pharmacy & Pharmaceutical Sciences",
    institutionType: "Research Institute",
    ownership: "Government",
    courses: ["MS Pharmacy", "MTech", "PhD"],
    admissionExams: ["NIPER JEE"],
    website: "https://www.niperhyd.ac.in/",
    description: "A national institute specialising in pharmaceutical education and research.",
    country: "India",
    state: "Telangana",
    establishedYear: 2007
  }
];

const seedUniversities = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from backend/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected for Telangana college seeding.");

    let inserted = 0;
    let updated = 0;

    for (const university of telanganaUniversities) {
      const existing = await University.findOne({
        code: university.code,
      });

      if (existing) {
        console.log(`Skipped existing record: ${university.name}`);
        continue;
      }

      await University.create(university);
      inserted++;
      console.log(`Added: ${university.name}`);
    }

    console.log("-----------------------------------");
    console.log(`New colleges added: ${inserted}`);
    console.log(`Existing colleges preserved: ${telanganaUniversities.length - inserted}`);
    console.log("-----------------------------------");
  } catch (error) {
    console.error("Telangana college seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedUniversities();
