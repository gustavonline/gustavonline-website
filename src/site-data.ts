import { familyHref } from "./family/preview";

// Project names, icons and copy come from the generated GitHub profile data.

export const siteData = {
  brand: "gustavonline" as const,
  navBrand: "gustavonline",
  name: "Gustav Anderson",
  portrait: "/assets/gustav-natural-192.webp",
  identityMark: "/assets/gustav-g.svg",
  identityMarkDark: "/assets/gustav-g-dark.svg",
  email: "hello@gustavonline.com",
  themeStorageKey: "gustavonline-theme",
  seo: {
    homeTitle: "Gustav Anderson | gustavonline",
    newsletterTitle: "Newsletter | gustavonline",
    description:
      "online sourdough dad. My girlfriend bakes sourdough, I stole her method to help businesses own their data and context. Personal desk, writing and open-source projects from Denmark.",
    newsletterDescription:
      "Short Monday letters from my desk on building lean businesses, owning data and context, and life in Denmark.",
    ogTitle: "Gustav Anderson | gustavonline",
    ogImage: "/assets/social-preview.png?v=20261222",
  },
  profile: {
    role: "Founder",
    headline: "See what I am building. Take what is useful.",
    intro:
      "I work with data, AI and software and share what I learn along the way.",
  },
  selectedWork: {
    title: "Current work",
    moreTitle: "More projects",
  },
  newsletter: {
    label: "Notes from the work",
    support: "Get ideas and lessons from my projects with data, AI and software. Take what fits the work you are doing.",
    submitLabel: "Join free",
    placeholder: "Email address",
    loading: "Submitting...",
    success: "You are on the list.",
    error: "Signup ran into an error.",
  },
  writing: {
    label: "Notes",
    loadingLabel: "Checking notes",
  },
  floatingCards: [
    {
      src: "/assets/quote-card.png",
      alt: "I wanna see what happens if I don't give up",
      variant: "quote",
    },
    {
      src: "/assets/office-sun-desk.jpg",
      alt: "Sunlit office desk setup",
      variant: "office-sun",
    },
    {
      src: "/assets/office-ai-desk.jpg",
      alt: "Office desk with laptop and light",
      variant: "office-ai",
    },
    {
      src: "/assets/macintosh.jpg",
      alt: "Macintosh-inspired setup",
      variant: "macintosh",
    },
    {
      src: "/assets/office-window-desk.jpg",
      alt: "Window-side office desk setup",
      variant: "office-window",
    },
    {
      src: "/assets/onlinesourdough-content-publishing-desk-640.png",
      alt: "OnlineSourdough content publishing desk",
      variant: "pixel-content",
    },
    {
      src: "/assets/onlinesourdough-complete-bake-workstation-640.png",
      alt: "OnlineSourdough Complete Bake workstation",
      variant: "pixel-bake",
    },
    {
      src: "/assets/arcitai-city-workshop-640.jpg",
      alt: "Arc’IT AI city and workshop",
      variant: "arc-city",
    },
  ],
  links: {
    actions: [
      {
        description: "Turn your data and context into a Business Operating Model you own.",
        label: "onlinesourdough",
        href: familyHref("onlinesourdough"),
      },
      {
        description: "Get a data or AI solution built for your team.",
        label: "Arc’IT AI",
        href: familyHref("arcitai"),
      },
      {
        description: "Get ideas and lessons from my projects by email.",
        label: "Newsletter",
        href: "/newsletter",
      },
      {
        description: "Put on an Elvis playlist in a little retro music café.",
        label: "Elvis Presley Café",
        href: "https://gustavonline.github.io/elvispresley.cafe/",
      },
    ],
    social: [
      { label: "YouTube", href: "https://www.youtube.com/@gustavonline", icon: "youtube" },
      { label: "X", href: "https://x.com/gustavonline", icon: "x" },
      { label: "LinkedIn", href: "https://www.linkedin.com/in/gustavandersonn/", icon: "linkedin" },
      { label: "GitHub", href: "https://github.com/gustavonline", icon: "github" },
    ],
    footerSocial: [
      { label: "YouTube", href: "https://www.youtube.com/@gustavonline", icon: "youtube" },
      { label: "X", href: "https://x.com/gustavonline", icon: "x" },
      { label: "LinkedIn", href: "https://www.linkedin.com/in/gustavandersonn/", icon: "linkedin" },
      { label: "GitHub", href: "https://github.com/gustavonline", icon: "github" },
    ],
  },
};
