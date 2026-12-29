import { type Registry } from "shadcn/schema"

// Atoms — codebase's equivalent of shadcn components. Sources stay in
// src/components/atom (the databayt hierarchy); paths resolve from src/.

export const components: Registry["items"] = [
  {
    name: "activity-goal",
    title: "Activity Goal",
    description: "Activity goal tracking card with chart visualization",
    type: "registry:component",
    dependencies: ["recharts"],
    registryDependencies: ["button", "card", "chart"],
    files: [
      {
        path: "components/atom/activity-goal.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "data"],
  },
  {
    name: "calendar",
    title: "Calendar",
    description: "Interactive calendar card component",
    type: "registry:component",
    registryDependencies: ["card", "calendar"],
    files: [
      {
        path: "components/atom/calendar.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "interactive"],
    dependencies: ["date-fns"],
  },
  {
    name: "chat",
    title: "Chat",
    description:
      "Composable chat primitives with context-based state management",
    type: "registry:component",
    registryDependencies: ["card", "avatar", "input", "button"],
    files: [
      {
        path: "components/atom/chat.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "interactive"],
  },
  {
    name: "data-table",
    title: "Data Table",
    description:
      "Composable data table primitives with sorting, filtering, and pagination",
    type: "registry:component",
    dependencies: ["@tanstack/react-table"],
    registryDependencies: ["card", "table", "button", "input", "dropdown-menu"],
    files: [
      {
        path: "components/atom/data-table.tsx",
        type: "registry:component",
      },
    ],
    categories: ["data", "display"],
  },
  {
    name: "metric",
    title: "Metric",
    description: "Metric display card with progress indicator",
    type: "registry:component",
    registryDependencies: ["card", "progress"],
    files: [
      {
        path: "components/atom/metric.tsx",
        type: "registry:component",
      },
    ],
    categories: ["data", "display"],
    dependencies: ["recharts"],
  },
  {
    name: "share",
    title: "Share",
    description: "Social sharing card with multiple platforms",
    type: "registry:component",
    registryDependencies: ["card", "button", "input", "separator"],
    files: [
      {
        path: "components/atom/share.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ui", "interactive"],
  },
  {
    name: "stats",
    title: "Stats",
    description: "Statistics overview card with multiple metrics",
    type: "registry:component",
    dependencies: ["recharts"],
    registryDependencies: ["card", "chart"],
    files: [
      {
        path: "components/atom/stats.tsx",
        type: "registry:component",
      },
    ],
    categories: ["data", "display"],
  },
  {
    name: "team-member",
    title: "Team Member",
    description: "Composable team member primitives with role management",
    type: "registry:component",
    registryDependencies: ["card", "button", "avatar", "popover", "command"],
    files: [
      {
        path: "components/atom/team-member.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "form"],
  },
  {
    name: "ai-prompt-input",
    title: "Ai Prompt Input",
    description:
      "AI-powered prompt input component with suggestions and completions",
    type: "registry:component",
    registryDependencies: ["button", "textarea"],
    files: [
      {
        path: "components/atom/ai/ai-prompt-input.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ai", "form"],
  },
  {
    name: "ai-status-indicator",
    title: "Ai Status Indicator",
    description: "Visual indicator for AI processing states",
    type: "registry:component",
    files: [
      {
        path: "components/atom/ai/ai-status-indicator.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ai", "feedback"],
  },
  {
    name: "ai-streaming-text",
    title: "Ai Streaming Text",
    description: "Streaming text animation for AI responses",
    type: "registry:component",
    files: [
      {
        path: "components/atom/ai/ai-streaming-text.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ai", "display"],
  },
  {
    name: "ai-response-display",
    title: "Ai Response Display",
    description: "Display AI responses with markdown and code highlighting",
    type: "registry:component",
    registryDependencies: ["card"],
    files: [
      {
        path: "components/atom/ai-response-display.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ai", "display"],
  },
  {
    name: "prompt-input",
    title: "Prompt Input",
    description:
      "Advanced prompt input with keyboard shortcuts and suggestions",
    type: "registry:component",
    registryDependencies: ["button", "textarea"],
    files: [
      {
        path: "components/atom/prompt-input.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ai", "form"],
    dependencies: ["ai", "nanoid"],
  },
  {
    name: "response",
    title: "Response",
    description: "Response container with formatting and actions",
    type: "registry:component",
    files: [
      {
        path: "components/atom/response.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ai", "display"],
    dependencies: [
      "rehype-katex",
      "remark-gfm",
      "remark-math",
      "sonner",
      "streamdown",
    ],
  },
  {
    name: "reasoning",
    title: "Reasoning",
    description: "Display reasoning steps and thought processes",
    type: "registry:component",
    files: [
      {
        path: "components/atom/reasoning.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ai", "display"],
  },
  {
    name: "card",
    title: "Card",
    description: "Enhanced card component with hover effects",
    type: "registry:component",
    registryDependencies: ["card"],
    files: [
      {
        path: "components/atom/card.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "layout"],
  },
  {
    name: "card-hover-effect",
    title: "Card Hover Effect",
    description: "Card with animated hover effects and transitions",
    type: "registry:component",
    files: [
      {
        path: "components/atom/card-hover-effect.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "animation"],
    dependencies: ["framer-motion"],
  },
  {
    name: "cards-metric",
    title: "Cards Metric",
    description: "Metric display cards with statistics",
    type: "registry:component",
    registryDependencies: ["card"],
    files: [
      {
        path: "components/atom/cards-metric.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "data"],
    dependencies: ["recharts"],
  },
  {
    name: "gradient-animation",
    title: "Gradient Animation",
    description: "Animated gradient background effect",
    type: "registry:component",
    files: [
      {
        path: "components/atom/gradient-animation.tsx",
        type: "registry:component",
      },
    ],
    categories: ["animation", "display"],
  },
  {
    name: "infinite-cards",
    title: "Infinite Cards",
    description: "Infinite scrolling card carousel",
    type: "registry:component",
    files: [
      {
        path: "components/atom/infinite-cards.tsx",
        type: "registry:component",
      },
    ],
    categories: ["animation", "display"],
  },
  {
    name: "infinite-slider",
    title: "Infinite Slider",
    description: "Infinite auto-scrolling slider with smooth animations",
    type: "registry:component",
    files: [
      {
        path: "components/atom/infinite-slider.tsx",
        type: "registry:component",
      },
    ],
    categories: ["animation", "display"],
    dependencies: ["framer-motion", "react-use-measure"],
  },
  {
    name: "progressive-blur",
    title: "Progressive Blur",
    description: "Progressive blur effect for images and backgrounds",
    type: "registry:component",
    files: [
      {
        path: "components/atom/progressive-blur.tsx",
        type: "registry:component",
      },
    ],
    categories: ["animation", "display"],
    dependencies: ["framer-motion"],
  },
  {
    name: "sticky-scroll",
    title: "Sticky Scroll",
    description: "Sticky scroll reveal animation",
    type: "registry:component",
    files: [
      {
        path: "components/atom/sticky-scroll.tsx",
        type: "registry:component",
      },
    ],
    categories: ["animation", "display"],
    dependencies: ["framer-motion"],
  },
  {
    name: "simple-marquee",
    title: "Simple Marquee",
    description: "Simple auto-scrolling marquee component",
    type: "registry:component",
    files: [
      {
        path: "components/atom/simple-marquee.tsx",
        type: "registry:component",
      },
    ],
    categories: ["animation", "display"],
  },
  {
    name: "oauth-button",
    title: "Oauth Button",
    description: "Single OAuth button with provider icon",
    type: "registry:component",
    registryDependencies: ["button", "icons"],
    files: [
      {
        path: "components/atom/oauth-button.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "authentication"],
  },
  {
    name: "oauth-button-group",
    title: "Oauth Button Group",
    description: "Grid of OAuth buttons for multiple providers",
    type: "registry:component",
    registryDependencies: ["oauth-button"],
    files: [
      {
        path: "components/atom/oauth-button-group.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "authentication"],
  },
  {
    name: "divider-with-text",
    title: "Divider With Text",
    description: "Horizontal divider with centered text label",
    type: "registry:component",
    files: [
      {
        path: "components/atom/divider-with-text.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ui", "layout"],
  },
  {
    name: "user-info-card",
    title: "User Info Card",
    description: "User avatar with name and email display",
    type: "registry:component",
    registryDependencies: ["avatar"],
    files: [
      {
        path: "components/atom/user-info-card.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "user"],
  },
  {
    name: "settings-toggle-row",
    title: "Settings Toggle Row",
    description: "Settings row with label, description, and toggle switch",
    type: "registry:component",
    registryDependencies: ["switch", "label"],
    files: [
      {
        path: "components/atom/settings-toggle-row.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "settings"],
  },
  {
    name: "form-field",
    title: "Form Field",
    description: "Form field primitives with label and input",
    type: "registry:component",
    registryDependencies: ["input", "label"],
    files: [
      {
        path: "components/atom/form-field.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "input"],
  },
  {
    name: "payment-method-selector",
    title: "Payment Method Selector",
    description: "Payment method radio selector with icons",
    type: "registry:component",
    registryDependencies: ["radio-group", "label", "icons"],
    files: [
      {
        path: "components/atom/payment-method-selector.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "payment"],
  },
  {
    name: "faceted",
    title: "Faceted",
    description: "Faceted filter component for data tables",
    type: "registry:component",
    registryDependencies: [
      "button",
      "popover",
      "checkbox",
      "separator",
      "badge",
    ],
    files: [
      {
        path: "components/atom/faceted.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "interactive"],
  },
  {
    name: "sortable",
    title: "Sortable",
    description: "Drag-and-drop sortable list component",
    type: "registry:component",
    dependencies: [
      "@dnd-kit/core",
      "@dnd-kit/modifiers",
      "@dnd-kit/sortable",
      "@dnd-kit/utilities",
    ],
    files: [
      {
        path: "components/atom/sortable.tsx",
        type: "registry:component",
      },
    ],
    categories: ["interactive", "form"],
  },
  {
    name: "expand-button",
    title: "Expand Button",
    description: "Expandable button with reveal animation",
    type: "registry:component",
    registryDependencies: ["button"],
    files: [
      {
        path: "components/atom/expand-button.tsx",
        type: "registry:component",
      },
    ],
    categories: ["interactive", "ui"],
  },
  {
    name: "header-section",
    title: "Header Section",
    description: "Reusable header section component",
    type: "registry:component",
    files: [
      {
        path: "components/atom/header-section.tsx",
        type: "registry:component",
      },
    ],
    categories: ["layout", "navigation"],
  },
  {
    name: "page-actions",
    title: "Page Actions",
    description: "Page-level action buttons container",
    type: "registry:component",
    registryDependencies: ["button"],
    files: [
      {
        path: "components/atom/page-actions.tsx",
        type: "registry:component",
      },
    ],
    categories: ["layout", "navigation"],
  },
  {
    name: "page-header",
    title: "Page Header",
    description: "Consistent page header with breadcrumbs",
    type: "registry:component",
    files: [
      {
        path: "components/atom/page-header.tsx",
        type: "registry:component",
      },
    ],
    categories: ["layout", "navigation"],
  },
  {
    name: "tabs",
    title: "Tabs",
    description: "Enhanced tabs component with animations",
    type: "registry:component",
    registryDependencies: ["tabs"],
    files: [
      {
        path: "components/atom/tabs.tsx",
        type: "registry:component",
      },
    ],
    categories: ["navigation", "ui"],
  },
  {
    name: "modal-system",
    title: "Modal System",
    description: "Complete modal system with carousel and steps",
    type: "registry:component",
    registryDependencies: ["dialog", "button"],
    files: [
      {
        path: "components/atom/modal/carousel.tsx",
        type: "registry:component",
      },
      {
        path: "components/atom/modal/context.tsx",
        type: "registry:component",
      },
      {
        path: "components/atom/modal/indicator.tsx",
        type: "registry:component",
      },
      {
        path: "components/atom/modal/modal.tsx",
        type: "registry:component",
      },
      {
        path: "components/atom/modal/route-modal.tsx",
        type: "registry:component",
      },
      {
        path: "components/atom/modal/step.ts",
        type: "registry:component",
      },
      {
        path: "components/atom/modal/type.ts",
        type: "registry:component",
      },
      {
        path: "components/atom/modal/ui.tsx",
        type: "registry:component",
      },
    ],
    categories: ["modal", "dialog"],
    dependencies: ["@iconify/react", "next-themes"],
  },
  {
    name: "loading",
    title: "Loading",
    description: "Loading spinner and skeleton components",
    type: "registry:component",
    files: [
      {
        path: "components/atom/loading.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ui", "feedback"],
  },
  {
    name: "announcement",
    title: "Announcement",
    description: "Announcement banner component",
    type: "registry:component",
    files: [
      {
        path: "components/atom/announcement.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ui", "feedback"],
  },
  {
    name: "two-buttons",
    title: "Two Buttons",
    description: "Dual button group component",
    type: "registry:component",
    registryDependencies: ["button"],
    files: [
      {
        path: "components/atom/two-buttons.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ui", "interactive"],
  },
  {
    name: "agent-heading",
    title: "Agent Heading",
    description: "Agent conversation heading component",
    type: "registry:component",
    files: [
      {
        path: "components/atom/agent-heading.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ui", "display"],
  },
  {
    name: "theme-provider",
    title: "Theme Provider",
    description: "Theme provider wrapper component",
    type: "registry:component",
    dependencies: ["next-themes"],
    files: [
      {
        path: "components/atom/theme-provider.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ui", "utility"],
  },
  {
    name: "icons",
    title: "Icons",
    description: "Comprehensive icon library",
    type: "registry:component",
    files: [
      {
        path: "components/atom/icons.tsx",
        type: "registry:component",
      },
    ],
    categories: ["ui", "utility"],
  },
  {
    name: "fonts",
    title: "Fonts",
    description: "Font configuration utilities",
    type: "registry:component",
    files: [
      {
        path: "components/atom/fonts.ts",
        type: "registry:component",
      },
    ],
    categories: ["ui", "utility"],
  },
  {
    name: "button-group",
    title: "Button Group",
    description:
      "Horizontal or vertical group of related buttons with shared styling",
    type: "registry:component",
    registryDependencies: ["button"],
    files: [
      {
        path: "components/atom/button-group.tsx",
        type: "registry:component",
      },
    ],
    categories: ["interactive", "form"],
  },
  {
    name: "card-form",
    title: "Card Form",
    description: "Card shell for forms with header, content and footer slots",
    type: "registry:component",
    registryDependencies: ["card"],
    files: [
      {
        path: "components/atom/card-form.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "card"],
  },
  {
    name: "labeled-input",
    title: "Labeled Input",
    description: "Input with attached label, hint and error message",
    type: "registry:component",
    registryDependencies: ["label", "input"],
    files: [
      {
        path: "components/atom/labeled-input.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form"],
  },
  {
    name: "labeled-select",
    title: "Labeled Select",
    description: "Select with attached label, hint and error message",
    type: "registry:component",
    registryDependencies: ["label", "select"],
    files: [
      {
        path: "components/atom/labeled-select.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form"],
  },
  {
    name: "labeled-textarea",
    title: "Labeled Textarea",
    description: "Textarea with attached label, hint and error message",
    type: "registry:component",
    registryDependencies: ["label", "textarea"],
    files: [
      {
        path: "components/atom/labeled-textarea.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form"],
  },
  {
    name: "site-heading",
    title: "Site Heading",
    description: "Site section heading with title and description lockup",
    type: "registry:component",
    files: [
      {
        path: "components/atom/site-heading.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "layout"],
  },
  {
    name: "multi-select",
    title: "Multi Select",
    description: "Multi-select combobox with filtering, removable badges and a +N counter",
    type: "registry:component",
    registryDependencies: ["badge", "command"],
    files: [
      {
        path: "components/atom/multi-select.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "interactive"],
  },
  {
    name: "auto-complete",
    title: "Auto Complete",
    description: "Text input with an animated, filterable suggestion list",
    type: "registry:component",
    dependencies: ["framer-motion"],
    registryDependencies: ["command"],
    files: [
      {
        path: "components/atom/auto-complete.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "interactive"],
  },
  {
    name: "hierarchical-select",
    title: "Hierarchical Select",
    description: "Stepped select where each choice narrows the next step's options",
    type: "registry:component",
    dependencies: ["framer-motion"],
    registryDependencies: ["auto-complete"],
    files: [
      {
        path: "components/atom/hierarchical-select.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "interactive"],
  },
  {
    name: "month-year-picker",
    title: "Month Year Picker",
    description: "Popover month grid with year navigation, locale-aware via Intl",
    type: "registry:component",
    registryDependencies: ["button", "popover"],
    files: [
      {
        path: "components/atom/month-year-picker.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "interactive"],
  },
  {
    name: "month-year-range",
    title: "Month Year Range",
    description: "Popover with two month grids for picking a from/to period",
    type: "registry:component",
    registryDependencies: ["button", "popover"],
    files: [
      {
        path: "components/atom/month-year-range.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "interactive"],
  },
  {
    name: "date-range",
    title: "Date Range",
    description: "Popover trigger with a two-month range calendar",
    type: "registry:component",
    dependencies: ["react-day-picker"],
    registryDependencies: ["button", "calendar", "popover"],
    files: [
      {
        path: "components/atom/date-range.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "interactive"],
  },
  {
    name: "expand-card",
    title: "Expand Card",
    description: "Cards that expand into a focused modal with shared-layout animation",
    type: "registry:component",
    dependencies: ["framer-motion"],
    files: [
      {
        path: "components/atom/expand-card.tsx",
        type: "registry:component",
      },
    ],
    categories: ["card", "animation", "interactive"],
  },
  {
    name: "card-article",
    title: "Card Article",
    description: "Article list with shared hover highlight and optional context-menu actions",
    type: "registry:component",
    dependencies: ["framer-motion"],
    registryDependencies: ["context-menu"],
    files: [
      {
        path: "components/atom/card-article.tsx",
        type: "registry:component",
      },
    ],
    categories: ["card", "display"],
  },
  {
    name: "card-video",
    title: "Card Video",
    description: "Featured video plus hover-highlight grid of video cards",
    type: "registry:component",
    dependencies: ["framer-motion"],
    files: [
      {
        path: "components/atom/card-video.tsx",
        type: "registry:component",
      },
    ],
    categories: ["card", "display"],
  },
  {
    name: "typography",
    title: "Typography",
    description: "Heading, paragraph, quote, code and list styles from the shadcn typography scale",
    type: "registry:component",
    files: [
      {
        path: "components/atom/typography.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display"],
  },
  {
    name: "confetti",
    title: "Confetti",
    description: "Confetti burst helper and a button that fires it",
    type: "registry:component",
    dependencies: ["canvas-confetti"],
    registryDependencies: ["button"],
    files: [
      {
        path: "components/atom/confetti.tsx",
        type: "registry:component",
      },
    ],
    categories: ["animation", "interactive"],
  },
  {
    name: "github-button",
    title: "Github Button",
    description: "Icon link to a GitHub repository or profile",
    type: "registry:component",
    registryDependencies: ["button", "icons"],
    files: [
      {
        path: "components/atom/github-button.tsx",
        type: "registry:component",
      },
    ],
    categories: ["navigation", "interactive"],
  },
  {
    name: "blur-image",
    title: "Blur Image",
    description: "Image that arrives blurred and sharpens as it loads",
    type: "registry:component",
    files: [
      {
        path: "components/atom/blur-image.tsx",
        type: "registry:component",
      },
      {
        path: "components/atom/blur-placeholder.ts",
        type: "registry:component",
      },
    ],
    categories: ["display", "animation"],
  },
  {
    name: "number-stepper",
    title: "Number Stepper",
    description: "Number field with minus and plus buttons and a range",
    type: "registry:component",
    registryDependencies: ["button", "button-group", "input"],
    files: [
      {
        path: "components/atom/number-stepper.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "interactive"],
  },
  {
    name: "phone-input",
    title: "Phone Input",
    description: "International phone field with a searchable country picker",
    type: "registry:component",
    dependencies: ["libphonenumber-js", "react-circle-flags"],
    registryDependencies: ["command", "input-group", "popover"],
    files: [
      {
        path: "components/atom/phone-input.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "interactive"],
  },
  {
    name: "country-dropdown",
    title: "Country Dropdown",
    description: "Searchable country select with flags and localized names",
    type: "registry:component",
    dependencies: ["country-data-list", "react-circle-flags"],
    registryDependencies: ["button", "command", "popover"],
    files: [
      {
        path: "components/atom/country-dropdown.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "interactive"],
  },
  {
    name: "search-input",
    title: "Search Input",
    description: "Debounced search field with a clear button",
    type: "registry:component",
    registryDependencies: ["input-group"],
    files: [
      {
        path: "components/atom/search-input.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "interactive"],
  },
  {
    name: "view-toggle",
    title: "View Toggle",
    description: "Segmented switch between a list and a grid",
    type: "registry:component",
    registryDependencies: ["toggle-group"],
    files: [
      {
        path: "components/atom/view-toggle.tsx",
        type: "registry:component",
      },
    ],
    categories: ["interactive", "data"],
  },
  {
    name: "empty-state",
    title: "Empty State",
    description: "Empty state for lists and tables with an icon, text and an action",
    type: "registry:component",
    registryDependencies: ["empty"],
    files: [
      {
        path: "components/atom/empty-state.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "data"],
  },
  {
    name: "count-badge",
    title: "Count Badge",
    description: "Unread count on the corner of an icon",
    type: "registry:component",
    registryDependencies: ["badge"],
    files: [
      {
        path: "components/atom/count-badge.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display"],
  },
  {
    name: "action-menu",
    title: "Action Menu",
    description: "Three-dot row menu for tables and cards",
    type: "registry:component",
    registryDependencies: ["button", "dropdown-menu"],
    files: [
      {
        path: "components/atom/action-menu.tsx",
        type: "registry:component",
      },
    ],
    categories: ["interactive", "data"],
  },
  {
    name: "toolbar",
    title: "Toolbar",
    description: "Wrapping row of search, filters and actions above a list",
    type: "registry:component",
    registryDependencies: ["separator"],
    files: [
      {
        path: "components/atom/toolbar.tsx",
        type: "registry:component",
      },
    ],
    categories: ["layout", "data"],
  },
  {
    name: "encrypted-text",
    title: "Encrypted Text",
    description: "Text that decodes itself, in Latin or Arabic script",
    type: "registry:component",
    dependencies: ["framer-motion"],
    files: [
      {
        path: "components/atom/encrypted-text.tsx",
        type: "registry:component",
      },
    ],
    categories: ["animation", "display"],
  },
  {
    name: "blur-in-text",
    title: "Blur In Text",
    description: "Heading that fades in from a blur",
    type: "registry:component",
    dependencies: ["framer-motion"],
    files: [
      {
        path: "components/atom/blur-in-text.tsx",
        type: "registry:component",
      },
    ],
    categories: ["animation", "display"],
  },
  {
    name: "star-rating",
    title: "Star Rating",
    description: "Star row with partial stars, read-only or clickable",
    type: "registry:component",
    files: [
      {
        path: "components/atom/star-rating.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "interactive"],
  },
  {
    name: "book-cover",
    title: "Book Cover",
    description: "Book cover from an image, or drawn from the title and a colour",
    type: "registry:component",
    registryDependencies: ["@codebase/blur-image"],
    files: [
      {
        path: "components/atom/book-cover.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display"],
  },
  {
    name: "image-carousel",
    title: "Image Carousel",
    description: "Card photo strip with native swipe, hover arrows and sliding dots",
    type: "registry:component",
    registryDependencies: ["@codebase/blur-image"],
    files: [
      {
        path: "components/atom/image-carousel.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "interactive"],
  },
  {
    name: "availability-calendar",
    title: "Availability Calendar",
    description: "Inline booking calendar with blocked dates and a nights count",
    type: "registry:component",
    dependencies: ["react-day-picker"],
    registryDependencies: ["button", "calendar"],
    files: [
      {
        path: "components/atom/availability-calendar.tsx",
        type: "registry:component",
      },
    ],
    categories: ["form", "interactive"],
  },
  {
    name: "laurel-rating",
    title: "Laurel Rating",
    description: "Large score framed by a laurel wreath",
    type: "registry:component",
    files: [
      {
        path: "components/atom/laurel-rating.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display"],
  },
  {
    name: "media-frame",
    title: "Media Frame",
    description: "Fixed-ratio image slot with a patterned placeholder",
    type: "registry:component",
    registryDependencies: ["@codebase/blur-image"],
    files: [
      {
        path: "components/atom/media-frame.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "layout"],
  },
  {
    name: "price",
    title: "Price",
    description: "Localized price with an optional previous amount",
    type: "registry:component",
    files: [
      {
        path: "components/atom/price.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display"],
  },
  {
    name: "flip-card",
    title: "Flip Card",
    description: "Card that turns over on hover, tap or key press",
    type: "registry:component",
    files: [
      {
        path: "components/atom/flip-card.tsx",
        type: "registry:component",
      },
    ],
    categories: ["card", "animation", "interactive"],
  },
  {
    name: "scroll-words",
    title: "Scroll Words",
    description: "Paragraph whose words light up as it scrolls into view",
    type: "registry:component",
    dependencies: ["framer-motion"],
    files: [
      {
        path: "components/atom/scroll-words.tsx",
        type: "registry:component",
      },
    ],
    categories: ["animation", "display"],
  },
  {
    name: "reveal",
    title: "Reveal",
    description: "Fade and rise once on scroll, visible without JavaScript",
    type: "registry:component",
    files: [
      {
        path: "components/atom/reveal.tsx",
        type: "registry:component",
      },
    ],
    categories: ["animation", "layout"],
  },
  {
    name: "counter",
    title: "Counter",
    description: "Number that counts up once in view, with localized digits",
    type: "registry:component",
    dependencies: ["framer-motion"],
    files: [
      {
        path: "components/atom/counter.tsx",
        type: "registry:component",
      },
    ],
    categories: ["animation", "display"],
  },
  {
    name: "stepper-flow",
    title: "Stepper Flow",
    description: "Vertical list of steps with done, current, upcoming and blocked states",
    type: "registry:component",
    files: [
      {
        path: "components/atom/stepper-flow.tsx",
        type: "registry:component",
      },
    ],
    categories: ["display", "navigation"],
  },
  {
    name: "kpi-card",
    title: "Kpi Card",
    description: "Headline number with a label, a change and a hint",
    type: "registry:component",
    registryDependencies: ["card"],
    files: [
      {
        path: "components/atom/kpi-card.tsx",
        type: "registry:component",
      },
    ],
    categories: ["card", "data"],
  },
]
