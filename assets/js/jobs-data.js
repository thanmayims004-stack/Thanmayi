const JOBS_DATA = (() => {
  const roles = [
    "SDE Intern",
    "Graduate Engineer Trainee",
    "Junior Backend Developer",
    "Frontend Intern",
    "QA Intern",
    "Data Analyst Intern",
    "Java Developer (0-1)",
    "Python Developer (Fresher)",
    "React Developer (1-3)",
    "Associate Software Engineer",
    "DevOps Trainee",
    "Support Engineer",
  ];

  const companies = [
    "Infosys",
    "TCS",
    "Wipro",
    "Accenture",
    "Capgemini",
    "Cognizant",
    "IBM",
    "Oracle",
    "SAP",
    "Dell",
    "Amazon",
    "Flipkart",
    "Swiggy",
    "Razorpay",
    "PhonePe",
    "Paytm",
    "Zoho",
    "Freshworks",
    "Juspay",
    "CRED",
    "ByteKraft Labs",
    "Nimbus Stack",
    "CodePulse Systems",
    "OrbitNest AI",
    "ClearLedger Tech",
    "BluePeak Data",
    "Velora Cloud",
    "SprintHive Labs",
    "NovaRoot Digital",
    "ShipMint Technologies",
  ];

  const locations = [
    "Bengaluru",
    "Hyderabad",
    "Pune",
    "Chennai",
    "Gurugram",
    "Noida",
    "Mumbai",
    "Delhi NCR",
    "Ahmedabad",
    "Kochi",
  ];

  const modes = ["Remote", "Hybrid", "Onsite"];
  const experiences = ["Fresher", "0-1", "1-3", "3-5"];
  const sources = ["Linkedin", "Naukri", "Indeed"];
  const salaryRanges = ["3-5 LPA", "6-10 LPA", "10-18 LPA", "715k-740k/month Internship"];
  const skillsBank = [
    "JavaScript",
    "TypeScript",
    "React",
    "Node.js",
    "Java",
    "Spring Boot",
    "Python",
    "SQL",
    "PostgreSQL",
    "AWS",
    "Docker",
    "Git",
    "REST APIs",
    "Testing",
    "Data Analysis",
    "Power BI",
    "Excel",
    "Selenium",
    "CI/CD",
    "Linux",
  ];

  const jobs = [];

  for (let i = 0; i < 60; i += 1) {
    const role = roles[i % roles.length];
    const company = companies[i % companies.length];
    const location = locations[i % locations.length];
    const mode = modes[i % modes.length];
    const experience = experiences[i % experiences.length];
    const source = sources[i % sources.length];
    const salaryRange = salaryRanges[i % salaryRanges.length];
    const postedDaysAgo = i % 11;
    const skillStart = i % (skillsBank.length - 5);
    const skills = skillsBank.slice(skillStart, skillStart + 5);
    const slug = `${company}-${role}-${i + 1}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    jobs.push({
      id: `job-${String(i + 1).padStart(3, "0")}`,
      title: role,
      company,
      location,
      mode,
      experience,
      skills,
      source,
      postedDaysAgo,
      salaryRange,
      applyUrl: `https://careers.example.in/jobs/${slug}`,
      description: [
        `${company} is hiring a ${role} to support product and platform delivery for India-focused teams.`,
        `You will collaborate with engineers and QA to deliver production-ready features with clear timelines.`,
        `The role includes ownership of modules, code reviews, and documentation for stable handovers.`,
        `Candidates should demonstrate strong communication, practical debugging, and attention to detail.`,
      ].join("\n"),
    });
  }

  return jobs;
})();

window.JOBS_DATA = JOBS_DATA;
