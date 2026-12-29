import { type Resume, resumeSchema } from "./model"

export const EXAMPLE: Resume = resumeSchema.parse({
  name: "Alex Kumar",
  headline: "Senior DevOps Engineer",
  email: "alex@example.com",
  phone: "+91 98765 43210",
  location: "Bengaluru, India",
  links: ["linkedin.com/in/example", "github.com/example"],
  summary: "DevOps engineer with five years of experience running Kubernetes platforms and delivery pipelines. Focused on fast, safe releases and on tools that other engineers enjoy using.",
  work: [
    {
      id: "w1", role: "Senior DevOps Engineer", company: "TechCorp Ltd", location: "Bengaluru", dates: "Mar 2022 – Present",
      bullets: [
        "Cut deployment time by 60% by moving 40 services to a GitOps pipeline",
        "Built self-healing infrastructure used every day by 50 engineers",
        "Set up on-call dashboards and alerts that halved the time to find a fault",
      ],
      tags: ["AWS", "Kubernetes", "Argo CD", "Terraform"],
    },
    {
      id: "w2", role: "DevOps Engineer", company: "StartupXYZ", location: "Chennai", dates: "Jun 2020 – Feb 2022",
      bullets: [
        "Split one large application into 15 services without downtime",
        "Saved ₹33 lakh a year by resizing and scheduling cloud servers",
      ],
      tags: ["Google Cloud", "Docker", "Jenkins"],
    },
  ],
  projects: [
    {
      id: "p1", name: "Zero-Downtime Deploy Platform", dates: "2023", link: "github.com/example/deploy",
      description: "Blue/green releases for Kubernetes, with automatic checks and rollback.",
      bullets: [], tags: ["Helm", "Argo CD", "Go", "Prometheus"],
    },
    {
      id: "p2", name: "Internal Developer Portal", dates: "2022", link: "",
      description: "Self-service site where engineers create their own staging environments.",
      bullets: [], tags: ["React", "FastAPI", "PostgreSQL"],
    },
  ],
  skills: [
    { id: "s1", name: "Cloud and infrastructure", items: ["AWS", "Kubernetes", "Terraform", "Docker"] },
    { id: "s2", name: "Languages", items: ["Python", "Go", "Bash"] },
    { id: "s3", name: "Monitoring", items: ["Prometheus", "Grafana", "ELK Stack"] },
  ],
  education: [{ id: "e1", degree: "B.E. Computer Science", school: "Anna University", dates: "2016 – 2020", score: "8.4 CGPA" }],
  certifications: [
    { id: "c1", name: "AWS Solutions Architect Professional", issuer: "Amazon Web Services", date: "2023" },
    { id: "c2", name: "Certified Kubernetes Administrator", issuer: "CNCF", date: "2022" },
  ],
  extras: [],
})
