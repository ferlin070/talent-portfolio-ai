"use client";
import Link from "next/link";
import {RefreshCw,AlertCircle} from "lucide-react";
export default function PortfolioError({reset}:{error:Error&{digest?:string};reset:()=>void}){
 return <main id="tf-main-content" tabIndex={-1} style={{minHeight:"70vh",display:"grid",placeItems:"center",padding:24}}>
 <section className="tf-card" role="alert" style={{maxWidth:520,width:"100%",padding:32,textAlign:"center"}}>
 <AlertCircle size={36} style={{margin:"0 auto 16px",color:"#476af2"}} aria-hidden="true"/>
 <h1 style={{fontSize:26,fontWeight:800,marginBottom:12}}>Portfolio tidak dapat dimuatkan buat sementara</h1>
 <p style={{lineHeight:1.7,marginBottom:22}}>Sambungan sedang mengalami gangguan. Cuba semula sebentar lagi. Ralat ini tidak bermaksud portfolio anda telah dipadam.</p>
 <div className="tf-form-actions" style={{justifyContent:"center"}}><button type="button" className="tf-btn" onClick={()=>{reset();window.location.reload()}}><RefreshCw size={16}/> Cuba semula</button><Link className="tf-btn tf-btn-outline" href="/">Halaman utama</Link></div>
 </section></main>
}
