// Project Content Engine — turns one client project into content angles.
// These are TEMPLATE-based suggestions filled in with the project's own details (no AI call, nothing is published or
// saved until you pick them). Each angle has a stable `angle` key so already-added ones can be marked.

const clip = (s, n = 140) => {
  const t = (s || '').replace(/\s+/g, ' ').trim()
  return t.length > n ? t.slice(0, n - 1) + '…' : t
}
const first = (s) => (s || '').split(/\n|;|•|- /).map((x) => x.trim()).filter(Boolean)[0] || ''

export const ANGLES = [
  { key: 'requirements', label: 'Client requirements', pillar: 'Client Stories', topic: 'Client requirements', objective: 'Trust' },
  { key: 'planning', label: 'Website planning', pillar: 'Client Stories', topic: 'Website planning', objective: 'Trust' },
  { key: 'uiux', label: 'UI/UX decisions', pillar: 'Client Stories', topic: 'Design decisions', objective: 'Engagement' },
  { key: 'challenge', label: 'Development challenges', pillar: 'Bugs & Build Lessons', topic: 'Development problems', objective: 'Reach' },
  { key: 'feature', label: 'New features', pillar: 'Client Stories', topic: 'Features and implementation', objective: 'Reach' },
  { key: 'admin', label: 'Admin dashboard', pillar: 'Client Stories', topic: 'Features and implementation', objective: 'Leads' },
  { key: 'cms', label: 'CMS functionality', pillar: 'Digital Growth for Business Owners', topic: 'Website vs web application', objective: 'Leads' },
  { key: 'beforeafter', label: 'Before & after', pillar: 'Client Stories', topic: 'Project development', objective: 'Trust' },
  { key: 'showcase', label: 'Final showcase', pillar: 'Client Stories', topic: 'Final project showcases', objective: 'Leads' },
]

export function suggestForProject(p) {
  const name = p.name || 'this project'
  const cat = p.category || 'a local business'
  const type = (p.type || 'website').toLowerCase()
  const req = first(p.requirements)
  const feat = first(p.features)
  const prob = first(p.problems)
  const desc = clip(p.description, 120)

  const S = (angle, title, hook, description, format = 'Reel') => ({ angle, title, hook, description, format })

  const list = [
    S('requirements', `What ${cat} actually needs from a ${type}`, `A ${cat} came to me and asked for one thing…`,
      `Walk through what the client asked for${req ? ` (e.g. "${clip(req, 80)}")` : ''} and what that really means for the build.`),
    S('requirements', `Client said "${req ? clip(req, 50) : 'just make it look good'}" — here's what I heard`, `Clients don't say what they mean. Here's the translation.`,
      'Decoding a real client brief: what was said vs. what was needed.', 'Carousel'),
    S('planning', `How I planned the ${type} for ${name} before writing code`, `I never open VS Code first. Here's what I do instead.`,
      'Sitemap, page goals, content gathering and the order of work — shown on screen.'),
    S('uiux', `One design decision on ${name} that changed everything`, `This one layout choice made the whole page feel different.`,
      `Show the before/after of a UI/UX choice made for ${name}${desc ? ` — ${desc}` : ''}.`),
    S('challenge', prob ? `The problem I had to solve on ${name}: ${clip(prob, 60)}` : `The bug that cost me hours on ${name}`, `Everything was working… until it wasn't.`,
      prob ? `Explain the problem ("${clip(prob, 90)}"), what failed, and how it was fixed.` : 'Describe a real challenge hit during this project, what failed and how it was fixed.'),
    S('feature', feat ? `Building "${clip(feat, 50)}" for a ${cat}` : `A feature I built for a ${cat} (and why they needed it)`, `This feature takes 10 seconds to use and saves hours.`,
      feat ? `Screen-record the feature: ${clip(feat, 100)}.` : 'Screen-record a feature from the project and explain the business reason.'),
    S('admin', `The admin dashboard I built so my client never calls me to edit text`, `My client updates their site without touching code.`,
      `Demo the admin panel built for ${name}: what the owner can control on their own.`),
    S('cms', `Why a ${cat} needs a CMS (not just a static website)`, `If your site can't be edited by you, it's already outdated.`,
      'Explain CMS vs static site in plain language, using this project as the example.', 'Carousel'),
    S('beforeafter', `Before & after: ${name}`, `Look at what this ${cat} had before. Now look at this.`,
      'Side-by-side of the old site (or no site) vs the new build. Remove anything confidential.'),
    S('showcase', `Final reveal: ${name}`, `It's live. Here's the full walkthrough.`,
      `Full-site walkthrough of ${name}${p.type ? ` (${p.type})` : ''}, key pages, then a call-to-action for business owners.`),
    S('showcase', `3 things I'd tell any ${cat} before building a website`, `Before you hire anyone for your website, know these 3 things.`,
      'Lessons learned from this project turned into advice for business owners.', 'Carousel'),
  ]
  // stable id per suggestion (angle + nth occurrence) so already-added ones can be marked
  const seen = {}
  return list.map((s) => {
    seen[s.angle] = (seen[s.angle] || 0) + 1
    return { ...s, sid: `${s.angle}-${seen[s.angle]}` }
  })
}

/** Angle info lookup */
export const angleInfo = (key) => ANGLES.find((a) => a.key === key)
