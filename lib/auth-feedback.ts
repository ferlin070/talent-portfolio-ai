export function authFeedback(error:unknown):{message:string;cooldown:number}{
 const e=error&&typeof error==="object"?error as {code?:unknown;status?:unknown;message?:unknown}:{};
 const code=typeof e.code==="string"?e.code:"";
 const msg=typeof e.message==="string"?e.message:"";
 if(code==="over_email_send_rate_limit"||/email rate limit exceeded/i.test(msg))return {message:"Had penghantaran e-mel telah dicapai. Jika e-mel masih diperlukan, cuba lagi kemudian atau hubungi pentadbir. Akaun yang sudah disahkan boleh terus log masuk.",cooldown:60};
 if(code==="email_address_not_authorized")return {message:"Penghantaran e-mel ke alamat ini belum tersedia. Hubungi pentadbir untuk bantuan pendaftaran.",cooldown:60};
 if(e.status===429||code==="over_request_rate_limit")return {message:"Terlalu banyak permintaan. Cuba semula selepas beberapa ketika.",cooldown:60};
 if(code==="email_not_confirmed")return {message:"Sahkan e-mel anda terlebih dahulu. Jika pautan pengesahan tidak diterima, hubungi pentadbir.",cooldown:0};
 if(code==="invalid_credentials")return {message:"E-mel atau kata laluan tidak tepat.",cooldown:0};
 if(code==="weak_password")return {message:"Pilih kata laluan yang lebih kukuh.",cooldown:0};
 if(msg==="Kata laluan mesti sekurang-kurangnya 10 aksara.")return {message:msg,cooldown:0};
 return {message:"Permintaan tidak berjaya. Cuba semula atau hubungi pentadbir jika masalah berterusan.",cooldown:0};
}
