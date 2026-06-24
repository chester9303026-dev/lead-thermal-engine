import React, { useState, useMemo, useRef } from "react";
import Papa from "papaparse";
import { Upload, Plus, Download, Copy, Check, ChevronDown, Sparkles, X, Loader2 } from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Lead Thermal Engine                                                */
/*  Ranks wellness businesses by need × fit, writes a targeted opener  */
/* ------------------------------------------------------------------ */

const FONTS_AND_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=Inter:wght@400;450;500;600&family=Spline+Sans+Mono:wght@500;600&display=swap');

.lte-root *{box-sizing:border-box;margin:0;padding:0}
.lte-root{
  --stone:#EFEBE3; --paper:#FAF8F3; --ink:#1C3A33; --ink2:#2E5048;
  --sage:#7D9A8C; --sand:#D9C9A8; --hot:#DC5238; --warm:#DDA049; --cold:#6E93A1;
  --line:rgba(28,58,51,.14); --line2:rgba(28,58,51,.07);
  font-family:'Inter',system-ui,sans-serif; color:var(--ink);
  background:var(--stone); min-height:100%; line-height:1.45;
  -webkit-font-smoothing:antialiased;
}
.lte-wrap{max-width:1080px;margin:0 auto;padding:34px 22px 80px}

/* header */
.lte-eyebrow{font-family:'Spline Sans Mono',monospace;font-size:11px;font-weight:600;
  letter-spacing:.22em;text-transform:uppercase;color:var(--sage)}
.lte-h1{font-family:'Bricolage Grotesque',sans-serif;font-weight:700;
  font-size:clamp(30px,5vw,48px);line-height:1.02;letter-spacing:-.02em;margin:6px 0 10px}
.lte-sub{font-size:15px;color:var(--ink2);max-width:62ch}
.lte-stats{display:flex;gap:22px;margin-top:18px;flex-wrap:wrap}
.lte-stat{display:flex;align-items:baseline;gap:7px}
.lte-stat b{font-family:'Spline Sans Mono',monospace;font-size:22px;font-weight:600}
.lte-stat span{font-size:12px;color:var(--ink2)}
.dot{width:8px;height:8px;border-radius:50%;display:inline-block}

/* toolbar */
.lte-bar{display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin:26px 0 16px;
  padding-bottom:16px;border-bottom:1px solid var(--line)}
.btn{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--line);
  background:var(--paper);color:var(--ink);font-family:inherit;font-size:13px;font-weight:500;
  padding:8px 13px;border-radius:9px;cursor:pointer;transition:.16s}
.btn:hover{border-color:var(--ink);background:#fff}
.btn-dark{background:var(--ink);color:var(--stone);border-color:var(--ink)}
.btn-dark:hover{background:var(--ink2)}
.spacer{flex:1}
.lte-select{font-family:inherit;font-size:13px;font-weight:500;border:1px solid var(--line);
  background:var(--paper);border-radius:9px;padding:8px 10px;cursor:pointer;color:var(--ink)}

/* filter tabs */
.tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}
.tab{font-size:12.5px;font-weight:500;padding:6px 12px;border-radius:20px;cursor:pointer;
  border:1px solid var(--line);background:transparent;color:var(--ink2);transition:.15s;
  display:inline-flex;align-items:center;gap:6px}
.tab.on{background:var(--ink);color:var(--stone);border-color:var(--ink)}

/* list */
.row{background:var(--paper);border:1px solid var(--line);border-radius:13px;margin-bottom:9px;
  overflow:hidden;transition:.16s}
.row:hover{border-color:rgba(28,58,51,.3)}
.row-head{display:grid;grid-template-columns:1fr 150px 92px 30px;gap:14px;align-items:center;
  padding:14px 16px;cursor:pointer}
.r-name{font-weight:600;font-size:15px;letter-spacing:-.01em}
.r-city{font-size:12.5px;color:var(--sage);margin-top:1px}
.r-signals{font-size:11px;color:var(--ink2);margin-top:4px;display:flex;gap:6px;flex-wrap:wrap}
.chip{background:var(--line2);border-radius:5px;padding:1px 6px;white-space:nowrap}

/* thermal */
.thermo{position:relative;height:8px;border-radius:6px;
  background:linear-gradient(90deg,var(--cold) 0%,var(--warm) 52%,var(--hot) 100%)}
.thermo-mark{position:absolute;top:50%;width:13px;height:13px;border-radius:50%;
  background:#fff;border:2.5px solid var(--ink);transform:translate(-50%,-50%);box-shadow:0 1px 3px rgba(0,0,0,.2)}
.thermo-lbl{font-family:'Spline Sans Mono',monospace;font-size:10px;color:var(--ink2);
  margin-top:6px;display:flex;justify-content:space-between}
.score{font-family:'Spline Sans Mono',monospace;font-weight:600;font-size:20px;text-align:right}
.tier-tag{font-size:10px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;
  padding:2px 7px;border-radius:5px;display:inline-block;margin-top:3px}
.chev{transition:.2s;color:var(--sage)}
.chev.open{transform:rotate(180deg)}

/* detail */
.detail{border-top:1px solid var(--line);padding:18px 16px;
  display:grid;grid-template-columns:1fr 1.15fr;gap:22px;background:#fff}
.d-title{font-family:'Spline Sans Mono',monospace;font-size:10.5px;font-weight:600;
  letter-spacing:.14em;text-transform:uppercase;color:var(--sage);margin-bottom:11px}
.sig{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;
  padding:6px 0;border-bottom:1px solid var(--line2)}
.sig b{font-family:'Spline Sans Mono',monospace;font-weight:600}
.sig .pos{color:var(--hot)} .sig .neu{color:var(--ink2)}
.split{display:flex;gap:18px;margin-top:10px}
.split>div{flex:1}
.bar-mini{height:5px;border-radius:4px;background:var(--line);overflow:hidden;margin-top:5px}
.bar-mini>i{display:block;height:100%;border-radius:4px}

.msg-box{background:var(--stone);border:1px solid var(--line);border-radius:11px;
  padding:14px;font-size:13.5px;line-height:1.55;white-space:pre-wrap;min-height:96px;color:var(--ink)}
.msg-empty{color:var(--sage);font-style:italic}
.msg-actions{display:flex;gap:8px;margin-top:10px}
.angle{font-size:12px;color:var(--ink2);margin-bottom:10px}
.angle b{color:var(--ink);font-weight:600}

/* add form */
.modal{position:fixed;inset:0;background:rgba(20,38,33,.42);display:flex;
  align-items:center;justify-content:center;padding:20px;z-index:50}
.card{background:var(--paper);border-radius:16px;padding:24px;width:100%;max-width:480px;
  max-height:88vh;overflow:auto}
.card h3{font-family:'Bricolage Grotesque',sans-serif;font-size:20px;margin-bottom:16px}
.fgrid{display:grid;grid-template-columns:1fr 1fr;gap:11px}
.field{display:flex;flex-direction:column;gap:4px}
.field.full{grid-column:1/-1}
.field label{font-size:11px;font-weight:500;color:var(--ink2);letter-spacing:.01em}
.field input,.field select{font-family:inherit;font-size:13px;border:1px solid var(--line);
  border-radius:8px;padding:8px 10px;background:#fff;color:var(--ink)}
.field input:focus,.field select:focus{outline:none;border-color:var(--ink)}

.empty{text-align:center;padding:60px 20px;color:var(--sage)}
.empty h3{font-family:'Bricolage Grotesque',sans-serif;color:var(--ink);font-size:19px;margin-bottom:6px}

@media(max-width:680px){
  .row-head{grid-template-columns:1fr 84px 26px;gap:10px}
  .thermo-col{display:none}
  .detail{grid-template-columns:1fr}
  .fgrid{grid-template-columns:1fr}
}
`;

/* ---------------------------- seed data --------------------------- */
const SEED = [
  { name:"Sentir Masaje & Spa", city:"Bilbao", has_website:"no", instagram:"sentirmasaje", ig_followers:840, ig_last_post_days:120, num_locations:1, price_tier:"premium", runs_ads:"no", reviews_count:210, rating:4.8, visual_quality:"poor", phone:"" },
  { name:"Zen Centro Wellness", city:"Getxo", has_website:"yes", instagram:"zenwellness_", ig_followers:3200, ig_last_post_days:4, num_locations:2, price_tier:"premium", runs_ads:"yes", reviews_count:480, rating:4.7, visual_quality:"good", phone:"" },
  { name:"Masajes Aroa", city:"Barakaldo", has_website:"no", instagram:"", ig_followers:0, ig_last_post_days:0, num_locations:1, price_tier:"mid", runs_ads:"no", reviews_count:65, rating:4.6, visual_quality:"poor", phone:"" },
  { name:"Equilibrio Terapias", city:"Santander", has_website:"no", instagram:"equilibrio.ter", ig_followers:1450, ig_last_post_days:58, num_locations:2, price_tier:"premium", runs_ads:"yes", reviews_count:130, rating:4.9, visual_quality:"ok", phone:"" },
  { name:"Loto Masaje Tailandés", city:"Vitoria", has_website:"yes", instagram:"loto_thai", ig_followers:520, ig_last_post_days:22, num_locations:1, price_tier:"budget", runs_ads:"no", reviews_count:38, rating:4.4, visual_quality:"ok", phone:"" },
];

/* ---------------------------- scoring ----------------------------- */
const num = (v) => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
const yn = (v) => String(v||"").trim().toLowerCase();

function scoreLead(b){
  const hasSite = yn(b.has_website);
  const hasIG = String(b.instagram||"").trim() !== "";
  const last = num(b.ig_last_post_days);
  const followers = num(b.ig_followers);
  const locs = num(b.num_locations) || 1;
  const tier = yn(b.price_tier);
  const ads = yn(b.runs_ads) === "yes";
  const reviews = num(b.reviews_count);
  const rating = num(b.rating);
  const vis = yn(b.visual_quality);

  /* NEED — how much a design studio can move the needle */
  const need = [];
  if (hasSite === "no") need.push(["No website", 35]);
  else if (hasSite !== "yes") need.push(["Website unknown", 10]);

  if (!hasIG) need.push(["No Instagram", 24]);
  else if (last > 90) need.push([`IG dormant · ${last}d`, 30]);
  else if (last > 30) need.push([`IG slow · ${last}d`, 17]);
  else if (last > 7) need.push([`IG light · ${last}d`, 5]);

  if (hasIG && followers > 0 && followers < 600) need.push(["Tiny audience", 11]);
  if (vis === "poor") need.push(["Weak visuals", 16]);
  else if (vis === "ok") need.push(["So-so visuals", 6]);

  const needScore = Math.min(100, need.reduce((s,[,v])=>s+v,0));

  /* FIT — can they actually pay */
  const fit = [];
  if (locs >= 2) fit.push([`${locs} locations`, 30]);
  if (tier === "premium") fit.push(["Premium pricing", 30]);
  else if (tier === "mid") fit.push(["Mid pricing", 15]);
  if (ads) fit.push(["Already buys ads", 25]);
  if (reviews > 200) fit.push(["Strong traction", 20]);
  else if (reviews > 50) fit.push(["Some traction", 12]);
  else if (reviews > 0) fit.push(["Early traction", 4]);
  if (rating >= 4.5) fit.push(["Well-run (4.5★+)", 5]);

  const fitScore = Math.min(100, fit.reduce((s,[,v])=>s+v,0));

  /* PRIORITY */
  let priority = 0.55*needScore + 0.45*fitScore;
  if (fitScore < 20) priority *= 0.5;      // no budget → deprioritize
  if (needScore < 15) priority *= 0.6;     // already in good shape
  priority = Math.round(priority);

  let band = "cold";
  if (priority >= 58) band = "hot";
  else if (priority >= 36) band = "warm";

  /* lead angle = strongest need signal */
  const angle = need.length ? [...need].sort((a,c)=>c[1]-a[1])[0][0] : "Polish & growth";

  return { needScore, fitScore, priority, band, need, fit, angle, hasIG };
}

const BAND = {
  hot:  { lbl:"Hot lead",  color:"var(--hot)",  bg:"rgba(220,82,56,.12)" },
  warm: { lbl:"Warm",      color:"var(--warm)", bg:"rgba(221,160,73,.15)" },
  cold: { lbl:"Skip / low",color:"var(--cold)", bg:"rgba(110,147,161,.15)" },
};

/* ------------------------ outreach fallback ----------------------- */
const LANGS = { es:"Español", en:"English", ru:"Русский", uk:"Українська" };

function fallbackMsg(b, s, lang){
  const n = b.name;
  const a = s.angle.toLowerCase();
  const t = {
    es:`Hola, equipo de ${n}. Vi vuestra ficha y los servicios tienen muy buena pinta — lo que más me llamó la atención fue ${a}. Trabajo con estudios de bienestar montando webs y llevando Instagram para que el escaparate online esté a la altura del servicio real. ¿Os vendría bien que os pase un mini-diagnóstico gratuito con 2-3 ideas concretas?`,
    en:`Hi ${n} team — I came across your listing and the service looks great; the thing that stood out to me was ${a}. I help wellness studios with websites and Instagram so the online side matches the quality of the actual service. Want me to send over a quick free audit with 2-3 specific ideas?`,
    ru:`Здравствуйте, команда ${n}. Наткнулась на вас — услуги выглядят отлично, но в глаза бросилось: ${a}. Я помогаю wellness-студиям с сайтами и Instagram, чтобы онлайн-витрина была на уровне самого сервиса. Прислать бесплатный мини-разбор с 2-3 конкретными идеями?`,
    uk:`Вітаю, команда ${n}. Натрапила на вас — послуги виглядають чудово, але впало в око: ${a}. Я допомагаю wellness-студіям із сайтами та Instagram, щоб онлайн-вітрина була на рівні самого сервісу. Надіслати безкоштовний міні-розбір із 2-3 конкретними ідеями?`,
  };
  return t[lang] || t.es;
}

async function generateMsg(b, s, lang){
  const prompt = `You write short, non-spammy cold outreach for a boutique design & advertising studio. The studio builds websites, runs Instagram, and creates ad creative for wellness / massage / spa businesses.

Write the OPENING message to this prospect. Constraints:
- Language: ${LANGS[lang]} (write entirely in this language).
- 2-3 sentences, warm and human, no emojis, no hype words.
- Open with ONE specific, true observation based on the signals below — this is the hook, it must feel personal, not mass-mailed.
- End with a soft, low-pressure CTA (offer a quick free mini-audit / a couple of concrete ideas).
- Do NOT invent facts beyond the signals. Do NOT use the business's exact follower count as a put-down.
Return ONLY the message text, nothing else.

Business: ${b.name} (${b.city||"—"})
Strongest signal / angle: ${s.angle}
Has website: ${yn(b.has_website)||"unknown"}
Instagram: ${b.instagram?("@"+b.instagram+", last post "+num(b.ig_last_post_days)+" days ago, "+num(b.ig_followers)+" followers"):"none"}
Locations: ${num(b.num_locations)||1} · Price tier: ${yn(b.price_tier)||"?"} · Runs ads: ${yn(b.runs_ads)||"?"} · Reviews: ${num(b.reviews_count)} · Visual quality: ${yn(b.visual_quality)||"?"}`;

  // Calls the local proxy (server.js), which holds the Anthropic key.
  // The key never touches the browser.
  const res = await fetch("/api/generate", {
    method:"POST",
    headers:{ "Content-Type":"application/json" },
    body: JSON.stringify({ prompt }),
  });
  if (!res.ok) throw new Error("proxy error "+res.status);
  const data = await res.json();
  const text = (data.text||"").trim();
  if (!text) throw new Error("empty");
  return text;
}

/* ------------------------------ app ------------------------------- */
export default function App(){
  const [leads, setLeads] = useState(SEED);
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(null);
  const [lang, setLang] = useState("en");
  const [showAdd, setShowAdd] = useState(false);
  const [msgs, setMsgs] = useState({});      // index -> text
  const [busy, setBusy] = useState({});      // index -> bool
  const [copied, setCopied] = useState(null);
  const fileRef = useRef(null);

  const scored = useMemo(
    () => leads.map((b,i)=>({ b, i, s:scoreLead(b) }))
              .sort((a,c)=>c.s.priority - a.s.priority),
    [leads]
  );
  const counts = useMemo(()=>{
    const c = { hot:0, warm:0, cold:0 };
    scored.forEach(x=>c[x.s.band]++); return c;
  },[scored]);

  const shown = scored.filter(x => filter==="all" || x.s.band===filter);

  /* CSV import */
  const onFile = (e)=>{
    const f = e.target.files?.[0]; if(!f) return;
    Papa.parse(f,{ header:true, skipEmptyLines:true, complete:(r)=>{
      const rows = r.data.map(d=>({
        name:d.name||d.Name||"", city:d.city||d.City||"",
        has_website:d.has_website||"", instagram:d.instagram||"",
        ig_followers:d.ig_followers||0, ig_last_post_days:d.ig_last_post_days||0,
        num_locations:d.num_locations||1, price_tier:d.price_tier||"",
        runs_ads:d.runs_ads||"", reviews_count:d.reviews_count||0,
        rating:d.rating||0, visual_quality:d.visual_quality||"", phone:d.phone||"",
      })).filter(x=>x.name.trim());
      if(rows.length){ setLeads(rows); setOpen(null); setMsgs({}); }
    }});
    e.target.value="";
  };

  const template = ()=>{
    const headers = ["name","city","has_website","instagram","ig_followers","ig_last_post_days","num_locations","price_tier","runs_ads","reviews_count","rating","visual_quality","phone"];
    const ex = ["Nombre del negocio","Bilbao","no","handle_sin_arroba","840","120","1","premium","no","210","4.8","poor","+34..."];
    downloadCSV("plantilla_leads.csv", headers.join(",")+"\n"+ex.join(","));
  };

  const exportRanked = ()=>{
    const headers = ["rank","name","city","priority","tier","need","fit","angle","has_website","instagram","outreach"];
    const lines = shown.map((x,idx)=>[
      idx+1, q(x.b.name), q(x.b.city), x.s.priority, BAND[x.s.band].lbl,
      x.s.needScore, x.s.fitScore, q(x.s.angle), yn(x.b.has_website),
      x.b.instagram, q((msgs[x.i]||"").replace(/\n/g," "))
    ].join(","));
    downloadCSV("leads_priorizados.csv", headers.join(",")+"\n"+lines.join("\n"));
  };

  const gen = async (i, b, s)=>{
    setBusy(p=>({...p,[i]:true}));
    try{ const t = await generateMsg(b,s,lang); setMsgs(p=>({...p,[i]:t})); }
    catch{ setMsgs(p=>({...p,[i]:fallbackMsg(b,s,lang)})); }
    finally{ setBusy(p=>({...p,[i]:false})); }
  };

  const copy = (i, text)=>{
    navigator.clipboard?.writeText(text);
    setCopied(i); setTimeout(()=>setCopied(null), 1400);
  };

  return (
    <div className="lte-root">
      <style>{FONTS_AND_CSS}</style>
      <div className="lte-wrap">

        <div className="lte-eyebrow">Lead engine · wellness niche</div>
        <h1 className="lte-h1">Who needs you most</h1>
        <p className="lte-sub">Every business gets a thermal reading — how badly they need a studio
          (website, dead Instagram, weak visuals) crossed with whether they can actually pay
          (locations, pricing, ad spend, traction). Sorted hottest first.</p>

        <div className="lte-stats">
          <div className="lte-stat"><span className="dot" style={{background:"var(--hot)"}}/><b>{counts.hot}</b><span>hot</span></div>
          <div className="lte-stat"><span className="dot" style={{background:"var(--warm)"}}/><b>{counts.warm}</b><span>warm</span></div>
          <div className="lte-stat"><span className="dot" style={{background:"var(--cold)"}}/><b>{counts.cold}</b><span>low / skip</span></div>
          <div className="lte-stat"><b>{leads.length}</b><span>total in list</span></div>
        </div>

        <div className="lte-bar">
          <button className="btn btn-dark" onClick={()=>fileRef.current?.click()}><Upload size={15}/>Import CSV</button>
          <input ref={fileRef} type="file" accept=".csv" style={{display:"none"}} onChange={onFile}/>
          <button className="btn" onClick={()=>setShowAdd(true)}><Plus size={15}/>Add lead</button>
          <button className="btn" onClick={template}><Download size={15}/>CSV template</button>
          <div className="spacer"/>
          <select className="lte-select" value={lang} onChange={e=>setLang(e.target.value)}>
            {Object.entries(LANGS).map(([k,v])=><option key={k} value={k}>{v}</option>)}
          </select>
          <button className="btn" onClick={exportRanked}><Download size={15}/>Export ranked</button>
        </div>

        <div className="tabs">
          {[["all","All"],["hot","🔥 Hot"],["warm","🌤 Warm"],["cold","❄️ Low"]].map(([k,l])=>(
            <button key={k} className={"tab"+(filter===k?" on":"")} onClick={()=>setFilter(k)}>{l}
              {k!=="all" && <span style={{opacity:.7}}>{counts[k]}</span>}</button>
          ))}
        </div>

        {shown.length===0 ? (
          <div className="empty"><h3>Nothing here yet</h3>
            <p>Import a CSV of wellness businesses, or add one by hand to see it scored.</p></div>
        ) : shown.map((x,idx)=>{
          const { b, i, s } = x;
          const meta = BAND[s.band];
          const isOpen = open===i;
          const ph = caPhone(b.phone);
          const mapsUrl = "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(`${b.name} ${b.city||""}`);
          const igUrl = b.instagram ? "https://instagram.com/"+b.instagram : "https://www.google.com/search?q="+encodeURIComponent(`${b.name} ${b.city||""} instagram`);
          return (
            <div className="row" key={i}>
              <div className="row-head" onClick={()=>setOpen(isOpen?null:i)}>
                <div>
                  <div className="r-name">{b.name}</div>
                  <div className="r-city">{b.city||"—"}{b.instagram?` · @${b.instagram}`:""}</div>
                  <div className="r-signals">
                    {s.need.slice(0,2).map(([t],k)=><span className="chip" key={k}>{t}</span>)}
                  </div>
                </div>
                <div className="thermo-col">
                  <div className="thermo"><div className="thermo-mark" style={{left:`${Math.min(98,Math.max(2,s.priority))}%`}}/></div>
                  <div className="thermo-lbl"><span>cold</span><span>hot</span></div>
                </div>
                <div>
                  <div className="score" style={{color:meta.color}}>{s.priority}</div>
                  <div style={{textAlign:"right"}}>
                    <span className="tier-tag" style={{color:meta.color,background:meta.bg}}>{meta.lbl}</span>
                  </div>
                </div>
                <ChevronDown size={18} className={"chev"+(isOpen?" open":"")}/>
              </div>

              {isOpen && (
                <div className="detail">
                  <div>
                    <div className="d-title">Why this score</div>
                    <div className="split">
                      <div>
                        <div style={{fontSize:12,color:"var(--ink2)"}}>Need <b style={{fontFamily:"'Spline Sans Mono'",color:"var(--ink)"}}>{s.needScore}</b></div>
                        <div className="bar-mini"><i style={{width:`${s.needScore}%`,background:"var(--hot)"}}/></div>
                      </div>
                      <div>
                        <div style={{fontSize:12,color:"var(--ink2)"}}>Fit / budget <b style={{fontFamily:"'Spline Sans Mono'",color:"var(--ink)"}}>{s.fitScore}</b></div>
                        <div className="bar-mini"><i style={{width:`${s.fitScore}%`,background:"var(--cold)"}}/></div>
                      </div>
                    </div>
                    <div style={{marginTop:14}}>
                      {s.need.map(([t,v],k)=><div className="sig" key={"n"+k}><span>{t}</span><b className="pos">+{v}</b></div>)}
                      {s.fit.map(([t,v],k)=><div className="sig" key={"f"+k}><span>{t}</span><b className="neu">+{v} fit</b></div>)}
                      {s.need.length===0 && s.fit.length===0 && <div className="sig"><span>No signals — add more data</span></div>}
                    </div>

                    <div style={{marginTop:18}}>
                      <div className="d-title">Reach out</div>
                      {b.phone
                        ? <div style={{fontFamily:"'Spline Sans Mono',monospace",fontSize:14,marginBottom:9}}>{b.phone}</div>
                        : <div style={{fontSize:12.5,color:"var(--sage)",marginBottom:9}}>No phone on file — use Maps / Instagram below</div>}
                      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                        {ph && <a className="btn" style={{textDecoration:"none"}} href={ph.tel}>Call</a>}
                        {ph && <a className="btn" style={{textDecoration:"none"}} href={ph.wa} target="_blank" rel="noreferrer">WhatsApp</a>}
                        <a className="btn" style={{textDecoration:"none"}} href={mapsUrl} target="_blank" rel="noreferrer">Google Maps</a>
                        <a className="btn" style={{textDecoration:"none"}} href={igUrl} target="_blank" rel="noreferrer">Find Instagram</a>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="d-title">Targeted opener</div>
                    <div className="angle">Lead angle: <b>{s.angle}</b></div>
                    <div className={"msg-box"+(msgs[i]?"":" ")}>
                      {busy[i] ? <span className="msg-empty">Writing a tailored opener…</span>
                        : msgs[i] ? msgs[i]
                        : <span className="msg-empty">No message yet. Generate one tuned to this lead's signals and your chosen language.</span>}
                    </div>
                    <div className="msg-actions">
                      <button className="btn btn-dark" disabled={busy[i]} onClick={()=>gen(i,b,s)}>
                        {busy[i] ? <Loader2 size={15} className="spin"/> : <Sparkles size={15}/>}
                        {msgs[i] ? "Regenerate" : "Generate opener"}
                      </button>
                      {msgs[i] && <button className="btn" onClick={()=>copy(i,msgs[i])}>
                        {copied===i ? <Check size={15}/> : <Copy size={15}/>}{copied===i?"Copied":"Copy"}</button>}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showAdd && <AddModal onClose={()=>setShowAdd(false)} onAdd={(b)=>{ setLeads(p=>[...p,b]); setShowAdd(false); }}/>}

      <style>{`.spin{animation:sp 1s linear infinite}@keyframes sp{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

/* ----------------------------- add modal -------------------------- */
function AddModal({ onClose, onAdd }){
  const [f, setF] = useState({ name:"", city:"", has_website:"no", instagram:"",
    ig_followers:"", ig_last_post_days:"", num_locations:"1", price_tier:"mid",
    runs_ads:"no", reviews_count:"", rating:"", visual_quality:"ok", phone:"" });
  const u = (k,v)=>setF(p=>({...p,[k]:v}));
  return (
    <div className="modal" onClick={onClose}>
      <div className="card" onClick={e=>e.stopPropagation()}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <h3>Add a lead</h3>
          <button className="btn" style={{padding:"6px"}} onClick={onClose}><X size={16}/></button>
        </div>
        <div className="fgrid">
          <div className="field full"><label>Business name</label><input value={f.name} onChange={e=>u("name",e.target.value)} placeholder="Sentir Masaje & Spa"/></div>
          <div className="field"><label>City</label><input value={f.city} onChange={e=>u("city",e.target.value)} placeholder="Bilbao"/></div>
          <div className="field"><label>Instagram (no @)</label><input value={f.instagram} onChange={e=>u("instagram",e.target.value)} placeholder="handle"/></div>
          <div className="field"><label>Has website</label><select value={f.has_website} onChange={e=>u("has_website",e.target.value)}><option value="no">no</option><option value="yes">yes</option></select></div>
          <div className="field"><label>IG followers</label><input type="number" value={f.ig_followers} onChange={e=>u("ig_followers",e.target.value)} placeholder="840"/></div>
          <div className="field"><label>Days since last post</label><input type="number" value={f.ig_last_post_days} onChange={e=>u("ig_last_post_days",e.target.value)} placeholder="120"/></div>
          <div className="field"><label># Locations</label><input type="number" value={f.num_locations} onChange={e=>u("num_locations",e.target.value)} placeholder="1"/></div>
          <div className="field"><label>Price tier</label><select value={f.price_tier} onChange={e=>u("price_tier",e.target.value)}><option value="budget">budget</option><option value="mid">mid</option><option value="premium">premium</option></select></div>
          <div className="field"><label>Runs ads</label><select value={f.runs_ads} onChange={e=>u("runs_ads",e.target.value)}><option value="no">no</option><option value="yes">yes</option></select></div>
          <div className="field"><label>Google reviews</label><input type="number" value={f.reviews_count} onChange={e=>u("reviews_count",e.target.value)} placeholder="210"/></div>
          <div className="field"><label>Rating</label><input type="number" step="0.1" value={f.rating} onChange={e=>u("rating",e.target.value)} placeholder="4.8"/></div>
          <div className="field"><label>Visual quality</label><select value={f.visual_quality} onChange={e=>u("visual_quality",e.target.value)}><option value="poor">poor</option><option value="ok">ok</option><option value="good">good</option></select></div>
        </div>
        <button className="btn btn-dark" style={{marginTop:16,width:"100%",justifyContent:"center"}}
          disabled={!f.name.trim()} onClick={()=>onAdd(f)}>Add & score</button>
      </div>
    </div>
  );
}

/* ----------------------------- helpers ---------------------------- */
function caPhone(phone){
  let d = String(phone||"").replace(/\D/g,"");
  if(!d) return null;
  if(d.length===10) d = "1"+d;            // add Canada country code
  return { tel:"tel:+"+d, wa:"https://wa.me/"+d };
}
function q(s){ s = String(s??""); return /[",\n]/.test(s) ? '"'+s.replace(/"/g,'""')+'"' : s; }
function downloadCSV(name, content){
  const blob = new Blob([content], { type:"text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
