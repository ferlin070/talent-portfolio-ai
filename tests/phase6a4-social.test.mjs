import test from "node:test";
import assert from "node:assert/strict";
import {safeSocialUrl,readSocialLinks,readSmartLinks,legacySmartLinks} from "../lib/social-links.ts";
test("social URLs require HTTPS and correct domain",()=>{
 assert.equal(safeSocialUrl("LinkedIn","https://www.linkedin.com/in/student"),"https://www.linkedin.com/in/student");
 for(const value of ["javascript:alert(1)","http://linkedin.com","https://linkedin.com.evil.example","https://evil.example@linkedin.com","https://linkedin.com:444"])assert.throws(()=>safeSocialUrl("LinkedIn",value));
});
test("metadata reader ignores invalid and unknown fields",()=>{
 assert.deepEqual(readSocialLinks({GitHub:"https://github.com/student",X:"https://evil.example",role:"admin"}),{GitHub:"https://github.com/student"});
});

test("WhatsApp, Telegram and custom links are validated; legacy remains private",()=>{assert.equal(safeSocialUrl("WhatsApp","https://wa.me/60123456789"),"https://wa.me/60123456789");assert.equal(safeSocialUrl("Telegram","https://t.me/student"),"https://t.me/student");assert.throws(()=>safeSocialUrl("Telegram","https://t.me.evil.example/student"));assert.equal(legacySmartLinks({GitHub:"https://github.com/student"})[0].public,false);assert.equal(readSmartLinks([{id:"custom-1",platform:"Custom",label:"Shop",url:"https://example.com/shop",public:true},{id:"custom-2",platform:"Custom",url:"",public:true}]).length,1);});
