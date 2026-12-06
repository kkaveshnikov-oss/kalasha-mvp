import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const app = express();
const port = Number(process.env.PORT || 3000);
const root = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.join(root, 'data.json');
const isProduction = process.env.NODE_ENV === 'production';
const adminSessions = new Set();
const userSessions = new Map();
const oauthStates = new Map();
const authBypass = process.env.NODE_ENV !== 'production' && process.env.AUTH_BYPASS === 'true';
const demoUser = {id:'local-demo-user',yandexId:'local-demo',email:'demo@kalasha.local',name:'Константин',avatar:null,lastLoginAt:new Date().toISOString()};
const seed = { users: [], recipes: [
  { id:'r1', name:'Гранатовый сад', lounge:'Мята Lounge', city:'Москва', flavors:['Гранат','Мята','Виноград'], brand:'DarkSide', strength:3, smoke:5, rating:4.9, likes:28, reviews:12, author:'Алексей', updatedAt:'2026-11-28' },
  { id:'r2', name:'Цитрусовый лёд', lounge:'Облако', city:'Москва', flavors:['Лимон','Апельсин','Мята'], brand:'MustHave', strength:2, smoke:4, rating:4.7, likes:19, reviews:9, author:'Мария', updatedAt:'2026-11-24' },
  { id:'r3', name:'Ягодный табак', lounge:'Мята Lounge', city:'Москва', flavors:['Черника','Малина'], brand:'Element', strength:4, smoke:5, rating:4.8, likes:23, reviews:10, author:'Илья', updatedAt:'2026-11-21' }
], lounges: [
  { id:'l1', name:'Мята Lounge', address:'ул. Большая Никитская, 24', city:'Москва', rating:4.8, reviews:34, lat:55.7522, lon:37.5925 },
  { id:'l2', name:'Облако', address:'ул. Покровка, 17', city:'Москва', rating:4.6, reviews:21, lat:55.7597, lon:37.6467 }
], tobacco:['DarkSide','MustHave','Element','Sebero'], flavors:['Гранат','Мята','Виноград','Лимон','Апельсин','Черника','Малина','Манго','Персик','Кола'], characteristics:['Вкус','Аромат','Крепость','Дымность','Насыщенность'] };

async function readData(){let data;try{data=JSON.parse(await fs.readFile(dataFile,'utf8'))}catch{data=structuredClone(seed)}if(!Array.isArray(data.users))data.users=[];if(!Array.isArray(data.recipes))data.recipes=[];if(!Array.isArray(data.lounges))data.lounges=[];if(!Array.isArray(data.tobacco))data.tobacco=[];if(!Array.isArray(data.flavors))data.flavors=[...seed.flavors];if(!Array.isArray(data.characteristics))data.characteristics=[];await fs.writeFile(dataFile,JSON.stringify(data,null,2));return data}
async function writeData(data){await fs.writeFile(dataFile,JSON.stringify(data,null,2))}
function cookieOptions(maxAge){return `Path=/; HttpOnly; SameSite=Lax${isProduction?'; Secure':''}${maxAge===undefined?'':`; Max-Age=${maxAge}`}`}
function readCookie(req,name){const value=(req.headers.cookie||'').match(new RegExp(`(?:^|; )${name}=([^;]*)`));return value?.[1]}
function currentUser(req){if(authBypass)return demoUser;const token=readCookie(req,'kalasha_session');return token?userSessions.get(token):null}
function requireUserApi(req,res,next){if(!currentUser(req))return res.status(401).json({error:'Требуется авторизация'});next()}
function oauthConfigured(){return Boolean(process.env.YANDEX_CLIENT_ID&&process.env.YANDEX_CLIENT_SECRET)}
function publicOrigin(req){
  if(process.env.PUBLIC_ORIGIN)return process.env.PUBLIC_ORIGIN.replace(/\/$/,'');
  const protocol=String(req.headers['x-forwarded-proto']||req.protocol).split(',')[0].trim();
  return `${protocol}://${req.get('host')}`;
}
function redirectUri(req){return process.env.YANDEX_REDIRECT_URI||`${publicOrigin(req)}/auth/yandex/callback`}

app.use(express.json({limit:'1mb'}));
app.use(express.static(path.join(root,'public')));

app.get('/auth/yandex',(req,res)=>{
  if(authBypass)return res.redirect('/cabinet');
  if(!oauthConfigured())return res.status(503).send('<h1>Авторизация Яндекса не настроена</h1><p>Добавьте YANDEX_CLIENT_ID и YANDEX_CLIENT_SECRET в .env.</p>');
  const callback=redirectUri(req);
  const state=crypto.randomBytes(24).toString('hex');
  oauthStates.set(state,Date.now()+10*60*1000);
  res.setHeader('Set-Cookie',`kalasha_oauth_state=${state}; ${cookieOptions(600)}`);
  const authorization=new URL('https://oauth.yandex.ru/authorize');
  authorization.searchParams.set('response_type','code');
  authorization.searchParams.set('client_id',process.env.YANDEX_CLIENT_ID);
  authorization.searchParams.set('redirect_uri',callback);
  authorization.searchParams.set('state',state);
  res.redirect(authorization.toString());
});

app.get('/auth/yandex/callback',async(req,res)=>{
  const callback=redirectUri(req);
  const state=String(req.query.state||'');
  const stateCookie=readCookie(req,'kalasha_oauth_state');
  const expiresAt=oauthStates.get(state);
  oauthStates.delete(state);
  if(!req.query.code||!state||state!==stateCookie||!expiresAt||expiresAt<Date.now())return res.status(400).send('<h1>Не удалось проверить авторизацию</h1><p>Сессия входа истекла или была изменена. Повторите попытку.</p>');
  try{
    const body=new URLSearchParams({grant_type:'authorization_code',code:String(req.query.code),client_id:process.env.YANDEX_CLIENT_ID,client_secret:process.env.YANDEX_CLIENT_SECRET});
    const tokenResponse=await fetch('https://oauth.yandex.ru/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});
    const token=await tokenResponse.json();
    if(!tokenResponse.ok||!token.access_token)throw new Error('Яндекс не выдал access token');
    const profileResponse=await fetch('https://login.yandex.ru/info?format=json',{headers:{Authorization:`OAuth ${token.access_token}`}});
    const profile=await profileResponse.json();
    if(!profileResponse.ok||!profile.id)throw new Error('Не удалось получить профиль пользователя');
    const data=await readData();
    const user={yandexId:String(profile.id),email:profile.default_email||profile.emails?.[0]||null,name:profile.real_name||profile.display_name||profile.login||'Пользователь Яндекса',avatar:profile.default_avatar_id?`https://avatars.yandex.net/get-yapic/${profile.default_avatar_id}/islands-200`:null,lastLoginAt:new Date().toISOString()};
    const existing=data.users.find(item=>item.yandexId===user.yandexId);
    if(existing)Object.assign(existing,user);else data.users.push({id:crypto.randomUUID(),createdAt:new Date().toISOString(),...user});
    const savedUser=data.users.find(item=>item.yandexId===user.yandexId);
    await writeData(data);
    const session=crypto.randomBytes(32).toString('hex');
    userSessions.set(session,{...user,id:savedUser.id});
    res.setHeader('Set-Cookie',`kalasha_session=${session}; ${cookieOptions()}`);
    res.redirect('/cabinet');
  }catch(error){res.status(502).send(`<h1>Ошибка авторизации Яндекса</h1><p>${String(error.message).replace(/[<>]/g,'')}</p>`)}
});

app.get('/api/me',(req,res)=>{const user=currentUser(req);if(!user)return res.status(401).json({authenticated:false});res.json({authenticated:true,user})});
function requireUserPage(req,res,next){if(!currentUser(req))return res.redirect('/');next()}
app.get(['/cabinet','/cabinet/recipes','/cabinet/recipes/new','/cabinet/ratings','/cabinet/map'],requireUserPage,(_req,res)=>res.sendFile(path.join(root,'public/index.html')));
app.post('/api/logout',(req,res)=>{const session=readCookie(req,'kalasha_session');if(session)userSessions.delete(session);res.setHeader('Set-Cookie',`kalasha_session=; ${cookieOptions(0)}`);res.json({ok:true})});
app.get('/api/data',async(_req,res)=>res.json(await readData()));
app.get('/api/recipes',requireUserApi,async(req,res)=>{const data=await readData();const user=currentUser(req);let recipes=data.recipes.filter(item=>!item.userId||item.userId===user.id);const lounge=String(req.query.lounge||'');const sort=String(req.query.sort||'rating-desc');if(lounge)recipes=recipes.filter(item=>item.loungeId===lounge||item.lounge===lounge);recipes.sort((a,b)=>sort==='rating-asc'?a.rating-b.rating:sort==='date-asc'?String(a.smokedAt||a.updatedAt||'').localeCompare(String(b.smokedAt||b.updatedAt||'')):sort==='date-desc'?String(b.smokedAt||b.updatedAt||'').localeCompare(String(a.smokedAt||a.updatedAt||'')):b.rating-a.rating);res.json({recipes});});
app.post('/api/recipes',requireUserApi,async(req,res)=>{const body=req.body||{};const flavors=Array.isArray(body.flavors)?body.flavors.map(String).filter(Boolean):[];const rating=Number(body.rating);const numeric=['strength','smoke','flavorIntensity'].map(key=>Number(body[key]));if(!body.name||!body.loungeId||!body.brand||!flavors.length||numeric.some(value=>value<1||value>10)||rating<1||rating>5)return res.status(400).json({error:'Заполните обязательные поля формы'});const data=await readData();const lounge=data.lounges.find(item=>item.id===body.loungeId);if(!lounge||!data.tobacco.includes(body.brand)||flavors.some(value=>!data.flavors.includes(value)))return res.status(400).json({error:'Выберите значения из справочника'});const recipe={id:crypto.randomUUID(),userId:currentUser(req).id,name:String(body.name).trim(),loungeId:lounge.id,lounge:lounge.name,address:lounge.address,brand:body.brand,flavors,strength:numeric[0],smoke:numeric[1],flavorIntensity:numeric[2],rating,comment:String(body.comment||'').trim().slice(0,500),likes:0,reviews:0,smokedAt:body.smokedAt||new Date().toISOString(),updatedAt:new Date().toISOString().slice(0,10)};data.recipes.unshift(recipe);await writeData(data);res.status(201).json(recipe);});
app.get('/api/recipes/:id',requireUserApi,async(req,res)=>{const data=await readData();const item=data.recipes.find(recipe=>recipe.id===req.params.id&&(!recipe.userId||recipe.userId===currentUser(req).id));if(!item)return res.status(404).json({error:'Покур не найден'});res.json(item);});
app.get('/api/lounges/my',requireUserApi,async(req,res)=>{const data=await readData();const user=currentUser(req);const ids=new Set(data.recipes.filter(item=>!item.userId||item.userId===user.id).map(item=>item.loungeId).filter(Boolean));res.json(data.lounges.filter(item=>ids.has(item.id)));});
app.get('/api/lounges/search',requireUserApi,async(req,res)=>{const data=await readData();const query=String(req.query.q||'').toLowerCase();res.json(data.lounges.filter(item=>`${item.name} ${item.address}`.toLowerCase().includes(query)));});
app.get('/api/lounges/:id',requireUserApi,async(req,res)=>{const item=(await readData()).lounges.find(lounge=>lounge.id===req.params.id);if(!item)return res.status(404).json({error:'Кальянная не найдена'});res.json(item);});
app.get('/api/tobacco-brands',requireUserApi,async(_req,res)=>res.json((await readData()).tobacco));
app.get('/api/flavors',requireUserApi,async(req,res)=>{const data=await readData();const brand=String(req.query.brand||'');if(brand&&Array.isArray(data.tobaccoCatalog)){return res.json([...new Set(data.tobaccoCatalog.filter(item=>item.brand===brand).map(item=>item.flavor))])}res.json(data.flavors)});
app.post('/api/admin/login',(req,res)=>{const {login,password}=req.body||{};if(login!==(process.env.ADMIN_LOGIN||'kkwork14@gmail.com')||password!==(process.env.ADMIN_PASSWORD||''))return res.status(401).json({error:'Неверный логин или пароль'});const token=crypto.randomBytes(24).toString('hex');adminSessions.add(token);res.json({token})});
function requireAdmin(req,res,next){if(!adminSessions.has(req.headers.authorization?.replace('Bearer ','')))return res.status(401).json({error:'Требуется вход администратора'});next()}
app.post('/api/admin/recipes',requireAdmin,async(req,res)=>{const data=await readData();const recipe={id:crypto.randomUUID(),...req.body,rating:0,likes:0,reviews:0,updatedAt:new Date().toISOString().slice(0,10)};data.recipes.unshift(recipe);await writeData(data);res.status(201).json(recipe)});
app.post('/api/recipes/:id/like',async(req,res)=>{const data=await readData();const recipe=data.recipes.find(item=>item.id===req.params.id);if(!recipe)return res.status(404).json({error:'Рецепт не найден'});recipe.likes+=1;await writeData(data);res.json({likes:recipe.likes})});
app.get('/api/recipes/:id/qr',requireUserApi,async(req,res)=>{const origin=publicOrigin(req);const url=`${origin}/?recipe=${encodeURIComponent(req.params.id)}`;res.type('png').send(await QRCode.toBuffer(url,{width:560,margin:2,color:{dark:'#15231d',light:'#ffffff'}}))});
app.get('/admin',(_req,res)=>res.sendFile(path.join(root,'public/admin.html')));
app.get('*',(_req,res)=>res.sendFile(path.join(root,'public/index.html')));
app.listen(port,()=>console.log(`Kalasha portal: http://localhost:${port}`));
