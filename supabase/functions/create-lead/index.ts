import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
 try{
  const {slug,name,phone,service,description=""}=await req.json();
  if(!slug||!name||name.trim().length<2||!phone||phone.replace(/\D/g,"").length<8||!service) throw new Error("Please provide a valid name, phone number and service.");
  const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {data:partner,error:pe}=await db.from("partners").select("id,name,code").eq("slug",slug).eq("active",true).single();
  if(pe||!partner) throw new Error("This referral link is unavailable.");
  const cleanPhone=phone.replace(/\D/g,"");
  const {data:existing}=await db.from("leads").select("id").eq("phone",cleanPhone).maybeSingle();
  if(existing) throw new Error("This phone number has already been referred. Please contact Archai directly.");
  const {error}=await db.from("leads").insert({partner_id:partner.id,name:name.trim(),phone:cleanPhone,service,description:description.trim()});
  if(error) throw error;
  return new Response(JSON.stringify({success:true,partner_name:partner.name,code:partner.code}),{headers:{...cors,"Content-Type":"application/json"}});
 }catch(e){return new Response(JSON.stringify({success:false,error:e.message||"Unable to save your inquiry"}),{status:400,headers:{...cors,"Content-Type":"application/json"}})}
});