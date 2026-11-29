"use client";
import {useEffect,useState} from "react";
import {getSupabaseClient} from "@/lib/supabase";
import {platforms,safeSocialUrl,readSocialLinks,type Platform} from "@/lib/social-links";
export default function SocialLinksEditor({userId,onPrimary}:{userId:string;onPrimary:(url:string)=>void}){
 const [links,setLinks]=useState<Partial<Record<Platform,string>>>({});
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 useEffect(()=>{let active=true;setReady(false);setLinks({});setMessage("");void (async()=>{try{const {data,error}=await getSupabaseClient().auth.getUser();if(error||data.user?.id!==userId)throw Error("Sesi tidak sah.");if(active){setLinks(readSocialLinks(data.user.user_metadata.tf_social_links));setReady(true);}}catch{if(active)setMessage("Gagal memuatkan pautan. Muat semula halaman.");}})();return()=>{active=false};},[userId]);
 async function save(){setBusy(true);setMessage("");try{
 const db=getSupabaseClient();const {data,error}=await db.auth.getUser();if(error||data.user?.id!==userId)throw Error("Sesi tidak sah.");
 const clean:Partial<Record<Platform,string>>={};for(const platform of platforms){try{const value=safeSocialUrl(platform,links[platform]||"");if(value)clean[platform]=value;}catch{throw Error("Pautan "+platform+" tidak sah. Semak HTTPS dan domain.");}}
 const result=await db.auth.updateUser({data:{tf_social_links:clean}});if(result.error)throw Error("Pautan gagal disimpan.");setLinks(clean);setMessage("Pautan peribadi disimpan.");
 }catch(e){setMessage(e instanceof Error?e.message:"Gagal menyimpan.");}finally{setBusy(false);}}
 return <form className="tf-card tf-section tf-form" onSubmit={e=>{e.preventDefault();void save()}}><div className="tf-card-head"><h3>Social Media Manager</h3><span className="tf-pill">PRIVATE</span></div><p>Simpan pautan profesional anda. Pautan ini belum diterbitkan secara automatik; gunakan pautan utama dalam profil untuk portfolio awam.</p><div className="tf-formgrid">{platforms.map(platform=><label key={platform}>{platform}<input type="url" maxLength={300} placeholder="https://..." disabled={!ready||busy} value={links[platform]||""} onChange={e=>setLinks(old=>({...old,[platform]:e.target.value}))}/></label>)}</div><div className="tf-form-actions">{platforms.filter(platform=>{try{return !!safeSocialUrl(platform,links[platform]||"")}catch{return false}}).map(platform=><button key={platform} type="button" className="tf-btn tf-btn-outline" disabled={!ready||busy} onClick={()=>{onPrimary(safeSocialUrl(platform,links[platform]||""));setMessage("Pautan utama dipilih. Simpan Profil dahulu, kemudian semak pilihan Website sebelum Publish.")}}>Pilih {platform} sebagai pautan utama</button>)}</div><button className="tf-btn" disabled={!ready||busy}>{busy?"Menyimpan...":"Simpan pautan peribadi"}</button>{message&&<p role="status">{message}</p>}</form>;
}
