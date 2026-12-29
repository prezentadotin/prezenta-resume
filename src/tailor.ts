import { type Resume, newId, printable } from "./model"

// Compares a job description with a resume, and reorders the resume so the matching parts come
// first. It runs on plain rules, in the browser. It never writes or changes a claim: every word
// in the result was already in the resume, or was added by the person.

/** Skills worth spotting in any job description. Alternatives after "=" count as the same skill. */
const LEXICON = `
AWS=Amazon Web Services;Azure;Google Cloud=GCP;Kubernetes=K8s;Docker;Terraform;Ansible;Helm;Argo CD=ArgoCD;GitOps;Jenkins
GitHub Actions;GitLab CI;CI/CD=CICD=Continuous Integration=Continuous Delivery;Prometheus;Grafana;Datadog;Splunk;ELK Stack=ELK
Observability;Linux;Bash=Shell Scripting;Python;Java;JavaScript;TypeScript;Golang;C++;C#;.NET;Ruby;Rust;PHP;Kotlin;Swift;Scala
React=React.js=ReactJS;Next.js=NextJS;Angular;Vue=Vue.js;Node.js=NodeJS;Express.js;Django;Flask;FastAPI;Spring Boot;GraphQL
REST APIs=REST API=RESTful;Microservices;HTML;CSS;Tailwind CSS;SQL;PostgreSQL=Postgres;MySQL;MongoDB;Redis;Elasticsearch;Kafka;RabbitMQ
Snowflake;BigQuery;Spark;Airflow;Hadoop;ETL;Data Modeling=Data Modelling;Data Analysis=Data Analytics;Machine Learning=ML;Deep Learning;NLP=Natural Language Processing
PyTorch;TensorFlow;Pandas;Power BI;Tableau;Statistics;Git;System Design;Unit Testing;Test Automation;Selenium;Cypress;Playwright
Agile;Scrum;Kanban;Jira;Confluence;Incident Management;On-call;SRE=Site Reliability;DevOps;DevSecOps;Networking;Security;IAM
Figma;Adobe XD;Photoshop;Illustrator;InDesign;Lightroom;Premiere Pro;After Effects;UX Research=User Research;Wireframing;Prototyping;Design Systems;Accessibility;Branding
SEO;SEM;Google Analytics;Content Marketing;Content Strategy;Copywriting;Copyediting;Social Media;Email Marketing;CRM;Salesforce;HubSpot
Excel;Financial Modeling=Financial Modelling;Forecasting;Budgeting;Accounting;Auditing=Audit;Risk Management;Compliance;GST;Tally;SAP
Project Management;Product Management;Program Management;Stakeholder Management;Change Management;Vendor Management;Procurement;Supply Chain;Logistics;Operations
Leadership;Mentoring=Mentorship;Communication;Negotiation;Presentation;Teamwork=Collaboration;Problem Solving=Problem-solving;Customer Service=Customer Support;Recruitment=Recruiting;Training
AutoCAD;Revit;BIM;STAAD Pro;ETABS;SolidWorks;MATLAB;PLC;SCADA;Six Sigma;Lean Manufacturing;Quality Assurance=QA;Quality Control;Structural Design;Cost Estimation
Patient Care;Clinical Research;Electronic Health Records=EHR=EMR;Diagnosis;Infection Control;BLS;ACLS;Pharmacology;Public Health
Curriculum Development=Curriculum Design;Lesson Planning;Classroom Management;Assessment;E-learning=eLearning;Academic Research
Litigation;Arbitration;Contract Drafting;Contract Review;Legal Research;Due Diligence;Intellectual Property;Mergers & Acquisitions=M&A;Corporate Law
Editing;Journalism;Fact-checking;Proofreading;Data Journalism;Music Production;Sound Design;Mixing;Mastering;Photography;Video Editing
Personal Training;Nutrition;Strength Training;Program Design;Customer Relations
`.split(/[;\n]/).map(s => s.trim()).filter(Boolean).map(s => s.split("="))

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** Whole-term match that copes with C++, .NET and CI/CD, where \b does not work. */
function pattern(term: string): RegExp {
  // Very short names (Go, R, C) and "SAP"-like codes are only a skill when the case matches
  const flags = term.length <= 3 ? "gu" : "giu"
  return new RegExp(`(?<![\\p{L}\\p{N}+#])${escape(term).replace(/[ -]/g, "[\\s-]+")}(?![\\p{L}\\p{N}+#])`, flags)
}

const count = (text: string, terms: string[]) =>
  terms.reduce((n, t) => n + (text.match(pattern(t))?.length ?? 0), 0)

const ALIASES = new Map(LEXICON.flatMap(terms => terms.map(t => [t.toLowerCase(), terms] as const)))
const aliasesOf = (term: string) => ALIASES.get(term.toLowerCase()) ?? [term]

export interface Keyword { term: string; count: number; inResume: boolean }

const workText = (w: Resume["work"][number]) => [w.role, ...w.bullets, ...w.tags].join("\n")
const projectText = (p: Resume["projects"][number]) => [p.name, p.description, ...p.bullets, ...p.tags].join("\n")

/** Everything a reader of the printed resume would see. */
export function resumeText(resume: Resume): string {
  const r = printable(resume)
  return [
    r.headline, r.summary, ...r.work.map(workText), ...r.projects.map(projectText),
    ...r.skills.flatMap(s => [s.name, ...s.items]), ...r.education.map(e => e.degree),
    ...r.certifications.flatMap(c => [c.name, c.issuer]), ...r.extras.flatMap(x => [x.title, ...x.items]),
  ].join("\n")
}

/** Skills the job description asks for, most-mentioned first. */
export function findKeywords(job: string, resume: Resume): Keyword[] {
  // The person's own skills are looked for too, so niche terms outside the list still count
  const own = [...resume.skills.flatMap(s => s.items), ...resume.work.flatMap(w => w.tags), ...resume.projects.flatMap(p => p.tags)]
    .map(s => s.trim()).filter(s => s.length > 1 && s.length < 50 && !ALIASES.has(s.toLowerCase()))
  const seen = new Set<string>()
  const text = resumeText(resume)
  return [...LEXICON, ...own.map(s => [s])]
    .filter(([t]) => !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase()))
    .map(terms => ({ term: terms[0], count: count(job, terms), inResume: count(text, terms) > 0 }))
    .filter(k => k.count > 0)
    .sort((a, b) => b.count - a.count)
}

export interface Tailored { resume: Resume; changes: string[] }

/** Moves matching skills, bullets and projects up. Jobs stay in date order. */
export function tailorResume(resume: Resume, keywords: Keyword[]): Tailored {
  const terms = keywords.map(k => aliasesOf(k.term))
  const score = (text: string) => terms.filter(t => count(text, t) > 0).length
  const changes: string[] = []

  /** Stable sort by score; reports whether anything moved. */
  function rank<T>(items: T[], text: (i: T) => string): { items: T[]; moved: boolean } {
    const sorted = items.map((item, i) => ({ item, i, s: score(text(item)) })).sort((a, b) => b.s - a.s || a.i - b.i)
    return { items: sorted.map(x => x.item), moved: sorted.some((x, i) => x.i !== i) }
  }

  const groups = resume.skills.map(g => {
    const r = rank(g.items, s => s)
    return { group: { ...g, items: r.items }, moved: r.moved }
  })
  const skills = rank(groups.map(g => g.group), g => g.items.join("\n"))
  if (skills.moved || groups.some(g => g.moved)) changes.push("Moved matching skills to the front")

  const work = resume.work.map(w => {
    const r = rank(w.bullets, b => b)
    if (r.moved && !w.hidden) changes.push(`Moved matching bullets up in ${[w.role, w.company].filter(Boolean).join(", ")}`)
    return { ...w, bullets: r.items }
  })

  const projects = rank(resume.projects, projectText)
  if (projects.moved) changes.push("Put the most relevant projects first")

  return { resume: { ...resume, skills: skills.items, work, projects: projects.items }, changes }
}

/** Adds a skill the person says they have. */
export function addSkill(resume: Resume, term: string): Resume {
  const at = resume.skills.findIndex(g => !g.hidden && /^(additional|other)\b/i.test(g.name))
  if (at < 0) return { ...resume, skills: [...resume.skills, { id: newId(), name: "Additional", items: [term] }] }
  return { ...resume, skills: resume.skills.map((g, i) => (i === at ? { ...g, items: [...g.items, term] } : g)) }
}
