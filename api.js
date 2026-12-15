/* Saffa Courier v2 - lapisan data (Supabase). Mengganti Code.gs versi Apps Script. */
(function(){
const C=window.APP_CONFIG||{};
const ok=C.url&&C.anon&&C.url.indexOf('ISI_')<0&&C.anon.indexOf('ISI_')<0;
if(!ok){window.API=async()=>{throw new Error('Isi config.js dulu (lihat PANDUAN.md).')};return}
const sb=supabase.createClient(C.url,C.anon);
const TZ='Asia/Jakarta',MNS=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const KEYS=['tpl_before','tpl_after','cs_nama','cs_hp','cs_jam','est_lunch','est_dinner','notif_on','logo_id','gabung_weekend'];
const q=async p=>{const {data,error}=await p;if(error)throw new Error(error.code=='23505'?'Data dengan nomor HP dan nama yang sama sudah ada.':error.message);return data};
const phone=h=>{let d=String(h||'').replace(/\D/g,'');if(d.startsWith('0'))d='62'+d.slice(1);else if(d.startsWith('8'))d='62'+d;return d};
const fT=i=>i?new Date(i).toLocaleString('sv-SE',{timeZone:TZ}):'';
const render=(t,v)=>String(t||'').replace(/\{([A-Z_]+)\}/g,(m,k)=>v[k]!==undefined?v[k]:m);
const cleanNama=s=>String(s||'').replace(/\(\s*(reg|l|d|l\s*&\s*d)\s*\)/gi,' ').replace(/\b\d+\s*(pack|pax)\b/gi,' ').replace(/\b\d+(\/\d+)*\b/g,' ').replace(/\s+/g,' ').trim();
const qn=x=>{x=String(x||'').trim();const n=Number(x);return isNaN(n)?(/^(ya|y|x|v)$/i.test(x)?1:0):Math.max(0,Math.floor(n))};
let ME=null,CFG=null;
async function cfg(){if(CFG)return CFG;const d=await q(sb.from('settings').select('*'));CFG={gabung_weekend:'1',notif_on:'1'};d.forEach(r=>CFG[r.key]=r.value);return CFG}
async function loadMe(){const {data:s}=await sb.auth.getSession();if(!s.session)return null;const {data}=await sb.from('profiles').select('*').eq('id',s.session.user.id).maybeSingle();if(!data||!data.aktif)return null;ME={id:data.id,email:data.username,username:data.username,nama:data.nama,role:data.role};return ME}
const mapC=c=>c?{id:c.id,nama:c.nama,hp:c.hp,alamat:c.alamat,kurir:c.kurir_id||'',maps:c.maps||'',catatan:c.catatan||'',kode:c.kode||'',lunch:'',dinner:''}:{};
const mapD=d=>({id:d.id,tanggal:d.tanggal,sesi:d.sesi,customerId:d.customer_id,kurir:d.kurir_id,paket:d.paket,status:d.status,penerima:d.penerima||'',keterangan:d.keterangan||'',foto:d.foto_path||'',waktu:fT(d.waktu),notif:fT(d.notif_waktu),c:mapC(d.customers),kn:d.profiles?d.profiles.nama:''});
async function wk(date){const c=await cfg();const g=new Date(date+'T12:00:00').getDay();return c.gabung_weekend=='1'&&(g==0||g==6)}
function group(rows,gab){const g={},out=[];rows.forEach(d=>{const k=gab?d.customerId+'|'+d.kurir:d.id,n=Number(d.paket)||1;if(!g[k]){g[k]=Object.assign({},d,{ids:[],rs:[],paket:0});out.push(g[k])}const x=g[k];x.ids.push(d.id);x.rs.push({sesi:d.sesi,paket:n,status:d.status});x.paket+=n});
 out.forEach(x=>{const st=x.rs.map(r=>r.status);x.status=st.every(s=>s=='Terkirim')?'Terkirim':st.every(s=>s=='Tidak Terkirim')?'Tidak Terkirim':'Belum';x.label=x.rs.sort((a,b)=>(a.sesi=='Lunch'?0:1)-(b.sesi=='Lunch'?0:1)).map(r=>r.paket+' '+r.sesi).join(' + ')});return out}
function xy(m){try{const r=/(-?\d{1,3}\.\d+)[,\s]+(-?\d{1,3}\.\d+)/.exec(decodeURIComponent(m||''));return r?[+r[1],+r[2]]:null}catch(e){return null}}
function order(it){const pend=it.filter(d=>d.status!='Terkirim'),done=it.filter(d=>d.status=='Terkirim');pend.forEach(d=>d.xy=xy(d.c.maps));
 if(pend.length>1&&pend.every(d=>d.xy)){const out=[];let cur=pend.shift();out.push(cur);while(pend.length){let b=0,bd=1e9;pend.forEach((d,i)=>{const x=Math.hypot(d.xy[0]-cur.xy[0],d.xy[1]-cur.xy[1]);if(x<bd){bd=x;b=i}});cur=pend.splice(b,1)[0];out.push(cur)}return out.concat(done)}return pend.concat(done)}
function vars(d,c,cf,gab,L,D){const ls=[];if(gab&&(L||D))ls.push('- '+[L?'Lunch':'',D?'Dinner':''].filter(String).join(' & ')+' pukul '+cf.est_lunch+(L&&D?' (diantar bersamaan)':' (diantar di jam Lunch)'));else{if(L)ls.push('- Lunch pukul '+cf.est_lunch);if(D)ls.push('- Dinner pukul '+cf.est_dinner)}
 const t=d.tanggal;return{NAMA_KURIR:ME.nama,NAMA_CUSTOMER:c.nama,NO_HP_CUSTOMER:c.hp,TANGGAL_PENGIRIMAN:(+t.slice(8,10))+' '+MNS[+t.slice(5,7)-1]+' '+t.slice(0,4),JENIS_PENGIRIMAN:d.sesi,ESTIMASI_PENGIRIMAN:ls.join('\n'),CS_NAMA:cf.cs_nama,CS_HP:cf.cs_hp,CS_LINK:'https://wa.me/'+phone(cf.cs_hp),CS_JAM:cf.cs_jam}}
const SEL='*, customers(*), profiles(nama)';
const H={
async login(p){const id=String(p.id||'').trim();if(!id||!p.pw)throw new Error('Isi username/email dan password.');const email=id.includes('@')?id:id.toLowerCase()+'@saffa-courier.app';
 const {error}=await sb.auth.signInWithPassword({email,password:p.pw});if(error)throw new Error('Username/email atau password salah.');const u=await loadMe();if(!u){await sb.auth.signOut();throw new Error('Akun belum aktif. Hubungi admin.')}return{token:'ok',user:u}},
async me(){const u=ME||await loadMe();if(!u)throw new Error('NOAUTH');return{user:u,logo:''}},
async logout(){await sb.auth.signOut();ME=null;CFG=null;return 1},
async list(p){const gab=await wk(p.date);let qy=sb.from('deliveries').select(SEL).eq('tanggal',p.date);if(!gab)qy=qy.eq('sesi',p.sesi);
 if(ME.role=='admin'){if(p.kurir)qy=qy.eq('kurir_id',p.kurir)}else qy=qy.eq('kurir_id',ME.id);
 const rows=(await q(qy)).map(mapD);return{gab,rows:order(group(rows,gab))}},
async wa(p){const d=await q(sb.from('deliveries').select('*, customers(*)').eq('id',p.id).single());const ss=(await q(sb.from('deliveries').select('sesi').eq('tanggal',d.tanggal).eq('customer_id',d.customer_id))).map(x=>x.sesi);
 const cf=await cfg(),c=mapC(d.customers),gab=await wk(d.tanggal);
 return{phone:phone(c.hp),text:render(p.type=='after'?cf.tpl_after:cf.tpl_before,vars(d,c,cf,gab,ss.includes('Lunch'),ss.includes('Dinner'))),on:p.type=='after'?cf.notif_on=='1':true}},
async submit(p){const ids=p.ids&&p.ids.length?p.ids:[p.id],ds=await q(sb.from('deliveries').select('*, customers(*)').in('id',ids));if(ds.length!=ids.length)throw new Error('Data tidak ditemukan');
 const ok=p.status=='Terkirim';if(!ok&&p.status!='Tidak Terkirim')throw new Error('Pilih status pengiriman.');if(ok&&!p.foto&&!ds[0].foto_path)throw new Error('Foto bukti wajib untuk status Terkirim.');if(ok&&!p.yakin)throw new Error('Centang pernyataan pengantaran.');if(!ok&&!String(p.ket||'').trim())throw new Error('Isi keterangan alasan tidak terkirim.');
 let path=ds[0].foto_path||'';if(p.foto){const blob=await (await fetch(p.foto)).blob();path=ME.id+'/'+ds[0].id+'.jpg';const {error}=await sb.storage.from('bukti').upload(path,blob,{contentType:'image/jpeg',upsert:true});if(error)throw new Error('Gagal mengunggah foto: '+error.message)}
 const now=new Date().toISOString();await q(sb.from('deliveries').update({status:p.status,penerima:String(p.penerima||ds[0].customers.nama).slice(0,100),keterangan:String(p.ket||'').slice(0,500),foto_path:path,waktu:now,notif_waktu:ok?now:null}).in('id',ids));
 return ok?await H.wa({id:ds[0].id,type:'after'}):null},
async hist(p){let qy=sb.from('deliveries').select(SEL).neq('status','Belum').order('waktu',{ascending:false}).limit(300);if(p.from)qy=qy.gte('tanggal',p.from);if(p.to)qy=qy.lte('tanggal',p.to);if(p.sesi)qy=qy.eq('sesi',p.sesi);
 if(ME.role=='admin'){if(p.kurir)qy=qy.eq('kurir_id',p.kurir)}else qy=qy.eq('kurir_id',ME.id);
 let rows=(await q(qy)).map(mapD);const s=(p.q||'').toLowerCase();if(s)rows=rows.filter(d=>(d.c.nama+d.c.hp+d.c.alamat).toLowerCase().includes(s));
 const paths=[...new Set(rows.map(d=>d.foto).filter(Boolean))],m={};if(paths.length){const {data}=await sb.storage.from('bukti').createSignedUrls(paths,3600);(data||[]).forEach(x=>m[x.path]=x.signedUrl)}
 rows.forEach(d=>d.foto=m[d.foto]||'');return rows},
async a_users(){return(await q(sb.from('profiles').select('*').eq('aktif',true).order('nama'))).map(u=>({email:u.id,username:u.username,nama:u.nama,hp:u.hp||'',role:u.role}))},
async a_userSave(p){const nama=String(p.nama||'').trim(),un=String(p.username||'').trim().toLowerCase();
 if(p.email&&/^[0-9a-f-]{36}$/.test(p.email)){if(p.pass)throw new Error('Ganti password lewat dashboard Supabase (Authentication > Users), atau minta pengguna login lalu ubah sendiri.');
  await q(sb.from('profiles').update({nama:nama,hp:p.hp||'',role:p.role=='admin'?'admin':'kurir',aktif:!p.off}).eq('id',p.email));return 1}
 if(!un||!/^[a-z0-9._-]+$/.test(un))throw new Error('Username wajib (huruf kecil, angka, titik, minus).');if(!nama)throw new Error('Nama wajib diisi.');if(!p.pass||String(p.pass).length<6)throw new Error('Password minimal 6 karakter.');
 const sb2=supabase.createClient(C.url,C.anon,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'sb2'}});
 const email=(p.email&&p.email.includes('@'))?p.email.trim():un+'@saffa-courier.app';const {data,error}=await sb2.auth.signUp({email,password:p.pass});
 if(error)throw new Error('Gagal membuat akun: '+error.message);if(!data.user||(data.user.identities&&!data.user.identities.length))throw new Error('Username atau email sudah dipakai.');
 await q(sb.from('profiles').insert({id:data.user.id,username:un,nama:nama,hp:p.hp||'',role:p.role=='admin'?'admin':'kurir'}));return 1},
async a_cust(){return(await q(sb.from('customers').select('*').eq('aktif',true).order('nama'))).map(mapC)},
async a_custSave(p){const c=p.c;if(!c.nama||phone(c.hp).length<9||!c.alamat)throw new Error('Nama, No HP, dan Alamat wajib diisi');
 const row={nama:c.nama.trim(),hp:phone(c.hp),alamat:c.alamat.trim(),kurir_id:c.kurir||null,maps:c.maps||'',catatan:c.catatan||'',kode:c.kode||'',aktif:!p.off};let id=c.id;
 if(id)await q(sb.from('customers').update(row).eq('id',id));else id=(await q(sb.from('customers').insert(row).select('id').single())).id;
 if(p.date&&!p.off)for(const s of ['Lunch','Dinner']){const n=Number(s=='Lunch'?c.lunch:c.dinner)||0;if(n>0){const e=await q(sb.from('deliveries').select('id').eq('tanggal',p.date).eq('sesi',s).eq('customer_id',id));if(!e.length)await q(sb.from('deliveries').insert({tanggal:p.date,sesi:s,customer_id:id,kurir_id:c.kurir||null,paket:n}))}}
 return 1},
async a_impPrev(p){return imp(p,false)},async a_impGo(p){return imp(p,true)},
async a_cfg(){CFG=null;return await cfg()},
async a_cfgSave(p){const rows=KEYS.filter(k=>p.cfg[k]!==undefined).map(k=>({key:k,value:String(p.cfg[k])}));await q(sb.from('settings').upsert(rows));CFG=null;return 1},
async a_preview(p){const cf=Object.assign({},await cfg(),p.cfg||{});const t=new Date().toISOString().slice(0,10);return render(p.tpl,vars({tanggal:t,sesi:'Lunch'},{nama:'Contoh Customer',hp:'6281234567890'},cf,false,true,true))},
async a_recap(p){const d=await q(sb.from('deliveries').select('sesi,paket,status,kurir_id,profiles(nama)').eq('tanggal',p.date)),o={};
 d.forEach(x=>{const k=x.kurir_id||'-',r=o[k]=o[k]||{kn:x.profiles?x.profiles.nama:'(tanpa kurir)',Lunch:[0,0],Dinner:[0,0],gagal:0},n=Number(x.paket)||1;r[x.sesi][0]+=n;if(x.status=='Terkirim')r[x.sesi][1]+=n;if(x.status=='Tidak Terkirim')r.gagal+=n});return Object.values(o)}
};
async function imp(p,commit){const rows=p.rows||[],mode=p.mode,one=mode=='L'||mode=='D',out=[];const st=/nama/i.test(String(rows[0]&&rows[0][0]))?1:0;
 for(let i=st;i<rows.length;i++){const r=rows[i];if(!r.join('').trim())continue;const v=r.map(x=>String(x==null?'':x).trim());
  const l=one?(mode=='L'?v[4]:''):v[4],d=one?(mode=='D'?v[4]:''):v[5],maps=one?v[5]:v[6];
  out.push({n:i+1,nama:cleanNama(v[0])||v[0],hp:phone(v[1]),alamat:v[2],kurir:v[3],lunch:qn(l),dinner:qn(d),maps:maps||''})}
 if(!out.length)throw new Error('Tempel data dulu.');return await q(sb.rpc('admin_import',{p_date:p.date,p_mode:mode||'LD',p_replace:!!p.replace,p_commit:commit,p_rows:out}))}
window.API=async function(a,p){if(a!='login'&&a!='me'&&!ME&&!(await loadMe()))throw new Error('NOAUTH');if(!H[a])throw new Error('Aksi tidak dikenal: '+a);return await H[a](p||{})};
window.API.sb=sb;
})();
