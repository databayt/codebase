import { type Registry } from "shadcn/schema"

export const blocks: Registry["items"] = [
  {
    name: "dashboard-01",
    title: "Dashboard 01",
    description: "A dashboard with sidebar, charts and data table.",
    type: "registry:block",
    dependencies: ["@tanstack/react-table", "recharts", "date-fns"],
    registryDependencies: [
      "button",
      "card",
      "input",
      "label",
      "select",
      "separator",
      "sidebar",
      "breadcrumb",
      "dropdown-menu",
      "avatar",
      "badge",
      "table",
      "chart",
    ],
    files: [
      {
        path: "blocks/dashboard-01/page.tsx",
        type: "registry:page",
        target: "app/dashboard-01/page.tsx",
      },
      {
        path: "blocks/dashboard-01/components/app-sidebar.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/dashboard-01/components/chart-area-interactive.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/dashboard-01/components/data-table.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/dashboard-01/components/nav-documents.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/dashboard-01/components/nav-main.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/dashboard-01/components/nav-secondary.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/dashboard-01/components/nav-user.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/dashboard-01/components/section-cards.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/dashboard-01/components/site-header.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/dashboard-01/data.json",
        type: "registry:file",
        target: "app/dashboard-01/data.json",
      },
    ],
    categories: ["dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-01",
    title: "Sidebar 01",
    description: "A simple sidebar with navigation grouped by section.",
    type: "registry:block",
    registryDependencies: [
      "sidebar",
      "breadcrumb",
      "separator",
      "label",
      "dropdown-menu",
    ],
    files: [
      {
        path: "blocks/sidebar-01/page.tsx",
        type: "registry:page",
        target: "app/sidebar-01/page.tsx",
      },
      {
        path: "blocks/sidebar-01/components/app-sidebar.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-01/components/search-form.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-01/components/version-switcher.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "login-01",
    title: "Login 01",
    description: "A simple login form.",
    type: "registry:block",
    registryDependencies: ["button", "card", "input", "label", "field"],
    files: [
      {
        path: "blocks/login-01/page.tsx",
        type: "registry:page",
        target: "app/login-01/page.tsx",
      },
      {
        path: "blocks/login-01/components/login-form.tsx",
        type: "registry:component",
      },
    ],
    categories: ["authentication", "login"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "hero-01",
    title: "Hero 01",
    description: "Landing page hero section with CTA and gradient background",
    type: "registry:block",
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/hero-01/page.tsx",
        type: "registry:page",
        target: "app/hero-01/page.tsx",
      },
    ],
    categories: ["hero"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "sidebar-03",
    title: "Sidebar 03",
    description: "A sidebar with submenus",
    type: "registry:block",
    registryDependencies: ["sidebar", "breadcrumb", "separator", "collapsible"],
    files: [
      {
        path: "blocks/sidebar-03/page.tsx",
        type: "registry:page",
        target: "app/sidebar-03/page.tsx",
      },
      {
        path: "blocks/sidebar-03/components/app-sidebar.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-07",
    title: "Sidebar 07",
    description: "A sidebar that collapses to icons",
    type: "registry:block",
    registryDependencies: [
      "sidebar",
      "breadcrumb",
      "separator",
      "collapsible",
      "dropdown-menu",
      "avatar",
    ],
    files: [
      {
        path: "blocks/sidebar-07/page.tsx",
        type: "registry:page",
        target: "app/sidebar-07/page.tsx",
      },
      {
        path: "blocks/sidebar-07/components/app-sidebar.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-07/components/nav-main.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-07/components/nav-projects.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-07/components/nav-user.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-07/components/team-switcher.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-02",
    title: "Sidebar 02",
    description: "A sidebar with collapsible sections.",
    type: "registry:block",
    registryDependencies: [
      "sidebar",
      "breadcrumb",
      "separator",
      "label",
      "dropdown-menu",
    ],
    files: [
      {
        path: "blocks/sidebar-02/page.tsx",
        type: "registry:page",
        target: "app/sidebar-02/page.tsx",
      },
      {
        path: "blocks/sidebar-02/components/app-sidebar.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-02/components/search-form.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-02/components/version-switcher.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-04",
    title: "Sidebar 04",
    description: "A floating sidebar with submenus.",
    type: "registry:block",
    registryDependencies: ["sidebar", "breadcrumb", "separator"],
    files: [
      {
        path: "blocks/sidebar-04/page.tsx",
        type: "registry:page",
        target: "app/sidebar-04/page.tsx",
      },
      {
        path: "blocks/sidebar-04/components/app-sidebar.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-05",
    title: "Sidebar 05",
    description: "A sidebar with collapsible submenus.",
    type: "registry:block",
    registryDependencies: [
      "sidebar",
      "breadcrumb",
      "separator",
      "label",
      "collapsible",
    ],
    files: [
      {
        path: "blocks/sidebar-05/page.tsx",
        type: "registry:page",
        target: "app/sidebar-05/page.tsx",
      },
      {
        path: "blocks/sidebar-05/components/app-sidebar.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-05/components/search-form.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-06",
    title: "Sidebar 06",
    description: "A sidebar with submenus as dropdowns.",
    type: "registry:block",
    registryDependencies: [
      "sidebar",
      "breadcrumb",
      "separator",
      "card",
      "dropdown-menu",
    ],
    files: [
      {
        path: "blocks/sidebar-06/page.tsx",
        type: "registry:page",
        target: "app/sidebar-06/page.tsx",
      },
      {
        path: "blocks/sidebar-06/components/app-sidebar.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-06/components/nav-main.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-06/components/sidebar-opt-in-form.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-08",
    title: "Sidebar 08",
    description: "An inset sidebar with secondary navigation.",
    type: "registry:block",
    registryDependencies: [
      "sidebar",
      "breadcrumb",
      "separator",
      "collapsible",
      "dropdown-menu",
      "avatar",
    ],
    files: [
      {
        path: "blocks/sidebar-08/page.tsx",
        type: "registry:page",
        target: "app/sidebar-08/page.tsx",
      },
      {
        path: "blocks/sidebar-08/components/app-sidebar.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-08/components/nav-main.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-08/components/nav-projects.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-08/components/nav-secondary.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-08/components/nav-user.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-09",
    title: "Sidebar 09",
    description: "Collapsible nested sidebars.",
    type: "registry:block",
    registryDependencies: [
      "sidebar",
      "breadcrumb",
      "separator",
      "collapsible",
      "dropdown-menu",
      "avatar",
      "switch",
      "label",
    ],
    files: [
      {
        path: "blocks/sidebar-09/page.tsx",
        type: "registry:page",
        target: "app/sidebar-09/page.tsx",
      },
      {
        path: "blocks/sidebar-09/components/app-sidebar.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-09/components/nav-user.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-10",
    title: "Sidebar 10",
    description: "A sidebar in a popover.",
    type: "registry:block",
    registryDependencies: [
      "sidebar",
      "breadcrumb",
      "separator",
      "popover",
      "collapsible",
      "dropdown-menu",
    ],
    files: [
      {
        path: "blocks/sidebar-10/page.tsx",
        type: "registry:page",
        target: "app/sidebar-10/page.tsx",
      },
      {
        path: "blocks/sidebar-10/components/app-sidebar.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-10/components/nav-actions.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-10/components/nav-favorites.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-10/components/nav-main.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-10/components/nav-secondary.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-10/components/nav-workspaces.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-10/components/team-switcher.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-11",
    title: "Sidebar 11",
    description: "A sidebar with a collapsible file tree.",
    type: "registry:block",
    registryDependencies: ["sidebar", "breadcrumb", "separator", "collapsible"],
    files: [
      {
        path: "blocks/sidebar-11/page.tsx",
        type: "registry:page",
        target: "app/sidebar-11/page.tsx",
      },
      {
        path: "blocks/sidebar-11/components/app-sidebar.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-12",
    title: "Sidebar 12",
    description: "A sidebar with a calendar.",
    type: "registry:block",
    registryDependencies: [
      "sidebar",
      "breadcrumb",
      "separator",
      "collapsible",
      "calendar",
      "dropdown-menu",
      "avatar",
    ],
    files: [
      {
        path: "blocks/sidebar-12/page.tsx",
        type: "registry:page",
        target: "app/sidebar-12/page.tsx",
      },
      {
        path: "blocks/sidebar-12/components/app-sidebar.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-12/components/calendars.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-12/components/date-picker.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-12/components/nav-user.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-13",
    title: "Sidebar 13",
    description: "A sidebar in a dialog.",
    type: "registry:block",
    registryDependencies: ["sidebar", "breadcrumb", "button", "dialog"],
    files: [
      {
        path: "blocks/sidebar-13/page.tsx",
        type: "registry:page",
        target: "app/sidebar-13/page.tsx",
      },
      {
        path: "blocks/sidebar-13/components/settings-dialog.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-14",
    title: "Sidebar 14",
    description: "A sidebar on the right.",
    type: "registry:block",
    registryDependencies: ["sidebar", "breadcrumb"],
    files: [
      {
        path: "blocks/sidebar-14/page.tsx",
        type: "registry:page",
        target: "app/sidebar-14/page.tsx",
      },
      {
        path: "blocks/sidebar-14/components/app-sidebar.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-15",
    title: "Sidebar 15",
    description: "A left and right sidebar.",
    type: "registry:block",
    registryDependencies: [
      "sidebar",
      "breadcrumb",
      "separator",
      "popover",
      "collapsible",
      "dropdown-menu",
      "calendar",
      "avatar",
    ],
    files: [
      {
        path: "blocks/sidebar-15/page.tsx",
        type: "registry:page",
        target: "app/sidebar-15/page.tsx",
      },
      {
        path: "blocks/sidebar-15/components/calendars.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-15/components/date-picker.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-15/components/nav-favorites.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-15/components/nav-main.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-15/components/nav-secondary.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-15/components/nav-user.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-15/components/nav-workspaces.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-15/components/sidebar-left.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-15/components/sidebar-right.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-15/components/team-switcher.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "sidebar-16",
    title: "Sidebar 16",
    description: "A sidebar with a sticky site header.",
    type: "registry:block",
    registryDependencies: [
      "sidebar",
      "breadcrumb",
      "separator",
      "collapsible",
      "dropdown-menu",
      "avatar",
      "button",
      "label",
    ],
    files: [
      {
        path: "blocks/sidebar-16/page.tsx",
        type: "registry:page",
        target: "app/sidebar-16/page.tsx",
      },
      {
        path: "blocks/sidebar-16/components/app-sidebar.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-16/components/nav-main.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-16/components/nav-projects.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-16/components/nav-secondary.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-16/components/nav-user.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-16/components/search-form.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/sidebar-16/components/site-header.tsx",
        type: "registry:component",
      },
    ],
    categories: ["sidebar", "dashboard"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "signup-01",
    title: "Signup 01",
    description: "A simple signup form.",
    type: "registry:block",
    registryDependencies: ["button", "card", "input", "label"],
    files: [
      {
        path: "blocks/signup-01/page.tsx",
        type: "registry:page",
        target: "app/signup-01/page.tsx",
      },
      {
        path: "blocks/signup-01/components/signup-form.tsx",
        type: "registry:component",
      },
    ],
    categories: ["authentication", "signup"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "signup-02",
    title: "Signup 02",
    description: "A two column signup page with a cover image.",
    type: "registry:block",
    registryDependencies: ["button", "input", "label"],
    files: [
      {
        path: "blocks/signup-02/page.tsx",
        type: "registry:page",
        target: "app/signup-02/page.tsx",
      },
      {
        path: "blocks/signup-02/components/signup-form.tsx",
        type: "registry:component",
      },
    ],
    categories: ["authentication", "signup"],
    meta: {
      iframeHeight: "800px",
    },
  },
  {
    name: "signup-03",
    title: "Signup 03",
    description: "A signup page with a muted background color.",
    type: "registry:block",
    registryDependencies: ["button", "card", "input", "label"],
    files: [
      {
        path: "blocks/signup-03/page.tsx",
        type: "registry:page",
        target: "app/signup-03/page.tsx",
      },
      {
        path: "blocks/signup-03/components/signup-form.tsx",
        type: "registry:component",
      },
    ],
    categories: ["authentication", "signup"],
    meta: {
      iframeHeight: "700px",
    },
  },
  {
    name: "signup-04",
    title: "Signup 04",
    description: "A signup page with form and image.",
    type: "registry:block",
    registryDependencies: ["button", "card", "input", "label"],
    files: [
      {
        path: "blocks/signup-04/page.tsx",
        type: "registry:page",
        target: "app/signup-04/page.tsx",
      },
      {
        path: "blocks/signup-04/components/signup-form.tsx",
        type: "registry:component",
      },
    ],
    categories: ["authentication", "signup"],
    meta: {
      iframeHeight: "800px",
    },
  },
  {
    name: "signup-05",
    title: "Signup 05",
    description: "A simple signup form with social providers.",
    type: "registry:block",
    registryDependencies: ["button", "input", "label"],
    files: [
      {
        path: "blocks/signup-05/page.tsx",
        type: "registry:page",
        target: "app/signup-05/page.tsx",
      },
      {
        path: "blocks/signup-05/components/signup-form.tsx",
        type: "registry:component",
      },
    ],
    categories: ["authentication", "signup"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "subscription-01",
    title: "Subscription 01",
    description:
      "Subscription management with plan details, billing info, and cancel/update actions",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: [
      "button",
      "card",
      "badge",
      "separator",
      "dialog",
      "radio-group",
      "label",
    ],
    files: [
      {
        path: "blocks/subscription-01/page.tsx",
        type: "registry:page",
        target: "app/subscription-01/page.tsx",
      },
    ],
    categories: ["subscription"],
    meta: {
      iframeHeight: "800px",
    },
  },
  {
    name: "subscription-02",
    title: "Subscription 02",
    description:
      "Invoice history table with status badges, dates, and download actions",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["card", "button", "table", "badge"],
    files: [
      {
        path: "blocks/subscription-02/page.tsx",
        type: "registry:page",
        target: "app/subscription-02/page.tsx",
      },
    ],
    categories: ["subscription"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "subscription-03",
    title: "Subscription 03",
    description:
      "Usage tracking table with token consumption and cost breakdown",
    type: "registry:block",
    registryDependencies: ["table", "card"],
    files: [
      {
        path: "blocks/subscription-03/page.tsx",
        type: "registry:page",
        target: "app/subscription-03/page.tsx",
      },
    ],
    categories: ["subscription"],
    meta: {
      iframeHeight: "500px",
    },
  },
  {
    name: "header-01",
    title: "Header 01",
    description: "Responsive navigation header with logo and menu links",
    type: "registry:block",
    registryDependencies: ["button", "navigation-menu", "sheet"],
    files: [
      {
        path: "blocks/header-01/page.tsx",
        type: "registry:page",
        target: "app/header-01/page.tsx",
      },
    ],
    categories: ["header"],
    meta: {
      iframeHeight: "100px",
    },
  },
  {
    name: "header-02",
    title: "Header 02",
    description: "Header with dropdown navigation and user menu",
    type: "registry:block",
    registryDependencies: [
      "button",
      "navigation-menu",
      "dropdown-menu",
      "avatar",
    ],
    files: [
      {
        path: "blocks/header-02/page.tsx",
        type: "registry:page",
        target: "app/header-02/page.tsx",
      },
    ],
    categories: ["header"],
    meta: {
      iframeHeight: "100px",
    },
  },
  {
    name: "footer-01",
    title: "Footer 01",
    description: "Simple footer with links and copyright",
    type: "registry:block",
    registryDependencies: ["separator"],
    files: [
      {
        path: "blocks/footer-01/page.tsx",
        type: "registry:page",
        target: "app/footer-01/page.tsx",
      },
    ],
    categories: ["footer"],
    meta: {
      iframeHeight: "200px",
    },
  },
  {
    name: "footer-02",
    title: "Footer 02",
    description: "Footer with newsletter signup and social links",
    type: "registry:block",
    registryDependencies: ["button", "input", "separator"],
    dependencies: ["@tabler/icons-react"],
    files: [
      {
        path: "blocks/footer-02/page.tsx",
        type: "registry:page",
        target: "app/footer-02/page.tsx",
      },
    ],
    categories: ["footer"],
    meta: {
      iframeHeight: "300px",
    },
  },
  {
    name: "hero-02",
    title: "Hero 02",
    description: "Hero section with image background and overlay",
    type: "registry:block",
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/hero-02/page.tsx",
        type: "registry:page",
        target: "app/hero-02/page.tsx",
      },
    ],
    categories: ["hero"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "hero-03",
    title: "Hero 03",
    description: "Hero with split layout - content and image",
    type: "registry:block",
    registryDependencies: ["button", "badge"],
    files: [
      {
        path: "blocks/hero-03/page.tsx",
        type: "registry:page",
        target: "app/hero-03/page.tsx",
      },
    ],
    categories: ["hero"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "hero-04",
    title: "Hero 04",
    description: "Hero with animated Rive gradient background and dual CTA",
    type: "registry:block",
    dependencies: ["@rive-app/webgl2"],
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/hero-04/page.tsx",
        type: "registry:page",
        target: "app/hero-04/page.tsx",
      },
    ],
    categories: ["hero"],
    meta: {
      iframeHeight: "800px",
    },
  },
  {
    name: "leads-01",
    title: "Leads 01",
    description: "Lead management board with cards, filters and capture form",
    type: "registry:block",
    registryDependencies: ["button", "card", "input", "label", "badge", "tabs"],
    files: [
      {
        path: "blocks/leads-01/page.tsx",
        type: "registry:page",
        target: "app/leads-01/page.tsx",
      },
      {
        path: "blocks/leads-01/components/content.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/leads-01/components/all.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/leads-01/components/featured.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/leads-01/components/card.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/leads-01/components/form.tsx",
        type: "registry:component",
      },
    ],
    categories: ["dashboard"],
    meta: {
      iframeHeight: "800px",
    },
  },
  {
    name: "login-03",
    title: "Login 03",
    description: "Login form with muted card layout",
    type: "registry:block",
    registryDependencies: ["button", "card", "input", "label"],
    files: [
      {
        path: "blocks/login-03/page.tsx",
        type: "registry:page",
        target: "app/login-03/page.tsx",
      },
      {
        path: "blocks/login-03/components/login-form.tsx",
        type: "registry:component",
      },
    ],
    categories: ["authentication", "login"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "login-04",
    title: "Login 04",
    description: "Split login form with image panel",
    type: "registry:block",
    registryDependencies: ["button", "card", "input", "label"],
    files: [
      {
        path: "blocks/login-04/page.tsx",
        type: "registry:page",
        target: "app/login-04/page.tsx",
      },
      {
        path: "blocks/login-04/components/login-form.tsx",
        type: "registry:component",
      },
    ],
    categories: ["authentication", "login"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "header-03",
    title: "Header 03",
    description:
      'Thin sticky bar: mark and quiet text links on the start side, language, theme and sign-in on the end; a "Menu" control opens a sheet of large links on phones.',
    type: "registry:block",
    dependencies: ["next-themes"],
    registryDependencies: ["button", "separator", "sheet"],
    files: [
      {
        path: "blocks/header-03/page.tsx",
        type: "registry:page",
        target: "app/header-03/page.tsx",
      },
      {
        path: "blocks/header-03/components/header-03.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-03/components/header-03-mobile-nav.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-03/components/header-03-mode-switcher.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-03/header-03-dictionary.ts",
        type: "registry:file",
        target: "app/header-03/header-03-dictionary.ts",
      },
    ],
    categories: ["header"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "header-04",
    title: "Header 04",
    description:
      'Bold wordmark with pill-shaped nav links, a language link, a rounded call-to-action and a "More" menu; a full-height sheet of large links on phones.',
    type: "registry:block",
    dependencies: [],
    registryDependencies: ["button", "dropdown-menu", "sheet"],
    files: [
      {
        path: "blocks/header-04/page.tsx",
        type: "registry:page",
        target: "app/header-04/page.tsx",
      },
      {
        path: "blocks/header-04/components/header-04.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-04/components/header-04-mobile-nav.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-04/header-04-dictionary.ts",
        type: "registry:file",
        target: "app/header-04/header-04-dictionary.ts",
      },
    ],
    categories: ["header"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "header-05",
    title: "Header 05",
    description:
      "Storefront header: utility top bar with a help dropdown, category nav with full-width mega menus, an expanding search tray, favorites and bag, and an accordion drawer on phones.",
    type: "registry:block",
    dependencies: ["motion"],
    registryDependencies: ["button", "sheet", "accordion"],
    files: [
      {
        path: "blocks/header-05/page.tsx",
        type: "registry:page",
        target: "app/header-05/page.tsx",
      },
      {
        path: "blocks/header-05/components/header-05.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-05/components/header-05-search.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-05/components/header-05-mobile-menu.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-05/header-05-dictionary.ts",
        type: "registry:file",
        target: "app/header-05/header-05-dictionary.ts",
      },
    ],
    categories: ["header"],
    meta: {
      iframeHeight: "700px",
    },
  },
  {
    name: "header-06",
    title: "Header 06",
    description:
      "Floating centred pill that widens into a full-width blurred bar after 400px of scroll; optional hide-until-scroll reveals it only at the top after an upward push. A separate phone bar opens a full-screen popover menu.",
    type: "registry:block",
    dependencies: ["next-themes"],
    registryDependencies: ["button", "popover"],
    files: [
      {
        path: "blocks/header-06/page.tsx",
        type: "registry:page",
        target: "app/header-06/page.tsx",
      },
      {
        path: "blocks/header-06/components/header-06.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-06/components/header-06-mobile-nav.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-06/components/header-06-mode-switcher.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-06/header-06-dictionary.ts",
        type: "registry:file",
        target: "app/header-06/header-06-dictionary.ts",
      },
    ],
    categories: ["header"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "footer-03",
    title: "Footer 03",
    description:
      "A tall rounded call-to-action card with a light and a black headline line and a pill button, over a quiet bar with the wordmark, links and legal line.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: [],
    files: [
      {
        path: "blocks/footer-03/page.tsx",
        type: "registry:page",
        target: "app/footer-03/page.tsx",
      },
      {
        path: "blocks/footer-03/components/footer-03.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/footer-03/footer-03-dictionary.ts",
        type: "registry:file",
        target: "app/footer-03/footer-03-dictionary.ts",
      },
    ],
    categories: ["footer"],
    meta: {
      iframeHeight: "800px",
    },
  },
  {
    name: "footer-04",
    title: "Footer 04",
    description:
      'Always-dark footer: four link columns (2 × 2 on phones) beside a "ready to start" button with a lifted hover and a row of social icons.',
    type: "registry:block",
    dependencies: [],
    registryDependencies: [],
    files: [
      {
        path: "blocks/footer-04/page.tsx",
        type: "registry:page",
        target: "app/footer-04/page.tsx",
      },
      {
        path: "blocks/footer-04/components/footer-04.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/footer-04/components/footer-04-social-icons.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/footer-04/footer-04-dictionary.ts",
        type: "registry:file",
        target: "app/footer-04/footer-04-dictionary.ts",
      },
    ],
    categories: ["footer"],
    meta: {
      iframeHeight: "800px",
    },
  },
  {
    name: "footer-05",
    title: "Footer 05",
    description:
      "Muted footer with a newsletter form, four link columns and a bottom line with the brand, copyright and legal links.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: ["button", "input"],
    files: [
      {
        path: "blocks/footer-05/page.tsx",
        type: "registry:page",
        target: "app/footer-05/page.tsx",
      },
      {
        path: "blocks/footer-05/components/footer-05.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/footer-05/components/footer-05-newsletter.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/footer-05/footer-05-dictionary.ts",
        type: "registry:file",
        target: "app/footer-05/footer-05-dictionary.ts",
      },
    ],
    categories: ["footer"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "hero-05",
    title: "Hero 05",
    description:
      "A split hero with a stacked black headline, subtitle and two actions beside a large geometric brand mark.",
    type: "registry:block",
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/hero-05/page.tsx",
        type: "registry:page",
        target: "app/hero-05/page.tsx",
      },
      {
        path: "blocks/hero-05/components/hero-05.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/hero-05/hero-05-dictionary.ts",
        type: "registry:file",
        target: "app/hero-05/hero-05-dictionary.ts",
      },
    ],
    categories: ["hero"],
    meta: {
      iframeHeight: "800px",
    },
  },
  {
    name: "hero-06",
    title: "Hero 06",
    description:
      "A full-bleed editorial hero on a solid primary field with an oversized word-group headline, a highlighted closing phrase and a scroll-down pill.",
    type: "registry:block",
    files: [
      {
        path: "blocks/hero-06/page.tsx",
        type: "registry:page",
        target: "app/hero-06/page.tsx",
      },
      {
        path: "blocks/hero-06/components/hero-06.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/hero-06/hero-06-dictionary.ts",
        type: "registry:file",
        target: "app/hero-06/hero-06-dictionary.ts",
      },
    ],
    categories: ["hero"],
    meta: {
      iframeHeight: "800px",
    },
  },
  {
    name: "hero-07",
    title: "Hero 07",
    description:
      "A full-screen photo or video hero with a word-by-word 3D headline reveal and a pill search field.",
    type: "registry:block",
    dependencies: ["motion"],
    registryDependencies: ["button", "input"],
    files: [
      {
        path: "blocks/hero-07/page.tsx",
        type: "registry:page",
        target: "app/hero-07/page.tsx",
      },
      {
        path: "blocks/hero-07/components/hero-07.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/hero-07/hero-07-dictionary.ts",
        type: "registry:file",
        target: "app/hero-07/hero-07-dictionary.ts",
      },
    ],
    categories: ["hero"],
    meta: {
      iframeHeight: "800px",
    },
  },
  {
    name: "hero-08",
    title: "Hero 08",
    description:
      "A full-bleed campaign carousel with uppercase headlines, dot pagination and a play/pause control ringed by autoplay progress.",
    type: "registry:block",
    files: [
      {
        path: "blocks/hero-08/page.tsx",
        type: "registry:page",
        target: "app/hero-08/page.tsx",
      },
      {
        path: "blocks/hero-08/components/hero-08.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/hero-08/hero-08-dictionary.ts",
        type: "registry:file",
        target: "app/hero-08/hero-08-dictionary.ts",
      },
    ],
    categories: ["hero"],
    meta: {
      iframeHeight: "800px",
    },
  },
  {
    name: "features-01",
    title: "Features 01",
    description:
      "A heading with a three-column grid of bordered feature cards, each with an icon that warms to the primary color on hover.",
    type: "registry:block",
    registryDependencies: [],
    files: [
      {
        path: "blocks/features-01/page.tsx",
        type: "registry:page",
        target: "app/features-01/page.tsx",
      },
      {
        path: "blocks/features-01/components/features-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/features-01/features-01-dictionary.ts",
        type: "registry:file",
        target: "app/features-01/features-01-dictionary.ts",
      },
    ],
    categories: ["features"],
    meta: {
      iframeHeight: "760px",
    },
  },
  {
    name: "features-02",
    title: "Features 02",
    description:
      "Alternating image and text rows with a tag, bullet list and link; images sit in a browser-window frame and the rows mirror in RTL.",
    type: "registry:block",
    registryDependencies: [],
    files: [
      {
        path: "blocks/features-02/page.tsx",
        type: "registry:page",
        target: "app/features-02/page.tsx",
      },
      {
        path: "blocks/features-02/components/features-02.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/features-02/features-02-dictionary.ts",
        type: "registry:file",
        target: "app/features-02/features-02-dictionary.ts",
      },
    ],
    categories: ["features"],
    meta: {
      iframeHeight: "2100px",
    },
  },
  {
    name: "features-03",
    title: "Features 03",
    description:
      "A checklist of included features in a three-column grid of bordered rows with check marks.",
    type: "registry:block",
    registryDependencies: [],
    files: [
      {
        path: "blocks/features-03/page.tsx",
        type: "registry:page",
        target: "app/features-03/page.tsx",
      },
      {
        path: "blocks/features-03/components/features-03.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/features-03/features-03-dictionary.ts",
        type: "registry:file",
        target: "app/features-03/features-03-dictionary.ts",
      },
    ],
    categories: ["features"],
    meta: {
      iframeHeight: "560px",
    },
  },
  {
    name: "features-04",
    title: "Features 04",
    description:
      "An Apple-style centered feature grid with large icons and headings, configurable columns and default, muted or inverted surfaces.",
    type: "registry:block",
    registryDependencies: [],
    files: [
      {
        path: "blocks/features-04/page.tsx",
        type: "registry:page",
        target: "app/features-04/page.tsx",
      },
      {
        path: "blocks/features-04/components/features-04.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/features-04/features-04-dictionary.ts",
        type: "registry:file",
        target: "app/features-04/features-04-dictionary.ts",
      },
    ],
    categories: ["features"],
    meta: {
      iframeHeight: "1000px",
    },
  },
  {
    name: "cta-01",
    title: "CTA 01",
    description:
      "A rounded call-to-action panel with pill buttons built from cva variants, in night, soft or brand tones.",
    type: "registry:block",
    dependencies: ["class-variance-authority"],
    registryDependencies: [],
    files: [
      {
        path: "blocks/cta-01/page.tsx",
        type: "registry:page",
        target: "app/cta-01/page.tsx",
      },
      {
        path: "blocks/cta-01/components/cta-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/cta-01/cta-01-dictionary.ts",
        type: "registry:file",
        target: "app/cta-01/cta-01-dictionary.ts",
      },
    ],
    categories: ["cta"],
    meta: {
      iframeHeight: "560px",
    },
  },
  {
    name: "cta-02",
    title: "CTA 02",
    description:
      "A centered call-to-action banner in a bordered muted card with primary and outline buttons.",
    type: "registry:block",
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/cta-02/page.tsx",
        type: "registry:page",
        target: "app/cta-02/page.tsx",
      },
      {
        path: "blocks/cta-02/components/cta-02.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/cta-02/cta-02-dictionary.ts",
        type: "registry:file",
        target: "app/cta-02/cta-02-dictionary.ts",
      },
    ],
    categories: ["cta"],
    meta: {
      iframeHeight: "460px",
    },
  },
  {
    name: "cta-03",
    title: "CTA 03",
    description:
      "A full-bleed animated gradient call-to-action that follows the pointer and insets with rounded corners as it scrolls away.",
    type: "registry:block",
    dependencies: ["motion"],
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/cta-03/page.tsx",
        type: "registry:page",
        target: "app/cta-03/page.tsx",
      },
      {
        path: "blocks/cta-03/components/cta-03.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/cta-03/cta-03-dictionary.ts",
        type: "registry:file",
        target: "app/cta-03/cta-03-dictionary.ts",
      },
    ],
    categories: ["cta"],
    meta: {
      iframeHeight: "800px",
    },
  },
  {
    name: "stats-01",
    title: "Stats 01",
    description:
      "Parallax photo banner with a headline, followed by four counters that spring-count up when scrolled into view.",
    type: "registry:block",
    dependencies: ["motion"],
    registryDependencies: [],
    files: [
      {
        path: "blocks/stats-01/page.tsx",
        type: "registry:page",
        target: "app/stats-01/page.tsx",
      },
      {
        path: "blocks/stats-01/components/stats-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/stats-01/stats-01-dictionary.ts",
        type: "registry:file",
        target: "app/stats-01/stats-01-dictionary.ts",
      },
    ],
    categories: ["stats"],
    meta: {
      iframeHeight: "1000px",
    },
  },
  {
    name: "stats-02",
    title: "Stats 02",
    description:
      "Centered heading above a muted rounded panel with three large key figures.",
    type: "registry:block",
    registryDependencies: [],
    files: [
      {
        path: "blocks/stats-02/page.tsx",
        type: "registry:page",
        target: "app/stats-02/page.tsx",
      },
      {
        path: "blocks/stats-02/components/stats-02.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/stats-02/stats-02-dictionary.ts",
        type: "registry:file",
        target: "app/stats-02/stats-02-dictionary.ts",
      },
    ],
    categories: ["stats"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "logos-01",
    title: "Logos 01",
    description:
      "Trusted-by label beside an infinite logo marquee with faded, progressively blurred edges.",
    type: "registry:block",
    registryDependencies: [
      "@codebase/infinite-slider",
      "@codebase/progressive-blur",
    ],
    files: [
      {
        path: "blocks/logos-01/page.tsx",
        type: "registry:page",
        target: "app/logos-01/page.tsx",
      },
      {
        path: "blocks/logos-01/components/logos-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/logos-01/logos-01-dictionary.ts",
        type: "registry:file",
        target: "app/logos-01/logos-01-dictionary.ts",
      },
    ],
    categories: ["logos"],
    meta: {
      iframeHeight: "320px",
    },
  },
  {
    name: "logos-02",
    title: "Logos 02",
    description:
      "Autoplaying partner carousel of photo-and-quote cards, driven by a row of partner logo tabs.",
    type: "registry:block",
    dependencies: ["embla-carousel-react", "motion"],
    registryDependencies: ["badge", "button"],
    files: [
      {
        path: "blocks/logos-02/page.tsx",
        type: "registry:page",
        target: "app/logos-02/page.tsx",
      },
      {
        path: "blocks/logos-02/components/logos-02.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/logos-02/logos-02-dictionary.ts",
        type: "registry:file",
        target: "app/logos-02/logos-02-dictionary.ts",
      },
    ],
    categories: ["logos"],
    meta: {
      iframeHeight: "1000px",
    },
  },
  {
    name: "testimonials-01",
    title: "Testimonials 01",
    description:
      "Centered heading over a three-column grid of quote cards with avatar, name and role.",
    type: "registry:block",
    registryDependencies: ["avatar"],
    files: [
      {
        path: "blocks/testimonials-01/page.tsx",
        type: "registry:page",
        target: "app/testimonials-01/page.tsx",
      },
      {
        path: "blocks/testimonials-01/components/testimonials-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/testimonials-01/testimonials-01-dictionary.ts",
        type: "registry:file",
        target: "app/testimonials-01/testimonials-01-dictionary.ts",
      },
    ],
    categories: ["testimonials"],
    meta: {
      iframeHeight: "860px",
    },
  },
  {
    name: "testimonials-02",
    title: "Testimonials 02",
    description:
      "Primary-colored band with marquee watermarks, a scrollable chat-bubble testimonial card and vertical category tabs.",
    type: "registry:block",
    dependencies: ["motion"],
    registryDependencies: ["avatar"],
    files: [
      {
        path: "blocks/testimonials-02/page.tsx",
        type: "registry:page",
        target: "app/testimonials-02/page.tsx",
      },
      {
        path: "blocks/testimonials-02/components/testimonials-02.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/testimonials-02/testimonials-02-dictionary.ts",
        type: "registry:file",
        target: "app/testimonials-02/testimonials-02-dictionary.ts",
      },
    ],
    categories: ["testimonials"],
    meta: {
      iframeHeight: "960px",
    },
  },
  {
    name: "testimonials-03",
    title: "Testimonials 03",
    description:
      "Centered looping carousel of large story cards with rating, date and portrait; neighbouring cards peek at reduced scale.",
    type: "registry:block",
    dependencies: ["embla-carousel-react", "motion"],
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/testimonials-03/page.tsx",
        type: "registry:page",
        target: "app/testimonials-03/page.tsx",
      },
      {
        path: "blocks/testimonials-03/components/testimonials-03.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/testimonials-03/testimonials-03-dictionary.ts",
        type: "registry:file",
        target: "app/testimonials-03/testimonials-03-dictionary.ts",
      },
    ],
    categories: ["testimonials"],
    meta: {
      iframeHeight: "1060px",
    },
  },
  {
    name: "pricing-01",
    title: "Pricing 01",
    description:
      "Three plan cards with a monthly/yearly billing toggle, animated prices and a highlighted plan.",
    type: "registry:block",
    dependencies: ["motion"],
    registryDependencies: [
      "badge",
      "button",
      "card",
      "separator",
      "toggle-group",
    ],
    files: [
      {
        path: "blocks/pricing-01/page.tsx",
        type: "registry:page",
        target: "app/pricing-01/page.tsx",
      },
      {
        path: "blocks/pricing-01/components/pricing-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/pricing-01/pricing-01-dictionary.ts",
        type: "registry:file",
        target: "app/pricing-01/pricing-01-dictionary.ts",
      },
    ],
    categories: ["pricing"],
    meta: {
      iframeHeight: "1100px",
    },
  },
  {
    name: "pricing-02",
    title: "Pricing 02",
    description:
      "Compare-plans table with grouped features and info popovers, stacking into collapsible plan cards on mobile.",
    type: "registry:block",
    registryDependencies: ["accordion", "button", "popover"],
    files: [
      {
        path: "blocks/pricing-02/page.tsx",
        type: "registry:page",
        target: "app/pricing-02/page.tsx",
      },
      {
        path: "blocks/pricing-02/components/pricing-02.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/pricing-02/pricing-02-dictionary.ts",
        type: "registry:file",
        target: "app/pricing-02/pricing-02-dictionary.ts",
      },
    ],
    categories: ["pricing"],
    meta: {
      iframeHeight: "1200px",
    },
  },
  {
    name: "faq-01",
    title: "FAQ 01",
    description:
      "Centered FAQ with rounded, tinted accordion cards that turn solid when open, plus a contact line.",
    type: "registry:block",
    registryDependencies: ["accordion"],
    files: [
      {
        path: "blocks/faq-01/page.tsx",
        type: "registry:page",
        target: "app/faq-01/page.tsx",
      },
      {
        path: "blocks/faq-01/components/faq-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/faq-01/faq-01-dictionary.ts",
        type: "registry:file",
        target: "app/faq-01/faq-01-dictionary.ts",
      },
    ],
    categories: ["faq"],
    meta: {
      iframeHeight: "800px",
    },
  },
  {
    name: "faq-02",
    title: "FAQ 02",
    description:
      "Two-column FAQ: heading and subtitle beside a divided accordion list with optional links.",
    type: "registry:block",
    registryDependencies: ["accordion"],
    files: [
      {
        path: "blocks/faq-02/page.tsx",
        type: "registry:page",
        target: "app/faq-02/page.tsx",
      },
      {
        path: "blocks/faq-02/components/faq-02.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/faq-02/faq-02-dictionary.ts",
        type: "registry:file",
        target: "app/faq-02/faq-02-dictionary.ts",
      },
    ],
    categories: ["faq"],
    meta: {
      iframeHeight: "700px",
    },
  },
  {
    name: "how-it-works-01",
    title: "How It Works 01",
    description:
      "Three numbered steps with icon medallions joined by a dashed connector, revealed in sequence on scroll.",
    type: "registry:block",
    dependencies: ["motion"],
    registryDependencies: [],
    files: [
      {
        path: "blocks/how-it-works-01/page.tsx",
        type: "registry:page",
        target: "app/how-it-works-01/page.tsx",
      },
      {
        path: "blocks/how-it-works-01/components/how-it-works-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/how-it-works-01/how-it-works-01-dictionary.ts",
        type: "registry:file",
        target: "app/how-it-works-01/how-it-works-01-dictionary.ts",
      },
    ],
    categories: ["how-it-works"],
    meta: {
      iframeHeight: "720px",
    },
  },
  {
    name: "how-it-works-02",
    title: "How It Works 02",
    description:
      "Big heading over four columns of use-case cards that drift apart as you scroll (looping tracks on mobile), closed by a stats row.",
    type: "registry:block",
    dependencies: ["motion"],
    registryDependencies: [],
    files: [
      {
        path: "blocks/how-it-works-02/page.tsx",
        type: "registry:page",
        target: "app/how-it-works-02/page.tsx",
      },
      {
        path: "blocks/how-it-works-02/components/how-it-works-02.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/how-it-works-02/how-it-works-02-dictionary.ts",
        type: "registry:file",
        target: "app/how-it-works-02/how-it-works-02-dictionary.ts",
      },
    ],
    categories: ["how-it-works"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "team-01",
    title: "Team 01",
    description:
      "Four-up grid of portrait cards with name, role, short bio and social icon links, plus a hiring call-out.",
    type: "registry:block",
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/team-01/page.tsx",
        type: "registry:page",
        target: "app/team-01/page.tsx",
      },
      {
        path: "blocks/team-01/components/team-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/team-01/team-01-dictionary.ts",
        type: "registry:file",
        target: "app/team-01/team-01-dictionary.ts",
      },
    ],
    categories: ["team"],
    meta: {
      iframeHeight: "1400px",
    },
  },
  {
    name: "contact-01",
    title: "Contact 01",
    description:
      "Contact channel cards (chat, phone, email, address, hours) above a two-column message form with a success state.",
    type: "registry:block",
    registryDependencies: ["button", "field", "input", "textarea"],
    files: [
      {
        path: "blocks/contact-01/page.tsx",
        type: "registry:page",
        target: "app/contact-01/page.tsx",
      },
      {
        path: "blocks/contact-01/components/contact-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/contact-01/components/contact-01-form.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/contact-01/contact-01-dictionary.ts",
        type: "registry:file",
        target: "app/contact-01/contact-01-dictionary.ts",
      },
    ],
    categories: ["contact"],
    meta: {
      iframeHeight: "1500px",
    },
  },
  {
    name: "newsletter-01",
    title: "Newsletter 01",
    description:
      "Centered newsletter sign-up: heading, short pitch, tilted mail glyph and an inline email field with subscribe button.",
    type: "registry:block",
    registryDependencies: ["button", "input"],
    files: [
      {
        path: "blocks/newsletter-01/page.tsx",
        type: "registry:page",
        target: "app/newsletter-01/page.tsx",
      },
      {
        path: "blocks/newsletter-01/components/newsletter-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/newsletter-01/newsletter-01-dictionary.ts",
        type: "registry:file",
        target: "app/newsletter-01/newsletter-01-dictionary.ts",
      },
    ],
    categories: ["newsletter"],
    meta: {
      iframeHeight: "480px",
    },
  },
  {
    name: "blog-01",
    title: "Blog 01",
    description:
      "Editorial blog index: masthead, feed of posts with author, tag, date and thumbnail, and a sticky sidebar of picks and topics.",
    type: "registry:block",
    registryDependencies: ["avatar", "badge", "separator"],
    files: [
      {
        path: "blocks/blog-01/page.tsx",
        type: "registry:page",
        target: "app/blog-01/page.tsx",
      },
      {
        path: "blocks/blog-01/components/blog-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/blog-01/components/blog-01-card.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/blog-01/blog-01-dictionary.ts",
        type: "registry:file",
        target: "app/blog-01/blog-01-dictionary.ts",
      },
    ],
    categories: ["blog"],
    meta: {
      iframeHeight: "1200px",
    },
  },
  {
    name: "report-issue",
    title: "Report Issue",
    description:
      "Thin client for the databayt report service: dialog with screenshot, voice note and console context, server-side proxy, mobile route, My reports.",
    type: "registry:block",
    dependencies: ["zod", "html-to-image", "@marsidev/react-turnstile", "lucide-react"],
    registryDependencies: [
      "button",
      "checkbox",
      "collapsible",
      "dialog",
      "native-select",
      "sheet",
      "tabs",
      "textarea",
    ],
    files: [
      {
        path: "blocks/report-issue/components/report-issue/report-issue.tsx",
        type: "registry:component",
        target: "components/report-issue/report-issue.tsx",
      },
      {
        path: "blocks/report-issue/components/report-issue/my-reports.tsx",
        type: "registry:component",
        target: "components/report-issue/my-reports.tsx",
      },
      {
        path: "blocks/report-issue/components/report-issue/dictionary.ts",
        type: "registry:component",
        target: "components/report-issue/dictionary.ts",
      },
      {
        path: "blocks/report-issue/components/report-issue/screenshot.ts",
        type: "registry:component",
        target: "components/report-issue/screenshot.ts",
      },
      {
        path: "blocks/report-issue/components/report-issue/voice.ts",
        type: "registry:component",
        target: "components/report-issue/voice.ts",
      },
      {
        path: "blocks/report-issue/components/report-issue/index.ts",
        type: "registry:component",
        target: "components/report-issue/index.ts",
      },
      {
        path: "blocks/report-issue/lib/report-client/schema.ts",
        type: "registry:lib",
        target: "lib/report-client/schema.ts",
      },
      {
        path: "blocks/report-issue/lib/report-client/payload.ts",
        type: "registry:lib",
        target: "lib/report-client/payload.ts",
      },
      {
        path: "blocks/report-issue/lib/report-client/console-buffer.ts",
        type: "registry:lib",
        target: "lib/report-client/console-buffer.ts",
      },
      {
        path: "blocks/report-issue/lib/report-client/config.ts",
        type: "registry:lib",
        target: "lib/report-client/config.ts",
      },
      {
        path: "blocks/report-issue/lib/report-client/proxy.ts",
        type: "registry:lib",
        target: "lib/report-client/proxy.ts",
      },
      {
        path: "blocks/report-issue/lib/report-client/actions.ts",
        type: "registry:lib",
        target: "lib/report-client/actions.ts",
      },
      {
        path: "blocks/report-issue/lib/report-client/routes.ts",
        type: "registry:lib",
        target: "lib/report-client/routes.ts",
      },
      {
        path: "blocks/report-issue/lib/report-client/upload-client.ts",
        type: "registry:lib",
        target: "lib/report-client/upload-client.ts",
      },
      {
        path: "blocks/report-issue/lib/report-client/report.config.ts",
        type: "registry:lib",
        target: "lib/report-client/report.config.ts",
      },
    ],
    categories: ["feedback", "form"],
    meta: { level: "block", mobile: "component", iframeHeight: "480px" },
  },
  {
    name: "hero-09",
    title: "Hero 09",
    description:
      "Centered full-height hero: a pill link, large headline, lead paragraph and two calls to action.",
    type: "registry:block",
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/hero-09/page.tsx",
        type: "registry:page",
        target: "app/hero-09/page.tsx",
      },
      {
        path: "blocks/hero-09/components/hero-09.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/hero-09/hero-09-dictionary.ts",
        type: "registry:file",
        target: "app/hero-09/hero-09-dictionary.ts",
      },
    ],
    categories: ["hero"],
    meta: {
      iframeHeight: "700px",
    },
  },
  {
    name: "event-01",
    title: "Event 01",
    description:
      "Event section with a glowing header, live countdown to the headline event and a row of date cards.",
    type: "registry:block",
    registryDependencies: [],
    files: [
      {
        path: "blocks/event-01/page.tsx",
        type: "registry:page",
        target: "app/event-01/page.tsx",
      },
      {
        path: "blocks/event-01/components/event-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/event-01/components/event-01-countdown.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/event-01/event-01-dictionary.ts",
        type: "registry:file",
        target: "app/event-01/event-01-dictionary.ts",
      },
    ],
    categories: ["features"],
    meta: {
      iframeHeight: "1000px",
    },
  },
  {
    name: "timeline-01",
    title: "Timeline 01",
    description:
      "Scroll-driven timeline: pinned year markers, a progress rail that fills as you scroll, and optional image galleries.",
    type: "registry:block",
    dependencies: ["motion"],
    registryDependencies: [],
    files: [
      {
        path: "blocks/timeline-01/page.tsx",
        type: "registry:page",
        target: "app/timeline-01/page.tsx",
      },
      {
        path: "blocks/timeline-01/components/timeline-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/timeline-01/timeline-01-dictionary.ts",
        type: "registry:file",
        target: "app/timeline-01/timeline-01-dictionary.ts",
      },
    ],
    categories: ["how-it-works"],
    meta: {
      iframeHeight: "1400px",
    },
  },
  {
    name: "testimonials-04",
    title: "Testimonials 04",
    description:
      "Stacked-photo testimonials with a straightening active card, word-by-word quote reveal and previous/next controls.",
    type: "registry:block",
    dependencies: ["motion"],
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/testimonials-04/page.tsx",
        type: "registry:page",
        target: "app/testimonials-04/page.tsx",
      },
      {
        path: "blocks/testimonials-04/components/testimonials-04.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/testimonials-04/testimonials-04-dictionary.ts",
        type: "registry:file",
        target: "app/testimonials-04/testimonials-04-dictionary.ts",
      },
    ],
    categories: ["testimonials"],
    meta: {
      iframeHeight: "760px",
    },
  },
  {
    name: "contact-02",
    title: "Contact 02",
    description:
      "Contact page with a selectable office map, people cards, newsletter sign-up and social links.",
    type: "registry:block",
    registryDependencies: ["avatar", "button", "card", "input"],
    files: [
      {
        path: "blocks/contact-02/page.tsx",
        type: "registry:page",
        target: "app/contact-02/page.tsx",
      },
      {
        path: "blocks/contact-02/components/contact-02.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/contact-02/contact-02-dictionary.ts",
        type: "registry:file",
        target: "app/contact-02/contact-02-dictionary.ts",
      },
    ],
    categories: ["contact"],
    meta: {
      iframeHeight: "1900px",
    },
  },
  {
    name: "carousel-01",
    title: "Carousel 01",
    description:
      "Centered slide carousel with tilted, dimmed neighbours, pointer parallax on the active slide and previous/next controls.",
    type: "registry:block",
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/carousel-01/page.tsx",
        type: "registry:page",
        target: "app/carousel-01/page.tsx",
      },
      {
        path: "blocks/carousel-01/components/carousel-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/carousel-01/carousel-01-dictionary.ts",
        type: "registry:file",
        target: "app/carousel-01/carousel-01-dictionary.ts",
      },
    ],
    categories: ["features"],
    meta: {
      iframeHeight: "900px",
    },
  },
  {
    name: "videos-01",
    title: "Videos 01",
    description:
      "Video section: a grid of featured video cards and a compact list of more videos.",
    type: "registry:block",
    registryDependencies: [],
    files: [
      {
        path: "blocks/videos-01/page.tsx",
        type: "registry:page",
        target: "app/videos-01/page.tsx",
      },
      {
        path: "blocks/videos-01/components/videos-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/videos-01/components/videos-01-card.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/videos-01/videos-01-dictionary.ts",
        type: "registry:file",
        target: "app/videos-01/videos-01-dictionary.ts",
      },
    ],
    categories: ["blog"],
    meta: {
      iframeHeight: "1500px",
    },
  },
  {
    name: "articles-01",
    title: "Articles 01",
    description:
      "Read-only article section: featured article cards and a list of recent articles with thumbnails and bylines.",
    type: "registry:block",
    registryDependencies: [],
    files: [
      {
        path: "blocks/articles-01/page.tsx",
        type: "registry:page",
        target: "app/articles-01/page.tsx",
      },
      {
        path: "blocks/articles-01/components/articles-01.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/articles-01/components/articles-01-card.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/articles-01/articles-01-dictionary.ts",
        type: "registry:file",
        target: "app/articles-01/articles-01-dictionary.ts",
      },
    ],
    categories: ["blog"],
    meta: {
      iframeHeight: "1500px",
    },
  },
  {
    name: "header-07",
    title: "Header 07",
    description:
      "Platform header: brand, main navigation, optional action, theme switcher and a menu sheet on small screens.",
    type: "registry:block",
    registryDependencies: ["button", "sheet"],
    files: [
      {
        path: "blocks/header-07/page.tsx",
        type: "registry:page",
        target: "app/header-07/page.tsx",
      },
      {
        path: "blocks/header-07/components/header-07.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-07/components/header-07-mobile-nav.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-07/components/header-07-mode-switcher.tsx",
        type: "registry:component",
      },
      {
        path: "blocks/header-07/header-07-dictionary.ts",
        type: "registry:file",
        target: "app/header-07/header-07-dictionary.ts",
      },
    ],
    categories: ["header"],
    meta: {
      iframeHeight: "600px",
    },
  },
  {
    name: "articles-02",
    title: "Articles 02",
    description: "Editorial front page with a lead banner, ruled sections, article rows with bylines, media cards and a load-more list.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: [
      "avatar",
      "button",
      "@codebase/media-frame"
    ],
    files: [
      {
        path: "blocks/articles-02/page.tsx",
        type: "registry:page",
        target: "app/articles-02/page.tsx"
      },
      {
        path: "blocks/articles-02/components/articles-02-cards.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/articles-02/components/articles-02-list.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/articles-02/components/articles-02.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/articles-02/articles-02-dictionary.ts",
        type: "registry:file",
        target: "app/articles-02/articles-02-dictionary.ts"
      }
    ],
    categories: [
      "blog"
    ],
    meta: {
      iframeHeight: "1800px"
    }
  },
  {
    name: "brochure-01",
    title: "Brochure 01",
    description: "Printable tri-fold brochure with outside and inside A4 landscape sheets, scaled to fit on screen and stacked on small screens.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: [
      "button",
      "@codebase/media-frame"
    ],
    files: [
      {
        path: "blocks/brochure-01/page.tsx",
        type: "registry:page",
        target: "app/brochure-01/page.tsx"
      },
      {
        path: "blocks/brochure-01/components/brochure-01-parts.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/brochure-01/components/brochure-01-sheets.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/brochure-01/components/brochure-01.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/brochure-01/brochure-01-dictionary.ts",
        type: "registry:file",
        target: "app/brochure-01/brochure-01-dictionary.ts"
      }
    ],
    categories: [
      "brochure"
    ],
    meta: {
      iframeHeight: "1800px"
    }
  },
  {
    name: "features-05",
    title: "Features 05",
    description: "Offer switcher with a vertical tab list that changes a large media and detail panel.",
    type: "registry:block",
    dependencies: [
      "@base-ui/react"
    ],
    registryDependencies: [
      "badge",
      "button",
      "tabs",
      "@codebase/media-frame"
    ],
    files: [
      {
        path: "blocks/features-05/page.tsx",
        type: "registry:page",
        target: "app/features-05/page.tsx"
      },
      {
        path: "blocks/features-05/components/features-05.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/features-05/features-05-dictionary.ts",
        type: "registry:file",
        target: "app/features-05/features-05-dictionary.ts"
      }
    ],
    categories: [
      "features"
    ],
    meta: {
      iframeHeight: "900px"
    }
  },
  {
    name: "gallery-01",
    title: "Gallery 01",
    description: "Five-photo grid that opens a full-screen photo tour with room thumbnails and photos grouped by room.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: [
      "button",
      "dialog",
      "@codebase/media-frame"
    ],
    files: [
      {
        path: "blocks/gallery-01/page.tsx",
        type: "registry:page",
        target: "app/gallery-01/page.tsx"
      },
      {
        path: "blocks/gallery-01/components/gallery-01.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/gallery-01/components/gallery-01-tour.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/gallery-01/gallery-01-dictionary.ts",
        type: "registry:file",
        target: "app/gallery-01/gallery-01-dictionary.ts"
      }
    ],
    categories: [
      "gallery"
    ],
    meta: {
      iframeHeight: "700px"
    }
  },
  {
    name: "hero-10",
    title: "Hero 10",
    description: "Hero with a claim-your-link field between two drifting columns of profile cards with drawn avatars.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: [
      "button",
      "input-group"
    ],
    files: [
      {
        path: "blocks/hero-10/page.tsx",
        type: "registry:page",
        target: "app/hero-10/page.tsx"
      },
      {
        path: "blocks/hero-10/components/hero-10.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/hero-10/components/hero-10-claim.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/hero-10/components/hero-10-showcase.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/hero-10/hero-10-dictionary.ts",
        type: "registry:file",
        target: "app/hero-10/hero-10-dictionary.ts"
      }
    ],
    categories: [
      "hero"
    ],
    meta: {
      iframeHeight: "800px"
    }
  },
  {
    name: "hero-11",
    title: "Hero 11",
    description: "Full-screen hero slider with drawn scenes, autoplay with pause, swipe, arrow keys and right-to-left support.",
    type: "registry:block",
    dependencies: [
      "framer-motion"
    ],
    registryDependencies: [
      "button"
    ],
    files: [
      {
        path: "blocks/hero-11/page.tsx",
        type: "registry:page",
        target: "app/hero-11/page.tsx"
      },
      {
        path: "blocks/hero-11/components/hero-11-scenes.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/hero-11/components/hero-11.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/hero-11/hero-11-dictionary.ts",
        type: "registry:file",
        target: "app/hero-11/hero-11-dictionary.ts"
      }
    ],
    categories: [
      "hero"
    ],
    meta: {
      iframeHeight: "900px"
    }
  },
  {
    name: "listing-01",
    title: "Listing 01",
    description: "Rental detail page with photo grid, amenities, availability calendar, reviews, host and a reservation card that becomes a bottom bar on phones.",
    type: "registry:block",
    dependencies: [
      "react-day-picker"
    ],
    registryDependencies: [
      "avatar",
      "button",
      "dialog",
      "@codebase/availability-calendar",
      "@codebase/laurel-rating",
      "@codebase/media-frame",
      "@codebase/number-stepper",
      "@codebase/price"
    ],
    files: [
      {
        path: "blocks/listing-01/page.tsx",
        type: "registry:page",
        target: "app/listing-01/page.tsx"
      },
      {
        path: "blocks/listing-01/components/listing-01.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/listing-01/components/listing-01-header.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/listing-01/components/listing-01-photos.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/listing-01/components/listing-01-sections.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/listing-01/components/listing-01-reserve.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/listing-01/listing-01-dictionary.ts",
        type: "registry:file",
        target: "app/listing-01/listing-01-dictionary.ts"
      }
    ],
    categories: [
      "product"
    ],
    meta: {
      iframeHeight: "1000px"
    }
  },
  {
    name: "onboarding-01",
    title: "Onboarding 01",
    description: "Full-height four-step setup wizard with selection cards, counters, validated text fields, a review step and a segmented progress footer.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: [
      "button",
      "input",
      "radio-group",
      "textarea",
      "@codebase/number-stepper"
    ],
    files: [
      {
        path: "blocks/onboarding-01/page.tsx",
        type: "registry:page",
        target: "app/onboarding-01/page.tsx"
      },
      {
        path: "blocks/onboarding-01/components/onboarding-01.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/onboarding-01/components/onboarding-01-steps.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/onboarding-01/onboarding-01-dictionary.ts",
        type: "registry:file",
        target: "app/onboarding-01/onboarding-01-dictionary.ts"
      }
    ],
    categories: [
      "onboarding"
    ],
    meta: {
      iframeHeight: "900px"
    }
  },
  {
    name: "product-01",
    title: "Product 01",
    description: "Product detail page with a thumbnail rail and swipeable gallery, colour and size radio groups, add to bag, favourite toggle and accordion details.",
    type: "registry:block",
    dependencies: [
      "@base-ui/react"
    ],
    registryDependencies: [
      "accordion",
      "button",
      "radio-group",
      "@codebase/media-frame",
      "@codebase/price",
      "@codebase/star-rating"
    ],
    files: [
      {
        path: "blocks/product-01/page.tsx",
        type: "registry:page",
        target: "app/product-01/page.tsx"
      },
      {
        path: "blocks/product-01/components/product-01.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/product-01/components/product-01-gallery.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/product-01/components/product-01-options.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/product-01/product-01-dictionary.ts",
        type: "registry:file",
        target: "app/product-01/product-01-dictionary.ts"
      }
    ],
    categories: [
      "product"
    ],
    meta: {
      iframeHeight: "900px"
    }
  },
  {
    name: "product-02",
    title: "Product 02",
    description: "Product listing with a result count, collapsible checkbox filters, a sort menu, a mobile filter sheet, a card grid and an empty state.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: [
      "accordion",
      "badge",
      "button",
      "checkbox",
      "dropdown-menu",
      "sheet",
      "@codebase/empty-state",
      "@codebase/media-frame",
      "@codebase/price"
    ],
    files: [
      {
        path: "blocks/product-02/page.tsx",
        type: "registry:page",
        target: "app/product-02/page.tsx"
      },
      {
        path: "blocks/product-02/components/product-02.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/product-02/components/product-02-card.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/product-02/components/product-02-filters.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/product-02/product-02-dictionary.ts",
        type: "registry:file",
        target: "app/product-02/product-02-dictionary.ts"
      }
    ],
    categories: [
      "product"
    ],
    meta: {
      iframeHeight: "900px"
    }
  },
  {
    name: "search-01",
    title: "Search 01",
    description: "Segmented where, dates and guests search bar with popovers on desktop and a full-height sheet on phones.",
    type: "registry:block",
    dependencies: [
      "react-day-picker"
    ],
    registryDependencies: [
      "button",
      "calendar",
      "input",
      "popover",
      "sheet",
      "@codebase/number-stepper"
    ],
    files: [
      {
        path: "blocks/search-01/page.tsx",
        type: "registry:page",
        target: "app/search-01/page.tsx"
      },
      {
        path: "blocks/search-01/components/search-01.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/search-01/components/search-01-panels.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/search-01/components/search-01-mobile.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/search-01/search-01-dictionary.ts",
        type: "registry:file",
        target: "app/search-01/search-01-dictionary.ts"
      }
    ],
    categories: [
      "search"
    ],
    meta: {
      iframeHeight: "900px"
    }
  },
  {
    name: "theme-01",
    title: "Theme 01",
    description: "Theme gallery with a light, dark and system switch, searchable presets and a scoped live preview.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: [
      "badge",
      "button",
      "card",
      "input",
      "label",
      "toggle-group",
      "@codebase/search-input"
    ],
    files: [
      {
        path: "blocks/theme-01/page.tsx",
        type: "registry:page",
        target: "app/theme-01/page.tsx"
      },
      {
        path: "blocks/theme-01/components/theme-01-preview.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/theme-01/components/theme-01.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/theme-01/theme-01-dictionary.ts",
        type: "registry:file",
        target: "app/theme-01/theme-01-dictionary.ts"
      },
      {
        path: "blocks/theme-01/theme-01-presets.ts",
        type: "registry:file",
        target: "app/theme-01/theme-01-presets.ts"
      }
    ],
    categories: [
      "theme"
    ],
    meta: {
      iframeHeight: "900px"
    }
  },
  {
    name: "search-02",
    title: "Search 02",
    description: "Spotlight search opened by a button or Cmd/Ctrl+K, with category shortcuts and results that grow inside the bar.",
    type: "registry:block",
    dependencies: [
      "@base-ui/react",
      "cmdk",
      "motion"
    ],
    registryDependencies: [
      "button",
      "kbd"
    ],
    files: [
      {
        path: "blocks/search-02/page.tsx",
        type: "registry:page",
        target: "app/search-02/page.tsx"
      },
      {
        path: "blocks/search-02/components/search-02-panel.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/search-02/components/search-02.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/search-02/search-02-dictionary.ts",
        type: "registry:file",
        target: "app/search-02/search-02-dictionary.ts"
      }
    ],
    categories: [
      "search"
    ],
    meta: {
      iframeHeight: "800px"
    }
  },
  {
    name: "gallery-02",
    title: "Gallery 02",
    description: "A pinned row of tall photographs walked sideways by page scroll, each growing to fill the screen with its title and a thumbnail strip.",
    type: "registry:block",
    dependencies: [
      "framer-motion"
    ],
    registryDependencies: [
      "button"
    ],
    files: [
      {
        path: "blocks/gallery-02/page.tsx",
        type: "registry:page",
        target: "app/gallery-02/page.tsx"
      },
      {
        path: "blocks/gallery-02/components/gallery-02.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/gallery-02/components/gallery-02-viewer.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/gallery-02/components/gallery-02-art.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/gallery-02/gallery-02-dictionary.ts",
        type: "registry:file",
        target: "app/gallery-02/gallery-02-dictionary.ts"
      }
    ],
    categories: [
      "gallery"
    ],
    meta: {
      iframeHeight: "900px"
    }
  },
  {
    name: "gallery-03",
    title: "Gallery 03",
    description: "A project showcase with a full-height title sheet, a column of drawings with a to-scale minimap, a reading progress bar and an in-place next project.",
    type: "registry:block",
    dependencies: [
      "framer-motion"
    ],
    registryDependencies: [
      "button"
    ],
    files: [
      {
        path: "blocks/gallery-03/page.tsx",
        type: "registry:page",
        target: "app/gallery-03/page.tsx"
      },
      {
        path: "blocks/gallery-03/components/gallery-03.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/gallery-03/components/gallery-03-minimap.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/gallery-03/components/gallery-03-drawing.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/gallery-03/gallery-03-dictionary.ts",
        type: "registry:file",
        target: "app/gallery-03/gallery-03-dictionary.ts"
      }
    ],
    categories: [
      "gallery"
    ],
    meta: {
      iframeHeight: "900px"
    }
  },
  {
    name: "library-01",
    title: "Library 01",
    description: "Book shelves of covers where a chosen book opens in place with its details and more like it.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: [
      "button",
      "@codebase/book-cover"
    ],
    files: [
      {
        path: "blocks/library-01/page.tsx",
        type: "registry:page",
        target: "app/library-01/page.tsx"
      },
      {
        path: "blocks/library-01/components/library-01-detail.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/library-01/components/library-01-shelf.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/library-01/components/library-01.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/library-01/library-01-dictionary.ts",
        type: "registry:file",
        target: "app/library-01/library-01-dictionary.ts"
      }
    ],
    categories: [
      "library"
    ],
    meta: {
      iframeHeight: "1100px"
    }
  },
  {
    name: "dashboard-02",
    title: "Dashboard 02",
    description: "App shell with a sticky blurred top bar of pill navigation and a bottom tab bar on phones.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: [
      "avatar",
      "badge",
      "button",
      "card",
      "dropdown-menu"
    ],
    files: [
      {
        path: "blocks/dashboard-02/page.tsx",
        type: "registry:page",
        target: "app/dashboard-02/page.tsx"
      },
      {
        path: "blocks/dashboard-02/components/dashboard-02-account.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/dashboard-02/components/dashboard-02-content.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/dashboard-02/components/dashboard-02.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/dashboard-02/dashboard-02-dictionary.ts",
        type: "registry:file",
        target: "app/dashboard-02/dashboard-02-dictionary.ts"
      }
    ],
    categories: [
      "header",
      "dashboard"
    ],
    meta: {
      iframeHeight: "900px"
    }
  },
  {
    name: "how-it-works-03",
    title: "How It Works 03",
    description: "Two selectable audience cards beside the numbered steps for the chosen audience.",
    type: "registry:block",
    dependencies: [
      "@base-ui/react"
    ],
    registryDependencies: [],
    files: [
      {
        path: "blocks/how-it-works-03/page.tsx",
        type: "registry:page",
        target: "app/how-it-works-03/page.tsx"
      },
      {
        path: "blocks/how-it-works-03/components/how-it-works-03.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/how-it-works-03/how-it-works-03-dictionary.ts",
        type: "registry:file",
        target: "app/how-it-works-03/how-it-works-03-dictionary.ts"
      }
    ],
    categories: [
      "how-it-works"
    ],
    meta: {
      iframeHeight: "900px"
    }
  },
  {
    name: "team-02",
    title: "Team 02",
    description: "A full-width draggable row of tall profile cards under a heading with a view-all link.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: [
      "badge",
      "button",
      "@codebase/price"
    ],
    files: [
      {
        path: "blocks/team-02/page.tsx",
        type: "registry:page",
        target: "app/team-02/page.tsx"
      },
      {
        path: "blocks/team-02/components/team-02-card.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/team-02/components/team-02-rail.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/team-02/components/team-02.tsx",
        type: "registry:component"
      },
      {
        path: "blocks/team-02/team-02-dictionary.ts",
        type: "registry:file",
        target: "app/team-02/team-02-dictionary.ts"
      }
    ],
    categories: [
      "team"
    ],
    meta: {
      iframeHeight: "900px"
    }
  },
  {
    name: "form-wizard",
    title: "Form Wizard",
    description:
      "Multi-step form: per-step checks, saves that run in order behind the next step, a failed save that brings its step back, optional steps and resumable drafts.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/form-wizard/components/form-wizard/form-wizard.tsx",
        type: "registry:component",
        target: "components/form-wizard/form-wizard.tsx",
      },
      {
        path: "blocks/form-wizard/components/form-wizard/use-form-wizard.ts",
        type: "registry:component",
        target: "components/form-wizard/use-form-wizard.ts",
      },
      {
        path: "blocks/form-wizard/components/form-wizard/draft.ts",
        type: "registry:component",
        target: "components/form-wizard/draft.ts",
      },
      {
        path: "blocks/form-wizard/components/form-wizard/dictionary.ts",
        type: "registry:component",
        target: "components/form-wizard/dictionary.ts",
      },
      {
        path: "blocks/form-wizard/components/form-wizard/index.ts",
        type: "registry:component",
        target: "components/form-wizard/index.ts",
      },
    ],
    categories: ["form"],
    meta: { level: "block", mobile: "component", iframeHeight: "640px" },
  },
  {
    name: "file-upload",
    title: "File Upload",
    description: "Drop zone and picker with per-file progress, cancel, retry, type, size and count limits, thumbnails and a small upload queue.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/file-upload/components/file-upload/file-upload.tsx",
        type: "registry:component",
        target: "components/file-upload/file-upload.tsx",
      },
      {
        path: "blocks/file-upload/components/file-upload/use-file-upload.ts",
        type: "registry:component",
        target: "components/file-upload/use-file-upload.ts",
      },
      {
        path: "blocks/file-upload/components/file-upload/files.ts",
        type: "registry:component",
        target: "components/file-upload/files.ts",
      },
      {
        path: "blocks/file-upload/components/file-upload/dictionary.ts",
        type: "registry:component",
        target: "components/file-upload/dictionary.ts",
      },
      {
        path: "blocks/file-upload/components/file-upload/index.ts",
        type: "registry:component",
        target: "components/file-upload/index.ts",
      },
    ],
    categories: ["form"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "640px",
    },
  },
  {
    name: "data-import",
    title: "Data Import",
    description: "CSV import in steps: match columns, check each row, import in batches, continue after a failure without duplicates, download failed rows.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/data-import/components/data-import/data-import.tsx",
        type: "registry:component",
        target: "components/data-import/data-import.tsx",
      },
      {
        path: "blocks/data-import/components/data-import/import-preview.tsx",
        type: "registry:component",
        target: "components/data-import/import-preview.tsx",
      },
      {
        path: "blocks/data-import/components/data-import/use-data-import.ts",
        type: "registry:component",
        target: "components/data-import/use-data-import.ts",
      },
      {
        path: "blocks/data-import/components/data-import/csv.ts",
        type: "registry:component",
        target: "components/data-import/csv.ts",
      },
      {
        path: "blocks/data-import/components/data-import/mapping.ts",
        type: "registry:component",
        target: "components/data-import/mapping.ts",
      },
      {
        path: "blocks/data-import/components/data-import/dictionary.ts",
        type: "registry:component",
        target: "components/data-import/dictionary.ts",
      },
      {
        path: "blocks/data-import/components/data-import/index.ts",
        type: "registry:component",
        target: "components/data-import/index.ts",
      },
    ],
    categories: ["form"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "720px",
    },
  },
  {
    name: "data-export",
    title: "Data Export",
    description: "Menu button that exports rows as Excel-friendly CSV with a formula guard, or prints a paginated table with title, date and RTL.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "dropdown-menu"],
    files: [
      {
        path: "blocks/data-export/components/data-export/data-export.tsx",
        type: "registry:component",
        target: "components/data-export/data-export.tsx",
      },
      {
        path: "blocks/data-export/components/data-export/table.ts",
        type: "registry:component",
        target: "components/data-export/table.ts",
      },
      {
        path: "blocks/data-export/components/data-export/csv.ts",
        type: "registry:component",
        target: "components/data-export/csv.ts",
      },
      {
        path: "blocks/data-export/components/data-export/print.ts",
        type: "registry:component",
        target: "components/data-export/print.ts",
      },
      {
        path: "blocks/data-export/components/data-export/dictionary.ts",
        type: "registry:component",
        target: "components/data-export/dictionary.ts",
      },
      {
        path: "blocks/data-export/components/data-export/index.ts",
        type: "registry:component",
        target: "components/data-export/index.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "360px",
    },
  },
  {
    name: "order-menu",
    title: "Order Menu",
    description: "A customer ordering flow: menu by category, item options, a cart that survives reloads, and a checkout with safe retries.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "sheet", "textarea"],
    files: [
      {
        path: "blocks/order-menu/components/order-menu/order-menu.tsx",
        type: "registry:component",
        target: "components/order-menu/order-menu.tsx",
      },
      {
        path: "blocks/order-menu/components/order-menu/item-sheet.tsx",
        type: "registry:component",
        target: "components/order-menu/item-sheet.tsx",
      },
      {
        path: "blocks/order-menu/components/order-menu/checkout.tsx",
        type: "registry:component",
        target: "components/order-menu/checkout.tsx",
      },
      {
        path: "blocks/order-menu/components/order-menu/cart.ts",
        type: "registry:component",
        target: "components/order-menu/cart.ts",
      },
      {
        path: "blocks/order-menu/components/order-menu/use-order-cart.ts",
        type: "registry:component",
        target: "components/order-menu/use-order-cart.ts",
      },
      {
        path: "blocks/order-menu/components/order-menu/dictionary.ts",
        type: "registry:component",
        target: "components/order-menu/dictionary.ts",
      },
      {
        path: "blocks/order-menu/components/order-menu/index.ts",
        type: "registry:component",
        target: "components/order-menu/index.ts",
      },
    ],
    categories: ["ordering"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
  {
    name: "cashier",
    title: "Cashier",
    description: "A point-of-sale screen: searchable menu grid, ticket with options and notes, cash change, safe retries and a printable receipt.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "dialog", "input", "sheet"],
    files: [
      {
        path: "blocks/cashier/components/cashier/cashier.tsx",
        type: "registry:component",
        target: "components/cashier/cashier.tsx",
      },
      {
        path: "blocks/cashier/components/cashier/ticket-panel.tsx",
        type: "registry:component",
        target: "components/cashier/ticket-panel.tsx",
      },
      {
        path: "blocks/cashier/components/cashier/options-dialog.tsx",
        type: "registry:component",
        target: "components/cashier/options-dialog.tsx",
      },
      {
        path: "blocks/cashier/components/cashier/receipt.tsx",
        type: "registry:component",
        target: "components/cashier/receipt.tsx",
      },
      {
        path: "blocks/cashier/components/cashier/ticket.ts",
        type: "registry:component",
        target: "components/cashier/ticket.ts",
      },
      {
        path: "blocks/cashier/components/cashier/use-ticket.ts",
        type: "registry:component",
        target: "components/cashier/use-ticket.ts",
      },
      {
        path: "blocks/cashier/components/cashier/dictionary.ts",
        type: "registry:component",
        target: "components/cashier/dictionary.ts",
      },
      {
        path: "blocks/cashier/components/cashier/index.ts",
        type: "registry:component",
        target: "components/cashier/index.ts",
      },
    ],
    categories: ["ordering"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
  {
    name: "event-calendar",
    title: "Event Calendar",
    description: "Month, week and agenda calendar with create, edit and delete, time zone and daylight-saving aware, Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "dialog", "input", "textarea"],
    files: [
      {
        path: "blocks/event-calendar/components/event-calendar/event-calendar.tsx",
        type: "registry:component",
        target: "components/event-calendar/event-calendar.tsx",
      },
      {
        path: "blocks/event-calendar/components/event-calendar/use-event-calendar.ts",
        type: "registry:component",
        target: "components/event-calendar/use-event-calendar.ts",
      },
      {
        path: "blocks/event-calendar/components/event-calendar/dates.ts",
        type: "registry:component",
        target: "components/event-calendar/dates.ts",
      },
      {
        path: "blocks/event-calendar/components/event-calendar/shared.ts",
        type: "registry:component",
        target: "components/event-calendar/shared.ts",
      },
      {
        path: "blocks/event-calendar/components/event-calendar/month-view.tsx",
        type: "registry:component",
        target: "components/event-calendar/month-view.tsx",
      },
      {
        path: "blocks/event-calendar/components/event-calendar/week-view.tsx",
        type: "registry:component",
        target: "components/event-calendar/week-view.tsx",
      },
      {
        path: "blocks/event-calendar/components/event-calendar/agenda-view.tsx",
        type: "registry:component",
        target: "components/event-calendar/agenda-view.tsx",
      },
      {
        path: "blocks/event-calendar/components/event-calendar/event-dialog.tsx",
        type: "registry:component",
        target: "components/event-calendar/event-dialog.tsx",
      },
      {
        path: "blocks/event-calendar/components/event-calendar/dictionary.ts",
        type: "registry:component",
        target: "components/event-calendar/dictionary.ts",
      },
      {
        path: "blocks/event-calendar/components/event-calendar/index.ts",
        type: "registry:component",
        target: "components/event-calendar/index.ts",
      },
      {
        path: "blocks/event-calendar/components/event-calendar/use-keep-focus.ts",
        type: "registry:hook",
        target: "components/event-calendar/use-keep-focus.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "760px",
    },
  },
  {
    name: "mail-inbox",
    title: "Mail Inbox",
    description: "Folders, searchable message list, plain-text reader and compose, reply and forward. Three panes or one. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/mail-inbox/components/mail-inbox/mail-inbox.tsx",
        type: "registry:component",
        target: "components/mail-inbox/mail-inbox.tsx",
      },
      {
        path: "blocks/mail-inbox/components/mail-inbox/use-mail-inbox.ts",
        type: "registry:component",
        target: "components/mail-inbox/use-mail-inbox.ts",
      },
      {
        path: "blocks/mail-inbox/components/mail-inbox/mail.ts",
        type: "registry:component",
        target: "components/mail-inbox/mail.ts",
      },
      {
        path: "blocks/mail-inbox/components/mail-inbox/message-list.tsx",
        type: "registry:component",
        target: "components/mail-inbox/message-list.tsx",
      },
      {
        path: "blocks/mail-inbox/components/mail-inbox/message-reader.tsx",
        type: "registry:component",
        target: "components/mail-inbox/message-reader.tsx",
      },
      {
        path: "blocks/mail-inbox/components/mail-inbox/composer.tsx",
        type: "registry:component",
        target: "components/mail-inbox/composer.tsx",
      },
      {
        path: "blocks/mail-inbox/components/mail-inbox/dictionary.ts",
        type: "registry:component",
        target: "components/mail-inbox/dictionary.ts",
      },
      {
        path: "blocks/mail-inbox/components/mail-inbox/index.ts",
        type: "registry:component",
        target: "components/mail-inbox/index.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "640px",
    },
  },
  {
    name: "notes",
    title: "Notes",
    description: "Searchable, pinnable notes with a plain-text editor that autosaves in order, handles conflicts and undoes delete. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/notes/components/notes/notes.tsx",
        type: "registry:component",
        target: "components/notes/notes.tsx",
      },
      {
        path: "blocks/notes/components/notes/use-notes.ts",
        type: "registry:component",
        target: "components/notes/use-notes.ts",
      },
      {
        path: "blocks/notes/components/notes/saver.ts",
        type: "registry:component",
        target: "components/notes/saver.ts",
      },
      {
        path: "blocks/notes/components/notes/note-list.tsx",
        type: "registry:component",
        target: "components/notes/note-list.tsx",
      },
      {
        path: "blocks/notes/components/notes/note-editor.tsx",
        type: "registry:component",
        target: "components/notes/note-editor.tsx",
      },
      {
        path: "blocks/notes/components/notes/dictionary.ts",
        type: "registry:component",
        target: "components/notes/dictionary.ts",
      },
      {
        path: "blocks/notes/components/notes/index.ts",
        type: "registry:component",
        target: "components/notes/index.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "580px",
    },
  },
  {
    name: "booking",
    title: "Booking",
    description: "Pick a service, day and time, enter contact details and confirm. Time zone aware, safe to retry, Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/booking/components/booking/booking.tsx",
        type: "registry:component",
        target: "components/booking/booking.tsx",
      },
      {
        path: "blocks/booking/components/booking/use-booking.ts",
        type: "registry:component",
        target: "components/booking/use-booking.ts",
      },
      {
        path: "blocks/booking/components/booking/time.ts",
        type: "registry:component",
        target: "components/booking/time.ts",
      },
      {
        path: "blocks/booking/components/booking/day-picker.tsx",
        type: "registry:component",
        target: "components/booking/day-picker.tsx",
      },
      {
        path: "blocks/booking/components/booking/details.tsx",
        type: "registry:component",
        target: "components/booking/details.tsx",
      },
      {
        path: "blocks/booking/components/booking/dictionary.ts",
        type: "registry:component",
        target: "components/booking/dictionary.ts",
      },
      {
        path: "blocks/booking/components/booking/index.ts",
        type: "registry:component",
        target: "components/booking/index.ts",
      },
    ],
    categories: ["ordering"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "760px",
    },
  },
  {
    name: "pipeline-board",
    title: "Pipeline Board",
    description: "Cards in stages, moved by menu or drag. Moves show at once, save in order and roll back when refused. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "dialog", "dropdown-menu", "input", "sheet", "textarea"],
    files: [
      {
        path: "blocks/pipeline-board/components/pipeline-board/pipeline-board.tsx",
        type: "registry:component",
        target: "components/pipeline-board/pipeline-board.tsx",
      },
      {
        path: "blocks/pipeline-board/components/pipeline-board/use-pipeline-moves.ts",
        type: "registry:component",
        target: "components/pipeline-board/use-pipeline-moves.ts",
      },
      {
        path: "blocks/pipeline-board/components/pipeline-board/use-card-drag.ts",
        type: "registry:component",
        target: "components/pipeline-board/use-card-drag.ts",
      },
      {
        path: "blocks/pipeline-board/components/pipeline-board/move-menu.tsx",
        type: "registry:component",
        target: "components/pipeline-board/move-menu.tsx",
      },
      {
        path: "blocks/pipeline-board/components/pipeline-board/reason-dialog.tsx",
        type: "registry:component",
        target: "components/pipeline-board/reason-dialog.tsx",
      },
      {
        path: "blocks/pipeline-board/components/pipeline-board/dictionary.ts",
        type: "registry:component",
        target: "components/pipeline-board/dictionary.ts",
      },
      {
        path: "blocks/pipeline-board/components/pipeline-board/index.ts",
        type: "registry:component",
        target: "components/pipeline-board/index.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "640px",
    },
  },
  {
    name: "chatbot",
    title: "Chatbot",
    description: "Chat panel with streaming answers, stop, retry and safe rich text. Bring your own async send function. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "textarea"],
    files: [
      {
        path: "blocks/chatbot/components/chatbot/chatbot.tsx",
        type: "registry:component",
        target: "components/chatbot/chatbot.tsx",
      },
      {
        path: "blocks/chatbot/components/chatbot/message-list.tsx",
        type: "registry:component",
        target: "components/chatbot/message-list.tsx",
      },
      {
        path: "blocks/chatbot/components/chatbot/use-chat.ts",
        type: "registry:component",
        target: "components/chatbot/use-chat.ts",
      },
      {
        path: "blocks/chatbot/components/chatbot/rich-text.tsx",
        type: "registry:component",
        target: "components/chatbot/rich-text.tsx",
      },
      {
        path: "blocks/chatbot/components/chatbot/safe-text.ts",
        type: "registry:component",
        target: "components/chatbot/safe-text.ts",
      },
      {
        path: "blocks/chatbot/components/chatbot/dictionary.ts",
        type: "registry:component",
        target: "components/chatbot/dictionary.ts",
      },
      {
        path: "blocks/chatbot/components/chatbot/index.ts",
        type: "registry:component",
        target: "components/chatbot/index.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "700px",
    },
  },
  {
    name: "auth-flow",
    title: "Auth flow",
    description: "Sign in, sign up, forgotten and new password, and a one-time code step. Your server calls, no auth library. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input"],
    files: [
      {
        path: "blocks/auth-flow/components/auth-flow/auth-flow.tsx",
        type: "registry:component",
        target: "components/auth-flow/auth-flow.tsx",
      },
      {
        path: "blocks/auth-flow/components/auth-flow/forms.tsx",
        type: "registry:component",
        target: "components/auth-flow/forms.tsx",
      },
      {
        path: "blocks/auth-flow/components/auth-flow/recovery.tsx",
        type: "registry:component",
        target: "components/auth-flow/recovery.tsx",
      },
      {
        path: "blocks/auth-flow/components/auth-flow/code-step.tsx",
        type: "registry:component",
        target: "components/auth-flow/code-step.tsx",
      },
      {
        path: "blocks/auth-flow/components/auth-flow/fields.tsx",
        type: "registry:component",
        target: "components/auth-flow/fields.tsx",
      },
      {
        path: "blocks/auth-flow/components/auth-flow/use-attempt.ts",
        type: "registry:component",
        target: "components/auth-flow/use-attempt.ts",
      },
      {
        path: "blocks/auth-flow/components/auth-flow/checks.ts",
        type: "registry:component",
        target: "components/auth-flow/checks.ts",
      },
      {
        path: "blocks/auth-flow/components/auth-flow/types.ts",
        type: "registry:component",
        target: "components/auth-flow/types.ts",
      },
      {
        path: "blocks/auth-flow/components/auth-flow/dictionary.ts",
        type: "registry:component",
        target: "components/auth-flow/dictionary.ts",
      },
      {
        path: "blocks/auth-flow/components/auth-flow/index.ts",
        type: "registry:component",
        target: "components/auth-flow/index.ts",
      },
    ],
    categories: ["authentication"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "720px",
    },
  },
  {
    name: "notification-center",
    title: "Notification center",
    description: "A bell with an unread count, a day-grouped panel, mark as read, paging and preference switches over your own calls. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "popover", "switch"],
    files: [
      {
        path: "blocks/notification-center/components/notification-center/notification-center.tsx",
        type: "registry:component",
        target: "components/notification-center/notification-center.tsx",
      },
      {
        path: "blocks/notification-center/components/notification-center/panel.tsx",
        type: "registry:component",
        target: "components/notification-center/panel.tsx",
      },
      {
        path: "blocks/notification-center/components/notification-center/preferences.tsx",
        type: "registry:component",
        target: "components/notification-center/preferences.tsx",
      },
      {
        path: "blocks/notification-center/components/notification-center/use-notifications.ts",
        type: "registry:component",
        target: "components/notification-center/use-notifications.ts",
      },
      {
        path: "blocks/notification-center/components/notification-center/use-preferences.ts",
        type: "registry:component",
        target: "components/notification-center/use-preferences.ts",
      },
      {
        path: "blocks/notification-center/components/notification-center/logic.ts",
        type: "registry:component",
        target: "components/notification-center/logic.ts",
      },
      {
        path: "blocks/notification-center/components/notification-center/types.ts",
        type: "registry:component",
        target: "components/notification-center/types.ts",
      },
      {
        path: "blocks/notification-center/components/notification-center/dictionary.ts",
        type: "registry:component",
        target: "components/notification-center/dictionary.ts",
      },
      {
        path: "blocks/notification-center/components/notification-center/index.ts",
        type: "registry:component",
        target: "components/notification-center/index.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "640px",
    },
  },
  {
    name: "team-members",
    title: "Team members",
    description: "Member list with search, role changes, confirmed removal, email invitations and pending ones, over your own calls. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "native-select", "textarea"],
    files: [
      {
        path: "blocks/team-members/components/team-members/team-members.tsx",
        type: "registry:component",
        target: "components/team-members/team-members.tsx",
      },
      {
        path: "blocks/team-members/components/team-members/member-list.tsx",
        type: "registry:component",
        target: "components/team-members/member-list.tsx",
      },
      {
        path: "blocks/team-members/components/team-members/invite-form.tsx",
        type: "registry:component",
        target: "components/team-members/invite-form.tsx",
      },
      {
        path: "blocks/team-members/components/team-members/invitation-list.tsx",
        type: "registry:component",
        target: "components/team-members/invitation-list.tsx",
      },
      {
        path: "blocks/team-members/components/team-members/use-team.ts",
        type: "registry:component",
        target: "components/team-members/use-team.ts",
      },
      {
        path: "blocks/team-members/components/team-members/logic.ts",
        type: "registry:component",
        target: "components/team-members/logic.ts",
      },
      {
        path: "blocks/team-members/components/team-members/types.ts",
        type: "registry:component",
        target: "components/team-members/types.ts",
      },
      {
        path: "blocks/team-members/components/team-members/dictionary.ts",
        type: "registry:component",
        target: "components/team-members/dictionary.ts",
      },
      {
        path: "blocks/team-members/components/team-members/index.ts",
        type: "registry:component",
        target: "components/team-members/index.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "820px",
    },
  },
  {
    name: "invoice-editor",
    title: "Invoice Editor",
    description: "Editor and printable view of one invoice or quote: exact totals, several taxes, discount, safe save and issue, payments. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "dialog", "input", "textarea"],
    files: [
      {
        path: "blocks/invoice-editor/components/invoice-editor/invoice.tsx",
        type: "registry:component",
        target: "components/invoice-editor/invoice.tsx",
      },
      {
        path: "blocks/invoice-editor/components/invoice-editor/invoice-editor.tsx",
        type: "registry:component",
        target: "components/invoice-editor/invoice-editor.tsx",
      },
      {
        path: "blocks/invoice-editor/components/invoice-editor/invoice-document.tsx",
        type: "registry:component",
        target: "components/invoice-editor/invoice-document.tsx",
      },
      {
        path: "blocks/invoice-editor/components/invoice-editor/invoice-payments.tsx",
        type: "registry:component",
        target: "components/invoice-editor/invoice-payments.tsx",
      },
      {
        path: "blocks/invoice-editor/components/invoice-editor/form.ts",
        type: "registry:component",
        target: "components/invoice-editor/form.ts",
      },
      {
        path: "blocks/invoice-editor/components/invoice-editor/money.ts",
        type: "registry:component",
        target: "components/invoice-editor/money.ts",
      },
      {
        path: "blocks/invoice-editor/components/invoice-editor/dictionary.ts",
        type: "registry:component",
        target: "components/invoice-editor/dictionary.ts",
      },
      {
        path: "blocks/invoice-editor/components/invoice-editor/index.ts",
        type: "registry:component",
        target: "components/invoice-editor/index.ts",
      },
      {
        path: "blocks/invoice-editor/components/invoice-editor/use-keep-focus.ts",
        type: "registry:hook",
        target: "components/invoice-editor/use-keep-focus.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
  {
    name: "expense-tracker",
    title: "Expense Tracker",
    description: "Monthly expenses with categories, budgets, receipt upload, search and safe retries. Exact amounts, plain dates. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "dialog", "input", "textarea"],
    files: [
      {
        path: "blocks/expense-tracker/components/expense-tracker/expense-tracker.tsx",
        type: "registry:component",
        target: "components/expense-tracker/expense-tracker.tsx",
      },
      {
        path: "blocks/expense-tracker/components/expense-tracker/expense-dialog.tsx",
        type: "registry:component",
        target: "components/expense-tracker/expense-dialog.tsx",
      },
      {
        path: "blocks/expense-tracker/components/expense-tracker/category-totals.tsx",
        type: "registry:component",
        target: "components/expense-tracker/category-totals.tsx",
      },
      {
        path: "blocks/expense-tracker/components/expense-tracker/use-expenses.ts",
        type: "registry:component",
        target: "components/expense-tracker/use-expenses.ts",
      },
      {
        path: "blocks/expense-tracker/components/expense-tracker/expense.ts",
        type: "registry:component",
        target: "components/expense-tracker/expense.ts",
      },
      {
        path: "blocks/expense-tracker/components/expense-tracker/dictionary.ts",
        type: "registry:component",
        target: "components/expense-tracker/dictionary.ts",
      },
      {
        path: "blocks/expense-tracker/components/expense-tracker/index.ts",
        type: "registry:component",
        target: "components/expense-tracker/index.ts",
      },
      {
        path: "blocks/expense-tracker/components/expense-tracker/use-keep-focus.ts",
        type: "registry:hook",
        target: "components/expense-tracker/use-keep-focus.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "800px",
    },
  },
  {
    name: "task-list",
    title: "Task List",
    description: "Keyboard-friendly tasks: quick add, inline status, filters, grouping, detail sheet with conflict choice, safe retries. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "sheet", "textarea"],
    files: [
      {
        path: "blocks/task-list/components/task-list/task-list.tsx",
        type: "registry:component",
        target: "components/task-list/task-list.tsx",
      },
      {
        path: "blocks/task-list/components/task-list/task-sheet.tsx",
        type: "registry:component",
        target: "components/task-list/task-sheet.tsx",
      },
      {
        path: "blocks/task-list/components/task-list/use-tasks.ts",
        type: "registry:component",
        target: "components/task-list/use-tasks.ts",
      },
      {
        path: "blocks/task-list/components/task-list/tasks.ts",
        type: "registry:component",
        target: "components/task-list/tasks.ts",
      },
      {
        path: "blocks/task-list/components/task-list/dictionary.ts",
        type: "registry:component",
        target: "components/task-list/dictionary.ts",
      },
      {
        path: "blocks/task-list/components/task-list/index.ts",
        type: "registry:component",
        target: "components/task-list/index.ts",
      },
      {
        path: "blocks/task-list/components/task-list/use-keep-focus.ts",
        type: "registry:hook",
        target: "components/task-list/use-keep-focus.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "700px",
    },
  },
  {
    name: "quiz",
    title: "Quiz",
    description: "Take a quiz: five question kinds, question map and flags, autosave, a server deadline, safe retries and results. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input"],
    files: [
      {
        path: "blocks/quiz/components/quiz/quiz.tsx",
        type: "registry:component",
        target: "components/quiz/quiz.tsx",
      },
      {
        path: "blocks/quiz/components/quiz/quiz-question.tsx",
        type: "registry:component",
        target: "components/quiz/quiz-question.tsx",
      },
      {
        path: "blocks/quiz/components/quiz/quiz-results.tsx",
        type: "registry:component",
        target: "components/quiz/quiz-results.tsx",
      },
      {
        path: "blocks/quiz/components/quiz/use-attempt.ts",
        type: "registry:component",
        target: "components/quiz/use-attempt.ts",
      },
      {
        path: "blocks/quiz/components/quiz/types.ts",
        type: "registry:component",
        target: "components/quiz/types.ts",
      },
      {
        path: "blocks/quiz/components/quiz/dictionary.ts",
        type: "registry:component",
        target: "components/quiz/dictionary.ts",
      },
      {
        path: "blocks/quiz/components/quiz/index.ts",
        type: "registry:component",
        target: "components/quiz/index.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "760px",
    },
  },
  {
    name: "quiz-builder",
    title: "Quiz Builder",
    description: "Write a quiz: five question kinds, reorder by keyboard, preview, draft and validated publish with safe retries. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/quiz-builder/components/quiz-builder/quiz-builder.tsx",
        type: "registry:component",
        target: "components/quiz-builder/quiz-builder.tsx",
      },
      {
        path: "blocks/quiz-builder/components/quiz-builder/question-editor.tsx",
        type: "registry:component",
        target: "components/quiz-builder/question-editor.tsx",
      },
      {
        path: "blocks/quiz-builder/components/quiz-builder/quiz-preview.tsx",
        type: "registry:component",
        target: "components/quiz-builder/quiz-preview.tsx",
      },
      {
        path: "blocks/quiz-builder/components/quiz-builder/model.ts",
        type: "registry:component",
        target: "components/quiz-builder/model.ts",
      },
      {
        path: "blocks/quiz-builder/components/quiz-builder/dictionary.ts",
        type: "registry:component",
        target: "components/quiz-builder/dictionary.ts",
      },
      {
        path: "blocks/quiz-builder/components/quiz-builder/index.ts",
        type: "registry:component",
        target: "components/quiz-builder/index.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "760px",
    },
  },
  {
    name: "gradebook",
    title: "Gradebook",
    description: "People by assessments: spreadsheet keys, paste with a check, per-cell saving, absent and excused, weighted averages. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/gradebook/components/gradebook/gradebook.tsx",
        type: "registry:component",
        target: "components/gradebook/gradebook.tsx",
      },
      {
        path: "blocks/gradebook/components/gradebook/mark-input.tsx",
        type: "registry:component",
        target: "components/gradebook/mark-input.tsx",
      },
      {
        path: "blocks/gradebook/components/gradebook/use-marks.ts",
        type: "registry:component",
        target: "components/gradebook/use-marks.ts",
      },
      {
        path: "blocks/gradebook/components/gradebook/average.ts",
        type: "registry:component",
        target: "components/gradebook/average.ts",
      },
      {
        path: "blocks/gradebook/components/gradebook/marks.ts",
        type: "registry:component",
        target: "components/gradebook/marks.ts",
      },
      {
        path: "blocks/gradebook/components/gradebook/dictionary.ts",
        type: "registry:component",
        target: "components/gradebook/dictionary.ts",
      },
      {
        path: "blocks/gradebook/components/gradebook/index.ts",
        type: "registry:component",
        target: "components/gradebook/index.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "700px",
    },
  },
  {
    name: "resource-table",
    title: "Resource table",
    description: "Server-driven list page: search, filters, sort, paging, selection, bulk and row actions, cards on phones. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "native-select"],
    files: [
      {
        path: "blocks/resource-table/components/resource-table/dictionary.ts",
        type: "registry:component",
        target: "components/resource-table/dictionary.ts",
      },
      {
        path: "blocks/resource-table/components/resource-table/index.ts",
        type: "registry:component",
        target: "components/resource-table/index.ts",
      },
      {
        path: "blocks/resource-table/components/resource-table/query.ts",
        type: "registry:component",
        target: "components/resource-table/query.ts",
      },
      {
        path: "blocks/resource-table/components/resource-table/resource-rows.tsx",
        type: "registry:component",
        target: "components/resource-table/resource-rows.tsx",
      },
      {
        path: "blocks/resource-table/components/resource-table/resource-table.tsx",
        type: "registry:component",
        target: "components/resource-table/resource-table.tsx",
      },
      {
        path: "blocks/resource-table/components/resource-table/resource-toolbar.tsx",
        type: "registry:component",
        target: "components/resource-table/resource-toolbar.tsx",
      },
      {
        path: "blocks/resource-table/components/resource-table/types.ts",
        type: "registry:component",
        target: "components/resource-table/types.ts",
      },
      {
        path: "blocks/resource-table/components/resource-table/use-actions.ts",
        type: "registry:component",
        target: "components/resource-table/use-actions.ts",
      },
      {
        path: "blocks/resource-table/components/resource-table/use-resource.ts",
        type: "registry:component",
        target: "components/resource-table/use-resource.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "760px",
    },
  },
  {
    name: "directory",
    title: "Directory",
    description: "People and companies by letter, with search, detail pane, form, duplicate warning and confirmed delete. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "native-select", "textarea"],
    files: [
      {
        path: "blocks/directory/components/directory/dictionary.ts",
        type: "registry:component",
        target: "components/directory/dictionary.ts",
      },
      {
        path: "blocks/directory/components/directory/directory.tsx",
        type: "registry:component",
        target: "components/directory/directory.tsx",
      },
      {
        path: "blocks/directory/components/directory/entry-detail.tsx",
        type: "registry:component",
        target: "components/directory/entry-detail.tsx",
      },
      {
        path: "blocks/directory/components/directory/entry-form.tsx",
        type: "registry:component",
        target: "components/directory/entry-form.tsx",
      },
      {
        path: "blocks/directory/components/directory/entry-list.tsx",
        type: "registry:component",
        target: "components/directory/entry-list.tsx",
      },
      {
        path: "blocks/directory/components/directory/index.ts",
        type: "registry:component",
        target: "components/directory/index.ts",
      },
      {
        path: "blocks/directory/components/directory/logic.ts",
        type: "registry:component",
        target: "components/directory/logic.ts",
      },
      {
        path: "blocks/directory/components/directory/types.ts",
        type: "registry:component",
        target: "components/directory/types.ts",
      },
      {
        path: "blocks/directory/components/directory/use-editor.ts",
        type: "registry:component",
        target: "components/directory/use-editor.ts",
      },
      {
        path: "blocks/directory/components/directory/use-entries.ts",
        type: "registry:component",
        target: "components/directory/use-entries.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "720px",
    },
  },
  {
    name: "settings-page",
    title: "Settings page",
    description: "Data-described settings with sections, unsaved bar, field errors, conflicts, image upload and a danger zone. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "native-select", "switch", "textarea"],
    files: [
      {
        path: "blocks/settings-page/components/settings-page/danger-zone.tsx",
        type: "registry:component",
        target: "components/settings-page/danger-zone.tsx",
      },
      {
        path: "blocks/settings-page/components/settings-page/dictionary.ts",
        type: "registry:component",
        target: "components/settings-page/dictionary.ts",
      },
      {
        path: "blocks/settings-page/components/settings-page/index.ts",
        type: "registry:component",
        target: "components/settings-page/index.ts",
      },
      {
        path: "blocks/settings-page/components/settings-page/settings-field.tsx",
        type: "registry:component",
        target: "components/settings-page/settings-field.tsx",
      },
      {
        path: "blocks/settings-page/components/settings-page/settings-page.tsx",
        type: "registry:component",
        target: "components/settings-page/settings-page.tsx",
      },
      {
        path: "blocks/settings-page/components/settings-page/types.ts",
        type: "registry:component",
        target: "components/settings-page/types.ts",
      },
      {
        path: "blocks/settings-page/components/settings-page/use-settings.ts",
        type: "registry:component",
        target: "components/settings-page/use-settings.ts",
      },
      {
        path: "blocks/settings-page/components/settings-page/values.ts",
        type: "registry:component",
        target: "components/settings-page/values.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "720px",
    },
  },
  {
    name: "shop",
    title: "Shop",
    description: "A shop front for physical goods: product grid, variants with stock, a cart that survives reloads, and a checkout with safe retries.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/shop/components/shop/shop.tsx",
        type: "registry:component",
        target: "components/shop/shop.tsx",
      },
      {
        path: "blocks/shop/components/shop/product-view.tsx",
        type: "registry:component",
        target: "components/shop/product-view.tsx",
      },
      {
        path: "blocks/shop/components/shop/checkout.tsx",
        type: "registry:component",
        target: "components/shop/checkout.tsx",
      },
      {
        path: "blocks/shop/components/shop/parts.tsx",
        type: "registry:component",
        target: "components/shop/parts.tsx",
      },
      {
        path: "blocks/shop/components/shop/catalog.ts",
        type: "registry:component",
        target: "components/shop/catalog.ts",
      },
      {
        path: "blocks/shop/components/shop/money.ts",
        type: "registry:component",
        target: "components/shop/money.ts",
      },
      {
        path: "blocks/shop/components/shop/use-shop-cart.ts",
        type: "registry:component",
        target: "components/shop/use-shop-cart.ts",
      },
      {
        path: "blocks/shop/components/shop/dictionary.ts",
        type: "registry:component",
        target: "components/shop/dictionary.ts",
      },
      {
        path: "blocks/shop/components/shop/index.ts",
        type: "registry:component",
        target: "components/shop/index.ts",
      },
    ],
    categories: ["ordering"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
  {
    name: "inventory",
    title: "Inventory",
    description: "Stock by place with recorded changes, a count mode that shows changes made meanwhile, history and a barcode scan field.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input"],
    files: [
      {
        path: "blocks/inventory/components/inventory/inventory.tsx",
        type: "registry:component",
        target: "components/inventory/inventory.tsx",
      },
      {
        path: "blocks/inventory/components/inventory/item-view.tsx",
        type: "registry:component",
        target: "components/inventory/item-view.tsx",
      },
      {
        path: "blocks/inventory/components/inventory/count.tsx",
        type: "registry:component",
        target: "components/inventory/count.tsx",
      },
      {
        path: "blocks/inventory/components/inventory/stock.ts",
        type: "registry:component",
        target: "components/inventory/stock.ts",
      },
      {
        path: "blocks/inventory/components/inventory/quantity.ts",
        type: "registry:component",
        target: "components/inventory/quantity.ts",
      },
      {
        path: "blocks/inventory/components/inventory/dictionary.ts",
        type: "registry:component",
        target: "components/inventory/dictionary.ts",
      },
      {
        path: "blocks/inventory/components/inventory/index.ts",
        type: "registry:component",
        target: "components/inventory/index.ts",
      },
      {
        path: "blocks/inventory/components/inventory/use-keep-focus.ts",
        type: "registry:hook",
        target: "components/inventory/use-keep-focus.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "800px",
    },
  },
  {
    name: "payment-plan",
    title: "Payment Plan",
    description: "A total paid in instalments: schedule and statuses, payment recording, an editor whose parts add up, and a statement.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input"],
    files: [
      {
        path: "blocks/payment-plan/components/payment-plan/payment-plan.tsx",
        type: "registry:component",
        target: "components/payment-plan/payment-plan.tsx",
      },
      {
        path: "blocks/payment-plan/components/payment-plan/payment-form.tsx",
        type: "registry:component",
        target: "components/payment-plan/payment-form.tsx",
      },
      {
        path: "blocks/payment-plan/components/payment-plan/plan-editor.tsx",
        type: "registry:component",
        target: "components/payment-plan/plan-editor.tsx",
      },
      {
        path: "blocks/payment-plan/components/payment-plan/statement.tsx",
        type: "registry:component",
        target: "components/payment-plan/statement.tsx",
      },
      {
        path: "blocks/payment-plan/components/payment-plan/plan.ts",
        type: "registry:component",
        target: "components/payment-plan/plan.ts",
      },
      {
        path: "blocks/payment-plan/components/payment-plan/money.ts",
        type: "registry:component",
        target: "components/payment-plan/money.ts",
      },
      {
        path: "blocks/payment-plan/components/payment-plan/dictionary.ts",
        type: "registry:component",
        target: "components/payment-plan/dictionary.ts",
      },
      {
        path: "blocks/payment-plan/components/payment-plan/index.ts",
        type: "registry:component",
        target: "components/payment-plan/index.ts",
      },
      {
        path: "blocks/payment-plan/components/payment-plan/use-keep-focus.ts",
        type: "registry:hook",
        target: "components/payment-plan/use-keep-focus.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
  {
    name: "messenger",
    title: "Messenger",
    description: "Person and group conversations: list, thread, replies, attachments, retry and read marks. Messages arrive through props. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/messenger/components/messenger/messenger.tsx",
        type: "registry:component",
        target: "components/messenger/messenger.tsx",
      },
      {
        path: "blocks/messenger/components/messenger/conversation-list.tsx",
        type: "registry:component",
        target: "components/messenger/conversation-list.tsx",
      },
      {
        path: "blocks/messenger/components/messenger/thread.tsx",
        type: "registry:component",
        target: "components/messenger/thread.tsx",
      },
      {
        path: "blocks/messenger/components/messenger/composer.tsx",
        type: "registry:component",
        target: "components/messenger/composer.tsx",
      },
      {
        path: "blocks/messenger/components/messenger/use-messenger.ts",
        type: "registry:component",
        target: "components/messenger/use-messenger.ts",
      },
      {
        path: "blocks/messenger/components/messenger/use-thread-scroll.ts",
        type: "registry:component",
        target: "components/messenger/use-thread-scroll.ts",
      },
      {
        path: "blocks/messenger/components/messenger/logic.ts",
        type: "registry:component",
        target: "components/messenger/logic.ts",
      },
      {
        path: "blocks/messenger/components/messenger/types.ts",
        type: "registry:component",
        target: "components/messenger/types.ts",
      },
      {
        path: "blocks/messenger/components/messenger/dictionary.ts",
        type: "registry:component",
        target: "components/messenger/dictionary.ts",
      },
      {
        path: "blocks/messenger/components/messenger/index.ts",
        type: "registry:component",
        target: "components/messenger/index.ts",
      },
      {
        path: "blocks/messenger/components/messenger/use-keep-focus.ts",
        type: "registry:hook",
        target: "components/messenger/use-keep-focus.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "700px",
    },
  },
  {
    name: "community-feed",
    title: "Community Feed",
    description: "Posts with pictures, comments one level deep, reactions, reports, pins, topics and paging. Moderator tools by permission. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "textarea"],
    files: [
      {
        path: "blocks/community-feed/components/community-feed/community-feed.tsx",
        type: "registry:component",
        target: "components/community-feed/community-feed.tsx",
      },
      {
        path: "blocks/community-feed/components/community-feed/post-card.tsx",
        type: "registry:component",
        target: "components/community-feed/post-card.tsx",
      },
      {
        path: "blocks/community-feed/components/community-feed/comments.tsx",
        type: "registry:component",
        target: "components/community-feed/comments.tsx",
      },
      {
        path: "blocks/community-feed/components/community-feed/composer.tsx",
        type: "registry:component",
        target: "components/community-feed/composer.tsx",
      },
      {
        path: "blocks/community-feed/components/community-feed/parts.tsx",
        type: "registry:component",
        target: "components/community-feed/parts.tsx",
      },
      {
        path: "blocks/community-feed/components/community-feed/use-feed.ts",
        type: "registry:component",
        target: "components/community-feed/use-feed.ts",
      },
      {
        path: "blocks/community-feed/components/community-feed/logic.ts",
        type: "registry:component",
        target: "components/community-feed/logic.ts",
      },
      {
        path: "blocks/community-feed/components/community-feed/types.ts",
        type: "registry:component",
        target: "components/community-feed/types.ts",
      },
      {
        path: "blocks/community-feed/components/community-feed/dictionary.ts",
        type: "registry:component",
        target: "components/community-feed/dictionary.ts",
      },
      {
        path: "blocks/community-feed/components/community-feed/index.ts",
        type: "registry:component",
        target: "components/community-feed/index.ts",
      },
      {
        path: "blocks/community-feed/components/community-feed/use-keep-focus.ts",
        type: "registry:hook",
        target: "components/community-feed/use-keep-focus.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "800px",
    },
  },
  {
    name: "help-center",
    title: "Help Center",
    description: "Categories, search that folds Arabic spelling, articles with contents and feedback, and a contact form with suggestions. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/help-center/components/help-center/help-center.tsx",
        type: "registry:component",
        target: "components/help-center/help-center.tsx",
      },
      {
        path: "blocks/help-center/components/help-center/article-view.tsx",
        type: "registry:component",
        target: "components/help-center/article-view.tsx",
      },
      {
        path: "blocks/help-center/components/help-center/article-list.tsx",
        type: "registry:component",
        target: "components/help-center/article-list.tsx",
      },
      {
        path: "blocks/help-center/components/help-center/contact-form.tsx",
        type: "registry:component",
        target: "components/help-center/contact-form.tsx",
      },
      {
        path: "blocks/help-center/components/help-center/logic.ts",
        type: "registry:component",
        target: "components/help-center/logic.ts",
      },
      {
        path: "blocks/help-center/components/help-center/types.ts",
        type: "registry:component",
        target: "components/help-center/types.ts",
      },
      {
        path: "blocks/help-center/components/help-center/dictionary.ts",
        type: "registry:component",
        target: "components/help-center/dictionary.ts",
      },
      {
        path: "blocks/help-center/components/help-center/index.ts",
        type: "registry:component",
        target: "components/help-center/index.ts",
      },
      {
        path: "blocks/help-center/components/help-center/use-keep-focus.ts",
        type: "registry:hook",
        target: "components/help-center/use-keep-focus.ts",
      },
    ],
    categories: ["marketing"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "720px",
    },
  },
  {
    name: "book-reader",
    title: "Book Reader",
    description: "Reads a book given as data: contents, Arabic-aware search, settings, a place that survives resizing, bookmarks and highlights. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/book-reader/components/book-reader/block-view.tsx",
        type: "registry:component",
        target: "components/book-reader/block-view.tsx",
      },
      {
        path: "blocks/book-reader/components/book-reader/book-reader.tsx",
        type: "registry:component",
        target: "components/book-reader/book-reader.tsx",
      },
      {
        path: "blocks/book-reader/components/book-reader/dictionary.ts",
        type: "registry:component",
        target: "components/book-reader/dictionary.ts",
      },
      {
        path: "blocks/book-reader/components/book-reader/index.ts",
        type: "registry:component",
        target: "components/book-reader/index.ts",
      },
      {
        path: "blocks/book-reader/components/book-reader/panels.tsx",
        type: "registry:component",
        target: "components/book-reader/panels.tsx",
      },
      {
        path: "blocks/book-reader/components/book-reader/settings.ts",
        type: "registry:component",
        target: "components/book-reader/settings.ts",
      },
      {
        path: "blocks/book-reader/components/book-reader/text.ts",
        type: "registry:component",
        target: "components/book-reader/text.ts",
      },
      {
        path: "blocks/book-reader/components/book-reader/types.ts",
        type: "registry:component",
        target: "components/book-reader/types.ts",
      },
      {
        path: "blocks/book-reader/components/book-reader/use-chapters.ts",
        type: "registry:component",
        target: "components/book-reader/use-chapters.ts",
      },
      {
        path: "blocks/book-reader/components/book-reader/use-keep-focus.ts",
        type: "registry:hook",
        target: "components/book-reader/use-keep-focus.ts",
      },
      {
        path: "blocks/book-reader/components/book-reader/use-position.ts",
        type: "registry:component",
        target: "components/book-reader/use-position.ts",
      },
      {
        path: "blocks/book-reader/components/book-reader/use-records.ts",
        type: "registry:component",
        target: "components/book-reader/use-records.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "760px",
    },
  },
  {
    name: "course-player",
    title: "Course Player",
    description: "Lessons with locks and progress, resume, completion by time really watched, attachments and timed notes. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/course-player/components/course-player/course-player.tsx",
        type: "registry:component",
        target: "components/course-player/course-player.tsx",
      },
      {
        path: "blocks/course-player/components/course-player/dictionary.ts",
        type: "registry:component",
        target: "components/course-player/dictionary.ts",
      },
      {
        path: "blocks/course-player/components/course-player/index.ts",
        type: "registry:component",
        target: "components/course-player/index.ts",
      },
      {
        path: "blocks/course-player/components/course-player/lesson-video.tsx",
        type: "registry:component",
        target: "components/course-player/lesson-video.tsx",
      },
      {
        path: "blocks/course-player/components/course-player/logic.ts",
        type: "registry:component",
        target: "components/course-player/logic.ts",
      },
      {
        path: "blocks/course-player/components/course-player/notes.tsx",
        type: "registry:component",
        target: "components/course-player/notes.tsx",
      },
      {
        path: "blocks/course-player/components/course-player/types.ts",
        type: "registry:component",
        target: "components/course-player/types.ts",
      },
      {
        path: "blocks/course-player/components/course-player/use-progress.ts",
        type: "registry:component",
        target: "components/course-player/use-progress.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
  {
    name: "audio-player",
    title: "Audio Player",
    description: "Episodes or a track list: resume, queue, speed, a transcript that follows the sound, lock screen controls and retry. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button"],
    files: [
      {
        path: "blocks/audio-player/components/audio-player/audio-player.tsx",
        type: "registry:component",
        target: "components/audio-player/audio-player.tsx",
      },
      {
        path: "blocks/audio-player/components/audio-player/dictionary.ts",
        type: "registry:component",
        target: "components/audio-player/dictionary.ts",
      },
      {
        path: "blocks/audio-player/components/audio-player/index.ts",
        type: "registry:component",
        target: "components/audio-player/index.ts",
      },
      {
        path: "blocks/audio-player/components/audio-player/logic.ts",
        type: "registry:component",
        target: "components/audio-player/logic.ts",
      },
      {
        path: "blocks/audio-player/components/audio-player/transcript.tsx",
        type: "registry:component",
        target: "components/audio-player/transcript.tsx",
      },
      {
        path: "blocks/audio-player/components/audio-player/use-player.ts",
        type: "registry:component",
        target: "components/audio-player/use-player.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
  {
    name: "stay-search",
    title: "Stay Search",
    description: "Find a place to stay: place, dates and guests, filters, sorting, priced result cards, saved places and paging. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input"],
    files: [
      {
        path: "blocks/stay-search/components/stay-search/stay-search.tsx",
        type: "registry:component",
        target: "components/stay-search/stay-search.tsx",
      },
      {
        path: "blocks/stay-search/components/stay-search/use-stay-search.ts",
        type: "registry:component",
        target: "components/stay-search/use-stay-search.ts",
      },
      {
        path: "blocks/stay-search/components/stay-search/search-bar.tsx",
        type: "registry:component",
        target: "components/stay-search/search-bar.tsx",
      },
      {
        path: "blocks/stay-search/components/stay-search/filters.tsx",
        type: "registry:component",
        target: "components/stay-search/filters.tsx",
      },
      {
        path: "blocks/stay-search/components/stay-search/stay-card.tsx",
        type: "registry:component",
        target: "components/stay-search/stay-card.tsx",
      },
      {
        path: "blocks/stay-search/components/stay-search/query.ts",
        type: "registry:component",
        target: "components/stay-search/query.ts",
      },
      {
        path: "blocks/stay-search/components/stay-search/money.ts",
        type: "registry:component",
        target: "components/stay-search/money.ts",
      },
      {
        path: "blocks/stay-search/components/stay-search/types.ts",
        type: "registry:component",
        target: "components/stay-search/types.ts",
      },
      {
        path: "blocks/stay-search/components/stay-search/dictionary.ts",
        type: "registry:component",
        target: "components/stay-search/dictionary.ts",
      },
      {
        path: "blocks/stay-search/components/stay-search/index.ts",
        type: "registry:component",
        target: "components/stay-search/index.ts",
      },
    ],
    categories: ["ordering"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
  {
    name: "listing-editor",
    title: "Listing Editor",
    description: "A host creates or edits a rental listing in sections, with photo uploads, versioned drafts, conflicts and publishing. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/listing-editor/components/listing-editor/listing-editor.tsx",
        type: "registry:component",
        target: "components/listing-editor/listing-editor.tsx",
      },
      {
        path: "blocks/listing-editor/components/listing-editor/use-listing-editor.ts",
        type: "registry:component",
        target: "components/listing-editor/use-listing-editor.ts",
      },
      {
        path: "blocks/listing-editor/components/listing-editor/use-photo-uploads.ts",
        type: "registry:component",
        target: "components/listing-editor/use-photo-uploads.ts",
      },
      {
        path: "blocks/listing-editor/components/listing-editor/fields.tsx",
        type: "registry:component",
        target: "components/listing-editor/fields.tsx",
      },
      {
        path: "blocks/listing-editor/components/listing-editor/photos.tsx",
        type: "registry:component",
        target: "components/listing-editor/photos.tsx",
      },
      {
        path: "blocks/listing-editor/components/listing-editor/logic.ts",
        type: "registry:component",
        target: "components/listing-editor/logic.ts",
      },
      {
        path: "blocks/listing-editor/components/listing-editor/types.ts",
        type: "registry:component",
        target: "components/listing-editor/types.ts",
      },
      {
        path: "blocks/listing-editor/components/listing-editor/dictionary.ts",
        type: "registry:component",
        target: "components/listing-editor/dictionary.ts",
      },
      {
        path: "blocks/listing-editor/components/listing-editor/index.ts",
        type: "registry:component",
        target: "components/listing-editor/index.ts",
      },
    ],
    categories: ["form"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
  {
    name: "event-tickets",
    title: "Event Tickets",
    description: "An event page with ticket types, a timed hold, buyer details, safe ordering, door codes and calendar export. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input"],
    files: [
      {
        path: "blocks/event-tickets/components/event-tickets/event-tickets.tsx",
        type: "registry:component",
        target: "components/event-tickets/event-tickets.tsx",
      },
      {
        path: "blocks/event-tickets/components/event-tickets/use-event-tickets.ts",
        type: "registry:component",
        target: "components/event-tickets/use-event-tickets.ts",
      },
      {
        path: "blocks/event-tickets/components/event-tickets/choose.tsx",
        type: "registry:component",
        target: "components/event-tickets/choose.tsx",
      },
      {
        path: "blocks/event-tickets/components/event-tickets/checkout.tsx",
        type: "registry:component",
        target: "components/event-tickets/checkout.tsx",
      },
      {
        path: "blocks/event-tickets/components/event-tickets/issued.tsx",
        type: "registry:component",
        target: "components/event-tickets/issued.tsx",
      },
      {
        path: "blocks/event-tickets/components/event-tickets/rules.ts",
        type: "registry:component",
        target: "components/event-tickets/rules.ts",
      },
      {
        path: "blocks/event-tickets/components/event-tickets/format.ts",
        type: "registry:component",
        target: "components/event-tickets/format.ts",
      },
      {
        path: "blocks/event-tickets/components/event-tickets/calendar.ts",
        type: "registry:component",
        target: "components/event-tickets/calendar.ts",
      },
      {
        path: "blocks/event-tickets/components/event-tickets/types.ts",
        type: "registry:component",
        target: "components/event-tickets/types.ts",
      },
      {
        path: "blocks/event-tickets/components/event-tickets/dictionary.ts",
        type: "registry:component",
        target: "components/event-tickets/dictionary.ts",
      },
      {
        path: "blocks/event-tickets/components/event-tickets/index.ts",
        type: "registry:component",
        target: "components/event-tickets/index.ts",
      },
    ],
    categories: ["ordering"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
  {
    name: "attendance",
    title: "Attendance",
    description: "Mark a group for a day, with safe saves, per-person conflicts, offline drafts and history. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "dialog", "input"],
    files: [
      {
        path: "blocks/attendance/components/attendance/attendance.tsx",
        type: "registry:component",
        target: "components/attendance/attendance.tsx",
      },
      {
        path: "blocks/attendance/components/attendance/dictionary.ts",
        type: "registry:component",
        target: "components/attendance/dictionary.ts",
      },
      {
        path: "blocks/attendance/components/attendance/history.tsx",
        type: "registry:component",
        target: "components/attendance/history.tsx",
      },
      {
        path: "blocks/attendance/components/attendance/index.ts",
        type: "registry:component",
        target: "components/attendance/index.ts",
      },
      {
        path: "blocks/attendance/components/attendance/logic.ts",
        type: "registry:component",
        target: "components/attendance/logic.ts",
      },
      {
        path: "blocks/attendance/components/attendance/store.ts",
        type: "registry:component",
        target: "components/attendance/store.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "760px",
    },
  },
  {
    name: "timetable",
    title: "Timetable",
    description: "Weekly timetable by group, teacher or room, with keyboard editing, clash checks and print. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "dialog", "input", "native-select"],
    files: [
      {
        path: "blocks/timetable/components/timetable/dictionary.ts",
        type: "registry:component",
        target: "components/timetable/dictionary.ts",
      },
      {
        path: "blocks/timetable/components/timetable/index.ts",
        type: "registry:component",
        target: "components/timetable/index.ts",
      },
      {
        path: "blocks/timetable/components/timetable/lesson-dialog.tsx",
        type: "registry:component",
        target: "components/timetable/lesson-dialog.tsx",
      },
      {
        path: "blocks/timetable/components/timetable/logic.ts",
        type: "registry:component",
        target: "components/timetable/logic.ts",
      },
      {
        path: "blocks/timetable/components/timetable/timetable.tsx",
        type: "registry:component",
        target: "components/timetable/timetable.tsx",
      },
      {
        path: "blocks/timetable/components/timetable/use-timetable.ts",
        type: "registry:hook",
        target: "components/timetable/use-timetable.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "760px",
    },
  },
  {
    name: "assignments",
    title: "Assignments",
    description: "One assignment for both sides: hand in text and files, then mark and return with a rubric. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/assignments/components/assignments/assignments.tsx",
        type: "registry:component",
        target: "components/assignments/assignments.tsx",
      },
      {
        path: "blocks/assignments/components/assignments/dictionary.ts",
        type: "registry:component",
        target: "components/assignments/dictionary.ts",
      },
      {
        path: "blocks/assignments/components/assignments/index.ts",
        type: "registry:component",
        target: "components/assignments/index.ts",
      },
      {
        path: "blocks/assignments/components/assignments/logic.ts",
        type: "registry:component",
        target: "components/assignments/logic.ts",
      },
      {
        path: "blocks/assignments/components/assignments/marking.ts",
        type: "registry:component",
        target: "components/assignments/marking.ts",
      },
      {
        path: "blocks/assignments/components/assignments/parts.tsx",
        type: "registry:component",
        target: "components/assignments/parts.tsx",
      },
      {
        path: "blocks/assignments/components/assignments/student.tsx",
        type: "registry:component",
        target: "components/assignments/student.tsx",
      },
      {
        path: "blocks/assignments/components/assignments/teacher.tsx",
        type: "registry:component",
        target: "components/assignments/teacher.tsx",
      },
      {
        path: "blocks/assignments/components/assignments/work.ts",
        type: "registry:component",
        target: "components/assignments/work.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "820px",
    },
  },
  {
    name: "order-queue",
    title: "Order Queue",
    description: "A live board of orders by stage with server-clock waiting times, undo, item ticks, cancelling and version conflicts. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "textarea"],
    files: [
      {
        path: "blocks/order-queue/components/order-queue/order-queue.tsx",
        type: "registry:component",
        target: "components/order-queue/order-queue.tsx",
      },
      {
        path: "blocks/order-queue/components/order-queue/order-card.tsx",
        type: "registry:component",
        target: "components/order-queue/order-card.tsx",
      },
      {
        path: "blocks/order-queue/components/order-queue/use-order-queue.ts",
        type: "registry:component",
        target: "components/order-queue/use-order-queue.ts",
      },
      {
        path: "blocks/order-queue/components/order-queue/board.ts",
        type: "registry:component",
        target: "components/order-queue/board.ts",
      },
      {
        path: "blocks/order-queue/components/order-queue/sound.ts",
        type: "registry:component",
        target: "components/order-queue/sound.ts",
      },
      {
        path: "blocks/order-queue/components/order-queue/types.ts",
        type: "registry:component",
        target: "components/order-queue/types.ts",
      },
      {
        path: "blocks/order-queue/components/order-queue/dictionary.ts",
        type: "registry:component",
        target: "components/order-queue/dictionary.ts",
      },
      {
        path: "blocks/order-queue/components/order-queue/index.ts",
        type: "registry:component",
        target: "components/order-queue/index.ts",
      },
    ],
    categories: ["ordering"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
  {
    name: "approval-queue",
    title: "Approval Queue",
    description: "Requests to approve, reject or send back, alone or in batches, with safe retries and conflicts shown. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/approval-queue/components/approval-queue/approval-queue.tsx",
        type: "registry:component",
        target: "components/approval-queue/approval-queue.tsx",
      },
      {
        path: "blocks/approval-queue/components/approval-queue/request-detail.tsx",
        type: "registry:component",
        target: "components/approval-queue/request-detail.tsx",
      },
      {
        path: "blocks/approval-queue/components/approval-queue/use-approvals.ts",
        type: "registry:component",
        target: "components/approval-queue/use-approvals.ts",
      },
      {
        path: "blocks/approval-queue/components/approval-queue/logic.ts",
        type: "registry:component",
        target: "components/approval-queue/logic.ts",
      },
      {
        path: "blocks/approval-queue/components/approval-queue/types.ts",
        type: "registry:component",
        target: "components/approval-queue/types.ts",
      },
      {
        path: "blocks/approval-queue/components/approval-queue/dictionary.ts",
        type: "registry:component",
        target: "components/approval-queue/dictionary.ts",
      },
      {
        path: "blocks/approval-queue/components/approval-queue/index.ts",
        type: "registry:component",
        target: "components/approval-queue/index.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "800px",
    },
  },
  {
    name: "article-editor",
    title: "Article Editor",
    description: "Write and publish articles as structured data, with autosave, conflicts, a device copy, image upload and scheduling. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input"],
    files: [
      {
        path: "blocks/article-editor/components/article-editor/article-editor.tsx",
        type: "registry:component",
        target: "components/article-editor/article-editor.tsx",
      },
      {
        path: "blocks/article-editor/components/article-editor/block-field.tsx",
        type: "registry:component",
        target: "components/article-editor/block-field.tsx",
      },
      {
        path: "blocks/article-editor/components/article-editor/image-field.tsx",
        type: "registry:component",
        target: "components/article-editor/image-field.tsx",
      },
      {
        path: "blocks/article-editor/components/article-editor/preview.tsx",
        type: "registry:component",
        target: "components/article-editor/preview.tsx",
      },
      {
        path: "blocks/article-editor/components/article-editor/use-article.ts",
        type: "registry:component",
        target: "components/article-editor/use-article.ts",
      },
      {
        path: "blocks/article-editor/components/article-editor/text.ts",
        type: "registry:component",
        target: "components/article-editor/text.ts",
      },
      {
        path: "blocks/article-editor/components/article-editor/types.ts",
        type: "registry:component",
        target: "components/article-editor/types.ts",
      },
      {
        path: "blocks/article-editor/components/article-editor/dictionary.ts",
        type: "registry:component",
        target: "components/article-editor/dictionary.ts",
      },
      {
        path: "blocks/article-editor/components/article-editor/index.ts",
        type: "registry:component",
        target: "components/article-editor/index.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
  {
    name: "document-checklist",
    title: "Document Checklist",
    description: "Required documents with status, expiry, upload and replace, a reviewer mode and progress in words. Arabic and English.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/document-checklist/components/document-checklist/dictionary.ts",
        type: "registry:component",
        target: "components/document-checklist/dictionary.ts",
      },
      {
        path: "blocks/document-checklist/components/document-checklist/document-checklist.tsx",
        type: "registry:component",
        target: "components/document-checklist/document-checklist.tsx",
      },
      {
        path: "blocks/document-checklist/components/document-checklist/index.ts",
        type: "registry:component",
        target: "components/document-checklist/index.ts",
      },
      {
        path: "blocks/document-checklist/components/document-checklist/logic.ts",
        type: "registry:component",
        target: "components/document-checklist/logic.ts",
      },
      {
        path: "blocks/document-checklist/components/document-checklist/row.tsx",
        type: "registry:component",
        target: "components/document-checklist/row.tsx",
      },
      {
        path: "blocks/document-checklist/components/document-checklist/types.ts",
        type: "registry:component",
        target: "components/document-checklist/types.ts",
      },
      {
        path: "blocks/document-checklist/components/document-checklist/use-checklist.ts",
        type: "registry:hook",
        target: "components/document-checklist/use-checklist.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "820px",
    },
  },
  {
    name: "job-board",
    title: "Job Board",
    description: "Openings with search, filters, saving, an application form with a CV file and the applications sent. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/job-board/components/job-board/apply-form.tsx",
        type: "registry:component",
        target: "components/job-board/apply-form.tsx",
      },
      {
        path: "blocks/job-board/components/job-board/dictionary.ts",
        type: "registry:component",
        target: "components/job-board/dictionary.ts",
      },
      {
        path: "blocks/job-board/components/job-board/index.ts",
        type: "registry:component",
        target: "components/job-board/index.ts",
      },
      {
        path: "blocks/job-board/components/job-board/job-board.tsx",
        type: "registry:component",
        target: "components/job-board/job-board.tsx",
      },
      {
        path: "blocks/job-board/components/job-board/logic.ts",
        type: "registry:component",
        target: "components/job-board/logic.ts",
      },
      {
        path: "blocks/job-board/components/job-board/types.ts",
        type: "registry:component",
        target: "components/job-board/types.ts",
      },
      {
        path: "blocks/job-board/components/job-board/use-apply.ts",
        type: "registry:hook",
        target: "components/job-board/use-apply.ts",
      },
      {
        path: "blocks/job-board/components/job-board/use-search.ts",
        type: "registry:hook",
        target: "components/job-board/use-search.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "820px",
    },
  },
  {
    name: "profile-page",
    title: "Profile Page",
    description: "A profile with a header, app-defined sections, edit by section and visibility per section. Arabic and English.",
    type: "registry:block",
    dependencies: [],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/profile-page/components/profile-page/dictionary.ts",
        type: "registry:component",
        target: "components/profile-page/dictionary.ts",
      },
      {
        path: "blocks/profile-page/components/profile-page/index.ts",
        type: "registry:component",
        target: "components/profile-page/index.ts",
      },
      {
        path: "blocks/profile-page/components/profile-page/logic.ts",
        type: "registry:component",
        target: "components/profile-page/logic.ts",
      },
      {
        path: "blocks/profile-page/components/profile-page/part-editor.tsx",
        type: "registry:component",
        target: "components/profile-page/part-editor.tsx",
      },
      {
        path: "blocks/profile-page/components/profile-page/part-view.tsx",
        type: "registry:component",
        target: "components/profile-page/part-view.tsx",
      },
      {
        path: "blocks/profile-page/components/profile-page/profile-page.tsx",
        type: "registry:component",
        target: "components/profile-page/profile-page.tsx",
      },
      {
        path: "blocks/profile-page/components/profile-page/types.ts",
        type: "registry:component",
        target: "components/profile-page/types.ts",
      },
      {
        path: "blocks/profile-page/components/profile-page/use-profile.ts",
        type: "registry:hook",
        target: "components/profile-page/use-profile.ts",
      },
    ],
    categories: ["dashboard"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "820px",
    },
  },
  {
    name: "timesheet",
    title: "Timesheet",
    description: "A week of hours by project and day with a timer, notes, draft saves, submit and approval states. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "textarea"],
    files: [
      {
        path: "blocks/timesheet/components/timesheet/timesheet.tsx",
        type: "registry:component",
        target: "components/timesheet/timesheet.tsx",
      },
      {
        path: "blocks/timesheet/components/timesheet/timesheet-timer.tsx",
        type: "registry:component",
        target: "components/timesheet/timesheet-timer.tsx",
      },
      {
        path: "blocks/timesheet/components/timesheet/use-timesheet.ts",
        type: "registry:component",
        target: "components/timesheet/use-timesheet.ts",
      },
      {
        path: "blocks/timesheet/components/timesheet/time.ts",
        type: "registry:component",
        target: "components/timesheet/time.ts",
      },
      {
        path: "blocks/timesheet/components/timesheet/types.ts",
        type: "registry:component",
        target: "components/timesheet/types.ts",
      },
      {
        path: "blocks/timesheet/components/timesheet/dictionary.ts",
        type: "registry:component",
        target: "components/timesheet/dictionary.ts",
      },
      {
        path: "blocks/timesheet/components/timesheet/index.ts",
        type: "registry:component",
        target: "components/timesheet/index.ts",
      },
    ],
    categories: ["productivity"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
  {
    name: "tracking",
    title: "Tracking",
    description: "Follow a delivery or trip: steps, arrival range, stops on a line, polling and an operator mode. Arabic and English.",
    type: "registry:block",
    dependencies: ["lucide-react"],
    registryDependencies: ["button", "input", "textarea"],
    files: [
      {
        path: "blocks/tracking/components/tracking/tracking.tsx",
        type: "registry:component",
        target: "components/tracking/tracking.tsx",
      },
      {
        path: "blocks/tracking/components/tracking/tracking-operator.tsx",
        type: "registry:component",
        target: "components/tracking/tracking-operator.tsx",
      },
      {
        path: "blocks/tracking/components/tracking/tracking-lookup.tsx",
        type: "registry:component",
        target: "components/tracking/tracking-lookup.tsx",
      },
      {
        path: "blocks/tracking/components/tracking/use-tracking.ts",
        type: "registry:component",
        target: "components/tracking/use-tracking.ts",
      },
      {
        path: "blocks/tracking/components/tracking/logic.ts",
        type: "registry:component",
        target: "components/tracking/logic.ts",
      },
      {
        path: "blocks/tracking/components/tracking/types.ts",
        type: "registry:component",
        target: "components/tracking/types.ts",
      },
      {
        path: "blocks/tracking/components/tracking/dictionary.ts",
        type: "registry:component",
        target: "components/tracking/dictionary.ts",
      },
      {
        path: "blocks/tracking/components/tracking/index.ts",
        type: "registry:component",
        target: "components/tracking/index.ts",
      },
    ],
    categories: ["ordering"],
    meta: {
      level: "block",
      mobile: "component",
      iframeHeight: "900px",
    },
  },
]
