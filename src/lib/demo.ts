import type { Partner, Lead } from './types';
const KEY='archai-partners-demo-v1';
type Store={partners:Partner[];leads:Lead[];loggedIn:{role:'admin'|'partner';id:string}|null};
const initial:Store={partners:[
{id:'p1',name:'Ahmed Mohamed',email:'ahmed@example.com',phone:'01011112222',university:'Cairo University',major:'Mechatronics',code:'ARCHAI-AHMED',slug:'ahmed',active:true,created_at:new Date().toISOString()},
{id:'p2',name:'Mariam Ali',email:'mariam@example.com',phone:'01022223333',university:'Ain Shams University',major:'Electronics',code:'ARCHAI-MARIAM',slug:'mariam',active:true,created_at:new Date().toISOString()}
],leads:[
{id:'l1',partner_id:'p1',name:'Omar Hassan',phone:'01033334444',service:'Embedded Systems',description:'ESP32 smart home prototype',status:'Contacted',created_at:new Date(Date.now()-86400000).toISOString()},
{id:'l2',partner_id:'p2',name:'Salma Adel',phone:'01044445555',service:'IoT & Automation',description:'Graduation project consultation',status:'New',created_at:new Date().toISOString()}
],loggedIn:null};
function read():Store{try{return JSON.parse(localStorage.getItem(KEY)||'null')||initial}catch{return initial}}
function write(s:Store){localStorage.setItem(KEY,JSON.stringify(s))}
export const demo={
get:read,
login(email:string,password:string){const s=read();if(email==='admin@archai.local'&&password==='admin123'){s.loggedIn={role:'admin',id:'admin'};write(s);return s.loggedIn}const p=s.partners.find(x=>x.email.toLowerCase()===email.toLowerCase());if(p&&password==='partner123'&&p.active){s.loggedIn={role:'partner',id:p.id};write(s);return s.loggedIn}throw new Error('Invalid email or password.')},
logout(){const s=read();s.loggedIn=null;write(s)},
addPartner(data:Omit<Partner,'id'|'created_at'|'code'|'slug'>){const s=read();const slug=data.name.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+Math.random().toString(36).slice(2,6);const p:Partner={...data,id:crypto.randomUUID(),created_at:new Date().toISOString(),slug,code:'ARCHAI-'+slug.toUpperCase().replace(/-/g,'').slice(0,12)};s.partners.unshift(p);write(s);return p},
updatePartner(id:string,patch:Partial<Partner>){const s=read();s.partners=s.partners.map(p=>p.id===id?{...p,...patch}:p);write(s)},
addLead(slug:string,data:{name:string;phone:string;service:string;description:string}){const s=read();const p=s.partners.find(x=>x.slug===slug&&x.active);if(!p)throw new Error('Referral link is unavailable.');const phone=data.phone.replace(/\D/g,'');if(s.leads.some(l=>l.phone.replace(/\D/g,'')===phone))throw new Error('This phone number has already been referred. Please contact Archai directly.');const l:Lead={...data,phone,partner_id:p.id,id:crypto.randomUUID(),status:'New',created_at:new Date().toISOString()};s.leads.unshift(l);write(s);return {lead:l,partner:p}},
updateLead(id:string,status:string){const s=read();s.leads=s.leads.map(l=>l.id===id?{...l,status}:l);write(s)}
};