import type { MementosTab } from "@/lib/mementos";

export type MementosView = {
  tab: MementosTab;
  label: string;
  kicker: string;
  title: string;
  body: string;
  preview: {
    projectName: string;
    projectCode: string;
    projectStatus: string;
    cards: { name: string; note: string; tag: string }[];
    taskTitle: string;
    taskProject: string;
    taskDue: string;
    taskSteps: { label: string; done: boolean }[];
    personInitials: string;
    personName: string;
    personRole: string;
    personNote: string;
  };
  caption: {
    title: string;
    body: string;
    detail: string;
    role: string;
  };
};

const SHARED = {
  projectName: "Field Notes: Night Market",
  projectCode: "FN-014",
  projectStatus: "In progress",
  cards: [
    { name: "Night Market", note: "Cover illustration", tag: "Active" },
    { name: "Paper Lanterns", note: "Colour study", tag: "Queued" },
    { name: "Morning Route", note: "Route sketch", tag: "Draft" },
  ],
  taskTitle: "Storyboard the cover",
  taskProject: "Field Notes: Night Market",
  taskDue: "Due Friday",
  taskSteps: [
    { label: "Collect three market references", done: true },
    { label: "Block the lantern sequence", done: true },
    { label: "Ink the final cover frame", done: false },
  ],
  personInitials: "KH",
  personName: "KHUSLEN",
  personRole: "Designer & developer",
  personNote: "Owns this assignment",
};

export const MEMENTOS_VIEWS: Record<MementosTab, MementosView> = {
  project: {
    tab: "project",
    label: "Project",
    kicker: "View 01 · Project",
    title: "The assignment, before it becomes work.",
    body: "One brief lives in Projects. Its title, status and owner are the same fields the other two views read — not copies.",
    preview: SHARED,
    caption: {
      title: "One source of truth",
      body: "The project card carries the brief, its status and the person who owns it. Nothing has to be re-entered later.",
      detail: "Same assignment · Project view",
      role: "Project",
    },
  },
  task: {
    tab: "task",
    label: "Task",
    kicker: "View 02 · Task",
    title: "The same brief, broken into steps.",
    body: "Tasks keeps the assignment's checklist and due date. Completing a step updates the shared status instead of forking a second copy.",
    preview: SHARED,
    caption: {
      title: "The work becomes steps",
      body: "Two steps are done and one is open. The project card in the sidebar is still the same record, now carrying progress.",
      detail: "Shared status · Task view",
      role: "Task",
    },
  },
  person: {
    tab: "person",
    label: "Person",
    kicker: "View 03 · Person",
    title: "The same work, seen through its owner.",
    body: "Person groups the assignment under KHUSLEN. The project, the open task and the due date remain synchronized with the other views.",
    preview: SHARED,
    caption: {
      title: "One owner, three angles",
      body: "The person view answers a different question — what is KHUSLEN carrying? — without inventing a separate task list.",
      detail: "One owner · Person view",
      role: "Person",
    },
  },
};
