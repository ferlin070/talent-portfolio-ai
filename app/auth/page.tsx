"use client";
import Link from "next/link";
import SupportPartners from "@/components/support-partners";
import { useEffect,useMemo,useRef,useState,type FormEvent } from "react";
import { Award, ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";
import { authFeedback } from "@/lib/auth-feedback";
import { safeNext } from "@/lib/safe-next";

type Mode="login"|"signup"|"reset"|"newpassword";
export default function AuthPage(){
 const client=useMemo(()=>getSupabaseClient(),[]);
 const [mode,setMode]=useState<Mode>("login"),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[visible,setVisible]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
 const submitting=useRef(false);
 const [emailCooldownUntil,setEmailCooldownUntil]=useState(0),[clock,setClock]=useState(0);
 const emailMode=mode==="signup"||mode==="reset";
 const remaining=Math.max(0,Math.ceil((emailCooldownUntil-clock)/1000));
 useEffect(()=>{if(!emailCooldownUntil)return;const tick=()=>setClock(Date.now());tick();const timer=window.setInterval(tick,1000);return()=>window.clearInterval(timer)},[emailCooldownUntil]);
 function startEmailCooldown(seconds:number){const now=Date.now();setClock(now);setEmailCooldownUntil(now+seconds*1000)}
 useEffect(()=>{
   const search=new URLSearchParams(window.location.search);
   const next=search.get("next");
   const destination=safeNext(next);
   const recovery=search.get("mode")==="recovery"||window.location.hash.includes("type=recovery");
   if(recovery)setMode("newpassword");

   const {data:{subscription}}=client.auth.onAuthStateChange((event)=>{
     if(event==="PASSWORD_RECOVERY"){setMode("newpassword");return;}
     if(event==="SIGNED_IN"&&!recovery){
       window.location.replace(destination);
     }
   });

   return()=>subscription.unsubscribe();
 },[client]);
 const title={login:"Welcome back",signup:"Start your journey",reset:"Reset your password",newpassword:"Choose new password"}[mode];
 async function submit(e:FormEvent){e.preventDefault();if(submitting.current||(emailMode&&Date.now()<emailCooldownUntil))return;submitting.current=true;setBusy(true);setMessage("");setError("");
  try{
   if(mode==="signup"){
    if(password.length<10)throw new Error("Kata laluan mesti sekurang-kurangnya 10 aksara.");
    const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin+"/auth/callback?next=/profile"}});
    if(error)throw error;
    if(data.session){window.location.assign("/profile");return}
    startEmailCooldown(60);setMessage("Semak e-mel pengesahan anda. Sila klik pautan pengesahan sebelum log masuk.");
   }else if(mode==="login"){
    const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;
    window.location.assign(safeNext(new URLSearchParams(window.location.search).get("next")));
   }else if(mode==="reset"){
    const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+"/auth/callback?type=recovery"});if(error)throw error;
    startEmailCooldown(60);setMessage("Jika alamat ini berdaftar, pautan reset kata laluan akan dihantar.");
   }else{
    if(password.length<10)throw new Error("Kata laluan mesti sekurang-kurangnya 10 aksara.");
    const {error}=await client.auth.updateUser({password});if(error)throw error;
    setMessage("Kata laluan berjaya dikemas kini.");setMode("login");setPassword("");
   }
  }catch(e){const feedback=authFeedback(e);setError(feedback.message);if(emailMode&&feedback.cooldown)startEmailCooldown(feedback.cooldown);}
  finally{submitting.current=false;setBusy(false);}
 }
 return <main className="tf-auth-page" id="tf-main-content" tabIndex={-1}><div className="tf-auth-left"><Link href="/" className="tf-brand" style={{padding:0}}><span className="tf-brandicon tf-logo-mark"><img src="/talentfolio-mark.svg" alt="" width="38" height="38"/></span> Talentfolio AI</Link>
 <div><span className="tf-auth-badge"><Sparkles size={14}/> YOUR SKILLS DESERVE TO BE SEEN</span><h1>Your story.<br/>Your skills.<br/><em>Your future.</em></h1><p>One beautiful space to showcase your achievements and build a professional identity that keeps growing.</p><div className="tf-auth-points"><span><Award size={17}/> Professional Portfolio</span><span><ShieldCheck size={17}/> Private Certificate Vault</span><span><Sparkles size={17}/> Career Growth Insights</span></div></div><div className="tf-auth-bottom"><SupportPartners variant="auth"/><small>© {new Date().getFullYear()} Talentfolio AI · Privacy-first workspace</small></div></div>
 <div className="tf-auth-right"><div className="tf-auth-card"><div className="tf-auth-mobilebrand"><span className="tf-brandicon tf-logo-mark"><img src="/talentfolio-mark.svg" alt="" width="38" height="38"/></span> Talentfolio AI</div><div className="tf-eyebrow">PERSONAL WORKSPACE</div><h2>{title}</h2><p className="tf-auth-sub">{mode==="signup"?"Cipta akaun percuma untuk mula membina profil profesional.":mode==="login"?"Sign in to continue building your professional future.":mode==="reset"?"Kami akan hantarkan pautan set semula ke e-mel anda.":"Masukkan kata laluan baru untuk akaun anda."}</p>
 <form className="tf-form" onSubmit={submit}>
 {mode!=="newpassword"&&<label>E-mel address<div className="tf-auth-input"><Mail size={17}/><input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></div></label>}
 {mode!=="reset"&&<label>Password<div className="tf-auth-input"><LockKeyhole size={17}/><input required minLength={mode==="login"?1:10} type={visible?"text":"password"} autoComplete={mode==="login"?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode==="login"?"Kata laluan akaun":"Minimum 10 aksara"}/><button type="button" aria-label={visible?"Sembunyikan kata laluan":"Tunjuk kata laluan"} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>}
 {mode==="login"&&<button className="tf-auth-forgot" type="button" onClick={()=>{setMode("reset");setError("");setMessage("")}}>Forgot password?</button>}
 <button className="tf-btn tf-auth-submit" disabled={busy||(emailMode&&remaining>0)} type="submit">{busy?"Processing...":emailMode&&remaining>0?`Cuba semula (${remaining}s)`:mode==="signup"?"Create account":mode==="reset"?"Send reset link":mode==="newpassword"?"Update password":"Sign in"} <ArrowRight size={17}/></button>
 {emailMode&&remaining>0&&<p className="tf-hint">Tunggu {remaining} saat sebelum menghantar permintaan e-mel lagi. Had projek mungkin mengambil masa lebih lama.</p>}
 {message&&<p role="status" className="tf-auth-success"><CheckCircle2 size={16}/>{message}</p>}{error&&<p role="alert" className="tf-auth-error">{error}</p>}
 </form>
 <div className="tf-auth-switch">{mode==="login"?<>New to Talentfolio? <button onClick={()=>{setMode("signup");setError("");setMessage("")}}>Create an account</button></>:<>Already have an account? <button onClick={()=>{setMode("login");setError("");setMessage("")}}>Sign in</button></>}</div>
 <p className="tf-auth-privacy"><ShieldCheck size={15}/> Your data stays private until you choose to publish a portfolio.</p><SupportPartners variant="authMobile"/></div></div></main>;
}
