import { createContext, useContext, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, Route, Switch, useLocation, useParams, Router as WouterRouter } from "wouter";
import {
  ArrowLeft, ArrowUpRight, CircleDot, CalendarDays, Check, ChevronDown, Compass, Clock3, Copy,
  Flag, Globe2, Heart, LockKeyhole, MapPin, Plus, Search, Settings2,
  Share2, Sparkles, Users, Utensils, X, Zap, UserRound, MessageCircle, Ban, Send, type LucideIcon,
} from "lucide-react";
import NotFound from "@/pages/not-found";

type RSVP = "going" | "maybe" | "no";
type Activity = {
  id: string; title: string; category: string; time: string; endTime: string; location: string;
  description: string; communityId: string; audience: "public" | "private"; creator: string;
  capacity?: number; responses: Record<string, RSVP>;
};
type Community = { id: string; name: string; category: string; description: string; members: number; privacy: "public" | "private"; joined: boolean; initials: string; color: string; memberIds: string[] };
type CommunityMember = { id: string; displayName: string };
type LocalMessage = { id: string; from: string; text: string; sentAt: string };
type AppState = {
  activities: Activity[]; setActivities: React.Dispatch<React.SetStateAction<Activity[]>>;
  communities: Community[]; setCommunities: React.Dispatch<React.SetStateAction<Community[]>>;
  people: CommunityMember[]; setPeople: React.Dispatch<React.SetStateAction<CommunityMember[]>>;
  blockedIds: string[]; setBlockedIds: React.Dispatch<React.SetStateAction<string[]>>;
  messages: Record<string, LocalMessage[]>; setMessages: React.Dispatch<React.SetStateAction<Record<string, LocalMessage[]>>>;
  notice: string; notify: (text: string) => void;
};
const DEMO_USER = "Maya Chen";
const DEMO_MEMBER_ID = "maya-chen";
const Store = createContext<AppState | null>(null);
const useStore = () => {
  const value = useContext(Store);
  if (!value) throw new Error("App state is unavailable");
  return value;
};

const starterCommunities: Community[] = [
  { id: "hoops", name: "Ann Arbor Hoopers", category: "Basketball", description: "Pick-up runs, open gym sessions, and friendly competition.", members: 184, privacy: "public", joined: true, initials: "AH", color: "maize", memberIds: [DEMO_MEMBER_ID, "jordan-lee", "sam-rivera", "alex-kim", "nina-patel"] },
  { id: "late-lunch", name: "Food Friends", category: "Food", description: "Find a lunch buddy, split a snack, try somewhere new.", members: 62, privacy: "private", joined: true, initials: "FF", color: "coral", memberIds: [DEMO_MEMBER_ID, "priya-shah", "leo-brooks"] },
  { id: "campus-walks", name: "Campus Walk Club", category: "Outdoors", description: "A little fresh air between everything else.", members: 96, privacy: "public", joined: false, initials: "CW", color: "sage", memberIds: ["tessa-morgan", "eli-park"] },
  { id: "studio", name: "Make Something", category: "Creative", description: "Low-pressure creative hangs around campus.", members: 48, privacy: "public", joined: false, initials: "MS", color: "lilac", memberIds: ["rowan-gray"] },
  { id: "study-break", name: "Study Break Society", category: "Study break", description: "Tiny resets, coffee walks, and a change of scenery.", members: 131, privacy: "public", joined: false, initials: "SB", color: "blue", memberIds: ["avery-johnson"] },
  { id: "bouldering", name: "First Ascent Crew", category: "Fitness", description: "New climbers welcome at the rec wall.", members: 37, privacy: "public", joined: false, initials: "FA", color: "gold", memberIds: ["milo-turner"] },
];
const starterPeople: CommunityMember[] = [
  { id: DEMO_MEMBER_ID, displayName: DEMO_USER }, { id: "jordan-lee", displayName: "Jordan Lee" },
  { id: "sam-rivera", displayName: "Sam Rivera" }, { id: "alex-kim", displayName: "Alex Kim" },
  { id: "nina-patel", displayName: "Nina Patel" }, { id: "priya-shah", displayName: "Priya Shah" },
  { id: "leo-brooks", displayName: "Leo Brooks" }, { id: "tessa-morgan", displayName: "Tessa Morgan" },
  { id: "eli-park", displayName: "Eli Park" }, { id: "avery-johnson", displayName: "Avery Johnson" },
  { id: "rowan-gray", displayName: "Rowan Gray" }, { id: "milo-turner", displayName: "Milo Turner" },
];
const starterActivities: Activity[] = [
  { id: "pickup-1", title: "Pickup hoops at the CCRB", category: "Basketball", time: "4:30 PM", endTime: "6:00 PM", location: "CCRB courts · 401 Washtenaw Ave", description: "Easygoing 5s. Come whenever, we'll rotate teams. Bring a light and dark shirt if you have one.", communityId: "hoops", audience: "public", creator: "Jordan Lee", capacity: 10, responses: { "Jordan Lee": "going", "Sam Rivera": "going", "Maya Chen": "going", "Alex Kim": "going", "Nina Patel": "maybe" } },
  { id: "dinner-1", title: "Dumplings after lab?", category: "Food", time: "6:15 PM", endTime: "7:30 PM", location: "Lan City · 422 Detroit St", description: "A few of us are heading over after class. Join for noodles, dumplings, or just good company.", communityId: "late-lunch", audience: "private", creator: "Maya Chen", capacity: 6, responses: { "Maya Chen": "going", "Priya Shah": "going", "Leo Brooks": "maybe" } },
  { id: "walk-1", title: "Quick loop through the Arb", category: "Outdoors", time: "5:00 PM", endTime: "5:45 PM", location: "Nichols Arboretum entrance", description: "A short walk and a brain reset before dinner. Meet by the main gate.", communityId: "campus-walks", audience: "public", creator: "Tessa Morgan", responses: { "Tessa Morgan": "going", "Eli Park": "going" } },
  { id: "coffee-1", title: "Coffee + catch-up", category: "Coffee", time: "3:45 PM", endTime: "4:30 PM", location: "Comet Coffee · 16 Nickels Arcade", description: "Taking a break from the library. Come say hi for a bit.", communityId: "study-break", audience: "public", creator: "Avery Johnson", responses: { "Avery Johnson": "going" } },
];
const categories = ["All", "Basketball", "Food", "Outdoors", "Coffee", "Study break", "Fitness", "Creative"];
const today = new Date();
const todayLabel = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(today);
const todayCompactLabel = todayLabel.replace(", ", " · ").toUpperCase();
const todayDateLabel = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" }).format(today);
const timeToMinutes = (time: string) => {
  const [clock, meridiem] = time.split(" ");
  const [hourText, minuteText] = clock.split(":");
  const hour = Number(hourText) % 12 + (meridiem === "PM" ? 12 : 0);
  return hour * 60 + Number(minuteText);
};
const iconFor = (category: string): LucideIcon => category === "Basketball" ? CircleDot : category === "Food" ? Utensils : category === "Outdoors" ? Compass : category === "Coffee" ? Heart : category === "Study break" ? Settings2 : Zap;

function App() {
  const [activities, setActivities] = useState(starterActivities);
  const [communities, setCommunities] = useState(starterCommunities);
  const [people, setPeople] = useState(starterPeople);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [messages, setMessages] = useState<Record<string, LocalMessage[]>>({});
  const [notice, setNotice] = useState("");
  const notify = (text: string) => { setNotice(text); window.setTimeout(() => setNotice(""), 2600); };
  const value = useMemo(() => ({ activities, setActivities, communities, setCommunities, people, setPeople, blockedIds, setBlockedIds, messages, setMessages, notice, notify }), [activities, communities, people, blockedIds, messages, notice]);
  return <Store.Provider value={value}><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}><AppShell /></WouterRouter></Store.Provider>;
}

const navItems = [
  { href: "/", label: "Today", icon: Zap }, { href: "/explore", label: "Explore", icon: Compass },
  { href: "/communities", label: "Communities", icon: Users }, { href: "/profile", label: "Profile", icon: UserRound },
];
function AppShell() {
  const [path] = useLocation();
  const { notice, activities, communities } = useStore();
  return <div className="app-frame">
    <aside className="sidebar">
      <Link href="/" className="brand" data-testid="link-brand"><span className="brand-mark"><span>u</span></span><span>right<span className="brand-dot">.</span>now</span></Link>
      <div className="campus-pill"><span className="live-dot" /> University of Michigan <ChevronDown size={13} /></div>
      <div className="sidebar-label">YOUR CAMPUS</div>
      <nav className="side-nav" aria-label="Main navigation">
        {navItems.map(({ href, label, icon: Icon }) => <Link href={href} key={href} data-testid={`link-nav-${label.toLowerCase()}`} className={`nav-link ${path === href || (href === "/" && path.startsWith("/activities")) ? "active" : ""}`}><Icon size={18} strokeWidth={1.9} /><span>{label}</span>{label === "Today" && <span className="nav-count">{activities.length}</span>}</Link>)}
      </nav>
      <Link href="/create" className="create-sidebar" data-testid="link-create"><Plus size={17} /> Start a plan <ArrowUpRight size={15} /></Link>
      <div className="sidebar-community">
        <div className="sidebar-label">YOUR CIRCLES</div>
        {communities.filter(c => c.joined).map(c => <Link href={`/communities/${c.id}`} className="circle-link" key={c.id} data-testid={`link-community-${c.id}`}><span className={`mini-avatar ${c.color}`}>{c.initials.slice(0, 1)}</span>{c.name}<span className="circle-dot" /></Link>)}
        <Link href="/explore" className="add-circle" data-testid="link-find-community"><Plus size={14} /> Find a community</Link>
      </div>
      <div className="sidebar-bottom">
        <div className="demo-card"><div className="demo-icon"><Sparkles size={15} /></div><div><strong>Demo mode</strong><span>Sample campus plans</span></div></div>
        <Link href="/profile" className="user-mini" data-testid="link-user-profile"><span className="avatar avatar-maize">MC</span><span className="user-mini-copy"><strong>Maya Chen</strong><small>LSA · Class of '27</small></span><ChevronDown size={15} /></Link>
      </div>
    </aside>
    <div className="main-column">
      <header className="topbar"><div className="mobile-brand"><span className="brand-mark"><span>u</span></span> right<span className="brand-dot">.</span>now</div><div className="topbar-date"><span className="live-dot" /> {todayCompactLabel.replace(" · ", ", ")} <span className="topbar-divider">·</span> ANN ARBOR, MI</div><div className="topbar-actions"><span className="demo-badge">SAMPLE DATA</span><Link href="/profile" className="top-avatar" aria-label="Open profile" data-testid="link-top-profile">MC</Link></div></header>
      <main className="page-area"><Switch>
        <Route path="/" component={HomePage} /><Route path="/explore" component={ExplorePage} /><Route path="/create" component={CreatePage} />
        <Route path="/communities" component={CommunitiesPage} /><Route path="/communities/:id" component={CommunityDetailPage} /><Route path="/activities/:id" component={ActivityPage} /><Route path="/profile" component={ProfilePage} />
        <Route component={NotFound} />
      </Switch></main>
      <MobileNav />
    </div>
    {notice && <div className="toast-note" role="status" data-testid="status-notice"><Check size={16} />{notice}</div>}
  </div>;
}
function MobileNav() {
  const [path] = useLocation();
  return <nav className="mobile-nav" aria-label="Mobile navigation">{navItems.map(({ href, label, icon: Icon }) => <Link href={href} key={href} data-testid={`mobile-nav-${label.toLowerCase()}`} className={path === href ? "selected" : ""}><Icon size={19} /><span>{label}</span></Link>)}<Link href="/create" className="mobile-create" data-testid="mobile-nav-create"><Plus size={20} /><span>Start</span></Link></nav>;
}
function PageHeading({ eyebrow, title, subtitle, action }: { eyebrow: string; title: ReactNode; subtitle?: string; action?: ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-rule" />{eyebrow}</div><h1>{title}</h1>{subtitle && <p className="heading-subtitle">{subtitle}</p>}</div>{action && <div className="heading-action">{action}</div>}</div>;
}
function HomePage() {
  const { activities, communities } = useStore();
  const [query, setQuery] = useState(""); const [category, setCategory] = useState("All"); const [scope, setScope] = useState<"all" | "joined">("all");
  const [responseFilter, setResponseFilter] = useState<"all" | RSVP>("all");
  const matching = activities.filter(a => {
    const community = communities.find(c => c.id === a.communityId);
    const belongsToPrivateCircle = community?.privacy === "private";
    const requiresMembership = a.audience === "private" || belongsToPrivateCircle;
    const canSeePrivatePlan = !requiresMembership || community?.joined === true;
    const inSelectedCircles = scope === "all" || community?.joined === true;
    return canSeePrivatePlan && inSelectedCircles && (category === "All" || a.category === category) && `${a.title} ${a.location} ${a.category} ${community?.name}`.toLowerCase().includes(query.toLowerCase());
  }).sort((a, b) => {
    const groupA = communities.find(c => c.id === a.communityId);
    const groupB = communities.find(c => c.id === b.communityId);
    const privateA = a.audience === "private" || groupA?.privacy === "private";
    const privateB = b.audience === "private" || groupB?.privacy === "private";
    if (privateA !== privateB) return privateA ? -1 : 1;
    return timeToMinutes(a.time) - timeToMinutes(b.time);
  });
  const visible = responseFilter === "all" ? matching : matching.filter(a => a.responses[DEMO_USER] === responseFilter);
  const responseTabs: { id: "all" | RSVP; label: string }[] = [
    { id: "all", label: "All plans" },
    { id: "going", label: "Going" },
    { id: "maybe", label: "Maybe" },
    { id: "no", label: "No" },
  ];
  const responseCount = (status: "all" | RSVP) => status === "all" ? matching.length : matching.filter(a => a.responses[DEMO_USER] === status).length;
  return <div className="content-wrap">
     <PageHeading eyebrow={todayCompactLabel} title={<>Your day, <em>in motion.</em></>} subtitle="Good things happen when you make the first move." action={<Link href="/create" className="button button-primary" data-testid="button-start-a-plan"><Plus size={17} /> Start a plan</Link>} />
     <section className="welcome-strip"><div className="welcome-spark"><Zap size={17} fill="currentColor" /></div><div><strong>There’s room in the day.</strong><span>{activities.length} {activities.length === 1 ? "plan is" : "plans are"} taking shape around campus. Find your people and head out.</span></div><div className="welcome-meta"><span className="welcome-number">{activities.length.toString().padStart(2, "0")}</span><span>PLANS TODAY</span></div></section>
    <div className="feed-toolbar"><div className="section-title"><h2>Happening today</h2><span className="result-count">{visible.length} plans</span></div><div className="feed-tools"><div className="search-box"><Search size={16} /><input aria-label="Search plans" data-testid="input-search-activities" placeholder="Search plans, places…" value={query} onChange={e => setQuery(e.target.value)} /><kbd>⌘ K</kbd></div><button type="button" className={`filter-toggle ${scope === "joined" ? "selected" : ""}`} data-testid="button-filter-joined" aria-pressed={scope === "joined"} onClick={() => setScope(scope === "all" ? "joined" : "all")}><Users size={15} /> My circles</button></div></div>
    <div className="filter-row" aria-label="Filter by category">{categories.map(cat => <button key={cat} type="button" onClick={() => setCategory(cat)} data-testid={`filter-category-${cat.toLowerCase().replaceAll(" ", "-")}`} className={`filter-chip ${category === cat ? "chosen" : ""}`}>{cat}</button>)}</div>
     <div className="feed-response-tabs" role="tablist" aria-label="Filter plans by your response">{responseTabs.map(tab => <button key={tab.id} type="button" role="tab" aria-selected={responseFilter === tab.id} className={`feed-response-tab ${responseFilter === tab.id ? "selected" : ""} ${tab.id === "no" ? "no-tab" : ""}`} onClick={() => setResponseFilter(tab.id)} data-testid={`filter-response-${tab.id}`}>{tab.label}<span>{responseCount(tab.id)}</span></button>)}</div>
    <div className="feed-layout"><section className="activity-list" aria-label="Today's activities">
       {visible.length ? visible.map(activity => <ActivityCard key={activity.id} activity={activity} />) : <div className="empty-card"><div className="empty-mark"><Search size={21} /></div><h3>{responseFilter === "no" ? "No plans marked No yet." : "No plans match that search."}</h3><p>{responseFilter === "no" ? "Choose No on a plan and it will show up here." : "Try a different word or loosen your filters."}</p><button className="text-button" onClick={() => { setQuery(""); setCategory("All"); setScope("all"); setResponseFilter("all"); }} data-testid="button-clear-filters">Clear filters <ArrowUpRight size={14} /></button></div>}
    </section><aside className="today-aside">
       <div className="aside-card weather-card"><div className="aside-card-head"><span>ROOM IN THE DAY</span><span className="weather-sun" /></div><div className="weather-row"><strong>{activities.length.toString().padStart(2, "0")}</strong><div><b>plans on the board</b><span>Find something happening today.</span></div></div><div className="weather-footer"><MapPin size={13} /> UNIVERSITY OF MICHIGAN <span>·</span> TODAY</div></div>
      <div className="aside-card pulse-card"><div className="aside-card-head"><span>THE CAMPUS PULSE</span><span className="pulse-live"><span className="live-dot" /> LIVE</span></div><h3>Small plan.<br /><em>Good afternoon.</em></h3><div className="pulse-people"><div className="avatar-stack"><span className="avatar avatar-maize">JL</span><span className="avatar avatar-coral">SR</span><span className="avatar avatar-sage">AK</span><span className="avatar avatar-cream">+8</span></div><span>12 students are making plans</span></div><Link href="/explore" className="aside-link" data-testid="link-explore-communities">Find your people <ArrowUpRight size={15} /></Link></div>
      <div className="mini-quote"><span className="quote-mark">“</span><p>Say yes to the<br />in-between.</p><span className="quote-caption">A CAMPUS REMINDER</span></div>
    </aside></div>
    <footer className="page-foot"><span>Made for the plans that happen between everything else.</span><span>RIGHT.NOW · A CAMPUS DEMO</span></footer>
  </div>;
}
function ActivityCard({ activity }: { activity: Activity }) {
  const { activities, setActivities, communities, notify } = useStore();
  const going = Object.values(activity.responses).filter(r => r === "going").length;
  const maybe = Object.values(activity.responses).filter(r => r === "maybe").length;
  const mine = activity.responses[DEMO_USER];
  const community = communities.find(c => c.id === activity.communityId);
  const isPrivateCircleActivity = activity.audience === "private" || community?.privacy === "private";
  const Icon = iconFor(activity.category);
  const respond = (status: RSVP) => {
    setActivities(current => current.map(a => {
      if (a.id !== activity.id) return a;
      const responses = { ...a.responses };
      if (responses[DEMO_USER] === status) delete responses[DEMO_USER]; else responses[DEMO_USER] = status;
      return { ...a, responses };
    }));
    notify(mine === status ? "Your response was removed." : status === "going" ? "You’re on the list. See you there." : status === "maybe" ? "Marked as a maybe." : "Response updated.");
  };
  return <article className={`activity-card ${isPrivateCircleActivity ? "private-card" : ""}`} data-testid={`card-activity-${activity.id}`}>
    <div className={`activity-art ${activity.category.toLowerCase().replaceAll(" ", "-")}`}><div className="art-ring ring-one" /><div className="art-ring ring-two" /><div className="art-caption">{activity.category === "Basketball" ? "PLAY A LITTLE" : activity.category === "Food" ? "GOOD COMPANY" : activity.category === "Outdoors" ? "STEP OUTSIDE" : "TAKE A BREATHER"}</div><div className="art-icon"><Icon size={22} strokeWidth={1.8} /></div><span className="art-serial">A·{activity.id.slice(-2).toUpperCase()}</span></div>
    <div className="activity-content"><div className="activity-meta"><span className="category-tag"><Icon size={12} />{activity.category}</span><span className={`privacy-tag ${isPrivateCircleActivity ? "private" : "public"}`} aria-label={isPrivateCircleActivity ? "Private group" : "Public"}>{isPrivateCircleActivity ? <LockKeyhole size={11} /> : <Globe2 size={11} />}{isPrivateCircleActivity ? "PRIVATE" : "PUBLIC"}</span>{community && <span className="community-tag">{community.name}</span>}</div>
      <Link href={`/activities/${activity.id}`} className="activity-title-link" data-testid={`link-activity-${activity.id}`}><h3>{activity.title}</h3><ArrowUpRight size={17} /></Link><p className="activity-desc">{activity.description}</p>
      <div className="activity-details"><span><Clock3 size={14} /><b>{activity.time}</b><span className="detail-dot">–</span>{activity.endTime}</span><span><MapPin size={14} />{activity.location}</span></div>
       <div className="activity-bottom"><div className="attendance"><div className="avatar-stack small"><span className="avatar avatar-maize">{activity.creator.split(" ").map(x => x[0]).join("")}</span>{Object.keys(activity.responses).filter(x => x !== activity.creator).slice(0, 2).map((name, i) => <span key={name} className={`avatar ${["avatar-coral", "avatar-sage"][i]}`}>{name.split(" ").map(x => x[0]).join("")}</span>)}</div><span><b>{going}</b> going{maybe > 0 && <>, <b>{maybe}</b> maybe</>}</span>{activity.capacity && <span className="capacity-label">/ {activity.capacity} spots</span>}</div>
         <div className="rsvp-actions"><button className={`rsvp-going ${mine === "going" ? "is-going" : ""}`} onClick={() => respond("going")} data-testid={`button-going-${activity.id}`} aria-pressed={mine === "going"}>{mine === "going" ? <Check size={14} /> : <Zap size={14} />}{mine === "going" ? "Going" : "I’m in"}</button><button className={`rsvp-maybe ${mine === "maybe" ? "is-maybe" : ""}`} onClick={() => respond("maybe")} data-testid={`button-maybe-${activity.id}`} aria-pressed={mine === "maybe"}>Maybe</button><button className={`rsvp-no ${mine === "no" ? "is-no" : ""}`} onClick={() => respond("no")} data-testid={`button-no-${activity.id}`} aria-pressed={mine === "no"}>No</button></div>
      </div>
    </div>
  </article>;
}
function ExplorePage() {
  const { communities, setCommunities, notify } = useStore(); const [query, setQuery] = useState(""); const [filter, setFilter] = useState("All");
  const groups = communities.filter(c => c.privacy === "public" && (filter === "All" || c.category === filter) && `${c.name} ${c.category} ${c.description}`.toLowerCase().includes(query.toLowerCase()));
  const join = (id: string) => { const group = communities.find(c => c.id === id); setCommunities(cs => cs.map(c => c.id === id ? { ...c, joined: !c.joined, members: c.members + (c.joined ? -1 : 1) } : c)); notify(group?.joined ? "You left the community." : "You’re in. Find a plan with your new circle."); };
  return <div className="content-wrap"><PageHeading eyebrow="FIND YOUR PEOPLE" title={<>A circle for <em>every kind of day.</em></>} subtitle="Join a community, then make the first move." />
    <div className="explore-banner"><div className="explore-banner-copy"><span className="banner-kicker">CAMPUS, CLOSER</span><h2>Shared interests.<br /><em>Spontaneous plans.</em></h2><p>Communities make it easier to turn “we should” into “see you there.”</p></div><div className="banner-orbit"><div className="orbit-line" /><div className="orbit-core"><Users size={25} /></div><span className="orbit-dot dot-a">A</span><span className="orbit-dot dot-b">H</span><span className="orbit-dot dot-c">+</span></div><div className="banner-note"><LockKeyhole size={13} /> Public groups are open to all UMich students</div></div>
    <div className="directory-head"><div><h2>Explore communities</h2><span>{groups.length} circles to find your people</span></div><div className="search-box"><Search size={16} /><input aria-label="Search communities" data-testid="input-search-communities" placeholder="Search communities…" value={query} onChange={e => setQuery(e.target.value)} /></div></div>
    <div className="filter-row explore-filters">{["All", "Basketball", "Outdoors", "Creative", "Study break", "Fitness"].map(f => <button key={f} className={`filter-chip ${filter === f ? "chosen" : ""}`} onClick={() => setFilter(f)} data-testid={`filter-community-${f.toLowerCase().replaceAll(" ", "-")}`}>{f}</button>)}</div>
    <div className="community-grid">{groups.map((group, i) => <CommunityCard key={group.id} group={group} index={i} onJoin={() => join(group.id)} />)}</div>
    <div className="private-note"><LockKeyhole size={17} /><div><strong>Looking for your own corner?</strong><span>Private circles are for your people. Create one from Communities and invite friends.</span></div><Link href="/communities" className="text-button" data-testid="link-private-groups">Your communities <ArrowUpRight size={14} /></Link></div>
  </div>;
}
function CommunityCard({ group, index, onJoin }: { group: Community; index: number; onJoin: () => void }) {
  const Icon = iconFor(group.category);
  return <article className="community-card" data-testid={`card-community-${group.id}`}><div className={`community-card-top ${group.color}`}><span className="community-category">{group.category.toUpperCase()}</span><span className="community-number">0{index + 1}</span><div className={`community-emblem ${group.color}`}>{group.initials}</div></div><div className="community-card-body"><div className="community-name-row"><div><h3>{group.name}</h3><span className="member-count"><Users size={13} />{group.members} students</span></div><span className="community-symbol"><Icon size={16} /></span></div><p>{group.description}</p><button className={`button ${group.joined ? "button-joined" : "button-outline"}`} onClick={onJoin} data-testid={`button-join-${group.id}`} aria-pressed={group.joined}>{group.joined ? <><Check size={15} /> Joined</> : <><Plus size={15} /> Join circle</>}</button></div></article>;
}
function CreatePage() {
  const { activities, setActivities, communities, notify } = useStore(); const [, navigate] = useLocation();
  const [title, setTitle] = useState(""); const [category, setCategory] = useState("Food"); const [time, setTime] = useState("4:30 PM"); const [endTime, setEndTime] = useState("5:30 PM"); const [location, setLocation] = useState(""); const [description, setDescription] = useState(""); const [capacity, setCapacity] = useState(""); const [communityId, setCommunityId] = useState("late-lunch"); const [audience, setAudience] = useState<"private" | "public">("private");
  const availableGroups = communities.filter(c => c.joined && (audience === "public" ? c.privacy === "public" : c.privacy === "private"));
  const suggestedTitle = category === "Food" ? "Dumplings after lab?" : category === "Basketball" ? "Pickup hoops at the CCRB" : "A quick plan around campus";
  const suggestedLocation = category === "Food" ? "Lan City · 422 Detroit St" : category === "Basketball" ? "CCRB courts · 401 Washtenaw Ave" : "Nichols Arboretum entrance";
  const publish = (event: FormEvent) => { event.preventDefault(); if (!title.trim() || !location.trim()) return; const group = communities.find(c => c.id === communityId) || communities.find(c => c.joined)!; const id = `plan-${Date.now()}`; const next: Activity = { id, title: title.trim(), category, time, endTime, location: location.trim(), description: description.trim() || "A simple campus plan. Drop in and say hi.", communityId: group?.id || "hoops", audience, creator: DEMO_USER, ...(capacity ? { capacity: Number(capacity) } : {}), responses: { [DEMO_USER]: "going" } }; setActivities([next, ...activities]); notify("Your plan is live for today."); navigate(`/activities/${id}`); };
  return <div className="content-wrap narrow-wrap"><Link href="/" className="back-link" data-testid="link-back-home"><ArrowLeft size={15} /> Back to today</Link><PageHeading eyebrow="MAKE SOMETHING HAPPEN" title={<>Start a <em>plan.</em></>} subtitle="Keep it simple. A time and a place are enough." />
    <div className="create-layout"><form className="create-form" onSubmit={publish}><div className="form-progress"><span className="progress-dot active">01</span><span className="progress-line" /><span className="progress-dot">02</span><span className="progress-copy">THE PLAN <span>→</span> THE PEOPLE</span></div>
       <label className="field-label" htmlFor="plan-title">What are you doing?<span className="required">*</span></label><input id="plan-title" className="text-input title-input" data-testid="input-plan-title" placeholder={suggestedTitle} value={title} onChange={e => setTitle(e.target.value)} required maxLength={72} />
      <div className="form-row"><div className="form-field"><label className="field-label" htmlFor="plan-category">The kind of plan</label><select id="plan-category" className="text-input" data-testid="select-plan-category" value={category} onChange={e => setCategory(e.target.value)}>{categories.filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}</select></div><div className="form-field"><label className="field-label" htmlFor="plan-capacity">Spots <span className="optional">OPTIONAL</span></label><input id="plan-capacity" type="number" min="2" max="40" className="text-input" data-testid="input-plan-capacity" placeholder="No limit" value={capacity} onChange={e => setCapacity(e.target.value)} /></div></div>
      <div className="form-row time-row"><div className="form-field"><label className="field-label" htmlFor="plan-time">Starts today</label><select id="plan-time" className="text-input" data-testid="select-plan-time" value={time} onChange={e => setTime(e.target.value)}>{["3:45 PM", "4:00 PM", "4:30 PM", "5:00 PM", "5:30 PM", "6:00 PM", "6:15 PM", "7:00 PM", "7:30 PM", "8:00 PM"].map(t => <option key={t}>{t}</option>)}</select></div><div className="form-field"><label className="field-label" htmlFor="plan-end">Wraps around</label><select id="plan-end" className="text-input" data-testid="select-plan-end-time" value={endTime} onChange={e => setEndTime(e.target.value)}>{["4:30 PM", "5:00 PM", "5:30 PM", "6:00 PM", "6:30 PM", "7:00 PM", "7:30 PM", "8:00 PM", "8:30 PM", "9:00 PM"].map(t => <option key={t}>{t}</option>)}</select></div></div>
       <label className="field-label" htmlFor="plan-location">Where to meet?<span className="required">*</span></label><div className="input-with-icon"><MapPin size={16} /><input id="plan-location" className="text-input" data-testid="input-plan-location" placeholder={suggestedLocation} value={location} onChange={e => setLocation(e.target.value)} required /></div>
      <label className="field-label" htmlFor="plan-description">Add a little context <span className="optional">OPTIONAL</span></label><textarea id="plan-description" className="text-input description-input" data-testid="input-plan-description" placeholder="What should people know? Keep it casual." maxLength={220} value={description} onChange={e => setDescription(e.target.value)} /><div className="char-count">{description.length}/220</div>
      <div className="field-label audience-label">Who’s this for?</div><div className="audience-options"><button type="button" className={`audience-option ${audience === "private" ? "active" : ""}`} onClick={() => { setAudience("private"); setCommunityId("late-lunch"); if (category === "Basketball") setCategory("Food"); }} data-testid="button-audience-private"><span className="audience-icon"><LockKeyhole size={16} /></span><span><b>My people</b><small>Private circle</small></span>{audience === "private" && <span className="radio-check"><Check size={12} /></span>}</button><button type="button" className={`audience-option ${audience === "public" ? "active" : ""}`} onClick={() => { setAudience("public"); setCommunityId("hoops"); if (category === "Food") setCategory("Basketball"); }} data-testid="button-audience-public"><span className="audience-icon"><Globe2 size={16} /></span><span><b>Campus-wide</b><small>Public community</small></span>{audience === "public" && <span className="radio-check"><Check size={12} /></span>}</button></div>
      <label className="field-label" htmlFor="plan-community">Share with</label><select id="plan-community" className="text-input" data-testid="select-plan-community" value={communityId} onChange={e => setCommunityId(e.target.value)}>{availableGroups.length ? availableGroups.map(c => <option key={c.id} value={c.id}>{c.name}</option>) : <option value="">No joined circles yet</option>}</select>
      <div className="form-footnote"><Sparkles size={14} /> Plans are just for today. You can edit or cancel anytime.</div><button className="button button-primary publish-button" type="submit" data-testid="button-publish-plan"><Zap size={16} /> Publish today’s plan <ArrowUpRight size={16} /></button>
    </form><aside className="create-preview"><span className="preview-kicker">A GOOD PLAN IS A SMALL PLAN</span><div className="preview-ticket"><div className={`preview-art ${category.toLowerCase().replaceAll(" ", "-")}`}><span>RIGHT.NOW / 01</span><div><Sparkles size={23} /></div><small>MAKE THE<br />FIRST MOVE</small></div><div className="preview-body"><div className="preview-meta">{category} <span>·</span> TODAY</div><h3>{title || suggestedTitle}</h3><p><Clock3 size={13} /> {time}—{endTime}</p><p><MapPin size={13} /> {location || suggestedLocation}</p><div className="preview-footer"><span className={`privacy-tag ${audience}`}>{audience === "private" ? <LockKeyhole size={11} /> : <Globe2 size={11} />}{audience === "private" ? "PRIVATE CIRCLE" : "CAMPUS-WIDE"}</span><span><Users size={13} /> Just you so far</span></div></div></div><p className="preview-caption">Not an event. Just a reason to get out the door.</p></aside></div>
  </div>;
}
function CommunitiesPage() {
  const { communities, setCommunities, notify } = useStore(); const [creating, setCreating] = useState(false); const [name, setName] = useState(""); const [description, setDescription] = useState(""); const [inviteId, setInviteId] = useState<string | null>(null);
  const joined = communities.filter(c => c.joined); const publicGroups = joined.filter(c => c.privacy === "public"); const privateGroups = joined.filter(c => c.privacy === "private");
  const create = (e: FormEvent) => { e.preventDefault(); if (!name.trim()) return; const group: Community = { id: `friends-${Date.now()}`, name: name.trim(), category: "Friends", description: description.trim() || "A private circle for people you know.", members: 1, privacy: "private", joined: true, initials: name.trim().split(/\s+/).slice(0, 2).map(x => x[0].toUpperCase()).join(""), color: "coral" }; setCommunities(c => [...c, group]); setName(""); setDescription(""); setCreating(false); notify("Your private circle is ready."); };
  return <div className="content-wrap"><PageHeading eyebrow="THE PEOPLE MAKE THE PLAN" title={<>Your <em>circles.</em></>} subtitle="Communities give your plans a home. Private or campus-wide, your call." action={<button className="button button-primary" onClick={() => setCreating(true)} data-testid="button-create-community"><Plus size={16} /> Create a circle</button>} />
    <div className="community-summary"><div className="summary-icon"><Users size={19} /></div><div><strong>{joined.length} circles, one campus.</strong><span>Choose a circle when you start a plan—or just browse what’s happening.</span></div><Link href="/explore" className="text-button" data-testid="link-discover-circles">Discover more <ArrowUpRight size={14} /></Link></div>
    {creating && <div className="inline-create-panel"><div><h3>Start a private circle</h3><p>For friends, roommates, and the people you already know.</p></div><button className="icon-button close-form" onClick={() => setCreating(false)} aria-label="Close create circle form" data-testid="button-close-community-form"><X size={17} /></button><form onSubmit={create} className="inline-community-form"><input className="text-input" aria-label="Circle name" data-testid="input-community-name" placeholder="e.g. North Quad Dinner Crew" value={name} onChange={e => setName(e.target.value)} required maxLength={48} /><input className="text-input" aria-label="Circle description" data-testid="input-community-description" placeholder="What brings your group together?" value={description} onChange={e => setDescription(e.target.value)} maxLength={100} /><button type="submit" className="button button-primary" data-testid="button-save-community"><Plus size={15} /> Create circle</button></form></div>}
    <CommunitySection title="Your public circles" caption="Open to the UMich community" groups={publicGroups} invite={setInviteId} />
    <CommunitySection title="Your private circles" caption="Just for your people" groups={privateGroups} invite={setInviteId} />
    <div className="discover-row"><div className="discover-icon"><Compass size={18} /></div><div><b>There’s a circle for that.</b><span>Find a new interest or try something you haven’t before.</span></div><Link href="/explore" className="button button-outline" data-testid="button-explore-more">Explore circles <ArrowUpRight size={15} /></Link></div>
    {inviteId && <div className="modal-scrim" role="presentation" onClick={() => setInviteId(null)}><div className="invite-modal" role="dialog" aria-modal="true" aria-labelledby="invite-heading" onClick={e => e.stopPropagation()}><button className="icon-button modal-close" onClick={() => setInviteId(null)} aria-label="Close invite dialog" data-testid="button-close-invite"><X size={17} /></button><div className="invite-modal-icon"><Share2 size={21} /></div><h2 id="invite-heading">Bring your people in.</h2><p>Invites are part of this local demo. Share this sample circle name with a friend:</p><div className="invite-code">{communities.find(c => c.id === inviteId)?.name || "Your circle"} <span>DEMO</span></div><button className="button button-primary modal-copy" onClick={() => { const text = `Join my right.now demo circle: ${communities.find(c => c.id === inviteId)?.name || "Your circle"}`; if (navigator.clipboard) void navigator.clipboard.writeText(text).catch(() => undefined); setInviteId(null); notify("Demo invite is ready to share."); }} data-testid="button-copy-invite"><Copy size={15} /> Copy demo invite</button><small>No message is sent. This is a clickable prototype.</small></div></div>}
  </div>;
}
function CommunitySection({ title, caption, groups, invite }: { title: string; caption: string; groups: Community[]; invite: (id: string) => void }) {
  return <section className="joined-section"><div className="joined-section-head"><div><h2>{title}</h2><span>{caption}</span></div><span className="joined-count">{groups.length.toString().padStart(2, "0")}</span></div>{groups.length ? <div className="joined-list">{groups.map(group => <div className="joined-row" key={group.id} data-testid={`joined-community-${group.id}`}><span className={`joined-avatar ${group.color}`}>{group.initials}</span><div className="joined-info"><strong>{group.name}</strong><span>{group.description}</span></div><span className={`privacy-tag ${group.privacy}`}>{group.privacy === "private" ? <LockKeyhole size={11} /> : <Globe2 size={11} />}{group.privacy}</span><span className="joined-members"><Users size={14} />{group.members}</span><button className="icon-button" onClick={() => invite(group.id)} aria-label={`Invite to ${group.name}`} data-testid={`button-invite-${group.id}`}><Share2 size={15} /></button></div>)}</div> : <div className="joined-empty">No circles here yet. <Link href="/explore" data-testid="link-join-a-circle">Explore communities <ArrowUpRight size={13} /></Link></div>}</section>;
}
function ActivityPage() {
  const params = useParams<{ id: string }>(); const { activities, setActivities, communities, notify } = useStore(); const [, navigate] = useLocation();
  const activity = activities.find(a => a.id === params.id);
  const [editing, setEditing] = useState(false); const [editTitle, setEditTitle] = useState(activity?.title || ""); const [editLocation, setEditLocation] = useState(activity?.location || ""); const [confirmDelete, setConfirmDelete] = useState(false);
  if (!activity) return <div className="content-wrap"><div className="empty-card"><h3>That plan isn’t here.</h3><p>It may have been cancelled or never existed in this demo.</p><Link href="/" className="button button-primary">Back to today</Link></div></div>;
   const mine = activity.responses[DEMO_USER]; const going = Object.entries(activity.responses).filter(([, v]) => v === "going"); const maybes = Object.entries(activity.responses).filter(([, v]) => v === "maybe"); const noes = Object.entries(activity.responses).filter(([, v]) => v === "no"); const group = communities.find(c => c.id === activity.communityId); const isPrivateCircleActivity = activity.audience === "private" || group?.privacy === "private";
    const respond = (status: RSVP) => { setActivities(current => current.map(a => { if (a.id !== activity.id) return a; const responses = { ...a.responses }; if (responses[DEMO_USER] === status) delete responses[DEMO_USER]; else responses[DEMO_USER] = status; return { ...a, responses }; })); notify(mine === status ? "Your response was removed." : status === "going" ? "You’re on the list. See you there." : status === "maybe" ? "Marked as a maybe." : "Your response is recorded."); };
  const saveEdit = (e: FormEvent) => { e.preventDefault(); setActivities(cs => cs.map(a => a.id === activity.id ? { ...a, title: editTitle, location: editLocation } : a)); setEditing(false); notify("Your plan was updated."); };
  const deleteActivity = () => { setActivities(cs => cs.filter(a => a.id !== activity.id)); notify("Your plan was cancelled."); navigate("/"); };
   return <div className="content-wrap detail-wrap"><Link href="/" className="back-link" data-testid="link-back-feed"><ArrowLeft size={15} /> Today’s plans</Link>
     <div className="detail-hero"><div className={`detail-art ${activity.category.toLowerCase().replaceAll(" ", "-")}`}><div className="art-ring ring-one" /><div className="art-ring ring-two" /><span className="detail-art-kicker">RIGHT.NOW / PLAN FOR TODAY</span><div className="detail-art-center">{(() => { const Icon = iconFor(activity.category); return <Icon size={36} />; })()}</div><span className="detail-art-bottom">{activity.category.toUpperCase()} · ANN ARBOR</span></div><div className="detail-intro"><div className="activity-meta"><span className="category-tag">{activity.category}</span><span className={`privacy-tag ${isPrivateCircleActivity ? "private" : "public"}`}>{isPrivateCircleActivity ? <LockKeyhole size={11} /> : <Globe2 size={11} />}{isPrivateCircleActivity ? "PRIVATE" : "PUBLIC"}</span></div>
      {editing ? <form className="edit-activity-form" onSubmit={saveEdit}><label className="field-label" htmlFor="edit-title">Plan name</label><input id="edit-title" className="text-input" value={editTitle} onChange={e => setEditTitle(e.target.value)} data-testid="input-edit-activity-title" required /><label className="field-label" htmlFor="edit-location">Meeting place</label><input id="edit-location" className="text-input" value={editLocation} onChange={e => setEditLocation(e.target.value)} data-testid="input-edit-activity-location" required /><div className="edit-actions"><button type="button" className="button button-outline" onClick={() => setEditing(false)} data-testid="button-cancel-edit">Cancel</button><button type="submit" className="button button-primary" data-testid="button-save-edit"><Check size={15} /> Save changes</button></div></form> : <><h1>{activity.title}</h1><p className="detail-description">{activity.description}</p><div className="detail-facts"><div><span className="fact-icon"><CalendarDays size={16} /></span><span><b>Today, {todayDateLabel}</b><small>{activity.time} – {activity.endTime}</small></span></div><div><span className="fact-icon"><MapPin size={16} /></span><span><b>{activity.location.split(" · ")[0]}</b><small>{activity.location.includes(" · ") ? activity.location.split(" · ").slice(1).join(" · ") : "Ann Arbor, MI"}</small></span></div><div><span className="fact-icon">{isPrivateCircleActivity ? <LockKeyhole size={16} /> : <Users size={16} />}</span><span><b>{group?.name || (isPrivateCircleActivity ? "Private circle" : "Campus-wide")}</b><small>{isPrivateCircleActivity ? "Only invited circle members" : "Open to UMich students"}</small></span></div></div>
      <div className="host-row"><span className="avatar avatar-maize">{activity.creator.split(" ").map(x => x[0]).join("")}</span><span><small>STARTED BY</small><b>{activity.creator}</b></span>{activity.creator === DEMO_USER && <button className="text-button" onClick={() => { setEditTitle(activity.title); setEditLocation(activity.location); setEditing(true); }} data-testid="button-edit-activity"><Settings2 size={14} /> Edit plan</button>}</div>
      {activity.creator === DEMO_USER && <button className="cancel-plan-link" onClick={() => setConfirmDelete(true)} data-testid="button-cancel-activity"><X size={14} /> Cancel this plan</button>}</>}</div></div>
      <div className="detail-lower"><section className="attendee-panel"><div className="attendee-head"><div><h2>Who’s in?</h2><span>Plans are better together.</span></div><span className="attendee-total">{Object.keys(activity.responses).length}<small>RESPONSES</small></span></div><div className="attendee-tabs"><span><i className="tab-dot going-dot" />Going <b>{going.length}</b></span><span><i className="tab-dot maybe-dot" />Maybe <b>{maybes.length}</b></span><span><i className="tab-dot no-dot" />No <b>{noes.length}</b></span></div><div className="attendee-list">{[...going.map(([name]) => [name, "going"] as const), ...maybes.map(([name]) => [name, "maybe"] as const), ...noes.map(([name]) => [name, "no"] as const)].map(([name, status], i) => <div className="attendee-row" key={name}><span className={`avatar ${["avatar-maize", "avatar-coral", "avatar-sage", "avatar-blue"][i % 4]}`}>{name.split(" ").map(x => x[0]).join("")}</span><span className="attendee-name"><b>{name}{name === DEMO_USER ? " (you)" : ""}</b><small>{name === activity.creator ? "Plan starter" : status === "going" ? "Ready to go" : status === "maybe" ? "Thinking about it" : "Can’t make it"}</small></span><span className={`response-label ${status}`}>{status === "going" ? <><Check size={12} /> GOING</> : status === "maybe" ? <><Clock3 size={12} /> MAYBE</> : <><X size={12} /> NO</>}</span></div>)}</div></section>
        <aside className="rsvp-panel"><div className="rsvp-panel-overline">YOUR RESPONSE</div><h2>{mine === "going" ? "You’re in." : mine === "maybe" ? "On the fence?" : mine === "no" ? "Not this time." : "Want to join?"}</h2><p>{mine === "going" ? "It’s on your list. Make it a real plan." : mine === "no" ? "Your response is visible to the group." : "No big commitment. Just let them know."}</p><button className={`button button-primary full-button ${mine === "going" ? "responded" : ""}`} onClick={() => respond("going")} data-testid="button-detail-going" aria-pressed={mine === "going"}>{mine === "going" ? <><Check size={16} /> You’re going</> : <><Zap size={16} /> I’m going</>}</button><button className={`button button-outline full-button ${mine === "maybe" ? "selected-response" : ""}`} onClick={() => respond("maybe")} data-testid="button-detail-maybe" aria-pressed={mine === "maybe"}>Maybe, let me see</button><button className={`button button-outline full-button ${mine === "no" ? "selected-response" : ""}`} onClick={() => respond("no")} data-testid="button-detail-no" aria-pressed={mine === "no"}>No</button><div className="rsvp-note"><Users size={14} />{activity.capacity ? `${Math.max(0, activity.capacity - going.length)} spots left` : "Open invite"}<span>·</span> Shared in {group?.name || "campus"}</div><div className="share-plan"><Share2 size={15} /><span><b>Bring a friend.</b><small>Plans are better when shared.</small></span><button onClick={() => notify("Demo link copied.")} aria-label="Copy plan link" data-testid="button-share-plan"><Copy size={15} /></button></div></aside></div>
    {confirmDelete && <div className="modal-scrim" role="presentation" onClick={() => setConfirmDelete(false)}><div className="invite-modal" role="dialog" aria-modal="true" aria-labelledby="cancel-heading" onClick={e => e.stopPropagation()}><button className="icon-button modal-close" onClick={() => setConfirmDelete(false)} aria-label="Close confirmation" data-testid="button-close-cancel"><X size={17} /></button><div className="invite-modal-icon cancel-icon"><Flag size={20} /></div><h2 id="cancel-heading">Cancel your plan?</h2><p>This will remove “{activity.title}” from today’s feed. You can always start another.</p><div className="modal-actions"><button className="button button-outline" onClick={() => setConfirmDelete(false)} data-testid="button-keep-plan">Keep plan</button><button className="button button-danger" onClick={deleteActivity} data-testid="button-confirm-cancel">Cancel plan</button></div></div></div>}
  </div>;
}
function ProfilePage() {
  const { activities } = useStore(); const mine = activities.filter(a => a.creator === DEMO_USER);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("Maya Chen");
  const [bio, setBio] = useState("Usually up for a walk, a new noodle spot, or a very average game of basketball. Here for the plans that happen last-minute.");
  const [draftName, setDraftName] = useState(name);
  const [draftBio, setDraftBio] = useState(bio);
  return <div className="content-wrap profile-wrap"><PageHeading eyebrow="YOUR CAMPUS SELF" title={<>Hey, <em>Maya.</em></>} subtitle="A little profile makes meeting up feel less like meeting a stranger." action={<span className="demo-badge large">DEMO PROFILE</span>} />
    <div className="profile-layout"><section className="profile-card"><div className="profile-cover"><span>GO BLUE / GO OUTSIDE</span><div className="cover-mark"><span>m</span></div></div><div className="profile-main"><span className="profile-avatar">{name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}</span><div className="profile-name"><h2>{name}</h2><span>she / her <i>·</i> LSA ‘27 <i>·</i> Ann Arbor</span></div><button className="button button-outline profile-edit" onClick={() => { setDraftName(name); setDraftBio(bio); setEditing(true); }} data-testid="button-edit-profile">Edit profile <Settings2 size={14} /></button><p className="profile-bio">{bio}</p><div className="interest-line"><span className="interest-label">INTO LATELY</span>{["Pickup hoops", "Good noodles", "Fresh air", "Coffee breaks"].map(t => <span key={t} className="interest-chip">{t}</span>)}</div></div></section>
      <aside className="profile-side"><div className="profile-stat-card"><div className="aside-card-head"><span>YOUR RIGHT.NOW</span><Sparkles size={15} /></div><div className="stat-number">{mine.length.toString().padStart(2, "0")}</div><b>plans started</b><span className="stat-detail">That’s {mine.length ? "how" : "where"} good afternoons begin.</span><div className="stat-rule" /><div className="stat-foot"><Users size={14} /> {activities.reduce((sum, a) => sum + Object.values(a.responses).filter(r => r === "going").length, 0)} students going today</div></div><div className="profile-note"><div className="profile-note-mark"><Heart size={16} /></div><p>Show up as you are.<br /><em>That’s enough.</em></p><span>THE RIGHT.NOW WAY</span></div></aside></div>
    <section className="profile-activity-section"><div className="section-title"><h2>Your plans</h2><span className="result-count">{mine.length} started</span></div>{mine.length ? <div className="profile-plan-list">{mine.map(a => <Link href={`/activities/${a.id}`} className="profile-plan" key={a.id} data-testid={`link-profile-activity-${a.id}`}><span className={`profile-plan-icon ${a.category.toLowerCase()}`}>{(() => { const Icon = iconFor(a.category); return <Icon size={17} />; })()}</span><span><b>{a.title}</b><small>{a.time} · {a.location}</small></span><ArrowUpRight size={16} /></Link>)}</div> : <div className="profile-empty"><p>Your first plan is waiting.</p><Link href="/create" className="text-button" data-testid="link-profile-create">Start something <ArrowUpRight size={14} /></Link></div>}</section>
    <p className="profile-disclaimer"><Sparkles size={14} /> This is a sample profile in demo mode. Nothing here is connected to an account or saved outside this session.</p>
    {editing && <div className="modal-scrim" role="presentation" onClick={() => setEditing(false)}><form className="invite-modal profile-edit-modal" role="dialog" aria-modal="true" aria-labelledby="profile-edit-heading" onClick={e => e.stopPropagation()} onSubmit={e => { e.preventDefault(); setName(draftName.trim() || name); setBio(draftBio.trim()); setEditing(false); }}><button type="button" className="icon-button modal-close" onClick={() => setEditing(false)} aria-label="Close profile editor" data-testid="button-close-profile-edit"><X size={17} /></button><div className="invite-modal-icon"><UserRound size={20} /></div><h2 id="profile-edit-heading">A little about you.</h2><label className="field-label" htmlFor="profile-name-input">Name</label><input id="profile-name-input" className="text-input" value={draftName} onChange={e => setDraftName(e.target.value)} maxLength={42} data-testid="input-profile-name" required /><label className="field-label" htmlFor="profile-bio-input">A few words</label><textarea id="profile-bio-input" className="text-input description-input" value={draftBio} onChange={e => setDraftBio(e.target.value)} maxLength={180} data-testid="input-profile-bio" /><div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setEditing(false)} data-testid="button-cancel-profile-edit">Cancel</button><button type="submit" className="button button-primary" data-testid="button-save-profile">Save in this demo</button></div><small>Changes only live in this page session.</small></form></div>}
  </div>;
}

export default App;
