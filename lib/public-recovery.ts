// Public reads only. Never use this retry helper for writes, signup or email.
export type RpcReply<T>={data:T|null;error:{code?:string;message?:string}|null;status:number};
export async function publicRead<T>(request:()=>PromiseLike<RpcReply<T>>, pause:(ms:number)=>Promise<void>=(ms=>new Promise(resolve=>setTimeout(resolve,ms)))):Promise<RpcReply<T>>{
 let result:RpcReply<T>={data:null,error:{code:"transport"},status:0};
 for(let attempt=0;attempt<2;attempt++){
  try{result=await request()}catch{result={data:null,error:{code:"transport"},status:0}}
  if(!result.error)return result;
  const retryable=result.status===0||[500,502,503,504].includes(result.status);
  if(!retryable||attempt===1)return result;
  await pause(250);
 }
 return result;
}
export function safeFailure(reply:RpcReply<unknown>){
 return {status:reply.status,code:typeof reply.error?.code==="string"&&/^[a-zA-Z0-9_]{1,32}$/.test(reply.error.code)?reply.error.code:"unknown"};
}
export class PublicLookupUnavailable extends Error {
 constructor(){super("Public portfolio lookup temporarily unavailable");this.name="PublicLookupUnavailable"}
}
