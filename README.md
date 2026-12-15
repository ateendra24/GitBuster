<div align="center">
  <h1>GitBuster</h1>
  <p><strong>AI-Powered GitHub Repository Analyzer & Chat Assistant</strong></p>
  
  [![Next.js](https://img.shields.io/badge/Next.js-15.3-black?logo=next.js)](https://nextjs.org/)
  [![React](https://img.shields.io/badge/React-19-61dafb?logo=react)](https://reactjs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://www.typescriptlang.org/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwind-css)](https://tailwindcss.com/)
  [![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
  
  <p>
    <a href="#features">Features</a> •
    <a href="#demo">Demo</a> •
    <a href="#getting-started">Getting Started</a> •
    <a href="#tech-stack">Tech Stack</a> •
    <a href="#project-structure">Structure</a> •
    <a href="#contributing">Contributing</a>
  </p>
</div>

---

![Homepage](./public/og-image.png)

## About

**GitBuster** is an intelligent GitHub repository analyzer that leverages AI to help developers understand codebases faster. Simply paste a GitHub repository URL, and GitBuster will analyze the entire codebase, providing interactive visualizations, dependency graphs, and an AI-powered chat interface to answer questions about the code.

Perfect for:

- **Code Review**: Quickly understand new repositories
- **Learning**: Explore open-source projects with AI guidance
- **Onboarding**: Help new team members navigate large codebases
- **Development**: Get instant answers about project structure and implementation

## Features

### Core Features

- **AI Chat Assistant**: Streaming Q&A about any codebase powered by Gemini, with syntax-highlighted code blocks and LaTeX math rendering
- **Contextual Follow-Up Chips**: 2–3 clickable, repo-specific follow-up questions generated after each AI answer with zero extra API calls
- **Clickable File References**: Inline file paths (including line numbers like `src/app/main.py:42`) link directly to GitHub in a new tab
- **Interactive Architecture Diagram**: GitDiagram-style **Diagram** tab (`New`) mapping real components, API flows, and persistence layers using AI (cached in Redis for 7 days, with a multi-column auto-layout fallback). Features:
  - Pure-SVG monochrome layout matched to the site theme in dark & light mode
  - Full-height scrollable canvas starting at `100%` zoom, plus slow cursor-centered `Ctrl/⌘ + Scroll` zoom and zoom-out floor
  - Hover highlighting for cards and connected arrows/labels without dimming unrelated elements
  - Clickable cards opening exact files/folders on GitHub, search highlighting, and **SVG / 2× PNG** export
- **Repository Visualization**: Interactive circle-packing visualization of repository structure using D3.js
- **Dependency Graph**: Visualize project dependencies and their relationships
- **Quick Actions**: Pre-built prompts for common analysis tasks
- **Persistent Chat History & Bookmarks**: Saves per-repo chat threads, recently visited repos, and bookmarks in `localStorage` (accessible from the sidebar and homepage)
- **Bring Your Own API Key (BYOK)**: Optional modal to add a custom Gemini API key and bypass daily rate limits

### 🎨 User Experience

- **Dark/Light Mode**: Seamless theme switching with `next-themes`
- **Responsive Design**: Optimized for desktop, tablet, and mobile devices
- **Smooth Animations**: Framer Motion powered transitions and themed multi-step loading screen
- **Session-Aware Caching**: Refreshing or revisiting a repo within an active session skips re-cloning and does not increment the daily process limit
- **Clean Error Handling**: Surfaces readable error messages instead of raw API payloads

### 🔒 Observability & Additional Features

- **Feedback & Telemetry**: Like/dislike feedback, anonymous returning-user IDs, query/repo/model trace tags, and Gemini token usage reported to Langfuse
- **Privacy First**: Clear terms of service, privacy policy, and cookie policy
- **Health Check**: Monitor backend service status
- **FAQ Section**: Comprehensive answers to common questions

## Getting Started

### Prerequisites

- **Node.js** 18.x or higher
- **npm** or **yarn** or **pnpm**
- **Git**

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/ateendra24/gitbuster.git
   cd gitbuster
   ```

2. **Install dependencies**

   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   ```

3. **Set up environment variables**

   Create a `.env` or `.env.local` file in `front/`:

   ```env
   BACKEND_URL=http://127.0.0.1:8000
   UPSTASH_REDIS_REST_URL=your_upstash_redis_url
   UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_token
   REPOPROCESS_MAX_REQUESTS=30
   REPO_MAX_MESSAGES_PER_DAY=50
   # Optional: raises GitHub API rate limit for the Diagram & Visualizer tabs
   NEXT_PUBLIC_GITHUB_TOKEN=your_github_token
   ```

4. **Run the development server**

   ```bash
   npm run dev
   # or
   yarn dev
   # or
   pnpm dev
   ```

5. **Open your browser**

   Navigate to [http://localhost:3000](http://localhost:3000)

### Build for Production

```bash
npm run build
npm run start
```

## Tech Stack

### Frontend Framework

- **[Next.js 15.3](https://nextjs.org/)** - React framework with App Router
- **[React 19](https://reactjs.org/)** - UI library
- **[TypeScript 5](https://www.typescriptlang.org/)** - Type safety

### Styling & UI

- **[Tailwind CSS 4](https://tailwindcss.com/)** - Utility-first CSS
- **[shadcn/ui](https://ui.shadcn.com/)** - Component library
- **[Radix UI](https://www.radix-ui.com/)** - Headless UI primitives
- **[Framer Motion](https://www.framer.com/motion/)** - Animation library
- **[Lucide React](https://lucide.dev/)** - Icon library

### Data Visualization & Markdown

- **Custom Pure-SVG Architecture Canvas** - GitDiagram-style interactive system diagram with SVG/PNG export
- **[D3.js](https://d3js.org/)** - Repository & dependency visualizations
- **[React Markdown](https://github.com/remarkjs/react-markdown)** with **KaTeX** (`remark-math` / `rehype-katex`) - Formatted answers and math rendering
- **[React Syntax Highlighter](https://github.com/react-syntax-highlighter/react-syntax-highlighter)** - Code highlighting

### State, Persistence & Rate Limiting

- **[Upstash Redis](https://upstash.com/)** - Serverless rate limiting and session/diagram caching
- **[Axios](https://axios-http.com/)** - HTTP client
- **[Sonner](https://sonner.emilkowal.ski/)** - Toast notifications
- **[React Use](https://github.com/streamich/react-use)** - React hooks library

### Analytics

- **[Vercel Analytics](https://vercel.com/analytics)** & **[Microsoft Clarity](https://clarity.microsoft.com/)** - Usage analytics

### Development Tools

- **[ESLint](https://eslint.org/)** - Code linting
- **[TypeScript ESLint](https://typescript-eslint.io/)** - TypeScript linting
- **[PostCSS](https://postcss.org/)** - CSS processing

## Project Structure

```
front/
├── src/
│   ├── app/                      # Next.js App Router pages
│   │   ├── (routes)/             # Route groups
│   │   │   ├── [username]/[repo]/ # Dynamic repo page
│   │   │   ├── about/            # About page
│   │   │   ├── faq/              # FAQ page
│   │   │   ├── health/           # Health check page
│   │   │   ├── privacy/          # Privacy policy
│   │   │   ├── terms/            # Terms of service
│   │   │   └── cookies/          # Cookie policy
│   │   ├── home/                 # Home page
│   │   ├── layout.tsx            # Root layout
│   │   ├── page.tsx              # Landing page
│   │   └── globals.css           # Global styles
│   │
│   ├── components/               # Reusable components
│   │   ├── app-sidebar.tsx       # Repo sidebar with Diagram "New" badge, bookmarks & recents
│   │   ├── common/
│   │   │   └── ApiKeyModal.tsx   # Custom Gemini API key modal (BYOK)
│   │   ├── ui/                   # shadcn/ui components
│   │   ├── magicui/              # Custom UI components
│   │   ├── layout/               # Layout components
│   │   │   ├── BaseNavbar.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── Navbar.tsx
│   │   │   └── RepoPageNavbar.tsx
│   │   ├── icons/                # Icon components
│   │   ├── pages/
│   │   │   └── repopage/
│   │   │       ├── ArchitectureCanvas.tsx # Pure-SVG GitDiagram-style renderer
│   │   │       ├── Chat.tsx               # Streaming chat, follow-ups, file links, persistence
│   │   │       ├── DependencyGraph.tsx    # Dependency graph
│   │   │       ├── Details.tsx            # Repository metadata & stats
│   │   │       ├── FolderStructure.tsx    # Diagram tab workspace (zoom/scroll/export)
│   │   │       ├── QuickActions.tsx       # Pre-built prompt chips
│   │   │       └── RepoVisualizer.tsx     # D3 circle-packing visualization
│   │   └── Wrappers/             # Layout wrappers
│   │
│   ├── containers/               # Page containers
│   │   ├── aboutpage/            # About page sections
│   │   ├── homepage/             # Home page sections (with saved/recent repo pills)
│   │   ├── repopage/             # Repository page sections
│   │   ├── faq-page/             # FAQ sections
│   │   └── [policy-pages]/       # Policy page sections
│   │
│   ├── config/                   # Configuration files
│   │   └── siteConfig.js         # Site configuration
│   │
│   ├── lib/                      # Utility functions
│   │   ├── apiKey.ts             # Custom Gemini API key storage
│   │   ├── repoDiagram.ts        # Diagram graph types, fallback layout & Mermaid export
│   │   ├── repoStorage.ts        # Chat history, bookmarks, recents & anon user ID
│   │   └── utils.ts              # Helper utilities
│   │
│   ├── hooks/                    # Custom React hooks
│   │   └── use-mobile.ts         # Mobile detection hook
│   │
│   └── types/                    # TypeScript type definitions
│       └── repo.ts               # Repository types
│
├── public/                       # Static assets
├── pages/                        # API proxy routes
│   └── api/
│       ├── architecture-diagram.js # AI architecture diagram proxy
│       ├── chat.js                 # Streaming chat API proxy (rate-limited)
│       ├── feedback.js             # Langfuse feedback scoring proxy
│       ├── health.js               # Health check endpoint
│       └── process-repo.js         # Session-aware repo processing stream proxy
│
├── components.json               # shadcn/ui configuration
├── next.config.ts                # Next.js configuration
├── tailwind.config.ts            # Tailwind CSS configuration
├── tsconfig.json                 # TypeScript configuration
└── package.json                  # Dependencies
```

## Architecture

### Feature-Based Organization

The project follows a **feature-based architecture** where components are organized by their purpose:

- **`/app`**: Next.js 15 App Router with file-based routing
- **`/components`**: Shared, reusable UI components
- **`/containers`**: Page-level containers that compose components
- **`/features`**: Feature-specific logic and components (planned)
- **`/lib`**: Utility functions and helpers
- **`/hooks`**: Custom React hooks for shared logic
- **`/types`**: TypeScript type definitions

### Key Design Patterns

- **Component Composition**: Small, focused components composed into larger features
- **Separation of Concerns**: UI, business logic, and data fetching separated
- **Type Safety**: Comprehensive TypeScript coverage
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Accessibility**: ARIA labels and keyboard navigation support

## Key Components

### Repository Analysis

- **`ArchitectureCanvas`**: Pure-SVG GitDiagram-style renderer with monochrome zinc theming, hover connection highlighting, and obstacle-aware edge labels
- **`FolderStructure` (Diagram tab)**: Scrollable full-height diagram workspace with `100%` default zoom, cursor-centered `Ctrl/⌘ + Scroll` zoom, search highlighting, and SVG/PNG export
- **`RepoVisualizer`**: Interactive D3 circle-packing visualization of repository structure
- **`DependencyGraph`**: Interactive dependency relationship graph
- **`Details`**: Repository metadata and statistics

### Chat Interface

- **`Chat`**: Streaming AI chat interface with contextual follow-up chips, clickable GitHub file links, feedback buttons, `localStorage` persistence, and Clear Chat
- **`CodeBlock`**: Syntax-highlighted code display with copy-to-clipboard
- **`QuickActions`**: Pre-built analysis prompts tagged for telemetry
- **`ApiKeyModal`**: Optional custom Gemini API key dialog (BYOK)

### Layout & Navigation

- **`AppSidebar`**: Repository navigation (`Chat`, `Diagram` with `New` badge, `Details`, `Repo Visualizer`, `Dependencies`), bookmark toggle, and saved/recent repos list
- **`BaseNavbar`**: Main navigation with theme toggle
- **`RepoPageNavbar`**: Repository-specific navigation
- **`Footer`**: Site footer with links
- **`PageWrapper`**: Consistent page layout wrapper

## Contributing

Contributions are welcome! Please follow these steps:

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Commit your changes**
   ```bash
   git commit -m 'Add amazing feature'
   ```
4. **Push to the branch**
   ```bash
   git push origin feature/amazing-feature
   ```
5. **Open a Pull Request**

### Development Guidelines

- Follow the existing code style and structure
- Write meaningful commit messages
- Add TypeScript types for new code
- Test thoroughly before submitting
- Update documentation as needed

## License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

## Author

**Ateendra**

- Twitter: [@ateendra24](https://x.com/ateendra24)
- GitHub: [@ateendra24](https://github.com/ateendra24)
- LinkedIn: [ateendra24](https://www.linkedin.com/in/ateendra24)

## Acknowledgments

- [Next.js](https://nextjs.org/) for the amazing framework
- [Vercel](https://vercel.com/) for hosting and deployment
- [shadcn/ui](https://ui.shadcn.com/) for beautiful components
- [D3.js](https://d3js.org/) for powerful visualizations
- All open-source contributors

## Contact & Support

- **Feedback**: [Submit feedback](https://forms.gle/c97P7ov41tSL9nom8)
- **Issues**: [GitHub Issues](https://github.com/ateendra24/gitbuster/issues)
- **Discussions**: [GitHub Discussions](https://github.com/ateendra24/gitbuster/discussions)

---

<div align="center">
  <p>Made by <a href="https://github.com/ateendra24">Ateendra</a></p>
  <p>Star this repo if you find it helpful</p>
</div>
