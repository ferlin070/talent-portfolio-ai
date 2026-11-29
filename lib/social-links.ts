export const platforms = ["LinkedIn","GitHub","Facebook","Instagram","TikTok","YouTube","X","Website","WhatsApp","Telegram"] as const;
export type Platform = typeof platforms[number];
const hosts: Record<Exclude<Platform,"Website">,string[]> = {LinkedIn:["linkedin.com"],GitHub:["github.com"],Facebook:["facebook.com"],Instagram:["instagram.com"],TikTok:["tiktok.com"],YouTube:["youtube.com","youtu.be"],X:["x.com","twitter.com"],WhatsApp:["wa.me","api.whatsapp.com"],Telegram:["t.me","telegram.me"]};
export function safeSocialUrl(platform:Platform,raw:string):string {
 const value=raw.trim(); if(!value)return "";
 if(value.length>300)throw Error("Pautan terlalu panjang.");
 const url=new URL(value);
 if(url.protocol!=="https:"||url.username||url.password||url.port)throw Error("Gunakan HTTPS tanpa maklumat log masuk atau port.");
 if(platform!=="Website"&&!hosts[platform].some(h=>url.hostname===h||url.hostname.endsWith("."+h)))throw Error("Domain tidak sepadan dengan platform.");
 return url.href;
}
export function readSocialLinks(value:unknown):Partial<Record<Platform,string>> {
 const result:Partial<Record<Platform,string>>={};
 if(!value||typeof value!=="object"||Array.isArray(value))return result;
 for(const platform of platforms){const raw=(value as Record<string,unknown>)[platform];if(typeof raw==="string"){try{const valid=safeSocialUrl(platform,raw);if(valid)result[platform]=valid;}catch{}}}
 return result;
}

export type SmartLink={id:string;platform:Platform|"Custom";label:string;url:string;public:boolean};
export const customIds=Array.from({length:5},(_,i)=>"custom-"+(i+1));
export function smartUrl(platform:SmartLink["platform"],raw:string){return safeSocialUrl(platform==="Custom"?"Website":platform,raw)}
export function readSmartLinks(value:unknown):SmartLink[]{
 if(!Array.isArray(value))return [];
 const result:SmartLink[]=[];const seen=new Set<string>();
 for(const item of value){
  if(!item||typeof item!=="object")continue;
  const p=item.platform as SmartLink["platform"],id=item.id;
  if(typeof id!=="string"||seen.has(id)||!(platforms.includes(p as Platform)&&id===p||p==="Custom"&&customIds.includes(id))||typeof item.url!=="string")continue;
  try{const url=smartUrl(p,item.url);if(!url)continue;seen.add(id);result.push({id,platform:p,label:p==="Custom"&&typeof item.label==="string"?item.label.trim().slice(0,60):p,url,public:item.public===true});}catch{}
 }
 return result;
}
export function legacySmartLinks(value:unknown):SmartLink[]{return Object.entries(readSocialLinks(value)).map(([platform,url])=>({id:platform,platform:platform as Platform,label:platform,url,public:false}))}
