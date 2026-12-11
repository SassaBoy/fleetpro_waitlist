require('dotenv').config();
const express=require('express'),mongoose=require('mongoose'),path=require('path'),crypto=require('crypto');
const {MONGO_URI,ADMIN_KEY,PORT=3000}=process.env;
if(!MONGO_URI||!ADMIN_KEY){console.error('Set MONGO_URI and ADMIN_KEY in .env');process.exit(1)}
try{require('dns').setServers(['8.8.8.8','1.1.1.1'])}catch(e){}
const app=express();app.set('trust proxy',1);app.disable('x-powered-by');app.use(express.json({limit:'50kb'}));
const S=mongoose.Schema;
const Lead=mongoose.model('Lead',new S({name:String,email:{type:String,unique:true},whatsapp:String,country:String,town:String,role:String,company:String,businessTypes:[String],vehicles:String,drivers:String,currentTool:String,pains:[String],features:[String],pricing:String,payMethods:[String],device:String,beta:Boolean,source:String,notes:String,consent:Boolean,refCode:{type:String,unique:true},referredBy:String,ua:String},{timestamps:true}));
const hits=new Map();setInterval(()=>hits.clear(),36e5);
const rl=(max)=>(q,s,n)=>{const a=(hits.get(q.ip)||[]);if(a.length>=max)return s.status(429).json({error:'Too many attempts. Please try again in an hour.'});a.push(1);hits.set(q.ip,a);n()};
const str=(v,n=120)=>String(v||'').trim().slice(0,n),arr=v=>Array.isArray(v)?v.map(x=>str(x,60)).slice(0,15):[];
const out=async l=>({ok:true,position:await Lead.countDocuments({createdAt:{$lte:l.createdAt}}),refCode:l.refCode,referrals:await Lead.countDocuments({referredBy:l.refCode})});
app.post('/api/join',rl(10),async(q,s)=>{try{const b=q.body||{};if(b.website)return s.json({ok:true,position:0,refCode:'',referrals:0});
 const email=str(b.email).toLowerCase(),name=str(b.name),wa=str(b.whatsapp,20).replace(/[^\d+]/g,'');
 const bad=m=>s.status(400).json({error:m});
 if(name.length<2)return bad('Please enter your name.');if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))return bad('Please enter a valid email address.');
 if(wa.replace(/\D/g,'').length<7)return bad('Please enter your WhatsApp number with country code.');if(b.consent!==true)return bad('Please tick the consent box to join.');
 let l=await Lead.findOne({email});
 if(!l){try{l=await Lead.create({name,email,whatsapp:wa,country:str(b.country,60),town:str(b.town,60),role:str(b.role,40),company:str(b.company),businessTypes:arr(b.businessTypes),vehicles:str(b.vehicles,20),drivers:str(b.drivers,20),currentTool:str(b.currentTool,60),pains:arr(b.pains),features:arr(b.features),pricing:str(b.pricing,40),payMethods:arr(b.payMethods),device:str(b.device,20),beta:!!b.beta,source:str(b.source,60),notes:str(b.notes,500),consent:true,referredBy:str(b.ref,12).toUpperCase(),refCode:crypto.randomBytes(4).toString('hex').toUpperCase(),ua:str(q.get('user-agent'),160)})}catch(e){if(e.code!==11000)throw e;l=await Lead.findOne({email})}}
 s.json(await out(l))}catch(e){console.error(e);s.status(500).json({error:'Something went wrong. Please try again.'})}});
app.get('/api/count',async(q,s)=>{try{s.json({total:await Lead.countDocuments()})}catch(e){s.json({total:0})}});
const adm=(q,s,n)=>{const k=String(q.get('x-admin-key')||q.query.key||'');const a=Buffer.from(k),b=Buffer.from(ADMIN_KEY);a.length===b.length&&crypto.timingSafeEqual(a,b)?n():s.status(401).json({error:'Wrong admin key'})};
const tally=(L,f)=>{const m={};L.forEach(l=>[].concat(l[f]||[]).forEach(v=>{if(v)m[v]=(m[v]||0)+1}));return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,12)};
app.get('/api/admin/stats',adm,async(q,s)=>{const L=await Lead.find().sort({createdAt:-1}).lean();const day={};L.forEach(l=>{const d=l.createdAt.toISOString().slice(0,10);day[d]=(day[d]||0)+1});
 const refs={};L.forEach(l=>{if(l.referredBy)refs[l.referredBy]=(refs[l.referredBy]||0)+1});const by={};L.forEach(l=>by[l.refCode]=l.name);
 s.json({total:L.length,beta:L.filter(l=>l.beta).length,owners:L.filter(l=>/owner|manager/i.test(l.role||'')).length,roles:tally(L,'role'),types:tally(L,'businessTypes'),vehicles:tally(L,'vehicles'),towns:tally(L,'town'),countries:tally(L,'country'),tools:tally(L,'currentTool'),pains:tally(L,'pains'),features:tally(L,'features'),pricing:tally(L,'pricing'),pay:tally(L,'payMethods'),device:tally(L,'device'),source:tally(L,'source'),daily:Object.entries(day).sort().slice(-14),topReferrers:Object.entries(refs).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([c,n])=>[by[c]||c,n]),recent:L.slice(0,50).map(({name,email,whatsapp,role,town,vehicles,pricing,createdAt})=>({name,email,whatsapp,role,town,vehicles,pricing,createdAt}))})});
app.get('/api/admin/export.csv',adm,async(q,s)=>{const L=await Lead.find().sort({createdAt:1}).lean();const H=['createdAt','name','email','whatsapp','country','town','role','company','businessTypes','vehicles','drivers','currentTool','pains','features','pricing','payMethods','device','beta','source','notes','refCode','referredBy'];
 const c=v=>'"'+String(Array.isArray(v)?v.join('; '):v??'').replace(/"/g,'""').replace(/^([=+\-@])/,"'$1")+'"';
 s.setHeader('Content-Type','text/csv; charset=utf-8');s.setHeader('Content-Disposition','attachment; filename=fleetpro-waitlist.csv');s.send('\ufeff'+[H.join(',')].concat(L.map(l=>H.map(h=>c(l[h])).join(','))).join('\r\n'))});
app.get('/admin',(q,s)=>s.sendFile(path.join(__dirname,'public','admin.html')));
app.use(express.static(path.join(__dirname,'public')));
mongoose.connect(MONGO_URI,{family:4,serverSelectionTimeoutMS:15000}).then(()=>app.listen(PORT,()=>console.log('Waitlist running on http://localhost:'+PORT))).catch(e=>{console.error('MongoDB connection failed:',e.message,'\nCheck MONGO_URI and Atlas Network Access (0.0.0.0/0).');process.exit(1)});
