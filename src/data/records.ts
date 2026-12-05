/**
 * The records in the crate on the landing page. Each one is a section of the
 * site: pull it from the crate and its disc goes on the player.
 * Content here comes from the resume (~/Desktop/important/Rishabh_Sabnavis_Resume.pdf).
 */

export type RecordId = 'projects' | 'experience' | 'personal' | 'contact';

export type CrateRecord = {
  id: RecordId;
  title: string;
  /** Center label color of the vinyl once it is on the player. */
  label: string;
};

/** Front of the crate first. */
export const records: CrateRecord[] = [
  { id: 'projects', title: 'Projects', label: '#b8e04b' },
  { id: 'experience', title: 'Experience', label: '#b8e04b' },
  { id: 'personal', title: 'Personal', label: '#b8e04b' },
  { id: 'contact', title: 'Contact', label: '#b8e04b' },
];

export type Role = {
  org: string;
  role: string;
  dates: string;
  notes: string[];
};

export const experience: Role[] = [
  {
    org: 'Hattori Lab, UT Southwestern Medical Center',
    role: 'Software Research Intern',
    dates: 'Jul 2025 to Jun 2026',
    notes: [
      '**Python API automation** that made neural pathway processing **over 30x faster** and cut manual work by **95%**',
      '**React** and **FastAPI** app for exploring neural data on **138,000+ cells**, with **sub-second queries** for **30+ concurrent users**',
    ],
  },
  {
    org: 'NRVE',
    role: 'Software Engineering Intern',
    dates: 'Jun 2025 to Aug 2025',
    notes: [
      '**REST APIs** for auth, music generation and real-time sync on **MongoDB** and **AWS API Gateway**, cutting response latency **45%**',
      'AI music generation on **AWS SageMaker** with **AudioCraft** in **PyTorch**: custom tracks by artist, genre and tempo, **tripling module retention**',
    ],
  },
  {
    org: 'National Geospatial-Intelligence Agency',
    role: 'Software Engineering Intern',
    dates: 'Jun 2023 to Aug 2023',
    notes: [
      '**Python** tooling to organize **NASA lunar metadata** across **3 file types**, speeding up image rendering and simulation by **10%**',
      'Labeled satellite imagery to train **computer vision** models, raising **F1 past 0.7**',
    ],
  },
];

export const skills = [
  'Python', 'TypeScript', 'Java', 'C++', 'SQL', 'Swift',
  'React', 'FastAPI', 'Next.js', 'PyTorch', 'LangGraph',
  'Docker', 'AWS', 'PostgreSQL', 'Twilio', 'LiveKit',
];

/** Photos for the Personal record's booklet. Images live in public/assets/personal/. */
export type Photo = {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
};

export const personalPhotos: Photo[] = [
  {
    src: '/assets/personal/raftaar-nationals.webp',
    alt: 'The Raftaar team in teal scrubs crowded around a trophy and a purple flag on stage',
    caption: 'Winning Nationals with Raftaar',
    width: 1024,
    height: 768,
  },
  {
    src: '/assets/personal/santa-monica.webp',
    alt: 'Rishabh at night in front of the neon Pier Burger sign on the Santa Monica Pier',
    caption: 'Santa Monica, California: my favorite place in the world',
    width: 480,
    height: 360,
  },
  {
    src: '/assets/personal/performing.webp',
    alt: 'Rishabh mid-kick on stage with the dance team in vests and ties, a Charlie Chaplin silhouette on the screen behind them',
    caption: 'Performing on stage',
    width: 1086,
    height: 724,
  },
  {
    src: '/assets/personal/djing.webp',
    alt: 'Rishabh DJing on a controller and laptop at a small table, lit by a purple wall light',
    caption: "DJ'ing",
    width: 928,
    height: 696,
  },
];
