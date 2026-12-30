# TaskFlow: Master Requirements List

Features and roadmap. Last updated December 30, 2026.

## 1. What TaskFlow is

A simple task manager for personal and business life, organized by the PARA method. It links each task to the folder, person and contact details needed to get it done.

**The promise:** add a task in seconds, see what needs attention, never lose anything.

**What it is not:** a CRM or a project-management suite.

## 2. Rules for every new feature

1. Adding a basic task takes a title and the Enter key. Nothing else is required.
2. Extra detail stays out of sight until asked for.
3. Plain words, not software jargon.
4. It works on a phone as well as a computer.
5. Nothing is deleted without a way back or a clear warning.
6. If a feature needs a manual to explain it, leave it out.

## 3. Features in the first version

### Tasks
| ID | Requirement |
|----|-------------|
| T1 | Fields: title, status (Doing or Done), PARA bucket, project or area, priority, due date, folder link or local path, delegated to, contact name, email and phone, notes, pinned, on hold |
| T2 | Views: Active, Pinned, On Hold, Done |
| T3 | Filter by PARA bucket and priority at the same time |
| T4 | Search titles, projects, people, contacts, notes and links |
| T5 | Order: pinned first, then High, Medium, Low, then newest |
| T6 | Separate collapsible "Delegated / Waiting on" section with a count |
| T7 | Edit, mark done, hold, pin, archive and delete |
| T8 | Web links open the folder; local Windows paths have a Copy button |
| T9 | Overdue and due-soon (0 to 2 days) highlighting |
| T10 | Notes that expand and collapse |
| T11 | Clickable email and phone |
| T12 | Pick a project, area, resource or archive name from a list, or add a new one; the Projects, Areas, Resources and Archives tabs filter by name |
| T13 | Manage project, area, resource and archive names: add, rename and delete names without deleting tasks |

### Ease of use (added ideas)
| ID | Requirement |
|----|-------------|
| E1 | Quick capture, with other fields under "More details" |
| E2 | At-a-glance line: overdue, due soon, waiting on others |
| E3 | Undo after deleting a task |
| E4 | Keyboard shortcuts: `/` search, `n` new task, `Esc` cancel editing |
| E5 | Short built-in help page, including what each PARA bucket means |
| E6 | Clear messages when something fails to save |

### Data safety
| ID | Requirement |
|----|-------------|
| D1 | Tasks are stored in a PostgreSQL database, not in the browser |
| D2 | Export a backup file at any time |
| D3 | Import backups from the old browser version, replacing the list or adding to it |
| D4 | Clear all tasks, with confirmation |

### Accounts and admin
| ID | Requirement |
|----|-------------|
| A1 | Sign in required; each person sees only their own tasks |
| A2 | The first account created becomes the admin |
| A3 | Admin sees totals: people, recent activity, task counts |
| A4 | Admin can turn a person's access off and on |
| A5 | Admin can make or remove other admins |
| A6 | Admins cannot read other people's tasks, and cannot change their own access |

## 4. Roadmap

Effort: Small, Medium or Large, relative to each other.

### Next: highest value for the least complexity
| ID | Feature | Why it helps | Effort |
|----|---------|--------------|--------|
| R1 | Recurring tasks (weekly, monthly, yearly) | Ongoing responsibilities in Areas stop being retyped | Medium |
| R2 | "Today" view: overdue, due today and pinned | One screen answers "what do I do now?" | Small |
| R3 | Install on phone home screen | Opens like an app, no app store | Small |
| R4 | Follow-up date for delegated tasks | Reminds you to chase people | Small |
| R5 | Recently deleted (30 days) | Recovers mistakes after Undo has gone | Medium |
| R13 | Morning suggestions: a suggested group of tasks and/or top 3 projects (details below) | Decides where to start, without reading the whole list | Large |
| R14 | Affirmation message at each log in, such as "Leave your mark on the world" | Starts each visit on an encouraging note | Small |
| R15 | Contacts with categories (personal, business, colleague, contractor and others); pick a contact on a task and filter by category. Builds on R6 | Keeps people organized and quick to find | Medium |
| R16 | Notes, separate from tasks (on hold until their use is decided; details below) | Keeps information that needs no action out of the task list | Medium |
| R17 | "Hey Siri" capture on iPhone: say a task and it goes to the Inbox, using an iPhone Shortcut and a secure private link to your account. Needs a one-time setup and an internet connection | TaskFlow replaces Reminders as the place to jot things down | Medium |
| R18 | Simple schedule (calendar) view of what is due in a month, such as bills or high priority items (details below) | Shows what is coming at a glance | Medium |

#### R13: Morning suggestions

**Requirement:** each morning, TaskFlow looks through all open tasks and suggests a group of tasks to do and/or the top 3 projects to work on.

**What it weighs**
- Priority
- Time needed to finish
- Type of action, such as calling someone versus doing a task
- Other signals, such as due date and pinned status

**Proposed details**
- Add two optional task fields: *time needed* (for example 15 minutes, 1 hour, half a day) and *type* (call, email, do, errand). Both can stay blank.
- Group similar actions, such as all calls together.
- Say briefly why each item was suggested.
- Leave out done, on-hold and archived tasks. Show delegated tasks only as follow-ups.
- Suggestions never change tasks. You can ignore or swap them.
- Show them when you first open TaskFlow each day.

**To decide:** simple scoring rules or AI; on screen only or also by email.

**Related:** builds on R2 (Today view).

#### R16: Notes

**Status:** not to be built until we have decided how notes should be used.

**Ideas discussed**
- Mark an item as a Task or a Note when adding or editing it.
- A Notes tab to the right of Archives shows all notes, each labeled with where it belongs.
- Notes stay out of the task list and have no due date, priority or Done button.
- A task can be turned into a note, or back. Existing items stay tasks until changed.

**To decide:** what notes are used for, how they differ from Resources and from the note field on a task, and whether they link to tasks or projects.

#### R18: Schedule view

**Requirement:** a simple screen that shows what is due in a chosen month, for example "bills this month" or "high priority this month".

**Proposed details**
- A list grouped by date, not a busy calendar grid, so it reads well on a phone.
- Starts on the current month, with buttons for the previous and next month.
- Quick filters: all, high priority, bills.
- Overdue items appear at the top.
- Uses the due date already on each task; tasks without one are left out.
- To find bills, add an optional "Bill" mark on a task.

**To decide:** whether a month grid is also wanted.

**Related:** works best with R1 (recurring tasks), so monthly bills appear without retyping. R12 is different: it sends due dates to your phone's or computer's calendar.

### Later
| ID | Feature | Why it helps | Effort |
|----|---------|--------------|--------|
| R6 | Saved contacts, pick from a list | Update a phone number once for all linked tasks | Medium |
| R8 | Personal / Business tags | Separates contexts as the list grows | Small |
| R9 | Weekly email summary | Brings you back without checking | Medium |
| R10 | Weekly review screen | Clear the Inbox and archive finished work | Medium |
| R11 | Email a task into the Inbox | Capture from anywhere | Large |
| R12 | Calendar feed of due dates | Deadlines appear in your existing calendar | Medium |

### Only if people ask
- Sharing a project with another person
- File attachments (folder links cover this today)

### Deliberately left out
Gantt charts, time tracking, custom fields, sales pipelines and complex permissions.

## 5. Managing TaskFlow

- **Weekly:** nothing required.
- **Monthly:** each person exports a backup. Check the Admin page for accounts you don't recognize.
- **After publishing:** sign up first, so the admin account is yours. The published site has its own accounts and data, separate from the preview.

## 6. Open questions

1. Is TaskFlow just for you, a few people you know, or the public? Public use would also need a privacy policy and terms.
2. Should anyone be able to sign up, or only people you invite?
3. Will it be free or paid?
