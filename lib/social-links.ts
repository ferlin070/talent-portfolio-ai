export const platforms = ["LinkedIn","GitHub","Facebook","Instagram","TikTok","YouTube","X","Website"] as const;
export type Platform = typeof platforms[number];
const hosts: Record<Exclude<Platform,"Website">,string[]> = {LinkedIn:["linkedin.com"],GitHub:["github.com"],Facebook:["facebook.com"],Instagram:["instagram.com"],TikTok:["tiktok.com"],YouTube:["youtube.com","youtu.be"],X:["x.com","twitter.com"]};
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
