"use client";
import {useEffect,useState} from "react";
import {Globe,Lock,Plus,ExternalLink} from "lucide-react";
import {getSupabaseClient} from "@/lib/supabase";
import {platforms,customIds,smartUrl,readSmartLinks,legacySmartLinks,type SmartLink} from "@/lib/social-links";
export default function SocialLinksEditor({userId,onPrimary}:{userId:string;onPrimary:(url:string)=>void}){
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
 setLinks(clean);setSaved(true);setMessage("Pautan disimpan. Pautan Public pada portfolio yang sudah diterbitkan dikemas kini.");
 }catch(e){setMessage(e instanceof Error?e.message:"Gagal menyimpan.");}finally{setBusy(false)}}
 const entries=[...platforms.map(p=>links.find(x=>x.id===p)||{id:p,platform:p,label:p,url:"",public:false}),...customIds.flatMap(id=>links.filter(x=>x.id===id))];
 return <form className="tf-card tf-section tf-form" onSubmit={e=>{e.preventDefault();void save()}}><div className="tf-card-head"><div><h3>Social Media Manager</h3><p>Smart Links · Semua pautan profesional anda</p></div><span className="tf-pill">{links.filter(x=>x.public&&x.url.trim()).length} PUBLIC</span></div>
 <p>Hanya pautan yang diisi dan ditetapkan Public akan dipaparkan pada portfolio awam. Pautan kosong tidak dipaparkan. Pautan profesional utama dalam profil ialah pilihan berasingan.</p>
 <div className="tf-formgrid">{entries.map(entry=><div key={entry.id} style={{border:"1px solid #94a3b855",borderRadius:14,padding:14,minWidth:0,display:"grid",gap:10}}>
 {entry.platform==="Custom"&&<label>Nama pautan {entry.id.slice(-1)}<input maxLength={60} value={entry.label} disabled={!ready||busy} onChange={e=>change(entry.id,entry.platform,{label:e.target.value})} placeholder="Contoh: Kedai saya"/></label>}
 <label>{entry.platform==="Custom"?"Custom Link "+entry.id.slice(-1):entry.platform}<input type="url" maxLength={300} placeholder={entry.platform==="WhatsApp"?"https://wa.me/60123456789":entry.platform==="Telegram"?"https://t.me/username":"https://..."} disabled={!ready||busy} value={entry.url} onChange={e=>change(entry.id,entry.platform,{url:e.target.value})}/></label>
 <label style={{display:"flex",alignItems:"center",gap:8}}><input type="checkbox" aria-label={"Public "+entry.id} checked={entry.public} disabled={!ready||busy||!entry.url.trim()} onChange={e=>change(entry.id,entry.platform,{public:e.target.checked})}/>{entry.public?<Globe size={16}/>:<Lock size={16}/>} {entry.public?"Public":"Private"}</label>
 {entry.url.trim()&&<button type="button" className="tf-btn tf-btn-outline" disabled={!ready||busy} onClick={()=>{try{onPrimary(smartUrl(entry.platform,entry.url));setMessage("Pautan utama dipilih. Simpan Profil dan semak pilihan Website sebelum Publish.")}catch{setMessage("Pautan tidak sah.")}}}><ExternalLink size={14}/> Pilih sebagai pautan utama</button>}</div>)}</div>
 <div className="tf-form-actions"><button type="button" className="tf-btn tf-btn-outline" disabled={!ready||busy||!customIds.some(id=>!links.some(x=>x.id===id))} onClick={()=>{const id=customIds.find(id=>!links.some(x=>x.id===id));if(id)change(id,"Custom",{})}}><Plus size={16}/> Tambah Custom Link</button><button className="tf-btn" disabled={!ready||busy}>{busy?"Menyimpan...":"Simpan Smart Links"}</button></div>
 {saved&&<p>Perubahan privasi Smart Links berkuat kuasa pada paparan seterusnya; pautan utama lama perlu dikawal berasingan dalam Portfolio Builder.</p>}{message&&<p role="status">{message}</p>}</form>;
}
