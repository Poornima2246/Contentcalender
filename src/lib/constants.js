// Pipeline stages, in order. `key` is stored in the database.
export const STAGES = [
  { key: 'idea', label: 'Ideas', short: 'Idea' },
  { key: 'selected', label: 'Selected', short: 'Selected' },
  { key: 'script', label: 'Script Writing', short: 'Script' },
  { key: 'ready_to_shoot', label: 'Ready to Shoot', short: 'Ready to shoot' },
  { key: 'shooting', label: 'Shooting', short: 'Shooting' },
  { key: 'editing', label: 'Editing', short: 'Editing' },
  { key: 'ready_to_publish', label: 'Ready to Publish', short: 'Ready' },
  { key: 'scheduled', label: 'Scheduled', short: 'Scheduled' },
  { key: 'published', label: 'Published', short: 'Published' },
]
export const STAGE_BY_KEY = Object.fromEntries(STAGES.map((s) => [s.key, s]))
export const STAGE_INDEX = Object.fromEntries(STAGES.map((s, i) => [s.key, i]))

export const FORMATS = ['Reel', 'Carousel', 'Story', 'Post']
export const SOURCES = ['Client work', 'Personal experience', 'Trend', 'Research']
export const PRIORITIES = [
  { key: 'high', label: 'High', weight: 3 },
  { key: 'medium', label: 'Medium', weight: 2 },
  { key: 'low', label: 'Low', weight: 1 },
]
export const PRIORITY_BY_KEY = Object.fromEntries(PRIORITIES.map((p) => [p.key, p]))

export const DEFAULT_OBJECTIVES = ['Reach', 'Trust', 'Engagement', 'Leads']

// sticker colours (pillars + pills)
export const STICKER_COLORS = [
  { key: 'lavender', bg: '#E7DAF1', fg: '#480D69' },
  { key: 'blush', bg: '#F5DCE2', fg: '#7A2D44' },
  { key: 'butter', bg: '#F6EAB0', fg: '#6B5410' },
  { key: 'sage', bg: '#DCEAD3', fg: '#2F5A2A' },
  { key: 'sky', bg: '#D8E5F2', fg: '#244E78' },
  { key: 'peach', bg: '#F8DFCB', fg: '#7A4217' },
]
export const STICKER_BY_KEY = Object.fromEntries(STICKER_COLORS.map((c) => [c.key, c]))

export const DEFAULT_PILLARS = [
  {
    name: 'Bugs & Build Lessons',
    purpose: 'Establish technical expertise.',
    color: 'lavender',
    topics: [
      'Development problems',
      'Debugging and mistakes',
      'Frontend and backend decisions',
      'Website performance',
      'Interactive website experiments',
    ],
  },
  {
    name: 'Client Stories',
    purpose: 'Build trust and attract clients.',
    color: 'blush',
    topics: [
      'Client requirements',
      'Website planning',
      'Design decisions',
      'Project development',
      'Features and implementation',
      'Final project showcases',
    ],
  },
  {
    name: 'Digital Growth for Business Owners',
    purpose: 'Reach business owners and generate leads.',
    color: 'butter',
    topics: [
      'SEO, AEO and GEO',
      'Website vs web application',
      'Branding mistakes',
      'E-commerce tips',
      'Digital marketing education',
    ],
  },
  {
    name: 'Founder Diary',
    purpose: 'Build personal connection.',
    color: 'sage',
    topics: [
      'Running Weepek',
      'Daily work routines',
      'Business decisions',
      'Learning new technologies',
      'Client meetings',
      'Founder experiences',
    ],
  },
]

export const DEFAULT_BROLL = [
  'Morning task planning',
  'Laptop development screen recording',
  'Website design / layout work',
  'Client meeting setup (no confidential info)',
  'End-of-day work progress',
]

// editable weekly rhythm — dow: 0 = Sunday … 6 = Saturday
export const DEFAULT_WORKFLOW = [
  { dow: 1, label: 'Idea collection', kind: 'prep' },
  { dow: 2, label: 'Script writing', kind: 'prep' },
  { dow: 3, label: 'Content shooting', kind: 'prep' },
  { dow: 4, label: 'Editing', kind: 'prep' },
  { dow: 5, label: 'First post', kind: 'post' },
  { dow: 0, label: 'Second post + performance review', kind: 'post' },
]

export const DEFAULT_SETTINGS = {
  brand_name: 'CodeWithPoorni',
  founder: 'Poornima P.',
  tagline: 'Developer. Creator. Founder.',
  business: 'Weepek',
  primary_handle: '@poornimapoyyamozhi',
  business_handle: '@weepedigital',
  weekly_target: 2,
  objectives: DEFAULT_OBJECTIVES,
  workflow: DEFAULT_WORKFLOW,
  next_code: 1,
}

export const METRIC_FIELDS = [
  { key: 'views', label: 'Views' },
  { key: 'reach', label: 'Reach' },
  { key: 'likes', label: 'Likes' },
  { key: 'comments', label: 'Comments' },
  { key: 'shares', label: 'Shares' },
  { key: 'saves', label: 'Saves' },
  { key: 'profile_visits', label: 'Profile visits' },
  { key: 'followers_gained', label: 'Followers gained' },
  { key: 'enquiries', label: 'Enquiries' },
]

export const PROJECT_STATUSES = ['Planning', 'In progress', 'Review', 'Launched', 'On hold']
export const PROJECT_TYPES = ['Business website', 'E-commerce', 'Web application', 'Portfolio', 'Landing page', 'Admin / CMS', 'Other']
