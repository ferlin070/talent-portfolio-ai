import PublicSmartLinks from "@/components/public-smart-links";
import ProjectMedia from "@/components/project-media";
import {ProjectGallery,type PublishedImage} from "@/components/project-gallery-public";
import { ArrowDown, ArrowRight, ArrowUpRight, BriefcaseBusiness, Code2, Database, ExternalLink, Globe2, GraduationCap, Laptop2, Layers3, MapPin, Server, TerminalSquare, UserRound, Zap } from "lucide-react";

export type NewTheme = "amber"|"neon"|"crimson";
export type ThemeProject = {title:string;description:string;url?:string|null;images?:PublishedImage[]};
export type ThemeSkill = {name:string;self_rating?:number|null};
export type ThemeEducation = {institution:string;qualification:string;field?:string;start?:number|null;end?:number|null;description?:string};
export type ThemeExperience = {company:string;role:string;start?:string|null;end?:string|null;description?:string};
export type ThemeProps = {
 theme:NewTheme;name:string;headline:string;bio:string;location:string;avatar:string;website:string;
 skills:ThemeSkill[];projects:ThemeProject[];education:ThemeEducation[];experience:ThemeExperience[];preview?:boolean;openToOpportunities?:boolean;contactLinks?:unknown;
};
const safe=(value?:string|null)=>{if(!value)return null;try{const u=new URL(value);return ["https:","http:"].includes(u.protocol)?u.toString():null}catch{return null}};
const first=(name:string)=>name.trim().split(/\s+/)[0]||"Your Name";
const two=(n:number)=>String(n).padStart(2,"0");
function Portrait({name,avatar}: {name:string;avatar:string}){return <div className="tpl-portrait">{avatar?<img src={avatar} alt={`Portrait of ${name}`} loading="lazy"/>:<div className="tpl-avatar-empty"><UserRound size={90} strokeWidth={1.25}/></div>}</div>}
function Skills({skills}:{skills:ThemeSkill[]}){return skills.length?<>{skills.map((s,i)=><div className="tpl-skill" key={i}><span>{two(i+1)}</span><strong>{s.name}</strong>{typeof s.self_rating==="number"&&s.self_rating>0&&<div className="tpl-skill-meter"><div style={{width:`${Math.min(100,s.self_rating*20)}%`}}/></div>}<Zap size={15}/></div>)}</>:<p className="tpl-empty">Your skills will appear here when you add them.</p>}
function Works({projects}:{projects:ThemeProject[]}){return projects.length?<div className="tpl-project-grid">{projects.slice(0,6).map((p,i)=><article className="tpl-project" key={i}><div className="tpl-project-visual"><ProjectMedia project={p}/>{false&&<><div className="tpl-project-window"><span/><span/><span/></div><div className="tpl-project-icon">{i%3===0?<TerminalSquare size={40}/>:i%3===1?<Layers3 size={40}/>:<Database size={40}/>}</div><div className="tpl-project-number">{two(i+1)}</div></>}</div><div className="tpl-project-content"><small>FEATURED PROJECT / {two(i+1)}</small><h3>{p.title}</h3><p>{p.description||"A featured professional project."}</p>{safe(p.url)?<a href={safe(p.url)!} target="_blank" rel="noopener noreferrer">View project <ArrowUpRight size={15}/></a>:<span className="tpl-project-muted">Portfolio showcase</span>}</div></article>)}</div>:<div className="tpl-empty">Add featured projects in your workspace to populate this section.</div>}
function Journey({education,experience}:{education:ThemeEducation[];experience:ThemeExperience[]}){if(!education.length&&!experience.length)return null;return <div className="tpl-journey-separate">
 {experience.length>0&&<section id="experience" className="tpl-section tpl-journey"><div className="tpl-section-heading"><small>CAREER JOURNEY</small><h2>Work Experience<span>.</span></h2></div><div className="tpl-journey-grid">{experience.map((w,i)=><article key={`w-${i}`}><div className="tpl-journey-icon"><BriefcaseBusiness size={19}/></div><div><small>{w.start||"—"} — {w.end||"Present"}</small><h3>{w.role}</h3><strong>{w.company}</strong>{w.description&&<p>{w.description}</p>}</div></article>)}</div></section>}
 {education.length>0&&<section id="education" className="tpl-section tpl-journey"><div className="tpl-section-heading"><small>ACADEMIC JOURNEY</small><h2>Education &amp; Training<span>.</span></h2></div><div className="tpl-journey-grid">{education.map((e,i)=><article key={`e-${i}`}><div className="tpl-journey-icon"><GraduationCap size={19}/></div><div><small>{e.start||"—"} — {e.end||"Present"}</small><h3>{e.qualification}</h3><strong>{e.institution}{e.field?` · ${e.field}`:""}</strong>{e.description&&<p>{e.description}</p>}</div></article>)}</div></section>}
 </div>}

const social=(website:string)=>safe(website);
function Header({theme,name,website}:{theme:NewTheme;name:string;website:string}){return <header className="tpl-header"><a className="tpl-logo" href="#top"><span>{theme==="crimson"?"✳":theme==="neon"?"⬡":"D"}</span>{theme==="amber"?"DEVFUSION":theme==="neon"?"DevPortfolio":name}</a><nav aria-label="Portfolio sections"><a href="#about">About</a><a href="#skills">Skills</a><a href="#projects">Projects</a><a href="#journey">Journey</a><a href="#contact">Contact</a></nav><a className="tpl-header-button" href="#contact">{theme==="neon"?"Let's Talk":"LET'S TALK"} <ArrowUpRight size={14}/></a></header>}

function Amber({p}:{p:ThemeProps}){
 return <div className="tpl tpl-amber" id="top">
 {!p.preview&&<span id="tf-main-content" className="tf-skip-anchor" tabIndex={-1}/>}
 <Header theme="amber" name={p.name} website={p.website}/>
 <section className="tpl-hero tpl-amber-hero"><div className="tpl-hero-copy"><span className="tpl-kicker">— HELLO, I&apos;M</span><h1>{p.name||"Your Name"}<span className="tpl-caret">|</span></h1><h2>{p.headline||"Creative Full-Stack Developer"}</h2><p>{p.bio||"I build thoughtful digital experiences that help people and businesses grow."}</p><div className="tpl-actions"><a href="#contact" className="tpl-primary">CONTACT <ArrowRight size={16}/></a><a href="#projects" className="tpl-outline">VIEW MY WORK <ArrowUpRight size={15}/></a></div>{p.openToOpportunities&&<div className="tpl-available"><span/> AVAILABLE FOR OPPORTUNITIES</div>}</div>
 <div className="tpl-hero-portrait"><div className="tpl-orbit orbit-a"/><div className="tpl-orbit orbit-b"/><Portrait avatar={p.avatar} name={p.name}/><span className="tpl-tech-tag tag-1"><Code2 size={14}/> Web</span><span className="tpl-tech-tag tag-2"><Database size={14}/> SQL</span><span className="tpl-tech-tag tag-3"><Server size={14}/> Cloud</span></div></section>
 <section className="tpl-about tpl-section" id="about"><div><span className="tpl-kicker">ABOUT ME</span><h2>Building digital solutions<br/> that make a <em>difference.</em></h2><p>{p.bio||"Purposeful design, clear code and steady growth."}</p><div className="tpl-about-stats"><div><strong>{p.projects.length}+</strong><small>Projects</small></div><div><strong>{p.skills.length}+</strong><small>Skills</small></div><div><strong>{p.experience.length}+</strong><small>Roles</small></div></div></div><div className="tpl-info-card"><h3>Profile overview</h3><p><UserRound size={16}/> {p.name}</p><p><BriefcaseBusiness size={16}/> {p.headline||"Professional"}</p>{p.location&&<p><MapPin size={16}/> {p.location}</p>}{social(p.website)&&<a href={social(p.website)!} target="_blank" rel="noopener noreferrer"><Globe2 size={16}/> Visit website <ExternalLink size={13}/></a>}</div></section>
 <section className="tpl-section" id="skills"><div className="tpl-section-heading"><small>MY EXPERTISE</small><h2>Skills &amp; Technologies</h2></div><div className="tpl-split"><div><Skills skills={p.skills}/></div><div className="tpl-tech-grid">{[Code2,Layers3,Server,Database,TerminalSquare,Laptop2].map((Icon,i)=><div key={i}><Icon size={24}/><small>{["Web","Frontend","Backend","Database","Dev Tools","UI & UX"][i]}</small></div>)}</div></div></section>
 <section className="tpl-section" id="projects"><div className="tpl-section-heading"><small>FEATURED PROJECTS</small><h2>Some of my recent work</h2></div><Works projects={p.projects}/></section>
 <Journey education={p.education} experience={p.experience}/>
 <PublicSmartLinks theme={p.theme} links={p.contactLinks} website={p.website} available={p.openToOpportunities}/><footer className="tpl-footer">© {new Date().getFullYear()} {p.name} <span>Made with Talentfolio AI</span></footer>
 </div>
}

function Neon({p}:{p:ThemeProps}){
 return <div className="tpl tpl-neon" id="top">{!p.preview&&<span id="tf-main-content" className="tf-skip-anchor" tabIndex={-1}/>}<div className="tpl-neon-orb"/>
 <Header theme="neon" name={p.name} website={p.website}/>
 <section className="tpl-neon-hero"><div className="tpl-neon-copy">{p.openToOpportunities&&<span className="tpl-neon-badge"><span/> AVAILABLE FOR OPPORTUNITIES</span>}<h1>Hi, I&apos;m<br/><em>{p.name||"Your Name"}</em><span className="tpl-caret">|</span></h1><h2>{p.headline||"Full Stack Web Developer"}</h2><p>{p.bio||"I craft fast, modern and scalable experiences with clean code and great user interfaces."}</p><div className="tpl-actions"><a href="#projects" className="tpl-primary">View My Work <ArrowUpRight size={16}/></a><a href="#skills" className="tpl-outline">My Skills <ArrowDown size={16}/></a></div><div className="tpl-scroll"><ArrowDown size={18}/> SCROLL TO EXPLORE</div></div>
 <div className="tpl-neon-visual"><div className="tpl-neon-halo"/><Portrait avatar={p.avatar} name={p.name}/><div className="tpl-neon-laptop"><div className="tpl-neon-laptop-screen"><div className="tpl-code-bars">{Array.from({length:9},(_,i)=><span key={i} style={{width:`${35+(i*19)%60}%`}}/>)}</div><div className="tpl-code-symbol">⬡</div></div><div className="tpl-neon-keyboard"/></div><div className="tpl-neon-stats"><div><strong>{p.experience.length}+</strong><span>Career roles</span></div><div><strong>{p.projects.length}+</strong><span>Projects built</span></div><div><strong>{p.skills.length}+</strong><span>Skills listed</span></div></div></div></section>
 <section className="tpl-section" id="about"><div className="tpl-section-heading"><small>✦ ABOUT ME</small><h2>Building what&apos;s <em>next.</em></h2></div><p className="tpl-neon-about">{p.bio||"Exploring new ideas, building real projects and continuing to learn."}</p></section>
 <section className="tpl-section" id="skills"><div className="tpl-section-heading"><small>⬡ MY EXPERTISE</small><h2>Skills &amp; Technologies</h2></div><Skills skills={p.skills}/></section>
 <section className="tpl-section" id="projects"><div className="tpl-section-heading"><small>⬡ FEATURED WORK</small><h2>Selected Projects</h2></div><Works projects={p.projects}/></section>
 <Journey education={p.education} experience={p.experience}/>
 <PublicSmartLinks theme={p.theme} links={p.contactLinks} website={p.website} available={p.openToOpportunities}/>
 <footer className="tpl-footer">© {new Date().getFullYear()} {p.name}<span>Powered by Talentfolio AI</span></footer>
 </div>
}
function Crimson({p}:{p:ThemeProps}){
 const words=p.name.trim().split(/\s+/);const firstName=words[0]||"Your",lastName=words.slice(1).join(" ")||"Name";
 return <div className="tpl tpl-crimson" id="top">
 {!p.preview&&<span id="tf-main-content" className="tf-skip-anchor" tabIndex={-1}/>}
 <header className="tpl-crimson-header"><span>DESIGN PORTFOLIO<br/>DIGITAL CREATOR</span>{p.openToOpportunities&&<span>AVAILABLE FOR OPPORTUNITIES <b>✳</b></span>}</header>
 <section className="tpl-crimson-hero"><div className="tpl-crimson-giant" aria-hidden="true">PORTFOLIO</div><div className="tpl-crimson-portrait"><Portrait name={p.name} avatar={p.avatar}/></div><div className="tpl-crimson-copy"><span className="tpl-crimson-hello">Hello, I&apos;m</span><h1>{firstName}<br/>{lastName}</h1><strong>{p.headline||"Creative Developer & Digital Designer"}</strong><p>{p.bio||"Creative digital experiences built with purpose, technical skill and attention to detail."}</p><a href="#projects" className="tpl-crimson-link">EXPLORE MY WORK <ArrowRight size={17}/></a></div><div className="tpl-crimson-side"><span>✳</span><p>Turning ideas into powerful digital experiences.</p><div><strong>{p.experience.length}+</strong><small>CAREER ROLES</small></div><div><strong>{p.projects.length}+</strong><small>PROJECTS BUILT</small></div></div></section>
 <section className="tpl-section" id="projects"><div className="tpl-crimson-divider"><h2>SELECTED PROJECTS</h2><span>EXPLORE PROJECTS <ArrowRight size={16}/></span></div><Works projects={p.projects}/></section>
 <section className="tpl-crimson-details tpl-section"><div id="skills"><h2>EDUCATION &amp; SKILLS</h2><h3>EXPERTISE</h3><Skills skills={p.skills}/></div><div id="about"><h2>ABOUT MY PROCESS</h2><div className="tpl-crimson-process">{[["DISCOVER","Understand the challenge"],["IDEATE","Explore creative possibilities"],["DESIGN","Plan clear experiences"],["DEVELOP","Build useful solutions"],["DELIVER","Improve with feedback"]].map(([n,d],i)=><div key={n}><span>{two(i+1)}</span><p><b>{n}</b><small>{d}</small></p></div>)}</div></div><div className="tpl-crimson-quote"><span>“</span><h3>Great work is not just how it looks, but how it works.</h3><strong>{p.name}</strong></div></section>
 <Journey education={p.education} experience={p.experience}/>
 <PublicSmartLinks theme={p.theme} links={p.contactLinks} website={p.website} available={p.openToOpportunities}/>
 <footer className="tpl-footer">© {new Date().getFullYear()} {p.name}<span>Designed with Talentfolio AI</span></footer>
 </div>
}
export default function PortfolioThemes(props:ThemeProps){return props.theme==="amber"?<Amber p={props}/>:props.theme==="neon"?<Neon p={props}/>:<Crimson p={props}/>;}
