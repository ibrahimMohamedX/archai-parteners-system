import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
 try{
  const auth=req.headers.get("Authorization"); if(!auth) throw new Error("Unauthorized");
  const admin=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const token=auth.replace("Bearer ",""); const {data:{user},error:ue}=await admin.auth.getUser(token); if(ue||!user) throw new Error("Unauthorized");
  const {data:profile}=await admin.from("profiles").select("role").eq("id",user.id).single(); if(profile?.role!=="admin") throw new Error("Admin access required");
  const {name,email,password,phone="",university="",major=""}=await req.json(); if(!name||!email||!password||password.length<8) throw new Error("Name, email and a password of at least 8 characters are required");
  const slug=name.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-"+crypto.randomUUID().slice(0,4);
  const code="ARCHAI-"+slug.toUpperCase().replace(/-/g,"").slice(0,12);
  const {data:created,error:ce}=await admin.auth.admin.createUser({email,password,email_confirm:true});
  if(ce||!created.user) throw ce||new Error("Could not create auth user");
  const {error:pe}=await admin.from("profiles").insert({id:created.user.id,role:"partner"});
  const {error:re}=await admin.from("partners").insert({user_id:created.user.id,name,email,phone,university,major,slug,code});
  if(pe||re) throw pe||re;
  return new Response(JSON.stringify({success:true,slug,code}),{headers:{...cors,"Content-Type":"application/json"}});
 }catch(e){return new Response(JSON.stringify({success:false,error:e.message||"Unable to create partner"}),{status:400,headers:{...cors,"Content-Type":"application/json"}})}
});