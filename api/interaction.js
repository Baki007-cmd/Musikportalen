const { createHmac } = require("node:crypto");
const { isIP } = require("node:net");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({error:"Metoden stöds inte"});
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  const secret = process.env.QUIZ_RATE_LIMIT_SECRET;
  const ip = req.headers["x-vercel-forwarded-for"];
  if (!url || !key || !secret || secret.length < 32 || typeof ip !== "string" || !isIP(ip.trim())) {
    return res.status(503).json({error:"Anslutningstjänsten är inte tillgänglig"});
  }
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const clientKey = createHmac("sha256", secret).update(ip.trim()).digest("hex");
    const rpc = await fetch(url.replace(/\/$/, "") + "/rest/v1/rpc/interaction_limited", {
      method:"POST",
      headers:{apikey:key, ...(key.startsWith("sb_secret_") ? {} : {Authorization:"Bearer "+key}), "Content-Type":"application/json"},
      body:JSON.stringify({p_client_key:clientKey,p_action:body?.action==="submit"?"submit":"join",p_data:{pin:typeof body?.pin==="string"?body.pin.slice(0,32):null,token:typeof body?.token==="string"?body.token.slice(0,64):null,choice:Number.isInteger(body?.choice)?body.choice:null,answer:typeof body?.answer==="string"?body.answer.slice(0,251):null}}),
      signal:AbortSignal.timeout(10000)
    });
    if (!rpc.ok) return res.status(503).json({error:"Anslutningstjänsten är inte tillgänglig"});
    const result = await rpc.json();
    if (result?.limited === true) {
      res.setHeader("Retry-After","60");
      return res.status(429).json({error:"För många anslutningsförsök. Försök igen om en minut."});
    }
    if (!result || result.success===false) return res.status(400).json({error:"Kontrollera spelkoden eller svaret."});
    return res.status(200).json(result);
  } catch {
    return res.status(503).json({error:"Anslutningstjänsten är inte tillgänglig"});
  }
};
