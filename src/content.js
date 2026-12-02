// All text and links live here. Edit this file to update the portfolio.
export const me = {
  name: 'Ashwin A',
  role: 'Full-stack developer and Odoo specialist',
  place: 'Mangalore, India',
  intro:
    'I build websites, online stores and Odoo modules for real businesses. I also help those businesses get found on search.',
  email: 'ashwinambar2002@gmail.com',
  linkedin: 'https://linkedin.com/in/ashwinambar',
  github: 'https://github.com/Ashwin-A21',
};

// Project names, links and screenshots are deliberately left out of the site.
// Only the type of work is shown; the pictures in public/redacted are unreadable.
export const projects = [
  { kind: 'Online store', img: '/redacted/1.jpg', stack: 'E-commerce, catalogue, SEO' },
  { kind: 'Product catalogue', img: '/redacted/2.jpg', stack: 'Responsive catalogue, healthcare' },
  { kind: 'Hospital ERP', img: '/redacted/3.jpg', stack: 'Odoo 17, Python, PostgreSQL' },
];

export const more = [
  { kind: 'Web studio site', stack: 'Custom websites, branding' },
  { kind: 'Interior studio site', stack: 'Animation, local SEO' },
  { kind: 'Agency website', stack: 'HTML, CSS, JS, UI/UX' },
  { kind: 'Corporate website', stack: 'Responsive layout' },
  { kind: 'Desktop cafeteria system', stack: 'Django, Python, Electron' },
];

export const askLink = (what) =>
  `mailto:${me.email}?subject=${encodeURIComponent(`Walkthrough: ${what}`)}`;

// Employer names are confidential too: only the role and the kind of work are shown.
export const jobs = [
  { when: 'May 2026 to now', role: 'Web developer and digital marketing', place: 'Business websites', text: 'Building and marketing company websites: development, technical SEO and content.' },
  { when: '2025', role: 'Odoo and backend developer', place: 'ERP company', text: 'Custom accounting, payroll, attendance and Gantt modules, plus deployments for international clients.' },
  { when: 'Startup', role: 'UI/UX developer, core team', place: 'Design startup', text: 'Built interfaces and led the design system.' },
  { when: 'Startup', role: 'Odoo ERP developer', place: 'ERP startup', text: 'Module development and system architecture for enterprise clients.' },
];

export const skills = [
  { name: 'ERP', items: ['Odoo 17 modules', 'Accounting reports', 'Payroll and attendance', 'XML and QWeb'] },
  { name: 'Web', items: ['React and Node.js', 'Three.js and GSAP', 'HTML, CSS, JS', 'Electron apps'] },
  { name: 'Mobile', items: ['Flutter and Dart', 'Android and iOS', 'Cross-platform', 'Performance tuning'] },
  { name: 'Automation', items: ['n8n workflows', 'WhatsApp API', 'REST integrations', 'Chatbots'] },
];
