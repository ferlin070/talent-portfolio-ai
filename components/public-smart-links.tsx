import {Github,Linkedin,Facebook,Instagram,Youtube,MessageCircle,Send,Globe,Music2,Link2,ExternalLink,X} from "lucide-react";
import {readSmartLinks,type SmartLink} from "@/lib/social-links";
const icons={LinkedIn:Linkedin,GitHub:Github,Facebook,Instagram,TikTok:Music2,YouTube:Youtube,X,Website:Globe,WhatsApp:MessageCircle,Telegram:Send,Custom:Link2};
const colors:Record<SmartLink["platform"],string>={LinkedIn:"#0a66c2",GitHub:"#475569",Facebook:"#1877f2",Instagram:"#c02673",TikTok:"#475569",YouTube:"#dc2626",X:"#475569",Website:"#0f766e",WhatsApp:"#16803c",Telegram:"#0284c7",Custom:"#7c3aed"};
function safeLegacy(value:string){try{const u=new URL(value);return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password?u.href:""}catch{return ""}}
export default function PublicSmartLinks({links,theme,website="",available=false}:{links:unknown;theme:string;website?:string;available?:boolean}){
 const selected=readSmartLinks(links).filter(x=>x.public);
 const seen=new Set<string>(),unique=selected.filter(x=>{if(seen.has(x.url))return false;seen.add(x.url);return true});
 const legacy=safeLegacy(website);
 if(legacy&&!seen.has(legacy))unique.push({id:"legacy-website",platform:"Website",label:"Website",url:legacy,public:true});
 if(!unique.length)return <span id="contact" className="tf-contact-empty-anchor" aria-hidden="true"/>;
 return <aside id="contact" aria-label="Connect with me" className={"tf-contact-panel tf-contact-"+theme}>
 <div className="tf-contact-intro"><span className="tf-contact-eyebrow"><Link2 size={14} aria-hidden="true"/> PROFESSIONAL NETWORK</span><h2>Let&apos;s connect<span>.</span></h2><p>{available?"Terbuka kepada peluang kerjaya dan kolaborasi.":"Hubungi saya atau terokai pautan profesional saya."}</p></div>
 <div className="tf-contact-grid">{unique.map(link=>{const Icon=icons[link.platform],label=link.platform==="Custom"?(link.label||new URL(link.url).hostname):link.platform;return <a key={link.id} href={link.url} target="_blank" rel="noopener noreferrer nofollow" className="tf-contact-link"><span className="tf-contact-icon" style={{background:colors[link.platform]}}><Icon size={21} aria-hidden="true"/></span><span className="tf-contact-linktext"><strong>{label}</strong><small>{new URL(link.url).hostname}</small></span><ExternalLink size={16} aria-hidden="true"/></a>})}</div>
 </aside>;
}
