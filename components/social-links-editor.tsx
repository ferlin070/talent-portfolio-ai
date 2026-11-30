"use client";
import {useEffect,useState} from "react";
import {Globe,Lock,Plus,ExternalLink,Link2,Linkedin,Github,Facebook,Instagram,Youtube,Music2,X,MessageCircle,Send,CheckCircle2} from "lucide-react";
import {getSupabaseClient} from "@/lib/supabase";
import {platforms,customIds,smartUrl,readSmartLinks,legacySmartLinks,type SmartLink} from "@/lib/social-links";
const linkIcons={LinkedIn:Linkedin,GitHub:Github,Facebook,Instagram,TikTok:Music2,YouTube:Youtube,X,Website:Globe,WhatsApp:MessageCircle,Telegram:Send,Custom:Link2};
const linkColors:Record<SmartLink["platform"],string>={LinkedIn:"#0a66c2",GitHub:"#334155",Facebook:"#1877f2",Instagram:"#c02673",TikTok:"#334155",YouTube:"#dc2626",X:"#475569",Website:"#0f766e",WhatsApp:"#16803c",Telegram:"#0284c7",Custom:"#7c3aed"};
export default function SocialLinksEditor({userId,onPrimary,onSaved}:{userId:string;onPrimary:(url:string)=>void;onSaved?:(links:SmartLink[])=>void}){
 const [links,setLinks]=useState<SmartLink[]>([]);
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [saved,setSaved]=useState(false);
 useEffect(()=>{let active=true;setReady(false);setLinks([]);setMessage("");void(async()=>{try{
 const db=getSupabaseClient();const {data,error}=await db.auth.getUser();if(error||data.user?.id!==userId)throw Error("Sesi tidak sah.");
 const row=await db.from("profile_smart_links").select("links").eq("user_id",userId).maybeSingle();if(row.error)throw row.error;
 if(active){setLinks(row.data?readSmartLinks(row.data.links):legacySmartLinks(data.user.user_metadata.tf_social_links));setReady(true);}
 }catch{if(active)setMessage("Gagal memuatkan pautan. Muat semula halaman.");}})();return()=>{active=false}},[userId]);
 function change(id:string,platform:SmartLink["platform"],patch:Partial<SmartLink>){setSaved(false);setLinks(old=>{const current=old.find(x=>x.id===id);const next={id,platform,label:platform==="Custom"?"":platform,url:"",public:false,...current,...patch};return [...old.filter(x=>x.id!==id),next]})}
 async function save(){setBusy(true);setMessage("");try{
 const db=getSupabaseClient();const {data,error}=await db.auth.getUser();if(error||data.user?.id!==userId)throw Error("Sesi tidak sah.");
 const clean:SmartLink[]=[];for(const entry of links){if(!entry.url.trim())continue;try{clean.push({...entry,url:smartUrl(entry.platform,entry.url),label:entry.platform==="Custom"?entry.label.trim().slice(0,60):entry.platform});}catch{throw Error("Pautan "+(entry.label||entry.platform)+" tidak sah. Semak HTTPS dan domain.")}}
 const result=await db.from("profile_smart_links").upsert({user_id:userId,links:clean},{onConflict:"user_id"});if(result.error)throw Error("Pautan gagal disimpan.");
 setLinks(clean);onSaved?.(clean);setSaved(true);setMessage("Pautan disimpan. Pautan Public pada portfolio yang sudah diterbitkan dikemas kini.");
 }catch(e){setMessage(e instanceof Error?e.message:"Gagal menyimpan.");}finally{setBusy(false)}}
 const entries=[...platforms.map(p=>links.find(x=>x.id===p)||{id:p,platform:p,label:p,url:"",public:false}),...customIds.flatMap(id=>links.filter(x=>x.id===id))];
 const filled=links.filter(x=>x.url.trim()).length, publicCount=links.filter(x=>x.public&&x.url.trim()).length;
 return <form className="tf-card tf-section tf-form tf-smart-manager" onSubmit={e=>{e.preventDefault();void save()}}>
 <div className="tf-card-head tf-smart-heading"><div><div className="tf-profile-section-kicker"><Link2 size={15}/> DIGITAL IDENTITY</div><h3>Social Media Manager</h3><p>Smart Links · Hubungkan portfolio dengan semua platform anda.</p></div><div className="tf-smart-counters"><span><strong>{filled}</strong> Pautan</span><span><strong>{publicCount}</strong> Public</span><span><strong>{filled-publicCount}</strong> Private</span></div></div>
 <div className="tf-smart-info"><Lock size={18}/><p>Hanya pautan yang diisi dan ditetapkan <b>Public</b> dipaparkan pada portfolio awam. Pautan utama profil dikawal berasingan.</p></div>
 <div className="tf-smart-grid">{entries.map(entry=>{const Icon=linkIcons[entry.platform];return <div key={entry.id} className="tf-smart-item">
 <div className="tf-smart-item-heading"><span className="tf-smart-icon" style={{background:linkColors[entry.platform]}}><Icon size={20} aria-hidden="true"/></span><div><strong>{entry.platform==="Custom"?(entry.label||"Custom Link "+entry.id.slice(-1)):entry.platform}</strong><small>{entry.url.trim()?(entry.public?"Dipaparkan secara awam":"Pautan peribadi"):"Belum ditambah"}</small></div></div>
 {entry.platform==="Custom"&&<label>Nama pautan {entry.id.slice(-1)}<input maxLength={60} value={entry.label} disabled={!ready||busy} onChange={e=>change(entry.id,entry.platform,{label:e.target.value})} placeholder="Contoh: Kedai saya"/></label>}
 <label><span className="tf-visually-hidden">{entry.platform==="Custom"?"Custom Link "+entry.id.slice(-1):entry.platform}</span><input type="url" maxLength={300} placeholder={entry.platform==="WhatsApp"?"https://wa.me/60123456789":entry.platform==="Telegram"?"https://t.me/username":"https://..."} disabled={!ready||busy} value={entry.url} onChange={e=>change(entry.id,entry.platform,{url:e.target.value})}/></label>
 <div className="tf-smart-item-actions"><label className={"tf-smart-visibility "+(entry.public?"is-public":"")}><input type="checkbox" aria-label={"Public "+entry.id} checked={entry.public} disabled={!ready||busy||!entry.url.trim()} onChange={e=>change(entry.id,entry.platform,{public:e.target.checked})}/>{entry.public?<Globe size={14}/>:<Lock size={14}/>} {entry.public?"Public":"Private"}</label>
 {entry.url.trim()&&<button type="button" className="tf-smart-primary-link" disabled={!ready||busy} onClick={()=>{try{onPrimary(smartUrl(entry.platform,entry.url));setMessage("Pautan utama dipilih. Simpan Profil dan semak pilihan Website sebelum Publish.");}catch{setMessage("Pautan tidak sah.")}}}><ExternalLink size={14}/> Pautan utama</button>}</div></div>})}</div>
 <div className="tf-smart-footer"><button type="button" className="tf-btn tf-btn-outline" disabled={!ready||busy||!customIds.some(id=>!links.some(x=>x.id===id))} onClick={()=>{const id=customIds.find(id=>!links.some(x=>x.id===id));if(id)change(id,"Custom",{})}}><Plus size={16}/> Tambah Custom Link</button><button className="tf-btn" disabled={!ready||busy}><CheckCircle2 size={16}/>{busy?"Menyimpan...":"Simpan Smart Links"}</button></div>
 {saved&&<p className="tf-hint">Privasi Smart Links dikemas kini pada paparan seterusnya. Pautan utama dikawal berasingan.</p>}{message&&<p className="tf-smart-status" role="status">{message}</p>}</form>;
}
