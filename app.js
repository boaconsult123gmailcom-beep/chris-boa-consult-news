const ready=cfg.SUPABASE_URL?.startsWith("https://")&&(cfg.SUPABASE_ANON_KEY?.startsWith("ey")||cfg.SUPABASE_ANON_KEY?.startsWith("sb_publishable_"));
const db=ready?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
const $=id=>document.getElementById(id);
let allStories=[],filter="All";
const fallback=[
{ id:"sample-1",category:"Politics",title:"Stories that shape Ghana's national conversation",excerpt:"Politics, leadership and governance updates from Ghana.",body:"Connect your Supabase project and publish your own verified stories from the admin dashboard.",image_url:"https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=1200&q=85",author:"Chris Boa Consult",created_at:new Date().toISOString(),featured:true },
{ id:"sample-2",category:"Education",title:"Innovation and better learning outcomes in Ghanaian schools",excerpt:"Education stories, school developments and learning opportunities.",image_url:"https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=80",author:"Chris Boa Consult",created_at:new Date().toISOString() },
{ id:"sample-3",category:"Regional News",title:"Community development and local voices",excerpt:"District initiatives and community stories from across Ghana.",image_url:"https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=900&q=80",author:"Chris Boa Consult",created_at:new Date().toISOString() },
{ id:"sample-4",category:"Business",title:"Entrepreneurs and small businesses drive local growth",excerpt:"Enterprise, jobs, markets and business opportunities.",image_url:"https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=900&q=80",author:"Chris Boa Consult",created_at:new Date().toISOString() },
{ id:"sample-5",category:"Technology",title:"Digital skills are opening new opportunities",excerpt:"Technology, innovation and digital transformation.",image_url:"https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",author:"Chris Boa Consult",created_at:new Date().toISOString() }
];
function date(s){return new Date(s).toLocaleDateString("en-GH",{day:"numeric",month:"short",year:"numeric"})}
function safe(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function articleLink(s){return s.id.startsWith("sample-")?"#":`article.html?id=${encodeURIComponent(s.id)}&slug=${encodeURIComponent(s.slug||"")}`}
function card(s){return `<article class="storycard"><a href="${articleLink(s)}"><img src="${safe(s.image_url||"")}" alt=""></a><div class="storycopy"><span class="cat">${safe(s.category)}</span><h3><a href="${articleLink(s)}">${safe(s.title)}</a></h3><p>${safe(s.excerpt||"")}</p><small>${safe(s.author||"Chris Boa Consult")} · ${date(s.created_at)}</small></div></article>`}
function render(){
 const list=filter==="All"?allStories:allStories.filter(s=>s.category===filter);
 $("sectionTitle").textContent=filter==="All"?"Latest News":filter;
 $("newsGrid").innerHTML=list.length?list.map(card).join(""):'<p class="empty">No published stories in this category yet.</p>';
 const hero=allStories.find(s=>s.featured)||allStories[0];
 if(hero){$("hero").innerHTML=`<article class="heroMain"><a href="${articleLink(hero)}"><img src="${safe(hero.image_url||"")}" alt=""></a><div class="heroShade"><span class="tag">${safe(hero.category||"TOP STORY")}</span><h1><a href="${articleLink(hero)}">${safe(hero.title)}</a></h1><small>${safe(hero.author||"Chris Boa Consult")} · ${date(hero.created_at)}</small></div></article><div class="heroSide">${allStories.filter(s=>s.id!==hero.id).slice(0,2).map(s=>`<article><a href="${articleLink(s)}"><img src="${safe(s.image_url||"")}" alt=""></a><div><span class="cat">${safe(s.category)}</span><h3><a href="${articleLink(s)}">${safe(s.title)}</a></h3><small>${date(s.created_at)}</small></div></article>`).join("")}</div>`;}
 $("ticker").textContent=allStories.slice(0,5).map(s=>s.title).join("  •  ")||"Follow Chris Boa Consult for developing stories.";
 $("popular").innerHTML=allStories.slice(0,5).map((s,i)=>`<div class="popular"><b>0${i+1}</b><a href="${articleLink(s)}">${safe(s.title)}</a></div>`).join("")||'<p class="muted">No stories yet.</p>';
}
async function load(){if(!ready){allStories=fallback;render();return;}const {data,error}=await db.from("articles").select("*").eq("published",true).order("created_at",{ascending:false});if(error){console.error(error);allStories=fallback; $("ticker").textContent="Unable to load live stories. Check Supabase setup."; }else allStories=data||[];render();}
document.querySelectorAll("[data-cat]").forEach(a=>a.addEventListener("click",()=>{filter=a.dataset.cat;render();$("navlinks").classList.remove("open")}));
$("showAll").addEventListener("click",()=>{filter="All";render()});
$("searchForm").addEventListener("submit",e=>{e.preventDefault();const q=$("searchInput").value.toLowerCase().trim();const results=allStories.filter(s=>(s.title+" "+s.excerpt+" "+s.category).toLowerCase().includes(q));$("sectionTitle").textContent="Search Results";$("newsGrid").innerHTML=results.length?results.map(card).join(""):'<p class="empty">No matching stories found.</p>';document.getElementById("latest").scrollIntoView({behavior:"smooth"})});
$("hamb").addEventListener("click",()=>$("navlinks").classList.toggle("open"));
$("year").textContent=new Date().getFullYear();$("today").textContent=new Date().toLocaleDateString("en-GH",{weekday:"long",day:"numeric",month:"long",year:"numeric"})+" • GHANA";
if(cfg.FACEBOOK_URL)$("facebookLink").href=cfg.FACEBOOK_URL;if(cfg.WHATSAPP_URL)$("whatsappLink").href=cfg.WHATSAPP_URL;
load();
